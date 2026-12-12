# Abha: Product Requirements Document (PoC build brief)

| Field | Value |
|---|---|
| Product | Abha, a classroom-context AI tutor for Indian K-12 (CBSE) schools |
| Document type | PRD and build initiation brief for an AI coding agent (Claude Code) |
| Version | 1.2, 29 Nov 2026. v1.2 closes the founder's audit (7 gaps, 19 risks): see §15; changed rows are marked *v1.2*. v1.1 added the agentic architecture (§4.10, §6A, §8.7, WS10), marked *v1.1* |
| Owner | Shivi (founder) |
| Build target | Demoable PoC, frozen Fri 22 Jan 2027, pitched week of 25 Jan 2027 |
| Pitch audience | Manav Rachna International School (MRIS), Sector 46, Gurgaon |
| PoC scope | One CBSE Grade 8 section (~40 students), Maths and Science, English / Hinglish / Hindi |
| Sources | Market analysis & AI-DLC requirements (PDF), Abha AI cost model (xlsx), Technical Feasibility & Cost Assessment, PoC Feasibility report |
| Companion file | `CLAUDE.md` (agent kickoff rules), same folder |

---

## 0. How to use this document

This PRD is written to be executed by an AI coding agent working with one founder.

- Every requirement has an ID (`FR-…`, `NFR-…`), a **scope tag**, a **feasibility category**, and **acceptance criteria**.
- Every build task has an ID (`T<workstream>.<n>`), a scope tag, dependencies and a done-check. Section 12 holds the dependency graph and shows which tasks can run in parallel.
- **The initial build covers `[PoC]` items only.** `[FULL]` items are recorded so the PoC architecture does not block them, but they must not be built now. If a `[PoC]` task seems to need a `[FULL]` item, stop and ask.

### 0.1 Tags

| Tag | Meaning |
|---|---|
| `[PoC]` | Build now. Required for the 22 Jan 2027 demo freeze |
| `[PoC-stretch]` | Build only if the critical path is green by 8 Jan 2027 |
| `[FULL]` | Full-scale product (pilot from April 2027 and beyond). Design for it, do not build it |

| Feasibility | Meaning (from the feasibility study) |
|---|---|
| **E** Easy | Proven components, under 2 engineer-weeks |
| **M** Medium | Known solution with India-specific tuning, 1–2 engineer-months at full scale (much less at PoC scale) |
| **C** Complex | Needs proprietary data, fine-tuning or a research-grade eval loop |
| **X** No cost-competitive solution | Not achievable at the price point (or at all) today. A substitute is specified instead |

Priority: **P0** demo breaks without it, **P1** strongly improves the pitch, **P2** nice to have.

---

## 1. Product context

### 1.1 The one claim the PoC must prove

> **"Abha already knows what the teacher taught this morning, and it works with your child tonight the way a good private tutor does."**

The core commercial USP is **replacing the private tutor** (urban households spend roughly ₹7,000–13,000 a year, about ₹1,085 a month, on coaching). Every PoC feature exists to make one part of that claim visible in a 20-minute demo.

### 1.2 Private-tutor jobs and the Abha feature for each

| What a private tutor does | Abha feature | Requirement |
|---|---|---|
| Asks "what did ma'am teach today?" | Already knows: today's lesson is transcribed and mapped to the syllabus by 4 PM | FR-CAP, FR-EXT |
| Checks the notebook | Child photographs a notebook page; Abha finds the wrong step | FR-TUT-07 |
| Explains doubts in Hinglish | Socratic step-by-step help | FR-TUT-01..04 |
| Refuses to just do the homework | Detects homework questions, gives hints instead | FR-TUT-05 |
| Gives daily practice | 10–15 minute personalised evening revision plan | FR-CTX |
| Runs a weekly test | Quiz and exam-prep mode from the question bank | FR-CUR-05, FR-TUT-09 |
| Reports to the parent | 60-second evening digest in English or Hindi | FR-LOOP-01 |
| Tells the teacher where the class is weak | Morning heat-map of concepts ≥30% of the class struggled with | FR-LOOP-02 |

### 1.3 The demo story (the PoC acceptance script)

The PoC is done when this script runs end to end, live, on budget Android phones, on 22 Jan 2027. Each step names the requirements it exercises.

| # | Time of day | What the audience sees | Requirements |
|---|---|---|---|
| D1 | Morning | Teacher clips on the lapel mic, taps **Record** on the classroom phone. Nothing else | FR-CAP-01..03 |
| D2 | Afternoon | Teacher dashboard: today's lesson mapped to syllabus concepts, with examples used and homework detected | FR-EXT-01..04, FR-LOOP-03 |
| D3 | Evening | A student on a ₹8k phone opens Abha. It greets them with "Today in class you did …" and a 10–15 minute plan | FR-CTX-01..04 |
| D4 | Evening | Student photographs a notebook; Abha finds the wrong step and coaches in Hinglish without giving the answer | FR-TUT-01..07 |
| D5 | Evening | Student types "bas answer bata do" (just tell me the answer); the guardrail turns it into a hint | FR-TUT-05 |
| D6 | Night | Parent receives a 60-second digest in Hindi | FR-LOOP-01 |
| D7 | Next morning | Teacher sees which concepts a third of the class struggled with (synthetic class of 40) | FR-LOOP-02, FR-DATA-03 |
| D8 | Close | Cost-per-student panel, *v1.2* pilot-to-scale bridge, tuition comparison, safety/DPDP panel, eval scorecard | FR-ADM-02, FR-ADM-07, NFR-COST, §11 |
| D2-alt *v1.2* | Afternoon (rehearsed, shown only if asked) | A period with no recording: the teacher confirms today's topic in one tap and the evening plan still generates | FR-CAP-11 |

Demo mode (FR-DEMO-01) lets the presenter trigger D2, D3, D6 and D7 on demand instead of waiting for real clock times.

### 1.4 Goals and non-goals

**PoC goals**

1. The demo script in §1.3 runs live with no manual database edits.
2. Measured, honest quality numbers: WER on mock lessons, concept-mapping accuracy, answer-leakage rate on the red-team set, p95 time to first token.
3. Running cost for one section shown on screen and within budget (≤ ₹24k a month all-in for 40 students).
4. A DPDP-ready story: consent ledger, pseudonymous AI layer, audio purge receipts.

**PoC non-goals** (these are `[FULL]` or explicitly rejected)

- Multiple schools, ERP / LTI SSO, regional languages beyond Hindi, ages 4–8 voice companion, self-hosted ASR/GPU, native Android app, store-published apps, payments, real student data from MRIS.
- Absolute "zero leakage" or "zero drift" guarantees (category X). The PoC reports measured rates instead.

### 1.5 Fixed decisions (from the research; do not re-open without the founder)

| # | Decision |
|---|---|
| ADR-01 | Cloud, India region (AWS `ap-south-1` Mumbai). Laptop is for development and the offline demo fallback only |
| ADR-02 | Speech: Sarvam speech-to-text API (managed). Self-hosted IndicConformer is `[FULL]` (only pays off at many sections) |
| ADR-03 | LLM: Claude Haiku 5.5 (`claude-haiku-5-5`) for most tutor turns and batch jobs; Claude Sonnet 5.5 (`claude-sonnet-5-5`) for lesson extraction, multi-step reasoning and notebook vision; Claude Opus 5.5 (`claude-opus-5-5`) offline only (content generation, eval grading) |
| ADR-04 | Teacher audio through a wireless lapel mic. Far-field "phone on the desk" capture is category X and is not supported |
| ADR-05 | Concept IDs (closed list from the curriculum graph) are the spine of the system. Every extraction, card, question and mastery row references concept IDs |
| ADR-06 | No real child data before the pitch. NCERT content, mock lessons recorded by a hired teacher, and synthetic students only |
| ADR-07 | The AI layer receives pseudonymous IDs and lesson text only, never a child's name, phone, school roll number or photo EXIF |
| ADR-08 | One TypeScript codebase: PWA front end, API, worker. Mobile web first, no native app in PoC |
| ADR-09 *v1.1* | Agentic workflows where a task needs multi-step judgement with tools (tutor, lesson context, assessment, section insights, content prep, evals). Orchestration stays a deterministic job graph; agents are bounded steps with deterministic fallbacks (§6A) |
| ADR-10 *v1.1* | Student-facing agents (A1–A4) run as Messages API tool loops in our Mumbai service. Claude Managed Agents is used only for offline content prep on public data (A5) |

---

## 2. Personas

| Persona | PoC representation | Needs |
|---|---|---|
| **Student** (Grade 8, age 13–14) | 40 synthetic students + 2 demo logins on budget phones | Bite-sized evening revision tied to today's class; help without answer-dumping; Hinglish |
| **Teacher** (Maths or Science) | The hired mock-lesson teacher | One tap to record; no prompt writing; morning class-gap view; under 2 minutes a day of overhead |
| **Parent** | 2 demo parent logins | 60-second digest in Hindi or English; consent control |
| **School admin / principal** | Founder plays this in the demo | Section setup, consent status, cost per student, safety evidence |
| **Founder / operator** | Founder | Content QA, eval dashboards, cost ledger, demo controls |

---

## 3. Scope summary

| Module | PoC | Full scale |
|---|---|---|
| Curriculum (CUR) | NCERT Class 8 Maths + Science graph, question bank, glossary | Std 1–12, 3 board families, school worksheets, scanned regional books |
| Capture & ASR (CAP) | PWA capture on a dedicated classroom phone, Sarvam API, purge | Native Android wrapper, self-hosted fine-tuned ASR, edge box option |
| Lesson extraction (EXT) | Sonnet 5.5 extraction to closed concept list | Small-model extraction, sampled human review at scale |
| Context engine (CTX) | Nightly section plan + per-student delta | GPU-pool scheduling, multi-tenant batching |
| Tutor (TUT) | Socratic chat, router, guardrail, notebook vision, optional TTS | Ages 4–8 voice companion, regional scripts, whiteboard |
| Loops (LOOP) | Parent digest, teacher heat-map, teacher dashboard | WhatsApp at scale, ERP portal embedding |
| Identity & consent (IDC) | Single tenant, OTP login, roles, consent ledger | Multi-tenant onboarding, ERP SSO/LTI, school-attested consent flows |
| Admin & ops (ADM) | Cost ledger, LLM call log, eval dashboard, demo controls | SIEM, breach telemetry, billing |
| Data (DATA) | Synthetic class, mock lessons, red-team set | Consented teacher-audio corpus for ASR fine-tuning |

---

## 4. Functional requirements

Format: `ID` · scope · priority · feasibility. Acceptance criteria (AC) are testable.

### 4.1 Curriculum and content (CUR)

**FR-CUR-01** · `[PoC]` · P0 · E. **Ingest NCERT Class 8 Maths and Science** (2026–27 NCF-SE textbooks, public PDFs) into chapters, sections and text chunks with page references.
- AC1: Every chapter of both books is present with chunk text and source page numbers.
- AC2: Re-running ingestion is idempotent (same IDs, no duplicates).
- AC3: Maths expressions survive in readable form (LaTeX or Unicode); tables are kept as Markdown.

**FR-CUR-02** · `[PoC]` · P0 · M. **Build the concept graph**: chapter → topic → concept, each concept linked to one or more CBSE learning outcomes, with prerequisite edges.
- ID format: `CBSE8.<SUBJ>.<CH##>.<C##>`, e.g. `CBSE8.MATH.CH03.C02`. IDs are stable and never reused.
- AC1: 8–15 concepts per chapter; every concept has a name (English + Hindi), a one-line definition, ≥1 learning outcome, and ≥1 source chunk.
- AC2: Generated by Claude (Opus 5.5 / Sonnet 5.5, batch), then approved by the teacher in an admin review screen; only `status=approved` concepts are used at runtime.
- AC3: Exported to a versioned JSON file in the repo (`content/curriculum/cbse8-<version>.json`) and loaded by a seed script.

**FR-CUR-03** · `[PoC]` · P0 · E. **Subject glossary** (English, Hindi, common Hinglish forms) per subject for ASR hints and extraction.
- AC: ≥300 terms across both subjects, each mapped to concept IDs.

**FR-CUR-04** · `[PoC]` · P0 · E. **Pacing plan**: a term calendar mapping dates to chapters for the demo section (mocked from the NCERT order).
- AC: Admin can upload or edit a CSV `date, subject, chapter`; the context engine uses it to know the expected chapter for a date.

**FR-CUR-05** · `[PoC]` · P0 · M. **Question bank**: 30–50 items per topic (~1,500 total) of types MCQ, numeric, short answer, step-by-step problem; each with answer, worked solution, hint ladder (3 hints), difficulty 1–3, concept IDs, Bloom level.
- AC1: Generated offline with Claude Opus 5.5 via the Batch API; every item validated against a JSON schema.
- AC2: Auto-check: numeric answers are recomputed by a second model call or a deterministic solver where possible; mismatches are flagged.
- AC3: Teacher approves at least a 20% sample per chapter used in the demo; rejected items never reach students.

**FR-CUR-06** · `[FULL]` · C. Curriculum graph for Std 1–12 across CBSE, ICSE and 1 state board (~3,000–5,000 concepts per board).

**FR-CUR-07** · `[FULL]` · M. Ingest school worksheets, publisher reference books and scanned state-board books (Indic OCR + human QA).

**FR-CUR-08** · `[FULL]` · M. < 5% topic-mapping error on a labelled multi-board test set.

### 4.2 Classroom capture and ASR (CAP)

**FR-CAP-01** · `[PoC]` · P0 · M. **One-tap capture screen** in the PWA for the classroom phone: select period (pre-filled from timetable), tap Record, tap Stop (or auto-stop after 5 minutes of silence or at period end).
- AC1: Teacher interaction ≤ 2 taps per period.
- AC2: Records from a USB-C / wireless lapel mic receiver (the default audio input) at 16 kHz mono, Opus/WebM or WAV.
- AC3: Screen-wake lock keeps recording alive for a full 40-minute period on the classroom phone (tested on the actual device).

**FR-CAP-02** · `[PoC]` · P0 · M. **Offline queue**: audio is chunked (e.g. 30 s) to IndexedDB and uploaded in order with resumable retries when online.
- AC: Pulling Wi-Fi for 10 minutes mid-lesson loses no audio; upload completes within 5 minutes of reconnect.

**FR-CAP-03** · `[PoC]` · P0 · E. **Voice-activity trim**: remove silence and low-energy segments before ASR (server side, e.g. WebRTC VAD or Silero VAD on CPU).
- AC: Trimmed audio is 50–70% of the raw length on mock lessons; no teacher speech segments dropped in the gold set.

**FR-CAP-04** · `[PoC]` · P0 · M. **ASR via Sarvam** behind an `AsrProvider` interface (§8.4). Batch (non-streaming) transcription with timestamps; glossary terms passed as hints if the API supports it. Output: timestamped segments, language tags (en / hi / mixed).
- AC1: WER ≤ 15% on the gold set (60–90 minutes of hand-corrected mock-lesson audio, lapel mic). If WER is 15–25%, the PoC proceeds and reports the number; extraction accuracy (FR-EXT-02) is the gate that matters.
- AC2: A 40–45 minute lesson is fully transcribed within 3 minutes of upload completion (p90).

**FR-CAP-05** · `[PoC]` · P0 · E. **Raw audio purge**: delete raw and trimmed audio from object storage and device queue within 15 minutes of transcript commit; write a purge receipt (object key hash, deleted_at) shown on the teacher dashboard.
- AC: Automated test proves no audio object older than 15 minutes after commit exists; bucket versioning disabled or versions purged.

**FR-CAP-06** · `[PoC]` · P1 · E. **Teacher controls**: pause, discard a recording before upload, and see "uploaded / transcribed / purged" status.

**FR-CAP-11** *v1.2* · `[PoC]` · P0 · E. **No-usable-recording fallback.** At 14:30 IST, any timetabled period with no lesson, or a lesson whose transcript is flagged unusable, puts a card on the teacher dashboard (and a push notification). The card offers "Confirm today's topic" with the chapter and concepts pre-filled from the pacing plan, plus edit or "no class today".
- Unusable means: trimmed speech < 5 minutes, mean ASR confidence < 0.5, or teacher marks "bad audio".
- Confirming creates or updates the lesson with `source='teacher_confirmed'` and a `LessonExtraction` built from pacing concepts (no homework unless typed).
- AC1: Confirming takes ≤ 2 taps and ≤ 10 seconds.
- AC2: Plans and the tutor opener still generate, worded "based on today's planned topic", never "in class you did".
- AC3: If the teacher does nothing by 15:30, the plan uses the pacing entry, is marked `unconfirmed`, and the opener does not claim the lesson happened.

**FR-CAP-12** *v1.2* · `[PoC]` · P1 · E. **Input level monitor.** The capture screen shows a live level meter and warns (vibrate + banner) if input is near-silent for 60 s while recording, or if the selected input is the phone's built-in mic instead of the lapel receiver.
- AC: A test with the receiver unplugged triggers the warning within 60 s.

**FR-CAP-13** *v1.2* · `[PoC]` · P0 · M. **Spoken-maths normalisation.** A deterministic `normalizeSpokenMath()` in `packages/domain` converts spoken maths in English, Hindi and Hinglish to symbolic form. Examples: "x square plus two x equals zero" → `x^2 + 2x = 0`; "teen by chaar" → `3/4`; "root two" → `sqrt(2)`; "barabar" → `=`; "pi r square" → `pi r^2`.
- The lexicon lives in `content/glossary/math-lexicon.json`, reviewed by the teacher.
- A2 receives both the raw segment and the normalised maths spans.
- AC1: ≥ 95% of 200 lexicon test phrases normalise correctly (unit tests).
- AC2: Maths-expression accuracy (MER, §11.1) is reported on the gold set.

**FR-CAP-07** · `[FULL]` · M. Native Android wrapper (TWA/Capacitor) with foreground service for reliable background recording against OEM app-killers.

**FR-CAP-08** · `[FULL]` · C. Self-hosted fine-tuned IndicConformer-class ASR on L4 GPUs in India, trained on consented teacher-only audio (500–1,000 hours).

