/* Application Lombarderie : recherche et itinéraire sur le plan SVG */

/* Icônes */
const ICONS = {
  building: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 2 7v2h20V7L12 2Zm-7 9v7h2v-7H5Zm4 0v7h2v-7H9Zm4 0v7h2v-7h-2Zm4 0v7h2v-7h-2ZM2 20v2h20v-2H2Z"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3"/></svg>`,
  door: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 2h12v20H6V2Zm9 9.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/></svg>`,
  fork: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 2v8a2 2 0 0 0 2 2v10M11 2v8a2 2 0 0 1-2 2M17 2c-2 1.5-3 4-3 7h3v13"/></svg>`,
  clock: `<svg class="recent" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  star: `<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg>`,
  go: `<svg viewBox="0 0 24 24"><path d="M12 2.8 21.2 12 12 21.2 2.8 12Z"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  up: `<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  right: `<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  left: `<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`,
  route: `<svg viewBox="0 0 24 24"><path d="M3 11 21 3l-8 18-2-8-8-2Z"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
};

const TYPE_STYLE = {
  enseignement: { cls: "t-blue",   icon: ICONS.building },
  recherche:    { cls: "t-blue",   icon: ICONS.building },
  admin:        { cls: "t-green",  icon: ICONS.gear },
  service:      { cls: "t-green",  icon: ICONS.gear },
  tp:           { cls: "t-brown",  icon: ICONS.door },
  bu:           { cls: "t-purple", icon: ICONS.book },
  resto:        { cls: "t-orange", icon: ICONS.fork },
};

/* Outils communs */
const $ = (s) => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let favorites = store.get("lomb_favs", ["caf"]);
let recents = store.get("lomb_recents", ["inf", "bat1", "caf"]);
const byId = (id) => PLACES.find((p) => p.id === id);

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const heading = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const angleDiff = (a, b) => ((b - a + 540) % 360) - 180;
const toMeters = (u) => u * MAP.metersPerUnit;
const round10 = (m) => Math.max(10, Math.round(m / 10) * 10);
const pts = (arr) => arr.map((p) => p.join(",")).join(" ");

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/* Relie chaque lieu à son bâtiment */
const buildingByN = Object.fromEntries(MAP.buildings.filter((b) => b.n).map((b) => [b.n, b]));
PLACES.forEach((p) => {
  const b = buildingByN[p.b];
  p.x = b ? b.cx : MAP.width / 2;
  p.y = b ? b.cy : MAP.height / 2;
  p.building = b;
});

/* Dessine le plan */
const svg = $("#map");
svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

function drawMap() {
  svg.innerHTML = `
    <defs>
      <pattern id="woods" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="7" height="7" fill="#cfe5ed"/>
        <path d="M1 1.5h3M4 5h2.5" stroke="#86b9cb" stroke-width="1.5" stroke-linecap="round"/>
      </pattern>
      <filter id="pinShadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-opacity=".3"/>
      </filter>
    </defs>`;
  const g = el("g", { id: "base" }, svg);

  // Dessine le fond et les bords du campus
  el("rect", { x: -2000, y: -2000, width: MAP.width + 4000, height: MAP.height + 4000, fill: "#e9f1f5" }, g);
  el("polygon", { points: pts([[205, 0], [MAP.width, 0], [MAP.width, MAP.height], [182, MAP.height]]), fill: "#d3e8ef" }, g);

  MAP.woods.forEach((w) => el("polygon", { points: pts(w), fill: "url(#woods)" }, g));
  el("circle", { cx: MAP.lawnCircle.cx, cy: MAP.lawnCircle.cy, r: MAP.lawnCircle.r, fill: "url(#woods)" }, g);
  el("polygon", { points: pts(MAP.water), fill: "#a8d6ea" }, g);
  MAP.parkings.forEach((pk) => el("polygon", { points: pts(pk.shape), fill: "#fff", "stroke-linejoin": "round", stroke: "#fff", "stroke-width": 8 }, g));

  // Dessine les routes
  MAP.roads.forEach(([w, c, p]) => {
    if (c === "#fff" && w >= 10)
      el("polyline", { points: pts(p), fill: "none", stroke: "#bfd9e3", "stroke-width": w + 3, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  });
  MAP.roads.forEach(([w, c, p]) =>
    el("polyline", { points: pts(p), fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g));
  el("circle", { cx: MAP.lawnCircle.cx, cy: MAP.lawnCircle.cy, r: MAP.lawnCircle.r + 6, fill: "none", stroke: "#fff", "stroke-width": 9 }, g);

  // Dessine les bâtiments
  MAP.buildings.forEach((b) => {
    const r = el("rect", {
      x: -b.l / 2, y: -b.w / 2, width: b.l, height: b.w, rx: 2,
      transform: `translate(${b.cx} ${b.cy}) rotate(${b.a})`,
      class: "bldg", fill: "#2d3a95",
    }, g);
    r.dataset.n = b.n || "";
  });

  // Dessine les lettres
  MAP.letters.forEach(([t, x, y]) => {
    const tx = el("text", { x, y, class: "letter" }, g);
    tx.textContent = t;
  });
  // Ajoute les textes
  MAP.texts.forEach((t) => {
    const tx = el("text", { x: t.x, y: t.y, transform: `rotate(${t.a} ${t.x} ${t.y})`, class: "map-text", fill: t.color, "font-size": t.size }, g);
    tx.textContent = t.t;
  });

  // Ajoute les couches pour les itinéraires et les marqueurs
  el("g", { id: "routeLayer" }, svg);
  const pins = el("g", { id: "pins" }, svg);

  [...MAP.pOnly, ...MAP.parkings.map((p) => p.p)].forEach(([x, y]) => {
    const pg = el("g", { class: "scale-pin", "data-x": x, "data-y": y }, pins);
    el("circle", { r: 8, fill: "#fff", stroke: "#a3afb7", "stroke-width": 1.5 }, pg);
    const t = el("text", { class: "p-text", y: 3.3 }, pg); t.textContent = "P";
  });
  MAP.buildings.filter((b) => b.n).forEach((b) => {
    const pg = el("g", { class: "scale-pin bpin", "data-x": b.cx, "data-y": b.cy, "data-n": b.n }, pins);
    el("path", { d: "M-4 6 L0 13 L4 6 Z", fill: "#fff" }, pg);
    el("circle", { r: 9, fill: "#fff", stroke: "#2d3a95", "stroke-width": 1.6, filter: "url(#pinShadow)" }, pg);
    const t = el("text", { class: "pin-text", y: 3.4 }, pg); t.textContent = b.n;
  });
  MAP.entrances.filter((e) => e.tag).forEach((e) => {
    const pg = el("g", { class: "scale-pin", "data-x": e.x, "data-y": e.y }, pins);
    el("rect", { x: -20, y: -9, width: 40, height: 18, rx: 9, fill: "#ffe14a" }, pg);
    const t = el("text", { class: "tag-text", y: 3.5 }, pg); t.textContent = e.tag;
  });
  el("g", { id: "selLayer" }, svg);
}

/* Gestion du déplacement et du zoom */
const view = { x: 0, y: 0, w: MAP.width, h: MAP.height };
const MIN_W = 220, MAX_W = MAP.width * 1.25;
let pinScale = 1;

function rect() { return svg.getBoundingClientRect(); }

function applyView() {
  const r = rect();
  if (r.width) view.h = view.w * (r.height / r.width);
  // Garde la vue dans les limites du campus
  const cx = Math.min(Math.max(view.x + view.w / 2, 0), MAP.width);
  const cy = Math.min(Math.max(view.y + view.h / 2, 0), MAP.height);
  view.x = cx - view.w / 2;
  view.y = cy - view.h / 2;
  svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
  // Garder les pastilles à une taille lisible
  pinScale = r.width ? Math.min(Math.max(view.w / r.width, 0.35), 3) : 1;
  svg.querySelectorAll(".scale-pin").forEach((p) => {
    p.setAttribute("transform", `translate(${p.dataset.x} ${p.dataset.y}) scale(${pinScale})`);
  });
}

let anim = null;
function animateTo(target, ms = 350) {
  cancelAnimationFrame(anim);
  const from = { ...view }, t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    view.x = from.x + (target.x - from.x) * e;
    view.y = from.y + (target.y - from.y) * e;
    view.w = from.w + (target.w - from.w) * e;
    applyView();
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}

/* Ajuste la vue en laissant la place au panneau du bas */
function fitBox(box, pad = { t: 40, r: 50, b: 40, l: 40 }, animate = true) {
  const r = rect();
  if (!r.width) return;
  const availW = Math.max(60, r.width - pad.l - pad.r);
  const availH = Math.max(60, r.height - pad.t - pad.b);
  let s = Math.max(box.w / availW, box.h / availH);
  s = Math.min(Math.max(s, MIN_W / r.width), MAX_W / r.width);
  const target = {
    w: r.width * s,
    x: box.x - pad.l * s - (availW * s - box.w) / 2,
    y: box.y - pad.t * s - (availH * s - box.h) / 2,
  };
  if (animate) animateTo(target);
  else { Object.assign(view, target); applyView(); }
}
function bboxOf(points, margin = 20) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x = Math.min(...xs) - margin, y = Math.min(...ys) - margin;
  return { x, y, w: Math.max(...xs) - x + margin, h: Math.max(...ys) - y + margin };
}
function sheetPad() {
  const s = $("#sheet");
  const visible = !s.hidden && !s.classList.contains("collapsed");
  return { t: 50, r: 55, b: (visible ? s.offsetHeight : 0) + 30, l: 30 };
}

function zoomAt(px, py, factor) {
  const r = rect();
  const ux = view.x + (px / r.width) * view.w;
  const uy = view.y + (py / r.height) * view.h;
  const nw = Math.min(Math.max(view.w / factor, MIN_W), MAX_W);
  const nh = nw * (r.height / r.width);
  view.x = ux - (px / r.width) * nw;
  view.y = uy - (py / r.height) * nh;
  view.w = nw;
  applyView();
}

/* Gère le déplacement à un doigt et le zoom à deux doigts */
const pointers = new Map();
let moved = 0, pinchDist = 0;
svg.addEventListener("pointerdown", (e) => {
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moved = 0;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
  cancelAnimationFrame(anim);
});
svg.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const cur = { x: e.clientX, y: e.clientY };
  pointers.set(e.pointerId, cur);
  const r = rect();
  if (pointers.size === 1) {
    const dx = cur.x - prev.x, dy = cur.y - prev.y;
    moved += Math.abs(dx) + Math.abs(dy);
    view.x -= (dx / r.width) * view.w;
    view.y -= (dy / r.height) * view.h;
    applyView();
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / pinchDist);
    pinchDist = d;
    moved += 10;
  }
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDist = 0;
};
svg.addEventListener("pointerup", (e) => {
  endPointer(e);
  if (moved < 6) onMapTap(e);
});
svg.addEventListener("pointercancel", endPointer);
svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  const r = rect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15);
}, { passive: false });

$("#zoomIn").onclick = () => { const r = rect(); zoomAt(r.width / 2, r.height / 2, 1.35); };
$("#zoomOut").onclick = () => { const r = rect(); zoomAt(r.width / 2, r.height / 2, 1 / 1.35); };
$("#locateBtn").onclick = () => {
  if (nav) fitRoute();
  else fitBox({ x: 230, y: 250, w: 700, h: 760 }, sheetPad());
};

new ResizeObserver(() => { applyView(); if (nav) fitRoute(false); }).observe(svg);

/* Ouvre un lieu quand on touche son bâtiment */
function onMapTap(e) {
  const target = document.elementFromPoint(e.clientX, e.clientY);
  const pin = target && target.closest(".bpin");
  const n = pin ? pin.dataset.n : target && target.classList.contains("bldg") ? target.dataset.n : null;
  if (!n) return;
  const place = PLACES.find((p) => p.b === n);
  if (place) { if (nav) stopNavigation(); showPlace(place.id); }
  else toast(`Bâtiment ${n}`);
}

/* Crée les chemins puis calcule l'itinéraire */
const graph = (() => {
  const nodes = [];
  const adj = [];
  const add = (p) => { nodes.push(p); adj.push([]); return nodes.length - 1; };
  const link = (a, b) => { const w = dist(nodes[a], nodes[b]); adj[a].push({ to: b, w }); adj[b].push({ to: a, w }); };
  const lineOf = [];
  MAP.roads.forEach(([, color, p], li) => {
    if (color !== "#fff") return;
    let prev = null;
    for (let i = 0; i < p.length - 1; i++) {
      const a = { x: p[i][0], y: p[i][1] }, b = { x: p[i + 1][0], y: p[i + 1][1] };
      const n = Math.max(1, Math.ceil(dist(a, b) / 6));
      for (let k = i === 0 ? 0 : 1; k <= n; k++) {
        const id = add({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
        lineOf[id] = li;
        if (prev !== null) link(prev, id);
        prev = id;
      }
    }
  });
  // Ajoute le chemin autour de la pelouse
  const { cx, cy, r } = MAP.lawnCircle;
  let first = null, prevC = null;
  for (let k = 0; k < 72; k++) {
    const t = (k / 72) * 2 * Math.PI;
    const id = add({ x: cx + (r + 6) * Math.cos(t), y: cy + (r + 6) * Math.sin(t) });
    lineOf[id] = -1;
    if (prevC !== null) link(prevC, id); else first = id;
    prevC = id;
  }
  link(prevC, first);
  // Relie les chemins qui se rejoignent
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++)
      if (lineOf[i] !== lineOf[j] && dist(nodes[i], nodes[j]) < 7) link(i, j);
  return { nodes, adj };
})();

function nearestNode(p) {
  let best = 0, bd = Infinity;
  graph.nodes.forEach((n, i) => { const d = dist(p, n); if (d < bd) { bd = d; best = i; } });
  return best;
}

function dijkstra(src, dst = -1) {
  const D = new Float64Array(graph.nodes.length).fill(Infinity);
  const prev = new Int32Array(graph.nodes.length).fill(-1);
  const done = new Uint8Array(graph.nodes.length);
  D[src] = 0;
  const heap = [[0, src]];
  const push = (it) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop();
    if (done[u]) continue;
    done[u] = 1;
    if (u === dst) break;
    for (const e of graph.adj[u]) if (d + e.w < D[e.to]) { D[e.to] = d + e.w; prev[e.to] = u; push([D[e.to], e.to]); }
  }
  return { D, prev };
}
function pathTo(prev, dst) {
  const path = [];
  for (let c = dst; c !== -1; c = prev[c]) path.unshift(graph.nodes[c]);
  return path;
}

/* Simplifie le tracé */
function simplify(p) {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = out[out.length - 1], b = p[i], c = p[i + 1];
    if (Math.abs(angleDiff(heading(a, b), heading(b, c))) > 8) out.push(b);
  }
  out.push(p[p.length - 1]);
  return out;
}

/* Trouve le meilleur itinéraire */
function computeRoute(place) {
  // Cherche les points d'accès proches du bâtiment
  const b = place.building;
  const reach = b ? Math.max(b.l, b.w) / 2 + 28 : 40;
  let doors = graph.nodes.map((n, i) => (dist(n, place) < reach ? i : -1)).filter((i) => i >= 0);
  if (!doors.length) doors = [nearestNode(place)];
  let best = null;
  MAP.entrances.forEach((en) => {
    const { D, prev } = dijkstra(nearestNode(en));
    doors.forEach((d) => {
      const len = D[d] + dist(graph.nodes[d], place) * 0.5;
      if (len < Infinity && (!best || len < best.len)) best = { len, path: pathTo(prev, d), entrance: en };
    });
  });
  const p = simplify(best.path);
  p.unshift({ x: best.entrance.x, y: best.entrance.y });
  return { pts: p, entrance: best.entrance };
}

/* Prépare les indications de marche */
function buildSteps(p, startLabel) {
  const segs = [];
  for (let i = 0; i < p.length - 1; i++) {
    const d = dist(p[i], p[i + 1]);
    if (d > 1) segs.push({ d, h: heading(p[i], p[i + 1]), from: i, to: i + 1 });
  }
  const steps = [{ dir: "start", d: 0, from: segs[0].from, to: segs[0].to }];
  let lastH = segs[0].h;
  segs.forEach((s, k) => {
    const delta = angleDiff(lastH, s.h);
    if (k > 0 && Math.abs(delta) > 40 && steps[steps.length - 1].d > 12)
      steps.push({ dir: delta > 0 ? "right" : "left", d: 0, from: s.from, to: s.to });
    const cur = steps[steps.length - 1];
    cur.d += s.d; cur.to = s.to;
    lastH = s.h;
  });
  for (let i = steps.length - 1; i > 0; i--)
    if (steps[i].d < 18) { steps[i - 1].d += steps[i].d; steps[i - 1].to = steps[i].to; steps.splice(i, 1); }

  return steps.map((s, i) => {
    const last = i === steps.length - 1 && i > 0;
    const side = s.dir === "right" ? "droite" : "gauche";
    let text;
    if (s.dir === "start") text = `Depuis ${startLabel}, avancez tout droit${steps.length === 1 ? " jusqu'au bâtiment indiqué" : ""}`;
    else if (last) text = i === 1 ? `Tournez à ${side} jusqu'au bâtiment indiqué` : "Continuez jusqu'au bâtiment indiqué";
    else text = i === 1 ? `Tournez à ${side} vers l'allée centrale` : `Tournez à ${side} dans l'allée`;
    const icon = s.dir === "start" ? "up" : last && i > 1 ? "up" : s.dir;
    return { icon, text, dist: round10(toMeters(s.d)), from: s.from, to: s.to };
  });
}

