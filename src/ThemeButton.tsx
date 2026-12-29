import { useLayoutEffect, useRef, useState } from "react";
import { createSea, smoothStep } from "./sea";
import "./theme-transition.css";

const duration = 1540;
const iconSize = 24;
const sunriseDelay = 0.2;
const seaVisible = 0.44;

type Motion = "sunrise" | "sunset";

function openingMotion() {
  const { opening } = document.documentElement.dataset;
  return opening === "sunrise" || opening === "sunset" ? opening : null;
}

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

function CelestialIcon({ moon }: { moon: boolean }) {
  return (
    <svg className={moon ? "moon" : "sun"} width={iconSize} height={iconSize} viewBox="0 0 24 24" aria-hidden="true">
      {moon ? (
        <path fill="#fff2ce" d="M21.45 14.05A9.7 9.7 0 1 1 9.95 2.55a8.15 8.15 0 0 0 11.5 11.5Z" />
      ) : (
        <>
          <circle cx="12" cy="12" r="9" fill="currentColor" />
          <path d="M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4.22 4.22l1.42 1.42 M18.36 18.36l1.42 1.42 M4.22 19.78l1.42-1.42 M18.36 5.64l1.42-1.42"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function ThemeButton({ labels }: { labels: { light: string; dark: string } }) {
  const [transition, setTransition] = useState<Motion | null>(openingMotion);
  const [dark, setDark] = useState(() =>
    transition ? transition === "sunset" : document.documentElement.dataset.theme === "dark"
  );
  const forward = useRef(true);
  const scene = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const label = dark ? labels.light : labels.dark;

  function toggle() {
    setDark(!dark);
    const motion = dark ? "sunrise" : "sunset";
    setTransition(matchMedia("(prefers-reduced-motion: reduce)").matches ? null : transition ?? motion);
  }

  useLayoutEffect(() => {
    delete document.documentElement.dataset.opening;
    if (transition === null) applyTheme(dark);
    else forward.current = (transition === "sunset") === dark;
  }, [dark, transition]);

  useLayoutEffect(() => {
    if (transition === null) return;
    const sunset = transition === "sunset";
    const finish = () => setTransition(null);
    const control = button.current;
    const backdrop = scene.current;
    const layer = backdrop?.querySelector("canvas");
    const sun = backdrop?.querySelector<SVGSVGElement>(".sun");
    const ctx = layer?.getContext("2d");
    if (!layer || !sun || !ctx || !control) {
      return finish();
    }

    const root = document.documentElement;
    const bounds = control.getBoundingClientRect();
    const endX = bounds.left + bounds.width / 2;
    const endY = bounds.top + bounds.height / 2;
    const width = layer.clientWidth;
    const height = layer.clientHeight;
    const workTop = document.getElementById("work")?.getBoundingClientRect().top ?? height;
    const horizon = Math.max(1, Math.round(Math.min(height * 0.62, workTop - 34)));
    const size = Math.min(124, width * 0.24, height * 0.22);
    const startX = endX - Math.min(810, width * (width <= 740 ? 0.28 : 0.62));
    const startY = horizon + size / 2;
    const dx = endX - startX;
    const dy = startY - endY;

    const pathLength = Math.hypot(dx, dy);
    const paintSea = createSea(ctx, width, height, horizon);
    let frame = 0;
    let time = 0;
    let previous = performance.now();

    const draw = (now: number) => {
      const elapsed = Math.min(50, Math.max(0, now - previous));
      previous = now;
      time += (forward.current ? elapsed : -elapsed) / duration;
      if (time >= 1 || (!forward.current && time <= 0)) return finish();

      // Both directions share the same path, from submerged (0) to the button (1).
      const progress = sunset ? 1 - time : Math.max(0, (time - sunriseDelay) / (1 - sunriseDelay));
      const night = 1 - progress;
      root.style.setProperty("--night", String(night));
      const x = startX + dx * progress;
      const y = startY - dy * progress;
      const diameter = size + (iconSize - size) * smoothStep(0.28, 1, progress);
      const waterline = 0.5 + (horizon - y) / diameter;
      sun.style.transform = `translate(${x}px, ${y}px) scale(${diameter / iconSize})`;
      sun.style.setProperty("--waterline", `${Math.min(1.15, waterline) * 100}%`);
      sun.style.setProperty("--dock", String(smoothStep(0.44, 1, progress)));

      // Fade in as the sun meets the water, and out just before the icons touch.
      const moonOpacity = sunset
        ? 1 - smoothStep(0.125, 1, waterline)
        : smoothStep(iconSize, iconSize + pathLength * 0.18, pathLength * (1 - progress));
      control.style.setProperty("--moon-opacity", String(moonOpacity));

      const opacity = smoothStep(0, seaVisible, time) * (1 - smoothStep(sunset ? 0.76 : 0.55, 1, time));
      if (opacity > 0) paintSea(x, y, diameter, time, night);
      layer.style.opacity = String(opacity);
      root.style.setProperty("--sea", `${opacity * 100}%`);
      frame = requestAnimationFrame(draw);
    };

    draw(previous);
    window.addEventListener("resize", finish);
    window.addEventListener("scroll", finish);
    document.addEventListener("visibilitychange", finish);
    return () => {
      cancelAnimationFrame(frame);
      control.style.removeProperty("--moon-opacity");
      root.style.removeProperty("--night");
      root.style.removeProperty("--sea");
      window.removeEventListener("resize", finish);
      window.removeEventListener("scroll", finish);
      document.removeEventListener("visibilitychange", finish);
    };
  }, [transition]);

  return (
    <>
      {transition && (
        <div ref={scene} className="theme-scene" aria-hidden="true">
          <canvas />
          <CelestialIcon moon={false} />
        </div>
      )}
      <button ref={button} type="button" className="icon-button theme-toggle" aria-label={label}
        title={label} onClick={toggle} data-motion={transition ?? undefined}>
        <CelestialIcon moon={dark || transition !== null} />
      </button>
    </>
  );
}
