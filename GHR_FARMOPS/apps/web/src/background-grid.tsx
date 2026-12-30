import { useEffect, useRef } from "react";

/** Decorative, shared grid. Pointer effects never intercept links or form controls. */
export function BackgroundGrid() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current?.parentElement;
    const grid = root.current?.firstElementChild as HTMLDivElement | null;
    if (!host || !grid) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ripple = (event: PointerEvent) => {
      if (reducedMotion.matches || (event.target instanceof Element && event.target.closest("a,button,input,summary,select"))) return;
      const bounds = grid.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      grid.querySelectorAll("span").forEach(cell => {
        const distance = Math.hypot(cell.offsetLeft + 28 - x, cell.offsetTop + 28 - y);
        cell.getAnimations().forEach(animation => animation.cancel());
        cell.animate([{ backgroundColor: "transparent" }, { backgroundColor: "#9db68180", offset: .35 }, { backgroundColor: "transparent" }], { duration: 650, delay: distance * .65, easing: "ease-out" });
      });
    };
    host.addEventListener("pointerdown", ripple);
    return () => {
      host.removeEventListener("pointerdown", ripple);
      grid.querySelectorAll("span").forEach(cell => cell.getAnimations().forEach(animation => animation.cancel()));
    };
  }, []);
  return <div ref={root} className="ab-grid-background" aria-hidden="true"><div className="ab-ripple">{Array.from({ length: 480 }, (_, i) => <span key={i} />)}</div></div>;
}
