import "@fontsource-variable/inter";
import "./landing.css";
const dialog = document.querySelector("dialog");
const video = dialog.querySelector("video");
const status = document.querySelector("#status");
const film = new URL("lp/film.mp4", document.baseURI);
const hosted = "https://murph-jacobs.github.io/OSG/lp/film.mp4";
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
