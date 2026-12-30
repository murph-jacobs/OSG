import wells from "./heroWells.json";
// Orthographic projection of the same volume for browsers without WebGL.
export async function canvasView(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const photo = new Image();
  photo.src = new URL("lp/surface.webp", document.baseURI).href;
  try {
    await photo.decode();
  } catch {
    /* Use the grid if imagery is offline. */
  }
  function draw(angle) {
    const s = canvas.width / 2.98,
      c = Math.cos(angle),
      r = Math.sin(angle);
    const point = (x, z, d = 0) => [
      c * x + r * z,
      0.324 * (c * z - r * x) + 0.946 * (d - 0.74),
    ];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height / 2);
    const line = (a, b, color, width) => {
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let i = 0; i < 4; i++) {
      const a = corners[i],
        b = corners[(i + 1) % 4];
      const A = point(...a),
        B = point(...b),
        C = point(...b, 1.48),
        D = point(...a, 1.48);
      ctx.beginPath();
      ctx.moveTo(...A);
      for (const p of [B, C, D]) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fillStyle = "#10465c66";
      ctx.fill();
      ctx.strokeStyle = "#71cecfaa";
      ctx.lineWidth = 0.004;
      ctx.stroke();
      for (let j = 1; j < 12; j++) {
        const mix = (a, b) => a.map((v, k) => v + ((b[k] - v) * j) / 12);
        line(mix(A, D), mix(B, C), "#75e7ea22", 0.003);
        line(mix(A, B), mix(D, C), "#75e7ea22", 0.003);
      }
    }
    ctx.save();
    ctx.transform(c, -0.324 * r, r, 0.324 * c, 0, -0.74 * 0.946);
    if (photo.naturalWidth) ctx.drawImage(photo, -1, -1, 2, 2);
    else {
      ctx.fillStyle = "#146060";
      ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.strokeStyle = "#93eddb";
    ctx.lineWidth = 0.009;
    ctx.strokeRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.lineCap = "round";
    for (const [x, z, rows] of wells) {
      const head = point(x, z),
        at = (d) => point(x, z, 0.48 + d / 240);
      line(
        head,
        at(Math.max(...rows.map((row) => row[1]))),
        "#85dfdf99",
        0.005,
      );
      for (const [lo, hi, v] of rows) {
        const color =
          v < 0
            ? "#7794a4"
            : v <= 50
              ? "#32d6cc"
              : v <= 100
                ? "#9ddb62"
                : v <= 250
                  ? "#ffda47"
                  : v <= 500
                    ? "#ff913c"
                    : "#fa5262";
        const mid = (lo + hi) / 2,
          half = Math.max(2, (hi - lo) / 2);
        line(at(mid - half), at(mid + half), color + "30", 0.042);
        line(at(mid - half), at(mid + half), color, 0.02);
      }
      for (const [radius, color] of [
        [0.025, "#053344"],
        [0.02, "#d9ffff"],
        [0.015, "#0ed6bc"],
      ]) {
        ctx.beginPath();
        ctx.arc(...head, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
  }
  return {
    resize(w, h) {
      canvas.width = w;
      canvas.height = h;
    },
    draw,
    dispose() {},
  };
}
