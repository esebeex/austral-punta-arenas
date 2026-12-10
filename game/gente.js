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
  };
  const NOMBRE = { tradicional: "Vecino", cuico: "Caballero de parka", flaite: "Loco de la esquina", curaito: "Curaito", operario: "Operario", turista: "Turista" };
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
  // pesos [tradicional, cuico, flaite, curaito, operario, turista] y densidad (fracción de GENTE_MAX) según zona y hora
  const ORD = ["tradicional", "cuico", "flaite", "curaito", "operario", "turista"];
  function mezcla(z, h) {
    const noche = h >= 21 || h < 6, madrug = h >= 5 && h < 9;
    const M = {
      centro:    noche ? [[3, 1, 2, 3, 0, 1], 0.45] : [[5, 2, 1, 0, 1, 3], 1],
      croata:    noche ? [[3, 4, 1, 0.5, 0, 0], 0.4] : [[3, 6, 0.5, 0, 0.3, 0.5], 0.75],
      errazuriz: noche ? [[1, 0.5, 4, 5, 0, 0.3], 0.9] : [[5, 2, 1, 0.3, 1, 1], 0.8],
      costanera: madrug ? [[2, 1, 0.3, 0.2, 5, 1], 0.6] : noche ? [[2, 1, 2, 1.5, 0.5, 1.5], 0.55] : [[3, 2, 1, 0, 1.5, 5], 0.9],
      ripio:     [[4, 0.3, 0.5, 0.3, 2, 0.5], 0.12],
      barrio:    noche ? [[5, 1, 2, 1, 0.3, 0], 0.35] : [[7, 2, 1.5, 0.2, 0.7, 0.3], 0.7],
    }[z];
    return M;
  }
  function elegir(z) { const [w] = mezcla(z, hora()); let s = w.reduce((a, b) => a + b, 0), r = Math.random() * s; for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return ORD[i]; return "tradicional"; }
  function vestir(arq) { const o = ARQ[arq](); o.arq = arq; o.skin = o.skin || P(PIEL); o.hair = o.hair || P(PELO); o.largo = o.largo ?? Math.random() < 0.4; o.alto = o.alto || R(0.9, 1.1); o.ancho = o.ancho || R(0.9, 1.2);
    if (arq === "flaite") o.flaite = true; return o; }
  // ropaNueva sin posición (conductores que se bajan, etc.): usa la zona del jugador
  window.ropaNueva = ropaNueva = () => vestir(elegir(zona(player.x, player.y)));
  window.GENTE = { zona, mezcla, vestir, ARQ, NOMBRE };
  // --- aparición: arquetipo según dónde nace y menos gente donde la zona es tranquila
  const spawnOrig = spawnPeaton; let zJ = "centro", zT = 0;
  spawnPeaton = window.spawnPeaton = function (cerca, dmin, dmax) {
    const t = performance.now(); if (t - zT > 2000) { zT = t; zJ = zona(player.x, player.y); }
    if (dmax === undefined && gente.filter(q => !q.perro).length >= GENTE_MAX * mezcla(zJ, hora())[1]) return null;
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
})();
