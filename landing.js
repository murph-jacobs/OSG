import "@fontsource-variable/inter";
import "./landing.css";
const dialog = document.querySelector("dialog");
const video = dialog.querySelector("video");
const status = document.querySelector("#status");
const film = new URL("lp/film.mp4?v=6.1", document.baseURI);
const hosted = "https://murph-jacobs.github.io/OSG/lp/film.mp4?v=6.1";
document.querySelector("#watch").onclick = () => {
  dialog.showModal();
  status.textContent = "Loading video…";
  video.poster = new URL("lp/poster.webp", document.baseURI).href;
  video.src = film.href;
  video.play().catch(() => {
    if (!video.error) status.textContent = "Press play to start.";
  });
};
video.oncanplay = () => (status.textContent = "");
video.onerror = () => {
  if (!dialog.open) return;
  if (video.src !== hosted) {
    video.src = hosted;
    video.play().catch(() => {});
  } else status.textContent = "Video unavailable. Try the GitHub download.";
};
document.querySelector("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
dialog.onclose = () => {
  video.pause();
  video.removeAttribute("src");
  video.load();
};

import { mount } from "./landingRotation.js";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const activate = document.querySelector("#activate");
async function start() {
  activate.hidden = true;
  try {
    await mount(dialog, reduced);
  } catch {}
  if (!document.querySelector(".stage canvas")) {
    activate.hidden = false;
    activate.textContent = "Retry interactive view";
  }
}
activate.onclick = start;
if (navigator.connection?.saveData) activate.hidden = false;
else start();

const viewer = document.querySelector("#viewer");
const sheet = viewer.querySelector("#sheet");
const preview = sheet.querySelector("img");
const page = viewer.querySelector("select");
const download = viewer.querySelector("a");
const [closePreview, out, fit, inside] = viewer.querySelectorAll("button");
let zoom = 1;
function resizePreview(next = 1) {
  const x = (sheet.scrollLeft + sheet.clientWidth / 2) / sheet.scrollWidth;
  const y = (sheet.scrollTop + sheet.clientHeight / 2) / sheet.scrollHeight;
  zoom = next;
  const width = Math.min(
    sheet.clientWidth,
    (sheet.clientHeight * preview.naturalWidth) / preview.naturalHeight,
  );
  preview.style.width = width * zoom + "px";
  sheet.scrollTo(
    x * sheet.scrollWidth - sheet.clientWidth / 2,
    y * sheet.scrollHeight - sheet.clientHeight / 2,
  );
  sheet.classList.toggle("zoomed", zoom > 1);
  out.disabled = zoom === 1;
  inside.disabled = zoom === 8;
}
function showExample(key) {
  preview.hidden = true;
  preview.alt = page.hidden
    ? viewer.querySelector("strong").textContent
    : page.selectedOptions[0].text;
  preview.onload = () => {
    preview.hidden = false;
    resizePreview();
  };
  preview.onerror = () => {
    preview.hidden = false;
    preview.alt = "Preview unavailable. Please try again.";
  };
  preview.src = "./lp/gallery/" + key + ".jpg";
}
for (const card of document.querySelectorAll("[data-example]")) {
  card.onclick = () => {
    const key = card.dataset.example;
    viewer.querySelector("strong").textContent =
      card.querySelector("strong").textContent;
    page.hidden = key !== "report-7";
    page.value = "7";
    download.hidden = page.hidden && key !== "figure";
    download.href =
      "./lp/gallery/SiteLens-" + (page.hidden ? "Figure" : "Report") + ".pdf";
    download.textContent = page.hidden
      ? "Download PDF"
      : "Full PDF · 23 pages ↓";
    viewer.showModal();
    showExample(key);
  };
}
page.onchange = () => showExample("report-" + page.value);
closePreview.onclick = () => viewer.close();
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close();
};
fit.onclick = () => resizePreview();
out.onclick = () => resizePreview(zoom / 2);
inside.onclick = () => resizePreview(zoom * 2);
new ResizeObserver(() => {
  if (viewer.open && preview.naturalWidth) resizePreview(zoom);
}).observe(sheet);
sheet.onpointerdown = (e) => {
  if (zoom === 1 || !e.isPrimary) return;
  sheet.setPointerCapture(e.pointerId);
  const x = e.clientX + sheet.scrollLeft,
    y = e.clientY + sheet.scrollTop;
  sheet.onpointermove = (event) =>
    sheet.scrollTo(x - event.clientX, y - event.clientY);
};
sheet.onlostpointercapture = () => {
  sheet.onpointermove = null;
};
