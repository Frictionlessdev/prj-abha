# Git hooks

`commit-msg` enforces the commit convention from `CLAUDE.md` ("Put the task ID
in the commit message, e.g. `T2.4: Sarvam ASR provider + transcribe job`"):

- the commit subject line must contain a Plane/PRD work item id — the
  `external_id` of the matching Plane work item (`T2.4`, `WS6`, `F3.1`,
  `D8.2`, `H-04`, including subtask suffixes like `T5.5-a` or `T0.4a`);
- the subject line must have at least 3 words.

`.git/hooks/` is not tracked by git, so this script lives here and has to be
installed into `.git/hooks/` once per clone:

```sh
cp scripts/git-hooks/commit-msg .git/hooks/commit-msg
chmod +x .git/hooks/commit-msg
```

Alternatively, point git at this directory directly instead of copying:

```sh
git config core.hooksPath scripts/git-hooks
```
