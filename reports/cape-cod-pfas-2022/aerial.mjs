import sites from "virtual:cape-cod-pfas-2022";
// Same Web Mercator grid as the local print raster in sheetImagery.ts.
// Calculate the image crop and pin positions together, including on resize.
export const rad = Math.PI / 180,
  R = 6378137;
export const points = sites.map((s) => ({
  x: (s.lon * rad * R + 7851300) * 0.75,
  y: (5108100 - R * Math.asinh(Math.tan(s.lat * rad))) * 0.75,
}));
export const dx = points[4].x - points[0].x,
  dy = points[1].y - points[4].y;
