import type * as Engine from "cesium";
export const combined = (name: string) =>
  name === "X-ray" || name === "Cutaway";
export const perspectives = [
  "Surface",
  "Overview",
  "Oblique",
  "Underground",
  "X-ray",
  "Cutaway",
];

// Only clip the terrain. The sample coordinates and layer filters stay intact.
export function windowAt(C: typeof Engine, scene: Engine.Scene, xy?: number[]) {
  const globe = scene.globe;
  if (!xy) {
    if (globe.clippingPlanes) globe.clippingPlanes.enabled = false;
  } else {
    const frame = C.Transforms.eastNorthUpToFixedFrame(
      C.Cartesian3.fromDegrees(xy[0], xy[1]),
    );
    if (globe.clippingPlanes) {
      globe.clippingPlanes.modelMatrix = frame;
      globe.clippingPlanes.enabled = true;
    } else {
      globe.clippingPlanes = new C.ClippingPlaneCollection({
        modelMatrix: frame,
        unionClippingRegions: false,
        planes: [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].map(([x, y]) => new C.ClippingPlane(new C.Cartesian3(x, y, 0), -150)),
        edgeColor: C.Color.fromCssColorString("#50e1d5"),
        edgeWidth: 2,
      });
    }
  }
  scene.requestRender();
}
