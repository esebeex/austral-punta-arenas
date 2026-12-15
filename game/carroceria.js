// CARROCERÍAS: arma autos como una superficie continua (no un perfil plano extruido).
//  - Cuerpo bajo: pila de contornos en planta (nariz y cola redondeadas, costado con curva, tapabarros marcados) desde el zócalo
//    hasta la línea de hombro; capó y maletero son tapas combadas. Cabina: otra pila de contornos que se cierra hacia el techo.
//  - Cada cara cae en un grupo (material): pintura, vidrio, negro, faro, piloto, cromo, interior. Faros y pilotos son parches de la
//    misma superficie, así que calzan con la curva. La puerta del conductor sale también separada (grupo `puerta`) para abrirla.
//  - Medidas reales en metros: x adelante, y arriba, z a la derecha (conductor en z < 0). x = 0 al medio de los ejes.
// `crear(THREE).auto(tipo, nivel)` → { G: {grupo: BufferGeometry}, base, puerta, conductor, E }. nivel 0 = completo, 1 = lejano.
const curva = (P) => { // interpolación suave monótona por tramos (pendientes de Catmull limitadas)
  const n = P.length, m = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / ((b[0] - a[0]) || 1); });
  for (let i = 0; i < n - 1; i++) {
    const d = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
    if (Math.abs(d) < 1e-6) { m[i] = m[i + 1] = 0; } else { const l = 3 * Math.abs(d); if (Math.abs(m[i]) > l) m[i] = Math.sign(d) * l; if (Math.abs(m[i + 1]) > l) m[i + 1] = Math.sign(d) * l; }
  }
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
};
const mix = (a, b, t) => a + (b - a) * t, lim = (x, a, b) => Math.max(a, Math.min(b, x)), gs = (x, s) => Math.exp(-((x / s) ** 2));
const cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const uni = (a) => { const l = Math.hypot(...a); if (!(l > 1e-9)) return [0, 1, 0]; return [a[0] / l, a[1] / l, a[2] / l]; };

// sh = línea de hombro (borde del capó, cintura y maletero) · cab = [pie del parabrisas, borde delantero del techo, pie de la luneta, borde trasero del techo]
// yr = alto del techo · wb/wt = medio ancho de la cabina abajo/arriba (fracción de W/2) · pil = pilares negros [x, ancho] · pta = puerta del conductor [delante, atrás]
export const AUTOS = {
  sedan: { xf: 2.3, xb: -2.25, W: 1.8, wx: 1.34, rr: 0.325, sill: 0.2, yr: 1.46, cab: [1.06, 0.3, -1.64, -0.94], wb: 0.9, wt: 0.655, pil: [[-0.1, 0.1]], c: 0.15, pta: [0.86, -0.12], pta2: -1.0,
    sh: [[-2.3, 0.92], [-1.95, 1.0], [-1.4, 1.025], [-0.4, 0.985], [0.6, 0.95], [1.1, 0.935], [1.6, 0.885], [2.0, 0.805], [2.3, 0.71]] },
  hatch: { xf: 2.0, xb: -1.95, W: 1.73, wx: 1.25, rr: 0.315, sill: 0.2, yr: 1.49, cab: [0.98, 0.26, -1.86, -1.42], wb: 0.9, wt: 0.665, pil: [[-0.12, 0.1]], c: 0.2, pta: [0.8, -0.14], pta2: -0.92, spoiler: 1,
    sh: [[-2.0, 0.96], [-1.5, 1.03], [-0.5, 0.99], [0.5, 0.955], [0.98, 0.94], [1.4, 0.885], [1.75, 0.8], [2.0, 0.71]] },
  chico: { xf: 1.8, xb: -1.75, W: 1.62, wx: 1.17, rr: 0.29, sill: 0.2, yr: 1.5, cab: [0.98, 0.26, -1.66, -1.36], wb: 0.91, wt: 0.69, pil: [[-0.1, 0.09]], c: 0.18, pta: [0.78, -0.12], pta2: -0.84, spoiler: 1,
    sh: [[-1.8, 0.95], [-1.3, 1.02], [-0.4, 0.98], [0.5, 0.95], [0.98, 0.935], [1.3, 0.885], [1.58, 0.8], [1.8, 0.7]] },
  suv: { xf: 2.27, xb: -2.22, W: 1.85, wx: 1.34, rr: 0.36, sill: 0.3, yr: 1.69, cab: [1.1, 0.34, -2.08, -1.72], wb: 0.91, wt: 0.69, pil: [[-0.06, 0.1], [-1.06, 0.1]], c: 0.17, pta: [0.9, -0.08], pta2: -1.0, plast: 1, barras: 1, spoiler: 1,
    sh: [[-2.3, 1.06], [-1.7, 1.14], [-0.5, 1.1], [0.6, 1.07], [1.1, 1.055], [1.6, 1.01], [2.0, 0.94], [2.27, 0.84]] },
  station: { xf: 2.3, xb: -2.35, W: 1.8, wx: 1.34, rr: 0.325, sill: 0.2, yr: 1.48, cab: [1.06, 0.3, -2.24, -1.86], wb: 0.9, wt: 0.665, pil: [[-0.1, 0.1], [-1.08, 0.1]], c: 0.16, pta: [0.86, -0.12], pta2: -1.0, barras: 1,
    sh: [[-2.4, 0.95], [-1.8, 1.02], [-0.5, 0.985], [0.6, 0.95], [1.1, 0.935], [1.6, 0.885], [2.0, 0.805], [2.3, 0.71]] },
  coupe: { xf: 2.15, xb: -2.1, W: 1.77, wx: 1.29, rr: 0.315, sill: 0.17, yr: 1.35, cab: [0.98, 0.2, -1.58, -0.78], wb: 0.89, wt: 0.63, pil: [[-0.5, 0.12]], c: 0.17, pta: [0.8, -0.52],
    sh: [[-2.15, 0.88], [-1.8, 0.95], [-1.2, 0.965], [-0.3, 0.915], [0.6, 0.88], [1.0, 0.865], [1.5, 0.815], [1.9, 0.73], [2.15, 0.64]] },
  kaze: { xf: 2.2, xb: -2.14, W: 1.76, wx: 1.3, rr: 0.315, sill: 0.15, yr: 1.29, cab: [0.92, 0.12, -1.7, -0.7], wb: 0.88, wt: 0.6, pil: [[-0.48, 0.12]], c: 0.16, pta: [0.74, -0.5], doble: 1,
    sh: [[-2.2, 0.87], [-1.85, 0.94], [-1.3, 0.95], [-0.3, 0.885], [0.6, 0.83], [0.95, 0.81], [1.5, 0.755], [1.95, 0.665], [2.2, 0.57]] },
  potro: { xf: 2.4, xb: -2.38, W: 1.91, wx: 1.36, rr: 0.35, sill: 0.17, yr: 1.38, cab: [0.72, -0.08, -1.78, -0.96], wb: 0.87, wt: 0.6, pil: [[-0.66, 0.13]], c: 0.22, pta: [0.54, -0.68], musculo: 1, doble: 1,
    sh: [[-2.42, 0.93], [-2.0, 1.01], [-1.4, 1.02], [-0.5, 0.955], [0.4, 0.935], [0.8, 0.93], [1.5, 0.905], [2.1, 0.85], [2.4, 0.76]] },
  pickup: { xf: 2.62, xb: -2.62, W: 1.86, wx: 1.6, rr: 0.385, sill: 0.42, yr: 1.8, cab: [1.28, 0.6, -0.92, -0.78], wb: 0.9, wt: 0.7, pil: [[-0.28, 0.1]], c: 0.12, pta: [1.08, -0.3], plast: 1, caja: -1.06,
    sh: [[-2.65, 1.1], [-1.1, 1.13], [0, 1.13], [0.8, 1.12], [1.3, 1.11], [1.9, 1.07], [2.35, 0.99], [2.62, 0.89]] },
  dcab: { xf: 2.62, xb: -2.66, W: 1.86, wx: 1.6, rr: 0.385, sill: 0.42, yr: 1.81, cab: [1.28, 0.6, -1.26, -1.1], wb: 0.9, wt: 0.7, pil: [[-0.02, 0.1]], c: 0.12, pta: [1.08, -0.04], pta2: -0.92, plast: 1, caja: -1.4,
    sh: [[-2.7, 1.1], [-1.4, 1.13], [0, 1.13], [0.8, 1.12], [1.3, 1.11], [1.9, 1.07], [2.35, 0.99], [2.62, 0.89]] },
  van: { xf: 2.4, xb: -2.35, W: 1.78, wx: 1.5, rr: 0.335, sill: 0.25, yr: 1.98, cab: [1.82, 1.02, -2.26, -2.14], wb: 0.95, wt: 0.83, pil: [[0.36, 0.1], [-0.95, 0.1]], c: 0.14, pta: [1.42, 0.34], pta2: -0.9, furgon: 1,
    sh: [[-2.4, 1.08], [-1, 1.12], [0.8, 1.12], [1.5, 1.1], [1.85, 1.06], [2.15, 0.96], [2.4, 0.82]] },
  // micro/colectivo (urbano, ~9 m) y furgón alto (ambulancia SAMU, ~5,9 m): lados rectos, parabrisas y luneta casi verticales
  // (poca caída), techo plano larguísimo. `pil` trae varios parantes para repartir muchas ventanas iguales, como un bus de verdad.
  // sh casi plano hasta muy cerca de la punta (la caída sólo en los últimos centímetros): da el frente/cola de panel recto
  // de un bus de verdad, en vez de un capó de auto que se va angostando de a poco.
  bus: { xf: 4.6, xb: -4.6, W: 2.5, wx: 2.2, rr: 0.46, sill: 0.42, yr: 2.85, cab: [4.05, 3.68, -4.12, -3.75], wb: 0.97, wt: 0.94,
    pil: [[2.85, 0.09], [1.55, 0.08], [0.25, 0.08], [-1.05, 0.08], [-2.35, 0.08]], c: 0.16, pta: [3.35, 2.55], pta2: -0.75, furgon: 1, plast: 1, recto: 1,
    sh: [[-4.6, 0.84], [-4.48, 1.0], [-1, 1.06], [1, 1.06], [4.48, 1.0], [4.6, 0.84]] },
  sprinter: { xf: 2.95, xb: -2.95, W: 2.0, wx: 1.85, rr: 0.36, sill: 0.3, yr: 2.35, cab: [2.25, 1.35, -2.86, -2.7], wb: 0.95, wt: 0.88,
    pil: [[0.55, 0.09], [-0.75, 0.08], [-2.05, 0.08]], c: 0.14, pta: [1.95, 1.05], pta2: -1.65, furgon: 1, plast: 1, recto: 1,
    sh: [[-2.95, 0.86], [-2.82, 1.04], [-0.8, 1.1], [0.8, 1.1], [2.82, 1.04], [2.95, 0.86]] },
};

