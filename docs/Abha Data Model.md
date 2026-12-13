Abha PoC · T0.2 · packages/db

# Abha Data Model

Every table in `packages/db`, grouped by the domain it serves and drawn from the actual Drizzle schema — not the PRD prose. Verified by generating and applying this exact schema against a real Postgres database on 13 Dec 2026.

**35**tables

**27**under row-level security

**8**global, shared across schools

**6**domains

Tenant-scoped — carries `school_id`, RLS-enforced

Global — shared content, no per-row RLS

`PK` primary key `FK` foreign key

Every table also has `created_at` / `updated_at` — omitted below for legibility

## How the domains connect

School identity scopes four of the six domains directly; content is the one domain nothing is scoped to — it's shared across every school.

```mermaid
graph LR
    TEN["Tenancy & Identity"]
    CAL["Calendar & Capture"]
    CON["Content(global)"]
    LRN["Learning & Tutoring"]
    REP["Reporting"]
    OPS["Ops & Agents"]

    TEN -->|school_id scopes| CAL
    TEN -->|school_id scopes| LRN
    TEN -->|school_id scopes| OPS
    CON -->|subject / chapter / concept| CAL
    CON -->|concept / question refs| LRN
    CAL -->|lesson to extraction to plan| LRN
    LRN -->|sessions & attempts| REP
    LRN -->|runs & sessions| OPS
      
```

Tenant-scoped

## 1. Tenancy & Identity

The root of every other domain: one row per school, the people in it, and the consent ledger that gates a student from `pending_consent` to `active`.

`school``section``app_user``student``guardian_link``consent_record`

```mermaid
erDiagram
    SCHOOL {
        uuid id PK
        string name
        string board
        string city
    }
    SECTION {
        uuid id PK
        uuid school_id FK
        string grade
        string name
        string academic_year
    }
    APP_USER {
        uuid id PK
        uuid school_id FK
        enum role
        string phone_e164
        string display_name
        string locale
        string parent_pin_hash
        int pin_failed_attempts
        timestamptz pin_locked_until
    }
    STUDENT {
        uuid id PK
        uuid school_id FK
        uuid user_id FK
        uuid section_id FK
        uuid pseudo_id
        enum status
        boolean synthetic
    }
    GUARDIAN_LINK {
        uuid id PK
        uuid school_id FK
        uuid parent_user_id FK
        uuid student_id FK
        string relation
    }
    CONSENT_RECORD {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        uuid parent_user_id FK
        string consent_version
        enum action
        timestamptz otp_verified_at
        string device_hash
        string ip_hash
    }

    SCHOOL ||--o{ SECTION : scopes
    SCHOOL ||--o{ APP_USER : scopes
    SCHOOL ||--o{ STUDENT : scopes
    SECTION ||--o{ STUDENT : enrolls
    APP_USER ||--o{ STUDENT : "is account for"
    APP_USER ||--o{ GUARDIAN_LINK : "parent in"
    STUDENT ||--o{ GUARDIAN_LINK : "child in"
    STUDENT ||--o{ CONSENT_RECORD : has
    APP_USER ||--o{ CONSENT_RECORD : grants
      
```

`app_user` is identity only — per CLAUDE.md rule 2, these columns are never sent to any LLM. `parent_pin_hash` / `pin_failed_attempts` / `pin_locked_until` are an approved T0.2 addition beyond the PRD's §7 list (FR-IDC-10). `consent_record` is append-only: no `UPDATE` or `DELETE` grant exists for it at all.

Tenant-scoped

## 2. Calendar & Capture

What's scheduled, what's actually recorded, and what comes out of a lesson once the teacher has spoken: pacing, the timetable, and the audio-to-transcript pipeline.

`pacing_entry``timetable_slot``lesson``audio_object``transcript_segment``lesson_extraction`

```mermaid
erDiagram
    PACING_ENTRY {
        uuid id PK
        uuid school_id FK
        uuid section_id FK
        date date
        uuid subject_id FK
        uuid chapter_id FK
    }
    TIMETABLE_SLOT {
        uuid id PK
        uuid school_id FK
        uuid section_id FK
        smallint weekday
        smallint period
        uuid subject_id FK
        uuid teacher_user_id FK
        time start_time
        time end_time
    }
    LESSON {
        uuid id PK
        uuid school_id FK
        uuid section_id FK
        uuid subject_id FK
        uuid teacher_user_id FK
        date date
        smallint period
        enum status
        enum source
    }
    AUDIO_OBJECT {
        uuid id PK
        uuid school_id FK
        uuid lesson_id FK
        string s3_key
        real seconds_raw
        real seconds_trimmed
        timestamptz uploaded_at
        timestamptz purged_at
        string purge_receipt_hash
    }
    TRANSCRIPT_SEGMENT {
        uuid id PK
        uuid school_id FK
        uuid lesson_id FK
        int idx
        float t_start
        float t_end
        string text
        string lang
        real confidence
    }
    LESSON_EXTRACTION {
        uuid id PK
        uuid school_id FK
        uuid lesson_id FK
        int version
        jsonb payload
        string source
        string model_id
    }

    SECTION ||--o{ PACING_ENTRY : plans
    SECTION ||--o{ TIMETABLE_SLOT : schedules
    SECTION ||--o{ LESSON : hosts
    SUBJECT ||--o{ PACING_ENTRY : covers
    SUBJECT ||--o{ TIMETABLE_SLOT : covers
    SUBJECT ||--o{ LESSON : covers
    CHAPTER ||--o{ PACING_ENTRY : covers
    APP_USER ||--o{ TIMETABLE_SLOT : teaches
    APP_USER ||--o{ LESSON : teaches
    LESSON ||--o{ AUDIO_OBJECT : records
    LESSON ||--o{ TRANSCRIPT_SEGMENT : transcribes
    LESSON ||--o{ LESSON_EXTRACTION : extracts
      
```