/* Sélectionne un lieu et affiche l'itinéraire */
let nav = null;

function setSelected(place) {
  const layer = $("#selLayer");
  layer.innerHTML = "";
  svg.querySelectorAll(".bldg.sel").forEach((b) => b.classList.remove("sel"));
  svg.querySelectorAll(".bpin").forEach((p) => p.style.display = place && p.dataset.n === place.b ? "none" : "");
  if (!place) return;
  svg.querySelectorAll(`.bldg[data-n="${place.b}"]`).forEach((b) => b.classList.add("sel"));
  const g = el("g", { class: "scale-pin sel-marker", "data-x": place.x, "data-y": place.y }, layer);
  // Place la pointe du marqueur sur le bâtiment
  el("path", { d: "M-6 -10 L0 0 L6 -10 Z", fill: "#f59e0b" }, g);
  el("circle", { cy: -22, r: 15, fill: "#f59e0b", stroke: "#fff", "stroke-width": 2.5, filter: "url(#pinShadow)" }, g);
  const t = el("text", { class: "sel-text", y: -17.5 }, g);
  t.textContent = place.b || place.code;
  applyView();
}

function drawRoute() {
  const layer = $("#routeLayer");
  layer.innerHTML = "";
  if (!nav) return;
  const sw = Math.max(4, 4.5 * pinScale);
  el("polyline", { points: nav.pts.map((p) => `${p.x},${p.y}`).join(" "), fill: "none", stroke: "#2f6bff", "stroke-width": sw, "stroke-dasharray": `${sw * 2.4} ${sw * 1.6}`, "stroke-linejoin": "round", class: "route-dash" }, layer);
  const s = nav.steps[nav.active];
  el("polyline", { points: nav.pts.slice(s.from, s.to + 1).map((p) => `${p.x},${p.y}`).join(" "), fill: "none", stroke: "#2f6bff", "stroke-width": sw * 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, layer);
  const st = nav.pts[0], q = 7 * pinScale;
  el("rect", { x: st.x - q, y: st.y - q, width: 2 * q, height: 2 * q, rx: 2 * pinScale, fill: "#2f6bff", stroke: "#fff", "stroke-width": 2 * pinScale }, layer);
}

function startNavigation(id) {
  const place = byId(id);
  addRecent(id);
  const { pts: p, entrance } = computeRoute(place);
  const steps = buildSteps(p, entrance.label);
  const total = steps.reduce((s, x) => s + x.dist, 0);
  nav = { place, pts: p, steps, total, minutes: Math.max(1, Math.round(total / 45)), active: 0 };
  switchTab("carte");
  setSelected(place);
  renderNavSheet();
  drawRoute();
  requestAnimationFrame(() => fitRoute());
}
function fitRoute(animate = true) {
  if (!nav) return;
  fitBox(bboxOf([...nav.pts, { x: nav.place.x, y: nav.place.y - 40 }], 25), sheetPad(), animate);
}
function stopNavigation() {
  nav = null;
  $("#routeLayer").innerHTML = "";
  setSelected(null);
  hideSheet();
}

/* Redessine l'itinéraire à chaque zoom */
const _apply = applyView;
applyView = function () { _apply(); if (nav) drawRoute(); };

/* Panneau du bas */
const sheet = $("#sheet");
function openSheet(html) {
  $("#sheetContent").innerHTML = html;
  sheet.hidden = false;
  sheet.classList.remove("collapsed");
}
function hideSheet() { sheet.hidden = true; }
$("#sheetHandle").onclick = () => {
  sheet.classList.toggle("collapsed");
  setTimeout(() => (nav ? fitRoute() : null), 260);
};

function renderNavSheet() {
  const n = nav;
  openSheet(`
    <div class="sheet-head">
      <div class="titles">
        <p class="eyebrow">NAVIGATION ACTIVE</p>
        <h2 class="sheet-title">${n.place.name}</h2>
      </div>
      <div class="eta"><strong>~${n.minutes}</strong><span>min</span></div>
      <button class="close-btn" id="stopNav" aria-label="Arrêter">${ICONS.close}</button>
    </div>
    <ol class="steps">
      ${n.steps.map((s, i) => `
        <li class="step ${i === 0 ? "active" : ""}" data-i="${i}">
          <span class="step-ic">${ICONS[s.icon]}</span>
          <span class="step-text">${s.text}</span>
          <span class="step-dist">${s.dist} m</span>
        </li>`).join("")}
    </ol>
    <div class="total"><span>Distance totale</span><strong>${n.total} m</strong></div>
  `);
  $("#stopNav").onclick = stopNavigation;
  document.querySelectorAll(".step").forEach((li) => (li.onclick = () => {
    nav.active = +li.dataset.i;
    document.querySelectorAll(".step").forEach((x, k) => x.classList.toggle("active", k === nav.active));
    drawRoute();
  }));
}

function showPlace(id, roomHit = null) {
  if (nav) stopNavigation();
  const p = byId(id);
  const st = TYPE_STYLE[p.type];
  const isFav = favorites.includes(id);
  addRecent(id);
  switchTab("carte");
  setSelected(p);
  openSheet(`
    <div class="sheet-head">
      <span class="tile ${st.cls}">${st.icon}</span>
      <div class="titles">
        <p class="eyebrow">LIEU SÉLECTIONNÉ · BÂT. ${p.b}</p>
        <h2 class="sheet-title">${p.name}</h2>
        <div class="detail-meta"><span>${p.desc}</span></div>
      </div>
      <button class="close-btn" id="closeDetail" aria-label="Fermer">${ICONS.close}</button>
    </div>
    ${p.rooms.length ? `<p class="section-label">SALLES</p>
      <div class="rooms">${p.rooms.map((r) => `<span class="chip ${r === roomHit ? "hit" : ""}">${r}</span>`).join("")}</div>` : ""}
    <div class="actions">
      <button class="btn-primary" id="goBtn">${ICONS.route} Itinéraire</button>
      <button class="btn-square icon-btn star ${isFav ? "on" : ""}" id="favBtn" aria-label="Favori">${ICONS.star}</button>
    </div>
  `);
  $("#closeDetail").onclick = () => { hideSheet(); setSelected(null); };
  $("#goBtn").onclick = () => startNavigation(id);
  $("#favBtn").onclick = (e) => { toggleFav(id); e.currentTarget.classList.toggle("on"); };
  requestAnimationFrame(() => fitBox(bboxOf([{ x: p.x, y: p.y - 40 }, { x: p.x, y: p.y }], 120), sheetPad()));
}

/* Recherche */
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’]/g, " ").trim();

