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
  const CAPAS = [{ id: "lug", n: "Lugares de interés" }, { id: "ben", n: "⛽ Bencineras" }, { id: "tal", n: "🔧 Talleres" }, { id: "cla", n: "⭐ Casino Dreams · Plaza Muñoz Gamero" },
    { id: "err", n: "🌃 Corredor Errázuriz (noche)" }, { id: "fis", n: "🚧 Fiscalizaciones" }, { id: "srv", n: "🛞 Gomerías · 👕 Ropa · 🛒 Mercado · ⭐ Plaza" }, { id: "bar", n: "Barrios" }];
  const capaOn = Object.assign({ lug: 1, ben: 1, tal: 1, cla: 1, err: 1, fis: 1, srv: 1, bar: 1 }, JSON.parse(localStorage.getItem("austral_capas") || "{}"));
  let pest = 0, sel = 0, cursor = false;
  const CLAVE = (n) => /Hotel Casino Dreams Punta Arenas|^Plaza de Armas Benjamín Muñoz Gamero/.test(n);
  function panelLista(W, titulo, filas, pie) { // panel a la derecha con una lista seleccionable
    const x = W - 430, y = 96, h = 34 + filas.length * 26 + (pie ? 40 : 10);
    g.fillStyle = "rgba(10,12,16,.88)"; g.fillRect(x, y, 410, h); g.strokeStyle = "#ffd84a"; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 410, h);
    g.textAlign = "left"; g.font = "bold 15px Arial"; g.fillStyle = "#ffd84a"; g.fillText(titulo, x + 14, y + 20);
    filas.forEach((f, i) => { const yy = y + 46 + i * 26; if (i === sel) { g.fillStyle = "rgba(255,216,74,.18)"; g.fillRect(x + 6, yy - 15, 398, 24); }
      g.font = "14px Arial"; g.fillStyle = f.gris ? "#8a8f96" : "#fff"; g.fillText(f.t, x + 16, yy); if (f.d) { g.textAlign = "right"; g.fillStyle = f.dc || "#9fe07a"; g.fillText(f.d, x + 396, yy); g.textAlign = "left"; } });
    if (pie) { g.font = "12px Arial"; g.fillStyle = "#aab"; pie.split("\n").forEach((l, i) => g.fillText(l, x + 14, y + h - 22 + i * 15)); }
    return { x, y, w: 410, h };
  }
  // --- dibujo del mapa grande
  const tmp = [];
  function dibujar() {
    const W = innerWidth, H = innerHeight; if ($m.width !== W || $m.height !== H) { $m.width = W; $m.height = H; }
    const f = player.car || player, ang = player.car ? player.car.a : player.a;
    if (seguir) { cx = f.x; cz = f.y; }
    const k0 = Math.min(W / (BX1 - BX0), H / (BY1 - BY0)) * 0.96, k = k0 * zm;
    if (zm <= 1.001) { cx = (BX0 + BX1) / 2; cz = (BY0 + BY1) / 2; }
    const X = (x) => W / 2 + (x - cx) * k, Y = (z) => H / 2 + (z - cz) * k;
    window.__mapaT = { ox: X(BX0), oy: Y(BY0), k };
    g.fillStyle = "#0e1114"; g.fillRect(0, 0, W, H);
    if (mapaBase) { g.imageSmoothingEnabled = true; g.drawImage(mapaBase, X(BX0), Y(BY0), (BX1 - BX0) * k, (BY1 - BY0) * k); }
    g.lineCap = "round"; g.lineJoin = "round";
    const x0 = cx - W / 2 / k, x1 = cx + W / 2 / k, z0 = cz - H / 2 / k, z1 = cz + H / 2 / k;
    if (zm > 2.2) { // calles nítidas al acercarse
      gQuery(roadGrid, roadSt, x0, z0, x1, z1, tmp);
      for (const pasada of [0, 1]) for (const i of tmp) { const r = roads[i]; if (!r.d) continue; const gr = r.w >= 11;
        g.beginPath(); r.p.forEach(([x, z], j) => j ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)));
        if (!pasada) { g.strokeStyle = "#2a2d31"; g.lineWidth = Math.max(2, r.w * k) + 2; } else { g.strokeStyle = gr ? "#e6c765" : "#f1f1ee"; g.lineWidth = Math.max(1.5, r.w * k * 0.85); }
        g.stroke(); }
      if (zm > 4.5) { // nombres de calles
        g.font = "bold 11px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; const puestos = [];
        for (const i of tmp) { const r = roads[i]; if (!r.d || !r.n || r.p.length < 2) continue; const m = r.p.length >> 1, a = r.p[m - 1] || r.p[0], b = r.p[m];
          const sx = X((a[0] + b[0]) / 2), sy = Y((a[1] + b[1]) / 2); if (sx < 40 || sy < 40 || sx > W - 40 || sy > H - 40) continue;
          if (puestos.some(q => Math.abs(q[0] - sx) < 90 && Math.abs(q[1] - sy) < 16 || q[2] === r.n && Math.hypot(q[0] - sx, q[1] - sy) < 260)) continue; puestos.push([sx, sy, r.n]);
          let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2 || an < -Math.PI / 2) an += Math.PI;
          g.save(); g.translate(sx, sy); g.rotate(an); g.lineWidth = 3; g.strokeStyle = "#fff"; g.strokeText(r.n, 0, 0); g.fillStyle = "#333"; g.fillText(r.n, 0, 0); g.restore(); } }
    }
    // barrios y lugares
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `italic ${zm > 3 ? 14 : 11}px Arial`; const usados = [];
    if (capaOn.bar) for (const b of barrios) { if (zm < 3 && /Condominio|Loteo|Etapa|Poblaci|Portal|Valle .* \d/.test(b.n)) continue; const sx = X(b.x), sy = Y(b.y); if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
      const w = g.measureText(b.n).width / 2 + 4; if (usados.some(u => Math.abs(u[0] - sx) < u[2] + w && Math.abs(u[1] - sy) < 15)) continue; usados.push([sx, sy, w]);
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.55)"; g.strokeText(b.n, sx, sy); g.fillStyle = "rgba(255,255,255,.8)"; g.fillText(b.n, sx, sy); }
    for (const p of pois) { const esp = (capaOn.ben && p.c === "bencina") || (capaOn.cla && CLAVE(p.n)); if (!capaOn.lug && !esp) continue; const top = POI_TOP.has(p.c) || esp; if (!top && zm < 4) continue; const sx = X(p.x), sy = Y(p.y); if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
      g.font = `${top ? 17 : 13}px "Segoe UI Emoji",sans-serif`; g.fillText(POI_ICON[p.c] || "•", sx, sy);
      if (zm > (top ? 2.5 : 6)) { g.font = "bold 11px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(p.n, sx, sy + 15); g.fillStyle = top ? "#ffd84a" : "#fff"; g.fillText(p.n, sx, sy + 15); } }
    // capas especiales: Errázuriz, talleres, fiscalizaciones
    if (capaOn.err) { g.strokeStyle = "rgba(255,80,190,.85)"; g.lineWidth = Math.max(3, 9 * k); for (const r of roads) { if (!/Errázuriz/.test(r.n || "")) continue; g.beginPath(); r.p.forEach(([x, z], j) => j ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.stroke();
      if (zm > 2) { const m = r.p[r.p.length >> 1]; g.font = "bold 12px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText("Corredor Errázuriz", X(m[0]), Y(m[1]) - 12); g.fillStyle = "#ff8ad8"; g.fillText("Corredor Errázuriz", X(m[0]), Y(m[1]) - 12); g.strokeStyle = "rgba(255,80,190,.85)"; g.lineWidth = Math.max(3, 9 * k); } } }
    if (capaOn.tal) for (const t of window.TALLERES || []) { const sx = X(t.x), sy = Y(t.z); g.font = '17px "Segoe UI Emoji",sans-serif'; g.fillText("🔧", sx, sy); if (zm > 2.5) { g.font = "bold 11px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(t.n, sx, sy + 15); g.fillStyle = "#ff8a1a"; g.fillText(t.n, sx, sy + 15); } }
    if (capaOn.fis && window.FISCALIZA) { const C = FISCALIZA.control, pul = 0.6 + 0.4 * Math.sin(performance.now() / 180);
      g.font = '13px "Segoe UI Emoji",sans-serif'; g.globalAlpha = 0.55; for (const p of FISCALIZA.PUNTOS) g.fillText("🚧", X(p.x), Y(p.y)); g.globalAlpha = 1;
      if (C) { g.beginPath(); g.arc(X(C.x), Y(C.y), 14 + 6 * pul, 0, 7); g.fillStyle = `rgba(255,${C.estado === "fallo" ? 40 : 160},0,${0.25 * pul + 0.1})`; g.fill(); g.font = '20px "Segoe UI Emoji",sans-serif'; g.fillText("🚧", X(C.x), Y(C.y));
        g.font = "bold 11px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; const tt = "Control" + (C.nombre ? " · " + C.nombre : ""); g.strokeText(tt, X(C.x), Y(C.y) + 18); g.fillStyle = "#ffb347"; g.fillText(tt, X(C.x), Y(C.y) + 18); } }
    if (capaOn.srv && window.PUNTOS_MAPA) PUNTOS_MAPA.grande(g, X, Y, zm, W, H);
    if (window.CARAB_MAPA) CARAB_MAPA(g, X, Y, k);
    // ruta GPS y destino
    if (ruta) { g.beginPath(); ruta.pts.forEach(([x, z], i) => i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))); g.strokeStyle = "#1a0f24"; g.lineWidth = 8; g.stroke(); g.strokeStyle = "#c86bff"; g.lineWidth = 5; g.stroke(); }
    const o = objetivoActual();
    if (o) { const sx = X(o.x), sy = Y(o.z); g.fillStyle = "#c86bff"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy - 12, 8, Math.PI, 0); g.lineTo(sx, sy); g.closePath(); g.fill(); g.stroke(); }
    // destino fuera de pantalla: flecha en el borde con la distancia
    if (o) { const sx = X(o.x), sy = Y(o.z); if (sx < 30 || sy < 30 || sx > W - 30 || sy > H - 30) { const an = Math.atan2(sy - H / 2, sx - W / 2), rr = Math.min(W, H) / 2 - 50, ex = W / 2 + Math.cos(an) * rr, ey = H / 2 + Math.sin(an) * rr;
      g.save(); g.translate(ex, ey); g.rotate(an); g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -11); g.lineTo(-10, 11); g.closePath(); g.fillStyle = "#c86bff"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.restore();
      const dd = Math.hypot(o.x - f.x, o.z - f.y); g.font = "bold 12px Arial"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "#000"; const tt = dd >= 1000 ? (dd / 1000).toFixed(1) + " km" : Math.round(dd) + " m"; g.strokeText(tt, ex - Math.cos(an) * 26, ey - Math.sin(an) * 26); g.fillStyle = "#e0b0ff"; g.fillText(tt, ex - Math.cos(an) * 26, ey - Math.sin(an) * 26); } }
    // jugador
    g.save(); g.translate(X(f.x), Y(f.y)); g.rotate(ang); g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, -9); g.lineTo(-4, 0); g.lineTo(-9, 9); g.closePath();
    g.fillStyle = "#ff3b3b"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.restore();
    // cabecera
    g.textAlign = "left"; g.font = "bold 20px Arial Black, Arial"; g.fillStyle = "#ffd84a"; g.lineWidth = 4; g.strokeStyle = "#000";
    g.strokeText("PUNTA ARENAS", 20, 28); g.fillText("PUNTA ARENAS", 20, 28);
    // pestañas
    PEST.forEach((t, i) => { const x = 220 + i * 92; g.fillStyle = i === pest ? "#ffd84a" : "rgba(0,0,0,.55)"; g.fillRect(x, 10, 86, 24); g.font = "bold 13px Arial"; g.textAlign = "center"; g.fillStyle = i === pest ? "#111" : "#ddd"; g.fillText(t, x + 43, 27); });
    g.textAlign = "left";
    // cursor del mando (centro de la pantalla) y lo que hay debajo
    if (cursor && pest === 0) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, 11, 0, 7); g.moveTo(W / 2 - 20, H / 2); g.lineTo(W / 2 - 6, H / 2); g.moveTo(W / 2 + 6, H / 2); g.lineTo(W / 2 + 20, H / 2); g.moveTo(W / 2, H / 2 - 20); g.lineTo(W / 2, H / 2 - 6); g.moveTo(W / 2, H / 2 + 6); g.lineTo(W / 2, H / 2 + 20); g.stroke();
      const n = bajoCursor(); if (n) { g.font = "bold 13px Arial"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(n, W / 2 + 18, H / 2 - 16); g.fillStyle = "#ffd84a"; g.fillText(n, W / 2 + 18, H / 2 - 16); } }
    if (pest === 1) panelLista(W, "CAPAS DEL MAPA", CAPAS.map(c => ({ t: c.n, d: capaOn[c.id] ? "visible" : "oculto", dc: capaOn[c.id] ? "#9fe07a" : "#ff7a6a" })), "✕ / Enter / clic: mostrar u ocultar · ↑↓ elegir");
    if (pest === 2) { const P = window.PAD; const filas = P ? P.filasMapa() : [{ t: "Conecta un mando (USB o Bluetooth) y aprieta un botón", gris: true }];
      window.__mandoPanel = panelLista(W, P && P.nombre ? "MANDO · " + (/054c|wireless controller|dualshock/i.test(P.nombre) ? "PS4 / DualShock 4" : /dualsense/i.test(P.nombre) ? "DualSense" : /xbox|xinput/i.test(P.nombre) ? "XInput (DSX)" : P.nombre.replace(/\(.*$/, "").slice(0, 26)) : "MANDO", filas, P ? P.pieMapa() : ""); }
    g.font = "13px Arial"; g.fillStyle = "#fff"; const ay = cursor ? "Stick izq.: mover · L2/R2: zoom · L1/R1: pestañas · ✕: marcar/quitar destino · △: centrar en mí / destino · ○: volver/cerrar"
      : "Rueda: zoom · Arrastrar: mover · Clic: marcar destino (GPS) · Clic derecho: quitar destino · Espacio: centrar en mí · 1/2/3: pestañas · M: cerrar";
    g.strokeText(ay, 20, 52); g.fillText(ay, 20, 52);
    if (o && ruta) { const t = `GPS → ${o.n || "destino"} · ${(ruta.largo / 1000).toFixed(1)} km`; g.font = "bold 15px Arial"; g.fillStyle = "#e0b0ff"; g.strokeText(t, 20, 76); g.fillText(t, 20, 76); }
  }
  function bajoCursor() { const t = window.__mapaT; if (!t) return ""; const [x, z] = aMundo(innerWidth / 2, innerHeight / 2), r = 22 / t.k + 8; let n = "", bd = r;
    for (const p of pois) { const d = Math.hypot(p.x - x, p.y - z); if (d < bd) { bd = d; n = p.n; } } return n || (zm > 3 ? currentStreet(x, z) || "" : ""); }
  function marcarCentro() { const [x, z] = aMundo(innerWidth / 2, innerHeight / 2);
    if (destino && Math.hypot(destino.x - x, destino.z - z) < 30 / window.__mapaT.k + 10) { window.GPS.quitar(); flash("DESTINO QUITADO", "#c86bff"); return; }
    const n = bajoCursor(); window.GPS.ir(x, z, n || "punto marcado"); flash("GPS: " + (n || "DESTINO MARCADO").toUpperCase(), "#c86bff"); }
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
    window.GPS.ir(x, z, nombre || currentStreet(x, z) || "punto marcado"); flash("GPS: " + (nombre || "DESTINO MARCADO").toUpperCase(), "#c86bff"); });
  $m.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); window.GPS.quitar(); });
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
