import * as T from "three";
import wells from "./heroWells.json";

function build(texture) {
  const scene = new T.Scene();
  const height = 1.48;
  const top = height / 2;
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = top;
  surface.renderOrder = 2;
  scene.add(surface);
  const box = new T.BoxGeometry(2, height, 2);
  const glass = new T.Mesh(
    box,
    new T.MeshBasicMaterial({
      color: 0x12455b,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  glass.material.side = T.FrontSide;
  // Leave the aerial photo clear of the tint on the four walls.
  glass.geometry.clearGroups();
  for (const i of [0, 1, 4, 5]) glass.geometry.addGroup(i * 6, 6, 0);
  glass.material = [glass.material];
  scene.add(glass);
  const edge = new T.LineSegments(
    new T.EdgesGeometry(box),
    new T.LineBasicMaterial({
      color: 0x77e4df,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
    }),
  );
  edge.renderOrder = 1;
  scene.add(edge);
  const grid = [];
  for (const side of [-1, 1]) {
    for (let i = 1; i < 12; i++) {
      const y = top - (height * i) / 12;
      const u = i / 6 - 1;
      grid.push(
        -1,
        y,
        side,
        1,
        y,
        side,
        side,
        y,
        -1,
        side,
        y,
        1,
        u,
        top,
        side,
        u,
        -top,
        side,
        side,
        top,
        u,
        side,
        -top,
        u,
      );
    }
  }
  const gridLines = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(grid, 3),
    ),
    new T.LineBasicMaterial({
      color: 0x5bcfe1,
      transparent: true,
      opacity: 0.105,
      depthWrite: false,
    }),
  );
  // Draw the grid before the photo so the top stays legible.
  gridLines.renderOrder = -2;
  scene.add(gridLines);
  const clearance = 0.48,
    depthScale = (height - clearance) / 240;
  const rods = [],
    samples = [],
    markers = [];
  // Local x,z coordinates are normalized to the aerial crop. Vertical scale
  // uses an exploded view with clearance between imagery and the depth scale. Each short screen has a minimum visible symbol height.
  for (const [x, z, intervals] of wells) {
    const bottom =
      clearance + Math.max(...intervals.map((r) => r[1])) * depthScale;
    rods.push([x, top - bottom / 2, z, 0.0026, bottom, 0x77e1e2]);
    markers.push(
      [x, top + 0.013, z, 0.024, 0.024, 0x063747],
      [x, top + 0.021, z, 0.02, 0.02, 0xbffff6],
      [x, top + 0.028, z, 0.015, 0.015, 0x06cdb8],
    );
    for (const [lo, hi, value] of intervals) {
      const color =
        value < 0
          ? 0x7794a4
          : value <= 50
            ? 0x32d6cc
            : value <= 100
              ? 0x9ddb62
              : value <= 250
                ? 0xffda47
                : value <= 500
                  ? 0xff913c
                  : 0xfa5262;
      samples.push([
        x,
        top - clearance - ((lo + hi) * depthScale) / 2,
        z,
        0.011,
        Math.max(0.035, (hi - lo) * depthScale),
        color,
      ]);
    }
  }
  function batch(data, geometry, opacity, order, scale = 1) {
    const material = new T.MeshBasicMaterial({
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new T.InstancedMesh(geometry, material, data.length);
    data.forEach(([x, y, z, r, h, c], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeScale(r * scale, h * scale, r * scale)
          .setPosition(x, y, z),
      );
      mesh.setColorAt(i, new T.Color(c));
    });
    mesh.renderOrder = order;
    scene.add(mesh);
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12);
  batch(rods, cylinder, 0.62, 3);
  batch(samples, cylinder, 0.12, 4, 1.95);
  batch(samples, cylinder, 1, 5);
  batch(markers, new T.SphereGeometry(1, 18, 12), 1, 6);
  return scene;
}

export async function mount(dialog, reduced) {
  const stage = document.querySelector(".stage"),
    controls = document.querySelector("#rotation"),
    button = document.querySelector("#motion");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const texture = await new T.TextureLoader().loadAsync(
    new URL("lp/surface.webp", document.baseURI).href,
  );
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const scene = build(texture);
  const camera = new T.OrthographicCamera(-1.49, 1.49, 1.2, -1.2, 0.1, 20);
  camera.position.set(0, 3.42, 10);
  camera.lookAt(0, 0, 0);
  let angle = 0.64,
    paused = false,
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
    scene.rotation.y = angle;
    renderer.render(scene, camera);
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
    renderer.setSize(w, Math.round((w * 1088) / 1350), false);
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
      !document.hidden &&
      !reduced.matches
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
  button.onclick = () => {
    paused = !paused;
    button.dataset.paused = String(paused);
    button.title = paused ? "Resume rotation" : "Pause rotation";
    button.setAttribute("aria-label", button.title);
    resume = 0;
    schedule();
  };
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
    renderer.dispose();
  }
  canvas.addEventListener("webglcontextlost", fallback, { once: true });
  reduced.addEventListener("change", fallback, opts);
  document.addEventListener("visibilitychange", schedule, opts);
  if (reduced.matches || gl.isContextLost()) return fallback();
  resize();
  stage.prepend(canvas);
  controls.hidden = false;
  viewport.observe(stage);
  sizes.observe(stage);
  modal.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  schedule();
}
