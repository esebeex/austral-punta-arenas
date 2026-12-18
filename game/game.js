// Austral — Punta Arenas: prototipo top-down (estilo años 90) sobre datos reales de OpenStreetMap.
// Mundo en metros: x = este, y = sur. Origen = Plaza Muñoz Gamero.
"use strict";
const M = window.MAP;
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
const mini = document.getElementById("mini"), mctx = mini.getContext("2d");
const $calle = document.getElementById("calle"), $hud = document.getElementById("hud"),
      $msg = document.getElementById("msg"), $ayuda = document.getElementById("ayuda");

// ---------------------------------------------------------------- índice espacial
const CELL = 50;
const [BX0, BY0, BX1, BY1] = M.bounds;
const GW = Math.ceil((BX1 - BX0) / CELL) + 1, GH = Math.ceil((BY1 - BY0) / CELL) + 1;
function makeGrid() { return new Map(); }
function gAdd(grid, x0, y0, x1, y1, idx) {
  const i0 = Math.max(0, Math.floor((x0 - BX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - BX0) / CELL));
  const j0 = Math.max(0, Math.floor((y0 - BY0) / CELL)), j1 = Math.min(GH - 1, Math.floor((y1 - BY0) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * GW + i; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(idx);
  }
}
let stampN = 1;
function gQuery(grid, stamps, x0, y0, x1, y1, out) {
  const s = ++stampN; out.length = 0;
  const i0 = Math.max(0, Math.floor((x0 - BX0) / CELL)), i1 = Math.min(GW - 1, Math.floor((x1 - BX0) / CELL));
  const j0 = Math.max(0, Math.floor((y0 - BY0) / CELL)), j1 = Math.min(GH - 1, Math.floor((y1 - BY0) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const a = grid.get(j * GW + i); if (!a) continue;
    for (const idx of a) if (stamps[idx] !== s) { stamps[idx] = s; out.push(idx); }
  }
  return out;
}
function bbox(p) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

const DRIV = new Set(M.drivable);
const roads = M.roads.map(r => ({ ...r, w: M.roadW[r.k] || 6, d: DRIV.has(r.k), bb: bbox(r.p) }));
const roadGrid = makeGrid(), roadSt = new Int32Array(roads.length);
roads.forEach((r, i) => gAdd(roadGrid, r.bb[0] - 10, r.bb[1] - 10, r.bb[2] + 10, r.bb[3] + 10, i));

const blds = M.buildings.map(b => {
  const bb = bbox(b.p); let a = 0;
  for (let i = 0; i < b.p.length; i++) { const p = b.p[i], q = b.p[(i + 1) % b.p.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return { ...b, bb, cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2, ccw: a > 0 };
});
const bGrid = makeGrid(), bSt = new Int32Array(blds.length + 5000); // + espacio para sólidos agregados (bencineras, etc.)
// agrega un sólido (polígono) a la colisión del mundo; extra = propiedades (tipoFijo, nombre para interiores.js, pilar...)
function agregarSolido(p, h, extra) { const bb = bbox(p); let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }
  const b = Object.assign({ p, h: h || 0, bb, cx: (bb[0] + bb[2]) / 2, cy: (bb[1] + bb[3]) / 2, ccw: a > 0, extra: true }, extra || {});
  blds.push(b); gAdd(bGrid, bb[0], bb[1], bb[2], bb[3], blds.length - 1); return b; }
blds.forEach((b, i) => gAdd(bGrid, b.bb[0], b.bb[1], b.bb[2], b.bb[3], i));

const areas = M.areas.map(a => ({ ...a, bb: bbox(a.p) }));
const aGrid = makeGrid(), aSt = new Int32Array(areas.length);
areas.forEach((a, i) => gAdd(aGrid, a.bb[0], a.bb[1], a.bb[2], a.bb[3], i));
const seaBB = bbox(M.sea);

const trees = M.trees || [];
const tGrid = makeGrid(), tSt = new Int32Array(trees.length);
trees.forEach((t, i) => gAdd(tGrid, t[0], t[1], t[0], t[1], i));

// puntos de interés
const POI_ICON = { museo: "🏛️", hito: "⭐", mirador: "🔭", palacio: "🏰", monumento: "🗿", iglesia: "⛪",
  hospital: "🏥", carabineros: "🚓", bomberos: "🚒", educacion: "🎓", bus: "🚌", cine: "🎭", gobierno: "🏛️",
  tienda: "🛍️", bencina: "⛽", mall: "🛍️", super: "🛒", estadio: "🏟️", deporte: "🏀", plaza: "🌳",
  cementerio: "✝️", comida: "🍴", hotel: "🛏️" };
const POI_TOP = new Set(["museo", "hito", "mirador", "palacio", "monumento", "mall", "estadio", "cementerio", "hospital", "gobierno"]);
const pois = (M.pois || []).filter(p => p.n);
const pGrid = makeGrid(), pSt = new Int32Array(pois.length);
pois.forEach((p, i) => gAdd(pGrid, p.x, p.y, p.x, p.y, i));
const barrios = M.barrios || [];
// cauces abiertos: índice de segmentos para detectar caídas (salvo sobre puentes/calles)
const rivSegs = [], rGrid = makeGrid();
for (const r of M.rivers) { if (r.u) continue; for (let i = 1; i < r.p.length; i++) {
  const s = { a: r.p[i - 1], b: r.p[i], r }; rivSegs.push(s);
  gAdd(rGrid, Math.min(s.a[0], s.b[0]) - 8, Math.min(s.a[1], s.b[1]) - 8, Math.max(s.a[0], s.b[0]) + 8, Math.max(s.a[1], s.b[1]) + 8, rivSegs.length - 1);
} }
const rSt = new Int32Array(rivSegs.length), rTmp = [], rdTmp = [];
function enCauce(x, y, margen = 0.3) { // dentro del cauce abierto (sin mirar calles)
  gQuery(rGrid, rSt, x, y, x, y, rTmp);
  for (const i of rTmp) {
    const s = rivSegs[i], [qx, qy] = nearestOnSeg(x, y, s.a[0], s.a[1], s.b[0], s.b[1]);
    const ext = s.r.t === "canal" ? 0 : s.r.d * 0.9;
    if (Math.hypot(qx - x, qy - y) < s.r.w / 2 + ext + margen) return true;
  }
  return false;
}
window.enCauce = enCauce; window.pip = pip;
function segCruza(a, b, c, d) { // ¿se cortan los segmentos ab y cd?
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
// Muelles: están dentro del polígono del mar pero se puede caminar/manejar sobre ellos.
//  - calles k === "pier" (6 muelles menores; en 3D su cubierta va a +1,2 m y heightAt NO la suma: ribbon() ya la suma)
//  - el Muelle Arturo Prat (área "pier" que contiene (75, 750); cubierta 3D a 3,2 m en ciudad_extra.js)
// Las otras áreas "pier" (Loreto y Stubenrauch) son ruinas de pilotes sin cubierta: ahí sí te caes al Estrecho.
const MUELLES = [], PRAT_ALTO = 3.2;
for (const r of roads) if (r.k === "pier") MUELLES.push({ bb: [r.bb[0] - 4, r.bb[1] - 4, r.bb[2] + 4, r.bb[3] + 4], linea: r.p, alto: 0 });
const PRAT = areas.find(a => a.k === "pier" && a.p.length > 3 && pip(75, 750, a.p)) || null;
if (PRAT) MUELLES.push({ bb: PRAT.bb, poly: PRAT.p, alto: PRAT_ALTO });
function enMuelle(x, y) { // devuelve el muelle bajo (x, y) o null
  for (const m of MUELLES) {
    if (x < m.bb[0] || x > m.bb[2] || y < m.bb[1] || y > m.bb[3]) continue;
    if (m.poly) { if (pip(x, y, m.poly)) return m; continue; }
    for (let v = 1; v < m.linea.length; v++) { const [qx, qy] = nearestOnSeg(x, y, m.linea[v - 1][0], m.linea[v - 1][1], m.linea[v][0], m.linea[v][1]); if (Math.hypot(qx - x, qy - y) < 3.5) return m; }
  }
  return null;
}
window.enMuelle = enMuelle;
function alAgua(x, y) { return inSea(x, y) && !enMuelle(x, y); } // mar de verdad (no la cubierta de un muelle)
function enRio(x, y) {
  gQuery(rGrid, rSt, x, y, x, y, rTmp);
  for (const i of rTmp) {
    const s = rivSegs[i], [qx, qy] = nearestOnSeg(x, y, s.a[0], s.a[1], s.b[0], s.b[1]);
    if (Math.hypot(qx - x, qy - y) < s.r.w / 2 - 0.6) {
      // ¿hay una calle/puente encima?
      gQuery(roadGrid, roadSt, x - 1, y - 1, x + 1, y + 1, rdTmp);
      for (const j of rdTmp) { const rd = roads[j]; if (!rd.d && !rd.b) continue;
        for (let v = 1; v < rd.p.length; v++) {
          const A = rd.p[v - 1], B = rd.p[v], [px, py] = nearestOnSeg(x, y, A[0], A[1], B[0], B[1]);
          // puente (r.b) o tramo que cruza el cauce: la vereda también es puente (2D la dibuja hasta w/2 + 2.5; 3D 3,2 m)
          let puente = !!rd.b;
          if (!puente) for (const i2 of rTmp) { const s2 = rivSegs[i2]; if (segCruza(A, B, s2.a, s2.b)) { puente = true; break; } }
          if (Math.hypot(px - x, py - y) < rd.w / 2 + (puente ? (rd.d ? 3.4 : 1.2) : 0.5)) return null;
        } }
      return s.r;
    }
  }
  return null;
}
// relieve
const DEM = M.dem;
function heightAt(x, y) {
  if (!DEM) return 0;
  const fx = Math.max(0, Math.min(DEM.w - 1.001, (x - DEM.x0) / DEM.step)), fy = Math.max(0, Math.min(DEM.h - 1.001, (y - DEM.y0) / DEM.step));
  const i = Math.floor(fx), j = Math.floor(fy);
  const tx = fx - i, ty = fy - j, z = DEM.z, w = DEM.w, k = j * w + i;
  // misma triangulación que la malla 3D (diagonal (0,1)-(1,0)): calles y terreno coinciden exactamente
  const z00 = z[k], z10 = z[k + 1], z01 = z[k + w], z11 = z[k + w + 1];
  let h = tx + ty <= 1 ? z00 + (z10 - z00) * tx + (z01 - z00) * ty
                       : z11 + (z01 - z11) * (1 - tx) + (z10 - z11) * (1 - ty);
  // celdas de costa (algún nodo es mar = 0): en tierra firme no bajar del nivel de la orilla
  if (h < 1.6 && !inSea(x, y)) h = Math.max(h, 1.6); // tierra firme: nunca bajo el nivel de la orilla (continuo)
  else if (PRAT && h < PRAT_ALTO && x >= PRAT.bb[0] && x <= PRAT.bb[2] && y >= PRAT.bb[1] && y <= PRAT.bb[3] && pip(x, y, PRAT.p) && inSea(x, y)) h = PRAT_ALTO; // cubierta del Muelle Prat
  return h;
}
window.heightAt = heightAt; window.inSea = inSea;
// sombreado del relieve para la vista 2D
let hillshade = null;
if (DEM) {
  hillshade = document.createElement("canvas"); hillshade.width = DEM.w; hillshade.height = DEM.h;
  const hx = hillshade.getContext("2d"), im = hx.createImageData(DEM.w, DEM.h), z = DEM.z, w = DEM.w;
  for (let j = 0; j < DEM.h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, zl = z[k - (i > 0 ? 1 : 0)], zr = z[k + (i < w - 1 ? 1 : 0)], zu = z[k - (j > 0 ? w : 0)], zd = z[k + (j < DEM.h - 1 ? w : 0)];
    const dx = (zr - zl) / (2 * DEM.step), dy = (zd - zu) / (2 * DEM.step);
    const shade = Math.max(0.55, Math.min(1.35, 1 + (dx * 0.6 + dy * 0.8) * -2.2)); // luz desde el NO
    const e = Math.min(1, z[k] / 220); // más alto = estepa más amarilla/café
    const r = (75 + e * 55) * shade, g = (90 + e * 30) * shade, b = (61 + e * 10) * shade;
    im.data.set([r, g, b, 255], k * 4);
  }
  hx.putImageData(im, 0, 0);
}

// semáforos (S), PARE (P) y pasos de cebra (C)
const SIG = (M.signals || []).map(([x, y, k]) => ({ x, y, k, ph: Math.random() * 20 }));
const nodeSig = new Map();
function nearestNodeFast(x, y, maxD) {
  let best = -1, bd = maxD * maxD;
  for (let i = 0; i < GN.length; i++) { const dx = GN[i][0] - x; if (dx > maxD || dx < -maxD) continue; const d = dx * dx + (GN[i][1] - y) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function initSignals() { for (const sg of SIG) {
  { // orientar según la calle más cercana
    const near = []; gQuery(roadGrid, roadSt, sg.x - 12, sg.y - 12, sg.x + 12, sg.y + 12, near);
    let bd = 144, w2 = 0;
    for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - sg.x) ** 2 + (qy - sg.y) ** 2;
      if (d < bd) { bd = d; sg.a = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]); sg.w = r.w; }
    } }
    if (sg.k !== "C" && sg.a !== undefined) {
      // ancho de la calle que cruza (la de mayor ángulo respecto a sg.a)
      for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
        const a2 = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]);
        const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
        if ((qx - sg.x) ** 2 + (qy - sg.y) ** 2 < 100 && Math.abs(Math.sin(a2 - sg.a)) > 0.6) w2 = Math.max(w2, r.w);
      } }
      // buscar puntos en la franja de vereda (borde de calzada + 0.6..2.4 m) alrededor del semáforo
      const segs = [];
      for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) segs.push([r.p[v - 1], r.p[v], r.w / 2]); }
      const clear = (px, py) => { let m = 1e9; for (const [A, B, hw] of segs) { const [qx, qy] = nearestOnSeg(px, py, A[0], A[1], B[0], B[1]); m = Math.min(m, Math.hypot(qx - px, qy - py) - hw); } return m; };
      const cand = [];
      for (let rad = 4; rad <= 18; rad += 1.5) for (let k = 0; k < 24; k++) {
        const ang = k / 24 * Math.PI * 2, px = sg.x + Math.cos(ang) * rad, py = sg.y + Math.sin(ang) * rad, c = clear(px, py);
        if (c > 0.6 && c < 2.4) cand.push([px, py, rad, ang]);
      }
      if (cand.length) {
        cand.sort((p, q) => p[2] - q[2]);
        const p1 = cand[0];
        let p2 = null, best = -1;
        for (const q of cand) { const d = Math.hypot(q[0] - p1[0], q[1] - p1[1]) - q[2] * 0.5; if (d > best) { best = d; p2 = q; } }
        sg.poles = sg.k === "S" && p2 && Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > 6 ? [[p1[0], p1[1]], [p2[0], p2[1]]] : [[p1[0], p1[1]]];
      }
    }
  }
  if (sg.k === "C") { // paso de cebra ya orientado
    const near = []; gQuery(roadGrid, roadSt, sg.x - 10, sg.y - 10, sg.x + 10, sg.y + 10, near);
    let bd = 100;
    for (const i of near) { const r = roads[i]; if (!r.d) continue; for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(sg.x, sg.y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - sg.x) ** 2 + (qy - sg.y) ** 2;
      if (d < bd) { bd = d; sg.a = Math.atan2(r.p[v][1] - r.p[v - 1][1], r.p[v][0] - r.p[v - 1][0]); sg.w = r.w; }
    } }
    continue;
  }
  const n = nearestNodeFast(sg.x, sg.y, 18);
  if (n >= 0) { nodeSig.set(n, sg); sg.node = n; }
} }
// fase: 0-8 s verde eje E-O, 8-10 amarillo, 10-18 verde eje N-S, 18-20 amarillo
let simT = 0;
function luz(sg, ejeNS) {
  if (sg.k !== "S") return "g";
  const t = (simT + sg.ph) % 20, a = ejeNS ? (t + 10) % 20 : t;
  return a < 8 ? "g" : a < 10 ? "y" : "r";
}
window.luzSemaforo = luz; window.SIG = SIG;

