// Peleas adentro de los edificios (interiores.js). pelea.js trabaja con coordenadas de la calle; acá es lo mismo con las del
// plano: combos, bloqueo con Q, K.O., gente que se defiende o arranca, y guardias (q.guardia) que te agarran y te echan.
// Cada persona del plano (plan.gente) pasa a "simulada" (q.sim) cuando se mueve por su cuenta; interiores3d.js la dibuja con
// q.x, q.z, q.a, q.mov, q.corre, q.modo ("pelea" | "caido" | "huye" | "vigila" | "persigue" | "agarra" | "agarrado").
"use strict";
(() => {
  const I = window.INTERIOR; if (!I) return;
  const A = window.ADENTRO = { golpeT: 0, agarre: null, rival: null };
  const P = (a) => a[Math.random() * a.length | 0], club = () => I.plan && I.plan.club;
  let enfriar = 0, combo = 0, comboT = 0, regen = 0, calma = 0, denuncia = 0;
  const $r = document.createElement("div"), $g = document.createElement("div");
  $r.style.cssText = "position:fixed;left:50%;top:90px;transform:translateX(-50%);z-index:4;display:none;font:bold 13px Arial;color:#fff;text-align:center;text-shadow:0 0 3px #000;pointer-events:none";
  $g.style.cssText = "position:fixed;left:50%;bottom:260px;transform:translateX(-50%);z-index:5;display:none;font:bold 16px Arial;color:#fff;text-align:center;background:#12080cdd;border:2px solid #ff3d6e;border-radius:10px;padding:10px 18px;pointer-events:none";
  document.body.append($r, $g);
  const nombre = (q) => q.guardia ? "Guardia" : q.nombre || (window.GENTE && q.ropa && GENTE.NOMBRE[q.ropa.arq]) || ({ cajera: "Cajera", doctora: "Doctora", enfermera: "Enfermera", barman: "Barman", dj: "DJ" })[q.rol] || "Vecino";
  const dice = (q, t, s = 2.5) => sub(`<b class="az">${nombre(q)}:</b> "${t}"`, s);
  const hpMax = (q) => q.guardia ? 220 : q.ropa && q.ropa.flaite ? 120 : 100;
  const vida = (q) => q.hp === undefined ? (q.hp = hpMax(q)) : q.hp;
  A.reset = () => { A.agarre = null; A.rival = null; A.golpeT = 0; combo = 0; denuncia = 0; I.agarrado = false; $r.style.display = $g.style.display = "none"; };
  A.simular = (q) => { if (q.sim) return; q.sim = true; q.walk = Math.random() * 6; q.modo = q.modo || ""; };

  // ---------------------------------------------------------------- moverse esquivando muebles
  const DESV = [0, 0.6, 1.2, 1.8, 2.4];
  function mover(q, tx, tz, v, dt) { // da un paso hacia (tx, tz); devuelve la distancia que falta
    const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); q.mov = false; if (d < 0.05) return d;
    const a0 = Math.atan2(dz, dx); q.lado = q.lado || (Math.random() < 0.5 ? 1 : -1); q.ladoT = (q.ladoT || 0) - dt;
    for (const s of [q.lado, -q.lado]) for (const k of DESV) { const a = a0 + k * s, nx = q.x + Math.cos(a) * v * dt, nz = q.z + Math.sin(a) * v * dt;
      if (I.choca(q.x + Math.cos(a) * 0.35, q.z + Math.sin(a) * 0.35, 0.2)) continue;
      if (k && q.ladoT <= 0) { q.lado = s; q.ladoT = 1.2; } // mantiene el lado un rato para no quedarse dudando
      q.x = nx; q.z = nz; q.a = a; q.mov = true; q.walk += dt * v * 3.6; q.corre = v > 2.6; return d; }
    return d;
  }

  // ---------------------------------------------------------------- tus golpes
  A.pegar = () => {
    if (!I.dentro || !I.plan || A.agarre || enfriar > 0 || window.MENU_ABIERTO || I.baila) return;
    const w = (!club() && window.ARMAS && ARMAS.DEF[ARMAS.actual]) || { alcance: 1, dano: 2 };
    enfriar = w.dano > 5 ? 0.65 : 0.4; A.golpeT = 0.35;
    const fx = Math.cos(I.a), fz = Math.sin(I.a); let best = null, bd = 1.8 * w.alcance;
    for (const q of I.plan.gente) { if (q.modo === "caido" || q.fuera) continue; const dx = q.x - I.x, dz = q.z - I.z, d = Math.hypot(dx, dz); if (d < bd && (d < 0.6 || (dx * fx + dz * fz) / d > 0.45)) { bd = d; best = q; } }
    setTimeout(() => { if (!I.dentro) return; if (best) golpear(best, w); else if (window.SND) SND.paso(); }, 120);
  };
  function golpear(q, w) {
    A.simular(q); vida(q); combo = comboT > 0 ? combo + 1 : 1; comboT = 0.7; calma = 4; if (window.SND) SND.golpe();
    const remate = combo >= 3, fuerza = (window.FUERZA_EXTRA || 1) * (window.CURADO ? 1 + CURADO.k * 0.15 : 1); // el valiente de la noche
    const dano = (10 + w.dano * 4) * fuerza * (1 + (combo - 1) * 0.3) * (q.abiertoT > 0 ? 1.5 : 1) * (q.cubreT > 0 ? 0.4 : 1);
    q.hp -= dano; q.fall = Math.atan2(q.z - I.z, q.x - I.x); A.rival = q; mancha(q.x, q.z, dano / 60);
    if (q.hp <= 0 || (remate && !q.guardia)) { const ko = q.hp <= 0; q.modo = "caido"; q.timer = ko ? 14 : 2.2; q.ko = ko; q.mov = false; combo = 0;
      if (ko) { sub(`<b class="az">${nombre(q)}</b> quedó K.O.`, 2.5); if (window.registrarDelito) registrarDelito("LESIONES MENOS GRAVES", "bajo"); } }
    else { const nx = q.x + Math.cos(q.fall) * 0.4, nz = q.z + Math.sin(q.fall) * 0.4; if (!I.choca(nx, nz, 0.2)) { q.x = nx; q.z = nz; } q.aturdT = 0.45; q.heridoN = (q.heridoN || 0) + 1;
      if (q.guardia) { if (q.modo !== "persigue") perseguir(q, "yo"); } else if (q.modo !== "pelea") decidir(q); }
    alboroto();
  }
  function mancha(x, z, r) { (I.manchas = I.manchas || []).push([x + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5, 0.08 + Math.min(0.3, r)]); if (I.manchas.length > 30) I.manchas.shift(); I.manchasV = (I.manchasV || 0) + 1; }
  function decidir(q) {
    const malo = q.ropa && q.ropa.flaite, pelea = Math.random() < (malo ? 0.9 : club() ? 0.55 : 0.3) && !["cajera", "enfermera", "paciente", "alumno"].includes(q.rol);
    if (pelea) { q.modo = "pelea"; q.atkT = 0.8 + Math.random() * 0.6; dice(q, P(["¡¿Y querís pelear?! ¡Ven!", "¡Ahora vai a ver!", "¡Te equivocaste de persona, loco!", "¡Ya, po! ¡Vamos!"])); }
    else { q.modo = "huye"; q.timer = 6 + Math.random() * 3; q.dest = null; if (Math.random() < 0.6) dice(q, P(["¡Oiga! ¿Qué le pasa?", "¡Guardia!", "¡Está loco, suéltenme!"])); }
  }
  A.provocar = (q) => { A.simular(q); q.modo = "pelea"; q.atkT = 1.2; q.empezo = true; q.empezoT = 0; dice(q, P(["¿Qué mirái, oh?", "¡Me botaste el copete, gil!", "¿Te creís choro acá adentro?"])); calma = 4; };

  // alguien hizo escándalo: en un local lo ve el guardia; en otro lado llaman a Carabineros
  function alboroto() {
    if (club()) { const g = I.plan.gente.filter(q => q.guardia && q.modo !== "caido"); for (const q of g) if (q.modo !== "persigue") { q.alertaT = q.alertaT || 1.4; q.obj = "yo"; } }
    else if (!denuncia) denuncia = 7;
    for (const q of I.plan.gente) if (!q.guardia && !q.sim && Math.hypot(q.x - I.x, q.z - I.z) < 3 && Math.random() < 0.35 && q.estado !== "acostado") { A.simular(q); q.modo = "huye"; q.timer = 5; q.dest = null; }
  }

  // ---------------------------------------------------------------- recibir golpes
  function recibir(q, dano) {
    const J = window.PELEA; if (!J || !I.dentro) return; calma = 4;
    if (J.bloquea) { dano *= 0.25; q.abiertoT = 0.8; flash("¡BLOQUEADO!", "#9fd3ff"); }
    else { const nx = I.x + Math.cos(q.a) * 0.3, nz = I.z + Math.sin(q.a) * 0.3; if (!I.choca(nx, nz)) { I.x = nx; I.z = nz; } }
    I.baila = false;
    if (J.vida - dano <= 0) I.sacar(I.salida.x, I.salida.y); // K.O.: del local al hospital
    J.herir(dano);
  }

  // ---------------------------------------------------------------- guardias
  function perseguir(g, obj) { g.modo = "persigue"; g.obj = obj; g.alertaT = 0; g.persT = 0; if (obj === "yo") dice(g, P(["¡Oye, acá no! ¡Pa' afuera!", "¡Ya, campeón, se acabó la fiesta!", "¡Tranquilo o te saco yo!"])); }
  function guardia(q, dt) {
    if (q.alertaT > 0 && (q.alertaT -= dt) <= 0) perseguir(q, q.obj || "yo");
    if (q.modo === "persigue") {
      q.persT += dt; const o = q.obj === "yo" ? I : q.obj; if (o !== I && (o.fuera || (o.modo === "caido" && o.ko))) { q.modo = "vigila"; return; }
      if (q.aturdT > 0) { q.mov = false; return; }
      const d = Math.hypot(o.x - q.x, o.z - q.z);
      if (d > 0.95) { mover(q, o.x, o.z, 3.1, dt); return; }
      q.mov = false; q.a = Math.atan2(o.z - q.z, o.x - q.x);
      if (o !== I) { q.modo = "agarra"; o.modo = "agarrado"; q.llevaT = 0; dice(q, "¡Ya, tú, pa' afuera!"); return; }
      if ((q.atkT = (q.atkT || 0.5) - dt) > 0) return; // primero un golpe de advertencia; después te agarra
      if (!q.pego) { q.pego = true; q.atkT = 0.9; q.golpeT = 0.35; setTimeout(() => { if (q.modo === "persigue" && Math.hypot(I.x - q.x, I.z - q.z) < 1.7) recibir(q, 12 + Math.random() * 5); }, 200); return; }
      q.pego = false; q.modo = "agarra"; q.llevaT = 0; A.agarre = { q, f: 0 }; I.agarrado = true; I.baila = false; flash("¡TE AGARRÓ EL GUARDIA!", "#ff3d6e"); return;
    }
    if (q.modo === "agarra") { // te lleva a la puerta
      q.llevaT += dt; const o = q.obj === "yo" ? I : q.obj, e = I.plan.entrada, falta = mover(q, 0.9, e.z, 1.9, dt); q.corre = false;
      const ox = q.x + Math.cos(q.a) * 0.6, oz = q.z + Math.sin(q.a) * 0.6; o.x += (ox - o.x) * Math.min(1, dt * 10); o.z += (oz - o.z) * Math.min(1, dt * 10); if (o !== I) { o.a = q.a; o.mov = true; o.walk += dt * 7; } else { I.walk += dt * 6; }
      if (falta < 0.7 || q.llevaT > 9) { q.modo = "vigila"; if (o === I) { A.agarre = null; I.agarrado = false; if (window.NOCHE) NOCHE.expulsar("pelea"); } else { o.fuera = true; o.modo = ""; } }
      return;
    }
    // vigilar: vuelve a su puesto y mira la pista
    if (Math.hypot(q.px - q.x, q.pz - q.z) > 0.4) mover(q, q.px, q.pz, 1.4, dt); else { q.mov = false; q.a = q.pa + Math.sin(performance.now() / 2600 + q.px) * 0.5; }
    const lio = I.plan.gente.find(o => o.empezo && o.modo === "pelea" && (o.empezoT = (o.empezoT || 0) + dt) > 4); // otro empezó la pelea: se lo lleva a él
    if (lio && !q.alertaT) { lio.empezo = false; perseguir(q, lio); }
  }
  A.forcejear = () => { // F seguidas: te sueltas
    const G = A.agarre; if (!G) return false; G.f += 0.13; if (window.SND) SND.paso();
    if (G.f >= 1) { G.q.modo = "persigue"; G.q.aturdT = 1.8; G.q.pego = false; G.q.atkT = 0.8; A.agarre = null; I.agarrado = false; flash("¡TE SOLTASTE!", "#9fe07a"); }
    return true;
  };

  // ---------------------------------------------------------------- cada cuadro (lo llama interiores.js)
  A.update = (dt) => {
    enfriar -= dt; comboT -= dt; calma -= dt; A.golpeT = Math.max(0, A.golpeT - dt);
    const J = window.PELEA;
    if (J && calma <= 0 && J.vida < 100 && (regen += dt) > 1) { regen = 0; J.vida = Math.min(100, J.vida + 2); J.pinta && J.pinta(); }
    if (denuncia > 0 && (denuncia -= dt) <= 0) { denuncia = -1; buscado = Math.max(buscado, 1); buscadoT = 40; sub("Alguien llamó a los <b>Carabineros</b>.", 3); }
    for (const q of I.plan.gente) {
      if (q.guardia && !q.sim) { A.simular(q); q.modo = "vigila"; q.px = q.x; q.pz = q.z; q.pa = q.a; }
      if (!q.sim || q.fuera) continue;
      q.aturdT = (q.aturdT || 0) - dt; q.abiertoT = (q.abiertoT || 0) - dt; q.cubreT = (q.cubreT || 0) - dt; q.golpeT = Math.max(0, (q.golpeT || 0) - dt);
      if (q.modo === "caido") { if ((q.timer -= dt) <= 0) { if (q.ko) { q.hp = hpMax(q) * 0.5; q.ko = false; q.modo = q.guardia ? "vigila" : "huye"; q.timer = 8; q.dest = null; } else q.modo = q.guardia ? "persigue" : "pelea"; } continue; }
      if (q.guardia) { guardia(q, dt); if (!I.dentro) return; continue; }
      if (q.modo === "pelea") {
        const dx = I.x - q.x, dz = I.z - q.z, d = Math.hypot(dx, dz); q.atkT -= dt;
        if (vida(q) < 25 && Math.random() < dt * 0.5) { q.modo = "huye"; q.timer = 8; q.dest = null; dice(q, "¡Ya, ya, para!", 2); continue; }
        if (q.aturdT > 0) { q.mov = false; continue; }
        if (d > 1.1) { mover(q, I.x, I.z, d > 5 ? 3.6 : 2.3, dt); continue; }
        q.mov = false; q.a = Math.atan2(dz, dx); A.rival = A.rival || q; if (Math.random() < dt * 0.6) q.cubreT = 0.7;
        if (q.atkT <= 0) { q.atkT = 1.3 + Math.random() * 0.9; q.golpeT = 0.35;
          setTimeout(() => { if (q.modo === "pelea" && I.dentro && Math.hypot(I.x - q.x, I.z - q.z) < 1.7) recibir(q, (q.ropa && q.ropa.flaite ? 7 : 5) + Math.random() * 3); }, 220); }
      } else if (q.modo === "huye") {
        q.timer -= dt; if (!q.dest) { let b = -1; for (let k = 0; k < 14; k++) { const x = 1 + Math.random() * (I.plan.LX - 2), z = 1 + Math.random() * (I.plan.LZ - 2), d = Math.hypot(x - I.x, z - I.z); if (d > b && !I.choca(x, z, 0.3)) { b = d; q.dest = [x, z]; } } }
        if (q.dest && mover(q, q.dest[0], q.dest[1], 3.2, dt) < 0.5) { q.mov = false; q.a = Math.atan2(I.z - q.z, I.x - q.x); }
        if (q.timer <= 0) { q.modo = ""; q.mov = false; }
      } else if (q.modo !== "agarrado") q.mov = false;
    }
    const r = A.rival, vs = r && I.plan.gente.includes(r) && !r.fuera && (r.modo === "pelea" || r.modo === "persigue") && Math.hypot(r.x - I.x, r.z - I.z) < 12; if (r && !vs && r.modo !== "caido") A.rival = null;
    $r.style.display = vs ? "block" : "none";
    if (vs) $r.innerHTML = `${nombre(r)}<div style="width:160px;height:7px;background:#0008;border-radius:4px;margin-top:3px;overflow:hidden"><div style="height:100%;width:${Math.max(0, r.hp / hpMax(r) * 100)}%;background:${r.guardia ? "#ff3d6e" : "#e0483a"}"></div></div>`;
    const G = A.agarre; if (G) { G.f = Math.max(0, G.f - dt * 0.28); $g.innerHTML = `Aprieta ${window.GLIFO ? GLIFO("t", "F") : "<b>F</b>"} seguido para soltarte<div style="height:8px;background:#0008;border-radius:5px;margin-top:7px;overflow:hidden"><div style="height:100%;width:${G.f * 100}%;background:#ffd84a"></div></div>`; }
    $g.style.display = G ? "block" : "none";
  };
  const pegar0 = window.PEGAR; // mando
  window.PEGAR = () => { if (I.dentro) A.pegar(); else if (pegar0) pegar0(); };
})();
