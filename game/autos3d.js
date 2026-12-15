// AUTOS EN 3D: usa las superficies de carroceria.js de dos maneras.
//  1) INSTANCIADOS: autos comunes (tráfico y estacionados). Un puñado de llamadas de dibujo por modelo, da lo mismo cuántos haya.
//     Dos niveles: completo (< CERCA m, con interior, conductor, patente) y simple (hasta LEJOS m). Ruedas y patentes van aparte, comunes a todos.
//  2) PROPIOS: tu auto, servicios, tuneados, abollados, quemados o con la puerta abierta → `malla(c)` (grupo con materiales propios).
// Abolladuras: c.golpes = [{ x, y, z, nx, nz, f }] en coordenadas locales (x adelante, z derecha); se deforman los vértices de las copias.
// Puerta: c.puerta 0..1 (conductor, lado izquierdo). vista3d.js lo llama desde render().
import { crear, texturas, AUTOS } from "./carroceria.js";
export { AUTOS };
export const CERCA = 34, LEJOS = 330;

export function crearAutos(D) {
  const { THREE, comp, scene, H } = D, GEN = crear(THREE), TX = texturas(THREE), S = (o) => comp(new THREE.MeshStandardMaterial(o)), P = (o) => comp(new THREE.MeshPhysicalMaterial(o));
  for (const k of ["faro", "faroE", "parrilla", "toma"]) comp(TX[k]); for (const k in TX.piloto) TX.piloto[k].forEach(comp);
  const col = (h) => new THREE.Color(h);
  // ---------------------------------------------------------------- materiales
  const M = {
    oscuro: S({ vertexColors: true, roughness: 0.82 }), cromo: S({ color: "#d5d8dc", metalness: 1, roughness: 0.16 }),
    vidrio: P({ color: "#0b1114", roughness: 0.03, transparent: true, opacity: 0.6, envMapIntensity: 1.5 }), claro: P({ color: "#1a2428", roughness: 0.02, transparent: true, opacity: 0.1, envMapIntensity: 0.6, depthWrite: false }),
    parrilla: S({ map: TX.parrilla, roughness: 0.4, metalness: 0.5 }), toma: S({ map: TX.toma, roughness: 0.8 }),
    faro: P({ map: TX.faro, emissiveMap: TX.faroE, emissive: "#fff6e6", emissiveIntensity: 0.12, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    faroEnc: P({ map: TX.faro, emissiveMap: TX.faroE, emissive: "#fff6e6", emissiveIntensity: 1, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    faroLed: P({ map: TX.faro, emissiveMap: TX.faroE, emissive: "#cfe6ff", emissiveIntensity: 2.4, roughness: 0.12, metalness: 0.2, clearcoat: 1 }),
    forro: comp(new THREE.MeshStandardMaterial({ color: "#3b3c40", roughness: 0.95, side: THREE.BackSide })),
    faroRoto: S({ color: "#2b2f33", map: TX.faro, roughness: 0.7 }) };
  const pilotoMat = (tipo, propio) => { const [a, b] = TX.piloto[TX.tipoPiloto(tipo)], o = { map: a, emissiveMap: b, emissive: "#ffffff", emissiveIntensity: 0.35, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 }; return propio ? new THREE.MeshPhysicalMaterial(o) : P(o); };
  // ---------------------------------------------------------------- geometrías agrupadas por material
  const TINTE = { negro: col("#1b1c1e"), paso: col("#0a0a0b"), junta: col("#060607"), interior: col("#ffffff"), volante: col("#ffffff"), conductor: col("#ffffff"), cromo: col("#b9bec4"), espejo: col("#8a949e"), parrilla: col("#191b1e"), toma: col("#0c0d0e"), faro: col("#9fabb3"), piloto: col("#7d0a11"), pintura: col("#ffffff"), vidrio: col("#070a0c") };
  const unir = (lista) => { // [[geo, tinte]] → una sola con colores por vértice
    let n = 0; for (const [g] of lista) n += g.attributes.position.count; const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), uv: new Float32Array(n * 2), color: new Float32Array(n * 3) }; let o = 0;
    for (const [g, t] of lista) { const c = g.attributes.position.count; A.position.set(g.attributes.position.array, o * 3); A.normal.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) A.uv.set(g.attributes.uv.array, o * 2);
      const cc = g.attributes.color; for (let i = 0; i < c; i++) { A.color[(o + i) * 3] = (cc ? cc.array[i * 3] : 1) * t.r; A.color[(o + i) * 3 + 1] = (cc ? cc.array[i * 3 + 1] : 1) * t.g; A.color[(o + i) * 3 + 2] = (cc ? cc.array[i * 3 + 2] : 1) * t.b; } o += c; }
    const r = new THREE.BufferGeometry(); for (const k in A) r.setAttribute(k, new THREE.BufferAttribute(A[k], k === "uv" ? 2 : 3)); r.computeBoundingSphere(); return comp(r); };
  const paquete = (g) => { const r = {}; if (g.volante) r.sinVolante = 1; const de = (k, ...l) => { const x = l.filter((q) => g[q]).map((q) => [g[q], TINTE[q]]); if (x.length) r[k] = unir(x); };
    de("pintura", "pintura"); de("oscuro", "negro", "paso", "junta", "interior"); de("cromo", "cromo", "espejo"); if (g.volante) { r.oscuro2 = r.oscuro; delete r.sinVolante; de("oscuro", "negro", "paso", "junta", "interior", "volante"); } for (const k of ["vidrio", "parrilla", "toma", "faro", "piloto"]) if (g[k]) { g[k].deleteAttribute("color"); r[k] = comp(g[k]); } return r; };
  const modelos = {};
  const modelo = (t) => { let Q = modelos[t]; if (Q) return Q; const q = GEN.auto(t, 0), E = q.E, cr = E.musculo ? 0.06 : 0.045, hw = E.W / 2;
    { const v = q.volante.clone(); v.translate(...q.volantePos); q.G.volante = v; }
    Q = modelos[t] = { E, q, todo: paquete(q.G), conductor: unir([[q.conductor, TINTE.conductor]]), W: E.W, rr: E.rr, wx: E.wx };
    Q.alto = (x, z) => { const [c0, c1, r0, r1] = E.cab; if (x < c1 && x > r1) return q.techo(x) + 0.035 * (1 - (z / (hw * E.wt)) ** 2); return q.sh(x) + cr * (1 - (z / (hw * 0.9)) ** 2); }; // superficie mirada desde arriba
    Q.partes = () => Q._p || (Q._p = { base: paquete(q.base), puerta: paquete(q.puerta) }); return Q; };
  const simple = (t) => { const Q = modelo(t); if (Q.lejos) return Q.lejos; const g = GEN.auto(t, 1).G, E = Q.E, rue = [];
    for (const sx of [1, -1]) for (const sz of [1, -1]) { const a = new THREE.CylinderGeometry(E.rr, E.rr, 0.22, 12).rotateX(Math.PI / 2).toNonIndexed().translate(sx * E.wx, E.rr, sz * (hwDe(E) - 0.125)), b = new THREE.CircleGeometry(E.rr * 0.64, 10).toNonIndexed(); if (sz < 0) b.rotateY(Math.PI); b.translate(sx * E.wx, E.rr, sz * (hwDe(E) - 0.01)); rue.push([a, col("#101011")], [b, col("#8d9298")]); }
    return (Q.lejos = { pintura: unir([[g.pintura, TINTE.pintura], [g.vidrio, TINTE.vidrio]]), oscuro: unir([...["negro", "paso", "cromo", "junta", "parrilla", "toma", "faro", "piloto"].filter((k) => g[k]).map((k) => [g[k], TINTE[k]]), ...rue]), faro: comp(g.faro), piloto: comp(g.piloto) }); };
  const hwDe = (E) => E.W / 2;

  // ---------------------------------------------------------------- pose (terreno + suspensión)
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _u = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _c = new THREE.Color();
  const pose = (c) => { const k = c._po || (c._po = { x: NaN, m: new THREE.Matrix4() }); const mece = c.cabeceo || c.balanceo || c.suspY; if (k.x === c.x && k.y === c.y && k.a === c.a && !mece && !k.me) return k.m; k.x = c.x; k.y = c.y; k.a = c.a; k.me = mece;
    const ca = Math.cos(c.a), sa = Math.sin(c.a), fx = ca * 1.5, fz = sa * 1.5, sx = -sa * 0.85, sz = ca * 0.85, hf = H(c.x + fx, c.y + fz), hb = H(c.x - fx, c.y - fz), hl = H(c.x + sx, c.y + sz), hr = H(c.x - sx, c.y - sz);
    _v.set(c.x, (hf + hb) / 2 + 0.075 + (c.alza || 0) + (c.suspY || 0), c.y); _e.set(Math.atan2(hr - hl, 1.7) + (c.ladeo || 0) + (c.balanceo || 0), -c.a, Math.atan2(hf - hb, 3) + (c.cabeceo || 0), "YXZ"); k.m.compose(_v, _q.setFromEuler(_e), _u); return k.m; };

  // ---------------------------------------------------------------- instancias
  const lotes = {}; // clave → { im, n }
  const lote = (k, geo, mat, o = {}) => lotes[k] || (lotes[k] = { geo, mat, o, n: 0, cap: 0, im: null });
  const crece = (L) => { const cap = Math.max(24, L.cap * 2), im = new THREE.InstancedMesh(L.geo, L.mat, cap); im.frustumCulled = false; im.castShadow = !!L.o.sombra; im.receiveShadow = !L.o.luz; if (L.o.luz) im.renderOrder = 2; if (L.o.vidrio) im.renderOrder = 1;
    if (L.o.color) im.setColorAt(0, _c.set("#fff")); if (L.im) { im.instanceMatrix.array.set(L.im.instanceMatrix.array); if (L.o.color) im.instanceColor.array.set(L.im.instanceColor.array); scene.remove(L.im); L.im.dispose(); } if (L.o.prep) L.o.prep(im, L); L.im = im; L.cap = cap; scene.add(im); };
  const mete = (L, m, color) => { if (L.n >= L.cap) crece(L); L.im.setMatrixAt(L.n, m); if (color) L.im.setColorAt(L.n, color); return L.n++; };
  const pinturaI = P({ vertexColors: true, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 }), pinturaL = P({ vertexColors: true, metalness: 0.3, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.08 });
  const luzMat = (map) => comp(new THREE.MeshBasicMaterial({ map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const luzFaro = luzMat(TX.faroE), luzPil = {}; for (const k in TX.piloto) luzPil[k] = luzMat(TX.piloto[k][1]);
  const pilI = {}; for (const k in TX.piloto) pilI[k] = P({ map: TX.piloto[k][0], roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 });
  // patentes: atlas de 64; cada auto instanciado usa una
  const PAT = { n: 64, txt: [], mat: null }; { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1024; const g = cv.getContext("2d");
    for (let i = 0; i < PAT.n; i++) { const t = D.patente(), im = D.plateTex(t).image; PAT.txt.push(t); g.drawImage(im, (i % 4) * 256, (i >> 2) * 64, 256, 64); }
    const tx = comp(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; PAT.mat = S({ map: tx, roughness: 0.5 });
    PAT.mat.onBeforeCompile = (s) => { s.vertexShader = "attribute vec2 celda;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (vMapUv + celda) * vec2(0.25, 0.0625);"); }; }
  const patGeo = new THREE.PlaneGeometry(0.36, 0.13).rotateY(Math.PI / 2);
  const prepPat = (im, L) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(im.count * 2), 2); if (L.celda) a.array.set(L.celda.array); im.geometry = L.geo.clone(); im.geometry.setAttribute("celda", a); L.celda = a; };
  const frenteDe = (Q) => Q._pl || (Q._pl = ["placaF", "placaB"].map((k) => { const [p, n] = Q.q[k], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, k === "placaB" ? Math.PI : 0, 0)); m.premultiply(new THREE.Matrix4().makeRotationZ(Math.atan2(n[1], Math.abs(n[0])) * (k === "placaB" ? -1 : 1))); m.setPosition(p[0] + n[0] * 0.022, p[1], 0); return m; }));
  const instanciable = (c) => AUTOS[c.tipo] && !c.mod && !c.serv && !c.colectivo && !c.dead && !c.camion && !(c.golpes && c.golpes.length) && !(c.puerta > 0) && c !== player.car && !c.vidrioRoto;
  const giro = new THREE.Matrix4(), rueM = new THREE.Matrix4(), esc = new THREE.Matrix4();
  let ENC = 0;
  function inicio(enc) { ENC = enc; for (const k in lotes) lotes[k].n = 0; M.faroEnc.emissiveIntensity = 0.5 + enc * 3.5; }
  function poner(c, dc, dt) {
    const t = c.tipo, Q = modelo(t), m = pose(c), cerca = dc < CERCA, andando = !c.parked && (c.npc || Math.abs(c.vx) + Math.abs(c.vy) > 0.1); _c.set(c.col);
    if (cerca) { const g = Q.todo;
      mete(lote(t + "|p", g.pintura, pinturaI, { sombra: 1, color: 1 }), m, _c); mete(lote(t + "|o", g.oscuro, M.oscuro, { sombra: 1 }), m); mete(lote(t + "|c", g.cromo, M.cromo), m); mete(lote(t + "|v", g.vidrio, M.vidrio, { vidrio: 1 }), m);
      mete(lote(t + "|g", g.parrilla, M.parrilla), m); mete(lote(t + "|t", g.toma, M.toma), m); mete(lote(t + "|f", g.faro, M.faro), m); mete(lote(t + "|r", g.piloto, pilI[TX.tipoPiloto(t)]), m); if (c.npc || c.conChofer) mete(lote(t + "|d", Q.conductor, M.oscuro), m);
      // ruedas: giran y doblan
      const v = (c.vx || 0) * Math.cos(c.a) + (c.vy || 0) * Math.sin(c.a); c._rot = (c._rot || 0) - (v * dt) / Q.rr; const st = Math.max(-1, Math.min(1, c.steerVis || 0)) * 0.45, ks = Q.rr / 0.34, acero = D.acero(c), LR = lote("rim" + (acero ? 1 : 0), acero ? D.rimGeos.acero : D.rimGeos.aleacion, D.rimMat), LT = lote("goma", D.tireGeo, D.tireMat, { sombra: 1 });
      for (let i = 0; i < 4; i++) { const sx = i < 2 ? 1 : -1, sz = i % 2 ? -1 : 1; giro.makeRotationY((sx > 0 ? -st : 0)); rueM.makeRotationZ(c._rot); giro.multiply(rueM); if (sz < 0) giro.multiply(rueM.makeRotationY(Math.PI)); giro.multiply(esc.makeScale(ks, ks, ks)); giro.setPosition(sx * Q.wx, Q.rr, sz * (Q.W / 2 - 0.125)); _m.multiplyMatrices(m, giro); mete(LT, _m); mete(LR, _m); }
      if (dc < 26) { if (c._pat === undefined) { c._pat = (Math.random() * PAT.n) | 0; if (!c.patente) c.patente = PAT.txt[c._pat]; else { const k = PAT.txt.indexOf(c.patente); if (k >= 0) c._pat = k; } }
        const LP = lote("pat", patGeo, PAT.mat, { prep: prepPat }); for (const w of frenteDe(Q)) { const i = mete(LP, _m.multiplyMatrices(m, w)); LP.celda.setXY(i, c._pat % 4, 15 - (c._pat >> 2)); } }
    } else { const g = simple(t); mete(lote(t + "|P", g.pintura, pinturaL, { sombra: 1, color: 1 }), m, _c); mete(lote(t + "|O", g.oscuro, M.oscuro, { sombra: 1 }), m); }
    if (andando || c.alarmaT > 0) { const g = cerca ? Q.todo : simple(t), L = cerca ? "" : "L", par = c.alarmaT > 0 && (performance.now() / 350 | 0) % 2, fr = c.frenando || (c.npc && (c.cur || 0) < 0.6) ? 1.5 : 0; // luces
      const r = par ? 1.5 : Math.max(fr, ENC * 0.5), f = par || (c.destelloT > 0 && (performance.now() / 140 | 0) % 2 === 0) ? 3 : ENC * 1.6;
      if (r > 0.02) mete(lote(t + "|lr" + L, g.piloto, luzPil[TX.tipoPiloto(t)], { luz: 1, color: 1 }), m, _c.setRGB(r, r, r)); if (f > 0.02) mete(lote(t + "|lf" + L, g.faro, luzFaro, { luz: 1, color: 1 }), m, _c.setRGB(f, f, f)); }
  }
  function fin() { for (const k in lotes) { const L = lotes[k]; if (!L.im) continue; L.im.count = L.n; L.im.visible = L.n > 0; if (!L.n) continue; L.im.instanceMatrix.needsUpdate = true; if (L.o.color) L.im.instanceColor.needsUpdate = true; if (L.celda) L.celda.needsUpdate = true; } }

  // ---------------------------------------------------------------- malla propia
  const FRAC = {}; // calcos y piezas por tipo/servicio
  const textoTex = {};
  const texto = (txt, w, h, fg) => { const k = txt + w + h + fg; if (textoTex[k]) return textoTex[k]; const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round((512 * h) / w); const g = cv.getContext("2d"); g.fillStyle = fg; g.font = `bold ${(cv.height * 0.8) | 0}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, cv.height / 2, 500);
    const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (textoTex[k] = P({ map: t, transparent: true, roughness: 0.4, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -3 })); };
  const franjaTex = {}; // calco con un patrón pintado a mano (canvas 64x32) que se repite a lo largo de la carrocería
  const franja = (pintar, rep, id = "") => { const k = "f" + id; if (franjaTex[k]) return franjaTex[k]; const cv = document.createElement("canvas"); cv.width = 64; cv.height = 32; pintar(cv.getContext("2d"));
    const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = rep; return (franjaTex[k] = P({ map: t, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })); };
  function malla(c) {
    const Q = modelo(c.tipo), E = Q.E, q = Q.q, W = E.W, hw = W / 2, md = c.mod || {}, m = new THREE.Group(), chasis = new THREE.Group(); m.add(chasis);
    if (!c.patente) c.patente = D.patente();
    const paint = new THREE.MeshPhysicalMaterial({ color: c.col, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04, vertexColors: true });
    if (md.mate || md.acab === 2) { paint.metalness = 0.1; paint.roughness = 0.75; paint.clearcoat = 0; } else if (md.acab === 1) { paint.metalness = 0.92; paint.roughness = 0.22; } // mate · metálico
    else if (md.acab === 3) { paint.metalness = 0.4; paint.roughness = 0.18; paint.iridescence = 0.85; paint.iridescenceIOR = 1.6; paint.sheen = 0.4; paint.sheenColor.set("#ffffff"); } // perlado
    const tailMat = pilotoMat(c.tipo, true), faroM = md.led ? M.faroLed : M.faro, vid = md.polar ? D.polarNivel(md.polar === true ? 3 : md.polar) : M.vidrio;
    const MAT = { pintura: paint, oscuro: M.oscuro, cromo: M.cromo, vidrio: vid, parrilla: M.parrilla, toma: M.toma, faro: faroM, piloto: tailMat }, detalles = [], luces = [];
    const u = (m.userData = { nuevo: true, Q, paint, tailMat, chasis, ruedas: [], rot: 0, pitch: 0, roll: 0, pv: 0, pa: c.a, detalles, luces, lod: 0, lucesOn: true, rr: Q.rr, balizas: null, neon: null, fuegoN: null, luzF: null, modV: c.modV || 0, f: 0, lx: NaN, ly: NaN, la: NaN, nG: 0, piezas: {}, vid });
    const armar = (pk0, padre, reg) => { const pk = { ...pk0 }; if (pk.oscuro2) { pk.oscuro = pk.oscuro2; delete pk.oscuro2; } for (const k in pk) { const me = new THREE.Mesh(pk[k], MAT[k]); me.castShadow = k === "pintura" || k === "oscuro"; me.receiveShadow = true; if (k === "vidrio") me.renderOrder = 1; padre.add(me); reg[k] = me; } };
    const todo = new THREE.Group(); chasis.add(todo); armar(Q.todo, todo, u.piezas); u.todo = todo; u.focoMe = u.piezas.faro; u.focoMat = faroM;
    u.conductor = new THREE.Mesh(Q.conductor, M.oscuro); chasis.add(u.conductor); detalles.push(u.conductor, u.piezas.cromo, u.piezas.parrilla, u.piezas.toma);
    { const v = new THREE.Mesh(Q.volG || (Q.volG = unir([[q.volante, TINTE.interior]])), M.oscuro), e = new THREE.Vector3(Math.cos(-0.42), Math.sin(-0.42), 0); v.position.set(...q.volantePos); chasis.add(v); detalles.push(v); u.volante = v; u.ejeV = e; }
    u.interior = () => { if (u.forro) return; u.forro = []; const f = (g, pa) => { const x = new THREE.Mesh(g, M.forro); pa.add(x); u.forro.push(x); }; f(u.piezas.pintura.geometry, todo); // lado de adentro de la lata: techo, pilares y puertas
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 192; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.112).rotateY(-Math.PI / 2).rotateZ(-0.25), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); p.position.set(q.tablero[0] - 0.055, q.tablero[1] + 0.005, q.tablero[2]); chasis.add(p); u.reloj = { cv, t, p, n: 0 }; };
    u.abrir = () => { if (u.puertaG) return; const p = Q.partes(), b = new THREE.Group(), h = new THREE.Group(), r = {}, r2 = {}; armar(p.base, b, r); h.position.set(q.bisagra[0], 0, q.bisagra[1]); const in2 = new THREE.Group(); in2.position.set(-q.bisagra[0], 0, -q.bisagra[1]); h.add(in2); armar(p.puerta, in2, r2); chasis.add(b, h); u.baseG = b; u.puertaG = h; u.piezasB = r; u.piezasP = r2; u.nGB = 0; };
    // calcos que siguen la curva del costado / el techo
    const calco = (w, h, x, y, mat, alza = 0.006) => { const nx = Math.max(2, Math.ceil(w / 0.14)), ny = Math.max(2, Math.ceil(h / 0.07)); for (const sd of [1, -1]) { const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position; if (sd < 0) g.rotateY(Math.PI);
      for (let i = 0; i < p.count; i++) { const X = x + p.getX(i), Y = y + p.getY(i); let a = 0, b = 1; for (let k = 0; k < 12; k++) { const t = (a + b) / 2; if (q.flanco(X, t)[1] < Y) a = t; else b = t; } const f = q.flanco(X, (a + b) / 2); p.setXYZ(i, X, Y, sd * (f[2] + alza)); } g.computeVertexNormals(); const me = new THREE.Mesh(g, mat); chasis.add(me); detalles.push(me); } };
    const encima = (x0, x1, z0, z1, mat, alza = 0.008, k = 14) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, k, 4).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + (x0 + x1) / 2, Z = p.getZ(i) + (z0 + z1) / 2; p.setXYZ(i, X, Q.alto(X, Z) + alza, Z); } g.computeVertexNormals(); const me = new THREE.Mesh(g, mat); chasis.add(me); detalles.push(me); return me; };
    const caja = (sx, sy, sz, mat, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); me.position.set(x, y, z); me.castShadow = true; chasis.add(me); detalles.push(me); return me; };
    // patentes
    { const pm = new THREE.MeshStandardMaterial({ map: D.plateTex(c.patente, !!c.colectivo), roughness: 0.5 }); for (const w of frenteDe(Q)) { const me = new THREE.Mesh(patGeo, pm); me.applyMatrix4(w); chasis.add(me); detalles.push(me); } }
    const baliza = (a, b, yy = E.yr) => { const an = W * 0.62, xc = (E.cab[1] + E.cab[3]) / 2 + 0.25, mA = new THREE.MeshStandardMaterial({ color: a, emissive: a, emissiveIntensity: 0.4, roughness: 0.3 }), mB = new THREE.MeshStandardMaterial({ color: b, emissive: b, emissiveIntensity: 0.4, roughness: 0.3 });
      caja(0.3, 0.04, an + 0.04, D.rugosoMat, xc, yy + 0.06, 0); for (const s of [1, -1]) caja(0.08, 0.06, 0.05, D.rugosoMat, xc, yy + 0.02, s * (an / 2 - 0.1)); const dom = caja(0.27, 0.1, an, D.micaMat, xc, yy + 0.13, 0); dom.castShadow = false; caja(0.18, 0.06, an * 0.12, D.reflMat, xc, yy + 0.12, 0);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) caja(0.2, 0.062, an * 0.12, s > 0 ? mA : mB, xc, yy + 0.12, s * (an * 0.12 + i * an * 0.135)); for (const s of [1, -1]) { const p = q.luzF; caja(0.02, 0.04, 0.12, s > 0 ? mA : mB, E.xf + 0.005, q.placaF[0][1] + 0.16, s * 0.26); } u.balizas = [mA, mB]; };
    // ------------------------------------------------ servicios (fichas de data/diseno_vehiculos.md)
    const pu = [E.pta[0], E.pta[1], E.pta2 ?? E.pta[1]], xm = (pu[0] + pu[2]) / 2, ancho = pu[0] - pu[2], blanco = P({ color: "#f4f4f2", roughness: 0.35, clearcoat: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }), yC = (E.sill + q.sh(xm)) / 2, azul = P({ color: "#1d4fb8", roughness: 0.35, clearcoat: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    if (c.serv === "carab") { paint.color.set("#0f7a33"); calco(ancho - 0.05, q.sh(xm) - E.sill - 0.2, xm, yC + 0.02, blanco, 0.004); calco(1.4, 0.15, xm, yC + 0.16, texto("CARABINEROS", 1.4, 0.15, "#0c6a2b"), 0.008); calco(0.8, 0.16, xm, yC - 0.06, texto("RP " + (1000 + ((c.patente.charCodeAt(0) * 37) % 9000)), 0.8, 0.16, "#0c6a2b"), 0.008); encima(E.cab[3] + 0.05, E.cab[1] - 0.05, -hw * 0.55, hw * 0.55, blanco); baliza("#20ff50", "#20ff50"); }
    if (c.serv === "pdi") { paint.color.set("#f1f2f3"); calco(E.xf - E.xb - 1.3, 0.13, 0, yC + 0.1, azul, 0.005); calco(0.9, 0.26, xm, yC - 0.1, texto("PDI", 0.9, 0.26, "#1d4fb8"), 0.008); baliza("#2a5aff", "#2a5aff"); }
    if (c.serv === "segciu") { paint.color.set("#f1f2f2"); calco(E.xf - E.xb - 1.4, 0.09, 0, yC - 0.1, azul, 0.005); calco(1.6, 0.16, xm, yC + 0.12, texto("SEGURIDAD CIUDADANA", 1.6, 0.16, "#1f4fb0"), 0.008); baliza("#ff8a00", "#ffb000"); }
    if (c.serv === "taxi") encima(E.cab[3] + 0.02, E.cab[1] - 0.02, -hw * 0.58, hw * 0.58, P({ color: "#f0b21a", roughness: 0.35, clearcoat: 1 }));
    if (c.colectivo) caja(0.34, 0.17, 0.8, D.letrero(c.colectivo), (E.cab[1] + E.cab[3]) / 2 + 0.2, E.yr + 0.09, 0);
    if (c.colectivo) { // cartón con la tarifa pegado al parabrisas por dentro, se lee desde afuera (detalle real de Punta Arenas)
      const mt = texto("$900 AHORA", 0.32, 0.12, "#101010"); mt.side = THREE.DoubleSide;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), mt); sign.position.set(E.cab[0] - 0.22, q.sh(E.cab[0]) + 0.06, hw * 0.22); sign.rotation.set(-0.25, Math.PI / 2, 0); chasis.add(sign); detalles.push(sign);
    }
    if (c.serv === "micro") { // techo claro, letrero LED ámbar arriba del parabrisas (fichas: techo y faja claros, letrero de línea)
      encima(E.cab[0] - 0.1, E.cab[1] + 0.25, -hw * 0.9, hw * 0.9, blanco, 0.01);
      calco(1.1, 0.26, (E.cab[0] + E.cab[2]) / 2, 0.7, texto("RED", 1.1, 0.26, "#ffffff"), 0.01);
      caja(0.04, 0.3, W * 0.5, new THREE.MeshStandardMaterial({ color: "#221a08", emissive: "#ffae00", emissiveIntensity: 1.4 }), E.cab[0] + 0.05, E.yr - 0.12, 0);
    }
    if (c.serv === "interurbano") { // foto: bus morado con banda clara, nombre de la empresa, letrero LED. `calco()` solo sigue
      // la carrocería hasta la línea de hombro (donde arranca la ventana), así que la franja y el nombre van en la banda baja,
      // que es justo donde suele ir en un bus de verdad (no arriba, pegado al techo: ahí `calco()` no tiene dónde apoyarse).
      paint.color.set("#6a1f8a");
      calco(E.xf - E.xb - 1.0, 0.14, 0, 0.95, P({ color: "#e9d6f2", roughness: 0.4 }), 0.008);
      calco(2.2, 0.26, E.xb + 2.3, 0.68, texto("Buses Hernández", 2.2, 0.26, "#ffffff"), 0.009);
      calco(1.1, 0.16, E.xf - 1.3, 0.68, texto("★★★★★", 1.1, 0.16, "#ffffff"), 0.009);
      caja(0.04, 0.26, W * 0.5, new THREE.MeshStandardMaterial({ color: "#221a08", emissive: "#ffae00", emissiveIntensity: 1.4 }), E.cab[0] + 0.05, E.yr - 0.12, 0);
    }
    if (c.serv === "samu") { // foto: Sprinter amarillo limón, paneles blancos, damero azul/amarillo abajo, SAMU, baliza (misma
      // razón que arriba: todo esto va en la banda baja, no a la altura del techo).
      paint.color.set("#d4e21a");
      for (const dx of [-0.9, 0.3]) calco(0.75, 0.55, dx, 0.68, blanco, 0.006);
      calco(E.xf - E.xb - 0.6, 0.2, 0, E.sill + 0.14, franja((g) => { g.fillStyle = "#f2e600"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#1f4fb5"; for (let i = 0; i < 4; i++) { g.fillRect(i * 16, 0, 8, 16); g.fillRect(i * 16 + 8, 16, 8, 16); } }, 9, "samu"), 0.006);
      calco(0.85, 0.28, E.xb + 1.1, 0.95, texto("SAMU", 0.85, 0.28, "#1f4fb5"), 0.009);
      calco(0.6, 0.24, E.xb + 0.3, 0.95, texto("131", 0.6, 0.24, "#1f4fb5"), 0.009);
      baliza("#2050ff", "#ff2020");
    }
    // ------------------------------------------------ tuning (tuning.js)
    const mat2 = md.col2 ? new THREE.MeshPhysicalMaterial({ color: md.col2, metalness: paint.metalness, roughness: paint.roughness, clearcoat: paint.clearcoat }) : null, m2 = mat2 || D.plasticMat, cofre = E.cab[2] - E.xb > 0.4;
    if (md.aleron) { const al = md.aleron === 2 ? 0.36 : 0.18, xa = cofre ? E.xb + 0.28 : E.cab[3] - 0.02, ya = Q.alto(xa, hw * 0.5) - 0.01; for (const s of [1, -1]) caja(0.09, al, 0.03, D.plasticMat, xa, ya + al / 2, s * hw * 0.62); caja(0.3, 0.035, W * (cofre ? 0.9 : 0.72), md.aleron === 2 ? mat2 || paint : D.plasticMat, xa - 0.03, ya + al + 0.01, 0).rotation.z = 0.1; }
    if (md.franja) { const fm = P({ color: md.franja, roughness: 0.35, clearcoat: 0.8 }); for (const s of [1, -1]) { encima(E.cab[0] + 0.12, E.xf - 0.3, Math.min(s * 0.1, s * 0.3), Math.max(s * 0.1, s * 0.3), fm); encima(E.cab[3], E.cab[1], Math.min(s * 0.1, s * 0.3), Math.max(s * 0.1, s * 0.3), fm); if (cofre) encima(E.xb + 0.2, E.cab[2] - 0.12, Math.min(s * 0.1, s * 0.3), Math.max(s * 0.1, s * 0.3), fm); } calco((E.wx - E.rr) * 2 - 0.25, 0.06, 0, E.sill + 0.16, fm); }
    if (md.paraD === 1) { caja(0.3, 0.035, W * 0.86, m2, E.xf - 0.2, E.sill - 0.02, 0); for (let k = -2; k <= 2; k++) caja(0.24, 0.09, 0.018, D.plasticMat, E.xb + 0.2, E.sill + 0.02, k * 0.2); }
    if (md.paraD === 2) { const tubo = new THREE.MeshStandardMaterial({ color: "#1a1a1a", metalness: 0.6, roughness: 0.4 }); for (const y of [0.42, 0.7]) caja(0.06, 0.06, W * (y > 0.5 ? 0.62 : 0.78), tubo, E.xf + 0.12, y, 0); for (const s of [1, -1]) caja(0.06, 0.4, 0.06, tubo, E.xf + 0.12, 0.54, s * hw * 0.55); }
    if (md.faldon) for (const s of [1, -1]) caja((E.wx - E.rr) * 2 - 0.16, 0.08, 0.07, m2, 0, E.sill + 0.01, s * (hw - 0.02));
    if (md.capo === 1) { const x = (E.cab[0] + E.xf) / 2 + 0.05; caja(0.5, 0.07, 0.46, m2, x, Q.alto(x, 0) + 0.02, 0).rotation.z = -0.06; caja(0.02, 0.045, 0.4, D.rejillaMat, x + 0.25, Q.alto(x + 0.25, 0) + 0.035, 0); } if (md.capo === 2) encima(E.cab[0] + 0.12, E.xf - 0.34, -hw * 0.74, hw * 0.74, D.carbonoMat(), 0.006);
    if (md.espejo) { const x = E.cab[0] - (E.caja || E.furgon ? 0.34 : 0.4); for (const s of [1, -1]) caja(0.155, 0.14, 0.205, md.espejo === 2 ? D.carbonoMat() : m2, x + 0.004, q.sh(x) + 0.1, s * (hw + 0.1)); }
    if (md.blindaje) { const ac = new THREE.MeshStandardMaterial({ color: "#3a3d40", metalness: 0.8, roughness: 0.45 }); caja(0.08, 0.36, W * 0.8, ac, E.xf + 0.1, 0.5, 0); for (const s of [1, -1]) { caja(0.08, 0.6, 0.08, ac, E.xf + 0.12, 0.55, s * hw * 0.6); if (md.blindaje >= 2) caja((E.wx - E.rr) * 2 - 0.2, 0.3, 0.04, ac, 0, 0.5, s * (hw + 0.03)); if (md.blindaje >= 3) for (let x = E.cab[3]; x < E.cab[1]; x += 0.2) caja(0.02, 0.42, 0.02, ac, x, q.sh(x) + 0.2, s * hw * 0.86); } }
    if (md.nitro) { u.fuegoN = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 10, 1, true).rotateZ(Math.PI / 2).translate(-0.4, 0, 0), new THREE.MeshBasicMaterial({ color: "#5ab4ff", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); u.fuegoN.position.set(E.xb + 0.06, E.sill + 0.05, hw * 0.55); u.fuegoN.visible = false; chasis.add(u.fuegoN); }
    if (md.neon) { const l = E.xf - E.xb; u.neon = new THREE.Mesh(D.neonGeo, new THREE.MeshBasicMaterial({ map: D.neonTex(), color: md.neon, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 })); u.neon.scale.set(l + 1.4, 1, W + 1.6); u.neon.position.set(0, 0.06, 0); const n2 = new THREE.Mesh(D.neonGeo, u.neon.material); n2.scale.set(l + 0.2, 1, W + 0.3); n2.position.set(0, 0.065, 0); m.add(u.neon, n2); }
    chasis.position.y = md.bajado ? -0.07 : md.susp === 2 ? 0.07 : 0;
    // ------------------------------------------------ ruedas
    const ks = Q.rr / 0.34, rimG = D.acero(c) && !md.llanta ? D.rimGeos.acero : D.rimGeos.aleacion, rimM = md.colLlanta ? D.colLlantaMat(md.colLlanta) : md.llanta ? D.rimTuning[md.llanta] || D.rimMat : D.rimMat;
    for (const [x, sd] of [[Q.wx, 1], [Q.wx, -1], [-Q.wx, 1], [-Q.wx, -1]]) { const piv = new THREE.Group(), spin = new THREE.Group(), hol = new THREE.Group(); piv.position.set(x, Q.rr, sd * (hw - 0.125)); m.add(piv); piv.add(spin); hol.scale.setScalar(ks); if (sd < 0) hol.rotation.y = Math.PI; spin.add(hol);
      const t = new THREE.Mesh(D.tireGeo, D.tireMat), ri = new THREE.Mesh(rimG, rimM); t.castShadow = true; if (md.llanta || md.aro) { const e = 1.18 + 0.1 * (md.aro || 0); ri.scale.set(e, e, 1); } hol.add(t, ri); detalles.push(ri); u.ruedas.push({ piv, spin, front: x > 0 }); }
    const fm = D.faroMat(); if (fm) { u.luzF = new THREE.Mesh(D.luzFGeo, fm); u.luzF.position.set(E.xf + 5.5, 0.16, 0); u.luzF.visible = false; m.add(u.luzF); }
    scene.add(m); return m;
  }

  // ---------------------------------------------------------------- abolladuras
  const azar = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function hundir(me, gs, k) { // aplica los golpes nuevos a una pieza (copia la geometría la primera vez)
    if (!me) return; if (!me.userData.copia) { me.geometry = me.geometry.clone(); me.geometry.userData = {}; me.userData.copia = true; }
    const g = me.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, P0 = p.array, pinta = k === "pintura"; let toca = false; const marc = new Uint8Array(p.count / 3);
    for (const G of gs) { const R = 0.42 + G.f * 0.5, prof = 0.05 + G.f * 0.34;
      for (let i = 0; i < p.count; i++) { const o = i * 3, dx = P0[o] - G.x, dy = (P0[o + 1] - G.y) * 0.75, dz = P0[o + 2] - G.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > R) continue;
        const q = Math.round(P0[o] * 12) , r = azar(q, Math.round(P0[o + 1] * 12), Math.round(P0[o + 2] * 12)), w = (1 - d / R) ** 1.3, a = prof * w * (0.65 + r * 0.6); P0[o] -= G.nx * a + (r - 0.5) * 0.05 * w * G.f; P0[o + 2] -= G.nz * a + (r - 0.5) * 0.04 * w * G.f; P0[o + 1] -= (r - 0.35) * 0.07 * w * G.f; marc[(i / 3) | 0] = 1; toca = true;
        if (pinta && c && w > 0.5 && azar(q * 3, P0[o + 1] * 40 | 0, 7) < 0.25 + G.f * 0.35) { c.array[o] *= 0.5; c.array[o + 1] *= 0.5; c.array[o + 2] *= 0.52; } } }
    if (!toca) return; const N = n.array; // normales: mezcla con la cara plana para que se vea la lata arrugada
    for (let t = 0; t < marc.length; t++) { if (!marc[t]) continue; const a = t * 9, ux = P0[a + 3] - P0[a], uy = P0[a + 4] - P0[a + 1], uz = P0[a + 5] - P0[a + 2], vx = P0[a + 6] - P0[a], vy = P0[a + 7] - P0[a + 1], vz = P0[a + 8] - P0[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k2 = 0; k2 < 9; k2 += 3) { const b = a + k2, X = N[b] * 0.35 + nx * 0.65, Y = N[b + 1] * 0.35 + ny * 0.65, Z = N[b + 2] * 0.35 + nz * 0.65, L = Math.hypot(X, Y, Z) || 1; N[b] = X / L; N[b + 1] = Y / L; N[b + 2] = Z / L; } }
    p.needsUpdate = n.needsUpdate = true; if (c) c.needsUpdate = true;
  }
  const cristal = (c) => { const R = c.golpes || []; return { frente: R.some((g) => g.x > 1.2 && g.f > 0.35), atras: R.some((g) => g.x < -1.2 && g.f > 0.35) }; };

  // ---------------------------------------------------------------- estado por cuadro de una malla propia
  function actualizar(c, m, vista2) {
    const u = m.userData, G = c.golpes || [], solo = vista2 && c === player.car;
    if (u.nG < G.length) { const nv = G.slice(u.nG); for (const k in u.piezas) hundir(u.piezas[k], nv, k); u.nG = G.length; if (cristal(c).frente) { u.focoMat = M.faroRoto; u.focoMe.material = M.faroRoto; } if (cristal(c).atras) { u.tailMat.emissive.set("#300808"); } } else if (u.nG > G.length) { c.modV = (c.modV || 0) + 1; return; } // reparado: se rearma
    if (u.volante) u.volante.quaternion.setFromAxisAngle(u.ejeV, (c.steerVis || 0) * 2.6);
    if (solo) u.interior(); if (u.forro) { for (const f of u.forro) f.visible = solo; u.reloj.p.visible = solo; if (solo && u.forro[0].geometry !== u.piezas.pintura.geometry) u.forro[0].geometry = u.piezas.pintura.geometry; if (solo && ++u.reloj.n % 4 === 0) reloj(c, u.reloj); }
    const ab = c.puerta || 0; if (ab > 0.001) { u.abrir(); if (u.nGB < G.length) { const nv = G.slice(u.nGB); for (const k in u.piezasB) hundir(u.piezasB[k], nv, k); for (const k in u.piezasP) hundir(u.piezasP[k], nv, k); u.nGB = G.length; } u.puertaG.rotation.y = -ab * 1.15; if (c.vidrioRoto) u.piezasP.vidrio.visible = false; }
    if (u.puertaG) { u.todo.visible = ab <= 0.001 && !c.vidrioRoto; u.baseG.visible = u.puertaG.visible = !u.todo.visible; } else if (c.vidrioRoto) { u.abrir(); u.piezasP.vidrio.visible = false; u.todo.visible = false; }
    u.conductor.visible = !solo && u.lod === 0 && !c.dead && (c.npc || c.conChofer || c === player.car); const vg = solo ? M.claro : c.dead ? M.oscuro : u.vid; for (const r of [u.piezas, u.piezasB, u.piezasP]) if (r && r.vidrio && r.vidrio.material !== vg) r.vidrio.material = vg;
    const enc = ENC > 0.05 && !c.parked && !c.dead; if (u.focoMat !== M.faroRoto && u.focoMat !== M.faroLed) { const f = enc ? M.faroEnc : M.faro; if (u.focoMat !== f) { u.focoMat = f; u.focoMe.material = f; } }
    if (c.alarmaT > 0 && !c.frenando) { const on = (performance.now() / 350 | 0) % 2; u.alT = 1; u.tailMat.emissive.set(on ? "#ffffff" : "#000000"); if (u.focoMat !== M.faroRoto) u.focoMe.material = on ? M.faroLed : M.faro; } else if (u.alT) { u.alT = 0; u.tailMat.emissive.set("#ffffff"); u.focoMe.material = u.focoMat; }
    if (u.piezasB && u.piezasB.faro) u.piezasB.faro.material = u.focoMat;
  }
  function reloj(c, R) { // velocímetro y tacómetro con agujas
    const g = R.cv.getContext("2d"), v = Math.hypot(c.vx, c.vy) * 3.6, rp = (c.rpm || 0) / 1000, mx = Math.ceil((c.rpmMax || 6500) / 1000), luz = "#dfe9f2"; g.fillStyle = "#08090b"; g.fillRect(0, 0, 512, 192);
    const esfera = (x, max, paso, val, rojo) => { const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2; g.lineWidth = 3; g.font = "bold 17px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; for (let k = 0; k <= max + 1e-6; k += paso) { const a = A0 + (A1 - A0) * (k / max), ca = Math.cos(a), sa = Math.sin(a); g.strokeStyle = rojo && k >= rojo ? "#ff4030" : luz; g.beginPath(); g.moveTo(x + ca * 84, 100 + sa * 84); g.lineTo(x + ca * 72, 100 + sa * 72); g.stroke(); g.fillStyle = g.strokeStyle; g.fillText(String(Math.round(k)), x + ca * 56, 100 + sa * 56); }
      const a = A0 + (A1 - A0) * Math.min(1.02, val / max); g.strokeStyle = "#ff5a2a"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 100); g.lineTo(x + Math.cos(a) * 74, 100 + Math.sin(a) * 74); g.stroke(); g.fillStyle = "#2a2c30"; g.beginPath(); g.arc(x, 100, 13, 0, 7); g.fill(); };
    esfera(120, mx, 1, rp, mx - 1); esfera(392, 200, 20, v); g.fillStyle = luz; g.font = "bold 40px Arial"; g.fillText(c.reversa ? "R" : c.parked ? "P" : "D" + (c.marchaN || 1), 256, 70); g.font = "bold 26px Arial"; g.fillText(Math.round(v) + " km/h", 256, 122); g.fillStyle = c.hp < 45 ? "#ffb020" : "#26282b"; g.fillText("⚠", 256, 162); R.t.needsUpdate = true; }
  const ojo = (c) => { const Q = AUTOS[c.tipo] && modelo(c.tipo); if (!Q) return null; if (Q.ojo) return Q.ojo; const E = Q.E, xa = E.pil[0][0] + (E.pil[0][0] < -0.3 ? 0.3 : 0); return (Q.ojo = [xa - 0.02, Math.min(E.yr - 0.2, Q.q.sh(E.cab[0]) + 0.3), -hwDe(E) * 0.42]); };
  return { AUTOS, modelo, malla, instanciable, inicio, poner, fin, actualizar, ojo, lotes, pose };
}
