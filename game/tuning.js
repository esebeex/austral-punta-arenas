// Tuning: talleres donde modificas tu auto (pintura, polarizado, neón, alerón, llantas, suspensión, LED, franjas, motor,
// parlante) y autos "flaites" en el tráfico: bajados, polarizados, con neón, alerón de fibra y el reggaetón a todo chancho.
// Las piezas se guardan en c.mod; c.modV++ hace que vista3d.js reconstruya el auto.
"use strict";
(() => {
  const pick = (a) => a[Math.random() * a.length | 0];
  const NEON = ["#00e5ff", "#ff2bd6", "#39ff14", "#8a2bff", "#ff1a1a", "#1a4bff", "#ffffff"];
  const PINTURA = ["#0b0b0d", "#f2f2f0", "#c8102e", "#1846c8", "#6a1fb5", "#7cdc1f", "#ff7a00", "#e8c400", "#00a3a3", "#ff4fa8", "#2b2f36", "#9aa0a6"];
  const LLANTAS = ["cromo", "negra", "dorada", "roja"];

  // ---------------------------------------------------------------- autos flaites en el tráfico
  function flaitear(c) {
    c.tipo = pick(["coupe", "kaze", "kaze", "hatch", "sedan", "chico"]);
    c.col = pick(["#0b0b0d", "#f2f2f0", "#c8102e", "#1846c8", "#6a1fb5", "#7cdc1f", "#2b2f36"]);
    c.mod = { polar: 1, neon: pick(NEON), aleron: Math.random() < 0.6 ? 2 : 1, llanta: pick(LLANTAS), bajado: 1, led: 1,
      franja: Math.random() < 0.35 ? pick(["#ffffff", "#0b0b0d", "#e8c400"]) : null, parlante: 1, mate: Math.random() < 0.2 };
    c.flaite = true; if (c.spd) c.spd *= 1.25; c.modV = (c.modV || 0) + 1;
  }
  setInterval(() => {
    for (const c of cars) { if (c._fl) continue; c._fl = 1;
      if (c.npc && !c.serv && !c.colectivo && Math.random() < 0.08) flaitear(c); }
  }, 700);

  // ---------------------------------------------------------------- música de los flaites (dembow procedural, Web Audio)
  // Suena desde el auto flaite más cercano (o el tuyo si le pusiste parlante y la radio está apagada). Volumen por distancia;
  // con filtro pasa-bajos: de lejos solo se siente el bajo, como en la vida real.
  let mus = null;
  function iniciarMusica() {
    if (mus || !window.SND || !SND._ctx) return; const ctx = SND._ctx(); if (!ctx) return;
    const sal = ctx.createGain(); sal.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
    lp.connect(sal); sal.connect(SND._master() || ctx.destination);
    mus = { ctx, sal, lp, t: ctx.currentTime + 0.1, paso: 0 };
  }
  const BPM = 96, DEM_K = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], DEM_S = [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0];
  const BAJO = [43.65, 43.65, 49, 41.2]; // fa, fa, sol, mi (Hz, graves)
  function golpe(tipo, t, f) {
    const { ctx, lp } = mus;
    if (tipo === "k") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.32); }
    if (tipo === "s") { const n = ctx.createBufferSource(); n.buffer = SND._ruido() || null; if (!n.buffer) return; const g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800;
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); n.connect(bp); bp.connect(g); g.connect(lp); n.start(t, Math.random()); n.stop(t + 0.14); }
    if (tipo === "b") { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 0.6); }
  }
  function fuenteMusica() { // [distancia, es el mío]. Con los temas reales (flaitemusica.js) los autos del tráfico suenan allá
    const f = player.car || player; let best = 1e9;
    if (!(window.MUSICA_FLAITE && MUSICA_FLAITE.ok)) for (const c of cars) if (c.flaite && !c.dead && c !== player.car) { const d = Math.hypot(c.x - f.x, c.y - f.y); if (d < best) best = d; }
    if (player.car && player.car.mod && player.car.mod.parlante && window.RADIO && RADIO.actual === "APAGADA") return [0, true];
    return [best, false];
  }
  setInterval(() => {
    iniciarMusica(); if (!mus) return;
    const [d, mio] = fuenteMusica(), ctx = mus.ctx, now = ctx.currentTime;
    const vol = mio ? 0.55 : d < 90 ? 0.5 * (1 - d / 90) ** 1.6 : 0;
    mus.sal.gain.setTargetAtTime(localStorage.getItem("austral_mudo") === "1" ? 0 : vol, now, 0.3);
    mus.lp.frequency.setTargetAtTime(mio ? 4000 : 250 + 2200 * Math.max(0, 1 - d / 35), now, 0.3);
    if (vol < 0.005) { mus.t = now + 0.05; return; }
    const sx = 60 / BPM / 4; // semicorchea
    while (mus.t < now + 0.3) { const p = mus.paso % 16, compas = (mus.paso / 16 | 0) % 4;
      if (DEM_K[p]) golpe("k", mus.t); if (DEM_S[p]) golpe("s", mus.t); if (p === 0 || p === 8) golpe("b", mus.t, BAJO[compas]);
      mus.t += sx; mus.paso++; }
  }, 100);

  // ---------------------------------------------------------------- talleres
  const TALLERES = [];
  function ubicar(nombre, x, z, gomeria) { const n = nearestNode(x, z, 500); if (n < 0) return; const [nx, nz] = GN[n], nb = OUT[n][0] ?? n;
    const a = Math.atan2(GN[nb][1] - nz, GN[nb][0] - nx); let px = nx, pz = nz; // a la orilla de la calle, del lado sin edificio
    for (const off of [5, -5, 7, -7, 3.5, -3.5]) { const x = nx - Math.sin(a) * off + Math.cos(a) * 6, y = nz + Math.cos(a) * off + Math.sin(a) * 6;
      if (!collideWorld(x, y, 2.4)) { px = x; pz = y; break; } }
    TALLERES.push({ n: nombre, x: px, z: pz, gomeria: !!gomeria }); (window.MARCADORES = window.MARCADORES || []).push({ x: px, z: pz, col: gomeria ? "#ffe14a" : "#ff8a1a", txt: (gomeria ? "🛞 " : "🔧 ") + nombre.toUpperCase() }); }
  { const zf = roads.find(r => r.n === "Acceso Zona Franca"); if (zf) { const p = zf.p[zf.p.length >> 1]; ubicar("Tuning Zona Franca", p[0], p[1]); }
    const b18 = barrios.find(b => b.n === "18 de Septiembre"); if (b18) ubicar("Taller El Choro", b18.x, b18.y);
    ubicar("Taller Costanera", 520, 150);
    for (const [re, nom] of [[/^Avenida Espa[ñn]a$/, "Gomería España"], [/^Avenida Presidente Manuel Bulnes$/, "Gomería Bulnes"], [/Eduardo Frei Montalva/, "Gomería Frei"]]) { // gomerías: solo ruedas y reparación
      const r = roads.find(q => q.d && re.test(q.n || "") && q.p.length > 4); if (r) { const p = r.p[(r.p.length * 0.6) | 0]; ubicar(nom, p[0], p[1], true); } } }
  window.TALLERES = TALLERES;

  // ---------------------------------------------------------------- TALLER estilo GTA: categorías → piezas → variantes
  // ↑↓ recorre · ←→ cambia la variante (se ve en vivo en el auto) · Enter / ✕ compra · Esc / ○ / Retroceso vuelve.
  // Stick derecho (o Z/X, o arrastrar el mouse) gira la cámara alrededor del auto. Barras: actual (blanco) vs. vista previa.
  const COLORES = PINTURA.concat(["#5a0f14", "#0f3d2a", "#c4ab84", "#3a4630"]);
  const NV = (pre, n, p0, dp) => Array.from({ length: n + 1 }, (_, i) => ({ n: i ? pre + " " + i : "De fábrica", p: i ? p0 + dp * (i - 1) : 0, v: i }));
  const cl = (v) => ({ n: "", p: 0, v, col: v });
  const CATS = [
    { n: "Reparar y lavar", ic: "🧰", items: [
      { n: "Reparar carrocería y motor", accion: true, ops: [{ n: "Reparar", v: 1 }], precio: (c) => Math.round((100 - Math.max(0, c.hp)) * 350), hacer: (c) => { if (c.hp >= 99.5 && !(c.golpes && c.golpes.length) && !c.vidrioRoto) return "El auto ya está impecable."; c.hp = 100; c.humo = 0; c.golpes = []; c.vidrioRoto = false; c.modV = (c.modV || 0) + 1; } },
      { n: "Lavado completo (con cera)", accion: true, ops: [{ n: "Lavar", v: 1 }], precio: () => 4000, hacer: (c) => { c.sucio = 0; c.mod = c.mod || {}; } } ] },
    { n: "Rendimiento", ic: "⚙", items: [
      { n: "Motor", k: "motor", ops: NV("Etapa", 5, 50000, 30000) },
      { n: "Frenos", k: "frenos", ops: [{ n: "De fábrica", p: 0, v: 0 }, { n: "Calle", p: 22000, v: 1 }, { n: "Deportivos", p: 42000, v: 2 }, { n: "Competición", p: 70000, v: 3 }] },
      { n: "Suspensión", k: "susp", ops: [{ n: "De fábrica", p: 0, v: 0 }, { n: "Deportiva (asfalto)", p: 30000, v: 1 }, { n: "Rally (ripio y prolongaciones)", p: 38000, v: 2 }, { n: "Bajada (estilo flaite)", p: 18000, v: 3 }] },
      { n: "Transmisión", k: "trans", ops: [{ n: "De fábrica", p: 0, v: 0 }, { n: "Calle", p: 28000, v: 1 }, { n: "Deportiva", p: 48000, v: 2 }, { n: "Competición", p: 75000, v: 3 }] },
      { n: "Turbo", k: "turbo", ops: [{ n: "Sin turbo", p: 0, v: 0 }, { n: "Turbo", p: 90000, v: 1 }] },
      { n: "Nitro", k: "nitro", ops: [{ n: "Sin nitro", p: 0, v: 0 }, { n: "1 botella", p: 45000, v: 1 }, { n: "Doble", p: 80000, v: 2 }] } ] },
    { n: "Carrocería", ic: "🚗", items: [
      { n: "Parachoques", k: "paraD", ops: [{ n: "Original", p: 0, v: 0 }, { n: "Deportivo con labio", p: 26000, v: 1 }, { n: "Rally con defensa", p: 32000, v: 2 }] },
      { n: "Faldones laterales", k: "faldon", ops: [{ n: "Sin faldones", p: 0, v: 0 }, { n: "Faldones", p: 18000, v: 1 }] },
      { n: "Capó", k: "capo", ops: [{ n: "Original", p: 0, v: 0 }, { n: "Con toma de aire", p: 22000, v: 1 }, { n: "Fibra de carbono", p: 35000, v: 2 }] },
      { n: "Alerón", k: "aleron", ops: [{ n: "Sin alerón", p: 0, v: 0 }, { n: "Chico", p: 15000, v: 1 }, { n: "De fibra (grande)", p: 26000, v: 2 }] },
      { n: "Espejos", k: "espejo", ops: [{ n: "Originales", p: 0, v: 0 }, { n: "Color secundario", p: 6000, v: 1 }, { n: "Carbono", p: 12000, v: 2 }] },
      { n: "Blindaje", k: "blindaje", ops: NV("Nivel", 3, 60000, 40000) } ] },
    { n: "Ruedas y neumáticos", ic: "🛞", items: [
      { n: "Llantas", k: "llanta", ops: [{ n: "Originales", p: 0, v: null }, ...LLANTAS.map(l => ({ n: l[0].toUpperCase() + l.slice(1), p: 30000, v: l }))] },
      { n: "Aro", k: "aro", ops: [{ n: "Original", p: 0, v: 0 }, { n: "Aro 17", p: 12000, v: 1 }, { n: "Aro 19", p: 22000, v: 2 }] },
      { n: "Color de llanta", k: "colLlanta", ops: [{ n: "Del modelo", p: 0, v: null }, ...["#e8e8ea", "#141414", "#c9a227", "#c8102e", "#1846c8", "#7cdc1f"].map(v => ({ ...cl(v), p: 8000 }))] },
      { n: "Neumáticos", k: "neum", ops: [{ n: "Calle (de fábrica)", p: 0, v: 0 }, { n: "Deportivos (asfalto)", p: 24000, v: 1 }, { n: "Todo terreno (ripio)", p: 26000, v: 2 }, { n: "Invierno con clavos (hielo)", p: 30000, v: 3 }] } ] },
    { n: "Pintura y acabados", ic: "🎨", items: [
      { n: "Color principal", k: "col", raiz: true, ops: COLORES.map(v => ({ ...cl(v), p: 15000 })) },
      { n: "Color secundario", k: "col2", ops: [{ n: "Ninguno", p: 0, v: null }, ...COLORES.map(v => ({ ...cl(v), p: 9000 }))] },
      { n: "Acabado", k: "acab", ops: [{ n: "Brillante", p: 0, v: 0 }, { n: "Metálico", p: 12000, v: 1 }, { n: "Mate", p: 10000, v: 2 }, { n: "Perlado", p: 20000, v: 3 }] },
      { n: "Polarizado", k: "polar", ops: [{ n: "Sin polarizar", p: 0, v: 0 }, { n: "Suave (35 %)", p: 15000, v: 1 }, { n: "Oscuro (15 %)", p: 22000, v: 2 }, { n: "Limusina (5 %)", p: 28000, v: 3 }] },
      { n: "Franjas racing", k: "franja", ops: [{ n: "Sin franjas", p: 0, v: null }, ...["#ffffff", "#0b0b0d", "#e8c400", "#c8102e"].map(v => ({ ...cl(v), p: 14000 }))] } ] },
    { n: "Luces y detalles", ic: "💡", items: [
      { n: "Focos LED diurnos", k: "led", ops: [{ n: "No", p: 0, v: false }, { n: "Sí", p: 12000, v: true }] },
      { n: "Neón bajo el auto", k: "neon", ops: [{ n: "Sin neón", p: 0, v: null }, ...NEON.map(v => ({ ...cl(v), p: 35000 }))] },
      { n: "Parlante con bajo", k: "parlante", ops: [{ n: "No", p: 0, v: false }, { n: "Sí", p: 40000, v: true }] } ] },
  ];
  // --- efecto en la conducción (game.js usa perfilAuto): un solo cálculo para la física y para las barras
  function ajustes(m, sup) {
    const mot = m.motor || 0, tr = m.trans || 0, tu = m.turbo ? 1 : 0, fr = m.frenos || 0, su = m.susp || 0, ne = m.neum || 0, bl = m.blindaje || 0, rip = sup && sup !== "asfalto";
    let agarre = 1, giro = 1, balanceo = 1;
    if (su === 1) { agarre *= rip ? 0.92 : 1.07; giro *= 1.08; balanceo *= 0.65; } if (su === 2) { agarre *= rip ? 1.18 : 0.98; balanceo *= 0.85; } if (su === 3) { agarre *= rip ? 0.8 : 1.03; balanceo *= 0.55; }
    if (ne === 1) agarre *= rip ? 0.86 : 1.14; if (ne === 2) agarre *= rip ? 1.3 : 0.94; if (ne === 3) { const cg = window.CLIMA ? CLIMA.grip : 1; agarre *= 1 + 0.75 * (1 - cg) + (rip ? 0.08 : 0); }
    return { vmax: (1 + 0.03 * tr) * (tu ? 1.05 : 1), acel: (1 + 0.08 * tr) * (tu ? 1.18 : 1), freno: 1 + 0.15 * fr, agarre, giro, balanceo, mot, bl };
  }
  const perfil0 = perfilAuto, cacheP = new WeakMap();
  perfilAuto = function (c) { const P = perfil0(c); if (!c.mod || c !== player.car && !c.flaite) return P;
    const key = (c.modV || 0) + "|" + c.sup + "|" + (window.CLIMA ? CLIMA.grip.toFixed(2) : 1); let e = cacheP.get(c); if (e && e.key === key) return e.P;
    const A = ajustes(c.mod, c.sup); e = { key, P: { ...P, vmax: P.vmax * A.vmax, acel: P.acel * A.acel, freno: P.freno * A.freno, agarre: P.agarre * A.agarre, giro: P.giro * A.giro, balanceo: P.balanceo * A.balanceo } };
    cacheP.set(c, e); return e.P; };
  function stats(c, m) { const P = perfil0(c), A = ajustes(m, "asfalto"), R = ajustes(m, "ripio");
    return [["Velocidad", P.vmax * A.vmax * (1 + 0.12 * A.mot) * (1 - 0.03 * A.bl) / 1.95], ["Aceleración", P.acel * A.acel * (1 + 0.25 * A.mot) / 3.4], ["Frenado", P.freno * A.freno / 1.6],
      ["Tracción (asfalto)", P.agarre * A.agarre / 1.35], ["Ripio y tierra", P.agarre * R.agarre * 0.62 / 1.0]].map(([n, v]) => [n, Math.max(0.04, Math.min(1, v))]); }
  // --- una mejora GRATIS (la primera vez que entras a un taller)
  const LSG = (typeof LS !== "undefined" ? LS : "austral_") + "mejora_gratis";
  const hayGratis = () => localStorage.getItem(LSG) !== "usada";

  const $av = document.createElement("div"), $m = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff";
  $m.style.cssText = "position:fixed;left:36px;top:50%;transform:translateY(-50%);z-index:7;display:none;width:430px;background:#0d0f12ee;border-top:5px solid #ff8a1a;border-radius:4px;font:bold 14px Arial;color:#fff;box-shadow:0 8px 30px #000a;user-select:none";
  document.body.append($av, $m);
  let taller = null, cat = -1, sel = 0, selCat = 0, vista = null; // vista: { item, idx, orig } prueba en vivo sin comprar
  const abierto = () => $m.style.display === "block";
  const leer = (c, it) => it.raiz ? c[it.k] : (c.mod || {})[it.k];
  const idxDe = (c, it) => { const v = leer(c, it); const i = it.ops.findIndex(o => o.v === v || (o.v == null && v == null) || (o.v === false && !v) || (o.v === 0 && !v)); return Math.max(0, i); };
  function poner(c, it, v) { c.mod = c.mod || {}; if (it.raiz) c[it.k] = v; else c.mod[it.k] = v;
    if (it.k === "susp") c.mod.bajado = v === 3; if (it.k === "acab") c.mod.mate = v === 2; c.modV = (c.modV || 0) + 1; }
  function deshacerVista() { const c = player.car; if (vista && c) poner(c, vista.item, vista.orig); vista = null; }
  function probar(it, i) { const c = player.car; if (!c || it.accion) return; if (!vista || vista.item !== it) { deshacerVista(); vista = { item: it, orig: leer(c, it) }; }
    poner(c, it, it.ops[i].v); }
  const plata = (n) => (typeof fmt === "function" ? fmt(n) : "$" + n);
  const G = (pd, k) => (window.GLIFO ? GLIFO(pd, k) : `[${k}]`);
  function barras(c) { const cur = stats(c, vista ? { ...c.mod, [vista.item.k]: vista.orig } : (c.mod || {})), pre = stats(c, c.mod || {});
    return cur.map(([n, v], i) => { const w = pre[i][1], up = w > v + 0.004, dn = w < v - 0.004;
      return `<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span style="width:128px;color:#ccc;font-size:12px">${n}</span><div style="flex:1;height:9px;background:#2a2d33;position:relative;border-radius:2px">
        <div style="position:absolute;left:0;top:0;bottom:0;width:${Math.min(v, w) * 100}%;background:#f2f2f2"></div>
        ${up ? `<div style="position:absolute;left:${v * 100}%;top:0;bottom:0;width:${(w - v) * 100}%;background:#5ad65a"></div>` : dn ? `<div style="position:absolute;left:${w * 100}%;top:0;bottom:0;width:${(v - w) * 100}%;background:#e04a3a"></div>` : ""}</div></div>`; }).join(""); }
  let CL = CATS;
  function pintar() {
    const c = player.car; if (!c) return cerrar(); const gratis = hayGratis();
    let cuerpo = "";
    if (cat < 0) cuerpo = CL.map((k, i) => `<div data-c="${i}" style="display:flex;justify-content:space-between;padding:9px 14px;background:${i === selCat ? "#f2f2f2" : "transparent"};color:${i === selCat ? "#111" : "#fff"};cursor:pointer">
        <span>${k.ic} ${k.n}</span><span style="opacity:.6">›</span></div>`).join("");
    else { const K = CL[cat];
      cuerpo = `<div style="padding:6px 14px;color:#ff8a1a;font-size:12px;letter-spacing:1px">${K.ic} ${K.n.toUpperCase()}</div>` + K.items.map((it, i) => {
        const act = idxDe(c, it), ver = vista && vista.item === it ? idxDe(c, it) : act, o = it.ops[ver], on = i === sel;
        const inst = !it.accion && vista && vista.item === it ? (it.ops.findIndex(q => q.v === vista.orig || (q.v == null && vista.orig == null) || (!q.v && !vista.orig)) === ver) : !it.accion;
        const precio = it.accion ? it.precio(c) : o.p, nom = o.col ? `<span style="display:inline-block;width:14px;height:14px;background:${o.col};border:1px solid #fff;vertical-align:middle;border-radius:2px"></span>` : o.n;
        const der = inst ? `<span style="color:#9fe07a">✔ INSTALADO</span>` : `<span style="color:${gratis || dinero >= precio ? "#9fe07a" : "#e04a3a"}">${gratis ? "GRATIS" : plata(precio)}</span>`;
        return `<div data-i="${i}" style="padding:7px 14px;background:${on ? "#f2f2f2" : "transparent"};color:${on ? "#111" : "#fff"};cursor:pointer">
          <div style="display:flex;justify-content:space-between;gap:10px"><span>${it.n}</span>${it.accion ? der : `<span>${on && it.ops.length > 1 ? "◀ " : ""}${nom}${on && it.ops.length > 1 ? " ▶" : ""}</span>`}</div>
          ${on && !it.accion ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:3px;color:#555"><span>${ver + 1} / ${it.ops.length}</span>${der}</div>` : ""}</div>`; }).join(""); }
    $m.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px 8px"><span style="font-size:19px;letter-spacing:1px">🔧 ${taller.n.toUpperCase()}</span><span style="color:#9fe07a">${plata(dinero)}</span></div>` +
      (gratis ? `<div style="background:#2a6a2a;padding:5px 14px;font-size:12px">🎁 Primera visita: tu próxima mejora es <b>GRATIS</b>.</div>` : "") +
      `<div style="max-height:46vh;overflow:auto">${cuerpo}</div>` +
      `<div style="padding:10px 14px;border-top:1px solid #2a2d33">${barras(c)}</div>` +
      `<div style="padding:8px 14px 12px;color:#aaa;font:12px Arial;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center">
        <span>${G("cruceta", "↑↓")}recorrer</span>${cat >= 0 ? `<span>${G("cruceta", "←→")}variante</span>` : ""}<span>${G("x", "Enter")}${cat < 0 ? "entrar" : "comprar"}</span><span>${G("o", "Esc")}${cat < 0 ? "salir" : "volver"}</span><span>${G("rs", "Z / X")}girar cámara</span></div>`;
    const on = $m.querySelector(`[data-i="${sel}"]`); if (on) on.scrollIntoView({ block: "nearest" });
  }
  function abrir() { CL = taller.gomeria ? [CATS[0], CATS[3]] : CATS; if (document.pointerLockElement) document.exitPointerLock(); cat = -1; selCat = 0; vista = null; $m.style.display = "block"; window.MENU_ABIERTO = true;
    window.TALLER_CAM = { ang: 2.4, dist: 6.8, h: 1.9 }; const c = player.car; if (c) { c.vx = c.vy = 0; } pintar(); }
  function cerrar() { deshacerVista(); $m.style.display = "none"; window.MENU_ABIERTO = false; window.TALLER_CAM = null; }
  function comprar() {
    const c = player.car, it = CL[cat].items[sel]; if (!c) return; const gratis = hayGratis();
    if (it.accion) { const p = it.precio(c); if (p > 0 && !gratis && dinero < p) { sub("No te alcanza la plata.", 2.5); return; } const err = it.hacer(c); if (err) { sub(err, 2); return; }
      if (gratis && p > 0) localStorage.setItem(LSG, "usada"); else { dinero -= p; guardar(); } c.modV = (c.modV || 0) + 1; if (window.SND) SND.caja(); sub(`<b class="am">${it.n}</b> listo · −${plata(gratis ? 0 : p)}`, 2.5); pintar(); return; }
    const i = idxDe(c, it), o = it.ops[i];
    if (!vista || vista.item !== it || o.v === vista.orig) { sub("Esa pieza ya está instalada.", 1.8); return; }
    const p = o.p; if (p > 0 && !gratis && dinero < p) { sub("No te alcanza la plata.", 2.5); return; }
    if (gratis && p > 0) localStorage.setItem(LSG, "usada"); else { dinero -= p; guardar(); }
    if (it.k === "nitro") c.nitroCarga = 100;
    vista = null; c.modV = (c.modV || 0) + 1; if (window.SND) SND.caja();
    sub(`<b class="am">${it.n}: ${o.col ? "nuevo color" : o.n}</b> · ${gratis && p ? "¡GRATIS, regalo del taller!" : "−" + plata(p)}`, 2.5); pintar();
  }
  function tecla(code) {
    const c = player.car; if (!c) return cerrar();
    if (cat < 0) {
      if (code === "ArrowUp") selCat = (selCat + CL.length - 1) % CL.length; else if (code === "ArrowDown") selCat = (selCat + 1) % CL.length;
      else if (code === "Enter" || code === "ArrowRight") { cat = selCat; sel = 0; }
      else if (code === "Escape" || code === "Backspace" || code === "KeyE") return cerrar();
    } else { const its = CL[cat].items, it = its[sel];
      if (code === "ArrowUp" || code === "ArrowDown") { deshacerVista(); sel = (sel + (code === "ArrowUp" ? its.length - 1 : 1)) % its.length; }
      else if ((code === "ArrowLeft" || code === "ArrowRight") && !it.accion) { const n = it.ops.length, i = (idxDe(c, it) + (code === "ArrowLeft" ? n - 1 : 1)) % n; probar(it, i); if (window.SND && SND.click) SND.click(); }
      else if (code === "Enter") comprar();
      else if (code === "Escape" || code === "Backspace") { deshacerVista(); cat = -1; }
      else return;
    }
    pintar();
  }
  addEventListener("keydown", e => {
    if (abierto()) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.isTrusted && e.code === "KeyE") return; if (["KeyZ", "KeyX"].includes(e.code)) { girarT = e.code === "KeyZ" ? -1 : 1; return; } if (!e.repeat || /Arrow/.test(e.code)) tecla(e.code); return; }
    if (e.code === "KeyE" && taller && player.car) { e.stopImmediatePropagation(); abrir(); }
  }, true);
  addEventListener("keyup", e => { if (["KeyZ", "KeyX"].includes(e.code)) girarT = 0; }, true);
  let girarT = 0, arrastre = null;
  $m.addEventListener("mousedown", e => { e.stopPropagation(); const c = e.target.closest("[data-c]"), i = e.target.closest("[data-i]");
    if (c) { selCat = +c.dataset.c; tecla("Enter"); } else if (i) { const n = +i.dataset.i; if (n !== sel) { deshacerVista(); sel = n; pintar(); } else tecla(e.offsetX < 215 ? "ArrowLeft" : "ArrowRight"); } });
  addEventListener("mousedown", e => { if (abierto() && !$m.contains(e.target)) arrastre = e.clientX; });
  addEventListener("mousemove", e => { if (arrastre != null && window.TALLER_CAM) { TALLER_CAM.ang += (e.clientX - arrastre) * 0.01; arrastre = e.clientX; } });
  addEventListener("mouseup", () => { arrastre = null; });
  let tPrev = performance.now();
  (function cam() { const t = performance.now(), dt = Math.min(0.1, (t - tPrev) / 1000); tPrev = t;
    if (window.TALLER_CAM) { const rx = (window.PAD && PAD.menuRx) || 0, ry = (window.PAD && PAD.menuRy) || 0;
      TALLER_CAM.ang += (rx * 2.2 + girarT * 1.6 + (!rx && !girarT && arrastre == null ? 0.12 : 0)) * dt; TALLER_CAM.h = Math.max(0.6, Math.min(4.5, TALLER_CAM.h - ry * 2 * dt)); }
    requestAnimationFrame(cam); })();
  setInterval(() => {
    const c = player.car; taller = null;
    if (c && Math.hypot(c.vx, c.vy) < 4) for (const t of TALLERES) if (Math.hypot(t.x - c.x, t.z - c.y) < 9) { taller = t; break; }
    if (taller && !abierto()) $av.innerHTML = `<span style="display:inline-flex;align-items:center">${G("x", "E")}Entrar a ${taller.n}</span>`;
    $av.style.display = taller && !abierto() ? "block" : "none";
    if (abierto() && !taller) cerrar();
  }, 200);
  addEventListener("modoinput", () => { if (abierto()) pintar(); });
  window.TUNING = { flaitear, TALLERES };
})();
