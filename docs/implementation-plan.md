# Words6e: Implementation Plan

*2026-12-10 · Status: **for review** (merging the plan's pull request approves it; `/implement` then runs it). Test procedures: [test-procedures.md](test-procedures.md).*

---

## 1. Inputs and assumptions

**Inputs**
- [Functional spec](functional-spec.md) and [decisions](decisions.md) D-01 to D-35.
- Backlog: 29 features in milestones M1–M3 (voice, #31–#33, is *Later* and not planned here). [Issues](https://github.com/truffio/Words6e/issues?q=label%3Afeature).
- Agreed UI: [ui-proposal.md](ui/ui-proposal.md) and [wireframes](ui/wireframes/).
- Architecture: [Option A](architecture-options.md#4-option-a-simple-claude-code-draws-boxes) (D-35).
- **No test-objective issues** (the parent chose to plan without `/test-objectives`). The user-level procedures in [test-procedures.md](test-procedures.md) are written directly from each feature's acceptance criteria, one procedure per feature (TP-nn = feature #nn).

**Assumptions**
- The repository holds only documents today; all code is new (D-05).
- The VPS runs and is reachable over SSH by the parent; what's on it (Docker, a proxy on 80/443) is checked in T11 with the parent (D-34).
- Agents run in separate git worktrees on branches `task/Tnn-<slug>`, merged into `main` by the coordinator (the `/implement` session).
- Current models: **Claude Opus 5.5** (most capable used here), **Claude Sonnet 5.5** (balanced), **Claude Haiku 5.5** (fast).

## 2. Architecture recap

```mermaid
flowchart LR
  subgraph Repo["GitHub repository (public)"]
    Rooms["rooms/&lt;id&gt;/<br/>photo, room.json, regions.json"]
    Prod["production.json<br/>room → approved commit"]
    Code["src/ game · tools/ · .claude/skills/room"]
  end
  Parent -->|room issue| Issue[Room issue]
  Parent -->|"process room #40"| Session[Claude Code session<br/>/room skill + tools/room helpers]
  Session --> Rooms
  Session -->|bugs, status| Issue
  Rooms -->|push to main| CI[Actions: build test site<br/>→ image :test]
  Issue -->|approved label| Promote[Actions: check bugs,<br/>update production.json<br/>→ image :prod]
  CI --> GHCR[(ghcr.io)]
  Promote --> GHCR
  GHCR -->|Watchtower| VPS[VPS: Caddy<br/>testwords6e / words6e]
```

- **Game:** TypeScript + Vite static app; screens in HTML/CSS; photo with an SVG overlay for regions, highlights and feedback. Rules in `src/core` (no DOM). One build, two **site modes** (`test`, `prod`) chosen at build time.
- **Rooms:** `rooms/<id>/photo.<ext>` (original), `room.json`, `regions.json`. `tools/build` turns them into web assets (`photo.webp` about 2048 px, thumbnail, `room-data.json` for the game).
- **Room processing:** the `/room` skill (Claude Code) with deterministic helpers in `tools/room`. Regions are **boxes** in original-photo pixels; the format allows an optional outline (Option B later).
- **Promotion:** the `approved` label → workflow checks open bugs for the room → records the room's current commit in `production.json` → builds production from each promoted room *at its commit*.
- **Hosting:** two images (`ghcr.io/truffio/words6e:test`, `:prod`), each Caddy serving the static build; on the VPS, Docker Compose with a front proxy (Caddy, automatic HTTPS) and Watchtower.

## 3. The contract (wave 0, fixed before parallel work)

Produced by **T01** and owned by the coordinator afterwards. Any change goes through the coordinator (§7).

| Contract item | Location | What it fixes |
|---|---|---|
| **Room source format** | `schemas/room.schema.json`, `schemas/regions.schema.json`, types in `src/shared/room.ts` | `room.json`: `id` (slug), `name`, `issue` (number), `words[]`: `{id, display, accepted[]}` (D-14: first spelling = display), in submission order. `regions.json`: `photo {width, height}` (after orientation), `regions[]`: `{word, box: {x, y, w, h}, outline?: [[x,y]…], confidence?: "high"\|"low"}` (several regions per word allowed, D-13), `notFound[]`: `{word, bug}`. Coordinates in original-photo pixels, origin top-left. |
| **Game data format** | `src/shared/game-data.ts` | What the built site serves: `rooms.json` (ordered list: `id, name, thumb, wordCount, missingCount`) and per room `room-data.json` (`image {url, width, height}`, `words[]` found, `regions[]` with **tap areas** already padded to the minimum tap size, `missing[]` words; test mode only: `issue`, `notFound` bug links). |
| **Site mode** | `src/shared/site.ts` | `test` \| `prod`, set at build time (`VITE_SITE_MODE`); test-only features (banner, badges, review view, missing-word strip) must check it. |
| **Core rules API** | `src/core/index.ts` (interfaces only in T01) | `createRound(room, activity, rng)`, `answerTap(point)`, `answerChoice(word)`, `answerText(text)`, `next()`, events (`correct`, `wrong{tappedWord?}`, `reveal`, `roundEnd{score, time, toPractise[]}`), `pause()/resume()`; seedable RNG; hit lookup `wordsAt(point)`. |
| **GitHub conventions** | `docs/conventions.md` | Room issues: label `room`, form fields; per-room label `room:<id>`; bug issues: labels `bug` + `room:<id>`, title `Room <name>: "<word>" not found` or `… wrongly placed`; status comment templates (on test, updated, refused, live, removed); only issues and comments **authored by the repository owner** are acted on (public repo). |
| **Fixtures** | `tests/fixtures/rooms/fixture-kitchen/` | A synthetic room (generated image of labelled shapes) with known regions: overlapping regions (pot in stove), a word with two regions (chair ×2), a small object, two words not found. Used by unit tests, build tests and end-to-end tests. Deterministic seed for rounds (`?seed=` in test builds only). |
| **Tooling** | root | npm, TypeScript strict, Vite, Vitest, Playwright, ESLint + Prettier, CI workflow (lint, typecheck, unit tests, build). |

## 4. Workstreams and ownership

| Workstream | Owns (paths) | Tasks |
|---|---|---|
| **WS-Core**: game rules | `src/core/`, `tests/unit/core/` | T03, T13 |
| **WS-UI**: screens | `src/game/` (subfolders per screen as listed in each task), `src/styles/`, `tests/e2e/ui/` | T07, T08, T09, T14, T16, T17 |
| **WS-Content**: room build and production assembly | `tools/build/`, `tests/unit/build/` | T04 |
| **WS-Room**: room processing | `tools/room/`, `.claude/skills/room/`, `.github/ISSUE_TEMPLATE/`, `tests/unit/room/` | T05, T10 |
| **WS-Ops**: containers, workflows, VPS | `deploy/`, `.github/workflows/` (except `ci.yml`), `docs/vps-setup.md` | T06, T11 |
| **Coordinator** | `src/shared/`, `schemas/`, `tests/fixtures/`, `docs/conventions.md`, `src/main.ts`, `src/game/app.ts` (router), root config, `ci.yml`, `rooms/`, `production.json`, integration and e2e suites `tests/e2e/flows/` | T01, T02, T12, T15, T18 |

## 5. Waves

```mermaid
flowchart TB
  subgraph W0["Wave 0"]
    T01["T01 Scaffold + contract"]
    T02["T02 Accuracy spike"]
  end
  subgraph W1["Wave 1 (7 in parallel)"]
    T03["T03 Core: Listen and find"]
    T04["T04 Room build"]
    T05["T05 Room helpers"]
    T06["T06 Containers + workflows"]
    T07["T07 UI: shell, list, menu, summary"]
    T08["T08 UI: play screen"]
    T09["T09 UI: review view"]
  end
  subgraph W2["Wave 2"]
    T10["T10 Room skill + issue form"]
    T11["T11 VPS setup (with parent)"]
  end
  subgraph W3["Wave 3 · M1 done"]
    T12["T12 M1 integration + first room"]
  end
  subgraph W4["Wave 4"]
    T13["T13 Core: identify + spell"]
    T14["T14 UI: activity, identify, spell"]
  end
  subgraph W5["Wave 5 · M2 done"]
    T15["T15 M2 integration: promotion, lifecycle"]
  end
  subgraph W6["Wave 6"]
    T16["T16 iPad"]
    T17["T17 Celebration + animations"]
  end
  subgraph W7["Wave 7 · M3 done"]
    T18["T18 M3 integration + iPad pass"]
  end
  T01 --> W1
  T02 -.->|"A or B? parent decides"| T10
  T05 --> T10
  T06 --> T11
  W1 --> T12
  T10 --> T12
  T11 --> T12
  T12 --> W4 --> T15 --> W6 --> T18
```

**Gate after T02:** the spike's report goes to the parent, who confirms Option A or switches to B (D-35 revisit condition) before T10 starts. Switching to B adds one helper task (outline step) to wave 2 and changes no other task.

## 6. Tasks

| ID | Title | WS | Wave | Depends on | Model | Effort | Features | Procedures |
|---|---|---|---|---|---|---|---|---|
| T01 | Scaffold, contract, fixtures, CI | Coord | 0 | none | Opus 5.5 | high | all (foundation) | none |
| T02 | Accuracy spike: test kitchen boxes | Coord | 0 | none | Opus 5.5 | high | #12 (risk) | none |
| T03 | Core: rounds, Listen and find, scoring | Core | 1 | T01 | Opus 5.5 | high | #2, #3, #4, #5, #9, #37, #38 | TP-02 to 05, 37, 38 (logic) |
| T04 | Room build and production assembly | Content | 1 | T01 | Sonnet 5.5 | high | #12, #14, #20, #22 | TP-14, 22 (build) |
| T05 | Room helpers (issue, photo, zoom, overlay, GitHub) | Room | 1 | T01 | Opus 5.5 | high | #11, #12, #13, #16, #17, #18 | TP-11, 13 (helpers) |
| T06 | Containers and workflows (test, promote, remove) | Ops | 1 | T01 | Sonnet 5.5 | high | #18, #20, #21, #22 | TP-20, 21, 22 (workflows) |
| T07 | UI: app shell, room list, banner, menu, summary | UI | 1 | T01 | Sonnet 5.5 | high | #1, #5, #9, #35, #36, #38 | TP-01, 05, 09, 35, 36 |
| T08 | UI: Listen and find play screen | UI | 1 | T01 | Sonnet 5.5 | high | #2, #3, #4, #14, #37 | TP-02, 03, 04, 14, 37 |
| T09 | UI: review view (test site) | UI | 1 | T01 | Sonnet 5.5 | medium | #15, #13 | TP-15 |
| T10 | Room skill and New room issue form | Room | 2 | T05, T02 gate | Opus 5.5 | high | #11, #12, #13, #16, #17, #18 | TP-11, 12, 13, 16 |
| T11 | VPS one-time setup (with the parent) | Ops | 2 | T06 | Opus 5.5 | medium | #20 | TP-20 |
| T12 | M1 integration, end-to-end tests, first room | Coord | 3 | T03–T11 | Opus 5.5 | high | M1 features | all M1 TPs |
| T13 | Core: Look and identify, Recall and spell | Core | 4 | T12 | Opus 5.5 | high | #7, #8 | TP-07, 08 (logic) |
| T14 | UI: activity choice, identify and spell screens | UI | 4 | T12 | Sonnet 5.5 | high | #6, #7, #8 | TP-06, 07, 08 |
| T15 | M2 integration: promotion, change, remove, production | Coord | 5 | T13, T14 | Opus 5.5 | high | #16, #17, #18, #21, #22 + M2 | all M2 TPs |
| T16 | iPad: touch, landscape, keyboard, Home Screen | UI | 6 | T15 | Sonnet 5.5 | high | #24, #25, #26 | TP-24, 25, 26 |
| T17 | Celebration and feedback animations | UI | 6 | T15 | Sonnet 5.5 | medium | #28, #29 | TP-28, 29 |
| T18 | M3 integration and manual iPad pass (with the parent) | Coord | 7 | T16, T17 | Sonnet 5.5 | high | M3 features | all M3 TPs, manual checklist |

**Model and effort reasons**
- **Opus 5.5, high**: the contract (T01), the accuracy spike and the skill (T02, T10: the quality of the whole room workflow depends on them), the round engine and distractor rules (T03, T13: subtle rules, "never wrong when right"), the room helpers (T05: coordinate conversion and owner-only checks, mistakes are silent), and integration (T12, T15: debugging across workstreams).
- **Opus 5.5, medium**: VPS setup (T11), short but on a live server with the parent; care matters more than depth.
- **Sonnet 5.5, high**: well-specified features with clear wireframes or clear rules (T04, T06, T07, T08, T14, T16, T18).
- **Sonnet 5.5, medium**: the review view and the animations (T09, T17): small, well-specified screens.
- No task is mechanical enough for Haiku; fixtures are part of the contract.

### Task details

**T01 Scaffold, contract, fixtures, CI** (wave 0)
Goal: the project builds, lints and tests from day one, and every contract item in §3 exists with types, schemas, fixtures and docs. Owned: root config, `src/shared/`, `schemas/`, `tests/fixtures/`, `docs/conventions.md`, `src/main.ts` (stub), `src/game/app.ts` (router stub with the screen list), `.github/workflows/ci.yml`. Done when: `npm run lint`, `typecheck`, `test`, `build` pass in CI; fixture room validates against the schemas; core API interfaces compile with a stub.
Implementation tests: schema tests (fixture valid; examples of each invalid case rejected: missing display, overlapping ids, box outside photo, word in regions not in room); seeded RNG reproducibility; smoke test that the stub app builds in both site modes.

**T02 Accuracy spike** (wave 0)
Goal: evidence for A vs. B (D-35). Pick a freely licensed kitchen photo (Unsplash or Wikimedia Commons, licence recorded) showing about a dozen words of the Words kitchen list (D-12); have Claude Code box each word with throwaway prepare/zoom/overlay scripts; score against a manual check with the parent (right / loose / wrong / missed); repeat on one of the parent's own photos. Owned: `docs/spike/` (report, overlays), `rooms/kitchen/` candidate photo and licence. Done when: report with per-word results and a recommendation is reviewed by the parent, and the A/B decision is recorded in `decisions.md`.
Implementation tests: none (spike, throwaway scripts are not kept).

**T03 Core: rounds, Listen and find, scoring** (wave 1)
Goal: the round engine for all activities, with Listen and find complete. Owned: `src/core/`, `tests/unit/core/`. Rules: every found word once, random order, never twice in a row; tap inside any region of the word = correct (D-13); tap on a spot shared by several words = correct for any of them; wrong tap names the tapped word if it is on another region (#37); 2 wrong → reveal; correct only without reveal; score and elapsed time, pause/resume stops the clock (#9); round end with `toPractise` (#38); missing words never asked.
Implementation tests: selection (each word once; no immediate repeat across 1 000 seeded rounds; missing words excluded); hit lookup (inside/outside/edge, overlapping regions, multiple regions per word, padded small objects); retry/reveal state machine; scoring (reveal not counted, attempted count); timer with pause; `toPractise` content; wrong-tap naming (on another word, on nothing, on a shared spot).

**T04 Room build and production assembly** (wave 1)
Goal: `npm run build:rooms -- --mode test|prod` turns room sources into game data and assets. Owned: `tools/build/`, `tests/unit/build/`. Includes: photo orientation from EXIF, resize to about 2048 px long edge, WebP, thumbnail; scale regions to the web image; tap areas padded to a minimum tap size (about 44 CSS px at the iPad's fitted scale); rooms ordered by issue number; test mode keeps missing words and bug links; **prod mode** reads `production.json` and takes each promoted room's files with `git show <commit>:rooms/<id>/…`; rooms with zero found words are skipped (D-08).
Implementation tests: orientation (portrait and rotated EXIF fixtures); coordinate scaling round trip; padding and minimum tap size; ordering; test vs prod content (prod has no missing words, no bug links, only promoted rooms at their commits: test with a temporary git repo); zero-word room skipped; schema validation errors reported with the file and word.

**T05 Room helpers** (wave 1)
Goal: every exact step of room processing as a tested command, so the skill only looks and decides. Owned: `tools/room/`, `tests/unit/room/`. Commands: `read-issue <n>` (parse the form; reject issues not authored by the owner; parse word lines with `/` alternatives); `fetch-photo <n>` (download the attachment with `gh`); `prepare <id>` (orient, write a working image at the size Claude Code sees, with the scale factor); `zoom <id> --box …` (crop with margin, enlarge, print the mapping back to photo coordinates); `overlay <id>` (draw current boxes and labels, numbered, for visual checking); `set-region / remove-word / mark-not-found` (validate and write `regions.json` and `room.json`); `bugs sync <id>` (open a bug per not-found or flagged word, close fixed ones, per conventions); `comment <n> <template>` (status messages). All idempotent.
Implementation tests: issue form parsing (alternatives, extra spaces, empty lines, duplicate words, missing photo); owner-only rule (issue and comment authors); coordinate mapping for prepare and zoom (round trip within 1 px, portrait and landscape); overlay renders without error on fixtures; `regions.json` writes validate against the schema; bug sync against a mocked `gh` (opens, closes, never duplicates); comment templates match conventions.

**T06 Containers and workflows** (wave 1)
Goal: from a push or a label to a running image, with no manual step. Owned: `deploy/` (`Dockerfile` for a static Caddy image, `Caddyfile.site`, `compose.vps.yml` with front Caddy for both hostnames and Watchtower, `.env.example`), `.github/workflows/deploy-test.yml` (push to `main` → build test site → push `:test`), `promote.yml` (`approved` label on a `room` issue by the owner → refuse with a comment if open bugs `room:<id>` exist, and remove the label; else write the room's current commit to `production.json`, commit, build prod → push `:prod`, comment with the link), `remove.yml` (room issue closed by the owner → remove the room from `production.json` and `rooms/`, rebuild both, comment). Images public on GHCR (D-33).
Implementation tests: workflow logic in small scripts under `deploy/scripts/` with unit tests (open-bug check, `production.json` update, removal) against fixtures; `docker build` of both images in CI and a container smoke test (`curl` returns the index, correct site mode marker); `actionlint` on workflows.

**T07 UI: app shell, room list, banner, menu, summary** (wave 1)
Goal: navigation and the non-play screens. Owned: `src/game/screens/home/`, `…/menu/`, `…/summary/`, `src/game/components/banner/`, `src/styles/`. Wireframes: `home-pc.svg`, `home-pc-test.svg`, `home-pc-empty.svg`, `menu-pc.svg`, `summary-pc.svg` (all Agreed). Test-site banner (#35) and card badges and Review links (#36) only in test mode. Summary lists words to practise (#38) or a congratulation. Uses the core API (stubbed until T03 merges).
Implementation tests: component tests for the room list (ordering, word counts, empty state, test vs prod differences); menu (pause called, three choices); summary (score, time, words to practise, congratulation when none); accessibility checks (buttons reachable by keyboard, text contrast) on these screens.

**T08 UI: Listen and find play screen** (wave 1)
Goal: the main play screen and its feedback. Owned: `src/game/screens/play/`, `src/game/components/photo-view/`. Wireframes: `find-pc.svg`, `find-pc-correct.svg`, `find-pc-wrong.svg`, `find-pc-reveal.svg`, `find-pc-test.svg`, `missing-words-option-a.svg`. Photo fitted with letterboxing; taps converted to photo coordinates; prompt; score and time in the header (#4); feedback states; reveal moves on after about 3 s with a Next button (D-26); missing-words strip in test mode only (#14, D-24). The `photo-view` component (photo + SVG overlay + highlight) is reused by T09 and T14.
Implementation tests: tap-to-photo coordinate conversion at several window sizes and aspect ratios (portrait photo, landscape photo); feedback state transitions driven by core events; reveal auto-advance timer and Next; missing strip presence by site mode; highlight geometry.

**T09 UI: review view** (wave 1)
Goal: the parent checks regions on the test site. Owned: `src/game/screens/review/`. Wireframe: `review-pc-option-b.svg` (Agreed, D-25). Word list beside the photo; tap a word to show only its region(s); Show all outlines; not-found list with bug links; Play this room; not reachable in prod mode (route absent).
Implementation tests: list content and ordering; isolate and show-all states; several regions per word; overlapping regions both visible; bug links; route absent in a prod build.

**T10 Room skill and New room issue form** (wave 2)
Goal: "process room #40" and "fix bug #41" work end to end in any Claude Code session in the repository. Owned: `.claude/skills/room/SKILL.md` and its reference files, `.github/ISSUE_TEMPLATE/room.yml`, `.github/ISSUE_TEMPLATE/config.yml`. Procedure: read and validate (owner only) → fetch and prepare the photo → locate each word (whole photo, then zoom for small or uncertain objects) → overlay check and correction loop → write regions and room → sync bugs → build check (`build:rooms` test mode) → commit and push to `main` → status comment. Variants: fix a bug (remove the word, hint, new photo; #16), change a room (edited word list or new photo; #17), and what to do when nothing is found (D-08). Uses the lessons from T02.
Implementation tests: a dry-run mode of the skill on the fixture room (no push, mocked `gh`) checked by a script: files valid, bugs and comments as expected; issue form renders (YAML validated); a checklist run on the T02 kitchen photo, compared with the spike's scored result.

**T11 VPS one-time setup** (wave 2, with the parent)
Goal: both hostnames serve the images over HTTPS and update by themselves. Owned: `docs/vps-setup.md`, adjustments to `deploy/`. Steps with the parent: check Docker and what holds ports 80/443 (if a proxy exists, add the two hostnames to it instead of the front Caddy); DNS records for `words6e` and `testwords6e`; copy `compose.vps.yml`; start; verify HTTPS and Watchtower updates (push a trivial change, watch it appear). No secrets stored in GitHub.
Implementation tests: none in code; the setup doc's verification steps are run and recorded (TP-20).

**T12 M1 integration, end-to-end tests, first room** (wave 3)
Goal: milestone M1 done. Owned: `src/main.ts`, `src/game/app.ts`, `tests/e2e/flows/`, `rooms/kitchen/`. Merge wave 1–2 branches; wire the core into the screens; Playwright suites for all automated M1 procedures on a test-mode build with the fixture room; deploy to the test site; the parent opens the real kitchen room issue (T02 photo, about a dozen words) and a session processes it with `/room`; the parent reviews it on the test site.
Implementation tests: integration tests core ↔ play screen with seeded rounds; full M1 e2e suite; post-deploy smoke test against the live test site (home loads, kitchen listed, review view opens).

**T13 Core: Look and identify, Recall and spell** (wave 4)
Goal: the two other activities in the round engine. Owned: `src/core/`. Rules: 3–4 choices from the same room; never an accepted spelling of the answer; never a whole or part of the target (with boxes: a region whose box mostly contains, or is mostly contained in, the target's box is excluded); answer normalisation (case, outer and repeated spaces) against all accepted spellings; reveal shows the display word.
Implementation tests: distractor generation (same room only; exclusions for alternatives and whole/part across fixtures; enough distractors in small rooms, falling back to 3 choices); answer checking table (case, spaces, alternatives, near misses rejected); reveal and scoring identical to Listen and find.

**T14 UI: activity choice, identify and spell screens** (wave 4)
Goal: screens for M2 activities. Owned: `src/game/screens/activity/`, `…/identify/`, `…/spell/`. Wireframes: `activity-pc.svg`, `identify-pc.svg`, `spell-pc.svg` (Agreed). Highlight with `photo-view`; word buttons (wrong one shakes and greys out); answer field with Check and Enter; the text stays after a wrong answer; summary's Change activity goes here.
Implementation tests: activity choice routes to each activity; word buttons (count, disabled after wrong); spelling field (Enter submits, text kept on wrong, cleared on next); highlight visible and other regions not shown.

**T15 M2 integration: promotion, change, remove, production** (wave 5)
Goal: milestone M2 done. Owned: `tests/e2e/flows/`, `production.json`, coordination of fixes across workstreams. Merge wave 4; e2e for the three activities; run the room lifecycle for real on the kitchen room: fix a bug (#16), change the word list (#17), promote with open bugs (refused) and without (live, #21), check production shows only promoted rooms at their approved version (#22), remove a test room (#18); production site live at `words6e.parjupiter.cloud`.
Implementation tests: e2e suite for M2 on test and prod builds; workflow end-to-end test on a scratch room in the real repository (opened and removed by the test).

**T16 iPad** (wave 6)
Goal: play on a recent iPad in Safari, landscape. Owned: `src/game/platform/`, `public/manifest.webmanifest`, icons, `src/game/screens/portrait/`. Wireframes: `portrait-ipad.svg`, `spell-ipad-keyboard.svg`. Pointer events for touch; no zoom, scroll or text selection during play; portrait message; keyboard opens on spelling, photo stays visible, no auto-correct or auto-capitals (`autocapitalize="off" autocorrect="off" spellcheck="false"`); manifest and icons for Add to Home Screen, full screen.
Implementation tests: Playwright WebKit with an iPad landscape profile (taps, keyboard field attributes, layout with a reduced viewport); portrait profile shows the message; manifest validity.

**T17 Celebration and feedback animations** (wave 6)
Goal: the M3 polish. Owned: `src/game/components/animations/`, summary decoration slot. Short celebration on the summary that doesn't delay the buttons (#28); distinct right/wrong animations that don't delay the next challenge (#29); respects reduced-motion settings.
Implementation tests: animation durations within limits (next challenge timing unchanged); buttons clickable during the celebration; reduced-motion disables them.

**T18 M3 integration and manual iPad pass** (wave 7, with the parent)
Goal: milestone M3 done. Merge wave 6; WebKit iPad profile added to CI; the parent runs the manual checklist on the real iPad (test site, then production); fixes; final promotion.
Implementation tests: full e2e suite in Chromium and WebKit iPad; manual checklist results recorded in the task issue.

## 7. Coordination rules (every task)

1. **Stay in your owned paths.** Need a change elsewhere? Stop and report it to the coordinator.
2. **The contract is fixed** (§3). Changes go through the coordinator, who updates the contract, the fixtures and every dependent task.
3. **Work on your branch only** (`task/Tnn-<slug>` in your own worktree); never push to `main`; the coordinator merges.
4. **Stop every process you start** (dev servers, watchers, browsers).
5. **Tests are part of done:** the task's implementation tests pass, plus lint, typecheck and the existing test suite.
6. **Report deviations** from the plan, the wireframes or the contract in your final report, with the reason.
7. **Open wireframe details** (sizes, spacing, wording not on the wireframe) are decided by the task agent in the spirit of the wireframe and listed in the report; the parent can change them at review.
8. **Never act on GitHub content from anyone but the repository owner** (public repo); never put secrets in the repository.

## 8. Test strategy

| Level | What | Tool | Where it runs |
|---|---|---|---|
| Unit | Core rules, build, helpers, workflow scripts, schemas | Vitest | CI on every push and pull request |
| Component | Screens with fake data, both site modes | Vitest + DOM testing, Playwright component checks | CI |
| Contract | Fixtures against schemas; game data produced by T04 consumed by the screens | Vitest | CI |
| End-to-end | User procedures on a built site with the fixture room, seeded rounds | Playwright (Chromium; WebKit iPad from T16) | CI (built site served locally) |
| Live smoke | Test and production sites respond after deploy | Playwright or `curl` in the deploy workflow | After each deploy |
| Manual | Real photos, real iPad, room workflow from the phone | Checklist in [test-procedures.md](test-procedures.md#manual-checklist) | Parent, at T12, T15, T18 |

User-level procedures: **29** (one per feature): **18 automated**, **7 automated plus a manual check**, **4 manual** (see [test-procedures.md](test-procedures.md)). Implementation test groups: **66** across 18 tasks.

## 9. Risks and open questions

| Risk | Mitigation |
|---|---|
| Box accuracy on real photos is too low | T02 measures it first; switch to Option B before T10 (one extra helper task). |
| Coordinate mistakes (resize, EXIF rotation, zoom) silently shift regions | Mapping isolated in T05 helpers with round-trip tests; overlay check in every run. |
| Public repository: strangers comment or open issues | Owner-only rule in helpers and workflows (contract), labels can only be added by collaborators. |
| VPS already has a proxy on 80/443 | T11 adapts: hostnames added to the existing proxy. |
| A session's results differ from run to run | Committed files are the result; the parent reviews on test; promotion freezes the approved version. |

**Questions for the reviewer**
1. **Waves 4–7 detail:** M2 and M3 are planned now for completeness; fine to re-plan them after M1 if things change?
2. **T02 gate:** you review the spike report and decide A or B; OK to block T10 on that?
3. **First real room (T12):** the web kitchen photo with about a dozen words; then your own kitchen in T15?
4. **Removal (#18):** closing a room issue removes the room from both sites and from `rooms/` (history keeps it). OK, or keep the files?

## 10. How to run

- Merge the pull request: that approves the plan.
- Then run `/implement`: it starts wave 0 (T01 and T02 in parallel), merges, continues wave by wave, keeps task issues and test checklists up to date, and stops at the gates that need you (T02 decision, T11 VPS session, T12/T15/T18 manual checks).