function search(query) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const out = [];
  PLACES.forEach((p) => {
    const room = p.rooms.find((r) => words.every((w) => norm(r).includes(w)) || norm(r).replace(/\s/g, "").includes(q.replace(/\s/g, "")));
    const hay = norm([p.name, p.code, p.desc, `bat ${p.b} batiment ${p.b}`, ...(p.keywords || []), ...p.rooms].join(" "));
    let score = 0;
    if (norm(p.name).startsWith(q) || norm(p.code) === q || q === p.b) score = 3;
    else if (room) score = 2;
    else if (words.every((w) => hay.includes(w))) score = 1;
    if (score) out.push({ place: p, room, score });
  });
  return out.sort((a, b) => b.score - a.score);
}

function itemHTML(p, { recent = false, room = null } = {}) {
  const st = TYPE_STYLE[p.type];
  const fav = favorites.includes(p.id);
  const desc = room ? `<b>${room}</b> · ${p.desc}` : p.desc;
  return `
    <li class="place" data-id="${p.id}" ${room ? `data-room="${room}"` : ""}>
      <span class="tile ${st.cls}">${st.icon}</span>
      <div class="place-body">
        <div class="place-name"><span class="nm">${p.name}</span>${recent ? ICONS.clock : ""}</div>
        <div class="place-sub"><span class="code ${st.cls}">${p.code}</span><span class="place-desc">${desc}</span></div>
      </div>
      <button class="icon-btn star ${fav ? "on" : ""}" data-act="fav" aria-label="Favori">${ICONS.star}</button>
      <button class="icon-btn go" data-act="go" aria-label="Itinéraire">${ICONS.go}</button>
    </li>`;
}

