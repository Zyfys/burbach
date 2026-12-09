{
const F = window.FAMILY;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* ---------- язык ---------- */
const DE = document.documentElement.lang === "de";
if (DE && F.de) {
  Object.entries(F.de.photos).forEach(([k, v]) => F.photos[k] && Object.assign(F.photos[k], v));
  F.people.forEach((p) => Object.assign(p, F.de.people[p.id] || {}));
  Object.entries(F.de.sources).forEach(([k, v]) => F.sources[k] && Object.assign(F.sources[k], v));
  F.houses.forEach((h, i) => Object.assign(h, F.de.houses[i] || {}));
}
const T = DE ? {
  doc: "urkundlich belegt", prob: "vermutet", gap: "unbekannt", zoom: "Foto vergrößern",
  miss: "Foto konnte nicht geladen werden — öffnen Sie es über den Link in der Bildunterschrift.",
  gen: "Generation", years: "Jahre", places: "Orte", spouse: "Ehepartner", sib: "Geschwister und Kinder", parents: "Eltern",
  kids: "Kinder in der Linie", chapters: "In den Kapiteln", sources: "Quellen", open: "öffnen", house: "Hof",
  map: "Länderkarte auf der Wegkarte", pd: "gemeinfrei",
} : {
  doc: "по документам", prob: "предположительно", gap: "неизвестно", zoom: "Открыть фото крупно",
  miss: "Фото не загрузилось — откройте его по ссылке в подписи.",
  gen: "Поколение", years: "Годы", places: "Места", spouse: "Супруг(а)", sib: "Братья, сёстры, дети", parents: "Родители",
  kids: "Дети по линии", chapters: "В главах", sources: "Источники", open: "открыть", house: "Дом",
  map: "Карта стран на схеме пути", pd: "общественное достояние",
};
const byId = Object.fromEntries(F.people.map((p) => [p.id, p]));
const STATUS = { doc: T.doc, prob: T.prob, gap: T.gap };
/* при смене языка остаёмся в том же разделе */
$$(".lang a").forEach((a) => a.addEventListener("click", () => { a.href = a.getAttribute("href").split("#")[0] + location.hash; }));

/* ---------- фото ---------- */
function photoHTML(key) {
  const p = F.photos[key];
  if (!p) return "";
  return `<figure class="ph"><button type="button" data-lb="${esc(key)}" aria-label="${T.zoom}">
    <img src="${esc(p.src)}" alt="${esc(p.caption)}"></button>
    <figcaption>${esc(p.caption)} <a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.credit)}, ${esc(p.license)}</a></figcaption></figure>`;
}
function wireImg(img) {
  const fail = () => {
    if (img.dataset.remote && !img.dataset.tried) { img.dataset.tried = "1"; img.src = img.dataset.remote; return; }
    const d = document.createElement("div"); d.className = "miss"; d.textContent = T.miss;
    img.replaceWith(d);
  };
  img.addEventListener("error", fail);
  if (img.complete && !img.naturalWidth) fail();
}
$$(".media[data-photos]").forEach((m) => { m.innerHTML = m.dataset.photos.split(",").map(photoHTML).join(""); });
$$(".ph img, .hero-bg").forEach(wireImg);

const lb = $("#lb"), lbimg = $("#lbimg");
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lb]");
  if (!b) return;
  const p = F.photos[b.dataset.lb], img = b.querySelector("img");
  lbimg.src = img ? img.currentSrc || img.src : p.src;
  lbimg.alt = p.caption; $("#lbcap").textContent = `${p.caption} — ${p.credit}, ${p.license}`;
  lb.hidden = false; $("#lbclose").focus();
});
$("#lbclose").addEventListener("click", () => { lb.hidden = true; });
lb.addEventListener("click", (e) => { if (e.target === lb) lb.hidden = true; });

/* ---------- люди в главах ---------- */
const chipHTML = (id) => { const p = byId[id]; return p ? `<button class="chip" data-person="${esc(id)}">${esc(p.name)} <small>${esc(p.years)}</small></button>` : ""; };
$$(".who[data-people]").forEach((w) => { w.innerHTML = w.dataset.people.split(",").map(chipHTML).join(""); });

