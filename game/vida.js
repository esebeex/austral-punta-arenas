// Vida en la ciudad: peatones con ropa de Punta Arenas + celular con app de viajes (misiones secundarias).
// Se carga después de game.js y usa sus globales (roads, player, cars, pois, heightAt, ...).
"use strict";

// ------------------------------------------------------------------ ropa típica
// Clima: viento casi constante (ráfagas >100 km/h), frío todo el año -> parkas y cortavientos oscuros,
// gorros, bufandas, jeans/pantalón oscuro, ropa en capas (observado también en Street View).
const ROPA = {
  parka: ["#1c1f24", "#1c1f24", "#23324a", "#2f3338", "#3a3f36", "#4a2a2e", "#5a5f66", "#7a1f24", "#1f4a5a", "#c9a24a", "#b8462f", "#e2e0da"],
  pantalon: ["#2a3a58", "#2a3a58", "#1b1b1d", "#3b3d42", "#4b4536", "#2e3440"],
  gorro: [null, null, "#1b1b1b", "#7a1f24", "#3b3d42", "#c9a24a", "#2a4a7a", "#d8d4c8", "#4f6b3a"],
  bufanda: [null, null, null, "#8a2a2a", "#4a4a4a", "#c8b48a", "#2f4f6f"],
  pelo: ["#1a120c", "#2a1d14", "#3a2a1c", "#5a4030", "#8a8a8a", "#c9c9c9", "#6a4a2a"],
  piel: ["#e2b896", "#d6a07c", "#c99572", "#b07a58", "#8f5f44"],
};
const pick = (a) => a[Math.random() * a.length | 0];
function ropaNueva() {
  if (Math.random() < 0.11) return ropaFlaite();
  return { jacket: pick(ROPA.parka), pants: pick(ROPA.pantalon), beanie: pick(ROPA.gorro), scarf: pick(ROPA.bufanda),
    hair: pick(ROPA.pelo), skin: pick(ROPA.piel), coat: Math.random() < 0.25,
    largo: Math.random() < 0.4, mochila: Math.random() < 0.18 ? pick(["#2a2a2e", "#7a2a2a", "#2a4a6a", "#4a5a3a"]) : null,
    alto: 0.9 + Math.random() * 0.2, ancho: 0.9 + Math.random() * 0.3 };
}
// estilo flaite: buzo deportivo de dos piezas (mismo color, franjas blancas), jockey con visera (a veces al revés),
// zapatillas blancas, banano cruzado al pecho, a veces cadena. Caminan más lento, como pasando la tarde.
function ropaFlaite() {
  const buzo = pick(["#111114", "#1b2a5a", "#5a0f14", "#2d2d33", "#0f3d2a", "#e9e9ea", "#3a3a8a"]);
  return { jacket: buzo, pants: buzo, raya: buzo === "#e9e9ea" ? "#111114" : "#f2f2f2", beanie: null, jockey: pick(["#111114", "#f2f2f2", "#c8102e", "#1b2a5a"]),
    jockeyAtras: Math.random() < 0.4, zapas: "#f4f4f4", banano: pick(["#111114", "#2a2a2e", "#5a4a2a"]), cadena: Math.random() < 0.4,
    hair: pick(["#1a120c", "#2a1d14", "#111"]), skin: pick(ROPA.piel), largo: false, alto: 0.95 + Math.random() * 0.12, ancho: 0.85 + Math.random() * 0.15, flaite: true };
}
const NOMBRES = ["Javiera", "Don Hernán", "Doña Marta", "Matías", "Catalina", "Don Ramiro", "Fernanda", "Ignacio", "Valentina",
  "Don Luis", "Constanza", "Tomás", "Doña Gladys", "Benjamín", "Francisca", "Cristóbal", "Doña Iris", "Joaquín", "Antonia", "Don Pedro"];
const CHARLA = [
  "Qué viento hoy, ¿ah? Casi me vuela en la esquina.",
  "¿Usted es de acá o se vino del norte?",
  "Después tengo que pasar a la Zona Franca.",
  "Ojo con el hielo cuando baje por Fagnano en invierno.",
  "Mi abuelo llegó de Croacia, ¿sabía?",
  "Este verano no pasó de quince grados...",
  "Apúrese que se me enfría el café.",
  "¿Le puso cadenas al auto el año pasado?",
  "Allá en el Estrecho a veces se ven toninas.",
  "Las cuatro estaciones en un día, así es Punta Arenas.",
];

