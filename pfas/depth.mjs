import { shiftPivot } from "../cameraPlane";
import { bindGlobe } from "../liveBasemap";
import { category, colors } from "./model.mjs";
let engine;
function cesium() {
  if (!engine)
    engine = new Promise((resolve, reject) => {
      const path = new URL(import.meta.env.BASE_URL + "cesium/", location.href)
        .href;
      window.CESIUM_BASE_URL = path;
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = path + "Widgets/CesiumWidget/CesiumWidget.css";
      const script = document.createElement("script");
      script.src = path + "Cesium.js";
      script.onload = () => resolve(window.Cesium);
      script.onerror = reject;
      document.head.append(css, script);
    });
  return engine;
}

// Local depth view. Land is the common zero surface, never an elevation datum.
export async function depthScene(host, change, select) {
  const C = await cesium();
  if (!host.isConnected) return;
  const widget = new C.CesiumWidget(host, {
    baseLayer: false,
    skyBox: false,
    skyAtmosphere: false,
    scene3DOnly: true,
    requestRenderMode: true,
    maximumRenderTimeChange: Infinity,
    msaaSamples: 1,
  });
  const scene = widget.scene;
  scene.globe.showGroundAtmosphere = false;
  scene.globe.baseColor = C.Color.fromCssColorString("#153649");
  scene.globe.translucency.enabled = true;
  scene.globe.translucency.frontFaceAlpha =
    scene.globe.translucency.backFaceAlpha = 0.38;
  const release = bindGlobe(C, scene, true);
  scene.backgroundColor = C.Color.fromCssColorString("#112f40");
  if (scene.sun) scene.sun.show = false;
  if (scene.moon) scene.moon.show = false;
  scene.screenSpaceCameraController.enableInputs = false;
  const add = (p) => scene.primitives.add(p);
  const dots = add(new C.PointPrimitiveCollection());
  const stems = add(new C.PolylineCollection());
  const labels = add(new C.LabelCollection());
  const color = (x) => C.Color.fromCssColorString(x);
  const xyz = (xy, z) => C.Cartesian3.fromDegrees(xy[0], xy[1], z);
  let state,
    angle = 0,
    pitch = 38,
    height = 0,
    frame = 0,
    pose,
    framing;
  const V = C.Cartesian3;
  const canvas = scene.canvas;
  const width = () => Math.max(100, host.clientWidth, host.clientHeight);
  const range = () => (width() * 58500) / 2 ** state.zoom;
  function drawPose(p) {
    pose = p;
    scene.camera.lookAt(
      p.center,
      new C.HeadingPitchRange(
        C.Math.toRadians(p.angle),
        -C.Math.toRadians(p.pitch),
        p.span,
      ),
    );
    scene.camera.lookAtTransform(C.Matrix4.IDENTITY);
    scene.requestRender();
  }
  function camera(smooth = false) {
    if (!state) return;
    cancelAnimationFrame(frame);
    const to = { center: xyz(state.xy, height), span: range(), angle, pitch };
    if (
      !smooth ||
      !pose ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return drawPose(to);
    const from = pose,
      start = performance.now(),
      turn = angle - from.angle - 360 * Math.round((angle - from.angle) / 360);
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 480)),
        u = t * t * (3 - 2 * t);
      drawPose({
        center: V.lerp(from.center, to.center, u, new V()),
        angle: from.angle + turn * u,
        pitch: from.pitch + (pitch - from.pitch) * u,
        span: from.span + (to.span - from.span) * u,
      });
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  // Frame land and deepest measured samples together. The introductory view
  // targets the densest half-kilometre neighborhood in the filtered network.
  function preset(kind, smooth = true) {
    if (!state?.points.length) return;
    const wells = [...new Set(state.points.map((p) => p.group))];
    let subset = wells;
    if (kind === "Focus") subset = wells.filter((g) => g.key === state.key);
    if (!subset.length) return;
    if (kind !== "Overview" && kind !== "Focus") {
      const positions = wells.map((g) => xyz(g.xy, 0));
      const chosen = wells.findIndex((g) => g.key === state.key);
      if (kind !== "Reset" && chosen >= 0) subset = [wells[chosen]];
      else {
        const cluster = positions
          .map((a) => wells.filter((_, i) => V.distance(a, positions[i]) < 500))
          .sort((a, b) => b.length - a.length)[0];
        if (cluster.length >= 4) subset = cluster;
      }
    }
    const included = new Set(subset);
    const points = state.points.filter((p) => included.has(p.group));
    const deepest = Math.max(...points.map((p) => p.z)) * 0.3048 * state.scale;
    const xs = subset.map((g) => g.xy[0]),
      ys = subset.map((g) => g.xy[1]);
    const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
    const xy = [mid(xs), mid(ys)];
    const radius = Math.max(
      ...subset.map((g) => V.distance(xyz(xy, 0), xyz(g.xy, 0))),
    );
    angle = 0;
    pitch =
      kind === "Overview"
        ? 73
        : kind === "Focus" || kind === "Underground"
          ? 7
          : 36;
    height = -deepest / 2;
    const aspect = width() / Math.max(100, host.clientHeight);
    const side = width() / Math.max(100, host.clientWidth);
    const tilt = C.Math.toRadians(pitch);
    const span =
      Math.max(
        110,
        2.3 * radius * side,
        (2.45 * radius * Math.sin(tilt) + 1.35 * deepest * Math.cos(tilt)) *
          aspect,
      ) +
      radius * Math.cos(tilt);
    const zoom = Math.max(7, Math.min(20, Math.log2((width() * 58500) / span)));
    framing = kind;
    state = { ...state, xy, zoom };
    camera(smooth);
    change({ xy, zoom });
  }
  function line(positions, css, width) {
    stems.add({
      positions,
      width,
      material: C.Material.fromType("Color", { color: color(css) }),
    });
  }
  function draw(v) {
    dots.removeAll();
    stems.removeAll();
    labels.removeAll();
    const deepest = new Map();
    for (const point of v.points) {
      const g = point.group;
      const h = -point.z * 0.3048 * v.scale;
      deepest.set(g, Math.min(h, deepest.get(g) ?? 0));
      const picked = g.key === v.key && point.rows.includes(v.sample);
      const position = xyz(g.xy, h);
      dots.add({
        position,
        id: point,
        color: color(colors[category(point, v.mode)]),
        scaleByDistance:
          picked || g.key === v.key
            ? undefined
            : new C.NearFarScalar(450, 1, 4800, 0.5),
        pixelSize: picked ? 16 : g.key === v.key ? 10 : 7,
        outlineColor: color(picked ? "#74ffff" : "#ffffff"),
        outlineWidth: picked ? 4 : 1,
        disableDepthTestDistance: Infinity,
      });
      if (picked)
        labels.add({
          position,
          text: point.z + " ft below land",
          font: "14px sans-serif",
          horizontalOrigin: C.HorizontalOrigin.LEFT,
          pixelOffset: new C.Cartesian2(16, 0),
          showBackground: true,
          disableDepthTestDistance: Infinity,
        });
    }
    for (const [g, h] of deepest) {
      const top = xyz(g.xy, 0);
      line(
        [top, xyz(g.xy, h)],
        g.key === v.key ? "#8ff5ed" : "#507486",
        g.key === v.key ? 3 : 1,
      );
      if (g.key !== v.key) continue;
      const west = [g.xy[0] - 0.00018, g.xy[1]];
      for (
        let ft = 0;
        ft <= Math.ceil(-h / (0.3048 * v.scale * 25)) * 25;
        ft += 25
      ) {
        const z = -ft * 0.3048 * v.scale;
        line([xyz(west, z), xyz(g.xy, z)], "#497481", 1);
        labels.add({
          position: xyz(west, z),
          text: ft ? ft + " ft" : "Land",
          font: "12px sans-serif",
          horizontalOrigin: C.HorizontalOrigin.RIGHT,
          pixelOffset: new C.Cartesian2(-4, 0),
          disableDepthTestDistance: Infinity,
        });
      }
    }
  }
  let drag;
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  canvas.oncontextmenu = (e) => e.preventDefault();
  function shift(dx, dy, distance) {
    const center = xyz(state.xy, height);
    const moved = shiftPivot(C, scene, center, distance, dx, dy, pitch >= 18);
    const c = C.Cartographic.fromCartesian(moved);
    if (pitch < 18) height = c.height;
    return [C.Math.toDegrees(c.longitude), C.Math.toDegrees(c.latitude)];
  }
  function manual(patch) {
    framing = null;
    state = { ...state, ...patch };
    camera();
    change(patch);
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      orbit: e.button !== 0 || e.shiftKey,
      moved: false,
    };
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.orbit) {
      angle -= dx * 0.35;
      pitch = Math.max(3, Math.min(88, pitch + dy * 0.25));
      framing = null;
      camera();
    } else manual({ xy: shift(-dx, dy, range()) });
  };
  canvas.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const start = drag;
    drag = null;
    canvas.style.cursor = "grab";
    if (start.moved || start.orbit) return;
    const hit = scene.pick(new C.Cartesian2(e.offsetX, e.offsetY))?.id;
    if (hit?.group) select(hit.group, hit.rows[0]);
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    canvas.style.cursor = "grab";
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    const zoom = Math.max(
      7,
      Math.min(20, state.zoom - Math.sign(e.deltaY) * 0.4),
    );
    const xy = shift(
      e.offsetX - canvas.clientWidth / 2,
      canvas.clientHeight / 2 - e.offsetY,
      range() * (1 - 2 ** (state.zoom - zoom)),
    );
    manual({ zoom, xy });
  };
  const resize = new ResizeObserver(() => {
    widget.resize();
    if (framing) preset(framing, false);
    else camera();
  });
  resize.observe(host);
  return {
    preset,
    update(v) {
      const old = state;
      if (
        !old ||
        v.points !== old.points ||
        v.scale !== old.scale ||
        v.key !== old.key ||
        v.mode !== old.mode ||
        v.sample !== old.sample
      )
        draw(v);
      state = v;
      if (
        !old ||
        v.shot !== old.shot ||
        v.points !== old.points ||
        v.scale !== old.scale
      ) {
        const kind =
          old && v.scale !== old.scale
            ? (framing ?? (v.key ? "Focus" : "Reset"))
            : (v.shot?.kind ?? (v.key ? "Focus" : "Reset"));
        if (v.points.length && kind !== "Keep") {
          preset(
            kind === "Focus" && !v.points.some((p) => p.group.key === v.key)
              ? "Overview"
              : kind,
            !!old,
          );
          return;
        }
      }
      if (!old || v.xy !== old.xy || v.zoom !== old.zoom) {
        if (
          old &&
          (v.zoom !== old.zoom || v.xy.some((n, i) => n !== old.xy[i]))
        )
          framing = null;
        camera();
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      release();
      resize.disconnect();
      widget.destroy();
    },
  };
}
