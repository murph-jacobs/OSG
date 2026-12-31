import type * as Engine from "cesium";
import { survey, faces, headLines, type HeadLayer } from "./groundwater";
import { pivot } from "./vertical";

type Cesium = typeof Engine;
export function headPoints(
  C: Cesium,
  offsets: Record<string, number>,
  scale: number,
) {
  return survey.map((w) =>
    C.Cartesian3.fromDegrees(
      w.xy[0],
      w.xy[1],
      pivot + (w.head * 0.3048 + offsets[w.id] - pivot) * scale,
    ),
  );
}

export function drawHeads(
  C: Cesium,
  scene: Engine.Scene,
  offsets: Record<string, number>,
  scale: number,
  layer: HeadLayer,
) {
  const points = headPoints(C, offsets, scale);
  const group = scene.primitives.add(new C.PrimitiveCollection());
  const retained = faces.filter((f) => f.longest <= 500);
  const attributes = new C.GeometryAttributes();
  attributes.position = new C.GeometryAttribute({
    componentDatatype: C.ComponentDatatype.DOUBLE,
    componentsPerAttribute: 3,
    values: new Float64Array(C.Cartesian3.packArray(points)),
  });
  const geometry = new C.Geometry({
    attributes,
    indices: new Uint16Array(retained.flatMap((f) => f.ids)),
    primitiveType: C.PrimitiveType.TRIANGLES,
    boundingSphere: C.BoundingSphere.fromPoints(points),
  });
  const color = C.Color.fromCssColorString("#00c7dd").withAlpha(
    layer.opacity / 100,
  );
  group.add(
    new C.Primitive({
      geometryInstances: new C.GeometryInstance({
        geometry,
        attributes: {
          color: C.ColorGeometryInstanceAttribute.fromColor(color),
        },
      }),
      appearance: new C.PerInstanceColorAppearance({
        flat: true,
        closed: false,
        translucent: true,
      }),
      asynchronous: false,
      allowPicking: false,
    }),
  );

  // Cancel shared edges to outline only the supported footprint.
  const perimeter = new Map<string, number[]>();
  for (const { ids } of retained)
    ids.forEach((a, i) => {
      const b = ids[(i + 1) % 3],
        key = [a, b].sort().join("-");
      if (perimeter.has(key)) perimeter.delete(key);
      else perimeter.set(key, [a, b]);
    });
  const strokes: Engine.GeometryInstance[] = [];
  function line(
    positions: Engine.Cartesian3[],
    width: number,
    tint: Engine.Color,
  ) {
    strokes.push(
      new C.GeometryInstance({
        geometry: new C.PolylineGeometry({
          positions,
          width,
          arcType: C.ArcType.NONE,
          vertexFormat: C.PolylineColorAppearance.VERTEX_FORMAT,
        }),
        attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(tint) },
      }),
    );
  }
  for (const edge of perimeter.values())
    line(
      edge.map((i) => points[i]),
      1.6,
      C.Color.CYAN,
    );
  for (const { segments } of headLines(layer.step))
    for (const segment of segments) {
      const ends = segment.map(({ a, b, t }) =>
        C.Cartesian3.lerp(
          points[survey.indexOf(a)],
          points[survey.indexOf(b)],
          t,
          new C.Cartesian3(),
        ),
      );
      line(ends, 2, C.Color.WHITE);
    }
  group.add(
    new C.Primitive({
      geometryInstances: strokes,
      appearance: new C.PolylineColorAppearance({ translucent: false }),
      asynchronous: false,
      allowPicking: false,
    }),
  );
  if (layer.measurements) {
    const markers = group.add(new C.PointPrimitiveCollection());
    points.forEach((position) =>
      markers.add({
        position,
        pixelSize: 7,
        color: C.Color.fromCssColorString("#004b60"),
        outlineWidth: 2,
        outlineColor: C.Color.WHITE,
      }),
    );
  }
  scene.requestRender();
  return () => {
    if (!scene.isDestroyed()) {
      scene.primitives.remove(group);
      scene.requestRender();
    }
  };
}
