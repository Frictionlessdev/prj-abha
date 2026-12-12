"""Repo-scoped tools for the crew-team CrewAI agents.

Every tool here is deliberately boxed to the Abha repo root (five levels
above this file) so an agent can never read, write, or run commands outside
this project. The shell tool only allows an explicit command allow-list and
refuses push/apply/destroy/force/reset-hard/clean — those stay human-only
actions, per docs/CLAUDE-v1.2.md rule 14 and the v1.3 "always deployable"
rule.
"""

from __future__ import annotations

import shlex
import subprocess
from pathlib import Path
from typing import Type

from crewai.tools import BaseTool
from pydantic import BaseModel, Field

# this file -> tools/ -> crew_team/ -> src/ -> crew_team/ -> tooling/ -> abha (repo root)
REPO_ROOT = Path(__file__).resolve().parents[5]


def _resolve_in_repo(relative_path: str) -> Path:
    candidate = (REPO_ROOT / relative_path).resolve()
    if candidate != REPO_ROOT and REPO_ROOT not in candidate.parents:
        raise ValueError(f"path escapes the repo root: {relative_path}")
    return candidate


class ReadRepoFileInput(BaseModel):
    path: str = Field(
        ...,
        description="Path to read, relative to the Abha repo root (e.g. 'docs/CLAUDE-v1.2.md').",
    )


class ReadRepoFileTool(BaseTool):
    name: str = "read_repo_file"
    description: str = (
        "Read a text file from the Abha repo, given a path relative to the repo root. "
        "Use this to read docs/CLAUDE-v1.2.md and docs/Abha-PRD-v1.2.md for the live "
        "rules and requirements before planning or implementing anything."
    )
    args_schema: Type[BaseModel] = ReadRepoFileInput

    def _run(self, path: str) -> str:
        try:
            target = _resolve_in_repo(path)
        except ValueError as exc:
            return f"REFUSED: {exc}"
        if not target.is_file():
            return f"ERROR: no such file: {path}"
        return target.read_text(encoding="utf-8", errors="replace")


class ListRepoDirInput(BaseModel):
    path: str = Field(
        default=".", description="Directory to list, relative to the Abha repo root."
    )


class ListRepoDirTool(BaseTool):
    name: str = "list_repo_dir"
    description: str = (
        "List files and subdirectories under a path in the Abha repo, relative to the "
        "repo root."
    )
    args_schema: Type[BaseModel] = ListRepoDirInput

    def _run(self, path: str = ".") -> str:
        try:
            target = _resolve_in_repo(path)
        except ValueError as exc:
            return f"REFUSED: {exc}"
        if not target.is_dir():
            return f"ERROR: no such directory: {path}"
        entries = sorted(
            p.relative_to(REPO_ROOT).as_posix() + ("/" if p.is_dir() else "")
            for p in target.iterdir()
        )
        return "\n".join(entries) if entries else "(empty)"


class WriteRepoFileInput(BaseModel):
    path: str = Field(
        ...,
        description="Path to write, relative to the Abha repo root. Parent directories are created as needed.",
    )
    content: str = Field(..., description="Full file content to write (this overwrites the file).")


class WriteRepoFileTool(BaseTool):
    name: str = "write_repo_file"
    description: str = (
        "Write (create or overwrite) a text file in the Abha repo, given a path relative "
        "to the repo root. Never use this on docs/Abha-PRD-v1.2.md, docs/CLAUDE-v1.2.md, "
        "or anything under docs/plane-backup/ - those are human-owned source-of-truth "
        "files, not build output."
    )
    args_schema: Type[BaseModel] = WriteRepoFileInput

    _PROTECTED_PREFIXES = ("docs/Abha-PRD", "docs/CLAUDE", "docs/plane-backup")

    def _run(self, path: str, content: str) -> str:
        normalized = path.replace("\\", "/")
        if normalized.startswith(self._PROTECTED_PREFIXES):
            return f"REFUSED: {path} is a protected source-of-truth file, not build output."
        try:
            target = _resolve_in_repo(path)
        except ValueError as exc:
            return f"REFUSED: {exc}"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        return f"wrote {len(content)} bytes to {path}"


class RunAllowedCommandInput(BaseModel):
    command: str = Field(..., description="The shell command to run, e.g. 'pnpm test' or 'git status'.")
    cwd: str = Field(default=".", description="Working directory for the command, relative to the repo root.")


_ALLOWED_PREFIXES = (
    "pnpm ",
    "docker compose ",
    "git status",
    "git diff",
    "git add ",
    "git commit ",
    "git log",
    "terraform plan",
    "terraform validate",
    "terraform fmt",
)
_FORBIDDEN_SUBSTRINGS = (
    "git push",
    "git reset --hard",
    "git clean",
    "rm -rf",
    "--force",
    " -f ",
    "terraform apply",
    "terraform destroy",
)


class RunAllowedCommandTool(BaseTool):
    name: str = "run_allowed_command"
    description: str = (
        "Run a shell command in the Abha repo, restricted to an explicit allow-list: "
        "pnpm, docker compose, read-only/additive git commands (status/diff/add/commit/log), "
        "and terraform plan/validate/fmt. git push, terraform apply/destroy, and any "
        "destructive or force flag are refused - those stay human-only actions."
    )
    args_schema: Type[BaseModel] = RunAllowedCommandInput

    def _run(self, command: str, cwd: str = ".") -> str:
        stripped = command.strip()
        if not any(stripped.startswith(prefix) for prefix in _ALLOWED_PREFIXES):
            return (
                f"REFUSED: '{command}' is not on the allow-list "
                "(pnpm / docker compose / git status-diff-add-commit-log / "
                "terraform plan-validate-fmt only)."
            )
        if any(bad in stripped for bad in _FORBIDDEN_SUBSTRINGS):
            return (
                f"REFUSED: '{command}' contains a forbidden pattern "
                "(push / force / destroy / reset --hard / clean / rm -rf)."
            )
        try:
            work_dir = _resolve_in_repo(cwd)
        except ValueError as exc:
            return f"REFUSED: {exc}"
        try:
            result = subprocess.run(
                shlex.split(stripped),
                cwd=work_dir,
                capture_output=True,
                text=True,
                timeout=600,
            )
        except Exception as exc:  # surfaced to the agent as text, not raised
            return f"ERROR running command: {exc}"
        output = result.stdout + result.stderr
        return f"exit_code={result.returncode}\n{output[-8000:]}"
