import { useState, useEffect } from "react";

export const sources = {
  auto: "Automatic",
  esri: "Esri World Imagery",
  local: "Local NAIP · PFAS AOCs",
  mass: "MassGIS · 2023",
  naip: "USDA NAIP · online",
  street: "Esri World Street Map",
  none: "No basemap",
};
export type Source = keyof typeof sources;
type Photo = { image: string; credit: string; trace: string; source: Source };
const credits = {
  esri: "Esri World Imagery © Esri and contributors",
  street: "Esri World Street Map © Esri and contributors",
  local: "USDA NAIP · USGS The National Map (local)",
  naip: "USDA NAIP · USGS The National Map",
  mass: "MassGIS · 2023 orthophotography",
};
export const naip =
  "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage";
export const mass =
  "https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/orthos2023/MapServer/tile/";
export const bounds = [-7851300, 5105700, -7847300, 5108100];
const W = 2475,
  H = 1320;
function extent(url: string) {
  return new URL(url).searchParams.get("bbox")!.split(",").map(Number);
}
export function covered(url: string) {
  const [l, b, r, t] = extent(url);
  return l >= bounds[0] && b >= bounds[1] && r <= bounds[2] && t <= bounds[3];
}

async function bitmap(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw Error("HTTP " + res.status);
  if (!res.headers.get("content-type")?.startsWith("image/"))
    throw Error("Non-image response");
  const blob = await res.blob();
  const img = await createImageBitmap(blob).catch(() => {
    throw Error("Unreadable image");
  });
  return { img, blob };
}

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const ctx = el.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  return ctx;
}

// Draw contiguous Web Mercator tiles into one source raster before cropping.
async function massGIS(url: string, signal: AbortSignal) {
  const [l, b, r, t] = extent(url),
    half = Math.PI * 6378137;
  const z = Math.min(19, Math.floor(Math.log2((2 * half * 6) / (r - l))));
  const span = (2 * half) / 2 ** z;
  const left = (l + half) / span,
    top = (half - t) / span,
    x = Math.floor(left),
    y = Math.floor(top);
  const cols = Math.ceil((r + half) / span) - x,
    rows = Math.ceil((half - b) / span) - y;
  const ctx = canvas(cols * 256, rows * 256);
  let next = 0;
  async function worker() {
    while (next < cols * rows) {
      const n = next++,
        i = n % cols,
        j = Math.floor(n / cols);
      const { img } = await bitmap(mass + [z, y + j, x + i].join("/"), signal);
      try {
        if (img.width !== 256 || img.height !== 256)
          throw Error("Invalid tile");
        ctx.drawImage(img, i * 256, j * 256);
      } finally {
        img.close();
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  const out = canvas(W, H);
  out.drawImage(
    ctx.canvas,
    (left - x) * 256,
    (top - y) * 256,
    ((r - l) / span) * 256,
    ((t - b) / span) * 256,
    0,
    0,
    W,
    H,
  );
  return out.canvas.toDataURL("image/jpeg", 0.94);
}

type Provider = keyof typeof credits;
async function getImage(url: string, provider: Provider, signal: AbortSignal) {
  if (provider === "mass") return massGIS(url, signal);
  if (provider === "local" && !covered(url))
    throw Error("Outside local coverage");
  const src =
    provider === "local"
      ? import.meta.env.BASE_URL + "pfas/naip-aoc.jpg"
      : provider === "naip"
        ? naip + new URL(url).search.replace("2475,1320", "1650,880")
        : provider === "street"
          ? url.replace("World_Imagery", "World_Street_Map")
          : url;
  const { img, blob } = await bitmap(src, signal);
  try {
    if (provider === "local") {
      if (img.width !== 3000 || img.height !== 1800)
        throw Error("Invalid local raster");
      const [l, b, r, t] = extent(url),
        out = canvas(W, H);
      out.drawImage(
        img,
        (l - bounds[0]) * 0.75,
        (bounds[3] - t) * 0.75,
        (r - l) * 0.75,
        (t - b) * 0.75,
        0,
        0,
        W,
        H,
      );
      return out.canvas.toDataURL("image/jpeg", 0.94);
    }
    if (
      img.width !== (provider === "naip" ? 1650 : W) ||
      img.height !== (provider === "naip" ? 880 : H)
    )
      throw Error("Unexpected size");
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error("Image read failed"));
      reader.readAsDataURL(blob);
    });
  } finally {
    img.close();
  }
}

