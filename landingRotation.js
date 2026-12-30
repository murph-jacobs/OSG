import { canvasView } from "./landingCanvas.js";
export async function mount(
  dialog,
  reduced,
  software = false,
  initial = 0.64,
  stopped = false,
) {
  const stage = document.querySelector(".stage"),
    controls = document.querySelector("#rotation"),
    button = document.querySelector("#motion");
  let canvas = document.createElement("canvas");
  let view;
  if (!software && window.WebGL2RenderingContext) {
    try {
      view = await (await import("./landingScene.js")).webgl(canvas);
    } catch {}
  }
  if (!view) {
    canvas = document.createElement("canvas");
    view = await canvasView(canvas);
    if (!view) return;
    canvas.dataset.software = "true";
  }
  let angle = initial,
    paused = stopped || reduced.matches,
    hover = false,
    drag = null,
    resume = 0,
    raf = 0,
    last = 0,
    visible = true;
  const life = new AbortController(),
    opts = { signal: life.signal };
  canvas.setAttribute("role", "slider");
  canvas.setAttribute(
    "aria-label",
    "Cape Cod cutaway rotation. Use left and right arrow keys.",
  );
  canvas.setAttribute("aria-valuemin", "0");
  canvas.setAttribute("aria-valuemax", "360");
  canvas.tabIndex = 0;
  function render() {
    view.draw(angle);
    canvas.setAttribute(
      "aria-valuenow",
      Math.round(((((angle * 180) / Math.PI) % 360) + 360) % 360),
    );
  }
  function resize() {
    const w = Math.min(
      1500,
      Math.round(stage.clientWidth * Math.min(devicePixelRatio, 2)),
    );
    view.resize(w, Math.round((w * 1088) / 1350));
    render();
  }
  function schedule() {
    cancelAnimationFrame(raf);
    last = 0;
    if (
      !paused &&
      !hover &&
      !drag &&
      visible &&
      !dialog.open &&
      !document.hidden
    )
      raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    if (now >= resume && now - last >= 32) {
      angle += Math.min(60, now - last) * 0.000075;
      last = now;
      render();
    }
    raf = requestAnimationFrame(frame);
  }
  function hold() {
    resume = performance.now() + 3200;
    schedule();
  }
  canvas.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      hover = true;
      schedule();
    }
  });
  canvas.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") {
      hover = false;
      schedule();
    }
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, angle };
    schedule();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== drag?.id) return;
    angle =
      drag.angle + ((e.clientX - drag.x) * Math.PI * 1.6) / canvas.clientWidth;
    render();
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId !== drag?.id) return;
    drag = null;
    hold();
  });
  canvas.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "Home" || e.key === "End") angle = 0;
    else angle += ((e.key === "ArrowRight" ? 1 : -1) * Math.PI) / 18;
    render();
    hold();
  });
  function setPause(value) {
    paused = value;
    button.dataset.paused = String(paused);
    button.title = paused ? "Resume rotation" : "Pause rotation";
    button.setAttribute("aria-label", button.title);
    resume = 0;
    schedule();
  }
  button.onclick = () => setPause(!paused);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  const sizes = new ResizeObserver(resize);
  const modal = new MutationObserver(schedule);
  function fallback() {
    life.abort();
    cancelAnimationFrame(raf);
    viewport.disconnect();
    sizes.disconnect();
    modal.disconnect();
    controls.hidden = true;
    canvas.remove();
    button.onclick = null;
    view.dispose();
    mount(dialog, reduced, true, angle, paused);
  }
  canvas.addEventListener("webglcontextlost", fallback, { once: true });
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches) setPause(true);
    },
    opts,
  );
  document.addEventListener("visibilitychange", schedule, opts);

  resize();
  stage.prepend(canvas);
  controls.hidden = false;
  viewport.observe(stage);
  sizes.observe(stage);
  modal.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  setPause(paused);
}
