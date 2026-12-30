import * as T from "three";
import wells from "./heroWells.json";

function build(texture) {
  const scene = new T.Scene();
  const height = 1.48;
  const top = height / 2;
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = top;
  surface.renderOrder = 2;
  scene.add(surface);
  const box = new T.BoxGeometry(2, height, 2);
  const glass = new T.Mesh(
    box,
    new T.MeshBasicMaterial({
      color: 0x12455b,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  glass.material.side = T.FrontSide;
  // Leave the aerial photo clear of the tint on the four walls.
  glass.geometry.clearGroups();
  for (const i of [0, 1, 4, 5]) glass.geometry.addGroup(i * 6, 6, 0);
  glass.material = [glass.material];
  scene.add(glass);
  const edge = new T.LineSegments(
    new T.EdgesGeometry(box),
    new T.LineBasicMaterial({
      color: 0x77e4df,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
    }),
  );
  edge.renderOrder = 1;
  scene.add(edge);
  const grid = [];
  for (const side of [-1, 1]) {
    for (let i = 1; i < 12; i++) {
      const y = top - (height * i) / 12;
      const u = i / 6 - 1;
      grid.push(
        -1,
        y,
        side,
        1,
        y,
        side,
        side,
        y,
        -1,
        side,
        y,
        1,
        u,
        top,
        side,
        u,
        -top,
        side,
        side,
        top,
        u,
        side,
        -top,
        u,
      );
    }
  }
  const gridLines = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(grid, 3),
    ),
    new T.LineBasicMaterial({
      color: 0x5bcfe1,
      transparent: true,
      opacity: 0.105,
      depthWrite: false,
    }),
  );
  // Draw the grid before the photo so the top stays legible.
  gridLines.renderOrder = -2;
  scene.add(gridLines);
  const clearance = 0.48,
    depthScale = (height - clearance) / 240;
  const rods = [],
    samples = [],
    markers = [];
  // Local x,z coordinates are normalized to the aerial crop. Vertical scale
  // uses an exploded view with clearance between imagery and the depth scale. Each short screen has a minimum visible symbol height.
  for (const [x, z, intervals] of wells) {
    const bottom =
      clearance + Math.max(...intervals.map((r) => r[1])) * depthScale;
    rods.push([x, top - bottom / 2, z, 0.0026, bottom, 0x77e1e2]);
    markers.push(
      [x, top + 0.013, z, 0.024, 0.024, 0x063747],
      [x, top + 0.021, z, 0.02, 0.02, 0xbffff6],
      [x, top + 0.028, z, 0.015, 0.015, 0x06cdb8],
    );
    for (const [lo, hi, value] of intervals) {
      const color =
        value < 0
          ? 0x7794a4
          : value <= 50
            ? 0x32d6cc
            : value <= 100
              ? 0x9ddb62
              : value <= 250
                ? 0xffda47
                : value <= 500
                  ? 0xff913c
                  : 0xfa5262;
      samples.push([
        x,
        top - clearance - ((lo + hi) * depthScale) / 2,
        z,
        0.011,
        Math.max(0.035, (hi - lo) * depthScale),
        color,
      ]);
    }
  }
  function batch(data, geometry, opacity, order, scale = 1) {
    const material = new T.MeshBasicMaterial({
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new T.InstancedMesh(geometry, material, data.length);
    data.forEach(([x, y, z, r, h, c], i) => {
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeScale(r * scale, h * scale, r * scale)
          .setPosition(x, y, z),
      );
      mesh.setColorAt(i, new T.Color(c));
    });
    mesh.renderOrder = order;
    scene.add(mesh);
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12);
  batch(rods, cylinder, 0.62, 3);
  batch(samples, cylinder, 0.12, 4, 1.95);
  batch(samples, cylinder, 1, 5);
  batch(markers, new T.SphereGeometry(1, 18, 12), 1, 6);
  return scene;
}

export async function webgl(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const texture = await new T.TextureLoader().loadAsync(
    new URL("lp/surface.webp", document.baseURI).href,
  );
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const scene = build(texture);
  const camera = new T.OrthographicCamera(-1.49, 1.49, 1.2, -1.2, 0.1, 20);
  camera.position.set(0, 3.42, 10);
  camera.lookAt(0, 0, 0);
  if (gl.isContextLost()) return;
  return {
    resize: (w, h) => renderer.setSize(w, h, false),
    draw(angle) {
      scene.rotation.y = angle;
      renderer.render(scene, camera);
    },
    dispose: () => renderer.dispose(),
  };
}