// ------------------------------------------------------------------ peatones
const gente = [];
let GENTE_MAX = 90; // cuántos peatones a la vez (se puede cambiar desde la consola para probar)
window.gente = gente;
const CAMINABLE = new Set(["residential", "tertiary", "secondary", "primary", "living_street", "unclassified", "pedestrian"]);
function puntoVereda(r, i, t, side) {
  const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], L = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / L, uy = (by - ay) / L, off = r.w / 2 + 2.45; // por el lado de las casas: los autos estacionados se suben a la solera
  return [ax + ux * t - uy * off * side, ay + uy * t + ux * off * side, Math.atan2(uy, ux), L];
}
function spawnPeaton(cerca, dmin = 60, dmax = 220) {
  const tmp = [];
  for (let k = 0; k < 20; k++) {
    const ang = Math.random() * Math.PI * 2, d = dmin + Math.random() * (dmax - dmin);
    const x = cerca.x + Math.cos(ang) * d, y = cerca.y + Math.sin(ang) * d;
    gQuery(roadGrid, roadSt, x - 30, y - 30, x + 30, y + 30, tmp);
    const cand = tmp.filter(j => CAMINABLE.has(roads[j].k));
    if (!cand.length) continue;
    const r = roads[cand[Math.random() * cand.length | 0]];
    const i = Math.random() * (r.p.length - 1) | 0;
    const side = Math.random() < 0.5 ? 1 : -1;
    const [, , , L] = puntoVereda(r, i, 0, side);
    const p = { r, i, t: Math.random() * L, dir: Math.random() < 0.5 ? 1 : -1, side, spd: 1.1 + Math.random() * 0.5,
      walk: Math.random() * 6, ropa: ropaNueva(), estado: "camina", timer: 0, x: 0, y: 0, a: 0 };
    posPeaton(p);
    if (collideWorld(p.x, p.y, 0.4) || inSea(p.x, p.y)) continue;
    gente.push(p); return p;
  }
  return null;
}
// --- cruzar la calle: al llegar al final de su cuadra, el peatón sigue por otra calle que sale de esa esquina
// (a veces cruzando la calzada hasta la vereda de enfrente). Mientras cruza (estado "cruza") los autos le frenan.
const _tmpCruce = [];
// ¿Cómo es el cruce de a hasta b en la esquina (ex, ey)? "cruce" = cruza una calzada derecho (por donde va el paso de
// peatones y el semáforo) · "esquina" = dobla sin pisar calzada · "mal" = en diagonal por el medio de la esquina o a
// través de un edificio o el mar. Los "mal" no se usan: no hay otro camino que el paso de peatones.
function tipoCruce(a, b, ex, ey) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 1.5));
  let calzada = false;
  for (let k = 1; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n;
    if (collideWorld(x, y, 0.2) || inSea(x, y)) return "mal";
    if (enCalzada(x, y, 0)) calzada = true; }
  if (!calzada) return "esquina";
  const q = nearestOnSeg(ex, ey, a[0], a[1], b[0], b[1]);
  return Math.hypot(q[0] - ex, q[1] - ey) < 2.5 ? "mal" : "cruce";
}
// Caminos posibles para un peatón que está en (ox, oy), al final (extremo) de la calle r0. Lo usa también el modo X.
function opcionesCruce(r0, extremo, ox, oy, conMal = false) {
  const [ex, ey] = r0.p[extremo], out = [];
  gQuery(roadGrid, roadSt, ex - 4, ey - 4, ex + 4, ey + 4, _tmpCruce);
  for (const j of _tmpCruce) { const r = roads[j]; if (r === r0 || !CAMINABLE.has(r.k) || r.p.length < 2) continue;
    let i, dir;
    if (Math.hypot(r.p[0][0] - ex, r.p[0][1] - ey) < 2.5) { i = 0; dir = 1; }
    else if (Math.hypot(r.p[r.p.length - 1][0] - ex, r.p[r.p.length - 1][1] - ey) < 2.5) { i = r.p.length - 2; dir = -1; }
    else continue;
    for (const side of [1, -1]) {
      const L = puntoVereda(r, i, 0, side)[3], t = dir > 0 ? 0.5 : L - 0.5, [tx, ty] = ajustarVereda(...puntoVereda(r, i, t, side).slice(0, 2), r);
      if (Math.hypot(tx - ox, ty - oy) > 30) continue;
      const tipo = tipoCruce([ox, oy], [tx, ty], ex, ey);
      if (tipo !== "mal" || conMal) out.push({ r, i, dir, side, t, tx, ty, tipo });
    } }
  return out;
}
// --- al llegar al final de su cuadra, el peatón sigue por otra calle que sale de esa esquina: dobla por la misma
// vereda o cruza DERECHO la calzada (nunca en diagonal). Mientras cruza (estado "cruza") los autos le frenan.
// Semáforo de una esquina (o null): el de tipo "S" más cercano a menos de 20 m. Se guarda por esquina.
const _semEsq = new Map();
function semaforoDe(ex, ey) {
  const k = Math.round(ex) + "," + Math.round(ey); if (_semEsq.has(k)) return _semEsq.get(k);
  let best = null, bd = 20; for (const sg of SIG) { if (sg.k !== "S") continue; const d = Math.hypot(sg.x - ex, sg.y - ey); if (d < bd) { bd = d; best = sg; } }
  _semEsq.set(k, best); return best;
}
// ¿Puede cruzar ahora? Verde para los autos que van en su mismo sentido (luz de game.js) y le alcanza el verde para
// llegar al otro lado. Fase de game.js: 0-8 s verde, 8-10 amarillo, 10-20 rojo.
function verdePeaton(p) {
  const c = p.cruce; if (!c || !c.sg) return true;
  if (luz(c.sg, c.ns) !== "g") return false;
  const t = (simT + c.sg.ph) % 20, a = c.ns ? (t + 10) % 20 : t, demora = Math.hypot(c.tx - p.x, c.ty - p.y) / (p.spd * 1.25);
  return 8 - a >= demora;
}
// --- al llegar al final de su cuadra, el peatón sigue por otra calle que sale de esa esquina: dobla por la misma
// vereda o cruza DERECHO la calzada (nunca en diagonal). Si hay semáforo espera su verde en la esquina (estado
// "semaforo"); algún apurado se pasa igual. Mientras cruza (estado "cruza") los autos le frenan.
function empezarCruce(p, extremo) {
  if (Math.random() < 0.25) return false; // a veces se devuelve igual
  const opc = opcionesCruce(p.r, extremo, p.x, p.y);
  if (!opc.length) return false;
  const o = opc[Math.random() * opc.length | 0], [ex, ey] = p.r.p[extremo];
  // el que arranca asustado (le robaste, le pegaste, vio un arma) cruza en rojo sin mirar: va preocupado por su vida
  p.cruce = { r: o.r, i: o.i, dir: o.dir, side: o.side, t: o.t, tx: o.tx, ty: o.ty, huye: p.estado === "huye" ? Math.max(p.timer, 1.5) : 0 };
  p.estado = "cruza";
  if (o.tipo === "cruce") { const sg = semaforoDe(ex, ey);
    if (sg) { p.cruce.sg = sg; p.cruce.ns = Math.abs(o.ty - p.y) > Math.abs(o.tx - p.x);
      if (p.apurado === undefined) p.apurado = Math.random() < (p.ropa && p.ropa.flaite ? 0.4 : 0.05);
      if (!p.apurado && !p.cruce.huye && !verdePeaton(p)) { p.estado = "semaforo"; p.esperaLuz = 0; p.a = Math.atan2(o.ty - p.y, o.tx - p.x); } } }
  return true;
}
function cruzar(p, dt) {
  const c = p.cruce, dx = c.tx - p.x, dy = c.ty - p.y, d = Math.hypot(dx, dy), v = c.huye ? 4.5 : p.spd * 1.25;
  p.a = Math.atan2(dy, dx); p.walk += dt * v * 4.5;
  if (d < 0.4) { p.r = c.r; p.i = c.i; p.dir = c.dir; p.side = c.side; p.t = c.t; p.estado = c.huye ? "huye" : "camina"; if (c.huye) p.timer = c.huye; p.cruce = null; posPeaton(p); return; }
  p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt);
}
function posPeaton(p) {
  let [x, y, a] = puntoVereda(p.r, p.i, p.t, p.side);
  [x, y] = ajustarVereda(x, y, p.r);
  p.x = x; p.y = y; p.a = p.dir > 0 ? a : a + Math.PI;
}
// En las esquinas la línea de vereda de una calle se mete en la calzada de la que cruza: se empuja el punto a la vereda
// de esa otra calle (dos pasadas por si hay dos calles cruzando). Solo calles con auto (r.d).
const _tmpVer = [];
// ¿(x, y) cae sobre la calzada de alguna calle con autos (con margen extra en metros)? Lo usan los faroles, basureros, etc.
window.enCalzada = function (x, y, margen = 0.4) {
  gQuery(roadGrid, roadSt, x - 14, y - 14, x + 14, y + 14, _tmpVer);
  for (const j of _tmpVer) { const r = roads[j]; if (!r.d) continue; const lim = r.w / 2 + margen;
    for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(x, y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]); if (Math.hypot(x - q[0], y - q[1]) < lim) return true; } }
  return false;
};
// ¿hay OTRA calzada casi paralela a (ux, uy) a menos de su ancho/2 + margen? (doble vía: veredas del bandejón que se pisan)
window.enCalzadaParalela = function (x, y, ux, uy, margen, propiaP) {
  gQuery(roadGrid, roadSt, x - 20, y - 20, x + 20, y + 20, _tmpVer);
  for (const j of _tmpVer) { const r = roads[j]; if (!r.d || r.p === propiaP) continue; const lim = r.w / 2 + margen;
    for (let k = 1; k < r.p.length; k++) { const a = r.p[k - 1], b = r.p[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (Math.abs(((b[0] - a[0]) * ux + (b[1] - a[1]) * uy) / L) < 0.8) continue;
      const q = nearestOnSeg(x, y, a[0], a[1], b[0], b[1]); if (Math.hypot(x - q[0], y - q[1]) < lim) return true; } }
  return false;
};
function fueraDeCalzada(x, y, propia) {
  for (let pasada = 0; pasada < 2; pasada++) {
    gQuery(roadGrid, roadSt, x - 12, y - 12, x + 12, y + 12, _tmpVer); let mejor = null;
    for (const j of _tmpVer) { const r = roads[j]; if (!r.d || r === propia) continue; const lim = r.w / 2 + 0.6;
      for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(x, y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]); const d = Math.hypot(x - q[0], y - q[1]);
        if (d < lim && (!mejor || lim - d > mejor[3])) mejor = [q[0], q[1], d, lim - d]; } }
    if (!mejor) break;
    const [qx, qy, d] = mejor, ux = d > 1e-3 ? (x - qx) / d : 1, uy = d > 1e-3 ? (y - qy) / d : 0, lim = d + mejor[3];
    x = qx + ux * (lim + 0.9); y = qy + uy * (lim + 0.9);
  }
  return [x, y];
}
// Punto de vereda definitivo: fuera de la calzada de las calles que cruzan y, si eso lo dejó dentro de un edificio
// (esquinas con casas pegadas a la solera, calles angostas), empujado afuera del muro. Lo usan los peatones y el modo X.
function ajustarVereda(x, y, r) {
  [x, y] = fueraDeCalzada(x, y, r);
  for (let k = 0; k < 3; k++) { const h = collideWorld(x, y, 0.35); if (!h) break; x += h[0] * 1.05; y += h[1] * 1.05; }
  return [x, y];
}
// vereda caminable más cercana a (x, y): { r, i, t, side, qx, qy } o null. Sirve para "soltar" a un peatón en otro lugar.
function anclaVereda(x, y, maxD = 40) {
  const tmp = []; gQuery(roadGrid, roadSt, x - maxD, y - maxD, x + maxD, y + maxD, tmp);
  let best = null, bd = maxD * maxD;
  for (const j of tmp) { const r = roads[j]; if (!CAMINABLE.has(r.k)) continue;
    for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], [qx, qy] = nearestOnSeg(x, y, ax, ay, bx, by), d = (qx - x) ** 2 + (qy - y) ** 2;
      if (d < bd) { bd = d; best = { r, i, t: Math.hypot(qx - ax, qy - ay), side: (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0 ? 1 : -1, qx, qy }; }
    } }
  return best;
}
function anclarPeaton(p, x, y) { // deja al peatón caminando por la vereda más cercana a (x, y); false si no hay
  const an = anclaVereda(x, y); if (!an) return false;
  p.r = an.r; p.i = an.i; p.t = an.t; p.side = an.side; posPeaton(p); return true;
}
function quitarPeaton(p) { const i = gente.indexOf(p); if (i >= 0) gente.splice(i, 1); }
// estado de reposo de un peatón: los que esperan en paradero, están sentados o conversan vuelven a eso (y a su lugar)
function reposo(p) {
  p.estado = p.base || "camina";
  if (p.base && p.bx !== undefined) { p.x = p.bx; p.y = p.by; p.a = p.ba; }
}
function updateGente(dt) {
  const f = player.car || player;
  for (let k = gente.length - 1; k >= 0; k--) {
    const p = gente[k];
    if (p !== viaje?.pasajero && p !== oferta?.pas && !p.evento && !(p.asustado && p.estado === "huye") && Math.hypot(p.x - f.x, p.y - f.y) > 280) { gente.splice(k, 1); continue; } // el asustado se borra solo cuando ya no lo ves (más abajo)
    // atropellos: el peatón sale disparado según la velocidad real del auto (de a poco si viene lento, lanzado si
    // viene rápido), desliza con fricción hasta pararse y recién ahí empieza a contar el tiempo tirado. Deja sangre
    // en el impacto y otra mancha donde termina de deslizar (vista3d.js, window.sangrar).
    if (p.estado === "camina" || p.estado === "espera" || p.estado === "paradero" || p.estado === "charla" || p.estado === "saluda" || p.estado === "cruza" || p.estado === "pelea" || p.estado === "control") for (const c of cars) {
      if (c.dead || c.persigue) continue; const v = Math.hypot(c.vx, c.vy); // la patrulla con sirena no atropella
      if (v > 3 && Math.hypot(c.x - p.x, c.y - p.y) < 1.9) {
        const ang = Math.atan2(c.vy, c.vx);
        p.estado = "caido"; p.fall = ang; p.vx = Math.cos(ang) * v * 0.6; p.vy = Math.sin(ang) * v * 0.6;
        p.timer = Math.min(9, 2.2 + v * 0.22); p.sangrado = false; // a baja velocidad: un rato tirado; a 60+ km/h: varios segundos
        if (window.sangrar) sangrar(p.x, p.y, Math.min(1, v / 18));
        if (c === player.car) { flash("¡CUIDADO!", "#ff4a3a"); if (viaje && viaje.fase === "llevar") viaje.malos++;
          DELITOS.atropellados++; if (v > 15) DELITOS.muertos++; // prontuario, para la audiencia con el juez (detener())
          if (window.registrarDelito) registrarDelito(v > 15 ? "ATROPELLO / CHOQUE MÚLTIPLE" : "LESIONES MENOS GRAVES", v > 15 ? "alto" : "bajo");
          if (window.IA) IA.recordar(p, "lo atropelló"); if (window.EVENTO) EVENTO("choque", p.x, p.y); } // memoria del NPC: te reconoce si te vuelve a ver (ia.js)
        if (p === viaje?.pasajero) cancelarViaje("Atropellaste a tu pasajero. Viaje cancelado.");
      }
    }
    // estados que no pueden quedar pegados: "subiendo" solo existe para el pasajero del viaje en curso, y
    // "espera" solo para el pasajero/oferta, el menú abierto o el aviso de Interactuar.
    if (p.estado === "subiendo" && p !== viaje?.pasajero) reposo(p);
    if (p.estado === "espera" && p !== viaje?.pasajero && p !== oferta?.pas && p !== menuP && p !== avisoP) reposo(p);
    if (p.estado === "caido") {
      const sp = Math.hypot(p.vx || 0, p.vy || 0);
      if (sp > 0.15) { // deslizando/rodando por el golpe: la fricción lo va frenando
        p.x += p.vx * dt; p.y += p.vy * dt;
        const h = collideWorld(p.x, p.y, 0.35); if (h) { p.x += h[0]; p.y += h[1]; p.vx *= -0.25; p.vy *= -0.25; }
        const fr = Math.max(0, 1 - dt * 5.5); p.vx *= fr; p.vy *= fr;
      } else { p.vx = p.vy = 0; if (!p.sangrado) { p.sangrado = true; if (window.sangrar) sangrar(p.x, p.y, 0.7); } } // charco donde quedó tendido
      p.timer -= dt; if (p.timer <= 0) { if (p.pelear && p.hp > 0) { p.pelear = false; p.estado = "pelea"; p.timer = 30; p.atkT = 1; } else { p.estado = "huye"; p.timer = 5; p.base = null; } } continue;
    }
    if (p.estado === "pelea") { if (window.PELEA) PELEA.peaton(p, dt); else p.estado = "huye"; continue; } // te está peleando (pelea.js)
    if (p.estado === "cruza") { cruzar(p, dt); continue; } // cruzando la calle
    if (p.estado === "semaforo") { p.walk = 0; p.esperaLuz += dt; // esperando el verde en la esquina
      if (verdePeaton(p) || p.esperaLuz > 45) p.estado = "cruza"; continue; }
    if (p.estado === "charla") { p.walk += dt * 2; continue; } // grupo conversando en la vereda
    if (p.estado === "llama") { p.walk = 0; continue; }
    if (p.estado === "mira" || p.estado === "graba") { if (window.IA) IA.peaton(p, dt); else p.estado = "camina"; continue; } // curiosos (ia.js) // testigo llamando a Carabineros (policia.js)
    if (p.estado === "reclama") { if (window.CHOQUES) CHOQUES.peaton(p, dt); else quitarPeaton(p); continue; } // conductor chocado (choques.js)
    if (p.estado === "paradero") { // esperando la micro: de pie, mirando hacia la calle y de vez en cuando hacia donde viene
      p.walk = 0; p.mira = (p.mira || 0) + dt; p.a = p.ba + Math.sin(p.mira * 0.35 + p.spd * 9) * 0.9; continue; }
    if (p.estado === "servicio") continue; // bomberos y recolectores: los mueve camiones.js
    if (p.estado === "sentado" || p.estado === "control") { p.walk = 0; continue; } // control: fiscalizador de pie (fiscaliza.js)
    if (p.estado === "fijo" || p.estado === "malabar" || p.estado === "paro") { if (window.GENTE && GENTE.tickEvento) GENTE.tickEvento(p, dt); continue; } // eventos y personajes locales (gente.js): mimo, malabarista, manifestación
    if (p.estado === "espera" || p.estado === "subiendo" || p.estado === "saluda") {
      if (p.estado === "subiendo" && viaje && viaje.auto) { // camina hacia el auto
        const dx = viaje.auto.x - p.x, dy = viaje.auto.y - p.y, d = Math.hypot(dx, dy);
        if (d > 0.5) { p.a = Math.atan2(dy, dx); p.x += dx / d * 1.6 * dt; p.y += dy / d * 1.6 * dt; p.walk += dt * 7; }
      }
      continue;
    }
    // sin vereda asignada (conductor que se bajó, rival de pelea que arranca…): se ancla a la vereda más cercana o se va.
    // Sin esto puntoVereda() reventaba en cada cuadro y el juego quedaba pegado.
    if (!p.r) { if (!anclarPeaton(p, p.x, p.y)) quitarPeaton(p); continue; }
    const sp = p.estado === "huye" ? 4.5 : p.spd;
    // Asustado de verdad (le robaste, le pegaste, vio un arma: huye de 4,5 s o más): no se calma, corre hasta perderse
    // y desaparece recién cuando ya no lo ves (dobló tras un edificio o quedó fuera de pantalla), nunca frente a tus ojos. Si lo alcanzas igual le puedes pegar (combate.js).
    if (p.estado === "huye" && !p.asustado && p.timer >= 4.5 && !p.base && !p.evento) p.asustado = true;
    if (p.estado === "huye" && p.asustado) { p.timer = Math.max(p.timer, 2);
      if ((p.vistaT = (p.vistaT || 0) - dt) <= 0) { p.vistaT = 0.5; const d = Math.hypot(p.x - f.x, p.y - f.y);
        if (p !== viaje?.pasajero && p !== oferta?.pas && d > 40 && (d > 600 || !loVes(p, f))) { quitarPeaton(p); continue; } } }
    if (p.estado === "huye") { p.timer -= dt; if (p.timer <= 0) { p.estado = "camina"; p.alejado = false; }
      else if (!p.alejado && p.timer > 1) { p.alejado = true; const a = puntoVereda(p.r, p.i, p.t, p.side)[2]; // arranca alejándose de ti
        if ((Math.cos(a) * (p.x - f.x) + Math.sin(a) * (p.y - f.y)) * p.dir < 0) p.dir = -p.dir; } }
    else if (p.estado !== "camina") p.estado = "camina"; // estado desconocido: que no quede congelado
    p.t += p.dir * sp * dt; p.walk += dt * sp * 4.5;
    const [, , , L] = puntoVereda(p.r, p.i, 0, p.side);
    if (p.t > L) { if (p.i < p.r.p.length - 2) { p.i++; p.t = 0; } else if (!empezarCruce(p, p.r.p.length - 1)) { p.dir = -1; p.t = L; } }
    if (p.t < 0) { if (p.i > 0) { p.i--; const [, , , L2] = puntoVereda(p.r, p.i, 0, p.side); p.t = L2; } else if (!empezarCruce(p, 0)) { p.dir = 1; p.t = 0; } }
    if (p.estado === "cruza") continue;
    posPeaton(p);
    if (p.tamb) { const w = Math.sin(p.walk * 0.45) * p.tamb; p.x += -Math.sin(p.a) * w; p.y += Math.cos(p.a) * w; p.a += Math.sin(p.walk * 0.3) * 0.25; } // curaito: va de lado a lado
    if (p.ropa && p.ropa.mira && Math.random() < dt * 0.04) { p.estado = "espera"; p.timer = 0; setTimeout(() => { if (p.estado === "espera") p.estado = "camina"; }, 3000 + Math.random() * 4000); } // turista: se queda mirando
    // viento: a veces se detienen a sujetarse el gorro
    if (wind.s > 17 && Math.random() < dt * 0.05) { p.estado = "huye"; p.timer = 0.01; }
  }
  while (gente.length < GENTE_MAX) { const np = spawnPeaton(f); if (!np) break;
    if (Math.random() < 0.13) { np.perro = true; np.spd = 1.7 + Math.random(); np.ropa = { ...np.ropa, jacket: pick(["#6b4a2e", "#2a2420", "#c9b48a", "#8a8378", "#e6e0d0", "#4a3a2a"]), beanie: null }; }
    else if (Math.random() < 0.14) { // grupo de 2-3 personas conversando
      np.estado = np.base = "charla"; const n = 1 + (Math.random() < 0.4 ? 1 : 0), cx = np.x, cy = np.y;
      const todos = [np]; for (let k = 0; k < n; k++) { const q = { ...np, ropa: ropaNueva(), walk: Math.random() * 6 }; gente.push(q); todos.push(q); }
      todos.forEach((q, k) => { const a = k / todos.length * Math.PI * 2; q.bx = q.x = cx + Math.cos(a) * 0.65; q.by = q.y = cy + Math.sin(a) * 0.65; q.ba = q.a = a + Math.PI; }); } } // quiltros y grupos
  poblarParaderos(dt);
}
// ------------------------------------------------------------------ gente esperando en paraderos y sentada en bancas
// PREPARADO, SIN DATOS TODAVÍA: hoy nadie define estas listas (ciudad_extra.js construye los paraderos 3D pero guarda
// sus posiciones en una variable local `puestos`; basta con que haga `window.PARADEROS = puestos`).
//   window.PARADEROS = [[x, y] | [x, y, a] | {x, y, a}, ...]   refugio de micro; a = rumbo (rad) hacia la calzada (lado
//                      abierto). Si falta, se calcula hacia la calle más cercana. 1-3 personas: estado "paradero"
//                      (de pie) y a veces una "sentado" en la banca del fondo.
//   window.BANCAS    = [[x, y, a], ...]  banca suelta; a = hacia donde mira quien se sienta. Se ocupa ~1 de cada 3.
// Estados nuevos de `gente`: "paradero" y "sentado" (p.base los recuerda: tras saludar o cerrar el menú vuelven a su
// lugar; si los asustan o atropellan se van caminando). En 2D el sentado se dibuja sin piernas; en 3D vista3d.js
// todavía no tiene pose sentada (los dibuja de pie y quietos porque p.walk = 0).
const PARA = { t: 0, cool: new Map() };
function poblarParaderos(dt) {
  PARA.t -= dt; if (PARA.t > 0) return; PARA.t = 1;
  const f = player.car || player;
  const lista = (L, tipo) => { if (!Array.isArray(L)) return;
    for (let k = 0; k < L.length; k++) {
      const q = L[k]; if (!q) continue;
      const x = q.x ?? q[0], y = q.y ?? q[1], d = Math.hypot(x - f.x, y - f.y), id = tipo + k;
      if (!(d > 50 && d < 230) || (PARA.cool.get(id) || 0) > simT) continue; // ni encima del jugador ni lejos
      PARA.cool.set(id, simT + 90);
      if (gente.some(p => p.par === id)) continue;
      const an = anclaVereda(x, y, 45); if (!an) continue;                   // para que puedan irse caminando
      let a = q.a ?? q[2]; if (typeof a !== "number") a = Math.atan2(an.qy - y, an.qx - x);
      if (tipo === "b") { if ((k * 7 + 3) % 3) continue; nuevo(an, x, y, a, "sentado", id); continue; }
      const n = 1 + (Math.random() * 3 | 0), sx = -Math.sin(a), sy = Math.cos(a);
      for (let j = 0; j < n; j++) {
        const sent = j === 0 && Math.random() < 0.55, lat = (j - (n - 1) / 2) * 0.95 + (Math.random() - 0.5) * 0.2, prof = sent ? -0.45 : 0.3 + Math.random() * 0.5;
        nuevo(an, x + Math.cos(a) * prof + sx * lat, y + Math.sin(a) * prof + sy * lat, a, sent ? "sentado" : "paradero", id);
      }
    } };
  const nuevo = (an, x, y, a, estado, id) => gente.push({ r: an.r, i: an.i, t: an.t, side: an.side, dir: Math.random() < 0.5 ? 1 : -1,
    spd: 1.1 + Math.random() * 0.5, walk: 0, ropa: ropaNueva(), estado, base: estado, bx: x, by: y, ba: a, par: id, timer: 0, x, y, a });
  lista(window.PARADEROS, "p"); lista(window.BANCAS, "b");
}
function drawGente2D() {
  for (const p of gente) {
    if (p.estado === "subiendo" && viaje?.fase === "llevar") continue;
    if (p.estado === "caido") { // tendido en el suelo
      ctx.save(); ctx.translate(SX(p.x), SY(p.y)); ctx.rotate(p.fall); ctx.scale(Z, Z);
      ctx.fillStyle = p.ropa.jacket; ctx.fillRect(-0.9, -0.3, 1.6, 0.6);
      ctx.fillStyle = p.ropa.skin; ctx.beginPath(); ctx.arc(0.85, 0, 0.2, 0, 7); ctx.fill(); ctx.restore();
      continue;
    }
    if (p.estado === "sentado") { // sentado: sin piernas a la vista, más compacto
      ctx.save(); ctx.translate(SX(p.x), SY(p.y)); ctx.rotate(p.a); ctx.scale(Z, Z);
      ctx.fillStyle = p.ropa.pants; ctx.fillRect(0.05, -0.3, 0.45, 0.6);
      ctx.fillStyle = p.ropa.jacket; ctx.beginPath(); ctx.ellipse(0, 0, 0.26, 0.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = p.ropa.hair; ctx.beginPath(); ctx.arc(0.03, 0, 0.19, 0, 7); ctx.fill(); ctx.restore();
    } else
    drawPed(p.x, p.y, p.a, p.walk, p.ropa.jacket);
    if (p.ropa.beanie) { ctx.fillStyle = p.ropa.beanie; ctx.beginPath(); ctx.arc(SX(p.x), SY(p.y), 0.17 * Z, 0, 7); ctx.fill(); }
  }
}

// ------------------------------------------------------------------ celular + app de viajes "Ruta Austral"
// La pestaña de pruebas (index.html?prueba=…) guarda con otro prefijo: no pisa la partida real del jugador.
const LS = new URLSearchParams(location.search).has("prueba") ? "prueba_austral_" : "austral_";
const leerNum = (k, def) => { const v = parseFloat(localStorage.getItem(LS + k)); return Number.isFinite(v) ? v : def; };
let dinero = leerNum("dinero", 0), viajesHechos = leerNum("viajes", 0);
let estrellas = Math.max(1, Math.min(5, leerNum("estrellas", 5)));
// --- prontuario del jugador, de por vida (para la audiencia con el juez, más abajo en detener())
const DELITOS = window.DELITOS = { choques: leerNum("delChoques", 0), atropellados: leerNum("delAtropellados", 0), muertos: leerNum("delMuertos", 0), robados: leerNum("delRobados", 0) };
let celAbierto = false, oferta = null, viaje = null, charlaT = 0;
window.viajeActual = () => viaje;
const $cel = document.getElementById("cel"), $sub = document.getElementById("sub");
const DEST_CAT = new Set(["mall", "super", "hospital", "museo", "hito", "mirador", "palacio", "estadio", "educacion", "bus", "cine", "gobierno", "hotel", "comida", "tienda", "iglesia", "plaza"]);
const fmt = (n) => "$" + Math.round(n).toLocaleString("es-CL");
function sub(html, t = 0) { $sub.innerHTML = html; $sub.style.opacity = html ? 1 : 0; subT = t; }
let subT = 0;

function generarOferta() {
  const f = player.car || player;
  // punto de recogida: vereda cercana (150-600 m)
  let pas = null;
  for (let k = 0; k < 30 && !pas; k++) pas = spawnPeaton(f, 150, 600);
  if (!pas) return null;
  pas.estado = "espera"; pas.ropa = ropaNueva();
  const dests = pois.filter(p => DEST_CAT.has(p.c) && p.n && Math.hypot(p.x - pas.x, p.y - pas.y) > 500 && Math.hypot(p.x - pas.x, p.y - pas.y) < 3000);
  if (!dests.length) { quitarPeaton(pas); return null; } // sin destinos: no dejar al peatón pegado en "espera"
  let dest = dests[Math.random() * dests.length | 0];
  { const n = nearestNode(dest.x, dest.y, 400); if (n >= 0) dest = { ...dest, x: GN[n][0], y: GN[n][1] }; } // destino sobre una calle alcanzable
  const km = Math.hypot(dest.x - pas.x, dest.y - pas.y) * 1.3 / 1000;
  return { pas, dest, nombre: pick(NOMBRES), calle: currentStreet(pas.x, pas.y) || "una calle cercana", km, tarifa: 1500 + km * 750, t: simT };
}
function pintarCel() {
  if (!celAbierto) { $cel.style.display = "none"; return; }
  $cel.style.display = "block";
  let h = `<div class="app">RUTA AUSTRAL <span>conductor</span></div>
    <div class="saldo">${fmt(dinero)}<small> · ${viajesHechos} viajes · ${"★".repeat(Math.round(estrellas))}${"☆".repeat(5 - Math.round(estrellas))}</small></div>`;
  if (viaje) h += `<div class="card">Viaje en curso<br><b>${viaje.nombre}</b> → ${viaje.dest.n}<br><small>${viaje.fase === "recoger" ? "Ve a recoger al pasajero" : "Lleva al pasajero a destino"}</small><br><br><small><b>N</b> cancelar viaje</small></div>`;
  else if (!player.car) h += `<div class="card">Súbete a un auto para recibir viajes.<br><small>(F para robar/subir)</small></div>`;
  else if (oferta) h += `<div class="card nuevo">NUEVO VIAJE<br><b>${oferta.nombre}</b> en ${oferta.calle}<br>→ <b>${oferta.dest.n}</b><br>${oferta.km.toFixed(1)} km · <b>${fmt(oferta.tarifa)}</b><br><br><b>Y</b> aceptar · <b>N</b> rechazar</div>`;
  else h += `<div class="card">Buscando pasajeros cerca…</div>`;
  h += `<div class="pie">T cerrar celular</div>`;
  $cel.innerHTML = h;
}
let buscarT = 0;
function aceptar() {
  if (!oferta || viaje || !player.car) return;
  viaje = { ...oferta, pasajero: oferta.pas, fase: "recoger", auto: null, malos: 0, hp0: player.car.hp, t0: simT };
  oferta = null; celAbierto = false; pintarCel();
  sub(`Recoge a <b class="az">${viaje.nombre}</b> en <b class="am">${viaje.calle}</b>.`);
}
function cancelarViaje(motivo) {
  if (!viaje) return;
  const p = viaje.pasajero, iba = viaje.fase === "llevar";
  viaje = null;
  if (p && p.estado !== "caido") { // el atropellado sigue en el suelo; el resto se va caminando desde donde está
    if (iba ? anclarPeaton(p, p.x, p.y) : true) p.estado = "camina"; else quitarPeaton(p);
  }
  sub(motivo, 4); estrellas = Math.max(1, estrellas - 0.3); guardar(); pintarCel();
}
function descartarOferta() { // la oferta venció o su pasajero ya no espera
  if (!oferta) return;
  if (oferta.pas.estado === "espera") oferta.pas.estado = "camina";
  oferta = null; buscarT = 2; pintarCel();
}
function guardar() {
  localStorage.setItem(LS + "dinero", dinero); localStorage.setItem(LS + "viajes", viajesHechos);
  localStorage.setItem(LS + "estrellas", estrellas.toFixed(2));
  localStorage.setItem(LS + "delChoques", DELITOS.choques); localStorage.setItem(LS + "delAtropellados", DELITOS.atropellados);
  localStorage.setItem(LS + "delMuertos", DELITOS.muertos); localStorage.setItem(LS + "delRobados", DELITOS.robados);
}
addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === "KeyT") { celAbierto = !celAbierto; if (celAbierto && !oferta && !viaje) buscarT = 1.5; pintarCel(); }
  if (e.code === "KeyY" && celAbierto) aceptar();
  if (e.code === "KeyN" && celAbierto) {
    if (viaje) cancelarViaje("Cancelaste el viaje.");
    else if (oferta) { oferta.pas.estado = "camina"; oferta = null; buscarT = 2; }
    pintarCel();
  }
});

