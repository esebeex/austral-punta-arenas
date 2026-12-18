// caminos_dev.js — Caminos de peatones visibles en el MODO DESARROLLADOR (tecla X, ver zonas.js). Tarea 2.1 de la pizarra.
// Dibuja, alrededor del jugador, por dónde caminan de verdad los peatones de vida.js (mismo cálculo: puntoVereda +
// fueraDeCalzada), así que lo que se ve es exactamente lo que hacen:
//   amarillo = vereda (flechas dobles: se camina en los dos sentidos) · celeste = cruce de calzada · verde = doblar la
//   esquina sin cruzar · rojo = algo mal (vereda sobre la calzada, dentro de un edificio o en el mar; cruce en diagonal
//   por el medio de la esquina o atravesando un edificio) · aro rojo = peatón parado en la calzada sin estar cruzando.
// El jugador normal no ve nada de esto. Para revisar números desde la consola: CAMINOS_DEV.resumen().
(function () {
  const W = window, RADIO = 110, PASO = 3, ALTO = 0.3;
  const C = { vereda: "#f5c518", cruce: "#5fd0ff", esquina: "#7be07a", mal: "#ff3b3b" };
  const cacheRoad = new Map(); // road -> [{ side, pts: [[x, y, mal], ...] }, ...]
  const cacheNodo = new Map(); // "x,y" de una esquina -> [{ a: [x, y], b: [x, y], tipo }, ...]
  let cerca = [], nodos = [], cx = 1e9, cy = 1e9;
  const tmp = [];

  function malPunto(x, y) {
    return enCalzada(x, y, 0) || !!collideWorld(x, y, 0.3) || inSea(x, y);
  }
  function lado(r, side) { // la línea que sigue un peatón por un lado de la calle
    const pts = [];
    for (let i = 0; i < r.p.length - 1; i++) {
      const L = puntoVereda(r, i, 0, side)[3], n = Math.max(1, Math.round(L / PASO));
      for (let k = i ? 1 : 0; k <= n; k++) {
        const [x0, y0] = puntoVereda(r, i, L * k / n, side), [x, y] = fueraDeCalzada(x0, y0, r);
        pts.push([x, y, malPunto(x, y)]);
      }
    }
    return { side, pts };
  }
  function datosRoad(r) {
    let d = cacheRoad.get(r);
    if (!d) { d = [lado(r, 1), lado(r, -1)]; cacheRoad.set(r, d); }
    return d;
  }
  // Extremo de la vereda donde termina un peatón que llega al final (o al inicio) de su calle: igual que posPeaton.
  function extremoVereda(r, extremo, side) {
    const i = extremo ? r.p.length - 2 : 0, t = extremo ? puntoVereda(r, i, 0, side)[3] : 0;
    return fueraDeCalzada(...puntoVereda(r, i, t, side).slice(0, 2), r);
  }
  // Todos los cruces posibles en una esquina, con la misma regla que empezarCruce (vida.js).
  function datosNodo(ex, ey) {
    const key = Math.round(ex) + "," + Math.round(ey);
    let d = cacheNodo.get(key); if (d) return d;
    d = []; const vistos = new Set();
    gQuery(roadGrid, roadSt, ex - 4, ey - 4, ex + 4, ey + 4, tmp);
    const llegan = [];
    for (const j of tmp) { const r = roads[j]; if (!CAMINABLE.has(r.k) || r.p.length < 2) continue;
      if (Math.hypot(r.p[0][0] - ex, r.p[0][1] - ey) < 2.5) llegan.push([r, 0]);
      else if (Math.hypot(r.p[r.p.length - 1][0] - ex, r.p[r.p.length - 1][1] - ey) < 2.5) llegan.push([r, 1]); }
    for (const [ra, ea] of llegan) for (const sa of [1, -1]) {
      const a = extremoVereda(ra, ea, sa);
      for (const [rb, eb] of llegan) { if (rb === ra) continue;
        for (const sb of [1, -1]) {
          const i = eb ? rb.p.length - 2 : 0, L = puntoVereda(rb, i, 0, sb)[3], t = eb ? L - 0.5 : 0.5;
          const b = fueraDeCalzada(...puntoVereda(rb, i, t, sb).slice(0, 2), rb);
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 30) continue;
          const k = [a, b].map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).sort().join("|"); if (vistos.has(k)) continue; vistos.add(k);
          d.push({ a, b, tipo: tipoCruce(a, b, ex, ey) });
        } } }
    cacheNodo.set(key, d); return d;
  }
  function tipoCruce(a, b, ex, ey) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 1.5));
    let calzada = false;
    for (let k = 1; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n;
      if (collideWorld(x, y, 0.2) || inSea(x, y)) return "mal";
      if (enCalzada(x, y, 0)) calzada = true; }
    if (!calzada) return "esquina";
    const q = nearestOnSeg(ex, ey, a[0], a[1], b[0], b[1]);
    return Math.hypot(q[0] - ex, q[1] - ey) < 2.5 ? "mal" : "cruce"; // en diagonal por el medio de la esquina
  }
  function actualizarCerca(f) {
    cx = f.x; cy = f.y; cerca = []; nodos = [];
    gQuery(roadGrid, roadSt, f.x - RADIO, f.y - RADIO, f.x + RADIO, f.y + RADIO, tmp);
    const ids = tmp.slice(), vistos = new Set();
    for (const j of ids) { const r = roads[j]; if (!CAMINABLE.has(r.k) || r.p.length < 2) continue; cerca.push(r);
      for (const q of [r.p[0], r.p[r.p.length - 1]]) { if (Math.hypot(q[0] - f.x, q[1] - f.y) > RADIO) continue;
        const k = Math.round(q[0]) + "," + Math.round(q[1]); if (!vistos.has(k)) { vistos.add(k); nodos.push(q); } } }
    for (const r of cerca) datosRoad(r);
    nodos = nodos.map(q => datosNodo(q[0], q[1]));
  }

  // ------------------------------------------------------------------ dibujo (canvas propio, encima del 3D)
  // Las líneas de vereda y cruces son cintas 3D de verdad dentro de la escena (los edificios las tapan). Lo que se mueve
  // (flechas y aros de cada peatón) va en un canvas encima, porque cambia en cada cuadro.
  const stats = { veredaMal: 0, veredaTotal: 0, cruces: 0, esquinas: 0, crucesMal: 0, enCalle: 0 };
  let T = null, escena = null, alturaT = null, grupo = null, mat = null;
  (W.EXTRAS3D = W.EXTRAS3D || []).push(({ THREE, scene, H }) => { T = THREE; escena = scene; alturaT = H; });

  function construir3D(f) {
    if (!T) return;
    if (grupo) { escena.remove(grupo); grupo.geometry.dispose(); }
    if (!mat) mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthWrite: false, fog: false, toneMapped: false,
      transparent: true, opacity: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const pos = [], col = [], c3 = {}; for (const k in C) c3[k] = new T.Color(C[k]);
    const y3 = (x, y) => alturaT(x, y) + ALTO;
    function quad(ax, ay, bx, by, ancho, c) {
      const L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * ancho / 2, ny = (bx - ax) / L * ancho / 2;
      const ha = y3(ax, ay), hb = y3(bx, by), v = [[ax + nx, ha, ay + ny], [ax - nx, ha, ay - ny], [bx - nx, hb, by - ny], [bx + nx, hb, by + ny]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); col.push(c.r, c.g, c.b); }
    }
    function tri(x, y, ang, tam, c) {
      const h = y3(x, y), v = [[x + Math.cos(ang) * tam, y + Math.sin(ang) * tam], [x + Math.cos(ang + 2.4) * tam, y + Math.sin(ang + 2.4) * tam], [x + Math.cos(ang - 2.4) * tam, y + Math.sin(ang - 2.4) * tam]];
      for (const q of v) { pos.push(q[0], h + 0.01, q[1]); col.push(c.r, c.g, c.b); }
    }
    const lejos = (x, y) => Math.hypot(x - f.x, y - f.y) > RADIO;
    for (const r of cerca) for (const l of cacheRoad.get(r)) {
      const pts = l.pts;
      for (let k = 0; k < pts.length; k++) { const [x, y, mal] = pts[k]; if (lejos(x, y)) continue;
        stats.veredaTotal++; if (mal) stats.veredaMal++;
        if (!k) continue; const q = pts[k - 1], m = mal || q[2], c = m ? c3.mal : c3.vereda;
        quad(q[0], q[1], x, y, m ? 0.45 : 0.28, c);
        if (k % 4 === 2) { const ang = Math.atan2(y - q[1], x - q[0]), mx = (x + q[0]) / 2, my = (y + q[1]) / 2; // flecha doble cada ~12 m
          tri(mx + Math.cos(ang) * 0.9, my + Math.sin(ang) * 0.9, ang, 0.6, c); tri(mx - Math.cos(ang) * 0.9, my - Math.sin(ang) * 0.9, ang + Math.PI, 0.6, c); }
      }
    }
    for (const n of nodos) for (const c of n) {
      if (lejos((c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2)) continue;
      if (c.tipo === "cruce") stats.cruces++; else if (c.tipo === "esquina") stats.esquinas++; else stats.crucesMal++;
      const L = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), raya = c.tipo === "mal" ? L : c.tipo === "cruce" ? 1.2 : 0.5, hueco = c.tipo === "cruce" ? 0.7 : 0.6;
      for (let t = 0; t < L; t += raya + hueco) { const t1 = Math.min(L, t + raya), u = t / L, v = t1 / L;
        quad(c.a[0] + (c.b[0] - c.a[0]) * u, c.a[1] + (c.b[1] - c.a[1]) * u, c.a[0] + (c.b[0] - c.a[0]) * v, c.a[1] + (c.b[1] - c.a[1]) * v, c.tipo === "mal" ? 0.4 : 0.3, c3[c.tipo]); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    grupo = new T.Mesh(geo, mat); grupo.frustumCulled = false; grupo.renderOrder = 5; escena.add(grupo);
  }

  const $c = document.createElement("canvas");
  $c.style.cssText = "position:fixed;inset:0;z-index:5;pointer-events:none;display:none";
  document.body.append($c);
  const g = $c.getContext("2d");
  function flecha(P0, ang, col, tam) {
    g.fillStyle = col; g.beginPath();
    g.moveTo(P0[0] + Math.cos(ang) * tam, P0[1] + Math.sin(ang) * tam);
    g.lineTo(P0[0] + Math.cos(ang + 2.5) * tam, P0[1] + Math.sin(ang + 2.5) * tam);
    g.lineTo(P0[0] + Math.cos(ang - 2.5) * tam, P0[1] + Math.sin(ang - 2.5) * tam);
    g.closePath(); g.fill();
  }
  function dibujarGente(P, f) {
    stats.enCalle = 0;
    for (const p of W.gente || []) {
      if (Math.hypot(p.x - f.x, p.y - f.y) > RADIO) continue;
      const enCalle = p.estado !== "cruza" && enCalzada(p.x, p.y, 0); if (enCalle) stats.enCalle++;
      const s = P(p.x, p.y, 0.2); if (!s) continue;
      if (enCalle) { g.strokeStyle = C.mal; g.lineWidth = 3; g.beginPath(); g.arc(s[0], s[1], 14, 0, Math.PI * 2); g.stroke(); }
      if (p.estado === "camina" || p.estado === "cruza") { const d = P(p.x + Math.cos(p.a) * 1.2, p.y + Math.sin(p.a) * 1.2, 0.2);
        if (d) flecha(s, Math.atan2(d[1] - s[1], d[0] - s[0]), enCalle ? C.mal : p.estado === "cruza" ? C.cruce : "#fff6c8", 8); }
    }
  }
  function loop() {
    requestAnimationFrame(loop);
    const on = W.ZONAS && ZONAS.dev && ZONAS.dev.on && !(typeof mapaOn !== "undefined" && mapaOn) && typeof player !== "undefined";
    const P = W.VISTA3D && VISTA3D.proyectar;
    if (!on || !P || typeof view === "undefined" || !view) {
      if ($c.style.display !== "none") $c.style.display = "none"; if (grupo) grupo.visible = false; return; }
    $c.style.display = "block";
    const w = innerWidth, h = innerHeight; if ($c.width !== w || $c.height !== h) { $c.width = w; $c.height = h; }
    g.clearRect(0, 0, w, h);
    const f = player.car || player;
    if (Math.hypot(f.x - cx, f.y - cy) > 25 || (!grupo && T)) { actualizarCerca(f); for (const k in stats) stats[k] = 0; construir3D(f); }
    if (grupo) grupo.visible = true;
    dibujarGente(P, f);
  }
  requestAnimationFrame(loop);

  // filas para el panel del modo desarrollador (zonas.js las agrega)
  const filas = (W.ZONAS && ZONAS.dev && (ZONAS.dev.filas = ZONAS.dev.filas || [])) || [];
  filas.push(fila => {
    const pct = stats.veredaTotal ? Math.round(stats.veredaMal * 100 / stats.veredaTotal) : 0;
    return `<div style="margin-top:8px;font:800 11px var(--letra);letter-spacing:2px;opacity:.75">CAMINOS DE PEATONES (${RADIO} m)</div>`
      + fila("Vereda mal ubicada", `${pct} %`, pct ? C.mal : "#9fe07a")
      + fila("Cruces de calzada", stats.cruces, C.cruce)
      + fila("Cruces mal hechos", stats.crucesMal, stats.crucesMal ? C.mal : "#9fe07a")
      + fila("Peatones en la calzada", stats.enCalle, stats.enCalle ? C.mal : "#9fe07a")
      + `<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px"><span style="color:${C.vereda}">━ vereda</span><span style="color:${C.cruce}">┅ cruce</span><span style="color:${C.esquina}">┈ esquina</span><span style="color:${C.mal}">━ mal</span></div>`;
  });

  W.CAMINOS_DEV = {
    stats,
    // revisa un radio alrededor de (x, y) sin dibujar: sirve para medir antes y después de arreglar (tarea 2.2)
    resumen(x, y, radio = 300) {
      if (x === undefined) { const f = player.car || player; x = f.x; y = f.y; }
      const out = { veredaPuntos: 0, veredaMal: 0, cruces: 0, esquinas: 0, crucesMal: 0, ejemplosMal: [] };
      gQuery(roadGrid, roadSt, x - radio, y - radio, x + radio, y + radio, tmp);
      const ids = tmp.slice(), vistos = new Set();
      for (const j of ids) { const r = roads[j]; if (!CAMINABLE.has(r.k) || r.p.length < 2) continue;
        for (const l of datosRoad(r)) for (const q of l.pts) { if (Math.hypot(q[0] - x, q[1] - y) > radio) continue;
          out.veredaPuntos++; if (q[2]) { out.veredaMal++; if (out.ejemplosMal.length < 15) out.ejemplosMal.push([Math.round(q[0]), Math.round(q[1]), r.n || r.k]); } }
        for (const q of [r.p[0], r.p[r.p.length - 1]]) { const k = Math.round(q[0]) + "," + Math.round(q[1]); if (vistos.has(k) || Math.hypot(q[0] - x, q[1] - y) > radio) continue; vistos.add(k);
          for (const c of datosNodo(q[0], q[1])) out[c.tipo === "cruce" ? "cruces" : c.tipo === "esquina" ? "esquinas" : "crucesMal"]++; } }
      return out;
    },
  };
})();
