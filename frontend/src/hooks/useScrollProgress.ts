import { useEffect, useState } from "react";

export interface SceneMarker {
  id: string;
  label: string;
  shortTitle: string;
}

export const STORY_SCENES: SceneMarker[] = [
  { id: "scene-1", label: "01", shortTitle: "The Developer" },
  { id: "scene-2", label: "02", shortTitle: "GitHub Chaos" },
  { id: "scene-3", label: "03", shortTitle: "RepoRadar Arrives" },
  { id: "scene-4", label: "04", shortTitle: "Chaos to Clarity" },
  { id: "scene-5", label: "05", shortTitle: "Product Dashboard" },
];

export function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  const [activeScene, setActiveScene] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(ratio);

      const viewportTrigger = window.innerHeight * 0.45;
      let current = 0;
      STORY_SCENES.forEach((scene, index) => {
        const el = document.getElementById(scene.id);
        if (el && el.getBoundingClientRect().top <= viewportTrigger) {
          current = index;
        }
      });
      setActiveScene(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return { progress, activeScene };
}