function textoViaje() { // instrucción permanente del viaje (se repone cuando vence un mensaje temporal)
  if (!viaje) return "";
  if (viaje.fase === "recoger") return `Recoge a <b class="az">${viaje.nombre}</b> en <b class="am">${viaje.calle}</b>.`;
  if (viaje.fase === "subiendo") return `<b class="az">${viaje.nombre}</b> se está subiendo…`;
  return `Lleva a <b class="az">${viaje.nombre}</b> a <b class="am">${viaje.dest.n}</b>.`;
}
function updateViaje(dt) {
  if (subT > 0) { subT -= dt; if (subT <= 0) sub(textoViaje()); }
  if (celAbierto && !viaje && !oferta && player.car) {
    buscarT -= dt; if (buscarT <= 0) { oferta = generarOferta(); buscarT = 3; pintarCel(); }
  }
  // la oferta vence a los 45 s, o si su pasajero dejó de esperar (lo atropellaron, le pegaron, lo borraron)
  if (oferta && (simT - oferta.t > 45 || oferta.pas.estado !== "espera" || !gente.includes(oferta.pas))) descartarOferta();
  if (!viaje) return;
  const c = player.car;
  if (!c || c.dead) {
    if (viaje.fase === "llevar") cancelarViaje("Perdiste el auto con el pasajero. Viaje fallido.");
    else if (viaje.fase === "subiendo") { viaje.fase = "recoger"; viaje.auto = null; viaje.pasajero.estado = "espera"; sub(textoViaje()); } // te bajaste mientras subía
    return;
  }
  const v = Math.hypot(c.vx, c.vy);
  if (viaje.fase === "recoger") {
    const d = Math.hypot(c.x - viaje.pasajero.x, c.y - viaje.pasajero.y);
    if (d < 9 && v < 1.5) {
      viaje.fase = "subiendo"; viaje.auto = c; viaje.pasajero.estado = "subiendo"; viaje.subT = 2.2;
      sub(`<b class="az">${viaje.nombre}</b> se está subiendo…`);
    }
  } else if (viaje.fase === "subiendo") {
    viaje.subT -= dt;
    if (Math.hypot(c.x - viaje.pasajero.x, c.y - viaje.pasajero.y) < 1.6 || viaje.subT <= 0) {
      viaje.fase = "llevar"; viaje.t0 = simT; charlaT = 8;
      sub(`Lleva a <b class="az">${viaje.nombre}</b> a <b class="am">${viaje.dest.n}</b>.`);
    }
  } else if (viaje.fase === "llevar") {
    viaje.pasajero.x = c.x; viaje.pasajero.y = c.y;
    charlaT -= dt;
    if (charlaT <= 0) { charlaT = 14 + Math.random() * 10; sub(`<b class="az">${viaje.nombre}:</b> "${pick(CHARLA)}"`, 5); }
    const d = Math.hypot(c.x - viaje.dest.x, c.y - viaje.dest.y);
    if (d < 25 && v < 1.5) {
      const danio = Math.max(0, viaje.hp0 - c.hp), seg = simT - viaje.t0, esperado = viaje.km * 1000 / 9;
      const stars = Math.max(1, 5 - Math.floor(danio / 15) - viaje.malos - (seg > esperado * 1.6 ? 1 : 0));
      const propina = stars >= 5 ? viaje.tarifa * 0.15 : 0;
      dinero += viaje.tarifa + propina; viajesHechos++; estrellas = Math.min(5, estrellas * 0.8 + stars * 0.2); guardar();
      const p = viaje.pasajero; // se baja y sigue caminando por la vereda del destino (antes volvía de golpe a su calle de origen)
      if (anclarPeaton(p, c.x, c.y)) p.estado = "camina"; else quitarPeaton(p);
      flash(`+${fmt(viaje.tarifa + propina)}`, "#9fe07a");
      sub(`Viaje completado · ${"★".repeat(stars)}${"☆".repeat(5 - stars)} ${propina ? "· propina " + fmt(propina) : ""}<br><small>T para buscar otro viaje</small>`, 6);
      viaje = null; pintarCel();
    }
  }
}
// objetivo actual (para flecha, minimapa y marcador 3D)
function objetivo() {
  if (!viaje) return null;
  if (viaje.fase === "recoger" || viaje.fase === "subiendo") return { x: viaje.pasajero.x, y: viaje.pasajero.y, tipo: "A" };
  return { x: viaje.dest.x, y: viaje.dest.y, tipo: "B" };
}
window.objetivoViaje = objetivo;
function drawObjetivo2D() {
  const o = objetivo(); if (!o) return;
  const t = performance.now() / 300, sx = SX(o.x), sy = SY(o.y);
  ctx.strokeStyle = o.tipo === "A" ? "#4ab0ff" : "#ffd84a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx, sy, (6 + Math.sin(t) * 1.5) * Z, 0, 7); ctx.stroke();
  // flecha en el borde de la pantalla si está fuera de vista
  const W = cv.width, Hh = cv.height;
  if (sx < 0 || sy < 0 || sx > W || sy > Hh) {
    const a = Math.atan2(sy - Hh / 2, sx - W / 2), r = Math.min(W, Hh) / 2 - 40;
    ctx.save(); ctx.translate(W / 2 + Math.cos(a) * r, Hh / 2 + Math.sin(a) * r); ctx.rotate(a);
    ctx.fillStyle = o.tipo === "A" ? "#4ab0ff" : "#ffd84a"; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -14); ctx.lineTo(-10, 14); ctx.fill(); ctx.restore();
  }
}
function drawObjetivoMini(px, py) {
  const o = objetivo(); if (!o) return;
  const S = 0.14, R = 110; let x = (o.x - px) * S, y = (o.y - py) * S; const d = Math.hypot(x, y);
  if (d > R - 8) return; // fuera del radio: flecha en el borde (puntos.js)
  mctx.fillStyle = o.tipo === "A" ? "#4ab0ff" : "#ffd84a"; mctx.strokeStyle = "#000";
  mctx.beginPath(); mctx.arc(R + x, R + y, 6, 0, 7); mctx.fill(); mctx.stroke();
  mctx.fillStyle = "#000"; mctx.font = "bold 9px Arial"; mctx.fillText(o.tipo, R + x - 3, R + y + 3);
}
function hudDinero() { return `<span style="color:#9fe07a">${fmt(dinero)}</span>` + (viaje ? " · en viaje" : "") + "<br>"; }

