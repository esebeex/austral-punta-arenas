// Noche en la Costanera (desembocadura del Río de las Minas): junta de autos tuneados en el estacionamiento costero,
// grupos conversando, música de los parlantes, trompos de vez en cuando (marcas en el pavimento) y carritos de comida
// (E / ○ para comprar). Si aparece Carabineros, bajan la música y se van. Sin violencia.
// Datos de posición: ciudad_extra.js (etapa costanera_rio_minas) deja window.JUNTA_COSTANERA y window.CARRITOS.
"use strict";
(() => {
  const NEON = ["#00e5ff", "#ff2bd6", "#39ff14", "#8a2bff", "#ff1a1a", "#1a4bff"];
  const PINT = ["#0b0b0d", "#f2f2f0", "#c8102e", "#1846c8", "#6a1fb5", "#7cdc1f", "#ff7a00", "#e8c400", "#2b2f36"];
  const pick = (a) => a[Math.random() * a.length | 0];
  const D = window.TRANSITO && TRANSITO.DIALOGOS;
  if (D) Object.assign(D, {
    junta: ["¡Wena loco! ¿Y esa nave?", "Ese neón está terrible de bueno.", "Le puse escape nuevo, escucha cómo suena.", "¿Corremos hasta el Club Hípico?", "Hace un frío que pela, pero aquí estamos.",
      "Súbele a la música po.", "Mañana lo bajo un poco más.", "¿Viste las llantas que le puse?", "¡Uf, qué viento!", "Oye, ¿quién trajo las sopaipillas?"],
    juntaPaco: ["¡Los pacos! Bájale a la música.", "Ya, tranquilos, nos vamos.", "Ya cabros, a la casa."],
    carrito: ["¡Sale calentito!", "¿Algo más, caserito?", "Aquí tiene, buen provecho.", "Con harta palta, como corresponde."],
  });
  const ahora = () => performance.now() / 1000;
  const noche = () => window.CLIMA ? CLIMA.noche > 0.5 : false;
  let J = null; // { autos, gente, t, trompo }

  function armar() {
    const JC = window.JUNTA_COSTANERA; if (!JC || !JC.cajones.length) return;
    const caj = JC.cajones.slice(1).filter((_, i) => i % 3 !== 2), n = Math.min(caj.length, 6 + (Math.random() * 6 | 0));
    const autos = [], gente = [];
    for (let i = 0; i < n; i++) { const k = caj[(i * 7) % caj.length]; if (autos.some(a => Math.hypot(a.x - k.x, a.y - k.z) < 2.5)) continue;
      const c = newCar(k.x, k.z, k.a, pick(PINT)); c.tipo = pick(["coupe", "coupe", "hatch", "sedan", "chico", "pickup"]);
      c.mod = { polar: 1, neon: pick(NEON), aleron: Math.random() < 0.6 ? 2 : 1, llanta: pick(["cromo", "negra", "dorada"]), bajado: 1, led: 1, parlante: 1, franja: Math.random() < 0.3 ? pick(["#ffffff", "#0b0b0d"]) : null };
      c.flaite = true; c.parked = true; c.junta = true; c.modV = 1; cars.push(c); autos.push(c); }
    // grupos de 3-5 conversando frente a los autos
    const grupos = Math.min(3, Math.ceil(autos.length / 3));
    for (let g = 0; g < grupos; g++) { const c = autos[(g * 3) % autos.length]; if (!c) break;
      const fx = c.x + Math.cos(c.a) * 3.8, fy = c.y + Math.sin(c.a) * 3.8, m = 3 + (Math.random() * 3 | 0);
      for (let i = 0; i < m; i++) { const an = i / m * Math.PI * 2, x = fx + Math.cos(an) * 1.1, y = fy + Math.sin(an) * 1.1;
        const ropa = window.ropaNueva ? ropaNueva() : { jacket: "#222", pants: "#333", hair: "#222", skin: "#c99572" };
        const p = { r: null, i: 0, t: 0, dir: 1, side: 1, spd: 1.2, walk: Math.random() * 6, ropa, estado: "charla", base: "charla", timer: 0, x, y, a: Math.atan2(fy - y, fx - x), junta: true };
        p.bx = x; p.by = y; p.ba = p.a; gente.push(p); window.gente.push(p); } }
    J = { autos, gente, t: 0, trompoT: 30 + Math.random() * 40, trompo: null, charlaT: 6, pacos: false, salirT: 0 };
  }
  function desarmar() {
    if (!J) return;
    for (const c of J.autos) { const i = cars.indexOf(c); if (i >= 0 && c !== player.car) cars.splice(i, 1); }
    for (const p of J.gente) { const i = gente.indexOf(p); if (i >= 0) gente.splice(i, 1); }
    J = null; musica(0);
  }

  // --- música de los parlantes: bombo + bajo sintetizado, volumen según distancia
  let ac = null, gan = null, beatT = 0;
  function musica(vol) {
    const A = window.SND && SND._ctx && SND._ctx(); if (!A || A.state !== "running") return;
    if (!gan) { ac = A; gan = A.createGain(); gan.gain.value = 0; const lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; gan.connect(lp); lp.connect(A.destination); }
    gan.gain.setTargetAtTime(vol, A.currentTime, 0.3);
  }
  function golpe(t0, f0, dur, v) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 0.35, t0 + dur); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g); g.connect(gan); o.start(t0); o.stop(t0 + dur + 0.02); }
  function sonar(dt, d) {
    const vol = J.pacos ? 0 : Math.max(0, 1 - d / 60) * 0.55; musica(vol); if (!gan || vol < 0.01) return;
    beatT -= dt; if (beatT > 0) return; beatT = 0.47; // ~128 bpm, patrón tipo dembow: bombo + "tun" del bajo
    const t = ac.currentTime + 0.02; golpe(t, 120, 0.22, 0.9); golpe(t + 0.35, 95, 0.12, 0.5);
  }

  // --- trompo: un auto sale del cajón, da vueltas dejando marcas y vuelve a su lugar
  function trompo(dt) {
    const T = J.trompo;
    if (!T) { J.trompoT -= dt; if (J.trompoT > 0 || J.pacos) return; J.trompoT = 45 + Math.random() * 45;
      const c = pick(J.autos); if (!c || c === player.car) return; const JC = window.JUNTA_COSTANERA, [cx, cz] = JC.centro;
      J.trompo = { c, t: 0, x0: c.x, y0: c.y, a0: c.a, cx: cx + JC.n[0] * -6, cy: cz + JC.n[1] * -6, r: 5.5 }; c.parked = false; c.tromp = true;
      if (window.TRANSITO) TRANSITO.decir(c, "junta", "Loco de la junta", false); return; }
    const c = T.c; T.t += dt;
    if (T.t < 7 && cars.includes(c)) { const w = 1.5, an = T.t * w; c.x = T.cx + Math.cos(an) * T.r; c.y = T.cy + Math.sin(an) * T.r; c.a = an + Math.PI / 2 + 0.9; c.vx = -Math.sin(an) * T.r * w * 1.6; c.vy = Math.cos(an) * T.r * w * 1.6;
      if (window.SND && SND.derrape) SND.derrape(c); }
    else { c.x = T.x0; c.y = T.y0; c.a = T.a0; c.vx = c.vy = 0; c.parked = true; c.tromp = false; J.trompo = null; }
  }

  // --- carritos: E / ○ para comprar cuando estás al lado (de noche)
  let cerca = null;
  const $av = document.createElement("div"); $av.style.cssText = "position:fixed;left:50%;bottom:120px;transform:translateX(-50%);background:rgba(0,0,0,.72);color:#ffd27a;font:bold 15px Arial;padding:8px 14px;border-radius:6px;display:none;z-index:20";
  document.body.appendChild($av);
  addEventListener("keydown", e => {
    if (e.code !== "KeyE" || e.repeat || !cerca || player.car || window.MENU_ABIERTO) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const k = cerca; if (dinero < k.precio) { sub("No te alcanza la plata.", 2.5); return; }
    dinero -= k.precio; if (window.SND && SND.caja) SND.caja();
    if (window.TIENDA) TIENDA.cafe = Math.max(TIENDA.cafe || 0, /café/i.test(k.item) ? 60 : 20);
    if (typeof player.hp === "number") player.hp = Math.min(100, player.hp + 25);
    sub(`${k.ico} <b class="am">${k.item}</b> · −${fmt(k.precio)}<br><small>${k.n}: "${window.TRANSITO ? pick(TRANSITO.DIALOGOS.carrito) : "¡Buen provecho!"}"</small>`, 4);
  }, true);

  function update(dt) {
    const f = player.car || player, JC = window.JUNTA_COSTANERA;
    // carritos
    cerca = null;
    if (noche() && !player.car) for (const k of window.CARRITOS || []) if (Math.hypot(k.x - f.x, k.z - f.y) < 3.5) { cerca = k; break; }
    $av.style.display = cerca ? "block" : "none";
    if (cerca) $av.innerHTML = `${cerca.ico} ${cerca.n} · ${cerca.item} ${fmt(cerca.precio)} · <span style="color:#fff">${window.PAD && PAD.usandoPad ? "○" : "E"}</span> comprar`;
    if (!JC) return;
    const d = Math.hypot(JC.centro[0] - f.x, JC.centro[1] - f.y);
    if (!J) { if (noche() && d < 320 && d > 90) armar(); return; }
    if (!noche() || d > 420) { desarmar(); return; }
    J.t += dt;
    // Carabineros cerca: bajan la música y se van de a poco
    const paco = (typeof buscado !== "undefined" && buscado > 0 && d < 120) || cars.some(c => c.serv === "carab" && !c.dead && (c.npc || c.control) && Math.hypot(c.x - JC.centro[0], c.y - JC.centro[1]) < 60);
    if (paco && !J.pacos) { J.pacos = true; J.salirT = 8; const p = J.gente[0]; if (p && window.TRANSITO) TRANSITO.decir(p, "juntaPaco", "Loco de la junta", true); for (const q of J.gente) { if (q.estado === "charla") { q.estado = "camina"; q.base = null; } } }
    if (J.pacos) { J.salirT -= dt; if (J.salirT <= 0) { desarmar(); return; } }
    sonar(dt, d);
    trompo(dt);
    J.charlaT -= dt; if (J.charlaT <= 0 && d < 30 && !J.pacos) { J.charlaT = 9 + Math.random() * 8; const p = pick(J.gente.filter(q => q.estado === "charla")); if (p && window.TRANSITO) TRANSITO.decir(p, "junta", p.ropa && p.ropa.flaite ? "Loco de la junta" : "Cabro de la junta", false); }
    for (const p of J.gente) if (p.estado === "huye" && gente.includes(p) && !J.pacos) { p.estado = "charla"; p.x = p.bx; p.y = p.by; p.a = p.ba; } // se levantan y vuelven al grupo
  }
  if (window.VIDA) { const u = VIDA.update; VIDA.update = (dt) => { u(dt); update(dt); }; }
  window.COSTANERA_NOCHE = { get junta() { return J; }, armar, desarmar };
})();
