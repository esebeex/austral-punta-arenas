// Dibuja un interior generado por interiores.js (window.INTERIOR.plan). Escena aparte, como el casino.
// Muebles hechos con cajas y cilindros (estilo "bloques"), materiales compartidos por color, luces por pieza,
// ventanas que muestran el cielo según la hora, y la gente del lugar (Quaternius si cargó).
import { armar, crearPost } from "./noche3d.js"; // locales nocturnos
export function crear(opt) {
  const { THREE, humano, plan } = opt, CAL = opt.calidad ?? 1; let sombrasListas = false;
  window.PANTALLAS_TV = []; // pantallas de las teles (tele.js las anima cuando están prendidas)
  const scene = new THREE.Scene(), R = plan.R ? (() => { let s = plan.semilla * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })() : Math.random;
  const noche = window.CLIMA ? CLIMA.noche || 0 : 0;
  scene.background = new THREE.Color(noche > 0.5 ? "#05070c" : "#a9b8c6");
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 120);
  const { LX, LZ, H } = plan;
  const propios = []; // geometrías/materiales/texturas para liberar al salir
  const own = (x) => { propios.push(x); return x; };
  const MATS = new Map();
  const mat = (col, o = {}) => { const k = col + JSON.stringify(o); let m = MATS.get(k); if (!m) { m = own(new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.75 }, o))); MATS.set(k, m); } return m; };
  const GEOS = new Map();
  const boxG = (w, h, d) => { const k = w + "," + h + "," + d; let g = GEOS.get(k); if (!g) { g = own(new THREE.BoxGeometry(w, h, d)); GEOS.set(k, g); } return g; };
  const cylG = (r0, r1, h, n = 12) => { const k = "c" + r0 + "," + r1 + "," + h + "," + n; let g = GEOS.get(k); if (!g) { g = own(new THREE.CylinderGeometry(r0, r1, h, n)); GEOS.set(k, g); } return g; };
  const cv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = own(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

  // ---------------------------------------------------------------- texturas de piso
  const TEX = {
    madera: () => cv(256, 256, (g) => { for (let i = 0; i < 8; i++) { const b = 120 + (Math.random() * 40 | 0); g.fillStyle = `rgb(${b},${b * 0.68 | 0},${b * 0.42 | 0})`; g.fillRect(0, i * 32, 256, 32);
      g.strokeStyle = "#0003"; g.lineWidth = 2; g.strokeRect(0, i * 32, 256, 32); const off = Math.random() * 256; g.beginPath(); g.moveTo(off, i * 32); g.lineTo(off, i * 32 + 32); g.stroke();
      for (let k = 0; k < 12; k++) { g.strokeStyle = "#00000014"; g.beginPath(); const y = i * 32 + Math.random() * 32; g.moveTo(0, y); g.bezierCurveTo(80, y + 3, 160, y - 3, 256, y); g.stroke(); } } }),
    baldosa: (a = "#e8e6e0", b = "#cfccc4", n = 4) => cv(256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
      g.strokeStyle = "#8886"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 256); g.moveTo(0, i * s); g.lineTo(256, i * s); g.stroke(); } }),
    vinilo: () => cv(256, 256, (g) => { g.fillStyle = "#d9dfdc"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? "#c3ccc8" : "#eef2f0"; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } }),
    alfombra: (c) => cv(128, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < 0.5 ? "#0001" : "#fff1"; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }),
    piedra: () => cv(256, 256, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const b = 150 + Math.random() * 30 | 0; g.fillStyle = `rgb(${b},${b - 6},${b - 14})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }),
    hormigon: () => cv(256, 256, (g) => { g.fillStyle = "#8d8d88"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < 0.5 ? "#0000000d" : "#ffffff0d"; g.fillRect(Math.random() * 256, Math.random() * 256, 4, 4); } g.strokeStyle = "#5556"; g.strokeRect(0, 0, 256, 256); }),
  };
  const PISO = { living: "madera", dormitorio: "madera", habitacion: "alfombraR", hall: "baldosa", cocina: "baldosaC", bano: "baldosaB", oficina: "alfombraG", reunion: "alfombraG",
    pasillo: "vinilo", box: "vinilo", sala: plan.tipo === "tienda" ? "baldosaT" : plan.tipo === "museo" ? "madera" : "vinilo", comedor: "madera", cocinaRest: "baldosaC", club: plan.tipo === "disco" ? "baldosaN" : "madera", nave: "piedra", galpon: "hormigon", lobby: "baldosaL" };
  const texCache = {};
  const pisoTex = (k) => texCache[k] || (texCache[k] = k === "madera" ? TEX.madera() : k === "baldosa" ? TEX.baldosa() : k === "baldosaC" ? TEX.baldosa("#f0eee8", "#1d1d1d", 6)
    : k === "baldosaN" ? TEX.baldosa("#1a1a20", "#111116", 4) : k === "baldosaB" ? TEX.baldosa("#dfe9ee", "#c5d4dc", 8) : k === "baldosaT" ? TEX.baldosa("#f2f2ef", "#e4e4e0", 4) : k === "baldosaL" ? TEX.baldosa("#d9cbb0", "#b89f78", 4)
    : k === "vinilo" ? TEX.vinilo() : k === "piedra" ? TEX.piedra() : k === "hormigon" ? TEX.hormigon() : k === "alfombraR" ? TEX.alfombra("#6a2f2c") : TEX.alfombra("#4a5560"));
  for (const p of plan.piezas) {
    const [x0, z0, x1, z1] = p.r, k = PISO[p.tipo] || "vinilo", t = pisoTex(k).clone(); own(t); t.needsUpdate = true; t.repeat.set((x1 - x0) / 2.5, (z1 - z0) / 2.5);
    const m = new THREE.Mesh(own(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2)), own(new THREE.MeshStandardMaterial({ map: t, roughness: k.startsWith("baldosa") ? 0.35 : 0.8 })));
    m.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); scene.add(m);
  }
  // techo
  { const t = new THREE.Mesh(own(new THREE.PlaneGeometry(LX, LZ).rotateX(Math.PI / 2)), mat(plan.club ? "#0d0d12" : plan.tipo === "bodega" ? "#5d6166" : "#eeece6", { roughness: 0.95 })); t.position.set(LX / 2, H, LZ / 2); scene.add(t); }

  // ---------------------------------------------------------------- muros
  const PAREDES = { casa: ["#e9e0cf", "#d8e2e6", "#efe2c6", "#e6d3d0", "#dfe7d6", "#f1ede4"], depto: ["#efece6", "#e3e0d8", "#dfe6ea"], hospital: ["#eef3f1"], tienda: ["#f4f4f1"],
    restaurante: ["#7a4b32", "#e9dcc4", "#3f5b4a"], iglesia: ["#ece6d9"], colegio: ["#e8e2c9", "#d7e3da"], hotel: ["#e3d6c0"], oficina: ["#e7e7e2"], museo: ["#f0ede6", "#2f3a45"], bodega: ["#8a8f93"], disco: ["#1b1626"], bar: ["#4a2a22"] };
  const pal = PAREDES[plan.tipo] || PAREDES.casa, colMuro = pal[(plan.idx >>> 0) % pal.length];
  const muroM = mat(colMuro, { roughness: 0.9 }), zocaloM = mat(plan.tipo === "hospital" ? "#7fb2a8" : "#6a4a32", { roughness: 0.6 });
  for (const [x0, z0, x1, z1] of plan.muros) {
    const w = Math.max(0.02, x1 - x0), d = Math.max(0.02, z1 - z0);
    const m = new THREE.Mesh(boxG(w, H, d), muroM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); scene.add(m);
    const z = new THREE.Mesh(boxG(w + 0.02, 0.1, d + 0.02), zocaloM); z.position.set((x0 + x1) / 2, 0.05, (z0 + z1) / 2); scene.add(z);
  }
  // dinteles y marcos de puertas
  const marcoM = mat(plan.tipo === "hospital" ? "#c9d2d0" : "#7a5433", { roughness: 0.6 });
  for (const p of plan.puertas) {
    const a = p.ancho || 0.5, alto = Math.min(2.15, H - 0.1);
    if (p.eje === "z") { const d = new THREE.Mesh(boxG(0.16, H - alto, a * 2), muroM); d.position.set(p.x, (H + alto) / 2, p.z); scene.add(d);
      for (const s of [-1, 1]) { const f = new THREE.Mesh(boxG(0.2, alto, 0.07), marcoM); f.position.set(p.x, alto / 2, p.z + s * a); scene.add(f); } }
    else { const d = new THREE.Mesh(boxG(a * 2, H - alto, 0.16), muroM); d.position.set(p.x, (H + alto) / 2, p.z); scene.add(d);
      for (const s of [-1, 1]) { const f = new THREE.Mesh(boxG(0.07, alto, 0.2), marcoM); f.position.set(p.x + s * a, alto / 2, p.z); scene.add(f); } }
    if (p.ext) { // luz de la calle en la puerta de entrada
      const l = new THREE.Mesh(own(new THREE.PlaneGeometry(a * 2, alto)), new THREE.MeshBasicMaterial({ color: noche > 0.5 ? "#1a2233" : "#e8eef2" })); own(l.material);
      l.position.set(p.x - 0.09, alto / 2, p.z); l.rotation.y = Math.PI / 2; scene.add(l); }
  }
  // ventanas en los muros exteriores (cielo según la hora)
  if (!plan.club) { const cielo = new THREE.MeshBasicMaterial({ color: noche > 0.5 ? "#0b1424" : noche > 0.1 ? "#d79a6a" : "#cfdbe6" }); own(cielo);
    const vg = own(new THREE.PlaneGeometry(1.2, Math.min(1.3, H - 1.3))), mg = boxG(1.34, 0.08, 0.1), yv = 0.95 + Math.min(1.3, H - 1.3) / 2;
    const libreV = (x, z) => !plan.puertas.some(p => Math.hypot(p.x - x, p.z - z) < 1.3) && !plan.muebles.some(m => (m.pared || ["ropero", "refri", "refriTienda", "rack", "gondola", "repisa", "archivador"].includes(m.t)) && x > m.b[0] - 0.8 && x < m.b[2] + 0.8 && z > m.b[1] - 0.8 && z < m.b[3] + 0.8);
    const paso = plan.tipo === "casa" || plan.tipo === "depto" ? 2.6 : 3.4;
    const pon = (x, z, ry) => { if (!libreV(x, z)) return; const v = new THREE.Mesh(vg, cielo); v.position.set(x, yv, z); v.rotation.y = ry; scene.add(v);
      for (const dy of [-1, 1]) { const m = new THREE.Mesh(mg, mat("#f4f4f2")); m.position.set(x, yv + dy * Math.min(0.65, (H - 1.3) / 2), z); m.rotation.y = ry; scene.add(m); } };
    if (plan.tipo !== "tienda" && plan.tipo !== "bodega") {
      for (let x = 1.5; x < LX - 1; x += paso) { pon(x, 0.08, 0); pon(x, LZ - 0.08, Math.PI); }
      for (let z = 1.5; z < LZ - 1; z += paso) pon(0.08, z, Math.PI / 2);
    } else for (let z = 1.2; z < LZ - 1; z += 2.4) pon(0.08, z, Math.PI / 2); // vitrina hacia la calle
  }

  // ---------------------------------------------------------------- luces
  if (!plan.club) scene.add(new THREE.HemisphereLight(noche > 0.5 ? "#8a93a8" : "#dfe7ee", "#5a4a3a", noche > 0.5 ? 0.55 : 0.9));
  if (!plan.club) scene.add(new THREE.AmbientLight("#ffffff", 0.18)); // los locales nocturnos traen sus luces (noche3d.js)
  const fria = ["hospital", "tienda", "oficina", "colegio", "bodega"].includes(plan.tipo), colLuz = fria ? "#f2f6ff" : "#ffd9a8";
  const lampM = mat(colLuz, { emissive: colLuz, emissiveIntensity: 1.6 });
  const piezasLuz = plan.piezas.filter(p => !plan.club || p.tipo === "bano").sort((a, b) => (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]) - (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]));
  let nl = 0;
  for (const p of piezasLuz) { const [x0, z0, x1, z1] = p.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, A = (x1 - x0) * (z1 - z0);
    const lam = new THREE.Mesh(fria ? boxG(1.2, 0.05, 0.3) : cylG(0.22, 0.28, 0.12, 14), lampM); lam.position.set(cx, H - 0.05, cz); scene.add(lam);
    if (nl < 7) { const l = new THREE.PointLight(colLuz, (fria ? 14 : 10) * Math.min(3, Math.max(1, A / 14)), Math.max(7, Math.sqrt(A) * 2.2), 1.6); l.position.set(cx, H - 0.35, cz); scene.add(l);
      if (nl < (CAL >= 2 ? 2 : CAL >= 1 ? 1 : 0)) { l.castShadow = true; l.shadow.mapSize.set(CAL >= 2 ? 1024 : 512, CAL >= 2 ? 1024 : 512); l.shadow.bias = -0.002; l.shadow.normalBias = 0.03; l.shadow.radius = 3; l.shadow.camera.near = 0.2; l.shadow.camera.far = Math.max(8, Math.sqrt(A) * 2.4); } // solo las luces principales proyectan sombra
      nl++; }
    if (fria && A > 40) for (let x = x0 + 3; x < x1 - 2; x += 4) for (let z = z0 + 3; z < z1 - 2; z += 4) { const t = new THREE.Mesh(boxG(1.2, 0.05, 0.3), lampM); t.position.set(x, H - 0.03, z); scene.add(t); } }

  // ---------------------------------------------------------------- muebles
  const B = (g, w, h, d, x, y, z, m) => { const me = new THREE.Mesh(boxG(w, h, d), m); me.position.set(x, y, z); g.add(me); return me; };
  const C = (g, r0, r1, h, x, y, z, m, n) => { const me = new THREE.Mesh(cylG(r0, r1, h, n), m); me.position.set(x, y, z); g.add(me); return me; };
  const pick = (a) => a[R() * a.length | 0];
  const MADERA = ["#7a5433", "#9a6b43", "#5b3d26", "#b08a5e"], TELA = ["#4a5a6a", "#6a3a32", "#3c5a44", "#7a6a55", "#2f3540", "#8a7a6a"], FRAZ = ["#c8312b", "#2e6db4", "#e0b02a", "#3a8a4a", "#e46a1c", "#7a3a8a", "#f2f2f0"];
  const blanco = mat("#f3f3f0", { roughness: 0.4 }), negro = mat("#18191b", { roughness: 0.5 }), metal = mat("#b8bcc0", { metalness: 0.8, roughness: 0.3 }), vidrio = own(new THREE.MeshPhysicalMaterial({ color: "#cfe3ea", transparent: true, opacity: 0.25, roughness: 0.05 }));
  let prodTex = null;
  const productos = () => prodTex || (prodTex = cv(256, 128, (g) => { g.fillStyle = "#e9e9e6"; g.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 4; r++) { let x = 0; while (x < 256) { const w = 8 + Math.random() * 14; g.fillStyle = pick(FRAZ); g.fillRect(x + 1, r * 32 + 6, w - 2, 24); g.fillStyle = "#fff7"; g.fillRect(x + 2, r * 32 + 12, w - 4, 5); x += w; } g.fillStyle = "#9aa0a6"; g.fillRect(0, r * 32 + 30, 256, 2); } }));
  let cuadroN = 0;
  const pintura = () => cv(128, 96, (g) => { const tipo = cuadroN++ % 3; // paisajes de Magallanes: estrecho, cerros, ovejas
    const cielo = g.createLinearGradient(0, 0, 0, 96); cielo.addColorStop(0, pick(["#8fb3d1", "#e8a46a", "#b9c4cf"])); cielo.addColorStop(1, "#e6ece9"); g.fillStyle = cielo; g.fillRect(0, 0, 128, 96);
    if (tipo === 0) { g.fillStyle = "#3d6a8a"; g.fillRect(0, 60, 128, 36); g.fillStyle = "#5c6b5a"; g.beginPath(); g.moveTo(0, 62); g.lineTo(30, 48); g.lineTo(70, 58); g.lineTo(128, 50); g.lineTo(128, 62); g.fill(); }
    else if (tipo === 1) { g.fillStyle = "#6a7a5a"; g.beginPath(); g.moveTo(0, 96); g.lineTo(0, 55); g.lineTo(40, 30); g.lineTo(70, 50); g.lineTo(100, 25); g.lineTo(128, 45); g.lineTo(128, 96); g.fill(); g.fillStyle = "#f4f4f4"; g.beginPath(); g.moveTo(92, 31); g.lineTo(100, 25); g.lineTo(108, 31); g.fill(); }
    else { g.fillStyle = "#9aa86a"; g.fillRect(0, 55, 128, 41); g.fillStyle = "#f2efe6"; for (let i = 0; i < 6; i++) { const x = 15 + i * 18, y = 66 + (i % 2) * 10; g.beginPath(); g.ellipse(x, y, 6, 4, 0, 0, 7); g.fill(); } }
    g.strokeStyle = "#0003"; g.lineWidth = 4; g.strokeRect(0, 0, 128, 96); });
  const M = {
    sofa: (g, m) => { const c = mat(pick(TELA)); B(g, m.w, 0.42, m.d, 0, 0.21, 0, c); B(g, m.w, 0.5, 0.22, 0, 0.62, -m.d / 2 + 0.11, c); for (const s of [-1, 1]) B(g, 0.18, 0.62, m.d, s * (m.w / 2 - 0.09), 0.31, 0, c);
      for (let i = 0; i < 2; i++) B(g, m.w / 2 - 0.22, 0.12, m.d - 0.3, (i - 0.5) * (m.w / 2 - 0.15), 0.48, 0.08, mat(pick(TELA))); },
    sillon: (g, m) => M.sofa(g, m),
    mesaCentro: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 0.05, m.d, 0, 0.42, 0, c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.05, 0.4, 0.05, a * (m.w / 2 - 0.05), 0.2, b * (m.d / 2 - 0.05), c); },
    tele: (g, m) => { B(g, m.w, 0.48, m.d, 0, 0.24, 0, mat(pick(MADERA))); B(g, m.w * 0.8, m.w * 0.47, 0.05, 0, 0.5 + m.w * 0.235, 0, negro);
      const pm = own(new THREE.MeshStandardMaterial({ color: "#1c2a3a", emissive: "#2a4a6a", emissiveIntensity: 0.6, roughness: 0.1 })); window.PANTALLAS_TV.push(pm);
      B(g, m.w * 0.76, m.w * 0.43, 0.01, 0, 0.5 + m.w * 0.235, 0.03, pm); },
    estufa: (g, m) => { B(g, 0.62, 0.72, 0.5, 0, 0.36, 0, negro); B(g, 0.36, 0.28, 0.02, 0, 0.42, 0.26, mat("#ff7a1a", { emissive: "#ff5a0a", emissiveIntensity: 2.2 }));
      C(g, 0.075, 0.075, H - 0.72, 0, 0.72 + (H - 0.72) / 2, -0.08, negro, 10); B(g, 0.9, 0.02, 0.8, 0, 0.01, 0.1, mat("#6a6a66")); },
    planta: (g) => { C(g, 0.17, 0.13, 0.35, 0, 0.175, 0, mat("#9a5a3a"), 10); const h = mat("#3f6a35"); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(own(new THREE.SphereGeometry(0.16 + R() * 0.08, 8, 6)), h); s.position.set((R() - 0.5) * 0.2, 0.5 + i * 0.13, (R() - 0.5) * 0.2); g.add(s); } },
    repisa: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 1.6, 0.04, 0, 0.8, -m.d / 2 + 0.02, c); for (let i = 0; i < 4; i++) { B(g, m.w, 0.03, m.d, 0, 0.3 + i * 0.4, 0, c); let x = -m.w / 2 + 0.05; while (x < m.w / 2 - 0.1) { const w = 0.03 + R() * 0.04; B(g, w, 0.22 + R() * 0.06, m.d * 0.7, x + w / 2, 0.3 + i * 0.4 + 0.13, 0, mat(pick(FRAZ))); x += w + 0.005; } } },
    alfombra: (g, m) => { const t = cv(128, 96, (c) => { c.fillStyle = pick(["#7a2f2a", "#2f4a6a", "#6a5a3a"]); c.fillRect(0, 0, 128, 96); c.strokeStyle = "#e9d9b0"; c.lineWidth = 4; c.strokeRect(8, 8, 112, 80); c.strokeRect(20, 20, 88, 56); c.fillStyle = "#e9d9b0"; c.beginPath(); c.ellipse(64, 48, 14, 10, 0, 0, 7); c.fill(); });
      const p = new THREE.Mesh(own(new THREE.PlaneGeometry(m.w, m.d).rotateX(-Math.PI / 2)), own(new THREE.MeshStandardMaterial({ map: t, roughness: 1 }))); p.position.y = 0.006; g.add(p); },
    cocinaMueble: (g, m) => { const c = mat(pick(["#f2f0ea", "#b9a283", "#5d6a72"])); B(g, m.w, 0.86, m.d, 0, 0.43, 0, c); B(g, m.w + 0.02, 0.04, m.d + 0.02, 0, 0.88, 0, mat("#2a2a2a", { roughness: 0.3 }));
      B(g, m.w, 0.7, 0.34, 0, 1.85, -m.d / 2 + 0.17, c); B(g, 0.5, 0.02, 0.38, m.w * 0.2, 0.9, 0.02, metal); for (let x = -m.w / 2 + 0.3; x < m.w / 2; x += 0.6) { B(g, 0.01, 0.8, 0.01, x, 0.43, m.d / 2 + 0.005, negro); B(g, 0.01, 0.66, 0.01, x, 1.85, -m.d / 2 + 0.345, negro); } },
    refri: (g, m) => { B(g, m.w, 1.8, m.d, 0, 0.9, 0, blanco); B(g, m.w - 0.02, 0.01, 0.01, 0, 1.2, m.d / 2 + 0.005, mat("#999")); B(g, 0.03, 0.5, 0.04, m.w / 2 - 0.08, 1.45, m.d / 2 + 0.02, metal); B(g, 0.03, 0.4, 0.04, m.w / 2 - 0.08, 0.8, m.d / 2 + 0.02, metal);
      for (let i = 0; i < 3; i++) B(g, 0.07, 0.07, 0.01, -0.15 + i * 0.12, 1.55 - i * 0.06, m.d / 2 + 0.01, mat(pick(FRAZ))); },
    cocinaGas: (g, m) => { B(g, m.w, 0.86, m.d, 0, 0.43, 0, blanco); B(g, m.w, 0.02, m.d, 0, 0.87, 0, negro); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(g, 0.08, 0.08, 0.02, a * 0.14, 0.89, b * 0.13, metal, 10); B(g, m.w - 0.1, 0.4, 0.01, 0, 0.45, m.d / 2 + 0.005, mat("#222", { roughness: 0.1 })); },
    mesaComedor: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 0.05, m.d, 0, 0.74, 0, c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.06, 0.72, 0.06, a * (m.w / 2 - 0.07), 0.36, b * (m.d / 2 - 0.07), c);
      const n = m.w > 1.3 ? 2 : 1; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const sx = n === 1 ? 0 : (i - 0.5) * m.w * 0.5; silla(g, sx, s * (m.d / 2 + 0.25), s > 0 ? Math.PI : 0, c); } },
    basurero: (g) => { C(g, 0.17, 0.15, 0.5, 0, 0.25, 0, mat("#8a8f96", { metalness: 0.6, roughness: 0.4 }), 12); },
    wc: (g, m) => { B(g, 0.38, 0.4, 0.45, 0, 0.2, 0.05, blanco); B(g, 0.4, 0.38, 0.18, 0, 0.6, -m.d / 2 + 0.1, blanco); B(g, 0.38, 0.04, 0.45, 0, 0.42, 0.05, blanco); },
    lavamanos: (g, m) => { C(g, 0.06, 0.08, 0.8, 0, 0.4, -0.05, blanco, 10); B(g, m.w, 0.16, m.d, 0, 0.85, 0, blanco); B(g, 0.03, 0.15, 0.03, 0, 1.0, -m.d / 2 + 0.06, metal); B(g, 0.45, 0.6, 0.02, 0, 1.45, -m.d / 2 + 0.01, mat("#cfe0e6", { metalness: 0.9, roughness: 0.05 })); },
    ducha: (g, m) => { B(g, m.w, 0.08, m.d, 0, 0.04, 0, blanco); B(g, m.w, 2.0, 0.02, 0, 1.04, m.d / 2, vidrio); B(g, 0.02, 2.0, m.d, m.w / 2, 1.04, 0, vidrio); C(g, 0.08, 0.08, 0.03, 0, 2.0, -m.d / 2 + 0.2, metal, 12); },
    cama: (g, m) => cama(g, m, false), camaDoble: (g, m) => cama(g, m, true),
    velador: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 0.5, m.d, 0, 0.25, 0, c); C(g, 0.06, 0.09, 0.08, 0, 0.54, 0, negro, 10); C(g, 0.1, 0.14, 0.18, 0, 0.72, 0, mat("#f0e2c0", { emissive: "#ffd9a0", emissiveIntensity: 0.5 }), 12); },
    ropero: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 2.0, m.d, 0, 1.0, 0, c); B(g, 0.01, 1.9, 0.01, 0, 1.0, m.d / 2 + 0.005, negro); for (const s of [-1, 1]) B(g, 0.02, 0.2, 0.03, s * 0.08, 1.05, m.d / 2 + 0.02, metal); },
    escritorio: (g, m) => { const c = mat(pick(MADERA)); B(g, m.w, 0.04, m.d, 0, 0.74, 0, c); for (const s of [-1, 1]) B(g, 0.04, 0.72, m.d - 0.05, s * (m.w / 2 - 0.03), 0.36, 0, c);
      B(g, 0.5, 0.32, 0.03, 0, 0.98, -m.d / 2 + 0.12, negro); B(g, 0.46, 0.28, 0.01, 0, 0.98, -m.d / 2 + 0.14, mat("#2a4a6a", { emissive: "#3a6a9a", emissiveIntensity: 0.5 })); B(g, 0.4, 0.02, 0.14, 0, 0.77, 0.05, negro); silla(g, 0, m.d / 2 + 0.2, Math.PI, mat("#2a2a2a")); },
    cuadro: (g, m) => { const p = new THREE.Mesh(own(new THREE.PlaneGeometry(m.w, m.w * 0.72)), own(new THREE.MeshStandardMaterial({ map: pintura(), roughness: 0.6 }))); p.position.set(0, 1.55, 0.02); g.add(p); B(g, m.w + 0.08, m.w * 0.72 + 0.08, 0.03, 0, 1.55, 0, mat("#3a2a1a")); },
    cuadroGrande: (g, m) => M.cuadro(g, m),
    archivador: (g, m) => { B(g, m.w, 1.3, m.d, 0, 0.65, 0, mat("#8a9096", { metalness: 0.5, roughness: 0.5 })); for (let i = 0; i < 4; i++) B(g, 0.14, 0.02, 0.02, 0, 0.25 + i * 0.32, m.d / 2 + 0.01, metal); },
    meson: (g, m) => { const c = mat(plan.tipo === "hospital" ? "#e9eeee" : pick(MADERA)); B(g, m.w, 1.05, m.d, 0, 0.525, 0, c); B(g, m.w + 0.06, 0.04, m.d + 0.1, 0, 1.07, 0.03, mat("#2b2b2b", { roughness: 0.3 }));
      B(g, 0.45, 0.3, 0.03, -m.w * 0.25, 1.25, -0.1, negro); if (plan.tipo === "hospital") B(g, m.w * 0.6, 0.12, 0.02, 0, 0.8, m.d / 2 + 0.01, mat("#2f8a6a")); },
    silla: (g, m) => silla(g, 0, 0, 0, mat(plan.tipo === "hospital" ? "#3a7a9a" : plan.tipo === "restaurante" ? "#5b3d26" : "#3a3d42")),
    maquinaCafe: (g, m) => { B(g, m.w, 1.8, m.d, 0, 0.9, 0, mat("#5a1a14")); B(g, m.w - 0.15, 0.9, 0.02, 0, 1.2, m.d / 2 + 0.01, mat("#e9c48a", { emissive: "#a8742a", emissiveIntensity: 0.5 })); },
    camilla: (g, m) => { B(g, m.w, 0.08, m.d, 0, 0.62, 0, blanco); B(g, m.w - 0.05, 0.12, m.d - 0.1, 0, 0.72, 0, mat("#e9f1f4")); B(g, m.w - 0.1, 0.25, 0.5, 0, 0.88, -m.d / 2 + 0.3, mat("#dfe9ee"));
      for (const s of [-1, 1]) { B(g, 0.03, 0.25, m.d * 0.6, s * m.w / 2, 0.82, 0.1, metal); for (const t of [-1, 1]) B(g, 0.04, 0.6, 0.04, s * (m.w / 2 - 0.05), 0.3, t * (m.d / 2 - 0.08), metal); } },
    monitor: (g, m) => { C(g, 0.025, 0.025, 1.3, 0, 0.65, 0, metal, 8); B(g, 0.4, 0.3, 0.1, 0, 1.4, 0, negro); B(g, 0.34, 0.24, 0.01, 0, 1.4, 0.055, mat("#0a2a1a", { emissive: "#2aff6a", emissiveIntensity: 0.6 })); },
    caja: (g, m) => { B(g, m.w, 0.9, m.d, 0, 0.45, 0, mat("#d8d8d4")); B(g, m.w, 0.03, m.d * 0.6, 0, 0.92, 0.1, negro); B(g, 0.35, 0.25, 0.3, m.w * 0.3, 1.05, -0.15, negro); B(g, 0.3, 0.2, 0.02, m.w * 0.3, 1.32, -0.05, mat("#1a3a2a", { emissive: "#3aaa6a", emissiveIntensity: 0.5 })); },
    refriTienda: (g, m) => { B(g, m.w, 2.1, m.d, 0, 1.05, 0, mat("#e0e2e4", { metalness: 0.3 })); const t = productos(); const f = new THREE.Mesh(own(new THREE.PlaneGeometry(m.w - 0.1, 1.8)), own(new THREE.MeshStandardMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.55 }))); f.position.set(0, 1.05, m.d / 2 + 0.01); g.add(f); B(g, 0.02, 1.8, 0.02, 0, 1.05, m.d / 2 + 0.03, metal); },
    gondola: (g, m) => { const L = m.largo || m.w; B(g, L, 1.6, 0.1, 0, 0.8, 0, mat("#c9ccd0", { metalness: 0.4 })); const t = productos().clone(); own(t); t.needsUpdate = true; t.repeat.set(L / 1.5, 1);
      const pm = own(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
      for (const s of [-1, 1]) { const f = new THREE.Mesh(own(new THREE.PlaneGeometry(L, 1.45)), pm); f.position.set(0, 0.8, s * 0.42); if (s < 0) f.rotation.y = Math.PI; g.add(f);
        for (let i = 0; i < 4; i++) B(g, L, 0.025, 0.4, 0, 0.12 + i * 0.4, s * 0.25, mat("#b8bcc0", { metalness: 0.5 })); } B(g, L, 0.1, m.d, 0, 0.05, 0, mat("#8a8e92")); },
    barra: (g, m) => { const L = m.largo || m.w; B(g, L, 1.08, m.d, 0, 0.54, 0, mat("#5b3d26")); B(g, L + 0.1, 0.05, m.d + 0.15, 0, 1.1, 0.05, mat("#2a1a10", { roughness: 0.25 }));
      for (let x = -L / 2 + 0.4; x < L / 2; x += 0.7) { C(g, 0.18, 0.18, 0.05, x, 0.78, m.d / 2 + 0.35, mat("#7a2a22"), 12); C(g, 0.03, 0.03, 0.76, x, 0.38, m.d / 2 + 0.35, metal, 6); }
      for (let x = -L / 2 + 0.2; x < L / 2; x += 0.16) B(g, 0.07, 0.25, 0.07, x, 1.6, -m.d / 2 - 0.2, mat(pick(["#3a6a2a", "#8a2a1a", "#c9a03a", "#2a3a5a"]), { roughness: 0.2 })); B(g, L, 0.03, 0.25, 0, 1.46, -m.d / 2 - 0.2, mat("#5b3d26")); },
    mesaRest: (g, m) => { C(g, 0.48, 0.48, 0.04, 0, 0.75, 0, mat("#f4f1ea"), 20); C(g, 0.5, 0.5, 0.25, 0, 0.64, 0, mat("#f4f1ea"), 20); C(g, 0.05, 0.05, 0.5, 0, 0.27, 0, negro, 8); C(g, 0.04, 0.04, 0.12, 0.1, 0.83, 0, mat("#e9e2d0", { emissive: "#ffcf7a", emissiveIntensity: 0.6 }), 8); },
    altar: (g, m) => { B(g, m.w, 1.0, m.d, 0, 0.5, 0, mat("#e9e2d2")); B(g, m.w + 0.1, 0.02, m.d + 0.1, 0, 1.01, 0, mat("#f7f4ec")); B(g, m.w * 0.3, 0.5, 0.02, 0, 0.6, m.d / 2 + 0.06, mat("#9a1f1f"));
      for (const s of [-1, 1]) { C(g, 0.03, 0.03, 0.3, s * m.w * 0.35, 1.17, 0, mat("#f4efe0"), 8); C(g, 0.015, 0.015, 0.05, s * m.w * 0.35, 1.35, 0, mat("#ffb84a", { emissive: "#ff9a2a", emissiveIntensity: 2 }), 6); }
      B(g, m.w + 1.6, 0.18, m.d + 1.4, 0, 0.09, 0, mat("#cfc4ae")); },
    cruz: (g) => { const c = mat("#5b3d26"); B(g, 0.14, 2.6, 0.1, 0, 3.2, 0, c); B(g, 1.3, 0.14, 0.1, 0, 3.9, 0, c); },
    banca: (g, m) => { const L = m.largo || m.w, c = mat("#6a4a2a"); B(g, L, 0.05, 0.42, 0, 0.45, 0.05, c); B(g, L, 0.5, 0.05, 0, 0.75, -0.2, c); for (const s of [-1, 1]) B(g, 0.05, 0.9, 0.5, s * (L / 2 - 0.03), 0.45, 0, c); B(g, L, 0.05, 0.05, 0, 0.85, 0.27, c); },
    vela: (g) => { C(g, 0.12, 0.18, 1.0, 0, 0.5, 0, mat("#5b4a2a", { metalness: 0.6 }), 8); for (let i = 0; i < 5; i++) { C(g, 0.02, 0.02, 0.12, (i - 2) * 0.05, 1.06, 0, mat("#f4efe0"), 6); C(g, 0.01, 0.006, 0.03, (i - 2) * 0.05, 1.14, 0, mat("#ffb84a", { emissive: "#ff9a2a", emissiveIntensity: 2.5 }), 6); } },
    pizarra: (g, m) => { B(g, m.w, 1.2, 0.04, 0, 1.5, 0, mat("#1f4a34", { roughness: 0.9 })); B(g, m.w + 0.1, 0.06, 0.12, 0, 0.88, 0.04, mat("#9a8a6a")); },
    pupitre: (g, m) => { const c = mat("#c9a878"), f = mat("#3a5a7a"); B(g, m.w, 0.03, m.d, 0, 0.72, 0, c); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.03, 0.7, 0.03, a * (m.w / 2 - 0.03), 0.35, b * (m.d / 2 - 0.03), f); silla(g, 0, m.d / 2 + 0.25, Math.PI, f); },
    mesaLarga: (g, m) => { const c = mat("#5b3d26"); B(g, m.w, 0.05, m.d, 0, 0.75, 0, c); for (const s of [-1, 1]) B(g, 0.1, 0.72, m.d * 0.6, s * (m.w / 2 - 0.3), 0.36, 0, c); },
    vitrina: (g, m) => { B(g, m.w, 0.9, m.d, 0, 0.45, 0, mat("#2a2420")); B(g, m.w, 0.6, m.d, 0, 1.2, 0, vidrio); const o = new THREE.Mesh(own(new THREE.DodecahedronGeometry(0.15)), mat(pick(["#b0894a", "#8a8a80", "#6a4a2a", "#d8d0b8"]), { roughness: 0.4, metalness: 0.3 })); o.position.y = 1.06; g.add(o); B(g, 0.3, 0.02, 0.15, 0.3, 0.91, 0.2, mat("#f2f2ea")); },
    banco: (g, m) => { B(g, m.w, 0.06, m.d, 0, 0.45, 0, mat("#2a2a2a")); for (const s of [-1, 1]) B(g, 0.06, 0.42, m.d, s * (m.w / 2 - 0.1), 0.21, 0, metal); },
    rack: (g, m) => { const L = m.largo || m.w, az = mat("#2a5aa8", { metalness: 0.4 }), na = mat("#e07a1a", { metalness: 0.4 });
      for (let x = -L / 2; x <= L / 2 + 0.01; x += L / Math.max(1, Math.round(L / 2.5))) for (const s of [-1, 1]) B(g, 0.08, 4.0, 0.08, x, 2.0, s * 0.5, az);
      for (let i = 0; i < 3; i++) { for (const s of [-1, 1]) B(g, L, 0.1, 0.06, 0, 0.3 + i * 1.4, s * 0.5, na);
        for (let x = -L / 2 + 0.6; x < L / 2 - 0.3; x += 1.25) if (R() < 0.8) B(g, 1.0, 0.7 + R() * 0.4, 0.9, x, 0.35 + i * 1.4 + 0.45, 0, mat(pick(["#b08a5a", "#a07a4a", "#c9a878"]))); } },
    pallet: (g, m) => { B(g, m.w, 0.14, m.d, 0, 0.07, 0, mat("#b08a5a")); for (let i = 0; i < 2 + (R() * 3 | 0); i++) B(g, m.w * 0.9, 0.35, m.d * 0.9, 0, 0.32 + i * 0.36, 0, mat(pick(["#b08a5a", "#a07a4a", "#e0e0dc"]))); },
    cajas: (g, m) => { for (let i = 0; i < 3 + (R() * 4 | 0); i++) B(g, 0.4 + R() * 0.2, 0.35 + R() * 0.15, 0.4, (R() - 0.5) * (m.w - 0.4), 0.2 + (i > 3 ? 0.42 : 0), (R() - 0.5) * (m.d - 0.4), mat(pick(["#b08a5a", "#a07a4a", "#c9a878"]))); },
  };
  function silla(g, x, z, ry, c) { const s = new THREE.Group(); B(s, 0.42, 0.04, 0.42, 0, 0.45, 0, c); B(s, 0.42, 0.45, 0.04, 0, 0.7, -0.19, c);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(s, 0.035, 0.45, 0.035, a * 0.18, 0.225, b * 0.18, c); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); }
  function cama(g, m, doble) { const c = mat(pick(MADERA)); B(g, m.w, 0.3, m.d, 0, 0.15, 0, c); B(g, m.w - 0.06, 0.22, m.d - 0.08, 0, 0.41, 0.02, blanco);
    B(g, m.w, 0.9, 0.06, 0, 0.45, -m.d / 2 + 0.03, c); B(g, m.w - 0.02, 0.06, m.d * 0.62, 0, 0.53, m.d * 0.18, mat(pick(["#7a2f2a", "#2f4a6a", "#6a6a3a", "#c9b38a", "#5a3a6a"]))); // frazada
    for (let i = 0; i < (doble ? 2 : 1); i++) B(g, doble ? m.w / 2 - 0.12 : m.w - 0.25, 0.12, 0.35, doble ? (i - 0.5) * (m.w / 2) : 0, 0.58, -m.d / 2 + 0.3, mat("#f4f1ea")); }
  const CLUB = plan.club ? armar({ THREE, scene, plan, B, C, mat, own, cv, CAL }) : null; if (CLUB) Object.assign(M, CLUB.muebles);
  for (const m of plan.muebles) {
    const f = M[m.t]; if (!f) continue;
    const g = new THREE.Group(); f(g, m); g.position.set(m.x, 0, m.z); g.rotation.y = m.ry; scene.add(g);
  }

  // ---------------------------------------------------------------- gente
  const gente = [];
  for (const q of plan.gente) {
    const ropa = q.ropa || { jacket: "#4a5a6a", pants: "#333", hair: "#2a1d14", skin: "#d6a07c" };
    const h = humano(ropa); h.position.set(q.x, 0, q.z); h.rotation.y = -q.a; scene.add(h);
    const st = { h, q, walk: R() * 6, dest: null, espera: R() * 3 };
    if (q.estado === "sentado") { if (h.userData.estado) h.userData.estado("sentado"); else if (h.userData.sit) h.userData.sit(); h.position.y = h.userData.esQ ? 0.0 : 0; }
    if (q.estado === "acostado") { h.rotation.set(0, -q.a + Math.PI / 2, 0); h.rotateX(-Math.PI / 2); h.position.y = 0.82; h.userData.walk && h.userData.walk(0, 0); }
    gente.push(st);
  }
  const RJ = window.ROPA_JUGADOR || {};
  const yo = humano({ jacket: RJ.jacket || "#2c4a7a", pants: RJ.pants || "#2b3442", hair: "#2a1d14", skin: "#d6a07c", beanie: RJ.beanie || "#b33a2e" }); scene.add(yo);
  if (CLUB) for (const q of plan.gente) if (q.instr && q.instr !== "bateria") { const g = CLUB.instrumento(q.instr), k = q.instr === "micro" ? 0.42 : 0.2; g.position.set(q.x + Math.cos(q.a) * k, (q.alto || 0) + (q.instr === "micro" ? 0 : 1.02), q.z + Math.sin(q.a) * k); g.rotation.y = -q.a + (q.instr === "guitarra" ? Math.PI / 2 : 0); if (q.instr === "guitarra") g.rotation.z = 0.35; scene.add(g); }
  // persona que se mueve sola (adentro.js) o de un local nocturno: se dibuja donde dice q
  function pintarSim(s) {
    const h = s.h, q = s.q, u = h.userData; h.visible = !q.fuera || !!q.ver; if (!h.visible) return; h.position.set(q.x, q.alto || 0, q.z);
    if (q.modo === "caido") { if (u.caido) { h.rotation.set(0, -q.fall, 0); u.caido(true); } else { h.rotation.set(0, -q.fall, -Math.PI / 2, "YXZ"); h.position.y += 0.25; } return; }
    if (u.caido) u.caido(false); h.rotation.set(0, -q.a, 0); u.walk && u.walk(q.walk || 0, q.mov ? (q.corre ? 1.6 : 1) : 0); u.reset && u.reset();
    if (q.golpeT > 0 && u.golpe) u.golpe(Math.sin((1 - q.golpeT / 0.35) * Math.PI));
    if (q.heridoN && s.hN !== q.heridoN) { s.hN = q.heridoN; u.herido && u.herido(); }
    if (u.estado) { u.ritmo = plan.club ? plan.club.bpm / 120 * (q.ritmo || 1) : 1; u.estado(q.modo === "agarra" || q.modo === "agarrado" ? "forcejeo" : q.sim && q.modo !== "vigila" ? "" : q.pose || q.estado); }
  }
  // manchas en el piso (golpes)
  const grM = new THREE.Group(); scene.add(grM); let mV = -1; const matM = own(new THREE.MeshStandardMaterial({ color: "#5a0a0c", roughness: 0.25, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -4 })), geoM = own(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2));
  function manchas() { if (mV === INTERIOR.manchasV) return; mV = INTERIOR.manchasV; grM.clear(); (INTERIOR.manchas || []).forEach(([x, z, r], i) => { const m = new THREE.Mesh(geoM, matM); m.position.set(x, 0.045 + i * 0.0004, z); m.scale.set(r, 1, r * (0.7 + (i % 3) * 0.2)); grM.add(m); }); }
  let post = null, hJ = window.jugadorHeridoN, cerrado = false; if (CLUB) crearPost({ THREE, renderer: opt.renderer, scene, camera, CAL }).then(p => { if (cerrado) { if (p) p.dispose(); } else post = p; }).catch(e => console.warn("post del local", e));
  let t = 0;
  const choca = (x, z) => window.INTERIOR && INTERIOR.choca ? INTERIOR.choca(x, z, 0.3) : false;
  return {
    scene, camera,
    render(renderer, dt, st) {
      if (!sombrasListas) { sombrasListas = true; scene.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = CAL >= 1 && !o.userData.noSombra; o.receiveShadow = true; } });
        if (!scene.environment && opt.renderer) { const pm = new THREE.PMREMGenerator(opt.renderer), es = new THREE.Scene(); // reflejos suaves del propio interior para vidrio, metal y piso
          es.background = new THREE.Color(colLuz).multiplyScalar(0.55); const pl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: "#3a332c", side: THREE.DoubleSide })); pl.rotation.x = -Math.PI / 2; pl.position.y = -3; es.add(pl);
          for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(colLuz).multiplyScalar(4), side: THREE.DoubleSide })); b.position.set((i - 1.5) * 8, 6, 0); b.rotation.x = Math.PI / 2; es.add(b); }
          scene.environment = pm.fromScene(es, 0.04).texture; scene.environmentIntensity = 0.45; propios.push(scene.environment); pm.dispose(); } }
      t += dt;
      manchas(); if (CLUB) CLUB.frame(dt, st, t);
      for (const s of gente) { const h = s.h, q = s.q;
        if (q.sim || plan.club) { pintarSim(s); continue; }
        if (q.estado === "camina") { // pasean entre puntos libres
          if (!s.dest || s.espera > 0) { s.espera -= dt; if (s.espera <= 0 && !s.dest) { for (let k = 0; k < 10; k++) { const x = 0.8 + R() * (LX - 1.6), z = 0.8 + R() * (LZ - 1.6); if (!choca(x, z)) { s.dest = [x, z]; break; } } } h.userData.walk && h.userData.walk(s.walk, 0); }
          else { const dx = s.dest[0] - h.position.x, dz = s.dest[1] - h.position.z, d = Math.hypot(dx, dz);
            if (d < 0.3) { s.dest = null; s.espera = 1 + R() * 4; }
            else { const nx = h.position.x + dx / d * 1.1 * dt, nz = h.position.z + dz / d * 1.1 * dt; if (choca(nx, nz)) { s.dest = null; s.espera = 0.5; } else { h.position.x = q.x = nx; h.position.z = q.z = nz; h.rotation.y = -Math.atan2(dz, dx); s.walk += dt * 5; h.userData.walk && h.userData.walk(s.walk, 1); } } } }
        else if (q.estado !== "sentado" && q.estado !== "acostado") { // miran al jugador si está cerca
          const dx = st.x - h.position.x, dz = st.z - h.position.z; if (Math.hypot(dx, dz) < 4) h.rotation.y = -Math.atan2(dz, dx); h.userData.walk && h.userData.walk(0, 0); }
      }
      yo.position.set(st.x, 0, st.z); yo.rotation.y = -st.a; yo.userData.walk && yo.userData.walk(st.walk, st.mov ? 1 : 0); yo.visible = st.view !== 2;
      { const u = yo.userData, A = window.ADENTRO; u.reset && u.reset(); if (A && A.golpeT > 0 && u.golpe) u.golpe(Math.sin((1 - A.golpeT / 0.35) * Math.PI)); if (hJ !== window.jugadorHeridoN) { hJ = window.jugadorHeridoN; u.herido && u.herido(); }
        u.ritmo = plan.club ? plan.club.bpm / 120 : 1; if (u.estado) u.estado(INTERIOR.agarrado ? "forcejeo" : INTERIOR.baila ? "baila" : ""); }
      const fx = Math.cos(st.a), fz = Math.sin(st.a), techo = H - 0.15;
      if (st.view === 2) { camera.position.set(st.x, Math.min(techo, 1.65), st.z); camera.lookAt(st.x + fx * 10, 1.65 + Math.sin(st.pitch) * 10, st.z + fz * 10); }
      else { let d = 2.8; for (let k = 0.3; k <= 2.8; k += 0.1) if (choca(st.x - fx * k, st.z - fz * k) || st.x - fx * k < 0.15) { d = Math.max(0.35, k - 0.25); break; }
        camera.position.set(st.x - fx * d, Math.min(techo, 2.05 - st.pitch * 1.2), st.z - fz * d); camera.lookAt(st.x + fx * 3, 1.35 + st.pitch * 2, st.z + fz * 3); }
      if (camera.aspect !== innerWidth / innerHeight) { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (post) post.talla(); }
      if (post) post.render(dt); else renderer.render(scene, camera);
    },
    get conPost() { return !!post; },
    dispose() { cerrado = true; if (post) post.dispose(); for (const x of propios) x.dispose && x.dispose(); scene.traverse(o => { if (o.userData && o.userData.liberar) o.userData.liberar(); }); },
  };
}
