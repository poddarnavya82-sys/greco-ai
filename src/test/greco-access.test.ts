import { describe, expect, it } from "vitest";
import { canAccessConversation, canEditCreation } from "@/lib/greco-access";

describe("who can open a chat", () => {
  it("lets the owner open a private chat and keeps others out", () => {
    const chat = { owner_token: "owner", room_code: null };
    expect(canAccessConversation(chat, "owner")).toBe(true);
    expect(canAccessConversation(chat, "stranger")).toBe(false);
  });
  it("lets anyone in a group session take part", () => {
    expect(canAccessConversation({ owner_token: "owner", room_code: "ABC123" }, "guest")).toBe(true);
  });
});

describe("who can change a creation", () => {
  it("only lets its maker edit it", () => {
    expect(canEditCreation({ owner_token: "maker" }, "maker")).toBe(true);
    expect(canEditCreation({ owner_token: "maker" }, "someone-else")).toBe(false);
  });
});
