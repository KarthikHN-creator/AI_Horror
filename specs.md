AI Horror Room – Product & Technical Spec (v1)
Purpose of this document: This is the single source of truth for building AI Horror Room. If code, comments, or prompts conflict with this spec, the spec wins. If something is not covered here, take the simplest option consistent with this spec and record it in /docs/DECISIONS.md.
Audience: Codex (implementing agent) and the project owner.
1. Product Overview
AI Horror Room is a web game of suspense and deduction. The player types a short scenario seed (for example, “a family moves into an old house in Kerala”). The backend asks Gemini to invent a fictional paranormal investigation: a haunting, a missing group, or a cursed place. Behind the events sits one hidden true source of the horror. The player receives found evidence (WhatsApp-style chats, strange images, and found-footage or CCTV cam recordings), studies it as the dread builds, and finally chooses which theory explains what happened.
1.1 Goals
• Turn any short seed into a playable, atmospheric case in under 90 seconds.
• Make evidence feel found and real: chat UI, grainy night-vision frames, in-universe timestamps.
• Make dread build: evidence unlocks in three stages of rising intensity, and the UI reacts to a visible dread meter.
• Be fair: exactly one theory is true, the evidence contains enough clues to deduce it, and every misleading item can be explained once the truth is revealed.
• Never expose the true source to the browser before the case is solved or surrendered.
• Be safe to play: suspense and psychological horror only, a content warning before every case, and a jump-scare-free mode.
1.2 Non-Goals (v1)
• No accounts, multiplayer, leaderboards, or payments.
• No real video and no AI-generated audio (cam recordings are frame sequences; sound comes from a fixed bundled library).
• No graphic gore, violence, or on-screen death.
• No real people, real tragedies, real cults, real religions, or real named organisations.
• No mobile app (responsive web only).
2. The Core Loop and Source Types
Every case has exactly one true source from this fixed list:
Source type (sourceType)
Meaning
What fair evidence looks like
spirit
A vengeful or trapped spirit
At least one event no listed person could have caused, repeated across 2+ independent items (for example, a door opens on one camera while everyone is accounted for on another)
cult
A secretive human group acting in concert
2+ independent items showing coordinated human activity: schedules, repeated visitors, purchases, symbols, shared phrases
hoax
Someone staging events for a reason
A beneficiary with a motive, plus at least one mundane tell (timestamp mismatch, reused photo, a device, a path only a resident could take)
cursed_object
An item that carries the haunting
Event timing that follows the object’s location across 2+ items, starting when it arrived and moving when it moved
The server picks the true source type at random before calling Gemini and passes it in, so the model cannot default to ghosts. Gemini then invents the specifics (which spirit, which group, who staged it, which object).
The player is shown 4 theories (Easy, Medium) or 5 theories (Hard). Each theory has a title, a short summary, and its sourceType. Exactly one is true. On Easy and Medium the theories use 4 distinct source types; on Hard two theories may share a type with different specifics.
3. User Flow
1. Landing page: title, one-line pitch, a plain-language note that this is a horror game, and a “Begin” button.
2. Case creation: the player enters a scenario seed (20–500 characters), picks difficulty (Easy, Medium, Hard), and sets the Calm mode toggle (jump-scare-free; remembered in localStorage, default off).
3. Generation screen: progress steps Imagining the place → Writing the witnesses → Developing the footage → Sealing the file. Polls every 2 seconds.
4. Content warning gate: shown for every case once it is ready. It lists the case’s contentTags, explains Calm mode, and requires the player to press “I understand, open the file”. Evidence is unreachable until this is acknowledged (enforced by the server).
5. Case file (main game screen): brief, people involved, theories, evidence board (Chats, Images, Cams, Documents), dread meter, sound and effects controls.
6. Investigation: evidence unlocks in stages (section 8). The player may open items, use up to 3 hints, and keep private notes (browser only).
7. Accusation: the player chooses one theory and writes short reasoning (10–500 characters), then confirms.
8. Result screen: correct or wrong, the true source and explanation, the real timeline, which clues the player found or missed, which items were misleading and why, and a short eerie epilogue. Buttons: Play Again and Copy Result Link.
A Give Up action reveals the solution with status surrendered.
4. Tech Stack
Layer
Choice
Frontend
React 18 + Vite, React Router, Tailwind CSS, Zustand, Axios
Backend
Node.js 20+, Express 4, ES modules
Database
MongoDB with Mongoose
AI
Google Gemini via the official @google/genai SDK
Validation
Zod (requests and AI output)
File storage
MongoDB GridFS for generated images
Audio
Web Audio API (no extra library)
Testing
Vitest (frontend), Jest + Supertest (backend)
Tooling
ESLint, Prettier, dotenv, pino
Model names are configuration, not code: use GEMINI_TEXT_MODEL and GEMINI_IMAGE_MODEL. Before implementing, check the current Gemini API documentation for valid model names, structured output (JSON schema), and image generation, and follow it.
5. Repository Structure
ai-horror-room/
├─ SPEC.md
├─ CHANGELOG.md
├─ docs/DECISIONS.md
├─ client/
│  ├─ public/audio/            # bundled loops and stings + CREDITS.md
│  └─ src/
│     ├─ pages/                # Landing, CreateCase, Generating, ContentWarning, CaseFile, Result
│     ├─ components/           # DreadMeter, TheoryCard, EvidenceBoard, ChatViewer, ImageViewer, CamViewer, DocumentViewer, Notebook, AccuseModal, SettingsPanel, EffectsLayer
│     ├─ audio/                # soundController.js
│     ├─ store/                # zustand stores (settings, case)
│     └─ api/                  # axios client + endpoint functions
└─ server/
   └─ src/
      ├─ config/               # env, db, gemini client
      ├─ models/               # Case, Evidence, Attempt
      ├─ routes/ controllers/
      ├─ services/             # caseBlueprint, evidence, imageGen, validator, judge, gridfs
      ├─ prompts/              # prompt builders (no inline prompts elsewhere)
      ├─ schemas/              # Zod schemas
      ├─ middleware/           # session, rateLimit, errorHandler
      └─ fixtures/             # mock case for MOCK_AI mode
