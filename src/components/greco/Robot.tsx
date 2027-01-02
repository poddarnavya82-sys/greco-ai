import { useRef, useState, type CSSProperties } from "react";
import big from "@/assets/greco-robot.webp.asset.json";
import small from "@/assets/greco-robot-small.webp.asset.json";
import type { RobotPart } from "@/lib/greco-feelings";
import { cn } from "@/lib/utils";

export type RobotMood = "idle" | "listening" | "thinking" | "talking";

const SPOTS: { part: RobotPart; label: string; style: CSSProperties }[] = [
  { part: "antenna", label: "Greco's antenna", style: { left: "40%", top: "0%", width: "24%", height: "15%" } },
  { part: "nose", label: "Greco's nose", style: { left: "35%", top: "29%", width: "30%", height: "22%" } },
  { part: "heart", label: "Greco's heart", style: { left: "40%", top: "62%", width: "22%", height: "18%" } },
];

/** Greco: a short, very chubby snow-white robot with a green scarf. It feels where it is touched. */
export function Robot({
  mood = "idle",
  size = "big",
  className,
  onTouch,
}: {
  mood?: RobotMood;
  size?: "big" | "small";
  className?: string;
  onTouch?: (part: RobotPart) => void;
}) {
  const [react, setReact] = useState<RobotPart | null>(null);
  const timer = useRef(0);
  const touch = (part: RobotPart) => {
    window.clearTimeout(timer.current);
    setReact(part);
    timer.current = window.setTimeout(() => setReact(null), 900);
    onTouch?.(part);
  };
  return (
    <div data-mood={mood} data-react={react ?? "none"} className={cn("greco select-none", className)}>
      <span className="greco-ring" />
      <span className="greco-ring" />
      <span className="relative mx-auto block aspect-square h-full max-w-full">
        <img
          src={size === "small" ? small.url : big.url}
          alt=""
          draggable={false}
          className="relative h-full w-full object-contain"
        />
        <span className="greco-blush" />
        <button
          type="button"
          aria-label="Greco the robot"
          onClick={() => touch("body")}
          className="absolute inset-0 cursor-pointer rounded-full outline-hidden"
        />
        {SPOTS.map((spot) => (
          <button
            key={spot.part}
            type="button"
            aria-label={spot.label}
            onClick={() => touch(spot.part)}
            style={spot.style}
            className="absolute cursor-pointer rounded-full outline-hidden"
          />
        ))}
      </span>
    </div>
  );
}
