import type { Cartesian3, Scene } from "cesium";
import { projectTarget } from "./FlightTarget";

export type HaloPoint = {
  world: Cartesian3;
  color: string;
  strength: number | null;
};

// Screen-space emphasis only. No world radius, interpolated values or pick IDs.
export function paintHalos(
  canvas: HTMLCanvasElement,
  scene: Scene,
  points: HaloPoint[],
) {
  const w = scene.canvas.clientWidth,
    h = scene.canvas.clientHeight;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  const eye = scene.camera.positionWC;
  const cores = new Path2D();
  for (const { world, color, strength } of points) {
    const { x, y, clipped } = projectTarget(scene, world, "");
    if (clipped || x == null || y == null || x < 0 || x > w || y < 0 || y > h)
      continue;
    // Match the point primitive's distance scaling, including the white rim.
    const d2 =
      (world.x - eye.x) ** 2 + (world.y - eye.y) ** 2 + (world.z - eye.z) ** 2;
    const t = Math.max(0, Math.min(1, (d2 - 25) / (320 ** 2 - 25))) ** 0.2;
    const size = 1.6 + (0.38 - 1.6) * t;
    const core = 8 * size;
    cores.moveTo(x + core, y);
    cores.arc(x, y, core, 0, 2 * Math.PI);
    if (strength === null) continue;
    const radius = size * (23 + 30 * strength);
    const glow = ctx.createRadialGradient(x, y, core, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(0.42, color + "58");
    glow.addColorStop(1, color + "00");
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.35 + 0.55 * strength;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  // Cut out every marker, including nondetects next to elevated samples.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.fill(cores);
  ctx.globalCompositeOperation = "source-over";
}
