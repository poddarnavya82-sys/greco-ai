import { useState } from "react";
import { cn } from "@/lib/utils";

export type RobotMood = "idle" | "listening" | "thinking" | "talking";

/** Greco: a short, very chubby snow-white robot. */
export function Robot({ mood = "idle", className }: { mood?: RobotMood; className?: string }) {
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
      <svg viewBox="0 0 220 200" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="greco-body" cx="40%" cy="30%" r="80%">
            <stop offset="0%" stopColor="var(--snow)" />
            <stop offset="70%" stopColor="var(--snow)" />
            <stop offset="100%" stopColor="var(--mint)" />
          </radialGradient>
          <radialGradient id="greco-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--primary-glow)" />
            <stop offset="100%" stopColor="var(--primary)" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="190" rx="78" ry="8" fill="var(--pine-deep)" opacity="0.35" />
        <ellipse cx="78" cy="180" rx="22" ry="11" fill="var(--pine)" />
        <ellipse cx="142" cy="180" rx="22" ry="11" fill="var(--pine)" />
        <ellipse cx="22" cy="128" rx="13" ry="22" fill="url(#greco-body)" stroke="var(--snow-border)" strokeWidth="2" transform="rotate(18 22 128)" />
        <g className="greco-arm-r">
          <ellipse cx="198" cy="128" rx="13" ry="22" fill="url(#greco-body)" stroke="var(--snow-border)" strokeWidth="2" transform="rotate(-18 198 128)" />
        </g>
        <ellipse cx="110" cy="128" rx="88" ry="56" fill="url(#greco-body)" stroke="var(--snow-border)" strokeWidth="2" />
        <path className="greco-belly" d="M110 158c-14-10-22-17-22-26a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 9-8 16-22 26z" fill="url(#greco-glow)" />
        <path d="M52 96c30 16 86 16 116 0l4 13c-34 17-90 17-124 0z" fill="var(--pine)" />
        <path d="M150 104l14 30-16 2-8-28z" fill="var(--pine)" />
        <rect x="108" y="10" width="4" height="20" rx="2" fill="var(--snow-border)" />
        <circle className="greco-antenna" cx="110" cy="9" r="8" fill="url(#greco-glow)" />
        <rect x="34" y="52" width="14" height="30" rx="7" fill="var(--pine)" />
        <rect x="172" y="52" width="14" height="30" rx="7" fill="var(--pine)" />
        <ellipse cx="110" cy="66" rx="68" ry="46" fill="url(#greco-body)" stroke="var(--snow-border)" strokeWidth="2" />
        <rect x="58" y="40" width="104" height="52" rx="26" fill="var(--pine-deep)" />
        <ellipse className="greco-eye" cx="86" cy="62" rx="9" ry="12" fill="url(#greco-glow)" />
        <ellipse className="greco-eye" cx="134" cy="62" rx="9" ry="12" fill="url(#greco-glow)" />
        <circle cx="89" cy="57" r="3" fill="var(--snow)" />
        <circle cx="137" cy="57" r="3" fill="var(--snow)" />
        {mood === "talking" ? (
          <ellipse className="greco-mouth" cx="110" cy="80" rx="8" ry="5" fill="var(--blush)" />
        ) : (
          <path d="M100 78q10 9 20 0" fill="none" stroke="var(--primary-glow)" strokeWidth="3.5" strokeLinecap="round" />
        )}
        <circle cx="50" cy="84" r="8" fill="var(--blush)" opacity="0.85" />
        <circle cx="170" cy="84" r="8" fill="var(--blush)" opacity="0.85" />
      </svg>
    </button>
  );
}