window.VIDA = { update(dt) { updateGente(dt); updateViaje(dt); }, draw2D() { drawGente2D(); drawObjetivo2D(); }, mini: drawObjetivoMini, hud: hudDinero };

// ------------------------------------------------------------------ interactuar con la gente (clic derecho)
// Saludar / Molestar / Pegar / Robar. Sin violencia gráfica: el peatón cae y se levanta, o arranca.
let buscado = 0, buscadoT = 0, menuP = null, golpeT = 0, saludoT = 0;
window.jugadorHeridoN = 0; // contador: cada golpe/balazo que recibe el jugador sin caer dispara la animación de "flinch" (vista3d.js)
window.accionJugador = () => ({ golpe: golpeT, saludo: saludoT, forcejeo: !!FOOT.grab, heridoN: window.jugadorHeridoN });
const $menu = document.createElement("div");
$menu.id = "menuP";
$menu.style.cssText = "position:fixed;display:none;z-index:6;background:linear-gradient(120deg,#0b1119f2,#123a4ad8);border-left:4px solid #e2a93b;border-radius:12px;padding:10px 12px;font:bold 16px var(--letra,Arial);color:#fff;min-width:180px;box-shadow:0 6px 20px #000a";
// aviso flotante sobre el peatón (estilo GTA VI)
const $aviso = document.createElement("div");
$aviso.style.cssText = "position:fixed;display:none;z-index:5;transform:translate(-50%,-100%);background:linear-gradient(120deg,#0b1119e6,#123a4acc);border-radius:20px;padding:5px 12px;font:bold 14px var(--letra,Arial);color:#fff;white-space:nowrap;pointer-events:none;box-shadow:0 3px 10px #0008";
function pintarAviso() { const pad = window.PAD && PAD.usandoPad;
  $aviso.innerHTML = pad ? `<span style="display:inline-flex;align-items:center">${PAD.S ? PAD.S("interactuar").replace("<b ", '<b style="display:inline-block;min-width:20px;text-align:center;border:1px solid currentColor;border-radius:11px;margin-right:6px;padding:0 5px" data-x ') : "✕"}Interactuar</span>`
    : `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 6px;margin-right:6px">E</span>Interactuar <span style="color:#aaa">· clic der.</span>`; }
