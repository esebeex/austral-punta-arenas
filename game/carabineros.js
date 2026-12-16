// Carabineros: audio policial por proximidad, balizas por estado, sector rojo de búsqueda y medidor de detección.
// (Sin violencia gráfica: la gente cae o huye.)
//  AUDIO: hasta 2 sirenas posicionales (volumen por distancia, paneo estéreo según la cámara, Doppler suave al pasar,
//   filtro si estás adentro) + sonidos cortos con pausa mínima: bocina policial (dos tonos graves, distinta a la civil),
//   "yelp" de advertencia, chasquido de altoparlante/radio, hi-lo de fiscalización y bip de Seguridad Ciudadana.
//   Todo pasa por el volumen general del juego (K silencia).
//  BALIZAS: verde = patrullaje · verde/rojo alternado = búsqueda en el sector · rojo = persecución (te tienen a la vista).
//  SECTOR: con búsqueda sin contacto visual, círculo rojo en el minimapa y en el mapa grande (donde recorren).
//  MEDIDOR: arco arriba al centro que se llena mientras un Carabinero te ve en falta (o te reconoce si te buscan);
//   el triángulo indica desde dónde te miran. Lleno = llamado de atención o persecución.
"use strict";
(() => {
  const ahora = () => performance.now() / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dentro = () => !!((window.INTERIOR && INTERIOR.dentro) || (window.CASINO && CASINO.dentro) || window.EN_INTERIOR);
  const oyente = () => { const f = player.car || player, yaw = player.car ? player.car.a : (typeof look !== "undefined" ? look.yaw : player.a); return { x: f.x, y: f.y, vx: f.vx || 0, vy: f.vy || 0, yaw }; };
  function espacial(x, y) { const L = oyente(), dx = x - L.x, dy = y - L.y, d = Math.hypot(dx, dy) || 0.001;
    return { d, pan: clamp((dx * -Math.sin(L.yaw) + dy * Math.cos(L.yaw)) / d, -1, 1) * 0.85, ux: dx / d, uy: dy / d, L }; }
  let A = null, M = null, voces = [];
  // --- audio real de Carabineros (grabaciones del usuario, game/assets/sonido/carabineros/): bocina de escolta
  // (llamar la atención), bocina para pedir el paso (despejar tránsito) y sirena de persecución. Se precargan una
  // vez que hay AudioContext; mientras tanto (y si por algo no cargan) todo sigue sonando con el sintetizador de
  // abajo, así que nunca queda mudo. La sirena de persecución reemplaza en caliente a las 2 voces osciladoras una
  // vez lista (mismo cableo de pan/filtro/ganancia, solo cambia la fuente).
  const ARCH = { escolta: "assets/sonido/carabineros/bocina_escolta.mp3", pedirPaso: "assets/sonido/carabineros/bocina_pedir_paso.mp3", persecucion: "assets/sonido/carabineros/sirena_persecucion.mp3" };
  const bufs = {};
  function precargarArchivos() {
    for (const k in ARCH) { if (k in bufs) continue; bufs[k] = null;
      fetch(ARCH[k]).then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b)).then(d => { bufs[k] = d; if (k === "persecucion") voces.forEach(usarSirenaReal); }).catch(() => { delete bufs[k]; }); }
  }
  function usarSirenaReal(v) { // cambia la voz osciladora por la grabación real, una vez cargada (loop, mismo cableo)
    if (v.usaReal || !bufs.persecucion) return;
    const s = A.createBufferSource(); s.buffer = bufs.persecucion; s.loop = true;
    try { v.o.disconnect(); v.lfo.disconnect(); } catch (e) {}
    s.connect(v.f); s.start(); v.real = s; v.usaReal = true;
  }
  function reproducirArchivo(nombre, fuente, vol = 1) { // sonido corto posicional desde un archivo real (fallback: false)
    const buf = bufs[nombre]; if (!buf || !ctx() || A.state !== "running") return false;
    const E = espacial(fuente.x, fuente.y); if (E.d > 260) return false;
    const v = Math.pow(1 - E.d / 260, 1.6) * vol * (dentro() ? 0.35 : 1);
    const s = A.createBufferSource(); s.buffer = buf; const p = A.createStereoPanner(); p.pan.value = E.pan;
    const lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = dentro() ? 650 : 2600 + 4000 * (1 - E.d / 260);
    const g = A.createGain(); g.gain.value = v;
    s.connect(lp); lp.connect(g); g.connect(p); p.connect(M); s.start(0);
    s.onended = () => { try { s.disconnect(); lp.disconnect(); g.disconnect(); p.disconnect(); } catch (e) {} };
    return true;
  }
  function ctx() { if (A) return A; if (!window.SND || !SND._ctx) return null; A = SND._ctx(); M = SND._master(); if (!A || !M) { A = null; return null; }
    for (let i = 0; i < 2; i++) { // voces de sirena posicionales
      const o = A.createOscillator(), lfo = A.createOscillator(), lg = A.createGain(), f = A.createBiquadFilter(), g = A.createGain(), p = A.createStereoPanner();
      o.type = "square"; o.frequency.value = 950; lfo.type = "triangle"; lfo.frequency.value = 0.4; lg.gain.value = 330; lfo.connect(lg); lg.connect(o.frequency);
      f.type = "lowpass"; f.frequency.value = 2200; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(p); p.connect(M); o.start(); lfo.start();
      voces.push({ o, lfo, f, g, p, c: null, dop: 1, usaReal: false, real: null }); }
    precargarArchivos();
    return A; }
  // --- sonidos cortos posicionales con pausas (por unidad y global)
  const cd = new WeakMap(); let globalT = 0, activos = 0;
  const PAUSA = { bocinaPol: 2.5, pedirPaso: 3, yelp: 4, altavoz: 3, hilo: 6, segciu: 4, radio: 14 };
  function emitir(fuente, tipo, fuerza = 1) {
    if (!ctx() || A.state !== "running") return false; const t = ahora();
    const m = cd.get(fuente) || {}; if (t < (m[tipo] || 0) || t < globalT || activos >= 4) return false;
    m[tipo] = t + (PAUSA[tipo] || 2); cd.set(fuente, m); globalT = t + 0.35;
    if (tipo === "bocinaPol" && reproducirArchivo("escolta", fuente, 0.6 * fuerza)) return true; // grabación real si ya cargó
    if (tipo === "pedirPaso") { if (reproducirArchivo("pedirPaso", fuente, 0.6 * fuerza)) return true; tipo = "bocinaPol"; } // sin archivo listo: la bocina sintética de abajo
    const E = espacial(fuente.x, fuente.y); if (E.d > 260) return false;
    const vol = Math.pow(1 - E.d / 260, 1.6) * 0.32 * fuerza * (dentro() ? 0.35 : 1), t0 = A.currentTime;
    const p = A.createStereoPanner(); p.pan.value = E.pan; const lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = dentro() ? 650 : 2600 + 4000 * (1 - E.d / 260);
    lp.connect(p); p.connect(M); activos++; setTimeout(() => { activos--; try { p.disconnect(); } catch (e) {} }, 2500);
    const tono = (f0, f1, ini, dur, forma = "square", v = vol) => { const o = A.createOscillator(), g = A.createGain(); o.type = forma; o.frequency.setValueAtTime(f0, t0 + ini); if (f1) o.frequency.linearRampToValueAtTime(f1, t0 + ini + dur);
      g.gain.setValueAtTime(0.0001, t0 + ini); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + ini + 0.015); g.gain.setValueAtTime(Math.max(0.0002, v), t0 + ini + dur - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur);
      o.connect(g); g.connect(lp); o.start(t0 + ini); o.stop(t0 + ini + dur + 0.02); };
    const ruido = (ini, dur, fr, v) => { const s = A.createBufferSource(); s.buffer = SND._ruido(); const bp = A.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = fr; bp.Q.value = 1.5; const g = A.createGain();
      g.gain.setValueAtTime(v, t0 + ini); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + dur); s.connect(bp); bp.connect(g); g.connect(lp); s.start(t0 + ini, Math.random()); s.stop(t0 + ini + dur + 0.02); };
    if (tipo === "bocinaPol") { tono(262, 0, 0, 0.28); tono(330, 0, 0, 0.28, "sawtooth", vol * 0.6); tono(262, 0, 0.36, 0.42); tono(330, 0, 0.36, 0.42, "sawtooth", vol * 0.6); } // "buuap buuaap"
    if (tipo === "yelp") for (let i = 0; i < 3; i++) { tono(720, 1550, i * 0.3, 0.15); tono(1550, 720, i * 0.3 + 0.15, 0.15); }
    if (tipo === "altavoz") { ruido(0, 0.12, 1800, vol * 0.8); tono(1900, 0, 0.12, 0.05, "sine", vol * 0.5); }
    if (tipo === "hilo") for (let i = 0; i < 4; i++) tono(i % 2 ? 770 : 960, 0, i * 0.32, 0.3, "square", vol * 0.8);
    if (tipo === "segciu") { tono(1250, 0, 0, 0.1, "square", vol * 0.6); tono(1250, 0, 0.16, 0.1, "square", vol * 0.6); }
    if (tipo === "radio") { ruido(0, 0.08, 2400, vol * 0.35); ruido(0.5, 0.25, 1500, vol * 0.2); tono(1100, 0, 0.85, 0.04, "sine", vol * 0.3); }
    return true;
  }
  window.CARAB_AUDIO = { emitir,
    // corte duro de las 2 voces de sirena (sintética o grabación real): a 0 sin rampa, y se olvida del auto que
    // seguían para que la próxima vuelta de bucle() no las vuelva a prender de inmediato si ese auto sigue con
    // sirena encendida cerca (lo llama stopAllGameplayAudio, sonido.js, al arrestarte).
    pararTodo() { if (!A) return; const t = A.currentTime;
      for (const v of voces) { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(0, t); v.c = null; } } };
  // bocina de patrullas y Seguridad Ciudadana: la policial (los civiles siguen con transito.js)
  if (window.SND) { const b0 = SND.bocina; SND.bocina = (c, pat) => (c && (c.serv === "carab" || c.serv === "segciu")) ? emitir(c, c.serv === "carab" ? "bocinaPol" : "segciu") : b0(c, pat); }
  // frases de Carabineros / controles: altoparlante, yelp y hi-lo
  if (window.TRANSITO) { const d0 = TRANSITO.decir;
    TRANSITO.decir = (c, ctxD, quien, prio) => { const ok = d0(c, ctxD, quien, prio); if (ok && c) {
      if (ctxD === "carabAviso") { emitir(c, "altavoz"); emitir(c, "yelp", 0.8); }
      else if (ctxD === "carabSigue") { emitir(c, "yelp"); emitir(c, "bocinaPol"); }
      else if (ctxD === "control") { emitir(c, "hilo"); emitir(c, "altavoz"); }
      else if (ctxD === "aprobado") emitir(c, "altavoz", 0.7);
      else if (ctxD === "segAviso") emitir(c, "segciu"); } return ok; }; }

  // --- estados de las balizas y bucle de audio
  let busPrev = 0, ultT = performance.now();
  function estadoDe(c) {
    if (c.serv !== "carab") return null;
    if (buscado > 0 && c.persigue && window.POLI && POLI.conoce) return "rojo";
    if (buscado > 0 && (c.persigue || (POLI.zona && Math.hypot(c.x - POLI.zona.x, c.y - POLI.zona.y) < 320))) return "mixto";
    return "verde";
  }
  function bucle() {
    const t = performance.now(), dt = Math.min(0.1, (t - ultT) / 1000); ultT = t;
    for (const c of cars) if (c.serv === "carab" && !c.dead) { c.balizaEstado = estadoDe(c); if (c.balizaEstado === "mixto") c.balizaOn = true; }
    if (ctx()) {
      const L = oyente(), cand = cars.filter(c => c.sirena && !c.dead).map(c => [c, Math.hypot(c.x - L.x, c.y - L.y)]).filter(q => q[1] < 350).sort((a, b) => a[1] - b[1]).slice(0, 2);
      voces.forEach((v, i) => { const q = cand[i], now = A.currentTime;
        if (!q) { v.g.gain.setTargetAtTime(0, now, 0.25); v.c = null; return; }
        const [c, d] = q, E = espacial(c.x, c.y); if (v.c !== c) { v.c = c; v.dop = 1; }
        const vr = ((c.vx || 0) - L.vx) * E.ux + ((c.vy || 0) - L.vy) * E.uy; // >0 se aleja
        v.dop += (clamp(343 / (343 + vr * 1.6), 0.9, 1.1) - v.dop) * Math.min(1, dt * 4);
        if (v.usaReal) v.real.playbackRate.setTargetAtTime(v.dop, now, 0.08); // grabación real: Doppler por velocidad de reproducción
        else { v.o.detune.setTargetAtTime(1200 * Math.log2(v.dop), now, 0.08); v.lfo.frequency.setTargetAtTime(d < 45 ? 3.2 : 0.4, now, 0.3); } // sintetizador: cerca = yelp rápido
        const vol = Math.pow(1 - d / 350, 1.7) * (player.car ? 0.085 : 0.12) * (dentro() ? 0.3 : 1) * (i ? 0.6 : 1);
        v.g.gain.setTargetAtTime(vol, now, 0.12); v.p.pan.setTargetAtTime(E.pan, now, 0.08);
        v.f.frequency.setTargetAtTime(dentro() ? 600 : 1400 + 2200 * (1 - d / 350), now, 0.2); });
      // despejar tránsito: patrulla con sirena trabada detrás de un auto → bocina pidiendo el paso
      for (const c of cars) if (c.sirena && !c.dead && Math.hypot(c.vx || 0, c.vy || 0) < 4) { const fx = Math.cos(c.a), fy = Math.sin(c.a);
        if (cars.some(o => o !== c && !o.dead && Math.hypot(o.x - c.x, o.y - c.y) < 12 && ((o.x - c.x) * fx + (o.y - c.y) * fy) > 2)) emitir(c, "pedirPaso"); }
      // patrulla en movimiento cerca: radio de la patrulla de vez en cuando
      for (const c of cars) if (c.serv === "carab" && !c.dead && !c.sirena && Math.hypot(c.x - L.x, c.y - L.y) < 35 && Math.random() < dt * 0.15) emitir(c, "radio", 0.8);
    }
    // te empiezan a buscar o sube la búsqueda: yelp de la patrulla más cercana
    const b = typeof buscado !== "undefined" ? buscado : 0;
    if (b > busPrev) { const L = oyente(); let m = null, md = 400; for (const c of cars) if (c.serv === "carab" && !c.dead) { const d = Math.hypot(c.x - L.x, c.y - L.y); if (d < md) { md = d; m = c; } } if (m) emitir(m, "yelp"); }
    busPrev = b;
    detectarBuscado(dt); pintarMedidor(dt);
    requestAnimationFrame(bucle);
  }

  // --- MEDIDOR de detección (arco semicircular + triángulo direccional)
  const DET = window.DETEC = { nivel: 0, fuente: null, modo: "aviso", t: 0, reportar(u, n, modo) { if (n >= this.nivel || ahora() - this.t > 0.4 || this.fuente === u) { this.nivel = n; this.fuente = u; this.modo = modo; this.t = ahora(); } } };
  // te buscan sin que te tengan a la vista: si una patrulla te mira un rato (según tu disfraz), te reconoce
  const expB = new WeakMap();
  function detectarBuscado(dt) {
    if (!(buscado > 0) || !window.POLI || POLI.conoce || dentro()) return;
    const f = player.car || player, D = POLI.desc || {}, RJ = window.ROPA_JUGADOR || {};
    let k = player.car ? (D.auto && D.auto.ref === player.car ? 1 : D.auto && D.auto.tipo === player.car.tipo && D.auto.col === player.car.col ? 0.55 : 0.12)
      : (RJ.jacket === D.jacket ? 0.8 : 0.22) * (RJ.cara ? 0.6 : 1);
    for (const c of cars) { if (c.serv !== "carab" || c.dead) continue; const d = Math.hypot(c.x - f.x, c.y - f.y);
      let e = expB.get(c) || 0;
      if (d < 55 && typeof aLaVista === "function" && aLaVista(c.x, c.y, f.x, f.y)) { e = Math.min(1, e + dt * k * (d < 25 ? 0.9 : 0.5)); DET.reportar(c, e, "busqueda");
        if (e >= 1) { e = 0; POLI.conoce = true; POLI.vistoT = 0; POLI.zona = { x: f.x, y: f.y }; flash("¡TE VIERON!", "#6dff9a"); emitir(c, "yelp"); c.balizaEstado = "rojo"; } }
      else e = Math.max(0, e - dt * 0.35);
      expB.set(c, e); }
  }
  const $med = document.createElement("div");
  $med.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);width:170px;height:96px;z-index:5;pointer-events:none;opacity:0;transition:opacity .25s";
  $med.innerHTML = `<svg width="170" height="96" viewBox="0 0 170 96"><path d="M15 85 A70 70 0 0 1 155 85" fill="none" stroke="#0009" stroke-width="11" stroke-linecap="round"/>
    <path id="medArco" d="M15 85 A70 70 0 0 1 155 85" fill="none" stroke="#ffb347" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/>
    <g id="medTri"><path d="M0 -9 L7 4 L-7 4 Z" fill="#fff" stroke="#000" stroke-width="1.5"/></g>
    <text id="medTxt" x="85" y="80" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="11" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">TE ESTÁN VIENDO</text></svg>`;
  document.body.appendChild($med);
  const $arco = $med.querySelector("#medArco"), $tri = $med.querySelector("#medTri"), $txt = $med.querySelector("#medTxt");
  let visN = 0;
  function pintarMedidor(dt) {
    const tapa = (typeof celAbierto !== "undefined" && celAbierto) || window.MENU_ABIERTO || (document.getElementById("mapa") || {}).style?.display === "block";
    const vivo = ahora() - DET.t < 0.7 && DET.nivel > 0.02;
    visN += ((vivo ? DET.nivel : 0) - visN) * Math.min(1, dt * 6);
    $med.style.opacity = !tapa && (vivo || visN > 0.03) ? 1 : 0; if (visN < 0.01) return;
    const col = DET.modo === "busqueda" ? (visN > 0.7 ? "#ff3b3b" : "#ff8a3a") : (visN > 0.7 ? "#ff6a3a" : "#ffb347");
    $arco.setAttribute("stroke-dasharray", `${(visN * 100).toFixed(1)} 100`); $arco.setAttribute("stroke", col);
    $txt.textContent = DET.modo === "busqueda" ? "TE ESTÁN RECONOCIENDO" : "CARABINEROS TE OBSERVA";
    const u = DET.fuente; if (u) { const E = espacial(u.x, u.y), fwd = Math.cos(E.L.yaw) * E.ux + Math.sin(E.L.yaw) * E.uy, rel = Math.atan2(E.pan / 0.85, fwd); // 0 = al frente
      const a = clamp(rel, -Math.PI / 2, Math.PI / 2), detras = Math.abs(rel) > Math.PI / 2, x = 85 + Math.sin(a) * 70, y = 85 - Math.cos(a) * 70;
      $tri.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a * 180 / Math.PI + (detras ? 180 : 0)).toFixed(0)})`);
      $tri.firstChild.setAttribute("fill", detras ? "#ff3b3b" : "#fff"); }
  }

  // --- SECTOR ROJO de búsqueda (minimapa y mapa grande)
  const RADIO_SECTOR = 230;
  const sector = () => (buscado > 0 && window.POLI && !POLI.conoce && POLI.zona) ? POLI.zona : null;
  if (window.VIDA) { const m0 = VIDA.mini; VIDA.mini = (px, py) => { const z = sector();
      if (z) { const S = 0.14, R = 110, pul = 0.5 + 0.5 * Math.sin(performance.now() / 300); mctx.save(); mctx.beginPath(); mctx.arc(R, R, R - 2, 0, 7); mctx.clip();
        mctx.beginPath(); mctx.arc(R + (z.x - px) * S, R + (z.y - py) * S, RADIO_SECTOR * S, 0, 7); mctx.fillStyle = `rgba(255,40,40,${0.18 + 0.1 * pul})`; mctx.fill();
        mctx.lineWidth = 2; mctx.strokeStyle = "rgba(255,60,60,.85)"; mctx.stroke(); mctx.restore(); }
      m0(px, py); }; }
  window.CARAB_MAPA = (g, X, Y, k) => { const z = sector(); if (!z) return; const pul = 0.5 + 0.5 * Math.sin(performance.now() / 300);
    g.beginPath(); g.arc(X(z.x), Y(z.y), Math.max(14, RADIO_SECTOR * k), 0, 7); g.fillStyle = `rgba(255,40,40,${0.16 + 0.1 * pul})`; g.fill(); g.lineWidth = 2; g.strokeStyle = "rgba(255,70,70,.9)"; g.stroke();
    g.font = "bold 12px Arial"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "#000"; g.strokeText("SECTOR DE BÚSQUEDA", X(z.x), Y(z.y)); g.fillStyle = "#ff8a8a"; g.fillText("SECTOR DE BÚSQUEDA", X(z.x), Y(z.y)); };
  requestAnimationFrame(bucle);
})();
