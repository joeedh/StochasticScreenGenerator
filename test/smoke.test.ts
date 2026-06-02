import { describe, it, expect } from "@jest/globals";

// Placeholder smoke test — proves the jest + ts-jest ESM harness runs.
// Real tests (keystr dedup, Vector3 numerics, CLI seeded-PNG oracle) land in
// later phases.
describe("harness", () => {
  it("runs typescript tests under jest", () => {
    const x: number = 2 + 2;
    expect(x).toBe(4);
  });
});
