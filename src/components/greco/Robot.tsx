import { useState } from "react";
import big from "@/assets/greco-robot.webp.asset.json";
import small from "@/assets/greco-robot-small.webp.asset.json";
import { cn } from "@/lib/utils";

export type RobotMood = "idle" | "listening" | "thinking" | "talking";

/** Greco: a short, very chubby snow-white robot with a green scarf. */
export function Robot({
  mood = "idle",
  size = "big",
  className,
}: {
  mood?: RobotMood;
  size?: "big" | "small";
  className?: string;
}) {
  const [jiggle, setJiggle] = useState(false);
  return (
    <button
      type="button"
      aria-label="Greco the robot"
      data-mood={mood}
      data-jiggle={jiggle}
      onClick={() => {
        setJiggle(true);
        window.setTimeout(() => setJiggle(false), 520);
      }}
      className={cn("greco block cursor-pointer select-none outline-hidden", className)}
    >
      <span className="greco-ring" />
      <span className="greco-ring" />
      <img
        src={size === "small" ? small.url : big.url}
        alt=""
        draggable={false}
        className="relative h-full w-full object-contain"
      />
    </button>
  );
}