// ópticas: faro/piloto = [q adentro, q afuera, alto adentro (abajo, arriba), alto afuera]; q 0 = centro del auto, > 1 dobla al costado.
// par/toma = [medio ancho, abajo, arriba] · pat = altura de la patente trasera · corte = línea del portalón · tipoP = dibujo del piloto
const OPT = {
  hatch: { piloto: [0.74, 1.4, 0.62, 0.95, 0.66, 0.98], tapa: 0.72, corte: 0.42, pat: 0.56, rx: 4 }, chico: { piloto: [0.8, 1.35, 0.55, 0.96, 0.6, 0.98], tapa: 0.78, corte: 0.4, pat: 0.56, rx: 4, faro: [0.5, 1.4, 0.64, 0.88, 0.76, 0.97], par: [0.4, 0.68, 0.8] },
  suv: { piloto: [0.56, 1.42, 0.7, 0.9, 0.68, 0.96], corte: 0.42, pat: 0.56, tapa: 0.8, faro: [0.56, 1.36, 0.74, 0.9, 0.78, 0.95], par: [0.5, 0.6, 0.88] },
  station: { piloto: [0.76, 1.4, 0.6, 0.95, 0.64, 0.98], tapa: 0.74, corte: 0.46, pat: 0.58, rx: 4 },
  coupe: { faro: [0.5, 1.34, 0.72, 0.88, 0.8, 0.96], piloto: [0.44, 1.35, 0.7, 0.9, 0.73, 0.92], par: [0.4, 0.66, 0.8] },
  kaze: { faro: [0.46, 1.3, 0.76, 0.9, 0.82, 0.96], piloto: [0.42, 1.02, 0.63, 0.93, 0.63, 0.93], par: [0.36, 0.68, 0.79], toma: [0.8, 0.12, 0.46], tipoP: "redondo", rx: 8 },
  potro: { faro: [0.62, 1.16, 0.72, 0.92, 0.76, 0.95], piloto: [0.36, 0.96, 0.64, 0.9, 0.64, 0.9], par: [0.6, 0.58, 0.9], toma: [0.8, 0.14, 0.38], tipoP: "barras", rx: 12 },
  pickup: { faro: [0.62, 1.2, 0.7, 0.95, 0.74, 0.96], piloto: [0.86, 1.2, 0.4, 0.94, 0.4, 0.94], par: [0.6, 0.56, 0.95], toma: [0.7, 0.16, 0.36], pat: 0.2, corte: 0.3, rx: 10 },
  van: { faro: [0.62, 1.3, 0.66, 0.9, 0.8, 0.98], piloto: [0.9, 1.15, 0.4, 0.9, 0.4, 0.9], par: [0.46, 0.5, 0.68], pat: 0.5, corte: 0.3, tapa: 0.84, rx: 10 },
  bus: { faro: [0.66, 1.0, 0.56, 0.88, 0.6, 0.92], piloto: [0.7, 1.0, 0.3, 0.68, 0.3, 0.68], par: [0.6, 0.56, 0.86], pat: 0.32, corte: 0.2, tapa: 0.9, rx: 6 },
  sprinter: { faro: [0.64, 1.1, 0.62, 0.92, 0.72, 0.97], piloto: [0.8, 1.1, 0.34, 0.76, 0.34, 0.76], par: [0.5, 0.52, 0.76], pat: 0.4, corte: 0.24, tapa: 0.86, rx: 8 } };
