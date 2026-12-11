# Words6e: Architecture Options

*2026-12-10, revision 2 · Inputs: [functional-spec.md](functional-spec.md), [decisions.md](decisions.md), the [backlog](https://github.com/truffio/Words6e/issues) (38 features), [UI first cut](ui/ui-proposal.md) (agreed).*

> **Revision 2.** Rewritten after D-31 and D-32: objects are found by **Claude Code**, in a session the parent starts on demand ("process room #40"), not by a script calling an API and not on the VPS. Revision 1 compared API-based pipelines; they are dropped.

---

## 1. Spec summary and architecture drivers

A browser vocabulary game for one child (three activities on photos of real rooms). The parent adds a room by opening a GitHub issue with a phone photo and a word list, then asking a Claude Code session to process it. Claude Code finds the objects, writes the room, opens bugs for problems and publishes the room to the public test site; the parent promotes rooms one at a time to the public production site. Both sites run in containers on the parent's VPS.

Most of the spec (gameplay rules, scoring, summary, iPad) is ordinary front-end work. Five things decide the architecture:

| # | Driver | Why it matters |
|---|---|---|
| D1 | **Claude Code finds objects in a photo from a word list** (#12, #13, #16; D-31) | Claude Code sees images at a reduced size, so its boxes must be mapped back to the photo precisely, and small objects need a closer look. Words are class vocabulary, some unusual, some parts of others (*oven* in *stove*). Hints in words (#16) must be understood. |
| D2 | **On demand, in a session** (D-32) | Room processing is a *procedure Claude Code follows* (a project skill), not a server. It must give the same kind of result whoever starts it and whenever: same files, same bugs, same messages. |
| D3 | **Test vs production with per-room promotion** (#20, #21, #22) | Test shows every room's latest version; production shows each promoted room frozen at the approved version, while other rooms move on. Promotion must work from a phone, without a session. |
| D4 | **Self-hosted containers on a VPS, two HTTPS subdomains, no manual updates** (#20) | Packaging, registry, how the VPS picks up new versions, TLS certificates. |
| D5 | **Tap accuracy and highlight quality** (#2, #7, #15, #37) | The child must never be told "wrong" for a right tap. Region shape (box vs. outline) affects tap fairness and how highlights look. |

**Not drivers:** traffic (one child), real-time, offline, accounts, privacy beyond "photos are public" (D-09).

## 2. Assumptions and open questions

- **A1. The VPS runs Docker** (with Compose); ports 80/443 are free or behind a reverse proxy you can add two hostnames to. DNS for `words6e` and `testwords6e` under `parjupiter.cloud` points at it.
- **A2. Claude Code sessions run on your PC** (this machine: Windows, Git Bash, `gh` signed in as you), or from your phone through Remote Control to it. Usage is covered by your Claude subscription; no Anthropic API key is needed anywhere.
- **A3. The game is written fresh** (D-05), following the Words design; Words' plain-JavaScript rule modules may be ported where it saves time.
- **A4. Photos are 3–12 MP phone pictures**, portrait or landscape; downscaled to about 2048 px on the long edge for the web.
- **A5. Few rooms**: one to a few a week, tens in total.

Open questions (none blocks choosing an option):

- **Q1. Settled: public** (D-33). Container images are public, so the VPS pulls them with no credentials; GitHub Actions minutes are unlimited.
- **Q2. The VPS already runs** (D-34). Still to check at setup: whether Docker is installed and whether a reverse proxy already holds ports 80/443. If one does, the two sites are added to it instead of a new Caddy; nothing else changes.

---

## 3. What all three options share

- **Game:** a static web app in **TypeScript**, built with **Vite**. The photo is an image with an **SVG overlay** for regions, highlights and feedback; screens are HTML/CSS. No game engine: with photos there is no scene to render, and DOM/SVG is light on the iPad, accessible and easy to test. Rules in plain TypeScript modules, unit-tested with **Vitest**; end-to-end tests with **Playwright** (Chromium, later WebKit with an iPad profile).
- **Room content in the repository:** `rooms/<room-id>/` holds the original photo, `room.json` (name, words with alternatives, issue number) and `regions.json` (per word: its regions; plus words not found). Every change to a room is a commit, which is what makes per-room promotion possible.
- **The room procedure is a project skill** (`.claude/skills/room/`, invoked as `/room 40`) that any Claude Code session in the repository follows. It is written once, versioned with the code, and calls small **helper scripts** for every step that must be exact. The deterministic parts are code with unit tests; Claude Code does the looking and judging.
- **Helper scripts (Node/TypeScript, sharp):** read the issue and download the photo (`gh`); prepare the photo (rotate from the phone's orientation flag, resize to a known working size so the coordinates Claude Code reads map back exactly); **crop and zoom** a region so small objects can be located on a close-up; **draw an overlay** of current boxes and labels for Claude Code to check visually; validate and write `regions.json`; open and close bugs and post the status comment in the agreed format (#12, #13).
- **Publishing:** the session commits the room and pushes to `main`. A **GitHub Actions** workflow builds the test site and its container image; it needs no session.
- **Promotion (D3):** a file **`production.json`** lists promoted rooms and the **commit** each was approved at. The `approved` label on a room's issue triggers a GitHub Actions workflow (no session, works from the phone) that refuses if the room has open bugs (#21), otherwise records the room's current commit, builds production from each promoted room's files *as they were at its commit*, and deploys. Changing or fixing a room never touches production until it is approved again (#17, #22).
- **Hosting (D4):** one container image per site (`words6e:test`, `words6e:prod`), each a small static web server (**Caddy**) with the built site inside, pushed to **GitHub Container Registry**. On the VPS, **Docker Compose** runs both behind **Caddy** as the front proxy, which gets and renews the HTTPS certificates for both subdomains. **Watchtower** (a small container that checks the registry every few minutes and restarts a service whose image changed) picks up new versions, so no one logs in to the VPS after the one-time setup.

```mermaid
flowchart LR
  P[Parent, phone:<br/>room issue] -->|"process room #40"| S[Claude Code session<br/>/room skill + helpers]
  S -->|look, box, zoom,<br/>check overlay| S
  S -->|commit rooms/id/, push| R[(GitHub repo)]
  S -->|bugs, status comment| P
  R --> A[GitHub Actions:<br/>build test image]
  P -->|approved label| B[GitHub Actions:<br/>check bugs, build prod image]
  A --> G[(Container registry)]
  B --> G
  G -->|Watchtower| V[VPS: Caddy<br/>test + production]
```

The three options differ in **what Claude Code produces and how much help it gets**.

## 4. Option A: Simple, "Claude Code draws boxes"

**In one sentence:** Claude Code looks at the prepared photo, writes a box for each word, zooms in where needed, checks its boxes on an overlay, and corrects them; the tap regions in the game are those boxes.

**How a room is processed**
1. Read issue #40, download the photo, prepare it.
2. Look at the photo; write a first box per word, or mark the word as not found.
3. For small or uncertain objects, crop and zoom, locate the object on the close-up, and convert back to photo coordinates (the helper does the arithmetic).
4. Draw the overlay; check every box against the photo; fix and redraw until satisfied.
5. Write `regions.json`, commit, push; open a bug per missing word; post the status comment with the test links.

Hints (#16): you comment on the bug, then ask a session to "fix bug #41"; it re-runs steps 2–5 for that word with your hint. A new photo re-runs everything.

**Hard parts**
- **D1:** zoom-and-check makes up for the reduced size Claude Code sees; overlay review catches gross mistakes before you do. A box is only as precise as Claude Code's reading of the photo: good for whole objects, looser for thin or oblique ones.
- **D2:** the skill fixes the steps and the output formats; helpers do all writing to GitHub, so messages and bugs look the same every time.
- **D5:** regions are **rectangles**. Generous: a tap on the object always counts (the "never wrong when right" rule is safe), but a tap on the floor between chair legs counts as *chair*. The highlight is the photo dimmed with a rounded rectangle cut out.

**Running it:** no extra cost beyond your Claude subscription and the VPS. GitHub Actions only builds (a few minutes per push; free if public, well within the 2 000 free minutes if private). A room takes a session **about 5–15 minutes** *(estimate)*.

**Building it:** **1–2 weeks** to M1 *(estimate)*: the game, the helpers, the skill, the build and deployment. Skills: TypeScript, GitHub Actions, Docker basics. Biggest unknown: **box accuracy on your photos**, settled by the first step below.

**Risks and limits:** results vary a little between runs (two sessions may draw slightly different boxes; the committed result is what counts, and you review it). Coarse regions for irregular objects. Someone must start a session for each room and each fix.

**Path forward:** B adds one helper; the skill gains one step. Nothing is rewritten.

## 5. Option B: Balanced, "boxes, then outlines"

**In one sentence:** Option A, plus a **segmentation helper** (SAM 2, Meta's open "Segment Anything" model, run locally on your PC) that turns each of Claude Code's boxes into the **outline of the object**; Claude Code then checks the outlines on the overlay and re-prompts the helper where an outline is wrong.

**What changes**
- New helper: given the photo and a box (optionally a point on the object), returns the object's outline as a polygon. Python, runs on the PC's processor; seconds per object, a minute or two per room *(estimate)*. One-time install of Python packages and a model file (a few hundred MB).
- `regions.json` gains a polygon per region; the build turns polygons into tap areas, with a small margin and a minimum tap size for small objects.
- The skill adds: "outline each box; check outlines on the overlay; if an outline spills onto a neighbouring object or covers only a part, re-prompt with a point or a tighter box".

**Hard parts**
- **D1:** same finding as A; the outline step fixes the coarseness of boxes, and the overlay check catches outline errors (e.g. *oven* outline covering the whole stove).
- **D5:** taps on the object count, taps between chair legs don't; parts are outlined inside wholes, which the shared-spot rule already handles; highlights glow around the real shape, as in Words.

**Running it:** as A; a room takes a few minutes longer.

**Building it:** **2–3 weeks** to M1 *(estimate)*. Adds Python and a model to the PC setup (the session can install it once). Unknown: SAM's speed and quality on your photos on this PC (expected fine at this scale).

**Risks and limits:** one more toolchain on your PC (Python, model file) that sessions depend on; if the PC changes, it must be installed again (scripted). Outline mistakes on glass, shiny or very thin objects.

**Path forward:** C keeps all of B.

## 6. Option C: Ambitious, "B, run from anywhere, with a quality check"

**In one sentence:** Option B, plus everything needed to process a room from a **cloud Claude Code session** started on your phone (no PC turned on), and a **reference set** of checked rooms so changes to the skill or helpers are measured before they are trusted.

**What changes**
- Setup files so a cloud session (claude.ai/code) can run the skill: dependencies installed at session start, `gh` access to the repository, the segmentation model downloaded or cached.
- A **reference set**: two or three rooms whose regions you approved, kept with their expected regions. A command re-runs the skill on them and scores the result (how many regions moved, appeared or disappeared). Run when the skill or a helper changes.
- Optional, ready for later: the same skill generates audio for new words when voice comes (#31).

**Hard parts**
- **D2:** no dependency on one PC; the same procedure from any session.
- **D1/D5:** as B, with a measured guard against regressions when the procedure evolves.

**Running it:** as B. Cloud sessions use your subscription.

**Building it:** **3–4 weeks** to M1 *(estimate)*. Unknown: how smoothly the segmentation model runs in a cloud session (download size, time per session).

**Risks and limits:** more setup to keep working in two environments; the reference set only pays off once the skill changes often.

**Path forward:** the most complete endpoint; parts can be dropped independently.

---

## 7. Comparison

| | A. Boxes | B. Boxes + outlines | C. B, anywhere, measured |
|---|---|---|---|
| Fit to essential requirements | Full | Full | Full |
| Region quality (D1) | Medium | High | High, guarded against regressions |
| Tap fairness and highlight look (D5) | Generous boxes | Object shapes | Object shapes |
| Where a room can be processed | Your PC (or phone via Remote Control) | Your PC (or phone via Remote Control) | PC or a cloud session from the phone |
| Time per room (session) | 5–15 min | 7–20 min | 7–20 min |
| Time to M1 (estimate) | 1–2 weeks | 2–3 weeks | 3–4 weeks |
| Running cost | Subscription + VPS | Subscription + VPS | Subscription + VPS |
| Setup and maintenance | Low | Medium (Python + model on the PC) | Medium–High (two environments) |
| Predictability | Medium (session results vary a little; deterministic helpers) | Medium | Medium–High (measured) |
| Overall risk | Low–Medium (accuracy unknown) | Medium | Medium |

## 8. Recommendation

**Option A, with `regions.json` designed from the start to carry outlines, and a decision on B taken on evidence from the first photos.**

1. **You review every room before production anyway** (D-17, D-18), so the procedure needs to be good, not perfect, and the review view plus bugs catch the rest.
2. **Boxes are on the safe side of "never wrong when right":** a tap on the object always counts.
3. **The real unknown is how accurately Claude Code places boxes on your photos and class words.** A is the fastest way to find out; B is a contained addition (one helper, one skill step) if the answer is "not precise enough".

**What would change my mind:**

- **Go straight to B** if, on the test kitchen and one of your own photos, more than about **1 word in 10** is visibly off after Claude Code's own checking, or the box highlights look too crude to you in Look and identify.
- **Move to C** if you often want to process rooms with your PC off, or once the skill is being changed often enough that you want proof each change doesn't make rooms worse.

## 9. First steps (Option A)

1. **Accuracy spike (in a session, about an hour):** pick a freely licensed kitchen photo with about a dozen Words kitchen words (D-12); in a session, prepare it, have Claude Code box each word with zoom and overlay checks, and look at the overlay together. Repeat with one photo of your own. Decides A vs. B.
2. **Check the VPS (Q2),** then the one-time setup: DNS for both subdomains, Docker Compose with Caddy and Watchtower, the test site serving a placeholder page over HTTPS.
3. **Room skill skeleton:** the "New room" issue form, the `/room` skill with the read-issue, download, prepare and status-comment helpers, without detection yet. Proves the GitHub side end to end.

---

## 10. Decision

**Chosen: Option A, "Claude Code draws boxes"** (2026-12-10, D-35).

- **Key reasons:** the parent reviews every room on the test site before production (D-17, D-18); boxes keep the "never wrong when right" rule safe; it is the fastest way to learn how accurate Claude Code is on real photos.
- **Built in from the start:** `regions.json` can carry an outline per region, so Option B's segmentation step can be added later without rework.
- **Accepted risks:** coarse tap regions and highlights for irregular objects; small run-to-run differences between sessions (the committed result is what counts); a session must be started for each room and each fix.
- **Revisit (move to B)** if more than about 1 word in 10 is visibly off after Claude Code's own checks on the test kitchen and one of the parent's photos, or if box highlights look too crude.
- Also settled: Claude Code finds the objects (D-31), on demand in a session (D-32); public repository (D-33); existing VPS (D-34).
