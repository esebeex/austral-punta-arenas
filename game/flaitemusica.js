// Música flaite "bajo reventando" (temas saturados en game/assets/musica_flaite/, lista en lista.json; los mp3 no van al repo).
//  1) Autos flaites del tráfico: cada uno prende y apaga su música en ratos al azar. Suena DESDE el auto: volumen por
//     distancia, de lejos solo llega el bajo (pasa-bajos que se abre al acercarte), paneo izquierda/derecha según dónde
//     está, y más apagado si vas dentro de otro auto. Dos voces como máximo (los dos autos más cercanos).
//  2) Radio: emisora "Bajo Reventando" si vas en un auto flaite, o en cualquier auto una vez desbloqueada.
//  3) Desbloqueo: tunear tu auto flaite (suspensión bajada + parlante con bajo + neón o polarizado) => aviso y queda para siempre.
// Si los mp3 no están (por ejemplo, alguien que bajó el juego de GitHub), sigue sonando el dembow sintético de tuning.js.
"use strict";
(() => {
  const DIR = "assets/musica_flaite/", R = (a, b) => a + Math.random() * (b - a);
  const PRE = typeof LS === "string" ? LS : "austral_";
  const M = window.MUSICA_FLAITE = { ok: false, temas: [], desbloqueada: localStorage.getItem(PRE + "radioFlaite") === "1" };
  const mudo = () => localStorage.getItem("austral_mudo") === "1";
  fetch(DIR + "lista.json").then(r => r.ok ? r.json() : []).then(async (L) => {
    if (!L.length) return; const h = await fetch(DIR + L[0].a, { method: "HEAD" }).catch(() => null); if (!h || !h.ok) return; // sin los mp3: queda el sintético
    M.temas = L; M.ok = true; agregarEmisora(); }).catch(() => {});

  // --- cadena de audio: <audio> -> bajo extra -> pasa-bajos -> paneo -> volumen -> salida general del juego (K silencia)
  function voz(bajoExtra) {
    const A = window.SND && SND._ctx && SND._ctx(); if (!A) return null;
    const el = new Audio(); el.crossOrigin = "anonymous"; el.preload = "auto"; el.loop = false;
    const src = A.createMediaElementSource(el), bajo = A.createBiquadFilter(), lp = A.createBiquadFilter(), pan = A.createStereoPanner(), g = A.createGain();
    bajo.type = "lowshelf"; bajo.frequency.value = 110; bajo.gain.value = bajoExtra; lp.type = "lowpass"; lp.frequency.value = 400; lp.Q.value = 0.7; g.gain.value = 0;
    src.connect(bajo); bajo.connect(lp); lp.connect(pan); pan.connect(g); g.connect(SND._master() || A.destination);
    return { A, el, bajo, lp, pan, g, car: null, tema: -1 };
  }

  // ============================================================== 1) autos flaites del tráfico
  const VOCES = []; let listo = false;
  M.voces = VOCES; M.radio = () => radio; // para revisar desde la consola
  function preparar() { if (listo || !M.ok) return; const a = voz(4), b = voz(4); if (!a || !b) return; VOCES.push(a, b); listo = true; }
  function programa(c, t) { // cada auto flaite: rato con música, rato en silencio
    if (c._mus === undefined) { c._mus = Math.random() < 0.55; c._musT = t + (c._mus ? R(40, 200) : R(20, 120)); c._tema = Math.random() * M.temas.length | 0; c._t0 = t; c._off = R(0.11, 1); }
    if (t > c._musT) { c._mus = !c._mus; c._musT = t + (c._mus ? R(60, 240) : R(40, 180)); if (c._mus) { c._tema = Math.random() * M.temas.length | 0; c._t0 = t; c._off = R(0.11, 1); } } // cada vez parte en un minuto al azar del tema
    return c._mus;
  }
  const ALCANCE = 150;
  function tickTrafico() {
    preparar(); if (!listo) return;
    const t = performance.now() / 1000, f = player.car || player, adentro = (window.INTERIOR && INTERIOR.dentro) || (window.CASINO && CASINO.dentro) || (window.ARRESTO && ARRESTO.activo);
    const cand = [];
    if (!adentro && !mudo()) for (const c of cars) { if (!c.flaite || c.dead || c === player.car || c.parked && !c.junta) continue; const d = Math.hypot(c.x - f.x, c.y - f.y);
      if (d < ALCANCE && programa(c, t)) cand.push([d, c]); }
    cand.sort((a, b) => a[0] - b[0]); const top = cand.slice(0, 2).map(q => q[1]);
    for (const v of VOCES) if (v.car && !top.includes(v.car)) { v.car = null; v.g.gain.setTargetAtTime(0, v.A.currentTime, 0.4); setTimeout(() => { if (!v.car) v.el.pause(); }, 1500); }
    for (const c of top) { let v = VOCES.find(q => q.car === c); if (!v) { v = VOCES.find(q => !q.car); if (!v) continue; v.car = c; }
      if (v.tema !== c._tema || v.el.paused) { v.tema = c._tema; const url = DIR + M.temas[c._tema].a; if (!v.el.src.endsWith(url)) v.el.src = url;
        const ir = () => { const D = v.el.duration; if (D && isFinite(D)) v.el.currentTime = (c._off * D * 0.9 + (performance.now() / 1000 - c._t0)) % D; }; // minuto al azar
        if (v.el.readyState >= 1) ir(); else v.el.addEventListener("loadedmetadata", ir, { once: true }); v.el.play().catch(() => {}); } }
    // mezcla de cada voz según dónde está su auto
    const yaw = typeof look !== "undefined" && look.yaw !== undefined ? look.yaw : player.a, encerrado = !!player.car;
    for (const v of VOCES) { if (!v.car) continue; const c = v.car, d = Math.hypot(c.x - f.x, c.y - f.y), now = v.A.currentTime;
      let vol = 0.95 * Math.max(0, 1 - d / ALCANCE) ** 1.7; if (encerrado) vol *= 0.6;
      const corte = (encerrado ? 900 : 1400) * Math.max(0, 1 - d / 40) ** 2 + 180 + 300 * Math.max(0, 1 - d / ALCANCE); // de lejos solo el bajo
      const rel = Math.atan2(c.y - f.y, c.x - f.x) - yaw; v.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, Math.sin(rel))) * Math.min(1, d / 8), now, 0.15);
      v.g.gain.setTargetAtTime(vol, now, 0.25); v.lp.frequency.setTargetAtTime(Math.min(16000, corte * (d < 6 ? 8 : 1)), now, 0.25); }
  }
  setInterval(tickTrafico, 120);

  // ============================================================== 2) la emisora en la radio
  const EST = { n: "🔊 Bajo Reventando · saturado", col: "#ff2f8e", flaite: true, disponible: () => M.ok && player.car && (player.car.flaite || M.desbloqueada) };
  let radio = null, orden = [], pos = 0;
  function agregarEmisora() { if (window.RADIO && !RADIO.EMISORAS.includes(EST)) RADIO.EMISORAS.push(EST); }
  const barajar = () => { orden = M.temas.map((_, i) => i).sort(() => Math.random() - 0.5); pos = 0; };
  function siguiente(alAzar) { if (!radio) return; if (pos >= orden.length) barajar(); const i = orden[pos++]; radio.el.src = DIR + M.temas[i].a;
    if (alAzar === true) radio.el.addEventListener("loadedmetadata", () => { const D = radio.el.duration; if (D && isFinite(D)) radio.el.currentTime = R(0.1, 0.85) * D; }, { once: true }); // sintonizas a mitad de tema
    radio.el.play().catch(() => {});
    sub(`🔊 <b style="color:#ff2f8e">Bajo Reventando</b> · ${M.temas[i].n}`, 3.5); }
  function tickRadio() {
    if (!M.ok || !window.RADIO) return;
    const quiere = player.car && RADIO.actual === EST.n && EST.disponible() && !mudo() && !(window.ARRESTO && ARRESTO.activo);
    if (quiere && !radio) { radio = voz(7); if (!radio) return; radio.lp.frequency.value = 18000; radio.g.gain.value = 0.85; barajar(); radio.el.addEventListener("ended", () => siguiente()); siguiente(true); }
    if (radio) { const on = !!quiere; if (!on && !radio.el.paused) radio.el.pause(); if (on && radio.el.paused && radio.el.src) { const D = radio.el.duration; if (D && isFinite(D)) radio.el.currentTime = R(0.1, 0.85) * D; radio.el.play().catch(() => {}); } } // al volver a sintonizar, otro minuto al azar
  }
  setInterval(tickRadio, 250);
  if (window.RADIO) { const d0 = RADIO.detener; RADIO.detener = () => { d0(); if (radio) radio.el.pause(); for (const v of VOCES) { v.el.pause(); v.car = null; v.g.gain.value = 0; } }; }

  // ============================================================== 3) desbloqueo por tunear el auto como flaite
  setInterval(() => {
    if (M.desbloqueada || !M.ok) return; const c = player.car, m = c && c.mod; if (!m) return;
    if (m.susp === 3 && m.parlante && (m.neon || m.polar >= 1)) {
      M.desbloqueada = true; localStorage.setItem(PRE + "radioFlaite", "1");
      flash("🔊 RADIO DESBLOQUEADA", "#ff2f8e");
      sub(`Tu auto quedó flaite: desbloqueaste la emisora <b style="color:#ff2f8e">Bajo Reventando</b>. Cámbiala con la ruedita del mouse.`, 6);
    }
  }, 1000);
})();