function currentBarrio(x, y) {
  let best = "", bd = 450 * 450;
  for (const b of barrios) { const d = (b.x - x) ** 2 + (b.y - y) ** 2; if (d < bd) { bd = d; best = b.n; } }
  if (Math.hypot(x, y) < 500) best = "Centro de Punta Arenas";
  return best;
}

// ---------------------------------------------------------------- colores
const AREA_COL = { park: "#4f7a3a", grass: "#587a42", wood: "#3a5530", pitch: "#5f9748", cemetery: "#6a7a5a",
  industrial: "#6b6660", parking: "#56565b", beach: "#c8b88a", water: "#2d5480", pier: "#7a6248" };
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const ROOF = M.roofs.map(hex2rgb);
const WALL = (M.walls || M.roofs).map(hex2rgb);
const SHADES = WALL.map(([r, g, b]) => { const a = []; for (let s = 0; s <= 10; s++) { const k = 0.35 + s * 0.05; a.push(`rgb(${r * k | 0},${g * k | 0},${b * k | 0})`); } return a; });
const ROOF_S = ROOF.map(([r, g, b]) => `rgb(${r},${g},${b})`);
const ROOF_L = ROOF.map(([r, g, b]) => `rgb(${Math.min(255, r * 1.18) | 0},${Math.min(255, g * 1.18) | 0},${Math.min(255, b * 1.18) | 0})`);
const LIGHT = [-0.6, -0.8]; // luz desde el noroeste

// ---------------------------------------------------------------- geometría
function pip(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function nearestOnSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [ax + dx * t, ay + dy * t];
}
// empuja un círculo fuera de un polígono. devuelve [nx, ny, prof] o null
function pushOut(x, y, r, p) {
  let best = 1e9, qx = 0, qy = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = nearestOnSeg(x, y, p[j][0], p[j][1], p[i][0], p[i][1]);
    const d = (ax - x) ** 2 + (ay - y) ** 2; if (d < best) { best = d; qx = ax; qy = ay; }
  }
  const d = Math.sqrt(best), inside = pip(x, y, p);
  if (!inside && d >= r) return null;
  if (d < 1e-6) return [1, 0, r];
  return inside ? [(qx - x) / d, (qy - y) / d, d + r] : [(x - qx) / d, (y - qy) / d, r - d];
}
const tmpB = [];
function collideWorld(x, y, r) { // devuelve corrección total [dx,dy,normalx,normaly] o null
  gQuery(bGrid, bSt, x - r, y - r, x + r, y + r, tmpB);
  let cx = 0, cy = 0, hit = null;
  for (const i of tmpB) {
    const b = blds[i];
    if (x + r < b.bb[0] || x - r > b.bb[2] || y + r < b.bb[1] || y - r > b.bb[3]) continue;
    const res = pushOut(x + cx, y + cy, r, b.p);
    if (res) { cx += res[0] * res[2]; cy += res[1] * res[2]; hit = res; }
  }
  return hit ? [cx, cy, hit[0], hit[1]] : null;
}
function inSea(x, y) {
  if (x < seaBB[0] || y < seaBB[1] || y > seaBB[3]) return false;
  return pip(x, y, M.sea);
}