6. Data Model
6.1 Session identity
No login. The first request sets an httpOnly cookie hr_sid holding a random UUID. Every case belongs to its sessionId. A solved or surrendered case’s result page can be opened by anyone with the link (read-only).
6.2 Case (collection cases)
{
  _id, sessionId,                       // sessionId indexed
  seedScenario: String,
  difficulty: 'easy' | 'medium' | 'hard',
  calmMode: Boolean,
  status: 'generating' | 'ready' | 'solved' | 'failed' | 'surrendered',
  generationStep: 'blueprint' | 'evidence' | 'images' | 'finalising' | 'done',
  warningAcknowledged: Boolean,
  progress: { openedEvidenceIds: [ObjectId], hintsUsed: Number },
  publicCase: {                         // safe to send to the client
    title, brief, location, period,
    contentTags: [String],              // e.g. 'supernatural', 'found footage', 'missing persons'
    people: [{ id, name, role, knownStatus }],   // residents, witnesses, missing persons
    theories: [{ id, title, summary, sourceType }]
  },
  secret: {                             // select:false; never sent before solved or surrendered
    trueTheoryId: String,
    explanation: String,
    trueTimeline: [{ time, event }],
    keyClues: [{ clueId, description, evidencePlanIds: [String] }],
    misleading: [{ planId, pointsToTheoryId, whyMisleading }],
    epilogue: String,
    hints: [String]                     // ordered, vague to specific, max 3
  },
  createdAt, updatedAt
}
6.3 Evidence (collection evidence)
{
  _id, caseId,                          // caseId indexed
  planId: String,                       // 'e1', 'e2', ... links to blueprint and secret
  type: 'chat' | 'image' | 'cam' | 'document',
  stage: 1 | 2 | 3,
  dreadLevel: 1 | 2 | 3 | 4 | 5,
  soundscape: 'none' | 'drone' | 'wind' | 'whispers' | 'heartbeat',
  title, description, foundAt,          // foundAt = in-universe date/time
  status: 'pending' | 'ready' | 'failed',
  content: Mixed                        // shape depends on type (section 7)
}
Evidence documents never contain reliability or truth flags; those live only in secret.misleading.
6.4 Attempt (collection attempts)
{ caseId, sessionId, theoryId, reasoning, correct: Boolean, score: Number, cluesReferenced: [String], createdAt }
7. Evidence Specifications
Each case has 8–12 evidence items with at least: 2 chats, 2 images, 2 cams, 1 document.
7.1 chat (WhatsApp-style)
Structured JSON rendered by the client as a chat UI (bubbles, date separators, ticks, “This message was deleted”, voice-note bubbles with a transcript line).
content: {
  chatName, isGroup: Boolean, participants: [String],
  messages: [{ sender, text, time, date, kind: 'text' | 'voice_note' | 'deleted' | 'photo_ref', transcript?: String, photoRef?: String /* planId of an image item */ }]
}
Rules: 8–40 messages; natural informal language (Hinglish or regional phrasing only when the seed implies it); fear escalates gradually; clues are implied, never stated; characters may speculate about wrong theories (that is how misleading evidence works), but no message may confirm the true source outright.
7.2 image
Generated by the Gemini image model, stored in GridFS.
content: { fileId, mimeType: 'image/png', altText, imagePrompt }
Rules: eerie and ambiguous, never explicit. Anomalies are subtle and in the background (a figure at the edge of a window, a handprint on dusty glass, an object in the wrong place). No readable text inside images (put text clues in document items or altText). No blood, wounds, corpses, children in peril, or real people. altText is mandatory and describes the image for screen readers.
7.3 cam (found footage, night vision, doorbell, CCTV)
Video is out of scope. A cam item is a sequence of 3–5 generated still frames played by the client as an auto-advancing slideshow (1.5 s per frame) with play/pause and a scrubber.
content: {
  cameraName,                           // 'Hallway Cam 2', 'Doorbell', 'Handheld – Night 3'
  camStyle: 'night_vision' | 'doorbell' | 'handheld' | 'cctv',
  frames: [{ fileId, timestamp, caption }]
}
Rules: the look (green night vision, fisheye doorbell, shaky handheld, low-res CCTV) comes from the image prompt plus client-side CSS filters. The timestamp, REC dot, and battery icon are drawn by the client, not by the image model. Anomalies appear gradually across frames and must match secret.trueTimeline. Faces are never shown clearly.
7.4 document (supporting, text-only)
Used to carry text clues that images cannot: a journal page, a news clipping, a property record, a delivery receipt, a police-style incident note (all fictional).
content: { format: 'journal' | 'clipping' | 'record' | 'receipt' | 'note', body: String /* light markdown */, meta: Object }
8. Dread, Staging, and Atmosphere
8.1 Staged unlocking
• Stage 1 (3–4 items, dreadLevel 1–2): the ordinary beginning. Unlocked at the start.
• Stage 2 (3–5 items, dreadLevel 2–4): things escalate. Unlocks when at least 60% of Stage 1 items (rounded up) have been opened.
• Stage 3 (2–4 items, dreadLevel 4–5, includes at least one cam): the climax. Unlocks when at least 60% of Stage 2 items have been opened.
The server tracks progress.openedEvidenceIds and decides what is unlocked. Locked items are listed only as { id, type, stage, locked: true } with no title or content.
8.2 Dread meter
dread = round(100 × sum(dreadLevel of opened items) ÷ sum(dreadLevel of all ready items)), computed by the server and returned with the case. The client shows it as a meter that drives the effects in 8.3.
8.3 Effects by dread band (standard mode)
Dread
Visuals
Sound
0–30
Dark theme, soft vignette, light film grain
Quiet room tone (optional)
31–60
Slow UI light flicker, grain increases
Low drone loop
61–85
Occasional brief text glitch on titles, vignette tightens
Drone plus slow heartbeat
86–100
Stronger vignette, brief chromatic aberration on opening evidence
Heartbeat plus a quiet sting when opening Stage 3 items
Individual evidence items may add a soundscape layer while they are open.
8.4 Calm mode (jump-scare-free)
When calmMode is on (or the browser reports prefers-reduced-motion):
• No stings, no sudden audio, no screen shake, no flicker or glitch, no chromatic aberration.
• Ambient audio stays off until the player turns it on, and never exceeds a low fixed volume.
• Images and cam frames open behind a “Reveal” click rather than appearing at once.
• The server is told calmMode at creation, and prompts ask Gemini for milder imagery and less intense escalation (intensity: 'mild').
8.5 Safety rules for effects (always on)
• Nothing may flash more than 3 times per second (WCAG 2.3.1).
• Sound never autoplays; the player must enable it. Stings only fire after a deliberate click.
• A visible “Sound” and “Effects” control is always on screen; “Calm mode” can be switched at any time during a case.
• Audio files must be CC0 or self-made, with sources listed in client/public/audio/CREDITS.md.
8.6 Visual design
Near-black background, desaturated palette with a sickly green and a dim blood-red accent used sparingly, typewriter or old-serif headings with safe fallbacks, high text contrast (AA minimum), and fully responsive down to 360 px.
9. AI Generation Pipeline (Gemini)
Generation is asynchronous: POST /cases returns the case ID immediately and the client polls.
Step 0 – Input safety check
Validate the seed (20–500 characters), then screen it (rules plus a cheap Gemini classification) against section 14. Reject with VALIDATION_ERROR and a friendly message.
Step 1 – Blueprint (one text call)
The server chooses trueSourceType at random and passes it, with the seed, difficulty, intensity, and theory count, to Gemini. Gemini returns one JSON object (structured output, Zod-validated) containing publicCase, secret, and evidence plans: for each item its planId, type, stage, dreadLevel, soundscape, title, which clue(s) it carries, which theory it supports or undermines, and whether it is misleading.
Step 2 – Fairness validation (code, plus one cheap text call)
Regenerate (max 2 retries) if any check fails:
• Exactly one true theory; its id exists; its sourceType equals the server-chosen type; theory count and type rules from section 2 hold.
• At least 3 key clues point to the true theory, each mapped to at least one evidence plan.
• Every wrong theory is supported by at least one misleading item with a whyMisleading explanation (Hard: at least 2 for the most tempting wrong theory).
• At least one clue directly rules out the most tempting wrong theory.
• The type-specific evidence rules in section 2 are satisfied.
• No plan states the true source outright.
• Stage counts, dreadLevel ranges, and item-type minimums from sections 7 and 8 hold.
• Difficulty: Easy = 3+ direct clues and 0–1 misleading items; Medium = clues need cross-referencing two items; Hard = clues need 3+ items and at least one strongly misleading item.
• Content scan passes (section 14).
Step 3 – Evidence generation
Chats and documents: structured text calls, concurrency 4. Images and cam frames: image model calls, concurrency 2, at most 10 generated images per case. Each item is created pending and set to ready when done. A failed item is retried once; if it still fails, it becomes a text-only document built from the same plan so the case stays solvable.
Step 4 – Finalise
Set status: 'ready', generationStep: 'done'. If more than 25% of items still failed after fallback, set status: 'failed'.
Prompting rules
• Prompts live in server/src/prompts/ as functions; no inline prompt strings elsewhere.
• System instruction: “You are a horror game writer. Everything is fictional. Write suspense and psychological dread only; never graphic gore or violence.”
• Evidence prompts receive the full blueprint (including the secret) for consistency, but their output must never confirm the true source outright.
• Temperature: blueprint 1.0, evidence 0.8, judge 0.2.
• Always parse with Zod; on failure retry once with the validation error appended.
• Use Gemini safety settings at sensible defaults; a blocked response counts as a failed call.
10. Game Logic
10.1 Hints
Maximum 3 per case. Hint N returns secret.hints[N-1]. Hints never name the true theory.
10.2 Accusation
POST /accuse compares theoryId to secret.trueTheoryId on the server. Correctness is deterministic and never depends on the reasoning text. One accusation ends the case (solved).
10.3 Scoring (0–100)
• Correct theory: 60 points; wrong: 0.
• Hints: −10 each (this component cannot go below 0).
• Reasoning (0–40): a low-temperature Gemini call compares the reasoning with secret.keyClues and returns the clueIds the player referenced. Score = 40 × (referenced ÷ total key clues), rounded.
• Final score is clamped to 0–100.
The result payload includes cluesFound, cluesMissed, and the misleading items with their explanations.
11. REST API
Base path /api. JSON envelope: { ok, data?, error?: { code, message } }.
Method
Path
Description
POST
/cases
Body { scenario, difficulty, calmMode }. Starts async generation. Returns { caseId }.
GET
/cases/:id/status
{ status, generationStep, progress: { done, total } }.
GET
/cases/:id/warning
{ title, contentTags, calmMode } for the content warning gate.
POST
/cases/:id/acknowledge
Marks warningAcknowledged.
GET
/cases/:id
publicCase, evidence list (locked items minimal), dread, hintsUsed. 403 WARNING_NOT_ACKNOWLEDGED until acknowledged. Never includes secret.
GET
/cases/:id/evidence/:evidenceId
Full content. Marks it opened. 403 EVIDENCE_LOCKED if its stage is locked. Returns updated dread.
GET
/files/:fileId
Streams a GridFS image if it belongs to an unlocked item of the session’s case (or a solved case).
POST
/cases/:id/hint
Next hint and hintsUsed. 409 when none left.
POST
/cases/:id/accuse
Body { theoryId, reasoning }. Returns the result payload.
POST
/cases/:id/surrender
Reveals the solution; score 0.
GET
/cases/:id/result
Result payload, only if solved or surrendered. Public via link.
GET
/cases
The session’s cases (id, title, status, createdAt).
Error codes: VALIDATION_ERROR 400, NOT_FOUND 404, FORBIDDEN 403, WARNING_NOT_ACKNOWLEDGED 403, EVIDENCE_LOCKED 403, ALREADY_RESOLVED 409, NO_HINTS_LEFT 409, RATE_LIMITED 429, GENERATION_FAILED 502, INTERNAL 500.
12. Frontend Requirements
12.1 Routes
/ Landing · /new Create case · /case/:id/generating · /case/:id/warning · /case/:id Case file · /case/:id/result.
12.2 Key components
• DreadMeter: always visible on the case file; animates smoothly (no flashing).
• TheoryCard: title, summary, source-type badge; select one for the accusation; mark “suspect” or “doubt” locally.
• EvidenceBoard: tabs for Chats, Images, Cams, Documents; locked items shown as padlocked silhouettes with the stage number; a “new” dot on unopened items.
• ChatViewer: WhatsApp-like bubbles, voice-note bubbles with transcript, deleted-message style, linked photos.
• CamViewer: frame slideshow with timestamp, REC dot, battery icon, style-specific filter, play/pause, scrubber.
• ImageViewer and DocumentViewer: grid plus lightbox; document styling per format.
• Notebook: slide-over for private notes in localStorage per case.
• SettingsPanel: Sound on/off and volume, Effects on/off, Calm mode.
• EffectsLayer: renders vignette, grain, flicker, and glitch from the dread value and settings.
• AccuseModal: choose a theory, write reasoning, confirm with a “this is final” warning.
12.3 UX rules
• Loading, empty, and error states for every data-fetching component.
• Keyboard accessible, alt text on every image, AA contrast, effects off under prefers-reduced-motion.
• The client must never request or store secret data before resolution.
• A visible fictional-content notice on the case file: “This is an AI-generated work of fiction.”
13. Non-Functional Requirements
• Performance: case ready in under 90 s for about 10 items (target). Evidence endpoints under 300 ms. Effects must not drop the UI below 50 fps on a mid-range phone.
• Rate limiting: 3 case creations per hour per session and 10 per day per IP; 60 requests per minute per IP elsewhere.
• Cost control: max 12 evidence items and 10 generated images per case; global DAILY_CASE_LIMIT.
• Resilience: on boot, any case stuck in generating for more than 10 minutes becomes failed.
• Logging: structured logs with caseId on each generation step; never log keys.
• Security: helmet, CORS limited to CLIENT_URL, Zod on every route, httpOnly SameSite=Lax cookie, secret excluded from queries by default, locked evidence content and files never served.
14. Safety and Content Policy
• Allowed: suspense, dread, unexplained events, eerie imagery, missing persons, fictional cults, hauntings, cursed objects, human deception.
• Not allowed (reject the seed or the generated content): graphic gore or injury detail, depictions of harm to children, suicide or self-harm, sexual content or sexual violence, animal cruelty, hate content, real people, real crimes or tragedies, real religions or real named groups portrayed as evil, and instructions for real-world harm.
• Cults and organisations are always invented; settings may be real regions, but events are fictional.
• Show the content warning before every case (section 3, step 4) with the generated contentTags.
• A blocked or unsafe generation is a GENERATION_FAILED with an offer to try a different seed.
15. Environment Variables
# server/.env
PORT=5000
MONGODB_URI=
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=
GEMINI_TEXT_MODEL=
GEMINI_IMAGE_MODEL=
DAILY_CASE_LIMIT=200
SESSION_COOKIE_NAME=hr_sid
MOCK_AI=false
NODE_ENV=development

