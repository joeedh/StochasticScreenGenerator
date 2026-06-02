import { describe, it, expect } from "@jest/globals";
import { runCli, baseline, decode } from "./oracle-helper.js";

// These tests are the real regression gate for the port: a green typecheck does
// NOT prove the app still works. VOIDCLUSTER is asserted byte-equal to the
// pre-port JS baseline; the stochastic generators get structural checks.
describe("CLI regression oracle", () => {
  it("VOIDCLUSTER 16x16 seed 0 matches the pre-port baseline byte-for-byte", () => {
    const out = runCli({ generator: "VOIDCLUSTER", dimen: 16, seed: 0 });
    expect(out.equals(baseline("vc_16.png"))).toBe(true);
  }, 60_000);

  it("VOIDCLUSTER produces a non-blank 16x16 mask", () => {
    const out = runCli({ generator: "VOIDCLUSTER", dimen: 16, seed: 0 });
    const d = decode(out);
    expect(d.width).toBe(16);
    expect(d.height).toBe(16);
    expect(d.nonBlank).toBe(true);
  }, 60_000);

  it("MITCHELL produces a non-blank 16x16 mask (structural; unseeded)", () => {
    const out = runCli({ generator: "MITCHELL", dimen: 16, seed: 0 });
    const d = decode(out);
    expect(d.width).toBe(16);
    expect(d.height).toBe(16);
    expect(d.nonBlank).toBe(true);
  }, 60_000);
});
