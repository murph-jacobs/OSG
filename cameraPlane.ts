import type * as Engine from "cesium";

// Translate a screen displacement at the pivot distance into world metres.
// Underground, use the camera plane so vertical pans work even at the horizon.
export function shiftPivot(
  C: typeof Engine,
  scene: Engine.Scene,
  center: Engine.Cartesian3,
  range: number,
  dx: number,
  dy: number,
  ground = false,
) {
  const V = C.Cartesian3,
    cam = scene.camera;
  const units =
    (2 *
      range *
      Math.tan((cam.frustum as Engine.PerspectiveFrustum).fovy! / 2)) /
    Math.max(1, scene.canvas.clientHeight);
  const up = cam.upWC.clone();
  if (ground) {
    const normal = C.Ellipsoid.WGS84.geodeticSurfaceNormal(center);
    V.cross(normal, cam.rightWC, up);
    V.divideByScalar(up, Math.max(0.25, Math.abs(V.dot(up, cam.upWC))), up);
  }
  const result = V.add(
    center,
    V.multiplyByScalar(cam.rightWC, dx * units, new V()),
    new V(),
  );
  return V.add(result, V.multiplyByScalar(up, dy * units, up), result);
}
