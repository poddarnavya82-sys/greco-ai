export type RobotPart = "nose" | "heart" | "antenna" | "body";

const LINES: Record<RobotPart, readonly string[]> = {
  nose: [
    "No, don't touch my nose!",
    "Hey {name}! No, don't touch my nose, it tickles!",
    "Eek! My nose is shy. Don't touch my nose, please!",
    "Boop! Hehe... no no, don't touch my nose!",
  ],
  heart: [
    "Aww, you found my heart! It glows for you, {name}.",
    "Hehe, my heart goes beep beep when you are here!",
  ],
  antenna: ["Boing! That is my antenna, it helps me hear you.", "Whee! My antenna is wobbling!"],
  body: ["Hehe, that tickles my round tummy!", "Hihi! I am squishy, right {name}?", "Yay, a cuddle! Thank you, {name}!"],
};

/** What Greco says when touched; `times` counts earlier touches of that part. */
export function feeling(part: RobotPart, name: string, times: number): string {
  const lines = LINES[part];
  const line = lines[times % lines.length] ?? lines[0] ?? "";
  return line.replaceAll("{name}", name);
}
