import assert from "node:assert/strict";
import {
  initial,
  dimensions,
  planes,
  footprint,
  inArea,
  contains,
} from "./cutGeometry.ts";
import { Cartesian3, Transforms, Matrix4 } from "cesium";
for (const shape of ["Square", "Rectangle", "Circle"]) {
  for (const width of [25, 100, 300, 500, 1000, 3000]) {
    const o = {
      ...initial,
      shape,
      width,
      height: width === 25 ? 25 : width / 2,
    };
    const [w, h] = dimensions(o);
    assert.ok(inArea(o.xy) && contains(o, o.xy));
    assert.ok(!contains(o, [-70.6, 41.63]));
    const sides = planes(o);
    const corners = footprint(o);
    assert.equal(corners.length, shape === "Circle" ? 32 : 4);
    const frame = Matrix4.inverseTransformation(
      Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(...o.xy)),
      new Matrix4(),
    );
    for (const xy of corners) {
      const { x, y } = Matrix4.multiplyByPoint(
        frame,
        Cartesian3.fromDegrees(...xy),
        new Cartesian3(),
      );
      const distances = sides.map(([a, b, d]) => a * x + b * y - d);
      assert.ok(Math.abs(Math.max(...distances)) < 0.6);
      if (shape === "Circle")
        assert.ok(Math.abs(Math.hypot(x, y) - w / 2) < 0.6);
      else
        assert.ok(
          Math.abs(Math.abs(x) - w / 2) < 0.6 &&
            Math.abs(Math.abs(y) - h / 2) < 0.6,
        );
    }
  }
}
console.log("18 cutaway shapes and sizes checked against Cesium coordinates");