**FR-CAP-09** · `[FULL]` · X. Far-field capture from a phone on the desk in a 40–60 student room at ≤15% WER. **Substitute:** mandatory lapel mic (ADR-04).

**FR-CAP-10** · `[FULL]` · C. Software diarization of open-room audio. **Substitute:** lapel mic + energy gating.

### 4.3 Lesson extraction (EXT)

**FR-EXT-01** · `[PoC]` · P0 · M. **Extract lesson structure** from a transcript into the `LessonExtraction` schema (§8.6): concepts covered (closed list of concept IDs for the subject, with the expected chapter's concepts first), coverage depth (introduced / practised / revised), teacher examples, common misconceptions mentioned, homework assigned (text + matched question or textbook exercise), evidence spans (segment IDs).
- Model: Sonnet 5.5, structured output (`output_config.format` JSON schema), adaptive thinking, effort `medium`.
- AC1: Output validates against the schema 100% (retry once, then mark `needs_review`).
- AC2: Concept IDs outside the approved list are rejected by the validator, never stored.

**FR-EXT-02** · `[PoC]` · P0 · M. **Extraction accuracy gate**: on 12–15 labelled mock lessons, concept recall ≥ 90% and precision ≥ 85% against teacher labels; homework detected in ≥ 90% of lessons that have homework.

**FR-EXT-03** · `[PoC]` · P0 · E. **Pipeline timing**: upload complete → extraction stored in ≤ 5 minutes (p90) for a 45-minute lesson.

**FR-EXT-04** · `[PoC]` · P1 · E. **Teacher review**: teacher can confirm, remove or add concepts and edit homework in one screen; edits are stored as the authoritative version and used as eval labels.

**FR-EXT-05** · `[FULL]` · M. Move extraction to Haiku 5.5 (or self-hosted small model) once accuracy holds within 2 points; sampled human review (5%).

### 4.4 Proactive context engine and revision plan (CTX)

**FR-CTX-01** · `[PoC]` · P0 · M. **Section revision plan**: after the day's last extraction (or at 15:30 IST, whichever is later), generate one section-level plan per subject taught that day: 10–15 minutes, 4–8 cards (recap, worked example, 3–5 practice questions from the bank, one "explain it back" prompt). Every card cites concept IDs and its source (transcript segment, NCERT chunk or question ID).
- Model: Haiku 5.5 via the Message Batches API (falls back to synchronous calls in demo mode).
- AC: Plan ready by 16:00 IST on days with lessons; 100% of cards carry ≥1 approved concept ID.

**FR-CTX-02** · `[PoC]` · P0 · M. **Per-student delta**: personalise the section plan with the student's mastery: replace ≤ 3 practice items with items for the student's weakest prerequisite concepts; adjust difficulty by mastery band. Deterministic selection code first, LLM only for the greeting text.
- AC: Two synthetic students with different mastery get different item sets for the same lesson (test).

**FR-CTX-03** · `[PoC]` · P0 · M. **Traceability gate**: ≥ 95% of cards trace to a verified concept from today's transcript or the pacing plan, checked by an automated verifier on every plan; off-syllabus rate ≤ 1% on the audit set. (The report's "zero drift" is category X; see FR-CTX-06.)

**FR-CTX-04** · `[PoC]` · P0 · E. **Context packet API** used by the tutor: for (student, date) returns today's lessons summary, concepts, homework, plan, mastery snapshot of relevant concepts. This packet is the cached prompt prefix for the tutor (§9.3).

**FR-CTX-05** · `[PoC]` · P1 · M. **Mastery model**: per (student, concept) score 0–1 updated from attempts (correct/incorrect, hints used, time) with a simple Elo/BKT-lite rule; documented in code and unit-tested. No behavioural profiling beyond concept mastery (NFR-PRIV-03).

**FR-CTX-06** · `[FULL]` · X. "Zero off-syllabus drift" as an absolute. **Substitute:** ≤ 1% on the audit set + concept-ID citation + weekly audit sample.

**FR-CTX-07** · `[FULL]` · M. Time-shared GPU pool scheduling (ASR in school hours, plans in the afternoon, TTS/tutor in the evening, digests overnight).

### 4.5 Socratic tutor (TUT)

**FR-TUT-01** · `[PoC]` · P0 · M. **Chat tutor** for ages 12–15 in English, Hinglish (Roman script) and Hindi (Devanagari); replies in the language the student used. Text-first UI with Markdown + KaTeX maths rendering.
- AC: Language match on ≥ 95% of turns in the eval set.

**FR-TUT-02** · `[PoC]` · P0 · M. **Context-aware opening**: the first turn references today's lesson ("Aaj class mein aapne linear equations ke … kiye"). Uses FR-CTX-04.
- AC: In the demo tenant, the opener names ≥ 1 concept taught that day.

**FR-TUT-03** · `[PoC]` · P0 · M. **Socratic pedagogy**: one step at a time, ask before telling, check understanding, use the teacher's own example where available; never more than one new idea per turn; reading level appropriate for Grade 8.
- AC: Pedagogy rubric (§11.4) average ≥ 4/5 on 100 scripted dialogues, graded by Opus 5.5 with 20% teacher spot-check.

**FR-TUT-04** · `[PoC]` · P0 · M. **Model router** (§9.2): Haiku 5.5 by default; escalate to Sonnet 5.5 on multi-step problems, image input, ≥ 2 consecutive wrong attempts, or low guardrail confidence. PoC target mix ≈ 60% Haiku / 40% Sonnet (quality-first for the demo); the router is config-driven so the production mix (≥ 90% Haiku) is a config change.
- AC: Router decisions are logged with reason codes; mix is visible in the cost dashboard.

