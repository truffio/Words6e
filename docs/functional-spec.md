# Words6e: Functional Specification

*Status: draft, ready for agreement (problem discovery). Decisions: [decisions.md](decisions.md).*

Words6e rebuilds the **Words** vocabulary game (github.com/truffio/Words) with the same gameplay, but rooms come from **phone photos** instead of painted illustrations with hand-made masks.

---

## 1. Problem

Words works, but adding a room is too slow: someone has to produce an illustration, then outline every object by hand (masks / clickable regions). This prevents the game from keeping up with the vocabulary the child is learning in class.

Words6e must let the parent add a room by **taking a photo with a phone and giving a list of words**, with no drawing, outlining or programming. The system finds where each word's object is in the photo and makes the room playable.

## 2. Users and roles

| Role | Who | What they do |
|------|-----|--------------|
| **Player** | A child in an intensive English program (grade 6). Plays alone. | Picks a room and an activity, plays short rounds. |
| **Room author** | The parent. Comfortable with GitHub, but wants no manual work per room. | Takes a photo, writes the word list, submits them; checks the result. |
| **Operator** | The parent. | Runs the game on their own server (VPS). |

## 3. Gameplay (unchanged from Words)

See the Words concept (WORDS.md) for the full description. In short:

- The player picks a **room** and one of three **activities**:
  1. **Listen and find**: the game shows (and, later, says) "Find the *refrigerator*." The player taps the object.
  2. **Look and identify**: an object is highlighted; the player picks its name from 3–4 words.
  3. **Recall and spell**: an object is highlighted; the player types its name.
- A **round** asks for every word of the room once, in random order.
- **Wrong answer**: encouraging feedback and another try. After **2 wrong tries**, the game reveals the answer and moves on.
- **Score**: correct = answered without a reveal. On screen: correct / attempted, optional elapsed time.
- **End of round**: a summary that celebrates progress, with *Play again*, *Change activity*, *Change room*.
- Accepted spellings: a word may have alternatives (*refrigerator* / *fridge*); answers are compared ignoring case and extra spaces.
- Look and identify never offers a whole or a part of the target as a wrong choice (e.g. *bed* vs. *mattress*).

**Features planned in Words but not yet built, included in Words6e:**

- Play on an iPad (touch, landscape, on-screen keyboard), and *Add to Home Screen*.
- Round summary celebration; polished feedback animations (sounds come with voice, later).

**Later (after the first release):** spoken prompts, feedback sounds and a *Hear again* button. Until then, prompts are written only. *Amended: see D-11.*

**Out of scope (as in Words):** speech recognition, pronunciation feedback, player profiles, saved history, rankings, elaborate rewards.

## 4. Creating a room (new)

1. The room author takes a **photo** of a real place (e.g. the kitchen) with a phone.
2. They open a **GitHub issue** with the photo attached and the **list of words** (e.g. *refrigerator / fridge, sink, stove…*), one word per line, alternatives separated by `/`. Or they send both to Claude, who opens the issue. *(D-06, D-14)*
3. The author asks a **Claude Code session** to process the room; Claude Code **finds each word's object** in the photo and works out where the player can tap it. *Amended: see D-31, D-32.*
4. Each word that can't be found is reported as a **bug** on GitHub. *(D-08)*
5. If at least one word was found, the room appears on the **test site**. There the author can:
   - see the words that could not be found, **written on the image** (they are never asked in a round) *(D-16)*;
   - open a **review view** with every detected region outlined and labelled with its word, to check each one *(D-17)*;
   - play the room normally.
   A word found in the wrong place is also reported as a bug *(D-18)*.
6. When all of the room's bugs are resolved and the author decides so, the room is promoted to the **production site** the child uses, one room at a time. *(D-07, D-19; amended: see D-08)*

No drawing, outlining or programming by the author. A room can later be changed the same way (D-15). All rooms are real photos; the painted rooms of Words are not carried over (D-10).

## 5. Running the game (new)

- The game runs on the operator's own **VPS**, delivered as a **container**.
- Two sites: **testwords6e.parjupiter.cloud** (the author checks new rooms) and **words6e.parjupiter.cloud** (the child plays) (D-20). Both are public, no password (D-07, D-09).
- It is played in a web browser (laptop/PC first, then iPad), with no install and no account for the player.

## 6. Success

- Adding a room takes the author only the time to take the photo and type the words.
- Objects are found correctly often enough that the child can play the new room right away.
- The child plays the new rooms willingly, and recognises, understands, and spells the words better over time.

**First test room:** a freely licensed kitchen photo from the web with about a dozen words from the Words kitchen list (D-12).

**Must never happen:** the child is asked to find a word whose object is not in the photo, or is told "wrong" when they tapped the right object.