pintarAviso(); addEventListener("modoinput", () => { pintarAviso(); pintarMenuP(); });
document.body.appendChild($aviso);
let avisoP = null;
function pantalla(x, y, h) { // posición en pantalla (2D o 3D)
  if (view && window.VISTA3D && window.VISTA3D.proyectar) return window.VISTA3D.proyectar(x, y, h);
  return [SX(x), SY(y) - 30];
}
document.body.appendChild($menu);
const SALUDOS = ["¡Hola! Qué viento, ¿ah?", "Buenas, ¿cómo le va?", "¡Hola mijo! Abríguese que está helado.", "Buenas tardes. ¿Vio el Estrecho hoy? Está precioso."];
const MOLESTO = ["¡Oiga, déjeme tranquilo!", "¿Y usted qué se cree?", "¡Ya po, no moleste!", "Voy a llamar a los carabineros..."];
const ROBADO = ["¡Ladrón! ¡Ayuda!", "¡Mi billetera! ¡Carabineros!", "¡Devuélvame eso!"];
function peatonCerca() {
  if (player.car) return null;
  if (avisoP && avisoP.estado !== "caido") return avisoP;
  let best = null, bd = 7.5;
  for (const p of gente) {
    if (p.estado === "caido" || p === viaje?.pasajero || p === oferta?.pas || p.perro) continue;
    const d = Math.hypot(p.x - player.x, p.y - player.y); if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function abrirMenu(ev) {
  const p = peatonCerca();
  if (!p) { sub("No hay nadie cerca. Acércate a una persona y haz clic derecho.", 2.5); return; }
  menuP = p; if (p.estado !== "sentado") { p.estado = "espera"; p.a = Math.atan2(player.y - p.y, player.x - p.x); } // el sentado sigue sentado
  if (document.pointerLockElement) document.exitPointerLock();
  const sp = pantalla(p.x, p.y, 1.9); const x = sp ? sp[0] + 30 : innerWidth / 2 - 90, y = sp ? sp[1] - 40 : innerHeight / 2 - 70;
  $aviso.style.display = "none";
  $menu.style.left = Math.min(innerWidth - 200, x) + "px"; $menu.style.top = Math.min(innerHeight - 200, y) + "px";
  p.nombre = p.nombre || pick(NOMBRES); pintarMenuP();
  $menu.style.display = "block"; if (!window.MENU_ABIERTO) { window.MENU_ABIERTO = true; menuPMarca = true; } // así el mando navega este menú
}
// acciones con botón propio: tecla del teclado (número) o botón del mando (✕ □ △ R1 L1); ○ / Esc cierra
const ACC_P = [["1", "Saludar", "#9fe07a", "x", "Enter"], ["5", "Conversar", "#4ab0ff", "triangulo", "KeyY"], ["2", "Molestar", "#ffd84a", "cuadrado", "KeyN"],
  ["3", "Pegar", "#ff8a4a", "r1", "BracketRight"], ["4", "Robar", "#ff4a3a", "l1", "BracketLeft"]];
let menuPMarca = false;
function soltarMenuP() { if (menuPMarca) { menuPMarca = false; window.MENU_ABIERTO = false; } }
function pintarMenuP() { const p = menuP; if (!p) return; const G = window.GLIFO || ((pd, t) => t + ". ");
  $menu.innerHTML = `<div style="color:#ffd84a;margin-bottom:6px">${p.nombre}</div>` +
    ACC_P.map(([k, t, c, pd]) => `<div data-a="${k}" style="padding:5px 8px;cursor:pointer;border-radius:6px;color:${c};display:flex;align-items:center" onmouseover="this.style.background='#222'" onmouseout="this.style.background=''">${G(pd, k)}${t}</div>`).join("") +
    `<div style="padding:5px 8px;color:#aaa;display:flex;align-items:center;font-size:12px">${G("o", "Esc")}Cerrar</div>`;
}
function cerrarMenu() { window.__menuCerradoT = performance.now(); $menu.style.display = "none"; if (menuPMarca) { menuPMarca = false; window.MENU_ABIERTO = false; } if (menuP && menuP.estado === "espera") reposo(menuP); menuP = null; }
function hacer(a) {
  const p = menuP; if (!p) return;
  if ((a === "3" || a === "4") && Math.hypot(p.x - player.x, p.y - player.y) > 3) { sub("Acércate más.", 2); return; } // pegar/robar: al lado
  if (a === "5") { $menu.style.display = "none"; menuP = null; soltarMenuP(); if (window.IA) IA.abrir(p); return; } // conversar (ia.js)
  if (window.IA) IA.recordar(p, { "1": "lo saludó", "2": "lo molestó", "3": "le pegó", "4": "le robó" }[a]);
  $menu.style.display = "none"; menuP = null; soltarMenuP();
  if (a !== "1") p.base = null; // lo molestaron: deja el paradero/la conversación
  if (a === "3" || a === "4") window.SND?.golpe();
  if (a === "1") { // saludar
    saludoT = 1.5; if (p.estado !== "sentado") { p.estado = "saluda"; p.timer = 2; }
    sub(`<b class="az">${p.nombre || "Peatón"}:</b> "${(window.FRASE_PEATON && FRASE_PEATON(p, "saludo")) || pick(SALUDOS)}"`, 3.5);
  } else if (a === "2") { // molestar
    p.estado = "huye"; p.timer = 3;
    sub(`<b class="az">${p.nombre || "Peatón"}:</b> "${(window.FRASE_PEATON && FRASE_PEATON(p, "molesto")) || pick(MOLESTO)}"`, 3.5);
    if (Math.random() < 0.3) { buscado = Math.max(buscado, 1); buscadoT = 20; }
  } else if (a === "3") { // pegar
    golpeT = 0.35;
    setTimeout(() => { p.estado = "caido"; p.timer = 3; p.fall = Math.atan2(p.y - player.y, p.x - player.x); p.sangrado = false; }, 150);
    sub(`<b class="az">Peatón:</b> "¡Auch! ¡Carabineros!"`, 3);
    buscado = Math.min(5, buscado + 1); buscadoT = 30;
  } else if (a === "4") { // robar
    golpeT = 0.25;
    if (Math.random() < 0.65) {
      const botin = Math.round((1500 + Math.random() * 14000) / 100) * 100;
      dinero += botin; DELITOS.robados++; guardar();
      if (window.registrarDelito) registrarDelito("HURTO SIMPLE", "bajo");
      flash(`+${fmt(botin)}`, "#9fe07a");
      sub(`Le robaste ${fmt(botin)}. <b class="az">${p.nombre || "Peatón"}:</b> "${(window.FRASE_PEATON && FRASE_PEATON(p, "robado")) || pick(ROBADO)}"`, 4);
      p.estado = "huye"; p.timer = 6;
      buscado = Math.min(5, buscado + 1); buscadoT = 35;
    } else {
      sub(`<b class="az">Peatón:</b> "¡Suelte! ¡Ayuda!" — se te escapó.`, 3.5);
      p.estado = "huye"; p.timer = 6;
      buscado = Math.min(5, buscado + 1); buscadoT = 25;
    }
  }
}
addEventListener("contextmenu", e => { e.preventDefault(); if (window.CASINO && CASINO.dentro) return; if ($menu.style.display === "block") cerrarMenu(); else abrirMenu(e); });
// dentro del Complejo Penitenciario (carcel.js, Módulo 3) la tecla E es de carcel.js (dormir/comer/entrenar/hablar/
// fugarte...), no del menú genérico de peatones: si no, el menú genérico siempre gana la carrera (se registra antes)
// y "abrirMenu" se dispara con cualquier reo/gendarme cercano, dejando sin efecto las interacciones de la cárcel.
addEventListener("keydown", e => { if (e.code === "KeyE" && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && $menu.style.display !== "block" && !player.car && !(window.CASINO && CASINO.dentro) && !(window.POLOLOS && POLOLOS.trabajo && POLOLOS.trabajo.fase === "trabajo") && !(window.CARCEL && CARCEL.dentro)) abrirMenu(null); });
$menu.addEventListener("click", e => { const a = e.target.closest("[data-a]")?.dataset.a; if (a) hacer(a); });
addEventListener("keydown", e => {
  if ($menu.style.display !== "block" || e.repeat) return;
  if (["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].includes(e.code)) hacer(e.code.slice(-1));
  else if (!e.isTrusted) { const a = ACC_P.find(x => x[4] === e.code); if (a) { e.stopImmediatePropagation(); hacer(a[0]); return; } } // botones del mando
  if (e.code === "Escape") cerrarMenu();
});
addEventListener("mousedown", e => { if (e.button === 0 && $menu.style.display === "block" && !$menu.contains(e.target)) cerrarMenu(); });
function updateAcciones(dt) {
  golpeT = Math.max(0, golpeT - dt); saludoT = Math.max(0, saludoT - dt);
  // (BUSCADO ya no baja solo con el tiempo: baja al perder a Carabineros, ver updatePolicia)
  for (const p of gente) if (p.estado === "saluda") { p.timer -= dt; p.a = Math.atan2(player.y - p.y, player.x - p.x); if (p.timer <= 0) reposo(p); }
  if (menuP && Math.hypot(menuP.x - player.x, menuP.y - player.y) > 8) cerrarMenu();
  let cand = null;
  if (!player.car && $menu.style.display !== "block") {
    let bd = 6;
    // histéresis: el que ya tiene el aviso lo mantiene hasta 7.5 m (el viento empuja al jugador)
    if (avisoP && avisoP.estado !== "caido" && avisoP.estado !== "huye" && Math.hypot(avisoP.x - player.x, avisoP.y - player.y) < 7.5) cand = avisoP;
    else for (const p of gente) { if (p.estado === "caido" || p.estado === "huye" || p === viaje?.pasajero || p === oferta?.pas || p.perro) continue;
      const d = Math.hypot(p.x - player.x, p.y - player.y); if (d < bd) { bd = d; cand = p; } }
  }
  if (avisoP && avisoP !== cand && avisoP.estado === "espera" && avisoP !== menuP && avisoP !== viaje?.pasajero && avisoP !== oferta?.pas) reposo(avisoP);
  avisoP = cand;
  if (cand) {
    if (cand.estado === "camina") cand.estado = "espera";
    if (cand.estado === "espera") cand.a = Math.atan2(player.y - cand.y, player.x - cand.x);
    const sp = pantalla(cand.x, cand.y, 2.1);
    if (sp) { $aviso.style.left = sp[0] + "px"; $aviso.style.top = sp[1] + "px"; $aviso.style.display = "block"; } else $aviso.style.display = "none";
  } else $aviso.style.display = "none";
}

// ------------------------------------------------------------------ Carabineros: persecución con BUSCADO
// Con buscado > 0 las patrullas (cars con serv === "carab") a menos de 250 m dejan su ruta, prenden la sirena
// (c.sirena, la usan vista3d.js y sonido.js) y te persiguen: por el grafo de calles (A* sin respetar el sentido del
// tránsito, adelantando por la otra pista) y, cuando te tienen cerca y a la vista, en línea recta con colisiones.
// Más estrellas = más patrullas (máx. 4) y más rápidas. Patrulla a < 6,5 m y tú a < 2 m/s durante 2 s = DETENIDO:
// multa según estrellas (nunca deja el dinero negativo) y reapareces frente a la 1ª Comisaría.
// Si todas quedan a más de 350 m durante 25 s pierdes una estrella (buscadoT es ese reloj).
const POLI = { activo: false, prev: 0, pedir: false, spawnT: 0, lentoT: 0, px: 0, py: 0, vel: 0, nodo: -1, nodoT: 0, contacto: false, n: 0, dmin: Infinity, avisoT: 0 };
window.POLI = POLI;
const MULTA = [0, 5000, 12000, 25000, 45000, 80000]; // pesos, por estrellas
let ADJ = null; // grafo sin sentido de tránsito
function adj() { if (!ADJ) { ADJ = GN.map(() => []); for (const [a, b] of M.graph.e) { ADJ[a].push(b); ADJ[b].push(a); } } return ADJ; }
const rutaG = new Float32Array(GN.length), rutaDe = new Int32Array(GN.length), rutaSt = new Int32Array(GN.length); let rutaN = 0;
// A* de `desde` a `hasta`: lista de nodos a seguir (sin `desde`). Si no llega en `tope` expansiones, va a lo más cerca que encontró.
function rutaPoli(desde, hasta, tope = 3000) {
  if (desde < 0 || hasta < 0) return null; if (desde === hasta) return [];
  const A = adj(), s = ++rutaN, tx = GN[hasta][0], ty = GN[hasta][1], hf = [], hn = [];
  const H = n => Math.hypot(GN[n][0] - tx, GN[n][1] - ty);
  const push = (f, n) => { let i = hf.length; hf.push(f); hn.push(n); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; };
  const pop = () => { const top = hn[0], f = hf.pop(), n = hn.pop(), L = hf.length;
    if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hf[i] = hf[c]; hn[i] = hn[c]; i = c; } hf[i] = f; hn[i] = n; }
    return top; };
  rutaSt[desde] = s; rutaG[desde] = 0; rutaDe[desde] = -1; push(H(desde), desde);
  let exp = 0, mejor = desde, mejorH = Infinity;
  while (hf.length && exp++ < tope) {
    const n = pop(), h = H(n); if (h < mejorH) { mejorH = h; mejor = n; }
    if (n === hasta) break;
    const g = rutaG[n];
    for (const m of A[n]) { const ng = g + Math.hypot(GN[m][0] - GN[n][0], GN[m][1] - GN[n][1]); if (rutaSt[m] === s && rutaG[m] <= ng) continue; rutaSt[m] = s; rutaG[m] = ng; rutaDe[m] = n; push(ng + H(m), m); }
  }
  const r = []; for (let n = mejor, k = 0; n !== desde && n >= 0 && k < 5000; n = rutaDe[n], k++) r.push(n);
  return r.reverse();
}
// ¿El jugador ve a p? En pantalla (en 3D: delante de la cámara y dentro del cuadro) y sin edificios entre medio.
function loVes(p, f) {
  if (view && window.VISTA3D && VISTA3D.proyectar) { const s = VISTA3D.proyectar(p.x, p.y, 1);
    if (!s || s[0] < -40 || s[0] > innerWidth + 40 || s[1] < -40 || s[1] > innerHeight + 40) return false; }
  // línea de vista fina: un muro de verdad entre medio (no basta con pasar cerca de una fachada), sin contar los
  // 2 m de cada punta (el peatón corre pegado a las casas)
  const d = Math.hypot(p.x - f.x, p.y - f.y), n = Math.ceil(d / 2);
  for (let k = 1; k < n; k++) { const t = k / n; if (t * d < 2 || (1 - t) * d < 2) continue;
    if (collideWorld(f.x + (p.x - f.x) * t, f.y + (p.y - f.y) * t, 0.15)) return false; }
  return true;
}
function aLaVista(x0, y0, x1, y1) { // sin edificios ni agua entre medio
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 4));
  for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (collideWorld(x, y, 1.2) || alAgua(x, y) || enRio(x, y)) return false; }
  return true;
}
function engancharGrafo(c) { // del modo directo de vuelta a una arista del grafo
  const n = nearestNode(c.x, c.y, 400); if (n < 0) return;
  const r = rutaPoli(n, POLI.nodo); let to = r && r.length ? r[0] : -1;
  if (to < 0) { let bd = -2; for (const m of adj()[n]) { const k = Math.cos(Math.atan2(GN[m][1] - GN[n][1], GN[m][0] - GN[n][0]) - c.a); if (k > bd) { bd = k; to = m; } } }
  if (to < 0) return;
  const ex = GN[to][0] - GN[n][0], ey = GN[to][1] - GN[n][1], L = Math.hypot(ex, ey) || 1;
  c.from = n; c.to = to; c.t = Math.max(0, Math.min(L - 0.1, ((c.x - GN[n][0]) * ex + (c.y - GN[n][1]) * ey) / L));
  c.lat = ((c.y - GN[n][1]) * ex - (c.x - GN[n][0]) * ey) / L; c.ruta = r && r.length ? r.slice(1) : []; c.rutaT = 1;
}
function patrullar(c) { // empieza a perseguir
  c.persigue = true; c.sirena = true; c.parked = false; c.ruta = null; c.rutaT = 0; c.visT = 0; c.directo = false; c.atasco = 0; c.noDir = 0;
  c.lat = ONEWAY.has(c.from + "," + c.to) ? 0 : 1.8;
}
function soltarPatrulla(c) { // vuelve a circular como un NPC más
  if (c.directo) engancharGrafo(c);
  c.persigue = false; c.sirena = false; c.directo = false; c.ruta = null; c.spd = 9 + Math.random() * 5; c.cur = Math.min(c.cur || 0, c.spd);
}
function updatePatrulla(c, dt) { // la llama updateNPC (game.js) cuando c.persigue
  // si te reconocieron van hacia ti; si no, recorren la zona donde te buscan (POLI.zona, la mueve policia.js)
  const f = POLI.conoce || !POLI.zona ? (player.car || player) : POLI.zona, dx = f.x - c.x, dy = f.y - c.y, d = Math.hypot(dx, dy) || 0.01;
  const vmax = (11.5 + 2.7 * Math.max(1, buscado)) * (POLI.conoce ? 1 : 0.72); // 1★ 51 km/h … 5★ 90 km/h (buscando: más lento)
  c.visT -= dt; c.noDir = Math.max(0, (c.noDir || 0) - dt);
  if (c.visT <= 0) {
    c.visT = 0.25;
    const dir = !c.noDir && d < (c.directo ? 45 : 36) && aLaVista(c.x, c.y, f.x, f.y);
    if (c.directo && !dir) engancharGrafo(c);
    c.directo = dir;
  }
  if (c.directo) { // cerca y a la vista: directo hacia ti; frena para quedar a tu lado, no para chocarte
    const want = Math.min(vmax, Math.max(0, (d - 4.4) * 1.5 + (d > 5 ? POLI.vel * 0.9 : 0)));
    c.frenando = want < c.cur - 0.5;
    c.cur += Math.max(-16 * dt, Math.min(6 * dt, want - c.cur));
    let da = Math.atan2(dy, dx) - c.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (d > 3.5) c.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, da));
    c.steerVis = Math.max(-1, Math.min(1, da * 2));
    const fx = Math.cos(c.a), fy = Math.sin(c.a), x0 = c.x, y0 = c.y, nx = c.x + fx * c.cur * dt, ny = c.y + fy * c.cur * dt;
    if (alAgua(nx, ny) || enRio(nx, ny)) c.cur = 0; else { c.x = nx; c.y = ny; } // no se tira al agua
    for (const o of [-1.35, 0, 1.35]) { const h = collideWorld(c.x + fx * o, c.y + fy * o, 1.0); if (h) { c.x += h[0]; c.y += h[1]; } }
    for (const o of cars) { if (o === c || o.sunk) continue; const ex = c.x - o.x, ey = c.y - o.y, e = Math.hypot(ex, ey); if (e < 3.4 && e > 0.01) { c.x += ex / e * (3.4 - e); c.y += ey / e * (3.4 - e); } }
    const av = Math.hypot(c.x - x0, c.y - y0);
    c.atasco = want > 3 && av < want * dt * 0.3 ? (c.atasco || 0) + dt : 0;
    if (c.atasco > 1.5) { c.atasco = 0; c.noDir = 4; c.directo = false; engancharGrafo(c); } // trabada contra algo: vuelve a las calles
    if (dt > 0) { c.vx = (c.x - x0) / dt; c.vy = (c.y - y0) / dt; }
    return;
  }
  // por las calles
  const AD = adj();
  c.rutaT -= dt;
  if (!c.ruta || c.rutaT <= 0) {
    c.rutaT = 0.8 + Math.random() * 0.5;
    c.ruta = rutaPoli(c.to, POLI.nodo) || [];
    if (c.ruta[0] === c.from) { // el camino vuelve por donde venía: media vuelta ahora
      const L0 = Math.hypot(GN[c.to][0] - GN[c.from][0], GN[c.to][1] - GN[c.from][1]), t = c.from;
      c.from = c.to; c.to = t; c.t = Math.max(0, L0 - c.t); c.lat = -c.lat; c.ruta.shift();
    }
  }
  let A = GN[c.from], B = GN[c.to], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
  const base = ONEWAY.has(c.from + "," + c.to) || ONEWAY.has(c.to + "," + c.from) ? 0 : 1.8, otra = base - 3.5;
  let bBase = false, bOtra = false; // autos en mi pista / en la contraria, hasta 18 m adelante
  for (const o of cars) {
    if (o === c || o === player.car || o.sunk) continue;
    const rx = o.x - A[0], ry = o.y - A[1], s = rx * ux + ry * uy - c.t, l = ry * ux - rx * uy;
    if (s < 1.5 || s > 18) continue;
    if (Math.abs(l - base) < 1.7) bBase = true; if (Math.abs(l - otra) < 1.7) bOtra = true;
  }
  const obj = !bBase ? base : !bOtra ? otra : c.lat;
  c.lat += Math.max(-5 * dt, Math.min(5 * dt, obj - c.lat));
  let want = d > 70 ? vmax : Math.min(vmax, Math.max(7, (d - 6) * 1.2 + POLI.vel));
  if (bBase && bOtra) want = Math.min(want, 5);
  c.frenando = want < c.cur - 0.5;
  c.cur += Math.max(-14 * dt, Math.min(5 * dt, want - c.cur));
  c.t += c.cur * dt;
  for (let g = 0; c.t >= L && g < 8; g++) {
    let nxt = c.ruta.length ? c.ruta.shift() : -1;
    if (nxt < 0) { // sin ruta: el vecino que más acerque, o esperar en la esquina
      let bd = Math.hypot(B[0] - f.x, B[1] - f.y) - 2;
      for (const m of AD[c.to]) { const q = Math.hypot(GN[m][0] - f.x, GN[m][1] - f.y); if (q < bd) { bd = q; nxt = m; } }
      if (nxt < 0) { c.t = L; c.cur = 0; break; }
    }
    c.t -= L; c.from = c.to; c.to = nxt;
    A = GN[c.from]; B = GN[c.to]; L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; ux = (B[0] - A[0]) / L; uy = (B[1] - A[1]) / L;
  }
  const tx = A[0] + ux * c.t - uy * c.lat, ty = A[1] + uy * c.t + ux * c.lat, k = Math.min(1, dt * 7);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
  let da = Math.atan2(uy, ux) - c.a; da = Math.atan2(Math.sin(da), Math.cos(da)); c.a += da * Math.min(1, dt * 7);
  c.steerVis = Math.max(-1, Math.min(1, da * 2.5));
  c.vx = Math.cos(c.a) * c.cur; c.vy = Math.sin(c.a) * c.cur;
}
function aparecerPatrulla(f) { // una patrulla nueva a 150-250 m, en una calle desde la que pueda llegar
  if (POLI.nodo < 0) return null;
  const cand = [];
  for (let i = 0; i < GN.length; i++) { if (!OUT[i].length) continue; const d = Math.hypot(GN[i][0] - f.x, GN[i][1] - f.y); if (d >= 150 && d <= 250) cand.push(i); }
  for (let k = 0; k < 12 && cand.length; k++) {
    const i = cand[Math.random() * cand.length | 0];
    if (cars.some(o => Math.hypot(o.x - GN[i][0], o.y - GN[i][1]) < 8)) continue;
    const r = rutaPoli(i, POLI.nodo); if (!r || !r.length) continue;
    const fin = GN[r[r.length - 1]]; if (Math.hypot(fin[0] - GN[POLI.nodo][0], fin[1] - GN[POLI.nodo][1]) > 40) continue; // no llega
    const j = r[0], c = newCar(GN[i][0], GN[i][1], Math.atan2(GN[j][1] - GN[i][1], GN[j][0] - GN[i][0]), "#f4f4f2");
    Object.assign(c, { npc: true, from: i, to: j, t: 0, spd: 11, cur: 8, serv: "carab", L: 5.2 });
    cars.push(c); patrullar(c); c.ruta = r.slice(1); c.rutaT = 1;
    return c;
  }
  return null;
}
let COMI = null;
function puntoComisaria() { // dónde reapareces detenido: vereda frente a la 1ª Comisaría (o la Plaza si no está en el mapa)
  if (COMI) return COMI;
  COMI = { x: START.x, y: START.y, a: 0, n: "la Plaza de Armas" };
  const poi = pois.find(p => /^1 Comisar/i.test(p.n)) || pois.find(p => p.c === "carabineros" && /comisar/i.test(p.n));
  const nd = poi ? nearestNode(poi.x, poi.y, 300) : -1;
  if (nd >= 0) {
    const gx = GN[nd][0], gy = GN[nd][1], dx = poi.x - gx, dy = poi.y - gy, d = Math.hypot(dx, dy) || 1;
    for (const r of [7, 6, 5, 4, 0]) { // del lado de la comisaría, fuera de la calzada
      const x = gx + dx / d * Math.min(r, d), y = gy + dy / d * Math.min(r, d);
      if (!collideWorld(x, y, 0.6) && !inSea(x, y) && !enRio(x, y)) { COMI = { x, y, a: Math.atan2(-dy, -dx), n: "la 1ª Comisaría" }; break; }
    }
  }
  return COMI;
}
function terminarPersecucion() { for (const c of cars) if (c.persigue) soltarPatrulla(c); POLI.activo = false; POLI.contacto = false; POLI.lentoT = 0; POLI.pedir = false; POLI.n = 0; }
// --- audiencia con el juez: satiriza las condenas chilenas. Lee el prontuario de toda la partida (DELITOS, arriba)
// y dicta una pena irrisoriamente leve comparada con lo que hiciste. Pura ambientación: no te quita nada más.
const SENTENCIAS = ["arresto domiciliario nocturno con firma mensual", "firma mensual por seis meses ante Gendarmería",
  "reclusión nocturna de 22:00 a 06:00", "libertad vigilada intensiva por un año", "suspensión condicional del procedimiento",
  "trabajos comunitarios, a elección del condenado"];