// ---------------------------------------------------------------- grafo de calles (tráfico)
const GN = M.graph.n, OUT = GN.map(() => []);
M.graph.e.forEach(([a, b, o]) => { OUT[a].push(b); if (!o) OUT[b].push(a); });
const ONEWAY = new Set(M.graph.e.filter(e => e[2]).map(e => e[0] + "," + e[1]));
initSignals();
function nearestNode(x, y, maxD = 200) {
  let best = -1, bd = maxD * maxD;
  for (let i = 0; i < GN.length; i++) {
    if (!OUT[i].length) continue;
    const d = (GN[i][0] - x) ** 2 + (GN[i][1] - y) ** 2; if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// ---------------------------------------------------------------- entidades
// colores observados en Street View: mayoría blanco, plata, gris, negro; algo de azul y rojo
const CAR_COLS = ["#f2f2f0", "#f2f2f0", "#eeeeea", "#b9bcc0", "#b9bcc0", "#8a8f96", "#5d6166", "#1c1d20", "#1c1d20",
  "#24406e", "#2e5fa8", "#9b1f1f", "#c8312b", "#6b5a45", "#3a5a40"];
const cars = [], peds = [], parts = [];
function newCar(x, y, a, col) {
  return { x, y, a, vx: 0, vy: 0, av: 0, col: col || CAR_COLS[Math.random() * CAR_COLS.length | 0],
    L: 4.4, W: 1.9, hp: 100, npc: false, burn: 0, dead: false, stun: 0 };
}
const START = { x: 18, y: -6 };
const player = { x: START.x, y: START.y, a: 0, car: null, walk: 0, jz: 0, vz: 0 }; // jz = altura del salto
function placeStartCar() {
  const n = nearestNode(START.x + 25, START.y);
  const nb = OUT[n][0];
  const a = Math.atan2(GN[nb][1] - GN[n][1], GN[nb][0] - GN[n][0]);
  const c = newCar(GN[n][0] - Math.sin(a) * 3.2, GN[n][1] + Math.cos(a) * 3.2, a, "#c8312b");
  c.parked = true; cars.push(c);
}

// tráfico
// colectivos reales de Punta Arenas (capturas con ficha de línea/patente/empresa, investigacion/ carpeta de fotos del usuario):
// 8 líneas de verdad, cada una con su auto, color y letrero de techo tal cual se ven en la calle (nada inventado).
const COLECTIVOS_REAL = [
  { n: "011", col: "#1b2030", tipo: "sedan", bg: "#f4f4f0", fg: "#141414" }, // Chevrolet Optra azul marino — Tacopa
  { n: "12", col: "#121214", tipo: "chico", bg: "#1a7a34", fg: "#ffffff" },  // Chevrolet Chevy negro — Libertad
  { n: "14", col: "#121214", tipo: "sedan", bg: "#101010", fg: "#ffd34a" }, // Renault Symbol negro — Libertad
  { n: "111", col: "#3a3d42", tipo: "hatch", bg: "#f4f4f0", fg: "#c81e1e" }, // Hyundai Accent gris carbón — Esfuerzo y Unidad
  { n: "120", col: "#141416", tipo: "hatch", bg: "#e05a10", fg: "#ffffff" }, // Chevrolet Corsa negro — Los Glaciares
  { n: "130", col: "#161a26", tipo: "sedan", bg: "#f4f4f0", fg: "#141414" }, // Chevrolet Optra azul oscuro — Los Glaciares
  { n: "220", col: "#4a4d52", tipo: "sedan", bg: "#c81e1e", fg: "#ffffff" }, // Nissan V16 gris grafito — Renacer
  { n: "300", col: "#121214", tipo: "hatch", bg: "#c81e1e", fg: "#ffffff" }, // Nissan V16 / Corsa negro — Esfuerzo y Unidad
  { n: "714", col: "#121214", tipo: "sedan", bg: "#e0c020", fg: "#141414" }, // Chevrolet Optra negro — Transportes Estrecho de Magallanes
];
window.COLECTIVOS_REAL = COLECTIVOS_REAL;
const NPC_MAX = 70;
function spawnNPC(near) {
  for (let tries = 0; tries < 40; tries++) {
    const i = Math.random() * GN.length | 0;
    if (!OUT[i].length) continue;
    const d = Math.hypot(GN[i][0] - near.x, GN[i][1] - near.y);
    if (d < 140 || d > 480) continue;
    const j = OUT[i][Math.random() * OUT[i].length | 0];
    const c = newCar(GN[i][0], GN[i][1], 0);
    Object.assign(c, { npc: true, from: i, to: j, t: 0, spd: 9 + Math.random() * 5, cur: 0 });
    { const r = Math.random(); // flota real de Punta Arenas
      if (r < 0.04) { c.serv = "micro"; c.L = 9; c.W = 2.5; c.col = "#d8232a"; c.spd = 8 + Math.random() * 2; }
      else if (r < 0.052) { c.serv = "interurbano"; c.L = 12; c.W = 2.55; c.col = "#6a1f8a"; c.spd = 9 + Math.random() * 2; } // bus interurbano morado
      else if (r < 0.08) { c.serv = "carab"; c.L = 4.7; c.col = "#13a03a"; }
      else if (r < 0.09) { c.serv = "pdi"; c.L = 4.7; c.col = "#f4f5f6"; }
      else if (r < 0.103) { c.serv = "samu"; c.L = 5.9; c.W = 2.0; c.col = "#d4e21a"; }
      else if (r < 0.115) { c.serv = "segciu"; c.L = 5.3; c.col = "#f3f4f4"; c.spd = 8 + Math.random() * 3; } // Seguridad Ciudadana (municipal)
      else if (r < 0.15) { c.serv = "taxi"; c.col = "#121214"; }
      else if (window.CAMIONES && r < 0.18) CAMIONES.armar(c, r < 0.155 ? "bomberos" : r < 0.17 ? "basurero" : "aljibe"); } // camiones (camiones.js)
    if (!c.serv && Math.random() < 0.14) { const L = COLECTIVOS_REAL[Math.random() * COLECTIVOS_REAL.length | 0]; c.colectivo = L.n; c.col = L.col; c.tipo = L.tipo; }
    c.a = Math.atan2(GN[j][1] - GN[i][1], GN[j][0] - GN[i][0]);
    cars.push(c); return;
  }
}
function lanePos(c) {
  const A = GN[c.from], B = GN[c.to];
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  const off = ONEWAY.has(c.from + "," + c.to) ? 0 : 1.8;
  return [A[0] + dx / L * c.t - dy / L * off, A[1] + dy / L * c.t + dx / L * off, Math.atan2(dy, dx), L];
}
function updateNPC(c, dt, focus) {
  if (c.carrera && window.CARRERA) return CARRERA.mover(c, dt); // rival de carrera callejera (derrape.js)
  if (c.persigue && c.stun > 1.2) c.stun = 1.2; // la patrulla se repone rápido de un choque
  if (c.stun > 0) { // aturdido por un choque: se desliza con la inercia del golpe y choca con lo que encuentre
    c.stun -= dt; c.cur = 0;
    const k = Math.exp(-2.6 * dt); c.vx *= k; c.vy *= k; c.av = (c.av || 0) * k;
    if (Math.abs(c.vx) + Math.abs(c.vy) > 0.05) { c.x += c.vx * dt; c.y += c.vy * dt; c.a += (c.av || 0) * dt; carCollide(c); }
    if (alAgua(c.x, c.y) || enRio(c.x, c.y)) { c.dead = true; c.sunk = true; c.npc = false; }
    c.volver = true; return;
  }
  if (c.volver) { // retoma la calle más cercana (no se teletransporta a su pista vieja atravesando casas)
    c.volver = false; c.vx = c.vy = 0;
    const [lx, ly] = lanePos(c);
    if (Math.hypot(lx - c.x, ly - c.y) > 4) { const n = nearestNode(c.x, c.y, 60);
      if (n >= 0 && OUT[n].length) { let bj = OUT[n][0], bd = -2; for (const j of OUT[n]) { const d = Math.cos(Math.atan2(GN[j][1] - GN[n][1], GN[j][0] - GN[n][0]) - c.a); if (d > bd) { bd = d; bj = j; } }
        c.from = n; c.to = bj; c.t = 0; } }
  }
  if (c.persigue && typeof updatePatrulla === "function") return updatePatrulla(c, dt); // Carabineros (vida.js)
  // ¿algo adelante?
  let want = c.spd;
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  const check = (ox, oy, ex = 0) => { // ex: largo extra (buses y camiones), para no parar encima
    const dx = ox - c.x, dy = oy - c.y, d0 = Math.hypot(dx, dy), d = Math.max(0.11, d0 - ex);
    if (d < 12 && d0 > 0.1) { const f = (dx * fx + dy * fy) / d0; if (f > 0.8) want = Math.min(want, Math.max(0, (d - (c.flaite ? 3.6 : 6)) * (c.flaite ? 2.4 : 1.5))); // el flaite va pegado al de adelante
      else if (f > 0.35 && d < 9 && !c.noCede && (c.cedeT || 0) < 4) { want = Math.min(want, Math.max(0, (d - 5) * 1.2)); cede = true; } } // otro auto cruzándose: frena
  };
  let cede = false;
  if (c.noCede === undefined) c.noCede = c.flaite ? Math.random() < 0.5 : Math.random() < 0.06; // algunos no respetan (y chocan)
  for (const o of cars) if (o !== c && !o.dead && (!o.parked || o.tapa) && !(c.pasaT > 0 && o === c.pasaA)) { const ali = Math.abs(Math.cos(o.a - c.a)); if (ali > 0.85 && Math.abs(-(o.x - c.x) * fy + (o.y - c.y) * fx) > 2.5) continue; check(o.x, o.y, Math.max(0, o.L / 2 - 2.2) * ali + Math.max(0, c.L / 2 - 2.2)); } // los estacionados no bloquean el tráfico
  const sg = nodeSig.get(c.to);
  if (sg) {
    const A = GN[c.from], B = GN[c.to], dist = Math.hypot(B[0] - A[0], B[1] - A[1]) - c.t;
    const ns = Math.abs(B[1] - A[1]) > Math.abs(B[0] - A[0]);
    if (c.pasaRojo === undefined) c.pasaRojo = c.flaite && Math.random() < 0.6; // más de la mitad de los flaites se pasa la roja
    if (sg.k === "S" && luz(sg, ns) !== "g" && dist > 3 && dist < 20 && !c.pasaRojo) want = Math.min(want, Math.max(0, (dist - 5) * 1.2));
    if (sg.k === "P" && dist < 14) want = Math.min(want, 3.5);
  }
  // reacciones de tránsito (transito.js): esperar detenido, frenar fuerte o arrancar
  if (c.esperaT > 0) { c.esperaT -= dt; want = 0; }
  if (c.frenaT > 0) { c.frenaT -= dt; want = Math.min(want, c.spd * 0.2); }
  if (c.arrancaT > 0) { c.arrancaT -= dt; want = Math.max(want, c.spd * 1.6); }
  c.cedeT = cede ? (c.cedeT || 0) + dt : 0; // si llevan 4 s cediéndose el paso mutuamente, uno avanza
  if (!player.car) check(player.x, player.y);
  for (const q of window.gente || []) if (q.estado === "cruza" && Math.abs(q.x - c.x) < 14 && Math.abs(q.y - c.y) < 14) check(q.x, q.y); // frena al que cruza
  if (c.flaite) { // bocinazo cuando lo frenan, acelera y frena brusco
    if (want < c.spd * 0.35 && (c.bocT = (c.bocT || 0) - dt) <= 0) { c.bocT = 2 + Math.random() * 3; if (window.SND && Math.hypot(c.x - focus.x, c.y - focus.y) < 60) SND.bocina(c, "toque"); }
    c.cur += Math.max(-20 * dt, Math.min(7 * dt, want - c.cur)) - Math.max(-12 * dt, Math.min(4 * dt, want - c.cur)); }
  c.frenando = want < c.cur - 0.5;
  c.cur += Math.max(-12 * dt, Math.min(4 * dt, want - c.cur));
  c.t += c.cur * dt;
  if (c.pasaT > 0) { // adelantando a un auto parado (taco.js): sale de la pista, pasa y vuelve
    c.pasaT -= dt; want = 6.5; const o = c.pasaA; if (c.pasaT <= 0 || !o || (c.x - o.x) * fx + (c.y - o.y) * fy > 6.5) { c.pasaT = 0; c.latD = 0; c.pasaA = null; } }
  let [tx, ty, ta, L] = lanePos(c);
  while (c.t >= L) {
    c.t -= L;
    const opts = OUT[c.to].filter(n => n !== c.from);
    const nxt = c.rutaN && c.rutaN.length ? c.rutaN.shift() : opts.length ? opts[Math.random() * opts.length | 0] : (OUT[c.to].length ? OUT[c.to][0] : c.from); // rutaN: bomberos en camino
    c.from = c.to; c.to = nxt;
    [tx, ty, ta, L] = lanePos(c);
  }
  if (c.latD || c.latO) { const dl = Math.max(-2.4 * dt, Math.min(2.4 * dt, ((c.latD || 0) - (c.latO || 0)) * 3 * dt)) * Math.min(1, c.cur / 2); c.latO = (c.latO || 0) + dl; if (!c.latD && Math.abs(c.latO) < 0.03) c.latO = 0; tx -= Math.sin(ta) * c.latO; ty += Math.cos(ta) * c.latO; ta += Math.atan2(dl / Math.max(dt, 1e-3), Math.max(3, c.cur)); }
  const k = Math.min(1, dt * 6);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
  let da = ta - c.a; da = Math.atan2(Math.sin(da), Math.cos(da)); c.a += da * Math.min(1, dt * 7);
  c.steerVis = Math.max(-1, Math.min(1, da * 2.5));
  c.vx = Math.cos(c.a) * c.cur; c.vy = Math.sin(c.a) * c.cur;
}

// ---------------------------------------------------------------- input
const keys = {};
addEventListener("keydown", e => {
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (e.ctrlKey || e.altKey || e.metaKey) return; // Ctrl+F, Ctrl+P, Ctrl+L son del navegador
  keys[e.code] = true;
  if (e.repeat) return;                           // mantener apretado no repite la acción
  if ((e.code === "KeyF" || e.code === "Enter") && !window.MENU_ABIERTO) toggleCar(); // con un menú abierto, Enter / ✕ es del menú
  if (e.code === "KeyH") $ayuda.style.display = $ayuda.style.display === "none" ? "" : "none";
  if (e.code === "KeyC") setView((view + 1) % 3);
  if (e.code === "KeyM") toggleMapa();
  if (e.code === "KeyV") abrirStreetView();
});
addEventListener("keyup", e => keys[e.code] = false);
addEventListener("blur", () => { for (const k in keys) keys[k] = false; }); // Alt+Tab o V con una tecla apretada
// Street View real del lugar donde estás (abre Google Maps en otra pestaña)
function abrirStreetView() {
  const f = player.car || player, a = player.car ? player.car.a : player.a;
  const [lat0, lon0] = M.origin, kx = Math.cos(lat0 * Math.PI / 180) * 111320;
  const lat = (lat0 - f.y / 110540).toFixed(6), lon = (lon0 + f.x / kx).toFixed(6);
  const heading = ((a * 180 / Math.PI + 90) % 360 + 360) % 360 | 0; // 0 = norte
  window.open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}&heading=${heading}`, "_blank");
}
// cámaras: 0 = desde arriba (2D), 1 = tercera persona, 2 = primera persona (3D)
const VIEW_N = ["DESDE ARRIBA", "TERCERA PERSONA", "PRIMERA PERSONA"];
let view = 0, look = { yaw: 0, pitch: 0 };
function setView(v) {
  if (v > 0 && !window.VISTA3D) { flash("3D cargando…", "#ffd84a"); return; }
  view = v; flash(VIEW_N[v], "#ffd84a");
  cv.style.display = v ? "none" : "";
  try { if (window.VISTA3D) window.VISTA3D.show(v > 0); }
  catch (e) { console.error(e); view = 0; cv.style.display = ""; flash("ERROR 3D"); } // sin pantalla negra si build() falla
  look.pitch = 0;
}
addEventListener("mousemove", e => {
  if (view && document.pointerLockElement) { look.yaw += e.movementX * 0.0025; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - e.movementY * 0.0025)); }
});
addEventListener("click", () => { if (view && !document.pointerLockElement) document.body.requestPointerLock?.()?.catch?.(() => {}); });
const K = (...c) => !mapaOn && c.some(k => keys[k]); // con el mapa abierto el personaje no recibe órdenes
const PADV = () => window.PAD && PAD.conectado && !mapaOn && !window.MENU_ABIERTO ? PAD : null; // mando (mando.js): ejes analógicos

function toggleCar() {
  if (player.car) {
    const c = player.car;
    if (Math.hypot(c.vx, c.vy) > 4) return;
    player.x = c.x + Math.sin(c.a) * 2.2; player.y = c.y - Math.cos(c.a) * 2.2;
    c.vx = c.vy = 0; c.parked = true; player.car = null; look.yaw = player.a = c.a; return;
  }
  let best = null, bd = 4.5;
  for (const c of cars) { if (c.dead) continue; const d = Math.hypot(c.x - player.x, c.y - player.y); if (d < bd) { bd = d; best = c; } }
  if (!best) return;
  if (best.npc) { // robo: el conductor sale arrancando
    peds.push({ x: best.x + Math.sin(best.a) * 2, y: best.y - Math.cos(best.a) * 2, a: 0, flee: 6, col: "#d9c26a" });
    best.npc = false; best.vx = Math.cos(best.a) * (best.cur || 0); best.vy = Math.sin(best.a) * (best.cur || 0);
    best.persigue = false; best.sirena = false; best.robado = true;
    flash("¡AUTO ROBADO!", "#ffd84a");
  }
  best.parked = false; player.car = best; look.yaw = best.a;
}

let msgT = 0;
// Avisos estilo GTA VI: en vez de un texto gigante al medio, un tinte suave en los bordes de la pantalla
// (rojo al atropellar o recibir daño, verde Carabineros cuando te buscan) y, si hace falta, un letrero chico arriba.
const $tinte = document.getElementById("tinte");
function tinte(col, fuerza = 0.5, dur = 0.9) { if (!$tinte) return;
  $tinte.style.transition = "none"; $tinte.style.background = `radial-gradient(ellipse at center, transparent 36%, ${col} 100%)`; $tinte.style.opacity = fuerza;
  void $tinte.offsetWidth; $tinte.style.transition = `opacity ${dur}s ease-out`; $tinte.style.opacity = 0; }
window.tinte = tinte;
const TINTES = [[/CUIDADO/, "#ff1a1a", 0.6, 0.9, false], [/CARABINEROS|DENUNCIADO|RECONOCIERON|DETENIDO|VIERON/, "#18d860", 0.8, 1.6, true],
  [/DESTRUIDO|HOSPITALIZADO|ROBADO|PERDISTE LA/, "#ff1a1a", 0.55, 1.3, true], [/LOS PERDISTE/, "#e8f4ff", 0.35, 1.6, true]];
function flash(t, col = "#ff4a3a") { const T = TINTES.find(x => x[0].test(t));
  if (T) { tinte(T[1], T[2], T[3]); if (!T[4]) return; if (T[1] === "#18d860") col = "#6dff9a"; } // ¡CUIDADO!: solo el tinte rojo, sin tapar la pantalla
  $msg.textContent = t; $msg.style.color = col; $msg.style.opacity = 1; msgT = 2; }
{ let bPrev = 0; setInterval(() => { const b = typeof buscado !== "undefined" ? buscado : 0; if (b > bPrev) tinte("#18d860", 0.8, 1.6); bPrev = b; }, 200); } // destello verde: te empiezan a buscar o sube la búsqueda

// ---------------------------------------------------------------- viento austral
const wind = { a: 0.1, s: 8, t: 0 }; window.wind = wind;
function updateWind(dt) {
  wind.t += dt;
  const base = 9 + 6 * Math.sin(wind.t * 0.05);
  const gust = Math.max(0, Math.sin(wind.t * 0.7) * Math.sin(wind.t * 0.23)) * 14;
  wind.s = base + gust; wind.a = 0.15 * Math.sin(wind.t * 0.03); // desde el oeste, empuja al este
  if (!view && Math.random() < dt * (4 + wind.s * 0.5)) { // el polvo solo se dibuja en 2D
    const W2 = cv.width / 2 / Z, H2 = cv.height / 2 / Z;
    parts.push({ x: cam.x - W2 - 5, y: cam.y + (Math.random() * 2 - 1) * H2, life: 6, kind: "polvo" });
  }
}

// ---------------------------------------------------------------- física del jugador
function respawn(t) {
  flash(t);
  player.car = null; player.x = START.x; player.y = START.y;
  if (!cars.some(c => !c.npc && !c.dead && Math.hypot(c.x - START.x, c.y - START.y) < 60)) placeStartCar();
}
// atropello del jugador: igual que a los peatones (abajo), lo tira al suelo y lo desliza según la velocidad real del
// auto que lo pegó, con fricción hasta pararse; mientras tanto no camina (lo retoma updatePlayer con el early-return).
function updateCaidoJugador(dt) {
  const sp = Math.hypot(player.vx || 0, player.vy || 0);
  if (sp > 0.15) {
    player.x += player.vx * dt; player.y += player.vy * dt;
    const h = collideWorld(player.x, player.y, 0.45); if (h) { player.x += h[0]; player.y += h[1]; player.vx *= -0.25; player.vy *= -0.25; }
    const fr = Math.max(0, 1 - dt * 5.5); player.vx *= fr; player.vy *= fr;
  } else { player.vx = player.vy = 0; if (!player.sangrado) { player.sangrado = true; if (window.sangrar) sangrar(player.x, player.y, 0.7); } }
  player.timer -= dt;
  if (player.timer <= 0) { player.estado = null; player.vx = player.vy = 0; }
}
function updatePlayer(dt) {
  if (window.ARRESTO && ARRESTO.activo) return; // esposas/prontuario/juez (arrestoUI.js): movimiento y manejo bloqueados
  if (window.ROBO) { ROBO.mundo(dt); if (ROBO.frame(dt)) { if (player.car) updateDriving(player.car, dt); return; } } // subiendo, bajando o forzando una puerta (robo.js)
  if (player.car) return updateDriving(player.car, dt);
  if (player.estado === "caido") return updateCaidoJugador(dt);
  let mx = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
  let my = (K("KeyS", "ArrowDown") ? 1 : 0) - (K("KeyW", "ArrowUp") ? 1 : 0);
  const pd = PADV(), pm = pd && !mx && !my ? Math.min(1, Math.hypot(pd.lx, pd.ly)) : 0; // el teclado manda sobre el stick
  if (pd) { look.yaw += pd.rx * 3.2 * dt; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - pd.ry * 2.2 * dt)); }
  if (pm > 0.18) { // stick izquierdo: en 3D adelante/lados respecto a la cámara; en 2D, dirección directa
    if (view) { player.a = look.yaw; const fw = -pd.ly, sd = pd.lx, ca = Math.cos(look.yaw), sa = Math.sin(look.yaw); mx = ca * fw - sa * sd; my = sa * fw + ca * sd; const l2 = Math.hypot(mx, my) || 1; mx = mx / l2 * pm; my = my / l2 * pm; player.walk += dt * 9 * pm; }
    else { mx = pd.lx; my = pd.ly; }
  } else if (view) { // en 3D: W avanza hacia donde miras, A/D gira (o el mouse)
    look.yaw += mx * 2.6 * dt;
    player.a = look.yaw;
    const fwd = -my;
    mx = Math.cos(player.a) * fwd; my = Math.sin(player.a) * fwd;
    if (fwd) player.walk += dt * 9; 
    if (fwd < 0) { mx *= 0.5; my *= 0.5; }
  }
  const run = (K("ShiftLeft", "ShiftRight") ? 6.5 : 4) * (window.TIENDA && TIENDA.cafe > 0 ? 1.3 : 1);
  if (K("Space") && player.jz === 0 && !window.MENU_ABIERTO) { player.vz = 4.7; if (window.SND) SND.paso(); } // saltar
  player.vz -= 12.5 * dt; player.jz = Math.max(0, player.jz + player.vz * dt); if (player.jz === 0) player.vz = 0;
  const l = Math.hypot(mx, my);
  if (l && !view) { const ml = pm > 0.18 ? pm : 1; mx = mx / l * ml; my = my / l * ml; player.a = Math.atan2(my, mx); player.walk += dt * run * 2.2 * ml; }
  else if (pm > 0.18 && view) player.a = look.yaw;
  if (window.CURADO && CURADO.k) { [mx, my] = CURADO.paso(mx, my, dt); if (!view && l) player.a = Math.atan2(my, mx); CURADO.tropezar(dt, l && run > 5); if (player.estado === "caido") return; } // curado: caminas chueco
  const ws = l || wind.s > 19 ? wind.s * 0.04 : 0; // quieto, solo te mueven las ráfagas fuertes (antes te arrastraba hasta el mar)
  player.x += (mx * run + Math.cos(wind.a) * ws) * dt;
  player.y += (my * run + Math.sin(wind.a) * ws) * dt;
  const h = collideWorld(player.x, player.y, 0.45); if (h) { player.x += h[0]; player.y += h[1]; }
  for (const c of cars) { // no atravesar autos (o, si viene rápido, te atropella de verdad)
    if (c.dead || c === player.car) continue;
    const dx = player.x - c.x, dy = player.y - c.y; if (dx * dx + dy * dy > 64) continue; // rectángulo real del auto + 0,35 m de cuerpo
    const [l, w, o] = FISICA.medidas(c), ca = Math.cos(c.a), sa = Math.sin(c.a), lx = dx * ca + dy * sa - o, lz = -dx * sa + dy * ca, px = l + 0.35 - Math.abs(lx), pz = w + 0.35 - Math.abs(lz);
    if (px > 0 && pz > 0) {
      const v = c.persigue ? 0 : Math.hypot(c.vx || 0, c.vy || 0); // la patrulla persiguiendo no atropella (igual que a los peatones)
      if (v > 3) { // atropello real: la física la sigue updateCaidoJugador
        const ang = Math.atan2(c.vy, c.vx);
        player.estado = "caido"; player.fall = ang; player.vx = Math.cos(ang) * v * 0.6; player.vy = Math.sin(ang) * v * 0.6;
        player.timer = Math.min(9, 2.2 + v * 0.22); player.walk = 0; player.sangrado = false;
        if (window.sangrar) sangrar(player.x, player.y, Math.min(1, v / 18));
        flash("¡TE ATROPELLARON!", "#ff4a3a"); if (window.sub) sub("Un auto te pasó por encima. Vas a tardar un poco en pararte.", 4);
        return;
      }
      if (px < pz) { const k = Math.sign(lx || 1) * px; player.x += ca * k; player.y += sa * k; } else { const k = Math.sign(lz || 1) * pz; player.x -= sa * k; player.y += ca * k; }
    }
  }
  if (alAgua(player.x, player.y)) respawn("¡AL ESTRECHO!");
  else if (player.jz < 0.25) { const rv = enRio(player.x, player.y); if (rv) respawn("¡AL " + (rv.n || "RÍO").toUpperCase() + "!"); }
}
// --- física por vehículo y superficie ---
// PERFIL: masa relativa (inercia y transferencia de peso), aceleración, frenado, agarre, giro y velocidad punta.
const PERFIL_AUTO = {
  pesado: { masa: 3.2, acel: 0.42, freno: 0.55, agarre: 0.72, giro: 0.6, vmax: 0.72, balanceo: 1.7, cabeceo: 1.5 }, // bus, interurbano
  medio: { masa: 1.8, acel: 0.68, freno: 0.75, agarre: 0.86, giro: 0.8, vmax: 0.88, balanceo: 1.35, cabeceo: 1.25 }, // SAMU, Porter, furgón, camioneta
  suv: { masa: 1.35, acel: 0.9, freno: 0.92, agarre: 0.95, giro: 0.92, vmax: 0.96, balanceo: 1.15, cabeceo: 1.05 },
  normal: { masa: 1, acel: 1, freno: 1, agarre: 1, giro: 1, vmax: 1, balanceo: 1, cabeceo: 1 },
  deportivo: { masa: 1.1, acel: 1.4, freno: 1.15, agarre: 0.98, giro: 1, vmax: 1.22, balanceo: 0.8, cabeceo: 1.15 }, // POTRO 5.0
  agil: { masa: 0.92, acel: 1.2, freno: 1.15, agarre: 1.1, giro: 1.12, vmax: 1.1, balanceo: 0.7, cabeceo: 0.8 }, // KAZE GT
  chico: { masa: 0.8, acel: 1.05, freno: 1.05, agarre: 1.02, giro: 1.1, vmax: 0.94, balanceo: 0.9, cabeceo: 0.9 } };
function perfilAuto(c) {
  const t = c.tipo || "", s = c.serv || "";
  if (t === "bus" || t === "coach" || s === "micro" || s === "interurbano" || c.camion) return PERFIL_AUTO.pesado;
  if (t === "potro") return PERFIL_AUTO.deportivo; if (t === "kaze") return PERFIL_AUTO.agil;
  if (/sprinter|van|porter|flatbed|pickup|dcab/.test(t) || s === "samu") return PERFIL_AUTO.medio;
  if (t === "suv") return PERFIL_AUTO.suv; if (t === "chico" || t === "hatch") return PERFIL_AUTO.chico; return PERFIL_AUTO.normal; }
// SUPERFICIE: agarre (× el del clima), rodadura (frena sola), freno, bache (amplitud de calamina/baches) y polvo.
const SUPERFICIES = {
  asfalto: { agarre: 1, rodadura: 0, freno: 1, bache: 0.004, polvo: 0 },
  ripio: { agarre: 0.62, rodadura: 1.6, freno: 0.7, bache: 0.05, polvo: 1 },
  tierra: { agarre: 0.55, rodadura: 2.2, freno: 0.62, bache: 0.07, polvo: 0.7 },
  pasto: { agarre: 0.5, rodadura: 3.0, freno: 0.6, bache: 0.035, polvo: 0.15 } };
window.SUPERFICIES = SUPERFICIES;
const AREAS_VERDES = (M.areas || []).filter(A => /park|grass|wood|meadow|scrub|heath|farmland|cemetery|garden|pitch/.test(A.k)).map(A => ({ p: A.p, bb: bbox(A.p) }));
function superficieEn(x, y) { // calle pavimentada / de ripio-tierra (window.CAMINOS_RIPIO marca r.ripio) / fuera de la calle
  const tmp = []; gQuery(roadGrid, roadSt, x - 10, y - 10, x + 10, y + 10, tmp); let best = null, bd = 1e9;
  for (const j of tmp) { const r = roads[j]; if (!r.d) continue;
    for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(x, y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]), d = Math.hypot(x - q[0], y - q[1]) - r.w / 2; if (d < bd) { bd = d; best = r; } } }
  if (!best || bd > 1.5) { for (const A of AREAS_VERDES) if (x > A.bb[0] && x < A.bb[2] && y > A.bb[1] && y < A.bb[3] && pip(x, y, A.p)) return "pasto"; return "asfalto"; } // fuera de la calle: pasto en parques/pastizales, si no vereda o explanada
  return best.ripio ? (best.ripio === "tierra" ? "tierra" : "ripio") : "asfalto"; }
window.superficieEn = superficieEn;
function updateDriving(c, dt) {
  if (c.dead) return;
  const pd = PADV();
  let thr = Math.max(K("KeyW", "ArrowUp") ? 1 : 0, pd ? pd.r2 : 0), brk = Math.max(K("KeyS", "ArrowDown") ? 1 : 0, pd ? pd.l2 : 0);
  let steer = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
  if (pd && !steer && Math.abs(pd.lx) > 0.1) steer = Math.sign(pd.lx) * Math.min(1, ((Math.abs(pd.lx) - 0.1) / 0.9) ** 1.5); // curva suave: fino al centro
  if (window.CURADO) steer = CURADO.volante(steer, dt); // curado: el volante responde tarde y se va
  const hb = K("Space") || (window.ROBO && ROBO.paso && ROBO.paso.f === "bajar");
  if (window.ROBO && (ROBO.partiendo(c, dt) || (ROBO.paso && ROBO.paso.f === "bajar"))) thr = brk = 0; // sin motor hasta terminar el puente
  const fx = Math.cos(c.a), fy = Math.sin(c.a), sx = -fy, sy = fx;
  let vf = c.vx * fx + c.vy * fy, vs = c.vx * sx + c.vy * sy;
  const mot = (c.mod && c.mod.motor) || 0; // tuning: motor preparado (+12 % velocidad, +25 % aceleración por nivel)
  // nitro (tuning): Shift izquierdo; se gasta en ~3 s y se recarga solo
  const nit = (c.mod && c.mod.nitro) || 0; if (c.nitroCarga === undefined) c.nitroCarga = 100;
  c.nitroOn = !!(nit && thr && K("ShiftLeft") && c.nitroCarga > 1 && vf > 2);
  if (c.nitroOn) c.nitroCarga = Math.max(0, c.nitroCarga - dt * 34 / nit); else if (nit) c.nitroCarga = Math.min(100, c.nitroCarga + dt * 7);
  const PF = perfilAuto(c); if ((c.supT = (c.supT || 0) - dt) <= 0) { c.supT = 0.2; c.sup = superficieEn(c.x, c.y); }
  const SU = SUPERFICIES[c.sup] || SUPERFICIES.asfalto, CG = window.CLIMA ? CLIMA.grip : 1;
  const slope = (heightAt(c.x + fx * 2, c.y + fy * 2) - heightAt(c.x - fx * 2, c.y - fy * 2)) / 4; c.slope = slope;
  if (c.nitroOn && window.SND && Math.random() < dt * 6) SND.chirrido && SND.chirrido(0.1);
  const R = FISICA.mover(c, { acel: thr, freno: brk, volante: steer, mano: hb, nitro: c.nitroOn, agarre: CG * SU.agarre, rodadura: SU.rodadura, teclado: !pd || (!pd.r2 && !pd.l2) }, dt); // fisica.js
  vf = R.u; vs = R.w;
  suspension(c, R.ax, vf * c.av, Math.abs(vf), SU, PF, dt);
  if (SU.polvo && Math.abs(vf) > 7 && Math.random() < dt * 14 * SU.polvo) parts.push({ x: c.x - fx * 2.1 + (Math.random() - 0.5), y: c.y - fy * 2.1 + (Math.random() - 0.5), life: 1.1, kind: "humo", polvo: true });
  c.a += c.av * dt;
  // viento lateral leve
  c.vx += Math.cos(wind.a) * wind.s * 0.012 * dt; c.vy += Math.sin(wind.a) * wind.s * 0.012 * dt;
  if (c.derrape > 0.35 && Math.random() < 0.7) parts.push({ x: c.x - fx * 1.8, y: c.y - fy * 1.8, life: 0.8, kind: "humo" });
  c.x += c.vx * dt; c.y += c.vy * dt;
  carCollide(c);
  look.yaw = c.a;
  if (alAgua(c.x, c.y)) { c.dead = true; c.sunk = true; respawn("¡AL ESTRECHO!"); }
  else { const rv = enRio(c.x, c.y); if (rv) { c.dead = true; c.sunk = true; respawn("¡AL " + (rv.n || "RÍO").toUpperCase() + "!"); } }
}
// Suspensión visual/física: resortes amortiguados para cabeceo (acelerar/frenar), balanceo (curvas) y rebote vertical
// (lomos de toro, baches, calamina del ripio). vista3d.js los suma a la carrocería; mando.js puede vibrar con c.golpeSusp.
function suspension(c, aLong, aLat, vel, SU, PF, dt) {
  const k = 60 / PF.masa, amort = 2 * Math.sqrt(k) * 0.55;
  const objC = Math.max(-0.065, Math.min(0.065, aLong * 0.0052 * PF.cabeceo)), objB = Math.max(-0.09, Math.min(0.09, -aLat * 0.0062 * PF.balanceo));
  c.cabV = (c.cabV || 0) + ((objC - (c.cabeceo || 0)) * k - (c.cabV || 0) * amort) * dt; c.cabeceo = (c.cabeceo || 0) + c.cabV * dt;
  c.balV = (c.balV || 0) + ((objB - (c.balanceo || 0)) * k - (c.balV || 0) * amort) * dt; c.balanceo = (c.balanceo || 0) + c.balV * dt;
  // rebote: excitación por calamina/baches según velocidad + lomos de toro (window.LOMOS)
  let golpe = 0; if (vel > 2) { const ruido = Math.sin(c.x * 3.1 + c.y * 2.3) * Math.sin(c.x * 0.7 - c.y * 1.9 + performance.now() * 0.001);
    golpe += SU.bache * ruido * Math.min(1, vel / 12) * 9 * dt * 60 / PF.masa; }
  for (const L of window.LOMOS || []) { const dx = c.x - L.x, dy = c.y - L.y; if (dx * dx + dy * dy > 100) continue;
    const along = dx * Math.cos(L.a) + dy * Math.sin(L.a), across = -dx * Math.sin(L.a) + dy * Math.cos(L.a);
    if (Math.abs(across) < L.l / 2 && Math.abs(along) < L.w / 2 + 0.3) { const imp = Math.min(1.6, vel / 8) * 0.12 / Math.sqrt(PF.masa); if (!c.enLomo) { golpe += imp * 6; c.golpeSusp = imp; if (vel > 14 && c === player.car && window.SND && SND.golpe) SND.golpe(0.3); } c.enLomo = true; }
    else if (Math.abs(along) > L.w / 2 + 1) c.enLomo = false; }
  const kz = 140 / PF.masa; c.susV = (c.susV || 0) + (golpe * 60 - (c.suspY || 0) * kz - (c.susV || 0) * 2 * Math.sqrt(kz) * 0.35) * dt; c.suspY = Math.max(-0.12, Math.min(0.2, (c.suspY || 0) + c.susV * dt));
}
// separación entre dos vehículos según su largo: los buses y camiones son tres círculos a lo largo de su eje, no uno solo
const extL = (c) => c.L > 6 ? c.L / 2 - 1.7 : 0;
const _sep = [0, 0];
function sepAutos(a, b) {
  const ea = extL(a), eb = extL(b); _sep[0] = a.x - b.x; _sep[1] = a.y - b.y; if (!ea && !eb) return _sep;
  let md = 1e9; const ax = Math.cos(a.a), ay = Math.sin(a.a), bx = Math.cos(b.a), by = Math.sin(b.a), dx0 = _sep[0], dy0 = _sep[1];
  for (let i = ea ? -2 : 0; i <= (ea ? 2 : 0); i++) for (let j = eb ? -2 : 0; j <= (eb ? 2 : 0); j++) { const x = dx0 + ax * ea * i / 2 - bx * eb * j / 2, y = dy0 + ay * ea * i / 2 - by * eb * j / 2, d = x * x + y * y; if (d < md) { md = d; _sep[0] = x; _sep[1] = y; } }
  return _sep;
}
function carCollide(c) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a), eL = c.L > 6 ? c.L / 2 - 1.1 : 1.35;
  for (const o of c.L > 6 ? [-eL, -eL / 2, 0, eL / 2, eL] : [-1.35, 0, 1.35]) {
    const px = c.x + fx * o, py = c.y + fy * o;
    const h = collideWorld(px, py, 1.0);
    if (!h) continue;
    c.x += h[0]; c.y += h[1];
    const vn = c.vx * h[2] + c.vy * h[3];
    if (vn < 0) {
      c.vx -= h[2] * vn * 1.35; c.vy -= h[3] * vn * 1.35;
      c.vx *= 0.8; c.vy *= 0.8;
      c.av = Math.max(-3, Math.min(3, (c.av || 0) + (fx * h[3] - fy * h[2]) * o * -vn * 0.12)); // el golpe fuera del centro lo hace girar
      if (-vn > 2.5) { FISICA.golpe(c, px - h[2], py - h[3], h[2], h[3], -vn); if (c === player.car && window.SND && -vn <= 6) SND.choque(-vn * 2); }
      if (-vn > 5) damage(c, (-vn - 5) * 2.6);
    }
  }
  if (window.POSTES && (c === player.car || c.stun > 0 || !c.npc)) chocarPostes(c);
  for (const o of cars) {
    if (o === c || o.sunk) continue;
    if (Math.abs(c.x - o.x) > 14 || Math.abs(c.y - o.y) > 14) continue;
    const K = FISICA.contacto(c, o); // rectángulos reales: se puede pasar al lado de un auto estacionado sin tocarlo
    if (K) {
      const nx = K.nx, ny = K.ny, kc = o.npc || !o.parked ? 1 / (1 + FISICA.masa(c) / FISICA.masa(o)) : Math.min(0.9, 1.5 / (1.5 + FISICA.masa(c) / FISICA.masa(o)));
      c.x += nx * K.pen * kc; c.y += ny * K.pen * kc; o.x -= nx * K.pen * (1 - kc); o.y -= ny * K.pen * (1 - kc);
      const rv = -FISICA.rebote(c, o, K);
      if (rv < 0) {
        if (o.npc) o.stun = Math.max(o.stun || 0, 0.9); // el NPC sale empujado y queda deslizándose
        if (-rv > 2.5) { FISICA.golpe(c, K.px, K.py, nx, ny, -rv * 0.8); FISICA.golpe(o, K.px, K.py, -nx, -ny, -rv * 0.8); if (o.estac && !o.alarmaT && window.ROBO) ROBO.alarma(o); }
        if (-rv > 2 && -rv <= 5 && c === player.car && window.SND) SND.choque(-rv * 2);
        if (-rv > 5) { if ((c === player.car || o === player.car) && window.DELITOS) { DELITOS.choques++; // prontuario, para la audiencia con el juez (vida.js detener())
            if (window.registrarDelito) registrarDelito(-rv > 15 ? "DAÑOS GRAVES A LA PROPIEDAD" : "CHOQUE MENOR", -rv > 15 ? "alto" : "bajo"); }
          damage(c, (-rv - 3) * 1.6); damage(o, (-rv - 3) * 2.2); if (o.npc) o.stun = 3; if (c.npc) c.stun = Math.max(c.stun || 0, 3);
          if (window.SND && c !== player.car && o !== player.car && Math.hypot(c.x - (player.car || player).x, c.y - (player.car || player).y) < 90) SND.choque(-rv * 2);
          if (c === player.car && o.npc && window.CHOQUES) CHOQUES.choque(o, -rv); }
        else if (-rv > 1.2 && c === player.car && o.npc && window.CHOQUES && CHOQUES.roce) CHOQUES.roce(o, -rv); // roce: bocina y reclamo
      }
    }
  }
}
// postes/faroles/semáforos: rápido (> 16 km/h) los botas y pierdes velocidad; lento son sólidos
function chocarPostes(c) {
  const P = window.POSTES, fx = Math.cos(c.a), fy = Math.sin(c.a);
  const l = P.cerca(c.x, c.y);
  for (const p of l) {
    if (p.caido) continue;
    for (const o of [-1.5, 0, 1.5]) {
      const px = c.x + fx * o, py = c.y + fy * o, dx = px - p.x, dy = py - p.y, d = Math.hypot(dx, dy), R = 1.0 + p.r;
      if (d >= R || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d, vn = c.vx * nx + c.vy * ny, v = Math.hypot(c.vx, c.vy);
      if (v > 4.5 && vn < 0) { // lo bota
        P.botar(p, c.vx, c.vy); const k = p.k === "semaforo" ? 0.55 : 0.7; c.vx *= k; c.vy *= k; damage(c, v * (p.k === "semaforo" ? 0.9 : 0.5));
        if (window.SND) SND.choque(v * 2.2);
        if (c === player.car && window.EVENTO) window.EVENTO("choque", p.x, p.y);
        break;
      }
      c.x += nx * (R - d); c.y += ny * (R - d);
      if (vn < 0) { c.vx -= nx * vn * 1.3; c.vy -= ny * vn * 1.3; c.vx *= 0.7; c.vy *= 0.7; }
    }
  }
}
// choques entre autos del tráfico (antes se atravesaban en los cruces)
function npcChoques(focus) {
  const L = [];
  for (const c of cars) if (c.npc && !c.dead && Math.abs(c.x - focus.x) < 260 && Math.abs(c.y - focus.y) < 260) L.push(c);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], lg = extL(a) + extL(b);
    if (Math.abs(a.x - b.x) > 4 + lg || Math.abs(a.y - b.y) > 4 + lg) continue;
    const [dx, dy] = sepAutos(a, b), d = Math.hypot(dx, dy), R = lg ? 2.2 : Math.min(3.2, (a.L + b.L) * 0.36 + 0.2);
    if (d >= R || d < 0.01) continue;
    const nx = dx / d, ny = dy / d;
    const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rv < -3.5 && !(a.stun > 0 && b.stun > 0)) { // choque de verdad
      const imp = -rv, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; FISICA.golpe(a, mx, my, nx, ny, imp); FISICA.golpe(b, mx, my, -nx, -ny, imp);
      a.vx -= nx * rv * 0.5; a.vy -= ny * rv * 0.5; b.vx += nx * rv * 0.5; b.vy += ny * rv * 0.5;
      a.av = (Math.random() - 0.5) * imp * 0.3; b.av = (Math.random() - 0.5) * imp * 0.3;
      a.stun = Math.max(a.stun || 0, 2.5 + imp * 0.15); b.stun = Math.max(b.stun || 0, 2.5 + imp * 0.15);
      if (imp > 6) { damage(a, imp * 1.2); damage(b, imp * 1.2); }
      if (window.SND && Math.hypot(a.x - focus.x, a.y - focus.y) < 90) SND.choque(imp * 2);
      if (window.EVENTO) window.EVENTO("choque", a.x, a.y);
    } else { const p = (R - d) * 0.5; a.x += nx * p; a.y += ny * p; b.x -= nx * p; b.y -= ny * p; }
  }
}
function damage(c, n) {
  if (c.mod && c.mod.blindaje) n *= 1 - 0.23 * c.mod.blindaje; // blindaje: hasta -69 % de daño
  c.hp -= n;
  for (let i = 0; i < 4; i++) parts.push({ x: c.x, y: c.y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, life: 0.4, kind: "chispa" });
  if (c.hp <= 0 && !c.dead) {
    c.dead = true; c.burn = 75; // arde hasta que lo apagan los bomberos (camiones.js) o se consume
    c.vx = c.vy = 0;
    c.npc = false; c.persigue = false; c.sirena = false; c.cur = 0; // un auto destruido ya no maneja (el tráfico repone otro)
    if (player.car === c) { player.car = null; player.x = c.x + 3; player.y = c.y; flash("¡AUTO DESTRUIDO!"); }
  }
}
function updateParked(c, dt) { // autos sueltos (estacionados o abandonados con inercia)
  if (c === player.car || c.npc) return;
  const k = Math.exp(-3 * dt); c.vx *= k; c.vy *= k;
  if (c.sunk) return; if (c.av) { c.a += c.av * dt; c.av *= Math.exp(-3.5 * dt); if (Math.abs(c.av) < 0.01) c.av = 0; }
  if (Math.abs(c.vx) + Math.abs(c.vy) > 0.05) {
    c.x += c.vx * dt; c.y += c.vy * dt; carCollide(c);
    if (alAgua(c.x, c.y) || enRio(c.x, c.y)) { c.dead = true; c.sunk = true; c.vx = c.vy = 0; } // empujado al agua: se hunde
  }
}

// ---------------------------------------------------------------- cámara y dibujo
const cam = { x: START.x, y: START.y };
let Z = 9;
let W2 = 0, H2 = 0;
function resize() { cv.width = innerWidth; cv.height = innerHeight; W2 = cv.width / 2; H2 = cv.height / 2; }
addEventListener("resize", resize); resize();
const SX = x => (x - cam.x) * Z + W2, SY = y => (y - cam.y) * Z + H2;
function pathPoly(p) { ctx.beginPath(); ctx.moveTo(SX(p[0][0]), SY(p[0][1])); for (let i = 1; i < p.length; i++) ctx.lineTo(SX(p[i][0]), SY(p[i][1])); }

const visR = [], visA = [], visB = [];
function drawWorld() {
  const vw = W2 / Z, vh = H2 / Z;
  const x0 = cam.x - vw - 20, x1 = cam.x + vw + 20, y0 = cam.y - vh - 20, y1 = cam.y + vh + 20;
  ctx.fillStyle = "#4b5a3d"; ctx.fillRect(0, 0, cv.width, cv.height);
  if (hillshade) { ctx.imageSmoothingEnabled = true; ctx.drawImage(hillshade, SX(DEM.x0 - DEM.step / 2), SY(DEM.y0 - DEM.step / 2), DEM.w * DEM.step * Z, DEM.h * DEM.step * Z); }
  // mar
  if (!(x1 < seaBB[0] || x0 > seaBB[2] || y1 < seaBB[1] || y0 > seaBB[3])) {
    pathPoly(M.sea); ctx.fillStyle = "#c8b88a"; ctx.fill(); ctx.lineWidth = 0;
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#2b4f78"; ctx.fill();
    ctx.restore();
    pathPoly(M.sea); ctx.strokeStyle = "#d9cda4"; ctx.lineWidth = 2.5 * Z; ctx.stroke();
    // olas
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = Math.max(1, Z * 0.3);
    const t = performance.now() / 1000;
    for (let gx = Math.floor(x0 / 30) * 30; gx < x1; gx += 30) for (let gy = Math.floor(y0 / 18) * 18; gy < y1; gy += 18) {
      const ox = gx + ((gy / 18) % 2) * 15 + (t * 3) % 30;
      if (!inSeaFast(ox, gy)) continue;
      ctx.beginPath(); ctx.moveTo(SX(ox), SY(gy)); ctx.lineTo(SX(ox + 5), SY(gy)); ctx.stroke();
    }
  }
  // áreas
  gQuery(aGrid, aSt, x0, y0, x1, y1, visA);
  for (const i of visA) {
    const a = areas[i]; pathPoly(a.p); ctx.fillStyle = AREA_COL[a.k] || "#555"; ctx.fill();
    if (a.k === "pitch") { ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = Math.max(1, Z * 0.15); ctx.stroke(); }
  }
  for (const r of M.rivers) {
    if (r.u) continue; // entubado
    pathPolyline(r.p); ctx.lineCap = "butt"; ctx.lineJoin = "round";
    if (r.t === "canal") { // muros de hormigón + baranda verde
      ctx.strokeStyle = "#2f7a4a"; ctx.lineWidth = (r.w + 0.8) * Z; ctx.stroke();
      ctx.strokeStyle = "#5f5d57"; ctx.lineWidth = (r.w + 0.4) * Z; ctx.stroke();
    } else { ctx.strokeStyle = "#6a6a48"; ctx.lineWidth = (r.w + r.d * 1.8) * Z; ctx.stroke(); }
    ctx.strokeStyle = "#4a4a3a"; ctx.lineWidth = r.w * 0.9 * Z; ctx.stroke();
    ctx.strokeStyle = "rgba(110,110,85,.9)"; ctx.lineWidth = r.w * 0.6 * Z; ctx.stroke(); // agua
  }
  // calles: vereda, asfalto, demarcación
  gQuery(roadGrid, roadSt, x0, y0, x1, y1, visR);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const i of visR) { const r = roads[i]; if (!r.d) continue; pathPolyline(r.p); ctx.strokeStyle = "#8c8a83"; ctx.lineWidth = (r.w + 5) * Z; ctx.stroke(); }
  for (const i of visR) {
    const r = roads[i]; if (r.d) continue;
    pathPolyline(r.p); ctx.strokeStyle = r.k === "pier" ? "#7a6248" : r.k === "service" || r.k === "track" ? "#4a4a4f" : "#9b968a";
    ctx.lineWidth = (r.k === "pier" ? 7 : r.w) * Z; ctx.stroke();
  }
  for (const i of visR) { const r = roads[i]; if (!r.d) continue; pathPolyline(r.p); ctx.strokeStyle = "#3b3b40"; ctx.lineWidth = r.w * Z; ctx.stroke(); }
  if (Z > 2.5) {
    ctx.setLineDash([3 * Z, 4 * Z]); ctx.lineCap = "butt";
    for (const i of visR) {
      const r = roads[i]; if (!r.d || r.o) continue;
      pathPolyline(r.p);
      ctx.strokeStyle = r.w >= 11 ? "#d8b23a" : "rgba(230,230,230,.55)"; ctx.lineWidth = Math.max(1, 0.18 * Z); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}
function pathPolyline(p) { ctx.beginPath(); ctx.moveTo(SX(p[0][0]), SY(p[0][1])); for (let i = 1; i < p.length; i++) ctx.lineTo(SX(p[i][0]), SY(p[i][1])); }
// cache simple de puntos de mar para las olas
const seaCache = new Map();
function inSeaFast(x, y) { const k = (x | 0) + "," + (y | 0); let v = seaCache.get(k); if (v === undefined) { v = inSea(x, y); if (seaCache.size > 20000) seaCache.clear(); seaCache.set(k, v); } return v; }

function drawSignals() {
  const vw = W2 / Z + 20, vh = H2 / Z + 20;
  for (const sg of SIG) {
    if (Math.abs(sg.x - cam.x) > vw || Math.abs(sg.y - cam.y) > vh) continue;
    const sx = SX(sg.x), sy = SY(sg.y);
    if (sg.k === "C" && sg.a !== undefined) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(sg.a); ctx.scale(Z, Z);
      ctx.fillStyle = "rgba(240,240,240,.85)";
      for (let k = -sg.w / 2 + 0.3; k < sg.w / 2 - 0.3; k += 1) ctx.fillRect(-1.5, k, 3, 0.5);
      ctx.restore();
    } else if (sg.k === "S" && sg.poles) {
      const col = { g: "#3cff5a", y: "#ffd23c", r: "#ff3030" };
      for (const [px, py] of sg.poles) {
        const qx = SX(px), qy = SY(py);
        ctx.fillStyle = "#111"; ctx.fillRect(qx - 0.6 * Z, qy - 1.4 * Z, 1.2 * Z, 2.8 * Z);
        ctx.fillStyle = col[luz(sg, false)]; ctx.beginPath(); ctx.arc(qx, qy - 0.65 * Z, 0.45 * Z, 0, 7); ctx.fill();
        ctx.fillStyle = col[luz(sg, true)]; ctx.beginPath(); ctx.arc(qx, qy + 0.65 * Z, 0.45 * Z, 0, 7); ctx.fill();
      }
    } else if (sg.k === "P" && sg.poles) {
      const qx = SX(sg.poles[0][0]), qy = SY(sg.poles[0][1]);
      ctx.fillStyle = "#c81818"; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; ctx.lineTo(qx + Math.cos(a) * 0.9 * Z, qy + Math.sin(a) * 0.9 * Z); }
      ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, Z * 0.12); ctx.stroke();
    }
  }
}
function drawCar(c) {
  ctx.save(); ctx.translate(SX(c.x), SY(c.y)); ctx.rotate(c.a); ctx.scale(Z, Z);
  const L = c.L, W = c.W;
  if (c.sunk) { ctx.restore(); return; } // hundido: ni sombra
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.4, L, W);
  if (c.mod && c.mod.neon && !c.dead) { ctx.globalAlpha = 0.55; ctx.fillStyle = c.mod.neon; ctx.fillRect(-L / 2 - 0.5, -W / 2 - 0.5, L + 1, W + 1); ctx.globalAlpha = 1; } // neón
  const vidrio = c.dead ? "#1a1a1a" : c.mod && c.mod.polar ? "#050506" : "#1d2630", vivo = !c.dead;
  const luces = () => { if (!vivo) return;
    ctx.fillStyle = "#fff6c8"; ctx.fillRect(L / 2 - 0.15, -W / 2 + 0.15, 0.15, 0.4); ctx.fillRect(L / 2 - 0.15, W / 2 - 0.55, 0.15, 0.4);
    ctx.fillStyle = "#c01818"; ctx.fillRect(-L / 2, -W / 2 + 0.15, 0.12, 0.4); ctx.fillRect(-L / 2, W / 2 - 0.55, 0.12, 0.4); };
  const baliza = (x, c1, c2) => { // barra de luces en el techo; parpadea con sirena o de noche
    const on = vivo && (c.sirena || c.balizaOn || (window.CLIMA && CLIMA.noche > 0.5)), f = on && (performance.now() / 220 | 0) % 2;
    ctx.fillStyle = "#1a1a1c"; ctx.fillRect(x - 0.2, -W / 2 + 0.28, 0.4, W - 0.56);
    ctx.fillStyle = !vivo ? "#333" : on && !f ? "#fff" : c1; ctx.fillRect(x - 0.15, -W / 2 + 0.33, 0.3, W / 2 - 0.4);
    ctx.fillStyle = !vivo ? "#333" : on && f ? "#fff" : c2; ctx.fillRect(x - 0.15, 0.07, 0.3, W / 2 - 0.4);
    if (on && c.sirena) { ctx.fillStyle = f ? "rgba(60,255,110,.22)" : "rgba(255,50,50,.22)"; ctx.beginPath(); ctx.arc(x, 0, 2.6, 0, 7); ctx.fill(); }
  };
  if (c.serv === "micro") { // bus Red: largo, rojo, franja blanca, escotillas en el techo
    ctx.fillStyle = vivo ? "#d8232a" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.35); ctx.fill();
    if (vivo) { ctx.fillStyle = "#f4f4f2"; ctx.fillRect(-L / 2 + 0.5, -W / 2 + 0.16, L - 1.9, 0.3); ctx.fillRect(-L / 2 + 0.5, W / 2 - 0.46, L - 1.9, 0.3); }
    ctx.fillStyle = vidrio; ctx.fillRect(L / 2 - 1.15, -W / 2 + 0.2, 0.75, W - 0.4); ctx.fillRect(-L / 2 + 0.12, -W / 2 + 0.35, 0.3, W - 0.7);
    ctx.fillStyle = vivo ? "#b9bcc0" : "#222"; ctx.fillRect(-2.6, -0.4, 0.9, 0.8); ctx.fillRect(0.9, -0.4, 0.9, 0.8);
    ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(-L / 2 + 0.6, -0.55, L - 2.1, 1.1);
    luces();
  } else if (c.serv === "carab") { // Carabineros: blanco, frente verde, baliza roja/verde
    ctx.fillStyle = vivo ? "#f4f4f2" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.45); ctx.fill();
    if (vivo) { ctx.fillStyle = "#1f6b3a"; roundRect(L / 2 - 1.55, -W / 2, 1.55, W, 0.45); ctx.fill(); ctx.fillRect(L / 2 - 1.6, -W / 2, 0.5, W);
      ctx.fillRect(-L / 2 + 0.25, -W / 2, 2.2, 0.16); ctx.fillRect(-L / 2 + 0.25, W / 2 - 0.16, 2.2, 0.16); } // franja verde en los costados
    ctx.fillStyle = vidrio; ctx.fillRect(0.45, -W / 2 + 0.22, 0.75, W - 0.44); ctx.fillRect(-L / 2 + 0.55, -W / 2 + 0.25, 0.5, W - 0.5);
    baliza(-0.25, "#e02020", "#1fbf55"); luces();
  } else if (c.serv === "segciu") { // Seguridad Ciudadana: blanca con franja azul y baliza ámbar
    ctx.fillStyle = vivo ? "#f3f4f4" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.4); ctx.fill();
    if (vivo) { ctx.fillStyle = "#1f4fb0"; ctx.fillRect(-L / 2 + 0.3, -W / 2, L - 0.6, 0.14); ctx.fillRect(-L / 2 + 0.3, W / 2 - 0.14, L - 0.6, 0.14); }
    ctx.fillStyle = vidrio; ctx.fillRect(0.35, -W / 2 + 0.22, 0.75, W - 0.44);
    baliza(-0.2, "#ff8a00", "#ffb000"); luces();
  } else if (c.camion) { // bomberos, basurero y aljibe (camiones.js)
    const b = c.serv === "bomberos", v = c.serv === "basurero", xc = L / 2 - 2.1;
    ctx.fillStyle = !vivo ? "#2a2724" : b ? "#d8201c" : v ? "#18a849" : "#e9e9e4"; roundRect(-L / 2, -W / 2, L - 2.2, W, 0.25); ctx.fill();
    ctx.fillStyle = !vivo ? "#2a2724" : b ? "#45494f" : "#f2f2ef"; roundRect(xc, -W / 2, 2.1, W, 0.35); ctx.fill();
    if (vivo && b) { ctx.fillStyle = "#cfd3d7"; ctx.fillRect(-L / 2 + 0.6, 0.35, L - 4, 0.12); ctx.fillRect(-L / 2 + 0.6, 0.85, L - 4, 0.12); for (let k = 0; k < 9; k++) ctx.fillRect(-L / 2 + 0.8 + k * 0.6, 0.35, 0.1, 0.6); }
    if (vivo && !b && !v) { ctx.fillStyle = "#b9bdc1"; ctx.fillRect(-L / 2 + 0.6, -0.25, L - 3.6, 0.5); }
    ctx.fillStyle = vidrio; ctx.fillRect(L / 2 - 0.75, -W / 2 + 0.2, 0.45, W - 0.4);
    baliza(xc + 0.7, b ? "#e02020" : "#ffa01a", b ? "#f2f2f2" : "#ffa01a"); luces();
  } else if (c.serv === "samu") { // ambulancia SAMU: furgón amarillo con chevrones azules y cruz
    ctx.fillStyle = vivo ? "#f5e400" : "#2a2724"; roundRect(-L / 2, -W / 2, L, W, 0.4); ctx.fill();
    if (vivo) { ctx.fillStyle = "#1f4fa8"; for (let k = 0; k < 3; k++) ctx.fillRect(-L / 2 + 0.2 + k * 0.42, -W / 2 + 0.15, 0.2, W - 0.3);
      ctx.fillStyle = "#f4f4f2"; ctx.fillRect(-1.3, -0.62, 1.6, 1.24); ctx.fillStyle = "#d8232a"; ctx.fillRect(-0.62, -0.16, 0.9, 0.32); ctx.fillRect(-0.33, -0.45, 0.32, 0.9); }
    ctx.fillStyle = vidrio; ctx.fillRect(L / 2 - 1.45, -W / 2 + 0.22, 0.7, W - 0.44);
    baliza(0.75, "#e02020", "#e02020"); luces();
  } else {
    ctx.fillStyle = c.dead ? "#2a2724" : c.col; roundRect(-L / 2, -W / 2, L, W, 0.45); ctx.fill();
    ctx.fillStyle = vidrio;
    ctx.fillRect(0.35, -W / 2 + 0.22, 0.9, W - 0.44);
    ctx.fillRect(-1.6, -W / 2 + 0.25, 0.55, W - 0.5);
    if (c.serv === "taxi" && vivo) { ctx.fillStyle = "#f2c81e"; ctx.fillRect(-1.05, -W / 2 + 0.2, 1.4, W - 0.4); ctx.fillStyle = "#111"; ctx.fillRect(-0.5, -0.3, 0.3, 0.6); } // techo amarillo + letrero
    else { ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-1.05, -W / 2 + 0.25, 1.4, W - 0.5); } // techo
    if (c.colectivo && vivo) { // colectivo: negro con cartel de color (línea) en el techo
      ctx.fillStyle = COLEC_COL[(+c.colectivo || 0) % COLEC_COL.length]; ctx.fillRect(-0.62, -0.62, 0.55, 1.24);
      ctx.fillStyle = "#fff"; ctx.fillRect(-0.44, -0.4, 0.19, 0.8);
    }
    luces();
  }
  ctx.restore();
}
const COLEC_COL = ["#e0218a", "#d8232a", "#f2c81e", "#2e8ad8", "#39b54a", "#f07a1c"]; // carteles de colectivo por línea
// kioscos (window.KIOSCOS = [[x, y], ...]; los llenan vista3d.js y ciudad_extra.js al construir el 3D)
function drawKioscos() {
  const K = window.KIOSCOS; if (!K || !K.length) return;
  const vw = W2 / Z + 4, vh = H2 / Z + 4;
  for (const [x, y] of K) {
    if (Math.abs(x - cam.x) > vw || Math.abs(y - cam.y) > vh) continue;
    const sx = SX(x), sy = SY(y), s = 1.25 * Z;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(sx - s + 0.3 * Z, sy - s + 0.4 * Z, s * 2, s * 2);
    ctx.fillStyle = "#f1ead2"; ctx.fillRect(sx - s, sy - s, s * 2, s * 2);                 // alero claro
    ctx.fillStyle = "#1f4d3a"; ctx.fillRect(sx - s * 0.8, sy - s * 0.8, s * 1.6, s * 1.6); // techo verde botella
    ctx.fillStyle = "#e3b62b"; ctx.fillRect(sx - s * 0.8, sy - s * 0.12, s * 1.6, s * 0.24); // franja amarilla
  }
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawPed(x, y, a, walk, col) {
  ctx.save(); ctx.translate(SX(x), SY(y)); ctx.rotate(a); ctx.scale(Z, Z);
  const s = Math.sin(walk) * 0.35;
  ctx.fillStyle = "#222"; ctx.fillRect(s - 0.1, -0.3, 0.3, 0.16); ctx.fillRect(-s - 0.1, 0.14, 0.3, 0.16);
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 0.28, 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a2a1c"; ctx.beginPath(); ctx.arc(0.05, 0, 0.2, 0, 7); ctx.fill();
  ctx.restore();
}

// árboles: sombra + copa elevada con perspectiva
const visT = [];
function drawTrees() {
  const vw = W2 / Z, vh = H2 / Z;
  gQuery(tGrid, tSt, cam.x - vw - 10, cam.y - vh - 10, cam.x + vw + 10, cam.y + vh + 10, visT);
  const HC = 60 + 500 / Z;
  for (const i of visT) {
    const [x, y, kind, s] = trees[i]; const r = (kind ? 1.3 : 2.6) * s * Z;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(SX(x) + 0.8 * Z, SY(y) + 1.2 * Z, r, 0, 7); ctx.fill();
  }
  for (const i of visT) {
    const [x, y, kind, s] = trees[i];
    const h = (kind ? 9 : 6) * s, k = HC / (HC - h);
    const sx = W2 + (SX(x) - W2) * k, sy = H2 + (SY(y) - H2) * k, r = (kind ? 1.3 : 2.6) * s * Z * k;
    ctx.fillStyle = kind ? "#2a4a2c" : "#3d6b33"; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
    ctx.fillStyle = kind ? "#365c37" : "#548a44"; ctx.beginPath(); ctx.arc(sx - r * 0.25, sy - r * 0.25, r * 0.55, 0, 7); ctx.fill();
  }
}
// íconos y nombres de lugares
const visP = [];
function drawPOIs() {
  const vw = W2 / Z, vh = H2 / Z;
  gQuery(pGrid, pSt, cam.x - vw, cam.y - vh, cam.x + vw, cam.y + vh, visP);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const near = !player.car;
  for (const i of visP) {
    const p = pois[i];
    if (!near && !POI_TOP.has(p.c)) continue;
    if (p.c === "comida" || p.c === "hotel") { if (Z < 9) continue; }
    const sx = SX(p.x), sy = SY(p.y), big = POI_TOP.has(p.c);
    ctx.font = `${big ? 26 : 18}px "Segoe UI Emoji",sans-serif`;
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.arc(sx, sy, big ? 19 : 14, 0, 7); ctx.fill();
    ctx.fillText(POI_ICON[p.c] || "•", sx, sy + 1);
    ctx.font = `bold ${big ? 14 : 12}px Arial`;
    ctx.lineWidth = 3; ctx.strokeStyle = "#000"; ctx.strokeText(p.n, sx, sy + (big ? 30 : 24));
    ctx.fillStyle = big ? "#ffd84a" : "#fff"; ctx.fillText(p.n, sx, sy + (big ? 30 : 24));
  }
  ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
}

// edificios con perspectiva desde arriba
function drawBuildings() {
  const vw = W2 / Z, vh = H2 / Z, m = 40;
  gQuery(bGrid, bSt, cam.x - vw - m, cam.y - vh - m, cam.x + vw + m, cam.y + vh + m, visB);
  const HC = 60 + 500 / Z;
  visB.sort((i, j) => ((blds[j].cx - cam.x) ** 2 + (blds[j].cy - cam.y) ** 2) - ((blds[i].cx - cam.x) ** 2 + (blds[i].cy - cam.y) ** 2));
  const rx = [], ry = [];
  for (const i of visB) {
    const b = blds[i], p = b.p, n = p.length, k = HC / (HC - Math.min(b.h, HC * 0.6));
    for (let v = 0; v < n; v++) { rx[v] = W2 + (SX(p[v][0]) - W2) * k; ry[v] = H2 + (SY(p[v][1]) - H2) * k; }
    // muros
    for (let v = 0; v < n; v++) {
      const w = (v + 1) % n;
      let ex = p[w][0] - p[v][0], ey = p[w][1] - p[v][1]; const el = Math.hypot(ex, ey) || 1;
      let nx = ey / el, ny = -ex / el; if (b.ccw) { nx = -nx; ny = -ny; }
      // sólo muros que miran hacia afuera del centro de la cámara se ven
      const mx = (p[v][0] + p[w][0]) / 2 - cam.x, my = (p[v][1] + p[w][1]) / 2 - cam.y;
      if (nx * mx + ny * my < 0) continue;
      const sh = Math.max(0, Math.min(10, Math.round(5 + 5 * (nx * LIGHT[0] + ny * LIGHT[1]))));
      ctx.fillStyle = SHADES[b.w ?? b.c][Math.max(0, sh)];
      ctx.beginPath(); ctx.moveTo(SX(p[v][0]), SY(p[v][1])); ctx.lineTo(SX(p[w][0]), SY(p[w][1]));
      ctx.lineTo(rx[w], ry[w]); ctx.lineTo(rx[v], ry[v]); ctx.closePath(); ctx.fill();
    }
    // techo
    ctx.beginPath(); ctx.moveTo(rx[0], ry[0]); for (let v = 1; v < n; v++) ctx.lineTo(rx[v], ry[v]); ctx.closePath();
    ctx.fillStyle = ROOF_S[b.c]; ctx.fill();
    if (b.x && n === 4) { // casa: techo a dos aguas
      const ax = (rx[0] + rx[3]) / 2, ay = (ry[0] + ry[3]) / 2, bx = (rx[1] + rx[2]) / 2, by = (ry[1] + ry[2]) / 2;
      ctx.beginPath(); ctx.moveTo(rx[0], ry[0]); ctx.lineTo(rx[1], ry[1]); ctx.lineTo(bx, by); ctx.lineTo(ax, ay); ctx.closePath();
      ctx.fillStyle = ROOF_L[b.c]; ctx.fill();
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = Math.max(1, Z * 0.15); ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = Math.max(1, Z * 0.25); ctx.stroke();
    }
  }
}

function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    if (p.kind === "polvo") {
      p.x += Math.cos(wind.a) * wind.s * 2.2 * dt; p.y += (Math.sin(wind.a) * wind.s + Math.sin(p.life * 3) * 3) * dt;
      ctx.fillStyle = "rgba(220,210,180,.5)"; ctx.fillRect(SX(p.x), SY(p.y), Math.max(2, Z * 0.6), Math.max(1, Z * 0.15));
    } else if (p.kind === "humo") {
      p.x += Math.cos(wind.a) * wind.s * 0.3 * dt; p.y += Math.sin(wind.a) * wind.s * 0.3 * dt;
      ctx.fillStyle = `rgba(200,200,200,${p.life * 0.4})`; ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), Z * (1.8 - p.life), 0, 7); ctx.fill();
    } else if (p.kind === "fuego") {
      p.x += Math.cos(wind.a) * wind.s * 0.4 * dt; p.y += Math.sin(wind.a) * wind.s * 0.4 * dt;
      ctx.fillStyle = p.life > 0.5 ? `rgba(255,${120 + p.life * 100 | 0},30,.8)` : `rgba(60,60,60,${p.life})`;
      ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), Z * (1.4 - p.life * 0.6), 0, 7); ctx.fill();
    } else if (p.kind === "chispa") {
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.fillStyle = "#ffd84a"; ctx.fillRect(SX(p.x), SY(p.y), 3, 3);
    }
  }
}

// ---------------------------------------------------------------- HUD
let streetT = 0, lastStreet = "", lastBarrio = null, miniT = 0;
const tmpR = [];
function currentStreet(x, y) {
  gQuery(roadGrid, roadSt, x - 25, y - 25, x + 25, y + 25, tmpR);
  let best = "", bd = 25 * 25;
  for (const i of tmpR) {
    const r = roads[i]; if (!r.n) continue;
    for (let v = 1; v < r.p.length; v++) {
      const [qx, qy] = nearestOnSeg(x, y, r.p[v - 1][0], r.p[v - 1][1], r.p[v][0], r.p[v][1]);
      const d = (qx - x) ** 2 + (qy - y) ** 2; if (d < bd) { bd = d; best = r.n; }
    }
  }
  return best;
}
function drawMini(px, py, pa) {
  const S = 0.14, R = 110;
  mctx.fillStyle = "#4b5a3d"; mctx.fillRect(0, 0, 220, 220);
  const mx = x => (x - px) * S + R, my = y => (y - py) * S + R;
  mctx.beginPath(); M.sea.forEach(([x, y], i) => i ? mctx.lineTo(mx(x), my(y)) : mctx.moveTo(mx(x), my(y)));
  mctx.fillStyle = "#2b4f78"; mctx.fill();
  const out = [], r = R / S;
  gQuery(roadGrid, roadSt, px - r, py - r, px + r, py + r, out);
  mctx.lineCap = "round";
  for (const i of out) {
    const rd = roads[i]; if (!rd.d) continue;
    mctx.beginPath(); rd.p.forEach(([x, y], j) => j ? mctx.lineTo(mx(x), my(y)) : mctx.moveTo(mx(x), my(y)));
    mctx.strokeStyle = rd.w >= 11 ? "#e0c060" : "#bbb"; mctx.lineWidth = rd.w >= 11 ? 2.5 : 1.2; mctx.stroke();
  }
  const pf = (performance.now() / 250 | 0) % 2;
  for (const c of cars) if (c.npc) {
    if (c.persigue) { mctx.fillStyle = pf ? "#4a8dff" : "#ff3b3b"; mctx.fillRect(mx(c.x) - 3, my(c.y) - 3, 6, 6); } // patrulla persiguiendo
    else { mctx.fillStyle = "#ff3b3b"; mctx.fillRect(mx(c.x) - 1, my(c.y) - 1, 2, 2); }
  }
  mctx.save(); mctx.translate(R, R); mctx.rotate(pa);
  mctx.beginPath(); mctx.moveTo(8, 0); mctx.lineTo(-5, -5); mctx.lineTo(-2, 0); mctx.lineTo(-5, 5); mctx.closePath();
  mctx.fillStyle = "#fff"; mctx.fill(); mctx.strokeStyle = "#000"; mctx.stroke(); mctx.restore();
  // los puntos cardinales y el viento van en el aro (arte.js)
  if (window.VIDA) VIDA.mini(px, py);
}

// ---------------------------------------------------------------- mapa completo (M)
let mapaOn = false, mapaBase = null, mapaS = 0;
const $mapa = document.getElementById("mapa"), mpx = $mapa.getContext("2d");
function toggleMapa() {
  mapaOn = !mapaOn; $mapa.style.display = mapaOn ? "block" : "none";
  if (mapaOn && !mapaBase) buildMapaBase();
}
function buildMapaBase() {
  const S = 0.32; mapaS = S;
  const w = Math.ceil((BX1 - BX0) * S), h = Math.ceil((BY1 - BY0) * S);
  mapaBase = document.createElement("canvas"); mapaBase.width = w; mapaBase.height = h;
  const c = mapaBase.getContext("2d");
  const X = x => (x - BX0) * S, Y = y => (y - BY0) * S;
  c.fillStyle = "#4b5a3d"; c.fillRect(0, 0, w, h);
  const poly = p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); };
  poly(M.sea); c.fillStyle = "#2b4f78"; c.fill();
  for (const a of areas) { poly(a.p); c.fillStyle = AREA_COL[a.k] || "#555"; c.fill(); }
  c.fillStyle = "rgba(200,120,100,.55)";
  for (const b of blds) { poly(b.p); c.fillStyle = b.x ? "rgba(190,90,75,.6)" : "rgba(235,225,205,.85)"; c.fill(); }
  c.lineCap = "round"; c.lineJoin = "round";
  for (const r of roads) { if (!r.d) continue; poly(r.p); c.strokeStyle = r.w >= 11 ? "#e0c060" : "#cfcfcf"; c.lineWidth = Math.max(1, r.w * S * (r.w >= 11 ? 1.6 : 1)); c.stroke(); }
}
function drawMapa() {
  const W = innerWidth, H = innerHeight;
  if ($mapa.width !== W) { $mapa.width = W; $mapa.height = H; }
  const sc = Math.min(W / mapaBase.width, H / mapaBase.height) * 0.96;
  window.__mapaT = { ox: (W - mapaBase.width * sc) / 2, oy: (H - mapaBase.height * sc) / 2, k: mapaS * sc }; // para teletransportarse con clic (editor)
  const ox = (W - mapaBase.width * sc) / 2, oy = (H - mapaBase.height * sc) / 2;
  mpx.fillStyle = "#111"; mpx.fillRect(0, 0, W, H);
  mpx.drawImage(mapaBase, ox, oy, mapaBase.width * sc, mapaBase.height * sc);
  const X = x => ox + (x - BX0) * mapaS * sc, Y = y => oy + (y - BY0) * mapaS * sc;
  mpx.textAlign = "center"; mpx.textBaseline = "middle";
  // barrios principales
  mpx.font = "italic 11px Arial"; mpx.fillStyle = "rgba(255,255,255,.55)";
  const used = [];
  for (const b of barrios) {
    if (/Condominio|Loteo|Etapa|Poblaci|Portal|Valle .* \d/.test(b.n)) continue;
    const x = X(b.x), y = Y(b.y), w = mpx.measureText(b.n).width / 2 + 4;
    if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 14)) continue;
    used.push([x, y, w]); mpx.fillText(b.n, x, y);
  }
  for (const p of pois) {
    if (!POI_TOP.has(p.c)) continue;
    mpx.font = '16px "Segoe UI Emoji",sans-serif'; mpx.fillText(POI_ICON[p.c], X(p.x), Y(p.y));
  }
  const f = player.car || player, a = player.car ? player.car.a : player.a;
  mpx.save(); mpx.translate(X(f.x), Y(f.y)); mpx.rotate(a);
  mpx.beginPath(); mpx.moveTo(14, 0); mpx.lineTo(-9, -9); mpx.lineTo(-4, 0); mpx.lineTo(-9, 9); mpx.closePath();
  mpx.fillStyle = "#ff3b3b"; mpx.fill(); mpx.strokeStyle = "#fff"; mpx.lineWidth = 2; mpx.stroke(); mpx.restore();
  mpx.font = "bold 22px Arial Black"; mpx.fillStyle = "#ffd84a"; mpx.textAlign = "left";
  mpx.fillText("PUNTA ARENAS — M para cerrar", 20, 30);
  mpx.textAlign = "start"; mpx.textBaseline = "alphabetic";
}

// ---------------------------------------------------------------- loop
// adentro de un edificio la ciudad está en pausa, pero el reloj, la plata y los avisos siguen vivos
function hudAdentro(dt) {
  if (window.VIDA) $hud.innerHTML = VIDA.hud() + ((window.INTERIOR && INTERIOR.dentro && INTERIOR.plan && INTERIOR.plan.nombre) || "Casino Dreams");
  if (typeof $aviso !== "undefined" && $aviso.style.display !== "none") $aviso.style.display = "none";
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $msg.style.opacity = 0; }
  if (typeof subT !== "undefined" && subT > 0) { subT -= dt; if (subT <= 0) sub(""); }
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // primero: una excepción en un frame no congela el juego para siempre
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (window.CASINO && CASINO.dentro) { CASINO.update(dt); if (window.VISTA3D) VISTA3D.render(dt); hudAdentro(dt); return; } // adentro del casino: la ciudad se pausa
  if (window.INTERIOR && INTERIOR.dentro) { INTERIOR.update(dt); if (window.VISTA3D) VISTA3D.render(dt); hudAdentro(dt); return; } // adentro de un edificio: la ciudad se pausa
  if (window.FOTO && FOTO.on) { FOTO.update(dt); if (window.VISTA3D) VISTA3D.render(1e-4); return; } // modo foto: el mundo queda quieto
  updateWind(dt); simT += dt;
  updatePlayer(dt);
  const focus = player.car || player;
  for (const c of cars) {
    if (c.npc && !c.dead) updateNPC(c, dt, focus); else updateParked(c, dt);
    if (c.dead && c.burn > 0) { c.burn -= dt; if (Math.random() < 0.6) parts.push({ x: c.x + (Math.random() - .5) * 2, y: c.y + (Math.random() - .5) * 2, life: 1, kind: "fuego" }); }
    else if (!c.dead && c.hp < 35 && Math.random() < 0.3) parts.push({ x: c.x, y: c.y, life: 1, kind: "humo" });
  }
  npcChoques(focus);
  if (window.VIDA) VIDA.update(dt);
  // gestionar tráfico
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (c === player.car) continue;
    const d = Math.hypot(c.x - focus.x, c.y - focus.y);
    if ((c.npc && d > 600) || (c.sunk && d > 50) || (c.dead && d > 400)) cars.splice(i, 1);
  }
  if (cars.filter(c => c.npc).length < NPC_MAX) spawnNPC(focus);
  // peatones que huyen
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i]; p.flee -= dt; if (p.flee <= 0) { peds.splice(i, 1); continue; }
    const dx = p.x - focus.x, dy = p.y - focus.y, d = Math.hypot(dx, dy) || 1;
    p.a = Math.atan2(dy, dx); p.x += dx / d * 6 * dt; p.y += dy / d * 6 * dt; p.walk = (p.walk || 0) + dt * 14;
    const h = collideWorld(p.x, p.y, 0.45); if (h) { p.x += h[0]; p.y += h[1]; }
  }

  // cámara
  const spd = player.car ? Math.hypot(player.car.vx, player.car.vy) : 0;
  const SC = Math.min(cv.width, cv.height) / 800; // escala según pantalla
  const zt = (player.car ? 9 - Math.min(4.5, spd * 0.14) : 12) * SC;
  Z += (zt - Z) * Math.min(1, dt * 1.5);
  const vx = player.car ? player.car.vx : 0, vy = player.car ? player.car.vy : 0;
  cam.x += (focus.x + vx * 0.9 - cam.x) * Math.min(1, dt * 4);
  cam.y += (focus.y + vy * 0.9 - cam.y) * Math.min(1, dt * 4);

  if (view && window.VISTA3D) { for (let i = parts.length - 1; i >= 0; i--) { parts[i].life -= dt; if (parts[i].life <= 0) parts.splice(i, 1); } if (!mapaOn) window.VISTA3D.render(dt); } // con el mapa abierto el 3D no se ve: no se dibuja
  else {
  drawWorld();
  drawTrees();
  drawSignals();
  drawKioscos();
  for (const c of cars) drawCar(c);
  if (window.VIDA) VIDA.draw2D();
  for (const p of peds) drawPed(p.x, p.y, p.a, p.walk, p.col);
  if (!player.car) drawPed(player.x, player.y, player.a, player.walk, "#3b7bd8");
  drawBuildings();
  drawParts(dt);
  drawPOIs();
  }
  if (mapaOn) drawMapa();

  // HUD
  streetT -= dt;
  if (streetT <= 0) {
    streetT = 0.5;
    const s = currentStreet(focus.x, focus.y);
    const bz = currentBarrio(focus.x, focus.y);
    if ((s && s !== lastStreet) || bz !== lastBarrio) {
      if (s) lastStreet = s; lastBarrio = bz;
      $calle.innerHTML = lastStreet.toUpperCase() + (bz ? `<div style="font-size:15px;letter-spacing:.6px;color:#e2a93b">${bz}</div>` : "");
    }
  }
  miniT -= dt;
  if (miniT <= 0) { miniT = 0.1; drawMini(focus.x, focus.y, player.car ? player.car.a : player.a); }
  const kmh = Math.round(spd * 3.6);
  const pc = player.car, nitroHud = pc && pc.mod && pc.mod.nitro ? `Nitro <span style="display:inline-block;width:80px;height:8px;background:#0008;vertical-align:middle;border-radius:4px;overflow:hidden"><span style="display:block;height:100%;width:${pc.nitroCarga | 0}%;background:${pc.nitroOn ? "#7fe0ff" : "#2a8ad8"}"></span></span><br>` : "";
  $hud.innerHTML = (window.VIDA ? VIDA.hud() : "") + (player.car ? `<span class="v">${kmh}</span> km/h${pc.rpm ? ` <small style="opacity:.8">${pc.reversa ? "R" : "D" + (pc.marchaN || 1)} · ${Math.round(pc.rpm / 100) * 100} rpm</small>` : ""}<br>Auto: ${Math.max(0, Math.round(player.car.hp))}%${pc.mod && pc.mod.blindaje ? " 🛡" + pc.mod.blindaje : ""}<br>${nitroHud}` : "A pie<br>")
    + `Viento: ${Math.round(wind.s * 3.6)} km/h ${wind.s > 15 ? "⚠ ráfagas" : ""}<br>Altura: ${Math.round(heightAt(focus.x, focus.y))} m`
    + (player.car && Math.abs(player.car.slope || 0) > 0.03 ? ` · ${player.car.slope > 0 ? "subida" : "bajada"} ${Math.round(Math.abs(player.car.slope) * 100)}%` : "");
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $msg.style.opacity = 0; }
}

