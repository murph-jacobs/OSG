import { planes, type Opening } from "./cutGeometry";
import type * as Engine from "cesium";
export const combined = (name: string) =>
  name === "X-ray" || name === "Cutaway";
// Degrees below horizontal and clockwise from north at the camera target.
export const overviewPitch = 84;
export const obliquePitch = 28;
export const obliqueHeading = 32;

export const perspectives = [
  "Surface",
  "Overview",
  "Oblique",
  "Underground",
  "X-ray",
  "Cutaway",
];

// Only clip the terrain. The sample coordinates and layer filters stay intact.
export function windowAt(
  C: typeof Engine,
  scene: Engine.Scene,
  opening?: Opening,
) {
  const globe = scene.globe;
  if (!opening) {
    if (globe.clippingPlanes) globe.clippingPlanes.enabled = false;
  } else {
    const { xy } = opening;
    const frame = C.Transforms.eastNorthUpToFixedFrame(
      C.Cartesian3.fromDegrees(xy[0], xy[1]),
    );
    globe.clippingPlanes = new C.ClippingPlaneCollection({
      modelMatrix: frame,
      unionClippingRegions: false,
      planes: planes(opening).map(
        ([x, y, d]) => new C.ClippingPlane(new C.Cartesian3(x, y, 0), -d),
      ),
      edgeColor: C.Color.fromCssColorString("#50e1d5"),
      edgeWidth: 2,
    });
  }
  scene.requestRender();
}

// Pick the ground under the cursor even when the rendered surface is clipped.
export function groundAt(
  C: typeof Engine,
  scene: Engine.Scene,
  x: number,
  y: number,
) {
  const ray = scene.camera.getPickRay(new C.Cartesian2(x, y));
  if (!ray) return;
  const pt = scene.globe.show ? scene.globe.pick(ray, scene) : undefined;
  const hit = pt ?? scene.camera.pickEllipsoid(new C.Cartesian2(x, y));
  if (!hit) return;
  const c = C.Cartographic.fromCartesian(hit);
  return [C.Math.toDegrees(c.longitude), C.Math.toDegrees(c.latitude)] as [
    number,
    number,
  ];
}
