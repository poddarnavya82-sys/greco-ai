import { describe, expect, it } from "vitest";
import { feeling } from "@/lib/greco-feelings";

describe("touching Greco", () => {
  it("says not to touch its nose on the first touch", () => {
    expect(feeling("nose", "Navya", 0)).toBe("No, don't touch my nose!");
  });
  it("keeps asking not to touch its nose every time", () => {
    for (let i = 0; i < 9; i++) expect(feeling("nose", "Navya", i)).toMatch(/don't touch my nose/i);
  });
});
