// Vida nocturna: cinco locales con fachada de neón, fila afuera, música original y un interior donde se toma, se baila y se pelea.
// - LOCALES: datos de cada uno. `p` = punto medio de su muro a la calle (se busca solo en el mapa al cargar).
// - Abren a las 22:00 y cierran a las 05:00. Si armas pelea el guardia te echa y no entras por 3 horas del juego.
// - Adentro: el plano lo arma GEN (abajo) sobre interiores.js, lo dibuja noche3d.js, y las peleas están en adentro.js.
// - Música: secuenciador propio en Web Audio (ninguna canción real). Desde la calle se oye apagada y según la distancia.
"use strict";
(() => {
  const I = window.INTERIOR; if (!I) return;
  const P = (a) => a[Math.random() * a.length | 0], R = (a, b) => a + Math.random() * (b - a);
  const LOCALES = [
    { id: "dejavu", n: "Pub Dejavu", tipo: "bar", p: [123, -1013], genero: "retro", bpm: 116, cover: 0, col: ["#ffb13d", "#e0366f", "#4fd1ff"], piso: "madera", frase: "PUB", forma: "doble" },
    { id: "lux", n: "LUX", tipo: "disco", p: [133, 8], genero: "electronica", bpm: 126, cover: 5000, col: ["#4fe3ff", "#8a5bff", "#ffffff"], piso: "led", frase: "EX BUNKER", forma: "rayos" },
    { id: "clubk", n: "Club K", tipo: "disco", p: [223, -438], genero: "perreo", bpm: 95, cover: 4000, col: ["#ff2f8e", "#ffd23d", "#7a3bff"], piso: "led", frase: "DISCOTHEQUE", forma: "k", altillo: true },
    { id: "muchacha", n: "Muchacha", tipo: "bar", p: [897, -1733], genero: "guaracha", bpm: 128, cover: 0, col: ["#ff4b5c", "#3ddc84", "#ffd23d"], piso: "madera", frase: "RESTOBAR", forma: "sandia" },
    { id: "broadway", n: "Broadway", tipo: "bar", p: [948, -1699], genero: "banda", bpm: 138, cover: 3000, col: ["#ff8a1a", "#ff3b3b", "#ffe9b0"], piso: "madera", frase: "MÚSICA EN VIVO", forma: "ampolletas", banda: true },
  ];
  const N = window.NOCHE = { LOCALES, actual: null, cierre: 0, horas: 0 };
  const hora = () => (window.CLIMA ? CLIMA.hora : 12);
  N.abierto = () => { const h = hora(); return h >= 22 || h < 5; };

  // ---------------------------------------------------------------- ubicar cada local en el mapa: muro cuyo punto medio está más cerca
  for (const L of LOCALES) {
    let bd = 30; const tmp = []; gQuery(bGrid, bSt, L.p[0] - 30, L.p[1] - 30, L.p[0] + 30, L.p[1] + 30, tmp);
    for (const i of tmp) { const b = blds[i]; if (!b || !b.p.length || b.pilar || b.h <= 0) continue;
      for (let k = 0; k < b.p.length; k++) { const a = b.p[k], c = b.p[(k + 1) % b.p.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, d = Math.hypot(mx - L.p[0], my - L.p[1]);
        if (len < 4 || d >= bd) continue; bd = d;
        let nx = -(c[1] - a[1]) / len, ny = (c[0] - a[0]) / len; if (pip(mx + nx * 0.4, my + ny * 0.4, b.p)) { nx = -nx; ny = -ny; }
        Object.assign(L, { x: mx, y: my, nx, ny, a: Math.atan2(ny, nx), len, b, i }); } }
    if (!L.b) { console.warn("NOCHE: no encontré el edificio de", L.n); continue; }
    L.b.tipoFijo = L.tipo; L.b.nombre = L.n; L.b.club = L; L.vetoH = -1; L.pagado = -99; L.gente = [];
  }
  N.lista = LOCALES.filter(L => L.b);

  // ---------------------------------------------------------------- música: secuenciador de 16 pasos
  const M = N.musica = { L: null, bus: null, filtro: null, paso: 0, prox: 0, t0: 0, vol: 0 };
  const ctx = () => window.SND && SND._ctx && SND._ctx(), hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function bus(A) { if (M.bus) return; M.bus = A.createGain(); M.bus.gain.value = 0; M.filtro = A.createBiquadFilter(); M.filtro.type = "lowpass"; M.filtro.frequency.value = 300;
    const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; M.bus.connect(M.filtro); M.filtro.connect(c); c.connect(SND._master()); }
  const env = (A, t, v, d, at = 0.004) => { const g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(M.bus); return g; };
  const osc = (A, t, tipo, f, v, d, o = {}) => { const s = A.createOscillator(); s.type = tipo; s.frequency.setValueAtTime(f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.df || d)); if (o.det) s.detune.value = o.det;
    const g = env(A, t, v, d, o.at); if (o.lp) { const l = A.createBiquadFilter(); l.type = "lowpass"; l.Q.value = o.q || 4; l.frequency.setValueAtTime(o.lp, t); l.frequency.exponentialRampToValueAtTime(Math.max(80, o.lp * 0.25), t + d); s.connect(l); l.connect(g); } else s.connect(g); s.start(t); s.stop(t + d + 0.03); };
  const ruido = (A, t, tipo, f, v, d) => { const s = A.createBufferSource(); s.buffer = SND._ruido(); const l = A.createBiquadFilter(); l.type = tipo; l.frequency.value = f; s.connect(l); l.connect(env(A, t, v, d)); s.start(t, Math.random() * 2); s.stop(t + d + 0.03); };
  const bombo = (A, t, v = 0.9) => osc(A, t, "sine", 150, v, 0.3, { f2: 42, df: 0.1 }), caja = (A, t, v = 0.4) => { ruido(A, t, "bandpass", 1900, v, 0.16); osc(A, t, "triangle", 210, v * 0.5, 0.09, { f2: 140 }); },
    hat = (A, t, v = 0.12, d = 0.04) => ruido(A, t, "highpass", 7500, v, d), palmas = (A, t, v = 0.35) => { for (const k of [0, 0.012, 0.024]) ruido(A, t + k, "bandpass", 1300, v, 0.1); };
  const acorde = (A, t, ns, tipo, v, d, o) => { for (const n of ns) osc(A, t, tipo, hz(n), v / ns.length, d, o); };
  const RAIZ = { electronica: [45, 45, 41, 43], perreo: [40, 40, 43, 38], guaracha: [43, 43, 46, 41], retro: [45, 50, 43, 48], banda: [40, 45, 47, 45] };
  const SON = { // s = paso 0-15, c = compás, t = cuándo, n = nota raíz del compás, sp = duración de un paso
    electronica(A, t, s, c, n, sp) { const corte = c % 16 >= 14; if (!corte && s % 4 === 0) bombo(A, t); if (s % 4 === 2) hat(A, t, 0.16, 0.07); if (s % 8 === 4) palmas(A, t, 0.28); if (s % 4) osc(A, t, "sawtooth", hz(n - 12), 0.26, sp * 0.9, { lp: 500 + 350 * Math.sin(c * 0.4) });
      if ([0, 3, 6, 10, 13].includes(s)) acorde(A, t, [n + 12, n + 15, n + 19, n + 22], "sawtooth", 0.3, 0.16, { lp: 1500 + 1300 * Math.sin((c + s / 16) * 0.35), q: 6 }); if (c % 8 >= 4 && s % 2 === 0) osc(A, t, "square", hz(n + 24 + [0, 7, 3, 10, 12, 7, 15, 10][s / 2]), 0.045, 0.14); },
    perreo(A, t, s, c, n, sp) { if (s % 8 === 0) bombo(A, t, 1); if (s % 8 === 3 || s % 8 === 6) caja(A, t, 0.42); if (s === 4 || s === 12) bombo(A, t, 0.6); if (s % 2 === 0) hat(A, t, 0.07); if ([0, 3, 6, 8, 11, 14].includes(s)) osc(A, t, "sine", hz(n - 12 + (s === 14 ? 3 : 0)), 0.6, sp * 1.9, { f2: hz(n - 12) });
      const mel = [0, -1, 3, -1, 7, 5, -1, 3, 0, -1, 3, -1, 2, -1, -2, -1][s]; if (c % 4 !== 3 && mel !== -1) osc(A, t, "triangle", hz(n + 24 + mel), 0.13, 0.2, { lp: 2600 }); if (s === 0) acorde(A, t, [n + 12, n + 15, n + 19], "sawtooth", 0.1, sp * 14, { lp: 700, at: 0.08 }); },
    guaracha(A, t, s, c, n, sp) { if (s % 4 === 0) bombo(A, t, 0.95); if ([2, 3, 6, 10, 11, 14].includes(s)) osc(A, t, "sine", s % 4 === 3 ? 420 : 310, 0.24, 0.09, { f2: 240 }); hat(A, t, s % 4 === 2 ? 0.16 : 0.05); if (s === 4 || s === 12) palmas(A, t, 0.22);
      if ([0, 3, 6, 8, 11, 14].includes(s)) osc(A, t, "sawtooth", hz(n + 24 + [0, 0, 0, 1, 0, 0, 3, 0, 0, 0, 0, 1, 0, 0, -2, 0][s]), 0.13, 0.13, { lp: 3000, q: 9 }); if (s % 4 === 2) osc(A, t, "square", hz(n - 12), 0.25, sp * 1.4, { lp: 420 }); if (c % 8 === 7 && s > 7) caja(A, t, 0.1 + s * 0.015); },
    retro(A, t, s, c, n, sp) { if (s % 4 === 0) bombo(A, t, 0.8); if (s % 8 === 4) caja(A, t, 0.38); if (s % 4 === 2) hat(A, t, 0.17, 0.1); if (s % 2 === 0) osc(A, t, "sawtooth", hz(n - 12 + (s % 4 === 2 ? 12 : 0)), 0.3, sp * 1.5, { lp: 900 });
      if (s === 0 || s === 6) acorde(A, t, [n + 12, n + 16, n + 19, n + 23], "sawtooth", 0.17, sp * 5, { lp: 1800, at: 0.02 }); const mel = [12, -1, 11, -1, 7, -1, -1, 4, -1, 7, -1, 9, 7, -1, 4, -1][s]; if (c % 8 > 3 && mel !== -1) osc(A, t, "square", hz(n + 24 + mel), 0.05, 0.2); },
    banda(A, t, s, c, n, sp) { if ([0, 7, 8].includes(s)) bombo(A, t, 0.8); if (s === 4 || s === 12) caja(A, t, 0.5); if (s % 2 === 0) hat(A, t, 0.12, 0.06); if (c % 8 === 7 && s > 11) caja(A, t, 0.35); if (s % 2 === 0) osc(A, t, "triangle", hz(n - 12 + (s === 14 ? 2 : 0)), 0.42, sp * 1.8);
      if ([0, 2, 5, 8, 10, 13].includes(s)) for (const d of [0, 7, 12]) osc(A, t, "sawtooth", hz(n + 12 + d), 0.075, sp * 2.1, { lp: 2300, det: d }); const mel = [0, 3, 5, 7, 5, 3, 0, -2][s >> 1]; if (c % 8 > 3 && s % 2 === 0) osc(A, t, "sawtooth", hz(n + 24 + mel), 0.07, sp * 2.2, { lp: 2800, q: 2 }); },
  };
  N.pulso = () => { const A = ctx(), L = M.L || N.actual; if (!L) return 0; return A && M.t0 && A.state === "running" ? Math.max(0, (A.currentTime - M.t0) * L.bpm / 60) : performance.now() / 1000 * L.bpm / 60; };
  function musica() {
    const A = ctx(); let L = null, vol = 0, corte = 300;
    if (I.dentro && N.actual) { L = N.actual; vol = N.cierre ? 0 : 0.55; corte = 16000; }
    else if (!I.dentro && !(window.CASINO && CASINO.dentro) && N.abierto() && !(window.ARRESTO && ARRESTO.activo)) { const f = player.car || player; let bd = 55;
      for (const q of N.lista) { const d = Math.hypot(q.x - f.x, q.y - f.y); if (d < bd) { bd = d; L = q; } } if (L) { const c = 1 - bd / 55; vol = 0.42 * c * c * (player.car ? 0.45 : 1); corte = 130 + 420 * c * c; } }
    if (!A) return; bus(A);
    if (!L) { M.bus.gain.setTargetAtTime(0, A.currentTime, 0.15); if (M.vol < 0.01) M.L = null; M.vol *= 0.7; return; }
    if (M.L !== L) { M.L = L; M.paso = 0; M.prox = A.currentTime + 0.08; M.t0 = M.prox; }
    M.vol = vol; M.bus.gain.setTargetAtTime(vol, A.currentTime, 0.12); M.filtro.frequency.setTargetAtTime(corte, A.currentTime, 0.1);
    const sp = 60 / L.bpm / 4; if (M.prox < A.currentTime - 0.25) { const salto = Math.ceil((A.currentTime - M.prox) / sp); M.paso += salto; M.prox += salto * sp; } // venía pausado
    while (M.prox < A.currentTime + 0.16) { const s = M.paso % 16, c = M.paso / 16 | 0; if (vol > 0.004) SON[L.genero](A, M.prox, s, c, RAIZ[L.genero][(c >> 1) % 4], sp); M.paso++; M.prox += sp; }
  }
  setInterval(() => { try { musica(); } catch (e) { console.warn("NOCHE música", e); } }, 50);

  // ---------------------------------------------------------------- plano del local
  const ropaFiesta = () => { const o = window.GENTE ? GENTE.vestir(P(["cuico", "cuico", "flaite", "tradicional", "turista"])) : {}; o.beanie = null; o.zapas = o.zapas || P(["#15151a", "#f2f2f0", "#5a3a22"]); o.scarf = null; o.mochila = null; o.coat = false; o.jacket = P(["#15151a", "#e8e4dc", "#b3122e", "#274a8a", "#5a2a6a", "#1f6a5a", "#d8a01a", "#c84a7a", "#2a2a30"]); return o; };
  const ropaGuardia = () => ({ jacket: "#0e0f12", pants: "#141519", hair: "#15110e", skin: P(["#c99572", "#a8765a"]), largo: false, alto: 1.14, ancho: 1.35, zapas: "#0b0b0b", cuero: 1 });
  function gen(plan, U) {
    const L = N.lista.find(q => q.i === plan.idx) || N.actual, disco = L.tipo === "disco", { LX, LZ } = plan; plan.club = L;
    const poner = (...a) => U.poner(plan, ...a), gente = (x, z, a, rol, o = {}) => { plan.gente.push(Object.assign({ x, z, a, rol, estado: "idle", ropa: ropaFiesta() }, o)); return plan.gente[plan.gente.length - 1]; };
    const ez = disco ? 3.2 : 2.6; plan.entrada.z = plan.puertas[0].z = plan.puntos[0].z = ez;
    plan.piezas.push({ r: [0, 0, LX, LZ], tipo: "club" });
    // baño en la esquina del fondo
    const bx = LX - 3.2, bz = LZ - 3.4; plan.piezas.push({ r: [bx, bz, LX, LZ], tipo: "bano" }); U.muroConPuerta(plan, true, bx, bz, LZ, bz + 1.1, 0.5); plan.muros.push([bx, bz - 0.07, LX, bz + 0.07]);
    poner("wc", LX - 0.45, LZ - 0.7, 0.45, 0.7, -Math.PI / 2); const lv = poner("lavamanos", bx + 1.7, LZ - 0.3, 0.6, 0.45, Math.PI);
    plan.puntos.push({ tipo: "accion", x: lv.x, z: lv.z - 0.8, n: "Mojarse la cara", accion: () => { CURADO.bajar(8); sub("Agua fría en la cara. Te mira un desconocido desde el espejo: eres tú.", 3); } });
    // barra
    const largo = disco ? 9 : 6.5, cx = disco ? 9.5 : 7, bzz = LZ - 1.9; poner("barraClub", cx, bzz, largo, 0.7, Math.PI, { largo }); poner("repisaClub", cx, LZ - 0.22, largo, 0.4, Math.PI, { largo });
    for (let x = cx - largo / 2 + 0.9; x < cx + largo / 2; x += 1.8) plan.puntos.push({ tipo: "club_" + L.id, x, z: bzz - 0.95, n: "Pedir en la barra" });
    for (let k = 0; k < (disco ? 2 : 1); k++) gente(cx + (k ? 2.2 : -1), LZ - 0.95, -Math.PI / 2, "barman", { ropa: { ...ropaGuardia(), alto: 1, ancho: 1, jacket: "#1b1b1f" } });
    // pista y cabina / escenario
    const pr = plan.pista = disco ? [12, 3, 20.5, 11] : [8.6, 2, 13.4, 7.2], pz = (pr[1] + pr[3]) / 2;
    if (L.banda) { poner("escenario", LX - 1.5, pz, 5, 2.4, -Math.PI / 2); gente(LX - 2.1, pz, Math.PI, "cantante", { alto: 0.45, pose: "charla", instr: "micro" }); gente(LX - 1.6, pz - 1.6, Math.PI, "guitarra", { alto: 0.45, instr: "guitarra" }); gente(LX - 0.95, pz + 1.3, Math.PI, "bateria", { alto: 0.45, instr: "bateria", pose: "baila" }); }
    else { poner("cabina", LX - 1.7, pz, disco ? 3 : 2, 0.8, -Math.PI / 2); gente(LX - 0.8, pz, Math.PI, "dj", { pose: "baila" }); }
    plan.puntos.push({ tipo: "accion", x: (pr[0] + pr[2]) / 2, z: pz, n: "Bailar", accion: () => bailar() });
    // mesas altas y sillones
    for (let x = disco ? 5 : 4.2; x < (disco ? LX - 4 : 8); x += disco ? 2.6 : 2.1) { const m = poner("mesaAlta", x, 0.95, 0.6, 0.6, 0); if (Math.random() < 0.75) gente(m.x - 0.65, m.z + 0.1, 0, "cliente", { pose: P(["charla", "", ""]), copa: true }); if (Math.random() < 0.6) gente(m.x + 0.62, m.z + 0.15, Math.PI, "cliente", { pose: P(["charla", "", ""]), copa: true }); }
    for (const z of disco ? [7, 9.8] : [5.4, 7.6]) { const s = poner("sofaClub", 0.6, z, 2.1, 0.8, Math.PI / 2); poner("mesaBaja", 1.75, z, 0.8, 0.5, Math.PI / 2); for (const d of [-0.5, 0.5]) if (Math.random() < 0.7) gente(s.x + 0.05, z + d, 0, "cliente", { estado: "sentado" }); }
    // gente bailando y en la barra
    const ya = [], n = disco ? 13 : L.banda ? 6 : 5;
    for (let k = 0; k < 200 && ya.length < n; k++) { const x = R(pr[0] + 0.5, pr[2] - 0.5), z = R(pr[1] + 0.5, pr[3] - 0.5); if (ya.some(q => Math.hypot(q[0] - x, q[1] - z) < 1)) continue; ya.push([x, z]); gente(x, z, L.banda || Math.random() < 0.4 ? R(-0.5, 0.5) : R(0, 6.28), "cliente", { pose: "baila", ritmo: R(0.9, 1.1) }); }
    for (let x = cx - largo / 2 + 0.9; x < cx + largo / 2 - 0.5; x += 1.8) if (Math.random() < 0.45) gente(x + 0.9, bzz - 0.75, Math.PI / 2, "cliente", { pose: P(["charla", ""]) });
    // guardias
    gente(1.2, ez + 1.5, 0, "guardia", { guardia: true, ropa: ropaGuardia() }); if (disco) gente(11, 1.6, Math.PI / 2, "guardia", { guardia: true, ropa: ropaGuardia() });
  }
  I.registrar("disco", { nombre: "Discoteca", tam: [24, 24, 16, 16, 5.2], gen }); I.registrar("bar", { nombre: "Bar", tam: [17, 17, 12, 12, 3.6], gen });
  const CARTA = {
    dejavu: [["Schop de medio", 3500, "trago", 13], ["Piscola", 4500, "trago", 20], ["Vino navegado", 3800, "trago", 15], ["Tabla del pub", 9900, "comida", 45]],
    lux: [["Vodka con energética", 6000, "trago", 24], ["Gin tonic", 6500, "trago", 21], ["Shot de la casa", 3000, "trago", 17]],
    clubk: [["Piscola doble", 6500, "trago", 32], ["Ron cola", 5000, "trago", 21], ["Jarra de terremoto", 7000, "trago", 36]],
    muchacha: [["Mojito de sandía", 5500, "trago", 17], ["Sour de calafate", 5900, "trago", 20], ["Schop", 3500, "trago", 13], ["Chorrillana", 11900, "comida", 60]],
    broadway: [["Schop artesanal", 4200, "trago", 14], ["Whisky", 7500, "trago", 26], ["Piscola", 4500, "trago", 20], ["Completo del escenario", 3500, "comida", 25]],
  };
  for (const L of LOCALES) I.MENUS["club_" + L.id] = { t: "🍸 Barra", items: [...CARTA[L.id], ["Agua mineral", 1500, "agua", 18]] };

  // ---------------------------------------------------------------- entrar, salir, horario
  N.entrar = (L) => { // lo llama interiores.js antes de abrir la puerta: true = pasa
    const di = (t) => { sub(`<b class="az">Guardia:</b> "${t}"`, 4); return false; };
    if (!N.abierto()) { sub(`<b class="am">${L.n}</b> está cerrado. Abre a las 22:00.`, 3); return false; }
    if (N.horas < L.vetoH) return di(`Tú no entrái. Vuelve en ${Math.ceil(L.vetoH - N.horas)} hora${L.vetoH - N.horas > 1 ? "s" : ""}, cuando se te pase.`);
    if (window.CURADO && CURADO.nivel > 88) return di("Compadre, no se puede ni parar. Vaya a tomar aire.");
    if (buscado > 1) return di("Con los Carabineros atrás tuyo, acá no.");
    if (L.cover && N.horas - L.pagado > 8) { if (dinero < L.cover) return di(`Son ${fmt(L.cover)} la entrada. Sin plata no hay fiesta.`); dinero -= L.cover; guardar(); L.pagado = N.horas; if (window.SND) SND.caja(); flash(`ENTRADA -${fmt(L.cover)}`, L.col[0]); }
    const arma = window.ARMAS && ARMAS.actual !== "mano"; if (arma) ARMAS.actual = "mano";
    N.actual = L; N.cierre = 0; I.baila = false; lioT = R(50, 110);
    setTimeout(() => { if (I.dentro && N.actual === L) sub(`${arma ? "Dejaste el fierro en guardarropía. " : ""}Barra al fondo, pista adelante. <b class="am">B</b> baila, <b class="am">clic</b> pega, <b class="am">Q</b> bloquea.`, 6); }, 900);
    return true;
  };
  N.salio = () => { N.actual = null; N.cierre = 0; I.baila = false; if (window.ADENTRO) ADENTRO.reset(); };
  N.expulsar = (motivo) => {
    const L = N.actual; if (!L) return; I.sacar(L.x + L.nx * 1.6, L.y + L.ny * 1.6, L.a);
    if (motivo === "cierre") { flash("SE ACABÓ LA FIESTA", "#ffd84a"); sub("Las cinco de la mañana. Afuera ya se siente el viento.", 4); return; }
    L.vetoH = N.horas + 3; player.estado = "caido"; player.fall = L.a; player.vx = L.nx * 5; player.vy = L.ny * 5; player.timer = 2.6; player.sangrado = true;
    if (window.PELEA) PELEA.vida = Math.max(5, PELEA.vida - 8); if (window.SND) SND.golpe(); flash("¡PA' AFUERA!", "#ff3d6e"); sub(`<b class="az">Guardia:</b> "${P(["Y no volvái.", "Aquí se viene a pasarla bien, gil.", "Anda a pelear con el viento."])}"`, 4);
  };

  // ---------------------------------------------------------------- bailar
  const enPista = () => { const r = I.plan && I.plan.pista; return r && I.x > r[0] - 0.3 && I.x < r[2] + 0.3 && I.z > r[1] - 0.3 && I.z < r[3] + 0.3; };
  let baileT = 0, lioT = 60;
  function bailar() { if (I.baila) { I.baila = false; return; } if (!enPista()) { sub("Para bailar, métete a la pista.", 2); return; } I.baila = true; baileT = 2.5; sub("Bailando. Muévete o aprieta <b class=\"am\">B</b> para parar.", 2.5); }
  N.tecla = (e) => { if (e.repeat) return e.code === "KeyB" || e.code === "KeyF"; if (e.code === "KeyF") return window.ADENTRO && ADENTRO.forcejear(); if (e.code === "KeyB") { bailar(); return true; } return false; };
  const PIROPOS = ["¡Wena, qué ritmo!", "¡Eso, mi rey, dale!", "Bailái más tieso que el monumento a Magallanes.", "¡Se nota que eres de acá, bailái contra el viento!", "¿Cómo se llama ese paso? ¿El pingüino?", "¡Una vuelta más y te invito un copete!"];

  // ---------------------------------------------------------------- cada cuadro adentro (lo llama interiores.js)
  N.dentro = (dt) => {
    const L = N.actual; if (!L) return; if (window.CLIMA && CLIMA.tick) CLIMA.tick(dt); // la noche avanza aunque estés adentro
    if (I.baila && !enPista()) I.baila = false;
    if (I.baila && (baileT -= dt) <= 0) { baileT = R(5, 9); const q = I.plan.gente.filter(g => g.pose === "baila" && !g.sim && g.rol === "cliente" && Math.hypot(g.x - I.x, g.z - I.z) < 4); if (q.length) { P(q).a += 0; sub(`<b class="az">En la pista:</b> "${P(PIROPOS)}"`, 2.8); } if (window.CURADO) CURADO.bajar(1); }
    if (!N.cierre && !N.abierto()) { N.cierre = 0.01; sub("Prendieron las luces. <b>¡Cerramos, cabros!</b>", 4); for (const q of I.plan.gente) if (q.pose === "baila") q.pose = ""; }
    if (N.cierre) { N.cierre += dt; if (N.cierre > 14) { N.expulsar("cierre"); return; } }
    if ((lioT -= dt) <= 0) { lioT = R(70, 150); const c = I.plan.gente.filter(q => !q.sim && q.rol === "cliente" && q.estado !== "sentado" && q.ropa && Math.hypot(q.x - I.x, q.z - I.z) < 5); if (c.length && window.ADENTRO && !ADENTRO.agarre && Math.random() < 0.6) ADENTRO.provocar(P(c)); }
  };
  let hAnt = hora(); setInterval(() => { const h = hora(); N.horas += (h - hAnt + 24) % 24; hAnt = h; }, 400); // horas corridas (sirve aunque adelantes la hora o duermas)

  // ---------------------------------------------------------------- afuera: fila, grupos fumando y alguna pelea
  const nuevo = (L, x, y, a, arq, extra) => { if (collideWorld(x, y, 0.3)) return null; const ropa = arq === "guardia" ? ropaGuardia() : window.GENTE ? GENTE.vestir(arq) : ropaNueva(); if (arq !== "guardia") ropa.mochila = null;
    const p = Object.assign({ r: null, i: 0, t: 0, dir: 1, side: 1, spd: 1.3, walk: Math.random() * 6, ropa, estado: "servicio", base: "servicio", timer: 0, x, y, bx: x, by: y, a, ba: a, evento: true, ia: {}, noche: L, accT: performance.now() / 1000 + R(1, 8) }, extra || {}); gente.push(p); L.gente.push(p); return p; };
  function poblar(L) {
    const tx = -L.ny, ty = L.nx, en = (u, v) => [L.x + tx * u + L.nx * v, L.y + ty * u + L.ny * v], lado = Math.random() < 0.5 ? 1 : -1, arq = () => P(["cuico", "flaite", "tradicional", "turista", "flaite"]);
    nuevo(L, ...en(-1.4 * lado, 0.8), L.a, "guardia", { nombre: "Guardia", hp: 220 });
    for (let k = 0, n = 4 + (Math.random() * 5 | 0); k < n; k++) nuevo(L, ...en((1.5 + k * 0.85) * lado, 0.95 + R(-0.12, 0.12)), Math.atan2(-ty * lado, -tx * lado) + R(-0.3, 0.3), arq(), Math.random() < 0.3 ? { prop: "cigarro" } : null);
    for (let g = 0; g < 2; g++) { const u = (g ? -4.6 : 4.2) * lado + R(-1, 1), v = 2.3 + R(0, 0.5), n = 2 + (Math.random() * 2 | 0); for (let k = 0; k < n; k++) { const q = k / n * 6.283; const [x, y] = en(u + Math.cos(q) * 0.65, v + Math.sin(q) * 0.65), [cx, cy] = en(u, v); nuevo(L, x, y, Math.atan2(cy - y, cx - x), arq(), { estado: "charla", base: "charla", prop: P(["cigarro", "cigarro", "botella", null]) || undefined }); } }
    nuevo(L, ...en(-6.5 * lado, 0.9), L.a, "curaito", { prop: "botella" });
  }
  const suyo = (p) => p.estado === "servicio" || p.estado === "charla";
  function despoblar(L, lejos) { for (const p of L.gente) { if (!gente.includes(p)) continue; p.evento = false; if (lejos) quitarPeaton(p); else if (suyo(p)) { p.base = null; p.estado = "camina"; p.r = null; } } L.gente = []; L.rina = null; }
  function rina(L) { // dos de la fila se agarran: se turnan los golpes hasta que uno cae
    const c = L.gente.filter(p => p.estado === "servicio" && p.nombre !== "Guardia" && gente.includes(p)); if (c.length < 2) return; const a = P(c), b = c.filter(q => q !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
    if (Math.hypot(a.x - b.x, a.y - b.y) > 3) return; const x = a.x + L.nx * 1.6, y = a.y + L.ny * 1.6; if (collideWorld(x, y, 0.5)) return;
    a.x = x - 0.5; a.y = y; b.x = x + 0.5; b.y = y; a.a = 0; b.a = Math.PI; a.rina = b.rina = true; L.rina = { a, b, t: 0, n: 5 + (Math.random() * 5 | 0) }; if (Math.hypot(player.x - x, player.y - y) < 25) sub('<b class="az">En la fila:</b> "¡Pelea, pelea!"', 2.5); }
  let ant = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = Math.min(0.3, (now - ant) / 1000); ant = now; if (I.dentro || (window.CASINO && CASINO.dentro)) return; const f = player.car || player, ab = N.abierto();
    for (const L of N.lista) {
      const d = Math.hypot(L.x - f.x, L.y - f.y);
      if (!L.gente.length) { if (ab && d < 95 && (L.repT = (L.repT || 0) - dt) <= 0) { L.repT = 40; poblar(L); L.rinaT = R(25, 70); } continue; }
      if (d > 150) { despoblar(L, true); L.repT = 0; continue; } if (!ab) { despoblar(L, false); L.repT = 0; continue; }
      for (const p of L.gente) if (p.estado === "servicio" && !p.rina) { p.a = p.ba + Math.sin(now / 1500 + p.walk) * 0.25; }
      const r = L.rina;
      if (r) { const { a, b } = r; if (![a, b].every(p => gente.includes(p) && p.estado === "servicio")) { a.rina = b.rina = false; L.rina = null; continue; }
        for (const p of [a, b]) p.golpeT = Math.max(0, (p.golpeT || 0) - dt); if ((r.t -= dt) <= 0) { r.t = R(0.6, 1.1); const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a]; x.golpeT = 0.35; y.heridoN = (y.heridoN || 0) + 1; if (d < 30 && window.SND) SND.golpe();
          if (--r.n <= 0) { y.estado = "caido"; y.timer = 8; y.base = null; y.fall = x.a; x.estado = "huye"; x.timer = 8; x.base = null; a.rina = b.rina = false; L.rina = null; L.rinaT = R(90, 180); } } }
      else if ((L.rinaT -= dt) <= 0) { L.rinaT = 60; if (Math.random() < 0.6) rina(L); }
    }
  }, 100);

  // ---------------------------------------------------------------- fachadas: letrero de neón dibujado a mano, puerta, marquesina y resplandor en la vereda
  function neon(L) { // lienzo 1024×512: tubos de neón (trazo blanco + halo de color)
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle";
    const tubo = (col, w, f) => { for (const [a, b, s] of [[w * 3.4, 0.22, 46], [w * 1.7, 0.6, 24], [w, 1, 10]]) { g.strokeStyle = col; g.lineWidth = a; g.globalAlpha = b; g.shadowColor = col; g.shadowBlur = s; f(); } g.globalAlpha = 1; g.shadowBlur = 0; g.strokeStyle = "#fffdf5"; g.lineWidth = w * 0.36; f(); };
    const [a, b, d] = L.col, txt = (t, x, y, font, col, w) => { g.font = font; tubo(col, w, () => g.strokeText(t, x, y)); }, arco = (x, y, r, i, f) => { g.beginPath(); g.arc(x, y, r, i, f); g.stroke(); }, lin = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    if (L.forma === "doble") { g.globalAlpha = 0.35; g.font = "italic 900 170px Georgia"; g.strokeStyle = c2(b); g.lineWidth = 8; g.strokeText("Dejavu", 536, 214); g.globalAlpha = 1; txt("Dejavu", 512, 230, "italic 900 170px Georgia", a, 11); txt("PUB", 512, 400, "900 84px Arial", c2(b), 8); tubo(d, 6, () => { lin(150, 400, 390, 400); lin(634, 400, 874, 400); }); }
    else if (L.forma === "rayos") { tubo(b, 7, () => { for (let i = -5; i <= 5; i++) lin(512 + i * 34, 150 - Math.abs(i) * 5, 512 + i * 88, 30 + Math.abs(i) * 9); }); txt("LUX", 512, 280, "900 260px 'Arial Black',Arial", a, 13); txt(L.frase, 512, 454, "700 52px Arial", d, 5); }
    else if (L.forma === "k") { tubo(d, 9, () => { g.beginPath(); g.moveTo(512, 16); g.lineTo(760, 190); g.lineTo(512, 372); g.lineTo(264, 190); g.closePath(); g.stroke(); }); txt("K", 512, 200, "900 230px 'Arial Black',Arial", a, 14); txt("CLUB", 160, 190, "900 90px Arial", b, 8); tubo(b, 7, () => { lin(800, 130, 960, 130); lin(800, 190, 1000, 190); lin(800, 250, 960, 250); }); txt(L.frase, 512, 448, "700 62px Arial", a, 6); }
    else if (L.forma === "sandia") { tubo(b, 13, () => arco(200, 170, 150, 0.1, 3.04)); tubo(a, 10, () => { arco(200, 165, 118, 0.1, 3.04); lin(78, 178, 322, 178); }); tubo("#ffe9b0", 6, () => { for (const [x, y] of [[150, 208], [200, 222], [250, 208], [172, 250], [228, 250]]) lin(x, y, x, y + 14); }); txt("Muchacha", 640, 190, "italic 700 138px 'Brush Script MT','Segoe Script',cursive", a, 9); txt(L.frase, 600, 400, "700 72px Arial", b, 7); }
    else { txt("BROADWAY", 512, 210, "900 146px 'Arial Black',Arial", a, 10); txt(L.frase, 512, 352, "700 62px Arial", b, 6); for (let i = 0; i < 64; i++) { const u = i / 64 * 2640, x = u < 960 ? 32 + u : u < 1320 ? 992 : u < 2280 ? 992 - (u - 1320) : 32, y = u < 960 ? 70 : u < 1320 ? 70 + (u - 960) : u < 2280 ? 430 : 430 - (u - 2280); g.fillStyle = i % 2 ? d : "#fff6d8"; g.shadowColor = a; g.shadowBlur = 22; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }
    return c; }
  const c2 = (c) => c;
  N.neon = neon;
  (window.EXTRAS3D = window.EXTRAS3D || []).push(({ THREE, scene, H }) => {
    const box = new THREE.BoxGeometry(1, 1, 1), neg = new THREE.MeshStandardMaterial({ color: "#131318", roughness: 0.55 }), met = new THREE.MeshStandardMaterial({ color: "#8d9299", metalness: 0.85, roughness: 0.35 });
    const gl = document.createElement("canvas"); gl.width = gl.height = 128; { const g = gl.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,.95)"); r.addColorStop(0.4, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); } const glT = new THREE.CanvasTexture(gl);
    const vivos = [];
    for (const L of N.lista) {
      const g = new THREE.Group(), W = Math.min(L.len - 0.4, 9), alto = Math.min(Math.max(3, L.b.h - 0.3), 3.5), y0 = H(L.x + L.nx, L.y + L.ny); g.position.set(L.x, y0, L.y); g.rotation.y = Math.PI / 2 - L.a; scene.add(g); // +z local = hacia la calle
      const cj = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(box, m); q.scale.set(w, h, d); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
      cj(W, alto + 1, 0.1, 0, alto / 2 - 0.5, 0.05, new THREE.MeshStandardMaterial({ color: new THREE.Color(L.col[0]).multiplyScalar(0.13), roughness: 0.6 }));
      cj(1.9, 2.5, 0.08, 0, 1.2, 0.13, neg); const luz = [];
      const lum = (col, f) => { const m = new THREE.MeshBasicMaterial({ color: col }); luz.push({ m, c: new THREE.Color(col), f }); return m; };
      for (const s of [-1, 1]) { cj(0.82, 2.2, 0.06, s * 0.44, 1.1, 0.19, new THREE.MeshStandardMaterial({ color: "#26262e", metalness: 0.4, roughness: 0.35 })); cj(0.05, 0.7, 0.07, s * 0.12, 1.1, 0.26, met); cj(0.05, 2.4, 0.06, s * 0.98, 1.2, 0.2, lum(L.col[1], 3)); }
      cj(2.01, 0.05, 0.06, 0, 2.42, 0.2, lum(L.col[1], 3)); cj(2.6, 0.12, 1.1, 0, 2.62, 0.6, neg); cj(2.6, 0.04, 0.04, 0, 2.6, 1.16, lum(L.col[0], 3));
      // cordón de la fila
      for (const x of [1.5, 3, 4.5]) if (x < W / 2 + 1.5) { for (const s of [-1, 1]) if (s > 0 || x < 2) cj(0.06, 0.95, 0.06, x * s, 0.48, 1.55, met); } if (W > 5) cj(Math.min(3, W / 2), 0.05, 0.05, 1.5 + Math.min(3, W / 2) / 2, 0.82, 1.55, new THREE.MeshStandardMaterial({ color: L.col[1], roughness: 0.9 }));
      // letrero
      const t = new THREE.CanvasTexture(neon(L)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const lw = Math.min(W * 0.95, 6.4), sm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), s = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw / 2), sm);
      const ly = Math.max(2.75 + lw / 4, alto - 0.2); s.position.set(0, ly, 0.34); g.add(s); const fondo = cj(lw * 1.02, lw / 2, 0.12, 0, ly, 0.2, neg); fondo.castShadow = false; luz.push({ m: sm, c: new THREE.Color("#ffffff"), f: 1.25 });
      // resplandor aditivo en la vereda y en el muro
      const hal = (w, h, col, f) => { const m = new THREE.MeshBasicMaterial({ map: glT, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.add(q); luz.push({ m, c: new THREE.Color(col), f, halo: true, q }); return q; };
      const sue = hal(W + 5, 8, L.col[0], 0.32); sue.rotation.x = -Math.PI / 2; sue.position.set(0, 0.16, 3); const mur = hal(lw * 1.9, lw * 1.35, L.col[0], 0.14); mur.position.set(0, ly, 0.42);
      vivos.push({ L, luz, fase: Math.random() * 9 });
    }
    setInterval(() => { // prende con la noche; parpadea apenas, como un tubo viejo
      const n = window.CLIMA ? CLIMA.noche : 0, ab = N.abierto(), t = performance.now() / 1000; for (const v of vivos) { const e = ab ? Math.max(0.25, n) : 0.06, p = M.L === v.L ? 0.85 + 0.15 * Math.exp(-(N.pulso() % 1) * 4) : 1, par = v.L.id === "dejavu" && Math.sin(t * 13 + v.fase) * Math.sin(t * 3.1) > 0.93 ? 0.45 : 1;
        for (const l of v.luz) { l.m.color.copy(l.c).multiplyScalar(l.halo ? l.f * e * p * (ab ? n : 0) : Math.max(0.16, l.f * e * p * par)); if (l.q) l.q.visible = ab && n > 0.05; } } }, 60);
  });
})();
