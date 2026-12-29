import type { Scene } from "cesium";

// Imagery opacity stays independent of the land surface and camera.
export function fadeSurface(scene: Scene, percent: number, initial = false) {
  const globe = scene.globe,
    t = globe.translucency;
  const from = globe.show ? t.frontFaceAlpha : 0,
    to = percent / 100;
  const start = performance.now();
  const instant =
    initial ||
    Math.abs(from - to) < 0.08 ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  function step(now: number) {
    const u = instant ? 1 : Math.min(1, Math.max(0, (now - start) / 360));
    const a = u === 1 ? to : from + (to - from) * u * u * (3 - 2 * u);
    globe.show = a > 0;
    t.enabled = a < 1;
    t.frontFaceAlpha = t.backFaceAlpha = Math.max(0, Math.min(1, a));
    scene.requestRender();
    if (u < 1) frame = requestAnimationFrame(step);
  }
  step(start);
  return () => cancelAnimationFrame(frame);
}
