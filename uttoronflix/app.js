const rowsEl = document.getElementById("rows");
const emptyEl = document.getElementById("empty");
const statsEl = document.getElementById("stats");
const heroStage = document.getElementById("heroStage");
const playFeatured = document.getElementById("playFeatured");
const player = document.getElementById("player");
const playerVideo = document.getElementById("playerVideo");
const playerMeta = document.getElementById("playerMeta");
const closePlayer = document.getElementById("closePlayer");

let featured = null;

function fmtDuration(ms) {
  if (!ms || ms < 1) return "";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function openItem(item) {
  if (!item?.video) return;
  playerMeta.textContent = `${item.title} · ${item.suite} · ${item.project}${
    item.durationMs ? ` · ${fmtDuration(item.durationMs)}` : ""
  }${item.status ? ` · ${item.status}` : ""}`;
  playerVideo.src = item.video;
  player.showModal();
  playerVideo.play().catch(() => {});
}

function close() {
  playerVideo.pause();
  playerVideo.removeAttribute("src");
  playerVideo.load();
  player.close();
}

closePlayer.addEventListener("click", close);
player.addEventListener("click", (e) => {
  if (e.target === player) close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && player.open) close();
});

playFeatured.addEventListener("click", () => openItem(featured));

function tile(item, delay) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "tile";
  btn.style.animationDelay = `${delay}s`;
  btn.disabled = !item.video;
  btn.title = item.video ? `Play: ${item.title}` : "No video archived for this run";

  const media = document.createElement("div");
  media.className = "tile__media";

  if (item.poster) {
    const img = document.createElement("img");
    img.src = item.poster;
    img.alt = "";
    img.loading = "lazy";
    media.appendChild(img);
  } else if (item.video) {
    const vid = document.createElement("video");
    vid.src = item.video;
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = "metadata";
    vid.tabIndex = -1;
    media.appendChild(vid);
    btn.addEventListener("mouseenter", () => {
      vid.currentTime = 0;
      vid.play().catch(() => {});
    });
    btn.addEventListener("mouseleave", () => {
      vid.pause();
    });
  }

  const badge = document.createElement("span");
  badge.className = "tile__badge";
  badge.dataset.status = item.status || "passed";
  badge.textContent = item.status || "clip";

  const body = document.createElement("div");
  body.className = "tile__body";
  body.innerHTML = `<p class="tile__title"></p><p class="tile__sub"></p>`;
  body.querySelector(".tile__title").textContent = item.title;
  body.querySelector(".tile__sub").textContent = [
    item.project,
    item.file,
    fmtDuration(item.durationMs),
  ]
    .filter(Boolean)
    .join(" · ");

  btn.append(media, badge, body);
  btn.addEventListener("click", () => openItem(item));
  return btn;
}

function render(catalog) {
  const items = catalog.rows?.flatMap((r) => r.items) || [];
  const withVideo = items.filter((i) => i.video);

  if (!withVideo.length) {
    emptyEl.hidden = false;
    return;
  }
  emptyEl.remove();

  statsEl.hidden = false;
  statsEl.innerHTML = `
    <span class="pill pill--ok">${catalog.totals?.passed ?? withVideo.length} passed</span>
    <span class="pill pill--fail">${catalog.totals?.failed ?? 0} failed</span>
    <span class="pill pill--muted">${withVideo.length} videos</span>
  `;

  featured =
    withVideo.find((i) => /poush|membership|home/i.test(i.title)) || withVideo[0];
  playFeatured.disabled = !featured?.video;

  heroStage.innerHTML = "";
  if (featured?.poster) {
    const img = document.createElement("img");
    img.src = featured.poster;
    img.alt = "";
    heroStage.appendChild(img);
  } else if (featured?.video) {
    const vid = document.createElement("video");
    vid.src = featured.video;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.autoplay = true;
    heroStage.appendChild(vid);
  }

  rowsEl.innerHTML = "";
  catalog.rows.forEach((row, rowIndex) => {
    const playable = row.items.filter((i) => i.video);
    if (!playable.length) return;
    const section = document.createElement("section");
    section.className = "row";
    section.style.animationDelay = `${0.05 * rowIndex}s`;
    section.innerHTML = `<h2 class="row__title"></h2>`;
    section.querySelector(".row__title").textContent = row.title;
    const rail = document.createElement("div");
    rail.className = "rail";
    playable.forEach((item, i) => rail.appendChild(tile(item, 0.03 * i)));
    section.appendChild(rail);
    rowsEl.appendChild(section);
  });
}

try {
  const res = await fetch("./catalog.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`catalog ${res.status}`);
  render(await res.json());
} catch (err) {
  emptyEl.hidden = false;
  emptyEl.innerHTML = `Could not load <code>catalog.json</code>. Run <code>npm run flix:capture</code> first.<br/><small>${String(err.message || err)}</small>`;
}
