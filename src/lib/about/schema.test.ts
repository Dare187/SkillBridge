import { describe, expect, it } from "vitest";
import { aboutSchema, canShareEvidence, guardianConsentSchema, isMinor } from "./schema";

describe("age and guardian consent", () => {
  it("treats under-18 bands as minors", () => {
    expect(isMinor("under-16")).toBe(true);
    expect(isMinor("16-17")).toBe(true);
    expect(isMinor("18-24")).toBe(false);
    expect(isMinor(null)).toBe(false);
  });

  it("lets adults share evidence and blocks minors until a guardian agrees", () => {
    expect(canShareEvidence(aboutSchema.parse({ ageBand: "25-34" }))).toBe(true);
    expect(canShareEvidence(aboutSchema.parse({ ageBand: "16-17" }))).toBe(false);
    expect(canShareEvidence(aboutSchema.parse({ ageBand: "16-17", guardianConsent: { guardianName: "Mrs Obi", confirmed: true } }))).toBe(true);
  });

  it("requires a name and an explicit agreement", () => {
    expect(guardianConsentSchema.safeParse({ guardianName: "A", confirmed: true }).success).toBe(false);
    expect(guardianConsentSchema.safeParse({ guardianName: "Mrs Obi", confirmed: false }).success).toBe(false);
  });
});
