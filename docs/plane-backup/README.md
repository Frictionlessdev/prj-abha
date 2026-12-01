# Abha Plane project backup — README for Claude

This directory is an offline, point-in-time export of the **prj-abha** Plane project (workspace `38bb01d6-b44c-4bb5-a58e-d0e31cce08d1`, project `bb64e506-0de0-4f9b-b6b8-c8845a5f5ef3`, identifier `PRJAB`), taken **2026-11-30**. It exists so the project structure survives if Plane access or the subscription is ever lost. This README is written for a future Claude session that needs to *use* this backup — to answer questions about the project, resume planning, or reconstruct/re-import it — without re-fetching from Plane.

## Files in this directory

| File | What it is | When to read it |
|---|---|---|
| `raw-export.json` | Lossless machine-readable export. One JSON object, all 205 work items with full fields, relations and custom-property values, plus a `lookups` table. | Use for anything programmatic: `jq` queries, scripting a re-import, counting/filtering by type or label, walking the dependency graph. |
| `abha-project-backup.md` | Human/Claude-readable Markdown tree, same 205 items, nested Epic → Feature → Design → Story → Task, every UUID already resolved to a name. | Use for reading — answering "what does T6.5 do", "what blocks WS8", summarizing a workstream — without needing to resolve anything. |
| `raw/` | Intermediate fetch batches (per-item relations, per-property values) the export was assembled from. Audit trail only. | Only if you suspect an error in `raw-export.json` and need to trace where a value came from. |

**If you only need to read/understand the project: open `abha-project-backup.md` directly — it is self-contained.** Reach for `raw-export.json` only when you need to filter, count, or re-import programmatically.

## `raw-export.json` schema

Top level:
```
{
  "exported_at": "2026-11-30T00:00:00Z",
  "workspace_id": "38bb01d6-b44c-4bb5-a58e-d0e31cce08d1",
  "project_id": "bb64e506-0de0-4f9b-b6b8-c8845a5f5ef3",
  "project_identifier": "PRJAB",
  "lookups": { "types": {...}, "properties": {...}, "cycles": {...}, "labels": {...}, "states": {...} },
  "items": [ {...}, ... ]   // all 205 work items, flat array
}
```

**`lookups`** resolves every UUID you'll meet elsewhere in the file:
- `lookups.types[type_uuid]` → `"Epic" | "Feature" | "Design" | "Story" | "Task"`
- `lookups.properties[property_uuid]` → `{ "name": "...", "options": { option_uuid: "label", ... } }` (for OPTION-type properties: Size, Agent, Gate, Decision Status) or `{ "name": "Fixture-First", "type": "BOOLEAN" }` (no options — raw `true`/`false`). Gate is multi-select (`is_multi: true`) — its value is always an array.
  - Size property uuid: `d7c1ab4e-c71b-4125-9f62-8ac970a0de6f` (options S/M/L)
  - Agent property uuid: `f980d229-570a-4622-bcd4-45bb35fb1460` (options None, A1 Tutor … A6 Eval)
  - Gate property uuid: `5bf73e1f-7d4f-4a85-b84e-d54af70bcd35` (options G1…G5, multi-select)
  - Fixture-First property uuid: `da413f09-d940-44a3-b62c-1f7d0afbbf1a` (boolean)
  - Decision Status property uuid: `cc911aa4-775f-47d8-9760-9010a7f5e567` (options Proposed/Approved/Rejected — all 45 Designs are "Proposed")
- `lookups.cycles[cycle_uuid]` → sprint name, e.g. `"Phase 4 - Loops & Demo Data (-> G4)"` — Plane's cycles map 1:1 to PRD §12.5 phases/gates.
- `lookups.labels[label_uuid]` → `"scope/poc"`, `"scope/poc-stretch"`, `"owner/founder"`, `"owner/teacher"`, `"owner/lawyer"`, `"owner/freelancer"`
- `lookups.states[state_uuid]` → workflow state name (all items are `"Backlog"` as of this export — no execution has started yet)

**Each item in `items[]`:**
```
{
  "id": "<item uuid>",
  "name": "T6.1 - digests.parent job + parent screens",   // name already embeds the PRD id, don't double-prefix it
  "description_html": "<div>...</div>",                   // full BDD/Design/Epic description, HTML
  "description_stripped": "...",                          // same content, plain text
  "priority": "urgent" | "high" | "medium" | "none",
  "sequence_id": 176,                                      // use to sort siblings into PRD order
  "external_source": "Abha-PRD-v1.2" | null,                // set on Epics/Stories; null on Features/Designs/Tasks
  "external_id": "T6.1" | "WS6" | "H-04" | null,            // the durable PRD cross-reference — prefer this over name text-matching
  "parent": "<parent item uuid>" | null,                   // null only for the 12 Epics (and the H epic's children use normal parent too)
  "state": "<state uuid>",
  "type": "<type uuid>",                                   // resolve via lookups.types
  "cycle_id": "<cycle uuid>" | null,                        // Stories mostly set; Epics/Features/Designs/Tasks mostly null
  "labels": ["<label uuid>", ...],
  "relations": { "workitem_id": "<this item's own id>", "blocking": ["<id>", ...], "blocked_by": ["<id>", ...] },
  "properties": { ... }   // shape depends on type, see below
}
```