function renderSearch() {
  const q = $("#searchInput").value;
  const box = $("#searchResults");
  if (!q.trim()) {
    const rec = recents.map(byId).filter(Boolean);
    box.innerHTML = `
      ${rec.length ? `<p class="section-label">RECHERCHES RÉCENTES</p>
        <ul class="place-list">${rec.map((p) => itemHTML(p, { recent: true })).join("")}</ul>` : ""}
      <p class="section-label">TOUS LES LIEUX</p>
      <ul class="place-list">${PLACES.map((p) => itemHTML(p)).join("")}</ul>`;
    return;
  }
  const res = search(q);
  box.innerHTML = res.length
    ? `<p class="section-label">RÉSULTATS (${res.length})</p>
       <ul class="place-list">${res.map((r) => itemHTML(r.place, { room: r.room })).join("")}</ul>`
    : `<div class="empty">${ICONS.search}Aucun lieu ne correspond à « ${q.replace(/</g, "&lt;")} »</div>`;
}

function renderFavs() {
  const favs = favorites.map(byId).filter(Boolean);
  $("#favResults").innerHTML = favs.length
    ? `<p class="section-label">MES LIEUX (${favs.length})</p><ul class="place-list">${favs.map((p) => itemHTML(p)).join("")}</ul>`
    : `<div class="empty">${ICONS.star}Aucun favori pour l'instant.<br>Touchez l'étoile d'un lieu pour l'ajouter ici.</div>`;
}