async function recover(
  url: string,
  mode: Source,
  signal: AbortSignal,
): Promise<Photo> {
  if (mode === "none")
    return { image: "none", credit: "No basemap", trace: "", source: mode };
  const order: Provider[] =
    mode === "auto"
      ? [
          "esri",
          "esri",
          ...(covered(url) ? ["local" as const] : []),
          "mass",
          "naip",
        ]
      : mode === "local"
        ? ["local"]
        : [mode, mode];
  const notes: string[] = [];
  for (const [index, provider] of order.entries()) {
    if (index > 0 && provider === order[index - 1])
      await new Promise((resolve) => setTimeout(resolve, 400));
    signal.throwIfAborted();
    const controller = new AbortController();
    const deadline = AbortSignal.timeout(
      mode === "auto" && provider === "esri" ? 4500 : 10000,
    );
    try {
      const image = await getImage(
        url,
        provider,
        AbortSignal.any([signal, deadline, controller.signal]),
      );
      signal.throwIfAborted();
      return {
        image,
        credit: credits[provider],
        source: provider,
        trace: notes.join(" · "),
      };
    } catch (e) {
      signal.throwIfAborted();
      const cause = deadline.aborted
        ? "Timeout"
        : e instanceof TypeError
          ? "Network or browser restriction"
          : e instanceof Error
            ? e.message
            : "Unavailable";
      notes.push(sources[provider] + " — " + cause);
    } finally {
      controller.abort();
    }
  }
  return {
    image: "failed",
    credit: "Imagery unavailable",
    trace: notes.join(" · "),
    source: mode,
  };
}

// Share requests across concurrent sheets. Never persist provider imagery.
type Job = {
  users: number;
  controller: AbortController;
  promise: Promise<Photo>;
};
const active = new Map<string, Job>();
function subscribe(url: string, mode: Source, receive: (photo: Photo) => void) {
  const key = mode + url;
  let job = active.get(key);
  if (!job) {
    const controller = new AbortController();
    job = {
      users: 0,
      controller,
      promise: recover(url, mode, controller.signal),
    };
    active.set(key, job);
  }
  const current = job;
  current.users++;
  let live = true;
  current.promise
    .then(
      (result) => {
        if (live) receive(result);
      },
      () => {
        if (live)
          receive({
            image: "failed",
            source: mode,
            credit: "Imagery unavailable",
            trace: "Request interrupted",
          });
      },
    )
    .finally(() => {
      if (active.get(key) === current) active.delete(key);
    });
  return () => {
    live = false;
    if (!--current.users) {
      current.controller.abort();
      if (active.get(key) === current) active.delete(key);
    }
  };
}

export function useImages(urls: string[], mode: Source) {
  const key = JSON.stringify([mode, ...new Set(urls)]);
  const [batch, save] = useState<{ key: string; data: Record<string, Photo> }>({
    key: "",
    data: {},
  });
  const [attempt, retry] = useState(0);
  const images = batch.key === key ? batch.data : {};
  useEffect(() => {
    const done: Array<() => void> = [];
    for (const url of new Set(urls)) {
      if (images[url] && images[url].image !== "failed") continue;
      done.push(
        subscribe(url, mode, (photo) =>
          save((prev) => ({
            key,
            data: { ...(prev.key === key ? prev.data : {}), [url]: photo },
          })),
        ),
      );
    }
    return () => done.forEach((cancel) => cancel());
  }, [key, attempt]);
  const failed = urls.some((url) => images[url]?.image === "failed");
  const pending = urls.some((url) => !images[url]);
  return {
    images,
    pending,
    failed,
    repeat: () => {
      save({
        key,
        data: Object.fromEntries(
          Object.entries(images).filter(([, p]) => p.image !== "failed"),
        ),
      });
      retry((n) => n + 1);
    },
  };
}
