# Words6e: Decisions

*Discovery log. Spec: [functional-spec.md](functional-spec.md).*

| ID | Topic | Decision |
|----|-------|----------|
| D-01 | Gameplay | Same gameplay and rules as Words: three activities, round = every word once, reveal after 2 wrong tries, score = correct without reveal, free choice of activity. |
| D-02 | Planned features | Words' unbuilt planned features are in scope (iPad play and Add to Home Screen, round summary celebration, feedback polish), **except voice**, which comes later (D-11). |
| D-03 | Room creation | A room is created from a phone photo plus a word list; object locations are found automatically; no manual outlining. |
| D-04 | Hosting | The game is packaged as a container and runs on the parent's VPS. |
| D-05 | Repository | New GitHub repository **`Words6e`**. The old `truffio/Words` repository is discontinued; no code or rooms are carried over. |
| D-06 | Submitting a room | The parent submits a room as a **GitHub issue** with the photo attached and the word list in it. They may instead send the photo and words to Claude, who opens that issue for them. Either way, the issue is the single entry point. |
| D-07 | Test and production | Two sites on two subdomains: **test** and **production**. A new or changed room appears on the test site first; the parent plays it there and, when happy, it is promoted to production. The child uses production. |
| D-08 | Words not found | Each word that can't be found in its photo is reported as a **GitHub bug issue** (linked to the room's issue). The room is still published to the **test site** as long as at least one word was found; it is **not promoted to production** until those bugs are resolved. *Amended in round 2 (was: room not published at all).* |
| D-09 | Access | Both sites are public: anyone with the URL can play. No password, no account. The parent accepts that the photos of their home are public. |
| D-10 | Existing rooms | The painted rooms of Words are not carried over. All rooms in Words6e are real photos. |
| D-11 | Voice | Spoken prompts, feedback sounds and *Hear again* are a **later** feature, not in the first release. Prompts are written only until then. *Amends spec §3: Listen and find shows the prompt in writing only.* |
| D-12 | First test room | A freely licensed kitchen photo from the web showing **about a dozen** words of the Words kitchen list; the word list is that subset (with the Words alternatives). |
| D-13 | Repeated objects | If a word's object appears several times in a photo (two chairs), tapping any of them counts. *(Default, not objected to.)* |
| D-14 | Alternative spellings | In the word list, alternatives are written on one line: `refrigerator / fridge`. The first is the word shown in prompts. *(Default, not objected to.)* |
| D-15 | Editing a room | A room can be changed later (add or remove words, replace the photo) the same way it was created. *(Default, not objected to.)* |
| D-16 | Missing words on the test site | On the test site, the words that could not be found are **written on the room's image**, clearly visible, so the parent sees them when opening the room. They are never asked in a round. |
| D-17 | Review view on the test site | The test site has a **review view** per room that shows every detected region outlined, labelled with its word(s), so the parent can check each one. The normal game is also playable on test. |
| D-18 | Wrong detections | A word found in the wrong place is reported the same way: a bug on GitHub (by the parent, or by Claude when the parent describes it). The room stays off production until it is fixed. *(Default, not objected to.)* |
| D-19 | Promotion to production | **One room at a time**, each room being its own feature. The parent decides when a room goes to production; nothing is promoted automatically. |
| D-20 | Sites | Production: **words6e.parjupiter.cloud**. Test: **testwords6e.parjupiter.cloud**. |
| D-21 | Room list | Rooms are listed in the order they were added. A room can be removed from the game. One child, playing alone. *(Defaults, not objected to.)* |

| D-22 | How to promote | The parent promotes a room by adding the **`approved` label** to the room's issue; refused while the room has open bugs. |
| D-23 | First test room as a room issue | The kitchen test room is not a backlog feature: it is the first room issue, submitted through #11 once that exists. |
| D-24 | Missing words display | On the test site, missing words are listed in a dark strip across the top of the photo (UI option A). |
| D-25 | Review view layout | Word list beside the photo; tapping a word shows only its region(s); *Show all outlines* shows every region at once (UI option B). |
| D-26 | After a reveal | The game moves on by itself after about 3 seconds; *Next* skips the wait. |
| D-27 | Wrong tap names the object | When a wrong tap lands on another object of the room, the feedback names it ("That is the sink."). |
| D-28 | Words to practise | The round summary lists the words that needed a reveal. |
| D-29 | Removing a room | A room is removed by closing its issue. |
| D-30 | UI | The UI first cut in [ui/ui-proposal.md](ui/ui-proposal.md) is agreed. |
| D-31 | Who finds the objects | **Claude Code** identifies the words in the photo and creates the regions. Not on the VPS (which only serves the game) and not a script calling an API. |
| D-32 | When a room is processed | **On demand:** after opening the room issue (or sending the photo to Claude), the parent asks a Claude Code session to process it ("process room #40"). Same for fixes ("fix bug #41"). No automatic trigger. *Amends #12 and spec §4 step 3.* Promotion (`approved` label) stays automatic. |
| D-33 | Repository visibility | The repository is **public** (code, documents, issues and room photos). No credentials on the VPS: container images are public; GitHub Actions minutes are unlimited. *Amended: was private.* |
| D-34 | VPS | The VPS already exists and is running; Words6e is added to it. |
| D-35 | Architecture | **Option A** of [architecture-options.md](architecture-options.md): TypeScript + Vite static game (DOM/SVG); rooms in the repository; a `/room` Claude Code skill with helper scripts finds objects as boxes (zoom and overlay self-checks); GitHub Actions builds test on push and production on the `approved` label from `production.json` (room → approved commit); Caddy images on GHCR, run on the VPS with Docker Compose, Caddy front proxy and Watchtower. `regions.json` can carry outlines so Option B can be added later. |
| D-36 | Plan review defaults | Plan PR #39 merged without comments, so the stated defaults apply: M2 and M3 are re-planned after M1; T10 (room skill) waits for the parent's A/B decision after the spike (T02); first real room is the web kitchen photo, the parent's own kitchen at M2; removing a room deletes its files from `rooms/` (history keeps them). |

## Still open

- None blocking.

## Parked for later

- What already runs on the VPS (Docker, a reverse proxy on ports 80/443): checked at setup.
- Only act on room-issue instructions from the owner's account (public repository): for the implementation plan.
- Which TTS voice/accent (Canadian English suggested), when voice is added.