OPT.dcab = OPT.pickup;
// dibujos de las ópticas: mapa de color y mapa de lo que enciende
export function texturas(THREE) {
  const tex = (w, h, f, color = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const disco = (g, x, y, r, pasos) => { const d = g.createRadialGradient(x, y, 0, x, y, r); for (const [k, c] of pasos) d.addColorStop(k, c); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // en las ópticas a (0 adentro → 1 afuera) va en x; abajo del canvas = abajo del foco
  const faro = tex(512, 192, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#30353a"); d.addColorStop(0.5, "#8d969d"); d.addColorStop(1, "#23272b"); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.35; for (let x = 0; x < w; x += 9) { g.fillStyle = x % 18 ? "#dfe5ea" : "#14171a"; g.fillRect(x, 0, 3, h); } g.globalAlpha = 1;
    for (const [x, r] of [[165, 62], [310, 56]]) { disco(g, x, 88, r + 14, [[0, "#0b0d0f"], [0.9, "#15181b"], [1, "#b9c1c7"]]); disco(g, x - 6, 80, r, [[0, "#ffffff"], [0.3, "#cfdbe4"], [0.75, "#6f7f8c"], [1, "#1a2026"]]); }
    g.fillStyle = "#e8eef2"; g.fillRect(30, h - 30, w - 130, 13); const a = g.createLinearGradient(w - 110, 0, w, 0); a.addColorStop(0, "#a85a10"); a.addColorStop(1, "#d98a2a"); g.fillStyle = a; g.fillRect(w - 100, 16, 100, h - 32); });
  const faroE = tex(512, 192, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (const [x, r] of [[165, 62], [310, 56]]) disco(g, x, 86, r, [[0, "#fffaf0"], [0.55, "#fff0d0"], [1, "#2a241a"]]); g.fillStyle = "#e8f2ff"; g.fillRect(30, h - 30, w - 130, 13); });
  const base = (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#a3131a"); d.addColorStop(0.5, "#6d060b"); d.addColorStop(1, "#3c0306"); g.fillStyle = d; g.fillRect(0, 0, w, h); };
  const P = {
    led: [(g, w, h) => { base(g, w, h); g.fillStyle = "#c9ced2"; g.fillRect(26, h * 0.6, 110, h * 0.24); g.fillStyle = "#b5601c"; g.fillRect(w - 150, h * 0.6, 120, h * 0.24); g.fillStyle = "#e2303a"; g.fillRect(24, h * 0.22, w - 48, h * 0.2); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.strokeRect(24, h * 0.22, w - 48, h * 0.2); },
      (g, w, h) => { g.fillStyle = "#2a0000"; g.fillRect(0, 0, w, h); g.fillStyle = "#000"; g.fillRect(26, h * 0.56, 110, h * 0.32); g.fillRect(w - 150, h * 0.56, 120, h * 0.32); g.fillStyle = "#ff2a20"; g.fillRect(24, h * 0.22, w - 48, h * 0.2); }],
    barras: [(g, w, h) => { g.fillStyle = "#0c0c0e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.fillStyle = "#9c1017"; g.fillRect(26 + i * 162, 14, 128, h - 28); g.fillStyle = "#d8343c"; g.fillRect(40 + i * 162, 26, 18, h - 52); } },
      (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#f02018"; for (let i = 0; i < 3; i++) g.fillRect(26 + i * 162, 14, 128, h - 28); }],
    redondo: [(g, w, h) => { g.fillStyle = "#0d0d0f"; g.fillRect(0, 0, w, h); for (const x of [130, 382]) { g.save(); g.translate(x, h / 2); g.scale(1.25, 1); disco(g, 0, 0, h * 0.46, [[0, "#3a0406"], [0.42, "#5c070b"], [0.5, "#d62a33"], [0.8, "#a0141b"], [1, "#2a0305"]]); g.restore(); } },
      (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (const x of [130, 382]) { g.save(); g.translate(x, h / 2); g.scale(1.25, 1); disco(g, 0, 0, h * 0.46, [[0, "#200000"], [0.45, "#300000"], [0.55, "#ff2a20"], [0.85, "#ff2a20"], [1, "#100000"]]); g.restore(); } }] };
  const piloto = {}; for (const k in P) piloto[k] = [tex(512, 192, P[k][0]), tex(512, 192, P[k][1])];
  const parrilla = tex(128, 128, (g, w, h) => { g.fillStyle = "#050506"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const y = 8 + i * 24; g.fillStyle = "#6f757b"; g.fillRect(0, y, w, 5); g.fillStyle = "#24272a"; g.fillRect(0, y + 5, w, 7); } });
  const toma = tex(256, 64, (g, w, h) => { g.fillStyle = "#040405"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a2d30"; g.lineWidth = 2.5; for (let x = -h; x < w + h; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } });
  return { faro, faroE, piloto, parrilla, toma, tipoPiloto: (t) => (OPT[t] && OPT[t].tipoP) || "led" };
}

export function crear(THREE) {
  class Ac {
    constructor() { this.g = {}; }
    de(k) { return this.g[k] || (this.g[k] = { P: [], N: [], U: [], C: [] }); }
    geo() {
      const r = {};
      for (const k in this.g) { const a = this.g[k], b = new THREE.BufferGeometry();
        b.setAttribute("position", new THREE.Float32BufferAttribute(a.P, 3)); b.setAttribute("normal", new THREE.Float32BufferAttribute(a.N, 3));
        b.setAttribute("uv", new THREE.Float32BufferAttribute(a.U, 2)); b.setAttribute("color", new THREE.Float32BufferAttribute(a.C, 3)); b.computeBoundingSphere(); r[k] = b; }
      return r;
    }
  }
  const sq = (q, k) => Math.sin(((q * Math.PI) / 2) * k) / Math.sin((Math.PI / 2) * k);
  const juntar = (a, b) => { const r = new Ac(); for (const s of [a, b]) for (const k in s.g) { const d = r.de(k), o = s.g[k]; for (const c of ["P", "N", "U", "C"]) for (const v of o[c]) d[c].push(v); } return r; };

  function auto(tipo, nivel = 0) {
    const E = AUTOS[tipo], A = new Ac(), D = new Ac(), fino = nivel === 0, hw = E.W / 2, sh = curva(E.sh), Ra = E.rr + 0.065, [xc0, xc1, xr0, xr1] = E.cab;
    // ---------------------------------------------------------------- cuerpo bajo
    const F = curva(E.caja || E.plast ? [[0, -0.1], [0.1, -0.03], [0.28, 0], [0.48, -0.004], [0.6, -0.02], [0.8, -0.035], [0.92, -0.06], [1, -0.13]] : [[0, -0.13], [0.1, -0.035], [0.28, 0], [0.48, -0.004], [0.6, -0.025], [0.78, -0.06], [0.92, -0.11], [1, -0.19]]); // nariz: retroceso según altura
    const R = curva([[0, -0.15], [0.1, -0.045], [0.28, 0], [0.48, -0.008], [0.6, -0.035], [0.82, -0.05], [0.94, -0.07], [1, -0.12]]); // cola
    const lado = curva([[0, 0.935], [0.12, 0.975], [0.35, 0.997], [0.55, 1.0], [0.7, 0.998], [0.76, 0.99], [0.9, 0.972], [0.97, 0.945], [1, 0.915]]); // panza, pliegue y hombro
    const zoc = (x) => { // zócalo, subiendo en los arcos de las ruedas
      let y = E.sill + 0.03 * gs(x - E.xf, 0.5) + 0.05 * gs(x - E.xb, 0.5);
      for (const w of [E.wx, -E.wx]) { const d = Math.abs(x - w); if (d < Ra) y = Math.max(y, E.rr + Math.sqrt(Ra * Ra - d * d)); }
      return y;
    };
    const planta = (x) => hw * (1 - 0.035 * ((2 * Math.abs(x - (E.xf + E.xb) / 2)) / (E.xf - E.xb)) ** 3);
    // redondez de la nariz y la cola en planta (ancho): fcF/fcR = cuánto se mete el borde cerca de los costados, pF/pR = qué tan
    // de golpe lo hace. Con pF alto (recto) casi no se mete hasta el final: panel recto con solo la esquina redondeada (bus/furgón alto).
    const cuad = E.caja || E.plast || E.furgon, fcF = E.recto ? 0.16 : cuad ? 0.27 : 0.36, pF = E.recto ? 9 : cuad ? 3.6 : 3.2, fcR = E.recto ? 0.14 : cuad ? 0.2 : 0.28, pR = E.recto ? 9 : 3.6;
    const xs = []; // posiciones fijas del costado: densas en los pasos de rueda y en los bordes de las puertas
    {
      const x0 = E.xf - 0.22 - fcF - 0.02, x1 = E.xb + 0.15 + fcR + 0.02;
      for (const w of [E.wx, -E.wx]) { const n = fino ? 14 : 8; for (let i = 0; i <= n; i++) xs.push(w + Ra * 1.0005 * Math.cos((Math.PI * i) / n)); xs.push(w + Ra + 0.07, w - Ra - 0.07); }
      const paso = fino ? 0.16 : 0.45; for (let x = E.wx - Ra - 0.16; x > -E.wx + Ra + 0.1; x -= paso) xs.push(x);
      for (const x of [E.pta[0], E.pta[1], E.pta2]) if (x !== undefined) xs.push(x);
      for (let i = xs.length - 1; i >= 0; i--) if (xs[i] > x0 || xs[i] < x1) xs.splice(i, 1);
      xs.sort((a, b) => b - a); for (let i = xs.length - 1; i > 0; i--) if (xs[i - 1] - xs[i] < 0.004) xs.splice(i, 1);
    }
    const qn = fino ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.58, 0.66, 0.74, 0.82, 0.89, 0.95, 0.985] : [0, 0.25, 0.5, 0.66, 0.82, 0.95];
    const nN = qn.length, nX = xs.length, nC = nN * 2 + nX;
    const filas = fino ? [0, 0.05, 0.11, 0.19, 0.28, 0.37, 0.46, 0.54, 0.6, 0.66, 0.72, 0.76, 0.8, 0.85, 0.9, 0.94, 0.975, 1] : [0, 0.11, 0.28, 0.46, 0.6, 0.72, 0.85, 0.94, 1];
    const flanco = (x, v) => {
      const y0 = zoc(x), y = y0 + (sh(x) - y0) * v; let z = planta(x) * lado(v);
      for (const w of [E.wx, -E.wx]) { const d = Math.hypot(x - w, y - E.rr) - Ra; if (y > E.rr - 0.15) z += (E.musculo ? 0.035 : 0.02) * gs(d - 0.02, 0.1) * (1 - 0.6 * v); } // tapabarros
      return [x, y, z];
    };
    const punta = (del, q, v) => { // contorno de la nariz (del) o la cola: q 0 = centro, 1 = empalme con el costado
      const xq = del ? E.xf + F(v) : E.xb - R(v), x = del ? xq - fcF * q ** pF : xq + fcR * q ** pR, xe = del ? Math.max(x, E.wx + Ra) : Math.min(x, -E.wx - Ra), y0 = zoc(xe), w = planta(x) * lado(v);
      return [x, y0 + (sh(x) - y0) * v, w * sq(q, 0.64)];
    };
    const pt = (v, j) => (j >= nN && j < nN + nX ? flanco(xs[j - nN], v) : j < nN ? punta(true, qn[j], v) : punta(false, qn[nC - 1 - j], v));
    const envuelve = (del, q, v) => { // sigue la nariz/cola y dobla hacia el costado (q > 1)
      const u = qn[nN - 1]; if (q <= u) return punta(del, q, v); const A0 = punta(del, u, v), B0 = flanco(del ? xs[0] : xs[nX - 1], v), k = (q - u) / 0.5; return A0.map((e, i) => mix(e, B0[i], k));
    };
    // agrega una malla de filas×columnas con normales suaves y su espejo; cls(i, j, centro) → grupo
    const malla = (nf, nc, f, cls, opt = {}) => {
      const P = []; for (let i = 0; i < nf; i++) { P[i] = []; for (let j = 0; j < nc; j++) P[i][j] = f(i, j); }
      const N = P.map((fi, i) => fi.map((_, j) => {
        let a = res(P[Math.min(nf - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), b = res(P[i][Math.min(nc - 1, j + 1)], P[i][Math.max(0, j - 1)]);
        if (Math.hypot(...a) < 1e-5) a = [0, 1, 0];
        if (Math.hypot(...b) < 1e-5) { const ii = lim(i + (i ? -1 : 1), 0, nf - 1); b = res(P[ii][Math.min(nc - 1, j + 1)], P[ii][Math.max(0, j - 1)]); }
        const n = cru(a, b); if (opt.simZ && opt.simZ(i, j)) n[2] = 0; return uni(n);
      }));
      for (let i = 0; i < nf - 1; i++) for (let j = 0; j < nc - 1; j++) {
        const a = P[i][j], b = P[i][j + 1], c = P[i + 1][j + 1], d = P[i + 1][j], cen = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
        const k = cls(i, j, cen); if (!k) continue; const esp = typeof k === "object" ? k : { g: k }, hun = esp.hundir || 0;
        for (const m of [1, -1]) {
          const T = m < 0 && esp.puerta ? D : A, G = T.de(esp.g);
          const idx = m > 0 ? [[i, j], [i + 1, j + 1], [i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]] : [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]];
          for (const [p, q] of idx) {
            const V = P[p][q], n = N[p][q]; G.P.push(V[0] - n[0] * hun, V[1] - n[1] * hun, (V[2] - n[2] * hun) * m); G.N.push(n[0], n[1], n[2] * m);
            const uv = esp.uv ? esp.uv(p, q) : [V[0], V[1]]; G.U.push(uv[0], uv[1]); const s = opt.color ? opt.color(V) : [1, 1, 1]; G.C.push(s[0], s[1], s[2]);
          }
        }
      }
    };
    const enPuerta = (x) => fino && x < E.pta[0] && x > E.pta[1];
    const pinta = (V) => { const k = lim(1 - (V[1] - E.sill) / 0.32, 0, 1) ** 1.6 * 0.42; return [1 - k * 0.8, 1 - k * 0.88, 1 - k]; }; // barro y polvo abajo
    const fv = filas.length, vDe = (i) => (filas[i] + filas[i + 1]) / 2, bajo = E.plast ? 0.13 : 0.06;
    malla(fv, nC, (i, j) => pt(filas[i], j), (i, j, c) => {
      const v = vDe(i), x = c[0]; if (v < bajo) return "negro";
      if (E.plast) for (const w of [E.wx, -E.wx]) if (Math.hypot(x - w, c[1] - E.rr) < Ra + 0.055) return "negro";
      return { g: "pintura", puerta: enPuerta(x) && j >= nN && j < nN + nX };
    }, { color: pinta, simZ: (i, j) => j === 0 || j === nC - 1 });
    // parches pegados a la superficie (ópticas, parrilla, tomas): f(a, b) → [q, v]; uv = (a, b); salen espejados a ambos lados
    const normalEn = (del, q, v) => { const e = 0.01, p = envuelve(del, q, v), a = envuelve(del, q + e, v), b = envuelve(del, Math.max(0, q - e), v), c = envuelve(del, q, Math.min(1, v + e)), d = envuelve(del, q, Math.max(0, v - e));
      let n = uni(cru(res(a, b), res(c, d))); if (n[0] * (del ? 1 : -1) + n[2] * 0.6 < 0) n = n.map((k) => -k); return [p, n]; };
    const parche = (g, del, f, na, nb, sale) => {
      const P = []; for (let i = 0; i <= na; i++) { P[i] = []; for (let j = 0; j <= nb; j++) { const [q, v] = f(i / na, j / nb), [p, n] = normalEn(del, q, v); P[i][j] = [p.map((k, t) => k + n[t] * sale), n, [i / na, j / nb]]; } }
      const G = A.de(g);
      for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) for (const m of [1, -1]) {
        const T = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j], P[i + 1][j + 1], P[i][j + 1]], n1 = cru(res(T[1][0], T[0][0]), res(T[2][0], T[0][0])), n2 = cru(res(T[4][0], T[3][0]), res(T[5][0], T[3][0])), n0 = T[0][1], d = (n1[0] + n2[0]) * n0[0] + (n1[1] + n2[1]) * n0[1] + (n1[2] + n2[2]) * n0[2];
        for (const k of d * m > 0 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) { const [p, n, uv] = T[k]; G.P.push(p[0], p[1], p[2] * m); G.N.push(n[0], n[1], n[2] * m); G.U.push(uv[0], uv[1]); G.C.push(1, 1, 1); }
      }
    };
    const optica = (g, del, [q0, q1, a0, a1, b0, b1], rx = 6) => { // contorno redondeado entre dos alturas (adentro a0-a1, afuera b0-b1), con marco negro
      const f = (ex) => (a, b) => { const h = (1 - Math.abs(2 * a - 1) ** rx) ** 0.5, v0 = mix(a0, b0, a), v1 = mix(a1, b1, a), m = (v0 + v1) / 2, r = ((v1 - v0) / 2) * (h * 0.96 + 0.04) + ex; return [mix(q0 - ex * 0.8, q1 + ex * 0.8, a), m + (2 * b - 1) * r]; };
      const na = fino ? 18 : 6, nb = fino ? 6 : 2; if (fino) parche("junta", del, f(0.018), na, nb, 0.0025); parche(g, del, f(0), na, nb, fino ? 0.006 : 0.004);
    };
    const O = OPT[tipo] || {}, alta = E.caja || E.plast || E.furgon;
    optica("faro", true, O.faro || [0.52, 1.36, 0.67, 0.86, 0.75, 0.95]); optica("piloto", false, O.piloto || [0.5, 1.4, 0.66, 0.89, 0.69, 0.92], O.rx);
    { const [g1, v0, v1] = O.par || [0.44, 0.63, 0.83], [t1, w0, w1] = O.toma || [0.66, 0.15, 0.36], marco = fino ? 0.012 : 0;
      const rej = (q, a, b, rx, ex) => (u, w) => { const h = (1 - u ** rx) ** 0.5, m = (a + b) / 2; return [u * (q + ex * 0.8), m + (2 * w - 1) * ((b - a) / 2 + ex) * (h * 0.9 + 0.1)]; };
      if (fino) parche(alta ? "junta" : "cromo", true, rej(g1, v0, v1, 8, marco), 10, 2, 0.002); parche("parrilla", true, rej(g1, v0, v1, 8, 0), fino ? 10 : 4, 2, 0.006);
      parche("toma", true, rej(t1, w0, w1, 7, 0), fino ? 12 : 4, 2, 0.003); parche("negro", false, rej(0.82, 0.03, 0.2, 8, 0), fino ? 12 : 4, 2, 0.003);
      if (fino) { parche("junta", false, rej(0.26, (O.pat || 0.5) - 0.1, (O.pat || 0.5) + 0.1, 8, 0), 6, 2, 0.002); parche("cromo", true, (u, w) => [u * 0.05, 0.9 + (w - 0.5) * 0.07 * (1 - u ** 3) ** 0.5], 5, 2, 0.006); parche("cromo", false, (u, w) => [u * 0.05, 0.84 + (w - 0.5) * 0.07 * (1 - u ** 3) ** 0.5], 5, 2, 0.006); } }
    // ---------------------------------------------------------------- tapas: capó y maletero (o bordes de la caja)
    const nk = fino ? 7 : 4, cr = E.musculo ? 0.06 : 0.045;
    malla(nk, nC, (i, j) => {
      const p = pt(1, j), k = i / (nk - 1), w = planta(p[0]) * lado(1), z = p[2] * (1 - k), q = p[2] / w, nervio = p[0] > 0 ? 0.014 * gs(z - w * 0.55, 0.07) * lim(k * 4, 0, 1) * q * q : 0;
      return [p[0], p[1] + cr * (1 - (1 - k) ** 2) * q * q + nervio, z];
    }, (i, j, c) => {
      if (E.caja && c[0] < E.cab[2] + 0.1) return c[0] > E.caja || c[0] < E.xb + 0.16 || Math.abs(c[2]) > hw - 0.19 ? "pintura" : null;
      if (c[0] < xc0 - 0.3 && c[0] > xr0 + 0.16) return null;
      return "pintura";
    }, { simZ: (i) => i === nk - 1 });
    // ---------------------------------------------------------------- cabina
    const tf = (u) => u + 0.16 * u * (1 - u), xfc = (u) => mix(xc0, xc1, tf(u)), xrc = (u) => mix(xr0, xr1, tf(u)), wc = (u) => hw * mix(E.wb, E.wt, u ** 1.25);
    const bF = (u) => mix(0.3, 0.16, u), bR = (u) => (E.caja ? mix(0.05, 0.03, u) : mix(0.22, 0.12, u));
    const techo = (x) => E.yr - 0.035 - 0.05 * ((x - (xc1 + xr1) / 2) / ((xc1 - xr1) / 2 + 0.001)) ** 2;
    const filC = fino ? [0, 0.035, 0.08, 0.22, 0.38, 0.54, 0.7, 0.84, 0.885, 0.94, 0.975, 1] : [0, 0.08, 0.35, 0.6, 0.885, 1], sg = fino ? 5 : 1;
    const qc = fino ? [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.86, 0.9, 0.955] : [0, 0.45, 0.9];
    const tram = []; // tramos del costado: [xInicio(u), xFin(u), grupo, divisiones]
    {
      const aF = (u) => xfc(u) - bF(u), aR = (u) => xrc(u) + bR(u), a1 = (u) => aF(u) - 0.045, a2 = (u) => aF(u) - 0.065, c1 = (u) => aR(u) + E.c, c2 = (u) => aR(u) + E.c - 0.02; let x0 = a2;
      tram.push([aF, a1, "pintura"], [a1, a2, "negro"]);
      for (const [xp, an] of E.pil) { tram.push([x0, () => xp, "vidrio", sg], [() => xp, () => xp - an, "negro"]); x0 = () => xp - an; }
      tram.push([x0, c1, "vidrio", sg], [c1, c2, "negro"], [c2, aR, "pintura", fino ? 2 : 1]);
    }
    const cols = []; for (const q of qc) cols.push({ t: "F", q });
    for (const [a, b, g, n] of tram) for (let i = 0; i < (n || 1); i++) cols.push({ t: "S", a, b, f: i / (n || 1), g });
    { const l = tram[tram.length - 1]; cols.push({ t: "S", a: l[0], b: l[1], f: 1, g: "pintura" }); }
    for (const q of [...qc].reverse()) cols.push({ t: "R", q });
    const ptc = (u, j) => {
      const c = cols[j], w = wc(u) - (u > 0.94 ? 0.05 * ((u - 0.94) / 0.06) ** 2 : 0); let x, z;
      if (c.t === "S") { x = mix(c.a(u), c.b(u), c.f); z = w; } else { z = w * sq(c.q, 0.8); x = c.t === "F" ? xfc(u) - bF(u) * (z / w) ** 2.4 : xrc(u) + bR(u) * (z / w) ** 2.6; }
      const y0 = sh(x) - 0.012 + (c.t === "S" ? 0 : cr * 0.85 * (1 - (z / w) ** 2));
      return [x, mix(y0, techo(lim(x, xr1, xc1)), u), z];
    };
    const nF = filC.length, uDe = (i) => (filC[i] + filC[i + 1]) / 2, cinta = E.caja || E.furgon || E.plast ? "negro" : "cromo";
    malla(nF, cols.length, (i, j) => ptc(filC[i], j), (i, j, c) => {
      const u = uDe(i), k = cols[j], s = cols[j + 1], lat = k.t === "S" && s.t === "S", pu = lat && enPuerta(c[0]) && u < 0.93 && k.g !== "pintura";
      if (u > 0.93) return "pintura"; if (u > 0.885) return { g: "negro", puerta: pu };
      if (u < 0.035) return { g: lat ? cinta : "negro", puerta: pu }; if (u < 0.08) return { g: "negro", puerta: pu };
      if (lat) return k.g === "vidrio" ? { g: "vidrio", hundir: 0.007, puerta: pu } : { g: k.g, puerta: pu };
      const q = Math.max(k.q ?? 1, s.q ?? 1); return q <= (fino ? 0.865 : 0.9) ? { g: "vidrio", hundir: 0.005 } : q <= 0.905 ? "negro" : "pintura";
    }, { simZ: (i, j) => j === 0 || j === cols.length - 1 });
    { const n = fino ? 6 : 3; malla(n, cols.length, (i, j) => { const p = ptc(1, j), k = i / (n - 1), q = p[2] / (wc(1) - 0.05); return [p[0], p[1] + 0.035 * (1 - (1 - k) ** 2) * q * q, p[2] * (1 - k)]; }, () => "pintura", { simZ: (i) => i === n - 1 }); }

    // ---------------------------------------------------------------- piezas sueltas
    const meter = (T, g, b, col = 1) => {
      const q = b.index ? b.toNonIndexed() : b, G = T.de(g), p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv, c = typeof col === "number" ? [col, col, col] : new THREE.Color(col).toArray();
      for (let i = 0; i < p.count; i++) { G.P.push(p.getX(i), p.getY(i), p.getZ(i)); G.N.push(n.getX(i), n.getY(i), n.getZ(i)); G.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); G.C.push(...c); }
    };
    const caja = (T, g, sx, sy, sz, x, y, z, col = 1, r = 0, rz = 0, ry = 0) => { // caja con cantos redondeados (r)
      const b = new THREE.BoxGeometry(sx, sy, sz, r ? 3 : 1, r ? 3 : 1, r ? 3 : 1);
      if (r) { const p = b.attributes.position, n = b.attributes.normal, h = [sx / 2 - r, sy / 2 - r, sz / 2 - r];
        for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], q = v.map((a, k) => lim(a, -h[k], h[k])), d = uni(res(v, q)); p.setXYZ(i, q[0] + d[0] * r, q[1] + d[1] * r, q[2] + d[2] * r); n.setXYZ(i, ...d); } }
      if (rz) b.rotateZ(rz); if (ry) b.rotateY(ry); b.translate(x, y, z); meter(T, g, b, col);
    };
    caja(A, "negro", E.wx * 2 - Ra * 2 + 0.06, 0.12, E.W - 0.2, 0, E.sill + 0.03, 0); caja(A, "negro", E.xf - E.xb - 0.5, 0.14, E.W * 0.6, (E.xf + E.xb) / 2, E.sill + 0.1, 0);
    for (const w of [E.wx, -E.wx]) { // forro de los pasos de rueda (media caña mirando hacia adentro)
      const n = fino ? 16 : 8, G = A.de("paso"), z = hw - 0.05, r = Ra + 0.004;
      for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, b = (Math.PI * (i + 1)) / n, p = (t, zz) => [w + r * Math.cos(t), E.rr + r * Math.sin(t), zz];
        for (const [t, zz] of [[a, z], [b, z], [b, -z], [a, z], [b, -z], [a, -z]]) { G.P.push(...p(t, zz)); G.N.push(-Math.cos(t), -Math.sin(t), 0); G.U.push(0, 0); G.C.push(1, 1, 1); } }
    }
    if (E.caja) { // caja del pick-up: piso, costados y portalón por dentro
      const x1 = E.caja, x0 = E.xb + 0.16, y = sh(-2) - 0.46, w = hw - 0.19, xm = (x0 + x1) / 2;
      caja(A, "negro", x1 - x0, 0.04, w * 2, xm, y, 0, 0.6); for (const s of [1, -1]) caja(A, "negro", x1 - x0, 0.48, 0.03, xm, y + 0.23, s * w, 0.5);
      caja(A, "negro", 0.03, 0.48, w * 2, x0, y + 0.23, 0, 0.5); caja(A, "negro", 0.03, 0.48, w * 2, x1, y + 0.23, 0, 0.5);
    }
    if (!fino) return { G: A.geo(), E, sh, flanco, techo };
    // costuras de puertas, capó y maletero (líneas finas pegadas a la superficie)
    const tira = (T, f, n, an = 0.005, g = "junta") => {
      const G = T.de(g);
      for (let i = 0; i < n; i++) {
        const a = f(i / n), b = f((i + 1) / n), d = uni(res(b[0], a[0])), w = uni(cru(a[1], d)), e = 0.004;
        const pos = [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]].map(([p, s]) => [0, 1, 2].map((k) => p[0][k] + w[k] * an * s + p[1][k] * e));
        const n1 = cru(res(pos[1], pos[0]), res(pos[2], pos[0])), dir = n1[0] * a[1][0] + n1[1] * a[1][1] + n1[2] * a[1][2] > 0;
        for (const k of dir ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) { G.P.push(...pos[k]); G.N.push(...a[1]); G.U.push(0, 0); G.C.push(1, 1, 1); }
      }
    };
    const lat = (x, v, s) => { // punto y normal sobre el costado (s = 1 derecha, -1 izquierda)
      const p = flanco(x, v), a = flanco(x + 0.02, v), b = flanco(x, v > 0.9 ? v - 0.02 : v + 0.02); let n = uni(cru(res(b, p), res(a, p))); if (n[2] < 0) n = n.map((q) => -q);
      return [[p[0], p[1], p[2] * s], [n[0], n[1], n[2] * s]];
    };
    const bordes = [E.pta[0], E.pta[1]]; if (E.pta2 !== undefined) bordes.push(E.pta2);
    const vB = bajo + 0.02, fin = bordes[bordes.length - 1];
    for (const s of [1, -1]) {
      for (const x of bordes) tira(A, (t) => lat(x, mix(Math.abs(x + E.wx) < Ra ? 0.03 : vB, 0.985, t), s), 14);
      tira(A, (t) => lat(mix(E.pta[0], Math.max(fin, -E.wx + Ra), t), vB, s), 14);
    }
    if (!E.caja && !E.furgon) tira(A, (t) => lat(-E.wx - 0.1 + 0.075 * Math.cos(t * 6.283), 0.74 + 0.12 * Math.sin(t * 6.283), 1), 20, 0.0035); // tapa de bencina
    const capo = (x, kz, s) => { const w = planta(x) * lado(1), z = w * kz; return [[x, sh(x) + cr * (1 - kz * kz) + 0.014 * (x > 0 ? gs(z - w * 0.55, 0.07) : 0), z * s], uni([0.1, 1, kz * 0.12 * s])]; };
    for (const s of [1, -1]) {
      tira(A, (t) => capo(mix(E.xf - 0.42, xc0 - 0.1, t), 0.86, s), 16);
      if (!E.caja && xr0 - E.xb > 0.45) tira(A, (t) => capo(mix(E.xb + 0.24, xr0 - 0.02, t), 0.82, s), 8);
    }
    const cost = (del, f, n) => { for (const s of [1, -1]) tira(A, (t) => { const [q, v] = f(t), [p, m] = normalEn(del, q, v); return [[p[0], p[1], p[2] * s], [m[0], m[1], m[2] * s]]; }, n); };
    cost(true, (t) => [mix(0, 1.45, t), mix(0.585, 0.66, t * t)], 18); // parachoques delantero
    cost(false, (t) => [mix(0, 1.4, t), O.corte || 0.6], 18); if (!E.caja) cost(false, (t) => [O.tapa || 0.8, mix(O.corte || 0.6, 0.99, t)], 8);
    // manillas, espejos, limpiaparabrisas, barras, alerón, antena, escape
    for (let i = 0; i < bordes.length - 1; i++) for (const s of [1, -1]) {
      const x = bordes[i + 1] + 0.16, p = lat(x, 0.865, s), T = i === 0 && s < 0 ? D : A;
      caja(T, "junta", 0.2, 0.045, 0.01, x, p[0][1], p[0][2]); caja(T, "pintura", 0.185, 0.028, 0.03, x, p[0][1] + 0.004, p[0][2] + s * 0.02, 1, 0.012);
    }
    const xEsp = xc0 - (E.caja || E.furgon ? 0.34 : 0.4);
    for (const s of [1, -1]) { const T = s < 0 ? D : A, y = sh(xEsp) + 0.1, z = s * (hw + 0.1);
      caja(T, "negro", 0.07, 0.035, 0.2, xEsp + 0.02, y - 0.045, s * (hw - 0.01)); caja(T, "pintura", 0.15, 0.135, 0.2, xEsp, y, z, 1, 0.05, 0, s * 0.15); caja(T, "espejo", 0.004, 0.088, 0.145, xEsp - 0.074, y, z, 1, 0, 0, s * 0.15); }
    { const X = (u, q) => [xfc(u) - bF(u) * Math.abs(q) ** 2.4 + 0.02, mix(sh(xc0) + cr * 0.85 * (1 - q * q), techo(xc1), u) + 0.018, q * wc(u)];
      for (const [q0, q1] of [[0.08, 0.72], [-0.72, -0.06]]) tira(A, (t) => [X(mix(0.035, 0.1, t), mix(q0, q1, t)), uni([0.6, 1, 0])], 8, 0.011, "negro");
      for (const s of [1, -1]) tira(A, (t) => { const q = t * 0.93, p = X(0, q); return [[p[0] + 0.035, sh(p[0] + 0.05) + cr * (1 - (q * E.wb) ** 2) + 0.004, p[2] * s], [0.15, 0.99, 0]]; }, 14, 0.05, "negro"); } // torpedo bajo el parabrisas
    if (E.barras) for (const s of [1, -1]) { const x0 = xc1 - 0.2, x1 = xr1 + 0.15, z = s * hw * (E.wt - 0.09); caja(A, "negro", x0 - x1, 0.028, 0.035, (x0 + x1) / 2, E.yr + 0.012, z, 1, 0.012); for (const x of [x0 - 0.05, x1 + 0.05]) caja(A, "negro", 0.1, 0.06, 0.035, x, E.yr - 0.02, z); }
    if (E.spoiler) caja(A, "pintura", 0.24, 0.032, hw * E.wt * 1.75, xr1 - 0.04, techo(xr1) + 0.005, 0, 1, 0.014, 0.16);
    if (!E.musculo) caja(A, "negro", 0.02, 0.11, 0.012, xr1 + 0.25, E.yr + 0.04, 0, 1, 0, 0.6);
    for (const s of E.doble ? [1, -1] : [1]) { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.16, 14, 1, true).rotateZ(Math.PI / 2); g.translate(E.xb + 0.17, zoc(E.xb) + 0.015, hw * 0.55 * s); meter(A, "cromo", g); }
    // interior: piso, tablero, asientos, volante
    const yp = E.sill + 0.16, xa = E.pil[0][0] + (E.pil[0][0] < -0.3 ? 0.3 : 0), yA = yp + (E.caja || E.plast ? 0.2 : E.furgon ? 0.34 : 0.1), zC = -hw * 0.42;
    {
      const tap = "#2e3035", hT = E.yr - 0.2, xv = xa + 0.62, yV = sh(xc0) - 0.02;
      caja(A, "interior", xc0 - xr0 - 0.3, 0.04, E.W - 0.3, (xc0 + xr0) / 2, yp, 0, "#17171a"); caja(A, "interior", 0.36, 0.24, E.W - 0.34, xc0 - 0.4, sh(xc0) - 0.14, 0, "#1c1d20", 0.06);
      caja(A, "interior", 0.14, 0.09, 0.36, xc0 - 0.54, sh(xc0) - 0.01, zC, "#141416", 0.04); caja(A, "interior", 0.7, 0.2, 0.2, xa + 0.45, yp + 0.14, 0, "#1a1b1e", 0.05);
      const asiento = (x, z, w, bajo) => { caja(A, "interior", 0.5, 0.15, w, x, yA + 0.12, z, tap, 0.06); caja(A, "interior", 0.13, bajo ? 0.36 : 0.58, w * 0.94, x - 0.28, yA + (bajo ? 0.33 : 0.44), z, tap, 0.06, 0.2); if (!bajo) caja(A, "interior", 0.09, 0.16, w * 0.5, x - 0.37, Math.min(hT, yA + 0.8), z, tap, 0.04, 0.15); };
      for (const s of [1, -1]) asiento(xa + 0.14, s * hw * 0.42, 0.48); if (E.pta2 !== undefined || E.pil[0][0] < -0.3) for (const s of [1, -1]) asiento(xa - 0.72, s * hw * 0.38, 0.5, E.pta2 === undefined); if (E.furgon) asiento(-1.5, 0, 1.2);
      const v = new THREE.TorusGeometry(0.175, 0.015, 8, 22).rotateY(Math.PI / 2).rotateZ(-0.42); const VO = new Ac(); VO.pos = [xv, yV + 0.03, zC]; v.translate(0, 0, 0); meter(VO, "interior", v, "#101012"); A.vo = VO;
      const eje = new THREE.BoxGeometry(0.02, 0.03, 0.33).rotateZ(-0.42); meter(VO, "interior", eje, "#141416"); { const e2 = new THREE.CylinderGeometry(0.055, 0.06, 0.05, 16).rotateZ(Math.PI / 2 - 0.42); meter(VO, "interior", e2, "#1a1a1d"); const e3 = new THREE.BoxGeometry(0.02, 0.17, 0.04).rotateZ(-0.42); e3.translate(-0.03, -0.08, 0); meter(VO, "interior", e3, "#141416"); }
      caja(A, "interior", 0.03, 0.065, 0.22, mix(xc0, xc1, 0.8) - 0.2, E.yr - 0.16, 0, "#0d0d0f", 0.014); caja(A, "espejo", 0.004, 0.05, 0.2, mix(xc0, xc1, 0.8) - 0.217, E.yr - 0.16, 0);
      const xd = (E.pta[0] + E.pta[1]) / 2, ld = E.pta[0] - E.pta[1]; // tapiz de la puerta (se ve al abrirla)
      caja(D, "interior", ld - 0.08, sh(xd) - E.sill - 0.2, 0.05, xd, (sh(xd) + E.sill) / 2 + 0.04, -(hw * 0.92), "#222327", 0.02); caja(D, "interior", ld * 0.5, 0.05, 0.07, xd - 0.05, sh(xd) - 0.22, -(hw * 0.89), "#141416", 0.02);
    }
    const C = new Ac(); // conductor: torso, cabeza y brazos al volante
    {
      const x = xa + 0.02, y = yA + 0.2, yc = Math.min(E.yr - 0.17, y + 0.67), esf = (r, sx, sy, sz, px, py, pz, col) => { const g = new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz); g.translate(px, py, pz); meter(C, "conductor", g, col); };
      caja(C, "conductor", 0.24, 0.5, 0.42, x - 0.04, y + 0.24, zC, "#3a4252", 0.09, 0.16); esf(0.105, 0.95, 1.18, 0.88, x - 0.1, yc, zC, "#c99572"); esf(0.112, 0.98, 1.0, 0.95, x - 0.12, yc + 0.045, zC, "#2a1d14");
      for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.042, 0.05, 0.5, 8).rotateZ(Math.PI / 2 - 0.16).rotateY(s * 0.12); g.translate(x + 0.28, y + 0.36, zC + s * 0.2); meter(C, "conductor", g, "#3a4252"); esf(0.045, 1, 1, 1, x + 0.53, y + 0.41, zC + s * 0.16, "#c99572"); }
    }
    return { G: juntar(A, D).geo(), base: A.geo(), puerta: D.geo(), conductor: C.geo().conductor, volante: A.vo.geo().interior, volantePos: A.vo.pos, tablero: [xc0 - 0.57, sh(xc0) + 0.045, zC], E, sh, flanco, techo, bisagra: [E.pta[0], -hw * 0.93],
      placaF: normalEn(true, 0, 0.47), placaB: normalEn(false, 0, O.pat || 0.5), luzB: normalEn(false, 0.6, 0.75)[0], luzF: normalEn(true, 0.75, 0.8)[0] };
  }
  return { auto, AUTOS };
}