`SECTION`, `SUBJECT`, `CHAPTER` and `APP_USER` (unshaded, no attributes shown) live in the Tenancy and Content domains — shown here only as the edges that reach in. `lesson.status` gains a `purged` value and `lesson.source` is a new column (both approved T0.2 additions, FR-CAP-11 / FR-LOOP-03) — audio itself is purged within 15 minutes of transcript commit (CLAUDE.md rule 6); only `audio_object.purged_at` remembers that it happened.

Global · no RLS

## 3. Content

NCERT curriculum, concepts, and question bank — identical for every school, so this is the one domain with no `school_id` at all.

`subject``chapter``concept``concept_edge``learning_outcome``content_chunk``question_item`

```mermaid
erDiagram
    SUBJECT {
        uuid id PK
        string code
        string name_en
        string name_hi
    }
    CHAPTER {
        uuid id PK
        uuid subject_id FK
        int number
        string title_en
        string title_hi
        string ncert_ref
    }
    CONCEPT {
        string id PK
        uuid chapter_id FK
        string name_en
        string name_hi
        string definition
        string status
        int version
    }
    CONCEPT_EDGE {
        uuid id PK
        string from_concept FK
        string to_concept FK
        string type
    }
    LEARNING_OUTCOME {
        uuid id PK
        string code
        string text
        array concept_ids
    }
    CONTENT_CHUNK {
        uuid id PK
        uuid chapter_id FK
        int page_from
        int page_to
        string text
        tsvector tsv
        array concept_ids
        enum source
    }
    QUESTION_ITEM {
        uuid id PK
        array concept_ids
        enum type
        string stem
        jsonb options
        jsonb answer
        string solution
        array hints
        enum difficulty
        enum bloom
        enum status
        enum source
    }

    SUBJECT ||--o{ CHAPTER : contains
    CHAPTER ||--o{ CONCEPT : teaches
    CHAPTER ||--o{ CONTENT_CHUNK : "excerpted in"
    CONCEPT ||--o{ CONCEPT_EDGE : "is prereq, from"
    CONCEPT ||--o{ CONCEPT_EDGE : "requires, to"
      
```

`concept.id` is the spine (ADR-05) — a text primary key like `CBSE8.MATH.CH03.C02`, enforced by a `CHECK` constraint, not a surrogate UUID. The `concept_ids` arrays on `learning_outcome`, `content_chunk` and `question_item` are format-checked but *not* foreign keys — Postgres can't enforce a reference into an array column, so no relationship is drawn for them. `content_chunk.tsv` is a stored generated `tsvector` column with a GIN index, confirmed working against real NCERT-style text.

Tenant-scoped

## 4. Learning & Tutoring

Where a student's evening actually happens: the revision plan handed to them, the tutor chat itself, and what their attempts say about their mastery.

`revision_plan``student_plan``tutor_session``tutor_turn``attempt``mastery``photo_object``grade_result`