/* ---------- древо ---------- */
$("#lineage").innerHTML = F.people.map((p) => {
  const y = (p.years.match(/\d{4}/) || ["?"])[0];
  return `<li class="st-${p.status}${p.id === "boris" ? " me" : ""}"><span class="gy">${p.status === "gap" ? "…" : esc(y)}</span><span class="dot"></span>
    <button class="pcard" data-person="${esc(p.id)}"><b>${esc(p.name)}${p.status !== "doc" ? `<span class="tag">${STATUS[p.status]}</span>` : ""}</b>
    <span>${esc(p.years)} · ${esc(p.place)}</span>${p.spouse ? `<span class="sp">∞ ${esc(p.spouse)}</span>` : ""}</button></li>`;
}).join("");

/* ---------- карточка человека ---------- */
const drawer = $("#drawer");
let lastFocus = null;
function chaptersOf(id) {
  return $$(".who[data-people]").filter((w) => w.dataset.people.split(",").includes(id)).map((w) => w.closest(".ch")).filter((c, i, a) => c && a.indexOf(c) === i);
}
function openPerson(id) {
  const p = byId[id]; if (!p) return;
  const rel = (ids) => (ids || []).map(chipHTML).join("");
  const chs = chaptersOf(id).map((c) => `<li><a href="#${c.id}" data-close>${esc($("h2", c).textContent)}</a> <small>${esc($(".yr", c).textContent)}</small></li>`).join("");
  const src = (p.src || []).map((k) => F.sources[k]).filter(Boolean).map((s) => `<li>${esc(s.t)}</li>`).join("");
  $("#dbody").innerHTML = `<span class="tag">${T.gen} ${p.gen} · ${STATUS[p.status]}</span>
    <h3 id="dname">${esc(p.name)}</h3>${DE ? "" : `<p class="de">${esc(p.de)}</p>`}
    <dl><dt>${T.years}</dt><dd>${esc(p.years)}</dd><dt>${T.places}</dt><dd>${esc(p.place)}</dd>
    ${p.spouse ? `<dt>${T.spouse}</dt><dd>${esc(p.spouse)}</dd>` : ""}
    ${p.fs ? `<dt>FamilySearch</dt><dd>${esc(p.fs)}</dd>` : ""}</dl>
    <p>${esc(p.bio)}</p>${p.also ? `<p>${esc(p.also)}</p>` : ""}
    ${p.siblings ? `<h4>${T.sib}</h4><ul>${p.siblings.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    ${p.parents ? `<h4>${T.parents}</h4><div class="rel">${rel(p.parents)}</div>` : ""}
    ${p.children ? `<h4>${T.kids}</h4><div class="rel">${rel(p.children)}</div>` : ""}
    ${chs ? `<h4>${T.chapters}</h4><ul>${chs}</ul>` : ""}
    ${src ? `<h4>${T.sources}</h4><ul>${src}</ul>` : ""}`;
  if (drawer.hidden) lastFocus = document.activeElement;
  drawer.hidden = false; $("#dclose").focus();
}
function closeDrawer() { drawer.hidden = true; if (lastFocus) lastFocus.focus(); }
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-person]");
  if (b) { openPerson(b.dataset.person); return; }
  if (e.target.closest("[data-close]")) closeDrawer();
});
$("#dclose").addEventListener("click", closeDrawer);
drawer.addEventListener("click", (e) => { if (e.target === drawer) closeDrawer(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!lb.hidden) lb.hidden = true; else if (!drawer.hidden) closeDrawer(); } });

/* ---------- источники и авторы фото ---------- */
$("#srclist").innerHTML = Object.values(F.sources).map((s) => `<li><b>${esc(s.t)}</b><span>${esc(s.d)}</span>${s.url ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener">${T.open}</a>` : ""}</li>`).join("");
$("#credits").innerHTML = Object.values(F.photos).map((p) => `<li><a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.caption.split(".")[0])}</a> — ${esc(p.credit)}, ${esc(p.license)}, Wikimedia Commons</li>`).join("") +
  `<li><a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">${T.map}</a> — Natural Earth, ${T.pd}</li>`;

/* ---------- карта пути вдоль 51-й параллели (map.js) ---------- */
if (window.RouteMap) RouteMap.mount($("#route"), DE ? "de" : "ru");

/* ---------- план Бальцера ---------- */
const stage = $("#stage"), img = $("#planimg"), pins = $("#pins");
const V = { s: 1, x: 0, y: 0, w: 2600, h: 3580 };
function fit() { const W = stage.clientWidth, H = stage.clientHeight; V.s = Math.min(W / V.w, H / V.h); V.x = (W - V.w * V.s) / 2; V.y = (H - V.h * V.s) / 2; render(); }
function render() {
  img.style.width = V.w + "px";
  img.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`;
  $$(".pin", pins).forEach((b) => { b.style.left = V.x + b.dataset.x * V.w * V.s + "px"; b.style.top = V.y + b.dataset.y * V.h * V.s + "px"; });
}
function zoomAt(f, cx, cy) {
  const ns = Math.min(Math.max(V.s * f, 0.08), 3);
  V.x = cx - (cx - V.x) * ns / V.s; V.y = cy - (cy - V.y) * ns / V.s; V.s = ns; render();
}
function focusHouse(i) {
  const h = F.houses[i], W = stage.clientWidth, H = stage.clientHeight;
  V.s = Math.min(1.1, Math.max(0.6, W / 1400)); V.x = W / 2 - h.x * V.w * V.s; V.y = H / 2 - h.y * V.h * V.s; render();
  $("#pinnote").textContent = `${h.label}: ${h.note}`;
}
pins.innerHTML = F.houses.map((h, i) => `<button class="pin" data-x="${h.x}" data-y="${h.y}" data-l="${esc(h.label)}" data-h="${i}" aria-label="${T.house} ${esc(h.label)}"></button>`).join("");
pins.addEventListener("click", (e) => { const b = e.target.closest(".pin"); if (b) focusHouse(+b.dataset.h); });
let hi = 0;
$("#zfind").addEventListener("click", () => { focusHouse(hi); hi = (hi + 1) % F.houses.length; });
$("#zin").addEventListener("click", () => zoomAt(1.4, stage.clientWidth / 2, stage.clientHeight / 2));
$("#zout").addEventListener("click", () => zoomAt(1 / 1.4, stage.clientWidth / 2, stage.clientHeight / 2));
$("#zreset").addEventListener("click", fit);
stage.addEventListener("wheel", (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
const ptrs = new Map(); let pinch = 0;
stage.addEventListener("pointerdown", (e) => { if (e.target.closest(".pin")) return; stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); stage.classList.add("drag"); });
stage.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId)) return;
  const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = stage.getBoundingClientRect();
    if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    pinch = d; return;
  }
  V.x += e.clientX - prev[0]; V.y += e.clientY - prev[1]; render();
});
const up = (e) => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) stage.classList.remove("drag"); };
stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
const planRO = new ResizeObserver(fit); planRO.observe(stage);
img.addEventListener("load", fit);

/* ---------- навигация: активный раздел и прогресс ---------- */
const links = Object.fromEntries($$(".top nav a").map((a) => [a.getAttribute("href").slice(1), a]));
const navIO = new IntersectionObserver((ents) => {
  ents.forEach((en) => { if (en.isIntersecting && links[en.target.id]) { $$(".top nav a").forEach((a) => a.classList.remove("on")); links[en.target.id].classList.add("on"); const nv = $(".top nav"); nv.scrollTo({ left: links[en.target.id].offsetLeft - 60, behavior: "smooth" }); } });
}, { rootMargin: "-45% 0px -50% 0px" });
$$(".ch, #tree, #plan, #sources").forEach((s) => navIO.observe(s));
const bar = $("#bar");
const onScroll = () => { const h = document.documentElement; bar.style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)).toFixed(1) + "%"; };
document.addEventListener("scroll", onScroll, { passive: true }); onScroll();
}
