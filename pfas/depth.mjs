import { HI, hiLabel } from "./hiMap.mjs";
import { reading, labLimit } from "./reading.mjs";
import { columns, logRange } from "../geology";
import { groundAt, overviewPitch, obliquePitch, obliqueHeading } from "../twin";
import { contains, dimensions } from "../cutGeometry";
import { annotate } from "../wellLabels";
import { sampleHeight } from "../vertical";
import { windowAt } from "../twin";
import { displayHeight } from "../vertical";
import { lidar, elevation } from "../Land";
import { fadeSurface } from "../surfaceFade";
import { shiftPivot } from "../cameraPlane";
import { bindGlobe } from "../liveBasemap";
import { classify, category, colors } from "./model.mjs";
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
  const flat = scene.terrainProvider;
  const release = bindGlobe(C, scene, true);
  scene.backgroundColor = C.Color.fromCssColorString("#112f40");
  if (scene.sun) scene.sun.show = false;
  if (scene.moon) scene.moon.show = false;
  scene.screenSpaceCameraController.enableInputs = false;
  const add = (p) => scene.primitives.add(p);
  const dots = add(new C.PointPrimitiveCollection());
  const stems = add(new C.PolylineCollection());
  let clearNotes;
  const color = (x) => C.Color.fromCssColorString(x);
  const xyz = (xy, z) => C.Cartesian3.fromDegrees(xy[0], xy[1], z);
  let releaseColumns;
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
  const range = () =>
    Math.max(state.terrain ? 350 : 0, (width() * 58500) / 2 ** state.zoom);
  function surface(xy) {
    return -28.4 + ((elevation(...xy, true) ?? -28.4) + 28.4) * state.stretch;
  }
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
    const to = {
      center: xyz(state.xy, state.terrain ? surface(state.xy) : height),
      span: range(),
      angle,
      pitch,
    };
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
  function cutCenter(v) {
    const groups = v.points.map((p) => p.group);
    const dist = (g) => Math.hypot(g.xy[0] + 70.512, g.xy[1] - 41.639);
    return (
      groups.find((g) => g.key === v.key) ??
      groups.sort((a, b) => dist(a) - dist(b))[0]
    );
  }
  function preset(kind, smooth = true) {
    if (state?.terrain) {
      angle = 0;
      pitch = kind === "Overview" ? 71 : 36;
      const xy =
        kind === "Overview"
          ? [-70.56, 41.635]
          : kind === "Focus"
            ? (state.groups.find((g) => g.key === state.key)?.xy ?? state.xy)
            : [-70.512, 41.639];
      const zoom =
        kind === "Overview"
          ? Math.log2(
              (width() * 58500) /
                ((18500 * width()) /
                  Math.max(100, Math.min(host.clientHeight, host.clientWidth))),
            )
          : kind === "Focus"
            ? 15
            : 14;
      framing = kind;
      state = { ...state, xy, zoom };
      camera(smooth);
      change({ xy, zoom });
      return;
    }
    if (state?.twin === "Cutaway") {
      const o = state.cut.opening,
        xy = o.xy;
      const span = Math.max(
        230,
        (Math.max(...dimensions(o)) * logRange(o, state.borings) * width()) /
          Math.max(100, Math.min(host.clientWidth, host.clientHeight)),
        85 * state.scale,
      );
      const zoom = Math.max(
        7,
        Math.min(20, Math.log2((width() * 58500) / span)),
      );
      pitch = 54;
      height = displayHeight(elevation(...xy, true) ?? -28.4, state.scale);
      framing = "Cutaway";
      state = { ...state, xy, zoom };
      camera(smooth);
      change({ xy, zoom });
      return;
    }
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
    if (state.twin === "X-ray" && !wells.some((g) => g.key === state.key)) {
      const center = xyz(cutCenter(state).xy, 0);
      subset = wells.filter((g) => V.distance(center, xyz(g.xy, 0)) < 410);
    }

    const included = new Set(subset);
    const points = state.points.filter((p) => included.has(p.group));
    const upper = state.aligned
      ? Math.max(...points.map((p) => displayHeight(p.ref.ground, state.scale)))
      : 0;
    const lower = state.aligned
      ? Math.min(
          ...points.map((p) => displayHeight(p.ref.ellipsoid, state.scale)),
        )
      : -Math.max(...points.map((p) => p.z)) * 0.3048 * state.scale;
    const deepest = upper - lower;
    // Home includes mapped sites without depths in the frame, never in
    // the depth calculation. Keep neighborhood context for a single well.
    const recovery = kind === "Overview" && state.shot?.home;
    const frameGroups = recovery ? state.groups : subset;
    const xs = frameGroups.map((g) => g.xy[0]),
      ys = frameGroups.map((g) => g.xy[1]);
    const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
    const xy = [mid(xs), mid(ys)];
    const radius = Math.max(
      ...frameGroups.map((g) => V.distance(xyz(xy, 0), xyz(g.xy, 0))),
    );
    const angled = !state.twin && (kind === "Oblique" || kind === "Reset");
    angle = angled ? obliqueHeading : 0;
    pitch = state.twin
      ? state.twin === "Cutaway"
        ? 53
        : 33
      : kind === "Overview"
        ? overviewPitch
        : kind === "Focus" || kind === "Underground"
          ? 7
          : obliquePitch;
    height = (upper + lower) / 2;
    const aspect = width() / Math.max(100, host.clientHeight);
    const side = width() / Math.max(100, host.clientWidth);
    const tilt = C.Math.toRadians(pitch);
    const span =
      Math.max(
        state.twin ? (state.twin === "Cutaway" ? 650 : 520) * side : 110,
        recovery ? 1200 : 0,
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
  let ruler, cancelFade;
  const ticks = document.createElement("div");
  ticks.className = "pfDepthTicks";
  ticks.setAttribute("aria-hidden", "true");
  host.append(ticks);
  // Project each physical depth independently so perspective and exaggeration
  // never change the numbers. Thin the guides as screen space gets tight.
  const removeRulerListener = scene.postRender.addEventListener(() => {
    if (!ruler) return;
    const { xy, max, unit, scale } = ruler;
    const project = (d) =>
      scene.cartesianToCanvasCoordinates(
        xyz(xy, ruler.origin - d * unit * scale),
      );
    const top = project(0),
      bottom = project(max);
    let count = 0;
    if (top && bottom && bottom.y - top.y > 36) {
      const minStep = max * Math.max(1 / 10, 34 / (bottom.y - top.y));
      const power = 10 ** Math.floor(Math.log10(minStep));
      const step = power * [1, 2, 2.5, 5, 10].find((n) => n * power >= minStep);
      let last = -Infinity;
      for (let i = 0; i <= Math.min(12, 1 + Math.ceil(max / step)); i++) {
        const land = ruler.land / unit;
        const d =
          state.aligned && i > 0
            ? land - (Math.ceil(land / step) - i) * step
            : i * step;
        if (d > max + 0.001) break;
        const pos = project(d);
        if (
          !pos ||
          pos.y - last < 26 ||
          pos.y < 12 ||
          pos.y > canvas.clientHeight - 14 ||
          pos.x < 85 ||
          pos.x > canvas.clientWidth
        )
          continue;
        last = pos.y;
        const tick =
          ticks.children[count++] ??
          ticks.appendChild(document.createElement("span"));
        const title = state.aligned
          ? (i === 0 ? "Land · " : "") +
            +(land - d).toFixed(i === 0 ? 1 : 3) +
            " " +
            state.units
          : i === 0
            ? "Land · 0 " + state.units
            : +d.toFixed(3) + " " + state.units;
        if (tick.textContent !== title) tick.textContent = title;
        tick.style.left = pos.x - 41 + "px";
        tick.style.top = pos.y + "px";
      }
    }
    while (ticks.children.length > count) ticks.lastChild.remove();
  });
  function draw(v) {
    ticks.replaceChildren();
    ruler = null;
    const well = v.groups.find((g) => g.key === v.key);
    const unobstructed =
      v.twin !== "Cutaway" ||
      v.surface < 100 ||
      !well ||
      contains(v.cut.opening, well.xy);
    const dim =
      unobstructed && v.contrast && v.points.some((p) => p.group.key === v.key);
    const unit = v.units === "ft" ? 0.3048 : 1;
    dots.removeAll();
    stems.removeAll();
    clearNotes?.();
    const notes = [];
    const attach = () => {
      clearNotes = annotate(
        C,
        scene,
        host,
        v.labelMode,
        notes,
        (hit) => hit?.rows?.[0]?.name || hit?.rows?.[0]?.id,
      );
    };

    if (!v.visible) return;
    if (v.terrain) {
      for (const group of v.groups) {
        const h = elevation(...group.xy, true);
        if (h === undefined) continue;
        const position = xyz(group.xy, -28.4 + (h + 28.4) * v.stretch + 2);
        const row = group.key === v.key ? v.sample : group.rows[0];
        notes.push({
          position,
          key: group.key,
          name: row.name || row.id,
          lines: group.key === v.key ? ["Surface location"] : undefined,
        });
        dots.add({
          position,
          id: { group, rows: group.rows },
          pixelSize: group.key === v.key ? 14 : 8,
          color: color(v.mode === HI ? colors[category(group, HI)] : group.key === v.key ? "#ffdd53" : "#ffffff"),
          outlineColor: color(v.mode === HI ? (group.key === v.key ? "#74ffff" : "#ffffff") : "#07394a"),
          outlineWidth: 2,
          disableDepthTestDistance: Infinity,
        });
      }
      attach();
      scene.requestRender();
      return;
    }
    const deepest = new Map();
    for (const point of v.points) {
      const g = point.group;
      const h = v.aligned
        ? displayHeight(point.ref.ellipsoid, v.scale)
        : -point.z * 0.3048 * v.scale;
      const origin = v.aligned ? displayHeight(point.ref.ground, v.scale) : 0;
      const stem = deepest.get(g) ?? { h, origin, land: point.ref?.land ?? 0 };
      stem.h = Math.min(h, stem.h);
      if (
        !stem.selected &&
        (origin > stem.origin || point.rows.includes(v.sample))
      ) {
        stem.origin = origin;
        stem.land = point.ref?.land ?? 0;
        stem.selected = point.rows.includes(v.sample);
      }
      deepest.set(g, stem);
      const picked =
        unobstructed && g.key === v.key && point.rows.includes(v.sample);
      const position = xyz(g.xy, h);
      dots.add({
        position,
        id: point,
        color: color(colors[category(point, v.mode)]).withAlpha(
          dim && g.key !== v.key ? 0.38 : 1,
        ),
        scaleByDistance:
          picked || g.key === v.key
            ? undefined
            : new C.NearFarScalar(450, 1, 4800, 0.5),
        pixelSize: picked ? 16 : g.key === v.key ? 10 : 7,
        outlineColor: color(picked ? "#74ffff" : "#ffffff").withAlpha(
          dim && g.key !== v.key ? 0.34 : 1,
        ),
        outlineWidth: picked ? 4 : 1,
        disableDepthTestDistance: v.twin ? 0 : Infinity,
      });
      if (picked || v.labelMode === "Nearby wells") {
        const sample = picked ? v.sample : point.rows[0];
        let lines;
        if (picked) {
          const ref = point.ref ?? sampleHeight(sample, g.xy);
          const info = classify([sample], v.compound, v.rule);
          const tuple = v.compound && sample.results[v.compound];
          const n = info.above.length;
          const status = v.mode === HI ? "HI · " + hiLabel(sample) : n
            ? n + " compound" + (n === 1 ? "" : "s") + " above screening level"
            : info.status === "At or below"
              ? "At or below screening level"
              : info.status;
          lines = [
            sample.date.replace(/^(....)(..)(..)$/, "$1-$2-$3"),
            ...(ref
              ? [
                  (ref.estimated
                    ? "Est. "
                    : ref.source.endsWith("depth")
                      ? "Calc. "
                      : "") +
                    "Elevation · " +
                    (ref.top / unit).toFixed(2) +
                    " " +
                    v.units,
                ]
              : []),
            "Depth · " +
              ((+sample.depth * 0.3048) / unit).toFixed(2) +
              " " +
              v.units +
              " below land",
            ...(tuple ? [v.compound + " · " + reading(tuple) + " ng/L", labLimit(tuple)] : []),
            status,
            ...(v.mode !== HI && n && info.unknown.length
              ? [info.unknown.length + " unresolved"]
              : []),
          ];
        }
        notes.push({
          name: sample.name || sample.id,
          key: g.key,
          position,
          lines,
        });
      }
    }
    attach();
    for (const [g, { h, origin, land }] of deepest) {
      const top = xyz(g.xy, origin);
      line(
        [top, xyz(g.xy, h)],
        g.key === v.key ? "#8ff5ed" : "#507486",
        g.key === v.key ? 3 : 1,
      );
      if (unobstructed && g.key === v.key && v.grid && h < origin)
        ruler = {
          xy: g.xy,
          origin,
          land,
          max: (origin - h) / (unit * v.scale),
          unit,
          scale: v.scale,
        };
    }
    scene.requestRender();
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
  let hoverTimer;
  const clearHover=()=>{clearTimeout(hoverTimer);state?.hover?.current?.()};
  canvas.onpointerleave=clearHover;
  canvas.onpointerdown = (e) => {
    clearHover();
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
    if(!drag && state?.hover && e.pointerType!=="touch"){
      clearHover();
      const {offsetX,offsetY,clientX,clientY}=e;
      hoverTimer=setTimeout(()=>{
        const hit=scene.pick(new C.Cartesian2(offsetX,offsetY))?.id;
        if(hit?.group)state.hover?.current?.({clientX,clientY},hit.rows[0],hit.rows.length);
      },120);
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.orbit) {
      angle -= dx * 0.35;
      pitch = Math.max(state.terrain ? 20 : 3, Math.min(88, pitch + dy * 0.25));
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
    if (hit?.inspectBoring) hit.inspectBoring();
    else if (hit?.group) select(hit.group, hit.rows[0]);
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    canvas.style.cursor = "grab";
  };
  canvas.onwheel = (e) => {
    clearHover();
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
    capture() {
      return state && { angle, pitch, height };
    },
    navigate(turn, factor, tilt = 0, north = false) {
      if (!state) return;
      angle = north ? 0 : angle + C.Math.toDegrees(turn);
      if (tilt)
        pitch = Math.max(
          state.terrain ? 20 : 3,
          Math.min(88, pitch - C.Math.toDegrees(tilt)),
        );
      if (factor === 1) {
        framing = null;
        camera();
        return;
      }
      manual({
        zoom: Math.max(7, Math.min(20, state.zoom - Math.log2(factor))),
      });
    },
    update(v) {
      const old = state;
      v.cut.read.current = (x, y) =>
        x === undefined ? state?.xy : groundAt(C, scene, x, y);
      const switched = old ? old.terrain !== v.terrain : v.terrain;
      const terrainChanged = !!old?.relief !== v.relief;
      if (terrainChanged) {
        scene.terrainProvider = v.relief ? lidar(C) : flat;
        scene.verticalExaggerationRelativeHeight = -28.4;
      }
      const twinChanged = old?.twin !== v.twin || terrainChanged;
      scene.globe.depthTestAgainstTerrain = !!v.twin;
      if (twinChanged)
        scene.globe.maximumScreenSpaceError = v.twin ? 4 : v.relief ? 1.6 : 2;
      if (twinChanged || old?.cut.opening !== v.cut.opening)
        windowAt(
          C,
          scene,
          v.relief && v.twin === "Cutaway" ? v.cut.opening : undefined,
        );
      if (
        twinChanged ||
        old?.borings !== v.borings ||
        old?.scale !== v.scale ||
        old?.cut.opening !== v.cut.opening
      ) {
        releaseColumns?.();
        releaseColumns =
          v.borings && v.relief && v.twin === "Cutaway"
            ? columns(C, scene, v.cut.opening, v.scale, elevation, v.cut.guide)
            : undefined;
      }
      scene.verticalExaggeration = v.terrain
        ? v.stretch
        : v.relief && v.twin
          ? v.scale
          : 1;
      if (
        !old ||
        switched ||
        twinChanged ||
        v.aligned !== old.aligned ||
        v.overlay !== old.overlay ||
        old.landOpacity !== v.landOpacity ||
        old.surface !== v.surface ||
        old.hasPhoto !== v.hasPhoto
      ) {
        cancelFade?.();
        cancelFade = fadeSurface(
          scene,
          v.terrain
            ? v.landOpacity
            : v.twin
              ? v.relief
                ? v.surface
                : 0
              : v.aligned
                ? 0
                : v.hasPhoto || v.overlay
                  ? v.surface
                  : 0,
          !old,
        );
        scene.backgroundColor = color(
          (v.aligned && !v.terrain) || !v.hasPhoto || v.surface === 0
            ? "#092436"
            : "#112f40",
        );
      }
      if (
        !old ||
        v.labelMode !== old.labelMode ||
        (v.twin === "Cutaway" &&
          (v.cut.opening !== old.cut.opening || v.surface !== old.surface)) ||
        v.visible !== old.visible ||
        v.points !== old.points ||
        v.scale !== old.scale ||
        v.key !== old.key ||
        v.mode !== old.mode ||
        switched ||
        twinChanged ||
        old.stretch !== v.stretch ||
        v.grid !== old.grid ||
        v.units !== old.units ||
        v.contrast !== old.contrast ||
        v.sample !== old.sample
      )
        draw(v);
      state = v;
      // Restore after drawing. Presets otherwise re-fit to the filtered points.
      const saved = v.pendingPose?.current;
      if (saved) {
        if (v.pending) return;
        v.pendingPose.current = null;
        framing = null;
        ({ angle, pitch, height } = saved);
        camera();
        return;
      }
      if (
        !v.terrain &&
        !v.twin &&
        v.shot !== old?.shot &&
        (v.shot?.home ||
          (!v.points.length && ["Overview", "Oblique"].includes(v.shot?.kind)))
      ) {
        scene.camera.cancelFlight();
        if (v.points.length) preset("Overview", false);
        else {
          // A filter may legitimately leave no measured depths.
          framing = null;
          const angled = v.shot.kind === "Oblique";
          height = 0;
          angle = angled ? obliqueHeading : 0;
          pitch = angled ? obliquePitch : overviewPitch;
          camera();
        }
        return;
      }
      if (v.twin === "Cutaway") {
        if (
          twinChanged ||
          old?.cut.opening !== v.cut.opening ||
          v.scale !== old?.scale ||
          v.shot !== old?.shot
        )
          preset("Cutaway", false);
        else if (v.xy !== old?.xy || v.zoom !== old?.zoom) {
          framing = null;
          camera();
        }
        return;
      }
      if (switched || (twinChanged && v.twin)) {
        preset(
          v.terrain
            ? "Reset"
            : v.shot?.kind === "Keep"
              ? "Reset"
              : (v.shot?.kind ?? (v.key ? "Focus" : "Reset")),
          !!old,
        );
        return;
      }
      if (v.terrain && old.stretch !== v.stretch) {
        camera();
        return;
      }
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
      clearTimeout(hoverTimer);
      cancelAnimationFrame(frame);
      cancelFade?.();
      clearNotes?.();
      removeRulerListener();
      ticks.remove();
      release();
      resize.disconnect();
      widget.destroy();
    },
  };
}
