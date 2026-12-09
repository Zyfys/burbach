/* Карта пути семьи вдоль 51-й параллели. Используется на сайте (index, de) и в докладе (vortrag).
   Подложка — страны Natural Earth 1:50m (общественное достояние) из пакета world-atlas, грузится в браузере;
   если не загрузилась, маршруты остаются на тёмном фоне. */
window.RouteMap = (() => {
  const ATLAS = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
  const C = { w: "#eef0f6", red: "#e2675f", gold: "#e9b949", par: "#b9c7f2", land: "#8ea6e6" };

  /* [долгота, широта] */
  const P = { hg: [9.05, 50.2], lu: [10.69, 53.87], or: [29.75, 59.92], sa: [46.03, 51.53], ba: [45.7, 51.03],
    ru: [81.2, 51.52], dr: [13.74, 51.05], bi: [74.59, 42.87], tb: [44.79, 41.72] };
  /* 1766: по суше до Любека, морем вдоль берегов Балтики, дальше по суше через Москву к Саратову */
  const R1 = { land1: [P.hg, P.lu], sea: [P.lu, [14.5, 55.0], [19.5, 56.6], [20.6, 58.3], [22.6, 59.45], [26.5, 59.9], P.or],
    land2: [P.or, [33.5, 57.9], [37.6, 55.75], [42.5, 53.3], P.sa, P.ba] };
  /* 1941: эшелоном по Транссибу — Самара, Уфа, Челябинск, Петропавловск, Омск, Новосибирск, Барнаул */
  const R2 = [P.ba, P.sa, [50.1, 53.2], [55.97, 54.73], [61.4, 55.16], [69.15, 54.87], [73.37, 54.98], [82.92, 55.03], [83.77, 53.35], P.ru];
  /* 2026: через Казахстан в Бишкек, оттуда через Тбилиси в Дрезден */
  const R3 = [P.ru, P.bi, P.tb, P.dr];
  const VOLGA = [[35.9, 56.86], [39.9, 57.63], [44, 56.33], [49.1, 55.8], [48.5, 54.3], [50.1, 53.2], [48.4, 52.3], [46.03, 51.53], [45.4, 50.1], [44.5, 48.7], [46.9, 47.2], [48.03, 46.35]];

  const TXT = {
    ru: { hg: "Хюттенгезесс", lu: "Любек", or: "Ораниенбаум", sa: "Саратов", ba: "Бальцер", ru: "Рубцовск", dr: "Дрезден", bi: "Бишкек", tb: "Тбилиси",
      lat: "51° с. ш.", volga: "Волга", y66: "1766", y41: "1941 · эшелон", y26: "2026 · возвращение", kz: "Казахстан", rus: "Россия" },
    de: { hg: "Hüttengesäß", lu: "Lübeck", or: "Oranienbaum", sa: "Saratow", ba: "Balzer", ru: "Rubzowsk", dr: "Dresden", bi: "Bischkek", tb: "Tiflis",
      lat: "51° n. Br.", volga: "Wolga", y66: "1766", y41: "1941 · Deportationszug", y26: "2026 · Rückkehr", kz: "Kasachstan", rus: "Russland" },
  };
  const LAT = { dr: "51°03′", ba: "51°02′", ru: "51°31′" };

  let landP = null;
  function decode(t) {
    const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
    const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
    const arc = (i) => (i >= 0 ? arcs[i] : arcs[~i].slice().reverse());
    const ring = (r) => r.flatMap((i, k) => (k ? arc(i).slice(1) : arc(i)));
    const near = (r) => r.some(([lo, la]) => lo > -25 && lo < 125 && la > 20 && la < 82);
    return Object.values(t.objects.countries.geometries).flatMap((g) => {
      const polys = g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [];
      const rings = polys.flatMap((p) => p.map(ring)).filter(near);
      return rings.length ? [rings] : [];
    });
  }
  const loadLand = () => (landP ||= fetch(ATLAS).then((r) => (r.ok ? r.json() : null)).then((t) => (t ? decode(t) : null)).catch(() => null));

  if (!document.getElementById("routemap-css")) {
    const st = document.createElement("style"); st.id = "routemap-css";
    st.textContent = `svg.routemap{overflow:visible;font-family:"Alegreya Sans","Segoe UI",system-ui,sans-serif}
svg.routemap .pth{fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
@media(prefers-reduced-motion:no-preference){svg.routemap .pth{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:rm-draw 2.4s ease-out forwards}
svg.routemap .p2{animation-delay:1.1s}svg.routemap .p3{animation:rm-fade 1.2s 2.1s both}}
@keyframes rm-draw{to{stroke-dashoffset:0}}@keyframes rm-fade{from{opacity:0}to{opacity:1}}`;
    document.head.appendChild(st);
  }

  /* сглаженная линия через точки (Catmull-Rom → кубические кривые) */
  function smooth(pts) {
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }

  let uid = 0;
  function mount(svg, lang = "ru") {
    const T = TXT[lang] || TXT.ru, id = "rm" + ++uid;
    svg.classList.add("routemap");
    let land = null;
    function drawLand() {
      const g = svg.querySelector(".rm-land"); if (!g || !land || !svg._proj) return;
      const { X, Y } = svg._proj;
      g.innerHTML = land.map((rings) => `<path d="${rings.map((r) => "M" + r.map(([lo, la]) => `${X(lo).toFixed(1)},${Y(la).toFixed(1)}`).join("L") + "Z").join("")}"/>`).join("");
    }
    function draw() {
      const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
      const small = W < 560, pad = small ? 16 : 34, fs = small ? 12.5 : 16, fy = small ? 12.5 : 15;
      /* равнопромежуточная проекция с поправкой на широту: страны не растянуты */
      const lonC = 45, latC = 50.75, k = Math.cos(latC * Math.PI / 180);
      const s = Math.min((W - 2 * pad) / (82 * k), (H - 2 * pad) / 22.5);
      const X = (lon) => W / 2 + (lon - lonC) * s * k, Y = (lat) => H / 2 - (lat - latC) * s;
      svg._proj = { X, Y };
      const xy = ([lo, la]) => [X(lo), Y(la)];
      const line = (pts) => "M" + pts.map(xy).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");
      const txt = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${o.a || "start"}" font-size="${o.fs || fs}" font-weight="${o.fw || 500}" fill="${o.c || "#e9ecf5"}"${o.op ? ` fill-opacity="${o.op}"` : ""}${o.ls ? ` letter-spacing="${o.ls}"` : ""}>${t}</text>`;
      const dot = (key, r, c) => { const [x, y] = xy(P[key]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}" stroke="#17213f" stroke-width="1.5"/>`; };
      const lbl = (key, dx, dy, a, o = {}) => { const [x, y] = xy(P[key]); return txt(x + dx, y + dy, T[key], { a, ...o }); };
      const tag = (key, dx, dy, a) => { const [x, y] = xy(P[key]); return txt(x + dx, y + dy, LAT[key], { a, fs: fs - 3, fw: 700, c: C.par }); };

      /* сетка градусов */
      let grid = "";
      for (let lo = 10; lo <= 80; lo += 10) grid += `<line x1="${X(lo)}" x2="${X(lo)}" y1="0" y2="${H}"/>`;
      for (let la = 40; la <= 60; la += 5) grid += `<line x1="0" x2="${W}" y1="${Y(la)}" y2="${Y(la)}"/>`;
      let gridT = "";
      if (!small) {
        for (let lo = 10; lo <= 80; lo += 10) gridT += txt(X(lo) + 4, H - 8, `${lo}°`, { fs: 12, c: C.land, op: .55 });
        for (const la of [40, 45, 55, 60]) gridT += txt(6, Y(la) - 5, `${la}°`, { fs: 12, c: C.land, op: .55 });
      }
      const y51 = Y(51);

      svg.innerHTML = `
      <defs>
        <linearGradient id="${id}x"><stop offset="0" stop-color="#000"/><stop offset=".07" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <linearGradient id="${id}y" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <mask id="${id}mx" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}x)"/></mask>
        <mask id="${id}my" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}y)"/></mask>
      </defs>
      <g mask="url(#${id}my)"><g mask="url(#${id}mx)">
        <g class="rm-land" fill="${C.land}" fill-opacity=".08" stroke="${C.land}" stroke-opacity=".25" stroke-width=".7" stroke-linejoin="round"></g>
        <g stroke="${C.land}" stroke-opacity=".09" stroke-width="1">${grid}</g>
      </g></g>
      ${gridT}
      ${small ? "" : txt(X(67), Y(47.6), T.kz.toUpperCase(), { a: "middle", fs: 13, fw: 700, c: C.land, op: .45, ls: 3 })}
      ${small ? "" : txt(X(58), Y(59.4), T.rus.toUpperCase(), { a: "middle", fs: 13, fw: 700, c: C.land, op: .45, ls: 3 })}
      <line x1="0" x2="${W}" y1="${y51}" y2="${y51}" stroke="${C.par}" stroke-opacity=".8" stroke-width="1.4" stroke-dasharray="7 5"/>
      ${txt(X(small ? 63.5 : 29), y51 - 8, T.lat, { a: "middle", fw: 700, c: C.par, fs: small ? 12 : 15 })}
      ${small ? "" : txt(X(63.5), y51 - 8, T.lat, { a: "middle", fw: 700, c: C.par, fs: 15 })}
      <path d="${line(VOLGA)}" fill="none" stroke="#6f8bd6" stroke-width="2" stroke-opacity=".55"/>
      ${small ? "" : txt(X(45.4) + 8, Y(48.9), T.volga, { c: "#a9b9e6", op: .8, fs: fs - 2 })}
      <path class="pth" d="${line(R1.land1)} ${smooth(R1.sea.map(xy))} ${smooth(R1.land2.map(xy))}" stroke="${C.w}"/>
      <path class="pth p2" d="${smooth(R2.map(xy))}" stroke="${C.red}"/>
      <path class="p3" d="${smooth(R3.map(xy))}" fill="none" stroke="${C.gold}" stroke-width="2.6" stroke-dasharray="8 6" stroke-linecap="round"/>
      ${dot("hg", 4.5, C.w)}${dot("lu", 4.5, C.w)}${dot("or", 4.5, C.w)}${dot("sa", 3.5, C.w)}${dot("ba", 6, C.w)}${dot("ru", 6, C.red)}
      ${dot("bi", 4.5, C.gold)}${dot("tb", 4.5, C.gold)}${dot("dr", 6.5, C.gold)}
      ${lbl("hg", 0, 24, "middle")}${lbl("lu", -10, -8, "end")}${lbl("or", 10, -10, "start")}
      ${small ? "" : lbl("sa", 9, 19, "start", { fs: fs - 2, op: .85 })}
      ${lbl("ba", -10, 20, "end")}${lbl("ru", small ? -10 : 10, small ? -12 : 20, small ? "end" : "start")}${lbl("dr", 10, -10, "start")}
      ${lbl("bi", 10, 5, "start", { fs: fs - 1 })}${lbl("tb", 0, 22, "middle", { fs: fs - 1 })}
      ${small ? "" : tag("dr", 10, 20, "start") + tag("ba", -10, 36, "end") + tag("ru", 10, 36, "start")}
      ${txt(X(small ? 19 : 17), Y(small ? 60.4 : 58.3), T.y66, { a: "middle", fw: 700, c: C.w, fs: fy })}
      ${txt(X(64), Y(56.8), T.y41, { a: "middle", fw: 700, c: C.red, fs: fy })}
      ${txt(X(60), Y(small ? 36.6 : 39.2), T.y26, { a: "middle", fw: 700, c: C.gold, fs: fy })}`;
      svg.querySelectorAll(".pth").forEach((el) => { const len = Math.ceil(el.getTotalLength()); el.style.setProperty("--len", len); el.style.strokeDasharray = len; });
      drawLand();
    }
    new ResizeObserver(draw).observe(svg);
    loadLand().then((l) => { land = l; drawLand(); });
    draw();
  }
  return { mount };
})();
