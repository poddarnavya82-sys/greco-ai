import { describe, expect, it } from "vitest";
import { courseProgress, courseSchema, readData } from "@/lib/greco-types";

const course = (ticks: boolean[][]) =>
  readData(courseSchema, {
    modules: ticks.map((m) => ({ todos: m.map((done, i) => ({ text: `Task ${i}`, done })) })),
  });

describe("course progress and certificate", () => {
  it("counts ticked to-dos across all modules", () => {
    const p = courseProgress(course([[true, true], [true, false, false]]));
    expect(p).toMatchObject({ done: 3, total: 5, percent: 60, complete: false });
  });
  it("unlocks the certificate only when every to-do is ticked", () => {
    expect(courseProgress(course([[true], [true, true]])).complete).toBe(true);
    expect(courseProgress(course([[true], [true, false]])).complete).toBe(false);
  });
  it("never shows 100% while a to-do is still open", () => {
    const many = Array.from({ length: 300 }, (_, i) => i !== 0);
    const p = courseProgress(course([many]));
    expect(p.percent).toBe(99);
    expect(p.complete).toBe(false);
  });
  it("gives no certificate for a course without to-dos", () => {
    expect(courseProgress(course([[]])).complete).toBe(false);
  });
});
