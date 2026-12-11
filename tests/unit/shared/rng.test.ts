import { describe, expect, it } from "vitest";
import { createRng, randomSeed } from "../../../src/core";

const sequence = (seed: number, n = 20): number[] => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
};

describe("createRng (seeded RNG)", () => {
  it("same seed gives the same sequence", () => {
    expect(sequence(1)).toEqual(sequence(1));
    expect(sequence(123456789)).toEqual(sequence(123456789));
  });

  it("different seeds give different sequences", () => {
    expect(sequence(1)).not.toEqual(sequence(2));
    expect(sequence(0)).not.toEqual(sequence(1));
  });

  it("is stable across platforms and versions (golden values for seed 1)", () => {
    // mulberry32: changing these values changes every seeded round (and e2e expectations).
    const rng = createRng(1);
    expect([rng.next(), rng.next(), rng.next()]).toEqual([
      0.6270739405881613, 0.002735721180215478, 0.5274470399599522,
    ]);
  });

  it("reduces the seed to an unsigned 32-bit integer", () => {
    expect(createRng(2 ** 32 + 5).seed).toBe(5);
    expect(sequence(2 ** 32 + 5)).toEqual(sequence(5));
    expect(createRng(-1).seed).toBe(0xffffffff);
    expect(createRng(7.9).seed).toBe(7);
  });

  it("next() stays in [0, 1) and is roughly uniform", () => {
    const rng = createRng(42);
    const buckets = new Array<number>(10).fill(0);
    const n = 100_000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const x = rng.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      sum += x;
      buckets[Math.floor(x * 10)]!++;
    }
    expect(sum / n).toBeCloseTo(0.5, 2);
    for (const count of buckets) {
      expect(count).toBeGreaterThan(n / 10 - 600);
      expect(count).toBeLessThan(n / 10 + 600);
    }
  });

  it("int() covers its whole range", () => {
    const rng = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const k = rng.int(6);
      expect(Number.isInteger(k)).toBe(true);
      seen.add(k);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(() => rng.int(0)).toThrow(RangeError);
    expect(() => rng.int(2.5)).toThrow(RangeError);
  });

  it("shuffle() returns a permutation and leaves the input unchanged", () => {
    const rng = createRng(3);
    const items = ["a", "b", "c", "d", "e", "f"];
    const shuffled = rng.shuffle(items);
    expect(items).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect([...shuffled].sort()).toEqual(items);
    expect(createRng(3).shuffle(items)).toEqual(shuffled);
  });

  it("shuffle() puts each item first about equally often", () => {
    const rng = createRng(99);
    const firsts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (let i = 0; i < 8000; i++) firsts[rng.shuffle(["a", "b", "c", "d"])[0]!]!++;
    for (const count of Object.values(firsts)) {
      expect(count).toBeGreaterThan(1800);
      expect(count).toBeLessThan(2200);
    }
  });

  it("pick() returns an element; throws on an empty array", () => {
    const rng = createRng(5);
    expect(["x", "y"]).toContain(rng.pick(["x", "y"]));
    expect(() => rng.pick([])).toThrow(RangeError);
  });

  it("randomSeed() gives unsigned 32-bit integers", () => {
    for (let i = 0; i < 100; i++) {
      const seed = randomSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(0xffffffff);
    }
  });
});
