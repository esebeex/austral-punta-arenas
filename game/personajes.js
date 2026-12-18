// Personas con cuerpo y animaciones reales de Quaternius (CC0): Universal Base Characters (cuerpo base hombre/mujer) +
// Universal Animation Library (caminar, trotar, correr, golpe, sentarse, conversar...). El cuerpo viene sin ropa: la ropa
// se "pinta" en el shader según la zona del cuerpo en su pose de referencia (zapatos, pantalón, parka con mangas, bufanda,
// pelo/gorro) y se infla un poco hacia afuera para que parezca tela. Expone la misma interfaz que makeHuman de vista3d.js
// (userData.walk / reset / saludo / golpe / antebrazo) más userData.estado(nombre) y una actualización por frame.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

let T = null, listo = false, cuerpos = {}, clips = {};
const vivos = new Set();
export const personasListas = () => listo;

export function cargarPersonas(THREE) {
  T = THREE; const L = new GLTFLoader(), base = "modelos/q/";
  const carga = (u) => new Promise((ok, mal) => L.load(base + u, ok, undefined, mal));
  return Promise.all([carga("Superhero_Male_FullBody.gltf"), carga("Superhero_Female_FullBody.gltf"), carga("animaciones.glb")]).then(([h, m, a]) => {
    cuerpos = { h: h.scene, m: m.scene };
    for (const c of a.animations) clips[c.name] = c;
    // geometrías y materiales del modelo base son compartidos por todos los clones: que liberar() de vista3d no los borre
    for (const k in cuerpos) cuerpos[k].traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; o.geometry.userData.comp = true; for (const mt of [].concat(o.material)) { mt.userData.comp = true; if (mt.map) mt.map.userData.comp = true; } } });
    for (const k in cuerpos) cuerpos[k].traverse(o => { if (o.isMesh && o.geometry.attributes.position.count > 3000) o.geometry.userData.lejos = cuerpoLiviano(o.geometry); });
    listo = true; return true;
  });
}

// Cuerpo liviano para verlo de lejos: los MISMOS vértices (piel, huesos y ropa no cambian) con un índice reducido:
// los vértices que caen en una misma celda (2,5 cm en la cabeza, 5 cm en el resto) se juntan en uno y se botan los triángulos nulos.
function cuerpoLiviano(g) {
  const p = g.attributes.position, idx = g.index.array, rep = new Map(), a = new Uint32Array(p.count), out = [];
  g.computeBoundingBox(); const cab = g.boundingBox.max.y - 0.3;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = y > cab ? 0.025 : 0.05, k = `${Math.round(x / c)},${Math.round(y / c)},${Math.round(z / c)},${c}`; if (!rep.has(k)) rep.set(k, i); a[i] = rep.get(k); }
  for (let i = 0; i < idx.length; i += 3) { const u = a[idx[i]], v = a[idx[i + 1]], w = a[idx[i + 2]]; if (u !== v && v !== w && u !== w) out.push(u, v, w); }
  const l = new T.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(out); l.boundingBox = g.boundingBox.clone(); l.userData.comp = true; return l;
}

