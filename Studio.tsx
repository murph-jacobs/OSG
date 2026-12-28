import { useState, useRef, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import "./studio.css";

export function Studio({
  onReport,
  children,
  summary,
  actions,
  library = false,
}: {
  onReport?: () => void;
  children: ReactNode;
  summary: ReactNode;
  actions?: ReactNode;
  library?: boolean;
}) {
  const [collapsed, fold] = useState(false),
    [step, set] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const target = useRef<number | null>(null);
  const steps = library
    ? ["Site layer", "Review & export"]
    : ["Area", "Content", "Layout", "Review & export"];
  const current = Math.min(step, steps.length - 1);
  function go(i: number) {
    set(i);
    const el = body.current!;
    const section =
      i === 0
        ? el
        : el.querySelector<HTMLElement>(
            library ? "[data-sites-review]" : '[data-stage="' + i + '"]',
          );
    el.scrollTop =
      section && section !== el
        ? section.getBoundingClientRect().top -
          el.getBoundingClientRect().top +
          el.scrollTop -
          12
        : 0;
    target.current = el.scrollTop;
  }
  return (
    <div className={"studio" + (collapsed ? " folded" : "")}>
      <div className="studioTitle">
        <StudioTabs onReport={onReport} />
        <button
          aria-label={
            collapsed ? "Expand Figure Studio" : "Collapse Figure Studio"
          }
          onClick={() => fold(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
      </div>
      <div className="studioSteps">
        {steps.map((s, i) => (
          <button
            key={s}
            aria-current={current === i ? "step" : undefined}
            onClick={() => go(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div
        className="toolScroll reports"
        ref={body}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (target.current === el.scrollTop) return;
          target.current = null;
          if (el.scrollHeight <= el.clientHeight) return;
          const nodes = Array.from(
            el.querySelectorAll(
              library ? "[data-sites-review]" : "[data-stage]",
            ),
          );
          set(
            el.scrollTop + el.clientHeight >= el.scrollHeight - 1
              ? steps.length - 1
              : nodes.filter(
                  (n) =>
                    n.getBoundingClientRect().top <=
                    el.getBoundingClientRect().top + 25,
                ).length,
          );
        }}
      >
        {children}
      </div>
      <div className="studioSummary">
        <div>{summary}</div>
        <div className="studioActions">
          <button disabled={!current} onClick={() => go(current - 1)}>
            Back
          </button>
          {current < steps.length - 1 && (
            <button onClick={() => go(current + 1)}>Next</button>
          )}
          {actions ?? (
            <button
              className="studioPrimary"
              onClick={() => {
                const launch = body.current?.querySelector<HTMLButtonElement>(
                  "button[data-generate]:enabled",
                );
                if (launch) launch.click();
                else go(steps.length - 1);
              }}
            >
              Generate preview
            </button>
          )}
        </div>
      </div>
      <div
        role="separator"
        aria-label="Resize Figure Studio"
        aria-orientation="vertical"
        tabIndex={0}
        className="studioGrip"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            const root = e.currentTarget.closest<HTMLElement>(".workspace")!;
            root.style.setProperty(
              "--studioWidth",
              Math.max(
                340,
                Math.min(
                  600,
                  e.clientX -
                    e.currentTarget.parentElement!.getBoundingClientRect().left,
                ),
              ) + "px",
            );
          }
        }}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key))
            e.currentTarget
              .closest<HTMLElement>(".workspace")!
              .style.setProperty(
                "--studioWidth",
                Math.max(
                  340,
                  Math.min(
                    600,
                    e.currentTarget.parentElement!.offsetWidth +
                      (e.key === "ArrowLeft" ? -20 : 20),
                  ),
                ) + "px",
              );
        }}
      />
    </div>
  );
}

export function StudioTabs({
  onReport,
  onFigure,
}: {
  onReport?: () => void;
  onFigure?: () => void;
}) {
  return (
    <div className="studioTabs">
      <button aria-pressed={!onFigure} onClick={onFigure}>
        Figure Studio
      </button>
      <button
        aria-pressed={!!onFigure}
        onClick={
          onReport ??
          (() => location.assign(import.meta.env.BASE_URL + "pfas/#report"))
        }
      >
        Report Studio
      </button>
    </div>
  );
}