function audienciaJuez() {
  const D = DELITOS, sentencia = pick(SENTENCIAS);
  setTimeout(() => sub(`<b class="az">Juez:</b> "Según los partes acumulados de Carabineros, procedo a leer su prontuario..."`, 3.5), 500);
  setTimeout(() => sub(`<b class="az">Juez:</b> "Choques provocados: <b class="am">${D.choques}</b> · Personas atropelladas: <b class="am">${D.atropellados}</b> · Posibles fallecidos: <b class="am">${D.muertos}</b> · Robos: <b class="am">${D.robados}</b>."`, 5), 4200);
  setTimeout(() => sub(`<b class="az">Juez:</b> "Conforme a la legislación vigente, la condena es: <b class="am">${sentencia}</b>."`, 5), 9400);
  setTimeout(() => { flash("¡LIBRE!", "#9fe07a"); sub("Queda usted en libertad. Que le vaya bien.", 4); }, 14600);
}
function detener() {
  const debe = MULTA[Math.max(0, Math.min(5, buscado))], multa = Math.max(0, Math.min(Math.floor(dinero), debe));
  if (viaje) cancelarViaje("Te detuvieron. Viaje cancelado.");
  dinero = Math.max(0, dinero - multa);
  const c = player.car; if (c) { c.vx = c.vy = 0; c.av = 0; c.parked = true; player.car = null; }
  buscado = 0; buscadoT = 0; POLI.prev = 0;
  const q = puntoComisaria(); player.x = q.x; player.y = q.y; player.a = look.yaw = q.a; player.jz = 0; player.vz = 0;
  POLI.px = q.x; POLI.py = q.y; POLI.vel = 0;
  terminarPersecucion(); guardar();
  if ($menu.style.display === "block") cerrarMenu();
  flash("DETENIDO", "#6ea8ff");
  sub(`Carabineros te llevó a <b class="am">${q.n}</b>. ` + (debe ? `Multa: <b class="am">${fmt(multa)}</b>` + (multa < debe ? " (era " + fmt(debe) + ", no tenías más)." : ".") : ""), 7);
  // secuencia completa de esposas + prontuario + juez (arrestoUI.js); si por algo no cargó ese script, no te quedas
  // sin audiencia: cae al texto simple de antes.
  if (window.ArrestoUI) setTimeout(() => ArrestoUI.iniciar(), 1800); else setTimeout(audienciaJuez, 4500);
}
function updatePolicia(dt) {
  const f = player.car || player;
  // velocidad real del jugador (a pie no tiene vx/vy); un salto grande es un respawn, no velocidad
  const mv = Math.hypot(f.x - POLI.px, f.y - POLI.py); POLI.px = f.x; POLI.py = f.y;
  if (dt > 0 && mv < 4) POLI.vel += (mv / dt - POLI.vel) * Math.min(1, dt * 6);
  const pc = player.car; // robarle la patrulla a Carabineros tiene su precio
  if (pc && pc.serv === "carab" && pc.robado && !pc.denunciado) { pc.denunciado = true; buscado = Math.min(5, Math.max(2, buscado + 1)); sub("Robaste una patrulla de Carabineros.", 3); }
  if (buscado <= 0) { if (POLI.activo || POLI.n) terminarPersecucion(); POLI.prev = 0; return; }
  if (buscado > POLI.prev) { // delito nuevo: ¿lo vio Carabineros o un testigo? (policia.js). Si no, no pasa nada… todavía
    if (POLI.denunciado) POLI.denunciado = false;
    else if (window.TESTIGOS && !TESTIGOS.delito(buscado, POLI.prev)) { buscado = POLI.prev; if (buscado <= 0) return; }
  }
  if (buscado > POLI.prev) {
    POLI.pedir = true; POLI.spawnT = Math.min(POLI.spawnT, 1.2); buscadoT = 25;
    if (!POLI.activo) { POLI.activo = true; POLI.avisoT = 0; }
  }
  const T = POLI.conoce || !POLI.zona ? f : POLI.zona; // a dónde van las patrullas
  POLI.nodoT -= dt; if (POLI.nodoT <= 0 || POLI.nodo < 0) { POLI.nodoT = 0.5; POLI.nodo = nearestNode(T.x, T.y, 400); }
  const tope = Math.min(4, buscado);
  let n = 0, dmin = Infinity, lejos = null, dl = -1, cerca = false, ya = 0;
  for (const c of cars) if (c.persigue && c.npc && !c.dead) ya++;
  for (const c of cars) {
    if (!c.npc || c.dead || c.serv !== "carab") continue;
    const d = Math.hypot(c.x - f.x, c.y - f.y);
    if (!c.persigue && ya < tope && Math.hypot(c.x - T.x, c.y - T.y) < 250) { patrullar(c); ya++; } // la que circulaba cerca deja su ruta
    if (window.TESTIGOS) TESTIGOS.mirar(c, d);
    if (!c.persigue) continue;
    n++; if (d < dmin) dmin = d; if (d > dl) { dl = d; lejos = c; } if (d < 6.5) cerca = true;
  }
  if (n > tope && lejos) { soltarPatrulla(lejos); n--; } // bajaste de estrellas: sobra una
  const antes = POLI.contacto; POLI.contacto = (POLI.conoce || !window.TESTIGOS) && dmin < 350; POLI.n = n; POLI.dmin = dmin;
  POLI.spawnT -= dt;
  if (n < tope && POLI.spawnT <= 0 && (POLI.pedir || POLI.contacto)) {
    POLI.spawnT = 9; const c = aparecerPatrulla(T);
    if (c) { POLI.pedir = false; n++; POLI.n = n; POLI.contacto = true; } else POLI.spawnT = 1.5;
  }
  if (POLI.contacto && !antes && POLI.conoce) { flash("¡CARABINEROS!", "#6ea8ff"); sub(`Carabineros te persigue. Aléjate hasta perderlos… o detente y paga la multa.`, 5); }
  // perderlos: todas a más de 350 m durante 25 s = una estrella menos
  if (POLI.contacto) buscadoT = 25;
  else { buscadoT -= dt; if (buscadoT <= 0) {
    buscado = Math.max(0, Math.ceil(buscado) - 1); buscadoT = 25;
    if (buscado > 0) sub(`Te perdieron el rastro: <b class="am">BUSCADO ${"★".repeat(buscado)}</b>`, 3.5);
    else { flash("LOS PERDISTE", "#9fe07a"); sub("Carabineros dejó de buscarte.", 3.5);
      if (POLI.activo && window.registrarDelito) registrarDelito("PERSECUCIÓN POLICIAL CON FUGA", "alto");
      terminarPersecucion(); }
  } }
  POLI.prev = buscado;
  if (buscado <= 0) return;
  // detención: patrulla al lado y tú casi quieto durante 2 s
  if (cerca && POLI.vel < 2 && (POLI.conoce || !window.TESTIGOS)) {
    POLI.lentoT += dt; POLI.avisoT -= dt;
    if (POLI.avisoT <= 0) { POLI.avisoT = 3; sub(`<b class="az">Carabineros:</b> "¡Alto! ¡Quédese donde está!"`, 2.5); }
    if (POLI.lentoT >= 2) detener();
  } else { POLI.lentoT = 0; if (cerca) { POLI.avisoT -= dt; if (POLI.avisoT <= 0) { POLI.avisoT = 4; sub(`<b class="az">Carabineros:</b> "¡Deténgase! ¡Oríllese!"`, 2.5); } } }
}
// ------------------------------------------------------------------ Carabineros de a pie: agarre, forcejeo y disparo
// Con buscado > 0, un Carabinero de a pie (gente.js, p.ropa.carabinero) que te alcanza de cerca y a la vista te
// agarra: tienes una ventana corta para forcejear (F) o quedarte quieto y que te detengan (igual que detener(),
// multa incluida). Si en vez de quedarte quieto te alejas, no te detuviste: te disparan (probabilidad según
// distancia). La herida usa la MISMA vida del jugador que las peleas a golpes (PELEA.vida, pelea.js — antes esto
// tenía su propio player.hp separado; se unificó para no tener dos barras de vida distintas) y deja sangre en el
// suelo (vista3d.js, window.sangrar). En 0 de vida te llevan al hospital, como en cualquier pelea.
const FOOT = { grab: null, grabT: 0, disparoT: new WeakMap() };
function carabinerosPie() { return (window.gente || []).filter(p => p.ropa && p.ropa.carabinero && (p.estado === "camina" || p.estado === "espera")); }
function sonarDisparo() {
  const A = window.SND && SND._ctx(); if (!A) return; const t = A.currentTime, g = A.createGain(), bp = A.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 0.7; const s = A.createBufferSource(); s.buffer = SND._ruido();
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  s.connect(bp); bp.connect(g); g.connect(SND._master()); s.start(t, Math.random()); s.stop(t + 0.22);
}
function heridoJugador(dano) {
  flash("¡TE DISPARARON!", "#ff2a2a"); sonarDisparo();
  if (window.sangrar) sangrar(player.x, player.y, 0.5 + dano / 24);
  if (window.PELEA) {
    const grave = PELEA.vida - dano <= 0; // te van a mandar al hospital con este disparo
    PELEA.herir(dano);
    if (grave) { FOOT.grab = null; buscado = 0; buscadoT = 0; POLI.prev = 0; terminarPersecucion(); } // quedaste tendido: se acaba la persecución
    else window.jugadorHeridoN++; // seguiste de pie: que se note el balazo (flinch)
  }
}
addEventListener("keydown", e => {
  if (e.code !== "KeyF" || e.repeat || !FOOT.grab || window.MENU_ABIERTO) return;
  const p = FOOT.grab, chance = Math.max(0.15, 0.6 - buscado * 0.08);
  FOOT.grab = null;
  if (Math.random() < chance) { sub("Te zafaste del agarre.", 2.5); flash("¡TE ZAFASTE!", "#9fe07a"); p.estado = "huye"; p.timer = 3; }
  else { sub("No pudiste zafarte. Te redujeron.", 2.5); detener(); }
});
function updateCarabinerosPie(dt) {
  const f = player.car || player;
  for (const p of carabinerosPie()) { p.forcejeo = false; p.apunta = false; } // se recalculan cada frame (animación: vista3d.js)
  if (FOOT.grab && !gente.includes(FOOT.grab)) FOOT.grab = null;
  if (FOOT.grab) {
    const p = FOOT.grab, d = Math.hypot(p.x - f.x, p.y - f.y); FOOT.grabT -= dt; p.forcejeo = true;
    if (d > 4.2) { // no te quedaste quieto: trataste de arrancar en vez de entregarte
      FOOT.grab = null; const prob = Math.max(0.12, 0.6 - d / 70);
      if (Math.random() < prob) heridoJugador(6 + Math.random() * 10);
      else { sonarDisparo(); sub(`<b class="az">Carabinero:</b> "¡Alto o disparo!"`, 2); }
      return;
    }
    if (FOOT.grabT <= 0) { sub("Te detuvo Carabineros.", 3); FOOT.grab = null; detener(); }
    return;
  }
  if (buscado <= 0 || player.car) return; // a pie nomás; en auto te persiguen las patrullas (arriba)
  let best = null, bd = 2.6;
  for (const p of carabinerosPie()) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < bd && aLaVista(p.x, p.y, f.x, f.y)) { bd = d; best = p; } }
  if (best) { FOOT.grab = best; FOOT.grabT = 2.8; best.forcejeo = true;
    sub(`<b class="az">Carabinero:</b> "¡Alto! ¡Manos donde pueda verlas!" — <b>F</b> forcejear, o quédate quieto`, 3);
    flash("¡TE AGARRARON!", "#ff9a3a"); return;
  }
  // a distancia media, armado, si no te acercas a entregarte: disparo de advertencia o real (según suerte y distancia)
  for (const p of carabinerosPie()) {
    const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < 9 || d > 32 || !aLaVista(p.x, p.y, f.x, f.y)) continue;
    p.apunta = true;
    const t = (FOOT.disparoT.get(p) || 0) - dt; if (t > 0) { FOOT.disparoT.set(p, t); continue; }
    FOOT.disparoT.set(p, 1.1 + Math.random() * 0.6);
    p.disparoN = (p.disparoN || 0) + 1; // dispara siempre que pasa el cooldown, pegue o no (animación: vista3d.js)
    const prob = Math.max(0.1, 0.55 - d / 70);
    if (Math.random() < prob) heridoJugador(6 + Math.random() * 10);
    else { sonarDisparo(); if (Math.random() < 0.4) sub(`<b class="az">Carabinero:</b> "¡Alto o disparo!"`, 2); }
  }
}
const _upd = window.VIDA.update, _hud = window.VIDA.hud;
window.VIDA.update = (dt) => { _upd(dt); updateAcciones(dt); updatePolicia(dt); updateCarabinerosPie(dt); };
window.VIDA.hud = () => _hud() + (buscado ? `<span style="color:#ff4a3a">BUSCADO ${"★".repeat(buscado)}${"☆".repeat(5 - buscado)}</span>` +
  (POLI.contacto ? ` <span style="color:#6ea8ff">· ${POLI.n} patrulla${POLI.n === 1 ? "" : "s"}</span>` : ` <span style="color:#bbb">· te pierden en ${Math.max(0, Math.ceil(buscadoT))} s</span>`) + "<br>" : "");
