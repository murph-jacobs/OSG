import type * as Engine from "cesium";
export type Note = {
  position: Engine.Cartesian3;
  name: string;
  lines?: string[];
  key: string;
};
export const modes = ["Selected only", "On hover", "Nearby wells", "Off"];
export function annotate(
  C: typeof Engine,
  scene: Engine.Scene,
  host: HTMLElement,
  mode: string,
  notes: Note[],
  identify: (hit: any) => string | undefined,
) {
  if (mode === "Off") return () => {};
  const canvas = scene.canvas;
  const layer = document.createElement("div");
  layer.className = "wellNotes";
  host.append(layer);
  const selected = notes.find((n) => n.lines);
  function tag(name: string, lines?: string[]) {
    const el = document.createElement("div");
    el.className = lines ? "wellDetail" : "wellTag";
    el.hidden = true;
    const title = document.createElement("strong");
    title.textContent = name;
    el.append(title);
    for (const line of lines ?? []) {
      const span = document.createElement("span");
      span.textContent = line;
      el.append(span);
    }
    layer.append(el);
    return el;
  }
  const card =
    selected && mode !== "On hover" ? tag(selected.name, selected.lines) : null;
  const tags = Array.from(
    { length: mode === "Nearby wells" ? 8 : mode === "On hover" ? 1 : 0 },
    () => tag(""),
  );
  let timer = 0;
  function hide() {
    clearTimeout(timer);
    if (mode === "On hover") tags[0].hidden = true;
  }
  function hover(e: PointerEvent) {
    hide();
    if (e.buttons) return;
    timer = window.setTimeout(() => {
      const name = identify(
        scene.pick(new C.Cartesian2(e.offsetX, e.offsetY))?.id,
      );
      if (!name) return;
      const el = tags[0];
      el.textContent = name;
      el.hidden = false;
      el.style.left =
        Math.max(
          4,
          Math.min(e.offsetX + 14, canvas.clientWidth - el.offsetWidth - 6),
        ) + "px";
      el.style.top = Math.max(4, e.offsetY - el.offsetHeight - 10) + "px";
    }, 100);
  }
  if (mode === "On hover") {
    canvas.addEventListener("pointermove", hover);
    canvas.addEventListener("pointerleave", hide);
  }
  const stop = scene.postRender.addEventListener(() => {
    if (mode === "On hover") return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const boxes: number[][] = [];
    const seen = new Set<string>();
    let count = 0;
    const project = (n: Note) => scene.cartesianToCanvasCoordinates(n.position);
    if (card && selected) {
      const p = project(selected);
      card.hidden = !p || p.x < 0 || p.x > w || p.y < 0 || p.y > h;
      if (p && !card.hidden) {
        const a = card.offsetWidth,
          b = card.offsetHeight;
        const right = p.x + a + 28 < w;
        const x = Math.max(
          4,
          Math.min(w - a - 4, right ? p.x + 21 : p.x - a - 21),
        );
        const y = Math.max(5, Math.min(h - b - 5, p.y - b / 2));
        card.style.left = x + "px";
        card.style.top = y + "px";
        card.classList.toggle("toLeft", !right);
        card.style.setProperty(
          "--pin",
          Math.min(b - 5, Math.max(5, p.y - y)) + "px",
        );
        boxes.push(
          [x, y, x + a, y + b],
          [p.x - 135, p.y - 175, p.x + 12, p.y + 175],
        );
        seen.add(selected.key);
      }
    }
    if (mode !== "Nearby wells") return;
    const candidates = notes
      .map((n) => ({ n, p: project(n) }))
      .filter((item): item is { n: Note; p: Engine.Cartesian2 } => !!item.p)
      .filter(({ p }) => p.x > 0 && p.x < w && p.y > 65 && p.y < h - 55);
    const dist = (p: Engine.Cartesian2) => Math.hypot(p.x - w / 2, p.y - h / 2);
    candidates.sort((a, b) => dist(a.p) - dist(b.p));
    const tried = new Set<string>();
    const clip = scene.globe.clippingPlanes;
    const frame =
      clip?.enabled && scene.globe.show && !scene.globe.translucency.enabled
        ? C.Matrix4.inverseTransformation(clip.modelMatrix, new C.Matrix4())
        : null;
    for (const { n, p } of candidates) {
      if (count === tags.length) break;
      if (seen.has(n.key) || tried.has(n.key)) continue;
      tried.add(n.key);
      if (frame) {
        const local = C.Matrix4.multiplyByPoint(
          frame,
          n.position,
          new C.Cartesian3(),
        );
        let outside = false;
        for (let i = 0; i < clip.length; i++) {
          const plane = clip.get(i);
          if (C.Cartesian3.dot(plane.normal, local) + plane.distance > 0) {
            outside = true;
            break;
          }
        }
        if (outside) continue;
      }
      const el = tags[count];
      if (el.textContent !== n.name) el.textContent = n.name;
      el.hidden = false;
      const x = p.x + 10,
        y = p.y - 13,
        r = x + el.offsetWidth,
        b = y + el.offsetHeight;
      if (
        r > w - 8 ||
        boxes.some(
          ([l, t, u, v]) => x < u + 8 && r + 8 > l && y < v + 6 && b + 6 > t,
        )
      )
        continue;
      boxes.push([x, y, r, b]);
      seen.add(n.key);
      el.style.left = x + "px";
      el.style.top = y + "px";
      count++;
    }
    for (; count < tags.length; count++) tags[count].hidden = true;
  });
  scene.requestRender();
  return () => {
    stop();
    hide();
    canvas.removeEventListener("pointermove", hover);
    canvas.removeEventListener("pointerleave", hide);
    layer.remove();
  };
}
