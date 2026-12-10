// Reacciones de conductores (tránsito "a la chilena"), sin violencia gráfica:
// - ROCE (choque leve): el auto frena, toca bocina (ráfaga corta o larga según el genio) y el conductor reclama, sin pelear.
// - CONTRA EL TRÁNSITO: los autos que vienen de frente en su pista te hacen cambio de luces, frenan y tocan bocina.
// - CHOQUE FUERTE o REITERADO: según quién maneja: conductor normal (se baja a reclamar, arranca o llama a los pacos),
//   flaite o "curaito" de noche (se baja a encararte y pelea, pelea.js), Carabineros (choques.js: ¡alto ahí!).
// - BOCINAS: archivos reales si existen en game/sonidos/ (bocina_auto|furgon|bus|camion .mp3/.ogg/.wav); si falta
//   alguno, bocina procedural de dos tonos (Web Audio) con el timbre de cada tipo. Volumen y paneo según distancia y lado.
// - Diálogos: banco por contexto; mazo barajado (no se repite hasta agotarlo), nunca la misma frase seguida en el mismo
//   NPC, globo sobre el auto (vista 3D) + subtítulo, con enfriamiento global para no saturar.
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  // ---------------------------------------------------------------- banco de diálogos
  const DIALOGOS = {
    leve: ["¡Ey, hueón, mira pa' delante!", "¡Cuidado po, socio!", "¿Andai curao o qué, loco?", "¡Puta la hueá, recién lo había lavado!",
      "¡Oye! ¿Te regalaron la licencia?", "¡Fíjate po, compadre!", "¡Me rayaste el auto, hueón!", "¡Con calma po, que esto no es Santiago!",
      "¡Ya po, maneja bien!", "¿Y la distancia, hueón?", "¡Más encima con hielo en la calle, irresponsable!"],
    contra: ["¡Oye, vai contra el tránsito, hueón!", "¡Por el otro lado es la mano!", "¡Te vai a matar, hueón!", "¡Pa' allá no es, compadre!",
      "¿¡Erís gringo o qué!? ¡Por la derecha!", "¡Saca el auto de mi pista!", "¡Contramano, contramano!"],
    noche: ["¿Qué mirai, longi?", "¡No me wei, hermano!", "¡Pásate pa' acá si soi tan choro!", "¡Bájate po, bájate!", "¡Te equivocaste de auto, perkin!",
      "¿Y? ¿Te creí choro?", "¡Ahora sí que te cagaste!"],
    alerta: ["¡Llamen a los pacos, hueón!", "¡Se puso heavy la cosa!", "¡Anoten la patente!", "¿Aló, Carabineros? Hay un loco chocando autos…"],
    huye: ["¡Este está loco, me voy!", "¡Chao, no me meto en atados!", "¿Pa' qué me voy a pelear? ¡Me voy!"],
    chofer: ["¡Oiga, la micro tiene preferencia!", "¡Cuidado, que llevo pasajeros!", "¡Mire por dónde anda, joven!"],
    paco: ["¡Cuidado, señor! ¡Maneje con precaución!", "¡Atento al tránsito, caballero!"],
  };
  const mazos = {};
  function frase(ctx, c) {
    const L = DIALOGOS[ctx]; let m = mazos[ctx];
    if (!m || !m.length) { const ult = m && m.ult; m = mazos[ctx] = L.slice().sort(() => Math.random() - 0.5); if (m[0] === ult && m.length > 1) m.push(m.shift()); }
    let f = m.shift(); if (c && f === c.ultFrase && m.length) { m.push(f); f = m.shift(); }
    m.ult = f; if (c) c.ultFrase = f; return f;
  }
  // globo de diálogo sobre el auto (solo en vista 3D) + subtítulo. Enfriamiento global: 2,2 s (las prioritarias pasan igual).
  let ultDicho = -1e9;
  const globos = [];
  function decir(c, ctx, quien, prio = false) {
    const t = performance.now(); if (!prio && t - ultDicho < 2200) return false; ultDicho = t;
    const f = frase(ctx, c); sub(`<b>${quien}</b>: ${f}`, 3);
    if (c && window.VISTA3D && typeof view !== "undefined" && view > 0) {
      const e = document.createElement("div");
      e.style.cssText = "position:fixed;z-index:6;pointer-events:none;transform:translate(-50%,-100%);max-width:240px;padding:5px 9px;border-radius:10px;background:#fffef6;color:#111;font:bold 13px Arial;box-shadow:0 2px 6px #0008;white-space:normal;text-align:center";
      e.textContent = f; document.body.appendChild(e); globos.push({ e, c, fin: t + 2800 });
    }
    return true;
  }
  (function globosRAF() {
    const t = performance.now();
    for (let i = globos.length - 1; i >= 0; i--) { const g = globos[i], p = t < g.fin && VISTA3D.proyectar(g.c.x, g.c.y, 2.6);
      if (!p) { if (t >= g.fin) { g.e.remove(); globos.splice(i, 1); } else g.e.style.display = "none"; continue; }
      g.e.style.display = "block"; g.e.style.left = p[0] + "px"; g.e.style.top = p[1] + "px"; g.e.style.opacity = Math.min(1, (g.fin - t) / 400); }
    requestAnimationFrame(globosRAF);
  })();

  // ---------------------------------------------------------------- bocinas
  const tipoBocina = (c) => !c ? "auto" : c.serv === "micro" || c.serv === "interurbano" || c.tipo === "bus" || c.tipo === "coach" ? "bus"
    : c.camion || c.serv === "bomberos" || c.serv === "basurero" || c.serv === "aljibe" ? "camion"
    : /van|flatbed|porterDC|sprinter|pickup/.test(c.tipo || "") || c.serv === "samu" ? "furgon" : "auto";
  const TIMBRE = { auto: { f: [420, 525], lp: 2600, at: 0.012, v: 0.16 }, furgon: { f: [350, 440], lp: 2100, at: 0.015, v: 0.17 },
    bus: { f: [178, 224], lp: 1500, at: 0.05, v: 0.22 }, camion: { f: [148, 186], lp: 1300, at: 0.06, v: 0.24 } };
  const PATRON = { toque: [[0, 0.28]], rafaga: [[0, 0.12], [0.19, 0.12], [0.38, 0.16]], largo: [[0, 1.1]], enojado: [[0, 0.11], [0.17, 0.11], [0.36, 0.95]], jugador: [[0, 0.42]] };
  const archivos = {}; // tipo -> undefined (sin probar) | "cargando" | null (no hay) | AudioBuffer
  function cargar(tipo, A) {
    if (archivos[tipo] !== undefined) return; archivos[tipo] = "cargando";
    const exts = ["mp3", "ogg", "wav"];
    (function prueba(i) {
      if (i >= exts.length) { archivos[tipo] = null; return; }
      fetch(`sonidos/bocina_${tipo}.${exts[i]}`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => A.decodeAudioData(b))
        .then(buf => archivos[tipo] = buf).catch(() => prueba(i + 1));
    })(0);
  }
  let recientes = []; // enfriamiento global: máximo 3 bocinas por segundo y 120 ms entre una y otra
  const mudo = () => localStorage.getItem("austral_mudo") === "1";
  function bocina(c, patron = "toque") {
    const S = window.SND, A = S && S._ctx && S._ctx(); if (!A || mudo() || A.state !== "running") return;
    const t = performance.now(), yo = c && c === player.car;
    if (!yo) { if (c && t < (c.bocCD || 0)) return; recientes = recientes.filter(x => t - x < 1000); if (recientes.length >= 3 || (recientes.length && t - recientes.at(-1) < 120)) return;
      recientes.push(t); if (c) c.bocCD = t + 2500 + Math.random() * 1500; }
    // distancia y paneo respecto de quien escucha (el jugador)
    const f = player.car || player; let vol = 1, pan = 0;
    if (c && !yo) { const dx = c.x - f.x, dy = c.y - f.y, d = Math.hypot(dx, dy); if (d > 80) return; vol = Math.max(0.05, 1 - d / 80) ** 1.3;
      let h = (player.car || player).a || 0; try { if (typeof view !== "undefined" && view > 0) { const cam = VISTA3D._dbg().camera, v = new cam.position.constructor(); cam.getWorldDirection(v); h = Math.atan2(v.z, v.x); } } catch (e) {}
      pan = d > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * -Math.sin(h) + dy * Math.cos(h)) / d)) : 0; }
    const tipo = tipoBocina(c), T = TIMBRE[tipo], P = PATRON[patron] || PATRON.toque, tono = c ? (c.bocTono || (c.bocTono = 0.95 + Math.random() * 0.1)) : 1;
    const out = A.createGain(); out.gain.value = vol; const pn = A.createStereoPanner(); pn.pan.value = pan; out.connect(pn); pn.connect(S._master());
    cargar(tipo, A); const buf = archivos[tipo], t0 = A.currentTime + 0.01;
    for (const [ini, dur] of P) {
      const a = t0 + ini, b = a + dur;
      const g = A.createGain(); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(buf instanceof AudioBuffer ? 0.9 : T.v, a + T.at);
      g.gain.setValueAtTime(buf instanceof AudioBuffer ? 0.9 : T.v, b - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, b); g.connect(out);
      if (buf instanceof AudioBuffer) { const s = A.createBufferSource(); s.buffer = buf; s.playbackRate.value = tono; s.connect(g); s.start(a, 0.02); s.stop(b + 0.02); continue; }
      const lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = T.lp; lp.Q.value = 2.5; lp.connect(g);
      for (const fr of T.f) for (const det of [-6, 6]) { // dos bocinas (tono alto y bajo), cada una algo desafinada: suena "de verdad", no a pitito
        const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr * tono; o.detune.value = det;
        if (tipo === "bus" || tipo === "camion") { o.frequency.setValueAtTime(fr * tono * 0.93, a); o.frequency.linearRampToValueAtTime(fr * tono, a + 0.08); } // bocina de aire: entra un poco baja
        o.connect(lp); o.start(a); o.stop(b + 0.02); }
    }
  }
  if (window.SND) { SND.bocinaProcedural = SND.bocina; SND.bocina = (c, patron) => bocina(c === undefined ? player.car : c, patron || (c === player.car || c === undefined ? "jugador" : "toque")); }

  // ---------------------------------------------------------------- quién maneja
  const noche = () => (window.CLIMA ? CLIMA.noche : 0) > 0.5;
  function perfil(c) {
    if (c.serv === "carab" || c.serv === "pdi") return "paco";
    if (c.serv === "micro" || c.serv === "interurbano" || c.serv === "samu" || c.camion) return "chofer";
    if (c.flaite) return "flaite";
    if (c.curao === undefined) c.curao = noche() && Math.random() < 0.22; // de noche hay curaitos al volante
    return c.curao ? "curao" : "normal";
  }
  const nombre = (pf) => ({ paco: "Carabinero", chofer: "Chofer", flaite: "Flaite", curao: "Curaito", normal: "Conductor" })[pf];
  const golpe = (c, n) => { const t = performance.now(); if (t - (c.golpeT || 0) > 25000) c.nGolpes = 0; c.nGolpes = (c.nGolpes || 0) + n; c.golpeT = t; return c.nGolpes; };

  // ---------------------------------------------------------------- choque leve (roce)
  function roce(o, v) {
    if (o.dead || o.reclamo || o.parked) return;
    const pf = perfil(o), n = golpe(o, 1);
    if (n >= 4) return fuerte(o, v, true); // ya van varios: se acabó la paciencia
    o.esperaT = Math.max(o.esperaT || 0, 1.2 + Math.random());
    if (pf === "paco") { decir(o, "paco", "Carabinero"); return; }
    bocina(o, pf === "flaite" || pf === "curao" || n >= 2 ? "enojado" : Math.random() < 0.5 ? "rafaga" : "toque");
    if (Math.random() < 0.8) decir(o, pf === "chofer" ? "chofer" : pf === "flaite" || pf === "curao" ? "noche" : "leve", nombre(pf));
  }
  // ---------------------------------------------------------------- choque fuerte (o el cuarto roce)
  const choqueBase = window.CHOQUES && CHOQUES.choque;
  const choqueOriginal = (o, v) => { const e = window.EVENTO; window.EVENTO = null; try { choqueBase(o, v); } finally { window.EVENTO = e; } }; // el aviso a los curiosos ya lo dio el envoltorio
  function fuerte(o, v, reiterado = false) {
    if (o.dead || o.reclamo) return;
    const pf = perfil(o), n = reiterado ? o.nGolpes : golpe(o, 2);
    if (pf === "paco" || pf === "chofer") { if (pf === "chofer") { bocina(o, "largo"); decir(o, "chofer", "Chofer", true); } return choqueOriginal(o, Math.max(v, 6)); }
    if (pf === "flaite" || pf === "curao") { // se baja a encararte; después de gritar, pelea (pelea.js)
      choqueOriginal(o, Math.max(v, 6)); const p = o.reclamo; if (!p) return;
      p.quien = nombre(pf); p.dialogo = DIALOGOS.noche.slice().sort(() => Math.random() - 0.5); p.pelea = true; return; }
    const r = Math.random();
    if (r < 0.25) { // arranca
      o.arrancaT = 6 + Math.random() * 4; o.esperaT = 0; bocina(o, "largo"); decir(o, "huye", "Conductor", true); return; }
    if ((n >= 4 || v > 11) && r < 0.6) { // alerta a Carabineros: el delito pasa por los testigos (policia.js)
      o.esperaT = 6; bocina(o, "enojado"); decir(o, "alerta", "Conductor", true);
      try { buscado = Math.min(5, Math.max(buscado, 1)); buscadoT = 30; } catch (e) {} return; }
    if (r < 0.4) { bocina(o, "enojado"); o.esperaT = 3; decir(o, "leve", "Conductor", true); return; } // reclama desde el auto
    choqueOriginal(o, Math.max(v, 6)); // se baja a reclamar (choques.js)
  }
  // el que se bajó a encarar: después del segundo grito pasa a pelear (estado "pelea" de pelea.js); el auto lo espera
  const peatonOriginal = window.CHOQUES && CHOQUES.peaton;
  function peaton(p, dt) {
    if (p.pelea && p.fase === "grita") {
      p.encaraT = (p.encaraT || 0) + dt;
      if (player.car && p.n >= 2 && p.timer - dt <= 0) { // sigues arriba del auto: te sigue encarando por la ventana (con frases nuevas)
        if (p.encaraT > 25) { p.pelea = false; p.n = 3; sub(`<b>${p.quien}</b>: ¡Cobarde! ¡Ni te bajai!`, 3); }
        else { p.n = 1; p.dialogo.push(p.dialogo.shift()); }
      } else if (!player.car && p.n >= 1 && Math.hypot(player.x - p.x, player.y - p.y) < 12) { // te bajaste: pelea (pelea.js)
        const o = p.auto; if (o) { o.reclamo = null; o.stun = 0; o.esperaT = 40; }
        p.estado = "pelea"; p.base = null; p.atkT = 0.8; p.guardia = 0; p.timer = 30; p.auto = null;
        sub(`<b>${p.quien}</b>: ${frase("noche", null)}`, 2.5);
        if (window.PELEA) PELEA.rival = p; if (window.EVENTO) EVENTO("pelea", p.x, p.y); return;
      }
    }
    return peatonOriginal(p, dt);
  }
  if (window.CHOQUES) Object.assign(CHOQUES, { choque: (o, v) => { if (window.EVENTO && v > 7) EVENTO("choque", o.x, o.y); fuerte(o, v); }, roce, peaton });

  // ---------------------------------------------------------------- contra el tránsito (cada 0,2 s, solo autos a < 45 m)
  let contraT = 0, enContra = 0;
  setInterval(() => {
    const pc = player.car; if (!pc || pc.dead) { enContra = 0; return; }
    const sp = Math.hypot(pc.vx || 0, pc.vy || 0); if (sp < 4) return;
    const t = performance.now(); let hay = false;
    for (const c of cars) {
      if (!c.npc || c.dead || c.parked || c.persigue || c.carrera || c === pc) continue;
      const dx = pc.x - c.x, dy = pc.y - c.y; if (dx * dx + dy * dy > 2025) continue;
      const fx = Math.cos(c.a), fy = Math.sin(c.a), fr = dx * fx + dy * fy, lat = -dx * fy + dy * fx;
      if (fr < 4 || fr > 42 || Math.abs(lat) > 2.4) continue;                           // estás delante de él, en su pista
      if (Math.cos(pc.a - c.a) > -0.75 || (pc.vx * fx + pc.vy * fy) > -2) continue;      // y vas hacia él
      hay = true; if (t < (c.avisoT || 0)) continue; c.avisoT = t + 6000;
      const pf = perfil(c); c.destelloT = 1.4; c.frenaT = fr < 18 ? 2 : 1.2;
      if (Math.random() < 0.75) bocina(c, pf === "flaite" || pf === "curao" ? "enojado" : fr < 18 ? "largo" : "rafaga");
      if (fr < 28 && t - contraT > 5000 && Math.random() < 0.6) { contraT = t; decir(c, pf === "flaite" || pf === "curao" ? "noche" : "contra", nombre(pf)); }
    }
    enContra = hay ? enContra + 0.2 : Math.max(0, enContra - 0.4);
  }, 200);
  // los destellos se apagan solos
  setInterval(() => { for (const c of cars) if (c.destelloT > 0) c.destelloT -= 0.1; }, 100);

  window.TRANSITO = { DIALOGOS, decir, bocina, perfil, get enContra() { return enContra; } };
})();
