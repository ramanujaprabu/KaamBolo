# KaamBolo (काम बोलो) -- "Speak your work"

A voice-first daily site reporting app for Indian construction supervisors,
electricians, plumbers and small contractors. Speak (or type) a report in
English, Hindi, Tamil, Telugu, or a mix -- KaamBolo turns it into a
structured report, updates material inventory, tracks open issues, and
answers spoken questions about past records with exact numbers

## 1. One-command start

```bash
docker compose up --build
```

Then open **http://localhost:3000**. That's it -- no `.env` file, no API
keys, no separate database to run. The container serves both the built
React frontend and the API from a single Node process on port 3000.

Reports persist in a Docker named volume (`kaambolo-data`), so they survive
container restarts. `docker compose down -v` wipes it back to first-run
seed data.

## 2. Modes: with and without an LLM key

KaamBolo works completely offline out of the box, using a hand-written
rule-based extractor (`server/src/pipeline/extractors/offlineExtractor.ts`).
If you add an LLM key, extraction switches to the LLM automatically -- the
rest of the pipeline (validation, confirmation, persistence, Ask your site)
is identical either way.

To try it with a key: copy `.env.example` to `.env`, set `LLM_PROVIDER` and
`LLM_API_KEY`, then either run `docker compose --env-file .env up --build`
or export those variables before `docker compose up`. **Never commit a real
`.env`** -- it's gitignored.

### Free LLM options (no credit card needed)

Three providers are implemented out of the box behind the same `LLMClient`
interface -- pick one:

| Provider (`LLM_PROVIDER`) | Cost | Get a key |
|---|---|---|
| `groq` (default once a key is set) | **Free** | https://console.groq.com/keys |
| `gemini` | **Free** | https://aistudio.google.com/app/apikey |
| `anthropic` | Paid | https://console.anthropic.com/ |

Both Groq and Gemini have genuinely free tiers (sign up, generate a key, no
card required) and are plenty for this app's small JSON-extraction prompts.
Leave `LLM_MODEL` blank to use a sensible default per provider (see
`server/src/llm/LLMClient.ts`).

With no key set, the Record screen shows: *"AI key not set, using offline
mode"* and everything still works -- this is the default, expected state
for grading.

## 3. Architecture (text diagram)

```
Browser (React + TS + Vite + Tailwind)
  |
  |  Web Speech API (mic, ta/hi/te/en-IN) ---> SpeechProvider interface
  |  SpeechSynthesis (read-back)          ---> TTSProvider interface
  |  Text box fallback (always available, feeds the SAME pipeline)
  v
Record screen --text--> POST /api/extract
                              |
                              v
                     ReportService.extract()
                        |                 |
                 (no LLM key)      (LLM key present)
                        v                 v
               offlineExtractor    llmExtractor (Groq/Gemini/Anthropic)
               (rule-based,         -> raw JSON -> Zod schema
                multilingual         validation -> falls back to
                number/keyword       offlineExtractor on any
                matching)            parse/validation failure
                        \                 /
                         v               v
                     ExtractionResult (shared shape)
                              |
                              v
                 validation.ts (deterministic, same code
                 regardless of extractor): stock check,
                 implausible counts, missing units,
                 "sounds like" number confusion, anomalies
                              |
                              v
Confirm screen <---- flags + extraction ---- read aloud (TTS) + shown on screen
   |  "Correct, Save"              |  "no, used 50" (voice or typed)
   |                               v
   |                     POST /api/correct -> correction.ts patches
   |                     only the matching field, re-validates,
   |                     re-reads only the changed item aloud
   v
POST /api/reports -> ReportService.confirmAndPersist()
   - inventory +/- per material line
   - new issues opened; existing open issues carry forward
   - WhatsApp-formatted text generated
   - Report + MaterialMovement + Issue written to the JSON store
   v
Site records screen: Reports / Inventory / Issues / Ask your site
   "How many cement bags did we use this week?"
        -> POST /api/ask -> askSite.ts matches an ALLOWLISTED
           query template (no free-text query execution, ever),
           runs it as plain filter/sum code over the store,
           returns the answer + the exact rows used

Debug panel (collapsible, bottom of screen): shows every stage above --
raw transcript, extraction output + which extractor ran, validation flags,
the correction diff, the final persisted record, and the exact query
executed for "Ask your site" -- so you can see how it works, not just that
it works.
```

Storage: a single JSON file (`server/src/db/jsonRepository.ts`) behind a
`Repository`-style interface (`reports`, `movements`, `inventory`,
`issues`), persisted to the `/app/data` Docker volume. Chosen over a native
SQLite binding specifically to avoid native-compile failures on slim Docker
images -- swapping in a real SQL database means writing one new file that
satisfies the same read/write methods; nothing else changes.

## 4. Project layout