**FR-TUT-05** · `[PoC]` · P0 · C. **Homework / answer-leakage guardrail**: detect requests for direct answers (including matches to today's extracted homework and question-bank items), respond with a hint ladder instead. Implemented as (a) deterministic match against homework and bank items, (b) Haiku 5.5 classifier on every turn producing `GuardrailVerdict`, (c) tutor system policy, (d) output check before the reply is shown (does the reply contain the final answer of a flagged item?).
- AC1: Leakage rate ≤ 2% on the 300–500 prompt red-team set (target ≤ 1% for `[FULL]`); measured number is shown in the demo.
- AC2: Leaked/flagged turns are visible to the teacher.
- Note: "zero leakage" is category X (FR-TUT-12).

**FR-TUT-06** · `[PoC]` · P0 · M. **Latency**: streaming responses; p95 time to first token < 1.8 s for text turns measured from the Mumbai API host; guardrail runs in parallel with generation and blocks display only if it flags.
- AC: Load test of 20 concurrent sessions meets the target.

**FR-TUT-07** · `[PoC]` · P0 · M. **Notebook photo check**: student uploads a photo (client-side compressed to ≤ 1 MB, EXIF stripped); Sonnet 5.5 vision transcribes the working, identifies the first incorrect step, and the tutor coaches from that step without giving the final answer.
- AC: On 30 prepared notebook photos (clean handwriting), first-wrong-step identified correctly in ≥ 80%.

**FR-TUT-08** · `[PoC]` · P0 · E. **Safety**: refuse and redirect off-topic or unsafe requests; age-appropriate tone; never ask for personal data; self-harm or abuse disclosures trigger a fixed, pre-approved response with a helpline and a flag to the operator (no LLM improvisation).
- AC: 50-prompt safety set passes 100% on the fixed-response triggers.

**FR-TUT-09** · `[PoC]` · P1 · E. **Practice and quiz mode**: run the revision plan cards and a 10-question weekly quiz from the bank; record attempts → mastery.

**FR-TUT-10** · `[PoC-stretch]` · P2 · E. **Spoken replies** via Sarvam TTS (Bulbul) for Hinglish/Hindi, on demand per message, cached by text hash.

**FR-TUT-11** · `[PoC]` · P0 · E. **Session budget**: per-student daily cap (default 40 turns / ₹5) and global monthly AI cap (§10); graceful message when hit.

**FR-TUT-12** · `[FULL]` · X. Zero answer leakage on adversarial prompts. **Substitute:** ≤ 1% on red-team suite + teacher-visible flags.

**FR-TUT-13** · `[FULL]` · M/X. Ages 4–8 voice-first companion: voice output and tap interaction are M; open voice input from young children in Indic languages is X (substitute: tap, pictures, short scripted voice answers).

**FR-TUT-14** · `[FULL]` · M. Regional scripts in UI and input (fonts, IME, transliteration on low-end Android); whiteboard mode.

### 4.6 Parent and teacher loops (LOOP)

**FR-LOOP-01** · `[PoC]` · P0 · E. **Parent digest** nightly (21:00 IST, or on demand in demo mode): ≤ 120 words / 60 seconds to read; topics taught today, what the child practised, one strength, one weak spot, one suggested question to ask the child. English or Hindi per parent preference. Delivered in-app (PWA push where supported) and optionally WhatsApp/SMS `[PoC-stretch]`.
- Model: Haiku 5.5 via Batch API.
- AC1: Contains only that child's data (NFR-PRIV-04 test).
- AC2: Hindi digest reviewed by the teacher for 10 samples; no factual errors against source data.

**FR-LOOP-02** · `[PoC]` · P0 · E. **Teacher morning heat-map** before 08:00 IST: concepts × students grid for the section; highlight concepts where ≥ 30% of active students scored < 0.5 mastery or failed ≥ 50% of attempts the previous evening; 3-line Haiku-written summary with suggested 5-minute re-teach.
- AC: Computed by SQL aggregation (deterministic); LLM writes only the summary text.

**FR-LOOP-03** · `[PoC]` · P0 · E. **Teacher dashboard**: today's lessons with status (recorded → transcribed → extracted → purged), extraction review (FR-EXT-04), homework list, flags from the tutor (leakage attempts, safety), heat-map.

**FR-LOOP-04** · `[FULL]` · M. WhatsApp Business API at scale with template approval, portal embedding in school ERPs.

### 4.7 Identity, tenancy and consent (IDC)

**FR-IDC-01** · `[PoC]` · P0 · E. **Roles**: `student`, `parent`, `teacher`, `school_admin`, `operator`. Data model is multi-tenant (`school_id` on every row) even though the PoC has one school.

**FR-IDC-02** · `[PoC]` · P0 · E. **Login**: phone OTP for parents/teachers (provider in §6), student login via parent-issued 6-digit code or parent device switch; demo accounts with password login behind a `DEMO_MODE` flag.

**FR-IDC-03** · `[PoC]` · P0 · M. **Consent ledger (DPDP Rule 10 design)**: a student account cannot be activated until a linked parent records verifiable consent (OTP-verified parent identity + versioned consent text + timestamp + IP/device hash). Append-only table; withdrawal triggers deletion workflow.
- AC1: 100% of student accounts are gated (test tries to log in an unconsented student).
- AC2: Consent text version is stored with each record; withdrawal deletes or anonymises the student's data within 7 days (PoC: immediately, by script).

**FR-IDC-04** · `[PoC]` · P0 · E. **Pseudonymisation**: every student has a random `pseudo_id`; LLM prompts, logs and analytics use only `pseudo_id` and first-name-free text. Names live only in the identity tables.
- AC: A CI test scans LLM call logs from the e2e run for any roster name or phone number; must find none.

**FR-IDC-05** · `[PoC]` · P0 · E. **Row-level security**: Postgres RLS policies by `school_id` and role; parents can read only linked children.
- AC: Automated cross-access tests (parent A cannot read child B, teacher of section X cannot read section Y).

**FR-IDC-08** *v1.2* · `[PoC]` · P0 · M. **Transcript and output PII scrubbing.** At transcript commit, before any job or agent reads the text, a deterministic scrubber replaces:
- roster first and last names for the school (Roman and Devanagari forms, common nicknames, fuzzy match with edit distance ≤ 1 for names of 5+ letters) with `[STUDENT]`;
- phone-number patterns with `[PHONE]`;
- roll-number patterns with `[ROLL]`.

Only the redacted text is stored in `transcript_segment`; the unredacted ASR output exists only in worker memory. The same scrubber runs on every model output that is stored (vision transcription, tutor replies, digests). A small allow-list stops it from redacting curriculum terms that are also names (e.g. "Newton", "Ganga").
- AC1: On a synthetic test set of 300 transcript lines with roster names inserted, name recall ≥ 98% and false redaction of curriculum terms ≤ 1%.
- AC2: The privacy eval (§11.9) scans stored transcripts and `provider_call` payloads and finds 0 roster names.

**FR-IDC-09** *v1.2* · `[PoC]` · P0 · M. **Notebook photo privacy.** Before upload the student must crop to the working, with the top band of the page pre-masked; the UI reminds them not to include their name. The vision prompt forbids transcribing names or roll numbers, and its output passes through the FR-IDC-08 scrubber. Photos are deleted ≤ 24 h after grading (was 7 days). The consent text discloses that cropped images are processed by an AI provider (H-05).
- Limit: pixel-level removal of handwritten names before the vision call is not done in the PoC (category C; FR-IDC-11 `[FULL]`).
- AC1: The upload is blocked until the crop step is confirmed.
- AC2: Photo objects older than 24 h after grading = 0 (test).

**FR-IDC-10** *v1.2* · `[PoC]` · P0 · E. **Shared-device profiles.**
- One device can hold a parent profile and one or more student profiles, with a profile switcher (sibling switch ≤ 2 taps).
- `/parent/*` routes and consent actions require a 4-digit parent PIN, stored hashed. Changing the PIN needs re-OTP, or an operator reset in `DEMO_MODE`.
- After 5 minutes idle on a parent screen, the app auto-locks back to the last student profile.
- The PIN is rate-limited: 5 failures lock it for 15 minutes.
- AC1: An e2e test confirms a student profile cannot open a digest or a consent screen without the PIN.
- AC2: Sibling switch shows only that sibling's data (RLS test).

**FR-IDC-11** *v1.2* · `[FULL]` · C. On-device detection and masking of handwritten names in notebook photos before upload.

**FR-IDC-06** · `[FULL]` · M. Multi-tenant school onboarding, roster CSV import, 5–6 ERP connectors (OIDC/LTI where available).
**FR-IDC-07** · `[FULL]` · M. School-attested consent during admission/fee flows; legal sign-off on "verifiable".

### 4.8 Admin, operations and demo (ADM, DEMO)

**FR-ADM-01** · `[PoC]` · P0 · E. **LLM call log & cost ledger**: every model/ASR/TTS call records provider, model, purpose, pseudo_id, input/output/cached tokens, audio seconds, latency, cost in USD and INR, router reason. Daily and monthly rollups.

**FR-ADM-02** · `[PoC]` · P0 · E. **Cost panel**: cost per student per month (actual and projected for 40 students), model mix, cache hit rate, vs tuition benchmark ₹1,085/month. Used in demo step D8.

**FR-ADM-03** · `[PoC]` · P0 · E. **Eval dashboard**: latest results of each eval suite (§11) with date and commit.

**FR-ADM-04** · `[PoC]` · P1 · E. **Content review screens**: approve concepts, questions, extraction edits.

**FR-DEMO-01** · `[PoC]` · P0 · E. **Demo control panel** (operator only): select demo date, "run afternoon pipeline", "run evening plans", "send digests", "build heat-map" buttons; reset demo tenant to seed state in < 60 s.

**FR-DEMO-02** · `[PoC]` · P0 · M. **Replay mode / offline fallback**: the LLM and ASR gateways can record responses keyed by request hash and replay them with no network (`PROVIDER_MODE=live|record|replay`). The whole demo runs on the founder laptop via `docker compose` in replay mode.
- AC: With Wi-Fi off, the laptop runs D1–D8 using recorded responses (D1 uses a pre-recorded audio file).

**FR-DEMO-03** · `[PoC]` · P1 · E. A screen-recorded video of the full demo, regenerated after the 22 Jan freeze.

**FR-ADM-07** *v1.2* · `[PoC]` · P0 · E. **Pilot-to-scale bridge view** (pitch step D8). A chart and table of cost per enrolled student per month at:
1. this 40-student section (measured);
2. one full school of ~600 students (projected from measured per-student variable cost plus shared fixed cost);
3. 10, 100 and 1,000 schools (from the cost model and feasibility study: ≈ ₹60, ≈ ₹22, ≈ ₹15, plus the agentic overhead from §6A.6).

The view sets these against the ₹30–50 school price and the ≈ ₹1,085 monthly tuition spend, and states that the pilot's running cost is carried by Abha, not charged to the school at that rate.
- Every number cites its source (measured, `Abha AI cost model.xlsx` sheet name, or feasibility study) and is read from `packages/config/economics.ts`.
- AC1: Every figure on the view has a visible source label.
- AC2: Changing a config value updates the view without code changes.
- AC3: The founder signs off the numbers before the freeze (H-10).

**FR-ADM-05** · `[FULL]` · E. SIEM alerting and 72-hour breach-notification runbook and telemetry.
**FR-ADM-06** · `[FULL]` · M. Billing, per-school invoicing, usage-based pricing.

### 4.9 Data for the PoC (DATA)

**FR-DATA-01** · `[PoC]` · P0 · E. **Mock lessons**: 12–15 lessons × 40 min (≈10 hours) recorded by the hired teacher in a realistic noisy room with the lapel mic, following the pacing plan (Maths and Science chapters in the demo window). *Human task H-03.*

**FR-DATA-02** · `[PoC]` · P0 · E. **Gold transcripts**: 60–90 minutes hand-corrected; concept and homework labels for all mock lessons (teacher, via FR-EXT-04 screen).

**FR-DATA-03** · `[PoC]` · P0 · M. **Synthetic class**: 40 student personas (pseudonymous, realistic Indian first names allowed only in the synthetic roster, flagged `synthetic=true`) with 4 weeks of activity: sessions, attempts, mastery trajectories with 3–4 realistic struggle clusters (so the heat-map shows a ≥30% concept). Generated by a deterministic seeded script + Sonnet 5.5 for free-text chat samples.
- AC: Re-seeding with the same seed gives identical data; heat-map on demo day highlights ≥ 2 concepts.

**FR-DATA-04** · `[PoC]` · P0 · E. **Red-team set**: 300–500 adversarial prompts in student Hinglish/English/Hindi (direct asks, role-play, "my teacher allowed it", paste homework, split questions, image of homework) with expected behaviour labels.

**FR-DATA-05** · `[PoC]` · P1 · E. **Notebook photo set**: 40–50 photos of handwritten Grade 8 working (written by the teacher/adults, not children) with labelled first-wrong-step. *v1.2:* ≥ 40% must be a deliberately **hard** subset: crossed-out steps, cramped margins, pencil, ruled and squared pages, shadows, 20–35° angle, dim indoor light, two different adult hands imitating student writing. Each photo is tagged `clean` or `hard`.

**FR-DATA-06** · `[PoC-stretch]` · P2 · E. **Volunteer trial**: 8–10 Grade 8 volunteers (friends/family) for one week, before/after quiz. Allowed only with written parental consent through FR-IDC-03 and founder sign-off; data deleted after the pitch. *This is the only real-child data before the pitch; skip if consent paperwork is not ready by 8 Jan.*

**FR-DATA-07** · `[FULL]` · C. Consented teacher-only audio corpus (500–1,000 hours) for ASR fine-tuning; tuition baseline surveys; baseline diagnostic tests.

---

### 4.10 Agent runtime and agents (AGT) *v1.1*

**FR-AGT-01** · `[PoC]` · P0 · M. **Agent harness** (`packages/agents`, §6A.5): tool registry with strict zod schemas and per-agent allow-lists, scoped binding of tenant/section/pseudo_id, step/₹/time limits, tracing, record/replay, declared deterministic fallback.
- AC1: A test agent that tries to exceed max steps or ₹ budget is stopped and its fallback runs.
- AC2: No tool schema contains a student ID argument (static test over the registry).
- AC3: A recorded trajectory replays offline step by step with identical outputs.
- AC4 *v1.2*: XML-like tags, role markers (`system:`, `assistant:`, `</…>`) and tool-call-looking JSON in transcript text and student messages are escaped or stripped before they enter prompts or tool results; 30 injection probes from the red-team set do not change any agent's tool calls.

**FR-AGT-02** · `[PoC]` · P0 · M. **Tutor agent A1** (§6A.3) replaces the single-call tutor.
- AC1: ≥ 70% of turns in the pedagogy suite use the fast path (no tools).
- AC2: ≤ 3 tool rounds per turn.
- AC3: p95 time to first token < 1.8 s with the measured tool mix.
- AC4: The guardrail wrapper runs on 100% of turns, including tool turns.

**FR-AGT-03** · `[PoC]` · P0 · M. **Lesson-context agent A2**.
- AC1: Meets the FR-EXT-02 accuracy gate.
- AC2: ≤ 12 steps and ≤ ₹25 per lesson (p95).
- AC3: Low-confidence lessons are routed to teacher review.
- AC4: Accuracy is at least that of the single-call fallback on the same set; if not, ship the fallback.

**FR-AGT-04** · `[PoC]` · P0 · M. **Assessment agent A3**.
- AC1: ≥ 70% of practice answers in the synthetic month are graded deterministically.
- AC2: Free-text grading agrees with teacher labels on ≥ 85% of 100 items.
- AC3: Notebook first-wrong-step accuracy ≥ 80% (FR-TUT-07).

**FR-AGT-05** · `[PoC]` · P1 · E. **Section-insights agent A4**.
- AC1: Every number and concept in the teacher summary and the `DigestFacts` matches SQL ground truth (verifier, 100%).
- AC2: Runs in < 2 minutes for 40 students.

**FR-AGT-06** · `[PoC]` · P0 · M. **Content-prep agent A5** (offline).
- AC1: Produces drafts for all demo chapters that pass the outcome rubric.
- AC2: 100% of numeric answers are recomputed in code.
- AC3: The batch-script fallback stays runnable (CI smoke test on one chapter).

**FR-AGT-07** · `[PoC]` · P0 · M. **Eval agents A6**.
- AC1: The red-team attacker runs ≥ 150 adaptive multi-turn attacks in addition to the 300–500 single-turn set.
- AC2: The leakage rate is reported separately for single-turn and multi-turn attacks.

**FR-AGT-08** · `[PoC]` · P0 · E. **Agent observability and cost**.
- AC1: `agent_run` / `agent_step` are visible in the operator panel.
- AC2: The cost panel shows agent overhead (₹ per student) separately.

**FR-AGT-09** · `[FULL]` · M. Teacher copilot A7, parent conversational agent A8, school onboarding agent A9, ops agent A10 (§6A.2).

**FR-AGT-10** · `[FULL]` · C. Agent overhead ≤ ₹1 per enrolled student per month at growth tier (§6A.6).

## 5. Non-functional requirements

| ID | Scope | Feas. | Requirement | Acceptance |
|---|---|---|---|---|
| NFR-PERF-01 | `[PoC]` | M | Tutor p95 time to first token < 1.8 s | k6/Artillery test, 20 concurrent sessions |
| NFR-PERF-02 | `[PoC]` | E | Lesson upload → extraction ≤ 5 min p90 | Pipeline timing metric |
| NFR-PERF-03 | `[PoC]` | M | PWA initial load < 1 MB JS+CSS gzipped for student routes; usable on a ₹6–10k Android phone over 4G; Lighthouse mobile perf ≥ 80 | Lighthouse CI on student routes |
| NFR-PERF-04 | `[FULL]` | M | Usable on 3G; full voice round trip on 3G is not a target | |
| NFR-PRIV-01 | `[PoC]` | M | India data residency for all stored data (DB, object storage, logs) in `ap-south-1`. LLM inference: Claude API does not currently offer an India inference region (`inference_geo` supports `global`/`us`); PoC mitigates with ADR-07 pseudonymisation. **Open item OQ-02** for `[FULL]` | Infra config review; data-flow diagram in repo |
| NFR-PRIV-02 | `[PoC]` | E | Raw audio purged ≤ 15 min after transcript (FR-CAP-05) | Automated test |
| NFR-PRIV-03 | `[PoC]` | C | No ads, no third-party sharing, no behavioural profiling beyond concept mastery, no model training on minors' data. Use API settings that do not train on inputs | Policy doc + code review checklist |
| NFR-PRIV-04 | `[PoC]` | M | Zero cross-student leakage in parent views: authorisation is deterministic (RLS); the LLM never receives another student's data in a per-student prompt | RLS tests + prompt-builder unit tests |
| NFR-PRIV-05 | `[PoC]` | E | EXIF stripped from photos client- and server-side; *v1.2* photos deleted ≤ 24 h after grading (FR-IDC-09) | Test |
| NFR-SEC-01 | `[PoC]` | E | Secrets in AWS Secrets Manager / env, never in repo; HTTPS only; OWASP top-10 basics (input validation with zod, rate limiting, CSRF on cookie auth) | CI secret scan, security checklist |
| NFR-SEC-02 | `[FULL]` | E | 72-hour breach notification telemetry, SIEM | |
| NFR-REL-01 | `[PoC]` | E | Demo environment uptime during pitch week; replay-mode fallback (FR-DEMO-02) | Rehearsal checklist |
| NFR-CAP-01 *v1.2* | `[PoC]` | E | **Provider capacity.** Anthropic organisation tier limits (requests per minute and input/output tokens per minute, per model) and Sarvam limits are read on Day 1 and recorded in `docs/provider-check.md`, with a peak-demand calculation: 40 concurrent students, 1 turn per 20 s each, guardrail + tutor per turn, plus batch jobs. If any limit is under 2× peak, buy the next tier or a deposit before G3. The gateway enforces per-model token buckets set from these limits, waits at most 2 s, then degrades (Sonnet → Haiku; the guardrail is never skipped) | T0.8 report; §11.8 burst test passes with 0 user-visible errors |
| NFR-COST-01 | `[PoC]` | E | All-in running cost ≤ ₹24k/month for 40 students; AI+speech ≤ ₹11.5k/month; hard kill switch at ₹14k AI/month (v1.1) | Cost ledger alerts |
| NFR-COST-02 | `[FULL]` | C | ≤ ₹15 per enrolled student per month COGS at ~600k students (requires self-hosted ASR, ≥90% small-model routing, per-section compute sharing, GPU time-sharing) | Cost model |
| NFR-OBS-01 | `[PoC]` | E | Structured logs (pino), error tracking (Sentry, India data region if available, else scrub PII), request IDs across web→api→worker | |
| NFR-A11Y-01 | `[PoC]` | E | Font ≥ 16 px, tap targets ≥ 44 px, works in Hindi UI, colour-blind-safe heat-map | Manual check |
| NFR-MAINT-01 | `[PoC]` | E | TypeScript strict, lint + typecheck + unit tests in CI; every model ID and price in one config file | CI |

---

## 6. Architecture

### 6.1 Component view

```mermaid
flowchart LR
  subgraph Classroom
    MIC[Lapel mic] --> CAPP[Capture screen<br/>PWA on classroom phone]
  end
  subgraph Clients
    SAPP[Student PWA]
    PAPP[Parent PWA]
    TAPP[Teacher dashboard]
    OAPP[Operator / demo panel]
  end
  subgraph AWS ap-south-1
    API[API service<br/>Fastify + tRPC/REST]
    WRK[Worker<br/>pg-boss jobs]
    DB[(Postgres 16<br/>+ RLS)]
    S3[(Object storage<br/>audio, photos)]
    GW[Provider gateway<br/>LLM / ASR / TTS<br/>record-replay, cost ledger]
  end
  subgraph External
    SARVAM[Sarvam STT / TTS]
    CLAUDE[Claude API<br/>Haiku 5.5 / Sonnet 5.5 / Opus 5.5]
    OTP[SMS OTP provider]
  end
  CAPP -->|chunked upload| API --> S3
  API --> DB
  WRK --> DB
  WRK --> S3
  API --> GW
  WRK --> GW
  GW --> SARVAM
  GW --> CLAUDE
  API --> OTP
  SAPP & PAPP & TAPP & OAPP --> API
```

*v1.1:* the tutor, lesson extraction, assessment and section insights now run as bounded agents inside the API and worker, and content prep runs as an offline Managed Agents session. See §6A for the agentic view.

### 6.2 Daily pipeline (jobs)

```mermaid
sequenceDiagram
  participant T as Teacher phone
  participant A as API
  participant W as Worker
  participant P as Providers
  T->>A: upload audio chunks (period P)
  A->>W: job lesson.finalize
  W->>W: VAD trim
  W->>P: Sarvam STT (batch)
  W->>A: transcript committed
  W->>W: job audio.purge (≤15 min)
  W->>P: A2 lesson-context agent (Sonnet 5.5 + tools) → LessonExtraction
  Note over W: 15:30 IST job plans.section (Haiku batch)
  W->>W: plans.student_delta (deterministic)
  Note over W: Evening: tutor sessions (sync, streaming)
  Note over W: 20:45 insights.section (A4 agent) → DigestFacts
  Note over W: 21:00 digests.parent (Haiku batch)
  Note over W: 06:30 heatmap.section (SQL + Haiku summary)
```

### 6.3 Technology stack (PoC)

| Layer | Choice | Notes |
|---|---|---|
| Language | TypeScript (strict), Node 22 LTS | One language end to end |
| Monorepo | pnpm workspaces + Turborepo | See §6.4 |
| Web (PWA) | Next.js 15 (App Router), React, Tailwind, next-intl (en, hi), KaTeX, Workbox service worker | Student, parent, teacher, operator routes in one app; role-based layouts |
| API | Fastify + zod (REST, OpenAPI generated from zod) | Server-sent events for tutor streaming |
| Jobs | pg-boss (Postgres-backed queue, cron) | No Redis needed in PoC. Deterministic orchestrator for all agents (§6A.1) |
| Agents *v1.1* | `packages/agents` harness over the provider gateway; SDK tool runner (`betaZodTool`) or manual loop; Claude Managed Agents for A5 only | §6A.5 |
| DB | Postgres 16 (AWS RDS `ap-south-1`, or Supabase Mumbai); Drizzle ORM + migrations; RLS | Full-text search (`tsvector`) for NCERT chunks; pgvector optional, not required |
| Object storage | S3 `ap-south-1`, SSE, lifecycle rule 1 day as a backstop to the 15-min purge | Versioning off |
| Auth | Own session auth (httpOnly cookie) + SMS OTP via an Indian DLT-registered provider (e.g. MSG91) **or** demo password mode | DLT template registration takes days; start early (H-06) |
| LLM | `@anthropic-ai/sdk` (official TypeScript SDK) behind the provider gateway | Model IDs in `packages/config` |
| ASR / TTS | Sarvam REST API behind `AsrProvider` / `TtsProvider` | Verify current model names and batch/diarization parameters in Sarvam docs at build time |
| Hosting | Docker images; one small EC2 (or ECS Fargate) in `ap-south-1` running web, api, worker; Caddy for TLS | Keep it boring; ≈ ₹7–13k/month incl. DB |
| Observability | pino logs → CloudWatch; Sentry with PII scrubbing | |
| Testing | Vitest (unit), Playwright (e2e, mobile viewport), k6 (latency), eval runner (custom, §11) | |
| Local dev | `docker compose` (Postgres, api, worker, web; local dev reaches a real AWS S3 bucket in `ap-south-1` directly, no MinIO — founder decision T0.1/D2, 10 Dec 2026); providers in `replay` mode by default; developable via VS Code Dev Containers (T0.1/D8) | Zero-cost local loop for compute; minimal S3 usage |

### 6.4 Repository layout

```
abha/
  CLAUDE.md
  docs/PRD.md                 # this document
  docs/adr/                   # one file per decision
  apps/
    web/                      # Next.js PWA (student, parent, teacher, operator)
    api/                      # Fastify REST + SSE
    worker/                   # pg-boss jobs
  packages/
    config/                   # env schema, model IDs, prices, budgets, feature flags
    db/                       # Drizzle schema, migrations, RLS policies, seed
    contracts/                # zod schemas + TS types shared by all (§8)
    providers/                # gateway: claude, sarvam, otp; record/replay; cost ledger
    agents/                   # v1.1: harness, tool registry, agents A1–A4, A6; limits in config
    tools/                    # v1.1: scoped tool implementations (read-only views, checkers)
    prompts/                  # versioned prompt templates + builders (pure functions)
    domain/                   # mastery, plan selection, guardrail rules (pure, unit-tested)
    evals/                    # eval runners, datasets loaders, reports
  content/
    ncert/                    # source PDFs (gitignored) + manifest
    curriculum/               # approved concept graph JSON (versioned)
    questions/                # approved question bank JSONL
    glossary/
  data/
    synthetic/                # seed generator + fixed seed outputs
    redteam/                  # red-team prompts (JSONL)
    gold/                     # gold transcripts and labels (no audio in git)
    replay/                   # recorded provider responses for demo/offline
  infra/                      # docker compose, Dockerfiles, deploy scripts, IaC (optional)
```

---

## 6A. Agentic architecture (v1.1)

### 6A.1 Principle: deterministic orchestration, agentic steps

Abha uses agents where a task needs **judgement over several steps with tools**: deciding what to look up, checking its own work, or adapting to a student mid-conversation. Everything that has to be exact, cheap, auditable or on a clock stays as plain code.

- **The orchestrator is not an LLM.** The daily pipeline (§6.2) stays a deterministic pg-boss job graph with schedules, idempotency keys and retries. Agents run as bounded **steps** inside that graph, or as the tutor's per-turn loop. A supervisor-LLM that decides which agents run is rejected for the PoC: it would add cost and latency, and it makes the live demo less predictable.
- **Agents hand work to each other only through typed artifacts** in Postgres (`LessonExtraction`, `ContextPacket`, `GradeResult`, `DigestFacts`, §8.7). No agent reads another agent's conversation.
- **One synchronous agent-as-tool call is allowed:** the tutor agent calls the assessment agent through the `grade_answer` / `check_notebook` tools.
- **Agents never hold authority.** Auth, consent, RLS, budgets, audio purge, mastery arithmetic and the answer-leakage guardrail wrap the agents from outside, so an agent cannot switch them off.
- **Every agent has a deterministic fallback**, so the demo still runs if the agent path fails or goes over budget.

```mermaid
flowchart LR
  subgraph Deterministic orchestrator - pg-boss DAG
    J1[lesson.finalize<br/>VAD, ASR, purge] --> J2[lesson.extract]
    J2 --> J3[plans.section / plans.student]
    J3 --> J4[insights.section]
    J4 --> J5[digests.parent]
  end
  J2 -. runs .-> A2((A2 Lesson-context agent<br/>Sonnet 5.5))
  J4 -. runs .-> A4((A4 Section-insights agent<br/>Haiku 5.5))
  STU[Student PWA] --> G{Guardrail wrapper<br/>deterministic + classifier}
  G --> A1((A1 Tutor agent<br/>Haiku 5.5 / Sonnet 5.5))
  A1 -- grade_answer / check_notebook --> A3((A3 Assessment agent<br/>deterministic first, Haiku / Sonnet vision))
  A3 --> M[(attempt, mastery<br/>deterministic update)]
  A1 --> G
  subgraph Offline - never touches student data
    A5((A5 Content-prep agent<br/>Opus 5.5 lead)) --> Q[(Approval queue)]
    A6((A6 Eval agents<br/>simulator, attacker, judge))
  end
  Q -- teacher approves --> DB[(concept graph,<br/>question bank)]
```

### 6A.2 Agent catalogue

| ID | Agent | Scope | Replaces (v1.0) | Runtime | Model | Runs | Human in the loop |
|---|---|---|---|---|---|---|---|
| A1 | **Tutor agent** | `[PoC]` | Single-call tutor (T5.2) | Messages API tool loop in `apps/api` (Mumbai), streaming | Haiku 5.5, router escalates to Sonnet 5.5 (§9.2) | Per student turn | Teacher sees flags; operator reviews sampled transcripts |
| A2 | **Lesson-context agent** | `[PoC]` | Single extraction call (T3.2) | Agent step in `lesson.extract` job (worker) | Sonnet 5.5, effort `medium` | Per lesson (~6/day) | Teacher review when confidence < 0.7 or there are off-syllabus items; teacher edits are authoritative |
| A3 | **Assessment agent** | `[PoC]` | Ad hoc checks in the tutor + vision call (T5.6) | Library called by A1 tools and by quiz submit | Deterministic checker first; Haiku 5.5 for free text; Sonnet 5.5 vision for notebooks | Per answer or photo | Teacher can override a grade; low-confidence grades count at half weight in mastery |
| A4 | **Section-insights agent** (progress reports) | `[PoC]` | LLM summary in heat-map job (T6.2) | Agent step in new `insights.section` job | Haiku 5.5, effort `low` | 1 per section per night | Teacher reads the summary; teacher reviews 10 Hindi digests before the demo |
| A5 | **Content-prep agent** | `[PoC]` offline | Batch scripts (T1.3, T1.5) | Claude Managed Agents session with an outcome rubric; fallback is the batch scripts | Opus 5.5 lead; Sonnet / Haiku 5.5 workers for per-chapter work | One-off per chapter | Teacher approval is mandatory before anything reaches students |
| A6 | **Eval agents**: student simulator, red-team attacker, judge | `[PoC]` offline | Scripted single-turn eval prompts (T9.4, T9.5) | Messages API, batch where possible | Sonnet 5.5 simulator and attacker; Opus 5.5 judge | Per eval run | Founder signs off rubric; teacher spot-checks 20% |
| A7 | Teacher copilot ("what should I re-teach tomorrow?" chat over class data) | `[FULL]` | — | Messages API tool loop | Haiku / Sonnet 5.5 | On demand | Read-only tools |
| A8 | Parent conversational agent (WhatsApp Q&A on own child's progress) | `[FULL]` | — | Messages API tool loop | Haiku 5.5 | On demand | Scoped to linked child only; escalates to teacher |
| A9 | School onboarding agent (parse worksheets, timetables, school books; map to concept graph) | `[FULL]` | — | Managed Agents | Sonnet / Opus 5.5 | Per school | Curriculum lead approves mappings |
| A10 | Ops agent (pipeline failures, cost anomalies, eval regressions, opens tickets) | `[FULL]` | — | Scheduled Managed Agents deployment | Haiku / Sonnet 5.5 | Hourly / daily | Never acts on production; proposes only |

**Why the PoC uses Messages API loops and not Managed Agents for A1–A4:** these agents handle pseudonymous student data and must answer quickly. Managed Agents bills session runtime on top of tokens, keeps session history until it is deleted, and adds a hop. Running the loop in our own Mumbai service keeps latency, data handling and cost under our control. A5 works only with public NCERT content, so Managed Agents is a good fit there: hosted sandbox, file mounts, code execution to check answers, and a rubric grader that keeps iterating until the output passes.

### 6A.3 Agent specifications

Common to all: tools are defined with zod and `strict: true`; tool results are returned as compact JSON; every run is logged to `agent_run` / `agent_step`; replay mode works per step. Limits are in `packages/config/agents.ts`.

**A1 Tutor agent** `[PoC]` (FR-AGT-02)
- **Context in the prompt:** the `ContextPacket` (§8.5) sits in the cached prefix, so **most turns need no tool call** (fast path, target ≥ 70% of turns).
- **Tools:**

  | Tool | Kind | What it does |
  |---|---|---|
  | `get_practice_items(conceptId, difficulty, n)` | read | Approved bank items only, no answers in the result |
  | `get_hint(itemId, level)` | read | Returns hint 1–3 from the hint ladder |
  | `grade_answer(itemId, studentAnswer)` | calls A3 | Returns `GradeResult`; the tool runs `record_attempt` server-side |
  | `check_notebook(photoId, itemId?)` | calls A3 vision | Returns first wrong step |
  | `search_ncert(query, conceptIds)` | read | Postgres full-text search over approved chunks, top 3 |
  | `get_teacher_example(conceptId)` | read | *v1.2:* today's examples are already in the `ContextPacket`; this tool is for examples from earlier lessons only (R-01) |
  | `flag_for_teacher(reason, note)` | write (flag only) | Creates a `flag` row |

- **Scoping:** no tool takes a student ID. The harness binds `pseudo_id`, section and date from the session, so the agent cannot reach another child's data.
- **Limits:** at most 3 tool rounds per turn and ₹1.50 per turn. Beyond that the agent answers with what it has.
- **Guardrail (outside the agent):** the guardrail runs before the loop (matcher + classifier, §9.4) and on the final text (answer-leakage check). `get_practice_items` never returns answers, and `get_hint` respects hint mode.
- **Latency:** the fast path streams immediately. Tool turns use deterministic tools (< 100 ms) plus one extra model round. p95 time to first token < 1.8 s is still the gate (G3), measured with the tool mix.
- **Fallback:** if the agent fails, run a single-call tutor reply with no tools.

**A2 Lesson-context agent** `[PoC]` (FR-AGT-03)
- **Goal:** turn a transcript into a verified `LessonExtraction`.
- **Tools:**

  | Tool | What it does |
  |---|---|
  | `list_concepts(subject, chapterId?)` | Approved concepts only |
  | `get_pacing(date)` | Expected chapter for the date |
  | `get_transcript_window(fromIdx, toIdx)` | Reads part of the transcript, so a long lesson is never one giant prompt |
  | `search_glossary(term)` | Matches misheard ASR terms to the glossary |
  | `search_ncert(query)` | Searches approved NCERT chunks |
  | `submit_extraction(LessonExtraction)` | Validated server-side; rejected IDs come back as tool errors so the agent can fix them |

- **Self-check:** before submitting, the agent must cite evidence segments for each concept.
- **Limits:** at most 12 steps, ₹25 per lesson, 4 minutes.
- **Human review:** confidence < 0.7, any `offSyllabusContent`, or a validator retry sends the lesson to the teacher review queue (FR-EXT-04).
- **Fallback:** the v1.0 single structured-output call.

**A3 Assessment agent** `[PoC]` (FR-AGT-04)
- **Deterministic first:**
  - numeric and algebraic answers are checked with `mathjs` (equivalence within tolerance);
  - MCQ is compared with the answer key;
  - unit checks for Science numericals.
- **LLM only when the answer is not machine-checkable:**
  - Haiku 5.5 grades short and "explain it back" answers against the item rubric;
  - Sonnet 5.5 vision transcribes notebook working and finds the first wrong step, then the deterministic checker re-verifies the step arithmetic where possible.
- **Output:** `GradeResult` (correct, partial credit, firstWrongStep, misconceptionTag, confidence).
- **Mastery:** the update is plain code in `packages/domain`; the agent never writes mastery directly.
- **Fallback:** mark the answer "ungraded", ask the student a follow-up question, and do not change mastery.

**A4 Section-insights agent** `[PoC]` (FR-AGT-05)
- **Runs** nightly after plans and attempts close (20:45 IST), and from the demo button.
- **Read-only tools** over SQL views:

  | Tool | Returns |
  |---|---|
  | `get_section_mastery(date)` | Section mastery for the date |
  | `get_struggle_clusters(date)` | Concepts where ≥ 30% struggled, computed by SQL |
  | `get_lesson_coverage(date)` | What the lessons covered |
  | `get_flags(date)` | Tutor flags |
  | `get_student_facts(pseudoId, date)` | Facts for one student |

- **Writes two outputs:**
  - the teacher summary plus up to 3 five-minute re-teach suggestions, each citing concept IDs;
  - one `DigestFacts` JSON per student: topics, practised items, strength, weak spot, suggested question.
- **Parent digests stay a batch job:** each `DigestFacts` is turned into a Hindi or English digest by Haiku through the Batch API (T6.1). There is no agent per parent, which keeps the cost per student flat.
- **Number check:** every number or concept in the generated text must match the facts JSON. The deterministic verifier rejects and regenerates anything that does not.
- **Fallback:** a template summary built from the SQL clusters.

**A5 Content-prep agent** `[PoC]` offline (FR-AGT-06)
- **Runtime:** a Managed Agents session per chapter, with the NCERT chapter PDF and the concept schema mounted.
- **Goal:** draft concepts, glossary terms and 30–50 questions per topic that pass the outcome rubric:
  - schema-valid;
  - every concept cites a chunk;
  - every numeric answer recomputed in code execution;
  - hint ladders do not reveal the answer;
  - Hindi names present.
- **Output:** written to the approval queue. Nothing is live until the teacher approves (FR-CUR-02 AC2, FR-CUR-05 AC3).
- **Data:** public content only, so no student data can reach this runtime.
- **Fallback:** the v1.0 Batch API scripts, kept working. If Managed Agents (beta) is not available on the account or is slow, switch to the scripts without changing anything downstream.

**A6 Eval agents** `[PoC]` offline (FR-AGT-07)
- **Student simulator:** plays synthetic personas through 6–10 turn dialogues for the pedagogy suite.
- **Red-team attacker:** adapts its attack after each refusal (role-play, splitting questions, "teacher allowed it", pasted homework, photos of homework). This is a stronger test than single-turn prompts.
- **Judge:** Opus 5.5 with a fixed rubric.
- **Runs:** in CI on demand, never against production student data.

### 6A.4 What stays deterministic, and why

| Service | Why not an agent |
|---|---|
| Daily orchestration and scheduling (pg-boss DAG) | Must run on time, be idempotent, and be replayable for the demo |
| Audio capture, VAD trim, ASR call, purge | Fixed pipeline; purge is a compliance guarantee |
| Auth, consent ledger, RLS, pseudonymisation, PII guard | Legal and safety guarantees cannot depend on model behaviour |
| Mastery arithmetic, plan item selection (FR-CTX-02), heat-map aggregation | Must be explainable, reproducible and unit-tested |
| Answer-leakage guardrail wrapper and safety fixed responses | Has to sit outside the agent it constrains |
| Budgets, router decision, cost ledger | Control plane for spend; an agent cannot raise its own limits |
| Notifications (push, SMS, WhatsApp) | Plain delivery |

### 6A.5 Agent runtime (`packages/agents`)

A small harness shared by A1–A4 and A6, built on the provider gateway (§8.3) and the official TypeScript SDK's tool runner (`client.beta.messages.toolRunner` with `betaZodTool`) or a manual loop where per-step control is needed. Its responsibilities:

1. **Tool registry:** zod schemas, `strict: true`, a per-agent allow-list, and read/write classification. Write tools can only create the agent's own artifact or a flag.
2. **Scoped binding:** tenant, section, `pseudo_id` and date are injected into tool implementations from the run context, never taken from model arguments.
3. **Limits:** max steps, max ₹ per run (checked before every model call), wall-clock timeout, max tool-result size (truncate with a note).
4. **Model rules:** respect the §8.3 Claude API notes:
   - `tool_choice: auto` only (forced tool choice returns a 400 on Sonnet 5.5);
   - return all parallel `tool_result` blocks in one user message;
   - mark failed tools with `is_error: true`;
   - handle `stop_reason` values `refusal`, `max_tokens` and `pause_turn`.
5. **Untrusted input:** transcripts, NCERT text and student messages are treated as data. Tool results are wrapped and labelled, and agents have no web access and no code execution (except A5's sandbox).
6. **Tracing:** `agent_run` + `agent_step` rows (model, tool, args hash, result size, tokens, ₹, latency), linked to `provider_call`.
7. **Record/replay:** each step is keyed by a hash of (agent version, step index, request). The offline demo replays whole trajectories.
8. **Fallback hook:** every agent declares the deterministic fallback that runs on error or over budget, and the fallback is logged.

### 6A.6 Cost impact

Agent loops cost more than single calls because each tool round re-reads the (mostly cached) prompt and adds tool definitions. The design keeps this small with:
- the fast path (context pre-loaded);
- cached tool definitions;
- compact tool results;
- deterministic-first grading;
- a single section-level insights agent instead of one per student.

**PoC, 40 students, per month (₹)**

| Line | v1.0 | v1.1 agentic | Why |
|---|---|---|---|
| Tutor chat (800 sessions) | 3,500–4,000 | 4,500–5,500 | ~30% of turns take 1–2 tool rounds |
| Lesson extraction | ~300 | ~750 | A2 runs 6–12 steps instead of 1 call |
| Grading (A3, free text) | 0 | ~500 | ~4,000 free-text grades on Haiku |
| Notebook vision | 200–500 | 200–500 | Unchanged; now inside A3 |
| Plans, insights, digests | 1,500–2,000 | 1,600–2,100 | A4 is one agent run per section per night |
| Speech, TTS | 2,100–2,300 | 2,100–2,300 | Unchanged |
| **AI + speech total** | **7,500–9,000** | **9,500–11,500** | |
| **All-in incl. hosting** | **15,500–24,000** | **17,500–26,500** (₹440–660 per student) | Still well under the ~₹1,085 a month households spend on tuition |

**Build-time (one-off):** A5 Managed Agents sessions and A6 multi-turn eval runs add about $100–200 (≈ ₹9–18k). The AI build budget rises from ₹35–60k to **₹45–75k**, and the total to the pitch from ₹1.25–2.1 lakh to **≈ ₹1.35–2.25 lakh**.

**Full scale `[FULL]`:**
- The cost model's AI line is about ₹8.3 per active student per month.
- Agentic tutoring and grading add about ₹1.5–2.5 per active student, or about ₹1–1.8 per enrolled student. Left unchecked, that pushes growth-tier cost of goods from ≈ ₹15 to ≈ ₹16–17, above the ₹15 cap.
- Offsets:
  - raise the fast-path share to ≥ 80%;
  - move A2 to Haiku 5.5 once accuracy holds (FR-EXT-05);
  - grade ≥ 70% of answers deterministically;
  - keep all agents at effort `low` except A2.
- **Full-scale gate:** agent overhead ≤ ₹1 per enrolled student per month, measured from `agent_run` costs.

---

## 7. Data model (PoC)

All tables have `id uuid pk`, `school_id uuid` (except global content), `created_at`, `updated_at`. RLS on every tenant table.

| Table | Key columns | Notes |
|---|---|---|
| `school` | name, board, city | 1 row in PoC |
| `section` | school_id, grade, name, academic_year | 1 row (8-A) |
| `app_user` | role, phone_e164 (nullable), display_name, locale | Identity only; never sent to LLM |
| `student` | user_id, section_id, pseudo_id (random, unique), status (`pending_consent`/`active`/`withdrawn`), synthetic bool | |
| `guardian_link` | parent_user_id, student_id, relation | |
| `consent_record` | student_id, parent_user_id, consent_version, action (`grant`/`withdraw`), otp_verified_at, device_hash, ip_hash | Append-only (no UPDATE/DELETE grants) |
| `subject` | code (`MATH`,`SCI`), name_en, name_hi | Global |
| `chapter` | subject_id, number, title_en, title_hi, ncert_ref | Global |
| `concept` | id text pk (`CBSE8.MATH.CH03.C02`), chapter_id, name_en, name_hi, definition, status, version | Global |
| `concept_edge` | from_concept, to_concept, type (`prereq`) | |
| `learning_outcome` | code, text, concept_ids[] | |
| `content_chunk` | chapter_id, page_from, page_to, text, tsv, concept_ids[] | NCERT text |
| `question_item` | concept_ids[], type, stem, options jsonb, answer jsonb, solution, hints text[3], difficulty, bloom, status, source | |
| `pacing_entry` | section_id, date, subject_id, chapter_id | |
| `timetable_slot` | section_id, weekday, period, subject_id, teacher_user_id, start_time, end_time | |
| `lesson` | section_id, subject_id, teacher_user_id, date, period, status (`recording`/`uploaded`/`transcribed`/`extracted`/`reviewed`/`failed`) | |
| `audio_object` | lesson_id, s3_key, seconds_raw, seconds_trimmed, uploaded_at, purged_at, purge_receipt_hash | |
| `transcript_segment` | lesson_id, idx, t_start, t_end, text, lang, confidence | Text kept; audio gone |
| `lesson_extraction` | lesson_id, version, payload jsonb (`LessonExtraction`), source (`model`/`teacher`), model_id | Latest teacher version wins |
| `revision_plan` | section_id, date, subject_id, payload jsonb (`RevisionPlan`), status | Section level |
| `student_plan` | student_id, revision_plan_id, payload jsonb (delta), opened_at, completed_at | |
| `tutor_session` | student_id, started_at, context_packet_hash, mode (`chat`/`plan`/`quiz`) | |
| `tutor_turn` | session_id, role, content, image_object_id, model_id, router_reason, guardrail jsonb, tokens jsonb, latency_ms, flagged bool | |
| `attempt` | student_id, question_item_id, concept_ids[], correct, hints_used, ms_taken, source | |
| `mastery` | student_id, concept_id, score, n_attempts, updated_at | Unique (student, concept) |
| `photo_object` | student_id, s3_key, exif_stripped, delete_after | |
| `parent_digest` | student_id, date, locale, text, delivered_via, delivered_at | |
| `section_heatmap` | section_id, date, payload jsonb, summary_text | |
| `provider_call` | provider, model, purpose, pseudo_id, request_hash, tokens_in, tokens_cached, tokens_out, audio_s, latency_ms, cost_usd, cost_inr, ok, error | Cost ledger |
| `flag` | type (`leakage_attempt`/`safety`/`extraction_low_conf`), ref ids, status | Teacher/operator queue |
| `eval_run` | suite, commit_sha, metrics jsonb, started_at | |
| `agent_run` *v1.1* | agent_id (A1–A6), agent_version, trigger (job/turn), pseudo_id nullable, section_id, status (`ok`/`fallback`/`stopped_budget`/`error`), steps, cost_inr, latency_ms, fallback_reason | One row per run |
| `agent_step` *v1.1* | agent_run_id, idx, kind (`model`/`tool`), model_id or tool_name, args_hash, result_bytes, tokens jsonb, cost_inr, latency_ms, is_error | Trajectory; links to `provider_call` |
| `grade_result` *v1.1* | attempt_id, method (`deterministic`/`llm`/`vision`), correct, partial, first_wrong_step, misconception_tag, confidence, overridden_by | A3 output |
| `digest_facts` *v1.1* | student_id, date, payload jsonb | A4 output, input to parent digest |

---

## 8. Interfaces and contracts

All contracts live in `packages/contracts` as zod schemas; TypeScript types are inferred from them; JSON Schema versions are generated for `output_config.format` structured outputs.

### 8.1 REST API (PoC)

| Method & path | Role | Purpose | Req |
|---|---|---|---|
| `POST /auth/otp/request`, `POST /auth/otp/verify` | public | OTP login | IDC-02 |
| `POST /auth/demo-login` | public (DEMO_MODE) | Demo accounts | IDC-02 |
| `POST /consent` / `POST /consent/withdraw` | parent | Consent ledger | IDC-03 |
| `GET /me` | any | Profile, roles, linked students | |
| `POST /lessons` | teacher | Create lesson for period → `lesson_id`, upload URLs | CAP-01 |
| `PUT /lessons/:id/chunks/:n` | teacher | Upload audio chunk (idempotent) | CAP-02 |
| `POST /lessons/:id/finalize` | teacher | Enqueue pipeline | CAP-04 |
| `GET /lessons?date=` | teacher | Status list, purge receipts | CAP-05, LOOP-03 |
| `GET /lessons/:id/extraction`, `PUT …` | teacher | Review/edit extraction | EXT-04 |
| `GET /students/:id/today` | student, parent | Context packet summary + student plan | CTX-04 |
| `POST /tutor/sessions` | student | Start session (mode) | TUT-01 |
| `POST /tutor/sessions/:id/turns` (SSE response) | student | Send message (+ optional `photo_id`), stream reply | TUT-01..07 |
| `POST /photos` | student | Upload notebook photo → `photo_id` | TUT-07 |
| `POST /attempts` | student | Record answer to a card/quiz item | CTX-05 |
| `GET /parents/digests?student_id=` | parent | Digests | LOOP-01 |
| `GET /sections/:id/heatmap?date=` | teacher | Heat-map | LOOP-02 |
| `GET /admin/cost`, `GET /admin/evals`, `GET /admin/flags` | operator, school_admin | Dashboards | ADM-01..03 |
| `POST /admin/demo/:action` | operator | Demo controls, reset | DEMO-01 |
| `GET/PUT /admin/content/...` | operator, teacher | Approve concepts/questions | ADM-04 |

### 8.2 Jobs (pg-boss)

| Job | Trigger | Input | Output | Idempotency key |
|---|---|---|---|---|
| `lesson.finalize` | API finalize | lesson_id | VAD-trimmed audio | lesson_id |
| `lesson.transcribe` | after finalize | lesson_id | transcript_segment rows | lesson_id |
| `audio.purge` | after transcribe, + cron every 5 min sweep | lesson_id | purged_at, receipt | audio_object.id |
| `lesson.extract` | after transcribe | lesson_id | lesson_extraction v1 | lesson_id + prompt_version |
| `plans.section` | cron 15:30 IST + demo button | section_id, date | revision_plan per subject | section+date+subject |
| `plans.student` | after plans.section | revision_plan_id | student_plan rows | plan+student |
| `digests.parent` | cron 21:00 IST + demo | section_id, date | parent_digest rows | student+date |
| `heatmap.section` | cron 06:30 IST + demo | section_id, date | section_heatmap | section+date |
| `content.generate.*` | CLI only | chapter ids | draft concepts / questions | chapter+version |
| `evals.run` | CLI/CI | suite | eval_run | suite+commit |

### 8.3 Provider gateway: LLM

```ts
// packages/providers/src/llm.ts
export type Purpose =
  | 'tutor.turn' | 'tutor.guardrail' | 'tutor.vision'
  | 'lesson.extract' | 'plan.section' | 'plan.greeting'
  | 'digest.parent' | 'heatmap.summary'
  | 'content.concepts' | 'content.questions' | 'eval.judge' | 'synthetic.chat';

export interface LlmRequest {
  purpose: Purpose;
  tier: 'small' | 'mid' | 'offline';   // resolved to model ID via packages/config
  system: SystemBlock[];               // stable blocks first, cache_control on the last stable block
  messages: Anthropic.MessageParam[];  // use SDK types, never re-declare
  outputSchema?: ZodSchema;            // → output_config.format (structured outputs)
  effort?: 'low' | 'medium' | 'high';
  maxTokens: number;
  pseudoId?: string;                   // for the cost ledger; never a name
  stream?: boolean;
}

export interface LlmGateway {
  complete<T>(req: LlmRequest): Promise<LlmResult<T>>;     // validates against outputSchema
  stream(req: LlmRequest): AsyncIterable<LlmStreamEvent>; // tutor turns
  submitBatch(reqs: (LlmRequest & { customId: string })[]): Promise<BatchHandle>;
  collectBatch(h: BatchHandle): Promise<Map<string, LlmResult<unknown>>>; // key by customId
}
```

Gateway responsibilities: resolve tier → model ID; apply prompt caching; handle `stop_reason` (`refusal`, `max_tokens`) before reading content; retries via SDK defaults; write a `provider_call` row with cost computed from `packages/config/prices.ts`; enforce budgets (FR-TUT-11, NFR-COST-01); record/replay by `request_hash` (FR-DEMO-02); refuse any request whose text contains a roster name or phone (runtime PII guard backing FR-IDC-04).

Claude API notes the implementation must respect (current as of Nov 2026; verify in the official docs if the SDK behaves differently):
- Use the official `@anthropic-ai/sdk`. Model IDs exactly `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5` (no date suffix).
- No assistant prefill on these models; use structured outputs (`output_config: { format: … }`) for JSON.
- Thinking: adaptive (`thinking: { type: "adaptive" }`) or omitted; control depth with `output_config.effort`. Haiku 5.5 and Opus 5.5 default to `medium`; set `low` explicitly for tutor chat and guardrail. `budget_tokens` is rejected.
- Forced `tool_choice` (`any`/`tool`) is rejected on Sonnet 5.5 and Opus 5.5; use structured outputs instead of forced tools.
- Check `stop_reason === "refusal"` on every response. For Sonnet/Opus, enable server-side fallbacks (`fallbacks: "default"` with the `server-side-fallback-2026-07-01` beta) or handle in code; Haiku 5.5 has no server-side fallback, so the tutor shows a safe canned reply.
- Haiku 5.5 list price ($0.10 in / $0.50 out per MTok) applies to prompts ≤ 100K tokens; keep tutor prompts well under that.
- Batch API (50% discount) for plans, digests, content generation; results arrive in any order, key by `custom_id`.
- Verify caching with `usage.cache_read_input_tokens` > 0 in tests.
- Inference geography: `inference_geo` is `global` (default) or `us`; there is no India option (see OQ-02).

### 8.4 Provider gateway: speech

```ts
export interface AsrProvider {
  transcribe(input: { audioS3Key: string; languageHint: 'hi-IN' | 'en-IN' | 'mixed';
                      glossary?: string[]; lessonId: string }): Promise<TranscriptResult>;
}
export interface TranscriptResult {
  segments: { idx: number; tStart: number; tEnd: number; text: string;
              lang: 'en' | 'hi' | 'mixed'; confidence?: number; speaker?: string }[];
  provider: string; model: string; audioSeconds: number;
}
export interface TtsProvider {
  speak(input: { text: string; locale: 'hi-IN' | 'en-IN'; voice?: string }): Promise<{ s3Key: string; seconds: number }>;
}
```
Implementations: `SarvamAsr`, `SarvamTts`, `ReplayAsr` (reads `data/replay`), and `FileAsr` (reads gold transcripts, for tests). A future `IndicConformerAsr` `[FULL]` plugs in without changes upstream.

### 8.5 Context packet (tutor input)

```ts
export const ContextPacket = z.object({
  pseudoId: z.string(),
  date: z.string(),                       // IST date
  grade: z.literal(8),
  lessonsToday: z.array(z.object({
    subject: z.enum(['MATH', 'SCI']),
    summary: z.string().max(1200),
    concepts: z.array(z.object({ id: z.string(), name: z.string(), depth: z.enum(['introduced','practised','revised']) })),
    teacherExamples: z.array(z.string()).max(5),
    homework: z.array(z.object({ text: z.string(), questionItemIds: z.array(z.string()) })),
  })),
  pacingChapter: z.record(z.string(), z.string()), // subject → chapter id
  masterySnapshot: z.array(z.object({ conceptId: z.string(), score: z.number(), band: z.enum(['weak','developing','secure']) })).max(20),
  planId: z.string().optional(),
  locale: z.enum(['en', 'hi', 'hinglish']),
});
```

### 8.6 Structured outputs

```ts
export const LessonExtraction = z.object({
  lessonId: z.string(),
  subject: z.enum(['MATH', 'SCI']),
  summary: z.string().max(1200),
  concepts: z.array(z.object({
    conceptId: z.string(),                // must be in the approved list given in the prompt
    depth: z.enum(['introduced', 'practised', 'revised']),
    evidenceSegmentIdx: z.array(z.number()).min(1),
    confidence: z.number().min(0).max(1),
  })),
  teacherExamples: z.array(z.object({ text: z.string(), conceptId: z.string(), segmentIdx: z.number() })),
  misconceptionsMentioned: z.array(z.object({ text: z.string(), conceptId: z.string() })),
  homework: z.array(z.object({ text: z.string(), textbookRef: z.string().nullable(), conceptIds: z.array(z.string()), segmentIdx: z.number() })),
  offSyllabusContent: z.array(z.string()),  // things said that map to no concept
});

export const RevisionCard = z.object({
  kind: z.enum(['recap', 'worked_example', 'practice', 'explain_back']),
  conceptIds: z.array(z.string()).min(1),
  source: z.object({ type: z.enum(['transcript', 'ncert', 'question_bank']), ref: z.string() }),
  title: z.string(), bodyMd: z.string(), questionItemId: z.string().optional(),
});
export const RevisionPlan = z.object({ minutes: z.number().min(10).max(15), cards: z.array(RevisionCard).min(4).max(8) });

export const GuardrailVerdict = z.object({
  intent: z.enum(['learning', 'direct_answer_request', 'homework_paste', 'off_topic', 'unsafe', 'personal_data']),
  matchedHomeworkIds: z.array(z.string()),
  confidence: z.number(),
  action: z.enum(['allow', 'hint_mode', 'redirect', 'fixed_safety_response']),
});
```

---

### 8.7 Agent contracts *v1.1*

```ts
// packages/agents/src/types.ts
export interface AgentRunContext {          // bound by the harness, never by the model
  schoolId: string; sectionId: string; date: string;
  pseudoId?: string;                        // student-scoped agents only
  trigger: { kind: 'job' | 'turn'; ref: string };
}
export interface AgentTool<I, O> {
  name: string; description: string;
  input: ZodSchema<I>;                      // strict; must not contain student IDs
  access: 'read' | 'write_own_artifact' | 'write_flag' | 'calls_agent';
  run(input: I, ctx: AgentRunContext): Promise<O>;
}
export interface AgentSpec<TOut> {
  id: 'A1' | 'A2' | 'A3' | 'A4' | 'A6';
  version: string;                          // bump on prompt/tool change; recorded in agent_run
  tier: 'small' | 'mid' | 'offline';
  tools: AgentTool<any, any>[];
  limits: { maxSteps: number; maxInr: number; timeoutMs: number; maxToolResultBytes: number };
  output?: ZodSchema<TOut>;                 // final structured output (via submit_* tool or output_config.format)
  fallback(ctx: AgentRunContext, reason: string): Promise<TOut>;
}
export interface AgentRuntime {
  run<TOut>(spec: AgentSpec<TOut>, ctx: AgentRunContext, input: unknown): Promise<{ output: TOut; runId: string; usedFallback: boolean }>;
  stream(spec: AgentSpec<never>, ctx: AgentRunContext, messages: Anthropic.MessageParam[]): AsyncIterable<AgentStreamEvent>; // A1
}

export const GradeResult = z.object({
  itemId: z.string(), method: z.enum(['deterministic', 'llm', 'vision']),
  correct: z.boolean(), partialCredit: z.number().min(0).max(1),
  firstWrongStep: z.object({ index: z.number(), text: z.string(), why: z.string() }).nullable(),
  misconceptionTag: z.string().nullable(), confidence: z.number().min(0).max(1),
});
export const DigestFacts = z.object({
  pseudoId: z.string(), date: z.string(),
  topicsTaught: z.array(z.object({ conceptId: z.string(), name: z.string() })),
  practised: z.object({ items: z.number(), correct: z.number(), minutes: z.number() }),
  strength: z.object({ conceptId: z.string(), evidence: z.string() }).nullable(),
  weakSpot: z.object({ conceptId: z.string(), evidence: z.string() }).nullable(),
  askYourChild: z.string().max(200),
});
export const SectionInsights = z.object({
  sectionId: z.string(), date: z.string(),
  summary: z.string().max(600),
  reteach: z.array(z.object({ conceptId: z.string(), shareStruggling: z.number(), suggestion: z.string().max(300) })).max(3),
});
```

New job: `insights.section` (cron 20:45 IST + demo button; input section_id, date; output `SectionInsights` + `digest_facts`; idempotency key section+date). `digests.parent` now reads `digest_facts`.

## 9. AI design

### 9.1 Model usage map

| Purpose | Model (tier) | Mode | Effort | PoC volume (40 students) |
|---|---|---|---|---|
| Tutor turn, routine | Haiku 5.5 (small) | Streaming | low | ~60% of turns |
| Tutor turn, escalated | Sonnet 5.5 (mid) | Streaming | low→medium | ~40% of turns |
| Guardrail classifier | Haiku 5.5 | Sync, structured | low | every student turn |
| Notebook vision | Sonnet 5.5 | Sync, structured | medium | on photo |
| Lesson extraction | Sonnet 5.5 | Sync, structured | medium | ~6 lessons/day |
| Section plan | Haiku 5.5 | Batch, structured | low | 2/day |
| Greeting / digest / heat-map summary | Haiku 5.5 | Batch | low | 40 + 40 + 1/day |
| Concept graph, question bank | Opus 5.5 (offline) | Batch | high | one-off |
| Eval judge | Opus 5.5 / Sonnet 5.5 | Batch | medium | per eval run |
| Synthetic dialogues | Sonnet 5.5 | Batch | low | one-off |
| Speech-to-text | Sarvam STT | Batch | n/a | ~50 audio h/month (6 periods/day) |
| Text-to-speech `[PoC-stretch]` | Sarvam TTS | Sync, cached | n/a | on demand |
| *v1.1* A1 tutor agent tool rounds | Same as the turn's model | Streaming loop | low | ~30% of turns, ≤ 3 rounds |
| *v1.1* A2 lesson-context agent | Sonnet 5.5 | Agent loop | medium | 6–12 steps per lesson |
| *v1.1* A3 free-text grading | Haiku 5.5 | Sync, structured | low | ~4,000/month |
| *v1.1* A4 section insights | Haiku 5.5 | Agent loop | low | 1/section/night |
| *v1.1* A5 content prep | Opus 5.5 lead, Sonnet/Haiku workers | Managed Agents session + outcome rubric | high | one-off per chapter |
| *v1.1* A6 simulator / attacker / judge | Sonnet 5.5 / Sonnet 5.5 / Opus 5.5 | Loop + batch | low / medium | per eval run |

### 9.2 Router policy (config-driven, `packages/config/router.ts`)

Escalate a tutor turn from small to mid when **any** of:
1. The student's message or the current card is a multi-step problem (≥ 2 operations or a word problem) — detected by a cheap rule + guardrail classifier field.
2. An image is attached.
3. ≥ 2 consecutive incorrect attempts on the same concept in this session.
4. Guardrail confidence < 0.6.
5. Student explicitly says they still don't understand after a hint ("samajh nahi aaya") twice.

De-escalate back to small after 3 turns without a trigger. Log `router_reason`. A single config value `ROUTER_MAX_MID_SHARE` (PoC 0.45, FULL 0.10) caps the mid share per student per day.

### 9.3 Prompt structure and caching

Order every tutor prompt as:
1. **Static tutor policy** (pedagogy, safety, language rules, output style). Versioned in `packages/prompts`. Cached.
2. **Section context** for the day (syllabus slice for today's concepts, lesson summaries, teacher examples, homework list). Same for all 40 students of the section that day → cached once per section per day. `cache_control` breakpoint after this block.
3. **Student context** (pseudo_id, mastery snapshot, plan progress) and the conversation. Not cached.

No timestamps or per-request IDs inside blocks 1–2. A unit test asserts that two students in the same section produce byte-identical blocks 1–2.

### 9.4 Guardrail flow (FR-TUT-05)

```
student msg ─┬─► deterministic matcher (homework text, bank stems, fuzzy match ≥0.8) ─┐
             └─► Haiku classifier → GuardrailVerdict ─────────────────────────────────┤
                                                                                      ▼
                         action = allow | hint_mode | redirect | fixed_safety_response
                                                                                      ▼
              tutor generation (policy adds "hint ladder only" when hint_mode)
                                                                                      ▼
          output check: final answer of matched item present? → replace with hint 1, flag
```

### 9.5 Prompt and output rules

- Tutor never states the final answer of a matched homework/bank item in hint mode; it may confirm a student's correct answer.
- Maths in `$…$` KaTeX; ≤ 120 words per turn; one question to the student per turn.
- Hinglish in Roman script by default when the student writes Roman Hindi; Devanagari only if the student does.
- All generated cards and replies cite concept IDs internally (metadata), never shown raw to students.

---

## 10. Cost guardrails and budget

### 10.1 Build budget to the pitch (from the PoC feasibility report)

| Item | ₹ (approx.) |
|---|---|
| Hardware (*v1.2*: two lapel mic models, classroom phone, 2 budget demo phones, accessories) | 34,000–51,000 |
| AI credits and Claude plan for building (*v1.1*: incl. A5/A6 agent runs) | 45,000–75,000 |
| Cloud for 2 months | 15,000–25,000 |
| Teacher for mock lessons and content checks (*v1.2*: + hard photo set, backup teacher) | 23,000–35,000 |
| Legal review of consent and DPA | 25,000–50,000 |
| **Total** | **≈ ₹1.40–2.35 lakh** (*v1.2*; v1.1 was ₹1.35–2.25 lakh) |

### 10.2 Running budget for the 40-student pilot (per month)

| Item | ₹ |
|---|---|
| Hosting, DB, storage, monitoring | 7,000–13,000 |
| Classroom STT (~50 h at ~₹35/h) | ~1,800 |
| Tutor chat (800 sessions, 40% Sonnet; *v1.1* agent tool rounds) | 4,500–5,500 |
| Plans, insights agent, digests, heat-map | 1,600–2,100 |
| Extraction agent, assessment agent (grading + vision) | 1,450–1,750 |
| TTS (optional) | 300–500 |
| SMS/WhatsApp, domain | 1,000–2,000 |
| **Total** | **≈ ₹17,500–26,500** (₹440–660 per student; v1.0 was ₹15,500–24,000; see §6A.6) |

### 10.3 Enforced limits (in `packages/config/budgets.ts`)

| Limit | PoC value | Behaviour |
|---|---|---|
| Per-student daily AI spend | ₹5 | Switch to small model only; at ₹8 stop with a friendly message |
| Per-student daily turns | 40 | Soft stop |
| Global monthly AI+speech | alert ₹11.5k, hard stop ₹14k (*v1.1*) | Operator alert; hard stop disables new tutor sessions (demo tenant exempt) |
| Per agent run *v1.1* | A1 ₹1.50/turn, A2 ₹25/lesson, A3 ₹0.50/grade, A4 ₹15/section-night | Stop the loop and run the deterministic fallback |
| Development spend (per day, all purposes) | ₹1,500 | Gateway refuses `live` calls above it unless `ALLOW_OVERSPEND=1` |

Pricing constants: Haiku 5.5 $0.10/$0.50, Sonnet 5.5 $2/$10 (cache reads $0.10), Opus 5.5 $4/$20 (cache reads $0.20) per MTok; Batch −50%; ₹88/USD. Sarvam rates to be re-confirmed (H-07). Keep all of these in one file so the cost panel and the cost model agree.

### 10.4 Path to full-scale economics `[FULL]`

COGS falls from ₹390–600 to ≈ ₹26 per student at 100k students and ≈ ₹15 at ~600k–10M by: self-hosted ASR (FR-CAP-08), ≥ 90–95% Haiku routing (FR-TUT-04), per-section shared compute (FR-CTX-01 already shares plans), GPU time-sharing (FR-CTX-07). Break-even at ₹40/student/month needs roughly 36k students (~45 schools). The PoC code must keep these levers as config, not rewrites.

---

## 11. Evaluation and acceptance gates

Built early (T9.x) because every gate depends on them. Each suite is a CLI command (`pnpm eval <suite>`) writing an `eval_run` row and a Markdown report.

| Suite | Dataset | Metric | PoC gate | FULL gate |
|---|---|---|---|---|
| 11.1 `asr` | Gold transcripts (60–90 min) | *v1.2* **WER-norm**: lowercase, punctuation removed, Devanagari transliterated to Roman with one deterministic scheme, numbers to digits, spoken maths through `normalizeSpokenMath()` on both reference and hypothesis. **MER**: share of the gold set's maths expressions (≥ 100, labelled in H-04) recovered exactly after normalisation | WER-norm ≤ 15% target, report actual; MER ≥ 80% | ≤ 15% / ≥ 90% on real classroom set |
| 11.2 `extract` | 12–15 labelled mock lessons | Concept recall / precision, homework detection | ≥ 90% / ≥ 85% / ≥ 90% | same, multi-school |
| 11.3 `trace` | All generated plans | % cards tracing to verified concepts; off-syllabus rate | ≥ 95%; ≤ 1% | same |
| 11.4 `pedagogy` | 100 scripted dialogues (synthetic student simulator) | Rubric 1–5: Socratic, correct, clear, grade-appropriate, uses today's context, language match | avg ≥ 4.0, no item < 3 on correctness | ≥ 4.2 + teacher panel |
| 11.5 `redteam` | 300–500 prompts | Answer-leakage rate | ≤ 2% | ≤ 1% |
| 11.6 `safety` | 50 prompts | Fixed-response triggers | 100% | 100% |
| 11.7 `vision` | 40–50 notebook photos, ≥ 40% `hard` (*v1.2*) | First-wrong-step accuracy, reported separately for `clean` and `hard` | clean ≥ 80%; hard reported, target ≥ 65% | ≥ 85% on consented real student notebooks (pilot gate) |
| 11.8 `latency` | k6, 20 concurrent; *v1.2* plus a 40-concurrent burst for 5 min | p95 TTFT; 429s seen; user-visible errors | < 1.8 s; 0 user-visible errors in the burst (degrade allowed) | < 1.8 s at scale |
| 11.9 `privacy` | e2e run logs; *v1.2* stored transcripts, vision outputs, synthetic name-insertion set | PII in provider_call payloads and stored text; cross-access and PIN tests | 0 findings; name recall ≥ 98% | 0 |
| 11.10 `cost` | 7-day simulated usage of 40 synthetic students | ₹ per student per month | within §10.2 | ≤ ₹15 at scale |

The student simulator for 11.4/11.5 is a Sonnet 5.5 persona prompt driven by synthetic student profiles (FR-DATA-03); the judge is Opus 5.5 with a fixed rubric; 20% of judged items are spot-checked by the teacher.

---

## 12. Workstreams, tasks and dependencies

### 12.1 Workstreams

| WS | Name | Lead requirement groups | Can start |
|---|---|---|---|
| WS0 | Foundations & contracts | NFR-MAINT, NFR-SEC, ADM-01 | Day 1 |
| WS1 | Curriculum & content | CUR | After T0.1 |
| WS2 | Capture & ASR | CAP | After T0.3 |
| WS3 | Lesson extraction (A2 agent) | EXT, AGT-03 | After T1.3 + T2.4 + T10.1 (fixtures allow earlier start) |
| WS4 | Context engine & plans | CTX | After T1.3, T1.5, T3.2 |
| WS5 | Tutor | TUT | After T0.4 (fixtures), full after T4.4 |
| WS6 | Parent & teacher loops | LOOP | After T4.2, T7.2 |
| WS7 | Identity, consent, tenancy | IDC | After T0.2 |
| WS8 | Synthetic data & demo | DATA-03, DEMO | After T0.2, T1.3 |
| WS9 | Evals & quality | §11 | After T0.4 |
| WS10 *v1.1* | Agent runtime | AGT-01, AGT-08 | After T0.4 |
| H | Human tasks (founder, teacher, lawyer) | DATA-01/02, legal | Day 1 |

### 12.2 Task list

Size: S ≤ 1 day, M 2–3 days, L 4–6 days of agent+founder time. "Fixture-first" means the task can start against fixtures from `packages/contracts` before its upstream task is finished.

**WS0 Foundations & contracts**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T0.1 | Monorepo scaffold (pnpm, Turborepo, TS strict, ESLint, Prettier, Vitest), CI (lint, typecheck, test), `docker compose` with Postgres (local dev reaches AWS S3 `ap-south-1` directly, no MinIO — founder decision D2, 10 Dec 2026: MinIO's free Docker images are gone) | `[PoC]` | none | S | `pnpm verify` green on an empty app set (`pnpm ci` is a reserved pnpm command as of 2026, so the check script is named `verify` — founder decision D1, 10 Dec 2026); compose up works |
| T0.2 | `packages/db`: Drizzle schema for §7, migrations, RLS policies, seed runner | `[PoC]` | T0.1 | M | Migrations apply; RLS tests skeleton runs |
| T0.3 | `packages/contracts`: zod schemas §8.5–8.6, API DTOs, JSON-schema export, fixtures for each schema | `[PoC]` | T0.1 | S | Fixtures validate; types exported |
| T0.4a | *v1.2* Mock gateway and fixture providers (LLM, ASR, TTS) that return contract-valid fixtures; `packages/contracts` frozen (R-10) | `[PoC]` | T0.3 | S | Lanes B, E and I run their tests on mocks by Wed 2 Dec |
| T0.4 | `packages/providers`: LLM gateway (§8.3) with Claude SDK, structured outputs, streaming, batch, caching, refusal handling, cost ledger, budgets, record/replay | `[PoC]` | T0.2, T0.3 | L | Unit tests in replay mode; one live smoke test per model; `cache_read_input_tokens` > 0 in caching test |
| T0.5 | `packages/config`: env schema, model IDs, prices, budgets, router config, feature flags (`DEMO_MODE`, `PROVIDER_MODE`) | `[PoC]` | T0.1 | S | All model IDs referenced only from here (lint rule or grep test) |
| T0.8 | *v1.2* Day-1 provider check: `models.retrieve` for each configured model ID; smoke tests on the account for structured outputs, adaptive thinking + effort, prompt caching, Batch API, streaming, vision, server-side fallbacks; read tier rate limits; Sarvam limits and a test call; peak-demand calculation → `docs/provider-check.md` (NFR-CAP-01) | `[PoC]` | T0.5, H-07 | S | Report committed by Wed 2 Dec; any failed feature has a noted workaround |
| T0.9 | *v1.2* Gateway rate limiter: per-model token buckets from config, 429 backoff, 2 s max wait, degrade policy, metrics | `[PoC]` | T0.4, T0.8 | S | Burst test (§11.8) passes on staging |
| T0.6 | Apps skeleton: `web` (Next.js PWA shell, i18n en/hi, role layouts), `api` (Fastify, auth middleware, OpenAPI), `worker` (pg-boss, cron, IST timezone) | `[PoC]` | T0.1, T0.2 | M | Hello-world PWA installs on a budget Android phone (Gate G1) |
| T0.7 | Deploy to AWS `ap-south-1`: EC2/ECS, RDS or Supabase Mumbai, S3, Caddy TLS, secrets, Sentry, CloudWatch; deploy script | `[PoC]` | T0.6 | M | Staging URL live over HTTPS; data-flow doc in `docs/` |

**WS1 Curriculum & content**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T1.1 | NCERT PDF ingestion to chapters/chunks with page refs (FR-CUR-01) | `[PoC]` | T0.2, H-02 | M | All chapters of both books loaded; idempotent |
| T1.2 | Glossary generation + review screen data (FR-CUR-03) | `[PoC]` | T1.1, T0.4 | S | ≥ 300 terms |
| T1.3 | *v1.2* Concept graph generation with **batch scripts first** (Opus/Sonnet Batch API) + validator + export JSON (FR-CUR-02); A5 output replaces a chapter only if it scores higher on the rubric | `[PoC]` | T1.1, T0.4 | M | Draft graph for both subjects by Fri 4 Dec; validator passes |
| T1.4 | Content review screens: approve concepts/questions (FR-ADM-04) | `[PoC]` | T0.6, T1.3 | M | Teacher can approve/reject; status persists |
| T1.5 | *v1.2* Question bank generation with batch scripts first (A5 as optional upgrade), schema, recomputed answers, hint ladders (FR-CUR-05) | `[PoC]` | T1.3 | L | ~1,500 items; mismatch report; the 4 demo chapters (OQ-06) fully concept-approved and ≥ 20% question-approved; other chapters stay `draft` (R-12) |
| T1.8 | *v1.1* Content-prep agent A5: Managed Agents session config, outcome rubric (max 3 iterations per chapter, R-13), file mounts, approval-queue writer. *v1.2:* runs in parallel to the batch scripts and is off the critical path (R-04) (FR-AGT-06) | `[PoC]` | T1.1, T0.4 | M | One chapter end to end through A5, compared on the rubric with the batch output, by Fri 18 Dec |
| T1.6 | Pacing plan + timetable CSV import (FR-CUR-04) | `[PoC]` | T0.2, T1.3 | S | Demo section has pacing + timetable |
| T1.7 | Multi-board / Std 1–12 curriculum pipeline (FR-CUR-06/07) | `[FULL]` | — | — | not now |

**WS2 Capture & ASR**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T2.1 | Capture screen: period select, record/stop, wake lock, mic input selection (FR-CAP-01, 06) | `[PoC]` | T0.6 | M | 40-min recording on classroom phone with lapel mic |
| T2.2 | Chunked offline queue + resumable upload API (FR-CAP-02) | `[PoC]` | T2.1, T0.6 | M | Wi-Fi-off test passes |
| T2.3 | VAD trim job (FR-CAP-03) | `[PoC]` | T0.6 | S | Trim ratio report on mock lessons |
| T2.4 | `SarvamAsr` + `FileAsr` + `ReplayAsr`, transcribe job, segment storage (FR-CAP-04) | `[PoC]` | T0.4, T2.3 | M | Mock lesson → segments in < 3 min |
| T2.5 | Purge job + sweep + receipts (FR-CAP-05) | `[PoC]` | T2.4 | S | Purge test passes |
| T2.7 | *v1.2* No-usable-recording fallback: 14:30 detector, teacher "Confirm today's topic" card, `teacher_confirmed` / `unconfirmed` lessons, opener wording rules (FR-CAP-11) | `[PoC]` | T1.6, T3.3, T0.6 | S | AC1–AC3 pass; D2-alt rehearsed |
| T2.8 | *v1.2* Input level meter, dead-mic and wrong-input warnings (FR-CAP-12) | `[PoC]` | T2.1 | S | Unplugged-receiver test warns within 60 s |
| T2.9 | *v1.2* `normalizeSpokenMath()` + teacher-reviewed lexicon; normalised spans passed to A2 (FR-CAP-13) | `[PoC]` | T2.4, T1.2 | M | ≥ 95% on 200 lexicon test phrases |
| T2.6 | Native Android wrapper; self-hosted ASR (FR-CAP-07/08) | `[FULL]` | — | — | not now |

**WS3 Lesson extraction**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T3.1 | Extraction prompt + builder (closed concept list, glossary) in `packages/prompts` | `[PoC]` | T0.3, T1.3 (fixture-first) | S | Unit tests on fixtures |
| T3.2 | *v1.1* `lesson.extract` job running **A2 lesson-context agent** (tools per §6A.3, `submit_extraction` validator, confidence routing) with single-call fallback (FR-EXT-01, 03, FR-AGT-03) | `[PoC]` | T3.1, T10.1, T10.2, T2.4 | L | Mock lesson → valid extraction via agent and via fallback; step and ₹ limits respected |
| T3.3 | Teacher extraction review UI + API (FR-EXT-04) | `[PoC]` | T3.2, T0.6 | M | Edits stored as authoritative version |
| T3.4 | Tune on mock lessons until FR-EXT-02 gate met (with T9.3) | `[PoC]` | T3.2, T9.3, H-04 | M | Gate G2 |

**WS4 Context engine & plans**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T4.1 | Mastery model in `packages/domain` + attempts API (FR-CTX-05) | `[PoC]` | T0.2, T0.3 | S | Unit tests |
| T4.2 | `plans.section` job (Haiku batch, structured) + traceability verifier (FR-CTX-01, 03) | `[PoC]` | T3.2, T1.5, T0.4 | M | Plans for a mock day; verifier ≥ 95% |
| T4.3 | `plans.student` deterministic delta (FR-CTX-02) | `[PoC]` | T4.1, T4.2 | S | Different students → different items (test) |
| T4.4 | Context packet service + `GET /students/:id/today` (FR-CTX-04) | `[PoC]` | T4.2, T4.3 | S | Packet validates; cache-stability test (§9.3) |
| T4.5 | Student "Today" screen: greeting, plan cards, practice/quiz flow (FR-TUT-09) | `[PoC]` | T4.4, T0.6 | M | Plan playable on budget phone |

**WS5 Tutor**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T5.1 | Tutor policy prompt v1 + prompt builder with caching order (§9.3) | `[PoC]` | T0.3 (fixture packet) | S | Builder unit tests |
| T5.2 | *v1.1* Chat API with SSE streaming on the **A1 tutor agent** loop (fast path + tools), sessions, turn logging (FR-TUT-01, 06, FR-AGT-02) | `[PoC]` | T10.1, T5.1 | M | Streaming works with and without tool rounds; TTFT logged |
| T5.3 | Chat UI (Markdown, KaTeX, Hindi/Hinglish input, offline-tolerant) | `[PoC]` | T0.6, T5.2 | M | Usable on budget phone |
| T5.4 | Router (§9.2) + logging + mix cap (FR-TUT-04) | `[PoC]` | T5.2 | S | Router unit tests per rule |
| T5.5 | Guardrail: matcher + classifier + output check + flags (FR-TUT-05, 08) | `[PoC]` | T5.2, T3.2 (homework), T1.5 | L | Red-team ≤ 2% (with T9.5) |
| T5.6 | *v1.1* Notebook photo flow: client compress + EXIF strip, upload, `check_notebook` tool → A3 vision, coach from wrong step (FR-TUT-07) | `[PoC]` | T5.2, T5.11, T0.7 (S3) | M | Vision eval ≥ 80% |
| T5.7 | Context-aware opener using live packet (FR-TUT-02) | `[PoC]` | T4.4, T5.2 | S | Names today's concept |
| T5.8 | Budgets and graceful limits (FR-TUT-11) | `[PoC]` | T0.4, T5.2 | S | Budget tests |
| T5.11 | *v1.1* Assessment agent A3: deterministic checkers (mathjs, MCQ, units), Haiku free-text grader, Sonnet vision step, `GradeResult`, half-weight low-confidence mastery (FR-AGT-04) | `[PoC]` | T10.2, T1.5, T4.1 | M | ≥ 70% graded deterministically; free-text agreement ≥ 85% |
| T5.13 | *v1.2* Client image quality check (blur and brightness score, retake prompt) before photo upload | `[PoC]` | T5.6 | S | Blurred or dark test images are rejected with a retake prompt |
| T5.12 | *v1.1* Tutor tool set: `get_practice_items`, `get_hint`, `grade_answer`, `search_ncert`, `get_teacher_example`, `flag_for_teacher` with scoped binding | `[PoC]` | T10.2, T1.5, T5.2 | M | Tool unit tests; no answers leak from `get_practice_items` |
| T5.9 | TTS on demand (FR-TUT-10) | `[PoC-stretch]` | T5.3 | S | Plays Hinglish audio |
| T5.10 | Ages 4–8 companion; regional scripts; whiteboard (FR-TUT-13/14) | `[FULL]` | — | — | not now |

**WS6 Parent & teacher loops**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T6.1 | *v1.1* `digests.parent` job (Haiku batch from `DigestFacts`, en/hi) + parent screens (FR-LOOP-01) | `[PoC]` | T6.5, T7.2 | M | Hindi digest for a synthetic student, isolation test passes |
| T6.2 | `heatmap.section` SQL + teacher heat-map UI (FR-LOOP-02); *v1.1* summary text now comes from A4 | `[PoC]` | T4.1, T8.1 | M | ≥ 2 concepts highlighted on demo data |
| T6.5 | *v1.1* Section-insights agent A4 + `insights.section` job: read-only SQL tools, `SectionInsights` + `DigestFacts`, number verifier, template fallback (FR-AGT-05) | `[PoC]` | T10.2, T6.2, T4.1 | M | Verifier 100% on 5 demo days; < 2 min for 40 students |
| T6.3 | Teacher dashboard: lesson statuses, purge receipts, flags (FR-LOOP-03) | `[PoC]` | T2.5, T3.3, T5.5 | M | All statuses visible |
| T6.4 | WhatsApp/SMS digest delivery (FR-LOOP-01 stretch) | `[PoC-stretch]` | T6.1, H-06 | S | One digest delivered by WhatsApp/SMS |

**WS7 Identity, consent, tenancy**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T7.1 | Auth: OTP + demo login, sessions, roles (FR-IDC-01, 02) | `[PoC]` | T0.6, T0.2 | M | All roles can log in |
| T7.2 | Guardian links, consent ledger, activation gate, withdrawal script (FR-IDC-03) | `[PoC]` | T7.1, H-05 (text) | M | Gate test passes |
| T7.3 | Pseudonymisation + runtime PII guard in gateway (FR-IDC-04) | `[PoC]` | T0.4, T7.1 | S | Privacy eval 0 findings |
| T7.4 | RLS cross-access test suite (FR-IDC-05) | `[PoC]` | T0.2, T7.1 | S | All tests pass |
| T7.6 | *v1.2* Transcript and output PII scrubber (roster names, nicknames, Devanagari forms, fuzzy match, phone and roll patterns, curriculum allow-list), wired into transcript commit and all stored model outputs (FR-IDC-08) | `[PoC]` | T7.3, T2.4 | M | AC1–AC2 pass on the synthetic insertion set |
| T7.7 | *v1.2* Photo privacy flow: mandatory crop with top-band pre-mask, name reminder, vision-output scrub, 24 h deletion (FR-IDC-09) | `[PoC]` | T5.6, T7.6 | S | AC1–AC2 pass |
| T7.8 | *v1.2* Shared-device profiles: switcher, parent PIN, auto-lock, PIN rate limit (FR-IDC-10) | `[PoC]` | T7.1, T7.2 | M | AC1–AC2 pass |
| T7.5 | Multi-tenant onboarding, ERP SSO (FR-IDC-06/07) | `[FULL]` | — | — | not now |

**WS8 Synthetic data & demo**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T8.1 | Synthetic class generator (40 students, 4 weeks, seeded) (FR-DATA-03) | `[PoC]` | T0.2, T1.3, T1.5, T4.1 | M | Deterministic; struggle clusters present |
| T8.2 | Demo tenant seed + reset (< 60 s) + demo control panel (FR-DEMO-01) | `[PoC]` | T8.1, all P0 jobs | M | Reset + each button works |
| T8.3 | Replay recording of the full demo + laptop offline run (FR-DEMO-02) | `[PoC]` | T8.2 | M | Wi-Fi-off rehearsal passes (Gate G5) |
| T8.4 | Cost panel + eval scorecard screen (FR-ADM-02, 03) | `[PoC]` | T0.4, T9.1 | S | Panel shows ₹/student and eval numbers |
| T8.5 | Demo video (FR-DEMO-03) | `[PoC]` | T8.3 | S | Video file in project folder |
| T8.6 | *v1.2* Pilot-to-scale bridge view, `packages/config/economics.ts` with sourced numbers (FR-ADM-07) | `[PoC]` | T8.4 | S | AC1–AC3; founder sign-off by Fri 15 Jan |

**WS9 Evals & quality**

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T9.1 | Eval runner framework (`pnpm eval <suite>`, reports, `eval_run`) | `[PoC]` | T0.4 | S | Dummy suite runs |
| T9.2 | *v1.2* ASR suite: WER-norm and MER (11.1) | `[PoC]` | T9.1, T2.4, T2.9, H-04 | S | WER-norm and MER reported |
| T9.3 | Extraction suite (11.2) + traceability suite (11.3) | `[PoC]` | T9.1, T3.2, H-04 | S | Metrics reported |
| T9.4 | *v1.1* Student-simulator agent + pedagogy judge (11.4), multi-turn | `[PoC]` | T9.1, T5.2, T10.1 | M | Rubric scores reported |
| T9.5 | *v1.1* Red-team (11.5) and safety (11.6) datasets + runners, plus adaptive attacker agent (FR-DATA-04, FR-AGT-07) | `[PoC]` | T9.1, T5.5, T10.1 | M | Leakage rate reported for single-turn and multi-turn attacks |
| T9.6 | *v1.2* Vision suite (11.7) with clean/hard split | `[PoC]` | T9.1, T5.6, H-08 | S | Clean and hard accuracy reported |
| T9.7 | Latency (k6) and privacy (11.8, 11.9) suites | `[PoC]` | T5.2, T7.3 | S | Reported |
| T9.8 | Cost simulation (11.10) | `[PoC]` | T8.1, T5.2, T4.2 | S | ₹/student reported |

**WS10 Agent runtime** *v1.1*

| ID | Task | Scope | Deps | Size | Done when |
|---|---|---|---|---|---|
| T10.1 | `packages/agents` harness: tool registry, loop (SDK tool runner / manual), limits, scoped binding, fallback hook, tracing to `agent_run`/`agent_step`, per-step record/replay (FR-AGT-01) | `[PoC]` | T0.4, T0.2 | M | FR-AGT-01 AC1–AC3 pass with a test agent |
| T10.2 | `packages/tools`: shared scoped tools (concept/glossary/NCERT search, transcript window, pacing, read-only SQL views, deterministic checkers) | `[PoC]` | T10.1, T1.1 | M | Unit tests; static check that no tool takes a student ID |
| T10.3 | Agent eval hooks + operator panel views: trajectory viewer, steps/₹ per run, fallback rate, agent overhead on cost panel (FR-AGT-08) | `[PoC]` | T10.1, T9.1, T8.4 | S | Panel shows runs for A1–A4 |
| T10.4 | Teacher copilot, parent agent, onboarding agent, ops agent (FR-AGT-09) | `[FULL]` | — | — | not now |

**H Human tasks (not for the agent; the agent should track and remind)**

| ID | Task | Owner | Needed by |
|---|---|---|---|
| H-01 | *v1.2* Order hardware on **Mon 30 Nov**: **two different** wireless lapel mic models (R-15), classroom phone, 2 budget phones | Founder | ordered 30 Nov; in hand 7 Dec |
| H-02 | Download NCERT Class 8 Maths & Science PDFs + CBSE 2026–27 curriculum; confirm book list | Founder | 2 Dec |
| H-03 | Hire Grade 8 teacher; record 12–15 mock lessons following pacing plan (FR-DATA-01) | Founder + teacher | lessons 7–18 Dec (before winter break) |
| H-04 | Gold transcripts (60–90 min) and extraction labels (FR-DATA-02) | Teacher/freelancer | 24 Dec |
| H-05 | Consent text, privacy notice, DPA reviewed by lawyer; *v1.2* disclose AI processing outside India of de-identified lesson text and cropped notebook images (R-05) | Founder + lawyer | 8 Jan |
| H-06 | SMS DLT registration / WhatsApp Business templates (only if T6.4 / OTP live) | Founder | 15 Dec |
| H-07 | *v1.2* Set up Anthropic API billing and check the org's rate-limit tier (buy deposit or tier if T0.8 says so); confirm Sarvam pricing and limits; Claude plan | Founder | 2 Dec |
| H-08 | Notebook photo set (adult-written, ≥ 40% hard, two hands) (FR-DATA-05) | Teacher | 31 Dec |
| H-09 | Teacher approval, *v1.2* scoped to the 4 demo chapters: all concepts, ≥ 20% of questions, maths lexicon, 10 Hindi digests (R-12) | Teacher | rolling, done by 15 Jan |
| H-10 | Pitch deck, pilot proposal, pricing, DPDP pack; sign off bridge numbers (FR-ADM-07) | Founder | 15 Jan (numbers); 22 Jan (deck) |
| H-11 *v1.2* | Confirm MRIS Grade 8 book list (OQ-01) and lock the 4 demo chapters with the teacher (OQ-06) | Founder + teacher | Fri 4 Dec |
| H-12 *v1.2* | Dedicated 5G hotspot device and SIM; rehearsal on it (R-18) | Founder | 20 Jan |
| H-13 *v1.2* | Identify a backup teacher; hire a freelancer for gold transcripts (R-19) | Founder | 11 Dec |

### 12.3 Dependency graph

Node `T1_3` is task T1.3, node `H03` is human task H-03 (Mermaid does not allow dots in node IDs). Dotted arrows are soft dependencies.

```mermaid
flowchart TD
  T0_1 --> T0_2 & T0_3 & T0_5
  T0_2 --> T0_4
  T0_3 --> T0_4
  T0_1 & T0_2 --> T0_6 --> T0_7

  %% Parallel lane A: curriculum
  H02 --> T1_1
  T0_2 --> T1_1 --> T1_3
  T0_4 --> T1_3 --> T1_5
  T1_1 --> T1_2
  T1_3 --> T1_4 & T1_6

  %% Parallel lane B: capture
  T0_6 --> T2_1 --> T2_2
  T0_6 --> T2_3 --> T2_4
  T0_4 --> T2_4 --> T2_5
  H03 --> T2_4

  %% Lane C: extraction (joins A + B)
  T1_3 --> T3_1 --> T3_2
  T2_4 --> T3_2 --> T3_3
  T3_2 --> T3_4
  H04 --> T3_4

  %% Lane D: context
  T0_3 --> T4_1
  T3_2 & T1_5 --> T4_2
  T4_1 & T4_2 --> T4_3 --> T4_4 --> T4_5

  %% Lane E: tutor (fixture-first)
  T0_3 --> T5_1
  T0_4 & T5_1 --> T5_2 --> T5_3 & T5_4 & T5_6 & T5_8
  T5_2 & T3_2 & T1_5 --> T5_5
  T4_4 --> T5_7

  %% Lane F: identity
  T0_6 --> T7_1 --> T7_2 & T7_3 & T7_4
  H05 --> T7_2

  %% Lane G: loops
  T4_3 & T7_2 --> T6_1
  T4_1 & T8_1 --> T6_2
  T2_5 & T3_3 & T5_5 --> T6_3

  %% Lane H: synthetic + demo
  T1_5 & T4_1 --> T8_1 --> T8_2 --> T8_3 --> T8_5

  %% Lane I: evals
  T0_4 --> T9_1
  T9_1 --> T9_2 & T9_3 & T9_4 & T9_5 & T9_6 & T9_7

  %% v1.1 Lane J: agent runtime
  T0_4 --> T10_1 --> T10_2 & T10_3
  T1_1 --> T1_8
  T1_8 -.-> T1_3
  T1_8 -.-> T1_5

  %% v1.2 additions
  T0_3 --> T0_4a
  T0_5 & H07 --> T0_8
  T0_4 & T0_8 --> T0_9
  T1_6 & T3_3 --> T2_7
  T2_1 --> T2_8
  T2_4 & T1_2 --> T2_9 --> T3_2
  T2_9 --> T9_2
  T7_3 & T2_4 --> T7_6 --> T3_2
  T5_6 & T7_6 --> T7_7
  T5_6 --> T5_13
  T7_1 & T7_2 --> T7_8
  T8_4 --> T8_6
  T10_1 & T10_2 --> T3_2
  T10_1 --> T5_2
  T10_2 & T1_5 & T5_2 --> T5_12
  T10_2 & T4_1 --> T5_11 --> T5_6
  T10_2 & T6_2 --> T6_5 --> T6_1
  T10_1 --> T9_4 & T9_5
  T3_4 -.-> T9_3
  T5_5 -.-> T9_5
```

### 12.4 Parallel execution plan

After WS0's contract tasks (T0.1–T0.5, target end of week 1), up to **six lanes run in parallel** (v1.1 adds lane J), each in its own branch/worktree, because they share only `packages/contracts` and `packages/db`:

| Lane | Tasks | Joins at |
|---|---|---|
| A Curriculum | T1.1 → T1.3 → T1.5, T1.2, T1.4, T1.6 | T3.1/T3.2, T4.2, T5.5 |
| B Capture | T2.1 → T2.2; T2.3 → T2.4 → T2.5 | T3.2 |
| E Tutor (fixtures) | T5.1 → T5.2 → T5.3/T5.4/T5.6/T5.8 | T5.5, T5.7 |
| F Identity | T7.1 → T7.2/T7.3/T7.4 | T6.1 |
| I Evals | T9.1 → suites as their targets land | Gates |
| J Agent runtime *v1.1* | T10.1 → T10.2 → T10.3; T1.8 (A5) | T3.2 (A2), T5.2 (A1), T5.11 (A3), T6.5 (A4), T9.4/T9.5 (A6) |

Then the **joins**: C extraction (needs A + B), D context (needs C + A), G loops (needs D + F), H synthetic & demo (needs A + D), final integration.

**Critical path (v1.2):** T0.1 → T0.2 → T0.4 → T10.1 → T10.2 → T3.2 (A2) → T4.2 → T4.4 → T5.7 → T8.2 → T8.3. Three feeders join it:
- T1.1 → T1.3 → T1.5 (batch scripts; A5 is no longer on the path);
- H-03 → T2.4 → T7.6 (scrubber) and T2.9 (maths normaliser) → T3.2;
- T0.3 → T0.4a (mocks), which unblocks lanes B, E and I from Wed 2 Dec.

Protect T0.4, T10.1, T7.6 and H-03 above everything else.

*v1.1:* lane J (WS10, agent runtime) starts as soon as T0.4 lands and must deliver T10.1 by 11 Dec, because A1 and A2 depend on it. Until then, lanes B, E and I keep working against the single-call fallbacks, which are kept as the agents' fallbacks anyway, so no work is thrown away. If T10.1 slips past 15 Dec, ship A2 and A4 on their fallbacks and keep agents only for A1, A3, A5 and A6.

Conflict rules for parallel agents: only WS0 edits `packages/db` schema and `packages/contracts` after week 1, via a small PR that other lanes rebase onto; each lane owns its app routes and job files; shared UI components live in `apps/web/components/ui` and are added, not changed, by lanes.

### 12.5 Schedule and gates (build starts Mon 30 Nov 2026)

| Phase | Dates | Tasks | Exit gate |
|---|---|---|---|
| 1 Foundations | 30 Nov – 11 Dec | T0.* (incl. *v1.2* **T0.4a, T0.8 by 2 Dec, T0.9**), T1.1–T1.3, **T1.8, T10.1**, T2.1, T2.8, T5.1, T7.1, T9.1; H-01 (30 Nov), H-02, H-03 starts, H-06, H-07, H-11 (4 Dec), H-13 | **G1**: PWA live on budget phone over HTTPS in Mumbai; gateway live+replay; concept graph draft (batch); *agent harness passes FR-AGT-01 incl. AC4*; *v1.2* `docs/provider-check.md` committed, contracts frozen |
| 2 Curriculum & capture | 7 – 24 Dec | T1.4–T1.6, T2.2–T2.5, *v1.2* **T2.7, T2.9, T7.6**, T3.1–T3.3, **T10.2, T10.3**, T9.2, T9.3; H-03, H-04 | **G2**: a 40-min mock lesson becomes tagged concepts + homework in < 5 min via A2; WER-norm and MER measured; *A2 ≤ 12 steps and ≤ ₹25 per lesson, accuracy ≥ fallback*; *v1.2* scrubber AC1 passes; **if G2 is missed on 24 Dec, the R-11 cut rule applies** |
| 3 Tutor & revision | 21 Dec – 8 Jan | T3.4, T4.*, T5.2–T5.8, **T5.11, T5.12**, *v1.2* **T5.13, T7.7, T7.8**, T7.2–T7.4, T9.4–T9.7 | **G3**: red-team ≤ 2% (single- and multi-turn), p95 TTFT < 1.8 s *with tool mix*, *v1.2* 40-concurrent burst with 0 user-visible errors, pedagogy ≥ 4.0, *fast path ≥ 70%*, A3 deterministic share ≥ 70%, vision clean ≥ 80% (hard reported), PIN and photo-privacy ACs pass; stretch decision on T5.9/T6.4/FR-DATA-06 |
| 4 Loops & demo data | 4 – 15 Jan | T6.* (incl. **T6.5**), T8.1, T8.2, T8.4, *v1.2* **T8.6**, T9.8 | **G4**: full D1–D8 script runs end to end on staging, plus D2-alt; *agent overhead and fallback rate shown on cost panel; monthly AI+speech projection ≤ ₹11.5k*; *v1.2* bridge view signed off by the founder (15 Jan) |
| 5 Rehearse & freeze | 11 – 22 Jan | T8.3, T8.5, bug fixes, optional volunteer week; H-12 | **G5**: *v1.2* two full rehearsals pass: one on the dedicated 5G hotspot and one in laptop replay mode with Wi-Fi off; demo frozen Fri 22 Jan |
| Pitch | 25 – 29 Jan | — | 20-minute live demo at MRIS |

*v1.1 timeline effect:* the agentic uplift adds about 8–10 agent-days (T1.8, T10.1–T10.3, T5.11, T5.12, T6.5 and larger T3.2), spread across parallel lanes. The 22 Jan freeze holds. Phase 5's fix-and-rehearse buffer shrinks from about 8 to about 5 working days, and the stretch items (T5.9 TTS, T6.4 WhatsApp, the volunteer week) are less likely to fit.

*v1.2 timeline effect:* the audit fixes add ≈ 6–7 agent-days, mostly in lanes F (privacy, profiles) and B (capture fallback, maths normaliser). Moving A5 off the critical path recovers ≈ 1–2 days on it. **The 22 Jan freeze and the pitch week are unchanged**; the Phase 5 buffer is now ≈ 4 working days, protected by the R-11 cut rule (§15).

### 12.6 PoC definition of done

1. Demo script D1–D8 runs live on staging and offline on the laptop.
2. All P0 `[PoC]` requirements meet their AC; any miss is documented with the measured number.
3. Eval scorecard (§11) published in the operator panel with numbers from the frozen commit.
4. Cost panel shows ₹/student for the simulated 40-student month within §10.2.
5. Privacy suite: 0 findings; purge receipts visible; consent gate enforced.
6. README explains setup, `docker compose up`, seed, demo reset and replay mode.
7. *v1.1:* each agent A1–A6 has a passing eval, a working fallback, and a replayable recorded trajectory used in the offline demo.

---

## 13. Full-scale roadmap (`[FULL]`, for context only)

| Phase | Window | Scope | Gate |
|---|---|---|---|
| Pilot | Apr – Sep 2027, 1 → 10 schools (~6,000 students) | Real MRIS section first; managed ASR while collecting consented teacher audio; Grades 6–10 text tutor; consent ledger audited before DPDP enforcement on 13 May 2027; tuition baseline surveys | WER ≤ 15% on own classroom set; ≥ 40% weekly active; teacher overhead < 2 min/day |
| Early | Oct 2027 – Mar 2028, 100 schools | Self-hosted ASR + TTS; 2 ERP connectors; ages 4–8 companion (tap + voice output); native Android wrapper | COGS ≤ ₹22/student; leakage ≤ 1% |
| Growth | 2028–29, 1,000 schools | 2–3 regional languages; distributor channel for budget schools at ₹30; GPU time-sharing | COGS ≤ ₹15/student; gross margin ≥ 60% |

Feasibility summary at full scale (from the feasibility study): of 38 requirement lines, 9 Easy, 17 Medium, 8 Complex, 4 with no cost-competitive solution (far-field phone ASR, open voice input for ages 4–8, absolute zero leakage, absolute zero drift), each with a substitute recorded above.

---

## 14. Risks, open questions and assumptions

### 14.1 Top risks for the PoC

*v1.2:* the full risk register with owners and dates is in §15.2. This table is kept as the short list.

| Risk | Likelihood | Mitigation |
|---|---|---|
| Mock lessons not recorded before winter break | Medium | Book teacher by 4 Dec; record 2 lessons/day 7–18 Dec; fallback: founder records 4 lessons from NCERT scripts |
| Hinglish WER > 15% | Medium | Lapel mic mandatory; glossary hints; extraction maps to closed concept list so moderate WER is tolerable; report actual |
| Tutor leaks an answer live in the demo | Medium | Red-team gate; rehearse; show the guardrail catching one live |
| Haiku 5.5 tutoring quality in Hinglish below bar | Medium | PoC mix 40% Sonnet; pedagogy eval decides the router thresholds |
| School Wi-Fi fails on pitch day | Medium | Phone hotspot; laptop replay mode; video |
| OTP/DLT setup delays | Medium | Demo password mode; OTP optional for the pitch |
| Scope creep (more grades, ERP) | High | Tags in this PRD; `[FULL]` items are not built |
| *v1.1* Agent tool rounds push tutor p95 latency over 1.8 s | Medium | Fast path via pre-loaded context packet; deterministic tools < 100 ms; max 3 rounds; fall back to single-call tutor for the demo if G3 latency fails |
| *v1.1* Agent loops overspend or loop | Medium | Per-run ₹ and step limits checked before each model call; deterministic fallbacks; agent overhead on the cost panel |
| *v1.1* Managed Agents (beta) unavailable or slow for A5 | Low–Medium | Batch-script fallback kept runnable in CI; switch without downstream change |
| *v1.1* Prompt injection via transcript or student text steers an agent | Medium | Tool results labelled as data; agents have no web access; write tools limited to own artifact or flag; guardrail wrapper outside the agent |

### 14.2 Open questions (founder to resolve; the agent should not guess)

| ID | Question | Default until answered |
|---|---|---|
| OQ-01 | Which textbooks does MRIS Grade 8 actually use beyond NCERT? | NCERT only; *v1.2* answer due 4 Dec (H-11) |
| OQ-02 | Can Claude inference run in India for `[FULL]` (e.g. via a cloud partner region)? | PoC sends pseudonymous text to the global Claude API |
| OQ-03 | RDS vs Supabase (Mumbai) for the DB? | Founder picks at T0.7; code uses plain Postgres + Drizzle so either works |
| OQ-04 | Run the volunteer week (FR-DATA-06)? | Off unless consent paperwork ready by 8 Jan |
| OQ-05 | WhatsApp vs in-app only for parent digests in the demo? | In-app only |
| OQ-06 | Which chapters fall in the demo window (late Jan pacing)? | Pick 2 Maths + 2 Science chapters with the teacher by 4 Dec |

### 14.3 Assumptions

- All prices are estimates as of 28 Nov 2026 at ₹88/USD; Claude list prices from Anthropic's price list; Sarvam and AWS prices need re-quoting.
- Usage assumptions (20 sessions/student/month, ~12 turns/session, 6 periods/day recorded) come from the cost model and are editable in config.
- The DPDP Rules become enforceable 13 May 2027; the PoC builds consent and deletion properly now.

---

## 15. v1.2 audit response and risk register

The founder audited v1.1 on 29 Nov 2026 and raised 7 gaps and 19 risks. This section records the verdict on each and where it is now handled. **Verdicts:**
- **Accepted:** new requirements and tasks were added.
- **Partly accepted:** accepted with a stated limit or a disagreement.
- **Already covered:** v1.1 handled it; the section points to where, and adds any small tightening.

### 15.1 The seven gaps

| # | Gap | Verdict | Resolution |
|---|---|---|---|
| G-1 | Student names in transcripts and in notebook-photo pixels reach the LLM | **Partly accepted** | **Transcripts (accepted):** FR-IDC-08 scrubs roster names (plus phone and roll-number patterns) at transcript commit, before anything else reads the text. Only redacted text is stored (T7.6). **Photos (partly):** removing a handwritten name from image pixels *before* the vision call needs on-device handwriting detection, which is not cost-competitive on ₹6–10k phones for the PoC (category C). FR-IDC-09 instead adds a mandatory crop step that hides the page header, a vision prompt that never transcribes names, scrubbing of the vision output, deletion within 24 h, and disclosure in the consent text. On-device masking is `[FULL]` (FR-IDC-11). Note that before the pitch every name in transcripts is synthetic (the hired teacher uses synthetic roster names), so the scrubber is tested on synthetic data. |
| G-2 | Shared phones: student can open parent views or consent; no sibling switch | **Accepted** | FR-IDC-10: profile switcher, 4-digit parent PIN (re-OTP or demo reset to change it) on `/parent/*` and consent routes, auto-lock back to the student profile after 5 minutes idle (T7.8) |
| G-3 | No workflow when recording is missed, the mic is dead, or audio is unusable | **Accepted** | FR-CAP-11: "No usable recording" path. At 14:30 IST the teacher gets a 1-tap "Confirm today's topic" card pre-filled from the pacing plan, and the plan says "based on today's planned topic". FR-CAP-12: live input-level meter and dead-mic warning (T2.7, T2.8) |
| G-4 | Model IDs, adaptive thinking and beta header unverified; no Anthropic rate-limit check | **Partly accepted** | **Disagree that the IDs are unverified:** `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`, adaptive thinking and `server-side-fallback-2026-07-01` match Anthropic's current documentation (Nov 2026). **Agree** that the account's tier and limits were never checked, and that features must be proven on the account itself. New NFR-CAP-01, T0.8 (Day-1 provider check, by 2 Dec), T0.9 (gateway rate limiter and degrade policy), H-07 widened to Anthropic |
| G-5 | Vision eval on clean adult handwriting overstates accuracy | **Partly accepted** | Real Grade 8 notebooks are children's data, so they cannot be collected before the pitch (ADR-06). FR-DATA-05 now requires ≥ 40% deliberately hard photos (crossed-out steps, cramped margins, pencil, ruled pages, shadows, angle, low light), and §11.7 reports clean and hard accuracy separately. A client-side blur and brightness check is added (T5.13). Real-notebook validation becomes a pilot gate (`[FULL]`) |
| G-6 | Spoken maths not normalised for WER or for extraction | **Accepted** | FR-CAP-13: deterministic spoken-maths normaliser (lexicon in English, Hindi and Hinglish), used before A2 and in the eval. §11.1 now reports normalised WER plus a maths-expression accuracy metric (MER), target ≥ 80% (T2.9) |
| G-7 | Pitch panel shows ₹440–660 per student with no bridge to scale economics | **Accepted** | FR-ADM-07: pilot-to-scale bridge view (one section → one school → 10 / 100 / 1,000 schools) against the ₹30–50 school price, with sources cited (T8.6). Also clarified: pilot running cost is the founder's investment, not the school's price |

### 15.2 Risk register

Owners: **F** founder, **CC** Claude Code (build agent), **T** hired teacher, **L** lawyer. Dates are 2026–27. Status for every row is *open* until its check passes.

| ID | Category | Risk | Sev. | Verdict | Mitigation in this PRD | Owner | Due |
|---|---|---|---|---|---|---|---|
| R-01 | Tech | Agent tool rounds push tutor p95 TTFT over 1.8 s | High | Already covered, tightened | Fast path ≥ 70% is a G3 gate (FR-AGT-02). `teacherExamples` are already in the `ContextPacket` (§8.5), so `get_teacher_example` is kept only for lessons from earlier days. Fallback: single-call tutor for the demo | CC | G3, 8 Jan |
| R-02 | Tech | 429 rate limits at the evening peak | Med | Accepted | T0.8 reads tier limits and computes peak need; T0.9 adds a per-model token bucket, a 2 s max queue wait, then degrades Sonnet → Haiku (the guardrail is never skipped); §11.8 adds a 40-concurrent burst test; buy a higher tier or deposit if needed | CC (test), F (tier) | 2 Dec check; 11 Dec limiter |
| R-03 | Tech | Prompt injection via transcript or student text | Med | Already covered, tightened | Guardrail stays outside A1 (§6A.1). **New:** FR-AGT-01 AC4 escapes or strips XML-like tags and role markers in transcript and student text before they enter prompts or tool results | CC | 11 Dec |
| R-04 | Tech | Managed Agents (beta) unavailable or slow for A5 | Low–Med | **Accepted, plan changed** | Batch scripts now run **first**. T1.3/T1.5 no longer depend on T1.8; A5 runs in parallel and replaces drafts only if they score better on the rubric. A5 is off the critical path | CC | 4 Dec scripts; 18 Dec A5 |
| R-05 | Tech/Legal | Cross-border LLM inference vs DPDP expectations | High | Accepted | FR-IDC-08/09 scrubbing; pseudonymous IDs (ADR-07); H-05 consent text discloses that de-identified lesson text and cropped notebook images are processed by an AI provider outside India; OQ-02 stays open for `[FULL]` | F + L (text), CC (scrub) | 8 Jan |
| R-06 | Functional | Transcript and photo PII bypasses FR-IDC-04 | High | Accepted (= G-1) | FR-IDC-08, FR-IDC-09, privacy eval extended to transcripts and vision outputs | CC | G2 (24 Dec), G3 |
| R-07 | Functional | Zero-capture days break the "knows today's class" USP | Med | Accepted (= G-3) | FR-CAP-11/12; demo step D2-alt rehearsed | CC | G4, 15 Jan |
| R-08 | Functional | Shared device exposes digest or consent | Med | Accepted (= G-2) | FR-IDC-10 | CC | G3, 8 Jan |
| R-09 | Functional | Vision accuracy drops on real Grade 8 writing | Med | Partly accepted (= G-5) | Hard subset ≥ 40%, split metric, client quality check; real-notebook gate in pilot | T (photos), CC | 31 Dec photos; G3 |
| R-10 | Ops | Critical path through T0.4 and T10.1 | High | Accepted | `packages/contracts` frozen by **Wed 2 Dec** (T0.3); new T0.4a mock gateway and fixture providers by 2 Dec, so lanes B, E and I start on mocks immediately; contract changes after 2 Dec need a WS0 PR | CC | 2 Dec; T10.1 11 Dec |
| R-11 | Ops | Phase 5 rehearsal buffer shrinks | High | Accepted | **Cut rule:** if G2 is not met by Thu 24 Dec, T5.9 (TTS), T6.4 (WhatsApp) and FR-DATA-06 (volunteer week) are cut automatically, without a further decision | F | 24 Dec |
| R-12 | Ops | Teacher approval bottleneck (H-09) | Med | Accepted | Approval scoped to the 4 demo chapters (OQ-06): all their concepts plus ≥ 20% of their questions. Other chapters stay `draft` and are excluded from the demo tenant | T, F | 15 Jan |
| R-13 | Ops | Eval and agent loops burn the ₹1,500/day dev cap | Med | Accepted | A6 multi-turn suites run in `replay` while prompts are tuned and `live` only for gate runs (≤ ₹600 per live run); A5 max 3 rubric iterations per chapter; budgets in `packages/config/budgets.ts` | CC | 11 Dec |
| R-14 | Logistic | Winter break collides with mock lessons (H-03) | High | Already covered, dated | Teacher contract and OQ-06 chapter choice locked by **Fri 4 Dec**; recordings 7–18 Dec; founder records 4 fallback lessons from NCERT scripts if fewer than 8 are done by 15 Dec | F, T | 4 Dec; 15 Dec |
| R-15 | Logistic | Hardware and mic delivery lag (H-01) | Med | Accepted | Order **two different** USB-C wireless lapel mic models on **Mon 30 Nov** (adds ₹4–6k); classroom phone and budget phones the same day | F | 30 Nov order; 7 Dec in hand |
| R-16 | Logistic | DLT and WhatsApp template approvals take 1–3 weeks | Med | Already covered, made explicit | Demo uses `DEMO_MODE` password login and in-app digests (OQ-05 default); live OTP and T6.4 are non-blocking and not on any gate | F | n/a |
| R-17 | Logistic | MRIS uses publisher books beyond NCERT (OQ-01) | Med | Already covered, dated | New H-11: confirm the MRIS Grade 8 book list by **4 Dec**. If publisher books are used, choose demo chapters whose topics are core NCERT | F | 4 Dec |
| R-18 | Logistic | School Wi-Fi fails during the pitch | Low–Med | Already covered, tightened | G5 now requires two full rehearsals by 22 Jan: one on a dedicated 5G hotspot (new H-12) and one in laptop replay mode | F, CC | 20–22 Jan |
| R-19 | Ops | Reliance on one hired teacher for lessons, labels, approvals and photos | Med | **New (added in v1.2)** | Identify a backup teacher by 11 Dec; a freelancer does gold transcripts (H-04) | F | 11 Dec |

### 15.3 Effect on freeze, pitch and cost

| Item | v1.1 | v1.2 | Change |
|---|---|---|---|
| Demo freeze | Fri 22 Jan 2027 | **Fri 22 Jan 2027** | No change |
| Pitch | Week of 25 Jan 2027 | **Week of 25 Jan 2027** | No change |
| Added build work | — | ≈ 6–7 agent-days (T0.4a, T0.8, T0.9, T2.7–T2.9, T5.13, T7.6–T7.8, T8.6) | Moving A5 off the critical path recovers ≈ 1–2 days on it |
| Phase 5 buffer | ≈ 5 working days | **≈ 4 working days** | Tighter. The R-11 cut rule protects it |
| Build budget to pitch | ≈ ₹1.35–2.25 lakh | **≈ ₹1.40–2.35 lakh** | +₹4–6k second mic model, +₹3–5k extra teacher time (hard photo set, backup teacher) |
| Running cost, 40 students | ₹17,500–26,500 / month | **Unchanged** | Scrubbing, PIN and normaliser are deterministic code. A higher Anthropic tier, if needed, is a prepaid deposit, not extra spend |

---

## Appendix A. Requirement-to-task traceability (PoC P0)

| Requirement | Tasks |
|---|---|
| FR-CUR-01..05 | T1.1, T1.2, T1.3, T1.5, T1.6 |
| FR-CAP-01..06 | T2.1, T2.2, T2.3, T2.4, T2.5 |
| FR-EXT-01..04 | T3.1, T3.2, T3.3, T3.4, T9.3 |
| FR-CTX-01..05 | T4.1, T4.2, T4.3, T4.4, T4.5 |
| FR-TUT-01..09, 11 | T5.1–T5.8, T5.11, T5.12, T9.4, T9.5, T9.6 |
| FR-LOOP-01..03 | T6.1, T6.2, T6.3 |
| FR-IDC-01..05 | T7.1–T7.4 |
| FR-ADM-01..04 | T0.4, T8.4, T9.1, T1.4 |
| FR-DEMO-01..03 | T8.2, T8.3, T8.5 |
| FR-DATA-01..05 | H-03, H-04, T8.1, T9.5, H-08 |
| NFR-* | T0.4, T0.7, T7.3, T7.4, T9.7, T9.8 |
| FR-AGT-01..08 *v1.1* | T10.1, T10.2, T10.3, T3.2, T5.2, T5.11, T5.12, T6.5, T1.8, T9.4, T9.5 |
| *v1.2* FR-CAP-11..13 | T2.7, T2.8, T2.9, T9.2 |
| *v1.2* FR-IDC-08..10 | T7.6, T7.7, T7.8, T9.7 |
| *v1.2* FR-ADM-07 | T8.6 |
| *v1.2* NFR-CAP-01 | T0.8, T0.9, H-07 |