# client/.env
VITE_API_BASE_URL=http://localhost:5000/api
The Gemini API key lives only on the server.
16. Testing Requirements
• Unit: Zod schemas, the fairness validator (feed broken blueprints and assert rejection), staging and dread calculation, scoring.
• API (Supertest, Gemini mocked): GET /cases/:id never contains secret; evidence is unreachable before acknowledgement; locked evidence returns 403 and its files are not served; accusing twice returns 409; hints cap at 3; another session cannot read the case.
• Security test: a recursive search of every non-result response finds no trueTheoryId, explanation, trueTimeline, or misleading.
• Frontend: tests for ChatViewer, CamViewer, AccuseModal, and that Calm mode disables flicker, glitch, and stings.
• MOCK_AI=true returns a fixed fixture case so the full UI works offline.
17. Milestones (build in this order)
Each milestone must run and pass its acceptance checks before the next begins.
1. Scaffold: monorepo, Express health route, Vite app, Mongo connection, env validation, lint, session cookie. Accept: GET /api/health works; client loads.
2. Data layer and mock mode: models, schemas, fixture case, create, status, warning, acknowledge, get case, get evidence with staging and dread. Accept: the mock case plays through the API without exposing secret.
3. Case file UI: all pages and viewers with mock data, content warning gate, notebook. Accept: the mock case is fully browsable and locked stages unlock correctly.
4. Atmosphere: dread meter, effects layer, sound controller, Calm mode, settings panel. Accept: effects follow the dread bands; Calm mode and reduced motion disable them.
5. Gemini blueprint and validator: real structured generation with fairness checks and retries. Accept: 5 different seeds yield valid blueprints covering all four source types.
6. Evidence generation: chats and documents first, then images and cam frames via GridFS, with fallbacks and progress. Accept: a full case generates end to end.
7. Game loop: hints, accuse, surrender, scoring, result page, share link. Accept: all API tests in section 16 pass.
8. Hardening: rate limits, safety screening, restart recovery, logging, error states, responsive polish. Accept: the Definition of Done below.
18. Definition of Done (v1)
• A player can go from seed to result on desktop and mobile without errors.
• The true source is never present in any response before resolution, and locked evidence is never served.
• Every generated case has one deducible true theory under the fairness rules.
• The content warning appears before every case, and Calm mode removes all sudden audio and flashing effects.
• All tests pass; MOCK_AI=true works offline.
• README explains setup, env variables, audio credits, and how to run tests.
19. Future Scope (do NOT build in v1)
User accounts and history, daily case, leaderboards, real video for cam footage, AI-generated audio (voice notes, whispers), branching or survival modes, co-op investigation, more languages, and player-made cases.
20. Rules for Codex
1. Follow milestone order; do not start one until the previous one passes its acceptance checks.
2. Do not add libraries beyond section 4 without recording the reason in docs/DECISIONS.md.
3. Never expose secret fields or locked evidence outside the permitted endpoints.
4. Keep prompts in server/src/prompts/, validation in server/src/schemas/, and business logic in services/, not in controllers.
5. Never add effects that flash more than 3 times per second or sound that plays without a player action.
6. After each milestone, add a CHANGELOG.md entry listing any deviations from this spec.
7. When the spec is ambiguous, choose the simpler option and document it; do not stall.