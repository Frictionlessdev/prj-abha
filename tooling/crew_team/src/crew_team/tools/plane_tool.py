"""Plane update tools for the crew-team CrewAI agents.

Every agent calls `plane_comment` after its own action so progress on a Plane
work item is visible continuously, not just when a human copies a final
report over by hand - per docs/CLAUDE-v1.2.md's v1.3 "Plane traceability,
continuously" rule. `plane_update_status` moves the item between Plane's
states (In Progress at the start, Done only once verification actually
passes).

This talks to Plane's public REST API directly (the crew runs as its own
Python process and cannot reuse the parent session's Plane MCP connection).
Needs a `PLANE_API_KEY` personal API token in the environment - the user
supplies this, same as ANTHROPIC_API_KEY/SERPER_API_KEY.
"""

from __future__ import annotations

import os
from typing import Type

import requests
from crewai.tools import BaseTool
from pydantic import BaseModel, Field

PLANE_API_BASE = "https://api.plane.so/api/v1"
WORKSPACE_SLUG = os.environ.get("PLANE_WORKSPACE_SLUG", "prj-abha")
PROJECT_ID = os.environ.get("PLANE_PROJECT_ID", "bb64e506-0de0-4f9b-b6b8-c8845a5f5ef3")
EXTERNAL_SOURCE = "Abha-PRD-v1.2"

# From this project's own Plane setup (docs/plane-backup/raw-export.json lookups.states).
STATE_IDS = {
    "backlog": "067ac34e-9753-4bbb-b81b-115c6275a8bb",
    "todo": "e106985d-66c3-4479-94c2-ca7f410fecc2",
    "in_progress": "013a7295-5393-4722-85f7-f1c5b482a1ae",
    "done": "d668e29d-4b07-4d0f-ba10-178d73633d54",
    "cancelled": "c0117095-2e7c-472e-8dfe-cd2a5aa0d339",
}


def _project_url(path: str) -> str:
    return f"{PLANE_API_BASE}/workspaces/{WORKSPACE_SLUG}/projects/{PROJECT_ID}/{path}"


def _headers() -> dict[str, str] | None:
    api_key = os.environ.get("PLANE_API_KEY")
    if not api_key:
        return None
    return {"X-API-Key": api_key, "Content-Type": "application/json"}


def _resolve_work_item_id(task_id: str) -> tuple[str | None, str]:
    """Resolve a PRD task id (e.g. 'T0.1') to Plane's internal work-item id.

    Confirmed live (2026-12-10): GET work-items/?external_id=&external_source=
    returns the matched work item as a bare object directly (not wrapped in a
    paginated "results" list) when found, and HTTP 404 with {"error": ...}
    when not found - different from the generic (unfiltered) list shape.

    Returns (work_item_id_or_None, error_message_if_any).
    """
    headers = _headers()
    if headers is None:
        return None, "PLANE_API_KEY is not set in the environment."
    try:
        resp = requests.get(
            _project_url("work-items/"),
            headers=headers,
            params={"external_id": task_id, "external_source": EXTERNAL_SOURCE},
            timeout=30,
        )
    except Exception as exc:  # surfaced to the agent as text, not raised
        return None, f"ERROR calling Plane (list work-items): {exc}"
    if resp.status_code == 404:
        return None, f"No Plane work item found with external_id={task_id!r} (source {EXTERNAL_SOURCE})."
    if resp.status_code != 200:
        return None, f"Plane returned {resp.status_code} looking up {task_id}: {resp.text[:500]}"
    data = resp.json()
    work_item_id = data.get("id")
    if not work_item_id:
        return None, f"Unexpected response shape looking up {task_id}: {resp.text[:500]}"
    return work_item_id, ""


class PlaneCommentInput(BaseModel):
    task_id: str = Field(..., description="The PRD/Plane task id you are working on, e.g. 'T0.1'.")
    comment: str = Field(..., description="Short summary of what you just did, to post as a comment on this task.")


class PlaneCommentTool(BaseTool):
    name: str = "plane_comment"
    description: str = (
        "Post a comment on the Plane work item matching a PRD task id (e.g. 'T0.1'), "
        "summarizing what you just did. Call this as your last action for the task, so "
        "progress is visible in Plane continuously."
    )
    args_schema: Type[BaseModel] = PlaneCommentInput

    def _run(self, task_id: str, comment: str) -> str:
        work_item_id, error = _resolve_work_item_id(task_id)
        if work_item_id is None:
            return f"REFUSED/FAILED: {error}"
        headers = _headers()
        try:
            resp = requests.post(
                _project_url(f"work-items/{work_item_id}/comments/"),
                headers=headers,
                json={"comment_html": f"<p>{comment}</p>"},
                timeout=30,
            )
        except Exception as exc:
            return f"ERROR posting comment to Plane: {exc}"
        if resp.status_code not in (200, 201):
            return f"Plane returned {resp.status_code} posting comment on {task_id}: {resp.text[:500]}"
        return f"Commented on {task_id} (Plane work item {work_item_id})."


class PlaneUpdateStatusInput(BaseModel):
    task_id: str = Field(..., description="The PRD/Plane task id you are working on, e.g. 'T0.1'.")
    status: str = Field(
        ..., description="One of: backlog, todo, in_progress, done, cancelled."
    )


class PlaneUpdateStatusTool(BaseTool):
    name: str = "plane_update_status"
    description: str = (
        "Change the state of the Plane work item matching a PRD task id. status must be "
        "one of backlog/todo/in_progress/done/cancelled. Only mark 'done' once "
        "verification actually passed - never mark something done that isn't."
    )
    args_schema: Type[BaseModel] = PlaneUpdateStatusInput

    def _run(self, task_id: str, status: str) -> str:
        status_key = status.strip().lower()
        if status_key not in STATE_IDS:
            return f"REFUSED: status must be one of {sorted(STATE_IDS)}, got {status!r}."
        work_item_id, error = _resolve_work_item_id(task_id)
        if work_item_id is None:
            return f"REFUSED/FAILED: {error}"
        headers = _headers()
        try:
            resp = requests.patch(
                _project_url(f"work-items/{work_item_id}/"),
                headers=headers,
                json={"state": STATE_IDS[status_key]},
                timeout=30,
            )
        except Exception as exc:
            return f"ERROR updating status in Plane: {exc}"
        if resp.status_code not in (200, 202):
            return f"Plane returned {resp.status_code} updating {task_id} to {status_key}: {resp.text[:500]}"
        return f"Set {task_id} (Plane work item {work_item_id}) to {status_key}."
