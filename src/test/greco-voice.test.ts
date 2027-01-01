import { describe, expect, it } from "vitest";
import { speechChunks } from "@/components/greco/voice";

describe("reading replies aloud", () => {
  it("keeps every word while cutting a long reply into short pieces", () => {
    const reply = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const chunks = speechChunks(reply);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 220)).toBe(true);
    expect(chunks.join(" ")).toBe(reply);
  });
  it("speaks a short greeting in one piece", () => {
    expect(speechChunks("Hi Devanshu! How can I help?")).toEqual(["Hi Devanshu! How can I help?"]);
  });
});
