/**
 * Rules core API (contract, plan §3). No DOM: this folder is type-checked with the plain ES
 * library (tsconfig.core.json) and linted against browser globals.
 *
 * T01 fixes the interfaces and implements the seedable RNG. T03 implements rounds, Listen and
 * find, scoring and hit lookup; T13 adds Look and identify and Recall and spell. Until then
 * `createRound` and `wordsAt` throw `Error("not implemented: T03")`.
 *
 * Coordinates are web-image pixels of the room data (see src/shared/game-data.ts): the UI
 * converts screen positions before calling `answerTap` or `wordsAt`.
 *
 * Round life cycle
 *   createRound → state "asking" on the first challenge (event "challenge").
 *   answer…: correct → "correct" event, state "answered";
 *            wrong   → "wrong" event (attempt 1), still "asking";
 *            2nd wrong → "wrong" event (attempt 2) then "reveal" event, state "revealed".
 *   next() from "answered" or "revealed" → next challenge ("challenge" event, "asking"),
 *          or after the last one → "roundEnd" event, state "ended".
 *   Answers are ignored (outcome "ignored") unless the state is "asking" and the round is not
 *   paused. The UI handles delays (about 1 s after correct, about 3 s or Next after a reveal).
 *   pause() stops the clock (menu open); resume() restarts it.
 *
 * Scoring (D-01): `attempted` counts challenges resolved (answered or revealed); `correct`
 * counts those answered without a reveal. `toPractise` lists the revealed words, in the order
 * they were asked (D-28).
 */
import type { Activity, GameRegion, GameWord, RoomData, WordId } from "../shared/game-data";

export type { Activity, GameRegion, GameWord, RoomData, WordId } from "../shared/game-data";

// ---------------------------------------------------------------------------------------------
// Seedable random numbers
// ---------------------------------------------------------------------------------------------

/** Deterministic random source: same seed → same sequence on every platform. */
export interface Rng {
  /** The seed this generator started from (unsigned 32-bit integer). */
  readonly seed: number;
  /** Next float in [0, 1). */
  next(): number;
  /** Integer in [0, maxExclusive). `maxExclusive` must be a positive integer. */
  int(maxExclusive: number): number;
  /** A uniformly random element; throws on an empty array. */
  pick<T>(items: readonly T[]): T;
  /** A shuffled copy (Fisher–Yates); the input is not changed. */
  shuffle<T>(items: readonly T[]): T[];
}

/**
 * Creates a mulberry32 generator. The seed is reduced to an unsigned 32-bit integer
 * (`seed >>> 0`), so 1 and 2^32 + 1 give the same sequence.
 */
export function createRng(seed: number): Rng {
  const start = Math.trunc(seed) >>> 0;
  let state = start;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError(`int(maxExclusive) needs a positive integer, got ${maxExclusive}`);
    }
    return Math.floor(next() * maxExclusive);
  };
  return {
    seed: start,
    next,
    int,
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new RangeError("pick() from an empty array");
      return items[int(items.length)] as T;
    },
    shuffle<T>(items: readonly T[]): T[] {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
      }
      return copy;
    },
  };
}

/** A fresh seed for rounds started without `?seed=` (uses Math.random). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

// ---------------------------------------------------------------------------------------------
// Rounds
// ---------------------------------------------------------------------------------------------

/** A point in web-image pixels. */
export interface Point {
  x: number;
  y: number;
}

/** What a round needs from the room data. */
export type RoundRoom = Pick<RoomData, "words" | "regions">;

export interface Score {
  /** Challenges answered without a reveal. */
  correct: number;
  /** Challenges resolved so far (answered or revealed). */
  attempted: number;
}

export type RoundState = "asking" | "answered" | "revealed" | "ended";

/** The word currently asked, and how it is going. */
export interface Challenge {
  /** 0-based position in the round. */
  index: number;
  /** Number of challenges in the round (= number of found words). */
  total: number;
  word: GameWord;
  /** Wrong answers so far on this challenge (0, 1 or 2). */
  wrongAttempts: number;
}

/** Events, by name, with their payloads. */
export interface RoundEvents {
  /** A new challenge starts (also fired for the first one by createRound). */
  challenge: { challenge: Challenge };
  correct: { word: GameWord };
  /**
   * A wrong answer. `attempt` is 1 or 2 (a reveal follows 2). For taps, `tappedWord` is the
   * other word whose tap area contains the point (the one with the smallest tap area when
   * several do; #37); absent when the tap hit no word.
   */
  wrong: { word: GameWord; attempt: number; tappedWord?: GameWord };
  /** After the second wrong answer: the UI highlights and names `word`. */
  reveal: { word: GameWord };
  roundEnd: { score: Score; timeMs: number; toPractise: GameWord[] };
}

export type RoundEventName = keyof RoundEvents;

export type AnswerOutcome =
  | { kind: "correct" }
  | { kind: "wrong"; tappedWord?: GameWord }
  | { kind: "reveal"; tappedWord?: GameWord }
  | { kind: "ignored" };

export interface Round {
  readonly activity: Activity;
  readonly state: RoundState;
  /** The current challenge; null once the round has ended. */
  current(): Challenge | null;
  /** Look and identify: the 3–4 word choices of the current challenge, shuffled; otherwise null. */
  choices(): GameWord[] | null;
  score(): Score;
  /** Elapsed play time in ms, excluding pauses. */
  elapsedMs(): number;
  isPaused(): boolean;

  /** Listen and find: a tap at `point` (web-image pixels). */
  answerTap(point: Point): AnswerOutcome;
  /** Look and identify: the id of the chosen word. */
  answerChoice(wordId: WordId): AnswerOutcome;
  /** Recall and spell: the typed text (compared ignoring case and extra spaces). */
  answerText(text: string): AnswerOutcome;
  /** Moves on after "answered" or "revealed"; ends the round after the last challenge. */
  next(): void;
  pause(): void;
  resume(): void;

  /** Ids of the words whose tap areas contain `point`, smallest tap area first. */
  wordsAt(point: Point): WordId[];

  /** Subscribes to an event; returns the unsubscribe function. */
  on<E extends RoundEventName>(event: E, handler: (payload: RoundEvents[E]) => void): () => void;
}

export interface RoundOptions {
  /** Clock in ms (default `Date.now`); tests pass a fake clock. */
  now?: () => number;
  /**
   * Last word of the previous round (Play again): the new round does not start with it, so
   * the same word is never asked twice in a row.
   */
  previousWord?: WordId;
}

const notImplemented = (): never => {
  throw new Error("not implemented: T03");
};

/**
 * Starts a round on the room's found words, in a random order drawn from `rng`
 * (every word once; does not start with `options.previousWord`). Missing words are never in
 * `room.words`, so they are never asked.
 */
export function createRound(
  room: RoundRoom,
  activity: Activity,
  rng: Rng,
  options?: RoundOptions,
): Round {
  void room;
  void activity;
  void rng;
  void options;
  return notImplemented();
}

/** Hit lookup on regions: ids of the words whose `tap` boxes contain `point`, smallest first. */
export function wordsAt(regions: readonly GameRegion[], point: Point): WordId[] {
  void regions;
  void point;
  return notImplemented();
}
