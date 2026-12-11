# Words6e: User-Level Test Procedures

*Companion to [implementation-plan.md](implementation-plan.md). No test-objective issues exist (the parent chose to plan without them), so each procedure **TP-nn** checks feature **#nn** against its acceptance criteria. Voice (#31–#33) is not covered.*

**Common setup for automated procedures:** a test-mode or prod-mode build served locally, containing the **fixture room** (`tests/fixtures/rooms/fixture-kitchen`: words *refrigerator / fridge, stove, oven, pot, chair* (2 regions), *toaster* (small), *sink*, *cabinet*; not found: *rolling pin, colander*; *pot* region lies inside *stove*). Rounds use `?seed=` so the order is known. Tap positions are taken from the fixture's regions. Tool: **Playwright** (Chromium; WebKit iPad profile from T16). Spec files under `tests/e2e/flows/`.

Execution: **A** automated · **M** manual · **A+M** both.

---

## Play a room

**TP-01: Choose a room** (#1) · A · `rooms.spec.ts` · Run by T07, T12
- Preconditions: test build with the fixture room and a second fixture room; prod build with only one of them in `production.json`.
- Steps: 1. Open the home page. 2. Read the room cards. 3. Click a card. 4. Go back with *‹ Rooms*. 5. Repeat on the prod build. 6. Build with no rooms, open home.
- Expected: cards in order of issue number, each with name, photo thumbnail and the number of **found** words; clicking opens the room ready to play (activity choice from M2); back returns to the list; prod lists only the promoted room; no login or install prompt anywhere; empty build shows "No rooms yet. Come back soon!".

**TP-02: Listen and find** (#2) · A · `listen-and-find.spec.ts` · Run by T08, T12
- Preconditions: test build, fixture room, `?seed=1`.
- Steps: 1. Start Listen and find. 2. For each prompt, tap the centre of the word's region. 3. For *chair*, tap the **second** chair. 4. When *pot* is asked, tap inside the pot (inside the stove). 5. Play a second round with `?seed=2` and record the order.
- Expected: the prompt reads "Find the *display word*." in large text; every tap in step 2–4 is correct; the round asks each **found** word exactly once, never the same word twice in a row; *rolling pin* and *colander* are never asked; the two seeds give different orders.

**TP-03: Feedback, retry and reveal** (#3) · A · `feedback.spec.ts` · Run by T08, T12
- Steps: 1. On a prompt, tap the correct object. 2. On the next, tap empty floor once, then the correct object. 3. On the next, tap wrong twice. 4. Wait. 5. On a later reveal, click *Next* immediately.
- Expected: 1: correct feedback at once, next prompt in about 1 s. 2: an encouraging "Not quite. Try again!", then correct. 3: after the second wrong tap the object is highlighted and named ("This is the …"). 4: the game moves on by itself after about 3 s (D-26). 5: *Next* moves on immediately. No message uses words like "wrong", "bad" or "fail" (checked against the message list).

**TP-04: Score during the round** (#4) · A · `score.spec.ts` · Run by T08, T12
- Steps: 1. Start a round; read the header. 2. Answer one correct, one after a retry, one after a reveal. 3. Read the header after each. 4. Wait 5 s and read the time.
- Expected: header starts at *Correct 0 / 0* and 0:00; after the three challenges it shows *Correct 2 / 3* (the revealed one is attempted but not correct); the time increases.

**TP-05: Round summary** (#5) · A · `summary.spec.ts` · Run by T07, T12
- Steps: 1. Finish a round with known answers (seeded, scripted taps). 2. Read the summary. 3. Click *Play again*; note the first prompt. 4. Finish again; click *Change room*. 5. (M2) Click *Change activity*.
- Expected: correct/attempted and time match the round; title is positive whatever the score (also with 0 correct); *Play again* starts a new round in a different order; *Change room* opens the room list; *Change activity* opens the activity choice.

**TP-06: Choose an activity** (#6) · A · `activity.spec.ts` · Run by T14, T15
- Steps: 1. Open a room. 2. Read the choices. 3. Start each activity in turn, via the summary's *Change activity*.
- Expected: three choices with their one-line explanations; each starts the matching round for this room; no forced order.

**TP-07: Look and identify** (#7) · A · `identify.spec.ts` · Run by T13, T14, T15
- Steps: 1. Start Look and identify (seeded). 2. For each challenge, read the highlighted region and the buttons. 3. Choose a wrong word, then the right one. 4. When the target is *stove*, read the buttons; when it is *refrigerator*, read the buttons.
- Expected: exactly one object highlighted, the rest dimmed but visible; 3 or 4 buttons, one right; all from the room; a wrong button greys out and the child can choose again; for *stove* neither *oven* nor *pot* is offered (part of the target); for *refrigerator* *fridge* is never offered.

**TP-08: Recall and spell** (#8) · A · `spell.spec.ts` · Run by T13, T14, T15
- Steps: 1. Start Recall and spell (seeded). 2. For *refrigerator*, type "  Fridge  " and press Enter. 3. For the next word, type a misspelling, press *Check*, then correct the text. 4. For another, answer wrong twice.
- Expected: the name is never shown before answering; step 2 correct (case, spaces, alternative); step 3 "Not quite. Try again!" with the typed text kept for editing; step 4 reveals the display word; laptop keyboard works throughout (Enter submits).

**TP-09: Leave a round at any time** (#9) · A · `menu.spec.ts` · Run by T07, T12
- Steps: 1. Mid-round, note the time; open *Menu*; wait 5 s. 2. *Continue*. 3. Open *Menu* → *Change room*. 4. Start a round, *Menu* → *Change activity* (M2).
- Expected: the menu is visible throughout the round; time doesn't advance while the menu is open; *Continue* returns to the same prompt; leaving needs a single click (no confirmation); no errors in the console.

## Add a room from a photo

**TP-11: Submit a room** (#11) · A+M · `issue-form.spec.ts` (form YAML and parser) + manual · Run by T05, T10, T12
- Automated: the issue form validates (required room name, photo and words fields; example text present); the parser accepts `refrigerator / fridge`, multi-word words, extra spaces and blank lines, and rejects an issue with no photo or no words with a message naming what's missing.
- Manual (parent, phone): open *New room* in the GitHub app or mobile site, fill it with a phone photo, submit. Expected: the form is usable on the phone, shows the format example, and creates an issue labelled `room`. Then submit one with no words: after "process room #n", the issue gets a comment saying what to add.

**TP-12: Room appears on the test site when Claude Code processes it** (#12) · M (automated parts in TP-13, TP-14) · Run by T10, T12
- Preconditions: room issue from TP-11 with a real photo (portrait), about a dozen words.
- Steps: 1. In a Claude Code session: "process room #n". 2. Note the time taken. 3. Open the links in the status comment. 4. Tap each found word on the test site. 5. Submit a room whose words are all absent from its photo and process it.
- Expected: the parent does nothing besides the request; the issue gets a status comment with *Play* and *Review* links and found/total counts; the room is on the test site with every found word tappable where its object is, small objects included; processing takes minutes; step 5: the room is not published and the comment explains why.

**TP-13: Be told about words not found** (#13) · A+M · `bugs.spec.ts` (helpers with mocked `gh`) · Run by T05, T10, T12
- Automated: processing the fixture room in dry-run opens exactly one bug per missing word (labels `bug`, `room:fixture-kitchen`, title per conventions, link to the room issue); re-running opens no duplicates; marking *colander* as found closes its bug; the status comment lists the missing words with their bug links; the promotion check reports the room as blocked while a bug is open.
- Manual: on the real kitchen room, the bugs exist on GitHub and appear on the room issue.

**TP-14: See missing words on the room's photo** (#14) · A · `missing-words.spec.ts` · Run by T04, T08, T12
- Steps: 1. Test build: open the fixture room in Listen and find. 2. Play the whole round. 3. Prod build (fixture room promoted): open it.
- Expected: test: a dark strip across the top of the photo reads "Not found in this photo: rolling pin · colander", readable, covering no found region's centre; neither word is asked; prod: no strip, no mention of missing words anywhere in the page or its data.

**TP-15: Review view of detected objects** (#15) · A · `review.spec.ts` · Run by T09, T12
- Steps: 1. Test build: from the room card, click *Review ▸*. 2. Read the word list. 3. Click *chair*. 4. Click *pot*. 5. Click *Show all outlines*. 6. Click a not-found bug link. 7. Prod build: open the review URL directly.
- Expected: photo with the list beside it, "Found 8 of 10 words"; *chair* shows two outlines labelled *chair*; *pot* shows its outline, distinguishable inside *stove*; show-all outlines and labels every region; not-found words link to their bugs; the review URL doesn't exist on prod (redirects home).

**TP-16: Fix a room problem** (#16) · M · Run by T10, T15
- Preconditions: kitchen room on test with at least two open bugs.
- Steps: 1. On one bug comment "remove", then ask a session "fix bug #a". 2. On another comment a hint ("the metal bowl with holes, on the counter"), ask "fix bug #b". 3. Report a wrong placement on the room issue ("pot is wrong, it's the black one on the stove"), ask "process room #n". 4. Attach a new photo to a bug and ask to fix it. 5. Try commenting from another GitHub account (if available).
- Expected: 1: the word disappears from the room and its bug is closed with a comment; 2: the word is found where hinted, the bug closed, the test site updated; 3: a bug is opened for *pot*, fixed, and closed; 4: all words are found again on the new photo; never asked to draw; the result is reported on each bug; 5: ignored.

**TP-17: Change a room** (#17) · M · Run by T10, T15
- Steps: 1. On a promoted room, edit the word list (add two, remove one) and ask "process room #n". 2. Check test and production. 3. Replace the photo and process again. 4. Approve.
- Expected: test shows the new words and drops the removed one; production keeps the previous version until approval; after a new photo all words are found again; after approval production matches test.

**TP-18: Remove a room** (#18) · A · `remove-room.spec.ts` (workflow scripts) + live check in T15 · Run by T06, T15
- Steps: 1. Close a scratch room's issue (owner). 2. Wait for the workflow. 3. Open both sites. 4. Close an issue as another account (scripted check of the owner rule).
- Expected: the room disappears from both room lists; other rooms unchanged; the issue gets a comment confirming the removal; step 4 changes nothing.

## Publish for the child

**TP-20: Test and production sites on my VPS** (#20) · A+M · live smoke in the deploy workflows + `docs/vps-setup.md` checks · Run by T06, T11, T12, T15
- Automated (after each deploy): `https://testwords6e.parjupiter.cloud` (M1) and `https://words6e.parjupiter.cloud` (M2) answer over HTTPS with a valid certificate, serve the right site mode, and need no login.
- Manual (T11, with the parent): push a trivial change and see it appear on test within about 10 minutes without logging in to the VPS; the setup doc is complete enough to redo the setup from scratch.

**TP-21: Promote a room to production** (#21) · A+M · `promote.spec.ts` (workflow scripts) + live check · Run by T06, T15
- Automated: with an open bug for the room, the promotion script refuses, comments the list of open bugs and removes the label; with none, it writes the room's current commit to `production.json`; promoting room X leaves room Y's commit unchanged; a label added by a non-owner is ignored.
- Manual (phone): add `approved` to a room with open bugs → refusal comment; close the bugs, add `approved` → comment with the production link; the room is live on production.

**TP-22: Production shows only promoted rooms** (#22) · A · `production.spec.ts` · Run by T04, T15
- Steps: 1. Build prod with `production.json` promoting room X at commit c1, while room X has a later commit c2 and room Y is not promoted. 2. Open the prod build.
- Expected: only room X is listed, with its c1 words and regions; no TEST SITE banner, no Review links, no missing-word strip, no bug links in the page or its data.

## Play on the iPad

**TP-24: Play with touch in landscape** (#24) · A+M · `ipad.spec.ts` (WebKit iPad profile) + manual · Run by T16, T18
- Automated: in the iPad landscape profile, tap-play a full round of each activity; pinch-zoom and double-tap don't zoom the page; long-press doesn't select text; the portrait profile shows "Please turn your iPad".
- Manual (real iPad, Safari): play a full round of each activity with a finger, including small objects; no accidental zoom or scroll; turning the iPad to portrait shows the message and back to landscape resumes.

**TP-25: Spell with the on-screen keyboard** (#25) · A+M · `ipad.spec.ts` + manual · Run by T16, T18
- Automated: the answer field has auto-correct, auto-capitalisation and spell-check off; with the viewport reduced by a keyboard-sized amount, the highlighted object stays visible.
- Manual (real iPad): the keyboard opens when a spelling challenge starts; the highlighted object stays visible; typing "Fridge" isn't changed by the iPad; *Check* and the keyboard's return key both submit.

**TP-26: Add to Home Screen** (#26) · M (manifest validity automated in T16) · Run by T16, T18
- Manual (real iPad): Share → Add to Home Screen shows the Words 6e name and icon; opening from the icon runs full screen without Safari's bars.

## Polish

**TP-28: Round summary celebration** (#28) · A · `polish.spec.ts` · Run by T17, T18
- Expected: finishing a round shows the celebration; *Play again* is clickable immediately while it plays; with reduced motion enabled, no animation plays.

**TP-29: Feedback animations** (#29) · A+M · `polish.spec.ts` + manual on the iPad · Run by T17, T18
- Automated: right and wrong answers trigger different animation classes; the time from a correct tap to the next prompt is unchanged (about 1 s) with animations on.
- Manual (iPad): animations look smooth.

## UI features

**TP-35: Know I am on the test site** (#35) · A · `site-mode.spec.ts` · Run by T07, T12
- Expected: every screen of the test build (home, activity, play, review, summary, menu) shows the TEST SITE banner with the test address, not covering the photo or controls; no screen of the prod build shows it.

**TP-36: Room status in the test room list** (#36) · A · `rooms.spec.ts` · Run by T07, T12
- Expected: test build: the fixture room card shows "⚠ 2 words not found" and a *Review ▸* link to its review view; a room with no missing words shows no badge; unpromoted rooms are listed; word counts count found words only; prod build: no badges, no Review links.

**TP-37: Learn the name of what I tapped by mistake** (#37) · A · `feedback.spec.ts` · Run by T03, T08, T12
- Steps: 1. On "Find the refrigerator", tap the sink. 2. Tap empty floor. 3. On "Find the oven", tap a point inside *pot* (inside *stove*, outside *oven*).
- Expected: 1: "Not quite. Try again! That is the sink."; 2: encouragement only; 3: the message stays readable (names *pot*, or *pot* and *stove*).

**TP-38: See which words to practise** (#38) · A · `summary.spec.ts` · Run by T03, T07, T12
- Steps: 1. Finish a round with two words revealed. 2. Finish a round with none revealed.
- Expected: 1: "Words to practise" lists exactly those two words, and the summary buttons stay visible without scrolling at 1280 × 800; 2: a congratulation instead of the list.

---

## Manual checklist

Run by the parent with Claude Code, at the task shown. Record results in the task issue.

| When | Check | Procedure |
|---|---|---|
| T11 | VPS: both hostnames over HTTPS; an update appears without logging in; setup doc reproducible | TP-20 |
| T12 | Submit a room from the phone; the form shows the format | TP-11 |
| T12 | "process room #n" on the kitchen: status comment, links, test site, tappable words, time taken | TP-12 |
| T12 | Bugs for missing words visible on GitHub | TP-13 |
| T12 | Review the kitchen on the test site; count wrong placements (feeds the A/B revisit, D-35) | TP-15 |
| T15 | Fix bugs by *remove*, *hint*, *new photo*; report a wrong placement | TP-16 |
| T15 | Change a promoted room; production unchanged until approved | TP-17 |
| T15 | Promote from the phone: refused with open bugs, live without | TP-21 |
| T18 | Real iPad: touch play, portrait message, no accidental zoom | TP-24 |
| T18 | Real iPad: keyboard behaviour in Recall and spell | TP-25 |
| T18 | Real iPad: Add to Home Screen, full screen | TP-26 |
| T18 | Real iPad: animations smooth | TP-29 |