`properties` by type:
- **Epic / Feature / Task**: `{}` (empty — these types carry no custom properties in this project)
- **Story**: `{ "size": "<option uuid>", "agent": "<option uuid>", "gate": ["<option uuid>", ...], "fixture_first": true|false }`
- **Design**: `{ "decision_status": "<option uuid>" }`

Relations are **not nesting** — `parent` is the only hierarchy field. `relations.blocking`/`relations.blocked_by` are the dependency graph edges (equivalent to PRD §12.3's mermaid graph), and they cross workstreams freely (e.g. a WS6 Story can be `blocked_by` a WS4 Story or an `H-*` human task).

## Practical recipes (jq, run from this directory)

Find one item by its PRD id:
```
jq '.items[] | select(.external_id=="T6.5")' raw-export.json
```

List every Story and its resolved Size/Agent (two-step: get options map, then map values — or just eyeball `lookups.properties` once and hardcode the handful of uuids above):
```
jq -r '.items[] | select(.type=="5491fd85-5350-4044-a42a-4a55d5bfc4ec") | "\(.external_id)\t\(.properties.size)\t\(.properties.agent)"' raw-export.json
```
(Size `5b8fc47d-0e3b-4b8a-8676-f27da91cee32`=M, `06256c83-cf1c-4d78-95eb-48bb4e432bfe`=S, `a0169ed6-5d03-4c06-b050-8d082e6ab456`=L.)

Find everything that blocks a given item (reverse lookup — scan `blocking` arrays rather than trust the item's own `blocked_by`, which is already populated and preferred):
```
jq -r '.items[] | select(.relations.blocked_by[]? == "e1e0cf95-00ad-4678-bf16-861dca4c1713") | .external_id' raw-export.json
```

Reconstruct one Epic's full subtree: filter by `parent` transitively, or just read the matching section of `abha-project-backup.md` — the markdown is already walked in this order and is almost always faster for a human-style question than writing jq.

Count items by type:
```
jq -r '.items | group_by(.type) | map("\(.[0].type): \(length)") | .[]' raw-export.json
```
(Epic `43ce0410-f055-4e39-a7ea-5a54db287dd4`=12, Feature `e3188277-fde1-4d2f-918c-75a74b34cf4a`=45, Design `313851a8-27cd-48c2-a889-9ca32587191c`=45, Story `5491fd85-5350-4044-a42a-4a55d5bfc4ec`=75, Task `f8cad830-3464-4443-8f84-42a1c7114e31`=28.)

## `abha-project-backup.md` structure

Rendered in PRD order (by `sequence_id` within each parent), one heading per item, depth = nesting depth capped at H6:
```
## WS6 - Parent & Teacher Loops            <- Epic (H2)
### F6.1 - Section-insights agent (A4)     <- Feature (H3)
#### D6.1 - A4 section-insights agent design  <- Design (H4)
#### T6.5 - Section-insights agent A4 ...     <- Story (H4, sibling of the Design under the same Feature)
```
Each item's block is: heading → one metadata line (`**Type:** ... | **Size:** ... | **Cycle:** ...` etc., only the fields that apply to that type) → the full description (BDD Given/When/Then scenarios kept as fenced code blocks) → `**Blocks:**` / `**Blocked by:**` lines naming related items by their full `name` (already includes the PRD id) → a `---` separator. All property/cycle/label UUIDs are pre-resolved to names — there are no bare UUIDs anywhere in this file.

## Important caveats for a future session

1. **This is a frozen snapshot**, not a live view. If asked about *current* Plane state, this file may be stale — check with the live `mcp__plane__*` tools first if they're available in that session; fall back to this backup only if Plane is unreachable or gone.
2. **UUIDs in `raw-export.json` are not reusable** if the data is ever re-imported into a new Plane project/workspace — a fresh import will mint new ids for everything. Any re-import script should key off `external_id` (the PRD task id) for idempotency, not the old Plane `id`.
3. **The PRD and CLAUDE.md remain authoritative.** This backup records how `docs/Abha-PRD-v1.2.md` and `docs/CLAUDE-v1.2.md` were decomposed into Plane artifacts (Epics/Features/Designs/Stories/Tasks, BDD acceptance criteria, sprint/cycle assignment, dependency graph) — it is a derived planning artifact, not a new source of requirements. If this backup and the PRD ever disagree, the PRD wins.
4. **All 205 items were in `Backlog` state** at export time — no work had started yet, so there is no completion/progress data to preserve here (nothing to lose on that front).
