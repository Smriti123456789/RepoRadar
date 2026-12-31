import { STORY_SCENES, useScrollProgress } from "../../hooks/useScrollProgress";

export function ScrollProgressRail() {
  const { progress, activeScene } = useScrollProgress();

  return (
    <>
      {/* Top thin electric progress bar */}
      <div
        className="fixed top-16 left-0 right-0 z-40 h-[2px] bg-slate-900/80"
        aria-hidden="true"
      >
        <div
          className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-blue-500 transition-[width] duration-75"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {/* Desktop right-side chapter rail */}
      <aside
        aria-label="Story chapters"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-3 xl:flex"
      >
        {STORY_SCENES.map((scene, idx) => {
          const isActive = idx === activeScene;
          return (
            <a
              key={scene.id}
              href={`#${scene.id}`}
              className="group flex items-center justify-end gap-2.5"
              title={`${scene.label} — ${scene.shortTitle}`}
            >
              <span
                className={`rounded-md bg-[#05050a]/90 px-2 py-0.5 text-[11px] font-medium tracking-wider uppercase opacity-0 transition-all group-hover:opacity-100 ${
                  isActive ? "text-cyan-300" : "text-slate-400"
                }`}
              >
                {scene.shortTitle}
              </span>
              <span
                className={`h-2.5 w-2.5 rounded-full border transition-all ${
                  isActive
                    ? "scale-125 border-cyan-300 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.85)]"
                    : "border-violet-400/40 bg-slate-900/80 group-hover:border-cyan-300"
                }`}
              />
            </a>
          );
        })}
      </aside>
    </>
  );
}