function onListClick(e) {
  const li = e.target.closest(".place");
  if (!li) return;
  const id = li.dataset.id;
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "fav") return toggleFav(id);
  if (act === "go") return startNavigation(id);
  showPlace(id, li.dataset.room || null);
}
$("#searchResults").addEventListener("click", onListClick);
$("#favResults").addEventListener("click", onListClick);
$("#searchInput").addEventListener("input", renderSearch);

function toggleFav(id) {
  favorites = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
  store.set("lomb_favs", favorites);
  toast(favorites.includes(id) ? "Ajouté aux favoris" : "Retiré des favoris");
  renderSearch(); renderFavs();
}
function addRecent(id) {
  recents = [id, ...recents.filter((r) => r !== id)].slice(0, 3);
  store.set("lomb_recents", recents);
}

/* Onglets */
function switchTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.dataset.view === name));
  if (name === "carte") requestAnimationFrame(applyView);
  if (name === "recherche") renderSearch();
  if (name === "favoris") renderFavs();
}
document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => switchTab(t.dataset.tab)));

const openSearch = () => { switchTab("recherche"); setTimeout(() => $("#searchInput").focus(), 50); };
$("#mapSearch").onclick = openSearch;
$("#mapSearch").onkeydown = (e) => e.key === "Enter" && openSearch();
$("#infoBtn").onclick = () => toast("Campus Lombarderie · UFR Sciences et Techniques · Nantes Université");

/* Initialisation */
drawMap();
renderSearch();
renderFavs();
requestAnimationFrame(() => fitBox({ x: 200, y: 230, w: 720, h: 560 }, { t: 0, r: 0, b: 0, l: 0 }, false));
