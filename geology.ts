import { boringIcon } from "./sampleTypes";
import { type Guide, probeDepth, extent, sampleLog } from "./logProbe";
import { pivot } from "./vertical";
import type * as Engine from "cesium";
import { contains, type XY, type Opening } from "./cutGeometry";
// Order matches the 20-step indices in scripts/surface-units.py.
export const units = [
  ["Coarse glacial stratified deposits", "#e7bc62"],
  ["Thin till", "#af94d5"],
  ["End moraine", "#c07493"],
  ["Valley-floor fluvial deposits", "#ff9461"],
  ["Floodplain alluvium", "#ffe29d"],
  ["Swamp deposits", "#55966b"],
  ["Salt marsh & estuarine deposits", "#67bcbc"],
  ["Cranberry bog deposits", "#a1ca66"],
  ["Beach & dune deposits", "#fff1c7"],
  ["Artificial fill", "#9b9faf"],
];
export const material = {
  "Silty sand & gravel": "#d78237",
  "Silty sand": "#0dada0",
  "Fine to coarse sand": "#ffe393",
  Granite: "#9ca7cc",
  "Medium sand": "#efb352",
  "Sand & gravel": "#dc9357",
};
export type Boring = {
  id: string;
  name: string;
  xy: XY;
  depth: number;
  rows: [number, number, keyof typeof material][];
};
export const logs: Boring[] = [
  {
    id: "644243",
    name: "03MW1072",
    xy: [-70.55014962, 41.66034145],
    depth: 290,
    rows: [
      [0, 207, "Silty sand & gravel"],
      [207, 219, "Silty sand"],
      [219, 285, "Fine to coarse sand"],
      [285, 290, "Granite"],
    ],
  },
  {
    id: "644306",
    name: "03MW1073",
    xy: [-70.54424962, 41.65846145],
    depth: 284,
    rows: [
      [0, 208, "Medium sand"],
      [208, 218, "Silty sand"],
      [218, 248, "Medium sand"],
      [248, 278, "Silty sand"],
    ],
  },
  {
    id: "272556",
    name: "WCR 272556",
    xy: [-70.54270567, 41.64257648],
    depth: 157,
    rows: [[0, 158, "Sand & gravel"]],
  },
];
export const pair: Opening = {
  xy: [-70.54719962, 41.65940145],
  width: 800,
  height: 600,
  shape: "Rectangle",
};
export function columns(
  C: typeof Engine,
  scene: Engine.Scene,
  opening: Opening,
  scale: number,
  ground: (x: number, y: number, ellipsoid: boolean) => number | undefined,
  guide: Guide,
) {
  const group = new C.PrimitiveCollection();
  const labels = group.add(new C.LabelCollection({ scene }));
  const meshes: Engine.GeometryInstance[] = [];
  const markers = group.add(new C.PointPrimitiveCollection());
  const collars = group.add(new C.BillboardCollection({ scene }));
  const updates: (() => void)[] = [];
  const visible = logs.filter((l) => contains(opening, l.xy));
  const limit = Math.max(0, ...visible.map(extent));
  for (const log of visible) {
    const top = ground(...log.xy, true);
    if (top === undefined) continue;

    const at = (d: number) =>
      C.Cartesian3.fromDegrees(
        ...log.xy,
        pivot + (top - pivot - d * 0.3048) * scale,
      );
    const land = ground(...log.xy, false);
    if (land === undefined) continue;
    collars.add({
      position: at(0),
      image: boringIcon(),
      width: 20,
      height: 20,
      disableDepthTestDistance: Infinity,
    });
    const marker = markers.add({
      position: at(0),
      color: C.Color.fromCssColorString("#00d6c6"),
      outlineColor: C.Color.WHITE,
      outlineWidth: 2,
      pixelSize: 11,
      disableDepthTestDistance: Infinity,
    });
    updates.push(() => {
      const p = guide.read(),
        d = probeDepth(p, land, limit);
      marker.show = !p.collapsed && !!sampleLog(log, d);
      if (marker.show) marker.position = at(d);
    });
    labels.add({
      position: at(0),
      text: log.name,
      font: "bold 15px sans-serif",
      horizontalOrigin: C.HorizontalOrigin.CENTER,
      verticalOrigin: C.VerticalOrigin.BOTTOM,
      pixelOffset: new C.Cartesian2(0, -10),
      showBackground: true,
      backgroundColor: C.Color.fromCssColorString("#12374a"),
      disableDepthTestDistance: Infinity,
    });
    for (const [a, b, m] of log.rows) {
      const radius = log.id === "272556" ? 3 : 16;
      meshes.push(
        new C.GeometryInstance({
          id: {
            inspectBoring: () =>
              guide.update({
                depth: (a + b) / 2,
                selected: log.id,
                collapsed: false,
              }),
          },
          modelMatrix: C.Transforms.eastNorthUpToFixedFrame(at((a + b) / 2)),
          geometry: new C.CylinderGeometry({
            length: (b - a) * 0.3048 * scale,
            topRadius: radius,
            bottomRadius: radius,
            slices: 32,
            vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT,
          }),
          attributes: {
            color: C.ColorGeometryInstanceAttribute.fromColor(
              C.Color.fromCssColorString(material[m]),
            ),
          },
        }),
      );
    }
  }
  if (meshes.length)
    group.add(
      new C.Primitive({
        geometryInstances: meshes,
        appearance: new C.PerInstanceColorAppearance({
          closed: true,
          translucent: false,
        }),
        allowPicking: true,
        asynchronous: false,
      }),
    );
  scene.primitives.add(group);
  scene.canvas.dataset.boringIntervals = String(meshes.length);
  const refresh = () => {
    updates.forEach((fn) => fn());
    scene.requestRender();
  };
  const off = guide.listen(refresh);
  refresh();
  return () => {
    off();
    delete scene.canvas.dataset.boringIntervals;
    if (!scene.isDestroyed()) {
      scene.primitives.remove(group);
      scene.requestRender();
    }
  };
}

// Tighten the initial frame for the comparison preset only.
export function logRange(o: Opening, enabled: boolean) {
  return enabled &&
    o.xy[0] === pair.xy[0] &&
    o.xy[1] === pair.xy[1] &&
    o.shape === pair.shape &&
    o.width === pair.width &&
    o.height === pair.height
    ? 1.35
    : 2.1;
}
