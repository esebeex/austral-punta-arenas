// Camiones de servicio (modelos hechos con Sculta: tools/sculta/*.sculta → modelos/vehiculos/*.glb; los dibuja vista3d.js):
//  BOMBEROS: cuando un auto queda en llamas parte un carro bomba por las calles con sirena; los autos de adelante se
//    apuran y los del cruce frenan. Al llegar se bajan 2 bomberos, lanzan agua y apagan el fuego; después se van.
//    Si manejas tú el carro: Q = sirena, R (mantener) = lanzar agua. Apagar un incendio paga recompensa.
//  BASURERO: avanza lento, se detiene 4 s cada ~60 m y los recolectores van a la vereda a buscar la basura.
//  ALJIBE: reparte agua potable; circula como un camión más.
"use strict";
(() => {
  const CFG = {
    bomberos: { L: 9.5, W: 2.5, col: "#d8201c", spd: 10 },
    basurero: { L: 9.0, W: 2.5, col: "#18a849", spd: 6 },
    aljibe: { L: 8.3, W: 2.5, col: "#f2f3f0", spd: 8.5 },
  };
  const C = window.CAMIONES = { CFG, agua: [], armar(c, s) { const k = CFG[s]; Object.assign(c, { serv: s, L: k.L, W: k.W, col: k.col, spd: k.spd + Math.random() * 1.5, camion: true }); return c; } };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pick = (a) => a[Math.random() * a.length | 0];
  const PIEL = ["#e2b896", "#d6a07c", "#c99572", "#b07a58"];
  const persona = (ropa, x, y) => { const p = { r: null, i: 0, t: 0, dir: 1, side: 1, spd: 1.4, walk: 0, ropa, estado: "servicio", base: "servicio", timer: 0, x, y, bx: x, by: y, a: 0, ba: 0, servicio: true }; gente.push(p); return p; };
  const quitar = (L) => { for (const p of L || []) { const i = gente.indexOf(p); if (i >= 0) gente.splice(i, 1); } };
  // camina hacia (x, y); true al llegar
  function irA(p, x, y, v, dt) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.25) { p.mov = false; return true; }
    p.a = Math.atan2(dy, dx); p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt); p.walk += dt * v * 4.5; p.mov = true; return false; }

  // ---------------------------------------------------------------- bomberos
  const ROPA_B = () => ({ jacket: "#20242c", pants: "#20242c", raya: "#e8d81a", hair: "#2a1d14", skin: pick(PIEL), jockey: "#d8201c", zapas: "#17181a", patron: 0, alto: 1.02, ancho: 1 });
  const ardiendo = (f) => f && f.dead && !f.sunk && f.burn > 0 && cars.includes(f);
  function rutaA(c, f) { const n = nearestNode(f.x, f.y, 300); if (n < 0) return false; const r = rutaPoli(c.to, n); if (!r) return false; c.rutaN = r; return true; }
  function despachar(f) {
    let c = null, bd = 420;
    for (const o of cars) if (o.serv === "bomberos" && o.npc && !o.dead && !o.mision) { const d = dist(o, f); if (d < bd) { bd = d; c = o; } }
    if (!c) { // sale uno nuevo, a 150-260 m, por una calle desde la que pueda llegar
      const n = nearestNode(f.x, f.y, 300); if (n < 0) return false; const cand = [], foco = player.car || player;
      for (let i = 0; i < GN.length; i++) { if (!OUT[i].length) continue; const d = Math.hypot(GN[i][0] - f.x, GN[i][1] - f.y); if (d >= 150 && d <= 260 && Math.hypot(GN[i][0] - foco.x, GN[i][1] - foco.y) > 90) cand.push(i); }
      for (let k = 0; k < 14 && cand.length && !c; k++) { const i = pick(cand); if (cars.some(o => Math.hypot(o.x - GN[i][0], o.y - GN[i][1]) < 12)) continue;
        const r = rutaPoli(i, n); if (!r || !r.length) continue; const u = GN[r[r.length - 1]]; if (Math.hypot(u[0] - f.x, u[1] - f.y) > 60) continue;
        c = newCar(GN[i][0], GN[i][1], Math.atan2(GN[r[0]][1] - GN[i][1], GN[r[0]][0] - GN[i][0])); C.armar(c, "bomberos");
        Object.assign(c, { npc: true, from: i, to: r[0], t: 0, cur: 9 }); cars.push(c); }
    }
    if (!c || !rutaA(c, f)) return false;
    c.mision = { f, fase: "va", t: 0 }; c.sirena = c.balizaOn = c.pasaRojo = c.noCede = true; c.spd0 = c.spd0 || c.spd; c.spd = 15.5; f.carro = c;
    if (dist(f, player.car || player) < 200) sub("🚒 Viene un carro de Bomberos en camino.", 3);
    return true;
  }
  function terminar(c) { quitar(c.mision && c.mision.gente); if (c.mision && c.mision.f) c.mision.f.carro = null; c.mision = null; c.rutaN = null; c.sirena = c.balizaOn = c.pasaRojo = c.noCede = false; c.spd = c.spd0 || 10; c.esperaT = 0; }
  function lanzar(x, y, h, tx, ty, dt, n = 130) { // chorro: gotas con arco hasta (tx, ty)
    const d = Math.hypot(tx - x, ty - y) || 1, T = 0.35 + d * 0.035; let k = n * dt; k = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0);
    while (k-- > 0 && C.agua.length < 420) { const e = 0.35 + d * 0.03; C.agua.push({ x, y, h, vx: (tx - x + (Math.random() - .5) * e) / T, vy: (ty - y + (Math.random() - .5) * e) / T, vh: (0.5 - h) / T + 4.9 * T, t: 0, T }); } }
  function misionB(c, dt) {
    const m = c.mision, f = m.f; m.t += dt;
    if (c.dead || !c.npc) { quitar(m.gente); if (f) f.carro = null; c.mision = null; c.rutaN = null; return; } // destruido o te lo robaste
    const d = dist(c, f);
    if (m.fase === "va") {
      if (!ardiendo(f)) { terminar(c); return; }
      // abrir paso: el de adelante acelera, el que cruza frena
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      for (const o of cars) { if (!o.npc || o === c || o.dead) continue; const dx = o.x - c.x, dy = o.y - c.y, e = Math.hypot(dx, dy); if (e > 34 || e < 1 || (dx * fx + dy * fy) / e < 0.5) continue;
        if (Math.cos(o.a - c.a) > 0.6) o.arrancaT = Math.max(o.arrancaT || 0, 0.6); else o.frenaT = Math.max(o.frenaT || 0, 0.5); }
      if (d < 17 || (d < 48 && c.rutaN && !c.rutaN.length && m.t > 2 && c.cur < 1)) { m.fase = "apaga"; m.t = 0; c.esperaT = 2; }
      else if (c.rutaN && !c.rutaN.length) { if (d < 48) c.esperaT = Math.max(c.esperaT || 0, 0.3); else if (!rutaA(c, f)) { terminar(c); return; } }
      if (m.t > 90) terminar(c);
      return;
    }
    c.esperaT = Math.max(c.esperaT || 0, 0.5); // detenido trabajando
    if (m.fase === "apaga") {
      if (!m.gente) { const nx = -Math.sin(c.a), ny = Math.cos(c.a); m.gente = [1, -1].map(s => persona(ROPA_B(), c.x + Math.cos(c.a) * 2 + nx * s * 1.9, c.y + Math.sin(c.a) * 2 + ny * s * 1.9)); }
      m.gente.forEach((p, i) => { if (p.estado !== "servicio") return; const a0 = Math.atan2(c.y - f.y, c.x - f.x) + (i ? 0.55 : -0.55), R = Math.min(7, Math.max(5, d - 2));
        if (irA(p, f.x + Math.cos(a0) * R, f.y + Math.sin(a0) * R, 3, dt)) { p.a = Math.atan2(f.y - p.y, f.x - p.x); if (ardiendo(f)) { lanzar(p.x + Math.cos(p.a) * 0.5, p.y + Math.sin(p.a) * 0.5, 1.2, f.x, f.y, dt, 80); f.burn -= dt * 5; } } });
      if (f.burn <= 0 || !cars.includes(f) || m.t > 45) { m.fase = "vuelve"; m.t = 0; c.sirena = false; if (f.burn <= 0) vapor(f); }
      return;
    }
    if (m.gente.map(p => p.estado !== "servicio" || irA(p, c.x + Math.sin(c.a) * 1.7, c.y - Math.cos(c.a) * 1.7, 2, dt)).every(Boolean) || m.t > 12) { c.esperaT = 1; c.npc && terminar(c); }
  }
  function vapor(f) { f.burn = 0; f.apagado = true; for (let i = 0; i < 14; i++) parts.push({ x: f.x + (Math.random() - .5) * 3, y: f.y + (Math.random() - .5) * 2, life: 1.2, kind: "humo" }); }

  // carro manejado por el jugador
  let tR = false, avisoV = 0;
  const escribiendo = () => window.ESCRIBIENDO || window.MENU_ABIERTO;
  addEventListener("keydown", e => { if (e.repeat || escribiendo()) return; const c = player.car; if (!c) return;
    if (e.code === "KeyQ" && (c.serv === "bomberos" || c.serv === "samu") && !celAbierto) { c.sirena = c.balizaOn = !c.sirena; flash(c.sirena ? "SIRENA" : "SIRENA APAGADA", "#ff6a4a"); }
    if (e.code === "KeyR" && c.serv === "bomberos") tR = true; });
  addEventListener("keyup", e => { if (e.code === "KeyR") tR = false; });
  function jugador(dt) {
    const c = player.car; avisoV -= dt; if (!c || c.serv !== "bomberos") { tR = false; C._previo = null; return; }
    if (C._previo !== c) { C._previo = c; sub("🚒 Carro bomba: <b>Q</b> sirena · mantén <b>R</b> para lanzar agua.", 5); }
    if (!tR) return;
    let a = look && view ? look.yaw : c.a, f = null, md = 26; // apunta donde miras; si hay un incendio cerca de esa dirección, al fuego
    for (const o of cars) if (ardiendo(o)) { const d = dist(o, c), da = Math.atan2(o.y - c.y, o.x - c.x) - a; if (d < md && Math.cos(da) > 0.75) { md = d; f = o; } }
    const ox = c.x + Math.cos(c.a) * 1, oy = c.y + Math.sin(c.a) * 1, tx = f ? f.x : ox + Math.cos(a) * 20, ty = f ? f.y : oy + Math.sin(a) * 20;
    lanzar(ox, oy, 3.5, tx, ty, dt, 190);
    if (f) { f.burn -= dt * 14; if (f.burn <= 0) { vapor(f); dinero += 12000; guardar(); if (window.SND) SND.caja(); flash("INCENDIO APAGADO", "#9fe07a"); sub(`<b class="az">Bomberos:</b> "¡Bien hecho!" Recompensa: <b class="am">${fmt(12000)}</b>`, 4); } }
    else for (const p of gente) if (p.estado === "camina" && !p.perro && Math.hypot(p.x - tx, p.y - ty) < 4) { p.estado = "huye"; p.timer = 4; if (avisoV <= 0) { avisoV = 5; sub(`<b class="az">Peatón:</b> "¡Oye, me mojaste entero, con este frío!"`, 2.5); } }
  }

  // ---------------------------------------------------------------- basurero
  const ROPA_R = () => ({ jacket: "#f26522", pants: "#2a2f3a", chaleco: "#f26522", hair: "#2a1d14", skin: pick(PIEL), jockey: "#25272b", patron: 0, alto: 1, ancho: 1 });
  function basurero(c, dt, cerca) {
    const fx = Math.cos(c.a), fy = Math.sin(c.a), atras = (s) => [c.x - fx * 4.65 - fy * s, c.y - fy * 4.65 + fx * s];
    if (c.dead || !c.npc || !cerca) { if (c.rec) { quitar(c.rec); c.rec = null; } return; }
    if (!c.rec) c.rec = [1.02, -1.02].map(s => { const [x, y] = atras(s), p = persona(ROPA_R(), x, y); p.lado = s; return p; });
    c.recorrido = (c.recorrido || 0) + c.cur * dt;
    if (c.recorrido > 60 && !(c.esperaT > 0)) { c.recorrido = 0; c.esperaT = 4.6; c.paradaT = 4.6; }
    c.balizaOn = true; const parado = c.paradaT > 0; if (parado) c.paradaT -= dt;
    for (const p of c.rec) { if (p.estado !== "servicio") continue; const [ax, ay] = atras(p.lado);
      if (parado && c.cur < 1.5) { p.alt = 0; const ida = c.paradaT > 2.3, s = Math.sign(p.lado) * 4.2; if (ida) irA(p, c.x - fx * 4.2 - fy * s, c.y - fy * 4.2 + fx * s, 2.2, dt); else if (irA(p, ax, ay, 2.2, dt)) p.a = c.a; }
      else { p.x = ax; p.y = ay; p.a = c.a; p.alt = 0.6; p.mov = false; } } // colgados de la pisadera
  }

  // ---------------------------------------------------------------- bucle
  let revT = 0;
  function update(dt) {
    const f = player.car || player;
    for (let i = C.agua.length - 1; i >= 0; i--) { const g = C.agua[i]; g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.h += g.vh * dt; g.vh -= 9.8 * dt; if (g.t > g.T) C.agua.splice(i, 1); }
    for (const c of cars) { if (c.mision) misionB(c, dt); if (c.serv === "basurero") basurero(c, dt, Math.abs(c.x - f.x) < 160 && Math.abs(c.y - f.y) < 160); }
    jugador(dt);
    if ((revT -= dt) > 0) return; revT = 1;
    for (const o of cars) if (ardiendo(o) && !o.carro && dist(o, f) < 300) { o.fuegoT = (o.fuegoT || 0) + 1; if (o.fuegoT >= 4 && o.fuegoT % 4 === 0) despachar(o); }
    for (let i = gente.length - 1; i >= 0; i--) { const p = gente[i]; if (p.servicio && !cars.some(c => (c.rec && c.rec.includes(p)) || (c.mision && c.mision.gente && c.mision.gente.includes(p)))) { if (p.estado === "servicio") gente.splice(i, 1); else p.servicio = false; } }
  }
  if (window.VIDA) { const u = VIDA.update, d = VIDA.draw2D; VIDA.update = (dt) => { u(dt); update(dt); };
    VIDA.draw2D = () => { d(); ctx.fillStyle = "rgba(190,225,255,.8)"; for (const g of C.agua) ctx.fillRect(SX(g.x), SY(g.y), Math.max(2, Z * 0.18), Math.max(2, Z * 0.18)); }; }
  C.despachar = despachar;
})();
