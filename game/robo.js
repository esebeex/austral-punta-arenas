// SUBIR, BAJAR Y ROBAR AUTOS con la puerta: caminar hasta la puerta, abrirla, sacar al conductor o forzar la chapa, sentarse y cerrar.
//  Auto propio o abierto:  F → camina a la puerta, abre, se sube, cierra.
//  Auto con chofer:        lo detienes, abres y lo sacas (a veces alcanza a poner seguro y arranca).
//  Auto estacionado:       casi todos con seguro → mantén F para forzar la chapa (lento, callado) o G para quebrar el vidrio (rápido, suena).
//                          Después hay que hacer el puente para que parta.
//  c.puerta (0..1) la dibuja autos3d.js. Lo que no tiene puerta modelada (micros, camiones) usa el método antiguo.
(() => {
  const ROBO = (window.ROBO = { paso: null, alarma }), viejo = toggleCar, pick = (a) => a[(Math.random() * a.length) | 0], lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const con = (c) => window.AUTOS3D && AUTOS3D.AUTOS[c.tipo];
  // caja de ayuda en pantalla (barra de progreso + texto)
  const ui = document.createElement("div"); ui.style.cssText = "position:fixed;left:50%;bottom:21%;transform:translateX(-50%);background:rgba(8,10,14,.78);color:#fff;font:600 15px system-ui,Arial;padding:10px 16px;border-radius:10px;display:none;text-align:center;z-index:30;pointer-events:none;min-width:260px"; ui.innerHTML = '<div></div><div style="height:6px;background:#333;border-radius:4px;margin-top:8px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#ffd84a"></i></div>'; document.body.append(ui);
  const muestra = (t, p) => { ui.style.display = t ? "block" : "none"; if (!t) return; ui.firstChild.innerHTML = t; ui.lastChild.style.display = p === undefined ? "none" : "block"; if (p !== undefined) ui.lastChild.firstChild.style.width = Math.round(p * 100) + "%"; };
  const loc = (c, x, z) => [c.x + Math.cos(c.a) * x - Math.sin(c.a) * z, c.y + Math.sin(c.a) * x + Math.cos(c.a) * z];
  const lugar = (c) => { const E = con(c); return loc(c, (E.pta[0] + E.pta[1]) / 2 - 0.15, -(E.W / 2 + 0.62)); }, asiento = (c) => { const E = con(c); return loc(c, (E.pta[0] + E.pta[1]) / 2 - 0.2, -0.36); };
  function alarma(c) { if (!c.conAlarma || c.alarmaT > 0 || c.alarmaUsada) return; c.alarmaT = 16 + Math.random() * 8; c.alarmaUsada = true; }
  function delito(n) { buscado = Math.max(buscado, n); }
  const gritos = ["¡Oye, qué te pasa, loco!", "¡Mi auto! ¡Carabineros!", "¡Ladrón! ¡Devuélveme el auto!", "¡Ya, ya, llévatelo, no me hagas nada!", "¡Desgraciado, tengo a mi perro atrás!", "¡No, hermano, si todavía lo debo!"];

  function subir(c) {
    const P = { c, f: "ir", t: 0, via: null, robo: false }; ROBO.paso = P; c.enRobo = true;
    if (c.npc) { const v = Math.hypot(c.vx, c.vy) || c.cur || 0; if (v > 5.5) { sub("Va muy rápido para abrirle la puerta.", 2); fin(); return; } P.robo = P.chofer = true; c.npc = false; c.conChofer = true; c.vx = c.vy = 0; c.cur = 0; c.parked = false; } }
  function fin() { const P = ROBO.paso; if (P) { P.c.enRobo = false; if (P.f !== "cerrar" && P.c.puerta > 0 && player.car !== P.c) P.c.cierraT = 1; } ROBO.paso = null; muestra(null); player.sube = 0; }
  function cancelar() { const P = ROBO.paso; if (!P) return; if (P.chofer && P.c.conChofer) devolver(P.c, true); fin(); }
  function devolver(c, arranca) { c.conChofer = false; c.npc = true; c.cur = arranca ? 3 : 0; c.susto = 3; if (arranca) { c.spd = Math.max(c.spd || 10, 15); if (window.SND) SND.bocina(); } }
  // camino hasta la puerta rodeando el auto por el lado más corto
  function caminar(P, dt) { const c = P.c, E = con(c), [tx, ty] = lugar(c), dx0 = player.x - c.x, dy0 = player.y - c.y, ca = Math.cos(c.a), sa = Math.sin(c.a), lx = dx0 * ca + dy0 * sa, lz = -dx0 * sa + dy0 * ca, w = E.W / 2 + 0.5; let gx = tx, gy = ty;
    if (lz > -w + 0.1) { const xf = E.xf + 0.6, xb = E.xb - 0.6; if (P.punta === undefined) P.punta = Math.abs(xf - lx) < Math.abs(lx - xb) + 0.8 ? xf : xb; const X = P.punta; if (lz > w - 0.15 && Math.abs(lx) < Math.abs(X) - 0.15) [gx, gy] = loc(c, X, Math.max(lz, w + 0.1)); else if (Math.abs(lx) < Math.abs(X) - 0.15) [gx, gy] = loc(c, X, lz); else [gx, gy] = loc(c, X, -w - 0.1); }
    const dx = gx - player.x, dy = gy - player.y, d = Math.hypot(dx, dy), v = 3.4 * dt; if (d > 1e-3) { player.x += (dx / d) * Math.min(d, v); player.y += (dy / d) * Math.min(d, v); player.a = Math.atan2(dy, dx); player.walk += dt * 9; }
    return Math.hypot(tx - player.x, ty - player.y) < 0.12; }
  const mirar = (c) => { player.a = Math.atan2(c.y - player.y, c.x - player.x) ; player.a = c.a + Math.PI / 2; };

  ROBO.frame = (dt) => { // true = el jugador está ocupado (game.js no lo mueve)
    const P = ROBO.paso; if (!P) return false; const c = P.c; P.t += dt;
    if (c.dead || c.sunk || (P.f !== "cerrar" && P.f !== "bajar" && Math.hypot(c.x - player.x, c.y - player.y) > 9)) { fin(); return false; }
    const mueve = keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowDown || keys.Escape;
    if (P.f === "ir") { if (mueve && P.t > 0.3) { cancelar(); return false; } if (P.t > 5) [player.x, player.y] = lugar(c); if (caminar(P, dt) || P.t > 5) { mirar(c); P.t = 0; P.f = c.cerrado ? "cerrado" : "abrir"; if (P.f === "cerrado") { if (window.SND) SND.paso(); P.fuerza = 0; } } return true; }
    if (P.f === "cerrado") { // con seguro
      mirar(c); if (mueve && P.t > 0.2) { cancelar(); return false; } const pd = typeof PADV === "function" && PADV(), man = keys.KeyF || (pd && PAD.usandoPad);
      if (man && P.t > 0.25) { P.fuerza += dt / 3.4; player.walk += dt * 3; if (!P.avisado && P.fuerza > 0.3) { P.avisado = true; if (Math.random() < 0.18) alarma(c); } } else P.fuerza = Math.max(0, P.fuerza - dt * 0.15);
      muestra("🔒 Está con seguro<br><small>Mantén <b>F</b>: forzar la chapa · <b>G</b>: quebrar el vidrio · <b>S</b>: dejarlo</small>", P.fuerza);
      if (keys.KeyG) { c.vidrioRoto = true; c.cerrado = false; c.puenteT = 2.2; P.robo = P.puente = true; if (window.SND) { SND.golpe(); SND.vidrio ? SND.vidrio() : SND.choque(8); } for (let k = 0; k < 10; k++) parts.push({ x: player.x + (Math.random() - 0.5), y: player.y + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 0.5, kind: "chispa" }); c.conAlarma && alarma(c); delito(1); P.f = "abrir"; P.t = -0.35; muestra(null); }
      else if (P.fuerza >= 1) { c.cerrado = false; c.puenteT = 2.6; P.robo = P.puente = true; P.f = "abrir"; P.t = 0; muestra(null); if (Math.random() < 0.35) delito(1); }
      return true; }
    if (P.f === "abrir") { mirar(c); if (P.t < 0) return true; if (!P.son) { P.son = 1; if (window.SND) (SND.puerta || SND.paso)(true); }
      if (P.chofer && !P.seguro) { P.seguro = true; if (Math.random() < 0.16) { sub("¡Puso el seguro y arrancó!", 2.5); if (window.CHOQUES && CHOQUES.decir) CHOQUES.decir(c, "¡Ándate, loco!"); devolver(c, true); fin(); delito(1); return false; } }
      c.puerta = lim(P.t / 0.45, 0, 1); if (P.t > 0.5) { P.t = 0; P.f = P.chofer ? "sacar" : "entrar"; P.x0 = player.x; P.y0 = player.y; } return true; }
    if (P.f === "sacar") { mirar(c); const lucha = P.lucha ?? (P.lucha = Math.random() < 0.3 ? 1.5 : 0.65); if (!P.tiro && P.t > lucha * 0.6) { P.tiro = true; c.conChofer = false; const [x, y] = loc(c, -0.7, -(con(c).W / 2 + 1.2)); peds.push({ x, y, a: c.a + Math.PI, flee: 7, col: "#3a4252" }); sub("<b>Conductor:</b> " + pick(gritos), 3); if (window.SND) SND.golpe(); c.persigue = c.sirena = false; c.encargoT = 12; if (c.serv === "carab") delito(2); else if (window.TESTIGOS && !TESTIGOS.pend && buscado <= 0) { const RJ = window.ROPA_JUGADOR || {}; TESTIGOS.pend = { estrellas: 1, x: c.x, y: c.y, t: 9 + Math.random() * 6, p: null, desc: { auto: { ref: c, tipo: c.tipo, col: c.col, patente: c.patente }, jacket: RJ.jacket || "#2c4a7a", cara: RJ.cara } }; } // la víctima llama apenas puede
      if (c.robado !== true) flash("¡AUTO ROBADO!", "#ffd84a"); }
      player.x += Math.sin(P.t * 28) * 0.006; if (P.t > lucha) { P.t = 0; P.f = "entrar"; P.x0 = player.x; P.y0 = player.y; } return true; }
    if (P.f === "entrar") { const k = lim(P.t / 0.5, 0, 1), [x, y] = asiento(c); player.x = P.x0 + (x - P.x0) * k; player.y = P.y0 + (y - P.y0) * k; player.a = c.a; player.sube = k; // se agacha y entra
      if (k >= 1) { if (P.robo) { c.robado = true; c.encargoT = c.encargoT || 70 + Math.random() * 120; const tp = window.TESTIGOS && TESTIGOS.pend; if (tp && tp.desc) tp.desc.auto = { ref: c, tipo: c.tipo, col: c.col, patente: c.patente };
          if (window.registrarDelito) registrarDelito(c.tipo === "kaze" || c.tipo === "potro" ? "ROBO DE VEHÍCULO DE LUJO" : "HURTO SIMPLE", c.tipo === "kaze" || c.tipo === "potro" ? "alto" : "bajo"); } // encargoT: cuando el dueño lo denuncia, queda con encargo por robo
        c.parked = false; c.estac = false; c.alza = c.ladeo = 0; c.ultimoUso = performance.now(); player.car = c; player.sube = 0; look.yaw = c.a; P.f = "cerrar"; P.t = 0; } return true; }
    if (P.f === "cerrar") { c.puerta = lim(1 - P.t / 0.35, 0, 1); if (P.t > 0.35) { c.puerta = 0; if (window.SND) (SND.puerta || SND.paso)(false); fin(); } return false; }
    if (P.f === "bajar") { c.puerta = lim(P.t / 0.35, 0, 1); if (P.t > 0.4 && player.car) { const [x, y] = lugar(c); player.car = null; player.x = x; player.y = y; c.vx = c.vy = 0; c.av = 0; c.parked = true; player.a = look.yaw = c.a; const h = collideWorld(x, y, 0.45); if (h) { player.x += h[0]; player.y += h[1]; } } if (P.t > 0.75) { c.cierraT = 1; fin(); } return P.t < 0.75; }
    return false; };
  // cada cuadro: puertas que se cierran solas, alarmas, puente
  let sonA = 0; ROBO.mundo = (dt) => { const f = player.car || player; for (const c of cars) {
    if (c.cierraT > 0) { c.cierraT -= dt * 2.6; c.puerta = Math.max(0, Math.min(c.puerta || 0, c.cierraT)); if (c.puerta <= 0) { c.cierraT = 0; if (window.SND && Math.hypot(c.x - f.x, c.y - f.y) < 15) (SND.puerta || SND.paso)(false); } }
    if (c.encargoT > 0 && (c.encargoT -= dt) <= 0) { c.encargo = true; if (c === player.car) sub("📻 El auto que andas trayendo ya tiene <b class=\"am\">encargo por robo</b>.", 4); }
    if (c.alarmaT > 0) { c.alarmaT -= dt; if (c.alarmaT <= 0) c.alarmaT = 0; const d = Math.hypot(c.x - f.x, c.y - f.y); if (d < 70 && (sonA -= dt) <= 0) { sonA = 0.7; if (window.SND) (SND.alarmaAuto || SND.bocina)(1 - d / 80); } } } };
  ROBO.partiendo = (c, dt) => { if (!(c.puenteT > 0)) { if (c === player.car && ui.style.display === "block" && !ROBO.paso) muestra(null); return false; } c.puenteT -= dt; c.rpm = 250 + Math.random() * 350; muestra("🔧 Haciendo el puente…", 1 - c.puenteT / 2.6); if (c.puenteT <= 0) { muestra(null); c.rpm = 1500; if (window.SND) SND.marcha(); } return true; };

  toggleCar = window.toggleCar = function () {
    if (ROBO.paso) { if (ROBO.paso.f === "ir") cancelar(); return; }
    const c = player.car; if (c) { if (!con(c)) return viejo(); if (Math.hypot(c.vx, c.vy) > 4) return; ROBO.paso = { c, f: "bajar", t: 0 }; c.vx *= 0.2; c.vy *= 0.2; if (window.SND) (SND.puerta || SND.paso)(true); return; }
    let best = null, bd = 5; for (const o of cars) { if (o.dead || o.sunk) continue; const d = Math.hypot(o.x - player.x, o.y - player.y); if (d < bd) { bd = d; best = o; } } if (!best) return;
    if (!con(best) || best.grupo || best.junta) return viejo(); subir(best); };
})();
