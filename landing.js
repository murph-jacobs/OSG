import "./hood.js";
import "@fontsource-variable/inter";
import "./landing.css";
const dialog = document.querySelector("dialog");
const video = dialog.querySelector("video");
const status = document.querySelector("#status");
const film = new URL("lp/film.mp4?v=7", document.baseURI);
const hosted = "https://murph-jacobs.github.io/OSG/lp/film.mp4?v=7";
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
  } else status.textContent = "Video unavailable. Try downloading the video.";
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
const download = viewer.querySelector("#saveExample");
const closePreview = viewer.querySelector("#dismiss");
const [out, fit, inside, detail] = viewer.querySelectorAll(".tools button");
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
    ? viewer.querySelector("strong").textContent +
      " · " +
      examples[selected].querySelector("small").textContent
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
const examples = [...document.querySelectorAll("[data-example]")];
let selected = 0;
function openExample(index) {
  selected = (index + examples.length) % examples.length;
  const card = examples[selected];
  const key = card.dataset.example;
  const report = key === "report-3";
  viewer.querySelector("strong").textContent =
    selected +
    1 +
    " / " +
    examples.length +
    " · " +
    card.querySelector("strong").textContent;
  page.hidden = !report;
  page.value = "3";
  const pdf = report || key === "figure";
  download.href =
    "./lp/gallery/" +
    (pdf
      ? report
        ? "SiteLens-Report.pdf"
        : "SiteLens-Figure.pdf"
      : key + ".jpg");
  download.textContent = report
    ? "Full PDF · 23 pages ↓"
    : pdf
      ? "Download PDF ↓"
      : "Download JPG ↓";
  viewer.querySelector("#tryDemo").href = card.dataset.demo;
  detail.textContent = card.dataset.detail + " +";
  if (!viewer.open) viewer.showModal();
  showExample(key);
}
examples.forEach((card, index) => (card.onclick = () => openExample(index)));
viewer.querySelector("#previous").onclick = () => openExample(selected - 1);
viewer.querySelector("#next").onclick = () => openExample(selected + 1);
detail.onclick = () => {
  if (!preview.naturalWidth) return;
  const [x, y, k] = examples[selected].dataset.focus.split(",").map(Number);
  resizePreview(k);
  sheet.scrollTo(
    x * preview.width - sheet.clientWidth / 2,
    y * preview.height - sheet.clientHeight / 2,
  );
};
page.onchange = () => showExample("report-" + page.value);
closePreview.onclick = () => viewer.close();
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close();
};
fit.onclick = () => resizePreview();
out.onclick = () => resizePreview(Math.max(1, zoom / 2));
inside.onclick = () => resizePreview(Math.min(8, zoom * 2));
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

const toggle = document.querySelector("#navToggle");
const navigation = toggle.closest("nav");
const closeNavigation = () => toggle.setAttribute("aria-expanded", "false");
toggle.addEventListener("click", () => {
  toggle.setAttribute("aria-expanded", toggle.getAttribute("aria-expanded") !== "true");
});
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) closeNavigation();
});
navigation.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    closeNavigation();
    toggle.focus();
  }
});
navigation.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !navigation.contains(event.relatedTarget)) closeNavigation();
});
matchMedia("(max-width: 1050px)").addEventListener("change", closeNavigation);

// Keep the full report and its imagery off the hero's critical path.
import "./reportPreview.css";
const reportPreview = document.querySelector("#reportPreview");
async function loadPreview() {
  try {
    const { mountPreview } = await import("./reportPreview.js");
    mountPreview(reportPreview);
  } catch (error) {
    // The report, PDF and chapter links work independently of the preview.
    console.error("Could not load the report preview", error);
  }
}
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadPreview();
  }, { rootMargin: "500px" });
  observer.observe(reportPreview);
} else loadPreview();