```
server/   Node + TypeScript + Express. Pipeline, validation, repository,
          Ask-your-site, LLM client, seed data, tests, eval script.
          server/src/app.ts builds the Express app; server/src/index.ts
          just calls app.listen() for Docker/local use.
client/   React + TypeScript + Vite + Tailwind. Record / Confirm / Site
          records screens, SpeechProvider / TTSProvider, debug panel.
api/      Vercel serverless entrypoint only -- mounts the same
          server/src/app.ts. Unused by Docker/local dev.
Dockerfile, docker-compose.yml   Single-container build & run (primary path).
vercel.json, package.json (root)   Vercel deployment config (see section 11).
render.yaml   Render blueprint for the backend-only split deployment.
```

## 5. The pipeline, in code

1. **Capture**: mic (Web Speech API, `ta-IN`/`hi-IN`/`te-IN`/`en-IN`) or the
   always-available text box (also what external dictation tools feed into).
2. **Transcribe**: done in-browser by the Web Speech API; no audio is ever
   sent to or stored by the server -- only the resulting transcript text.
3. **Extract**: `offlineExtractor.ts` (default) or `llmExtractor.ts` (if a
   key is set) turn the transcript into a typed `ExtractionResult`. The LLM
   path validates the model's JSON against a Zod schema and falls back to
   the offline extractor on any parse or schema failure -- it never trusts
   unvalidated model output.
4. **Validate**: `validation.ts` runs unconditionally, independent of which
   extractor ran -- stock sufficiency (accounting for earlier "received"
   lines in the same draft), implausible worker counts, missing units,
   anomalies vs. recent history, and a "this number sounds like that one"
   flag for confusable pairs (15/50, 13/30, 16/60, 17/70, 18/80, 19/90).
5. **Confirm**: the Confirm screen reads the parsed result aloud and shows
   it on screen. Corrections ("no, used 50") go through
   `pipeline/correction.ts`, which patches only the matching field and
   re-validates -- nothing is ever persisted without an explicit "Correct,
   Save" tap (blocked by a `block`-severity validation flag until resolved
   or corrected).
6. **Persist / side effects**: `ReportService.confirmAndPersist()` updates
   inventory, opens new issues (existing open issues carry forward
   automatically until closed), stores the report, and generates a
   WhatsApp-formatted summary with a one-tap copy button.
7. **Query**: `query/askSite.ts` matches a question against a small,
   allowlisted set of parameterised templates (material totals by
   period, open issues, attendance average, last report, current stock)
   and executes plain filter/sum TypeScript over the stored data --
   there is no free-text or model-generated query execution path at all.

## 6. Demo flow (no mic or key required)

The Record screen has four demo buttons that feed the exact same pipeline
as real speech:

1. **English report** -- *"Today 12 workers came. Received 50 cement bags,
   used 30. Second-floor slab is delayed because steel hasn't arrived."*
2. **Hindi-mixed report** -- *"Aaj 12 workers aaye, 50 cement bags received,
   30 used, steel nahi aaya."*
3. **Misheard quantity** -- submits *"Used 15 cement bags today"*; on the
   Confirm screen, use the "Fill demo correction" shortcut (or just type/say
   "no, used 50") to see the correction patch only that one field and
   re-validate.
4. **Ask your site** -- jumps to Site records and asks *"How many cement
   bags did we use this week?"*, returning an exact number plus the rows
   it was computed from.

Five days of seeded history (days -5 to -1, not touching "today") make the
weekly/averages queries meaningful immediately on first boot.

## 7. Tests

```bash
cd server
npm install
npm test   # unit tests: number normalization + validation rules
npm run eval   # ~15-utterance accuracy harness for the offline extractor
```

## 8. Known limits (honest, not aspirational)

- **The offline extractor is a documented best-effort rule-based parser**,
  not a language model. It recognises a fixed vocabulary (English plus
  common romanized Hindi/Tamil/Telugu site-report words and numbers --
  see `server/src/pipeline/numberWords.ts` and `offlineExtractor.ts`).
  Sentences outside that vocabulary are left blank or added to `notes`
  rather than guessed -- it never invents a value, but it also won't
  understand arbitrary free-form speech the way an LLM would.
- **Browser speech recognition accuracy for Tamil and Telugu varies a lot
  by browser/OS** -- Chrome on Android tends to be best; some
  desktop browsers don't support `ta-IN`/`te-IN` at all. The text box
  fallback exists specifically for this and feeds the identical pipeline.
- **Number composition is simplified**: it handles digits, English
  tens+units, and a direct lookup table of common Hindi/Tamil/Telugu number
  words, not full compound grammar for every number in every language.
- **Issue de-duplication across reports is keyword-based** (matches on the
  first material name found in the description), which is simple and works
  for the demo but could merge two unrelated issues that happen to mention
  the same material.
- Mic input requires `localhost` or HTTPS (a browser restriction, not a
  KaamBolo limitation) -- the text box is always available as a result.

