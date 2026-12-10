// AUTOS ESTACIONADOS: las calles de Punta Arenas están llenas de autos parados, a la orilla o medio subidos a la vereda.
// Cupos fijos por calle (siempre los mismos en el mismo lugar): se calculan una vez por tramo y los autos aparecen al acercarse.
// Son autos de verdad de `cars` (parked + estac): se chocan, se abollan, tienen alarma y se roban (robo.js).
(() => {
  const RADIO = 185, FUERA = 225, MAXE = 190, LARGO = 6.1;
  const DENS = { residential: 0.46, living_street: 0.34, tertiary: 0.34, secondary: 0.1, unclassified: 0.16 }, AVEN = /^(avenida|costanera|caletera|rotonda|ruta)/i;
  // avenidas: en la Costanera y las grandes no se estaciona nadie; en España y Colón, de repente
  const densidad = (r) => { const n = r.n || ""; if (/costanera|rotonda|caletera/i.test(n) || /primary|trunk|link/.test(r.k)) return 0; if (/^Avenida (España|Cristóbal Colón)/i.test(n)) return 0.13; if (AVEN.test(n)) return r.k === "secondary" ? 0.04 : 0.12; return DENS[r.k] || 0; };
  const avenida = (r) => /primary|secondary|trunk/.test(r.k) || AVEN.test(r.n || "");
  const azar = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const tmp = [], cache = new Map(), vivos = new Map(); // cupo → auto
  // ¿la posición pisa otra calle o queda muy cerca de una esquina?
  function despejado(x, y, propia, margen) {
    gQuery(roadGrid, roadSt, x - 24, y - 24, x + 24, y + 24, tmp);
    for (const j of tmp) { const r = roads[j]; if (r === propia || /footway|steps|path|pier/.test(r.k)) continue; const mg = !r.d ? 1.2 : r.n && r.n === propia.n ? 0.4 : avenida(r) ? 16 : avenida(propia) ? 13 : margen; // cerca de una avenida, la esquina queda libre
      for (let k = 1; k < r.p.length; k++) { const q = nearestOnSeg(x, y, r.p[k - 1][0], r.p[k - 1][1], r.p[k][0], r.p[k][1]); if (Math.hypot(x - q[0], y - q[1]) < r.w / 2 + mg) return false; } }
    return true; }
  function cupos(i) {
    let L = cache.get(i); if (L) return L; L = []; cache.set(i, L); const r = roads[i], d0 = densidad(r), av = avenida(r); if (!r.d || !d0) return L;
    // medio subido a la vereda cuando la calle es angosta y de doble sentido (si no, taparía la pista)
    const uni = !!r.o, pista = uni ? 0.95 : 2.75, orilla = r.w / 2 - 0.98, chica = /residential|living|unclass/.test(r.k), lat = chica ? Math.max(r.w / 2 + 0.3, pista + 1.28) : Math.max(orilla, pista + 0.98), sube = lat - orilla > 0.3; // en calles chicas, más de medio auto arriba de la vereda
    let s = 0, n = 0; for (let k = 1; k < r.p.length; k++) { const [ax, ay] = r.p[k - 1], [bx, by] = r.p[k], l = Math.hypot(bx - ax, by - ay); if (l < 5) { s += l; continue; } const ux = (bx - ax) / l, uy = (by - ay) / l;
      for (let t = LARGO * 0.6; t < l - LARGO * 0.5; t += LARGO) { n++; const mx = ax + ux * t, my = ay + uy * t, dc = Math.hypot(mx, my), centro = av ? 0 : dc < 750 ? 0.34 : dc < 1500 ? 0.14 : 0;
        for (const sd of av && uni ? [1] : [1, -1]) { const h = azar(i, n, sd); if (h > d0 + centro) continue; const x = mx - uy * lat * sd, y = my + ux * lat * sd; // sd 1 = lado derecho según el sentido de la calle
          if (!despejado(x, y, r, 5.5) || alAgua(x, y) || enRio(x, y)) continue; const fx = ux * 1.6, fy = uy * 1.6; if (collideWorld(x + fx, y + fy, 1.15) || collideWorld(x - fx, y - fy, 1.15)) continue;
          if (sube && window.POSTES && POSTES.cerca(x, y).some((p) => !p.caido && Math.abs((p.x - x) * ux + (p.y - y) * uy) < 2.6 && Math.abs(-(p.x - x) * uy + (p.y - y) * ux) < 1.15)) continue;
          const alrev = !uni && sd < 0, a = Math.atan2(uy, ux) + (alrev ? Math.PI : 0) + (azar(n, i, 5) - 0.5) * 0.05, ladoV = alrev ? 1 : sd; // la vereda queda a la derecha del auto, salvo al lado izquierdo de una de un sentido
          L.push({ x: x + (azar(i, n, 9) - 0.5) * 0.5 * ux, y: y + (azar(i, n, 9) - 0.5) * 0.5 * uy, a, sube: sube ? ladoV : 0, h: azar(n, sd, i), h2: azar(sd, i, n + 3), usado: false }); } } s += l; }
    return L; }
  function modelo(h) { return h < 0.22 ? "suv" : h < 0.4 ? "sedan" : h < 0.54 ? "hatch" : h < 0.68 ? "dcab" : h < 0.78 ? "pickup" : h < 0.88 ? "chico" : h < 0.94 ? "station" : h < 0.975 ? "van" : "coupe"; }
  function crear(q) {
    const c = newCar(q.x, q.y, q.a, CAR_COLS[(q.h2 * CAR_COLS.length) | 0]); Object.assign(c, { tipo: modelo(q.h), parked: true, estac: true, cerrado: q.h2 * 7 % 1 > 0.16, conAlarma: q.h * 13 % 1 < 0.55, cupo: q });
    if (c.tipo === "dcab" || c.tipo === "pickup") c.L = 5.3; if (q.sube) { c.alza = 0.075; c.ladeo = -q.sube * 0.09; } // ruedas de un lado sobre la solera
    cars.push(c); vivos.set(q, c); }
  let T = 0; const rs = [];
  function actualizar(dt, f, ya) {
    if ((T -= dt) > 0 && !ya) return; T = 0.45; if (ya) T = 0.1;
    for (const [q, c] of vivos) { const movido = c === player.car || !c.estac || c.dead || !c.parked || Math.hypot(c.x - q.x, c.y - q.y) > 1.2;
      if (movido) { if (c === player.car || c.robado) { c.estac = false; c.alza = c.ladeo = 0; q.usado = true; vivos.delete(q); continue; } if (Math.hypot(c.x - q.x, c.y - q.y) > 0.6) c.alza = c.ladeo = 0; }
      if (Math.hypot(c.x - f.x, c.y - f.y) > FUERA && !c.alarmaT) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); vivos.delete(q); if (movido) q.usado = true; } }
    if (vivos.size >= MAXE) return; rs.length = 0; gQuery(roadGrid, roadSt, f.x - RADIO, f.y - RADIO, f.x + RADIO, f.y + RADIO, rs); let n = 0; const lim = ya ? 999 : 14, cand = [];
    for (const i of rs) for (const q of cupos(i)) { if (q.usado || vivos.has(q)) continue; const d = Math.hypot(q.x - f.x, q.y - f.y); if (d < RADIO) cand.push([d, q]); }
    cand.sort((a, b) => a[0] - b[0]); for (const [d, q] of cand) { if (vivos.size >= MAXE || n >= lim) break; if (!ya && d < 45) continue; // no aparecer en la cara
      if (cars.some((o) => Math.abs(o.x - q.x) < 5 && Math.abs(o.y - q.y) < 5 && Math.hypot(o.x - q.x, o.y - q.y) < 4.6)) continue; crear(q); n++; } }
  let ux = 1e9, uy = 1e9, ant = performance.now();
  function cuadro(now) { requestAnimationFrame(cuadro); const dt = Math.min(0.1, (now - ant) / 1000); ant = now; if ((window.CASINO && CASINO.dentro) || (window.INTERIOR && INTERIOR.dentro)) return;
    const f = player.car || player, salto = Math.hypot(f.x - ux, f.y - uy) > 60; ux = f.x; uy = f.y; actualizar(dt, f, salto); } // salto: al empezar o teletransportarse se llena altiro
  requestAnimationFrame(cuadro);
  window.ESTACIONADOS = { vivos, cupos, quitar(x, y, r) { for (const [q, c] of vivos) if (Math.hypot(q.x - x, q.y - y) < r && c !== player.car) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); vivos.delete(q); q.usado = true; } } };
})();
