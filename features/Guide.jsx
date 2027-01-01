import React, { useEffect, useRef } from "react";
import "./guide.css";

export function DetailLabel() {
  return (
    <span className="detailLabel">
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <circle cx="8" cy="8" r="6" />
        <path d="M5 8h6M8 5v6m5 2 5 5" />
      </svg>
      Explore detail
    </span>
  );
}
export function Guide({ children, target }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!target || !window.IntersectionObserver) return;
    const cue = ref.current;
    const section = cue.closest("section");
    const control = section.querySelector(target);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!control || motion.matches) return;
    const events = new AbortController();
    const options = { capture: true, signal: events.signal };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          !entry.isIntersecting ||
          entry.intersectionRatio < 0.55 ||
          events.signal.aborted
        )
          return;
        observer.disconnect();
        cue.classList.add("introduce");
        control.classList.add("guideGlow");
      },
      { threshold: 0.55 },
    );
    function stop() {
      observer.disconnect();
      cue.classList.remove("introduce");
      control.classList.remove("guideGlow");
      events.abort();
    }
    observer.observe(control);
    for (const event of ["pointerdown", "keydown", "focusin", "click"])
      section.addEventListener(event, stop, options);
    motion.addEventListener("change", stop, options);
    return stop;
  }, [target]);
  return (
    <div ref={ref} className="guideCue">
      <span className="guideBadge">
        {target ? (
          <i aria-hidden="true" />
        ) : (
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <path d="M4 2 14 8 4 14Z" />
          </svg>
        )}
        {target ? "Interactive demo" : "Video walkthrough"}
      </span>
      {children && <span>{children}</span>}
    </div>
  );
}