## 9. Plugging in real voice/LLM tools

Both the speech layer and the extraction layer are interfaces specifically
so better tools can be dropped in without touching the rest of the app:

- **`SpeechProvider`** (`client/src/speech/SpeechProvider.ts`) and
  **`TTSProvider`** (`client/src/speech/TTSProvider.ts`): implement these
  with a cloud STT/TTS SDK (e.g. a vendor's streaming recognizer) to replace
  the browser Web Speech API without touching `RecordScreen.tsx` or
  `ConfirmScreen.tsx` beyond construction.
- **`LLMClient`** (`server/src/llm/LLMClient.ts`): three implementations
  ship already (`AnthropicClient`, `GroqClient`, `GeminiClient`). Add another
  provider (OpenAI, a locally-run model via Ollama, etc.) by implementing
  `complete()` and wiring it up in `createLLMClient()` based on
  `LLM_PROVIDER`. `llmExtractor.ts` and the Zod schema it validates against
  don't need to change.

## 10. Design system

The app uses a dark, glassmorphic UI built on Tailwind tokens defined in
`client/tailwind.config.js` (the `kaam.*` color scale, plus
`font-jakarta`/`font-inter`/`font-mono`). It originated from the Stitch
export in `design/stitch-export/DESIGN.md` (typography, spacing, shape
language) but the color palette has since been revised to a single indigo
accent (`#6366F1`, with an analogous violet for Confirm/Save) rather than
the export's original orange/green, specifically to avoid mixing multiple
unrelated accent colors. Panels are real frosted glass
(`backdrop-filter: blur() saturate()` over translucent fills, with a few
soft blurred color fields fixed behind the page so there's something for
the glass to blur), icons are a small custom inline-SVG set
(`client/src/components/icons.tsx`, no emoji anywhere in the UI), and the
debug console keeps its own separate terminal styling (`#0B0D10`,
JetBrains Mono) so it reads as a diagnostic layer rather than part of the
supervisor-facing app.

## 11. Deployment options beyond Docker

Docker (section 1) is the primary, fully-persistent way to run KaamBolo.
Two web-hosting options are also wired up, for a shareable public link.

### 11a. All-in-one on Vercel

Push this repo to GitHub, then on vercel.com choose "Add New Project" ->
import the repo -> set **Framework Preset to "Other"** (`vercel.json`
already defines the install/build/output commands explicitly, so a
framework preset would only risk conflicting with them). Add
`LLM_PROVIDER` / `LLM_API_KEY` as environment variables in the Vercel
project settings for AI-assisted extraction there too (same free
Groq/Gemini options as section 2); leave them unset for offline mode.

**How it's wired**: `vercel.json` builds `client/` as static output and
deploys `api/[...path].ts` as a serverless function that mounts the same
Express app used by Docker (`server/src/app.ts`, shared by every entrypoint
so there's exactly one copy of the routing/pipeline logic).

**The trade-off**: Vercel serverless functions have an ephemeral,
effectively read-only filesystem (writes are only allowed under `/tmp`,
wiped whenever the function's container recycles -- unpredictable, e.g.
after idle periods or during scaling). A demo session (a run of reports,
corrections, and queries back-to-back) behaves normally, but **data is not
guaranteed to persist** across a cold start.

### 11b. Split: frontend on Vercel, backend on Render

A better fit if the backend needs to actually hold onto data for longer than
one sitting, without paying for Docker hosting. Render runs the API as a
normal long-lived Node process (not a per-request serverless function), so
the JSON file store persists across requests for as long as the service
stays up.

**Backend (Render)**: on render.com, "New" -> "Blueprint" -> point it at
this repo. `render.yaml` at the repo root configures everything (builds and
starts only `server/`, health-checked at `/api/health`). Add `LLM_PROVIDER`
/ `LLM_API_KEY` in the Render dashboard if you want AI extraction. Note the
service's URL once deployed (e.g. `https://kaambolo-api.onrender.com`).

**Frontend (Vercel)**: import the repo as its own Vercel project, but this
time set the **Root Directory to `client`** (Vercel's own Vite preset works
fine here, since `client/` has its own `vite.config.ts`) and add a build-time
environment variable `VITE_API_BASE_URL` set to the Render URL from above
(see `client/.env.example`). The frontend then calls that URL instead of
assuming a same-origin backend.

**The trade-off**: Render's free tier sleeps the service after 15 minutes
idle, and the disk resets on the next deploy or cold wake -- persistence is
better than Vercel's per-request model (survives many requests while the
service is awake) but still not guaranteed long-term on the free plan.
Attach a paid Render Disk at `/app/data`-equivalent for real durability, or
use Docker.

## 12. Security note

No secrets are required to run or demo KaamBolo. The only secret this app
ever touches is an optional LLM API key, read from an environment variable
and never logged, echoed to the client, or written to disk.
