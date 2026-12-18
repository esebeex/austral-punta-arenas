// Gente de Punta Arenas: arquetipos con ropa por capas, paso propio y diálogos, repartidos según barrio y hora.
//  tradicional (magallánico), cuico (profesional austral), flaite, curaito (bohemio nocturno), operario (puerto/carga), turista.
// Sin violencia gráfica: reaccionan con frases, bocinazos, arrancan o llaman a Carabineros.
"use strict";
(() => {
  const P = (a) => a[Math.random() * a.length | 0], R = (a, b) => a + Math.random() * (b - a), hora = () => (window.CLIMA && CLIMA.hora) ?? 13;
  const PIEL = ["#e8c0a0", "#d6a07c", "#c99572", "#b07a58", "#8d5a3c"], PELO = ["#1a120c", "#2a1d14", "#4a3020", "#6b4a2e", "#8a8378", "#c9b48a"];
  const ARQ = {
    tradicional: () => ({ jacket: P(["#2b2a28", "#3a3226", "#4a3a2a", "#2a3328", "#34302c", "#5a4632", "#1f2a3a"]), patron: P([0, 1, 1, 3]),
      pants: P(["#22262e", "#2d3e5c", "#3a3328", "#2a2a2a"]), zapas: P(["#3a2616", "#4a3020", "#2a1c12"]), beanie: Math.random() < 0.6 ? P(["#3a3a3a", "#5a2a22", "#2a3a4a", "#4a4232", "#6b6458"]) : null,
      scarf: Math.random() < 0.4 ? P(["#5a2a22", "#3a3a3a", "#6b5a3a"]) : null, coat: Math.random() < 0.3, spd: R(1.15, 1.4), cuero: 1 }),
    cuico: () => ({ jacket: P(["#1c2433", "#c4ab84", "#222226", "#3e4a36", "#5a5f66", "#7a2a2a"]), patron: 0, nylon: 0.55,
      pants: P(["#c8b48a", "#2a2a30", "#3b3f48", "#2d3e5c"]), zapas: P(["#5a3a22", "#111111", "#6a4a30"]), beanie: null,
      scarf: Math.random() < 0.5 ? P(["#8a1c2a", "#c9b48a", "#2a3a5a", "#d8d2c4"]) : null, coat: Math.random() < 0.4, mochila: Math.random() < 0.3 ? "#222" : null, spd: R(1.45, 1.75), cuero: 1 }),
    flaite: () => Object.assign(window.ropaFlaite ? ropaFlaite() : {}, Math.random() < 0.45 ? { jacket: P(["#e8e21a", "#ff6a1a", "#1ac8e8", "#e81a6a", "#5aff3a"]), nylon: 0.85 } : { nylon: 0.4 }, { spd: R(0.95, 1.2) }),
    curaito: () => ({ jacket: P(["#4a4036", "#5a2e2e", "#2e3a4a", "#3a3a2a", "#6a5a48"]), patron: P([0, 2, 3]), pants: P(["#3a3a3a", "#4a4234", "#2d3e5c"]),
      zapas: P(["#5a5048", "#3a3a3a", "#8a8070"]), beanie: Math.random() < 0.5 ? P(["#7a1c1c", "#2a2a2a", "#4a6a3a"]) : null, scarf: null, coat: false, spd: R(0.75, 1.0), tamb: R(0.25, 0.45) }),
    operario: () => ({ jacket: P(["#2a3a5a", "#1f2a3a", "#3a3a3a", "#c8501a"]), pants: P(["#2a3a5a", "#2a2a2a"]), chaleco: P(["#ff7a1a", "#d6f03a", "#ff7a1a"]),
      zapas: P(["#3a2616", "#1b1b1b"]), beanie: P(["#ff7a1a", "#2a2a2a", "#1f2a3a", null]), spd: R(1.3, 1.5), nylon: 0.3, cuero: 1, refl: 1 }),
    turista: () => ({ jacket: P(["#d83a2a", "#ff8a1a", "#1aa0b8", "#e8c81a", "#3a7ad8", "#2a8a4a"]), patron: P([0, 0, 3]), nylon: 0.75,
      pants: P(["#3a3a3a", "#4a4a40", "#5a5a5a"]), zapas: P(["#6a6a6a", "#3a4a5a", "#8a5a2a"]), beanie: Math.random() < 0.6 ? P(["#d83a2a", "#1aa0b8", "#e8e8e8", "#2a2a2a"]) : null,
      mochila: P(["#d83a2a", "#2a4a6a", "#4a5a3a", "#e8a01a"]), spd: R(0.85, 1.15), mira: 1 }),
    // Carabinero de a pie: patrulla el centro como un peatón más (mismo sistema de arquetipos). Uniforme verde
    // carabinero (la gorra se aproxima con el gorro/beanie, no hay pieza de visera en el sistema de ropa actual).
    carabinero: () => ({ jacket: "#39432c", pants: "#39432c", patron: 0, zapas: "#17140f", beanie: "#1f2419",
      scarf: null, coat: false, spd: R(1.0, 1.15), cuero: 1 }),
    // Interno del Complejo Penitenciario (carcel.js, Módulo 3): CERO overoles naranjos — ropa casual desordenada,
    // como se ve en una cárcel chilena real (poleras de fútbol a rayas, buzos, polerones con capucha, gorro jockey,
    // a veces un cuello/pañuelo tapando media cara). Un set de colores al azar entre varias combinaciones.
    reo: () => { const set = P([
        { jacket: "#c9ced6", pants: "#232327", raya: "#15151a" },  // polera a rayas blanco/negro
        { jacket: "#1b2a5a", pants: "#20233a", raya: "#e9e9ea" },  // polera a rayas azul
        { jacket: "#7a1420", pants: "#262626", raya: "#e9e9ea" },  // polera a rayas roja
        { jacket: "#3a3a3a", pants: "#2a2a2a", raya: null },       // polerón gris liso
        { jacket: "#2e3a28", pants: "#2a2a2a", raya: null },       // buzo deportivo verde oliva
        { jacket: "#4a4036", pants: "#33302a", raya: null },       // polerón café
      ]);
      return { jacket: set.jacket, pants: set.pants, raya: set.raya, zapas: "#1b1b1b",
        beanie: Math.random() < 0.55 ? P(["#1b1b1b", "#2a2a2a", "#3a3a3a", "#7a1420", "#1b2a5a"]) : null,
        scarf: null, coat: false, mascara: Math.random() < 0.2 ? "#1d1d1f" : null, spd: R(0.95, 1.1), cuero: 0 }; },
    // Gendarme: uniforme gris-oliva (distinto del verde de Carabineros, para no confundirlos a simple vista).
    gendarme: () => ({ jacket: "#4c5248", pants: "#3a3e37", patron: 0, zapas: "#171410", beanie: "#2e322c",
      scarf: null, coat: false, spd: R(1.0, 1.15), cuero: 1 }),
  };
  const NOMBRE = { tradicional: "Vecino", cuico: "Caballero de parka", flaite: "Loco de la esquina", curaito: "Curaito", operario: "Operario", turista: "Turista", carabinero: "Carabinero", reo: "Interno", gendarme: "Gendarme" };
  // --- zonas
  const segs = (re) => { const out = []; for (const r of MAP.roads) if (re.test(r.n || "")) for (let i = 0; i + 1 < r.p.length; i++) out.push([r.p[i], r.p[i + 1]]); return out; };
  const dSeg = (x, y, S) => { let b = 1e9; for (const [a, c] of S) { const dx = c[0] - a[0], dy = c[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
    b = Math.min(b, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return b; };
  const ERR = segs(/Presidente Federico Err[aá]zuriz/), COST = segs(/Costanera/), RIP = []; for (const r of MAP.roads) if (r.ripio) for (let i = 0; i + 1 < r.p.length; i++) RIP.push([r.p[i], r.p[i + 1]]);
  const DREAMS = (MAP.pois || []).find(p => /Dreams/i.test(p.n)) || { x: 159.5, y: 354 };
  function zona(x, y) {
    if (RIP.length && dSeg(x, y, RIP) < 45) return "ripio";
    if (Math.hypot(x - DREAMS.x, y - DREAMS.y) < 160 || dSeg(x, y, COST) < 70) return "costanera";
    if (dSeg(x, y, ERR) < 45) return "errazuriz";
    if (Math.hypot(x, y) < 500) return "centro";
    const b = window.currentBarrio ? currentBarrio(x, y) : ""; if (/Croata/i.test(b)) return "croata";
    return "barrio";
  }
  // pesos [tradicional, cuico, flaite, curaito, operario, turista, carabinero] y densidad (fracción de GENTE_MAX) según zona y hora
  const ORD = ["tradicional", "cuico", "flaite", "curaito", "operario", "turista", "carabinero"];
  function mezcla(z, h) {
    const noche = h >= 21 || h < 6, madrug = h >= 5 && h < 9;
    const M = {
      centro:    noche ? [[3, 1, 2, 3, 0, 1, 0.4], 0.45] : [[5, 2, 1, 0, 1, 3, 0.5], 1],
      croata:    noche ? [[3, 4, 1, 0.5, 0, 0, 0], 0.4] : [[3, 6, 0.5, 0, 0.3, 0.5, 0], 0.75],
      errazuriz: noche ? [[1, 0.5, 4, 5, 0, 0.3, 0.3], 0.9] : [[5, 2, 1, 0.3, 1, 1, 0.4], 0.8],
      costanera: madrug ? [[2, 1, 0.3, 0.2, 5, 1, 0.2], 0.6] : noche ? [[2, 1, 2, 1.5, 0.5, 1.5, 0.2], 0.55] : [[3, 2, 1, 0, 1.5, 5, 0.3], 0.9],
      ripio:     [[4, 0.3, 0.5, 0.3, 2, 0.5, 0], 0.12],
      barrio:    noche ? [[5, 1, 2, 1, 0.3, 0, 0], 0.35] : [[7, 2, 1.5, 0.2, 0.7, 0.3, 0], 0.7],
    }[z];
    return M;
  }
  function elegir(z) { const [w] = mezcla(z, hora()); let s = w.reduce((a, b) => a + b, 0), r = Math.random() * s; for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return ORD[i]; return "tradicional"; }
  function vestir(arq) { const o = ARQ[arq](); o.arq = arq; o.skin = o.skin || P(PIEL); o.hair = o.hair || P(PELO); o.largo = o.largo ?? Math.random() < 0.4; o.alto = o.alto || R(0.9, 1.1); o.ancho = o.ancho || R(0.9, 1.2);
    if (arq === "flaite") o.flaite = true; if (arq === "carabinero") o.carabinero = true;
    if (arq === "reo") o.reo = true; if (arq === "gendarme") o.gendarme = true; return o; }
  // ropaNueva sin posición (conductores que se bajan, etc.): usa la zona del jugador
  window.ropaNueva = ropaNueva = () => vestir(elegir(zona(player.x, player.y)));
  window.GENTE = { zona, mezcla, vestir, ARQ, NOMBRE };
  // --- aparición: arquetipo según dónde nace y menos gente donde la zona es tranquila
  const spawnOrig = spawnPeaton; let zJ = "centro", zT = 0;
  spawnPeaton = window.spawnPeaton = function (cerca, dmin, dmax) {
    const t = performance.now(); if (t - zT > 2000) { zT = t; zJ = zona(player.x, player.y); }
    if (dmax === undefined && gente.filter(q => !q.perro && !q.evento).length >= GENTE_MAX * mezcla(zJ, hora())[1]) return null;
    const p = spawnOrig(cerca, dmin, dmax); if (!p || p.perro) return p;
    const arq = elegir(zona(p.x, p.y)); p.ropa = vestir(arq); p.spd = p.ropa.spd; if (p.ropa.tamb) p.tamb = p.ropa.tamb;
    return p;
  };
  // --- diálogos por arquetipo (con enfriamiento por persona y sin repetir la última frase)
  const D = window.TRANSITO && TRANSITO.DIALOGOS;
  const BANCO = {
    rajao_tradicional: ["¡Vai rajao, oye!", "¡Más despacio, hijo, que hay hielo!", "¡Bájale po, compadre!", "¡Así se mata la gente, ah!", "¡Ni que fuera la Ruta 9!"],
    rajao_cuico: ["¡Qué irresponsable! Voy a anotar la patente.", "¡Increíble! ¡Esto lo reporto altiro!", "¡Oiga! ¡Hay límites de velocidad, ¿sabe?!", "¡Qué falta de educación vial!", "¡Le voy a llamar a Carabineros!"],
    rajao_curaito: ["¡Eeeh, pa' dónde vai, compadre!", "¡Casi me llevai, hermanito!", "¡Ooh, la velociiidad…!", "¡Tranqui, tranqui po!"],
    rajao_operario: ["¡Ojo, que estamos trabajando!", "¡Despacio en la zona de carga!", "¡Oiga! ¡Hay maquinaria!", "¡Bájale, compa!"],
    rajao_turista: ["¡Wow! ¡Cuidado!", "Uy… ¡qué rápido manejan acá!", "¡Ey! ¡Despacio, por favor!", "¡Casi! ¡Qué susto!"],
    corte_flaite: ["¡Ohh, medio corte!", "¡Uuh, medio corte el loco!", "¡Ohh, pasó volando!", "¡Esa es la actitud, hermano!", "¡Corte, compadre!", "¡Ohh, quién te conoce!", "¡Uff, terrible de rápido el loco!"],
    amb_tradicional: ["Buenas.", "Qué viento, ¿ah?", "Va a nevar, se le siente en los huesos.", "Hay que pasar a comprar pan.", "Ya no es como antes Punta Arenas, ah.", "Buenas tardes, joven."],
    amb_cuico: ["Permiso, voy apurado.", "Sí, sí, la reunión es a las cuatro…", "¿Me permite? Gracias.", "Ese auto debería estar en un taller.", "Llámame al celular después."],
    amb_flaite: ["¿Qué onda, loco?", "¡Wena, hermano!", "¿Teni una luquita?", "¿Qué mirai?", "Ya po, ¿y?", "Bacán el auto, ¿ah?"],
    amb_curaito: ["Compadre… ¿sabe dónde queda la Errázuriz?", "¡Salud, hermanito!", "Una más y me voy, palabra.", "¿Me presta pa' la micro?", "Hace frío… ¿o no?", "¡Usted es buena persona, oiga!"],
    amb_operario: ["Buenas. Saliendo del turno.", "Viene un barco a las seis.", "Ojo por ahí, que pasan grúas.", "Harto viento pa' descargar hoy."],
    amb_turista: ["Excuse me… ¿el Estrecho es por allá?", "¡Qué lindo el mar!", "¿Dónde puedo comer cordero?", "¿Me saca una foto?", "¿El pingüino es por acá?"],
  };
  if (D) Object.assign(D, BANCO);
  const ult = {};
  function frase(ctx) { const l = BANCO[ctx]; let f; do f = P(l); while (l.length > 1 && f === ult[ctx]); ult[ctx] = f; return f; }
  if (window.TRANSITO) { const decirO = TRANSITO.decir;
    TRANSITO.decir = (c, ctx, quien, prio) => { const a = c && c.ropa && c.ropa.arq;
      if (a) { const t = performance.now(); if (!prio && c.__dT && t - c.__dT < 9000) return false; c.__dT = t;
        const k = ctx + "_" + a; if (D && D[k]) { ctx = k; if (quien === "Peatón" || quien === "Loco de la esquina") quien = NOMBRE[a]; } }
      return decirO(c, ctx, quien, prio); }; }
  // --- comentarios al pasar a pie cerca (cada persona, una vez cada ~40 s)
  let ambT = 0;
  setInterval(() => {
    if (!window.TRANSITO || player.car || window.MENU_ABIERTO || (window.INTERIOR && INTERIOR.dentro)) return;
    const t = performance.now(); if (t < ambT) return;
    let b = null, bd = 6; for (const p of gente) { if (p.perro || !p.ropa || !p.ropa.arq || p.estado !== "camina") continue; const d = Math.hypot(p.x - player.x, p.y - player.y); if (d < bd && (!p.__aT || t - p.__aT > 40000)) { bd = d; b = p; } }
    if (!b) return; b.__aT = t; ambT = t + 5000 + Math.random() * 6000;
    if (Math.random() < 0.6) TRANSITO.decir(b, "amb", NOMBRE[b.ropa.arq]);
  }, 700);

  // ------------------------------------------------------------------------------------------------------------
  // Eventos y Personajes Locales (2026-12-15): el mimo de la Costanera, malabaristas de fuego en semáforos,
  // manifestación/paro con batucada (Plaza Muñoz Gamero o Zona Franca) e incendios esporádicos de casas.
  // Reusan: anclaVereda/posPeaton/ropaNueva/sub (vida.js), window.SIG (semáforos reales, game.js), blds/bGrid
  // (edificios reales, game.js), window.MARCADORES (letrero flotante, vista3d.js) y el nuevo window.FUEGOS_EXTRA
  // (fuego/humo en puntos fijos, vista3d.js updateFuegoExtra — igual estilo al de los autos quemados pero sin
  // depender de `cars`, para no arriesgar romper nada de ese sistema).
  // Estados nuevos de `gente`: "fijo" (mimo), "malabar" (malabarista) y "paro" (manifestante). vida.js solo agrega
  // una línea que delega en GENTE.tickEvento(p, dt) y los excluye del despacho por lejanía (p.evento).
  window.FUEGOS_EXTRA = window.FUEGOS_EXTRA || [];
  const trajeMimo = () => ({ jacket: "#f0f0ec", pants: "#161616", zapas: "#161616", beanie: "#161616", scarf: null, raya: "#161616",
    hair: "#161616", skin: "#f2e7d8", largo: false, alto: 1, ancho: 0.95 }); // blanco y negro, piel pálida (cara "pintada" con lo que el sistema de ropa permite)
  const trajeMalabarista = () => ({ jacket: P(["#c81818", "#e8841a", "#1a7ab8", "#7a1cb8"]), patron: 2, pants: "#1a1a1a",
    zapas: "#f2f2f2", beanie: P(["#e8c81a", "#c81818", "#1a7ab8"]), scarf: P(["#e8c81a", "#1a7ab8", null]),
    hair: P(PELO), skin: P(PIEL), largo: false, alto: R(0.95, 1.08), ancho: 1 });

  // vereda caminable cerca de (x, y) lista para empujar a `gente` como peatón "fijo" (null si no hay dónde pararlo)
  function puntoFijo(x, y, maxD = 50) {
    const an = anclaVereda(x, y, maxD); if (!an) return null;
    const p = { r: an.r, i: an.i, t: an.t, side: an.side, dir: 1, spd: 0, walk: Math.random() * 6, timer: 0, evento: true, x: 0, y: 0, a: 0 };
    posPeaton(p); if (collideWorld(p.x, p.y, 0.4) || inSea(p.x, p.y)) return null;
    return p;
  }

  // --- 1) El mimo de la Costanera: fijo de por vida, te queda mirando si te acercas y de vez en cuando te imita
  let MIMO = null, mimoGestoT = 6;
  function crearMimo() {
    const sitio = (MAP.pois || []).find(q => /^Costanera$/i.test(q.n)) || { x: 510, y: 217.4 };
    const p = puntoFijo(sitio.x, sitio.y, 80) || puntoFijo(-57.8, 471.9, 80); // alterno: "Reloj histórico" (Costanera, entrada al puerto)
    if (!p) return;
    p.ropa = trajeMimo(); p.ropa.arq = "mimo"; p.nombre = "El Mimo de la Costanera"; p.estado = p.base = "fijo"; p.quieto0 = p.a;
    gente.push(p); MIMO = p;
  }
  function tickMimo(p, dt) {
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (d < 16) {
      p.a = Math.atan2(player.y - p.y, player.x - p.x);
      mimoGestoT -= dt;
      if (mimoGestoT <= 0 && p.estado === "fijo") { mimoGestoT = 8 + Math.random() * 9;
        p.estado = "saluda"; p.timer = 2.2; if (d < 9 && Math.random() < 0.7) sub("El mimo te queda mirando y te imita con un gesto exagerado.", 2.5); }
    } else p.a = p.quieto0;
  }

  // --- 2) Malabaristas de fuego en semáforos: 2-3 a la vez, en semáforos reales (window.SIG, k:"S"); rotan de poste
  const metaMalab = 2 + (Math.random() < 0.5 ? 1 : 0);
  const MALAB = { activos: [], lista: null, rotT: 75 + Math.random() * 45 };
  function semaforosConTrafico() { return MALAB.lista || (MALAB.lista = (window.SIG || []).filter(s => s.k === "S")); }
  function nuevoMalabarista() {
    const S = semaforosConTrafico(); if (!S.length) return null;
    for (let k = 0; k < 12; k++) {
      const s = S[Math.random() * S.length | 0];
      if (MALAB.activos.some(m => Math.hypot(m.sx - s.x, m.sy - s.y) < 70)) continue;
      const p = puntoFijo(s.x, s.y, 35); if (!p) continue;
      p.ropa = trajeMalabarista(); p.ropa.arq = "malabarista"; p.nombre = "Malabarista"; p.estado = p.base = "malabar";
      p.sx = s.x; p.sy = s.y; p.fase = Math.random() * 10; p.a = p.quieto0 = Math.atan2(s.y - p.y, s.x - p.x);
      gente.push(p); return p;
    }
    return null;
  }
  function quitarMalabarista(p) { if (p.bolas) for (const b of p.bolas) { const i = window.FUEGOS_EXTRA.indexOf(b); if (i >= 0) window.FUEGOS_EXTRA.splice(i, 1); } quitarPeaton(p); }
  function tickMalabarista(p, dt) {
    p.fase += dt * 7.5;
    const cx = p.x + Math.cos(p.quieto0) * 0.4, cy = p.y + Math.sin(p.quieto0) * 0.4; // f.h es relativo al suelo (lo suma H() en updateFuegoExtra)
    if (!p.bolas) { p.bolas = [0, 1, 2].map(() => ({ humo: false })); for (const b of p.bolas) window.FUEGOS_EXTRA.push(b); }
    p.bolas.forEach((b, i) => { const f = p.fase + i * (Math.PI * 2 / 3), r = 0.3; // 3 antorchas en cascada (patrón de malabares)
      Object.assign(b, { x: cx + Math.cos(f) * r, y: cy + Math.sin(f) * r * 0.5, h: 1.15 + Math.abs(Math.sin(f * 1.3)) * 0.5, burn: 18, r: 0.3 }); });
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    p.a = d < 11 ? Math.atan2(player.y - p.y, player.x - p.x) : p.quieto0;
  }

  // --- batucada procedural (Web Audio, mismo estilo que sonido.js): osciladores + el ruido ya creado por SND,
  // más fuerte cerca del foco de la manifestación; no suena si el navegador todavía no desbloqueó el audio
  const BAT = { activo: false, x: 0, y: 0, nextT: 0, beat: 0 };
  function tonoBat(f, dur, tipo, vol) { const A = window.SND && SND._ctx(); if (!A || vol <= 0.0005) return;
    const t = A.currentTime, o = A.createOscillator(), g = A.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(SND._master()); o.start(t); o.stop(t + dur + 0.05); }
  function golpeBat(dur, vol, frec) { const A = window.SND && SND._ctx(), buf = window.SND && SND._ruido(); if (!A || !buf || vol <= 0.0005) return;
    const s = A.createBufferSource(); s.buffer = buf; const f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = frec;
    const g = A.createGain(), t = A.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(SND._master()); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  function tickBatucada(dt) {
    if (!BAT.activo) return;
    const f = player.car || player, d = Math.hypot(f.x - BAT.x, f.y - BAT.y), vol = Math.max(0, 1 - d / 150);
    if (vol <= 0.01) return;
    BAT.nextT -= dt; if (BAT.nextT > 0) return;
    BAT.beat = (BAT.beat + 1) % 8; BAT.nextT = 0.24; // ~125 figuras/min: surdo en cada tiempo, caixa en contratiempo
    golpeBat(0.22, 0.55 * vol, 140);
    if (BAT.beat % 2) tonoBat(1500 + Math.random() * 300, 0.07, "square", 0.14 * vol);
    if (BAT.beat === 0) tonoBat(85, 0.18, "sine", 0.32 * vol);
  }

  // --- 3) Manifestación/paro con batucada: esporádica, en la Plaza Muñoz Gamero o la Zona Franca
  const CHANT = ["¡El que no salta, paga el paro!", "¡Más sueldo para los profes!", "¡Educación digna ahora!", "¡Paro, paro, compañero!", "¡Así, así, así se lucha, ah!"];
  const PARO = { activo: false, gente: [], marcador: null, t: 0, chantT: 3, coolT: 120 + Math.random() * 120, bx: 0, by: 0 };
  function sitioParo() {
    const zf = Math.random() < 0.5 ? puntoFijo(2000, -3330, 120) : null; // "Acceso Zona Franca"
    if (zf) return { x: zf.x, y: zf.y, nombre: "la Zona Franca" };
    const pl = puntoFijo(3.5, 7.2, 70); // Plaza de Armas Benjamín Muñoz Gamero
    return pl ? { x: pl.x, y: pl.y, nombre: "la Plaza Muñoz Gamero" } : null;
  }
  function empezarParo() {
    if (PARO.activo) return;
    const s = sitioParo(); if (!s) return;
    const n = 6 + (Math.random() * 7 | 0);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, rad = 2.6 + Math.random() * 2.2, x = s.x + Math.cos(a) * rad, y = s.y + Math.sin(a) * rad;
      if (collideWorld(x, y, 0.5) || inSea(x, y)) continue;
      const p = { r: null, i: 0, t: 0, side: 1, dir: 1, spd: 0, walk: Math.random() * 6, timer: 0, evento: true, x, y, a: a + Math.PI, ropa: ropaNueva() };
      p.estado = p.base = "paro"; gente.push(p); PARO.gente.push(p);
    }
    if (!PARO.gente.length) return; // sin dónde pararlos (muy encajonado): no deja el letrero ni la batucada sonando solos
    PARO.marcador = { x: s.x, z: s.y, col: "#d8201c", txt: "PARO DOCENTE" };
    (window.MARCADORES = window.MARCADORES || []).push(PARO.marcador);
    PARO.activo = true; PARO.bx = s.x; PARO.by = s.y; PARO.t = 100 + Math.random() * 70; PARO.chantT = 4;
    BAT.activo = true; BAT.x = s.x; BAT.y = s.y;
    sub(`Hay una manifestación con batucada en ${s.nombre}.`, 4.5);
  }
  function terminarParo() {
    for (const p of PARO.gente) quitarPeaton(p); PARO.gente = [];
    if (PARO.marcador) PARO.marcador.oculto = true; PARO.marcador = null;
    PARO.activo = false; BAT.activo = false;
  }
  function tickParo(p) { p.walk += 0.02; } // bamboleo suave de la columna de pie (no camina: "parados", la alternativa que ya da el pedido)
  function tickParoEvento(dt) {
    if (PARO.activo) {
      PARO.t -= dt; if (PARO.t <= 0) { terminarParo(); PARO.coolT = 260 + Math.random() * 260; return; }
      PARO.chantT -= dt; if (PARO.chantT <= 0 && Math.hypot(player.x - PARO.bx, player.y - PARO.by) < 100) { PARO.chantT = 9 + Math.random() * 7; sub(`<b class="az">Manifestante:</b> "${P(CHANT)}"`, 3); }
    } else { PARO.coolT -= dt; if (PARO.coolT <= 0) { PARO.coolT = 1e9; empezarParo(); if (!PARO.activo) PARO.coolT = 200; } }
  }

  // --- 4) Incendios de casas al azar: fuego/humo visibles en un edificio real cercano al jugador; se apagan solos
  // tras un rato (simulando que llegó ayuda fuera de cámara, con aviso en pantalla). LÍMITE CONOCIDO, a propósito:
  // no se conectó el camión de bomberos real (camiones.js `despachar`/`rutaPoli`): ese despacho exige que el foco
  // en llamas sea un elemento de `cars` (c.dead, c.burn, y lo revisa con `cars.includes(f)`), y engañarlo metiendo
  // un edificio en `cars` arriesgaba romper el dibujo/física/choques de autos reales para ahorrarse poco. Si más
  // adelante se quiere el camión de verdad apagando la casa, lo más limpio es agregar a camiones.js un tipo de
  // misión que no dependa de `cars.includes`, no seguir parchando esto.
  const INCENDIO = { activo: false, foco: null, t: 0, dur: 0, coolT: 150 + Math.random() * 150 };
  function elegirCasaCercana() {
    const f = player.car || player, tmp = [];
    gQuery(bGrid, bSt, f.x - 160, f.y - 160, f.x + 160, f.y + 160, tmp);
    const cand = [];
    for (const i of tmp) { const b = blds[i]; if (!b || b.extra || b.n || b.h < 2.5 || b.h > 13) continue; // sin hitos con nombre ni galpones/torres
      if (Math.hypot(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) > 35) continue; // tamaño de casa, no de manzana entera
      const d = Math.hypot(b.cx - f.x, b.cy - f.y); if (d < 35 || d > 160) continue; // cerca pero no encima
      cand.push(b); }
    return cand.length ? cand[Math.random() * cand.length | 0] : null;
  }
  function empezarIncendioCasa() {
    if (INCENDIO.activo) return false;
    const b = elegirCasaCercana(); if (!b) return false;
    const foco = { x: b.cx, y: b.cy, h: b.h + 0.3, burn: 18, r: 1.5, humo: true };
    window.FUEGOS_EXTRA.push(foco); INCENDIO.activo = true; INCENDIO.foco = foco; INCENDIO.t = 0; INCENDIO.dur = 55 + Math.random() * 35;
    for (const p of gente) if (!p.evento && (p.estado === "camina" || p.estado === "espera") && Math.hypot(p.x - b.cx, p.y - b.cy) < 25) { p.estado = "huye"; p.timer = 2 + Math.random() * 3; }
    sub("🔥 Se está incendiando una casa cerca. Se escuchan sirenas de Bomberos acercándose.", 4.5);
    return true;
  }
  function tickIncendioEvento(dt) {
    if (INCENDIO.activo) {
      INCENDIO.t += dt; INCENDIO.foco.burn = Math.max(0, 18 * (1 - INCENDIO.t / INCENDIO.dur));
      if (INCENDIO.t >= INCENDIO.dur) { const i = window.FUEGOS_EXTRA.indexOf(INCENDIO.foco); if (i >= 0) window.FUEGOS_EXTRA.splice(i, 1);
        INCENDIO.activo = false; INCENDIO.coolT = 220 + Math.random() * 260; sub("Bomberos llegó y apagó el incendio (fuera de cámara).", 4); }
    } else { INCENDIO.coolT -= dt; if (INCENDIO.coolT <= 0) { INCENDIO.coolT = Math.random() < 0.35 && empezarIncendioCasa() ? 220 + Math.random() * 260 : 90; } }
  }

  // --- rotación de malabaristas + reloj de los eventos esporádicos (una sola llamada por cuadro, no por peatón)
  function tickEventos(dt) {
    MALAB.rotT -= dt; if (MALAB.rotT <= 0 && MALAB.activos.length) { MALAB.rotT = 75 + Math.random() * 45;
      const np = nuevoMalabarista(); if (np) { const viejo = MALAB.activos.shift(); quitarMalabarista(viejo); MALAB.activos.push(np); } }
    tickBatucada(dt); tickParoEvento(dt); tickIncendioEvento(dt);
    if (MIMO && (MIMO.base !== "fijo" || !gente.includes(MIMO)) && Math.hypot(player.x - MIMO.x, player.y - MIMO.y) > 90) { // lo espantaron: vuelve otro día
      if (gente.includes(MIMO)) quitarPeaton(MIMO); MIMO = null; crearMimo(); }
  }
  window.GENTE.tickEvento = function (p, dt) {
    if (p.estado === "fijo") tickMimo(p, dt);
    else if (p.estado === "malabar") tickMalabarista(p, dt);
    else if (p.estado === "paro") tickParo(p);
  };

  crearMimo();
  while (MALAB.activos.length < metaMalab) { const p = nuevoMalabarista(); if (!p) break; MALAB.activos.push(p); }
  const _tickVidaEventos = window.VIDA.update;
  window.VIDA.update = function (dt) { _tickVidaEventos(dt); tickEventos(dt); };
  window.GENTE.forzarParo = empezarParo; window.GENTE.forzarIncendio = empezarIncendioCasa; // para probar desde la consola sin esperar el azar
})();