placeStartCar();
for (let i = 0; i < 6; i++) { // algunos estacionados cerca de la plaza
  const n = nearestNode(START.x + (Math.random() - .5) * 300, START.y + (Math.random() - .5) * 300);
  if (n < 0) continue; const nb = OUT[n][0];
  const a = Math.atan2(GN[nb][1] - GN[n][1], GN[nb][0] - GN[n][0]);
  const c = newCar(GN[n][0] - Math.sin(a) * 3.2 + Math.cos(a) * 8, GN[n][1] + Math.cos(a) * 3.2 + Math.sin(a) * 8, a); c.parked = true; cars.push(c);
}
for (let i = 0; i < NPC_MAX; i++) spawnNPC(player);
setTimeout(() => { $ayuda.style.display = "none"; }, 20000); // la H la vuelve a mostrar
requestAnimationFrame(frame); // vista desde arriba (2D) de fondo, detrás del loading: ya se puede jugar mientras carga el 3D
// pantalla de carga (estilo GTA): construye el mundo 3D y, listo, entra directo en tercera persona
const TIPS = ["El viento en Punta Arenas puede superar los 100 km/h: cuidado al doblar.", "Mantén F junto a un auto para subirte, o para robarlo si tiene dueño.",
  "Si dejas el auto atravesado en la calle, los conductores se van a enojar.", "C cambia la cámara: desde arriba, en tercera persona o en primera.",
  "De noche hay más curaos al volante: ojo con las luces que vienen cruzadas.", "M abre el mapa con GPS para llegar a tus viajes y trabajos.",
  "Carabineros revisa la patente en los controles: un auto robado te complica.", "T abre el celular: ahí están los viajes de Ruta Austral.",
  "Hay doce murales repartidos por la ciudad: cada uno cuenta un relato.", "I abre el modo foto: arma tu propia postal de Punta Arenas."];
const $carga = document.getElementById("carga"), $crTip = document.getElementById("crTip");
if ($crTip) $crTip.textContent = TIPS[Math.random() * TIPS.length | 0];
function esperaVista3D(intentos = 0) {
  if (window.VISTA3D) {
    requestAnimationFrame(() => requestAnimationFrame(() => { // dos cuadros: que alcance a pintarse el loading antes de la construcción (que traba el hilo)
      try { VISTA3D.show(true); setView(1); } catch (e) { console.error(e); view = 0; cv.style.display = ""; flash("3D no cargó: sigues desde arriba", "#ff6a5a"); }
      if ($carga) { $carga.classList.add("fuera"); setTimeout(() => $carga.remove(), 650); }
    }));
  } else if (intentos < 400) setTimeout(() => esperaVista3D(intentos + 1), 50); // ~20 s de margen
  else { if ($carga) { $carga.classList.add("fuera"); setTimeout(() => $carga.remove(), 650); } flash("3D no cargó: sigues desde arriba", "#ff6a5a"); }
}
esperaVista3D();
