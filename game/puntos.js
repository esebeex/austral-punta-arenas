// Puntos clave en el minimapa y en el mapa grande (mismo registro): talleres, gomerías, bencineras, tiendas de ropa,
// Casino/Hotel Dreams, Plaza Muñoz Gamero, Mercado Municipal, fiscalizaciones y el objetivo activo (GPS / celular).
// Dentro del círculo: íconos con forma y color por categoría. Fuera del radio: flecha en el borde para la misión y los
// puntos importantes cercanos. Las tiendas de ropa venden parka y gorro (cambiar la ropa ayuda si te andan buscando).
"use strict";
(() => {
  const CAT = { // forma: c círculo · q cuadrado · r rombo · e estrella
    objetivo: { col: "#c86bff", g: "", f: "e", t: 9 },
    control: { col: "#ffb347", g: "🚧", f: "r", t: 8, n: "Fiscalización" },
    casino: { col: "#c86bff", g: "🎰", f: "e", t: 8, n: "Casino Dreams" },
    plaza: { col: "#ffd84a", g: "⭐", f: "e", t: 8, n: "Plaza Muñoz Gamero" },
    mercado: { col: "#e0a060", g: "🛒", f: "c", t: 7, n: "Mercado Municipal" },
    taller: { col: "#ff8a1a", g: "🔧", f: "q", t: 7, n: "Taller" },
    gomeria: { col: "#ffe14a", g: "🛞", f: "q", t: 7, n: "Gomería" },
    bencina: { col: "#3ad16a", g: "⛽", f: "c", t: 6, n: "Bencinera" },
    noche: { col: "#ff2f8e", g: "🍸", f: "r", t: 7, n: "Local nocturno" },
    mural: { col: "#e2a93b", g: "🎨", f: "q", t: 6, n: "Mural" },
    ropa: { col: "#ff6ab0", g: "👕", f: "c", t: 6, n: "Tienda de ropa" },
  };
  const IMPORTANTE = new Set(["control", "casino", "plaza", "mercado"]);
  let fijos = [], fijosT = 0;
  const PO = (re) => pois.find(p => re.test(p.n));
  function armarFijos() {
    const L = [];
    for (const t of window.TALLERES || []) L.push({ cat: t.gomeria ? "gomeria" : "taller", x: t.x, y: t.z, n: t.n });
    for (const e of window.BENCINERAS || []) { const p = e.p || e; if (p && p.x != null) L.push({ cat: "bencina", x: p.x, y: p.y, n: e.nombre || "Bencinera" }); }
    for (const p of pois) if ((p.c === "tienda" && !/Mercado/i.test(p.n)) || p.c === "mall") L.push({ cat: "ropa", x: p.x, y: p.y, n: p.n });
    const dr = (window.MARCADORES || []).find(m => /CASINO/i.test(m.txt || "")) || PO(/Casino Dreams/); if (dr) L.push({ cat: "casino", x: dr.x, y: dr.z ?? dr.y, n: "Casino y Hotel Dreams" });
    for (const q of (window.NOCHE && NOCHE.lista) || []) L.push({ cat: "noche", x: q.x, y: q.y, n: q.n + " (22:00 a 05:00)" });
    for (const q of (window.ARTE && ARTE.murales) || []) L.push({ cat: "mural", x: q.x, y: q.y, n: ARTE.vistos.has(q.id) ? "Mural: " + q.n : "Mural sin descubrir" });
    L.push({ cat: "plaza", x: 0, y: 0, n: "Plaza Muñoz Gamero" });
    const me = window.__mercado ? { x: __mercado.x ?? __mercado.cx, y: __mercado.z ?? __mercado.cz } : null, mp = PO(/Mercado Municipal/);
    if (me && me.x != null) L.push({ cat: "mercado", x: me.x, y: me.y, n: "Mercado Municipal" }); else if (mp) L.push({ cat: "mercado", x: mp.x, y: mp.y, n: "Mercado Municipal" });
    return L;
  }
  function todos() {
    const t = performance.now(); if (t - fijosT > 3000) { fijosT = t; fijos = armarFijos(); }
    const L = fijos.slice(); const C = window.FISCALIZA && FISCALIZA.control; if (C) L.push({ cat: "control", x: C.x, y: C.y, n: "Control" + (C.nombre ? " · " + C.nombre : "") });
    return L;
  }
  function objetivoMini() { // mismo color que la luz en la calle: viaje amarillo, trabajo azul, destino propio morado
    const o = typeof objetivo === "function" ? objetivo() : null;
    if (o) return { x: o.x, y: o.y, col: o.tipo === "A" ? "#4ab0ff" : "#ffd84a" };
    const g = window.GPS && GPS.objetivo && GPS.objetivo(); if (g) return { x: g.x, y: g.z ?? g.y, col: window.POLOLOS && POLOLOS.trabajo ? "#4ab0ff" : "#c86bff" };
    return null;
  }
  function forma(c, f, x, y, r, col) {
    c.beginPath();
    if (f === "q") c.rect(x - r, y - r, 2 * r, 2 * r);
    else if (f === "r") { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.25, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r * 1.25, y); c.closePath(); }
    else if (f === "e") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.55 : r * 1.35; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
    else c.arc(x, y, r, 0, 7);
    c.fillStyle = col; c.fill(); c.lineWidth = 1.6; c.strokeStyle = "#111"; c.stroke();
  }
  function icono(c, p, x, y, esc = 1) { const K = CAT[p.cat]; const r = K.t * esc; forma(c, K.f, x, y, r, K.col);
    if (K.g) { c.font = `${Math.round(r * 1.25)}px "Segoe UI Emoji",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(K.g, x, y + 0.5); } }
  function flecha(c, R, ang, col, txt) { const ex = R + Math.cos(ang) * (R - 9), ey = R + Math.sin(ang) * (R - 9);
    c.save(); c.translate(ex, ey); c.rotate(ang); c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -6.5); c.lineTo(-2, 0); c.lineTo(-5, 6.5); c.closePath();
    c.fillStyle = col; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "#fff"; c.stroke(); c.restore();
    if (txt) { c.font = "bold 9px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; const tx = R + Math.cos(ang) * (R - 24), ty = R + Math.sin(ang) * (R - 24);
      c.lineWidth = 3; c.strokeStyle = "#000"; c.strokeText(txt, tx, ty); c.fillStyle = "#fff"; c.fillText(txt, tx, ty); } }
  const dist = (d) => d >= 1000 ? (d / 1000).toFixed(1) + " km" : Math.round(d / 10) * 10 + " m";
  // --- minimapa (norte arriba, centrado en el jugador o su auto: misma escala que drawMini)
  if (window.VIDA) { const mi0 = VIDA.mini;
    VIDA.mini = (px, py) => { mi0(px, py); const S = 0.14, R = 110, c = mctx;
      c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.clip();
      const L = todos().map(p => ({ p, x: (p.x - px) * S, y: (p.y - py) * S })).sort((a, b) => CAT[b.p.cat].t - CAT[a.p.cat].t).reverse(); // los importantes encima
      for (const q of L) { const d = Math.hypot(q.x, q.y); if (d < R - 8) icono(c, q.p, R + q.x, R + q.y, IMPORTANTE.has(q.p.cat) ? 1.05 : 0.9); }
      // flechas en el borde: puntos importantes cercanos fuera del radio
      for (const q of L) { const d = Math.hypot(q.x, q.y); if (d >= R - 8 && IMPORTANTE.has(q.p.cat) && d < R * 1.9) flecha(c, R, Math.atan2(q.y, q.x), CAT[q.p.cat].col, ""); }
      const o = objetivoMini();
      if (o) { const x = (o.x - px) * S, y = (o.y - py) * S, d = Math.hypot(x, y);
        if (d < R - 10) icono(c, { cat: "objetivo" }, R + x, R + y, 1), forma(c, "e", R + x, R + y, 8, o.col);
        else flecha(c, R, Math.atan2(y, x), o.col, dist(d / S)); }
      // el jugador siempre encima de los íconos
      const pa = player.car ? player.car.a : player.a; c.translate(R, R); c.rotate(pa); c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -5); c.lineTo(-2, 0); c.lineTo(-5, 5); c.closePath();
      c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#000"; c.lineWidth = 1; c.stroke(); c.restore(); }; }
  // --- mapa grande: mismos íconos (lo llama mapa.js en su capa "servicios")
  window.PUNTOS_MAPA = { CAT, todos, icono,
    grande(g, X, Y, zm, W, H) { for (const p of todos()) { if (p.cat === "control" || p.cat === "taller") continue; // esos dos ya tienen su capa
      const sx = X(p.x), sy = Y(p.y); if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue; icono(g, p, sx, sy, zm > 3 ? 1.4 : 1.1);
      if (zm > 2.5) { g.font = "bold 11px Arial"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText(p.n, sx, sy + 17); g.fillStyle = CAT[p.cat].col; g.fillText(p.n, sx, sy + 17); } } } };

  // --- tiendas de ropa: parka y gorro (a pie, E / ✕)
  const $av = document.createElement("div"), $m = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $m.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:7;display:none;width:330px;background:#0d0f12ee;border-top:5px solid #ff6ab0;border-radius:4px;font:bold 14px Arial;color:#fff";
  document.body.append($av, $m);
  const ITEMS = [{ n: "Parka nueva (otro color)", p: 19990, q: "parka" }, { n: "Gorro de lana", p: 5990, q: "gorro" }];
  let cerca = null, sel = 0; const abierto = () => $m.style.display === "block", G = (a, b) => window.GLIFO ? GLIFO(a, b) : `[${b}]`;
  function pintar() { $m.innerHTML = `<div style="padding:10px 14px;color:#ff6ab0">👕 ${cerca ? cerca.n : "Tienda de ropa"}</div>` + ITEMS.map((it, i) =>
      `<div style="display:flex;justify-content:space-between;padding:8px 14px;background:${i === sel ? "#f2f2f2" : "transparent"};color:${i === sel ? "#111" : "#fff"}"><span>${it.n}</span><span style="color:${dinero >= it.p ? "#3a9a3a" : "#e04a3a"}">${fmt(it.p)}</span></div>`).join("") +
      `<div style="padding:8px 14px 12px;color:#aaa;font:12px Arial;display:flex;gap:12px;align-items:center"><span>${G("cruceta", "↑↓")}elegir</span><span>${G("x", "Enter")}comprar</span><span>${G("o", "Esc")}salir</span></div>`; }
  const cerrar = () => { $m.style.display = "none"; window.MENU_ABIERTO = false; };
  addEventListener("keydown", e => {
    if (abierto()) { e.stopImmediatePropagation(); e.preventDefault();
      if (e.code === "ArrowUp" || e.code === "ArrowDown") { sel = (sel + 1) % ITEMS.length; pintar(); }
      else if (e.code === "Enter") { const it = ITEMS[sel]; if (dinero < it.p) { sub("No te alcanza la plata.", 2); return; } dinero -= it.p; if (typeof guardar === "function") guardar();
        const msg = window.TESTIGOS ? TESTIGOS.cambiarRopa(it.q) : "Ropa nueva."; if (window.SND) SND.caja(); sub(`${msg} · −${fmt(it.p)}`, 3); pintar(); }
      else if (e.code === "Escape" || (e.code === "KeyE" && e.isTrusted)) cerrar(); return; }
    if (e.code === "KeyE" && !e.repeat && cerca && !player.car && !window.MENU_ABIERTO) { e.stopImmediatePropagation(); sel = 0; $m.style.display = "block"; window.MENU_ABIERTO = true; if (document.pointerLockElement) document.exitPointerLock(); pintar(); }
  }, true);
  setInterval(() => { cerca = null; if (!player.car && !(window.INTERIOR && INTERIOR.dentro)) for (const p of fijos) if (p.cat === "ropa" && Math.hypot(p.x - player.x, p.y - player.y) < 9) { cerca = p; break; }
    if (cerca && !abierto()) $av.innerHTML = `<span style="display:inline-flex;align-items:center">${G("x", "E")}Comprar ropa en ${cerca.n}</span>`;
    $av.style.display = cerca && !abierto() ? "block" : "none"; if (abierto() && !cerca) cerrar(); }, 250);
  addEventListener("modoinput", () => { if (abierto()) pintar(); });
})();
