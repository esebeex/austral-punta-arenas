// Interiores procedurales: con E frente al muro de cualquier edificio entras, y el interior se GENERA con una semilla
// (el índice del edificio): la misma casa siempre tiene la misma distribución, sin modelar cada una a mano.
// El tipo sale del lugar real (POI de OpenStreetMap dentro o al lado del edificio): hospital, tienda, restorán, iglesia,
// colegio, hotel, oficina pública, museo; si no hay POI: casa (1 piso), departamento (edificio alto) o bodega (galpón grande).
// El plano (piezas, muros con puertas, muebles, gente, puntos para apretar E) se arma aquí; interiores3d.js lo dibuja.
// Coordenadas locales: x = fondo (la entrada está en x = 0), z = ancho. Mientras estás adentro la ciudad se pausa (como el casino).
"use strict";
(() => {
  const I = window.INTERIOR = { dentro: false, x: 1.5, z: 4, a: 0, walk: 0, mov: false, plan: null, cerca: null, v: 0, obst: [] };
  const CAT = { hospital: "hospital", super: "tienda", tienda: "tienda", mall: "tienda", bencina: "tienda", comida: "restaurante", iglesia: "iglesia",
    educacion: "colegio", hotel: "hotel", bomberos: "oficina", carabineros: "oficina", gobierno: "oficina", cine: "oficina", museo: "museo", palacio: "museo", bus: "oficina" };
  const NOMBRE = { casa: "Casa", depto: "Departamento", bodega: "Galpón", hospital: "Hospital", tienda: "Tienda", restaurante: "Restorán", iglesia: "Iglesia",
    colegio: "Colegio", hotel: "Hotel", oficina: "Oficina", museo: "Museo" };
  // tamaño interior por tipo: [largo mín, máx, ancho mín, máx, alto]
  const TAM = { casa: [8, 14, 7, 11, 2.6], depto: [9, 13, 7, 10, 2.5], bodega: [20, 32, 14, 20, 6], hospital: [24, 32, 16, 22, 3.2], tienda: [16, 28, 12, 20, 3.6],
    restaurante: [12, 18, 9, 13, 3], iglesia: [22, 30, 12, 16, 8], colegio: [22, 30, 14, 18, 3.2], hotel: [16, 22, 12, 16, 3.4], oficina: [14, 22, 10, 14, 3], museo: [18, 26, 12, 18, 4.2] };

  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const tmp = [];
  function areaPoly(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a) / 2; }
  function poiDe(b) { // lugar real dentro del edificio o a menos de 12 m
    gQuery(pGrid, pSt, b.bb[0] - 12, b.bb[1] - 12, b.bb[2] + 12, b.bb[3] + 12, tmp);
    let best = null, bd = 1e9;
    for (const i of tmp) { const p = pois[i]; if (!CAT[p.c]) continue;
      const d = pip(p.x, p.y, b.p) ? 0 : Math.hypot(p.x - b.cx, p.y - b.cy); if (d < bd && d < 12 + Math.max(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) / 2) { bd = d; best = p; } }
    return best;
  }
  function tipoDe(b) {
    if (b.tipoFijo) return { tipo: b.tipoFijo, nombre: b.nombre || NOMBRE[b.tipoFijo] };
    const p = poiDe(b); if (p) return { tipo: CAT[p.c], nombre: p.n };
    const A = areaPoly(b.p);
    if (A > 500 && b.h <= 7) return { tipo: "bodega", nombre: "Galpón" };
    if (b.h >= 8.5) return { tipo: "depto", nombre: "Departamento" };
    return { tipo: "casa", nombre: "Casa" };
  }
  function medidas(b) { // largo y ancho del edificio según su lado más largo
    let best = 0, ux = 1, uz = 0;
    for (let i = 0; i < b.p.length; i++) { const q = b.p[i], r = b.p[(i + 1) % b.p.length], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (L > best) { best = L; ux = (r[0] - q[0]) / L; uz = (r[1] - q[1]) / L; } }
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const q of b.p) { const a = q[0] * ux + q[1] * uz, c = -q[0] * uz + q[1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, c); b1 = Math.max(b1, c); }
    return [a1 - a0, b1 - b0];
  }

  // ---------------------------------------------------------------- generador del plano
  function generar(idx, b, puerta) {
    const { tipo, nombre } = tipoDe(b), R = rng(idx * 7919 + 13), T = TAM[tipo];
    const [m1, m2] = medidas(b);
    const LX = Math.round(Math.max(T[0], Math.min(T[1], Math.max(m1, m2) * 0.95)) * 2) / 2;
    const LZ = Math.round(Math.max(T[2], Math.min(T[3], Math.min(m1, m2) * 0.95)) * 2) / 2;
    const plan = { idx, tipo, nombre, LX, LZ, H: T[4], muros: [], puertas: [], piezas: [], muebles: [], gente: [], puntos: [], semilla: idx, R };
    const ez = Math.round(LZ * (0.3 + R() * 0.4) * 2) / 2; // puerta de entrada en x = 0
    plan.entrada = { x: 0, z: ez }; plan.puertas.push({ x: 0, z: ez, ext: true, eje: "z", ancho: 0.6 });
    plan.puntos.push({ tipo: "salida", x: 0.7, z: ez, n: "Salir a la calle" });
    GEN[tipo](plan, R);
    // muros exteriores (cajas finas) con el hueco de la entrada
    const e = 0.15;
    const pz = plan.entrada.z; // algunos planos (iglesia, locales nocturnos) mueven la puerta
    plan.muros.push([-e, -e, LX + e, 0], [-e, LZ, LX + e, LZ + e], [LX, -e, LX + e, LZ + e], [-e, -e, 0, pz - 0.6], [-e, pz + 0.6, 0, LZ + e]);
    plan.ext = true;
    return plan;
  }
  // BSP: parte un rectángulo en piezas; cada corte es un muro con una puerta (todas las piezas quedan conectadas)
  function bsp(plan, R, r, minA, depth = 0) {
    const w = r[2] - r[0], d = r[3] - r[1];
    if (w * d < minA * 2.1 || (depth > 2 && R() < 0.25) || (w < 5 && d < 5)) { plan.piezas.push({ r }); return; }
    const porX = w > d * 1.15 ? true : d > w * 1.15 ? false : R() < 0.5;
    const L = porX ? w : d; if (L < 5) { plan.piezas.push({ r }); return; }
    let cut = null;
    for (let k = 0; k < 8 && cut === null; k++) { const c = (porX ? r[0] : r[1]) + L * (0.36 + R() * 0.28), cr = Math.round(c * 2) / 2;
      if (!plan.puertas.some(p => porX ? Math.abs(p.x - cr) < 1.1 && p.z >= r[1] - 0.2 && p.z <= r[3] + 0.2 : Math.abs(p.z - cr) < 1.1 && p.x >= r[0] - 0.2 && p.x <= r[2] + 0.2)) cut = cr; }
    if (cut === null) { plan.piezas.push({ r }); return; }
    const a0 = porX ? r[1] : r[0], a1 = porX ? r[3] : r[2];
    const pd = Math.round((a0 + 0.9 + R() * Math.max(0, a1 - a0 - 1.8)) * 2) / 2; // puerta en el muro nuevo
    muroConPuerta(plan, porX, cut, a0, a1, pd);
    if (porX) { bsp(plan, R, [r[0], r[1], cut, r[3]], minA, depth + 1); bsp(plan, R, [cut, r[1], r[2], r[3]], minA, depth + 1); }
    else { bsp(plan, R, [r[0], r[1], r[2], cut], minA, depth + 1); bsp(plan, R, [r[0], cut, r[2], r[3]], minA, depth + 1); }
  }
  function muroConPuerta(plan, porX, c, a0, a1, pd, ancho = 0.5) { // muro en x = c (porX) o z = c, de a0 a a1, con puerta centrada en pd
    const e = 0.07;
    if (porX) { if (pd - ancho > a0) plan.muros.push([c - e, a0, c + e, pd - ancho]); if (pd + ancho < a1) plan.muros.push([c - e, pd + ancho, c + e, a1]); plan.puertas.push({ x: c, z: pd, eje: "z", ancho }); }
    else { if (pd - ancho > a0) plan.muros.push([a0, c - e, pd - ancho, c + e]); if (pd + ancho < a1) plan.muros.push([pd + ancho, c - e, a1, c + e]); plan.puertas.push({ x: pd, z: c, eje: "x", ancho }); }
  }
  const area = (r) => (r[2] - r[0]) * (r[3] - r[1]);
  // punto para apretar E frente a un mueble (en casas: refri = comer, cama = dormir)
  const frente = (plan, m, n, accion) => { if (m) plan.puntos.push({ tipo: "accion", x: m.x + Math.sin(m.ry) * (m.d / 2 + 0.55), z: m.z + Math.cos(m.ry) * (m.d / 2 + 0.55), n, accion }); };
  const comer = () => { if (window.PELEA) PELEA.vida = Math.min(100, PELEA.vida + 15); sub(["Te comiste un pan con palta del refri.", "Te tomaste un vaso de leche helada.", "Sacaste un trozo de cordero de ayer. Rico."][Math.random() * 3 | 0], 3); };
  const tele = () => { if (window.TELE) TELE.prender(); };
  const dormir = () => { if (window.PELEA) PELEA.vida = 100; if (window.CLIMA) CLIMA.hora = (CLIMA.hora + 4) % 24; flash("4 HORAS DESPUÉS", "#ffd84a"); sub("Dormiste una siesta en cama ajena...", 3); };
  const piezaCon = (plan, x, z) => plan.piezas.find(p => x >= p.r[0] - 0.01 && x <= p.r[2] + 0.01 && z >= p.r[1] - 0.01 && z <= p.r[3] + 0.01);
  // muebles: t = modelo; w×d = huella en el eje local (x ancho, z fondo); el frente mira a +z local
  function libre(plan, x0, z0, x1, z1, holgura = 0.25) {
    for (const m of plan.muebles) if (!m.piso && x0 < m.b[2] + holgura && x1 > m.b[0] - holgura && z0 < m.b[3] + holgura && z1 > m.b[1] - holgura) return false;
    for (const p of plan.puertas) { const r = p.ext ? 1.6 : 1.05; if (p.x + r > x0 && p.x - r < x1 && p.z + r > z0 && p.z - r < z1) return false; }
    return true;
  }
  function poner(plan, t, x, z, w, d, ry, extra) { // ry: 0 frente a +z, PI/2 a +x, -PI/2 a -x, PI a -z
    const giro = Math.abs(Math.sin(ry)) > 0.5, hw = (giro ? d : w) / 2, hd = (giro ? w : d) / 2;
    const m = Object.assign({ t, x, z, w, d, ry, b: [x - hw, z - hd, x + hw, z + hd] }, extra || {});
    plan.muebles.push(m); return m;
  }
  function contraMuro(plan, R, r, t, w, d, extra, lados = [0, 1, 2, 3], intentos = 30) { // contra un muro de la pieza r
    for (let k = 0; k < intentos; k++) {
      const lado = lados[R() * lados.length | 0], m = 0.06;
      let x, z, ry;
      if (lado === 0) { ry = 0; z = r[1] + m + d / 2; x = r[0] + w / 2 + 0.1 + R() * Math.max(0, r[2] - r[0] - w - 0.2); }
      else if (lado === 1) { ry = Math.PI; z = r[3] - m - d / 2; x = r[0] + w / 2 + 0.1 + R() * Math.max(0, r[2] - r[0] - w - 0.2); }
      else if (lado === 2) { ry = Math.PI / 2; x = r[0] + m + d / 2; z = r[1] + w / 2 + 0.1 + R() * Math.max(0, r[3] - r[1] - w - 0.2); }
      else { ry = -Math.PI / 2; x = r[2] - m - d / 2; z = r[1] + w / 2 + 0.1 + R() * Math.max(0, r[3] - r[1] - w - 0.2); }
      const giro = lado >= 2, hw = (giro ? d : w) / 2, hd = (giro ? w : d) / 2;
      if (x - hw < r[0] || x + hw > r[2] || z - hd < r[1] || z + hd > r[3]) continue;
      if (!libre(plan, x - hw, z - hd, x + hw, z + hd)) continue;
      return poner(plan, t, x, z, w, d, ry, extra);
    }
    return null;
  }
  function alCentro(plan, R, r, t, w, d, extra) {
    for (let k = 0; k < 12; k++) { const ry = R() < 0.5 ? 0 : Math.PI / 2, x = (r[0] + r[2]) / 2 + (R() - 0.5) * 0.6, z = (r[1] + r[3]) / 2 + (R() - 0.5) * 0.6;
      const giro = ry !== 0, hw = (giro ? d : w) / 2, hd = (giro ? w : d) / 2;
      if (x - hw < r[0] + 0.7 || x + hw > r[2] - 0.7 || z - hd < r[1] + 0.7 || z + hd > r[3] - 0.7) continue;
      if (libre(plan, x - hw, z - hd, x + hw, z + hd, 0.5)) return poner(plan, t, x, z, w, d, ry, extra); }
    return null;
  }
  const persona = (plan, x, z, a, rol, estado = "idle", ropa) => plan.gente.push({ x, z, a, rol, estado, ropa: ropa || (typeof ropaNueva === "function" ? ropaNueva() : null) });
  const BATA = () => ({ jacket: "#f2f2f0", pants: "#7d93a8", hair: ["#2a1d14", "#5a3a22", "#bdbdbd"][Math.random() * 3 | 0], skin: ["#e0b08c", "#c99572", "#a8765a"][Math.random() * 3 | 0] });
  const UNIFORME = (c) => ({ jacket: c, pants: "#22252b", hair: "#2a1d14", skin: "#d6a07c" });

  // ---------------------------------------------------------------- tipos
  const GEN = {};
  function casaComun(plan, R, conDueños) {
    bsp(plan, R, [0, 0, plan.LX, plan.LZ], plan.tipo === "depto" ? 9 : 10);
    const P = plan.piezas, ent = piezaCon(plan, 0.3, plan.entrada.z);
    const resto = P.filter(p => p !== ent).sort((a, b) => area(a.r) - area(b.r));
    ent.tipo = "living";
    if (resto.length) resto[0].tipo = "bano";
    const grandes = resto.slice(1).sort((a, b) => area(b.r) - area(a.r));
    if (grandes.length) grandes[0].tipo = "cocina";
    for (const p of grandes.slice(1)) p.tipo = "dormitorio";
    if (!grandes.length) ent.tipo = "living";
    if (!P.some(p => p.tipo === "cocina")) ent.cocina = true; // living-comedor-cocina en un solo ambiente
    for (const p of P) amoblar(plan, R, p);
    if (conDueños) { const n = 1 + (R() * 2.5 | 0); for (let i = 0; i < n; i++) { const p = P[R() * P.length | 0], r = p.r;
      persona(plan, (r[0] + r[2]) / 2 + (R() - 0.5), (r[1] + r[3]) / 2 + (R() - 0.5), R() * 6.28, "dueño"); } }
  }
  function amoblar(plan, R, p) {
    const r = p.r, t = p.tipo;
    if (t === "living") {
      const s = contraMuro(plan, R, r, "sofa", 2.1, 0.9);
      if (s) { // mesa de centro frente al sofá y tele enfrente
        const fx = Math.sin(s.ry), fz = Math.cos(s.ry); poner(plan, "mesaCentro", s.x + fx * 1.25, s.z + fz * 1.25, 1.0, 0.55, s.ry);
        const tx = s.x + fx * 2.9, tz = s.z + fz * 2.9;
        if (tx > r[0] + 0.3 && tx < r[2] - 0.3 && tz > r[1] + 0.3 && tz < r[3] - 0.3 && libre(plan, tx - 0.6, tz - 0.6, tx + 0.6, tz + 0.6, 0)) frente(plan, poner(plan, "tele", tx, tz, 1.5, 0.45, s.ry + Math.PI), "Ver tele", tele);
        else frente(plan, contraMuro(plan, R, r, "tele", 1.5, 0.45), "Ver tele", tele); }
      contraMuro(plan, R, r, "estufa", 0.7, 0.6, null, [0, 1, 2, 3]); // estufa a leña: infaltable en Punta Arenas
      contraMuro(plan, R, r, "sillon", 0.9, 0.85); contraMuro(plan, R, r, "planta", 0.5, 0.5); contraMuro(plan, R, r, "repisa", 1.2, 0.35);
      alCentro(plan, R, r, "alfombra", 2.4, 1.7, { piso: true });
      if (p.cocina) { contraMuro(plan, R, r, "cocinaMueble", 2.4, 0.62); frente(plan, contraMuro(plan, R, r, "refri", 0.75, 0.72), "Abrir el refri", comer); }
      const me = alCentro(plan, R, r, "mesaComedor", 1.5, 0.9); if (!me) contraMuro(plan, R, r, "mesaComedor", 1.5, 0.9);
      contraMuro(plan, R, r, "cuadro", 0.9, 0.06, { pared: true }); contraMuro(plan, R, r, "cuadro", 0.7, 0.06, { pared: true });
    } else if (t === "cocina") {
      contraMuro(plan, R, r, "cocinaMueble", Math.min(3, r[2] - r[0] - 0.8, 2.6), 0.62); frente(plan, contraMuro(plan, R, r, "refri", 0.75, 0.72), "Abrir el refri", comer);
      contraMuro(plan, R, r, "cocinaGas", 0.6, 0.6); alCentro(plan, R, r, "mesaComedor", 1.2, 0.8) || contraMuro(plan, R, r, "mesaComedor", 1.2, 0.8);
      contraMuro(plan, R, r, "basurero", 0.4, 0.4);
    } else if (t === "bano") {
      contraMuro(plan, R, r, "wc", 0.45, 0.7); contraMuro(plan, R, r, "lavamanos", 0.6, 0.45); contraMuro(plan, R, r, "ducha", 0.9, 0.9);
    } else if (t === "dormitorio") {
      const doble = area(r) > 11; const c = contraMuro(plan, R, r, doble ? "camaDoble" : "cama", doble ? 1.6 : 1.0, 2.05); frente(plan, c, "Dormir un rato", dormir);
      if (c) { const sx = Math.cos(c.ry), sz = -Math.sin(c.ry), off = (doble ? 0.8 : 0.5) + 0.3, bx = c.x - Math.sin(c.ry) * 0.75, bz = c.z - Math.cos(c.ry) * 0.75;
        for (const sd of [1, -1]) { const x = bx + sx * off * sd, z = bz + sz * off * sd; if (libre(plan, x - 0.22, z - 0.22, x + 0.22, z + 0.22, 0)) { poner(plan, "velador", x, z, 0.45, 0.4, c.ry); break; } } }
      contraMuro(plan, R, r, "ropero", 1.4, 0.6); contraMuro(plan, R, r, "escritorio", 1.1, 0.55); contraMuro(plan, R, r, "cuadro", 0.7, 0.06, { pared: true });
    } else if (t === "oficina") {
      const e = contraMuro(plan, R, r, "escritorio", 1.4, 0.7); if (e) contraMuro(plan, R, r, "archivador", 0.5, 0.6);
      contraMuro(plan, R, r, "archivador", 0.5, 0.6); contraMuro(plan, R, r, "planta", 0.5, 0.5); contraMuro(plan, R, r, "cuadro", 0.9, 0.06, { pared: true });
      if (e && R() < 0.8) persona(plan, e.x + Math.sin(e.ry) * -0.1, e.z + Math.cos(e.ry) * -0.1, -e.ry - Math.PI / 2, "oficinista", "sentado");
    } else if (t === "habitacion") {
      const c = contraMuro(plan, R, r, "camaDoble", 1.6, 2.05); frente(plan, contraMuro(plan, R, r, "tele", 1.2, 0.45), "Ver tele", tele); contraMuro(plan, R, r, "velador", 0.45, 0.4);
      contraMuro(plan, R, r, "ropero", 1.2, 0.6); contraMuro(plan, R, r, "cuadro", 0.9, 0.06, { pared: true });
    } else if (t === "sala") { // museo
      const n = area(r) > 40 ? 2 : 1; for (let i = 0; i < n; i++) alCentro(plan, R, r, "vitrina", 1.4, 0.8);
      for (let i = 0; i < 4; i++) contraMuro(plan, R, r, "cuadroGrande", 1.6, 0.06, { pared: true });
      alCentro(plan, R, r, "banco", 1.6, 0.45) ; contraMuro(plan, R, r, "vitrina", 1.4, 0.8);
      if (R() < 0.6) persona(plan, (r[0] + r[2]) / 2 + 1, (r[1] + r[3]) / 2, R() * 6, "visita");
    } else { contraMuro(plan, R, r, "cajas", 1.0, 0.8); contraMuro(plan, R, r, "repisa", 1.2, 0.35); }
  }
  GEN.casa = (plan, R) => casaComun(plan, R, true);
  GEN.depto = (plan, R) => casaComun(plan, R, true);
  GEN.oficina = (plan, R) => { // recepción adelante y oficinas atrás
    const fx = Math.min(5, plan.LX * 0.3);
    plan.piezas.push({ r: [0, 0, fx, plan.LZ], tipo: "hall" }); muroConPuerta(plan, true, fx, 0, plan.LZ, plan.LZ / 2 + (R() - 0.5) * 2, 0.6);
    const m = poner(plan, "meson", fx - 1.2, plan.LZ / 2 + (plan.entrada.z > plan.LZ / 2 ? -2.2 : 2.2), 2.4, 0.7, -Math.PI / 2);
    persona(plan, m.x + 0.75, m.z, Math.PI, "recepcion", "idle", UNIFORME("#2b3a55"));
    plan.puntos.push({ tipo: "info", x: m.x - 0.8, z: m.z, n: "Hablar con recepción" });
    for (let i = 0; i < 4; i++) contraMuro(plan, R, [0, 0, fx, plan.LZ], "silla", 0.5, 0.5, null, [0, 1]);
    contraMuro(plan, R, [0, 0, fx, plan.LZ], "planta", 0.5, 0.5);
    const n0 = plan.piezas.length; bsp(plan, R, [fx, 0, plan.LX, plan.LZ], 12);
    plan.piezas.slice(n0).forEach((p, i) => { p.tipo = i === 0 && area(p.r) > 20 ? "reunion" : "oficina"; if (p.tipo === "reunion") { alCentro(plan, R, p.r, "mesaLarga", 2.8, 1.1); for (let k = 0; k < 4; k++) contraMuro(plan, R, p.r, "silla", 0.5, 0.5); } else amoblar(plan, R, p); });
  };
  GEN.hotel = (plan, R) => {
    const fx = plan.LX * 0.55; plan.piezas.push({ r: [0, 0, fx, plan.LZ], tipo: "lobby" }); muroConPuerta(plan, true, fx, 0, plan.LZ, plan.LZ / 2, 0.7);
    const m = poner(plan, "meson", fx - 1.5, plan.LZ * 0.25, 3, 0.7, -Math.PI / 2); persona(plan, m.x + 0.75, m.z, Math.PI, "recepcion", "idle", UNIFORME("#1d2b20"));
    plan.puntos.push({ tipo: "hotel", x: m.x - 0.8, z: m.z, n: "Recepción · pedir una pieza" });
    const L = [0, 0, fx, plan.LZ]; alCentro(plan, R, L, "alfombra", 3.5, 2.4, { piso: true });
    for (let i = 0; i < 3; i++) contraMuro(plan, R, L, i ? "sillon" : "sofa", i ? 0.9 : 2.1, 0.85); for (let i = 0; i < 3; i++) contraMuro(plan, R, L, "planta", 0.5, 0.5);
    contraMuro(plan, R, L, "cuadroGrande", 1.6, 0.06, { pared: true });
    const n0 = plan.piezas.length; bsp(plan, R, [fx, 0, plan.LX, plan.LZ], 14); plan.piezas.slice(n0).forEach(p => { p.tipo = "habitacion"; amoblar(plan, R, p); });
    persona(plan, fx * 0.5, plan.LZ * 0.6, 1, "turista");
  };
  GEN.hospital = (plan, R) => { // hall con recepción y sala de espera, pasillo central y boxes de atención a los lados
    const LX = plan.LX, LZ = plan.LZ, fx = 7, c0 = LZ / 2 - 1.3, c1 = LZ / 2 + 1.3;
    plan.piezas.push({ r: [0, 0, fx, LZ], tipo: "hall" });
    muroConPuerta(plan, true, fx, 0, LZ, LZ / 2, 1.2); // entrada al pasillo (doble puerta)
    const mz = plan.entrada.z > LZ / 2 ? LZ * 0.25 : LZ * 0.75;
    const m = poner(plan, "meson", fx - 1.4, mz, 3.2, 0.75, -Math.PI / 2); persona(plan, m.x + 0.8, m.z, Math.PI, "recepcion", "idle", BATA());
    plan.puntos.push({ tipo: "hospital", x: m.x - 0.9, z: m.z, n: "Admisión · atención de urgencia" });
    for (let k = 0; k < 3; k++) { const z = (mz > LZ / 2 ? LZ * 0.18 : LZ * 0.58) + k * 1.0; for (let j = 0; j < 3; j++) { const s = poner(plan, "silla", 1.6 + j * 1.6, z, 0.5, 0.5, 0); if (R() < 0.35) persona(plan, s.x, s.z, -Math.PI / 2, "paciente", "sentado"); } }
    contraMuro(plan, R, [0, 0, fx, LZ], "planta", 0.5, 0.5); contraMuro(plan, R, [0, 0, fx, LZ], "maquinaCafe", 0.7, 0.6);
    // pasillo y boxes
    plan.piezas.push({ r: [fx, c0, LX, c1], tipo: "pasillo" });
    const ancho = 4.2, n = Math.floor((LX - fx) / ancho);
    for (const [z0, z1, lado] of [[0, c0, 1], [c1, LZ, -1]]) {
      const zc = lado > 0 ? c0 : c1;
      let x = fx;
      for (let i = 0; i < n; i++) { const x1 = i === n - 1 ? LX : x + ancho, pd = (x + x1) / 2;
        muroConPuerta(plan, false, zc, x, x1, pd, 0.6);
        if (i < n - 1) plan.muros.push([x1 - 0.07, z0, x1 + 0.07, z1]);
        const r = [x, z0, x1, z1]; plan.piezas.push({ r, tipo: "box" });
        const cam = contraMuro(plan, R, r, "camilla", 0.95, 2.05, null, [lado > 0 ? 0 : 1, 2, 3]);
        if (cam) { contraMuro(plan, R, r, "monitor", 0.5, 0.45); if (R() < 0.55) persona(plan, cam.x, cam.z, cam.ry, "paciente", "acostado"); }
        contraMuro(plan, R, r, "silla", 0.5, 0.5); contraMuro(plan, R, r, "lavamanos", 0.6, 0.45);
        x = x1; }
    }
    for (let i = 0; i < 3; i++) persona(plan, fx + 2 + R() * (LX - fx - 4), LZ / 2 + (R() - 0.5), R() < 0.5 ? 0 : Math.PI, i ? "enfermera" : "doctora", "camina", BATA());
  };
  GEN.tienda = (plan, R) => { // pasillos de góndolas, refrigeradores al fondo, cajas junto a la entrada
    const LX = plan.LX, LZ = plan.LZ; plan.piezas.push({ r: [0, 0, LX, LZ], tipo: "sala" });
    const nCajas = LZ > 15 ? 2 : 1;
    for (let i = 0; i < nCajas; i++) { const z = nCajas === 1 ? (plan.entrada.z > LZ / 2 ? LZ * 0.3 : LZ * 0.7) : LZ * (0.25 + i * 0.5);
      const cj = poner(plan, "caja", 3, z, 1.8, 0.8, -Math.PI / 2); persona(plan, cj.x + 0.2, cj.z + 1.1, Math.PI, "cajera", "idle", UNIFORME(["#c8312b", "#2e6db4", "#2f8a3a"][plan.idx % 3]));
      plan.puntos.push({ tipo: "tienda", x: cj.x - 0.9, z: cj.z, n: "Caja · comprar" }); }
    for (let z = 0.45; z < LZ - 0.4; z += 1.4) poner(plan, "refriTienda", LX - 0.45, z + 0.7, 1.35, 0.8, -Math.PI / 2);
    for (let x = 6; x < LX - 3.5; x += 3.0) for (let z = 1.8; z < LZ - 1.8; ) { const largo = Math.min(5, LZ - 1.8 - z); if (largo < 1.6) break;
      poner(plan, "gondola", x, z + largo / 2, largo, 1.0, Math.PI / 2, { largo }); z += largo + 1.6; }
    for (let i = 0; i < 2 + (R() * 3 | 0); i++) persona(plan, 5 + R() * (LX - 9), 1 + R() * (LZ - 2), R() * 6.28, "cliente", "camina");
  };
  GEN.restaurante = (plan, R) => {
    const LX = plan.LX, LZ = plan.LZ, fx = LX - 3.6;
    plan.piezas.push({ r: [0, 0, fx, LZ], tipo: "comedor" }, { r: [fx, 0, LX, LZ], tipo: "cocinaRest" });
    muroConPuerta(plan, true, fx, 0, LZ, LZ * 0.8, 0.5);
    const b = poner(plan, "barra", fx - 0.9, LZ * 0.38, LZ * 0.5, 0.7, -Math.PI / 2, { largo: LZ * 0.5 }); persona(plan, fx - 0.3, b.z, Math.PI, "garzon", "idle", UNIFORME("#111"));
    plan.puntos.push({ tipo: "restaurante", x: b.x - 0.9, z: b.z, n: "Pedir a la barra" });
    for (let x = 2.4; x < fx - 2.4; x += 2.6) for (let z = 1.6; z < LZ - 1.4; z += 2.6) { if (!libre(plan, x - 1.1, z - 1.1, x + 1.1, z + 1.1, 0)) continue;
      poner(plan, "mesaRest", x, z, 0.9, 0.9, 0); const sillas = [[0, -0.75, 0], [0, 0.75, Math.PI], [-0.75, 0, Math.PI / 2], [0.75, 0, -Math.PI / 2]];
      for (const [dx, dz, ry] of sillas) { const s = poner(plan, "silla", x + dx, z + dz, 0.45, 0.45, ry); if (R() < 0.3) persona(plan, s.x, s.z, -ry + Math.PI / 2 - Math.PI, "comensal", "sentado"); } }
    const k = [fx, 0, LX, LZ]; contraMuro(plan, R, k, "cocinaMueble", 2.6, 0.62); contraMuro(plan, R, k, "cocinaGas", 0.6, 0.6); contraMuro(plan, R, k, "refri", 0.75, 0.72); contraMuro(plan, R, k, "refri", 0.75, 0.72);
    persona(plan, fx + 1.6, LZ * 0.3, 0, "cocinero", "idle", BATA());
    for (let i = 0; i < 3; i++) contraMuro(plan, R, [0, 0, fx, LZ], "cuadro", 0.9, 0.06, { pared: true });
  };
  GEN.iglesia = (plan, R) => { // nave con bancas a ambos lados del pasillo central y el altar al fondo
    const LX = plan.LX, LZ = plan.LZ; plan.piezas.push({ r: [0, 0, LX, LZ], tipo: "nave" });
    plan.entrada.z = LZ / 2; plan.puertas[0].z = LZ / 2; plan.puntos[0].z = LZ / 2;
    poner(plan, "altar", LX - 2.2, LZ / 2, 2.4, 1.0, -Math.PI / 2); poner(plan, "cruz", LX - 0.12, LZ / 2, 1.2, 0.1, -Math.PI / 2, { pared: true });
    plan.puntos.push({ tipo: "iglesia", x: LX - 3.6, z: LZ / 2, n: "Prender una vela" });
    for (let x = 4; x < LX - 5; x += 1.35) for (const sd of [-1, 1]) { const w = LZ / 2 - 2.2, z = LZ / 2 + sd * (1.1 + w / 2);
      const bnc = poner(plan, "banca", x, z, w, 0.55, Math.PI / 2, { largo: w }); if (R() < 0.18) persona(plan, x + 0.1, z + (R() - 0.5) * w * 0.6, 0, "fiel", "sentado"); }
    for (const z of [0.8, LZ - 0.8]) for (let x = 4; x < LX - 3; x += 5) poner(plan, "vela", x, z, 0.3, 0.3, 0);
  };
  GEN.colegio = (plan, R) => { // pasillo a lo largo y salas con pupitres y pizarra
    const LX = plan.LX, LZ = plan.LZ, c0 = LZ / 2 - 1.4, c1 = LZ / 2 + 1.4, fx = 4;
    plan.piezas.push({ r: [0, 0, fx, LZ], tipo: "hall" }, { r: [fx, c0, LX, c1], tipo: "pasillo" });
    plan.muros.push([fx - 0.07, 0, fx + 0.07, c0], [fx - 0.07, c1, fx + 0.07, LZ]);
    for (const [z0, z1, zc] of [[0, c0, c0], [c1, LZ, c1]]) { let x = fx; const ancho = 7;
      while (x < LX - 3) { const x1 = Math.min(LX, x + ancho) > LX - 3 ? LX : x + ancho; muroConPuerta(plan, false, zc, x, x1, x + 1.2, 0.5); if (x1 < LX) plan.muros.push([x1 - 0.07, z0, x1 + 0.07, z1]);
        const r = [x, z0, x1, z1]; plan.piezas.push({ r, tipo: "sala" });
        poner(plan, "pizarra", x1 - 0.1, (z0 + z1) / 2, 2.6, 0.08, -Math.PI / 2, { pared: true }); poner(plan, "escritorio", x1 - 1.3, (z0 + z1) / 2 + 1.2, 1.2, 0.6, -Math.PI / 2);
        for (let px = x + 1.4; px < x1 - 2.4; px += 1.3) for (let pz = z0 + 1.0; pz < z1 - 0.8; pz += 1.25) { if (!libre(plan, px - 0.4, pz - 0.35, px + 0.4, pz + 0.35, 0)) continue; const pu = poner(plan, "pupitre", px, pz, 0.7, 0.5, -Math.PI / 2); if (R() < 0.3) persona(plan, pu.x - 0.35, pu.z, 0, "alumno", "sentado"); }
        if (R() < 0.6) persona(plan, x1 - 1.8, (z0 + z1) / 2, Math.PI, "profesora");
        x = x1; } }
    contraMuro(plan, R, [0, 0, fx, LZ], "planta", 0.5, 0.5); contraMuro(plan, R, [0, 0, fx, LZ], "cuadroGrande", 1.6, 0.06, { pared: true });
  };
  GEN.museo = (plan, R) => { bsp(plan, R, [0, 0, plan.LX, plan.LZ], 30); plan.piezas.forEach(p => { p.tipo = "sala"; amoblar(plan, R, p); });
    const p0 = piezaCon(plan, 0.3, plan.entrada.z); const m = contraMuro(plan, R, p0.r, "meson", 1.8, 0.7, null, [0, 1]); if (m) { persona(plan, m.x - Math.sin(m.ry) * 0.7, m.z - Math.cos(m.ry) * 0.7, -m.ry - Math.PI / 2, "guia", "idle", UNIFORME("#3a2a20")); plan.puntos.push({ tipo: "museo", x: m.x + Math.sin(m.ry) * 0.9, z: m.z + Math.cos(m.ry) * 0.9, n: "Boletería" }); } };
  GEN.bodega = (plan, R) => { const LX = plan.LX, LZ = plan.LZ; plan.piezas.push({ r: [0, 0, LX, LZ], tipo: "galpon" });
    for (let x = 4; x < LX - 2; x += 3.4) for (let z = 1.2; z < LZ - 1.2;) { const largo = Math.min(6, LZ - 1.2 - z); if (largo < 2) break; poner(plan, "rack", x, z + largo / 2, largo, 1.1, Math.PI / 2, { largo }); z += largo + 2.2; }
    for (let i = 0; i < 6; i++) contraMuro(plan, R, [0, 0, LX, LZ], R() < 0.5 ? "pallet" : "cajas", 1.2, 1.0);
    persona(plan, LX * 0.5, LZ * 0.5, 0, "bodeguero", "camina", UNIFORME("#d87a1c")); };

  // ---------------------------------------------------------------- entrar / salir
  const $av = document.createElement("div"), $p = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff;pointer-events:none";
  $p.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;display:none;background:#101318f4;border:2px solid #ffd84a;border-radius:12px;padding:16px 20px;font:bold 15px Arial;color:#fff;min-width:300px";
  document.body.append($av, $p);
  const aviso = (t) => { $av.innerHTML = t ? `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>${t}` : ""; $av.style.display = t ? "block" : "none"; };
  let puertaCerca = null, dueñoT = 0, avisado = false;
  function buscarPuerta() { // muro de un edificio a < 1.4 m, mirándolo
    if (player.car || I.dentro || (window.CASINO && CASINO.dentro)) return null;
    for (const L of (window.NOCHE && NOCHE.lista) || []) if (Math.hypot(L.x - player.x, L.y - player.y) < 2.8) return { i: L.i, b: L.b, q: [L.x, L.y], n: [L.nx, L.ny] }; // puerta de un local nocturno
    gQuery(bGrid, bSt, player.x - 3, player.y - 3, player.x + 3, player.y + 3, tmp);
    const fx = Math.cos(player.a), fy = Math.sin(player.a); let best = null, bd = 1.4;
    for (const i of tmp) { const b = blds[i]; if (!b || !b.p.length || b.h <= 0 || b.pilar || (M.buildings[i] && M.buildings[i].__borrado)) continue;
      if (b.club) continue; // a un local nocturno se entra por su puerta
      for (let k = 0; k < b.p.length; k++) { const a = b.p[k], c = b.p[(k + 1) % b.p.length], q = nearestOnSeg(player.x, player.y, a[0], a[1], c[0], c[1]);
        const dx = q[0] - player.x, dy = q[1] - player.y, d = Math.hypot(dx, dy);
        if (d < bd && d > 0.01 && (dx * fx + dy * fy) / d > 0.35) { bd = d; best = { i, b, q, n: [-dx / d, -dy / d] }; } } }
    return best;
  }
  const cercaDeOtraCosa = () => (typeof peatonCerca === "function" && peatonCerca() && Math.hypot(peatonCerca().x - player.x, peatonCerca().y - player.y) < 3.5)
    || (window.KIOSCOS || []).some(([x, z]) => Math.hypot(x - player.x, z - player.y) < 3.5);
  async function entrar(pc) {
    if (!window.VISTA3D) return; const CL = pc.b.club;
    if (CL && window.NOCHE) { if (!NOCHE.entrar(CL)) return; pc = { i: pc.i, b: pc.b, q: [CL.x, CL.y], n: [CL.nx, CL.ny] }; }
    if (!view) setView(1);
    if (typeof cerrarMenu === "function") try { cerrarMenu(); } catch (e) {}
    const plan = generar(pc.i, pc.b, pc.q);
    I.plan = plan; I.v++; I.obst = plan.muros.concat(plan.muebles.filter(m => !m.piso && !m.pared).map(m => m.b));
    I.salida = { x: pc.q[0] + pc.n[0] * 1.2, y: pc.q[1] + pc.n[1] * 1.2, a: Math.atan2(pc.n[1], pc.n[0]) };
    I.x = 1.2; I.z = plan.entrada.z; I.a = 0; look.yaw = 0; look.pitch = 0; I.dentro = true; dueñoT = 0; avisado = false; I.manchas = []; I.baila = false; if (window.ADENTRO) ADENTRO.reset(); if (window.SND) SND.pararTodo();
    flash(plan.nombre.toUpperCase(), CL ? CL.col[0] : "#ffd84a"); if (CL) return;
    const priv = plan.tipo === "casa" || plan.tipo === "depto";
    sub(priv ? `Entraste a una ${plan.tipo === "casa" ? "casa" : "departamento"} ajeno${plan.tipo === "casa" ? "a" : ""}... <b class="am">E</b> en la puerta para salir.` : `<b class="am">${plan.nombre}</b> · acércate a la gente o a los mesones y aprieta <b class="am">E</b>.`, 4);
    if (priv && plan.gente.length) setTimeout(() => { if (I.dentro && I.plan === plan) sub(`<b class="az">${["Don Hernán", "Doña Marta", "La señora Gladys", "El caballero"][plan.idx % 4]}:</b> "${["¡Oiga! ¿Y usted quién es? ¡Salga de mi casa!", "¡¿Qué hace aquí?! ¡Voy a llamar a los carabineros!", "¡Mijo, se equivocó de casa! ¡Fuera!"][plan.idx % 3]}"`, 4); }, 1200);
  }
  // sacar = salir a la fuerza a un punto cualquiera (guardia, hospital, cierre): no avisa ni usa la puerta
  function sacar(x, y, a = I.salida.a) { if (!I.dentro) return; cerrar(); I.dentro = false; I.agarrado = false; I.baila = false; player.x = x; player.y = y; look.yaw = player.a = a; aviso(""); if (window.NOCHE) NOCHE.salio(); else if (window.ADENTRO) ADENTRO.reset(); }
  function salir() { if (!I.dentro) return; sacar(I.salida.x, I.salida.y); flash("A LA CALLE", "#ffd84a"); }
  I.salir = salir; I.sacar = sacar;

  // ---------------------------------------------------------------- menús adentro
  const MENUS = {
    tienda: { t: "🛒 Caja", items: [["Marraqueta (1/4 kg)", 600, "vida", 6], ["Completo italiano", 2500, "vida", 20], ["Bebida 1,5 L", 1800, "vida", 8], ["Café de máquina", 1500, "cafe", 0], ["Chocolate", 990, "vida", 6]] },
    restaurante: { t: "🍽️ Barra", items: [["Cazuela de cordero", 6900, "vida", 40], ["Sopaipillas (4)", 2000, "vida", 15], ["Lomo a lo pobre", 9900, "vida", 55], ["Cordero al palo", 12900, "vida", 70], ["Copa de vino", 3200, "trago", 14], ["Café cortado", 2200, "cafe", 0]] },
    hospital: { t: "🏥 Admisión", items: [["Atención de urgencia (te dejan al 100 %)", 8000, "full", 100], ["Curación y parche", 1500, "vida", 15]] },
    hotel: { t: "🛏️ Recepción", items: [["Pasar la noche (duermes 8 h, vida al 100 %)", 35000, "dormir", 100], ["Desayuno buffet", 7500, "vida", 30]] },
    iglesia: { t: "🕯️ Velas", items: [["Prender una vela", 500, "vela", 0]] },
    museo: { t: "🎟️ Boletería", items: [["Entrada general", 3000, "museo", 0]] },
    info: { t: "ℹ️ Recepción", items: [["Preguntar por un trámite", 0, "info", 0]] },
  };
  let menu = null, sel = 0;
  const marcarSel = () => $p.querySelectorAll("[data-k]").forEach((d, k) => { d.style.background = k === sel ? "#2c3442" : ""; d.style.outline = k === sel ? "1px solid #ffd84a" : ""; });
  function cerrar() { $p.style.display = "none"; menu = null; window.MENU_ABIERTO = false; }
  function abrir(tipo) { const mm = MENUS[tipo]; if (!mm) return; if (document.pointerLockElement) document.exitPointerLock(); menu = tipo; window.MENU_ABIERTO = true; $p.style.display = "block";
    $p.innerHTML = `<div style="color:#ffd84a;font-size:19px;margin-bottom:4px">${mm.t} · ${I.plan.nombre}</div><div style="color:#9fe07a;margin-bottom:8px">Tienes ${fmt(dinero)}</div>` +
      mm.items.map((it, k) => `<div data-k="${k}" style="padding:6px 8px;cursor:pointer;border-radius:6px" onmouseover="this.style.background='#222'" onmouseout="this.style.background=''">${k + 1}. ${it[0]} <span style="color:#ffd84a;float:right;margin-left:14px">${it[1] ? fmt(it[1]) : "gratis"}</span></div>`).join("") +
      `<div style="color:#888;font:12px Arial;margin-top:10px">Número, clic o ↑/↓ + Enter (✕) para elegir · Esc (○) cierra</div>`; sel = 0; marcarSel(); }
  function elegir(k) { const it = MENUS[menu] && MENUS[menu].items[k]; if (!it) return;
    if (dinero < it[1]) { sub("No te alcanza la plata.", 2); return; }
    dinero -= it[1]; guardar(); if (it[1] && window.SND) SND.caja();
    const P = window.PELEA;
    if ((it[2] === "vida" || it[2] === "comida") && P) { P.vida = Math.min(100, P.vida + it[3]); P.pinta && P.pinta(); if (window.CURADO) CURADO.bajar(it[3] * 0.35); }
    if (it[2] === "trago" && window.CURADO) CURADO.tomar(it[3]); if (it[2] === "agua" && window.CURADO) CURADO.bajar(it[3]);
    if (it[2] === "full" && P) P.vida = 100;
    if (it[2] === "cafe" && window.TIENDA) TIENDA.cafe = 90;
    if (it[2] === "dormir") { if (P) P.vida = 100; if (window.CLIMA) CLIMA.hora = (CLIMA.hora + 8) % 24; flash("8 HORAS DESPUÉS", "#ffd84a"); }
    const txt = { vida: `Comiste: ${it[0]}.`, comida: `Comiste: ${it[0]}. Baja un poco el copete.`, trago: `Te tomaste: ${it[0]}. ¡Salud!`, agua: "Un vaso de agua. Buena decisión.", full: "Te atendieron en urgencia. Quedaste como nuevo.", cafe: "Café: corres más rápido un rato.", dormir: "Dormiste en el hotel.",
      vela: "Prendiste una vela. Se siente paz adentro, con el viento afuera.", museo: "Recorres el museo: historia de Magallanes, la colonización y los pueblos originarios.", info: "\"Para eso tiene que sacar número y volver el lunes.\"" }[it[2]];
    sub(txt, 3.5); cerrar(); }
  $p.addEventListener("click", e => { const k = e.target.closest("[data-k]")?.dataset.k; if (k !== undefined) elegir(+k); });

  // ---------------------------------------------------------------- teclas (fase de captura: antes que el resto del juego)
  const BLOQ = new Set(["KeyF", "Enter", "KeyM", "KeyV", "KeyT", "KeyO", "KeyY", "KeyN", "KeyU", "Tab", "KeyB", "KeyP", "KeyL"]);
  addEventListener("keydown", e => {
    if (window.TELE && TELE.on) return; // la tele prendida maneja sus teclas (tele.js)
    if (menu) { e.stopImmediatePropagation(); e.preventDefault(); const n = MENUS[menu].items.length;
      if (e.code === "Escape" || e.code === "KeyE") cerrar(); else if (/^Digit[1-9]$/.test(e.code)) elegir(+e.code.slice(-1) - 1);
      else if (e.code === "ArrowDown" || e.code === "ArrowUp") { sel = (sel + (e.code === "ArrowDown" ? 1 : n - 1)) % n; marcarSel(); } // cruceta del mando
      else if (e.code === "Enter") elegir(sel); return; }
    if (I.dentro) {
      if (window.NOCHE && NOCHE.tecla(e)) { e.stopImmediatePropagation(); e.preventDefault(); return; } // B bailar, F soltarse del guardia
      if (e.code === "KeyE" && !e.repeat) { e.stopImmediatePropagation(); const c = I.cerca; if (!c || I.agarrado) return; if (c.tipo === "salida") salir(); else if (MENUS[c.tipo]) abrir(c.tipo); else if (c.accion) c.accion(); return; }
      if (e.code === "KeyC") { e.stopImmediatePropagation(); setView(view === 1 ? 2 : 1); return; } // adentro no hay vista desde arriba
      if (BLOQ.has(e.code) && !(e.code === "KeyT" || (typeof celAbierto !== "undefined" && celAbierto))) { e.stopImmediatePropagation(); e.preventDefault(); } // el celular sí funciona adentro
      return;
    }
    if (e.code !== "KeyE" || e.repeat || window.MENU_ABIERTO || player.car) return;
    if (!puertaCerca || (!puertaCerca.b.club && cercaDeOtraCosa())) return; // en un local la fila no tapa la puerta
    e.stopImmediatePropagation(); entrar(puertaCerca);
  }, true);
  for (const ev of ["mousedown", "contextmenu"]) addEventListener(ev, e => { if (I.dentro && !$p.contains(e.target)) { e.stopImmediatePropagation(); if (ev === "contextmenu") e.preventDefault();
    else if (e.button === 0 && window.ADENTRO && document.pointerLockElement && !(window.TELE && TELE.on) && !(e.target.closest && e.target.closest("#cel"))) ADENTRO.pegar(); } }, true); // clic = pegar (adentro.js)

  // ---------------------------------------------------------------- moverse adentro (lo llama game.js cada frame)
  const choca = (x, z, r = 0.28) => I.obst.some(([x0, z0, x1, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
  I.choca = choca;
  I.update = (dt) => {
    if (menu || (window.TELE && TELE.on)) { I.mov = false; return; }
    if (window.ADENTRO) ADENTRO.update(dt); if (!I.dentro) return; // peleas y guardias (te pueden echar)
    if (window.NOCHE && I.plan.club) NOCHE.dentro(dt); if (!I.dentro) return;
    if (I.agarrado) { I.mov = true; aviso(""); return; }
    let f = (K("KeyW", "ArrowUp") ? 1 : 0) - (K("KeyS", "ArrowDown") ? 1 : 0);
    let s = view === 2 ? (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0) : 0;
    if (view !== 2) look.yaw += ((K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0)) * 2.4 * dt;
    // mando (mando.js deja los ejes en PAD): stick izq. camina/se desplaza, stick der. gira la cámara
    const pd = typeof PADV === "function" ? PADV() : null;
    if (pd) { const dz = (v) => Math.abs(v) < 0.15 ? 0 : v; if (!f) f = -dz(pd.ly); if (!s) s = dz(pd.lx); look.yaw += pd.rx * 3.0 * dt; look.pitch = Math.max(-1.2, Math.min(1.2, look.pitch - pd.ry * 2.0 * dt)); }
    const fm = Math.hypot(f, s); if (fm > 1) { f /= fm; s /= fm; }
    I.a = look.yaw; const sp = (K("ShiftLeft", "ShiftRight") ? 4.2 : 2.6) * (window.TIENDA && TIENDA.cafe > 0 ? 1.25 : 1);
    if (f || s) I.baila = false; let ux = Math.cos(I.a) * f - Math.sin(I.a) * s, uz = Math.sin(I.a) * f + Math.cos(I.a) * s; if (window.CURADO) [ux, uz] = CURADO.paso(ux, uz, dt);
    const nx = I.x + ux * sp * dt, nz = I.z + uz * sp * dt;
    if (nx < 0.25) { if (Math.abs(I.z - I.plan.entrada.z) < 0.6) { salir(); return; } } // cruzar la puerta = salir
    if (!choca(nx, I.z)) I.x = nx; if (!choca(I.x, nz)) I.z = nz;
    I.mov = !!(f || s); if (I.mov) I.walk += dt * sp * 4.5;
    I.cerca = null; let bd = 1.5; for (const p of I.plan.puntos) { const d = Math.hypot(p.x - I.x, p.z - I.z); if (d < bd) { bd = d; I.cerca = p; } }
    aviso(I.cerca ? I.cerca.n : "");
    // dueños de casa: si te quedas, llaman a los carabineros
    if ((I.plan.tipo === "casa" || I.plan.tipo === "depto") && I.plan.gente.length) { dueñoT += dt;
      if (dueñoT > 14 && !avisado) { avisado = true; try { buscado = Math.max(buscado, 1); buscadoT = 30; } catch (e) {} sub("Los dueños llamaron a los <b>Carabineros</b>.", 3); } }
  };
  // afuera: aviso de "Entrar"
  setInterval(() => {
    if (I.dentro) return;
    puertaCerca = buscarPuerta();
    if (puertaCerca && (puertaCerca.b.club || !cercaDeOtraCosa()) && !window.MENU_ABIERTO) { const t = tipoDe(puertaCerca.b); aviso("Entrar · " + (t.tipo === "casa" || t.tipo === "depto" || t.tipo === "bodega" ? NOMBRE[t.tipo] : t.nombre)); }
    else if ($av.style.display === "block") aviso("");
  }, 200);
  I.generar = generar; I.tipoDe = tipoDe; I.MENUS = MENUS;
  // otros módulos agregan tipos de interior (noche.js): gen(plan, { poner, muroConPuerta, R })
  I.registrar = (tipo, o) => { NOMBRE[tipo] = o.nombre; TAM[tipo] = o.tam; GEN[tipo] = (plan, R) => o.gen(plan, { poner, muroConPuerta, R }); };
})();
