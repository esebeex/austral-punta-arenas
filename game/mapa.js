// Mapa grande con zoom/arrastre y GPS con ruta por las calles (reemplaza el drawMapa simple de game.js).
// M abre/cierra · rueda = zoom · arrastrar = mover · clic = marcar destino (GPS) · clic derecho = quitar destino.
"use strict";
(() => {
  const $m = document.getElementById("mapa"), g = $m.getContext("2d");
  let zm = 1, cx = 0, cz = 0, seguir = true;           // zoom y centro (mundo)
  let destino = null, ruta = null, rutaT = 0, rutaDe = null; // GPS
  window.GPS = { get destino() { return destino; }, get ruta() { return ruta; }, ir(x, z, nombre) { destino = { x, z, n: nombre || "" }; rutaT = 0; }, quitar() { destino = null; ruta = null; }, calc: (...a) => calcRuta(...a) };

  // --- ruta más corta por el grafo de calles (Dijkstra con montículo; respeta el sentido de las calles)
  function calcRuta(x0, z0, x1, z1) {
    const a = nearestNode(x0, z0, 800), b = nearestNode(x1, z1, 800); if (a < 0 || b < 0) return null;
    const N = GN.length, dist = new Float64Array(N).fill(1e12), prev = new Int32Array(N).fill(-1), heap = [[0, a]]; dist[a] = 0;
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let s = i, c = 2 * i + 1; if (c < heap.length && heap[c][0] < heap[s][0]) s = c; if (c + 1 < heap.length && heap[c + 1][0] < heap[s][0]) s = c + 1; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return t; };
    while (heap.length) { const [d, u] = pop(); if (u === b) break; if (d > dist[u]) continue;
      for (const v of OUT[u]) { const nd = d + Math.hypot(GN[v][0] - GN[u][0], GN[v][1] - GN[u][1]); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
    if (prev[b] < 0 && a !== b) return null;
    const pts = [[x1, z1]]; for (let u = b; u >= 0; u = prev[u]) pts.push(GN[u]); pts.push([x0, z0]); pts.reverse();
    return { pts, largo: dist[b] };
  }
  window.GPS.objetivo = () => objetivoActual();
  function objetivoActual() { // destino manual o, si hay viaje en curso, su punto A/B
    if (destino) return destino;
    const o = window.objetivoViaje && window.objetivoViaje(); return o ? { x: o.x, z: o.y, n: o.tipo === "A" ? "Recoger pasajero" : "Destino del viaje", viaje: true } : null;
  }
  function actualizarRuta(dt) {
    const o = objetivoActual(), f = player.car || player;
    if (!o) { ruta = null; return; }
    if (Math.hypot(o.x - f.x, o.z - f.y) < 18 && !o.viaje) { destino = null; ruta = null; flash("LLEGASTE", "#c86bff"); return; }
    rutaT -= dt;
    // recorta lo ya recorrido: busca el tramo más cercano (entre los primeros 40) y borra todo lo anterior
    let lejos = true;
    if (ruta && ruta.pts.length > 1) { let mejor = -1, md = 1e9, mq = null;
      for (let i = 1; i < Math.min(ruta.pts.length, 40); i++) { const a = ruta.pts[i - 1], b = ruta.pts[i], q = nearestOnSeg(f.x, f.y, a[0], a[1], b[0], b[1]), d = Math.hypot(q[0] - f.x, q[1] - f.y); if (d < md) { md = d; mejor = i; mq = q; } }
      if (md < 40) { lejos = false; ruta.pts.splice(0, mejor - 1); ruta.pts[0] = [mq[0], mq[1]]; } }
    if (!ruta || rutaT <= 0 && lejos || !rutaDe || rutaDe.x !== o.x || rutaDe.z !== o.z) { ruta = calcRuta(f.x, f.y, o.x, o.z); rutaT = 3; rutaDe = { x: o.x, z: o.z }; }
    if (ruta) { if (Math.hypot(ruta.pts[0][0] - f.x, ruta.pts[0][1] - f.y) > 40) ruta.pts.unshift([f.x, f.y]); let L = Math.hypot(ruta.pts[0][0] - f.x, ruta.pts[0][1] - f.y); for (let i = 1; i < ruta.pts.length; i++) L += Math.hypot(ruta.pts[i][0] - ruta.pts[i - 1][0], ruta.pts[i][1] - ruta.pts[i - 1][1]); ruta.largo = L; }
  }

  // --- pestañas (R1/L1 en el mando, 1/2/3 en el teclado), capas y cursor del mando
  const PEST = ["MAPA", "CAPAS", "MANDO"];
  const CAPAS = [{ id: "zon", n: "🧭 Zonas (Norte · Centro · Sur)" }, { id: "lug", n: "Lugares de interés" }, { id: "ben", n: "⛽ Bencineras" }, { id: "tal", n: "🔧 Talleres" }, { id: "cla", n: "⭐ Casino Dreams · Plaza Muñoz Gamero" },
    { id: "err", n: "🌃 Corredor Errázuriz (noche)" }, { id: "fis", n: "🚧 Fiscalizaciones" }, { id: "srv", n: "🛞 Gomerías · 👕 Ropa · 🛒 Mercado · ⭐ Plaza" }, { id: "bar", n: "Barrios" }];
  const capaOn = Object.assign({ zon: 1, lug: 1, ben: 1, tal: 1, cla: 1, err: 1, fis: 1, srv: 1, bar: 1 }, JSON.parse(localStorage.getItem("austral_capas") || "{}"));
  let pest = 0, sel = 0, cursor = false;
  const CLAVE = (n) => /Hotel Casino Dreams Punta Arenas|^Plaza de Armas Benjamín Muñoz Gamero/.test(n);
  function panelLista(W, titulo, filas, pie) { // panel a la derecha con una lista seleccionable
    const x = W - 430, y = 96, h = 34 + filas.length * 26 + (pie ? 40 : 10);
    g.fillStyle = "rgba(11,17,25,.92)"; g.beginPath(); g.roundRect(x, y, 410, h, 14); g.fill(); g.strokeStyle = "rgba(226,169,59,.5)"; g.lineWidth = 1; g.stroke();
    g.textAlign = "left"; g.font = "bold 15px Arial"; g.fillStyle = "#ffd84a"; g.fillText(titulo, x + 14, y + 20);
    filas.forEach((f, i) => { const yy = y + 46 + i * 26; if (i === sel) { g.fillStyle = "rgba(255,216,74,.18)"; g.fillRect(x + 6, yy - 15, 398, 24); }
      g.font = "14px Arial"; g.fillStyle = f.gris ? "#8a8f96" : "#fff"; g.fillText(f.t, x + 16, yy); if (f.d) { g.textAlign = "right"; g.fillStyle = f.dc || "#9fe07a"; g.fillText(f.d, x + 396, yy); g.textAlign = "left"; } });
    if (pie) { g.font = "12px Arial"; g.fillStyle = "#aab"; pie.split("\n").forEach((l, i) => g.fillText(l, x + 14, y + h - 22 + i * 15)); }
    return { x, y, w: 410, h };
  }
  // --- dibujo del mapa grande (2026-12-18: estilo "atlas nocturno" con la paleta del juego y etiquetas sin encimarse)
  const PALM = { fondo0: "#13202a", fondo1: "#070b10", tierra: "#17252b", mar: "#0b2a38", ola: "rgba(127,208,216,.10)", costa: "#6fc3cc",
    edif: "rgba(74,98,108,.95)", edifX: "rgba(110,58,52,.85)", calle: "#62767f", av: "#d9a23a", crema: "#f4e9d2", coiron: "#e2a93b", rosa: "#f08a7a",
    tinta: "#0b1119", petroleo: "#123a4a", violeta: "#5b3a78", gps: "#c86bff" };
  const AREA_M = { park: "#244536", grass: "#28503a", wood: "#1f3d30", pitch: "#2e5a3e", cemetery: "#2a3d36", industrial: "#2b2f33", parking: "#262a2e",
    beach: "#6b5d43", water: "#0f3a4c", pier: "#4a3d30" };
  const LETRA = (getComputedStyle(document.documentElement).getPropertyValue("--letra") || "Bahnschrift, Arial").trim();
  const fnt = (peso, px) => `${peso} ${px}px ${LETRA}`;
  function construirBase() { // una sola vez: reemplaza el mapaBase plano de game.js (misma escala, así el editor sigue calzando)
    const S = 0.32; mapaS = S; const w = Math.ceil((BX1 - BX0) * S), h = Math.ceil((BY1 - BY0) * S);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d");
    const X = (x) => (x - BX0) * S, Y = (y) => (y - BY0) * S, poly = (p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); };
    c.fillStyle = PALM.tierra; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(244,233,210,.035)"; c.lineWidth = 1; c.beginPath(); for (let i = -h; i < w; i += 7) { c.moveTo(i, 0); c.lineTo(i + h, h); } c.stroke(); // achurado de grabado
    poly(M.sea); c.fillStyle = PALM.mar; c.fill();
    c.save(); poly(M.sea); c.clip(); c.strokeStyle = PALM.ola; c.lineWidth = 1.2; // olas grabadas
    for (let y = 0; y < h; y += 9) { c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin(x * 0.045 + y * 0.7) * 2.2); c.stroke(); } c.restore();
    poly(M.sea); c.strokeStyle = "rgba(111,195,204,.18)"; c.lineWidth = 7; c.stroke(); c.strokeStyle = PALM.costa; c.lineWidth = 1.6; c.stroke(); // costa iluminada
    for (const a of areas) { poly(a.p); c.fillStyle = AREA_M[a.k] || "#22323a"; c.fill(); }
    for (const b of blds) { poly(b.p); c.fillStyle = b.x ? PALM.edifX : PALM.edif; c.fill(); }
    c.lineCap = "round"; c.lineJoin = "round";
    for (const pas of [0, 1]) for (const r of roads) { if (!r.d) continue; const av = r.w >= 11; if (pas !== (av ? 1 : 0)) continue; poly(r.p);
      if (av) { c.strokeStyle = "rgba(0,0,0,.55)"; c.lineWidth = Math.max(2.5, r.w * S * 1.6) + 2; c.stroke(); }
      c.strokeStyle = av ? PALM.av : PALM.calle; c.lineWidth = Math.max(av ? 2 : 1, r.w * S * (av ? 1.6 : 1)); c.stroke(); }
    return cv;
  }
  { const tg0 = toggleMapa; window.toggleMapa = toggleMapa = function () { if (!mapaOn && !mapaBase) mapaBase = construirBase(); tg0(); }; }
  // importancia de cada barrio (cuántos edificios tiene alrededor): así de lejos solo se ven los grandes
  let rangoBarrio = null;
  function rangos() { if (rangoBarrio) return rangoBarrio; const t = []; rangoBarrio = new Map();
    for (const b of barrios) { t.length = 0; gQuery(bGrid, bSt, b.x - 260, b.y - 260, b.x + 260, b.y + 260, t); rangoBarrio.set(b, t.length - (/Condominio|Loteo|Etapa|Portal|Villa .* \d/.test(b.n) ? 400 : 0)); }
    return rangoBarrio; }
  // etiquetas sin encimarse: cada cosa reserva su caja y la que choca no se dibuja
  const cajas = []; const libre = (x, y, w, h) => { for (const b of cajas) if (Math.abs(b[0] - x) * 2 < b[2] + w && Math.abs(b[1] - y) * 2 < b[3] + h) return false; cajas.push([x, y, w, h]); return true; };
  function texto(t, x, y, col, peso, px, borde = PALM.tinta, esp = 0) { g.font = fnt(peso, px); g.letterSpacing = esp + "px"; g.lineWidth = 3.5; g.strokeStyle = borde; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.letterSpacing = "0px"; }
  let avisoM = null; const avisoMapa = (t) => { avisoM = { t, fin: performance.now() + 2200 }; };
  function rosa(x, y, r) { g.save(); g.translate(x, y); g.globalAlpha = 0.9;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = "rgba(11,17,25,.72)"; g.fill(); g.strokeStyle = "rgba(226,169,59,.55)"; g.lineWidth = 1.5; g.stroke();
    for (let i = 7; i >= 0; i--) { const a = i * Math.PI / 4 - Math.PI / 2, L = i % 2 ? r * 0.5 : r * 0.88, an = i % 2 ? 0.5 : 0.42, ri = r * 0.2; // puntas de la rosa
      for (const lado of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + lado * an) * ri, Math.sin(a + lado * an) * ri); g.closePath();
        g.fillStyle = i === 0 ? (lado < 0 ? PALM.rosa : "#c9655a") : i % 2 ? (lado < 0 ? "#9aaab0" : "#5d6f78") : (lado < 0 ? PALM.coiron : "#a87a25"); g.fill(); } }
    g.beginPath(); g.arc(0, 0, r * 0.1, 0, 7); g.fillStyle = PALM.crema; g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; texto("N", 0, -r - 10, PALM.crema, 700, 13); g.restore(); }
  function escala(x, y, k) { const nice = [50, 100, 200, 500, 1000, 2000, 5000]; let m = nice[0]; for (const n of nice) if (n * k <= 170) m = n; const px = m * k;
    g.fillStyle = "rgba(11,17,25,.72)"; g.beginPath(); g.roundRect(x - 10, y - 24, px + 20, 38, 10); g.fill();
    g.fillStyle = PALM.crema; g.fillRect(x, y, px, 4); g.fillStyle = PALM.coiron; g.fillRect(x, y, px / 2, 4);
    g.textAlign = "left"; g.textBaseline = "alphabetic"; texto(m >= 1000 ? m / 1000 + " km" : m + " m", x, y - 7, PALM.crema, 600, 12); }
  function pastilla(x, y, w, h, fondo, borde) { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fillStyle = fondo; g.fill(); if (borde) { g.strokeStyle = borde; g.lineWidth = 1.2; g.stroke(); } }
  let fondoC = null, chica = null, errz = null;
  const baseChica = () => { if (!chica) { chica = document.createElement("canvas"); chica.width = mapaBase.width >> 1; chica.height = mapaBase.height >> 1; const c = chica.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(mapaBase, 0, 0, chica.width, chica.height); } return chica; };
  const errazuriz = () => errz || (errz = roads.filter(r => /Errázuriz/.test(r.n || "")));
  const tmp = [];
  function dibujar() {
    const W = innerWidth, H = innerHeight; if ($m.width !== W || $m.height !== H) { $m.width = W; $m.height = H; }
    const f = player.car || player, ang = player.car ? player.car.a : player.a, ahora = performance.now();
    if (seguir) { cx = f.x; cz = f.y; }
    const k0 = Math.min(W / (BX1 - BX0), (H - 120) / (BY1 - BY0)) * 0.98, k = k0 * zm;
    if (zm <= 1.001) { cx = (BX0 + BX1) / 2; cz = (BY0 + BY1) / 2 - 8 / k; }
    const X = (x) => W / 2 + (x - cx) * k, Y = (z) => H / 2 + (z - cz) * k;
    window.__mapaT = { ox: X(BX0), oy: Y(BY0), k };
    // fondo: degradado nocturno, retícula de navegante y viñeta
    if (!fondoC || fondoC.width !== W || fondoC.height !== H) { fondoC = document.createElement("canvas"); fondoC.width = W; fondoC.height = H; const c = fondoC.getContext("2d");
      const fg = c.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * 0.75); fg.addColorStop(0, PALM.fondo0); fg.addColorStop(1, PALM.fondo1); c.fillStyle = fg; c.fillRect(0, 0, W, H); }
    g.drawImage(fondoC, 0, 0);
    g.strokeStyle = "rgba(244,233,210,.04)"; g.lineWidth = 1; g.beginPath(); for (let x = (W / 2 - cx * k) % 80; x < W; x += 80) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = (H / 2 - cz * k) % 80; y < H; y += 80) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    if (mapaBase) { const bx = X(BX0), by = Y(BY0), bw = (BX1 - BX0) * k, bh = (BY1 - BY0) * k;
      g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 40; g.fillStyle = PALM.tierra; g.fillRect(bx, by, bw, bh); g.restore();
      g.imageSmoothingEnabled = true; g.drawImage(bw < mapaBase.width * 0.55 ? baseChica() : mapaBase, bx, by, bw, bh); g.strokeStyle = "rgba(226,169,59,.35)"; g.lineWidth = 1.5; g.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1); }
    g.lineCap = "round"; g.lineJoin = "round"; cajas.length = 0;
    if (capaOn.zon && window.ZONAS) ZONAS.dibujarMapa(g, X, Y, k, zm); // zonas grandes: tinte y bordes (zonas.js)
    const x0 = cx - W / 2 / k, x1 = cx + W / 2 / k, z0 = cz - H / 2 / k, z1 = cz + H / 2 / k;
    if (zm > 2.2) { // calles nítidas al acercarse
      gQuery(roadGrid, roadSt, x0, z0, x1, z1, tmp);
      for (const pasada of [0, 1]) for (const i of tmp) { const r = roads[i]; if (!r.d) continue; const gr = r.w >= 11;
        g.beginPath(); r.p.forEach(([x, z], j) => j ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)));
        if (!pasada) { g.strokeStyle = PALM.tinta; g.lineWidth = Math.max(2, r.w * k) + 2; } else { g.strokeStyle = gr ? PALM.av : "#7b8d95"; g.lineWidth = Math.max(1.5, r.w * k * 0.85); }
        g.stroke(); }
    }
    // capas especiales que van bajo los íconos
    if (capaOn.err) { g.save(); g.shadowColor = "#ff4fb0"; g.shadowBlur = 10; g.strokeStyle = "rgba(255,80,190,.9)"; g.lineWidth = Math.max(3, 9 * k);
      for (const r of errazuriz()) { g.beginPath(); r.p.forEach(([x, z], j) => j ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.stroke(); } g.restore(); }
    if (ruta) { g.beginPath(); ruta.pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.strokeStyle = "rgba(26,15,36,.9)"; g.lineWidth = 9; g.stroke();
      g.save(); g.shadowColor = PALM.gps; g.shadowBlur = 12; g.strokeStyle = PALM.gps; g.lineWidth = 5; g.setLineDash([14, 8]); g.lineDashOffset = -ahora / 40; g.stroke(); g.restore(); }
    if (window.CARAB_MAPA) CARAB_MAPA(g, X, Y, k);
    // jugador y destino reservan su lugar primero (nunca los tapa una etiqueta)
    const px = X(f.x), py = Y(f.y), o = objetivoActual(); cajas.push([px, py, 34, 34]); if (o) cajas.push([X(o.x), Y(o.z) - 10, 30, 34]);
    { const R0 = (x, y, w, h) => cajas.push([x + w / 2, y + h / 2, w, h]); // zonas de la interfaz: ahí no va ninguna etiqueta
      R0(0, 0, 540, o && ruta ? 112 : 70); R0(W - 140, 70, 140, 120); R0(0, H - 104, 190, 104); R0(W / 2 - 400, H - 46, 800, 46);
      if (pest === 0) { const nc = window.PUNTOS_MAPA ? Object.keys(PUNTOS_MAPA.CAT).length - 1 : 0, lh = 30 + Math.ceil(nc / 2) * 20; R0(W - 350, H - lh - 50, 350, lh + 50); } else R0(W - 440, 90, 440, H - 140); }
    g.textAlign = "center"; g.textBaseline = "middle";
    // íconos: primero los importantes; los que chocan con otro no se dibujan (al acercarse aparecen)
    const P = window.PUNTOS_MAPA, ic = [];
    if (P) for (const p of P.todos()) { if (p.cat === "control" && !capaOn.fis) continue; if (p.cat === "taller" || p.cat === "gomeria" ? !capaOn.tal : p.cat === "bencina" ? !capaOn.ben : p.cat === "control" ? false : !capaOn.srv) continue;
      if (zm < 1.6 && (p.cat === "ropa" || p.cat === "mural")) continue; ic.push({ p, t: P.CAT[p.cat].t, x: X(p.x), y: Y(p.y) }); }
    if (capaOn.lug || capaOn.cla) for (const p of pois) { const top = POI_TOP.has(p.c) || CLAVE(p.n); if (!capaOn.lug && !CLAVE(p.n)) continue; if (!top && zm < 4) continue; if (p.c === "bencina") continue;
      ic.push({ poi: p, t: top ? 5 : 2, x: X(p.x), y: Y(p.y) }); }
    ic.sort((a, b) => b.t - a.t);
    const esc = zm > 3 ? 1.35 : 1.05, puestos = [];
    for (const q of ic) { if (q.x < -20 || q.y < -20 || q.x > W + 20 || q.y > H + 20) continue; if (!libre(q.x, q.y, 22 * esc, 22 * esc)) continue; puestos.push(q);
      if (q.p) P.icono(g, q.p, q.x, q.y, esc);
      else { g.beginPath(); g.arc(q.x, q.y, 9 * esc, 0, 7); g.fillStyle = "rgba(11,17,25,.85)"; g.fill(); g.strokeStyle = q.t >= 5 ? PALM.coiron : "#7b8d95"; g.lineWidth = 1.5; g.stroke();
        g.font = `${Math.round(11 * esc)}px "Segoe UI Emoji",sans-serif`; g.fillText(POI_ICON[q.poi.c] || "•", q.x, q.y + 1); } }
    if (capaOn.fis && window.FISCALIZA && FISCALIZA.control) { const C = FISCALIZA.control, pul = 0.6 + 0.4 * Math.sin(ahora / 180); g.beginPath(); g.arc(X(C.x), Y(C.y), 14 + 6 * pul, 0, 7); g.fillStyle = `rgba(255,${C.estado === "fallo" ? 40 : 160},0,${0.25 * pul + 0.1})`; g.fill(); }
    // nombres: barrios grandes (más mientras más zoom), después los de los íconos
    if (capaOn.zon && window.ZONAS && zm < 3.2) for (const id in ZONAS.DEF) { const d = ZONAS.DEF[id], [ex, ey] = ZONAS.etiqueta[id], sx = X(ex), sy = Y(ey), px = Math.round(30 - zm * 4);
      cajas.push([sx, sy, d.n.length * px * 0.62, px + 6]); texto(d.n.toUpperCase(), sx, sy, d.col, 800, px, PALM.tinta, 4); } // siempre visibles: reservan su lugar
    if (capaOn.bar) { const R = rangos(), lista = barrios.filter(b => { const sx = X(b.x), sy = Y(b.y); return sx > 0 && sy > 0 && sx < W && sy < H; }).sort((a, b) => R.get(b) - R.get(a));
      const maxN = Math.round(9 * zm * zm), px2 = zm > 3 ? 13 : 11;
      g.font = fnt(600, px2); g.letterSpacing = "1.5px"; let n = 0;
      for (const b of lista) { if (n >= maxN) break; const t = b.n.toUpperCase(), w = g.measureText(t).width + 6, sx = X(b.x), sy = Y(b.y); if (!libre(sx, sy, w, px2 + 6)) continue; n++;
        texto(t, sx, sy, "rgba(244,233,210,.78)", 600, px2, "rgba(11,17,25,.8)", 1.5); g.font = fnt(600, px2); g.letterSpacing = "1.5px"; } g.letterSpacing = "0px"; }
    if (zm > 2.4) for (const q of puestos) { const nom = q.p ? q.p.n : q.poi.n, col = q.p ? P.CAT[q.p.cat].col : q.t >= 5 ? PALM.coiron : PALM.crema; g.font = fnt(600, 11);
      const w = g.measureText(nom).width + 6, ty = q.y + 17 * esc; if (libre(q.x, ty, w, 14)) texto(nom, q.x, ty, col, 600, 11); }
    if (capaOn.err && zm > 2) for (const r of errazuriz()) { const m = r.p[r.p.length >> 1], sx = X(m[0]), sy = Y(m[1]) - 14; if (libre(sx, sy, 120, 14)) texto("Corredor Errázuriz", sx, sy, "#ff8ad8", 700, 12); }
    if (zm > 4.5) { g.font = fnt(600, 11); for (const i of tmp) { const r = roads[i]; if (!r.d || !r.n || r.p.length < 2) continue; const m = r.p.length >> 1, a = r.p[m - 1] || r.p[0], b = r.p[m];
        const sx = X((a[0] + b[0]) / 2), sy = Y((a[1] + b[1]) / 2); if (sx < 40 || sy < 90 || sx > W - 40 || sy > H - 60) continue;
        const w = g.measureText(r.n).width; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2 || an < -Math.PI / 2) an += Math.PI;
        const hor = Math.abs(Math.cos(an)); if (!libre(sx, sy, w * hor + 14 * (1 - hor) + 4, w * (1 - hor) + 14 * hor + 4)) continue;
        g.save(); g.translate(sx, sy); g.rotate(an); texto(r.n, 0, 0, "#d8e2e6", 600, 11, PALM.tinta); g.restore(); } }
    // destino: alfiler violeta que late
    if (o) { const sx = X(o.x), sy = Y(o.z), pul = (ahora / 900) % 1;
      g.beginPath(); g.arc(sx, sy, 6 + pul * 18, 0, 7); g.strokeStyle = `rgba(200,107,255,${1 - pul})`; g.lineWidth = 2; g.stroke();
      g.fillStyle = PALM.gps; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy - 14, 9, Math.PI * 0.8, Math.PI * 0.2); g.lineTo(sx, sy); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(sx, sy - 14, 3.2, 0, 7); g.fillStyle = "#fff"; g.fill();
      if (sx < 30 || sy < 90 || sx > W - 30 || sy > H - 60) { const an = Math.atan2(sy - H / 2, sx - W / 2), rr = Math.min(W, H) / 2 - 70, ex = W / 2 + Math.cos(an) * rr, ey = H / 2 + Math.sin(an) * rr;
        g.save(); g.translate(ex, ey); g.rotate(an); g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -11); g.lineTo(-10, 11); g.closePath(); g.fillStyle = PALM.gps; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.restore();
        const dd = Math.hypot(o.x - f.x, o.z - f.y); texto(dd >= 1000 ? (dd / 1000).toFixed(1) + " km" : Math.round(dd) + " m", ex - Math.cos(an) * 28, ey - Math.sin(an) * 28, "#e0b0ff", 700, 13); } }
    // jugador: flecha coral con halo
    { const pul = (ahora / 1200) % 1; g.beginPath(); g.arc(px, py, 8 + pul * 22, 0, 7); g.strokeStyle = `rgba(240,138,122,${0.8 - pul * 0.8})`; g.lineWidth = 2; g.stroke();
      g.save(); g.translate(px, py); g.rotate(ang); g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 6; g.beginPath(); g.moveTo(15, 0); g.lineTo(-9, -10); g.lineTo(-4, 0); g.lineTo(-9, 10); g.closePath();
      g.fillStyle = PALM.rosa; g.fill(); g.shadowBlur = 0; g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.restore(); }
    // cabecera: franja con degradado, título y pestañas como píldoras
    const cab = g.createLinearGradient(0, 0, 0, 96); cab.addColorStop(0, "rgba(7,11,16,.95)"); cab.addColorStop(1, "rgba(7,11,16,0)"); g.fillStyle = cab; g.fillRect(0, 0, W, 96);
    g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = fnt(700, 26); g.letterSpacing = "4px";
    const tg = g.createLinearGradient(24, 0, 260, 0); tg.addColorStop(0, PALM.coiron); tg.addColorStop(1, PALM.rosa); g.fillStyle = tg; g.fillText("PUNTA ARENAS", 24, 40); g.letterSpacing = "0px";
    g.font = fnt(500, 12); g.letterSpacing = "3px"; g.fillStyle = "rgba(244,233,210,.6)"; g.fillText("MAGALLANES · 53°10′ S · 70°54′ O", 26, 60); g.letterSpacing = "0px";
    PEST.forEach((t, i) => { const x = 300 + i * 104, on = i === pest; pastilla(x, 18, 94, 30, on ? PALM.coiron : "rgba(244,233,210,.08)", on ? null : "rgba(244,233,210,.2)");
      g.textAlign = "center"; g.font = fnt(700, 13); g.letterSpacing = "2px"; g.fillStyle = on ? PALM.tinta : PALM.crema; g.fillText(t, x + 47, 38); g.letterSpacing = "0px"; });
    if (o && ruta) { const t = `GPS  →  ${o.n || "destino"}  ·  ${(ruta.largo / 1000).toFixed(1)} km`; g.font = fnt(700, 14); const w = g.measureText(t).width + 34; pastilla(24, 72, w, 30, "rgba(91,58,120,.85)", PALM.gps);
      g.textAlign = "left"; g.fillStyle = "#f0dcff"; g.fillText(t, 41, 92); }
    // rosa de los vientos, escala y leyenda (solo en la pestaña MAPA)
    if (pest === 0) { rosa(W - 70, 128, 38); escala(30, H - 66, k);
      const cats = P ? Object.entries(P.CAT).filter(([c]) => c !== "objetivo") : [], col2 = Math.ceil(cats.length / 2), lw = 330, lh = 30 + col2 * 20, lx = W - lw - 20, ly = H - lh - 50;
      g.fillStyle = "rgba(11,17,25,.72)"; g.beginPath(); g.roundRect(lx, ly, lw, lh, 12); g.fill(); g.strokeStyle = "rgba(226,169,59,.3)"; g.lineWidth = 1; g.stroke();
      g.textAlign = "left"; texto("LEYENDA", lx + 14, ly + 18, PALM.coiron, 700, 11, "rgba(0,0,0,0)", 2);
      cats.forEach(([c, d], i) => { const cx2 = lx + 22 + (i >= col2 ? lw / 2 : 0), cy2 = ly + 38 + (i % col2) * 20; P.icono(g, { cat: c }, cx2, cy2, 0.8); g.textAlign = "left"; texto(d.n, cx2 + 14, cy2 + 1, PALM.crema, 500, 12, "rgba(0,0,0,0)"); }); }
    // cursor del mando
    if (cursor && pest === 0) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, 11, 0, 7); g.moveTo(W / 2 - 20, H / 2); g.lineTo(W / 2 - 6, H / 2); g.moveTo(W / 2 + 6, H / 2); g.lineTo(W / 2 + 20, H / 2); g.moveTo(W / 2, H / 2 - 20); g.lineTo(W / 2, H / 2 - 6); g.moveTo(W / 2, H / 2 + 6); g.lineTo(W / 2, H / 2 + 20); g.stroke();
      const n = bajoCursor(); if (n) { g.textAlign = "left"; texto(n, W / 2 + 18, H / 2 - 16, PALM.coiron, 700, 13); } }
    if (pest === 1) panelLista(W, "CAPAS DEL MAPA", CAPAS.map(c => ({ t: c.n, d: capaOn[c.id] ? "visible" : "oculto", dc: capaOn[c.id] ? "#9fe07a" : "#ff7a6a" })), "✕ / Enter / clic: mostrar u ocultar · ↑↓ elegir");
    if (pest === 2) { const PD = window.PAD; const filas = PD ? PD.filasMapa() : [{ t: "Conecta un mando (USB o Bluetooth) y aprieta un botón", gris: true }];
      window.__mandoPanel = panelLista(W, PD && PD.nombre ? "MANDO · " + (/054c|wireless controller|dualshock/i.test(PD.nombre) ? "PS4 / DualShock 4" : /dualsense/i.test(PD.nombre) ? "DualSense" : /xbox|xinput/i.test(PD.nombre) ? "XInput (DSX)" : PD.nombre.replace(/\(.*$/, "").slice(0, 26)) : "MANDO", filas, PD ? PD.pieMapa() : ""); }
    // ayuda abajo, chica y discreta
    const ay = cursor ? "Stick: mover · L2/R2: zoom · L1/R1: pestañas · ✕: destino · △: centrar · ○: cerrar"
      : "Rueda: zoom · Arrastrar: mover · Clic: destino · Clic der.: quitar · Espacio: centrar en mí · 1/2/3: pestañas · M: cerrar";
    g.font = fnt(500, 12); const aw = g.measureText(ay).width + 36; pastilla(W / 2 - aw / 2, H - 38, aw, 26, "rgba(11,17,25,.75)", "rgba(244,233,210,.12)");
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(244,233,210,.75)"; g.fillText(ay, W / 2, H - 25);
    if (avisoM && ahora < avisoM.fin) { const a = Math.min(1, (avisoM.fin - ahora) / 300); g.globalAlpha = a; g.font = fnt(700, 16); const w = g.measureText(avisoM.t).width + 40;
      pastilla(W / 2 - w / 2, 110, w, 36, "rgba(91,58,120,.92)", PALM.gps); g.fillStyle = "#fff"; g.fillText(avisoM.t, W / 2, 129); g.globalAlpha = 1; }
    g.textBaseline = "alphabetic";
  }
  function bajoCursor() { const t = window.__mapaT; if (!t) return ""; const [x, z] = aMundo(innerWidth / 2, innerHeight / 2), r = 22 / t.k + 8; let n = "", bd = r;
    for (const p of pois) { const d = Math.hypot(p.x - x, p.y - z); if (d < bd) { bd = d; n = p.n; } } return n || (zm > 3 ? currentStreet(x, z) || "" : ""); }
  function marcarCentro() { const [x, z] = aMundo(innerWidth / 2, innerHeight / 2);
    if (destino && Math.hypot(destino.x - x, destino.z - z) < 30 / window.__mapaT.k + 10) { window.GPS.quitar(); avisoMapa("Destino quitado"); return; }
    const n = bajoCursor(); window.GPS.ir(x, z, n || "punto marcado"); avisoMapa("GPS: " + (n || "destino marcado")); }
  function elegirFila() { if (pest === 1) { const c = CAPAS[sel]; if (!c) return; capaOn[c.id] = capaOn[c.id] ? 0 : 1; localStorage.setItem("austral_capas", JSON.stringify(capaOn)); } else if (pest === 2 && window.PAD) PAD.elegirFila(sel); }
  const nFilas = () => pest === 1 ? CAPAS.length : pest === 2 && window.PAD ? PAD.filasMapa().length : 0;
  // API para el mando (mando.js)
  window.MAPA = {
    get abierto() { return mapaOn; }, get pest() { return pest; }, set cursor(v) { cursor = v; },
    mover(dx, dy) { if (pest !== 0) return; const t = window.__mapaT; if (!t) return; if (zm <= 1.001) zm = 1.15; seguir = false; cx += dx / t.k; cz += dy / t.k; },
    zoom(f) { if (pest !== 0) return; zm = Math.max(1, Math.min(14, zm * f)); },
    pestana(d) { pest = (pest + d + PEST.length) % PEST.length; sel = 0; },
    fila(d) { const n = nFilas(); if (n) sel = (sel + d + n) % n; },
    aceptar() { if (pest === 0) marcarCentro(); else elegirFila(); },
    centrar() { if (pest !== 0) return; const o = objetivoActual(), f = player.car || player; if (zm < 3) zm = 5;
      if (seguir && o) { seguir = false; cx = o.x; cz = o.z; } else seguir = true; },
    atras() { if (pest !== 0) { pest = 0; sel = 0; return; } toggleMapa(); },
  };
  drawMapa = dibujar; // reemplaza la función de game.js (la llama el bucle cuando el mapa está abierto)

  // --- controles del mapa
  let arr = null, movido = false;
  const aMundo = (px, py) => { const t = window.__mapaT; return [BX0 + (px - t.ox) / t.k, BY0 + (py - t.oy) / t.k]; };
  $m.addEventListener("wheel", e => { e.preventDefault(); const [wx, wz] = aMundo(e.clientX, e.clientY), z2 = Math.max(1, Math.min(14, zm * (e.deltaY < 0 ? 1.25 : 0.8)));
    if (z2 === zm) return; seguir = false; const r = zm / z2; cx = wx + (cx - wx) * r; cz = wz + (cz - wz) * r; zm = z2; }, { passive: false });
  $m.addEventListener("mousedown", e => { if (e.button === 0) { arr = [e.clientX, e.clientY]; movido = false; } });
  addEventListener("mousemove", e => { if (!arr || !mapaOn) return; const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; if (!movido && Math.hypot(dx, dy) < 6) return; movido = true; seguir = false;
    const k = window.__mapaT.k; cx -= dx / k; cz -= dy / k; arr = [e.clientX, e.clientY]; });
  addEventListener("mouseup", e => { if (!arr) return; arr = null; if (movido || !mapaOn || e.button !== 0) return;
    if (pest) { const px = window.__mandoPanel, x0 = innerWidth - 430, i = Math.floor((e.clientY - 96 - 31) / 26); if (e.clientX > x0 && i >= 0 && i < nFilas()) { sel = i; elegirFila(); } return; }
    const [x, z] = aMundo(e.clientX, e.clientY); let nombre = ""; let bd = 60 / window.__mapaT.k * 0.3 + 25;
    for (const p of pois) { const d = Math.hypot(p.x - x, p.y - z); if (d < bd) { bd = d; nombre = p.n; } }
    window.GPS.ir(x, z, nombre || currentStreet(x, z) || "punto marcado"); avisoMapa("GPS: " + (nombre || "destino marcado")); });
  $m.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); if (window.GPS.destino) avisoMapa("Destino quitado"); window.GPS.quitar(); });
  addEventListener("keydown", e => { if (!mapaOn) return; if (e.code === "Space") { seguir = true; if (zm < 3) zm = 5; e.stopImmediatePropagation(); e.preventDefault(); }
    if (/^Digit[123]$/.test(e.code)) { pest = +e.code[5] - 1; sel = 0; }
    if (pest && (e.code === "ArrowUp" || e.code === "ArrowDown")) { MAPA.fila(e.code === "ArrowUp" ? -1 : 1); e.stopImmediatePropagation(); e.preventDefault(); }
    if (pest && e.code === "Enter") { elegirFila(); e.stopImmediatePropagation(); e.preventDefault(); }
    if (e.code === "NumpadAdd" || e.code === "Equal") zm = Math.min(14, zm * 1.3); if (e.code === "NumpadSubtract" || e.code === "Minus") zm = Math.max(1, zm / 1.3); }, true);

  // --- minimapa: ruta y destino; HUD: distancia
  if (window.VIDA) {
    const u = VIDA.update, mi = VIDA.mini, h = VIDA.hud;
    VIDA.update = (dt) => { u(dt); actualizarRuta(dt); };
    VIDA.mini = (px, py) => { const S = 0.14, R = 110;
      if (ruta) { mctx.save(); mctx.beginPath(); mctx.arc(R, R, R - 3, 0, Math.PI * 2); mctx.clip(); mctx.beginPath(); mctx.moveTo(R, R); ruta.pts.forEach(([x, z], i) => { const sx = (x - px) * S + R, sy = (z - py) * S + R; mctx.lineTo(sx, sy); }); mctx.strokeStyle = "#c86bff"; mctx.lineWidth = 4; mctx.lineCap = "round"; mctx.lineJoin = "round"; mctx.stroke(); mctx.restore(); }
      mi(px, py);
      if (destino) { let x = (destino.x - px) * S, y = (destino.z - py) * S; const d = Math.hypot(x, y); if (d > R - 8) return;
        mctx.fillStyle = "#c86bff"; mctx.strokeStyle = "#fff"; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(R + x, R + y, 6, 0, 7); mctx.fill(); mctx.stroke(); } };
    VIDA.hud = () => h() + (ruta && objetivoActual() ? `<span style="color:#e0b0ff">GPS: ${ruta.largo >= 1000 ? (ruta.largo / 1000).toFixed(1) + " km" : Math.round(ruta.largo / 10) * 10 + " m"}</span><br>` : "");
  }
})();