```mermaid
erDiagram
    PHOTO_OBJECT {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        string s3_key
        boolean exif_stripped
        timestamptz delete_after
        timestamptz graded_at
    }
    REVISION_PLAN {
        uuid id PK
        uuid school_id FK
        uuid section_id FK
        date date
        uuid subject_id FK
        jsonb payload
        enum status
    }
    STUDENT_PLAN {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        uuid revision_plan_id FK
        jsonb payload
        timestamptz opened_at
        timestamptz completed_at
    }
    TUTOR_SESSION {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        timestamptz started_at
        string context_packet_hash
        enum mode
    }
    TUTOR_TURN {
        uuid id PK
        uuid school_id FK
        uuid session_id FK
        enum role
        string content
        uuid image_object_id FK
        string model_id
        string router_reason
        jsonb guardrail
        jsonb tokens
        int latency_ms
        boolean flagged
    }
    ATTEMPT {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        uuid question_item_id FK
        array concept_ids
        boolean correct
        int hints_used
        int ms_taken
        string source
    }
    MASTERY {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        string concept_id FK
        real score
        int n_attempts
    }
    GRADE_RESULT {
        uuid id PK
        uuid school_id FK
        uuid attempt_id FK
        enum method
        boolean correct
        real partial
        string first_wrong_step
        string misconception_tag
        real confidence
        uuid overridden_by
    }

    STUDENT ||--o{ PHOTO_OBJECT : uploads
    SECTION ||--o{ REVISION_PLAN : "generated for"
    SUBJECT ||--o{ REVISION_PLAN : covers
    STUDENT ||--o{ STUDENT_PLAN : receives
    REVISION_PLAN ||--o{ STUDENT_PLAN : personalizes
    STUDENT ||--o{ TUTOR_SESSION : starts
    TUTOR_SESSION ||--o{ TUTOR_TURN : contains
    PHOTO_OBJECT ||--o{ TUTOR_TURN : "attached to"
    STUDENT ||--o{ ATTEMPT : makes
    QUESTION_ITEM ||--o{ ATTEMPT : "answered in"
    STUDENT ||--o{ MASTERY : "tracked for"
    CONCEPT ||--o{ MASTERY : "measured on"
    ATTEMPT ||--o{ GRADE_RESULT : "graded as"
      
```

`mastery.concept_id` is a real foreign key straight into `concept.id` — the one place in this domain where the spine is enforced, not just checked. `grade_result` (v1.1, A3's output) never writes mastery directly, per CLAUDE.md rule 12 — mastery arithmetic sits outside any agent's reach.

Tenant-scoped

## 5. Reporting

The nightly outputs a parent or teacher actually sees: the digest, the section heat-map, and the facts the digest is built from.

`parent_digest``section_heatmap``digest_facts`

```mermaid
erDiagram
    PARENT_DIGEST {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        date date
        string locale
        string text
        string delivered_via
        timestamptz delivered_at
    }
    SECTION_HEATMAP {
        uuid id PK
        uuid school_id FK
        uuid section_id FK
        date date
        jsonb payload
        string summary_text
    }
    DIGEST_FACTS {
        uuid id PK
        uuid school_id FK
        uuid student_id FK
        date date
        jsonb payload
    }

    STUDENT ||--o{ PARENT_DIGEST : "summarized for"
    STUDENT ||--o{ DIGEST_FACTS : "computed for"
    SECTION ||--o{ SECTION_HEATMAP : "summarized for"
      
```

`digest_facts` (v1.1, A4's output) feeds `parent_digest` generation in the pipeline, but there's no foreign key between them — same student and date is the only link the schema enforces.

Mostly tenant-scoped

## 6. Ops & Agents

What it cost, what got flagged, and the trajectory of every agent run — the operational ledger behind everything above.

`provider_call``flag``agent_run``agent_step``eval_run`

```mermaid
erDiagram
    PROVIDER_CALL {
        uuid id PK
        uuid school_id FK
        string provider
        string model
        string purpose
        string pseudo_id
        string request_hash
        int tokens_in
        int tokens_cached
        int tokens_out
        real audio_s
        int latency_ms
        numeric cost_usd
        numeric cost_inr
        boolean ok
        string error
    }
    FLAG {
        uuid id PK
        uuid school_id FK
        enum type
        jsonb ref_ids
        enum status
    }
    AGENT_RUN {
        uuid id PK
        uuid school_id FK
        string agent_id
        string agent_version
        string trigger
        string pseudo_id
        uuid section_id FK
        enum status
        int steps
        numeric cost_inr
        int latency_ms
        string fallback_reason
    }
    AGENT_STEP {
        uuid id PK
        uuid school_id FK
        uuid agent_run_id FK
        int idx
        enum kind
        string model_id_or_tool_name
        string args_hash
        int result_bytes
        jsonb tokens
        numeric cost_inr
        int latency_ms
        boolean is_error
    }
    EVAL_RUN {
        uuid id PK
        string suite
        string commit_sha
        jsonb metrics
        timestamptz started_at
    }

    SCHOOL ||--o{ PROVIDER_CALL : "billed to"
    SCHOOL ||--o{ FLAG : "raised in"
    SCHOOL ||--o{ AGENT_RUN : "run for"
    SECTION ||--o{ AGENT_RUN : "scoped to"
    AGENT_RUN ||--o{ AGENT_STEP : "trajectory of"
      
```

`eval_run` is the one table in this domain that's global, not tenant-scoped — evals never run against real student data (CLAUDE.md rule 13), so it has no edges into the rest of the schema at all. `provider_call` and `agent_run` carry `pseudo_id` as an opaque string, never a foreign key to `student` — the cost ledger and agent trace stay pseudonymous by construction.

Generated from `packages/db/src/schema/*.ts` as implemented for Plane T0.2, verified against real Postgres on 13 Dec 2026 — not hand-drawn from the PRD.

School-level row-level security only; role-level isolation (parent ↔ child, section ↔ section) is deferred to T7.4.