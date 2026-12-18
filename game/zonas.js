"use strict";
// ZONAS de Punta Arenas: la ciudad dividida a gran escala en Norte, Centro y Sur (como los sectores de GTA VI).
// Dentro de cada zona van sus barrios (los 188 de MAP.barrios). Más adelante cada zona tendrá su red de caminos
// peatonales, semáforos, etc., y se trabaja zona por zona.
//
// LÍMITES (editables a mano: son listas de puntos [x, y] en metros, x = este, y = sur, origen Plaza Muñoz Gamero):
//  - Norte / Centro: el Río de las Minas, que cruza la ciudad desde el cerro hasta su desembocadura en el Estrecho.
//  - Centro / Sur:   Av. Independencia y su continuación cerro arriba, Av. Salvador Allende (hasta la Circunvalación).
// Fuera de las puntas de cada línea, el límite sigue derecho (horizontal). Al oeste de la ciudad es campo.
// Prueba en consola: ZONAS.en(player.x, player.y) · ZONAS.listar() · ZONAS.cartel("norte")
(function () {
  const W = typeof window !== "undefined" ? window : globalThis, M = W.MAP;
  const LIM_NORTE = [[-7000, -1698], [-3800, -1698], [-3400, -1669], [-3000, -1729], [-2600, -1742], [-2400, -1739], [-2200, -1692],
    [-2000, -1546], [-1800, -1460], [-1600, -1372], [-1400, -1366], [-1000, -1340], [-800, -1217], [-600, -1146], [-400, -1160],
    [-200, -969], [0, -512], [200, -292], [400, -276], [600, -298], [800, -221], [1000, -31], [1200, 33], [5000, 33]];
  const LIM_SUR = [[-7000, -665], [-2426, -665], [-2148, -577], [-1999, -546], [-1689, -484], [-1463, -426], [-1346, -312],
    [-1127, -173], [-1050, -111], [-900, 16], [-750, 53], [-600, 142], [-450, 226], [-300, 328], [-150, 450], [-105, 478],
    [1600, 1820], [5000, 1820]]; // de -105 al mar: Independencia sigue derecho hasta la costa
  const SEP_MIN = 150; // el centro nunca queda más angosto que esto

  const DEF = {
    norte: { id: "norte", n: "Zona Norte", col: "#f5c518", lema: "Zona Franca, poblaciones y el viento de la pampa" },
    centro: { id: "centro", n: "Zona Centro", col: "#a259ff", lema: "La Plaza, el casco histórico y la Costanera" },
    sur: { id: "sur", n: "Zona Sur", col: "#5fd0ff", lema: "Poblaciones, cerro y el camino a Leñadura" },
  };
  function interp(L, x) {
    if (x <= L[0][0]) return L[0][1];
    for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [ax, ay] = L[i - 1], [bx, by] = L[i]; return ay + (by - ay) * (x - ax) / (bx - ax); }
    return L[L.length - 1][1];
  }
  const yNorte = (x) => interp(LIM_NORTE, x), ySur = (x) => Math.max(interp(LIM_SUR, x), yNorte(x) + SEP_MIN);
  function en(x, y) { return y < yNorte(x) ? "norte" : y > ySur(x) ? "sur" : "centro"; }

  // barrios por zona (con su punto medio, para poner el nombre de la zona en el mapa)
  const barrios = { norte: [], centro: [], sur: [] };
  for (const b of (M && M.barrios) || []) { b.zona = en(b.x, b.y); barrios[b.zona].push(b); }
  const porNombre = new Map(((M && M.barrios) || []).map(b => [b.n, b]));
  const etiqueta = { norte: [-900, -2650], centro: [-1750, -950], sur: [-1500, 950] }; // dónde va el nombre grande en el mapa

  const Z = W.ZONAS = { DEF, LIM_NORTE, LIM_SUR, en, barrios, etiqueta, yNorte, ySur,
    def: (x, y) => DEF[en(x, y)],
    deBarrio: (n) => { const b = porNombre.get(n); return b ? DEF[b.zona] : null; },
    listar() { const o = {}; for (const k in barrios) o[DEF[k].n] = barrios[k].map(b => b.n).sort(); return o; },
  };
  if (typeof document === "undefined") return; // en node (para generar ZONAS.md) basta con lo de arriba

  // ------------------------------------------------------------------ mapa grande: tinte suave, bordes y nombres
  // La llama mapa.js (capa "Zonas"). Las líneas se cortan donde empieza el mar (inSea de game.js).
  const tramo = (L, x0, x1) => { const p = []; for (let x = x0; x <= x1; x += 40) p.push([x, L === LIM_NORTE ? yNorte(x) : ySur(x)]); return p; };
  let lineas = null;
  function armarLineas() { const B = M.bounds, ln = (L) => { const p = tramo(L, Math.max(B[0], -3700), B[2]); let fin = p.length; for (let i = p.length >> 2; i < p.length; i++) if (typeof inSea === "function" && inSea(p[i][0], p[i][1])) { fin = i + 1; break; } return p.slice(0, fin); };
    lineas = { norte: ln(LIM_NORTE), sur: ln(LIM_SUR) }; }
  Z.dibujarMapa = function (g, X, Y, k, zm) {
    if (!lineas) armarLineas(); const B = M.bounds, a = zm < 3 ? 0.13 : 0.07;
    g.save(); g.beginPath(); g.rect(X(B[0]), Y(B[1]), (B[2] - B[0]) * (X(1) - X(0)), (B[3] - B[1]) * (X(1) - X(0))); // tierra = rectángulo menos el mar
    M.sea.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.clip("evenodd");
    const reg = (arriba, abajo, col) => { g.beginPath(); arriba.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
      for (let i = abajo.length - 1; i >= 0; i--) g.lineTo(X(abajo[i][0]), Y(abajo[i][1])); g.closePath(); g.fillStyle = col; g.globalAlpha = a; g.fill(); g.globalAlpha = 1; };
    const top = tramo(LIM_NORTE, B[0], B[2]).map(([x]) => [x, B[1]]), bot = tramo(LIM_SUR, B[0], B[2]).map(([x]) => [x, B[3]]);
    reg(top, tramo(LIM_NORTE, B[0], B[2]), DEF.norte.col); reg(tramo(LIM_NORTE, B[0], B[2]), tramo(LIM_SUR, B[0], B[2]), DEF.centro.col); reg(tramo(LIM_SUR, B[0], B[2]), bot, DEF.sur.col);
    g.restore();
    g.save(); g.lineWidth = Math.max(2, Math.min(5, 6 * k)); g.setLineDash([12, 7]);
    for (const [id, p] of [["norte", lineas.norte], ["sur", lineas.sur]]) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)));
      g.strokeStyle = "rgba(26,15,36,.85)"; g.lineWidth += 3; g.stroke(); g.lineWidth -= 3; g.strokeStyle = id === "norte" ? "#ffe27a" : "#9fe3ff"; g.stroke(); }
    g.restore();
  };

  // ------------------------------------------------------------------ cartel al cambiar de zona
  const PAL = (W.GRABADO && GRABADO.PAL) || { noche: "#1a0f24", crema: "#f4e9d2", coiron: "#e2a93b" };
  const $c = document.createElement("div");
  $c.style.cssText = "position:fixed;left:50%;top:25%;z-index:6;pointer-events:none;text-align:center;opacity:0;transform:translate(-50%,-14px) scale(.96);transition:opacity .7s,transform .9s cubic-bezier(.2,1.1,.3,1);font-family:var(--letra,Bahnschrift,sans-serif)";
  document.body.append($c);
  let zonaAct = null, cartelT = 0;
  Z.cartel = function (id) { const d = DEF[id]; if (!d) return; const n = barrios[id].length;
    $c.innerHTML = `<div style="font:600 13px var(--letra);letter-spacing:6px;color:${d.col};text-shadow:0 2px 8px #000">PUNTA ARENAS · ${n} BARRIOS</div>
      <div style="font:800 54px/1.05 var(--letra);letter-spacing:3px;color:${PAL.crema};text-shadow:0 0 22px ${d.col}aa,0 4px 0 ${PAL.noche},0 8px 24px #000">${d.n.toUpperCase()}</div>
      <div style="margin:8px auto 0;width:260px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,${d.col},transparent)"></div>
      <div style="margin-top:8px;font:500 15px var(--letra);color:${PAL.crema};opacity:.9;text-shadow:0 2px 6px #000">${d.lema}</div>`;
    $c.style.opacity = "1"; $c.style.transform = "translate(-50%,0) scale(1)"; cartelT = 4.2; };
  const ocupado = () => (typeof mapaOn !== "undefined" && mapaOn) || (typeof celAbierto !== "undefined" && celAbierto) || !!document.getElementById("yoIntro") || (W.FOTO && FOTO.on) || (W.ARRESTO && ARRESTO.activo) || (W.CARCEL && CARCEL.dentro);
  setInterval(() => {
    if (cartelT > 0 && ((cartelT -= 0.5) <= 0 || ocupado())) { cartelT = 0; $c.style.opacity = "0"; $c.style.transform = "translate(-50%,-14px) scale(.96)"; }
    if (typeof player === "undefined" || ocupado()) return; const f = player.car || player, z = en(f.x, f.y);
    if (z !== zonaAct) { zonaAct = z; Z.actual = z; Z.cartel(z); }
  }, 500);

  // ------------------------------------------------------------------ MODO DESARROLLADOR (tecla X)
  // Muestra "lo de atrás" del juego: los límites de zona como cortinas de luz en el mundo (sin colisión, solo se ven
  // con X), la zona y el barrio donde estás, coordenadas y distancia al límite más cercano. El jugador normal no lo ve.
  const DEV = Z.dev = { on: false };
  const $dv = document.createElement("canvas"); $dv.style.cssText = "position:fixed;inset:0;z-index:5;pointer-events:none;display:none"; document.body.append($dv);
  const dg = $dv.getContext("2d");
  const $dp = document.createElement("div");
  $dp.style.cssText = "position:fixed;right:16px;top:290px;z-index:6;pointer-events:none;display:none;min-width:250px;padding:12px 16px;border-radius:12px;background:linear-gradient(160deg,#1a0f24ee,#0b1420ee);box-shadow:0 10px 30px #000a,inset 0 0 0 1px #ffffff22;color:#f4e9d2;font:500 13px/1.55 var(--letra,Bahnschrift,sans-serif)";
  document.body.append($dp);
  addEventListener("keydown", e => {
    if (e.code !== "KeyX" || e.repeat) return;
    if (W.EDITOR_ON || (W.FOTO && FOTO.on) || (typeof mapaOn !== "undefined" && mapaOn) || (typeof celAbierto !== "undefined" && celAbierto) || W.MENU_ABIERTO) return;
    DEV.on = !DEV.on; $dv.style.display = $dp.style.display = DEV.on ? "block" : "none";
    if (typeof flash === "function") flash(DEV.on ? "MODO DESARROLLADOR · X para salir" : "MODO DESARROLLADOR APAGADO", "#a259ff");
  });
  const fps = { n: 0, t: performance.now(), v: 0 };
  function cortina(fy, col, f) { // pared de luz a lo largo del límite, 300 m a cada lado de donde estás
    const P = W.VISTA3D && VISTA3D.proyectar; if (!P) return;
    let prev = null;
    for (let x = f.x - 300; x <= f.x + 300; x += 6) { const y = fy(x);
      if (Math.hypot(x - f.x, y - f.y) > 320 || (typeof inSea === "function" && inSea(x, y))) { prev = null; continue; }
      const a = P(x, y, 0.15), b = P(x, y, 14);
      if (a && b && prev) { const gr = dg.createLinearGradient(0, a[1], 0, b[1]); gr.addColorStop(0, col + "aa"); gr.addColorStop(1, col + "00");
        dg.fillStyle = gr; dg.beginPath(); dg.moveTo(prev[0][0], prev[0][1]); dg.lineTo(a[0], a[1]); dg.lineTo(b[0], b[1]); dg.lineTo(prev[1][0], prev[1][1]); dg.closePath(); dg.fill();
        dg.strokeStyle = col; dg.lineWidth = 4; dg.beginPath(); dg.moveTo(prev[0][0], prev[0][1]); dg.lineTo(a[0], a[1]); dg.stroke(); }
      prev = a && b ? [a, b] : null; }
  }
  function distLimite(fy, f) { let d = 1e9; for (let x = f.x - 1500; x <= f.x + 1500; x += 10) d = Math.min(d, Math.hypot(x - f.x, fy(x) - f.y)); return d; }
  let infoT = 0;
  function loopDev() {
    requestAnimationFrame(loopDev); fps.n++; const ahora = performance.now(); if (ahora - fps.t > 1000) { fps.v = fps.n; fps.n = 0; fps.t = ahora; }
    if (!DEV.on || typeof player === "undefined") return;
    const w = innerWidth, h = innerHeight; if ($dv.width !== w || $dv.height !== h) { $dv.width = w; $dv.height = h; }
    dg.clearRect(0, 0, w, h); const f = W.DRON && DRON.on ? { x: DRON.cam.x, y: DRON.cam.z } : player.car || player, z = en(f.x, f.y), d = DEF[z];
    const ver = !(typeof mapaOn !== "undefined" && mapaOn); $dv.style.display = $dp.style.display = ver ? "block" : "none"; if (!ver) return;
    // borde de pantalla con el color de la zona
    const bd = dg.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75); bd.addColorStop(0, d.col + "00"); bd.addColorStop(1, d.col + "55"); dg.fillStyle = bd; dg.fillRect(0, 0, w, h);
    cortina(yNorte, "#f5c518", f); cortina(ySur, "#5fd0ff", f);
    if ((infoT -= 1) > 0) return; infoT = 10;
    const b = typeof currentBarrio === "function" ? currentBarrio(f.x, f.y) : "", dn = distLimite(yNorte, f), ds = distLimite(ySur, f);
    const fila = (k, v, c = "#f4e9d2") => `<div style="display:flex;justify-content:space-between;gap:18px"><span style="opacity:.7">${k}</span><b style="color:${c}">${v}</b></div>`;
    $dp.innerHTML = `<div style="font:800 12px var(--letra);letter-spacing:3px;background:linear-gradient(90deg,#f5c518,#a259ff,#5fd0ff);-webkit-background-clip:text;background-clip:text;color:transparent;margin-bottom:6px">MODO DESARROLLADOR · X</div>
      <div style="font:800 24px var(--letra);color:${d.col};text-shadow:0 0 14px ${d.col}88">${d.n.toUpperCase()}</div>
      ${fila("Barrio", b || "—")}${fila("Posición", `${f.x.toFixed(0)}, ${f.y.toFixed(0)} m`)}
      ${fila("Límite norte (Río de las Minas)", dn.toFixed(0) + " m", "#f5c518")}${fila("Límite sur (Independencia / Allende)", ds.toFixed(0) + " m", "#5fd0ff")}
      ${fila("Dron", W.DRON && DRON.on ? "volando · J salir" : "J para volar", "#5fd0ff")}${fila("Peatones", (W.gente || []).length)}${fila("FPS", fps.v, fps.v >= 50 ? "#9fe07a" : "#ff7a6a")}
      ${(DEV.filas || []).map(fn => fn(fila)).join("")}
      <div style="margin-top:8px;display:flex;gap:10px;font-size:12px"><span style="color:#f5c518">■ Norte</span><span style="color:#a259ff">■ Centro</span><span style="color:#5fd0ff">■ Sur</span></div>`;
  }
  requestAnimationFrame(loopDev);
})();