// --- material con la ropa pintada por zonas (coordenadas de la pose de referencia, en metros; alto H)
function materialRopa(o, H) {
  const C = (h, d) => new T.Color(h || d);
  // estampados para variar: parka lisa / acolchada (la típica de Punta Arenas) / cuadrillé / polar; pantalón liso / jeans / buzo
  const r = Math.random();
  const patPar = o.chaleco ? 4 : o.patron ?? (o.raya ? 0 : r < 0.42 ? 1 : r < 0.56 ? 2 : r < 0.66 ? 3 : 0);
  const jeans = !o.raya && !o.chaleco && Math.random() < 0.5;
  const pan = jeans ? ["#2d3e5c", "#3b4f73", "#25324a", "#4a5f86"][Math.random() * 4 | 0] : o.pants;
  const u = { cZap: { value: C(o.zapas, "#1b1b1b") }, cPan: { value: C(pan, "#2b3442") }, cPar: { value: C(o.jacket, "#2c4a7a") }, cPiel: { value: C(o.skin, "#d6a07c") },
    cPelo: { value: C(o.beanie || o.hair, "#2a1d14") }, cBuf: { value: C(o.scarf || o.jacket, "#2c4a7a") }, cRaya: { value: C(o.raya, "#ffffff") },
    cPat: { value: C(o.chaleco || ["#f2f2f2", "#111111", "#c8a23a", "#7a1c1c"][Math.random() * 4 | 0]) },
    fH: { value: H }, fCoat: { value: o.coat ? 1 : 0 }, fBuf: { value: o.scarf ? 1 : 0 }, fGorro: { value: o.beanie ? 1 : 0 }, fLargo: { value: o.largo ? 1 : 0 },
    fRaya: { value: o.raya ? 1 : 0 }, fMasc: { value: o.mascara ? 1 : 0 }, fPatPar: { value: patPar }, fJeans: { value: jeans ? 1 : 0 }, fHolgura: { value: o.flaite ? 0.9 : 1.0 }, fNylon: { value: o.nylon || 0 }, fCuero: { value: o.cuero || 0 } };
  const m = new T.MeshStandardMaterial({ roughness: 0.88, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    const fn = `
      uniform float fH, fCoat, fBuf, fGorro, fLargo, fRaya, fMasc, fPatPar, fJeans, fHolgura, fNylon, fCuero;
      float zonaDe(vec3 p) {
        float h = p.y / fH, ax = abs(p.x) / fH, z = 0.0; // 0 piel, 1 zapato, 2 pantalón, 3 parka, 4 pelo/gorro, 5 bufanda, 6 franja
        if (h < 0.065) z = 1.0;
        else if (h < 0.535) z = (fCoat > 0.5 && h > 0.40) ? 3.0 : 2.0;
        else if (ax < 0.385 && (h < 0.835 || (ax > 0.12 && h < 0.87) || (h < 0.85 && ax < 0.075 && p.z < 0.03))) z = 3.0; // hombros y parte de arriba de los brazos también
        if (fBuf > 0.5 && h > 0.79 && h < 0.85 && ax < 0.075) z = 5.0;
        if (h > (p.z > 0.02 ? 0.962 : 0.935) || (h > 0.875 && p.z < -0.03) || (fLargo > 0.5 && h > 0.80 && p.z < -0.02 && ax < 0.07)) z = 4.0;
        if (fMasc > 0.5 && h > 0.845 && h < 0.915 && p.z > 0.02) z = 5.0;
        if (fRaya > 0.5 && z == 2.0 && abs(abs(p.x) - 0.115 * fH / 1.81) < 0.012 && p.z < -0.02) z = 6.0;
        if (fRaya > 0.5 && z == 3.0 && ax > 0.13 && abs(p.y - 1.47 * fH / 1.81) < 0.012) z = 6.0;
        return z; }
      // ROPA HOLGADA: lleva cada punto de la tela al menos hasta una forma lisa (elipse del torso, cilindro de manga y
      // de pierna). Tapa la musculatura y que la piel se asome; devuelve también la normal lisa de la tela.
      vec3 holgar(vec3 p, float z, inout vec3 nrm) {
        float s = fH / 1.81, h = p.y / fH, ax = abs(p.x);
        if (z == 3.0 || z == 5.0 || (z == 2.0 && h > 0.47)) {
          if (ax < 0.20 * s || z == 2.0) { // torso / cadera: elipse
            float rx = (h > 0.74 ? 0.215 : h > 0.66 ? 0.195 : h > 0.58 ? 0.185 : 0.19) * s * fHolgura, rz = (h > 0.6 ? 0.152 : 0.138) * s * fHolgura;
            vec2 d = vec2(p.x, p.z + 0.02 * s); float q = length(d / vec2(rx, rz));
            if (q < 1.0 && q > 0.001) { p.xz = d / q - vec2(0.0, 0.02 * s); nrm = normalize(mix(nrm, normalize(vec3(p.x / (rx * rx), 0.0, (p.z + 0.02 * s) / (rz * rz))), 0.85)); }
          } else { // manga: cilindro a lo largo de X
            float t = clamp((ax - 0.2 * s) / (0.5 * s), 0.0, 1.0), r = mix(0.088, 0.064, t) * s * fHolgura;
            vec2 d = vec2(p.y - 1.435 * s, p.z + 0.07 * s); float q = length(d) / r;
            if (q < 1.0 && q > 0.001) { vec2 e = d / q; p.y = e.x + 1.435 * s; p.z = e.y - 0.07 * s; nrm = normalize(mix(nrm, vec3(0.0, d.x, d.y) / max(length(d), 1e-4), 0.85)); }
          }
        } else if (z == 2.0 || z == 6.0) { // pierna del pantalón: cilindro vertical
          float t = clamp((h - 0.07) / 0.40, 0.0, 1.0), r = mix(0.068, 0.1, t) * s * fHolgura, zc = mix(-0.085, -0.035, t) * s;
          vec2 c = vec2(sign(p.x) * 0.115 * s, zc), d = p.xz - c; float q = length(d) / r;
          if (q < 1.0 && q > 0.001) { p.xz = c + d / q; nrm = normalize(mix(nrm, vec3(d.x, 0.0, d.y) / max(length(d), 1e-4), 0.85)); }
        }
        return p; }`;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vBind; ${fn}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float zR = zonaDe(position); vec3 pRopa = position;
        if (zR >= 2.0) pRopa = holgar(position, zR, objectNormal);`)
      .replace("#include <begin_vertex>", `vec3 transformed = pRopa;
        { vBind = position; float inf = zR == 3.0 ? 0.012 : zR == 2.0 ? 0.006 : zR == 1.0 ? 0.012 : zR == 5.0 ? 0.02 : (zR == 4.0 && fGorro > 0.5) ? 0.018 : zR == 4.0 ? 0.006 : 0.0;
          transformed += objectNormal * inf; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 cZap, cPan, cPar, cPiel, cPelo, cBuf, cRaya, cPat; varying vec3 vBind; ${fn}
        float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { float z = zonaDe(vBind); vec3 col = z == 1.0 ? cZap : z == 2.0 ? cPan : z == 3.0 ? cPar : z == 4.0 ? cPelo : z == 5.0 ? cBuf : z == 6.0 ? cRaya : cPiel;
          if (z == 3.0) {
            if (fPatPar == 1.0) col *= 0.78 + 0.22 * smoothstep(0.0, 0.35, abs(sin(vBind.y * 34.0)));                 // acolchada: franjas infladas
            else if (fPatPar == 2.0) { float a = step(0.5, fract(vBind.y * 9.0)), b = step(0.5, fract(vBind.x * 9.0 + vBind.z * 9.0)); // cuadrillé
              col = mix(col, cPat, 0.28 * (a + b)); col *= 1.0 - 0.15 * a * b; }
            else if (fPatPar == 3.0) col *= 0.9 + 0.1 * ruido(floor(vBind.xy * 220.0));                                    // polar
            if (fPatPar == 4.0 && abs(vBind.x) < 0.2 * fH / 1.81 && vBind.y < 0.83 * fH) { // chaleco reflectante: torso flúor con 2 franjas y tirantes plateados
              col = cPat; float hh = vBind.y / fH; if (abs(hh - 0.64) < 0.012 || abs(hh - 0.70) < 0.012 || (abs(abs(vBind.x) - 0.085 * fH / 1.81) < 0.012 && hh > 0.70)) col = vec3(0.86, 0.88, 0.9); }
            if (abs(vBind.x) < 0.006 && vBind.z > 0.0) col *= 0.5;                                                          // cierre
          }
          if (z == 2.0 && fJeans > 0.5) { col *= 0.85 + 0.15 * ruido(floor(vBind.xy * 300.0 + vBind.z * 50.0));
            if (abs(abs(vBind.x) - 0.115 * fH / 1.81) < 0.004 && vBind.z > -0.02) col = mix(col, vec3(0.75, 0.55, 0.25), 0.6); } // costura
          if (z == 2.0 || z == 3.0) col *= 0.95 + 0.05 * sin(vBind.y * 90.0 + vBind.x * 40.0);
          diffuseColor.rgb = col; }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        { float z = zonaDe(vBind); // PBR por tela: nylon/ripstop brilla, cuero semimate, mezclilla y lana mate
          if (z == 3.0) roughnessFactor = mix(0.88, 0.38, fNylon); if (z == 1.0) roughnessFactor = mix(0.75, 0.42, fCuero); if (z == 2.0 && fJeans > 0.5) roughnessFactor = 0.95; if (z == 4.0) roughnessFactor = 0.97;
          if (fPatPar == 4.0 && z == 3.0 && diffuseColor.r > 0.8 && diffuseColor.b > 0.8) roughnessFactor = 0.25; }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (fPatPar == 4.0 && diffuseColor.r > 0.8 && diffuseColor.b > 0.8 && zonaDe(vBind) == 3.0) totalEmissiveRadiance += vec3(0.35); // cinta reflectante`);
  };
  m.customProgramCacheKey = () => "ropaQ2";
  return m;
}

const cejas = {};
const cejaMat = (c) => cejas[c || "#2a1d14"] || (cejas[c || "#2a1d14"] = Object.assign(new T.MeshStandardMaterial({ color: c || "#2a1d14", roughness: 0.9 }), { userData: { comp: true } }));
export function crearPersona(o) {
  const mujer = o.mujer ?? (o.largo && Math.random() < 0.85);
  const raiz = new T.Group(), cuerpo = SkeletonUtils.clone(cuerpos[mujer ? "m" : "h"]);
  let H = 1.8;
  cuerpo.traverse(m => { if (m.isSkinnedMesh && m.geometry.attributes.position.count > 3000) { m.geometry.computeBoundingBox(); H = m.geometry.boundingBox.max.y; } });
  const mat = materialRopa(o, H);
  cuerpo.traverse(m => { if (!m.isMesh) return; if (m.geometry.attributes.position.count > 3000) m.material = mat; else if (/Eyebrow/i.test(m.name) || (m.geometry.attributes.position.count > 600 && m.geometry.attributes.position.count < 700)) m.visible = false; }); // cejas: eran una tarjeta con transparencia (sin su textura se veían como una franja negra)
  const esc = (o.alto || 1) * (mujer ? 1.0 : 0.97); cuerpo.scale.set(esc * 0.93 * (o.ancho || 1) ** 0.3, esc, esc * 0.95); // menos "superhéroe": más angosto
  cuerpo.rotation.y = Math.PI / 2; // el modelo mira hacia +z; en el juego "adelante" es +x
  raiz.add(cuerpo);
  const mixer = new T.AnimationMixer(cuerpo), acc = {};
  const act = (n) => acc[n] || (clips[n] && (acc[n] = mixer.clipAction(clips[n])));
  const LOOPS = { idle: "Idle_Loop", walk: "Walk_Loop", jog: "Jog_Fwd_Loop", sprint: "Sprint_Loop", talk: "Idle_Talking_Loop", sit: "Sitting_Idle_Loop", drive: "Driving_Loop", push: "Push_Loop", aim: "Pistol_Aim_Neutral", dance: "Dance_Loop" };
  let actual = null, quiere = "idle", velAnim = 1, golpeando = 0, fase = Math.random() * 10, muriendo = false;
  const ir = (n, fade = 0.25) => { if (n === actual) return; const a = act(LOOPS[n]); if (!a) return; a.reset().play(); a.time = fase % a.getClip().duration; if (actual && act(LOOPS[actual])) act(LOOPS[actual]).crossFadeTo(a, fade, false); actual = n; };
  ir("idle", 0);
  let forzado = null;
  raiz.userData.walk = (ph, amt) => { quiere = amt <= 0.05 ? "idle" : amt < 1.25 ? "walk" : amt < 1.5 ? "jog" : "sprint"; velAnim = quiere === "walk" ? Math.max(0.6, Math.min(1.5, amt)) : 1; };
  raiz.userData.reset = () => { forzado = null; };
  raiz.userData.saludo = () => { forzado = "talk"; };
  raiz.userData.golpe = (t) => { if (t > 0.05 && golpeando <= 0) { const a = act(Math.random() < 0.5 ? "Punch_Jab" : "Punch_Cross"); if (a) { a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.weight = 1; a.fadeIn(0.05).play(); golpeando = a.getClip().duration * 0.9; setTimeout(() => a.fadeOut(0.15), golpeando * 1000); } } };
  // reacción a un golpe o balazo que no te boto: flinch rápido (Hit_Chest/Hit_Head), sin cortar lo que estaba haciendo
  raiz.userData.herido = () => { if (muriendo || golpeando > 0) return; const a = act(Math.random() < 0.5 ? "Hit_Chest" : "Hit_Head"); if (a) { a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.weight = 1; a.fadeIn(0.03).play(); golpeando = a.getClip().duration * 0.85; setTimeout(() => a.fadeOut(0.12), golpeando * 1000); } };
  // disparo de Carabineros (Pistol_Shoot), igual de golpe() pero para el arma
  raiz.userData.disparo = () => { if (muriendo || golpeando > 0) return; const a = act("Pistol_Shoot"); if (a) { a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; a.weight = 1; a.fadeIn(0.03).play(); golpeando = a.getClip().duration * 0.9; setTimeout(() => a.fadeOut(0.1), golpeando * 1000); } };
  raiz.userData.estado = (e) => { forzado = e === "sentado" ? "sit" : (e === "charla" || e === "llama" || e === "saluda") ? "talk" : e === "maneja" ? "drive" : e === "forcejeo" ? "push" : e === "apunta" ? "aim" : e === "baila" ? "dance" : forzado; };
  // caído/K.O.: anima la caída real (Death01) en vez de rotar el mesh a la fuerza; al pararse, vuelve a idle
  raiz.userData.caido = (on) => { if (on === muriendo) return; muriendo = on; const a = act("Death01"); if (!a) return;
    if (on) { for (const k in acc) if (acc[k] && acc[k] !== a && acc[k].isRunning()) acc[k].fadeOut(0.1);
      a.reset(); a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; a.fadeIn(0.12).play(); forzado = null; actual = null; }
    else { a.fadeOut(0.2); const idle = act(LOOPS.idle); if (idle) { idle.reset(); idle.fadeIn(0.3).play(); } actual = "idle"; forzado = null; } };
  let mano = null; cuerpo.traverse(b => { if (b.isBone && b.name === "hand_r") mano = b; });
  // nivel de detalle: a más de 14 m, cuerpo liviano y sin ojos; a más de 20 m, sin sombra propia
  const piezas = []; cuerpo.traverse(m => { if (m.isMesh && m.visible) piezas.push({ m, g: m.geometry, l: m.geometry.userData.lejos || null }); }); let nivel = 0;
  raiz.userData.detalle = (d) => { const n = d < 14 ? 0 : d < 20 ? 1 : 2; if (n === nivel) return; nivel = n; for (const q of piezas) { if (q.l) q.m.geometry = n ? q.l : q.g; else q.m.visible = !n; q.m.castShadow = n < 2; } };
  raiz.userData.antebrazo = mano; raiz.userData.esQ = true;
  raiz.userData.tick = (dt, cerca) => {
    golpeando -= dt; if (!cerca) return;
    if (!muriendo) { ir(forzado || quiere); const a = act(LOOPS[actual]); if (a) a.timeScale = actual === "dance" ? raiz.userData.ritmo || 1 : velAnim; }
    mixer.update(dt); fase += dt;
  };
  raiz.userData.liberar = () => { mat.dispose(); vivos.delete(raiz); mixer.stopAllAction(); };
  vivos.add(raiz);
  return raiz;
}
// avanza las animaciones de las personas cercanas a la cámara (las lejanas se quedan quietas: ahorro de CPU)
let _fr = null, _mf = null, _esf = null;
export function actualizarPersonas(dt, cam, camara) {
  // las que quedan fuera de la pantalla no se animan (se acumula su tiempo y siguen donde iban al volver a verse)
  if (camara && T) { if (!_fr) { _fr = new T.Frustum(); _mf = new T.Matrix4(); _esf = new T.Sphere(new T.Vector3(), 1.6); }
    _mf.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse); _fr.setFromProjectionMatrix(_mf); }
  for (const r of vivos) { if (!r.parent) { vivos.delete(r); continue; } const d = r.visible ? Math.hypot(r.position.x - cam.x, r.position.z - cam.z) : 1e9; const u = r.userData;
    if (_fr && camara && d > 4 && d < 90) { _esf.center.set(r.position.x, r.position.y + 0.9, r.position.z); if (!_fr.intersectsSphere(_esf)) { u.dtA = Math.min(1, (u.dtA || 0) + dt); continue; } }
    if (d > 38 && d < 90) { u.dtA = (u.dtA || 0) + dt; if ((u.nA = (u.nA ?? (Math.random() * 3 | 0)) + 1) % 3) continue; u.tick(u.dtA, true); u.dtA = 0; } // de 38 a 90 m: 1 de cada 3 cuadros
    else { u.tick(dt + (u.dtA || 0), d < 90); u.dtA = 0; } }
}

