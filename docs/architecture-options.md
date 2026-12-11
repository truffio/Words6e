# Words6e: Architecture Options

*2026-12-10 · Inputs: [functional-spec.md](functional-spec.md), [decisions.md](decisions.md), the [backlog](https://github.com/truffio/Words6e/issues) (38 features), [UI first cut](ui/ui-proposal.md) (agreed).*

---

## 1. Spec summary and architecture drivers

A browser vocabulary game for one child (three activities on photos of real rooms), plus a near-zero-effort way for the parent to add rooms: a GitHub issue with a phone photo and a word list. The objects are found automatically; problems become GitHub bugs; rooms appear on a public test site, and the parent promotes them one at a time to a public production site, both running on the parent's VPS in containers.

Most of the spec (gameplay rules, scoring, summary, iPad) is ordinary front-end work and doesn't change the architecture. Five things do:

| # | Driver | Why it decides the architecture |
|---|---|---|
| D1 | **Finding objects in a photo from a word list** (#12, #13, #16) | The heart of the project. Words are from class vocabulary, some unusual (*canister set*, *scouring pad*, *burner*), some are parts of others (*oven* in *stove*). Needs a model that understands both language and images. The parent must be able to fix misses with a *hint in words* (#16), which also needs language understanding. |
| D2 | **GitHub issues as the only authoring interface** (#11, #13, #16, #21, #36) | Something must react to issue events (opened, commented, labelled, closed), read the photo attachment, open and close bugs, and post status messages. |
| D3 | **Test vs production with per-room promotion** (#20, #21, #22) | The test site shows every room's latest version; production shows only promoted rooms, each frozen at the version that was approved, while other rooms move on. |
| D4 | **Self-hosted containers on a VPS, two HTTPS subdomains, no manual updates** (#20) | Decides packaging, image registry, how the VPS picks up new versions, and TLS certificates. |
| D5 | **Tap accuracy and highlight quality** (#2, #7, #15, #37) | The child must never be told "wrong" for a right tap. Region *shape* (box vs. outline of the object) affects both tap fairness and how the highlight looks. |

**Not drivers:** number of users (one child, public site, tiny traffic), real-time, offline use, accounts, data privacy beyond "photos are public" (D-09).

## 2. Assumptions and open questions

Assumptions (correct any of them):

- **A1. The VPS runs Docker** (with Compose) and ports 80/443 are free, or already behind a reverse proxy you can add two hostnames to. DNS for `words6e` and `testwords6e` under `parjupiter.cloud` points at the VPS.
- **A2. An Anthropic API key** can be used by GitHub Actions (stored as a repository secret). Spend: a few dollars a month at most (see each option).
- **A3. The game is written fresh** (D-05) but follows the Words design: same rules, same kind of tests. The Words rule modules (plain JavaScript, unit-tested) may be ported where it saves time; that's an implementation detail, not a carry-over of content.
- **A4. Photos are 3–12 MP phone pictures**, portrait or landscape; the game shows them landscape-letterboxed and they are downscaled to about 2048 px on the long edge for the web.
- **A5. Few rooms**, roughly one to a few a week; tens of rooms in total.

Open questions (none blocks choosing an option):

- **Q1. Make the repository public?** The game and photos are public anyway (D-09). A public repo gives unlimited free GitHub Actions minutes and avoids a known friction: **images attached to issues in a private repo are only reachable with authentication**, so the pipeline must download them with a token (expected to work, to verify in the first step). Container images on GitHub's registry would also be public, so the VPS needs no credentials to pull them.
- **Q2. What's already on the VPS** (another reverse proxy such as Traefik, Caddy or nginx)? It changes only the last mile of deployment.

---

## 3. What all three options share

To keep the comparison about what actually differs, these parts are the same in A, B and C:

- **Game (front end):** a static web app in **TypeScript**, built with **Vite**. The photo is shown as an image with an **SVG overlay** for regions, highlights and feedback; screens are plain HTML/CSS. No game engine: with real photos there is no sprite atlas or scene to render, and DOM/SVG is light on the iPad, accessible, and easy to test. Rules (round, retry/reveal, scoring, distractor choice, answer checking) live in plain TypeScript modules with no browser dependency, unit-tested with **Vitest**; end-to-end tests with **Playwright** (Chromium, then WebKit with an iPad profile).
- **Room content in the repository:** `rooms/<room-id>/` holds the original photo, `room.json` (name, words with alternatives, link to its issue) and `regions.json` (what the pipeline found: for each word, its regions, plus the list of words not found). Everything is in Git, so every change to a room is a versioned commit.
- **Test vs production (D3):** the **test site** is built from the latest content on `main`. A file **`production.json`** lists the promoted rooms and, for each, the **commit** it was approved at. The production build takes each promoted room's files *as they were at that commit* (`git show <commit>:rooms/<id>/…`), so changing or fixing a room never touches production until it is approved again (#17, #22). Promotion = the `approved` label → a workflow checks the room has no open bugs (#21), writes the room's current commit into `production.json`, commits, and deploys production.
- **Packaging and hosting (D4):** GitHub Actions builds **one container image per site** (`words6e:test`, `words6e:prod`), each a tiny static web server (**Caddy**) with the built site inside. Images are pushed to **GitHub Container Registry (GHCR)**. On the VPS, a **Docker Compose** file runs both, behind **Caddy as the front proxy**, which obtains and renews the HTTPS certificates for both subdomains automatically. **Watchtower** (a small container that checks the registry every few minutes and restarts a service when its image changes) picks up new versions, so no one logs in to the VPS after the one-time setup, and GitHub holds no SSH key to the server.
- **Photo processing:** resizing, rotation from the phone's orientation flag, WebP conversion and the review overlays are done at build time with **sharp** (Node image library).

## 4. Option A: Simple, "one vision call per room"

**In one sentence:** a GitHub Actions workflow reacts to room issues, asks Claude (vision) for a bounding box per word in one call, commits the result, and deploys the test site; the regions in the game are those boxes.

```mermaid
flowchart LR
  P[Parent: room issue<br/>photo + words] -->|issue event| GA[GitHub Actions<br/>room pipeline script]
  GA -->|photo + word list| C[Claude API<br/>vision: boxes per word]
  C -->|boxes, not-found list| GA
  GA -->|commit rooms/id/| R[(Repository)]
  GA -->|open/close bugs,<br/>status comment| P
  R --> B[Actions: build + image]
  B --> GHCR[(GHCR)]
  GHCR -->|Watchtower| V[VPS: Caddy<br/>test + prod]
```

**Components**

| Piece | Technology | Why |
|---|---|---|
| Room pipeline | Node/TypeScript script in a GitHub Actions workflow (`issues`, `issue_comment` triggers), `gh` CLI / Octokit | Same language as the game; Actions is free, already where the issues are, and needs no server. |
| Object finding | **Claude API**, `claude-opus-5-5`, vision with structured output: for each word, zero or more pixel boxes and a confidence | Understands unusual vocabulary and parts of objects; returns pixel coordinates on the image it sees (≤ 2576 px long edge); the same call can take the parent's hints. |
| Issue parsing | GitHub issue form (YAML template) → fields | Guided form on the phone (#11), easy to parse. |
| Everything else | Shared parts (§3) | |

**How it handles the hard parts**

- **D1 Finding objects:** one request per room: the photo (resized to what Claude processes, so coordinates map back exactly) plus the word list; Claude returns boxes for found words and lists words it can't find or isn't sure about. A **hint** (#16) is a new request with the hint text for that word only. **Weak spot:** a box is the only check; a confidently wrong box goes to the test site unflagged, and you'll catch it in the review view.
- **D2 GitHub:** the workflow is triggered by issue events; it downloads the attachment (with the workflow's token), runs the pipeline, commits, opens a bug per missing word, posts the status message (#12, #13). Comments on bugs are parsed for *remove*, *hint: …* or a new photo.
- **D3, D4:** shared (§3).
- **D5 Tap accuracy:** regions are **rectangles**. Tapping inside the box counts, which is generous: a right tap is never refused, but a tap on the floor between chair legs counts as *chair*. Boxes of parts sit inside boxes of wholes (pot inside stove), which the rules already treat as shared spots. The highlight is a dimmed photo with a rounded rectangle cut out: clear, but not the outline of the object.

**Data:** all in Git (photos, JSON). Backups = GitHub plus any clone. The VPS holds nothing that can't be rebuilt.

**Running it:** VPS you already have; GitHub Actions free (public) or within the 2 000 free minutes a month (private), about 2–4 minutes per room run; Claude API roughly **$0.05–0.50 per room run** (one image plus a short list; more with thinking), so **under $5 a month** at a few rooms a week *(estimate)*. To watch: failed workflow runs (GitHub emails you).

**Building it:** smallest of the three. Rough effort to the M1 milestone (first room on the test site): **1–2 weeks** of agent-driven work with your reviews. Skills: TypeScript, GitHub Actions, Docker basics. Biggest unknown: **how accurate Claude's boxes are on your real photos and class words**; settled by the first step below.

**Risks and limits:** box-only regions look and feel coarse for oblique or irregular objects; no automatic second opinion on placements; depends on one model provider (the request is small and could be pointed at another vision model if needed).

**Path forward:** B adds steps after the same call (outlines and a check); nothing is thrown away. Regions keep the same file format with an optional outline.

## 5. Option B: Balanced, "find, outline, check"

**In one sentence:** Option A's pipeline with two more steps: each box is refined into the **outline of the object** with a segmentation model, and a **second Claude pass checks every region** (crop by crop) before anything reaches the test site, flagging doubtful ones as bugs.

```mermaid
flowchart LR
  P[Room issue] --> GA[GitHub Actions<br/>room pipeline]
  GA -->|1. find| C1[Claude vision:<br/>boxes per word]
  C1 --> GA
  GA -->|2. outline| S[SAM 2 segmentation<br/>on the Actions runner, CPU]
  S --> GA
  GA -->|3. check: crops + outlines| C2[Claude vision:<br/>is this a 'colander'? good fit?]
  C2 --> GA
  GA -->|commit, bugs, status| R[(Repository / issue)]
  R --> D[Build + images → GHCR → VPS]
```

**Components** (on top of A)

| Piece | Technology | Why |
|---|---|---|
| Outlines | **SAM 2** (Meta's open "Segment Anything" model; small variant) run in a Python step on the GitHub Actions runner (CPU), prompted with each box | Turns a box into the object's actual shape; runs free on the runner (tens of seconds to a few minutes per photo on CPU); model files cached between runs. |
| Region check | Second Claude call: for each region, a crop with its outline drawn, "is this the *colander*? does the outline fit?" | Catches confident mistakes before you see them; low-confidence regions become bugs automatically (*"pot: not sure, please check"*), which fits D-18. |
| Hit map | Build step turns outlines into polygons (and a small padding for small objects, minimum tap size) | Fair taps on the object itself; nice highlight (glow around the real shape, as in Words). |

**How it handles the hard parts**

- **D1:** same finding call as A, then outline and check. A hint or "pot is wrong" comment re-runs the three steps for that word only. Expected result: fewer wrong regions reach the test site, and the ones that do are mostly marked as doubtful.
- **D2–D4:** as A.
- **D5:** regions follow the objects' shapes. Taps on the object count, taps on the floor between chair legs don't; parts are outlined inside wholes; highlights look like the object glowing. Small objects keep a minimum tap size.

**Data:** as A, `regions.json` gains a polygon per region (a few KB). Optionally a low-confidence flag per region.

**Running it:** as A, plus about 3–8 minutes per room run on Actions (model download cached), and roughly twice A's Claude cost: **$0.20–1 per room run, under $10 a month** *(estimate)*. To watch: the Python step's dependencies (pinned), model cache size.

**Building it:** **2–3 weeks** to M1. Adds Python and a segmentation model to the toolset, and a prompt for the check. Unknowns: SAM's speed on the Actions CPU (expected minutes, not hours; GPU not needed at this scale), the check prompt's false-alarm rate.

**Risks and limits:** more moving parts in the pipeline (two languages, a model download); two model calls can disagree, which needs a clear rule (the check wins and raises a bug). Still deterministic code: a new kind of request from you (e.g. "split *cabinet* into upper and lower") needs a code change.

**Path forward:** C wraps these same tools in an agent; the scripts become the agent's tools, unchanged.

## 6. Option C: Ambitious, "Claude as the room builder"

**In one sentence:** instead of a fixed script, an agent (**Claude Code running in GitHub Actions**, via Anthropic's GitHub Action) handles each room issue end to end: it runs B's tools, looks at its own overlays, retries what looks wrong, and talks with you in the issue in plain language.

```mermaid
flowchart LR
  P[Room issue / comment / label] --> GA[GitHub Actions]
  GA --> CC[Claude Code agent<br/>in the runner]
  CC -->|uses| T[Tools: find, outline, check,<br/>render overlay, build, gh]
  CC -->|looks at overlays, iterates| CC
  CC -->|commit, bugs, replies| R[(Repository / issue)]
  R --> D[Build + images → GHCR → VPS]
```

**Components** (on top of B)

| Piece | Technology | Why |
|---|---|---|
| Orchestrator | **Claude Code GitHub Action** (`anthropics/claude-code-action`), triggered by room-issue events, with a project instruction file describing the room workflow and rules | Handles free-form requests the script can't: "the pot is the black one on the stove", "split cabinet into upper and lower cabinet", "this photo is too dark, use the second one". Matches your "send it to Claude and Claude does it" (D-06) inside GitHub too. |
| Tools | B's scripts (find, outline, check, render overlay, build) as commands the agent runs | Keeps every step testable and reproducible on its own. |
| Guardrails | The agent may only touch `rooms/` and issues; promotion stays a separate, deterministic workflow on the `approved` label | The agent never puts anything on production (D-19). |

**How it handles the hard parts**

- **D1:** best results on difficult photos: the agent can look at the overlay, notice "*oven* covers the whole stove", and re-prompt, crop or zoom by itself before telling you. Handles any hint wording.
- **D2:** the conversation in the issue becomes natural: questions back to you ("I see two kettles, which one?"), not just status messages.
- **D3–D5:** as B.

**Data:** as B. Plus the agent's run logs in Actions.

**Running it:** **$0.50–3 per room conversation** on the API (an agent run reads and writes much more), or within a Claude subscription if the Action is set up with your subscription's token; **$5–30 a month** *(estimate)* at a few rooms a week. Actions time 5–15 minutes per run. To watch: agent runs that go off track, cost per run (set turn and budget limits).

**Building it:** **3–4 weeks** to M1: B's tools plus the agent's instructions, permissions and tests of its behaviour (harder to test: not deterministic). Unknowns: how consistently it follows the room workflow; keeping it from over-editing.

**Risks and limits:** non-deterministic (two runs on the same photo may differ); higher and less predictable cost; more to secure (an agent with write access to the repository, triggered by issue text: must be limited to your own issues, since anyone can comment on a public repo). The spec doesn't *need* conversation: *remove*, *hint* and *new photo* (#16) cover the agreed fixes.

**Path forward:** the most capable endpoint. Going back to B is easy since the tools are the same.

---

## 7. Comparison

| | A. Simple | B. Balanced | C. Ambitious |
|---|---|---|---|
| Fit to essential requirements | Full | Full | Full |
| Quality of found regions (D1) | Medium: boxes, no self-check | High: outlines + automatic check | Highest: agent re-checks its own work |
| Tap fairness and highlight look (D5) | Medium: generous boxes | High: object shapes | High: object shapes |
| Parent's effort per room | Low; you catch wrong boxes in review | Lower; doubtful regions are flagged for you | Lowest; it asks you when unsure |
| Time to M1 (estimate) | 1–2 weeks | 2–3 weeks | 3–4 weeks |
| Running cost (estimate) | < $5 / month | < $10 / month | $5–30 / month |
| Maintenance effort | Low | Medium (Python + model step) | Medium–High (agent behaviour) |
| Predictability / testability | High | High | Medium |
| Flexibility for new kinds of requests | Low | Medium | High |
| Scaling headroom (rooms) | Ample for this project | Ample | Ample |
| Lock-in | Low (one small model call) | Low | Medium (agent tooling) |
| Overall risk | Low–Medium (accuracy unknown) | Medium (more parts) | Medium–High |

## 8. Recommendation

**Option A to start, built so that B's two extra steps slot in without rework, and a decision on adding them made on evidence from the first real photos.** In practice: build A's pipeline with the regions file already able to carry outlines and a confidence flag; run the web kitchen photo through it as the very first task.

Why, for this project:

1. **The review view and the bug workflow already catch mistakes.** You agreed (D-17, D-18) to check every room on the test site before it goes to production, so a self-checking pipeline is a convenience, not a safety requirement. A gets you there fastest and cheapest.
2. **Boxes are on the generous side of the "never wrong when right" rule.** A child tapping the object is always accepted; the cost is that a few near-misses count as right, which suits a game for a beginner.
3. **The real unknown is accuracy on your photos and class words, and only a test settles it.** A is the cheapest way to get that answer; B's extra steps are a contained addition if the answer is "not good enough".

**What would change my mind:**

- **Go straight to B** if, on the test kitchen and one of your own photos, more than about **1 word in 10** lands in the wrong place, or if the box highlights look too crude to you in Look and identify.
- **Consider C** if you find yourself regularly wanting to ask for things outside *remove / hint / new photo*, or if you prefer talking to the pipeline in sentences over a fixed set of replies, and accept a higher, less predictable cost.
- **Stay on A for good** if your review of the first three or four rooms finds almost nothing to fix.

## 9. First steps (Option A)

1. **Accuracy spike (half a day):** pick a freely licensed kitchen photo with about a dozen of the Words kitchen words (D-12), send it with the word list to Claude, draw the boxes on the photo, and look at them together. Do the same with one photo of your own. Decides A vs. B (see above).
2. **Settle Q1 and Q2:** public or private repository, and what runs on the VPS. Then the one-time VPS setup: DNS for both subdomains, Docker Compose with Caddy and Watchtower, test site serving a placeholder page over HTTPS.
3. **Skeleton of the room pipeline:** the "New room" issue form, the workflow that parses it and downloads the photo, and a status comment back on the issue, without detection yet. This proves the GitHub side (D2) end to end, including attachment download.

---

## 10. Decision

**Pending.**
