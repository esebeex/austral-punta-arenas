// TACO: si te quedas parado tapando la pista, la gente se aburre.
//  Conductores detrás: bocinazo → reclamo → puteada → te adelantan (o se bajan a encararte, según el genio).
//  Carabineros a la vista: bocina policial + "avance" → último aviso con baliza → te detienen por obstruir el tránsito.
//  Si pasa mucho rato y no hay patrulla, alguien llama y mandan una.
//  No molesta cuando esperas con razón: luz roja, autos detenidos delante, control de Carabineros, o bien orillado.
"use strict";
(() => {
  const T = window.TRANSITO; if (!T) return;
  Object.assign(T.DIALOGOS, {
    taco1: ["¡Oye, ya po, avanza!", "¡Ya po, muévete!", "¿Se te quedó en pana o qué?", "¡Dale po, dale!", "¡Avanza po, compadre, que voy atrasado!", "¡Oiga! ¿Va a avanzar o no?", "¡Ya po, si no tengo todo el día!"],
    taco2: ["¡Oye, yapo, avanza weón!", "¿Por qué te quedai parao, weón?", "¡Tai dando jugo!", "¡Muévete, saco de weas!", "¡Puta que soi pavo, avanza!", "¡Oye aweonao, estai tapando la calle!", "¡Córrete po, weón, córrete!", "¿Te quedaste dormido, aweonao?", "¡Oríllate si vai a estar parao!", "¡Tai puro dando jugo, loco!"],
    tacoVerde: ["¡Está en verde po!", "¡Verde, verde! ¡Dale!", "¡Más verde no se va a poner, weón!", "¡Oye, dormilón, la luz!"],
    tacoPasa: ["¡Aprende a manejar, pavo!", "¡Anda a estacionarte a tu casa!", "¡Tremendo taco que dejaste, weón!", "¡Ándate pa' la casa!", "¡Permiso po, dueño de la calle!"],
    tacoMicro: ["¡Oiga, tengo que cumplir horario!", "¡La micro va llena, avance!", "¡Corra el auto, caballero, que voy atrasado!"],
    tacoPie: ["¡Sale de la calle, loco!", "¡Oye, te van a atropellar!", "¡Súbete a la vereda, weón!", "¿Querí que te pase por encima?"],
    tacoVecino: ["¡Ya po, si están metiendo boche!", "¡Córranse, que hay guagua durmiendo!", "Mira el medio taco que dejó este…"],
    tacoPaco1: ["¡Conductor, avance, por favor! Está obstruyendo el tránsito.", "¡Circule, circule! No puede detenerse ahí.", "¡Mueva el vehículo, por favor!"],
    tacoPaco2: ["¡Último aviso! ¡Mueva el vehículo o será detenido!", "¡Le estoy hablando, conductor! ¡Avance ahora!"],
    tacoPaco3: ["¡Ya, se acabó! Queda detenido por obstruir el tránsito.", "¡Apague el motor! Nos acompaña a la comisaría."],
  });
  const E = { t: 0, bloq: false, primero: null, espera: 0, nivelP: 0, tP: 0, llamado: false, vecinoT: 8, verde: false, ultimo: null }, PIE = { x: 0, y: 0, vx: 0, vy: 0, a: 0, pie: true };
  const hyp = Math.hypot, azar = (a, b) => a + Math.random() * (b - a), bocina = (c, p) => window.SND && SND.bocina(c, p);
  const genio = (c) => c.genio || (c.genio = { flaite: 1.7, curao: 1.3, chofer: 1.15, normal: azar(0.75, 1.3), paco: 1 }[T.perfil(c)] || 1);
  const quien = (c) => ({ chofer: "Chofer", flaite: "Flaite", curao: "Curaito" })[T.perfil(c)] || "Conductor";

  function obstaculo() { // lo que está tapando: tu auto, el auto que dejaste botado en la pista, o tú mismo a pie
    const c = player.car; if (c) { E.ultimo = c; c.tapa = false; return c.dead || c.tipo === undefined ? null : c; }
    const u = E.ultimo; if (u) { if (!cars.includes(u) || u.npc || u.dead || hyp(u.x - player.x, u.y - player.y) > 90) { u.tapa = false; E.ultimo = null; } else { u.tapa = enCalzada(u.x, u.y, -1.15); if (u.tapa) return u; } }
    PIE.x = player.x; PIE.y = player.y; return PIE; }
  const semaforo = (c, o) => { const sg = nodeSig.get(c.to); if (!sg || sg.k !== "S") return null; const A = GN[c.from], B = GN[c.to]; if (hyp(B[0] - o.x, B[1] - o.y) > 26) return null; return luz(sg, Math.abs(B[1] - A[1]) > Math.abs(B[0] - A[0])); };

  // adelantar: se abre lo justo para pasar. En doble sentido por la izquierda si no viene nadie; en un sentido, por el lado con espacio
  function puedePasar(c, o) {
    const uni = ONEWAY.has(c.from + "," + c.to), [lx, ly] = lanePos(c), fx = Math.cos(c.a), fy = Math.sin(c.a), lat = -(o.x - lx) * fy + (o.y - ly) * fx, izq = lat - 2.25, der = lat + 2.25;
    const op = uni ? [izq, der].filter((q) => Math.abs(q) <= 1.9).sort((a, b) => Math.abs(a) - Math.abs(b)) : izq > -4.2 ? [izq] : []; if (!op.length || (c.L || 4) > 8) return null;
    for (const q of cars) { if (q === c || q === o || q.dead || q.parked) continue; const dx = q.x - c.x, dy = q.y - c.y, f = dx * fx + dy * fy, l = -dx * fy + dy * fx; if (f > 1 && f < 38 && Math.abs(l - op[0]) < 2.2) return null; } return op[0]; }

  function update(dt) {
    if (window.EN_INTERIOR || window.MENU_ABIERTO || window.TALLER_CAM) return; const o = obstaculo(); if (!o) return reset(dt);
    const v = player.car === o ? hyp(o.vx, o.vy) : 0, ctl = window.FISCALIZA && FISCALIZA.control;
    if (v > 1.4 || !enCalzada(o.x, o.y, o.pie ? -0.3 : -1.15) || (ctl && hyp(ctl.x - o.x, ctl.y - o.y) < 45) || (o.estac && o.parked)) return reset(dt);
    // ¿quién espera detrás?
    let pri = null, bd = 99; const cola = []; for (const c of cars) { if (!c.npc || c.dead || c.persigue || c.carrera || c.pasaT > 0 || c === o || c.stun > 0) continue; const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy > 2000) continue; const fx = Math.cos(c.a), fy = Math.sin(c.a), f = dx * fx + dy * fy;
      if (f < 2 || f > 42 || Math.abs(-dx * fy + dy * fx) > 2.7 || (c.cur || 0) > 1.3) continue; if (!o.pie && Math.cos(c.a - o.a) < -0.6 && f > 14) continue; cola.push(c); if (f < bd) { bd = f; pri = c; } }
    if (pri && bd > 15) pri = null; E.primero = pri;
    // razones válidas para estar parado
    if (!o.pie) { const fx = Math.cos(o.a), fy = Math.sin(o.a); for (const c of cars) { if (c === o || c.dead || c.parked) continue; const dx = c.x - o.x, dy = c.y - o.y, f = dx * fx + dy * fy; if (f > 2 && f < 11 && Math.abs(-dx * fy + dy * fx) < 2 && hyp(c.vx || 0, c.vy || 0) < 1.5 && Math.cos(c.a - o.a) > 0.5) return reset(dt); } }
    const sem = pri && !o.pie ? semaforo(pri, o) : null; if (sem && sem !== "g") { E.verde = true; E.t = 0; for (const c of cola) c.tacoT = 0; E.bloq = false; return; }
    if (sem === "g" && E.verde) { E.verde = false; if (pri) pri.tacoT = 1.2 * genio(pri); pri.verde = true; } // recién dio verde: menos paciencia
    E.t += dt; E.bloq = !!pri || E.t > 10; if (pri) E.espera += dt;
    for (const c of cola) reclama(c, o, dt, c === pri);
    if (pri && (E.vecinoT -= dt) <= 0) { E.vecinoT = azar(14, 24); const g = (window.gente || []).find((p) => !p.perro && p.estado === "camina" && hyp(p.x - o.x, p.y - o.y) < 16); if (g) T.decir(g, "tacoVecino", "Vecino"); }
    policia(o, dt, cola);
  }
  function reclama(c, o, dt, primero) {
    const pf = T.perfil(c); if (pf === "paco") return; c.tacoT = (c.tacoT || 0) + dt * genio(c) * (primero ? 1 : 0.55); const t = c.tacoT, n = c.tacoN || 0, ctx = o.pie ? "tacoPie" : pf === "chofer" ? "tacoMicro" : null;
    if (n === 0 && t > 3) { c.tacoN = 1; bocina(c, "toque"); if (c.verde) { c.verde = false; T.decir(c, "tacoVerde", quien(c)); } }
    else if (n === 1 && t > 6) { c.tacoN = 2; bocina(c, "rafaga"); c.destelloT = 1; if (primero) T.decir(c, ctx || "taco1", quien(c), true); }
    else if (n === 2 && t > 10) { c.tacoN = 3; bocina(c, "enojado"); if (primero || Math.random() < 0.4) T.decir(c, ctx || "taco2", quien(c), primero); }
    else if (n === 3 && t > 14.5) { c.tacoN = 4; bocina(c, "largo"); c.destelloT = 1.5; if (primero) T.decir(c, ctx || "taco2", quien(c), true); }
    else if (n >= 4 && t > 18 && (c.tacoR = (c.tacoR ?? 0) - dt) <= 0) { c.tacoR = azar(3, 5.5);
      if (primero && !o.pie) { const bravo = (pf === "flaite" || pf === "curao" || Math.random() < 0.12) && !c.bajoT && window.CHOQUES; // el choro se baja; el resto te adelanta
        if (bravo && player.car === o && Math.random() < 0.6) { c.bajoT = true; c.tacoT = 0; c.tacoN = 1; const n0 = gente.length; CHOQUES.peaton && bajarse(c, pf); if (gente.length > n0) return; }
        const p = puedePasar(c, o); if (p !== null) { c.pasaT = 9; c.pasaA = o; c.latD = p; c.esperaT = 0; bocina(c, "largo"); T.decir(c, "tacoPasa", quien(c), true); c.tacoT = 0; c.tacoN = 0; return; } }
      bocina(c, Math.random() < 0.5 ? "enojado" : "largo"); if (primero && Math.random() < 0.7) T.decir(c, ctx || "taco2", quien(c)); }
  }
  function bajarse(c, pf) { // se baja a encararte por la ventana (estado "reclama" de choques.js)
    const p = { x: c.x + Math.sin(c.a) * 1.6, y: c.y - Math.cos(c.a) * 1.6, a: c.a, ropa: c.flaite && window.ropaFlaite ? ropaFlaite() : ropaNueva(), estado: "reclama", fase: "baja", timer: 0.8, auto: c, walk: 0, spd: 1.9, dialogo: T.DIALOGOS.taco2.slice().sort(() => Math.random() - 0.5), quien: quien(c), sinVereda: true }; if (pf === "flaite" || pf === "curao") p.pelea = true; gente.push(p); c.reclamo = p; c.stun = 60; }

  // ---------------------------------------------------------------- Carabineros
  function policia(o, dt, cola) {
    if (buscado > 0) { E.nivelP = 0; // ya te van a detener: si sigues parado, se baja y te lleva
      if (E.arresto && E.unidad) { const d = hyp(E.unidad.x - o.x, E.unidad.y - o.y); if (E.unidad.dead || hyp(o.x - E.ax, o.y - E.ay) > 7) { E.arresto = 0; return; } if (d < 16 && (E.arresto -= dt) <= 0) { E.arresto = 0; detener(); } } return; }
    E.arresto = 0; if (!E.bloq) return; let u = null, d0 = 55; for (const c of cars) { if (c.serv !== "carab" || c.dead || !c.npc || c.control) continue; const d = hyp(c.x - o.x, c.y - o.y); if (d < d0 && aLaVista(c.x, c.y, o.x, o.y)) { d0 = d; u = c; } }
    if (!u) { if (E.espera > 30 && !E.llamado && cola.length) { E.llamado = true; pedir(o); } return; }
    if (u !== E.unidad && E.nivelP === 0) { E.unidad = u; E.tP = 0; } E.tP += dt; const t = E.tP;
    if (E.nivelP === 0 && t > 4) { E.nivelP = 1; E.tP = 0; aviso(u, "tacoPaco1", "bocinaPol"); }
    else if (E.nivelP === 1 && t > 7) { E.nivelP = 2; E.tP = 0; u.balizaT = 25; u.balizaOn = true; aviso(u, "tacoPaco2", "yelp"); flash("ÚLTIMO AVISO", "#6ea8ff"); }
    else if (E.nivelP === 2 && t > 7) { E.nivelP = 0; E.tP = -20; aviso(u, "tacoPaco3", "yelp"); POLI.denunciado = true; POLI.conoce = true; POLI.vistoT = 0; POLI.zona = { x: o.x, y: o.y }; buscado = Math.max(1, buscado); buscadoT = 30; patrullar(u); E.arresto = 6; E.ax = o.x; E.ay = o.y; } // llega a tu lado y te detiene (vida.js); si arrancas, persecución
    else if (E.nivelP > 0 && (E.bP = (E.bP || 0) - dt) <= 0) { E.bP = 3.2; if (window.CARAB_AUDIO) CARAB_AUDIO.emitir(u, "bocinaPol"); } }
  function aviso(u, ctx, son) { if (window.CARAB_AUDIO) { CARAB_AUDIO.emitir(u, son); setTimeout(() => CARAB_AUDIO.emitir(u, "altavoz"), 500); } T.decir(u, ctx, "Carabineros", true); E.bP = 3.5; }
  function pedir(o) { // nadie de Carabineros cerca: un conductor llama
    sub("📱 Un conductor está llamando a Carabineros por el taco…", 3.5); const n = nearestNode(o.x, o.y, 300); if (n < 0) return; let u = null, d0 = 700; for (const c of cars) if (c.serv === "carab" && c.npc && !c.dead && !c.persigue && !c.control) { const d = hyp(c.x - o.x, c.y - o.y); if (d < d0) { d0 = d; u = c; } }
    const ir = (c) => { const r = rutaPoli(c.to, n); if (!r) return false; c.rutaN = r; c.spd = 15; c.balizaT = 90; c.balizaOn = true; return true; };
    if (u && ir(u)) return; POLI.nodo = n; const c = aparecerPatrulla(o); if (c) { soltarPatrulla(c); ir(c); } }
  function reset(dt) { E.t = 0; E.bloq = false; E.primero = null; E.espera = Math.max(0, E.espera - dt * 3); if (E.espera <= 0) E.llamado = false; E.calma = (E.calma || 0) + dt; if (E.nivelP && (E.seVa = (E.seVa || 0) + dt) > 2.5) { E.seVa = 0; E.nivelP = 0; E.tP = -5; if (E.unidad && !E.unidad.persigue) sub("<b>Carabineros</b>: Gracias. Circule con precaución.", 2.5); }
    if (E.calma > 1) { E.calma = 0; for (const c of cars) if (c.tacoT > 0) { c.tacoT = Math.max(0, c.tacoT - 2); if (!c.tacoT) { c.tacoN = 0; c.tacoR = 0; } } } }
  const u0 = VIDA.update, h0 = VIDA.hud; VIDA.update = (dt) => { u0(dt); update(dt); };
  VIDA.hud = () => h0() + (E.bloq && E.primero && E.t > 5 ? `<span style="color:#ffb347">📢 Estás tapando el tránsito</span><br>` : "");
  window.TACO = { E, puedePasar };
})();
