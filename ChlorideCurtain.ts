import type { Scene, Cartesian3 } from "cesium";
import type { Trip } from "./FlightStudio";
import type { Field } from "./ChlorideLayer";
import { resolution, curtainRuns } from "./chloridePresentation";

export function addCurtain(
  C: typeof import("cesium"),
  scene: Scene,
  trip: Trip,
  field: Field,
  pos: (xy: [number, number], h: number) => Cartesian3,
) {
  const canvas = document.createElement("canvas");
  canvas.width = field.canvas.width;
  canvas.height = field.canvas.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(field.canvas, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.scale(resolution, resolution);
  ctx.translate(0.5, 0.5);
  for (const l of field.lines) {
    const path = new Path2D(l.path);
    ctx.strokeStyle = l.level === 500 ? "#ffffff" : "#102334";
    ctx.lineWidth = 0.38;
    ctx.stroke(path);
  }
  const coords: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (const { i, first, end } of curtainRuns(field.grid)) {
    const v = coords.length / 3;
    for (const [col, row] of [
      [i, first],
      [i, end],
      [i + 1, end],
      [i + 1, first],
    ]) {
      const p = pos(trip.at(Math.max(0, 2 * col - 1)), 14.75 - row * 0.5);
      coords.push(p.x, p.y, p.z);
      uv.push(col / 400, 1 - row / 82);
    }
    indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const attributes = new C.GeometryAttributes();
  attributes.position = new C.GeometryAttribute({
    componentDatatype: C.ComponentDatatype.DOUBLE,
    componentsPerAttribute: 3,
    values: new Float64Array(coords),
  });
  attributes.st = new C.GeometryAttribute({
    componentDatatype: C.ComponentDatatype.FLOAT,
    componentsPerAttribute: 2,
    values: new Float32Array(uv),
  });
  const geometry = new C.Geometry({
    attributes,
    indices: new Uint32Array(indices),
    primitiveType: C.PrimitiveType.TRIANGLES,
    boundingSphere: C.BoundingSphere.fromVertices(coords),
  });
  C.GeometryPipeline.computeNormal(geometry);
  const material = C.Material.fromType("Image", {
    image: canvas,
    color: new C.Color(1, 1, 1, 0.65),
  });
  const primitive = new C.Primitive({
    geometryInstances: new C.GeometryInstance({ geometry }),
    appearance: new C.MaterialAppearance({
      material,
      flat: true,
      faceForward: true,
      closed: false,
      translucent: true,
    }),
    asynchronous: false,
    allowPicking: false,
  });
  scene.primitives.add(primitive);
  return { primitive, material };
}
