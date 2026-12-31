import type { Ref } from "react";
import robot from "@/assets/greco-robot.webp.asset.json";

/** The certificate a learner earns by ticking every to-do of a course. */
export function Certificate({ ref, name, course, date }: { ref: Ref<HTMLDivElement>; name: string; course: string; date: string }) {
  return (
    <div ref={ref} className="bg-snow p-3 text-snow-foreground">
      <div className="relative flex aspect-[1.414] flex-col items-center justify-center gap-[2%] rounded-xl border-4 border-double border-sun bg-snowy px-[6%] text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-pine">Greco.AI</p>
        <h2 className="text-2xl font-extrabold uppercase tracking-wide text-pine-deep sm:text-4xl">Certificate</h2>
        <p className="-mt-1 text-xs font-bold uppercase tracking-[0.25em] text-pine sm:text-sm">of completion</p>
        <p className="text-xs sm:text-sm">This certificate is proudly given to</p>
        <p className="border-b-2 border-sun px-6 pb-1 font-display text-2xl font-extrabold text-pine-deep sm:text-4xl">{name}</p>
        <p className="text-xs sm:text-sm">for finishing every step of the course</p>
        <p className="text-base font-extrabold text-pine sm:text-2xl">{course}</p>
        <p className="text-[11px] font-bold sm:text-xs">🎓 {date} · Signed by Greco 💚</p>
        <img src={robot.url} alt="" className="absolute bottom-[4%] left-[3%] w-[15%]" />
        <span className="absolute bottom-[6%] right-[5%] grid size-[13%] min-h-10 min-w-10 place-items-center rounded-full bg-sun text-lg shadow-soft sm:text-3xl">🏅</span>
      </div>
    </div>
  );
}
