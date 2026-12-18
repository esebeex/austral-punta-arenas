// Vista 3D (tercera y primera persona) con Three.js, construida desde los mismos datos de map.js.
// Mundo: x = este, z = sur (= y del juego 2D), y = altura.
import * as THREE from "three";
import { cargarPersonas, crearPersona, actualizarPersonas, personasListas } from "./personajes.js";
import { crearAutos, LEJOS as LEJOS_AUTO } from "./autos3d.js";
import { crearFachadas } from "./fachadas.js";
let A3 = null; const _qC = new THREE.Quaternion(), _eC = new THREE.Euler(); // autos nuevos (carrocería continua + instancias)
let FACHADAS = null; // fachadas foto-realistas (fachadas.js): hitos con foto real en vez de textura procedural
const humano = (o) => (personasListas() && !o.bronze ? crearPersona(o) : makeHuman(o)); // personas Quaternius (si ya cargaron)

const COL = (h) => new THREE.Color(h);
let renderer, scene, camera, sun, built = false, visible = false, skyDome = null;
const bChunks = []; // objetos estáticos con centro (userData.c) y distancia de visibilidad (userData.cerca)
const bloqueMeshes = new Map(), arbMeshes = new Map(); // bloque "i,j" de 400 m -> meshes de edificios / árboles
let construirBloque = null, construirArboles = null;
const carMeshes = new Map();
let pedMesh, labels = [];
const pedMeshes = new Map(), genteMeshes = new Map(), _mFr = new THREE.Matrix4(), _fr = new THREE.Frustum(), _esF = new THREE.Sphere(new THREE.Vector3(), 3.5);
let conosIM = null; // conos de fiscalización (fiscaliza.js llena window.CONOS = [{x, y, a?}])
let marcador = null;

// textura de muro con ventanas (se multiplica por el color del vértice)
function wallTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#c8c8c8"; for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 64, 1); // tinglado
  g.fillStyle = "#2c3640"; g.fillRect(20, 16, 24, 30);
  g.fillStyle = "#eee"; g.fillRect(31, 16, 2, 30); g.fillRect(20, 30, 24, 2);
  g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 8); // zona lisa para techos
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  return t;
}

class Geo { // acumulador de triángulos no indexados con color y uv
  constructor() { this.p = []; this.c = []; this.uv = []; }
  tri(a, b, c, col, ua = [0.05, 0.05], ub = ua, uc = ua) {
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.c.push(col.r, col.g, col.b);
    this.uv.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, col, uvs) {
    if (uvs) { this.tri(a, b, c, col, uvs[0], uvs[1], uvs[2]); this.tri(a, c, d, col, uvs[0], uvs[2], uvs[3]); }
    else { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
  // MOTOR: un mesh por celda de `celda` metros (frustum culling real + visibilidad por distancia `cerca`)
  trozos(mat, cerca, cfg, celda = CELDA) {
    const cells = new Map(), p = this.p, c = this.c, uv = this.uv, out = [];
    for (let i = 0, t = 0; i < p.length; i += 9, t += 6) {
      const k = Math.floor((p[i] + p[i + 3] + p[i + 6]) / 3 / celda) + "," + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / celda);
      let g = cells.get(k); if (!g) cells.set(k, g = new Geo());
      for (let j = 0; j < 9; j++) { g.p.push(p[i + j]); g.c.push(c[i + j]); }
      for (let j = 0; j < 6; j++) g.uv.push(uv[t + j]);
    }
    for (const [k, g] of cells) { const [cx, cz] = k.split(",").map(Number), me = g.mesh(mat); if (cfg) cfg(me); registrar(me, (cx + 0.5) * celda, (cz + 0.5) * celda, cerca); out.push(me); }
    return out;
  }
}
// ------------------------------------------------------------------ MOTOR: troceo espacial, instancias por celda, fusión de geometrías
const _qInc = new THREE.Quaternion(), _EJEZ = new THREE.Vector3(0, 0, 1);
const CELDA = 400, _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _e3 = new THREE.Euler(), _UNO = new THREE.Vector3(1, 1, 1), _EJEY = new THREE.Vector3(0, 1, 0);
// registra un objeto estático para mostrarlo solo si su centro (cx, cz) está a menos de `cerca` metros de la cámara
function registrar(obj, cx, cz, cerca, padre) { obj.userData.c = [cx, cz]; if (cerca) obj.userData.cerca = cerca; obj.matrixAutoUpdate = false; obj.updateMatrix(); bChunks.push(obj); (padre || scene).add(obj); return obj; }
// InstancedMesh por celdas: list = [[x, y, z, ...]]; fn(e) debe dejar la matriz de la instancia en _m4
function instTrozos(geom, mat, list, fn, cerca, cfg, padre, celda = CELDA) {
  const cells = new Map(), out = [];
  for (const e of list) { const k = Math.floor(e[0] / celda) + "," + Math.floor(e[2] / celda); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(e); }
  for (const [k, l] of cells) { const [cx, cz] = k.split(",").map(Number), im = new THREE.InstancedMesh(geom, mat, l.length);
    l.forEach((e, i) => { fn(e); im.setMatrixAt(i, _m4); e.__im = im; e.__i = i; }); im.computeBoundingSphere(); if (cfg) cfg(im);
    registrar(im, (cx + 0.5) * celda, (cz + 0.5) * celda, cerca, padre); out.push(im); }
  return out;
}
const enPos = ([x, y, z]) => _m4.makeTranslation(x, y, z);
// fusiona geometrías en una sola no indexada (position, normal, uv, color). partes = [[geometry, THREE.Color|null, Matrix4|null], ...]
function fusionar(partes) {
  const P = [], N = [], U = [], C = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  for (const [g0, col, mat] of partes) {
    const g = g0.index ? g0.toNonIndexed() : g0, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    if (mat) n3.getNormalMatrix(mat);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); if (mat) v.applyMatrix4(mat); P.push(v.x, v.y, v.z);
      if (nor) { v.fromBufferAttribute(nor, i); if (mat) v.applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); } else N.push(0, 1, 0);
      if (uv) U.push(uv.getX(i), uv.getY(i)); else U.push(0, 0);
      if (col) C.push(col.r, col.g, col.b); else C.push(1, 1, 1);
    }
    if (g !== g0) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); out.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  out.computeBoundingSphere(); return out;
}
const mT = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
// libera geometrías, materiales y texturas propias de un objeto (lo compartido se marca con userData.comp = true)
function liberar(obj) {
  obj.traverse(o => { if (!o.geometry && !o.material) return;
    if (o.geometry && !o.geometry.userData.comp) o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { if (m.userData.comp) continue;
      if (m.map && !m.map.userData.comp) m.map.dispose(); m.dispose(); } });
}
const comp = (x) => { x.userData.comp = true; return x; };

function triangulate(poly) {
  const v = poly.map(([x, y]) => new THREE.Vector2(x, y));
  try { return THREE.ShapeUtils.triangulateShape(v, []); } catch { return []; }
}
const H = (x, z) => (window.heightAt ? window.heightAt(x, z) : 0);
function flatPoly(geo, poly, y, col, absolute = false) {
  if (absolute) {
    for (const [a, b, c] of triangulate(poly))
      geo.tri([poly[a][0], y, poly[a][1]], [poly[b][0], y, poly[b][1]], [poly[c][0], y, poly[c][1]], col);
    return;
  }
  // subdivide hasta lados de ~8 m y apoya cada vértice en el terreno
  const V = (p) => [p[0], y + H(p[0], p[1]), p[1]];
  const split = (A, B, C, d) => {
    const ab = Math.hypot(A[0] - B[0], A[1] - B[1]), bc = Math.hypot(B[0] - C[0], B[1] - C[1]), ca = Math.hypot(C[0] - A[0], C[1] - A[1]);
    const m = Math.max(ab, bc, ca);
    if (m < 8 || d > 9) {
      if (window.enCauce && window.enCauce((A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3)) return; // hueco del río
      geo.tri(V(A), V(B), V(C), col); return;
    }
    if (m === ab) { const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; split(A, M, C, d + 1); split(M, B, C, d + 1); }
    else if (m === bc) { const M = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; split(A, B, M, d + 1); split(A, M, C, d + 1); }
    else { const M = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2]; split(A, B, M, d + 1); split(M, B, C, d + 1); }
  };
  for (const [a, b, c] of triangulate(poly)) split(poly[a], poly[b], poly[c], 0);
}
function densify(pts, maxL = 10) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / maxL);
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}
function ribbon(geo, pts0, w, y, col, joints = true, cutRiver = false, uvLen = 0) {
  const h = w / 2, pts = densify(pts0, cutRiver ? 3 : 10); let sAcc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * h, nz = dx / L * h;
    const P = (x, z) => [x, y + H(x, z), z];
    const va = sAcc / (uvLen || 1), vb = (sAcc + L) / (uvLen || 1); sAcc += L;
    if (cutRiver && window.enCauce((ax + bx) / 2, (az + bz) / 2, -0.2)) continue;
    geo.quad(P(ax + nx, az + nz), P(bx + nx, bz + nz), P(bx - nx, bz - nz), P(ax - nx, az - nz), col, uvLen ? [[0, va], [0, vb], [1, vb], [1, va]] : undefined);
  }
  if (!joints) return;
  for (const [x, z] of pts0) { // discos en uniones (esquinas redondas)
    if (cutRiver && window.enCauce(x, z, -0.2)) continue;
    const yy = y + H(x, z), P = (px, pz) => [px, y + H(px, pz), pz];
    for (let k = 0; k < 8; k++) {
      const a0 = k / 8 * Math.PI * 2, a1 = (k + 1) / 8 * Math.PI * 2;
      geo.tri([x, yy, z], P(x + Math.cos(a1) * h, z + Math.sin(a1) * h), P(x + Math.cos(a0) * h, z + Math.sin(a0) * h), col);
    }
  }
}

function build() {
  const M = window.MAP;
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(innerWidth, innerHeight);
  renderer.domElement.style.cssText = "position:fixed;inset:0;display:none";
  document.body.prepend(renderer.domElement);
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  scene = new THREE.Scene();
  const sky = COL("#b4bec8");
  scene.background = sky; scene.fog = new THREE.FogExp2(sky, 0.00009);
  camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.3, 40000);
  buildCielo();
  hemi = new THREE.HemisphereLight("#cfdcea", "#4b5a3d", 1.2); scene.add(hemi);
  sun = new THREE.DirectionalLight("#fff1d8", 2.2); sun.position.set(-60, 70, -50);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 });
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.035; sun.shadow.autoUpdate = false; scene.add(sun, sun.target);
  // entorno para reflejos: cielo patagónico (gris-celeste) + suelo
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  const sg = new THREE.SphereGeometry(100, 32, 16), cols = [];
  const top = COL("#6f8fb5"), hor = COL("#dfe6ee"), bot = COL("#4b5a3d");
  for (let i = 0; i < sg.attributes.position.count; i++) {
    const y = sg.attributes.position.getY(i) / 100, c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.min(1, -y * 4));
    cols.push(c.r, c.g, c.b);
  }
  sg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  envScene.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 7.5, 6.5) }));
  sunBall.position.set(-50, 45, -40); envScene.add(sunBall);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture; envReady = true;

  const [x0, y0, x1, y1] = M.bounds;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 4000, y1 - y0 + 4000), new THREE.MeshLambertMaterial({ color: "#56663f" }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.set((x0 + x1) / 2, -0.6, (y0 + y1) / 2); scene.add(ground);
  if (M.dem) { // malla de terreno desde la grilla de alturas (25 m)
    const D = M.dem, tg = new THREE.PlaneGeometry((D.w - 1) * D.step, (D.h - 1) * D.step, D.w - 1, D.h - 1);
    tg.rotateX(-Math.PI / 2); tg.translate(D.x0 + (D.w - 1) * D.step / 2, 0, D.y0 + (D.h - 1) * D.step / 2);
    const pos = tg.attributes.position, cols = [], cLow = COL("#56663f"), cHigh = COL("#8c8a5c"), c = new THREE.Color();
    const carve = carveMap(M, D);
    for (let i = 0; i < pos.count; i++) {
      let z = D.z[i];
      if (z < 1.6 && !window.inSea(pos.getX(i), pos.getZ(i))) z = 1.6; // misma regla que heightAt
      else if (z === 0) z = -1.2; // fondo marino bajo el agua
      pos.setY(i, z - 0.1 - carve[i]); // casi a ras: heightAt usa la misma triangulación
      c.copy(cLow).lerp(cHigh, Math.min(1, z / 230)); cols.push(c.r, c.g, c.b);
    }
    tg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
    const tMat = variarSuelo(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 }), 1, 0.7); tMat.userData.k = 0.9; MATS_NIEVE.push(tMat);
    // MOTOR: el terreno se parte en losetas de 32x32 celdas (800 m) para que el frustum descarte lo que no se ve
    const TN = 32, nor = tg.attributes.normal, colA = tg.attributes.color;
    for (let tj = 0; tj < D.h - 1; tj += TN) for (let ti = 0; ti < D.w - 1; ti += TN) {
      const w = Math.min(TN, D.w - 1 - ti) + 1, h = Math.min(TN, D.h - 1 - tj) + 1, P = new Float32Array(w * h * 3), N = new Float32Array(w * h * 3), C = new Float32Array(w * h * 3), idx = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = (tj + j) * D.w + ti + i, d = (j * w + i) * 3;
        P[d] = pos.getX(s); P[d + 1] = pos.getY(s); P[d + 2] = pos.getZ(s); N[d] = nor.getX(s); N[d + 1] = nor.getY(s); N[d + 2] = nor.getZ(s); C[d] = colA.getX(s); C[d + 1] = colA.getY(s); C[d + 2] = colA.getZ(s);
        if (i < w - 1 && j < h - 1) { const a = j * w + i, b = a + 1, c2 = a + w, e = c2 + 1; idx.push(a, c2, b, b, c2, e); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(P, 3)); g2.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g2.setAttribute("color", new THREE.BufferAttribute(C, 3)); g2.setIndex(idx); g2.computeBoundingSphere();
      const tm = new THREE.Mesh(g2, tMat); tm.receiveShadow = true; registrar(tm, D.x0 + (ti + w / 2) * D.step, D.y0 + (tj + h / 2) * D.step, 9000);
    }
    tg.dispose();
  }

  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // mar
  buildMar(M);
  // áreas
  const AC = { park: "#4f7a3a", grass: "#587a42", wood: "#3a5530", pitch: "#5f9748", cemetery: "#6a7a5a",
    industrial: "#6b6660", parking: "#56565b", beach: "#c8b88a", water: "#2d5480", pier: "#7a6248" };
  const ar = new Geo();
  // las riberas de agua de OSM que coinciden con un cauce modelado se omiten (el río va en su hoyo)
  const riverPts = []; for (const r of M.rivers) if (!r.u) for (const p of densify(r.p, 15)) riverPts.push(p);
  const overRiver = (poly) => { const [x0, z0, x1, z1] = poly.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
    return riverPts.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1 && window.pip(x, z, poly)); };
  for (const a of M.areas) { if (a.k === "water" && overRiver(a.p)) continue; flatPoly(ar, a.p, a.k === "parking" ? 0.05 : 0.03, COL(AC[a.k] || "#555")); }
  { const arMat = variarSuelo(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0.9, 0.55); arMat.userData.k = 0.9; MATS_NIEVE.push(arMat);
    ar.trozos(arMat, 2600, (me) => { me.receiveShadow = true; }); }
  // calles
  const DR = new Set(M.drivable);
  const side = new Geo(), asf = new Geo(), lines = new Geo(), asfA = new Geo(), adoq = new Geo(), curb = new Geo();
  // VEREDAS ELEVADAS: dos franjas a 15 cm sobre la calzada con solera (cara vertical + canto). En los cruces la vereda se corta
  // y baja en rampa (rebaje peatonal). Solo se pregunta "¿estoy sobre otra calzada?" cerca de los empalmes (rápido).
  const vKey = (q) => Math.round(q[0] * 2) + "," + Math.round(q[1] * 2), vCnt = new Map();
  for (const r of M.roads) if (DR.has(r.k)) for (const q of r.p) vCnt.set(vKey(q), (vCnt.get(vKey(q)) || 0) + 1);
  const ASF_Y = 0.08, VER_Y = 0.23, RAMPA_Y = 0.1, ANCHO_V = 3.2, cCurb = COL("#c9c6bd"), cCurbF = COL("#8f8c84");
  function veredas(r, w) {
    const avenida = AVENIDA.has(r.k), pts = densify(r.p, 3), juntas = r.p.filter((q, i) => i === 0 || i === r.p.length - 1 || vCnt.get(vKey(q)) > 1);
    for (const sd of [1, -1]) {
      const segs = [];
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * sd, nz = dx / L * sd;
        const mx = (ax + bx) / 2 + nx * (w / 2 + ANCHO_V / 2), mz = (az + bz) / 2 + nz * (w / 2 + ANCHO_V / 2);
        let skip = !r.b && window.enCauce && window.enCauce(mx, mz, -0.2);
        if (!skip && juntas.some(q => Math.abs(q[0] - mx) < 26 && Math.abs(q[1] - mz) < 26)) skip = window.enCalzada ? window.enCalzada(mx, mz, 0.3) : false;
        // doble vía (Costanera, avenidas): si otra calzada paralela queda a menos de una vereda, esta franja pisaría su asfalto o su
        // vereda en el mismo plano (parpadeo). Se omite y el bandejón queda como terreno/pasto.
        if (!skip && avenida && window.enCalzadaParalela) skip = window.enCalzadaParalela(mx, mz, dx / L, dz / L, ANCHO_V * 1.5, r.p);
        segs.push({ ax, az, bx, bz, nx, nz, skip });
      }
      segs.forEach((g, i) => { if (g.skip) return;
        const hA = (i === 0 || segs[i - 1].skip) ? RAMPA_Y : VER_Y, hB = (i === segs.length - 1 || segs[i + 1].skip) ? RAMPA_Y : VER_Y;
        const a0 = w / 2, a1 = w / 2 + ANCHO_V, c1 = w / 2 + 0.16;
        const P = (x, z, h) => [x, h + H(x, z), z];
        const iA = [g.ax + g.nx * a0, g.az + g.nz * a0], iB = [g.bx + g.nx * a0, g.bz + g.nz * a0], kA = [g.ax + g.nx * c1, g.az + g.nz * c1], kB = [g.bx + g.nx * c1, g.bz + g.nz * c1], oA = [g.ax + g.nx * a1, g.az + g.nz * a1], oB = [g.bx + g.nx * a1, g.bz + g.nz * a1];
        const L = Math.hypot(g.bx - g.ax, g.bz - g.az), v0 = 0, v1 = L / 1.2;
        const q = sd < 0 ? (a, b, c, d, col, uv) => side.quad(a, b, c, d, col, uv) : (a, b, c, d, col, uv) => side.quad(d, c, b, a, col, uv && [uv[3], uv[2], uv[1], uv[0]]); // caras hacia arriba
        q(P(...kA, hA), P(...kB, hB), P(...oB, hB), P(...oA, hA), cSide, [[0.06, v0], [0.06, v1], [1, v1], [1, v0]]); // pastelones
        const qc = sd < 0 ? (a, b, c, d, col) => curb.quad(a, b, c, d, col) : (a, b, c, d, col) => curb.quad(d, c, b, a, col);
        qc(P(...iA, hA), P(...iB, hB), P(...kB, hB), P(...kA, hA), cCurb); // canto de la solera
        if (hA > RAMPA_Y + 0.01 || hB > RAMPA_Y + 0.01) qc(P(...iA, ASF_Y - 0.02), P(...iB, ASF_Y - 0.02), P(...iB, hB), P(...iA, hA), cCurbF); // cara vertical
      });
    }
  }
  // --- caminos de ripio/tierra (caminos_ripio.js): calzada de gravilla con dos huellas compactadas, berma y cuneta en tierra,
  // cerco de estacas con alambre, postes de madera y matas de coirón. Alturas: cuneta 0.04 < ripio 0.06 < huellas 0.07 < asfalto 0.08.
  const rip = new Geo(), ripI = { postes: [], estacas: [], coiron: [] }, alambre = new Geo();
  const offLinea = (pts, o) => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / L * o, q[1] + (b[0] - a[0]) / L * o]; });
  function caminoRipio(r, w) {
    const T = r.ripio === "tierra", cBase = COL(T ? "#7d6c56" : "#8c887f"), cHuella = COL(T ? "#5a4a38" : "#726e66"), cCuneta = COL(T ? "#4f4232" : "#57524a"), cBerma = COL(T ? "#6d6048" : "#7f7a6f");
    const pts = densify(r.p, 5), ww = Math.min(w, 6.5);
    ribbon(rip, r.p, ww, 0.06, cBase, true, true, 5);
    for (const o of [-0.95, 0.95]) ribbon(rip, offLinea(pts, o), 0.6, 0.07, cHuella, false, true, 5);
    for (const sd of [-1, 1]) { ribbon(rip, offLinea(pts, sd * (ww / 2 + 0.6)), 1.2, 0.05, cBerma, false, true, 5); ribbon(rip, offLinea(pts, sd * (ww / 2 + 1.6)), 0.9, 0.04, cCuneta, false, true, 5); }
    let h = 0; for (const c of r.n || "x") h = (h * 31 + c.charCodeAt(0)) | 0; const R = () => ((h = (h * 16807 + 11) % 2147483647) & 0xffff) / 0xffff;
    const lado = h & 1 ? 1 : -1, cerco = offLinea(pts, lado * (ww / 2 + 2.6)), coir = [offLinea(pts, ww / 2 + 3.2), offLinea(pts, -(ww / 2 + 3.2))];
    let tramo = R() < 0.65; // el cerco va por tramos (parcelas)
    for (let i = 0; i < cerco.length; i++) { if (i % 12 === 0) tramo = R() < 0.65;
      const [x, z] = cerco[i]; if (enEdif(x, z)) continue;
      if (tramo) { ripI.estacas.push([x, H(x, z), z, R()]); const nx = cerco[i + 1]; if (nx && !enEdif(nx[0], nx[1])) for (const hh of [0.45, 0.75, 1.05]) alambre.quad([x, H(x, z) + hh, z], [nx[0], H(nx[0], nx[1]) + hh, nx[1]], [nx[0], H(nx[0], nx[1]) + hh + 0.025, nx[1]], [x, H(x, z) + hh + 0.025, z], COL("#8d8f91")); }
      if (i % 10 === 5) { const q = offLinea(pts, -lado * (ww / 2 + 2.2))[i]; if (q && !enEdif(q[0], q[1])) ripI.postes.push([q[0], H(q[0], q[1]), q[1], R()]); }
      for (const cl of coir) if (R() < 0.55) { const q = cl[i], j = 0.6 + R() * 3.5, a = R() * 6.28; const x2 = q[0] + Math.cos(a) * j, z2 = q[1] + Math.sin(a) * j; if (!enEdif(x2, z2)) ripI.coiron.push([x2, H(x2, z2), z2, R()]); } }
  }
  const enEdif = (x, z) => typeof collideWorld === "function" && !!collideWorld(x, z, 0.4);
  const CENTRO_HIST = (x, z) => Math.hypot(x - 10, z + 5) < 230; // casco histórico en torno a la plaza
  const AVENIDA = new Set(["primary", "trunk", "secondary", "primary_link", "trunk_link", "secondary_link"]);
  const cSide = COL("#b9b6ac"), cAsf = COL("#ffffff"), cFoot = COL("#9b968a"), cPier = COL("#7a6248"), cSrv = COL("#4a4a4f");
  const cYel = COL("#d8b23a"), cWhi = COL("#d8d8d8");
  for (const r of M.roads) {
    const w = M.roadW[r.k] || 6;
    if (DR.has(r.k) && r.ripio) { caminoRipio(r, w); continue; } // prolongaciones de ripio/tierra: sin veredas, soleras ni demarcación
    if (DR.has(r.k)) {
      veredas(r, w);
      const mid = r.p[r.p.length >> 1], hist = !AVENIDA.has(r.k) && CENTRO_HIST(mid[0], mid[1]);
      ribbon(AVENIDA.has(r.k) ? asfA : hist ? adoq : asf, r.p, w, ASF_Y, cAsf, true, false, hist ? 3 : AVENIDA.has(r.k) ? w : 6);
      if (AVENIDA.has(r.k) && w >= 8) for (const sd of [1, -1]) { // líneas de borde continuas en las avenidas
        const pts = densify(r.p, 4), juntasR = r.p.filter((q, i) => i === 0 || i === r.p.length - 1 || vCnt.get(vKey(q)) > 1);
        for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
          const o = sd * (w / 2 - 0.45), px = ax - uz * o, pz = az + ux * o, qx = bx - uz * o, qz = bz + ux * o, nx = -uz * 0.07, nz = ux * 0.07;
          if (juntasR.some(q => Math.hypot(q[0] - (px + qx) / 2, q[1] - (pz + qz) / 2) < w / 2 + 9)) continue; // no cruzar la calle que llega
          lines.quad([px + nx, ASF_Y + 0.03 + H(px, pz), pz + nz], [qx + nx, ASF_Y + 0.03 + H(qx, qz), qz + nz], [qx - nx, ASF_Y + 0.03 + H(qx, qz), qz - nz], [px - nx, ASF_Y + 0.03 + H(px, pz), pz - nz], cWhi); } }
      if (!r.o) { // línea central segmentada
        const col = w >= 11 ? cYel : cWhi;
        for (let i = 1; i < r.p.length; i++) {
          const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i];
          const L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
          const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * 0.08, nz = ux * 0.08;
          for (let s = 1; s < L - 3; s += 7) {
            const px = ax + ux * s, pz = az + uz * s, qx = px + ux * 3, qz = pz + uz * 3;
            const yp = ASF_Y + 0.03 + H(px, pz), yq = ASF_Y + 0.03 + H(qx, qz);
            lines.quad([px + nx, yp, pz + nz], [qx + nx, yq, qz + nz], [qx - nx, yq, qz - nz], [px - nx, yp, pz - nz], col);
          }
        }
      }
    } else {
      ribbon(side, r.p, r.k === "pier" ? 7 : w, r.k === "pier" ? 1.2 : (r.k === "service" || r.k === "track") ? 0.065 : 0.055, r.k === "pier" ? cPier : (r.k === "service" || r.k === "track") ? cSrv : cFoot, true, !r.b);
    }
  }
  const off = (u) => new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: u, polygonOffsetUnits: u * 2 });
  asfMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: texHormigon(), roughness: 0.92, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  asfMat.userData.k = 0.45; MATS_NIEVE.push(asfMat);
  if (rip.p.length) { // ripio: gravilla en canvas (ruido de piedrillas), muy áspero; se moja con la lluvia (clima → roughness)
    const tr = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"); g.fillStyle = "#b8b8b8"; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1400; i++) { const v = 150 + Math.random() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v - 6})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2.5, 1 + Math.random() * 2); }
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const ripMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tr, roughness: 0.97, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    ripMat.userData.k = 0.7; MATS_NIEVE.push(ripMat); window.__ripMat = ripMat;
    rip.trozos(ripMat, 1500, (me) => { me.receiveShadow = true; });
    if (alambre.p.length) alambre.trozos(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1500);
    const inst = (geo, mat, list, esc) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach(([x, y, z, r], i) => { const s = esc(r); e.set((r - 0.5) * 0.12, r * 6.28, (r - 0.5) * 0.15); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s[0], s[1], s[0])); im.setMatrixAt(i, m4); });
      im.castShadow = true; im.receiveShadow = true; scene.add(im); };
    inst(new THREE.CylinderGeometry(0.06, 0.075, 1.25, 5).translate(0, 0.6, 0), new THREE.MeshStandardMaterial({ color: "#6f665a", roughness: 0.95 }), ripI.estacas, (r) => [1, 0.9 + r * 0.2]);
    inst(new THREE.CylinderGeometry(0.11, 0.14, 7.5, 6).translate(0, 3.7, 0), new THREE.MeshStandardMaterial({ color: "#5c4a38", roughness: 0.9 }), ripI.postes, () => [1, 1]);
    inst(new THREE.ConeGeometry(0.32, 0.55, 6).translate(0, 0.25, 0), new THREE.MeshStandardMaterial({ color: "#b39b5d", roughness: 1 }), ripI.coiron, (r) => [0.7 + r * 0.8, 0.6 + r * 0.9]);
  }
  const sideMat = off(-2);
  { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"), R = rng(3); // pastelones de vereda
    g.fillStyle = "#d9d9d9"; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.07)"; g.fillRect(R() * 64, R() * 64, 2, 2); }
    g.fillStyle = "#a9a9a9"; for (let k = 0; k < 64; k += 32) { g.fillRect(0, k, 64, 1); } for (let k = 0; k < 64; k += 16) g.fillRect(k, 0, 1, 64);
    g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 2, 64); g.fillRect(62, 0, 2, 64); // solera
    const tx = aTex(cv); sideMat.map = tx; } sideMat.emissive = COL("#ffffff"); sideMat.emissiveIntensity = 0; sideMat.userData.k = 0.7; MATS_NIEVE.push(sideMat);
  const recibe = (me) => { me.receiveShadow = true; };
  side.trozos(sideMat, 1500, recibe); asf.trozos(asfMat, 1700, recibe);
  { // asfalto de avenidas (gastado, grietas selladas, parches) y adoquines del casco histórico
    const mA = new THREE.MeshStandardMaterial({ vertexColors: true, map: texAsfalto(), roughness: 0.88, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    mA.userData.k = 0.45; MATS_NIEVE.push(mA); MATS_CALLE.push(mA); asfA.trozos(mA, 1700, recibe);
    const tq = texAdoquin(); tq.repeat.set(3, 1);
    const mQ = new THREE.MeshStandardMaterial({ vertexColors: true, map: tq, roughness: 0.8, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    mQ.userData.k = 0.5; MATS_NIEVE.push(mQ); MATS_CALLE.push(mQ); adoq.trozos(mQ, 1500, recibe);
    const mC = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); mC.userData.k = 0.6; MATS_NIEVE.push(mC);
    curb.trozos(mC, 700, recibe); }
  MATS_CALLE.push(asfMat);
  { const n0 = bChunks.length; let np = 0; try { np = buildPasto(M, CENTRO_HIST); } catch (e) { console.error("pasto", e); } for (let i = n0; i < bChunks.length; i++) bChunks[i].userData.pasto = true; window.PASTO_N = np; }
  lines.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), 520);

  // edificios por bloques de 400 m, con material según tipo
  const MOD = { T: 3.2, E: 3.2, P: 3.0, L: 3.2, G: 6 }, mats = {};
  for (const t of ["T", "E", "P", "L", "G"]) { const tx = texMuro(t);
    mats[t] = new THREE.MeshLambertMaterial({ vertexColors: true, map: tx.map, emissiveMap: tx.emis, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide }); MATS_MURO.push(mats[t]); }
  const rMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: texTecho(), side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }); rMat.userData.k = 1; MATS_NIEVE.push(rMat);
  const roofC = M.roofs.map(COL), wallC = (M.walls || M.roofs).map(COL);
  const LADR = ["#9a4a36", "#8a4030", "#a85a42", "#7d3b2d"].map(COL), PIED = ["#cdbf9f", "#bdb5a3", "#d9d2c0", "#b3ada2", "#c8b48c"].map(COL),
    GALP = ["#9ea3a8", "#7f9a84", "#a9a49a", "#6d8fa5", "#b9b3a4", "#8a8f94"].map(COL);
  const chunks = new Map();
  const tmp = new THREE.Color();
  if (!FACHADAS) FACHADAS = crearFachadas(THREE);
  const EMB = emblematicos(M); // índice de edificio -> constructor propio
  M.buildings.forEach((b, i) => { if (EMB.has(i)) b.__emb = EMB.get(i); });
  // --- estilo por barrio: en villas y poblaciones las casas son iguales o muy parecidas.
  // 1) cada edificio se asigna a su barrio más cercano; 2) si el barrio es una villa/población (por nombre) o sus casas
  // tienen tamaños parecidos, todas comparten material, 1-2 colores de muro, color de techo y número de pisos;
  // 3) window.ESTILOS_BARRIOS (estilos_barrios.js, tomado de Street View) manda sobre lo automático.
  const BAR = M.barrios || [], EST = window.ESTILOS_BARRIOS || {}, bst = BAR.map(() => ({ n: 0, s: 0, s2: 0 }));
  for (const b of M.buildings) {
    const p = b.p; let cx = 0, cz = 0, a = 0;
    for (let v = 0; v < p.length; v++) { const q = p[v], r = p[(v + 1) % p.length]; cx += q[0]; cz += q[1]; a += q[0] * r[1] - r[0] * q[1]; }
    cx /= p.length; cz /= p.length; a = Math.abs(a) / 2;
    let bi = -1, bd = 450 * 450;
    for (let k = 0; k < BAR.length; k++) { const d = (BAR[k].x - cx) ** 2 + (BAR[k].y - cz) ** 2; if (d < bd) { bd = d; bi = k; } }
    b.__bi = bi; b.__k = Math.floor(cx / CELDA) + "," + Math.floor(cz / CELDA);
    if (bi >= 0 && a < 260) { const t = bst[bi]; t.n++; t.s += a; t.s2 += a * a; }
  }
  const hashS = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  const PALV = ["#e9e2cf", "#f2efe6", "#e8d68f", "#a9c6d8", "#b9d4b4", "#e4b9a0", "#d8cbb0", "#c9c2b6", "#c7b299", "#9fb6a8"].map(COL);
  const estilos = BAR.map((B, k) => {
    const t = bst[k], e = EST[B.n];
    if (e) return { m: e.m || "T", muros: (e.muros || ["#e9e2cf"]).map(COL), techos: (e.techos || ["#a83a30"]).map(COL), pisos: e.pisos || 1 };
    if (Math.hypot(B.x, B.y) < 520 || t.n < 20) return null;
    const med = t.s / t.n, cv = Math.sqrt(Math.max(0, t.s2 / t.n - med * med)) / med;
    if (!/Villa|Condominio|Loteo|Poblaci|Portal|Jard|Valle|Lomas|Altos/i.test(B.n) && cv > 0.3) return null;
    const h = hashS(B.n);
    return { m: h % 10 < 6 ? "T" : h % 10 < 9 ? "E" : "L", muros: [PALV[h % 10], PALV[(h >>> 4) % 10]], techos: [roofC[(h >>> 8) % roofC.length]], pisos: (h >>> 12) % 3 === 0 ? 2 : 1 };
  });
  const edificioA = (b, ch) => { // agrega muros y techo de un edificio a las geometrías de su bloque
    const p = b.p, n = p.length;
    let cx = 0, cz = 0, area = 0;
    for (let v = 0; v < n; v++) { const q = p[v], r = p[(v + 1) % n]; cx += q[0]; cz += q[1]; area += q[0] * r[1] - r[0] * q[1]; }
    cx /= n; cz /= n; area = Math.abs(area) / 2;
    const hsh = (Math.floor(cx * 7.3) + Math.floor(cz * 13.7) * 31) >>> 0, centro = Math.hypot(cx, cz) < 520;
    let mt;
    if (b.w === 9 || area > 2200) mt = "G";
    else if (b.x) mt = hsh % 10 < 8 ? "T" : hsh % 10 < 9 ? "E" : "L";
    else if (centro) mt = hsh % 3 === 0 ? "E" : "P";
    else if (b.w >= 6 && b.w <= 8) mt = "E";
    else mt = area > 260 ? (hsh % 4 === 0 ? "L" : "E") : "T";
    let wc = mt === "P" ? PIED[hsh % 5] : mt === "L" ? LADR[hsh % 4] : mt === "G" ? GALP[hsh % 6] : wallC[(b.w ?? 0) > 8 || ((b.w ?? 0) >= 6 && mt === "T") ? hsh % 6 : (b.w ?? 0)];
    let bh = b.h, rcB = null;
    let es = b.__bi >= 0 && area < 260 && mt !== "G" ? estilos[b.__bi] : null;
    // zonas puntuales (window.ESTILOS_ZONAS): un sector o calle con estilo propio; mandan sobre el barrio
    for (const z of window.ESTILOS_ZONAS || []) {
      if (Math.hypot(cx - z.x, cz - z.z) > z.r || area < (z.min || 0) || area > (z.max || 260)) continue;
      if (!z._e) z._e = { m: z.m || "T", muros: (z.muros || ["#e9e2cf"]).map(COL), techos: (z.techos || ["#8a8f94"]).map(COL), pisos: z.pisos || 1, propio: !!z.muros };
      es = z._e; break; }
    if (es) { mt = mats[es.m] ? es.m : "T"; wc = es.m === "L" && !es.propio ? LADR[hsh % 2] : es.muros[hsh % es.muros.length]; rcB = es.techos[hsh % es.techos.length]; bh = es.pisos * 2.7 + 0.6; }
    const g = ch[mt] || (ch[mt] = new Geo());
    let base = 1e9; for (const q of p) base = Math.min(base, H(q[0], q[1]));
    const b0 = base - 3.5, h = bh + base, rc = rcB || roofC[b.c];
    const pisos = Math.max(1, Math.round(bh / 3)), fh = bh / pisos, V0 = -(3.5 / fh) / 4, V1 = pisos / 4;
    for (let v = 0; v < n; v++) { // muros: número entero de módulos para no cortar ventanas
      const a = p[v], c = p[(v + 1) % n];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]), nm = Math.max(1, Math.round(L / MOD[mt])), u0 = ((hsh + v * 3) % 4) / 4, u1 = u0 + nm / 4;
      tmp.copy(wc || wallC[0]).multiplyScalar(1.04 + ((v * 7) % 3) * 0.05);
      g.quad([a[0], b0, a[1]], [c[0], b0, c[1]], [c[0], h, c[1]], [a[0], h, a[1]], tmp, [[u0, V0], [u1, V0], [u1, V1], [u0, V1]]);
    }
    if (b.x && n === 4) { // casa a dos aguas con zinc acanalado
      const m03 = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], m12 = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2];
      const rh = h + 2.2, U = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 7.2, uvs = [[0, 0], [U, 0], [U, 1], [0, 1]];
      const P = (q, y) => [q[0], y, q[1]];
      // alero: el techo sobresale 0.35 m
      ch.R.quad(P(p[0], h - 0.12), P(p[1], h - 0.12), P(m12, rh), P(m03, rh), rc, uvs);
      ch.R.quad(P(p[3], h - 0.12), P(p[2], h - 0.12), P(m12, rh), P(m03, rh), tmp.copy(rc).multiplyScalar(0.85), uvs);
      g.tri(P(p[0], h), P(p[3], h), P(m03, rh), wc);
      g.tri(P(p[1], h), P(p[2], h), P(m12, rh), wc);
    } else flatPoly(ch.R, p, h, rc, true);
  };
  // MOTOR: índice de edificios por bloque de 400 m; cada bloque se puede rehacer solo (modo editor: __borrado)
  for (const b of M.buildings) { if (b.__emb) continue; let l = chunks.get(b.__k); if (!l) chunks.set(b.__k, l = []); l.push(b); }
  construirBloque = (k) => {
    for (const me of bloqueMeshes.get(k) || []) { scene.remove(me); me.geometry.dispose(); const i = bChunks.indexOf(me); if (i >= 0) bChunks.splice(i, 1); }
    const ch = { R: new Geo() }, [cx, cz] = k.split(",").map(Number), list = [];
    for (const b of chunks.get(k) || []) { b.__b3d = !!b.__borrado; if (!b.__borrado) edificioA(b, ch); } // __borrado: eliminado en el modo editor
    for (const t in ch) { if (!ch[t].p.length) continue; const me = ch[t].mesh(t === "R" ? rMat : mats[t]); me.castShadow = me.receiveShadow = true; registrar(me, cx * CELDA + CELDA / 2, cz * CELDA + CELDA / 2, 0); list.push(me); }
    bloqueMeshes.set(k, list);
  };
  for (const k of chunks.keys()) construirBloque(k);
  buildRejas(M);
  buildLejano();
  buildCostanera(M);
  for (const b of M.buildings) if (b.__emb && !b.__borrado) b.__emb(b); // __borrado: reemplazado por un modelo propio (p. ej. dreams.js)
  letrasPuntaArenas(M);

  // árboles (instanciados por celda de 400 m; tronco y copa fusionados en una sola geometría con color por vértice)
  const T = M.trees || [];
  const texArb = atlasArboles(), matArb = materialArboles(texArb);
  const depthArb = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texArb, alphaTest: 0.42, side: THREE.DoubleSide });
  const NOMBRES = Object.keys(ESPECIES), GEO = {}; // especie -> [variante 0, variante 1] x {cerca, lejos}
  NOMBRES.forEach((n, j) => { GEO[n] = [0, 1].map(v => ({ cerca: geoArbol(ESPECIES[n], 1000 + j * 37 + v * 101, false), lejos: geoArbol(ESPECIES[n], 1000 + j * 37 + v * 101, true) })); }); window.__arb = { GEO, matArb };
  const especieDe = (t, x, z) => { const hs = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    if (Math.hypot(x, z) < 78) return "macro"; if (t[2]) return "cipres";
    const h = H(x, z); if (h > 60) return hs < 0.5 ? "nirre" : hs < 0.85 ? "lenga" : "coigue"; return hs < 0.5 ? "lenga" : hs < 0.78 ? "nirre" : "coigue"; };
  const arbCel = new Map(), SUB = 200, CERCA_ARB = 250;
  T.forEach((t, i) => { if (t[0] > 1e6) return; t.__x0 = t[0]; t.__z0 = t[1]; const k = Math.floor(t[0] / CELDA) + "," + Math.floor(t[1] / CELDA); t.__k = k; let l = arbCel.get(k); if (!l) arbCel.set(k, l = []); l.push(t); });
  construirArboles = (k) => {
    for (const im of arbMeshes.get(k) || []) { scene.remove(im); im.dispose(); const i = bChunks.indexOf(im); if (i >= 0) bChunks.splice(i, 1); }
    const ims = [], grupos = new Map(); // "subcelda|especie|variante" -> instancias
    for (const t of arbCel.get(k) || []) { t.__d3 = t[0] !== t.__x0; if (t.__d3) continue; // movido lejos = eliminado en el modo editor
      const x = t.__x0, z = t.__z0, esp = especieDe(t, x, z), hs = Math.abs(x * 13 + z * 5) % 1, v = hs < 0.5 ? 0 : 1, key = Math.floor(x / SUB) + "," + Math.floor(z / SUB) + "|" + esp + "|" + v;
      let l = grupos.get(key); if (!l) grupos.set(key, l = []); l.push([x, H(x, z), z, esp === "macro" ? 0.85 + hs * 0.35 : t[3], esp, hs]); }
    for (const [key, l] of grupos) { const [sc, esp, v] = key.split("|"), [sx, sz] = sc.split(",").map(Number), cx = (sx + 0.5) * SUB, cz = (sz + 0.5) * SUB;
      for (const nivel of ["cerca", "lejos"]) { const im = new THREE.InstancedMesh(GEO[esp][+v][nivel], matArb, l.length);
        l.forEach(([x, y, z, s, e, hs], i) => { // la copa en bandera de las especies nativas mira al este (viento del oeste): giro chico; las demás, giro libre
          const giro = ESPECIES[e].bandera ? (hs - 0.5) * 0.7 : hs * 6.283, incl = e === "macro" ? 0.02 : ESPECIES[e].conifera ? 0.04 : 0.05 + hs * 0.06;
          _q.setFromAxisAngle(_EJEY, giro); _q.premultiply(_qInc.setFromAxisAngle(_EJEZ, -incl)); _m4.compose(_p3.set(x, y, z), _q, _s3.set(s, s, s)); im.setMatrixAt(i, _m4); });
        im.castShadow = nivel === "cerca"; im.receiveShadow = nivel === "cerca"; im.customDepthMaterial = depthArb; im.computeBoundingSphere();
        registrar(im, cx, cz, nivel === "cerca" ? CERCA_ARB : 1150); im.userData.sinAO = true; if (nivel === "lejos") im.userData.lejos = CERCA_ARB; ims.push(im); } }
    arbMeshes.set(k, ims);
  };
  for (const k of arbCel.keys()) construirArboles(k);

  { // bancas rojas de madera con fierro negro a lo largo de los senderos de la plaza (Street View)
    const pos = [];
    for (const r of M.roads) { if (DR.has(r.k)) continue; const pts = densify(r.p, 45);
      for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; if (Math.hypot(bx, bz) > 72 || Math.hypot(bx, bz) < 12) continue;
        const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L, sd = i % 2 ? 1 : -1;
        pos.push([bx + nx * sd * 2.2, bz + nz * sd * 2.2, Math.atan2(nz * -sd, nx * -sd)]); } }
    const rojo = new THREE.MeshStandardMaterial({ color: "#a8322a", roughness: 0.7 }), fierro = new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.5, metalness: 0.5 });
    const asG = new THREE.BoxGeometry(0.5, 0.07, 1.8); asG.translate(0, 0.45, 0);
    const reG = new THREE.BoxGeometry(0.07, 0.45, 1.8); reG.translate(-0.25, 0.75, 0);
    const paG = new THREE.BoxGeometry(0.5, 0.45, 1.7); paG.translate(0, 0.22, 0);
    const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bp = new THREE.Vector3(), b1 = new THREE.Vector3(1, 1, 1), bY = new THREE.Vector3(0, 1, 0);
    for (const [gg, mm, esc] of [[asG, rojo, 1], [reG, rojo, 1], [paG, fierro, 0.08]]) { const im = new THREE.InstancedMesh(gg, mm, pos.length);
      pos.forEach(([x, z, a], i) => { bm.compose(bp.set(x, H(x, z), z), bq.setFromAxisAngle(bY, -a), b1); im.setMatrixAt(i, bm); }); im.computeBoundingSphere(); registrar(im, 0, 0, 260); }
  }
  { // Plaza de Armas: explanada perimetral de pastelones beige y bolardos negros de fierro (Street View)
    const plaza = M.areas.filter(a => a.k === "park" && a.p.length > 3 && window.pip(-15, 0, a.p)).sort((a, b) => b.p.length - a.p.length)[0];
    if (plaza) {
      const P = plaza.p, cx = P.reduce((q, v) => q + v[0], 0) / P.length, cz = P.reduce((q, v) => q + v[1], 0) / P.length, gp = new Geo(), beige = COL("#d6ccb4"), bol = [];
      const dentro = (q, d) => { const dx = cx - q[0], dz = cz - q[1], L = Math.hypot(dx, dz) || 1; return [q[0] + dx / L * d, q[1] + dz / L * d]; };
      for (let v = 0; v < P.length; v++) { const a = P[v], b = P[(v + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 6));
        for (let k = 0; k < n; k++) { const p1 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], p2 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], i1 = dentro(p1, 8), i2 = dentro(p2, 8);
          const Y = (q) => [q[0], H(q[0], q[1]) + 0.1, q[1]];
          gp.quad(Y(p1), Y(p2), Y(i2), Y(i1), beige, [[0, k], [0, k + 1], [1, k + 1], [1, k]]);
          if (k % 1 === 0) { const o = dentro(p1, 0.6); bol.push([o[0], H(o[0], o[1]), o[1]]); if (L / n > 4) { const m = dentro([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], 0.6); bol.push([m[0], H(m[0], m[1]), m[1]]); } } } }
      const pm = new THREE.MeshLambertMaterial({ vertexColors: true, map: sideMat.map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
      const pl = gp.mesh(pm); pl.receiveShadow = true; registrar(pl, cx, cz, 900);
      const bg = new THREE.CylinderGeometry(0.13, 0.16, 0.7, 8); bg.translate(0, 0.35, 0);
      const bi = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.5, metalness: 0.5 }), bol.length), bm4 = new THREE.Matrix4();
      bol.forEach(([x, y, z], i) => { bm4.makeTranslation(x, y, z); bi.setMatrixAt(i, bm4); }); bi.computeBoundingSphere(); registrar(bi, cx, cz, 260);
    }
  }
  // hitos especiales (modelados a partir de fotos)
  for (const p of M.pois || []) {
    if (p.n === "Hernando de Magallanes" && p.c === "monumento") { const mg = monumentoMagallanes(p.x, p.y); mg.position.y = H(p.x, p.y); scene.add(mg); }
    if (p.n === "Cerro de la Cruz" && p.c === "mirador") {
      const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: "#f2f2f2", roughness: 0.6 });
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12, 0.8), w); v.position.y = 6;
      const hz = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 0.8), w); hz.position.y = 9;
      const l = Math.hypot(p.x, p.y) || 1, cx = p.x + p.x / l * 14, cz = p.y + p.y / l * 14; // detrás de la plataforma (no en el centro de la rosa de los vientos)
      g.add(v, hz); g.position.set(cx, H(cx, cz), cz); g.rotation.y = -Math.atan2(p.y, p.x) + Math.PI / 2; scene.add(g);
    }
  }
  // cauces hundidos (Río de las Minas canalizado, zanjones) y barandas de puentes
  buildRivers(M);
  // mobiliario urbano observado en Street View: postes con cables y luminarias (barrios),
  // faroles negros de fierro y basureros cilíndricos negros (centro)
  buildStreetFurniture(M);
  // semáforos, PARE y pasos de cebra (OSM)
  buildSignals();
  // carteles flotantes de lugares importantes
  const TOP = new Set(["museo", "hito", "mirador", "palacio", "monumento", "mall", "estadio", "cementerio", "hospital", "gobierno"]);
  for (const p of M.pois || []) {
    if (!p.n || !TOP.has(p.c)) continue;
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
    const g = cv.getContext("2d");
    g.font = "bold 40px Arial"; const w = Math.min(500, g.measureText(p.n).width + 40);
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect((512 - w) / 2, 14, w, 64);
    g.fillStyle = "#ffd84a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.n, 256, 47, 480);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, fog: false }));
    s.scale.set(16, 3, 1); s.position.set(p.x, 16 + H(p.x, p.y), p.y); s.visible = false; scene.add(s);
    labels.push(s);
  }

  // jugador: humano articulado
  pedMesh = makeHuman({ jacket: "#2c4a7a", pants: "#2b3442", hair: "#2a1d14", skin: "#d6a07c", beanie: "#b33a2e" });
  scene.add(pedMesh);
  buildVidaAmbiental();
  // gancho para ciudad_extra.js (hitos y detalles extra de Punta Arenas, mantenido por el agente de ciudad)
  for (const f of window.EXTRAS3D || []) { try { f({ THREE, scene, M, H, registrar, fusionar, MATS_LAMP, humano }); } catch (e) { console.error("EXTRAS3D", e); } } // bencineras, etc.
  aplicarCalidad(); prepararPost().catch(e => console.warn("postproceso no disponible", e));
  if (window.CIUDAD_EXTRA) { try { window.CIUDAD_EXTRA({ THREE, scene, M, H, Geo, COL, flatPoly, ribbon, densify, extruirConFachada, texFachada, texArcos, texMuro, aTex, MATS_NIEVE, MATS_LAMP, makeHuman }); } catch (e) { console.error("CIUDAD_EXTRA", e); } }
  built = true;
  cargarPersonas(THREE).then(() => { for (const [p, mm] of genteMeshes) { scene.remove(mm); liberar(mm); } genteMeshes.clear();
    for (const [p, mm] of pedMeshes) { scene.remove(mm); liberar(mm); } pedMeshes.clear(); if (pedMesh) pedMesh.userData.ropaV = -1; console.log("personas Quaternius listas"); })
    .catch(e => console.warn("personas Quaternius no cargaron; sigo con las simples", e));
}
// ------------------------------------------------------------------ marcadores de lugares (estilo GTA): anillo en el suelo,
// haz de luz y cartel flotante. Cualquier script agrega {x, z, col, txt} a window.MARCADORES (se toman los nuevos solos).
const marcas = []; let letreros = 0;
// ---------------------------------------------------------------- objetos para pegar (armas.js): modelos, en el suelo y en la mano
// Modelados a escala real (m), a lo largo de +Y desde el mango (la mano en y = 0).
function modeloArma(tipo) {
  const g = new THREE.Group();
  const madera = geo("mArmMad", () => new THREE.MeshStandardMaterial({ color: "#9a7046", roughness: 0.7 })), acero = geo("mArmAce", () => new THREE.MeshStandardMaterial({ color: "#b8bcc2", metalness: 1, roughness: 0.28 }));
  const negro = geo("mArmNeg", () => new THREE.MeshStandardMaterial({ color: "#16161a", roughness: 0.5 })), rojo = geo("mArmRoj", () => new THREE.MeshStandardMaterial({ color: "#b0261c", roughness: 0.4 }));
  const m = (gm, mat, x, y, z) => { const me = new THREE.Mesh(gm, mat); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  if (tipo === "palo") { m(geo("aPalo", () => new THREE.CylinderGeometry(0.035, 0.022, 0.9, 10).translate(0, 0.38, 0)), madera, 0, 0, 0); m(geo("aPaloP", () => new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8)), negro, 0, -0.04, 0); }
  if (tipo === "pala") { m(geo("aPalaM", () => new THREE.CylinderGeometry(0.018, 0.018, 0.95, 8).translate(0, 0.4, 0)), madera, 0, 0, 0);
    m(geo("aPalaH", () => new THREE.BoxGeometry(0.26, 0.3, 0.012).translate(0, 1.02, 0)), acero, 0, 0, 0); m(geo("aPalaC", () => new THREE.CylinderGeometry(0.025, 0.02, 0.1, 8).translate(0, 0.84, 0)), acero, 0, 0, 0);
    m(geo("aPalaG", () => new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.07, 0)), negro, 0, 0, 0); }
  if (tipo === "martillo") { m(geo("aMarM", () => new THREE.CylinderGeometry(0.016, 0.014, 0.32, 8).translate(0, 0.1, 0)), madera, 0, 0, 0); m(geo("aMarP", () => new THREE.CylinderGeometry(0.019, 0.019, 0.1, 8)), rojo, 0, -0.02, 0);
    m(geo("aMarC", () => new THREE.BoxGeometry(0.15, 0.04, 0.04).translate(0.02, 0.27, 0)), acero, 0, 0, 0); m(geo("aMarU", () => new THREE.BoxGeometry(0.06, 0.03, 0.03).rotateZ(0.5).translate(-0.08, 0.28, 0)), acero, 0, 0, 0); }
  if (tipo === "cuchillo") { m(geo("aCuM", () => new THREE.BoxGeometry(0.022, 0.11, 0.016)), negro, 0, 0, 0);
    const hoja = new THREE.Shape(); hoja.moveTo(-0.012, 0); hoja.lineTo(0.016, 0); hoja.lineTo(0.012, 0.15); hoja.lineTo(-0.012, 0.2); hoja.closePath();
    m(geo("aCuH", () => new THREE.ExtrudeGeometry(hoja, { depth: 0.003, bevelEnabled: false }).translate(0, 0.055, -0.0015)), acero, 0, 0, 0); }
  return g;
}
const recog = new Map(); let armaEnMano = null, armaTipo = null;
function updateArmas(t) {
  for (const o of window.RECOGIBLES || []) { let g = recog.get(o);
    if (!g) { g = modeloArma(o.tipo); g.rotation.set(0, o.a, Math.PI / 2); g.position.set(o.x, H(o.x, o.z) + 0.06, o.z);
      const brillo = new THREE.Mesh(geo("aBrillo", () => new THREE.RingGeometry(0.35, 0.5, 24).rotateX(-Math.PI / 2)), geo("aBrilloM", () => new THREE.MeshBasicMaterial({ color: "#ffd84a", transparent: true, opacity: 0.55, depthWrite: false })));
      brillo.position.set(o.x, H(o.x, o.z) + 0.03, o.z); g.userData.brillo = brillo; scene.add(g, brillo); recog.set(o, g); }
    g.userData.brillo.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
  }
  for (const [o, g] of recog) if (o.quitar) { scene.remove(g, g.userData.brillo); recog.delete(o); }
  // en la mano del jugador
  const tipo = window.ARMAS && ARMAS.actual !== "mano" ? ARMAS.actual : null;
  if (tipo !== armaTipo && pedMesh && pedMesh.userData.antebrazo) {
    if (armaEnMano) armaEnMano.parent.remove(armaEnMano); armaEnMano = null; armaTipo = tipo;
    if (tipo) { armaEnMano = modeloArma(tipo); if (pedMesh.userData.esQ) { armaEnMano.position.set(0, 0.08, 0.03); armaEnMano.rotation.set(Math.PI / 2, 0, 0); } else { armaEnMano.position.set(0.03, -0.35, 0); armaEnMano.rotation.set(0, 0, -2.65); } pedMesh.userData.antebrazo.add(armaEnMano); } // apunta hacia abajo y un poco adelante; al pegar el brazo lo levanta
  }
}
// objetos de los trabajos del Muro Austral (pololos.js): leña, muralla rayada, refri/carga del flete, nieve
const objMis = new Map();
function updateObjetos() {
  for (const o of window.OBJETOS_MISION || []) {
    let g = objMis.get(o);
    if (o.quitar) { if (g) { scene.remove(g); liberar(g); objMis.delete(o); } continue; }
    if (!g) { g = new THREE.Group(); const y = H(o.x, o.z), fx = Math.cos(o.a), fz = Math.sin(o.a); // o.a apunta hacia la casa
      const px = o.x - fz * 2.2 + fx * 0.6, pz = o.z + fx * 2.2 + fz * 0.6; g.position.set(px, H(px, pz), pz); g.rotation.y = -o.a; // al lado del marcador, en la vereda
      if (o.tipo === "lena") { const mad = new THREE.MeshStandardMaterial({ color: "#8a6a44", roughness: 0.9 }), corte = new THREE.MeshStandardMaterial({ color: "#d8b884", roughness: 0.9 });
        const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.5, 12), [mad, corte, corte]); tronco.position.set(-0.6, 0.25, 0); g.add(tronco);
        g.userData.lenos = []; for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.7, 7), [mad, corte, corte]); l.rotation.z = Math.PI / 2;
          l.position.set(0.4 + (i % 5) * 0.03, 0.12 + Math.floor(i / 5) * 0.21, -0.6 + (i % 5) * 0.26); g.add(l); g.userData.lenos.push(l); }
        g.userData.partida = []; for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.09), corte); l.position.set(-0.1 + (i % 4) * 0.12, 0.05 + Math.floor(i / 4) * 0.09, 0.7 + (i % 3) * 0.05); l.visible = false; g.add(l); g.userData.partida.push(l); } }
      if (o.tipo === "muralla") { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const x = cv.getContext("2d");
        const cols = ["#e8343a", "#1f6bff", "#111", "#2fbf4a", "#ff9a1a"]; x.lineWidth = 7; x.lineCap = "round";
        for (let i = 0; i < 9; i++) { x.strokeStyle = cols[i % 5]; x.beginPath(); x.moveTo(Math.random() * 256, Math.random() * 128); for (let k = 0; k < 4; k++) x.quadraticCurveTo(Math.random() * 256, Math.random() * 128, Math.random() * 256, Math.random() * 128); x.stroke(); }
        x.fillStyle = "#111"; x.font = "bold 40px Impact, Arial"; x.fillText(["CHORO 13", "LA BANDA", "PA CTM", "TOXIC"][Math.random() * 4 | 0], 30, 80);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
        const muro = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.9, 4), new THREE.MeshStandardMaterial({ color: "#e7e2d6", roughness: 0.95 })); muro.position.set(1.2, 0.95, 0); g.add(muro);
        const graf = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.8), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); graf.rotation.y = -Math.PI / 2; graf.position.set(1.09, 0.95, 0); g.add(graf); g.userData.graf = graf;
        const tarro = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 10), new THREE.MeshStandardMaterial({ color: "#f2f2f2" })); tarro.position.set(0.5, 0.15, 1.4); g.add(tarro); }
      if (o.tipo === "flete") { const ref = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.75, 0.7), new THREE.MeshStandardMaterial({ color: "#f0f0ee", roughness: 0.35, metalness: 0.2 })); ref.position.y = 0.875; g.add(ref);
        for (let i = 0; i < 3; i++) { const caja = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: "#b08a5a", roughness: 0.9 })); caja.position.set(0.9, 0.2 + (i === 2 ? 0.4 : 0), -0.3 + (i % 2) * 0.55); g.add(caja); } }
      if (o.tipo === "nieve") { const n = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f4f7fb", roughness: 0.95 })); n.scale.set(1.8, 0.5, 2.2); g.add(n); g.userData.nieve = n; }
      scene.add(g); objMis.set(o, g); }
    const p = Math.min(1, o.prog || 0), u = g.userData;
    if (u.lenos) { const k = Math.round(p * 14); u.lenos.forEach((l, i) => l.visible = i >= k); u.partida.forEach((l, i) => l.visible = i < k); }
    if (u.graf) u.graf.material.opacity = 1 - p;
    if (u.nieve) u.nieve.scale.y = 0.5 * (1 - p) + 0.02;
  }
}
// marcas de derrape (derrape.js llena window.MARCAS): un quad por segmento, buffer circular, solo se escriben los nuevos
let skid = null, skidN = 0;
function updateSkid() {
  const MK = window.MARCAS; if (!MK) return;
  if (!skid) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MK.N * 18), 3).setUsage(THREE.DynamicDrawUsage));
    skid = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#121212", transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 }));
    skid.frustumCulled = false; scene.add(skid); }
  if (MK.n === skidN) return;
  const P = skid.geometry.attributes.position.array, S = MK.seg;
  for (let n = Math.max(skidN, MK.n - MK.N); n < MK.n; n++) { const i = n % MK.N, k = i * 5, x0 = S[k], z0 = S[k + 1], x1 = S[k + 2], z1 = S[k + 3], w = S[k + 4] / 2;
    const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w, nz = (x1 - x0) / L * w, y0 = H(x0, z0) + 0.035, y1 = H(x1, z1) + 0.035, o = i * 18;
    P.set([x0 + nx, y0, z0 + nz, x0 - nx, y0, z0 - nz, x1 + nx, y1, z1 + nz, x0 - nx, y0, z0 - nz, x1 - nx, y1, z1 - nz, x1 + nx, y1, z1 + nz], o); }
  skidN = MK.n; skid.geometry.attributes.position.needsUpdate = true; skid.geometry.setDrawRange(0, Math.min(MK.n, MK.N) * 6);
}
// ------------------------------------------------------------------ sangre: decals de sangre en el suelo
// window.sangrar(x, y, fuerza) la llaman vida.js (atropellos, disparos de Carabineros), combate.js y pelea.js
// (golpes) cada vez que un golpe/disparo/atropello pega de verdad. fuerza 0-1: más fuerza = mancha más grande.
// Buffer FIFO en window.SANGRE (cap SANGRE_N); se reconstruye entero cada vez que cambia (es poco frecuente: no
// pasa cada cuadro como las marcas de derrape, así que no hace falta el truco de "solo escribir lo nuevo").
const SANGRE_N = 220;
let sangreIM = null, sangreTex = null, sangreLen = -1;
window.sangrar = function (x, y, fuerza = 0.5) {
  const S = window.SANGRE = window.SANGRE || [];
  S.push({ x, y, f: Math.max(0.15, Math.min(1, fuerza)), r: Math.random() * Math.PI * 2 });
  if (S.length > SANGRE_N) S.shift();
};
function texSangre() {
  if (sangreTex) return sangreTex;
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128; const g = cv.getContext("2d");
  let k = 11; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, d = rnd() * 36, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rad = 7 + rnd() * 24;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad); grad.addColorStop(0, `rgba(96,6,6,${0.88 - rnd() * 0.2})`); grad.addColorStop(1, "rgba(96,6,6,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
  for (let i = 0; i < 4; i++) { const a = rnd() * Math.PI * 2, x0 = 64 + Math.cos(a) * 18, y0 = 64 + Math.sin(a) * 18; // hilos de goteo
    g.strokeStyle = "rgba(76,4,4,.75)"; g.lineWidth = 2 + rnd() * 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * (28 + rnd() * 26), y0 + Math.sin(a) * (28 + rnd() * 26)); g.stroke(); }
  sangreTex = new THREE.CanvasTexture(cv); sangreTex.colorSpace = THREE.SRGBColorSpace; return sangreTex;
}
function updateSangre() {
  const S = window.SANGRE; if (!S) return;
  if (!sangreIM) { const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: texSangre(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    sangreIM = new THREE.InstancedMesh(geo, mat, SANGRE_N); sangreIM.frustumCulled = false; scene.add(sangreIM); }
  if (S.length === sangreLen) return; sangreLen = S.length;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), esc = new THREE.Vector3();
  for (let i = 0; i < S.length; i++) { const d = S[i]; e.set(0, d.r, 0); q.setFromEuler(e); v.set(d.x, H(d.x, d.y) + 0.02, d.y);
    const s = 0.6 + d.f * 1.5; esc.set(s, 1, s); M.compose(v, q, esc); sangreIM.setMatrixAt(i, M); }
  sangreIM.count = S.length; sangreIM.instanceMatrix.needsUpdate = true;
}
function updateMarcadores(t) {
  const L = window.MARCADORES || [];
  while (marcas.length < L.length) {
    const d = L[marcas.length], col = COL(d.col || "#ffd84a"), y = H(d.x, d.z), g = new THREE.Group();
    const anillo = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6, 24, 1, true).translate(0, 3, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; const gx = cv.getContext("2d");
    gx.font = "900 54px Arial Black, Arial"; gx.textAlign = "center"; gx.textBaseline = "middle"; gx.lineWidth = 10; gx.strokeStyle = "#000"; gx.strokeText(d.txt || "", 256, 50); gx.fillStyle = d.col || "#ffd84a"; gx.fillText(d.txt || "", 256, 50);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const cartel = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false })); cartel.scale.set(8, 1.5, 1); cartel.position.y = 7.2;
    g.add(anillo, haz, cartel); g.position.set(d.x, y + 0.05, d.z); scene.add(g); marcas.push({ g, cartel, haz, d });
  }
  // letreros de tiendas (window.LETREROS: {x, z, a, txt, bg, fg}): tótem con dos patas y caja iluminada de noche
  const LT = window.LETREROS || [];
  while (letreros < LT.length) { const d = LT[letreros++], y = H(d.x, d.z), g = new THREE.Group();
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 160; const gx = cv.getContext("2d");
    gx.fillStyle = d.bg; gx.fillRect(0, 0, 512, 160); gx.fillStyle = d.fg; gx.font = "900 78px Arial Black, Arial"; gx.textAlign = "center"; gx.textBaseline = "middle"; gx.fillText(d.txt, 256, 84, 480);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }); MATS_LAMP.push(mat);
    const caja = new THREE.Mesh(geo("cajaLet", () => new THREE.BoxGeometry(0.3, 1.2, 3.5)), plasticMat); caja.position.y = 3.9; g.add(caja);
    for (const sd of [1, -1]) { const cara = new THREE.Mesh(geo("caraLet", () => new THREE.PlaneGeometry(3.4, 1.1)), mat); cara.rotation.y = sd * Math.PI / 2; cara.position.set(sd * 0.16, 3.9, 0); g.add(cara);
      const pa = new THREE.Mesh(geo("pataLet", () => new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8).translate(0, 1.7, 0)), plasticMat); pa.position.z = sd * 1.2; g.add(pa); }
    g.position.set(d.x, y, d.z); g.rotation.y = -d.a; scene.add(g); }
  const cp = camera.position;
  for (const m of marcas) { const dd = Math.hypot(m.d.x - cp.x, m.d.z - cp.z); m.g.visible = dd < 650 && !m.d.oculto; if (!m.g.visible) continue;
    m.haz.visible = dd > 5; // desde adentro del haz se teñía toda la pantalla
    m.cartel.position.y = 7.2 + Math.sin(t * 2 + m.d.x) * 0.25; const k = Math.max(1, dd / 60); m.cartel.scale.set(8 * k, 1.5 * k, 1); }
}

// ------------------------------------------------------------------ cipreses macrocarpa de la Plaza de Armas
// Street View: troncos muy gruesos y cortos que se abren en ramas grandes; copa ancha, irregular, aplanada y muy oscura.
// ------------------------------------------------------------------ árboles de Magallanes (procedurales)
// Especies: lenga, ñirre (bajo, torcido, copa en bandera hacia el este), coigüe de Magallanes (perenne, oscuro y alto),
// ciprés de calles/avenidas (cónico) y macrocarpa centenaria de la Plaza de Armas. Cada árbol: tronco curvo con corteza,
// ramas primarias y secundarias, y racimos de hojas en tarjetas con canal alfa (atlas único: corteza | hojas | agujas).
// Viento en el shader (sin mover la posición del árbol: colisiones y suelo intactos): flexión de tronco/copa, balanceo de
// ramas y vibración de hojas, según la intensidad y dirección de `wind` (game.js). Dos niveles de detalle (cerca / lejos).
const ARB_U = { uT: { value: 0 }, uW: { value: 0.5 }, uDir: { value: new THREE.Vector2(1, 0) }, uOtono: { value: 0 } };
window.ARBOLES = { get otono() { return ARB_U.uOtono.value; }, set otono(v) { ARB_U.uOtono.value = Math.max(0, Math.min(1, v)); } };
{ const m = new Date().getMonth(); ARB_U.uOtono.value = m >= 2 && m <= 4 ? 0.85 : m === 5 ? 0.4 : 0; } // marzo-mayo: otoño austral
function atlasArboles() {
  const cv = document.createElement("canvas"); cv.width = 768; cv.height = 256; const g = cv.getContext("2d"), R = rng(4242);
  // corteza (opaca): fondo claro (se tiñe por especie) con vetas verticales y grietas
  g.fillStyle = "#d9d2c8"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const x = R() * 256, w = 1 + R() * 3, v = 150 + R() * 90 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 16})`; g.fillRect(x, 0, w, 256); }
  for (let i = 0; i < 420; i++) { const v = 90 + R() * 70 | 0; g.fillStyle = `rgba(${v},${v - 10},${v - 20},.8)`; g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 4 + R() * 14); }
  // hojas anchas (lenga/ñirre/coigüe): racimo redondeado con huecos, hojitas elípticas aserradas y ramillas
  g.fillStyle = "rgba(170,200,130,0.03)"; g.fillRect(256, 0, 256, 256); g.fillStyle = "rgba(160,190,130,0.03)"; g.fillRect(512, 0, 256, 256); // color casi invisible: los mipmaps no oscurecen el borde
  g.save(); g.translate(384, 128);
  g.strokeStyle = "rgba(90,70,50,.9)"; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = R() * 6.28; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(Math.cos(a) * 40, 20 + Math.sin(a) * 30, Math.cos(a) * 95, Math.sin(a) * 85); g.stroke(); }
  for (let i = 0; i < 520; i++) { const rr = Math.sqrt(R()) * 118, a = R() * 6.28, x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.92; if (R() < 0.12 * rr / 118) continue;
    const v = R(), col = `rgb(${170 + v * 60 | 0},${200 + v * 50 | 0},${120 + v * 50 | 0})`; g.fillStyle = col; g.save(); g.translate(x, y); g.rotate(R() * 6.28);
    g.beginPath(); g.ellipse(0, 0, 5 + R() * 5, 2.6 + R() * 2.2, 0, 0, 6.28); g.fill(); g.fillStyle = "rgba(60,80,30,.35)"; g.fillRect(-4, -0.4, 8, 0.8); g.restore(); }
  g.restore();
  // agujas/escamas de conífera: abanicos de ramillas desde un eje central
  g.save(); g.translate(640, 128);
  for (let k = 0; k < 26; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.6, L = 40 + R() * 70; g.strokeStyle = "rgba(120,100,70,.8)"; g.lineWidth = 1.5; const ex = Math.cos(a) * L, ey = Math.sin(a) * L + 50;
    g.beginPath(); g.moveTo(0, 60); g.lineTo(ex, ey); g.stroke();
    for (let j = 0; j < 30; j++) { const t = R(), px = ex * t, py = 60 + (ey - 60) * t, b = a + (R() - 0.5) * 1.6, l2 = 6 + R() * 12, v = R();
      g.strokeStyle = `rgb(${150 + v * 60 | 0},${185 + v * 50 | 0},${120 + v * 40 | 0})`; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l2, py + Math.sin(b) * l2); g.stroke(); } }
  g.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
}
const ESPECIES = {
  lenga: { alto: [9, 13], rT: [0.26, 0.36], prim: [6, 8], ang: [0.75, 1.05], largo: 0.5, sec: 2, hoja: 1.9, nCl: 5, copa: 0.38, curv: 0.12, bandera: 0.15, corteza: "#6b5a4a", follaje: "#6f9a3c", cad: 1 },
  nirre: { alto: [5, 7.5], rT: [0.16, 0.24], prim: [4, 6], ang: [0.9, 1.3], largo: 0.62, sec: 2, hoja: 1.4, nCl: 4, copa: 0.3, curv: 0.35, bandera: 0.5, tallos: 2, corteza: "#7a6f63", follaje: "#839a42", cad: 1 },
  coigue: { alto: [12, 17], rT: [0.34, 0.48], prim: [7, 9], ang: [0.55, 0.8], largo: 0.4, sec: 2, hoja: 2.0, nCl: 5, copa: 0.3, curv: 0.07, bandera: 0.08, corteza: "#4e4038", follaje: "#3f6131", cad: 0 },
  cipres: { conifera: true, alto: [10, 15], rT: [0.24, 0.34], ancho: 0.28, corteza: "#6a4a35", follaje: "#3c5e33" },
  macro: { conifera: true, alto: [14, 18], rT: [0.6, 0.8], ancho: 0.55, plana: true, corteza: "#6a5644", follaje: "#33532d" },
};
function geoArbol(E, seed, lejos) {
  const R = rng(seed), P = [], N = [], UV = [], C = [], F = [], HJ = [], T = new THREE.Color(), U = new THREE.Vector3(0, 1, 0);
  const alto = E.alto[0] + R() * (E.alto[1] - E.alto[0]), rT = E.rT[0] + R() * (E.rT[1] - E.rT[0]), cB = new THREE.Color(E.corteza), cF = new THREE.Color(E.follaje);
  const flex = (y, extra = 0) => Math.min(1.2, Math.max(0, y / alto) + extra);
  const pushV = (p, n, u, v, col, f, h) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); UV.push(u, v); C.push(col.r, col.g, col.b); F.push(f); HJ.push(h); };
  // tubo cónico curvo: corteza (u en 0..0.33 del atlas)
  function tubo(p0, dir, len, r0, r1, curv, lados, segs, f0, df) {
    const d = dir.clone().normalize(), b = new THREE.Vector3(R() - 0.5, 0, R() - 0.5).normalize().multiplyScalar(curv * len), anillos = [];
    for (let s = 0; s <= segs; s++) { const t = s / segs, c = p0.clone().addScaledVector(d, len * t).addScaledVector(b, t * t), tg = d.clone().multiplyScalar(len).addScaledVector(b, 2 * t).normalize();
      const n1 = new THREE.Vector3().crossVectors(tg, Math.abs(tg.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : U).normalize(), n2 = new THREE.Vector3().crossVectors(tg, n1), r = r0 + (r1 - r0) * t, ring = [];
      for (let k = 0; k <= lados; k++) { const a = k / lados * 6.2832, n = n1.clone().multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)); ring.push([c.clone().addScaledVector(n, r), n, k / lados, t * len / 2.5]); }
      anillos.push([ring, f0 + df * t, c]); }
    const sh = 0.85 + R() * 0.3; T.copy(cB).multiplyScalar(sh);
    for (let s = 0; s < segs; s++) { const [A, fa] = anillos[s], [B, fb] = anillos[s + 1];
      for (let k = 0; k < lados; k++) { const q = [[A[k], fa], [A[k + 1], fa], [B[k + 1], fb], [B[k], fb]], uu = (x) => 0.005 + x * 0.32;
        for (const i of [0, 1, 2, 0, 2, 3]) { const [[p, n, u, v], f] = q[i]; pushV(p, n, uu(u), v, T, flex(p.y, f), 0); } } }
    return anillos[segs][2];
  }
  // tarjeta de follaje (u en la franja de hojas 0.34..0.66 o agujas 0.67..1)
  function tarjeta(c, s, centro, hoja, conif, ladeo = 0) {
    const n0 = c.clone().sub(centro).setY(0).normalize().multiplyScalar(0.7).add(new THREE.Vector3(0, 0.75, 0)).normalize();
    const a1 = new THREE.Vector3(R() - 0.5, (R() - 0.5) * 0.6 + ladeo, R() - 0.5).normalize(), a2 = new THREE.Vector3().crossVectors(a1, new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize()).normalize();
    const u0 = conif ? 0.672 : 0.338, u1 = conif ? 0.995 : 0.662, v = (R() - 0.5) * 0.16; T.copy(cF).multiplyScalar(0.88 + R() * 0.24).offsetHSL(v * 0.12, 0, 0);
    const p = [c.clone().addScaledVector(a1, -s).addScaledVector(a2, -s), c.clone().addScaledVector(a1, s).addScaledVector(a2, -s), c.clone().addScaledVector(a1, s).addScaledVector(a2, s), c.clone().addScaledVector(a1, -s).addScaledVector(a2, s)];
    const uv = [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], f = flex(c.y, 0.15);
    for (const i of [0, 1, 2, 0, 2, 3]) pushV(p[i], n0, uv[i][0], uv[i][1], T, f, hoja);
  }
  const base = new THREE.Vector3(0, -0.4, 0), eje = (y) => new THREE.Vector3(0, y, 0), hojaV = E.cad ? 1 : 0.6;
  if (E.conifera) {
    const yT = tubo(base, new THREE.Vector3(0.02, 1, 0), alto * 0.92, rT, rT * 0.18, 0.03, lejos ? 4 : 7, lejos ? 1 : 4, 0, 0);
    if (!lejos) tubo(base, new THREE.Vector3(0, 1, 0), 0.9, rT * 1.5, rT, 0, 7, 1, 0, 0); // base ensanchada
    const pisos = lejos ? 4 : E.plana ? 7 : 11, ini = E.plana ? 0.32 : 0.12;
    for (let i = 0; i < pisos; i++) { const t = i / (pisos - 1), y = alto * (ini + (0.98 - ini) * t), anchoP = alto * E.ancho * (E.plana ? (0.75 + 0.35 * Math.sin(t * 2.6)) : (1 - t * 0.92) + 0.08), n = lejos ? 3 : Math.max(3, Math.round(6 * (1 - t * 0.5)));
      for (let k = 0; k < n; k++) { const a = k / n * 6.28 + R() * 0.8 + i, r = anchoP * (0.45 + R() * 0.4), c = new THREE.Vector3(Math.cos(a) * r, y + (R() - 0.5) * 0.6, Math.sin(a) * r);
        if (!lejos && r > 0.8) tubo(eje(y - 0.3), c.clone().sub(eje(y - 0.3)), c.distanceTo(eje(y - 0.3)) * 0.85, rT * 0.22, 0.03, 0.15, 4, 1, 0, 0.1);
        tarjeta(c, (lejos ? 1.5 : 0.75) * Math.max(0.8, anchoP * 0.45), eje(y), 0.6, true, -0.3);
        if (!lejos) tarjeta(c.clone().multiplyScalar(0.6).setY(c.y + 0.4), Math.max(0.8, anchoP * 0.45), eje(y), 0.6, true, 0.2); } }
  } else {
    const tallos = E.tallos && R() < 0.7 ? E.tallos : 1;
    for (let tl = 0; tl < tallos; tl++) {
      const dT = new THREE.Vector3(E.bandera * 0.35 + (tallos > 1 ? (tl ? 0.25 : -0.2) : 0), 1, (R() - 0.5) * 0.15), hT = alto * (tl ? 0.8 : 1);
      const top = tubo(base, dT, hT * 0.72, rT * (tl ? 0.75 : 1), rT * 0.35, E.curv, lejos ? 4 : 7, lejos ? 1 : 5, 0, 0);
      const dirT = top.clone().sub(base).normalize(), nP = lejos ? 3 : E.prim[0] + Math.floor(R() * (E.prim[1] - E.prim[0] + 1));
      for (let i = 0; i < nP; i++) { const t = E.copa + (0.95 - E.copa) * (i / Math.max(1, nP - 1)), p0 = base.clone().lerp(top, t), az = i * 2.4 + R() * 0.7, el = E.ang[0] + R() * (E.ang[1] - E.ang[0]);
        const d = new THREE.Vector3(Math.cos(az) * Math.sin(el) + E.bandera, Math.cos(el) + 0.1, Math.sin(az) * Math.sin(el)).normalize(), L = hT * E.largo * (1.05 - t * 0.45) * (0.8 + R() * 0.4);
        const fin = tubo(p0, d, L, rT * 0.42 * (1 - t * 0.4), rT * 0.08, E.curv * 1.5, lejos ? 3 : 5, lejos ? 1 : 3, 0, 0.12);
        const tips = [fin];
        if (!lejos) for (let s = 0; s < E.sec; s++) { const q0 = p0.clone().lerp(fin, 0.45 + 0.4 * R()), d2 = d.clone().add(new THREE.Vector3(R() - 0.5, R() * 0.6, R() - 0.5)).normalize();
          tips.push(tubo(q0, d2, L * (0.38 + R() * 0.2), rT * 0.14, 0.025, 0.2, 4, 2, 0.08, 0.12)); }
        for (const tp of tips) { const nC = lejos ? 1 : E.nCl; for (let c = 0; c < nC; c++) { const cc = tp.clone().add(new THREE.Vector3((R() - 0.5) * 1.6, (R() - 0.3) * 1.0, (R() - 0.5) * 1.6)); tarjeta(cc, E.hoja * (lejos ? 1.6 : 0.42 + R() * 0.22), dirT.clone().multiplyScalar(cc.y), hojaV, false); } } }
      const cima = top.clone().add(new THREE.Vector3(E.bandera * 0.8, 0.6, 0)); for (let c = 0; c < (lejos ? 1 : 4); c++) tarjeta(cima.clone().add(new THREE.Vector3((R() - 0.5) * 1.6, R() * 0.8, (R() - 0.5) * 1.6)), E.hoja * (lejos ? 1.6 : 0.55), base, hojaV, false);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aFlex", new THREE.Float32BufferAttribute(F, 1)); g.setAttribute("aHoja", new THREE.Float32BufferAttribute(HJ, 1));
  g.computeBoundingSphere(); return g;
}
function materialArboles(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, ARB_U);
    sh.vertexShader = "attribute float aFlex; attribute float aHoja; uniform float uT; uniform float uW; uniform vec2 uDir; varying float vCad; varying float vHoja;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 wl = vec3(uDir.x, 0.0, uDir.y); vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz; wl = normalize(transpose(mat3(instanceMatrix)) * wl);
      #endif
      float fase = dot(ip.xz, vec2(0.031, 0.027)), raf = 0.62 + 0.38 * sin(uT * 0.85 + fase * 3.0) * sin(uT * 0.33 + fase);
      float fl = aFlex * aFlex;
      transformed += wl * fl * uW * (0.42 + 0.22 * sin(uT * 1.5 + fase * 5.0)) * raf;              // tronco y copa: flexión lenta
      transformed += wl * aFlex * uW * 0.14 * sin(uT * 3.2 + fase * 7.0 + position.y * 0.7) * raf; // ramas: balanceo
      transformed.y -= fl * uW * 0.07;
      transformed += aHoja * uW * 0.07 * vec3(sin(uT * 11.0 + position.x * 4.0 + fase * 13.0), 0.6 * sin(uT * 13.0 + position.z * 5.0), cos(uT * 12.0 + position.y * 4.0)); // hojas: vibración
      vCad = step(0.9, aHoja); vHoja = step(0.3, aHoja);`);
    sh.fragmentShader = "uniform float uOtono; varying float vCad; varying float vHoja;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(2.15, 0.72, 0.26) + vec3(0.09, 0.01, 0.0), uOtono * vCad);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * 0.07 * vHoja; // luz que pasa entre las hojas`); };
  m.customProgramCacheKey = () => "arbolesMagallanes";
  return m;
}

function macrocarpas() {
  const out = [];
  for (let v = 0; v < 3; v++) {
    const R = rng(71 + v * 13), partes = [], corteza = COL("#6a5644"), corteza2 = COL("#594838");
    const tr = new THREE.CylinderGeometry(0.52, 0.82, 5.2, 9); tr.translate(0, 2.6, 0); partes.push([tr, corteza]);
    const rz = new THREE.CylinderGeometry(0.82, 1.2, 0.7, 9); rz.translate(0, 0.35, 0); partes.push([rz, corteza2]); // raíces: base ensanchada
    const nR = 4 + v, blobs = [];
    for (let k = 0; k < nR; k++) { // ramas gruesas que salen abiertas desde ~4,5 m
      const a = k / nR * Math.PI * 2 + R() * 0.7, incl = 0.55 + R() * 0.35, L = 4.2 + R() * 2.2;
      const rg = new THREE.CylinderGeometry(0.2, 0.42, L, 6); rg.translate(0, L / 2, 0);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 4.3 + R() * 0.6, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, -incl, "YXZ")), _UNO);
      partes.push([rg, corteza2, m]);
      const punta = new THREE.Vector3(0, L, 0).applyMatrix4(m); blobs.push([punta.x * 1.05, punta.y + 0.6, punta.z * 1.05, 2.9 + R() * 1.3]);
    }
    blobs.push([R() - 0.5, 10.6 + R() * 1.2, R() - 0.5, 4.2 + R() * 0.8], [(R() - 0.5) * 4, 12.6 + R(), (R() - 0.5) * 4, 2.8 + R() * 0.8]);
    for (let k = 0; k < 3; k++) { const a = R() * 6.28, d = 3 + R() * 2.5; blobs.push([Math.cos(a) * d, 8 + R() * 2.5, Math.sin(a) * d, 2.4 + R() * 1.1]); }
    for (const [bx, by, bz, br] of blobs) { // masas de follaje deformadas (no esferas perfectas)
      const ig = new THREE.IcosahedronGeometry(br, 1), pa = ig.attributes.position, sy = 0.62 + R() * 0.2, f1 = 1.3 + R() * 2, f2 = 1.1 + R() * 2;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), d = 1 + 0.2 * Math.sin(x * f1 + z * 1.7) * Math.cos(y * f2 + x) + 0.1 * Math.sin((x + y - z) * 3.1);
        pa.setXYZ(i, x * d, y * d * sy, z * d); }
      const tono = 0.78 + R() * 0.42;
      partes.push([ig, COL("#345a36").multiplyScalar(tono), mT(bx, by, bz)]);
    }
    const g = fusionar(partes), ca = g.attributes.color, pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > 5.5) { const k = 0.8 + 0.35 * Math.min(1, (y - 5.5) / 8); ca.setXYZ(i, ca.getX(i) * k, ca.getY(i) * k, ca.getZ(i) * k); } } // más oscuro por debajo
    g.deleteAttribute("normal"); g.computeVertexNormals(); out.push(g);
  }
  return out;
}
// MOTOR: lo eliminado (o restaurado) en el modo editor se refleja en 3D sin recargar.
// reconstruirBloque(x, z): rehace edificios y árboles del bloque de 400 m que contiene el punto.
// sincronizarBorrados(): busca edificios con __borrado cambiado y árboles movidos (t[0] = 1e7) y rehace solo esos bloques.
function reconstruirBloque(x, z) {
  if (!built) return false; const k = Math.floor(x / CELDA) + "," + Math.floor(z / CELDA);
  construirBloque(k); construirArboles(k); actualizarVisibles(0, true); return true;
}
function sincronizarBorrados() {
  if (!built) return 0; const kb = new Set(), ka = new Set();
  for (const b of window.MAP.buildings) if (b.__b3d !== undefined && b.__b3d !== !!b.__borrado) kb.add(b.__k);
  for (const t of window.MAP.trees || []) if (t.__d3 !== undefined && t.__d3 !== (t[0] !== t.__x0)) ka.add(t.__k);
  for (const k of kb) construirBloque(k); for (const k of ka) construirArboles(k);
  if (kb.size + ka.size) actualizarVisibles(0, true);
  return kb.size + ka.size;
}

// ------------------------------------------------------------------ Monumento a Magallanes (Plaza de Armas)
// Fotos: escalinata octogonal de granito gris; base con figuras indígenas sentadas en las esquinas;
// pedestal alto de bronce oscuro; arriba Magallanes de pie sobre una proa con cañón. ~10 m en total.
function monumentoMagallanes(x, z) {
  const g = new THREE.Group();
  const granite = new THREE.MeshStandardMaterial({ color: "#8d8f92", roughness: 0.85 });
  const bronze = new THREE.MeshStandardMaterial({ color: "#3d3b2f", metalness: 0.75, roughness: 0.45 });
  const add = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  // escalinata (3 peldaños octogonales)
  [[6.2, 0], [5.3, 0.35], [4.4, 0.7]].forEach(([r, y]) => add(new THREE.CylinderGeometry(r, r, 0.35, 8), granite, 0, y + 0.175, 0, Math.PI / 8));
  // base de granito
  add(new THREE.BoxGeometry(3.6, 1.6, 3.6), granite, 0, 1.05 + 0.8, 0);
  // figuras sentadas en las 4 esquinas (indígenas / alegorías)
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, fx = Math.cos(a) * 2.35, fz = Math.sin(a) * 2.35;
    const fig = makeHuman({ jacket: "#3d3b2f", pants: "#3d3b2f", hair: "#3d3b2f", skin: "#3d3b2f", bronze });
    fig.scale.setScalar(1.25); fig.position.set(fx, 1.05, fz); fig.rotation.y = -a + Math.PI / 2;
    fig.userData.sit(); g.add(fig);
  }
  // pedestal de bronce con molduras
  add(new THREE.BoxGeometry(2.4, 0.3, 2.4), bronze, 0, 2.8, 0);
  add(new THREE.CylinderGeometry(0.95, 1.15, 3.4, 8), bronze, 0, 4.6, 0, Math.PI / 8);
  add(new THREE.BoxGeometry(2.0, 0.35, 2.0), bronze, 0, 6.45, 0);
  // proa y cañón
  const prow = new THREE.Shape(); prow.moveTo(-1.1, -0.6); prow.lineTo(0.6, -0.6); prow.quadraticCurveTo(1.6, 0, 0.6, 0.6); prow.lineTo(-1.1, 0.6); prow.closePath();
  const pg = new THREE.ExtrudeGeometry(prow, { depth: 0.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 });
  pg.rotateX(-Math.PI / 2); pg.translate(0, 6.6, 0);
  add(pg, bronze, 0, 0, 0);
  const cannon = add(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 10), bronze, 0.9, 7.55, -0.35); cannon.rotation.z = Math.PI / 2.3;
  // Magallanes de pie, con capa
  const mag = makeHuman({ jacket: "#3d3b2f", pants: "#3d3b2f", hair: "#3d3b2f", skin: "#3d3b2f", bronze });
  mag.scale.setScalar(1.45); mag.position.set(-0.1, 7.3, 0); mag.rotation.y = 0;
  mag.userData.pose({ armR: -2.2, armL: 0.3 }); g.add(mag);
  const cape = add(new THREE.ConeGeometry(0.75, 2.0, 8, 1, true), bronze, -0.35, 8.7, 0); cape.rotation.z = 0.15;
  g.position.set(x, 0, z);
  // faroles negros alrededor (como en la plaza real)
  const iron = new THREE.MeshStandardMaterial({ color: "#151515", metalness: 0.6, roughness: 0.5 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff4d0", emissive: "#ffd98a", emissiveIntensity: 0.6 });
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, r = 9.5;
    const px = Math.cos(a) * r, pz = Math.sin(a) * r;
    add(new THREE.CylinderGeometry(0.09, 0.14, 3.8, 8), iron, px, 1.9, pz);
    add(new THREE.CylinderGeometry(0.22, 0.12, 0.55, 6), lamp, px, 4.05, pz);
    add(new THREE.ConeGeometry(0.3, 0.3, 6), iron, px, 4.45, pz);
  }
  return g;
}

// ------------------------------------------------------------------ texturas procedurales (materiales reales)
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function aTex(c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const VENT = { T: [19, 16, 26, 30], E: [17, 14, 30, 34], P: [21, 10, 22, 42], L: [18, 16, 28, 30] };
// Muro de 4x4 módulos (ventanas distintas, cortinas, puerta en planta baja) + mapa de ventanas encendidas de noche.
// T tinglado de madera · E estuco · P piedra del centro (con vitrinas) · L ladrillo · G galpón de zinc acanalado
function texMuro(tipo) {
  const N = 256, c = document.createElement("canvas"), e = document.createElement("canvas"); c.width = c.height = e.width = e.height = N;
  const g = c.getContext("2d"), ge = e.getContext("2d"), R = rng(tipo.charCodeAt(0) * 977);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, N, N);
  if (tipo === "T") { g.fillStyle = "#d4d4d4"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 5) { g.fillStyle = "#b0b0b0"; g.fillRect(0, y, N, 1); g.fillStyle = "#e4e4e4"; g.fillRect(0, y + 1, N, 1); } }
  if (tipo === "E") { g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, N, N); for (let i = 0; i < 2500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.035)" : "rgba(255,255,255,.05)"; g.fillRect(R() * N, R() * N, 2, 2); } for (let y = 0; y < N; y += 64) { g.fillStyle = "#bcbcbc"; g.fillRect(0, y, N, 2); } }
  if (tipo === "P") { g.fillStyle = "#d2d2d2"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 16) { g.fillStyle = "#b6b6b6"; g.fillRect(0, y, N, 1); for (let x = ((y / 16) % 2) * 16; x < N; x += 32) g.fillRect(x, y, 1, 16); } for (let y = 0; y < N; y += 64) { g.fillStyle = "#f0f0f0"; g.fillRect(0, y, N, 4); g.fillStyle = "#a8a8a8"; g.fillRect(0, y + 4, N, 1); } }
  if (tipo === "L") { g.fillStyle = "#d6d6d6"; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 6) { g.fillStyle = "#9c9c9c"; g.fillRect(0, y, N, 1); for (let x = ((y / 6) % 2) * 7; x < N; x += 14) g.fillRect(x, y, 1, 6); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.12})`; g.fillRect((R() * 18 | 0) * 14, (R() * 43 | 0) * 6 + 1, 13, 5); } }
  if (tipo === "G") { g.fillStyle = "#dadada"; g.fillRect(0, 0, N, N); for (let x = 0; x < N; x += 4) { g.fillStyle = "#b8b8b8"; g.fillRect(x, 0, 1, N); g.fillStyle = "#ececec"; g.fillRect(x + 2, 0, 1, N); } g.fillStyle = "rgba(90,50,20,.07)"; for (let i = 0; i < 30; i++) g.fillRect(R() * N, R() * N, 3, 20 + R() * 60); }
  const V = VENT[tipo];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const ox = k * 64, oy = r * 64, planta = r === 3;
    if (tipo === "G") {
      if (planta && k === 1) { g.fillStyle = "#8e8e8e"; g.fillRect(ox + 6, oy + 10, 52, 54); g.fillStyle = "#767676"; for (let y = oy + 14; y < oy + 64; y += 6) g.fillRect(ox + 6, y, 52, 1); }
      else if (r === 2 && k % 2 === 0) { g.fillStyle = "#3a4450"; g.fillRect(ox + 20, oy + 8, 24, 10); if (R() < 0.3) { ge.fillStyle = "rgba(220,235,255,.7)"; ge.fillRect(ox + 20, oy + 8, 24, 10); } }
      continue;
    }
    if (planta && k === 1 && tipo !== "P") { // puerta
      g.fillStyle = "#f4f4f4"; g.fillRect(ox + 21, oy + 18, 22, 46); g.fillStyle = "#4a4038"; g.fillRect(ox + 23, oy + 20, 18, 44); g.fillStyle = "#c9b458"; g.fillRect(ox + 37, oy + 42, 2, 3); continue;
    }
    if (planta && tipo === "P") { // vitrina de local comercial
      g.fillStyle = "#f2f2f2"; g.fillRect(ox + 4, oy + 12, 56, 46);
      const gr = g.createLinearGradient(0, oy + 14, 0, oy + 56); gr.addColorStop(0, "#2a3644"); gr.addColorStop(1, "#465462"); g.fillStyle = gr; g.fillRect(ox + 6, oy + 14, 52, 42);
      g.fillStyle = ["#8a2a2a", "#2a4a7a", "#2f6a4a", "#b8862a"][k]; g.fillRect(ox + 4, oy + 6, 56, 7); // toldo/letrero
      if (R() < 0.75) { ge.fillStyle = `rgba(255,${200 + R() * 40 | 0},${130 + R() * 60 | 0},${0.55 + R() * 0.4})`; ge.fillRect(ox + 6, oy + 14, 52, 42); }
      continue;
    }
    const [x, y, w, h] = V, marco = tipo === "E" ? "#6a6a6a" : "#ffffff";
    g.fillStyle = marco; g.fillRect(ox + x - 3, oy + y - 3, w + 6, h + 6);
    if (tipo === "L" || tipo === "P") { g.fillStyle = "#f6f6f6"; g.fillRect(ox + x - 5, oy + y + h + 3, w + 10, 3); }
    const gr = g.createLinearGradient(ox + x, oy + y, ox + x + w, oy + y + h); gr.addColorStop(0, "#1f2a36"); gr.addColorStop(0.5, "#3a4856"); gr.addColorStop(1, "#232e3a"); g.fillStyle = gr; g.fillRect(ox + x, oy + y, w, h);
    const cort = R();
    if (cort < 0.45) { g.fillStyle = "rgba(235,230,215,.55)"; g.fillRect(ox + x, oy + y, w * (0.25 + R() * 0.2), h); g.fillRect(ox + x + w * 0.65, oy + y, w * 0.35, h); }
    else if (cort < 0.6) { g.fillStyle = "rgba(235,230,215,.5)"; g.fillRect(ox + x, oy + y, w, h * 0.4); }
    g.fillStyle = marco; g.fillRect(ox + x + w / 2 - 1, oy + y, 2, h); if (tipo !== "P") g.fillRect(ox + x, oy + y + h * 0.45, w, 2);
    if (tipo === "P") { g.fillStyle = "#3a3a3a"; g.fillRect(ox + x - 4, oy + y + h - 8, w + 8, 1); for (let b = 0; b < w + 8; b += 4) g.fillRect(ox + x - 4 + b, oy + y + h - 8, 1, 9); }
    if (R() < 0.42) { ge.fillStyle = `rgba(255,${190 + R() * 50 | 0},${110 + R() * 80 | 0},${0.55 + R() * 0.45})`; ge.fillRect(ox + x, oy + y, w, h); ge.fillStyle = "#000"; ge.fillRect(ox + x + w / 2 - 1, oy + y, 2, h); }
  }
  return { map: aTex(c), emis: aTex(e) };
}
function texTecho() { // zinc acanalado
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), R = rng(5);
  g.fillStyle = "#e4e4e4"; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) { g.fillStyle = "#b9b9b9"; g.fillRect(x + 6, 0, 1, 64); g.fillStyle = "#f6f6f6"; g.fillRect(x + 7, 0, 1, 64); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(110,60,30,${R() * 0.1})`; g.fillRect(R() * 64, R() * 64, 2 + R() * 4, 6 + R() * 20); }
  return aTex(c);
}
function texHormigon() { // losas de hormigón: junta cada losa, costura central, huellas de neumáticos, grietas
  const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), R = rng(11);
  g.fillStyle = "#8b8a8d"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 3500; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.06)"; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); }
  g.fillStyle = "rgba(0,0,0,.07)"; g.fillRect(20, 0, 22, N); g.fillRect(86, 0, 22, N);
  g.fillStyle = "#6c6b6f"; g.fillRect(63, 0, 2, N); g.fillStyle = "#59585c"; g.fillRect(0, 0, N, 2);
  g.strokeStyle = "rgba(40,40,44,.45)"; g.lineWidth = 1;
  for (let k = 0; k < 3; k++) { g.beginPath(); let x = R() * N, y = R() * N; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (R() - 0.5) * 26; y += R() * 16; g.lineTo(x, y); } g.stroke(); }
  return aTex(c);
}
function texAsfalto() { // asfalto gastado: árido, grietas selladas con brea, parches y huellas
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), R = rng(77);
  g.fillStyle = "#5b5c5e"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 26000; i++) { const v = 70 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},${0.25 + R() * 0.35})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); }
  g.fillStyle = "rgba(30,30,32,.18)"; for (const x of [0.28, 0.72]) g.fillRect(x * N - 26, 0, 52, N); // huellas de rodado
  for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "50,50,52" : "88,88,90"},.22)`; const w = 40 + R() * 120, h = 30 + R() * 90; g.fillRect(R() * (N - w), R() * (N - h), w, h); } // parches
  g.strokeStyle = "rgba(22,22,24,.55)"; g.lineCap = "round";
  for (let i = 0; i < 5; i++) { let x = R() * N, y = R() * N; g.lineWidth = 1 + R() * 1.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 60; y += R() * 50 - 10; g.lineTo(x, y); } g.stroke(); } // grietas selladas
  return aTex(c);
}
function texAdoquin() { // adoquines grises y ocre en hileras
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), R = rng(9);
  g.fillStyle = "#4a4743"; g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += 16) for (let x = (y / 16 % 2) * 12 - 12; x < N; x += 24) { const v = 105 + R() * 45 | 0, o = R() < 0.25;
    g.fillStyle = o ? `rgb(${v + 20},${v + 5},${v - 25})` : `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 1.5, y + 1.5, 21, 13);
    g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x + 2, y + 2, 20, 3); }
  return aTex(c);
}
function texRuido() { // ruido fractal repetible para las nubes
  const N = 256, d = new Uint8Array(N * N * 4), R = rng(77), acc = new Float32Array(N * N);
  let amp = 1, tot = 0;
  for (const P of [4, 8, 16, 32, 64]) {
    const L = new Float32Array(P * P).map(() => R());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * P, fy = y / N * P, i = fx | 0, j = fy | 0; let tx = fx - i, ty = fy - j; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = L[j * P + i], b = L[j * P + (i + 1) % P], c2 = L[((j + 1) % P) * P + i], e = L[((j + 1) % P) * P + (i + 1) % P];
      acc[y * N + x] += amp * (a + (b - a) * tx + (c2 - a) * ty + (a - b - c2 + e) * tx * ty);
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, ((acc[i] / tot - 0.5) * 1.9 + 0.5) * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function texLuz() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,220,160,1)"); gr.addColorStop(0.35, "rgba(255,200,130,.45)"); gr.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ------------------------------------------------------------------ cielo, sol/luna, nubes, noche y clima
const MATS_MURO = [], MATS_LAMP = [], MATS_NIEVE = [], LAMPARAS = [], MATS_CALLE = [];
let hemi = null, skyU = null, asfMat = null, pozos = null, faroMat = null, faro = null, lluvia = null, nieveP = null;
// estrellas reales del cielo de Punta Arenas [ascensión recta°, declinación°, brillo]: Cruz del Sur, los punteros (Alfa y Beta Centauri),
// Canopus, Achernar, Sirio, Antares, Orión y las Tres Marías. Giran con la hora alrededor del polo sur celeste.
const ASTROS = [[186.65, -63.1, 1.25], [191.93, -59.69, 1.1], [187.79, -57.11, 1.05], [183.79, -58.75, 0.75], [185.34, -60.4, 0.4], [219.9, -60.83, 1.35], [210.96, -60.37, 1.15], [95.99, -52.7, 1.4], [24.43, -57.24, 1.1], [101.29, -16.72, 1.5], [247.35, -26.43, 1.0], [78.63, -8.2, 1.1], [88.79, 7.41, 1.0], [83.0, -0.3, 0.7], [84.05, -1.2, 0.75], [85.19, -1.94, 0.7]];
function buildCielo() {
  skyU = { top: { value: COL("#3f74bd") }, hor: { value: COL("#bcd0e4") }, discoDir: { value: new THREE.Vector3(0, 1, 0) }, discoCol: { value: COL("#fff3dc") },
    noche: { value: 0 }, ruido: { value: texRuido() }, cobertura: { value: 0.25 }, despl: { value: new THREE.Vector2() },
    nubeLuz: { value: COL("#ffffff") }, nubeSombra: { value: COL("#77808a") },
    uE: { value: new THREE.Matrix3() }, uT: { value: 0 }, aurora: { value: 0 }, atard: { value: 0 }, lent: { value: 0 }, solDir: { value: new THREE.Vector3(1, 0, 0) },
    astros: { value: ASTROS.map(([ra, de, m]) => { const a = ra * Math.PI / 180, d = de * Math.PI / 180; return new THREE.Vector4(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), m); }) } };
  const mat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vDir; uniform vec3 top, hor, discoDir, discoCol, nubeLuz, nubeSombra; uniform float noche, cobertura, uT, aurora, atard, lent; uniform vec3 solDir; uniform mat3 uE; uniform vec4 astros[16]; uniform sampler2D ruido; uniform vec2 despl;
      void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0);
        vec3 col = mix(hor, top, pow(h, 0.45));
        float sd = max(dot(d, discoDir), 0.0);
        col += discoCol * (pow(sd, 900.0) * 5.0 + pow(sd, 14.0) * 0.22);
        // atardecer largo: rosado hacia el sol, violeta arriba y al lado contrario
        float lado = dot(normalize(d.xz + 1e-5), normalize(solDir.xz + 1e-5)) * 0.5 + 0.5;
        col = mix(col, mix(vec3(0.42, 0.22, 0.46), vec3(1.0, 0.42, 0.3), lado), atard * exp(-h * 4.5) * (0.28 + 0.4 * lado));
        col = mix(col, vec3(0.2, 0.15, 0.4), atard * smoothstep(0.1, 0.6, h) * 0.5);
        if (noche > 0.02) { vec3 e = d * uE; float vis = smoothstep(0.4, 0.95, noche) * smoothstep(0.0, 0.2, d.y);
          float bv = dot(e, vec3(-0.8677, -0.1981, 0.4560)), centro = dot(e, vec3(-0.055, -0.8734, -0.4838)) * 0.5 + 0.5; // Vía Láctea
          vec3 pe = e * e; float tx = texture2D(ruido, e.yz * 1.1).r * pe.x + texture2D(ruido, e.zx * 1.1 + 0.3).r * pe.y + texture2D(ruido, e.xy * 1.1 + 0.6).r * pe.z; tx = tx * 0.65 + 0.35 * (texture2D(ruido, e.yz * 3.7).r * pe.x + texture2D(ruido, e.zx * 3.7).r * pe.y + texture2D(ruido, e.xy * 3.7).r * pe.z); float banda = exp(-bv * bv * (26.0 - 14.0 * centro));
          float hueco = smoothstep(0.52, 0.4, tx) * exp(-bv * bv * 160.0);
          col += vis * banda * (0.35 + centro) * mix(vec3(0.05, 0.07, 0.13), vec3(0.17, 0.12, 0.12), centro * smoothstep(0.4, 0.75, tx)) * (0.3 + tx) * (1.0 - 0.75 * hueco);
          for (int k = 0; k < 2; k++) { float esc = k == 0 ? 85.0 : 150.0; vec3 q = e * esc, c = floor(q); vec3 r3 = fract(sin(vec3(dot(c, vec3(12.98, 78.23, 37.71)), dot(c, vec3(39.34, 11.13, 83.15)), dot(c, vec3(73.15, 52.23, 9.15)))) * 43758.5453);
            float br = fract(r3.x * 91.7 + r3.y * 17.3), hay = step(k == 0 ? 0.935 : 0.9 - 0.16 * banda, fract(r3.z * 57.1 + r3.x * 7.7)), rd = length(q - c - 0.25 - r3 * 0.5);
            float tit = 0.82 + 0.18 * sin(uT * (2.0 + br * 4.0) + br * 40.0); col += vis * hay * tit * (0.25 + br * br * 1.5) * smoothstep(0.24, 0.02, rd) * mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.68), r3.y) * (k == 0 ? 1.5 : 0.8); }
          for (int k = 0; k < 16; k++) { float dd = length(e - astros[k].xyz), m = astros[k].w; col += vis * m * (smoothstep(0.0034 * m, 0.0008, dd) * 3.2 + exp(-dd * 190.0) * 0.4) * vec3(0.88, 0.94, 1.0); }
          if (aurora > 0.01 && d.z > -0.1) { float az = atan(d.x, d.z), au = 0.0; vec3 ac = vec3(0.0); // cortinas hacia el sur
            for (int k = 0; k < 3; k++) { float fk = float(k), y0 = 0.1 + fk * 0.075 + 0.05 * sin(az * (2.0 + fk) + uT * 0.05 + fk * 2.0) + 0.02 * sin(az * 7.0 - uT * 0.11), dy = d.y - y0;
              float ray = 0.35 + 0.65 * texture2D(ruido, vec2(az * 0.9 + fk * 0.37 + uT * 0.004, uT * 0.006 + fk * 0.2)).r * (0.6 + 0.6 * texture2D(ruido, vec2(az * 5.0 - uT * 0.01, 0.3 * fk)).r);
              float f = smoothstep(-0.012, 0.02, dy) * exp(-max(dy, 0.0) * 6.5) * ray; ac += f * mix(vec3(0.12, 0.95, 0.5), vec3(0.85, 0.2, 0.62), smoothstep(0.03, 0.26, dy)); }
            col += ac * aurora * noche * smoothstep(-0.1, 0.5, d.z) * 0.62; } }
        if (d.y > 0.0) { vec2 uv = d.xz / (d.y + 0.12) * 0.32 + despl;
          float n = texture2D(ruido, uv).r * 0.65 + texture2D(ruido, uv * 2.7 + despl * 1.7).r * 0.35;
          float c = smoothstep(1.0 - cobertura - 0.22, 1.0 - cobertura + 0.18, n) * smoothstep(0.0, 0.1, d.y);
          vec3 nc = mix(nubeLuz, nubeSombra, smoothstep(0.5, 0.95, n) * 0.85);
          col = mix(col, nc, c * 0.94);
          if (lent > 0.02) for (int k = 0; k < 4; k++) { float fk = float(k); // nubes lenticulares: platos apilados por el viento de la cordillera
            vec2 cL = vec2(2.2 + fk * 1.25 + 0.05 * sin(uT * 0.01 + fk), 0.23 + 0.07 * sin(fk * 2.4)); float az = atan(d.x, d.z), da = mod(az - cL.x + 3.14159, 6.28318) - 3.14159;
            for (int j = 0; j < 3; j++) { float fj = float(j), an = 0.34 - fj * 0.085 + 0.05 * sin(fk * 5.0), xx = (da + 0.06 * sin(fj * 2.3 + fk * 1.7)) / an, yy = d.y - cL.y - fj * 0.027, al = 0.021 * sqrt(max(0.0, 1.0 - xx * xx));
              float m = (1.0 - smoothstep(0.72, 1.0, abs(xx))) * smoothstep(-al * 0.45 - 0.004, -al * 0.2, yy) * (1.0 - smoothstep(al * 0.55, al + 0.006, yy)), vet = texture2D(ruido, vec2(az * 1.2, yy * 16.0 + fj)).r;
              col = mix(col, mix(nubeSombra, nubeLuz, smoothstep(-al * 0.4, al, yy) * 0.8 + 0.2 * vet), m * lent * (0.62 + 0.25 * vet)); } } }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), mat); skyDome.renderOrder = -1; skyDome.frustumCulled = false; scene.add(skyDome);
  // lluvia (rayas) y nieve (copos) alrededor de la cámara
  const NP = 2600, lp = new Float32Array(NP * 6), np = new Float32Array(NP * 3);
  const rel = () => [(Math.random() - 0.5) * 70, Math.random() * 32 - 10, (Math.random() - 0.5) * 70];
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  lluvia = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#b4c2d2", transparent: true, opacity: 0, depthWrite: false }));
  lluvia.userData.g = Array.from({ length: NP }, rel); lluvia.frustumCulled = false; lluvia.visible = false; scene.add(lluvia);
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  nieveP = new THREE.Points(ng, new THREE.PointsMaterial({ color: "#ffffff", size: 0.16, transparent: true, opacity: 0, depthWrite: false }));
  nieveP.userData.g = Array.from({ length: NP }, rel); nieveP.frustumCulled = false; nieveP.visible = false; scene.add(nieveP);
  // faro del auto del jugador
  faro = new THREE.SpotLight("#fff2d0", 0, 70, 0.55, 0.7, 1.6); scene.add(faro, faro.target);
}
function buildPozosDeLuz() { // charcos de luz cálida bajo cada farol (se encienden al oscurecer)
  const g = new THREE.PlaneGeometry(15, 15); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: texLuz(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
  pozos = new THREE.Group(); pozos.visible = false; pozos.userData.mat = mat; scene.add(pozos);
  instTrozos(g, mat, LAMPARAS, ([x, y, z]) => _m4.makeTranslation(x, y + 0.22, z), 480, null, pozos);
  faroMat = new THREE.MeshBasicMaterial({ map: mat.map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
  A3 = crearAutos({ THREE, comp, scene, H, patente, plateTex, neonTex, carbonoMat, polarNivel, colLlantaMat, rimTuning, rimGeos, rimMat, tireGeo, tireMat, rugosoMat, micaMat, reflMat, rejillaMat, plasticMat, neonGeo, luzFGeo, faroMat: () => faroMat,
    acero: (c) => !!RUEDA_ACERO[c.tipo] || (c.tipo === "pickup" && !c.mod), letrero: (n) => carTexCache["sign" + n] || (carTexCache["sign" + n] = comp(new THREE.MeshStandardMaterial({ map: comp(signTex(n)), emissive: "#3a3000" }))) }); window.AUTOS3D = A3;
}
const PAL = { topD: COL("#3f74bd"), horD: COL("#bcd0e4"), topG: COL("#7d8791"), horG: COL("#b9c0c6"), topN: COL("#03050c"), horN: COL("#0b1222"), horA: COL("#f2a25e"),
  solAlto: COL("#fff3dc"), solBajo: COL("#ff9a4a"), luna: COL("#8fa6d6"), blanco: COL("#ffffff"), gris: COL("#6f7882") };
const _ca = new THREE.Color(), _cb = new THREE.Color(), _v = new THREE.Vector3();
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let ambT = 0, sombraN = 0, encN = 0, frameN = 0; const _vC = new THREE.Vector3(), _vO = new THREE.Vector3(), _vR = new THREE.Vector3(), _vU = new THREE.Vector3();
function updateAmbiente(dt) {
  const C = window.CLIMA; if (!C || !skyU) return;
  ambT += dt;
  const [sx, sy, sz] = C.sol, dia = C.dia, noche = C.noche, nub = C.nubes;
  const atard = Math.max(0, 1 - Math.abs(sy) / 0.3) * (1 - nub * 0.7);
  const alto = sst(0, 0.35, sy);
  // cielo
  skyU.top.value.copy(PAL.topD).lerp(PAL.topG, nub * 0.85).lerp(PAL.topN, noche);
  _ca.copy(PAL.horD).lerp(PAL.horG, nub * 0.8).lerp(PAL.horA, atard * 0.75).lerp(PAL.horN, noche * (1 - atard * 0.5));
  skyU.hor.value.copy(_ca);
  if (sy > -0.06) { skyU.discoDir.value.set(sx, sy, sz); skyU.discoCol.value.copy(PAL.solBajo).lerp(PAL.solAlto, alto).multiplyScalar(2.2 * (1 - nub * 0.9)); }
  else { skyU.discoDir.value.set(-sx, -sy, -sz); skyU.discoCol.value.setRGB(0.75, 0.8, 1).multiplyScalar(0.7 * (1 - nub)); }
  skyU.noche.value = noche * (1 - nub);
  skyU.cobertura.value = nub;
  { const th = (C.hora * 15 - 158) * Math.PI / 180, la = -53.16 * Math.PI / 180, cT = Math.cos(th), sT = Math.sin(th), cL = Math.cos(la), sL = Math.sin(la); // tiempo sidéreo: en la noche la Cruz del Sur queda alta
    skyU.uE.value.set(-sT, cT, 0, cL * cT, cL * sT, sL, sL * cT, sL * sT, -cL); skyU.uT.value = ambT; skyU.solDir.value.set(sx, sy, sz); skyU.atard.value = atard * sst(-0.28, -0.02, sy);
    skyU.aurora.value = window.ARTE ? ARTE.aurora * (1 - nub * 0.8) : 0; skyU.lent.value = (1 - sst(0.35, 0.7, nub)) * sst(0.05, 0.5, dia); }
  const w = window.wind || VIENTO0;
  skyU.despl.value.x += Math.cos(w.a) * w.s * dt * 0.00035; skyU.despl.value.y += Math.sin(w.a) * w.s * dt * 0.00035;
  const luzN = (0.1 + 0.9 * dia) * (1 - 0.3 * C.lluvia);
  skyU.nubeLuz.value.copy(PAL.blanco).lerp(PAL.horA, atard * 0.6).multiplyScalar(luzN);
  skyU.nubeSombra.value.copy(PAL.gris).multiplyScalar(luzN * (1 - 0.35 * nub));
  // sol / luna
  const f = player.car || player, fh = H(f.x, f.y);
  if (sy > 0) { _v.set(sx, Math.max(sy, 0.14), sz); sun.color.copy(PAL.solBajo).lerp(PAL.solAlto, alto); sun.intensity = 2.6 * sst(0, 0.12, sy) * (1 - 0.78 * nub * nub); }
  else { _v.set(-sx, Math.max(-sy, 0.2), -sz); sun.color.copy(PAL.luna); sun.intensity = 0.28 * (1 - nub * 0.7) * sst(0, 0.1, -sy); }
  sombraN++;
  if ((sombraN & 1) === 0 || (f.vx !== undefined && Math.abs(f.vx) + Math.abs(f.vy) > 7) || Math.abs(sun.target.position.x - f.x) + Math.abs(sun.target.position.z - f.y) > 30) {
    _v.normalize(); const sc = sun.shadow.camera, med = sc.right, tex = 2 * med / sun.shadow.mapSize.x;
    camera.getWorldDirection(_vC); _vC.y = 0; if (_vC.lengthSq() > 1e-6) _vC.normalize();
    _vO.set(f.x + _vC.x * med * 0.35, fh, f.y + _vC.z * med * 0.35); // más sombra donde se mira
    _vR.crossVectors(_EJEY, _v).normalize(); _vU.crossVectors(_v, _vR);
    const a = Math.round(_vO.dot(_vR) / tex) * tex, b = Math.round(_vO.dot(_vU) / tex) * tex, c = _vO.dot(_v);
    _vO.copy(_vR).multiplyScalar(a).addScaledVector(_vU, b).addScaledVector(_v, c);
    sun.target.position.copy(_vO); sun.position.copy(_vO).addScaledVector(_v, 160);
    sun.shadow.needsUpdate = true; }
  hemi.intensity = 0.42 + 0.9 * dia * (1 - 0.3 * nub); // de noche queda un relleno azulado de luna/ciudad: no negro absoluto hemi.color.copy(_ca).lerp(PAL.blanco, 0.35);
  renderer.toneMappingExposure = 1.0 + 0.28 * sst(0.2, 0.9, noche) + 0.06 * atard;
  if (post && post.bloom) { const nn = sst(0.2, 0.8, noche); post.bloom.threshold = 2.4 - 1.6 * nn; post.bloom.strength = (0.16 + 0.42 * nn) * (CALIDAD === 2 ? 1 : 0.8); }
  if (post && post.grade) { const u = post.grade.uniforms, am = C.hora < 12 ? atard : 0, ta = atard - am, lejosN = noche * (1 - atard); // amanecer frío y rosado · tarde ocre con sombra violeta · noche petróleo
    u.uLuz.value.set(1 + 0.12 * ta + 0.04 * am - 0.04 * lejosN, 1 - 0.015 * ta - 0.01 * am, 1 - 0.13 * ta + 0.04 * am + 0.05 * lejosN); u.uSom.value.set(0.012 * ta + 0.007 * am, 0.002 * am + 0.003 * lejosN, 0.02 * ta + 0.013 * am + 0.007 * lejosN); u.uSat.value = 0.94 + 0.14 * atard + 0.04 * lejosN; u.uFrio.value = 1 - 0.7 * ta; }
  scene.fog.color.copy(_ca); scene.fog.density = 0.00014 + 0.00006 * nub + 0.0007 * C.lluvia + 0.0011 * C.nieve;
  scene.environmentIntensity = 0.1 + 0.9 * dia * (1 - 0.3 * nub);
  // luces de la ciudad
  const enc = sst(0.25, 0.7, noche); encN = enc;
  for (const m of MATS_MURO) m.emissiveIntensity = enc * 1.4;
  for (const m of MATS_LAMP) m.emissiveIntensity = 0.3 + enc * 4;
  if (pozos) { pozos.visible = enc > 0.01; pozos.userData.mat.opacity = enc * 0.8; faroMat.opacity = enc * 0.75; }
  headMat.emissiveIntensity = 1.2 + enc * 4;
  const c = player.car;
  if (c && !c.dead && enc > 0.01) { const fx = Math.cos(c.a), fz = Math.sin(c.a), y = H(c.x, c.y);
    faro.position.set(c.x + fx * 1.6, y + 0.9, c.y + fz * 1.6); faro.target.position.set(c.x + fx * 22, y - 0.5, c.y + fz * 22); faro.intensity = enc * 900; }
  else faro.intensity = 0;
  // calles mojadas y nieve acumulada
  if (window.__ripMat) { const m = window.__ripMat; m.roughness = 0.97 - 0.5 * C.mojado; m.color.setScalar(1 - 0.38 * C.mojado + 0.2 * C.nevado); } // ripio mojado: más oscuro y con brillo de barro
  for (const m of MATS_CALLE) { m.roughness = (m === asfMat ? 0.92 : 0.88) - 0.7 * C.mojado; m.metalness = 0.08 * C.mojado; m.envMapIntensity = 1 + 1.5 * C.mojado; m.color.setScalar(1 - 0.42 * C.mojado + 0.25 * C.nevado); } // pavimento mojado: brilla y refleja el cielo
  const bl = C.nevado * (0.1 + 0.5 * dia);
  for (const m of MATS_NIEVE) m.emissiveIntensity = bl * (m.userData.k || 1);
  // lluvia y nieve
  const cam = camera.position, wx = Math.cos(w.a) * w.s, wz = Math.sin(w.a) * w.s;
  lluvia.visible = C.lluvia > 0.03; nieveP.visible = C.nieve > 0.03;
  if (lluvia.visible) {
    lluvia.material.opacity = 0.42 * C.lluvia; lluvia.position.copy(cam);
    const a = lluvia.geometry.attributes.position.array, vx = wx * 0.55, vz = wz * 0.55, vy = -26;
    lluvia.userData.g.forEach((p, i) => { p[0] += vx * dt; p[1] += vy * dt; p[2] += vz * dt;
      if (p[1] < -10) { p[0] = (Math.random() - 0.5) * 70; p[1] = 22; p[2] = (Math.random() - 0.5) * 70; }
      a[i * 6] = p[0]; a[i * 6 + 1] = p[1]; a[i * 6 + 2] = p[2]; a[i * 6 + 3] = p[0] - vx * 0.035; a[i * 6 + 4] = p[1] - vy * 0.035; a[i * 6 + 5] = p[2] - vz * 0.035; });
    lluvia.geometry.attributes.position.needsUpdate = true;
  }
  if (nieveP.visible) {
    nieveP.material.opacity = 0.95 * C.nieve; nieveP.position.copy(cam);
    const a = nieveP.geometry.attributes.position.array;
    nieveP.userData.g.forEach((p, i) => { p[0] += (wx * 0.4 + Math.sin(ambT * 1.3 + i) * 0.6) * dt; p[1] -= 2.3 * dt; p[2] += (wz * 0.4 + Math.cos(ambT * 1.1 + i * 1.7) * 0.6) * dt;
      if (p[1] < -10 || Math.abs(p[0]) > 36 || Math.abs(p[2]) > 36) { p[0] = (Math.random() - 0.5) * 70; p[1] = p[1] < -10 ? 22 : p[1]; p[2] = (Math.random() - 0.5) * 70; }
      a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; });
    nieveP.geometry.attributes.position.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ rejas de antejardín y cierre de parques
// En los barrios de Punta Arenas las casas no dan directo a la vereda: tienen antejardín con reja baja (fierro,
// madera pintada). El Parque María Behety tiene reja perimetral alta.
function buildRejas(M) {
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 32; const g = cv.getContext("2d");
  g.clearRect(0, 0, 64, 32); g.fillStyle = "#fff";
  for (let x = 2; x < 64; x += 8) g.fillRect(x, 0, 3, 32);
  g.fillRect(0, 5, 64, 3); g.fillRect(0, 24, 64, 3);
  const tex = aTex(cv);
  const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
  const COLS = ["#f2f2f2", "#26282a", "#3f6a4a", "#7a5a3a", "#d8d2c2", "#1c1c1c", "#8a2f2a", "#2f4f6f"].map(COL);
  const RES = new Set(["residential", "living_street", "tertiary", "unclassified", "secondary"]);
  const ch = new Map(), tR = [], tB = [];
  const geoDe = (x, z) => { const k = Math.floor(x / 400) + "," + Math.floor(z / 400); let q = ch.get(k); if (!q) ch.set(k, q = new Geo()); return q; };
  const enEdificio = (x, z) => { gQuery(bGrid, bSt, x, z, x, z, tB); for (const i of tB) { const b = blds[i]; if (x >= b.bb[0] && x <= b.bb[2] && z >= b.bb[1] && z <= b.bb[3] && pip(x, z, b.p)) return true; } return false; };
  const tramo = (x1, z1, x2, z2, alto, col, rep) => { const L = Math.hypot(x2 - x1, z2 - z1), U = L / rep, y1 = H(x1, z1), y2 = H(x2, z2);
    geoDe((x1 + x2) / 2, (z1 + z2) / 2).quad([x1, y1, z1], [x2, y2, z2], [x2, y2 + alto, z2], [x1, y1 + alto, z1], col, [[0, 0], [U, 0], [U, 1], [0, 1]]); };
  roads.forEach((r, ri) => {
    if (!RES.has(r.k)) return;
    const pts = densify(r.p, 7), off = r.w / 2 + 3.35;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
      if (Math.hypot(ax, az) < 520) continue; // en el centro los edificios sí dan a la vereda
      for (const sd of [1, -1]) {
        const x1 = ax + nx * off * sd, z1 = az + nz * off * sd, x2 = bx + nx * off * sd, z2 = bz + nz * off * sd, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        const hs = (ri * 131 + (sd > 0 ? 7 : 3) + Math.floor(i / 3) * 17) >>> 0;
        if (hs % 6 === 0) continue;               // entrada de auto / portón abierto
        if (enEdificio(mx, mz)) continue;         // la casa llega a la línea: sin reja
        if (((window.NOCHE && NOCHE.lista) || []).some(q => Math.hypot(q.x - mx, q.y - mz) < 11)) continue; // frente a un local nocturno va la fila, no un antejardín
        let casa = false; for (const d of [3, 7, 11, 15]) if (enEdificio(mx + nx * sd * d, mz + nz * sd * d)) { casa = true; break; }
        if (!casa) continue;                      // sitio vacío
        let cruce = false; gQuery(roadGrid, roadSt, mx - 1, mz - 1, mx + 1, mz + 1, tR);
        for (const j of tR) { if (j === ri) continue; const o = roads[j]; if (!o.d) continue;
          for (let v = 1; v < o.p.length; v++) { const [qx, qz] = nearestOnSeg(mx, mz, o.p[v - 1][0], o.p[v - 1][1], o.p[v][0], o.p[v][1]); if (Math.hypot(qx - mx, qz - mz) < o.w / 2 + 3.5) { cruce = true; break; } }
          if (cruce) break; }
        if (cruce) continue;
        tramo(x1, z1, x2, z2, hs % 5 === 0 ? 1.5 : 1.1, COLS[(hs >>> 3) % COLS.length], 1.6);
      }
    }
  });
  // reja perimetral del Parque María Behety (verde oscuro, 2 m)
  const pb = (M.pois || []).find(p => /Mar.a Behety/i.test(p.n));
  if (pb) {
    let best = null, bd = 1e12;
    for (const a of M.areas) { if (a.k !== "park" || a.p.length < 4) continue;
      const cx = a.p.reduce((s, q) => s + q[0], 0) / a.p.length, cz = a.p.reduce((s, q) => s + q[1], 0) / a.p.length, d = pip(pb.x, pb.y, a.p) ? 0 : Math.hypot(cx - pb.x, cz - pb.y);
      if (d < bd) { bd = d; best = a; } }
    if (best && bd < 300) { const vd = COL("#1f3a2a"), P = best.p;
      for (let v = 0; v < P.length; v++) { const a = P[v], b = P[(v + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
        for (let k = 0; k < n; k++) { if ((v * 7 + k) % 23 === 0) continue; // accesos
          tramo(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n, 2.0, vd, 1.2); } }
      window.__behety = [pb.x, pb.y]; }
  }
  for (const [k, q] of ch) { const [cx, cz] = k.split(",").map(Number), me = q.mesh(mat); registrar(me, cx * 400 + 200, cz * 400 + 200, 520); }
}

// ------------------------------------------------------------------ edificios emblemáticos (fotos / Street View)
function texFachada(o) { // fachada en canvas: muro, ventanas, arcos en planta baja
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d");
  g.fillStyle = o.muro; g.fillRect(0, 0, 128, 128);
  if (o.juntas) { g.fillStyle = o.juntas; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 1); }
  g.fillStyle = o.vidrio || "#2a3440";
  g.fillRect(36, 30, 56, 70);
  g.fillStyle = o.marco || "#efe7d6"; g.fillRect(32, 26, 64, 4); g.fillRect(32, 100, 64, 6); g.fillRect(62, 30, 4, 70);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function texArcos(muro) {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
  const g = cv.getContext("2d"); g.fillStyle = muro; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#1d2228"; g.beginPath(); g.moveTo(22, 128); g.lineTo(22, 60); g.arc(64, 60, 42, Math.PI, 0); g.lineTo(106, 128); g.fill();
  g.fillStyle = "rgba(255,240,200,.25)"; g.fillRect(30, 70, 68, 58);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// extruye una planta con una textura de fachada (uv: ancho de módulo y alto de piso)
function extruirConFachada(p, y0, y1, mat, modulo = 3.2, piso = 3.2, techoCol = "#5b5a56") {
  const pos = [], uv = [];
  for (let v = 0; v < p.length; v++) {
    const a = p[v], c = p[(v + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), U = L / modulo, V = (y1 - y0) / piso;
    pos.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]);
    uv.push(0, 0, U, 0, U, V, 0, 0, U, V, 0, V);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  const muros = new THREE.Mesh(g, mat); muros.castShadow = muros.receiveShadow = true; scene.add(muros);
  const techo = new Geo(); flatPoly(techo, p, y1, COL(techoCol), true);
  scene.add(techo.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}
function emblematicos(M) {
  const map = new Map(), pois = M.pois || [];
  const buscar = (nombre) => { const p = pois.find(q => q.n === nombre); if (!p) return -1;
    let best = -1, ba = 1e12;
    M.buildings.forEach((b, i) => { if (window.pip(p.x, p.y, b.p)) { const a = Math.abs(b.p.reduce((s, q, k) => { const r = b.p[(k + 1) % b.p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)); if (a < ba) { ba = a; best = i; } } });
    if (best < 0) { let bd = 900; M.buildings.forEach((b, i) => { const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cy = b.p.reduce((s, q) => s + q[1], 0) / b.p.length; const d = (cx - p.x) ** 2 + (cy - p.y) ** 2; if (d < bd) { bd = d; best = i; } }); }
    return best; };
  // Hotel Cabo de Hornos (1962, 8 pisos, frente a la Plaza de Armas): piedra beige, arcos en planta baja
  const hc = buscar("Hotel Cabo de Hornos");
  if (hc >= 0) map.set(hc, (b) => {
    let base = 1e9; for (const q of b.p) base = Math.min(base, H(q[0], q[1]));
    const piedra = new THREE.MeshStandardMaterial({ map: texFachada({ muro: "#cdb894", juntas: "#bba57f", vidrio: "#26303a", marco: "#e8dcc2" }), roughness: 0.85 });
    const arcos = new THREE.MeshStandardMaterial({ map: texArcos("#c4ad86"), roughness: 0.85 });
    extruirConFachada(b.p, base - 3, base + 4.5, arcos, 4.2, 4.5 + 3);
    extruirConFachada(b.p, base + 4.5, base + 27.5, piedra, 3.0, 2.9, "#6a655c");
  });
  // Hotel Casino Dreams: torre cilíndrica de vidrio azulado sobre un basamento, junto a la Costanera
  const dr = buscar("Hotel Casino Dreams Punta Arenas") >= 0 ? buscar("Hotel Casino Dreams Punta Arenas") : buscar("Hotel Casino Dreams");
  if (dr >= 0) map.set(dr, (b) => {
    let base = 1e9; for (const q of b.p) base = Math.min(base, H(q[0], q[1]));
    const beige = new THREE.MeshStandardMaterial({ map: texFachada({ muro: "#d8d2c6", vidrio: "#33414d", marco: "#f2efe8" }), roughness: 0.7 });
    extruirConFachada(b.p, base - 3, base + 8, beige, 4, 4, "#8a8f94");
    const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length;
    const hT = 42, r = 14;
    const vidrio = new THREE.MeshPhysicalMaterial({ color: "#5d86a8", metalness: 0.9, roughness: 0.07, clearcoat: 1, envMapIntensity: 1.8 });
    const torre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hT, 48), vidrio); torre.position.set(cx, base + 8 + hT / 2, cz); torre.castShadow = true; scene.add(torre);
    const losa = new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.6 });
    for (let y = 3.5; y < hT; y += 3.5) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.25, 48, 1, true), losa); l.position.set(cx, base + 8 + y, cz); scene.add(l); }
    const corona = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.6, r + 0.6, 1.6, 48), losa); corona.position.set(cx, base + 8 + hT + 0.8, cz); scene.add(corona);
    window.__dreams = { x: cx, y: cz, r };
  });
  // Nota María Auxiliadora: ya NO hay un bloque custom acá para "Catedral de Punta Arenas" (se sacó el panel con
  // foto real, que el usuario probó dos veces — panel plano, después volumen con torre + foto cortada — y las dos
  // veces prefirió sin foto). Como nada más registra ese índice primero, vuelve a tomarlo el bloque "Catedral
  // Sagrado Corazón" de más abajo (helpers `baseDe`/`centro`/`matA`), que es la iglesia genérica 3D original del
  // proyecto: fachada blanca con pilastras crema, nave alta y campanario de 30 m hasta la cruz, sin foto.
  // Plaza de Armas: lo único construido dentro es el quiosco octogonal vidriado de techo verde (Street View)
  M.buildings.forEach((b, i) => {
    if (map.has(i)) return;
    const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length;
    if (Math.hypot(cx, cz) > 62) return;
    map.set(i, () => {
      if (Math.hypot(cx, cz) < 9) return; // encima del monumento: nada
      (window.KIOSCOS = window.KIOSCOS || []).push([cx, cz]);
      const y = H(cx, cz), g = new THREE.Group();
      const m = (geo, mat, py) => { const me = new THREE.Mesh(geo, mat); me.position.y = py; me.castShadow = true; g.add(me); return me; };
      m(new THREE.CylinderGeometry(3.3, 3.4, 0.9, 8), new THREE.MeshStandardMaterial({ color: "#8a3a2e", roughness: 0.8 }), 0.45);
      m(new THREE.CylinderGeometry(3.05, 3.05, 2.3, 8), new THREE.MeshPhysicalMaterial({ color: "#25323c", metalness: 0.3, roughness: 0.08 }), 2.05);
      const marco = new THREE.MeshStandardMaterial({ color: "#efe9da", roughness: 0.7 });
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8, p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), marco); p.position.set(Math.cos(a) * 3.1, 2.05, Math.sin(a) * 3.1); g.add(p); }
      m(new THREE.CylinderGeometry(3.25, 3.25, 0.18, 8), marco, 3.25);
      m(new THREE.ConeGeometry(4.0, 1.7, 8), new THREE.MeshStandardMaterial({ color: "#2f5a48", roughness: 0.5, metalness: 0.3 }), 4.2).rotation.y = Math.PI / 8;
      m(new THREE.SphereGeometry(0.16, 8, 6), marco, 5.15);
      g.position.set(cx, y, cz); scene.add(g);
    });
  });
  // --- helpers
  const baseDe = (b) => { let m = 1e9; for (const q of b.p) m = Math.min(m, H(q[0], q[1])); return m; };
  const centro = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const mat = (o) => new THREE.MeshStandardMaterial({ map: texFachada(o), roughness: 0.8 });
  const matA = (muro) => new THREE.MeshStandardMaterial({ map: texArcos(muro), roughness: 0.8 });
  function mansarda(p, y, alto, inset, col = "#3d4148") { // techo francés: faldón inclinado oscuro + buhardas
    const [cx, cz] = centro(p), g = new Geo(), c = COL(col);
    const ins = p.map(([x, z]) => { const dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz) || 1; return [x + dx / d * Math.min(inset, d * 0.45), z + dz / d * Math.min(inset, d * 0.45)]; });
    for (let v = 0; v < p.length; v++) { const w = (v + 1) % p.length;
      g.quad([p[v][0], y, p[v][1]], [p[w][0], y, p[w][1]], [ins[w][0], y + alto, ins[w][1]], [ins[v][0], y + alto, ins[v][1]], c); }
    flatPoly(g, ins, y + alto, c, true);
    scene.add(g.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide })));
    // buhardas (ventanas en el techo) cada ~4 m
    const dg = new THREE.BoxGeometry(1.1, 1.4, 0.9), dm = new THREE.MeshStandardMaterial({ color: "#e8e0cc", roughness: 0.7 });
    for (let v = 0; v < p.length; v++) { const w = (v + 1) % p.length, L = Math.hypot(p[w][0] - p[v][0], p[w][1] - p[v][1]);
      for (let t = 2.5; t < L - 2; t += 4) { const k = t / L, x = p[v][0] + (p[w][0] - p[v][0]) * k, z = p[v][1] + (p[w][1] - p[v][1]) * k;
        const xi = x + (cx - x) * 0.06, zi = z + (cz - z) * 0.06; const d = new THREE.Mesh(dg, dm); d.position.set(xi, y + alto * 0.45, zi);
        d.rotation.y = -Math.atan2(p[w][1] - p[v][1], p[w][0] - p[v][0]); scene.add(d); } }
  }
  // Palacio Sara Braun (Numa Mayer, 1895-1905): neoclásico francés, 2 pisos beige-amarillo y mansarda oscura
  for (const nombre of ["Palacio Sara Braun", "Palacio Braun Menéndez", "Palacio José Menéndez"]) {
    const i = buscar(nombre); if (i < 0 || map.has(i)) continue;
    map.set(i, (b) => { const y = baseDe(b);
      extruirConFachada(b.p, y - 3, y + 9.5, mat({ muro: "#d9c48f", juntas: "#cbb47c", vidrio: "#2b3540", marco: "#f3ead2" }), 3.0, 4.7);
      mansarda(b.p, y + 9.5, 3.6, 2.2); });
  }
  // Catedral Sagrado Corazón: fachada blanca con pilastras crema, nave alta y campanario de 30 m hasta la cruz
  const ca = buscar("Catedral de Punta Arenas");
  if (ca >= 0 && !map.has(ca)) map.set(ca, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 15, matA("#f1ede3"), 4.5, 18, "#7d8288");
    // frente = lado más cercano a la plaza; torre en ese frente
    let fv = 0, fd = 1e9; for (let v = 0; v < b.p.length; v++) { const w = (v + 1) % b.p.length, mx = (b.p[v][0] + b.p[w][0]) / 2, mz = (b.p[v][1] + b.p[w][1]) / 2, d = Math.hypot(mx, mz); if (d < fd) { fd = d; fv = v; } }
    const a = b.p[fv], c = b.p[(fv + 1) % b.p.length], [cx, cz] = centro(b.p);
    const tx = (a[0] + c[0]) / 2 + (cx - (a[0] + c[0]) / 2) * 0.12, tz = (a[1] + c[1]) / 2 + (cz - (a[1] + c[1]) / 2) * 0.12;
    const blanco = new THREE.MeshStandardMaterial({ map: texArcos("#f4f0e6"), roughness: 0.8 }), crema = new THREE.MeshStandardMaterial({ color: "#e2cf9a", roughness: 0.8 });
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(6, 20, 6), blanco); t1.position.set(tx, y + 10, tz);
    const banda = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.6, 6.4), crema); banda.position.set(tx, y + 15, tz);
    const camp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5, 4.6), blanco); camp.position.set(tx, y + 22.5, tz);
    const cup = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), new THREE.MeshStandardMaterial({ color: "#6d747b", metalness: 0.4, roughness: 0.5 })); cup.position.set(tx, y + 27.2, tz); cup.rotation.y = Math.PI / 4;
    const cruz1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.2), crema), cruz2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.2), crema);
    cruz1.position.set(tx, y + 30.2, tz); cruz2.position.set(tx, y + 30.5, tz);
    for (const m of [t1, banda, camp, cup, cruz1, cruz2]) { m.rotation.y += -Math.atan2(c[1] - a[1], c[0] - a[0]); m.castShadow = true; scene.add(m); }
  });
  // Teatro Municipal (neoclásico crema, ventanales en arco) y Palacio de Gobierno (piedra gris con balcones)
  const te = buscar("Teatro Municipal");
  if (te >= 0 && !map.has(te)) map.set(te, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 6, matA("#e4d8bf"), 4.0, 9);
    extruirConFachada(b.p, y + 6, y + 14, mat({ muro: "#e4d8bf", juntas: "#d6c9ad", vidrio: "#2f3842", marco: "#f6f0e2" }), 3.4, 4, "#8a8a86"); });
  const go = buscar("Palacio de Gobierno de Magallanes - Intendencia");
  if (go >= 0 && !map.has(go)) map.set(go, (b) => { const y = baseDe(b);
    extruirConFachada(b.p, y - 3, y + 13, mat({ muro: "#aca79d", juntas: "#9c978d", vidrio: "#2c333b", marco: "#d9d4c8" }), 3.2, 4.3, "#55585c"); });
  emblematicosCostanera(M, map, buscar, baseDe);
  return map;
}
// ------------------------------------------------------------------ edificios emblemáticos de la Costanera (tanda 5, fotos de Street View)
// Cada uno se arma por piezas en un marco local (x a lo largo de la fachada, z hacia adentro, y arriba) apoyado en el polígono de OSM,
// que sigue mandando para las colisiones. Mallas separadas por material: muro, vidrio, metal y luces de noche (MATS_LAMP).
function marcoEdif(p, puntaje) {
  let bi = 0, bs = 1e18; for (let v = 0; v < p.length; v++) { const s = puntaje(p[v], p[(v + 1) % p.length]); if (s < bs) { bs = s; bi = v; } }
  let a = p[bi], c = p[(bi + 1) % p.length]; const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]); let ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
  if ((cx - a[0]) * -uz + (cz - a[1]) * ux < 0) { [a, c] = [c, a]; ux = -ux; uz = -uz; }
  const nx = -uz, nz = ux, loc = (q) => [(q[0] - a[0]) * ux + (q[1] - a[1]) * uz, (q[0] - a[0]) * nx + (q[1] - a[1]) * nz];
  return { a, L, ux, uz, nx, nz, loc, W: (s, t) => [a[0] + ux * s + nx * t, a[1] + uz * s + nz * t], ry: Math.atan2(-uz, ux) };
}
function edgeFrame(p, v) { // como marcoEdif, pero para UN borde elegido por índice v (no por puntaje)
  const a = p[v], c = p[(v + 1) % p.length]; const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]); let aa = a, cc = c, ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
  if ((cx - a[0]) * -uz + (cz - a[1]) * ux < 0) { [aa, cc] = [c, a]; ux = -ux; uz = -uz; }
  const nx = -uz, nz = ux, loc = (q) => [(q[0] - aa[0]) * ux + (q[1] - aa[1]) * uz, (q[0] - aa[0]) * nx + (q[1] - aa[1]) * nz];
  return { a: aa, L, ux, uz, nx, nz, loc, W: (s, t) => [aa[0] + ux * s + nx * t, aa[1] + uz * s + nz * t], ry: Math.atan2(-uz, ux) };
}
function cvTex(w, h, dibujar, srgb = true) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; dibujar(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function texLadrillo(base = "#9e7062") { return cvTex(256, 256, (g) => { const c = new THREE.Color(base); g.fillStyle = "#7d5a4e"; g.fillRect(0, 0, 256, 256);
  let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 256; y += 16) for (let x = ((y / 16) % 2) * -16; x < 256; x += 32) { const d = (r() - 0.5) * 0.12; g.fillStyle = "#" + c.clone().offsetHSL(0, 0, d).getHexString(); g.fillRect(x + 1, y + 1, 30, 14); } }); }
function escalarUV(geo, sx, sy, sz, tam) { const uv = geo.attributes.uv; // BoxGeometry: caras +x,-x,+y,-y,+z,-z de 4 vértices
  const f = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]]; for (let i = 0; i < uv.count; i++) { const k = f[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * k[0] / tam, uv.getY(i) * k[1] / tam); } return geo; }
function grupoLocal(F, y) { const g = new THREE.Group(); g.position.set(F.a[0], y, F.a[1]); g.rotation.y = F.ry; scene.add(g); return g; }
function caja(g, mat, x0, x1, y0, y1, z0, z1, tam = 0) { const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); if (tam) escalarUV(geo, x1 - x0, y1 - y0, z1 - z0, tam);
  const m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function arcoShape(ancho, ySp, flecha, y0 = 0) { // rectángulo con remate en arco rebajado (cuerda = ancho, flecha = subida)
  const R = (ancho * ancho / 4 + flecha * flecha) / (2 * flecha), cyc = ySp + flecha - R, a0 = Math.asin((ancho / 2) / R), s = new THREE.Shape();
  s.moveTo(-ancho / 2, y0); s.lineTo(ancho / 2, y0); s.lineTo(ancho / 2, ySp);
  for (let i = 1; i <= 24; i++) { const a = a0 - (2 * a0) * i / 24; s.lineTo(R * Math.sin(a), cyc + R * Math.cos(a)); }
  s.lineTo(-ancho / 2, y0); return { s, R, cyc, a0 }; }
function matLuzVentanas(map, emi, rough = 0.85, extra = {}) { // textura de día + máscara de ventanas encendidas de noche
  const m = new THREE.MeshStandardMaterial(Object.assign({ map, emissiveMap: emi, emissive: "#3b3122", emissiveIntensity: 0.3, roughness: rough }, extra)); MATS_LAMP.push(m); return m; }

function emblematicosCostanera(M, map, buscar, baseDe) {
  const rutas = (re) => { const out = []; for (const r of M.roads) if (re.test(r.n || "")) for (const q of r.p) out.push(q); return out; };
  const dmin = (pts, x, z) => { let d = 1e9; for (const q of pts) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z)); return d; };

  // ===== HOTEL DIEGO DE ALMAGRO → "HOTEL DON DIEGO" (Colón esq. Costanera). Foto 09: lámina larga amarilla de 8 pisos,
  // planta baja con franja verde, 6 pisos de ventanas, cornisa verde y techo en bóveda verde con tímpano rojo en los extremos.
  const ih = buscar("Hotel Diego de Almagro");
  if (ih >= 0 && !map.has(ih)) map.set(ih, (b) => {
    const y = baseDe(b), F = marcoEdif(b.p, (p, q) => -Math.hypot(q[0] - p[0], q[1] - p[1])); // borde más largo
    let s0 = 1e9, s1 = -1e9, t1 = 0; for (const q of b.p) { const [s, t] = F.loc(q); if (t > 26) continue; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t1 = Math.max(t1, t); }
    const Wd = Math.max(12, Math.min(t1, 22)), Ln = s1 - s0, PB = 4.2, NP = 6, HP = 3.05, yC = PB + NP * HP;
    // planta baja: todo el polígono (incluye el anexo trasero de 1 piso)
    const texPB = cvTex(128, 128, (g) => { g.fillStyle = "#cdb983"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#245a3d"; g.fillRect(0, 0, 128, 16);
      g.fillStyle = "#cfd2d4"; g.fillRect(14, 36, 100, 76); g.fillStyle = "#26313a"; g.fillRect(18, 40, 92, 68); g.fillStyle = "#cfd2d4"; g.fillRect(62, 40, 4, 68); });
    const emPB = cvTex(128, 128, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#ffd59a"; g.fillRect(18, 40, 92, 68); });
    extruirConFachada(b.p, y - 3, y + PB, matLuzVentanas(texPB, emPB), 4, PB + 3, "#6f7377");
    // lámina de 6 pisos: atlas de 4 módulos x 4 pisos con ventanas encendidas al azar
    let k = 3; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, on = [];
    for (let i = 0; i < 16; i++) on.push(rnd() < 0.4);
    const texP = cvTex(512, 512, (g) => { g.fillStyle = "#d6c38a"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) { const x = (i % 4) * 128, yy = Math.floor(i / 4) * 128; g.fillStyle = "rgba(120,100,60,.08)"; g.fillRect(x + 30, yy + 98, 68, 30);
        g.fillStyle = "#e3e1d8"; g.fillRect(x + 40, yy + 34, 48, 62); g.fillStyle = "#2b343d"; g.fillRect(x + 43, yy + 37, 42, 56); g.fillStyle = "#e3e1d8"; g.fillRect(x + 62, yy + 37, 4, 56);
        g.fillStyle = "#c9b77f"; g.fillRect(x + 36, yy + 96, 56, 6); } });
    const emP = cvTex(512, 512, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#ffcf86"; for (let i = 0; i < 16; i++) if (on[i]) g.fillRect((i % 4) * 128 + 43, Math.floor(i / 4) * 128 + 37, 42, 56); });
    const rect = [F.W(s0, 0), F.W(s1, 0), F.W(s1, Wd), F.W(s0, Wd)];
    extruirConFachada(rect, y + PB, y + yC, matLuzVentanas(texP, emP, 0.88), 12.8, 4 * HP, "#245a3d");
    const g = grupoLocal(F, y), verde = new THREE.MeshStandardMaterial({ color: "#245a3d", roughness: 0.45, metalness: 0.35 });
    caja(g, verde, s0 - 0.45, s1 + 0.45, yC, yC + 0.55, -0.45, Wd + 0.45);                                  // cornisa verde
    caja(g, new THREE.MeshStandardMaterial({ color: "#c9b77f", roughness: 0.9 }), s0 - 0.15, s1 + 0.15, PB - 0.1, PB + 0.35, -0.15, Wd + 0.15); // moldura sobre la planta baja
    // bóveda de cañón verde (piso 8) a lo largo de la lámina
    const fl = 5.4, A = arcoShape(Wd - 0.6, 0, fl, -0.01);
    const bov = new THREE.ExtrudeGeometry(A.s, { depth: Ln + 0.6, bevelEnabled: false, curveSegments: 4 }); bov.rotateY(Math.PI / 2);
    const mb = new THREE.Mesh(bov, verde); mb.position.set(s0 - 0.3, yC + 0.55, Wd / 2); mb.castShadow = mb.receiveShadow = true; g.add(mb);
    // tímpanos rojos terracota en ambos extremos, con 2 ventanas y rosetón verde
    const B2 = arcoShape(Wd - 1.6, 0, fl - 0.55, 0), roj = new THREE.MeshStandardMaterial({ color: "#a8382c", roughness: 0.8, side: THREE.DoubleSide });
    const vid = new THREE.MeshStandardMaterial({ color: "#2b343d", roughness: 0.15, metalness: 0.5, emissive: "#3b3122", emissiveIntensity: 0.3 }); MATS_LAMP.push(vid);
    for (const [xs, sg] of [[s0 - 0.32, -1], [s1 + 0.32, 1]]) {
      const tg = new THREE.ShapeGeometry(B2.s); tg.rotateY(Math.PI / 2); const t = new THREE.Mesh(tg, roj); t.position.set(xs, yC + 0.6, Wd / 2); g.add(t);
      for (const dz of [-2.6, 2.6]) caja(g, vid, xs + sg * 0.02 - 0.03, xs + sg * 0.02 + 0.03, yC + 1.3, yC + 2.8, Wd / 2 + dz - 0.6, Wd / 2 + dz + 0.6);
      const ro = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 8, 20), verde); ro.rotation.y = Math.PI / 2; ro.position.set(xs + sg * 0.05, yC + 3.3, Wd / 2); g.add(ro);
      const rc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), vid); rc.rotation.y = sg * Math.PI / 2; rc.position.set(xs + sg * 0.04, yC + 3.3, Wd / 2); g.add(rc); }
    // marquesina verde con el nombre, en la cara larga que mira a Colón [ESTIMADO: posición centrada]
    const colon = rutas(/Crist.bal Col.n/), mid0 = F.W((s0 + s1) / 2, 0), mid1 = F.W((s0 + s1) / 2, Wd), lado0 = dmin(colon, mid0[0], mid0[1]) < dmin(colon, mid1[0], mid1[1]);
    const zf = lado0 ? 0 : Wd, sz = lado0 ? -1 : 1, sm = (s0 + s1) / 2;
    caja(g, verde, sm - 5.5, sm + 5.5, 3.2, 3.6, zf + sz * 3.5, zf); for (const dx of [-5.1, 5.1]) caja(g, verde, sm + dx - 0.1, sm + dx + 0.1, 0, 3.2, zf + sz * 3.3 - 0.1, zf + sz * 3.3 + 0.1);
    const tx = cvTex(512, 64, (c) => { c.fillStyle = "#245a3d"; c.fillRect(0, 0, 512, 64); c.fillStyle = "#f3ecd2"; c.font = "bold 40px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOTEL DON DIEGO", 256, 34); });
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; const lt = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: "#555", emissiveIntensity: 0.3, roughness: 0.6 }); MATS_LAMP.push(lt);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 0.9), lt); pl.position.set(sm, 3.85, zf + sz * 3.52); pl.rotation.y = sz < 0 ? Math.PI : 0; g.add(pl);
    const lt2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), lt); lt2.position.set(sm, yC - 1.4, zf + sz * 0.06); lt2.rotation.y = sz < 0 ? Math.PI : 0; g.add(lt2); // letrero alto
    window.__hotelDonDiego = { x: F.W(sm, Wd / 2)[0], z: F.W(sm, Wd / 2)[1], s0, s1, Wd };
    // lomo de toro tipo meseta frente al hotel en la Costanera (foto 08): 4,5 m de ancho, cuñas amarillas, 10 cm de alto
    { const hc = F.W(sm, Wd / 2); let best = null, bd = 1e9; for (const r of M.roads) if (/Costanera del Estrecho/.test(r.n || "")) for (let k = 1; k < r.p.length; k++) { const a = r.p[k - 1], c = r.p[k];
        const dx = c[0] - a[0], dz = c[1] - a[1], LL = dx * dx + dz * dz || 1; let t = ((hc[0] - a[0]) * dx + (hc[1] - a[1]) * dz) / LL; t = Math.max(0, Math.min(1, t));
        const qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(qx - hc[0], qz - hc[1]); if (d < bd) { bd = d; best = { x: qx, y: qz, a: Math.atan2(dz, dx), l: M.roadW[r.k] || 12 }; } }
      if (best && bd < 90) { best.w = 4.5; (window.LOMOS = window.LOMOS || []).push(best);
        const tex = cvTex(256, 64, (c) => { c.fillStyle = "#3d3f42"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#e0b428"; for (let i = -2; i < 12; i++) { c.beginPath(); c.moveTo(i * 26, 64); c.lineTo(i * 26 + 13, 64); c.lineTo(i * 26 + 33, 0); c.lineTo(i * 26 + 20, 0); c.fill(); } });
        const lg = new THREE.BoxGeometry(4.5, 0.1, best.l); const lm = new THREE.Mesh(lg, [new THREE.MeshStandardMaterial({ color: "#3d3f42", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#3d3f42", roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: "#3d3f42" }), new THREE.MeshStandardMaterial({ color: "#e0b428", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#e0b428", roughness: 0.8 })]);
        tex.rotation = Math.PI / 2; tex.center.set(0.5, 0.5); lm.position.set(best.x, H(best.x, best.y) + 0.1, best.y); lm.rotation.y = -best.a; lm.receiveShadow = true; scene.add(lm);
        const bol = new THREE.MeshStandardMaterial({ color: "#1c1d1f", roughness: 0.5, metalness: 0.4 }); for (const sd of [-1, 1]) for (const k2 of [-1.5, 0, 1.5]) { const o = sd * (best.l / 2 + 0.9);
          const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.65, 8), bol); b2.position.set(best.x - Math.sin(best.a) * o + Math.cos(best.a) * k2, H(best.x, best.y) + 0.33, best.y + Math.cos(best.a) * o + Math.sin(best.a) * k2); scene.add(b2); } } }
  });

  // ===== MERCADO MUNICIPAL (Costanera / 21 de Mayo, frente al Muelle Prat). Foto 10: planta baja de ladrillo con 12 vanos en arco
  // (puerta, 4 ventanas, portal central con alero oscuro, 4 ventanas, puerta, ventana), muro cortina de vidrio verdoso de 5 filas
  // con remate en arco rebajado entre dos pilares, bóveda de zinc detrás, y a la izquierda un ala de ladrillo más baja.
  const im = buscar("Mercado Municipal de Punta Arenas");
  if (im >= 0 && !map.has(im)) map.set(im, (b) => {
    const calle = rutas(/21 de Mayo|Costanera del Estrecho/), y = baseDe(b);
    const F = marcoEdif(b.p, (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return L < 15 ? 1e9 : dmin(calle, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) - L * 0.3; });
    let tM = 0, sMin = 1e9, sMax = -1e9; for (const q of b.p) { const [s, t] = F.loc(q); tM = Math.max(tM, t); sMin = Math.min(sMin, s); sMax = Math.max(sMax, s); }
    const L = F.L, Lh = Math.min(34, L), D = Math.max(14, Math.min(tM, 30)), hb = 5.4, ySp = 12.0, fl = 2.6;
    const g = grupoLocal(F, y), lad = new THREE.MeshStandardMaterial({ map: texLadrillo(), roughness: 0.92 }), ladO = new THREE.MeshStandardMaterial({ color: "#8a5f52", roughness: 0.95 });
    const horm = new THREE.MeshStandardMaterial({ color: "#bcb5a9", roughness: 0.85 }), alu = new THREE.MeshStandardMaterial({ color: "#9aa0a2", roughness: 0.35, metalness: 0.8 });
    const oscuro = new THREE.MeshStandardMaterial({ color: "#242628", roughness: 0.5, metalness: 0.4 });
    // nave: base de ladrillo, muros laterales y trasero hasta el arranque de la bóveda
    caja(g, lad, 0, Lh, -3, hb, 0, D, 2.0); caja(g, lad, 0, 0.5, hb, ySp, 0.4, D, 2.0); caja(g, lad, Lh - 0.5, Lh, hb, ySp, 0.4, D, 2.0); caja(g, lad, 0, Lh, hb, ySp, D - 0.5, D, 2.0);
    caja(g, horm, -0.1, Lh + 0.1, hb - 0.15, hb + 0.25, -0.25, 0.4);                                 // losa/cornisa de la base
    caja(g, horm, -0.1, Lh + 0.1, -0.5, 0.35, -0.35, 0.05);                                         // zócalo
    // vanos en arco (geometría: derrame claro + vidrio oscuro + reja), de izquierda a derecha según la foto [m desde el borde izq. de 34 m]
    const vidV = new THREE.MeshStandardMaterial({ color: "#1f272d", roughness: 0.12, metalness: 0.6, emissive: "#3b3122", emissiveIntensity: 0.3 }); MATS_LAMP.push(vidV);
    const derr = new THREE.MeshStandardMaterial({ color: "#b48a7a", roughness: 0.9 }), esc = Lh / 34;
    const VANOS = [[4.0, 2.3, 0, 4.0], [6.3, 1.15, 1.2, 4.1], [8.3, 1.15, 1.2, 4.1], [10.2, 1.15, 1.2, 4.1], [12.2, 1.15, 1.2, 4.1], [15.5, 3.0, 0, 4.0],
      [18.6, 1.15, 1.2, 4.1], [20.9, 1.15, 1.2, 4.1], [23.1, 1.15, 1.2, 4.1], [25.3, 1.15, 1.2, 4.1], [28.4, 2.3, 0, 4.0], [31.6, 1.15, 1.2, 4.1]];
    for (const [m, w, y0, y1] of VANOS) { const x = Lh - m * esc;
      const sh = (ww, extra) => { const s = new THREE.Shape(), r = ww / 2, yA = y1 - r; s.moveTo(-r, y0 - extra); s.lineTo(r, y0 - extra); s.lineTo(r, yA); s.absarc(0, yA, r, 0, Math.PI, false); s.lineTo(-r, y0 - extra); return s; };
      const d = new THREE.Mesh(new THREE.ShapeGeometry(sh(w + 0.36, y0 ? 0.12 : 0)), derr); d.position.set(x, 0, -0.02); d.rotation.y = Math.PI; g.add(d);
      const v = new THREE.Mesh(new THREE.ShapeGeometry(sh(w, 0)), vidV); v.position.set(x, 0, -0.06); v.rotation.y = Math.PI; g.add(v);
      for (let i = 1; i < (w > 2 ? 4 : 3); i++) caja(g, oscuro, x - w / 2 + i * w / (w > 2 ? 4 : 3) - 0.025, x - w / 2 + i * w / (w > 2 ? 4 : 3) + 0.025, y0, y1 - 0.2, -0.12, -0.08);
      if (y0) caja(g, horm, x - w / 2 - 0.2, x + w / 2 + 0.2, y0 - 0.14, y0, -0.25, 0); }
    const xp = Lh - 15.5 * esc; caja(g, oscuro, xp - 2.3, xp + 2.3, 4.15, 4.45, -1.7, 0); caja(g, horm, xp - 1.9, xp + 1.9, -0.3, 0.12, -1.3, 0); // alero del portal y peldaño
    // muro cortina de vidrio con arco rebajado entre pilares de hormigón
    const A = arcoShape(Lh - 1.6, ySp - hb, fl, 0), vidrio = new THREE.MeshPhysicalMaterial({ color: "#8fa49e", roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.62, envMapIntensity: 1.4, emissive: "#2c2618", emissiveIntensity: 0.3 });
    MATS_LAMP.push(vidrio); const cw = new THREE.Mesh(new THREE.ShapeGeometry(A.s), vidrio); cw.position.set(Lh / 2, hb + 0.25, 0.6); cw.rotation.y = Math.PI; g.add(cw);
    const fondo = new THREE.MeshStandardMaterial({ color: "#4a4741", roughness: 0.9, emissive: "#3a2f1e", emissiveIntensity: 0.3 }); MATS_LAMP.push(fondo);
    const cf = new THREE.Mesh(new THREE.ShapeGeometry(A.s), fondo); cf.position.set(Lh / 2, hb + 0.25, 3.5); cf.rotation.y = Math.PI; g.add(cf);
    const altoArco = (x) => { const u = x - Lh / 2; return hb + 0.25 + A.cyc + Math.sqrt(Math.max(0, A.R * A.R - u * u)); }; // y del arco en x local
    const NC = 13; for (let i = 0; i <= NC; i++) { const x = 0.8 + i * (Lh - 1.6) / NC; caja(g, alu, x - 0.07, x + 0.07, hb + 0.25, Math.min(altoArco(x), hb + 0.25 + (ySp - hb) + fl), 0.5, 0.68); }
    for (let r = 1; r <= 4; r++) { const yy = hb + 0.25 + r * (ySp - hb) / 4.6; caja(g, alu, 0.8, Lh - 0.8, yy - 0.06, yy + 0.06, 0.48, 0.68); }
    for (let i = 0; i < 7; i++) { const x = 3 + i * (Lh - 6) / 6 + (i % 2) * 1.3, yy = hb + 0.25 + 3 * (ySp - hb) / 4.6 - 0.3; const vv = caja(g, alu, x - 0.6, x + 0.6, yy - 0.9, yy, 0.25, 0.32); vv.rotation.x = -0.35; }
    for (let i = 0; i <= 24; i++) { const x0 = 0.8 + i * (Lh - 1.6) / 25, x1 = 0.8 + (i + 1) * (Lh - 1.6) / 25, ym = altoArco((x0 + x1) / 2); // borde del arco en hormigón
      const bb = caja(g, horm, x0, x1 + 0.05, ym, ym + 0.5, -0.1, 0.8); bb.rotation.z = Math.atan2(altoArco(x1) - altoArco(x0), x1 - x0); }
    caja(g, horm, -0.3, 0.8, hb, ySp + 0.9, -0.4, 0.9); caja(g, horm, Lh - 0.8, Lh + 0.3, hb, ySp + 0.9, -0.4, 0.9); // pilares laterales
    // bóveda de zinc (eje hacia el fondo)
    const Z = arcoShape(Lh - 0.4, 0, fl + 0.2, -0.01), zinc = new THREE.MeshStandardMaterial({ color: "#6e7378", roughness: 0.42, metalness: 0.7 });
    const bg = new THREE.ExtrudeGeometry(Z.s, { depth: D - 0.4, bevelEnabled: false, curveSegments: 4 }); const bv = new THREE.Mesh(bg, zinc); bv.position.set(Lh / 2, ySp + 0.05, 0.4); bv.castShadow = bv.receiveShadow = true; g.add(bv);
    // ala de ladrillo de 2 pisos a la izquierda (foto): 4 ventanas altas con reja y paños ciegos abajo
    const La = L - Lh; if (La > 6) { const Da = Math.min(D, 16); caja(g, lad, Lh, L, -3, 7.0, 0, Da, 2.0); caja(g, horm, Lh, L + 0.1, 7.0, 7.3, -0.15, Da);
      caja(g, new THREE.MeshStandardMaterial({ color: "#7a7d80", roughness: 0.5, metalness: 0.5 }), Lh, L, 7.3, 7.9, 0.3, Da - 0.3);
      const n = Math.max(2, Math.round(La / 4.2)); for (let i = 0; i < n; i++) { const x = Lh + (i + 0.5) * La / n;
        caja(g, vidV, x - 0.9, x + 0.9, 3.9, 6.0, -0.06, 0.02); caja(g, oscuro, x - 0.03, x + 0.03, 3.9, 6.0, -0.1, -0.06); caja(g, horm, x - 1.0, x + 1.0, 3.75, 3.9, -0.2, 0);
        caja(g, ladO, x - 0.95, x + 0.95, 0.5, 2.9, -0.04, 0.02); } }
    window.__mercado = { x: F.W(Lh / 2, -12)[0], z: F.W(Lh / 2, -12)[1], fx: F.W(Lh / 2, 0)[0], fz: F.W(Lh / 2, 0)[1] };
  });
}
// Letras "PUNTA ARENAS" en la Costanera (letras blancas recortadas sobre un pedestal)
function letrasPuntaArenas(M) {
  const p = (M.pois || []).find(q => q.n === "Letras Punta Arenas 500 años") || (M.pois || []).find(q => q.n === "Punta Arenas Sign");
  if (!p) return;
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 160;
  const g = cv.getContext("2d"); g.font = "bold 132px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.strokeStyle = "#1d3b6b"; g.strokeText("PUNTA ARENAS", 512, 86); g.fillStyle = "#ffffff"; g.fillText("PUNTA ARENAS", 512, 86);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4 });
  const y = Math.max(1.6, H(p.x, p.y));
  const grupo = new THREE.Group();
  for (let k = 0; k < 6; k++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), mat); pl.position.z = k * 0.06 - 0.15; grupo.add(pl); } // grosor
  const ped = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.5, 1.2), new THREE.MeshStandardMaterial({ color: "#9a9993", roughness: 0.9 })); ped.position.y = -1.35; grupo.add(ped);
  grupo.position.set(p.x, y + 1.6, p.y);
  grupo.rotation.y = -Math.atan2(-p.y, -p.x) + Math.PI / 2; // de cara a la ciudad
  scene.add(grupo);
}

// ------------------------------------------------------------------ Estrecho de Magallanes
let olas = null, olaT = 0, espuma = null, olaU = null, marT = 0;
function buildMar(M) {
  // plano de agua (se ve donde el terreno queda bajo 0 m, o sea, en el mar)
  const g = new THREE.PlaneGeometry(200000, 200000); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: "#2b4a63", metalness: 0.25, roughness: 0.22 });
  const sea = new THREE.Mesh(g, mat); sea.position.y = -0.15; scene.add(sea);
  // parche de olas que sigue a la cámara (geometría animada con suma de senos; amplitud según viento)
  const og = new THREE.PlaneGeometry(900, 900, 150, 150); og.rotateX(-Math.PI / 2);
  const om = new THREE.MeshStandardMaterial({ color: "#2f5470", metalness: 0.3, roughness: 0.18, transparent: true, opacity: 0.94 });
  olaU = { uT: { value: 0 }, uAmp: { value: 0.2 }, uOff: { value: new THREE.Vector2() } };
  om.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, olaU);
    sh.vertexShader = "uniform float uT; uniform float uAmp; uniform vec2 uOff;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `float olaX = position.x + uOff.x, olaZ = position.z + uOff.y;
        float ola1 = olaX * 0.09 + uT * 1.6, ola2 = olaX * 0.05 - olaZ * 0.07 + uT * 1.1, ola3 = olaZ * 0.17 + olaX * 0.03 + uT * 2.3;
        vec3 objectNormal = normalize(vec3(-uAmp * (0.09 * cos(ola1) + 0.03 * cos(ola2) + 0.0105 * cos(ola3)), 1.0, -uAmp * (-0.042 * cos(ola2) + 0.0595 * cos(ola3))));`)
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, uAmp * (sin(ola1) + 0.6 * sin(ola2) + 0.35 * sin(ola3)), position.z);"); };
  olas = new THREE.Mesh(og, om);
  scene.add(olas);
  // espuma en la línea de costa (borde del polígono del mar, sin los puntos lejanos de cierre)
  const coast = M.sea.slice(0, -2), foam = new Geo(), white = COL("#f2f5f7");
  for (let i = 1; i < coast.length; i++) {
    const [ax, az] = coast[i - 1], [bx, bz] = coast[i], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
    // el agua queda a la derecha del recorrido (sur->norte): la espuma hacia el lado del mar
    foam.quad([ax, 0.12, az], [bx, 0.12, bz], [bx - nx * 3.5, 0.12, bz - nz * 3.5], [ax - nx * 3.5, 0.12, az - nz * 3.5], white);
  }
  espuma = foam.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(espuma);
}
function updateMar(dt) {
  if (!olas) return;
  olaT += dt;
  const cx = Math.round(camera.position.x / 6) * 6, cz = Math.round(camera.position.z / 6) * 6;
  if ((marT -= dt) <= 0) { marT = 1.5; let c = window.inSea(cx, cz); // el parche de olas (±450 m) solo se dibuja si hay mar a su alcance
    for (let k = 0; k < 12 && !c; k++) { const a = k * Math.PI / 6; c = window.inSea(cx + Math.cos(a) * 230, cz + Math.sin(a) * 230) || window.inSea(cx + Math.cos(a) * 460, cz + Math.sin(a) * 460); }
    olas.visible = !!c || camera.position.y > 60; }
  olas.position.set(cx, 0, cz);
  const ws = window.wind ? window.wind.s : 10; // con ráfagas, más oleaje
  olaU.uT.value = olaT % 6283.18; olaU.uAmp.value = 0.12 + ws * 0.018; olaU.uOff.value.set(cx, cz);
  espuma.material.opacity = 0.35 + 0.25 * Math.sin(olaT * 1.3);
}

// ------------------------------------------------------------------ horizonte: cerros del oeste y Tierra del Fuego
function buildLejano() {
  const L = window.LEJANO; if (!L) return;
  const g = new THREE.PlaneGeometry((L.w - 1) * L.step, (L.h - 1) * L.step, L.w - 1, L.h - 1);
  g.rotateX(-Math.PI / 2); g.translate(L.x0 + (L.w - 1) * L.step / 2, 0, L.y0 + (L.h - 1) * L.step / 2);
  const pos = g.attributes.position, cols = [], c = new THREE.Color();
  const bruma = COL("#b9c3cc"), estepa = COL("#7d7a55"), bosque = COL("#2f4a2c"), alto = COL("#6b6658"), nieve = COL("#e8ecef");
  for (let i = 0; i < pos.count; i++) {
    const z = L.z[i];
    const D = window.MAP.dem, px = pos.getX(i), pz = pos.getZ(i);
    const dentro = D && px > D.x0 + 200 && px < D.x0 + (D.w - 1) * D.step - 200 && pz > D.y0 + 200 && pz < D.y0 + (D.h - 1) * D.step - 200;
    pos.setY(i, dentro ? -30 : z <= 0 ? -6 : z - 4); // dentro de la ciudad manda el terreno detallado
    if (z < 120) c.copy(estepa); else if (z < 450) c.copy(estepa).lerp(bosque, Math.min(1, (z - 120) / 150)); // bosque de lenga en los cerros
    else if (z < 700) c.copy(bosque).lerp(alto, (z - 450) / 250); else c.copy(alto).lerp(nieve, Math.min(1, (z - 700) / 120));
    // bruma atmosférica propia (la niebla general borraría Tierra del Fuego a 30-40 km)
    const dist = Math.hypot(px, pz); c.lerp(bruma, Math.min(0.82, Math.pow(dist / 48000, 0.8)));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
}

// ------------------------------------------------------------------ Costanera del Estrecho (Street View)
// Del lado del mar: franja de pasto seco, ciclovía roja con línea blanca segmentada, paseo de hormigón claro,
// hilera de pilares cuadrados de hormigón, faroles delgados oscuros y parapeto blanco ondulado sobre el agua.
function buildCostanera(M) {
  const inSea = window.inSea;
  const geo = new Geo(), dash = new Geo();
  const cPasto = COL("#9b9060"), cCiclo = COL("#b5574b"), cPaseo = COL("#bdb9b0"), cParapeto = COL("#ecebe6"), cBlanco = COL("#f4f4f4");
  const pilares = [], faroles = [], DRC = new Set(M.drivable);
  for (const r of M.roads) {
    if (!/Costanera del Estrecho/i.test(r.n)) continue;
    const w = (M.roadW[r.k] || 10) / 2;
    const pts = densify(r.p, 4);
    // por punto: lado del mar y distancia a la costa; luego suavizado para que el paseo sea continuo
    const info = pts.map(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, side = 0;
      for (let d = 8; d <= 90 && !side; d += 4) { if (inSea(x + nx * d, z + nz * d)) side = 1; else if (inSea(x - nx * d, z - nz * d)) side = -1; }
      let costa = 0; if (side) { nx *= side; nz *= side; costa = 8; while (costa < 95 && !inSea(x + nx * costa, z + nz * costa)) costa += 1;
        // si hay edificios entre la calle y el mar, ese no es el lado del paseo
        for (let d = 6; d < Math.min(costa, 40); d += 3) { const qx = x + nx * d, qz = z + nz * d; const tmp = []; gQuery(bGrid, bSt, qx, qz, qx, qz, tmp);
          if (tmp.some(i => window.pip(qx, qz, blds[i].p))) { side = 0; break; } } }
      return { side, costa, nx, nz };
    });
    // doble vía: decidir por calle completa cuál calzada da al mar (votación por puntos)
    { let votos = 0, total = 0;
      for (let i = 0; i < pts.length; i += 3) { const I = info[i]; if (!I.side) continue; total++;
        const [x, z] = pts[i];
        hay: for (const r2 of M.roads) { if (r2 === r || !DRC.has(r2.k)) continue;
          for (let v = 1; v < r2.p.length; v++) { const p0 = r2.p[v - 1], p1 = r2.p[v];
            if (Math.abs(p0[0] - x) > 60 && Math.abs(p1[0] - x) > 60) continue;
            for (let d = 4; d <= 24; d += 2) { const qx = x + I.nx * d, qz = z + I.nz * d, dx = p1[0] - p0[0], dz = p1[1] - p0[1], LL = dx * dx + dz * dz;
              let t = LL ? ((qx - p0[0]) * dx + (qz - p0[1]) * dz) / LL : 0; t = Math.max(0, Math.min(1, t));
              if (Math.hypot(p0[0] + dx * t - qx, p0[1] + dz * t - qz) < (M.roadW[r2.k] || 7) / 2) { votos++; break hay; } } } } }
      r.__tierra = total > 0 && votos / total > 0.5; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < info.length - 1; i++) if (info[i].side && info[i - 1].side && info[i + 1].side) info[i].costa = (info[i - 1].costa + info[i].costa * 2 + info[i + 1].costa) / 4;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
      const I = info[i], I0 = info[i - 1];
      if (!I.side || !I0.side || I.side !== I0.side) continue;
      if (r.__tierra) continue; // calzada interior de la doble vía
      const nx = (I.nx + I0.nx) / 2, nz = (I.nz + I0.nz) / 2;
      const costa = (I.costa + I0.costa) / 2;
      const o0 = w + 0.3, borde = Math.max(o0 + 9, costa + 2); // el paseo se construye hasta un poco sobre el agua (relleno)
      // si hay otra calzada (doble vía) más cerca del mar, empezar después de ella
      const yA = Math.max(1.4, H(ax + nx * o0, az + nz * o0)) + 0.12, yB = Math.max(1.4, H(bx + nx * o0, bz + nz * o0)) + 0.12;
      const band = (o1, o2, col, dy = 0) => geo.quad([ax + nx * o1, yA + dy, az + nz * o1], [bx + nx * o1, yB + dy, bz + nz * o1], [bx + nx * o2, yB + dy, bz + nz * o2], [ax + nx * o2, yA + dy, az + nz * o2], col);
      band(o0, o0 + 2.5, cPasto);
      band(o0 + 2.5, o0 + 5.0, cCiclo, 0.01);
      band(o0 + 5.0, borde, cPaseo);
      // línea blanca segmentada de la ciclovía
      if (i % 2 === 0) { const oc = o0 + 3.75; dash.quad([ax + nx * (oc - 0.06), yA + 0.03, az + nz * (oc - 0.06)], [ax + ux * 2 + nx * (oc - 0.06), yA + 0.03, az + uz * 2 + nz * (oc - 0.06)], [ax + ux * 2 + nx * (oc + 0.06), yA + 0.03, az + uz * 2 + nz * (oc + 0.06)], [ax + nx * (oc + 0.06), yA + 0.03, az + nz * (oc + 0.06)], cBlanco); }
      // parapeto blanco ondulado (muro hasta el agua por fuera)
      const ond = 0.9 + 0.12 * Math.sin(i * 0.9);
      geo.quad([ax + nx * borde, -1.5, az + nz * borde], [bx + nx * borde, -1.5, bz + nz * borde], [bx + nx * borde, yB + ond, bz + nz * borde], [ax + nx * borde, yA + ond, az + nz * borde], cParapeto);
      geo.quad([ax + nx * (borde - 0.35), yA, az + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB, bz + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB + ond, bz + nz * (borde - 0.35)], [ax + nx * (borde - 0.35), yA + ond, az + nz * (borde - 0.35)], cParapeto);
      geo.quad([ax + nx * (borde - 0.35), yA + ond, az + nz * (borde - 0.35)], [bx + nx * (borde - 0.35), yB + ond, bz + nz * (borde - 0.35)], [bx + nx * borde, yB + ond, bz + nz * borde], [ax + nx * borde, yA + ond, az + nz * borde], cParapeto);
      if (i % 2 === 0) pilares.push([ax + nx * (o0 + 7.5), yA, az + nz * (o0 + 7.5)]);
      if (i % 6 === 0) faroles.push([ax + nx * (o0 + 5.6), yA, az + nz * (o0 + 5.6)]);
    }
  }
  geo.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1500, (me) => { me.receiveShadow = true; });
  dash.trozos(new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }), 450);
  const inst = (gm, mat, list) => instTrozos(gm, mat, list, enPos, 600, (im) => { im.castShadow = true; });
  const pg = new THREE.BoxGeometry(0.4, 2.8, 0.4); pg.translate(0, 1.4, 0);
  inst(pg, new THREE.MeshStandardMaterial({ color: "#a3a29d", roughness: 0.9 }), pilares);
  const fg = new THREE.CylinderGeometry(0.06, 0.09, 5.5, 8); fg.translate(0, 2.75, 0);
  const fh = new THREE.CylinderGeometry(0.2, 0.12, 0.5, 8); fh.translate(0, 5.7, 0);
  inst(fg, new THREE.MeshStandardMaterial({ color: "#1d2533", metalness: 0.6, roughness: 0.4 }), faroles);
  inst(fh, new THREE.MeshStandardMaterial({ color: "#fff6dd", emissive: "#ffe9b0", emissiveIntensity: 0.4 }), faroles);
}

// ------------------------------------------------------------------ ríos en su "hoyo"
function carveMap(M, D) {
  const carve = new Float32Array(D.w * D.h);
  for (const r of M.rivers) {
    if (r.u) continue;
    const reach = r.w / 2 + (r.t === "canal" ? 0 : r.d * 0.9) + 16;
    for (const [x, z] of densify(r.p, 6)) {
      const i0 = Math.floor((x - reach - D.x0) / D.step), i1 = Math.ceil((x + reach - D.x0) / D.step);
      const j0 = Math.floor((z - reach - D.y0) / D.step), j1 = Math.ceil((z + reach - D.y0) / D.step);
      for (let j = Math.max(0, j0); j <= Math.min(D.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(D.w - 1, i1); i++) {
        const gx = D.x0 + i * D.step, gz = D.y0 + j * D.step, d = Math.hypot(gx - x, gz - z);
        if (d < reach) carve[j * D.w + i] = Math.max(carve[j * D.w + i], r.d + 0.8); // todo el entorno bajo el fondo: las orillas las tapa la franja
      }
    }
  }
  return carve;
}
function buildRivers(M) {
  const DR = new Set(M.drivable);
  // segmentos de calles con puente (para no poner baranda del río encima del puente)
  const roadSegs = [];
  let cx0 = 1e9, cz0 = 1e9, cx1 = -1e9, cz1 = -1e9;
  for (const r of M.rivers) if (r.t === "canal" && !r.u) for (const [x, z] of r.p) { cx0 = Math.min(cx0, x); cz0 = Math.min(cz0, z); cx1 = Math.max(cx1, x); cz1 = Math.max(cz1, z); }
  const inBox = ([x, z]) => x > cx0 - 40 && x < cx1 + 40 && z > cz0 - 40 && z < cz1 + 40;
  for (const r of M.roads) if (DR.has(r.k) || r.b) for (let i = 1; i < r.p.length; i++) if (inBox(r.p[i - 1]) || inBox(r.p[i])) roadSegs.push([r.p[i - 1], r.p[i], (M.roadW[r.k] || 6) / 2 + 1.5]);
  const onRoad = (x, z) => {
    for (const [A, B, hw] of roadSegs) {
      if (Math.abs(A[0] - x) > 60 && Math.abs(B[0] - x) > 60) continue;
      const dx = B[0] - A[0], dz = B[1] - A[1], L = dx * dx + dz * dz;
      let t = L ? ((x - A[0]) * dx + (z - A[1]) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(A[0] + dx * t - x, A[1] + dz * t - z) < hw) return true;
    }
    return false;
  };
  const wall = new Geo(), water = new Geo(), bank = new Geo();
  const cWall = COL("#9a978e"), cFloor = COL("#7d7a70"), cWater = COL("#4e5c63"), cGrass = COL("#56663f"), cBank = COL("#6a6a48");
  const rails = [], posts = [];
  for (const r of M.rivers) {
    if (r.u) continue;
    const pts = densify(r.p, 3), hw = r.w / 2;
    // altura del borde = la menor de ambas orillas (suavizada)
    const tops = pts.map(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      return Math.min(H(x + nx * (hw + 1), z + nz * (hw + 1)), H(x - nx * (hw + 1), z - nz * (hw + 1)));
    });
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      const ta = tops[i - 1], tb = tops[i], ba = ta - r.d, bb = tb - r.d;
      const canal = r.t === "canal";
      const inset = canal ? 0 : r.d * 0.9; // los zanjones tienen talud
      // fondo y agua
      const fw = hw - (canal ? 0 : Math.min(hw * 0.6, 0.6));
      water.quad([ax + nx * fw, ba + 0.35, az + nz * fw], [bx + nx * fw, bb + 0.35, bz + nz * fw], [bx - nx * fw, bb + 0.35, bz - nz * fw], [ax - nx * fw, ba + 0.35, az - nz * fw], cWater);
      wall.quad([ax + nx * fw, ba, az + nz * fw], [bx + nx * fw, bb, bz + nz * fw], [bx - nx * fw, bb, bz - nz * fw], [ax - nx * fw, ba, az - nz * fw], cFloor);
      for (const sd of [1, -1]) {
        const o1 = (fw) * sd, o2 = (hw + inset) * sd;
        // muro vertical (canal) o talud de pasto (zanjón)
        const col = canal ? cWall : cBank;
        wall.quad([ax + nx * o1, ba, az + nz * o1], [bx + nx * o1, bb, bz + nz * o1], [bx + nx * o2, tb + 0.05, bz + nz * o2], [ax + nx * o2, ta + 0.05, az + nz * o2], col);
        // franja de orilla a nivel de calle (tapa la caída del terreno rebajado)
        // orilla a nivel de calle: 1.8 m de vereda (canal) y luego pasto hasta 32 m (cubre el terreno rebajado)
        const oc = (hw + inset + (canal ? 1.8 : 0.01)) * sd, o3 = (hw + inset + 32) * sd;
        const Pq = (x, z, k) => [x, H(x, z) + k, z];
        if (canal) bank.quad([ax + nx * o2, ta + 0.04, az + nz * o2], [bx + nx * o2, tb + 0.04, bz + nz * o2], Pq(bx + nx * oc, bz + nz * oc, 0.04), Pq(ax + nx * oc, az + nz * oc, 0.04), COL("#8c8a83"));
        // en curvas la franja del lado interno puede cruzar el cauce: acortarla
        let o3b = o3;
        for (let k = 0; k < 6 && (window.enCauce(ax + nx * o3b, az + nz * o3b, 0.5) || window.enCauce(bx + nx * o3b, bz + nz * o3b, 0.5) || window.enCauce((ax + bx) / 2 + nx * o3b * 0.5, (az + bz) / 2 + nz * o3b * 0.5, 0.5)); k++) o3b = oc + (o3b - oc) * 0.5;
        if (!window.enCauce(ax + nx * o3b, az + nz * o3b, 0.5))
          bank.quad(Pq(ax + nx * oc, az + nz * oc, 0.025), Pq(bx + nx * oc, bz + nz * oc, 0.025), Pq(bx + nx * o3b, bz + nz * o3b, 0.0), Pq(ax + nx * o3b, az + nz * o3b, 0.0), cGrass);
        // baranda verde (Las Minas, como en Street View) salvo sobre puentes
        if (canal) {
          const px = ax + nx * (o2 + sd * 0.2), pz = az + nz * (o2 + sd * 0.2);
          const qx = bx + nx * (o2 + sd * 0.2), qz = bz + nz * (o2 + sd * 0.2);
          if (!onRoad(px, pz) && !onRoad(qx, qz)) {
            rails.push(px, ta + 1.0, pz, qx, tb + 1.0, qz, px, ta + 0.5, pz, qx, tb + 0.5, qz);
            if (i % 1 === 0) posts.push([px, ta, pz]);
          }
        }
      }
    }
  }
  wall.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1300, (me) => { me.receiveShadow = true; });
  bank.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 1300);
  water.trozos(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.9 }), 1300);
  // baranda verde: dos pasamanos + postes (por celdas)
  { const railMat = new THREE.LineBasicMaterial({ color: "#2f7a4a" }), cel = new Map();
    for (let i = 0; i < rails.length; i += 6) { const k = Math.floor(rails[i] / CELDA) + "," + Math.floor(rails[i + 2] / CELDA); let l = cel.get(k); if (!l) cel.set(k, l = []); for (let j = 0; j < 6; j++) l.push(rails[i + j]); }
    for (const [k, l] of cel) { const [cx, cz] = k.split(",").map(Number), rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(l, 3)); rg.computeBoundingSphere();
      registrar(new THREE.LineSegments(rg, railMat), (cx + 0.5) * CELDA, (cz + 0.5) * CELDA, 420); } }
  const pg = new THREE.BoxGeometry(0.06, 1.0, 0.06); pg.translate(0, 0.5, 0);
  instTrozos(pg, new THREE.MeshStandardMaterial({ color: "#2f7a4a", metalness: 0.4, roughness: 0.5 }), posts, enPos, 320);
  // puentes: parapetos de hormigón a ambos lados
  const par = new Geo(), cPar = COL("#a9a69c");
  for (const r of M.roads) {
    if (!r.b) continue;
    const hw = (M.roadW[r.k] || 6) / 2 + (DR.has(r.k) ? 2.6 : 0.3);
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      for (const sd of [1, -1]) {
        const x1 = ax + nx * hw * sd, z1 = az + nz * hw * sd, x2 = bx + nx * hw * sd, z2 = bz + nz * hw * sd;
        const y1 = H(ax, az) + 0.1, y2 = H(bx, bz) + 0.1;
        par.quad([x1, y1, z1], [x2, y2, z2], [x2, y2 + 0.9, z2], [x1, y1 + 0.9, z1], cPar);
      }
    }
  }
  par.trozos(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 900);
}

// ------------------------------------------------------------------ mobiliario urbano
function buildStreetFurniture(M) {
  const DR = new Set(["residential", "tertiary", "secondary", "primary", "unclassified", "living_street", "trunk"]);
  const poles = [], lanterns = [], bins = [], wires = [];
  for (const r of M.roads) {
    if (!DR.has(r.k)) continue;
    const w = M.roadW[r.k] || 7, pts = densify(r.p, 4);
    let acc = 17, prev = null;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      acc += L;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
      const centro = Math.hypot(bx, bz) < 520;
      const step = centro ? 26 : 36;
      if (acc < step) continue;
      acc = 0;
      if (centro) {
        for (const sd of [1, -1]) {
          const x = bx + nx * sd * (w / 2 + 1.6), z = bz + nz * sd * (w / 2 + 1.6);
          if (window.enCalzada && enCalzada(x, z, 0.5)) continue; // esquina: caería en la calle que cruza
          lanterns.push([x, H(x, z), z]); LAMPARAS.push([x, H(x, z), z]);
          if (Math.random() < 0.35) { const x2 = x + ux * 3, z2 = z + uz * 3; bins.push([x2, H(x2, z2), z2]); }
        }
      } else {
        const x = bx + nx * (w / 2 + 1.8), z = bz + nz * (w / 2 + 1.8), y = H(x, z);
        if (window.enCalzada && enCalzada(x, z, 0.5)) { acc = step - 4; continue; } // reintenta 4 m más allá
        poles.push([x, y, z, Math.atan2(-nz, -nx)]); { const a = Math.atan2(-nz, -nx); LAMPARAS.push([x + Math.cos(a) * 1.85, y, z + Math.sin(a) * 1.85]); }
        if (prev) for (const dh of [8.2, 7.7, 7.2]) wires.push(prev[0], prev[1] + dh, prev[2], x, y + dh, z);
        prev = [x, y, z];
        if (Math.random() < 0.08) { const x2 = x + ux * 2, z2 = z + uz * 2; bins.push([x2, H(x2, z2), z2]); }
      }
    }
  }
  // postes de concreto (8.5 m) con brazo y luminaria tipo cobra. MOTOR: poste + cruceta + brazo fusionados (color por vértice),
  // instancias por celda de 400 m visibles a < 520 m (antes: 4 InstancedMesh globales de 15 mil instancias siempre dibujados)
  const cConc = COL("#a7a49c"), cMet = COL("#6d7174"), cFie = COL("#121212");
  const poleG = new THREE.CylinderGeometry(0.12, 0.17, 8.6, 6); poleG.translate(0, 4.3, 0);
  const armG = new THREE.BoxGeometry(1.8, 0.08, 0.08); armG.translate(0.9, 7.4, 0);
  const headG = new THREE.BoxGeometry(0.6, 0.14, 0.28); headG.translate(1.85, 7.35, 0);
  const crossG = new THREE.BoxGeometry(0.08, 0.08, 1.4); crossG.translate(0, 8.0, 0);
  const posteG = fusionar([[poleG, cConc], [crossG, cConc], [armG, cMet]]);
  const mobMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.15 });
  const fierroMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 });
  const lampOn = new THREE.MeshStandardMaterial({ color: "#fff6dd", emissive: "#ffe9b0", emissiveIntensity: 0.4 });
  MATS_LAMP.push(lampOn);
  const placePole = ([x, y, z, a]) => _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, -a), _UNO);
  instTrozos(posteG, mobMat, poles, placePole, 520); poles.forEach(e => e.__a = [e.__im, e.__i]);
  instTrozos(headG, lampOn, poles, placePole, 700);
  for (const e of poles) POSTES.add({ k: "poste", x: e[0], y: e[2], r: 0.2, base: [e[0], e[1], e[2]], yaw: -e[3], partes: [e.__a, [e.__im, e.__i]], piezas: [[posteG, mobMat], [headG, lampOn]] });
  { const cel = new Map(), wMat = new THREE.LineBasicMaterial({ color: "#1a1a1a" }); // cables por celda
    for (let i = 0; i < wires.length; i += 6) { const k = Math.floor(wires[i] / CELDA) + "," + Math.floor(wires[i + 2] / CELDA); let l = cel.get(k); if (!l) cel.set(k, l = []); for (let j = 0; j < 6; j++) l.push(wires[i + j]); }
    for (const [k, l] of cel) { const [cx, cz] = k.split(",").map(Number), wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(l, 3)); wg.computeBoundingSphere();
      registrar(new THREE.LineSegments(wg, wMat), (cx + 0.5) * CELDA, (cz + 0.5) * CELDA, 380); } }
  // faroles negros de fierro (centro)
  const lpG = new THREE.CylinderGeometry(0.07, 0.13, 3.9, 8); lpG.translate(0, 1.95, 0);
  const lbG = new THREE.CylinderGeometry(0.24, 0.13, 0.6, 6); lbG.translate(0, 4.2, 0);
  const lcG = new THREE.ConeGeometry(0.32, 0.32, 6); lcG.translate(0, 4.65, 0);
  const farolG = fusionar([[lpG, cFie], [lcG, cFie]]);
  instTrozos(farolG, fierroMat, lanterns, enPos, 520); lanterns.forEach(e => e.__a = [e.__im, e.__i]);
  instTrozos(lbG, lampOn, lanterns, enPos, 700);
  for (const e of lanterns) POSTES.add({ k: "farol", x: e[0], y: e[2], r: 0.15, base: [e[0], e[1], e[2]], yaw: 0, partes: [e.__a, [e.__im, e.__i]], piezas: [[farolG, fierroMat], [lbG, lampOn]] });
  // basureros cilíndricos negros con tapa
  const binG = new THREE.CylinderGeometry(0.28, 0.26, 0.85, 12); binG.translate(0, 0.42 + 0.1, 0);
  const binPost = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6); binPost.translate(0.33, 0.5, 0);
  const basuG = fusionar([[binG, cFie], [binPost, cFie]]);
  instTrozos(basuG, fierroMat, bins, enPos, 220);
  for (const e of bins) POSTES.add({ k: "basurero", x: e[0], y: e[2], r: 0.3, base: [e[0], e[1], e[2]], yaw: 0, partes: [[e.__im, e.__i]], piezas: [[basuG, fierroMat]] });
  buildPozosDeLuz();
}

// ------------------------------------------------------------------ postes que se caen al chocarlos
// window.POSTES: registro con grilla de 8 m (game.js chocarPostes lo consulta). Al botar uno se oculta su instancia y cae una copia
// girando sobre la base hacia donde iba el auto; a > 450 m (y 25 s después) se vuelve a parar, para que la ciudad no quede pelada.
const POSTES = (() => {
  const lista = [], grid = new Map(), caidos = [], CEL = 8, CERO = new THREE.Matrix4().makeScale(0, 0, 0), tmp = [];
  const key = (i, j) => i * 100003 + j;
  function add(p) { p.mats = p.partes ? p.partes.map(([im, i]) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m; }) : null;
    lista.push(p); const k = key(Math.floor(p.x / CEL), Math.floor(p.y / CEL)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(p); }
  function cerca(x, y) { tmp.length = 0; const i0 = Math.floor(x / CEL), j0 = Math.floor(y / CEL);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = grid.get(key(i, j)); if (l) for (const p of l) tmp.push(p); }
    return tmp; }
  function botar(p, vx, vy) {
    if (p.caido) return; p.caido = true;
    const v = Math.hypot(vx, vy) || 1, dx = vx / v, dz = vy / v;
    const eje = new THREE.Vector3(dz, 0, -dx); // cae hacia donde iba el auto
    let obj;
    if (p.grupo) { obj = p.grupo; for (const s of p.apagar) { s.roto = true; for (let i = 0; i < 3; i++) s.im.setColorAt(s.i0 + i, LUZ_SIG["ryg"[i]][0]); s.im.instanceColor.needsUpdate = true; } }
    else { p.partes.forEach(([im, i]) => { im.setMatrixAt(i, CERO); im.instanceMatrix.needsUpdate = true; });
      obj = new THREE.Group(); for (const [g, m] of p.piezas) { const me = new THREE.Mesh(g, m); me.castShadow = true; obj.add(me); }
      obj.matrixAutoUpdate = false; scene.add(obj); }
    const lento = p.k === "basurero" ? 0.35 : p.k === "pare" ? 0.5 : 0.85;
    caidos.push({ p, obj, eje, t: 0, dur: lento, max: p.k === "basurero" ? 1.57 : 1.53 + Math.random() * 0.05, empuje: p.k === "basurero" ? Math.min(6, v * 0.3) : 0, dx, dz });
    if (caidos.length > 80) levantar(caidos.shift());
  }
  function levantar(c) { const p = c.p; p.caido = false;
    if (p.grupo) { p.grupo.matrix.compose(_p3.set(...p.base), _q.identity(), _UNO); for (const s of p.apagar) { s.roto = false; s.l = ""; } }
    else { p.partes.forEach(([im, i], n) => { im.setMatrixAt(i, p.mats[n]); im.instanceMatrix.needsUpdate = true; }); scene.remove(c.obj); } }
  const qy = new THREE.Quaternion(), qa = new THREE.Quaternion();
  function update(dt, fx, fz) {
    for (let n = caidos.length - 1; n >= 0; n--) { const c = caidos[n];
      if (c.t > 25 && Math.hypot(c.p.x - fx, c.p.y - fz) > 450) { levantar(c); caidos.splice(n, 1); continue; }
      if (c.t > c.dur + 0.6) { c.t += dt; continue; }
      c.t += dt; const u = Math.min(1, c.t / c.dur);
      let ang = c.max * u * u; if (u >= 1) ang = c.max - Math.abs(Math.sin((c.t - c.dur) * 14)) * 0.12 * Math.max(0, 1 - (c.t - c.dur) / 0.6); // rebote al tocar el suelo
      const b = c.p.base, desl = c.empuje * Math.min(1, c.t / 0.6);
      qy.setFromAxisAngle(_EJEY, c.p.yaw); qa.setFromAxisAngle(c.eje, ang);
      c.obj.matrix.compose(_p3.set(b[0] + c.dx * desl, b[1] + (c.p.k === "basurero" ? 0.28 * u : 0), b[2] + c.dz * desl), qa.multiply(qy), _UNO);
    }
  }
  return { lista, add, cerca, botar, update, caidos };
})();
window.POSTES = POSTES;

// ------------------------------------------------------------------ semáforos
// MOTOR: cada cruce semaforizado son 2 objetos (postes + cajas fusionados, y las 24 luces como un InstancedMesh con color por
// instancia) visibles a < 330 m. Antes: 34 meshes por cruce (5.700 objetos en la escena) recorridos en cada frame.
const sigLamps = []; // {sg, ns, im, i0, l}
const LUZ_SIG = { r: [new THREE.Color("#2a0505"), new THREE.Color(3.2, 0.12, 0.1)], y: [new THREE.Color("#2a1e05"), new THREE.Color(3.0, 1.5, 0.1)], g: [new THREE.Color("#052a0b"), new THREE.Color(0.2, 3.0, 0.5)] };
function buildSignals() {
  const cMetal = COL("#2a2d30"), cCaja = COL("#161616"), cRojo = COL("#c81818"); // cajas negras (Street View, centro)
  const sigMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const zebra = new Geo(), white = COL("#eeeeee");
  const poleG = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8), boxG = new THREE.BoxGeometry(0.32, 1.0, 0.32), lampG = new THREE.SphereGeometry(0.11, 8, 6);
  // disco PARE: poste + octógono rojo en una sola geometría (el disco mira hacia +x local)
  const pPole = new THREE.CylinderGeometry(0.08, 0.1, 2.52, 8); pPole.translate(0, 1.26, 0);
  const pSign = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 8); pSign.rotateY(Math.PI / 8); pSign.rotateZ(-Math.PI / 2); pSign.translate(0, 2.6, 0);
  const pareG = fusionar([[pPole, cMetal], [pSign, cRojo]]), pares = [];
  for (const sg of window.SIG || []) {
    const gy = H(sg.x, sg.y);
    if (sg.k === "C" && sg.a !== undefined) {
      const ux = Math.cos(sg.a), uz = Math.sin(sg.a), vx = -uz, vz = ux;
      for (let k = -sg.w / 2 + 0.3; k < sg.w / 2 - 0.3; k += 1) {
        const P = (a, b) => [sg.x + ux * a + vx * b, gy + 0.14, sg.y + uz * a + vz * b];
        zebra.quad(P(-1.5, k), P(1.5, k), P(1.5, k + 0.5), P(-1.5, k + 0.5), white);
      }
      continue;
    }
    if (!sg.poles) continue; // sin calle cercana: no se dibuja
    if (sg.k === "P") { const [px, pz] = sg.poles[0]; pares.push([px, H(px, pz), pz, (sg.a || 0) + Math.PI]); continue; } // en la vereda, mirando a los autos que llegan
    if (sg.k !== "S") continue;
    for (const [px, pz] of sg.poles) { // dos postes en esquinas opuestas del cruce; cada uno es su propio grupo (se puede botar)
      const py = H(px, pz), partes = [], lamps = [], heads = [];
      partes.push([poleG, cMetal, mT(0, 2.1, 0)]);
      for (const ns of [false, true]) { // una cabeza por eje (E-O y N-S), dos caras cada una
        for (const dir of [1, -1]) {
          const ang = (ns ? Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0), ry = -ang + Math.PI; // mira hacia los autos que llegan
          const gx = -Math.cos(ang) * 0.2, gyy = 3.6, gz = -Math.sin(ang) * 0.2;
          partes.push([boxG, cCaja, new THREE.Matrix4().makeRotationY(ry).setPosition(gx, gyy, gz)]);
          heads.push({ ns, i0: lamps.length });
          for (let i = 0; i < 3; i++) lamps.push([gx + 0.17 * Math.cos(ry), gyy + 0.3 - i * 0.3, gz - 0.17 * Math.sin(ry)]);
        }
      }
      const grp = new THREE.Group(), cuerpo = new THREE.Mesh(fusionar(partes), sigMat); cuerpo.castShadow = true;
      const im = new THREE.InstancedMesh(lampG, lampMat, lamps.length);
      lamps.forEach((e, i) => { im.setMatrixAt(i, enPos(e)); im.setColorAt(i, LUZ_SIG["ryg"[i % 3]][0]); }); im.computeBoundingSphere();
      grp.add(cuerpo, im); grp.position.set(px, py, pz); registrar(grp, px, pz, 330);
      const ent = { k: "semaforo", x: px, y: pz, r: 0.15, base: [px, py, pz], yaw: 0, grupo: grp, apagar: [] };
      for (const h of heads) { const sl = { sg, ns: h.ns, im, i0: h.i0, l: "" }; sigLamps.push(sl); ent.apagar.push(sl); }
      POSTES.add(ent);
    }
  }
  instTrozos(pareG, sigMat, pares, ([x, y, z, a]) => _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, a), _UNO), 300);
  for (const e of pares) POSTES.add({ k: "pare", x: e[0], y: e[2], r: 0.12, base: [e[0], e[1], e[2]], yaw: e[3], partes: [[e.__im, e.__i]], piezas: [[pareG, sigMat]] });
  zebra.trozos(new THREE.MeshLambertMaterial({ vertexColors: true }), 420);
}
function updateSignals(fx, fz) {
  for (const s of sigLamps) {
    if (s.roto) continue; // semáforo botado: queda apagado
    if (Math.abs(s.sg.x - fx) > 330 || Math.abs(s.sg.y - fz) > 330) continue;
    const l = window.luzSemaforo(s.sg, s.ns);
    if (l === s.l) continue; s.l = l;
    s.im.setColorAt(s.i0, LUZ_SIG.r[l === "r" ? 1 : 0]); s.im.setColorAt(s.i0 + 1, LUZ_SIG.y[l === "y" ? 1 : 0]); s.im.setColorAt(s.i0 + 2, LUZ_SIG.g[l === "g" ? 1 : 0]);
    s.im.instanceColor.needsUpdate = true;
  }
}

// baliza del objetivo (GPS: destino marcado, viaje de Ruta Austral, trabajo del Muro): haz de luz vertical pulsante de 80 m
// y anillo en el suelo, visible desde lejos. Se apaga al entrar al radio y aparece en el siguiente punto cuando el objetivo cambia.
let baliza = null;
function updateBaliza() {
  const o = window.GPS && GPS.objetivo ? GPS.objetivo() : null, f = player.car || player;
  if (!baliza) { const g = new THREE.Group();
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 128; const x = cv.getContext("2d"), gr = x.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.8)"); gr.addColorStop(0.85, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
    const tx = new THREE.CanvasTexture(cv), mh = new THREE.MeshBasicMaterial({ map: tx, color: "#ffd84a", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false }); // mezcla normal: la aditiva se pierde contra el cielo de día
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 90, 24, 1, true).translate(0, 45, 0), mh), nucleo = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 90, 12, 1, true).translate(0, 45, 0), mh.clone());
    nucleo.material.depthTest = false; nucleo.renderOrder = 6; // el núcleo se ve a través de los edificios para ubicar el objetivo
    const anillo = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.0, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd84a", transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    g.add(haz, nucleo, anillo); g.renderOrder = 5; scene.add(g); baliza = window.__baliza = { g, haz, nucleo, anillo }; }
  const d = o ? Math.hypot(o.x - f.x, o.z - f.y) : 0, vis = !!o && d > 7 && !(window.INTERIOR && INTERIOR.dentro);
  baliza.g.visible = vis; if (!vis) return;
  const col = o.viaje ? "#ffd84a" : (window.POLOLOS && POLOLOS.trabajo) ? "#4a8cff" : "#c86bff", t = performance.now() / 1000, pul = 0.5 + 0.5 * Math.sin(t * 3.2);
  for (const m of [baliza.haz.material, baliza.nucleo.material, baliza.anillo.material]) m.color.set(col);
  const noc = window.CLIMA ? CLIMA.noche : 0; baliza.haz.material.opacity = (0.32 + 0.18 * pul) * (1 - 0.3 * noc); baliza.nucleo.material.opacity = d < 60 ? 0.55 + 0.3 * pul : 0.35 + 0.2 * pul; baliza.anillo.material.opacity = 0.55 + 0.35 * pul;
  baliza.anillo.scale.setScalar(1 + 0.15 * pul); const lejos = Math.min(4, Math.max(1, d / 120)); baliza.haz.scale.set(lejos, 1, lejos); baliza.nucleo.scale.set(lejos, 1, lejos); // de lejos más ancho para que se vea
  baliza.g.position.set(o.x, H(o.x, o.z) + 0.06, o.z);
}
// polvo del ripio y humo de derrapes (parts de game.js) como puntos suaves que suben y se abren
let polvoPts = null;
function updatePolvo() {
  const N = 500;
  if (!polvoPts) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    polvoPts = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 3.4, transparent: true, opacity: 0.5, depthWrite: false, vertexColors: true })); polvoPts.frustumCulled = false; scene.add(polvoPts); }
  if (typeof parts === "undefined") return; const a = polvoPts.geometry.attributes.position.array, co = polvoPts.geometry.attributes.color.array; let n = 0;
  const cP = COL("#bfb59e"), cB = COL("#6b5d4c"), cH = COL("#d0d0d0"), moj = window.CLIMA ? CLIMA.mojado : 0;
  for (const p of parts) { if (p.kind !== "humo" || n >= N) continue; const age = 1.2 - p.life;
    a[n * 3] = p.x + age * (p.dx || 0); a[n * 3 + 1] = H(p.x, p.y) + 0.3 + age * 1.1; a[n * 3 + 2] = p.y + age * (p.dz || 0);
    const c = p.polvo ? (moj > 0.4 ? cB : cP) : cH; co[n * 3] = c.r; co[n * 3 + 1] = c.g; co[n * 3 + 2] = c.b; n++; }
  polvoPts.geometry.setDrawRange(0, n); polvoPts.geometry.attributes.position.needsUpdate = true; polvoPts.geometry.attributes.color.needsUpdate = true;
}
// ------------------------------------------------------------------ vida ambiental: gaviotas, humo de chimeneas, perros
const VIENTO0 = { a: 0, s: 8 }, chimTmp = [];
let gaviotas = null, humoCh = null, vidaT = 0, chim = [], chimRef = [1e9, 1e9], costaCerca = 0, costaT = 0;
function buildVidaAmbiental() {
  // gaviotas: dos alas en V que aletean, planeando en círculos
  const gg = new THREE.BufferGeometry();
  gg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.75, 0.12, -0.12, -0.2, 0, 0.22, 0, 0, 0, 0.75, 0.12, -0.12, 0.2, 0, 0.22], 3));
  gaviotas = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ color: "#f4f4f2", side: THREE.DoubleSide }), 40);
  gaviotas.userData.g = Array.from({ length: 40 }, (_, i) => ({ r: 20 + Math.random() * 90, h: 14 + Math.random() * 30, a: Math.random() * 6.28, v: (0.12 + Math.random() * 0.2) * (i % 2 ? 1 : -1), ox: (Math.random() - 0.5) * 260, oz: (Math.random() - 0.5) * 260 }));
  gaviotas.frustumCulled = false; scene.add(gaviotas);
  // humo de chimeneas (las casas se calefaccionan todo el año): puntos suaves que el viento arrastra
  const N = 420, hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const cv = document.createElement("canvas"); cv.width = cv.height = 32; const g = cv.getContext("2d"), gr = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  gr.addColorStop(0, "rgba(235,235,235,.9)"); gr.addColorStop(1, "rgba(235,235,235,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  humoCh = new THREE.Points(hg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 2.6, transparent: true, opacity: 0.32, depthWrite: false, color: "#d9d9d9" }));
  humoCh.frustumCulled = false; scene.add(humoCh);
}
function updateVidaAmbiental(dt) {
  if (!gaviotas) return;
  vidaT += dt;
  const cam = camera.position, w = window.wind || VIENTO0, m4 = _m4, q = _q, e = _e3, p = _p3, sc = _s3;
  costaT -= dt; if (costaT <= 0) { costaT = 3; let c = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (window.inSea(cam.x + Math.cos(a) * 350, cam.z + Math.sin(a) * 350)) c++; } costaCerca = c; }
  const nG = costaCerca > 0 ? 40 : 7; gaviotas.material.color.setScalar(0.95 - 0.85 * (window.CLIMA ? CLIMA.noche : 0));
  gaviotas.userData.g.forEach((b, i) => { b.a += b.v * dt;
    const x = cam.x + b.ox + Math.cos(b.a) * b.r, z = cam.z + b.oz + Math.sin(b.a) * b.r, y = H(cam.x, cam.z) + b.h + Math.sin(vidaT * 0.5 + i) * 2;
    const flap = 1 + Math.sin(vidaT * 6 + i * 1.7) * 0.45; e.set(0, -b.a - (b.v > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 0); q.setFromEuler(e);
    m4.compose(p.set(x, y, z), q, sc.set(i < nG ? 1 : 0.0001, i < nG ? flap * 1.6 : 0.0001, 1)); gaviotas.setMatrixAt(i, m4); });
  gaviotas.instanceMatrix.needsUpdate = true;
  // chimeneas: se eligen ~60 casas cercanas y se renuevan cuando la cámara se aleja
  if (Math.hypot(cam.x - chimRef[0], cam.z - chimRef[1]) > 70) { chimRef = [cam.x, cam.z]; chim = []; const tmp = chimTmp;
    gQuery(bGrid, bSt, cam.x - 170, cam.z - 170, cam.x + 170, cam.z + 170, tmp);
    for (const i of tmp) { const b = blds[i]; if (!b.x || !b.p.length || (i * 7) % 3) continue; chim.push([b.cx + 1, H(b.cx, b.cy) + b.h + 2.6, b.cy]); if (chim.length >= 60) break; } }
  const a = humoCh.geometry.attributes.position.array, per = 7, wx = Math.cos(w.a) * w.s * 0.5, wz = Math.sin(w.a) * w.s * 0.5;
  for (let k = 0; k < 420; k++) { const c = chim[(k / per | 0)]; if (!c) { a[k * 3 + 1] = -999; continue; }
    const t = ((vidaT * 0.22 + (k % per) / per + (k / per | 0) * 0.37) % 1);
    a[k * 3] = c[0] + wx * t * 5 + Math.sin(k + vidaT) * 0.3 * t; a[k * 3 + 1] = c[1] + t * 4.5 * (1 - Math.min(0.8, w.s / 40)); a[k * 3 + 2] = c[2] + wz * t * 5; }
  humoCh.geometry.attributes.position.needsUpdate = true;
  if (window.ARTE3D_FRAME) { try { window.ARTE3D_FRAME(dt, camera); } catch (e) {} } // hojas, papeles, ráfagas y murales (arte.js)
  humoCh.material.opacity = 0.3 * (0.35 + 0.65 * (window.CLIMA ? CLIMA.dia : 1)) + 0.05;
}
function makePerro(col) { // quiltro: cuerpo, cabeza, orejas, cola y cuatro patas que trotan
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), osc = new THREE.MeshStandardMaterial({ color: "#1a1612", roughness: 0.9 });
  const mk = (geo, mat, x, y, z) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me; };
  mk(new THREE.CapsuleGeometry(0.14, 0.42, 4, 8).rotateZ(Math.PI / 2), m, 0, 0.42, 0);
  mk(new THREE.BoxGeometry(0.22, 0.2, 0.2), m, 0.4, 0.56, 0); mk(new THREE.BoxGeometry(0.14, 0.1, 0.12), m, 0.54, 0.52, 0); mk(new THREE.BoxGeometry(0.04, 0.04, 0.06), osc, 0.62, 0.54, 0);
  for (const sd of [1, -1]) mk(new THREE.BoxGeometry(0.06, 0.1, 0.05), osc, 0.36, 0.7, sd * 0.08);
  const cola = mk(new THREE.CylinderGeometry(0.025, 0.035, 0.3, 5), m, -0.42, 0.56, 0); cola.rotation.z = -0.9;
  const patas = [[0.25, 0.1], [0.25, -0.1], [-0.25, 0.1], [-0.25, -0.1]].map(([x, z]) => { const pv = new THREE.Group(); pv.position.set(x, 0.34, z); const me = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), m); me.position.y = -0.17; pv.add(me); g.add(pv); return pv; });
  g.userData.walk = (ph, amt) => { const s = Math.sin(ph * 1.6) * 0.6 * Math.min(1, amt); patas[0].rotation.z = s; patas[3].rotation.z = s; patas[1].rotation.z = -s; patas[2].rotation.z = -s; cola.rotation.x = Math.sin(ph * 2.5) * 0.5; };
  g.userData.reset = () => {}; g.userData.saludo = () => {};
  return g;
}

// ------------------------------------------------------------------ humano articulado
const GEO = {};
function geo(k, f) { return GEO[k] || (GEO[k] = comp(f())); }
// MOTOR: versión lejana de un peatón (> 32 m): torso+cabeza fusionados, 2 piernas y 2 brazos rígidos que se balancean = 5 meshes
// en vez de ~22. Colores horneados por vértice; un solo material compartido.
const lodMat = comp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
function humanoLOD(o) {
  const g = new THREE.Group(), C = (h) => COL(h || "#333"), cj = C(o.jacket), cp = C(o.pants), cs = C(o.skin), ch = C(o.beanie || o.hair);
  const S = (sx, sy, sz, x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  const partes = [[geo("Lpelvis", () => new THREE.BoxGeometry(0.22, 0.18, 0.36)), cp, mT(0, 0.95, 0)],
    [geo("Lchest", () => new THREE.CapsuleGeometry(0.19, 0.38, 2, 7)), cj, S(0.8, 1, 1.15, 0, 1.33, 0)],
    [geo("Lhead", () => new THREE.SphereGeometry(0.115, 8, 6)), cs, S(1, 1.15, 0.95, 0, 1.81, 0)],
    [geo("Lhair", () => new THREE.SphereGeometry(0.122, 8, 5, 0, Math.PI * 2, 0, 1.45)), ch, mT(-0.01, 1.84, 0)]];
  if (o.coat) partes.push([geo("Lcoat", () => new THREE.CylinderGeometry(0.2, 0.26, 0.45, 7)), cj, S(1, 1, 1.2, 0, 0.77, 0)]);
  if (o.mochila) partes.push([geo("moch", () => new THREE.BoxGeometry(0.15, 0.36, 0.27)), C(o.mochila), mT(-0.21, 1.35, 0)]);
  if (o.largo) partes.push([geo("Lpelo2", () => new THREE.CapsuleGeometry(0.1, 0.18, 2, 6)), ch, mT(-0.055, 1.7, 0)]);
  const torso = new THREE.Mesh(fusionar(partes), lodMat); torso.castShadow = true; g.add(torso);
  const legG = fusionar([[geo("Lleg", () => { const c = new THREE.CapsuleGeometry(0.068, 0.72, 2, 5); c.translate(0, -0.43, 0); return c; }), cp], [geo("foot", () => new THREE.BoxGeometry(0.24, 0.08, 0.1)), COL("#1b1b1b"), mT(0.06, -0.87, 0)]]);
  const armG = fusionar([[geo("Larm", () => { const c = new THREE.CapsuleGeometry(0.05, 0.5, 2, 5); c.translate(0, -0.3, 0); return c; }), cj], [geo("Lhand", () => new THREE.SphereGeometry(0.045, 5, 4)), cs, mT(0, -0.64, 0)]]);
  const legs = [], arms = [];
  for (const side of [1, -1]) {
    const l = new THREE.Mesh(legG, lodMat); l.position.set(0, 0.91, side * 0.1); l.castShadow = true; g.add(l); legs.push(l);
    const a = new THREE.Mesh(armG, lodMat); a.position.set(0, 1.55, side * 0.24); g.add(a); arms.push(a);
  }
  return { g, torso, legs, arms };
}
function makeHuman(o) {
  const std = (c) => o.bronze || new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const jacket = std(o.jacket), pants = std(o.pants), skin = std(o.skin), hair = std(o.hair), shoe = std(o.zapas || "#1b1b1b");
  const root = new THREE.Group();
  const mk = (g, m, x, y, z) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = true; return me; };
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  hips.add(mk(geo("pelvis", () => new THREE.BoxGeometry(0.22, 0.18, 0.36)), pants, 0, 0, 0));
  const torso = new THREE.Group(); torso.position.y = 0.08; hips.add(torso);
  torso.add(mk(geo("chest", () => new THREE.CapsuleGeometry(0.19, 0.38, 4, 10)), jacket, 0, 0.3, 0));
  torso.children[0].scale.set(0.8, 1, 1.15);
  torso.add(mk(geo("neck", () => new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8)), skin, 0, 0.62, 0));
  const head = new THREE.Group(); head.position.y = 0.78; torso.add(head);
  head.add(mk(geo("head", () => new THREE.SphereGeometry(0.115, 14, 12)), skin, 0, 0, 0));
  head.children[0].scale.set(1, 1.15, 0.95);
  head.add(mk(geo("nose", () => new THREE.BoxGeometry(0.04, 0.05, 0.03)), skin, 0.11, -0.01, 0));
  if (o.scarf) torso.add(mk(geo("scarf", () => new THREE.TorusGeometry(0.1, 0.045, 6, 12).rotateX(Math.PI / 2)), std(o.scarf), 0, 0.6, 0));
  if (o.coat) { const c = mk(geo("coat", () => new THREE.CylinderGeometry(0.2, 0.26, 0.45, 10)), jacket, 0, -0.18, 0); c.scale.z = 1.2; hips.add(c); }
  if (!o.bronze) { // ojos, cuello de parka, pelo largo, mochila
    const ojoM = geo("ojoM", () => new THREE.MeshBasicMaterial({ color: "#16130f" }));
    for (const sd of [1, -1]) head.add(mk(geo("ojo", () => new THREE.SphereGeometry(0.014, 6, 5)), ojoM, 0.103, 0.02, sd * 0.042));
    head.add(mk(geo("boca", () => new THREE.BoxGeometry(0.01, 0.008, 0.04)), ojoM, 0.108, -0.05, 0));
    if (!o.scarf) torso.add(mk(geo("cuello", () => new THREE.TorusGeometry(0.095, 0.04, 6, 12).rotateX(Math.PI / 2)), jacket, 0, 0.6, 0));
    if (o.largo) head.add(mk(geo("pelo2", () => new THREE.CapsuleGeometry(0.1, 0.18, 4, 8)), hair, -0.055, -0.11, 0));
    if (o.chaleco) { const cm = geo("chalM" + o.chaleco, () => new THREE.MeshStandardMaterial({ color: o.chaleco, roughness: 0.6, emissive: o.chaleco, emissiveIntensity: 0.12 })), rf = geo("reflM", () => new THREE.MeshStandardMaterial({ color: "#dfe3e6", roughness: 0.25, metalness: 0.6 }));
      const ch = mk(geo("chal", () => new THREE.CapsuleGeometry(0.2, 0.3, 4, 10)), cm, 0, 0.3, 0); ch.scale.set(0.84, 1, 1.18); torso.add(ch);
      for (const yy of [0.2, 0.32]) { const b = mk(geo("chalB", () => new THREE.CylinderGeometry(0.205, 0.205, 0.035, 14)), rf, 0, yy, 0); b.scale.set(0.84, 1, 1.18); torso.add(b); } }
    if (o.mochila) torso.add(mk(geo("moch", () => new THREE.BoxGeometry(0.15, 0.36, 0.27)), std(o.mochila), -0.21, 0.32, 0));
    torso.add(mk(geo("cierre", () => new THREE.BoxGeometry(0.01, 0.5, 0.015)), ojoM, 0.158, 0.3, 0));
    if (o.alto) root.scale.set(o.alto, o.alto, o.alto * (o.ancho || 1));
    if (o.mascara) head.add(mk(geo("mascara", () => new THREE.CylinderGeometry(0.118, 0.11, 0.1, 14)), std(o.mascara), 0.005, -0.055, 0)); // cuello subido hasta la nariz
    if (o.banano) { const bm = std(o.banano); // banano cruzado al pecho + correa
      torso.add(mk(geo("banano", () => new THREE.CapsuleGeometry(0.05, 0.16, 3, 6).rotateX(Math.PI / 2)), bm, 0.17, 0.34, 0.03));
      const correa = mk(geo("correa", () => new THREE.TorusGeometry(0.2, 0.012, 4, 16)), bm, 0, 0.36, 0); correa.rotation.set(0, Math.PI / 2, 0.75); torso.add(correa); }
    if (o.cadena) torso.add(mk(geo("cadena", () => new THREE.TorusGeometry(0.085, 0.012, 4, 14).rotateX(Math.PI / 2.4)), geo("oroM", () => new THREE.MeshStandardMaterial({ color: "#e0b83a", metalness: 1, roughness: 0.25 })), 0.04, 0.52, 0));
    if (o.jockey) { const jm = std(o.jockey); // jockey: copa + visera (adelante o al revés)
      head.add(mk(geo("jockC", () => new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, 1.35)), jm, -0.005, 0.04, 0));
      const vis = mk(geo("jockV", () => new THREE.BoxGeometry(0.13, 0.012, 0.17)), jm, o.jockeyAtras ? -0.15 : 0.15, 0.06, 0); vis.rotation.z = o.jockeyAtras ? 0.15 : -0.15; head.add(vis); }
  }
  const top = mk(geo("hair", () => new THREE.SphereGeometry(0.122, 14, 10, 0, Math.PI * 2, 0, 1.45)), o.beanie ? std(o.beanie) : hair, -0.01, 0.03, 0);
  head.add(top);
  const limb = (len, r, m) => { const g = new THREE.Group(); const me = mk(geo("l" + len + r, () => { const c = new THREE.CapsuleGeometry(r, len, 4, 8); c.translate(0, -len / 2 - r * 0.6, 0); return c; }), m, 0, 0, 0); g.add(me); return g; };
  const arms = [], legs = [];
  for (const side of [1, -1]) {
    const up = limb(0.26, 0.055, jacket); up.position.set(0, 0.52, side * 0.24); torso.add(up);
    const lo = limb(0.24, 0.045, jacket); lo.position.y = -0.33; up.add(lo);
    lo.add(mk(geo("hand", () => new THREE.SphereGeometry(0.045, 8, 6)), skin, 0, -0.33, 0));
    arms.push({ up, lo });
    if (o.raya) up.add(mk(geo("rayaB", () => new THREE.BoxGeometry(0.015, 0.5, 0.02).translate(0, -0.3, 0)), geo("raya" + o.raya, () => new THREE.MeshStandardMaterial({ color: o.raya, roughness: 0.7 })), 0, 0, side * 0.055));
    const th = limb(0.36, 0.075, pants); th.position.set(0, -0.04, side * 0.1); hips.add(th);
    if (o.raya) th.add(mk(geo("rayaP", () => new THREE.BoxGeometry(0.015, 0.85, 0.02).translate(0, -0.42, 0)), geo("raya" + o.raya, () => new THREE.MeshStandardMaterial({ color: o.raya, roughness: 0.7 })), 0, 0, side * 0.075));
    const sh = limb(0.36, 0.06, pants); sh.position.y = -0.46; th.add(sh);
    sh.add(mk(geo("foot", () => new THREE.BoxGeometry(0.24, 0.08, 0.1)), shoe, 0.06, -0.47, 0));
    legs.push({ th, sh });
  }
  // walk(phase, amount): amount 0 = quieto, 1 = caminar, 2 = correr
  let lod = null, lejos = false;
  root.userData.lejos = (far) => { if (far === lejos) return; lejos = far;
    if (far && !lod) { lod = humanoLOD(o); root.add(lod.g); }
    hips.visible = !far; if (lod) lod.g.visible = far; };
  root.userData.walk = (ph, amt) => {
    const s = Math.sin(ph), a = Math.min(1, amt) * (amt > 1.2 ? 0.85 : 0.55);
    if (lejos) { lod.legs[0].rotation.z = s * a; lod.legs[1].rotation.z = -s * a; lod.arms[0].rotation.z = -s * a * 0.9; lod.arms[1].rotation.z = s * a * 0.9;
      lod.g.position.y = Math.abs(Math.cos(ph)) * 0.04 * Math.min(1, amt); return; }
    legs[0].th.rotation.z = s * a; legs[1].th.rotation.z = -s * a;
    legs[0].sh.rotation.z = -Math.max(0, -s) * a * 1.6; legs[1].sh.rotation.z = -Math.max(0, s) * a * 1.6;
    arms[0].up.rotation.z = -s * a * 0.9; arms[1].up.rotation.z = s * a * 0.9;
    arms[0].lo.rotation.z = 0.3 + Math.max(0, s) * a * 0.6; arms[1].lo.rotation.z = 0.3 + Math.max(0, -s) * a * 0.6;
    hips.position.y = 0.95 + Math.abs(Math.cos(ph)) * 0.04 * Math.min(1, amt);
    torso.rotation.z = -0.06 * Math.min(1, amt) * (amt > 1.2 ? 2 : 1);
    torso.rotation.y = s * 0.08 * Math.min(1, amt);
  };
  root.userData.sit = () => {
    hips.position.y = 0.45; for (const l of legs) { l.th.rotation.z = 1.5; l.sh.rotation.z = -1.5; }
    arms[0].up.rotation.z = 0.5; arms[1].up.rotation.z = 0.2; arms[0].lo.rotation.z = 0.8;
  };
  root.userData.pose = (p) => { arms[0].up.rotation.x = p.armR; arms[1].up.rotation.z = p.armL; };
  root.userData.reset = () => { arms[0].up.rotation.x = 0; arms[0].lo.rotation.x = 0; };
  root.userData.antebrazo = arms[0].lo; // para poner objetos en la mano (armas.js)
  root.userData.golpe = (t) => { arms[0].up.rotation.z = 1.5 * t; arms[0].lo.rotation.z = 0.2; torso.rotation.y = -0.35 * t; };
  root.userData.saludo = (t) => { arms[0].up.rotation.x = -2.5; arms[0].lo.rotation.x = -0.4 + Math.sin(t * 14) * 0.4; };
  root.userData.walk(0, 0);
  return root;
}

// ------------------------------------------------------------------ autos PBR con reflejos (v2)
const CAR_TYPES = {
  // PERFILES 10-12: el biselado de la carrocería suma 0,14 m por todos lados, así que estos puntos van 0,14 por dentro de la
  // medida real (sedán 1,47 m de alto, SUV 1,70, camioneta 1,82). Techo y capó con curva: varios puntos, no una sola recta.
  // perfil lateral (x adelante, y alto). pil = pilares B/C (x), puertas = costuras de puertas (x)
  sedan: { body: [[-2.16, 0.34], [-2.22, 0.6], [-2.2, 0.86], [-2.05, 0.95], [-1.5, 0.99], [-0.78, 1.28], [-0.35, 1.33], [0.15, 1.33], [0.5, 1.27], [1.2, 0.93], [1.75, 0.85], [2.08, 0.73], [2.18, 0.55], [2.16, 0.34]],
           glass: [[-1.42, 0.97], [-0.76, 1.24], [0.47, 1.24], [1.16, 0.93]], pil: [-0.12], puertas: [-1.0, -0.12, 0.92], wx: 1.36 },
  hatch: { body: [[-1.84, 0.34], [-1.9, 0.65], [-1.88, 0.95], [-1.62, 1.27], [-1.1, 1.36], [-0.3, 1.38], [0.25, 1.33], [0.98, 0.96], [1.5, 0.86], [1.8, 0.72], [1.88, 0.52], [1.86, 0.34]],
           glass: [[-1.72, 0.98], [-1.45, 1.28], [0.22, 1.29], [0.94, 0.95]], pil: [-0.5], puertas: [-0.5, 0.82], wx: 1.24 },
  // furgón (tipo Hiace/H100, transporte escolar y trabajo)
  van: { body: [[-2.3, 0.35], [-2.32, 1.95], [-2.0, 2.05], [1.15, 2.05], [1.95, 1.25], [2.35, 1.02], [2.36, 0.35]],
         glass: [[-2.05, 1.32], [-2.02, 1.86], [1.17, 1.98], [1.92, 1.27]], pil: [-1.1, 0.35], puertas: [-1.1, 0.35, 1.2], wx: 1.55 },
  // camioncito plano (tipo Porter) — muy común en barrios
  flatbed: { body: [[-2.55, 0.55], [-2.55, 0.98], [-0.35, 0.98], [-0.35, 1.95], [0.95, 1.95], [1.6, 1.3], [1.65, 0.5]],
             glass: [[-0.3, 1.3], [-0.3, 1.86], [0.93, 1.89], [1.56, 1.32]], pil: [], puertas: [1.0], wx: 1.2 },
  // camioneta 4x4 doble cabina (Hilux/L200: muy típica en Magallanes)
  // micro urbana estándar Red (~9 m, 2 puertas)
  bus: { body: [[-4.5, 0.42], [-4.5, 3.0], [-4.3, 3.12], [4.1, 3.12], [4.42, 2.7], [4.5, 1.1], [4.5, 0.42]],
         glass: [[-4.32, 1.55], [-4.32, 2.55], [4.2, 2.55], [4.44, 1.55]], pil: [-3.2, -2.0, -0.8, 0.4, 1.6, 2.8], puertas: [], wx: 2.9 },
  // auto chico (tipo Spark/Alto/Celerio): corto y alto
  chico: { body: [[-1.62, 0.34], [-1.68, 0.65], [-1.66, 0.98], [-1.46, 1.3], [-1.0, 1.38], [-0.2, 1.4], [0.25, 1.35], [0.88, 0.99], [1.32, 0.88], [1.58, 0.73], [1.66, 0.52], [1.64, 0.34]],
           glass: [[-1.5, 1.0], [-1.3, 1.3], [0.22, 1.31], [0.84, 0.98]], pil: [-0.4], puertas: [-0.45, 0.75], wx: 1.1 },
  // SUV/crossover (CR-V, Tucson, Sportage): alto con techo largo
  suv: { body: [[-2.14, 0.44], [-2.2, 0.75], [-2.18, 1.08], [-1.98, 1.42], [-1.5, 1.53], [-0.4, 1.56], [0.3, 1.5], [1.02, 1.1], [1.65, 1.0], [2.02, 0.87], [2.14, 0.65], [2.12, 0.44]],
           glass: [[-2.0, 1.12], [-1.76, 1.45], [0.27, 1.46], [0.98, 1.1]], pil: [-0.9, -0.02], puertas: [-0.9, -0.02, 0.95], wx: 1.38 },
  // coupé/hatch deportivo bajo (Swift, Accent, Civic): el favorito para tunear
  coupe: { body: [[-1.98, 0.32], [-2.04, 0.58], [-2.02, 0.86], [-1.85, 0.93], [-1.5, 0.94], [-0.75, 1.18], [-0.3, 1.24], [0.15, 1.23], [0.5, 1.16], [1.14, 0.87], [1.65, 0.78], [1.95, 0.66], [2.04, 0.48], [2.02, 0.32]],
           glass: [[-1.35, 0.92], [-0.72, 1.15], [0.46, 1.14], [1.1, 0.87]], pil: [], puertas: [-0.4, 0.9], wx: 1.3 },
  // station wagon (muy usada en Magallanes: Subaru, Elantra/i30 SW)
  station: { body: [[-2.22, 0.34], [-2.28, 0.62], [-2.26, 0.92], [-2.02, 1.22], [-1.6, 1.33], [-0.4, 1.37], [0.3, 1.31], [1.06, 0.94], [1.7, 0.85], [2.06, 0.73], [2.18, 0.54], [2.16, 0.34]],
           glass: [[-2.1, 0.96], [-1.86, 1.24], [0.27, 1.26], [1.02, 0.93]], pil: [-1.05, -0.08], puertas: [-1.0, -0.08, 0.9], wx: 1.38 },
  // Porter doble cabina (foto de referencia azul): cabina larga con 4 puertas y caja corta
  porterDC: { body: [[-2.55, 0.55], [-2.55, 0.98], [-0.95, 0.98], [-0.95, 1.95], [0.95, 1.95], [1.6, 1.3], [1.65, 0.5]],
              glass: [[-0.9, 1.3], [-0.9, 1.86], [0.93, 1.89], [1.56, 1.32]], pil: [-0.05], puertas: [-0.9, -0.05, 1.0], wx: 1.2 },
  // ambulancia SAMU tipo Sprinter (foto de referencia): techo alto, capó corto inclinado
  sprinter: { body: [[-2.95, 0.4], [-2.98, 2.62], [-2.8, 2.72], [1.25, 2.72], [1.55, 2.45], [2.05, 1.35], [2.9, 1.05], [2.95, 0.4]],
              glass: [[1.0, 1.42], [1.0, 2.15], [1.58, 2.15], [2.0, 1.42]], pil: [], puertas: [1.0, 2.05], wx: 1.95 },
  // bus interurbano (foto de referencia: Irizar morado de dos ejes atrás)
  coach: { body: [[-6.0, 0.45], [-6.0, 3.5], [-5.8, 3.62], [5.5, 3.62], [5.9, 3.3], [6.05, 1.2], [6.05, 0.45]],
           glass: [[-5.6, 1.65], [-5.6, 3.05], [5.6, 3.25], [5.98, 1.4]], pil: [-4.2, -2.6, -1.0, 0.6, 2.2, 3.8], puertas: [], wx: 4.3 },
  // "KAZE GT": coupé japonés liviano (ficha investigacion/03) · "POTRO 5.0": muscle car de capó largo
  kaze: { body: [[-2.08, 0.3], [-2.12, 0.55], [-2.1, 0.82], [-1.9, 0.9], [-1.6, 0.93], [-0.85, 1.12], [-0.35, 1.18], [0.1, 1.17], [0.45, 1.1], [1.1, 0.82], [1.7, 0.75], [1.98, 0.68], [2.1, 0.52], [2.08, 0.3]],
           glass: [[-1.45, 0.92], [-0.82, 1.09], [0.41, 1.08], [1.06, 0.8]], pil: [-0.45], puertas: [-0.45, 0.85], wx: 1.3 },
  potro: { body: [[-2.28, 0.32], [-2.33, 0.58], [-2.32, 0.88], [-2.2, 0.95], [-1.75, 0.97], [-1.0, 1.18], [-0.55, 1.25], [-0.1, 1.25], [0.25, 1.18], [0.88, 0.93], [1.6, 0.87], [2.15, 0.8], [2.3, 0.62], [2.3, 0.42], [2.26, 0.32]],
           glass: [[-1.6, 0.96], [-0.96, 1.15], [0.21, 1.15], [0.84, 0.93]], pil: [-0.62], puertas: [-0.62, 0.65], wx: 1.36 },
  pickup: { body: [[-2.5, 0.5], [-2.54, 0.78], [-2.52, 1.02], [-1.08, 1.02], [-1.02, 1.55], [-0.75, 1.66], [0.2, 1.68], [0.55, 1.6], [1.2, 1.14], [1.9, 1.06], [2.32, 0.94], [2.42, 0.72], [2.4, 0.5]],
           glass: [[-0.95, 1.14], [-0.9, 1.56], [0.5, 1.56], [1.16, 1.14]], pil: [-0.2], puertas: [-0.95, -0.2, 1.05], wx: 1.58, caja: [-2.55, -1.08] },
  // doble cabina (fotos de Seguridad Ciudadana): cabina larga con 4 puertas y pick-up corto
  dcab: { body: [[-2.55, 0.5], [-2.59, 0.78], [-2.57, 1.02], [-1.42, 1.02], [-1.36, 1.56], [-1.1, 1.67], [0.15, 1.69], [0.5, 1.61], [1.2, 1.14], [1.9, 1.06], [2.32, 0.94], [2.42, 0.72], [2.4, 0.5]],
           glass: [[-1.3, 1.14], [-1.24, 1.57], [0.46, 1.57], [1.16, 1.14]], pil: [-0.42], puertas: [-1.28, -0.42, 0.42, 1.05], wx: 1.6, caja: [-2.6, -1.42] },
};
// radio de rueda por tipo (antes todos 0,34 m: las micros parecían andar sobre ruedas de auto chico)
for (const [k, r] of Object.entries({ bus: 0.5, coach: 0.52, sprinter: 0.37, van: 0.36, pickup: 0.38, dcab: 0.38, suv: 0.37, porterDC: 0.33, flatbed: 0.33, kaze: 0.32, potro: 0.355 })) CAR_TYPES[k].rr = r;
for (const T of Object.values(CAR_TYPES)) T.rr = T.rr || 0.34;
// perfil: altura del borde superior en x / borde delantero (dir 1) o trasero (dir -1) a la altura y
function perfilY(T, x) { const P = T.body; let best = -1;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[0] === b[0] || (a[0] - x) * (b[0] - x) > 0) continue; best = Math.max(best, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return best; }
function perfilX(T, y, dir) { const P = T.body; let best = dir > 0 ? -1e9 : 1e9;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] === b[1] || (a[1] - y) * (b[1] - y) > 0) continue; const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); best = dir > 0 ? Math.max(best, x) : Math.min(best, x); } return best; }
let envReady = false;
const carGeoCache = {};
// factor de ancho (z) según la posición en el perfil: así el auto deja de ser una tabla extruida
function factorAncho(T, x, y, front, back) {
  const belt = Math.min(T.glass[0][1], T.glass[3][1]), top = Math.max(...T.body.map(p => p[1])), alto = top > 2.3;
  let f = 1;
  if (y > belt) f *= 1 - (alto ? 0.05 : 0.16) * Math.pow(Math.min(1, (y - belt) / Math.max(0.2, top - belt)), 0.9); // techo hacia adentro
  else if (y > 0.3) f *= 1 + (alto ? 0.01 : 0.028) * Math.sin(Math.PI * Math.min(1, (y - 0.3) / Math.max(0.2, belt - 0.3))); // hombro
  else f *= 0.97; // zócalo
  // tapabarros ensanchados sobre cada rueda (el "hombro" del paso de rueda)
  if (y > 0.2 && y < belt) { const fl = Math.exp(-(((x - T.wx) / 0.6) ** 2)) + Math.exp(-(((x + T.wx) / 0.6) ** 2)); f *= 1 + (alto ? 0.01 : 0.03) * fl * Math.sin(Math.PI * Math.min(1, (y - 0.2) / Math.max(0.2, belt - 0.2))); }
  const sF = Math.max(0, Math.min(1, (x - (front - 0.75)) / 0.75)), sB = Math.max(0, Math.min(1, ((back + 0.55) - x) / 0.55));
  f *= (1 - (alto ? 0.05 : 0.11) * sF * sF) * (1 - (alto ? 0.03 : 0.07) * sB * sB);
  return f;
}
function moldear(geo, T, front, back) { const p = geo.attributes.position;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n0 = geo.attributes.normal.array.slice(), z0 = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { z0[i] = p.getZ(i); p.setZ(i, z0[i] * factorAncho(T, p.getX(i), p.getY(i), front, back)); }
  p.needsUpdate = true; geo.computeVertexNormals();
  // costados planos curvados: normal analítica de la superficie z = z0·f(x,y). Así la pintura se ve lisa y no en triángulos facetados.
  const N = geo.attributes.normal, e = 0.02;
  for (let i = 0; i < p.count; i++) { const nz = n0[i * 3 + 2]; if (Math.abs(nz) < 0.97) continue;
    const x = p.getX(i), y = p.getY(i), s = Math.sign(nz), z = z0[i];
    const gx = z * (factorAncho(T, x + e, y, front, back) - factorAncho(T, x - e, y, front, back)) / (2 * e), gy = z * (factorAncho(T, x, y + e, front, back) - factorAncho(T, x, y - e, front, back)) / (2 * e);
    const L = Math.hypot(gx, gy, 1); N.setXYZ(i, -gx * s / L, -gy * s / L, s / L); }
  N.needsUpdate = true; geo.computeBoundingSphere(); return geo; }
function carGeos(type, W) {
  const k = type + W; if (carGeoCache[k]) return carGeoCache[k];
  const T = CAR_TYPES[type];
  const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  // carrocería: esquinas del perfil redondeadas y pasos de rueda recortados
  const carroceria = (pts, wx) => {
    const s = new THREE.Shape(), n = pts.length, r = 0.14;
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const [px, py] = pts[i - 1], [x, y] = pts[i], [qx, qy] = pts[i + 1];
      const d1 = Math.hypot(x - px, y - py), d2 = Math.hypot(qx - x, qy - y), k = Math.min(r, d1 / 2.2, d2 / 2.2);
      s.lineTo(x - (x - px) / d1 * k, y - (y - py) / d1 * k);
      s.quadraticCurveTo(x, y, x + (qx - x) / d2 * k, y + (qy - y) / d2 * k);
    }
    const [fx, fy] = pts[n - 1], [bx, by] = pts[0], R = T.rr + 0.09, cy = T.rr;
    s.lineTo(fx, fy);
    for (const [cx, yb] of [[wx, fy], [-wx, by]]) {
      const a0 = Math.asin(Math.max(-0.99, Math.min(0.99, (yb - cy) / R)));
      s.lineTo(cx + Math.cos(a0) * R, yb); s.absarc(cx, cy, R, a0, Math.PI - a0, false);
    }
    s.lineTo(bx, by); s.closePath(); return s;
  };
  const bd = W - 0.3;
  const body = new THREE.ExtrudeGeometry(carroceria(T.body, T.wx), { depth: bd, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.15, bevelSegments: 5, curveSegments: 10 });
  body.translate(0, 0, -bd / 2); body.computeVertexNormals();
  const gd = W + 0.07; // el vidrio asoma por fuera de la carrocería redondeada (con 0,03 casi no se veía)
  const glass = new THREE.ExtrudeGeometry(shape(T.glass), { depth: gd, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  glass.translate(0, 0, -gd / 2);
  // parabrisas y luneta: paneles propios por FUERA de la carrocería (antes el vidrio quedaba dentro del perfil y no se veía)
  // + marco negro de goma alrededor. Lados: ventanas laterales con marco y separación por pilares (ver carMesh).
  const vid = [], marco = [], hw = (W - 0.42) / 2;
  const panel = (P, Q, sale, out, ancho, enc) => { // quad de P a Q (perfil x,y), desplazado "sale" hacia afuera (normal), recortado "enc" en cada punta
    const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L; let nx = -uy, ny = ux; if (nx * out[0] + ny * out[1] < 0) { nx = -nx; ny = -ny; }
    { const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2; let s0 = 0; while (s0 < 0.5 && pip(mx + nx * s0, my + ny * s0, T.body)) s0 += 0.01; sale += s0; } // que quede fuera de la carrocería
    const a = [P[0] + ux * enc + nx * sale, P[1] + uy * enc + ny * sale], b = [Q[0] - ux * enc + nx * sale, Q[1] - uy * enc + ny * sale];
    return [a[0], a[1], -ancho, b[0], b[1], -ancho, b[0], b[1], ancho, a[0], a[1], -ancho, b[0], b[1], ancho, a[0], a[1], ancho]; };
  const gl = T.glass, tras = [gl[0], gl[1]], dela = [gl[3], gl[2]];
  for (const [P, Q, out] of [[tras[0], tras[1], [-1, 0.6]], [dela[0], dela[1], [1, 0.6]]]) { marco.push(...panel(P, Q, 0.152, out, hw + 0.05, 0)); vid.push(...panel(P, Q, 0.162, out, hw, 0.05)); } // +0,14 = biselado de la carrocería
  const quad = (arr) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); return g; };
  const parabrisas = quad(vid), marcoV = quad(marco);
  const front = T.body.at(-1)[0] + 0.1, back = T.body[0][0] - 0.05;
  for (const g of [body, glass, parabrisas, marcoV]) moldear(g, T, front, back);
  comp(body); comp(glass); comp(parabrisas); comp(marcoV);
  return carGeoCache[k] = { body, glass, parabrisas, marcoV, T, front, back };
}
// RUEDAS (radio base 0,34; cada tipo la escala con T.rr). Neumático torneado con perfil redondeado (flanco + hombro + banda),
// 40 segmentos para que se vea redondo; tapa oscura al centro (a media distancia la llanta se oculta y no queda un hoyo).
const tireGeo = (() => { const pr = [[0, -0.085], [0.2, -0.1], [0.225, -0.118], [0.29, -0.124], [0.322, -0.116], [0.338, -0.095], [0.345, -0.05], [0.347, 0],
  [0.345, 0.05], [0.338, 0.095], [0.322, 0.116], [0.29, 0.124], [0.225, 0.118], [0.2, 0.1], [0, 0.085]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pr, 40); g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g; })();
// llantas (cara hacia +z; las del lado izquierdo se giran 180°): aleación de 5 rayos con pernos y disco de freno, o de acero (trabajo)
const rimGeos = (() => { const C = (h) => new THREE.Color(h), M4 = () => new THREE.Matrix4();
  const cil = (r1, r2, h, seg, z, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open).rotateX(Math.PI / 2).translate(0, 0, z);
  const fondo = [[cil(0.226, 0.226, 0.22, 32, 0, true), C("#3d4044")], [cil(0.205, 0.205, 0.01, 28, -0.02), C("#141516")], // tambor y fondo oscuro
    [cil(0.17, 0.17, 0.016, 28, 0.0), C("#7d8186")], [new THREE.BoxGeometry(0.09, 0.12, 0.05).translate(0.13, 0.06, 0.02), C("#4a4d52")]]; // disco y caliper
  const ale = [...fondo, [new THREE.TorusGeometry(0.212, 0.016, 6, 36).translate(0, 0, 0.1), C("#d4d8dc")], [cil(0.065, 0.075, 0.05, 20, 0.1), C("#c9cdd1")], [cil(0.032, 0.032, 0.02, 12, 0.13), C("#202224")]];
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, m = M4().makeRotationZ(a), g = new THREE.BoxGeometry(0.16, 0.042, 0.03).translate(0.13, 0, 0.095).applyMatrix4(m);
    const g2 = new THREE.BoxGeometry(0.15, 0.022, 0.034).translate(0.13, 0, 0.1).applyMatrix4(M4().makeRotationZ(a + 0.16)); ale.push([g, C("#cfd3d7")], [g2, C("#b9bdc2")]);
    ale.push([cil(0.011, 0.011, 0.03, 6, 0.125).translate(Math.cos(a + 0.63) * 0.045, Math.sin(a + 0.63) * 0.045, 0), C("#8a8e93")]); }
  const ace = [...fondo, [cil(0.215, 0.2, 0.03, 32, 0.09), C("#8f949a")], [cil(0.13, 0.12, 0.03, 24, 0.105), C("#a3a8ad")], [cil(0.05, 0.05, 0.04, 16, 0.12), C("#5c6066")]];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ace.push([cil(0.024, 0.024, 0.034, 8, 0.092).translate(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0), C("#202224")]); }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ace.push([cil(0.01, 0.01, 0.03, 6, 0.125).translate(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0), C("#2b2d30")]); }
  return { aleacion: fusionar(ale), acero: fusionar(ace) }; })();
const llantaGeo = rimGeos.aleacion;
const RUEDA_ACERO = { van: 1, flatbed: 1, porterDC: 1, sprinter: 1, bus: 1, coach: 1 };
const archGeo = new THREE.TorusGeometry(0.405, 0.035, 6, 20, Math.PI);
// forro del paso de rueda (medio cilindro oscuro por dentro): ya no se ve la calle ni el interior de la carrocería sobre la rueda
const pasoGeo = new THREE.CylinderGeometry(0.43, 0.43, 1, 18, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
const tireMat = new THREE.MeshStandardMaterial({ color: "#121213", roughness: 0.93, metalness: 0 });
const rimMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.28 });
const pasoMat = new THREE.MeshStandardMaterial({ color: "#0b0b0c", roughness: 1, side: THREE.DoubleSide });
// plástico rugoso (parachoques bajos, espejos, molduras): textura de grano como bump
const rugosoMat = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? "#6a6a6a" : "#969696"; g.fillRect(Math.random() * 64, Math.random() * 64, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
  return new THREE.MeshStandardMaterial({ color: "#202123", roughness: 0.88, bumpMap: t, bumpScale: 0.6 }); })();
// ópticas: carcasa con reflector cromado, mica transparente y ampolleta/LED encendido adentro
const reflMat = new THREE.MeshStandardMaterial({ color: "#b8bdc2", metalness: 1, roughness: 0.22 });
const micaMat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 2 });
const micaRojaMat = comp(new THREE.MeshPhysicalMaterial({ color: "#8c0c0c", metalness: 0, roughness: 0.1, clearcoat: 0.6, transparent: true, opacity: 0.45, depthWrite: false, envMapIntensity: 0.6 })); // lente trasero (el blanco se veía rosado)
const ambarMat = new THREE.MeshStandardMaterial({ color: "#c96a00", emissive: "#ff8a00", emissiveIntensity: 0.35 });
const rejillaMat = new THREE.MeshStandardMaterial({ color: "#070708", roughness: 0.6 });
const luzFGeo = new THREE.PlaneGeometry(11, 6); luzFGeo.rotateX(-Math.PI / 2);
const carFusion = {}, carTexCache = {}; // geometrías fusionadas por tipo de auto; materiales con texto compartidos
const plasticMat = new THREE.MeshStandardMaterial({ color: "#1a1b1d", roughness: 0.7 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: "#0e1620", metalness: 0.2, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 });
const headMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff3c4", emissiveIntensity: 1.2 });
const destelloMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#f4f8ff", emissiveIntensity: 9 }); // luces altas al hacer cambio de luces
const chromeMat = new THREE.MeshStandardMaterial({ color: "#dddddd", metalness: 1, roughness: 0.15 });
const seamMat = new THREE.MeshBasicMaterial({ color: "#0b0b0b" });
// vidrios: el lateral algo más claro y con reflejo del cielo (antes era un bloque casi negro, "de juguete")
const ladoMat = new THREE.MeshPhysicalMaterial({ color: "#1e2a36", metalness: 0.25, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4 });
const gomaMat = new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.8, side: THREE.DoubleSide });
const polarMat = new THREE.MeshPhysicalMaterial({ color: "#020304", metalness: 0.6, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.2 }); // polarizado
const _cLl = {}, colLlantaMat = (c) => _cLl[c] || (_cLl[c] = new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.25 }));
let _carb = null; const carbonoMat = () => _carb || (_carb = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d");
  for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? "#1c1d20" : "#2c2e33"; g.fillRect(x, y, 8, 8); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({ map: t, metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }); })()); // fibra de carbono
const polarMats = {}; // 1 suave · 2 oscuro · 3 limusina (el parabrisas usa siempre el suave)
const polarNivel = (n) => polarMats[n] || (polarMats[n] = n >= 3 ? polarMat : new THREE.MeshPhysicalMaterial({ color: n === 1 ? "#2a363c" : "#0c1114", metalness: 0.5, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.2 }));
const ledMat = new THREE.MeshStandardMaterial({ color: "#eaf4ff", emissive: "#bfe0ff", emissiveIntensity: 2.4 });               // focos LED azulados
const rimTuning = { cromo: new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.05 }), negra: new THREE.MeshStandardMaterial({ color: "#141414", metalness: 0.6, roughness: 0.35 }),
  dorada: new THREE.MeshStandardMaterial({ color: "#d4a53a", metalness: 1, roughness: 0.2 }), roja: new THREE.MeshStandardMaterial({ color: "#c81e1e", metalness: 0.7, roughness: 0.25 }) };
const neonGeo = new THREE.PlaneGeometry(1, 1); neonGeo.rotateX(-Math.PI / 2);
let _neonTex = null;
function neonTex() { if (_neonTex) return _neonTex; const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const g = cv.getContext("2d");
  const gr = g.createRadialGradient(64, 32, 4, 64, 32, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 64); return _neonTex = comp(new THREE.CanvasTexture(cv)); }
glassMat.side = THREE.DoubleSide; glassMat.color.set("#1c2834"); glassMat.envMapIntensity = 2.4; glassMat.transparent = true; glassMat.opacity = 0.9;
for (const x of [tireGeo, rimGeos.aleacion, rimGeos.acero, pasoGeo, pasoMat, rugosoMat, rugosoMat.bumpMap, reflMat, micaMat, ambarMat, rejillaMat, archGeo, luzFGeo, tireMat, rimMat, plasticMat, glassMat, ladoMat, gomaMat, headMat, chromeMat, seamMat, polarMat, ledMat, neonGeo, ...Object.values(rimTuning)]) comp(x);
// patente chilena (formato nuevo: 4 letras sin vocales + 2 números)
function patente() {
  const L = "BCDFGHJKLPRSTVWXYZ", r = () => L[Math.random() * L.length | 0];
  return `${r()}${r()}·${r()}${r()}·${10 + Math.random() * 89 | 0}`;
}
function plateTex(txt, amarilla) { // colectivos en Punta Arenas llevan patente de fondo amarillo (taxis/colectivos, no particulares)
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 84;
  const g = cv.getContext("2d");
  const ar = amarilla === "ar"; // autos argentinos (yonleixton.js): patente negra de letras blancas, como las de antes
  g.fillStyle = ar ? "#121212" : amarilla ? "#f0c020" : "#f4f4f0"; g.fillRect(0, 0, 256, 84); g.strokeStyle = ar ? "#d8d8d8" : "#111"; g.lineWidth = ar ? 4 : 6; g.strokeRect(3, 3, 250, 78);
  g.fillStyle = ar ? "#f2f2f2" : "#111"; g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 50);
  g.font = "bold 13px Arial"; g.fillText(ar ? "REPÚBLICA ARGENTINA" : "CHILE", 128, 14);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTex(num) { // letrero de techo del colectivo: color real de su línea si está en COLECTIVOS_REAL, si no el genérico de antes
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 48;
  const g = cv.getContext("2d"); const linea = +num, real = (window.COLECTIVOS_REAL || []).find(L => L.n === num);
  const fondo = real ? real.bg : linea === 13 ? "#ffffff" : linea % 2 ? "#d81b78" : "#d8232a"; g.fillStyle = fondo; g.fillRect(0, 0, 128, 48);
  g.fillStyle = real ? real.fg : linea === 13 ? "#111" : "#fff"; g.font = "bold 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(num, 64, 26);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ------------------------------------------------------------------ CAMIONES (camiones.js): modelos de Sculta en modelos/vehiculos/*.glb.
// Las piezas se fusionan por nombre de material; las ruedas son las mismas de los autos (z_rueda del modelo es solo para la vista previa).
const CAMION = { bomberos: { rr: 0.53, ejes: [[3.0, 1], [-2.35, 0]], frente: 5.0, atras: -4.65 }, basurero: { rr: 0.5, ejes: [[3.25, 1], [-1.55, 0], [-2.77, 0]], frente: 4.55, atras: -4.6 },
  aljibe: { rr: 0.52, ejes: [[2.85, 1], [-0.75, 0], [-2.1, 0]], frente: 4.25, atras: -4.1 } };
const camGeo = {}; // serv → { material: geometría fusionada }
const camMats = (() => { const S = (o) => comp(new THREE.MeshStandardMaterial(o)), P = (o) => comp(new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.08, ...o }));
  return { grafito: P({ color: "#45494f", metalness: 0.5, roughness: 0.35 }), verde: P({ color: "#18a849", metalness: 0.25, roughness: 0.38, clearcoat: 0.6 }), aluminio: S({ color: "#cfd3d7", metalness: 0.85, roughness: 0.36 }),
    blanco: P({ color: "#f2f2ee", metalness: 0.1, roughness: 0.4, clearcoat: 0.5 }), amarillo: S({ color: "#ecc414", roughness: 0.45 }), azul: S({ color: "#1b4a9a", roughness: 0.38, metalness: 0.2 }) }; })();
import("three/addons/loaders/GLTFLoader.js").then(({ GLTFLoader }) => { const L = new GLTFLoader();
  for (const s in CAMION) L.load("modelos/vehiculos/" + s + ".glb", (g) => { const por = {}; g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (!o.isMesh || o.material.name === "goma") return; (por[o.material.name] || (por[o.material.name] = [])).push([o.geometry, null, o.matrixWorld]); });
    const G = {}; for (const k in por) G[k] = comp(fusionar(por[k])); camGeo[s] = G; }, undefined, (e) => console.warn("camión " + s, e)); });
const camTxt = {};
function letreroCam(txt, w, h, fg, bg) { const k = txt + w + fg + bg; if (camTxt[k]) return camTxt[k]; const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); const g = cv.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, cv.height); }
  if (txt === "chev") { const [a, b] = fg.split("|"); g.fillStyle = a; g.fillRect(0, 0, 512, cv.height); g.fillStyle = b; const H2 = cv.height, p = H2 * 1.1; // chevrones hacia el centro
    for (let x = -p; x < 256; x += p) for (const m of [1, -1]) { g.beginPath(); for (const [dx, dy] of [[0, H2], [p / 2, H2], [p / 2 + H2, 0], [H2, 0]]) g.lineTo(m > 0 ? x + dx : 512 - x - dx, dy); g.fill(); } }
  else { g.fillStyle = fg; g.font = `900 ${cv.height * 0.78 | 0}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, cv.height * 0.54, 500); }
  const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return camTxt[k] = comp(new THREE.MeshStandardMaterial({ map: t, transparent: !bg && txt !== "chev", roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); }
function camionMesh(c) {
  const K = CAMION[c.serv], G = camGeo[c.serv], W = c.W, m = new THREE.Group(), chasis = new THREE.Group(), detalles = [], luces = [], ruedas = []; m.add(chasis);
  if (!c.patente) c.patente = patente(); c.tipo = "camion";
  const paint = new THREE.MeshPhysicalMaterial({ color: c.serv === "bomberos" ? "#d8201c" : "#f2f2ef", metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const tailMat = new THREE.MeshStandardMaterial({ color: "#7a0a0a", emissive: "#d01010", emissiveIntensity: 0.5 });
  const colB = c.serv === "bomberos" ? ["#ff1a14", "#f4f6ff"] : ["#ff9a10", "#ff9a10"], bal = colB.map(q => new THREE.MeshStandardMaterial({ color: q, emissive: q, emissiveIntensity: 0.4, roughness: 0.3 }));
  const MM = { pintura: paint, vidrio: glassMat, negro: rugosoMat, cromo: chromeMat, foco: headMat, tras: tailMat, balA: bal[0], balB: bal[1], ...camMats };
  let focoMe = null;
  for (const k in G) { const me = new THREE.Mesh(G[k], MM[k] || plasticMat); me.castShadow = k !== "vidrio" && k !== "foco"; chasis.add(me); if (k === "foco") { focoMe = me; luces.push(me); } else if (k === "tras") luces.push(me); else if (k === "cromo") detalles.push(me); }
  const plano = (mat, w, h, x, y, z, ry) => { const me = new THREE.Mesh(geo("camP" + w + "x" + h, () => new THREE.PlaneGeometry(w, h)), mat); me.position.set(x, y, z); me.rotation.y = ry; chasis.add(me); detalles.push(me); };
  const lados = (txt, w, h, x, y, z, fg, bg) => { const mt = letreroCam(txt, w, h, fg, bg); plano(mt, w, h, x, y, z, 0); plano(mt, w, h, x, y, -z, Math.PI); };
  if (c.serv === "bomberos") { lados("4ª CÍA. BOMBA AUSTRAL", 2.1, 0.24, 2.5, 1.6, 1.262, "#ffffff"); lados("BOMBEROS", 1.35, 0.26, 0.15, 2.9, 1.242, "#ffffff"); lados("RESCATE", 1.35, 0.26, -3.65, 2.9, 1.242, "#ecd81a");
    plano(letreroCam("chev", 2.28, 0.34, "#d8201c|#e8d81a"), 2.28, 0.34, K.frente + 0.005, 0.66, 0, Math.PI / 2); plano(letreroCam("chev", 1.5, 0.5, "#d8201c|#e8d81a"), 1.5, 0.5, -4.645, 1.45, 0, -Math.PI / 2); }
  if (c.serv === "basurero") { lados("PUNTA ARENAS LIMPIO", 4.1, 0.42, -0.45, 2.3, 1.3, "#ffffff"); lados("04", 0.5, 0.4, 3.3, 1.35, 1.232, "#18a849");
    plano(letreroCam("chev", 2.2, 0.16, "#f2f2ef|#18a849"), 2.2, 0.16, 4.43, 1.56, 0, Math.PI / 2); }
  if (c.serv === "aljibe") { lados("AGUA POTABLE  15 m³", 3.5, 0.44, -1.15, 2.25, 1.02, "#1a5eb8"); lados("ALJIBE", 0.9, 0.22, 3.1, 1.4, 1.232, "#1a5eb8");
    plano(letreroCam("chev", 2.3, 0.16, "#f4f4f2|#c81e1e"), 2.3, 0.16, -4.075, 0.75, 0, -Math.PI / 2); }
  const pm = new THREE.MeshStandardMaterial({ map: plateTex(c.patente), roughness: 0.5 }); plano(pm, 0.36, 0.12, K.frente + 0.012, 0.5, 0, Math.PI / 2); plano(pm, 0.36, 0.12, K.atras - 0.02, 0.62, 0.6, -Math.PI / 2);
  const ks = K.rr / 0.34;
  for (const [x, dir] of K.ejes) for (const sd of [1, -1]) { const piv = new THREE.Group(); piv.position.set(x, K.rr, sd * (W / 2 - 0.22)); m.add(piv); const spin = new THREE.Group(); piv.add(spin);
    const hol = new THREE.Group(); hol.scale.set(ks, ks, ks * (dir ? 0.85 : 1.15)); if (sd < 0) hol.rotation.y = Math.PI; spin.add(hol);
    const t = new THREE.Mesh(tireGeo, tireMat), ri = new THREE.Mesh(rimGeos.acero, rimMat); t.castShadow = true; hol.add(t, ri); detalles.push(ri); ruedas.push({ piv, spin, front: !!dir }); }
  let luzF = null; if (faroMat) { luzF = new THREE.Mesh(luzFGeo, faroMat); luzF.position.set(K.frente + 5.5, 0.16, 0); luzF.visible = false; m.add(luzF); }
  m.userData = { paint, tailMat, chasis, ruedas, rot: 0, pitch: 0, roll: 0, pv: 0, pa: c.a, detalles, luces, lod: 0, lucesOn: true, rr: K.rr, focoMe, focoMat: focoMe && focoMe.material, luzF, balizas: bal, modV: c.modV || 0, f: 0, lx: NaN, ly: NaN, la: NaN };
  scene.add(m); carMeshes.set(c, m); return m;
}
// FUEGO, HUMO y AGUA: autos en llamas (c.dead && c.burn > 0) y chorros de los bomberos (CAMIONES.agua). Partículas calculadas por
// fase (sin estado), máximo 6 incendios cercanos; una sola luz puntual parpadeante en el más cercano.
let fuegoP = null;
function updateFuego(cpx, cpz) {
  const NF = 360, NH = 180, NA = 420;
  if (!fuegoP) { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(cv), mk = (n, o) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0);
      const q = new THREE.Points(g, new THREE.PointsMaterial({ map, transparent: true, depthWrite: false, vertexColors: true, ...o })); q.frustumCulled = false; scene.add(q); return q; };
    fuegoP = { humo: mk(NH, { size: 4.6, opacity: 0.4 }), fuego: mk(NF, { size: 1.5, blending: THREE.AdditiveBlending, opacity: 0.85 }), agua: mk(NA, { size: 0.3, opacity: 0.8 }), luz: new THREE.PointLight("#ff7a22", 0, 26, 1.6) }; scene.add(fuegoP.luz); }
  const t = performance.now() / 1000, wx = typeof wind !== "undefined" ? Math.cos(wind.a) * wind.s * 0.12 : 0, wz = typeof wind !== "undefined" ? Math.sin(wind.a) * wind.s * 0.12 : 0;
  const L = cars.filter(c => c.dead && !c.sunk && c.burn > 0 && Math.hypot(c.x - cpx, c.y - cpz) < 320).sort((a, b) => Math.hypot(a.x - cpx, a.y - cpz) - Math.hypot(b.x - cpx, b.y - cpz)).slice(0, 6);
  const F = fuegoP.fuego.geometry.attributes, U = fuegoP.humo.geometry.attributes; let nf = 0, nh = 0;
  for (const c of L) { const y = H(c.x, c.y), k = Math.min(1, c.burn / 18), ca = Math.cos(c.a), sa = Math.sin(c.a);
    for (let i = 0; i < 60; i++) { const r1 = Math.sin(i * 12.9) * 43758.5, r2 = Math.sin(i * 78.2) * 12345.6, a = r1 - Math.floor(r1), b = r2 - Math.floor(r2), f = (t * (1 + a * 0.7) + b) % 1, lx = (a - 0.5) * 3 * (1 - f * 0.5), lz = (b - 0.5) * 1.5 * (1 - f * 0.5);
      F.position.setXYZ(nf, c.x + lx * ca - lz * sa + wx * f, y + 0.6 + f * 2.3 * k, c.y + lx * sa + lz * ca + wz * f); const v = (1 - f) * k; F.color.setXYZ(nf++, v * 1.6, v * (0.75 - f * 0.45), v * 0.14); }
    for (let i = 0; i < 30; i++) { const r1 = Math.sin(i * 45.1) * 9871.3, a = r1 - Math.floor(r1), f = (t * 0.28 + i / 30) % 1, g = 0.05 + f * 0.22;
      U.position.setXYZ(nh, c.x + (a - 0.5) * (1.5 + f * 4) + wx * f * 5, y + 2 + f * 10 * (0.4 + 0.6 * k), c.y + (a * 7 % 1 - 0.5) * (1.5 + f * 4) + wz * f * 5); U.color.setXYZ(nh++, g, g, g); } }
  for (const [q, n] of [[fuegoP.fuego, nf], [fuegoP.humo, nh]]) { q.geometry.setDrawRange(0, n); if (n) { q.geometry.attributes.position.needsUpdate = true; q.geometry.attributes.color.needsUpdate = true; } q.visible = n > 0; }
  const c0 = L[0]; fuegoP.luz.intensity = c0 ? (60 + Math.sin(t * 17) * 14 + Math.sin(t * 31) * 9) * Math.min(1, c0.burn / 18) : 0; if (c0) fuegoP.luz.position.set(c0.x, H(c0.x, c0.y) + 2.2, c0.y);
  const A = fuegoP.agua.geometry.attributes, ag = window.CAMIONES ? CAMIONES.agua : []; let na = 0;
  for (const g of ag) { if (na >= NA) break; if (g.b === undefined) g.b = H(g.x, g.y); A.position.setXYZ(na, g.x, g.b + g.h, g.y); A.color.setXYZ(na++, 0.82, 0.92, 1); }
  fuegoP.agua.visible = na > 0; fuegoP.agua.geometry.setDrawRange(0, na); if (na) { A.position.needsUpdate = true; A.color.needsUpdate = true; }
}
// FUEGO genérico en puntos fijos (gente.js): window.FUEGOS_EXTRA = [{x, y, h (alto sobre el suelo), burn (0-18),
// r (radio del foco, 1 = como un auto), humo (bool)}, ...]. Usado por los malabaristas (antorchas, sin humo) y por
// los incendios de casas (con humo). Independiente de updateFuego/`cars` a propósito: así no se arriesga a romper
// nada del fuego de los autos (ver nota en gente.js sobre por qué no se conectó el camión de bomberos real aquí).
let fuegoEX = null;
function updateFuegoExtra(cpx, cpz) {
  const NF = 12 * 22, NH = 4 * 20;
  if (!fuegoEX) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(cv), mk = (n, o) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0);
      const q = new THREE.Points(g, new THREE.PointsMaterial({ map, transparent: true, depthWrite: false, vertexColors: true, ...o })); q.frustumCulled = false; scene.add(q); return q; };
    fuegoEX = { humo: mk(NH, { size: 3.2, opacity: 0.35 }), fuego: mk(NF, { size: 1.1, blending: THREE.AdditiveBlending, opacity: 0.85 }) };
  }
  const t = performance.now() / 1000, L = (window.FUEGOS_EXTRA || []).filter(f => Math.hypot(f.x - cpx, f.y - cpz) < 320).slice(0, 12);
  const F = fuegoEX.fuego.geometry.attributes, U = fuegoEX.humo.geometry.attributes; let nf = 0, nh = 0;
  for (const f of L) { const y = H(f.x, f.y) + (f.h || 0), k = Math.min(1, (f.burn ?? 18) / 18), rad = f.r ?? 1, np = Math.min(22, 10 + Math.round(12 * rad));
    for (let i = 0; i < np && nf < NF; i++) { const r1 = Math.sin(i * 12.9 + f.x) * 43758.5, r2 = Math.sin(i * 78.2 + f.y) * 12345.6, a = r1 - Math.floor(r1), b = r2 - Math.floor(r2), ff = (t * (1 + a * 0.7) + b) % 1;
      const lx = (a - 0.5) * 1.1 * rad * (1 - ff * 0.5), lz = (b - 0.5) * 1.1 * rad * (1 - ff * 0.5);
      F.position.setXYZ(nf, f.x + lx, y + ff * 1.1 * rad * k, f.y + lz); const v = (1 - ff) * k; F.color.setXYZ(nf++, v * 1.6, v * (0.75 - ff * 0.45), v * 0.14); }
    if (f.humo && nh < NH - 20) for (let i = 0; i < 20; i++) { const r1 = Math.sin(i * 45.1 + f.x) * 9871.3, a = r1 - Math.floor(r1), ff = (t * 0.22 + i / 20) % 1, g = 0.05 + ff * 0.22;
      U.position.setXYZ(nh, f.x + (a - 0.5) * (1.2 + ff * 4), y + 1.4 + ff * 8 * k, f.y + (a * 7 % 1 - 0.5) * (1.2 + ff * 4)); U.color.setXYZ(nh++, g, g, g); } }
  for (const [q, n] of [[fuegoEX.fuego, nf], [fuegoEX.humo, nh]]) { q.geometry.setDrawRange(0, n); if (n) { q.geometry.attributes.position.needsUpdate = true; q.geometry.attributes.color.needsUpdate = true; } q.visible = n > 0; }
}
function defTipo(c) { // modelo del auto (una vez): reparto parecido al parque de la ciudad; los de servicio según su ficha
  const kt = c.serv || 1; if (c._tip === kt) return; c._tip = kt;
  if (!c.tipo) { const r = Math.abs((c.x * 7.3 + c.y * 3.1) % 1); c.tipo = c.colectivo ? "sedan" : r < 0.1 ? "pickup" : r < 0.25 ? "dcab" : r < 0.38 ? "hatch" : r < 0.43 ? "van" : r < 0.47 ? "flatbed" : r < 0.68 ? "suv" : r < 0.77 ? "chico" : r < 0.83 ? "station" : r < 0.855 ? "coupe" : r < 0.87 ? "kaze" : r < 0.88 ? "potro" : "sedan"; // Punta Arenas: muchos SUV y camionetas doble cabina
    if (c.tipo === "kaze" && !c.mod) { const k = Math.abs(c.x * 5.1 % 1); c.col = k < 0.4 ? "#141518" : k < 0.7 ? "#b8bcc2" : "#f0f2f4"; c.mod = { aleron: 1, llanta: k < 0.4 ? "dorada" : "negra" }; }
    if (c.tipo === "potro" && !c.mod) { const k = Math.abs(c.x * 5.1 % 1); c.col = k < 0.4 ? "#d4181e" : k < 0.7 ? "#e07b16" : "#6ce01e"; c.mod = { llanta: "negra", led: 1, franja: k >= 0.7 ? "#15171a" : null }; } }
  if (c.tipo === "flatbed" && Math.abs((c.x * 3.7) % 1) < 0.4) c.tipo = "porterDC";
  if (c.serv === "carab" && !c.cTipo) c.cTipo = Math.random() < 0.5 ? "sedan" : "suv"; // patrullas: sedán verde o SUV verde y blanco (fotos)
  if (c.serv === "segciu" && !c.cTipo) c.cTipo = Math.random() < 0.7 ? "dcab" : "van"; // Seguridad Ciudadana: camioneta doble cabina o van (fotos)
  if (c.serv) c.tipo = { micro: "bus", carab: c.cTipo, segciu: c.cTipo, samu: "sprinter", taxi: "sedan", pdi: "suv", interurbano: "coach" }[c.serv] || c.tipo;
}
function carMesh(c) {
  let m = carMeshes.get(c);
  if (m) return m;
  if (c.camion) return camionMesh(c);
  defTipo(c);
  if (A3.AUTOS[c.tipo]) { m = A3.malla(c); carMeshes.set(c, m); return m; } // carrocería nueva (carroceria.js + autos3d.js)
  if (!c.patente) c.patente = patente();
  const W = { chico: 1.68, hatch: 1.76, kaze: 1.76, coupe: 1.78, sedan: 1.82, station: 1.82 }[c.tipo] || c.W; // ancho real por tipo
  const G = carGeos(c.tipo, W), T = G.T;
  m = new THREE.Group();
  const chasis = new THREE.Group(); m.add(chasis); // se inclina con la suspensión
  const paint = new THREE.MeshPhysicalMaterial({ color: c.col, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const md = c.mod || {}; // TUNING (tuning.js): neon, polar, aleron, llanta, bajado, led, franja, motor, parlante
  if (md.mate || md.acab === 2) { paint.metalness = 0.1; paint.roughness = 0.75; paint.clearcoat = 0; }
  else if (md.acab === 1) { paint.metalness = 0.92; paint.roughness = 0.22; paint.clearcoatRoughness = 0.03; } // metálico
  else if (md.acab === 3) { paint.metalness = 0.4; paint.roughness = 0.18; paint.iridescence = 0.85; paint.iridescenceIOR = 1.6; paint.sheen = 0.4; paint.sheenColor.set("#ffffff"); } // perlado
  const mat2 = md.col2 ? new THREE.MeshPhysicalMaterial({ color: md.col2, metalness: paint.metalness, roughness: paint.roughness, clearcoat: paint.clearcoat }) : null; // color secundario
  const body = new THREE.Mesh(G.body, paint); body.castShadow = true;
  const polM = md.polar ? polarNivel(md.polar === true ? 3 : md.polar) : null;
  const glass = new THREE.Mesh(G.glass, polM || ladoMat);
  const pbr = new THREE.Mesh(G.parabrisas, polM ? polarNivel(Math.min(1, md.polar === true ? 3 : md.polar)) : glassMat), mv = new THREE.Mesh(G.marcoV, gomaMat);
  chasis.add(body, glass, pbr, mv);
  // MOTOR: las piezas no se agregan una a una: se juntan y al final se fusionan por material (ver más abajo)
  const detalles = [], piezas = [], luces = [];
  const add = (geo, mat, x, y, z) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); piezas.push(me); return me; };
  // pilares del color de la carrocería sobre el vidrio
  const gy0 = T.glass[0][1], gy1 = T.glass[1][1];
  for (const px of T.pil) add(new THREE.BoxGeometry(0.12, gy1 - gy0, W - 0.17), paint, px, (gy0 + gy1) / 2, 0);
  // costuras de puertas y manillas embutidas (cuenca oscura + manilla)
  const yTop = Math.min(gy0, 1.0) - 0.02, yBot = T.body[0][1] + 0.08, glN = T.glass, BV = 0.14; // BV = bisel de la carrocería
  const top = Math.max(...T.body.map(p => p[1])), alto = top > 2.3, xF = Math.max(...T.body.map(p => p[0])), xB = Math.min(...T.body.map(p => p[0]));
  const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  for (const sd of [1, -1]) {
    for (const px of T.puertas) add(B(0.018, yTop - yBot, 0.01), seamMat, px, (yTop + yBot) / 2, sd * (W / 2 + 0.004));
    for (let i = 0; i < T.puertas.length - 1; i++) { add(B(0.21, 0.055, 0.012), rejillaMat, T.puertas[i + 1] - 0.27, yTop - 0.12, sd * (W / 2 + 0.006));
      add(B(0.17, 0.032, 0.03), chromeMat, T.puertas[i + 1] - 0.27, yTop - 0.115, sd * (W / 2 + 0.018)); }
    // marcos de goma de las ventanas laterales (antes era una plancha de vidrio sin borde) y moldura de cintura cromada en autos
    for (let i = 0; i < 4; i++) { const P = glN[i], Q = glN[(i + 1) % 4], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      add(B(L + 0.04, i === 3 ? 0.05 : 0.04, 0.022), i === 3 && !alto && c.tipo !== "pickup" && c.tipo !== "dcab" ? chromeMat : gomaMat, (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, sd * (W / 2 + 0.075)).rotation.z = Math.atan2(Q[1] - P[1], Q[0] - P[0]); }
    // espejo: brazo de plástico + carcasa redondeada del color del auto + luna oscura mirando hacia atrás
    const mx = glN[3][0] - (alto ? 0.05 : 0.16), my = glN[3][1] + (alto ? 0.25 : 0.1), mz = sd * (W / 2 + (alto ? 0.24 : 0.17));
    add(B(0.1, 0.04, alto ? 0.3 : 0.16), rugosoMat, mx + 0.02, my - 0.05, sd * (W / 2 + (alto ? 0.12 : 0.08)));
    add(geo("espejo" + alto, () => new THREE.SphereGeometry(0.1, 14, 10).scale(0.75, alto ? 1.6 : 0.72, alto ? 1.4 : 1.25)), alto ? rugosoMat : paint, mx, my, mz);
    add(B(0.012, alto ? 0.26 : 0.1, alto ? 0.22 : 0.19), ladoMat, mx - 0.07, my, mz);
  }
  // limpiaparabrisas estacionados al pie del parabrisas
  { const P = glN[3], Q = glN[2], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), ux = (Q[0] - P[0]) / L, uy = (Q[1] - P[1]) / L, nx = Math.abs(uy), ny = -ux * Math.sign(uy || 1);
    const bx = P[0] + ux * 0.1, by = P[1] + uy * 0.1; let s0 = 0; while (s0 < 0.5 && pip(bx + nx * s0, by + ny * s0, T.body)) s0 += 0.01;
    for (const z of [W * 0.2, -W * 0.19]) add(B(0.03, 0.022, W * 0.37), rugosoMat, bx + nx * (s0 + 0.19), by + ny * (s0 + 0.19), z).rotation.z = Math.atan2(uy, ux); }
  // --- frente y cola a partir del perfil real (antes: alturas fijas que en algunos autos quedaban flotando sobre el capó)
  const yF = perfilY(T, xF - 0.25), yBk = perfilY(T, xB + 0.2);
  const hy = Math.min((yF > 0 ? yF : top) + BV - 0.24, alto ? 0.95 : 1.05), ty = Math.min((yBk > 0 ? yBk : top) + BV - 0.2, alto ? 1.0 : 1.1);
  const fAt = (y) => perfilX(T, y, 1) + BV, bAt = (y) => perfilX(T, y, -1) - BV;
  const frente = fAt(hy), atras = bAt(ty);
  // parrilla con profundidad: fondo negro hundido, marco y lamas horizontales
  { const gy = hy - 0.02, gx = fAt(gy), gw = W * (alto ? 0.5 : 0.4), gh = alto ? 0.3 : 0.17, n = alto ? 5 : 3, lama = c.tipo === "pickup" || c.tipo === "dcab" || alto ? rugosoMat : chromeMat;
    add(B(0.07, gh, gw), rejillaMat, gx - 0.025, gy, 0);
    for (let i = 0; i < n; i++) add(B(0.02, 0.016, gw - 0.05), lama, gx + 0.012, gy - gh / 2 + gh * (i + 0.5) / n, 0);
    for (const s of [1, -1]) { add(B(0.035, 0.022, gw + 0.03), chromeMat, gx + 0.008, gy + s * gh / 2, 0); add(B(0.035, gh, 0.022), chromeMat, gx + 0.008, gy, s * gw / 2); } }
  // focos delanteros: carcasa con reflector, dos ampolletas, mica transparente encima e intermitente ámbar al costado
  const wl = alto ? 0.32 : 0.4, foco = md.led ? ledMat : headMat;
  for (const s of [1, -1]) { const z = s * (W / 2 - 0.13 - wl / 2);
    add(B(0.1, 0.2, wl + 0.04), rejillaMat, frente - 0.05, hy, z);
    add(B(0.1, 0.165, wl), reflMat, frente - 0.025, hy, z);
    for (const dz of [-0.2, 0.18]) add(geo("ampolleta", () => new THREE.CylinderGeometry(0.048, 0.048, 0.02, 18).rotateZ(Math.PI / 2)), foco, frente + 0.03, hy + 0.01, z + dz * wl);
    add(B(0.03, 0.05, 0.075), ambarMat, frente + 0.02, hy - 0.045, z + s * (wl / 2 - 0.045));
    add(B(0.024, 0.18, wl + 0.02), micaMat, frente + 0.052, hy, z); }
  // focos traseros: carcasa oscura, mica roja (se enciende al frenar) y luz de retroceso
  const tailMat = new THREE.MeshStandardMaterial({ color: "#6e0909", emissive: "#d01010", emissiveIntensity: 0.5, roughness: 0.2 });
  { const wt = alto ? 0.22 : 0.36, ht = alto ? 0.42 : 0.19;
    for (const s of [1, -1]) { const z = s * (W / 2 - 0.12 - wt / 2);
      add(B(0.08, ht + 0.035, wt + 0.035), rejillaMat, atras + 0.035, ty, z);
      add(B(0.05, ht * 0.7, wt), tailMat, atras - 0.005, ty + ht * 0.15, z);
      add(B(0.05, ht * 0.26, wt), reflMat, atras - 0.004, ty - ht * 0.36, z);
      add(B(0.02, ht + 0.01, wt + 0.01), micaRojaMat, atras - 0.035, ty, z); } }
  // parachoques con volumen (perfil redondeado extruido) + faldón de plástico rugoso y toma de aire
  const plastico = c.tipo === "pickup" || c.tipo === "dcab" || !!RUEDA_ACERO[c.tipo], byF = alto ? 0.56 : Math.max(0.36, Math.min(0.45, hy - 0.2)), byB = alto ? 0.56 : 0.47;
  const paraG = geo("para" + W + alto, () => { const dx = 0.2, dy = alto ? 0.34 : 0.26, r = 0.06, s = new THREE.Shape();
    s.moveTo(-dx / 2 + r, -dy / 2); s.lineTo(dx / 2 - r, -dy / 2); s.quadraticCurveTo(dx / 2, -dy / 2, dx / 2, -dy / 2 + r); s.lineTo(dx / 2, dy / 2 - r); s.quadraticCurveTo(dx / 2, dy / 2, dx / 2 - r, dy / 2);
    s.lineTo(-dx / 2 + r, dy / 2); s.quadraticCurveTo(-dx / 2, dy / 2, -dx / 2, dy / 2 - r); s.lineTo(-dx / 2, -dy / 2 + r); s.quadraticCurveTo(-dx / 2, -dy / 2, -dx / 2 + r, -dy / 2);
    const d = W - 0.32, g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; });
  const bxF = fAt(byF), bxB = bAt(byB);
  add(paraG, plastico ? rugosoMat : paint, bxF - 0.03, byF, 0); add(paraG, plastico ? rugosoMat : paint, bxB + 0.03, byB, 0);
  const fy = alto ? 0.23 : 0.18;
  add(B(0.2, 0.07, W - 0.4), rugosoMat, bxF - 0.02, byF - fy, 0); add(B(0.18, 0.07, W - 0.4), rugosoMat, bxB + 0.02, byB - fy, 0);
  add(B(0.03, alto ? 0.1 : 0.07, W * 0.5), rejillaMat, bxF + 0.115, byF - (alto ? 0.07 : 0.05), 0);
  const pt = plateTex(c.patente), plateMat = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5 });
  const pf = add(new THREE.PlaneGeometry(0.36, 0.12), plateMat, bxF + 0.13, byF + (alto ? 0.07 : 0.05), 0); pf.rotation.y = Math.PI / 2;
  const pb = add(new THREE.PlaneGeometry(0.36, 0.12), plateMat, plastico ? bxB - 0.13 : bAt(ty - 0.2) - 0.012, plastico ? byB + 0.07 : ty - 0.2, 0); pb.rotation.y = -Math.PI / 2;
  // caja de la camioneta: fondo oscuro visible desde arriba
  if (T.caja) add(new THREE.BoxGeometry(T.caja[1] - T.caja[0] - 0.15, 0.03, W - 0.3), plasticMat, (T.caja[0] + T.caja[1]) / 2 + 0.04, perfilY(T, (T.caja[0] + T.caja[1]) / 2) + BV + 0.004, 0);
  // colectivo: letrero de techo con el número de línea
  if (c.colectivo) {
    add(new THREE.BoxGeometry(0.5, 0.22, 0.9), carTexCache["sign" + c.colectivo] || (carTexCache["sign" + c.colectivo] = comp(new THREE.MeshStandardMaterial({ map: comp(signTex(c.colectivo)), emissive: "#3a3000" }))), -0.05, top + BV + 0.1, 0);
  }
  // --- vehículos de servicio (fichas de data/diseno_vehiculos.md, fotos de prensa local de Punta Arenas)
  const lado = (geo, mat, x, y) => { for (const sd of [1, -1]) { const me = add(geo, mat, x, y, sd * (W / 2 + 0.012)); if (sd < 0) me.rotation.y = Math.PI; } };
  const texto = (txt, w, h, fg, bg) => { const kk = "t" + txt + w + h + fg + bg; if (carTexCache[kk]) return carTexCache[kk]; const cv = document.createElement("canvas"); cv.width = 256; cv.height = Math.round(256 * h / w); const g = cv.getContext("2d");
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); } g.fillStyle = fg; g.font = `bold ${cv.height * 0.72 | 0}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, cv.height / 2, 248);
    const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; return carTexCache[kk] = comp(new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: 0.5 })); };
  const franja = (pintar, rep, id = "") => { const kk = "f" + c.serv + id; if (carTexCache[kk]) return carTexCache[kk]; const cv = document.createElement("canvas"); cv.width = 64; cv.height = 32; pintar(cv.getContext("2d")); const t = comp(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = rep; return carTexCache[kk] = comp(new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); };
  // barra de luces: base y patas de plástico, módulos de color adentro de un domo transparente, módulo blanco al centro
  const baliza = (colA, colB, y, xc = 0.15, ancho = W * 0.68) => {
    add(B(0.34, 0.05, ancho + 0.04), rugosoMat, xc, y, 0);
    for (const s of [1, -1]) add(B(0.08, 0.07, 0.05), rugosoMat, xc, y - 0.05, s * (ancho / 2 - 0.12));
    add(B(0.3, 0.12, ancho), micaMat, xc, y + 0.085, 0);
    add(B(0.2, 0.075, ancho * 0.1), reflMat, xc, y + 0.08, 0);
    const mA = new THREE.MeshStandardMaterial({ color: colA, emissive: colA, emissiveIntensity: 0.4, roughness: 0.3 }), mB = new THREE.MeshStandardMaterial({ color: colB, emissive: colB, emissiveIntensity: 0.4, roughness: 0.3 });
    const seg = (sd) => geo("bal" + ancho + y + xc + sd, () => fusionar([0, 1, 2].map(i => [B(0.22, 0.075, ancho * 0.12).translate(xc, y + 0.08, sd * (ancho * 0.12 + i * ancho * 0.135)), null])));
    const a = new THREE.Mesh(seg(1), mA), b = new THREE.Mesh(seg(-1), mB); chasis.add(a, b);
    const flash = (mat, x, yy, z, dims) => { const me = new THREE.Mesh(B(...dims), mat); me.position.set(x, yy, z * factorAncho(T, x, yy, G.front, G.back)); chasis.add(me); };
    return [mA, mB, flash]; };
  let balizas = null;
  if (c.serv === "micro") { // techo y faja rojos, banda de ventanas negra, zócalo blanco-gris, letrero LED ámbar
    lado(new THREE.PlaneGeometry(8.7, 0.75), new THREE.MeshStandardMaterial({ color: "#e9e9ea", roughness: 0.5 }), 0, 0.82);
    lado(new THREE.PlaneGeometry(1.5, 0.5), texto("red", 1.5, 0.5, "#ffffff"), -3.2, 2.82);
    add(new THREE.BoxGeometry(0.04, 0.32, 1.7), new THREE.MeshStandardMaterial({ color: "#221a08", emissive: "#ffae00", emissiveIntensity: 1.4 }), 4.3, 2.78, 0);
    for (const dx of [2.9, -0.6]) add(new THREE.PlaneGeometry(0.95, 2.0), new THREE.MeshStandardMaterial({ color: "#15181c", roughness: 0.2 }), dx, 1.5, -(W / 2 + 0.014)).rotation.y = Math.PI; // puertas al lado derecho
  }
  if (c.serv === "carab") { // fotos: carrocería verde, puertas blancas con "CARABINEROS DE CHILE" y número; SUV con techo blanco; barra de luces
    paint.color.set("#13a03a");
    const pu = T.puertas, x0 = pu[0], x1 = pu[Math.min(2, pu.length - 1)] ?? pu.at(-1), yD = (yTop + yBot) / 2;
    lado(new THREE.PlaneGeometry(x1 - x0 - 0.04, yTop - yBot - 0.04), new THREE.MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.4 }), (x0 + x1) / 2, yD);
    lado(new THREE.PlaneGeometry(1.3, 0.2), texto("CARABINEROS", 1.3, 0.2, "#13a03a"), (x0 + x1) / 2, yD + 0.08);
    lado(new THREE.PlaneGeometry(0.8, 0.22), texto("RP " + (1000 + (c.patente || "").charCodeAt(0) * 37 % 9000), 0.8, 0.22, "#13a03a"), (x0 + x1) / 2, yD - 0.16);
    if (c.tipo === "suv") add(new THREE.BoxGeometry(G.front - G.back - 2.2, 0.03, W - 0.3), new THREE.MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.4 }), -0.4, top + BV + 0.006, 0);
    balizas = baliza("#20ff50", "#20ff50", top + BV + 0.03);
    for (const sd of [1, -1]) balizas[2](balizas[sd > 0 ? 0 : 1], frente + 0.02, hy - 0.13, sd * 0.3, [0.03, 0.05, 0.12]); // destelladores en la parrilla
  }
  if (c.serv === "pdi") { // foto: SUV blanca, franjas azules en diagonal, letras PDI, baliza azul
    paint.color.set("#f4f5f6");
    const azul = new THREE.MeshStandardMaterial({ color: "#1d4fb8", roughness: 0.4 });
    lado(new THREE.PlaneGeometry(G.front - G.back - 0.6, 0.16), azul, (G.front + G.back) / 2 - 0.2, 0.86);
    lado(new THREE.PlaneGeometry(G.front - G.back - 1.4, 0.07), azul, (G.front + G.back) / 2 - 0.4, 1.02);
    lado(new THREE.PlaneGeometry(0.9, 0.34), texto("PDI", 0.9, 0.34, "#1d4fb8"), 0.4, 0.62);
    balizas = baliza("#2a5aff", "#2a5aff", top + BV + 0.03);
    for (const sd of [1, -1]) balizas[2](balizas[sd > 0 ? 0 : 1], frente + 0.02, hy - 0.13, sd * 0.3, [0.03, 0.05, 0.12]);
  }
  if (c.serv === "segciu") { // fotos: blanca, franja azul baja (camioneta) o panel azul en diagonal (van), "SEGURIDAD CIUDADANA", escudo, baliza ámbar
    paint.color.set("#f3f4f4");
    const azul = new THREE.MeshStandardMaterial({ color: "#1f4fb0", roughness: 0.4 }), pu = T.puertas, xm = (pu[0] + pu.at(-1)) / 2;
    if (c.tipo === "van") { lado(new THREE.PlaneGeometry(1.9, 0.85), franja(g => { g.fillStyle = "#f3f4f4"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#1f4fb0"; g.beginPath(); g.moveTo(14, 32); g.lineTo(40, 0); g.lineTo(64, 0); g.lineTo(64, 32); g.fill(); }, 1, "van"), 0.2, 1.0); }
    else { lado(new THREE.PlaneGeometry(G.front - G.back - 0.5, 0.06), azul, (G.front + G.back) / 2, 0.74); lado(new THREE.PlaneGeometry(G.front - G.back - 0.9, 0.025), azul, (G.front + G.back) / 2 - 0.1, 0.8); }
    lado(new THREE.PlaneGeometry(1.5, 0.2), texto("SEGURIDAD CIUDADANA", 1.5, 0.2, "#1f4fb0"), xm, c.tipo === "van" ? 1.45 : 1.0);
    lado(new THREE.PlaneGeometry(0.22, 0.26), franja(g => { g.fillStyle = "#1f4fb0"; g.beginPath(); g.moveTo(4, 2); g.lineTo(60, 2); g.lineTo(60, 18); g.lineTo(32, 31); g.lineTo(4, 18); g.fill(); g.fillStyle = "#f3f4f4"; g.fillRect(28, 6, 8, 18); }, 1, "escudo"), xm + 0.95, c.tipo === "van" ? 1.45 : 1.0);
    balizas = baliza("#ff8a00", "#ffb000", top + BV + 0.03);
  }
  if (c.serv === "interurbano") { // foto: bus morado con banda clara, nombre de la empresa y ventanas oscuras corridas
    paint.color.set("#6a1f8a");
    lado(new THREE.PlaneGeometry(10.5, 0.16), new THREE.MeshStandardMaterial({ color: "#e9d6f2", roughness: 0.4 }), 0, 1.5);
    lado(new THREE.PlaneGeometry(3.2, 0.5), texto("Buses Hernández", 3.2, 0.5, "#ffffff"), -1.0, 1.0);
    lado(new THREE.PlaneGeometry(2.0, 0.3), texto("★★★★★", 2.0, 0.3, "#ffffff"), 3.0, 1.0);
    add(new THREE.BoxGeometry(0.04, 0.3, 1.8), new THREE.MeshStandardMaterial({ color: "#221a08", emissive: "#ffae00", emissiveIntensity: 1.4 }), 6.0, 3.2, 0);
  }
  if (c.serv === "samu") { // foto: Sprinter amarillo limón con paneles blancos en diagonal, damero azul/amarillo abajo, SAMU y 131
    paint.color.set("#d4e21a");
    for (const dx of [-1.9, -0.3]) lado(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshStandardMaterial({ color: "#f4f5f2", roughness: 0.4 }), dx, 1.75);
    lado(new THREE.PlaneGeometry(5.6, 0.22), franja(g => { g.fillStyle = "#f2e600"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#1f4fb5"; for (let i = 0; i < 4; i++) { g.fillRect(i * 16, 0, 8, 16); g.fillRect(i * 16 + 8, 16, 8, 16); } }, 9), -0.05, 0.92);
    lado(new THREE.PlaneGeometry(1.1, 0.34), texto("SAMU", 1.1, 0.34, "#1f4fb5"), -1.9, 1.35);
    lado(new THREE.PlaneGeometry(0.8, 0.3), texto("131", 0.8, 0.3, "#1f4fb5"), -0.3, 1.25);
    lado(new THREE.PlaneGeometry(0.9, 0.3), texto("L-36", 0.9, 0.3, "#1f4fb5"), -1.0, 2.15);
    add(new THREE.BoxGeometry(0.2, 0.2, W * 0.7), new THREE.MeshStandardMaterial({ color: "#ff2020", emissive: "#ff2020", emissiveIntensity: 0.6 }), G.back + 0.15, 2.6, 0);
    balizas = baliza("#2050ff", "#ff2020", top + BV + 0.03, 0.75, W * 0.6);
    for (const sd of [1, -1]) { balizas[2](balizas[sd > 0 ? 0 : 1], 1.15, top + BV, sd * (W / 2 - 0.2), [0.14, 0.1, 0.2]); // esquinas del cajón: adelante azul/rojo, atrás rojo
      balizas[2](balizas[1], G.back + 0.12, top + BV - 0.02, sd * (W / 2 - 0.2), [0.14, 0.12, 0.2]); balizas[2](balizas[sd > 0 ? 0 : 1], frente + 0.02, hy - 0.12, sd * 0.32, [0.03, 0.05, 0.12]); }
  }
  if (c.serv === "taxi") add(new THREE.BoxGeometry(1.15, 0.05, W - 0.22), new THREE.MeshPhysicalMaterial({ color: "#f0b21a", roughness: 0.35, clearcoat: 1 }), -0.03, top + BV + 0.012, 0); // techo amarillo
  // chasis/bajos oscuros: sin esto se veía la calle por debajo de la carrocería y el auto parecía flotar
  { const yb = Math.min(T.body[0][1], T.body.at(-1)[1]), largo = G.front - G.back - 0.5;
    if (yb > 0.2) add(new THREE.BoxGeometry(largo, yb - 0.14, W - 0.4), plasticMat, (G.front + G.back) / 2, (yb + 0.14) / 2, 0); }
  // --- piezas de tuning
  const cola = T.body[0][0], ytr = perfilY(T, cola + 0.28) + 0.1;
  if (md.aleron) { const al = md.aleron === 2 ? 0.42 : 0.24; // alerón: dos patas y ala; el "2" es el exagerado de fibra
    for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.08, al, 0.06), plasticMat, cola + 0.28, ytr + al / 2, sd * (W / 2 - 0.35));
    add(new THREE.BoxGeometry(0.32, 0.05, W - 0.1), md.aleron === 2 ? (mat2 || paint) : plasticMat, cola + 0.24, ytr + al + 0.02, 0).rotation.z = 0.08; }
  if (md.franja) { const fm = new THREE.MeshStandardMaterial({ color: md.franja, roughness: 0.4 }); // franjas racing en capó y techo + calco lateral
    for (const sd of [0.18, -0.18]) add(new THREE.BoxGeometry(G.front - G.back - 0.3, 0.012, 0.14), fm, (G.front + G.back) / 2, top + BV + 0.006, sd).visible = true;
    lado(new THREE.PlaneGeometry(G.front - G.back - 0.6, 0.07), fm, (G.front + G.back) / 2, 0.62); }
  if (md.led) for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.04, 0.03, 0.5), ledMat, frente + 0.05, hy - 0.14, sd * (W / 2 - 0.35)); // DRL
  { const m2 = mat2 || plasticMat, largoC = G.front - G.back, xm = (G.front + G.back) / 2;
    if (md.paraD === 1) { add(new THREE.BoxGeometry(0.28, 0.05, W - 0.15), m2, frente - 0.02, 0.2, 0); add(new THREE.BoxGeometry(0.25, 0.08, W - 0.5), plasticMat, atras + 0.1, 0.24, 0); // labio y difusor
      for (let k = -2; k <= 2; k++) add(new THREE.BoxGeometry(0.22, 0.1, 0.02), plasticMat, atras + 0.12, 0.27, k * 0.22); }
    if (md.paraD === 2) { const tubo = new THREE.MeshStandardMaterial({ color: "#1a1a1a", metalness: 0.6, roughness: 0.4 }); // defensa rally
      add(new THREE.BoxGeometry(0.07, 0.07, W - 0.3), tubo, frente + 0.2, 0.5, 0); add(new THREE.BoxGeometry(0.07, 0.07, W - 0.6), tubo, frente + 0.2, 0.78, 0);
      for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.07, 0.42, 0.07), tubo, frente + 0.2, 0.62, sd * (W / 2 - 0.45)); }
    if (md.faldon) for (const sd of [1, -1]) add(new THREE.BoxGeometry(largoC - 2 * T.rr - 1.2, 0.1, 0.06), m2, xm, 0.24, sd * (W / 2 + 0.01));
    if (md.capo === 1) add(new THREE.BoxGeometry(0.55, 0.07, 0.5), m2, frente - 0.75, hy + 0.04, 0);
    if (md.capo === 2) add(new THREE.BoxGeometry(Math.max(0.5, frente - T.glass[3][0] - 0.2), 0.012, W - 0.45), carbonoMat(), (frente + T.glass[3][0]) / 2 - 0.05, hy + 0.012, 0);
    if (md.espejo) for (const sd of [1, -1]) add(new THREE.BoxGeometry(0.12, 0.1, 0.16), md.espejo === 2 ? carbonoMat() : m2, T.glass[3][0] - 0.12, gy0 + 0.06, sd * (W / 2 + 0.06)); }
  if (md.blindaje) { // blindaje: defensa de fierro adelante, placas en los costados y rejilla en las ventanas (más niveles = más fierro)
    const acero = new THREE.MeshStandardMaterial({ color: "#3a3d40", metalness: 0.8, roughness: 0.45 });
    add(new THREE.BoxGeometry(0.12, 0.5, W + 0.05), acero, frente + 0.22, 0.6, 0);
    for (const sd of [1, -1]) { add(new THREE.BoxGeometry(0.08, 0.7, 0.08), acero, frente + 0.25, 0.65, sd * (W / 2 - 0.2)); if (md.blindaje >= 2) add(new THREE.BoxGeometry(G.front - G.back - 1.6, 0.32, 0.05), acero, (G.front + G.back) / 2, 0.55, sd * (W / 2 + 0.05)); }
    if (md.blindaje >= 3) for (const sd of [1, -1]) for (let x = T.glass[0][0] + 0.25; x < T.glass[3][0] - 0.1; x += 0.22) add(new THREE.BoxGeometry(0.025, gy1 - gy0 - 0.08, 0.025), acero, x, (gy0 + gy1) / 2, sd * (W / 2 - 0.02) * factorAncho(T, x, (gy0 + gy1) / 2, G.front, G.back));
  }
  let fuegoN = null;
  if (md.nitro) { fuegoN = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 10, 1, true).rotateZ(Math.PI / 2).translate(-0.45, 0, 0), new THREE.MeshBasicMaterial({ color: "#5ab4ff", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    fuegoN.position.set(atras - 0.05, 0.3, W / 2 - 0.45); fuegoN.visible = false; chasis.add(fuegoN); }
  // ruedas (no se inclinan con el chasis): pivote de dirección + giro
  const wx = T.wx, ruedas = [], rr = T.rr, ks = rr / 0.34, kp = (rr + 0.09) / 0.43, rimG = RUEDA_ACERO[c.tipo] && !md.llanta ? rimGeos.acero : rimGeos.aleacion;
  for (const [x, sd] of [[wx, 1], [wx, -1], [-wx, 1], [-wx, -1]]) {
    const piv = new THREE.Group(); piv.position.set(x, rr, sd * (W / 2 - 0.1)); m.add(piv);
    const spin = new THREE.Group(); piv.add(spin);
    const hol = new THREE.Group(); hol.scale.setScalar(ks); if (sd < 0) hol.rotation.y = Math.PI; spin.add(hol); // la cara de la llanta siempre hacia afuera
    const t = new THREE.Mesh(tireGeo, tireMat); t.castShadow = true;
    const ri = new THREE.Mesh(rimG, md.colLlanta ? colLlantaMat(md.colLlanta) : md.llanta ? (rimTuning[md.llanta] || rimMat) : rimMat);
    if (md.llanta || md.aro) { const e = 1.18 + 0.1 * (md.aro || 0); ri.scale.set(e, e, 1); } hol.add(t, ri); detalles.push(ri);
    add(archGeo, rugosoMat, x, rr + 0.02, sd * (W / 2 - 0.01)).scale.setScalar(kp);
    if (sd > 0) add(pasoGeo, pasoMat, x, rr, 0).scale.set(kp, kp, W - 0.25);
    ruedas.push({ piv, spin, front: x > 0 });
  }
  // fusión: un mesh por material (pintura, costuras, cromados, plásticos, focos, luces traseras, patentes). Las geometrías
  // fusionadas dependen solo del tipo de vehículo y se comparten entre autos. Lo que lleva textura propia queda suelto.
  const roles = new Map([[paint, "pint"], [seamMat, "seam"], [chromeMat, "crom"], [plasticMat, "plas"], [headMat, "foco"], [ledMat, "led"], [tailMat, "tras"], [plateMat, "pat"],
    [rugosoMat, "rug"], [reflMat, "refl"], [micaMat, "mica"], [micaRojaMat, "mrj"], [ambarMat, "amb"], [rejillaMat, "rej"], [gomaMat, "goma"], [ladoMat, "vlat"], [pasoMat, "paso"]]);
  const porRol = {}, fk = "v2|" + c.tipo + "|" + W + "|" + (c.serv || "") + "|" + (c.colectivo ? 1 : 0) + "|" + JSON.stringify([md.aleron, md.led, !!md.franja, !!md.neon, md.blindaje || 0, md.paraD || 0, md.faldon || 0, md.capo || 0, md.espejo || 0, !!md.col2]) + "|" + (c.cTipo || "");
  for (const me of piezas) { const r = roles.get(me.material); if (r) (porRol[r] || (porRol[r] = [])).push(me); else { me.position.z *= factorAncho(T, me.position.x, me.position.y, G.front, G.back); chasis.add(me); detalles.push(me); } }
  let FG = carFusion[fk];
  if (!FG) { FG = carFusion[fk] = {}; for (const r in porRol) FG[r] = comp(moldear(fusionar(porRol[r].map(me => { me.updateMatrix(); return [me.geometry, null, me.matrix]; })), T, G.front, G.back)); }
  let focoMe = null; // los focos delanteros: transito.js los hace destellar (cambio de luces)
  for (const [mat, r] of roles) { if (!FG[r]) continue; const me = new THREE.Mesh(FG[r], mat); chasis.add(me); (r === "foco" || r === "tras" || r === "led" ? luces : detalles).push(me); if (r === "foco" || r === "led") focoMe = me; }
  let neon = null;
  if (md.neon) { neon = new THREE.Mesh(neonGeo, new THREE.MeshBasicMaterial({ map: neonTex(), color: md.neon, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    neon.scale.set(G.front - G.back + 1.4, 1, W + 1.6); neon.position.set((G.front + G.back) / 2, 0.06, 0); m.add(neon);
    const nucleo = new THREE.Mesh(neonGeo, neon.material); nucleo.scale.set(G.front - G.back + 0.2, 1, W + 0.3); nucleo.position.set((G.front + G.back) / 2, 0.065, 0); m.add(nucleo); // centro más intenso
    const tira = add(new THREE.BoxGeometry(G.front - G.back - 0.8, 0.03, W - 0.4), new THREE.MeshBasicMaterial({ color: md.neon }), (G.front + G.back) / 2, 0.2, 0); }
  if (md.bajado) chasis.position.y = -0.1; else if (md.susp === 2) chasis.position.y = 0.07; // rally: más alto
  let luzF = null;
  if (faroMat) { luzF = new THREE.Mesh(luzFGeo, faroMat); luzF.position.set(frente + 5.5, 0.16, 0); luzF.visible = false; m.add(luzF); }
  m.userData = { fuegoN, paint, tailMat, chasis, ruedas, rot: 0, pitch: 0, roll: 0, pv: 0, pa: c.a, detalles, luces, lod: 0, lucesOn: true, rr, focoMe, focoMat: focoMe && focoMe.material, luzF, balizas, neon, modV: c.modV || 0, f: 0, lx: NaN, ly: NaN, la: NaN };
  scene.add(m); carMeshes.set(c, m);
  return m;
}
function animarAuto(c, m, dt) {
  const u = m.userData;
  if (u.fuegoN) { u.fuegoN.visible = !!c.nitroOn; if (c.nitroOn) u.fuegoN.scale.set(0.6 + Math.random() * 0.7, 0.8 + Math.random() * 0.4, 1); }
  // velocidad con signo, aceleración longitudinal y giro (para la suspensión)
  const v = Math.hypot(c.vx, c.vy) * (c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a) < 0 ? -1 : 1);
  const acc = (v - u.pv) / Math.max(dt, 1e-3); u.pv = v;
  let da = c.a - u.pa; da = Math.atan2(Math.sin(da), Math.cos(da)); u.pa = c.a;
  const lat = v * da / Math.max(dt, 1e-3);
  const k = Math.min(1, dt * 6);
  u.pitch += (Math.max(-0.05, Math.min(0.05, acc * 0.006)) - u.pitch) * k;   // frenar: baja la nariz
  u.roll += (Math.max(-0.06, Math.min(0.06, -lat * 0.006)) - u.roll) * k;    // curva: se inclina hacia afuera
  if (u.nuevo && c === player.car) { u.chasis.rotation.set(c.balanceo || 0, 0, c.cabeceo || 0); u.chasis.position.y = (u.y0 ?? (u.y0 = u.chasis.position.y)) + (c.suspY || 0) * 0.8; } // solo se mece la carrocería: las ruedas quedan en el suelo
  else u.chasis.rotation.set(u.roll, 0, u.pitch);
  u.rot -= v * dt / (u.rr || 0.34);
  const st = Math.max(-1, Math.min(1, c.steerVis || 0));
  for (const w of u.ruedas) { w.spin.rotation.z = u.rot; if (w.front) w.piv.rotation.y = -st * 0.45; if (c.manoB && !w.front) w.spin.rotation.z = u.rotB ?? (u.rotB = u.rot); } if (!c.manoB) u.rotB = undefined;
  if (u.balizas && c.balizaEstado) { // Carabineros: verde patrullaje · verde/rojo búsqueda · rojo persecución
    const E = c.balizaEstado, rap = E === "rojo" ? 110 : E === "mixto" ? 200 : 420, f = (performance.now() / rap | 0) % 2;
    if (u.balEst !== E) { u.balEst = E; const cA = E === "rojo" ? "#ff1a1a" : "#20ff50", cB = E === "verde" ? "#20ff50" : "#ff1a1a";
      u.balizas[0].color.set(cA); u.balizas[0].emissive.set(cA); u.balizas[1].color.set(cB); u.balizas[1].emissive.set(cB); }
    const alto = E === "verde" ? 2.2 : 4; u.balizas[0].emissiveIntensity = f ? alto : 0.2; u.balizas[1].emissiveIntensity = f ? 0.2 : alto; }
  else if (u.balizas) { const on = c.sirena || c.balizaOn || (window.CLIMA && CLIMA.noche > 0.5), f = on && (performance.now() / 220 | 0) % 2; u.balizas[0].emissiveIntensity = on ? (f ? 4 : 0.2) : 0.4; u.balizas[1].emissiveIntensity = on ? (f ? 0.2 : 4) : 0.4; }
  // luces de freno
  u.tailMat.emissiveIntensity = c.frenando ? 2.6 : u.nuevo ? 0.12 + encN * 0.7 : 0.5;
}

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const bTmp = [];
function insideBuilding(x, z, y) {
  gQuery(bGrid, bSt, x, z, x, z, bTmp);
  for (const i of bTmp) {
    const b = blds[i];
    if (x < b.bb[0] || x > b.bb[2] || z < b.bb[1] || z > b.bb[3]) continue;
    if (pip(x, z, b.p) && H(b.cx, b.cy) + b.h + 2.5 > y) return true;
  }
  return false;
}
// altura extra al pisar una vereda elevada (15 cm); se recalcula solo al cambiar de metro
const _tvR = [];
function altPie(o, x, z) {
  const k = Math.round(x * 2) * 100003 + Math.round(z * 2); if (o.__vk === k) return o.__vh; o.__vk = k;
  gQuery(roadGrid, roadSt, x - 12, z - 12, x + 12, z + 12, _tvR); let v = 0;
  for (const j of _tvR) { const r = roads[j]; if (!r.d) continue;
    for (let i = 1; i < r.p.length; i++) { const q = nearestOnSeg(x, z, r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1]), d = Math.hypot(x - q[0], z - q[1]);
      if (d < r.w / 2) return o.__vh = 0; if (d < r.w / 2 + 3.3) v = 0.15; } }
  return o.__vh = v;
}
// ------------------------------------------------------------------ GRÁFICOS: variación del suelo, pasto con viento, postproceso
let _ruidoS = null;
const ruidoS = () => _ruidoS || (_ruidoS = texRuido());
// manchas de tierra/pasto seco en el suelo según la posición del mundo (sin costuras ni repetición visible)
function variarSuelo(mat, fuerza = 1, seco = 0.6) {
  mat.onBeforeCompile = (sh) => { sh.uniforms.tRuidoS = { value: ruidoS() };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPosS;").replace("#include <project_vertex>", "#include <project_vertex>\nvWPosS = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWPosS; uniform sampler2D tRuidoS;").replace("#include <color_fragment>",
      `#include <color_fragment>
      float nA = texture2D(tRuidoS, vWPosS.xz / 61.0).r, nB = texture2D(tRuidoS, vWPosS.xz / 9.3).r, nC = texture2D(tRuidoS, vWPosS.xz / 1.7).r;
      diffuseColor.rgb *= mix(1.0, 0.78 + 0.44 * nB * 0.7 + 0.3 * nC * 0.6, ${fuerza.toFixed(2)});
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.08, 0.72), smoothstep(0.45, 0.8, nA) * ${seco.toFixed(2)});`); };
  mat.customProgramCacheKey = () => "suelo" + fuerza + seco; return mat;
}
const PASTO_U = { uT: { value: 0 }, uV: { value: 0.5 } };
function texMata() { const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d");
  for (let i = 0; i < 26; i++) { const x = 4 + Math.random() * 56, h = 30 + Math.random() * 32, b = 150 + Math.random() * 80 | 0;
    g.strokeStyle = `rgb(${b * 0.78 | 0},${b},${b * 0.5 | 0})`; g.lineWidth = 1.5 + Math.random() * 1.5; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + (Math.random() - 0.5) * 6, 64 - h * 0.6, x + (Math.random() - 0.5) * 14, 64 - h); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function buildPasto(M, enCentro) { const t0 = performance.now(); try { return _pasto(M, enCentro); } finally { window.__tPasto = performance.now() - t0; } }
function _pasto(M, enCentro) {
  const pts = [], MAXP = 110000, R = rng(5);
  for (const a of M.areas) { if (!["park", "grass", "cemetery", "pitch", "wood"].includes(a.k)) continue;
    if (enCentro(a.p[0][0], a.p[0][1])) continue; // plazas del centro: senderos pavimentados
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const q of a.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    const n = Math.min(4000, (x1 - x0) * (z1 - z0) * (a.k === "pitch" ? 0.01 : 0.045));
    for (let i = 0; i < n && pts.length < MAXP; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (window.pip(x, z, a.p) && !(window.enCalzada && window.enCalzada(x, z, 0.4))) pts.push([x, H(x, z) + 0.02, z, R() * 6.28, 0.7 + R() * 0.7]); } }
  const DRV = new Set(M.drivable);
  for (const r of M.roads) { if (!DRV.has(r.k) || pts.length >= MAXP) continue; const w = M.roadW[r.k] || 6, p = densify(r.p, 2);
    const mid = r.p[r.p.length >> 1]; if (enCentro(mid[0], mid[1])) continue;
    for (let i = 1; i < p.length; i++) { if (R() > 0.5) continue; const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az) || 1, sd = R() < 0.5 ? 1 : -1, o = w / 2 + 3.35 + R() * 0.9;
      const x = bx - (bz - az) / L * o * sd, z = bz + (bx - ax) / L * o * sd; if (window.enCalzada && window.enCalzada(x, z, 0.5)) continue; pts.push([x, H(x, z) + 0.02, z, R() * 6.28, 0.6 + R() * 0.6]); } }
  // mata: 3 planos cruzados, normales hacia arriba (se iluminan como pasto, no como tablas)
  const parts = []; for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(0.6, 0.45); g.translate(0, 0.225, 0); g.rotateY(k * Math.PI / 3); parts.push([g, null, null]); }
  const geo = fusionar(parts), nor = geo.attributes.normal; for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshLambertMaterial({ map: texMata(), alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: false });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, PASTO_U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT, uV; varying float vTono;").replace("#include <project_vertex>",
      `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      vec3 ip = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float hgt = uv.y * uv.y, ola = sin(uT * 2.6 + ip.x * 0.31 + ip.z * 0.23) * 0.5 + 0.5;
      mvPosition.x += hgt * (0.05 + 0.2 * uV * ola); mvPosition.z += hgt * 0.04 * uV * sin(uT * 3.1 + ip.z * 0.5);
      vTono = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTono;").replace("#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.62, 0.78, 0.5), vec3(1.0, 0.92, 0.55), vTono);"); };
  instTrozos(geo, mat, pts, ([x, y, z, a, s]) => _m4.compose(_p3.set(x, y, z), _q.setFromAxisAngle(_EJEY, a), _s3.set(s, s * (0.8 + (a % 1) * 0.5), s)), 150, null, null, 100);
  return pts.length;
}
// calidad gráfica: 0 baja · 1 media · 2 alta (F2). Postproceso: oclusión ambiental (alta), etalonaje frío y viñeta.
const LSQ = (new URLSearchParams(location.search).has("prueba") ? "prueba_" : "") + "austral_calidad";
let CALIDAD = Math.max(0, Math.min(2, parseInt(localStorage.getItem(LSQ) ?? "1", 10) || 0)), post = null;
async function prepararPost() {
  const base = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/";
  const [{ EffectComposer }, { RenderPass }, { OutputPass }, { ShaderPass }, { GTAOPass }, { UnrealBloomPass }] = await Promise.all(["EffectComposer", "RenderPass", "OutputPass", "ShaderPass", "GTAOPass", "UnrealBloomPass"].map(n => import(base + n + ".js")));
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, innerWidth, innerHeight); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.1 }); ao.blendIntensity = 0.85; composer.addPass(ao);
  { const r0 = ao.render.bind(ao); ao.render = (...a) => { // el GTAO dibuja normales sin recorte alfa: las tarjetas de hojas saldrían como cuadrados grises
      const ocultos = []; for (const m of bChunks) if (m.userData.sinAO && m.visible) { m.visible = false; ocultos.push(m); } try { r0(...a); } finally { for (const m of ocultos) m.visible = true; } }; }
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.3, 0.45, 2.4); composer.addPass(bloom); // solo luces intensas (umbral en HDR)
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uFrio: { value: 1 }, uSat: { value: 0.9 }, uCont: { value: 1.06 }, uVin: { value: 0.32 }, uE: { value: 0 }, uTE: { value: 0 }, uLuz: { value: new THREE.Vector3(1, 1, 1) }, uSom: { value: new THREE.Vector3(0, 0, 0) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uLuz, uSom; uniform float uFrio, uSat, uCont, uVin, uE, uTE; varying vec2 vUv; ${window.CURADO.GLSL}
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = max(c.rgb, 0.0); if (uE > 0.004) col = max(ebrio(tDiffuse, vUv, uE, uTE), 0.0);
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, uSat);                                   // un poco menos saturado: luz austral
        col *= mix(vec3(1.0), vec3(0.94, 0.985, 1.06), uFrio);            // tono frío
        col *= pow(max(l, 1e-4), uCont - 1.0); // contraste suave
        { float lz = smoothstep(0.02, 0.5, l); col *= mix(vec3(1.0), uLuz, lz); col += uSom * (1.0 - lz) * (0.35 + l * 4.0); } // color según la hora: luces y sombras por separado
        float d = distance(vUv, vec2(0.5)); col *= 1.0 - uVin * smoothstep(0.3, 0.85, d);  // viñeta
        gl_FragColor = vec4(col, c.a); }` });
  composer.addPass(grade); composer.addPass(new OutputPass());
  addEventListener("resize", () => { composer.setSize(innerWidth, innerHeight); ao.setSize(innerWidth, innerHeight); bloom.setSize(innerWidth / 2, innerHeight / 2); });
  post = { composer, ao, grade, bloom };
  aplicarCalidad();
}
function aplicarCalidad() {
  if (!renderer) return;
  const sm = [1024, 2048, 4096][CALIDAD];
  if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.needsUpdate = true; }
  renderer.setPixelRatio(CALIDAD === 2 ? Math.min(devicePixelRatio || 1, 1.5) : CALIDAD === 0 ? 0.85 : 1); renderer.setSize(innerWidth, innerHeight);
  { const med = [60, 85, 115][CALIDAD], sc = sun.shadow.camera; sc.left = sc.bottom = -med; sc.right = sc.top = med; sc.far = 480; sc.updateProjectionMatrix();
    sun.shadow.radius = CALIDAD === 2 ? 2.5 : 1.6; sun.shadow.normalBias = [0.05, 0.035, 0.03][CALIDAD]; }
  // el GTAO (oclusión ambiental) es, con mucho, lo más caro del postproceso: vuelve a dibujar las normales de toda la escena
  // (28 fps -> 50 fps en la plaza al apagarlo). Por eso corre solo en ALTOS; en MEDIOS basta el bloom + la gradación de color.
  if (post) { post.ao.enabled = CALIDAD === 2; post.ao.updateGtaoMaterial({ samples: 16 }); post.ao.updatePdMaterial({ samples: 16 }); post.bloom.enabled = CALIDAD >= 1; post.composer.setPixelRatio(renderer.getPixelRatio()); post.composer.setSize(innerWidth, innerHeight); }
  scene.traverse(o => { if (o.userData.pasto) o.visible = CALIDAD > 0; });
}
addEventListener("keydown", (e) => { if (e.code !== "F2") return; e.preventDefault(); CALIDAD = (CALIDAD + 1) % 3; localStorage.setItem(LSQ, CALIDAD); aplicarCalidad();
  if (window.flash) flash("GRÁFICOS: " + ["BAJOS (sin oclusión ni bloom)", "MEDIOS (bloom, sin oclusión)", "ALTOS (sombras 4K, oclusión completa)"][CALIDAD], "#ffd84a"); });
// efecto curado donde no hay postproceso propio (casino, interiores, gráficos bajos): dibuja en una textura y la pasa por el shader
let EB = null;
function conEbrio(f) {
  const k = window.CURADO ? CURADO.fuerza() : 0; if (k < 0.004) return f();
  if (!EB) { const m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, uE: { value: 0 }, uT: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D t; uniform float uE, uT; varying vec2 vUv; ${CURADO.GLSL} void main(){ gl_FragColor = vec4(max(ebrio(t, vUv, uE, uT), 0.0), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; EB = { m, s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), v: new THREE.Vector2() }; EB.s.add(q); }
  renderer.getDrawingBufferSize(EB.v); if (EB.rt.width !== EB.v.x || EB.rt.height !== EB.v.y) EB.rt.setSize(EB.v.x, EB.v.y);
  renderer.setRenderTarget(EB.rt); renderer.clear(); try { f(); } finally { renderer.setRenderTarget(null); }
  EB.m.uniforms.t.value = EB.rt.texture; EB.m.uniforms.uE.value = k; EB.m.uniforms.uT.value = CURADO.t; renderer.render(EB.s, EB.c);
}
let casinoEsc = null, casinoCargando = false; let intEsc = null;
function render(dt) {
  if (!built) return;
  if (window.CASINO && CASINO.dentro) { // interior del casino: escena aparte (casino3d.js se carga la primera vez)
    if (!casinoEsc) { if (!casinoCargando) { casinoCargando = true; import("./casino3d.js").then(m => { casinoEsc = m.crear({ THREE, makeHuman: humano }); CASINO.obst = casinoEsc.obst; CASINO.puntos = casinoEsc.puntos; }).catch(e => { console.error("casino", e); CASINO.salir(); }); } return; }
    actualizarPersonas(dt, casinoEsc.camera.position);
    conEbrio(() => casinoEsc.render(renderer, dt, { x: CASINO.x, z: CASINO.z, a: CASINO.a, pitch: look.pitch, view, walk: CASINO.walk, mov: CASINO.mov }));
    return;
  }
  if (window.INTERIOR && INTERIOR.dentro) { // interior procedural (interiores3d.js): escena nueva por cada edificio
    const IN = window.INTERIOR;
    if (!intEsc || intEsc.v !== IN.v) {
      if (intEsc && intEsc.esc) { try { intEsc.esc.dispose(); } catch (e) {} }
      intEsc = { v: IN.v, esc: null };
      const yo = intEsc; import("./interiores3d.js").then(m => { if (yo !== intEsc) return; yo.esc = m.crear({ THREE, humano, plan: IN.plan, calidad: CALIDAD, renderer }); }).catch(e => { console.error("interior", e); IN.salir(); });
    }
    if (!intEsc.esc) return;
    actualizarPersonas(dt, intEsc.esc.camera.position);
    { const E = intEsc.esc, f = () => E.render(renderer, dt, { x: IN.x, z: IN.z, a: IN.a, pitch: look.pitch, view, walk: IN.walk, mov: IN.mov }); if (E.conPost) f(); else conEbrio(f); }
    return;
  }
  if (intEsc) { const e = intEsc.esc; intEsc = null; if (e) setTimeout(() => { try { e.dispose(); } catch (x) {} }, 0); }
  const G = window; // estado del juego (globales de game.js)
  // autos (MOTOR: malla recién al acercarse a < 420 m; 3 niveles de detalle; se libera la memoria al desaparecer)
  frameN++;
  const cpx = camera.position.x, cpz = camera.position.z;
  updatePolvo(); updateBaliza(); updateFuego(cpx, cpz); updateFuegoExtra(cpx, cpz);
  ARB_U.uT.value = performance.now() / 1000; if (typeof wind !== "undefined") { ARB_U.uW.value += (Math.min(1.6, wind.s / 18) - ARB_U.uW.value) * 0.05; ARB_U.uDir.value.set(Math.cos(wind.a), Math.sin(wind.a)); }
  A3.inicio(encN); const cdx = camera.matrixWorld.elements, cfx = -cdx[8], cfz = -cdx[10];
  for (const c of cars) {
    const dc = Math.hypot(c.x - cpx, c.y - cpz);
    if (dc < 420 && !c.camion) defTipo(c);
    if (A3.instanciable(c)) { // autos comunes: instanciados (la malla propia, si tenía, se libera sola al final)
      if (!c.sunk && dc < LEJOS_AUTO && (dc < 30 || (c.x - cpx) * cfx + (c.y - cpz) * cfz > -8)) A3.poner(c, dc, dt); continue; }
    let m = carMeshes.get(c);
    if (!m) { if (dc >= 420 || (c.camion && !camGeo[c.serv])) continue; m = carMesh(c); }
    if (m.userData.modV !== (c.modV || 0)) { scene.remove(m); liberar(m); carMeshes.delete(c); m = carMesh(c); }
    const u = m.userData; u.f = frameN;
    if (u.neon) u.neon.material.opacity = 0.35 + 0.65 * Math.min(1, encN * 1.5 + (window.CLIMA ? CLIMA.noche : 0));
    const vis = !c.sunk && !(view === 2 && c === player.car && !u.nuevo) && dc < 420;
    m.visible = vis; if (!vis) continue;
    const lod = dc < 55 ? 0 : dc < 170 ? 1 : 2, lucesOn = lod < 2 || encN > 0.01;
    if (u.lod !== lod) { u.lod = lod; for (const d of u.detalles) d.visible = lod === 0; for (const w of u.ruedas) w.piv.visible = lod < 2; }
    if (u.lucesOn !== lucesOn) { u.lucesOn = lucesOn; for (const d of u.luces) d.visible = lucesOn; }
    if (u.luzF) u.luzF.visible = encN > 0.01 && !c.dead && !c.parked;
    if (u.focoMe) { // cambio de luces (transito.js pone c.destelloT): parpadeo de luces altas
      const on = c.destelloT > 0 && ((performance.now() / 140 | 0) % 2 === 0);
      if (on !== !!u.destOn) { u.destOn = on; u.focoMe.material = on ? destelloMat : u.focoMat; u.focoMe.visible = on || u.lucesOn; }
      if (on && u.luzF) u.luzF.visible = true; }
    if (c.x !== u.lx || c.y !== u.ly || c.a !== u.la || c.cabeceo || c.balanceo || c.suspY) { u.lx = c.x; u.ly = c.y; u.la = c.a; // solo si se movió o se mece
      const fx2 = Math.cos(c.a) * 1.6, fz2 = Math.sin(c.a) * 1.6, sx2 = -fz2 * 0.55, sz2 = fx2 * 0.55;
      const hf = H(c.x + fx2, c.y + fz2), hb = H(c.x - fx2, c.y - fz2), hl = H(c.x + sx2, c.y + sz2), hr = H(c.x - sx2, c.y - sz2);
      m.position.set(c.x, (hf + hb) / 2 + 0.075 + (c.alza || 0) + (u.nuevo ? 0 : c.suspY || 0), c.y); // 0,075 = espesor del asfalto dibujado // + rebote de la suspensión; cabeceo y balanceo por transferencia de peso
      m.rotation.set(Math.atan2(hr - hl, 1.76) + (c.ladeo || 0) + (u.nuevo ? 0 : c.balanceo || 0), -c.a, Math.atan2(hf - hb, 3.2) + (u.nuevo ? 0 : c.cabeceo || 0), "YXZ"); }
    if (c.dead && !u.quemado) { u.quemado = true; u.paint.color.set("#2a2724"); u.paint.metalness = 0; u.paint.roughness = 1; u.paint.clearcoat = 0; }
    if (u.nuevo) A3.actualizar(c, m, view === 2);
    if (lod < 2) animarAuto(c, m, dt);
  }
  A3.fin();
  for (const [c, m] of carMeshes) if (m.userData.f !== frameN) { scene.remove(m); liberar(m); carMeshes.delete(c); }
  // peatón jugador + peatones que huyen
  const onFoot = !player.car;
  { const RJ = window.ROPA_JUGADOR; if (RJ && pedMesh.userData.ropaV !== RJ.v) { // ropa del jugador (policia.js): parka, gorro, cara tapada
      const nm = humano({ jacket: RJ.jacket, pants: RJ.pants, hair: "#2a1d14", skin: "#d6a07c", beanie: RJ.beanie, mascara: RJ.cara ? "#1d1d1f" : null });
      scene.remove(pedMesh); if (armaEnMano) { armaEnMano.parent && armaEnMano.parent.remove(armaEnMano); armaEnMano = null; armaTipo = null; }
      pedMesh = nm; pedMesh.userData.ropaV = RJ.v; scene.add(pedMesh); } }
  pedMesh.visible = onFoot && view === 1;
  const mv = Math.hypot(player.x - (pedMesh.userData.px ?? player.x), player.y - (pedMesh.userData.py ?? player.y)) / Math.max(dt, 1e-3);
  pedMesh.userData.px = player.x; pedMesh.userData.py = player.y;
  pedMesh.userData.spd = (pedMesh.userData.spd || 0) * 0.85 + mv * 0.15;
  pedMesh.position.set(player.x, H(player.x, player.y) + (player.jz || 0) + altPie(player, player.x, player.y) - (player.sube || 0) * 0.5, player.y); pedMesh.rotation.y = -player.a;
  if (player.estado === "caido") { // atropellado: tendido, igual que la gente (game.js)
    if (pedMesh.userData.esQ && pedMesh.userData.caido) { pedMesh.rotation.y = -(player.fall || 0); pedMesh.userData.caido(true); }
    else { pedMesh.rotation.set(0, -(player.fall || 0), -Math.PI / 2, "YXZ"); pedMesh.position.y += 0.25; }
  } else {
    if (pedMesh.userData.esQ && pedMesh.userData.caido) pedMesh.userData.caido(false);
    pedMesh.userData.walk(player.walk, pedMesh.userData.spd > 0.5 ? pedMesh.userData.spd / 4 : 0);
  }
  if (window.TRABAJANDO > 0 && pedMesh.userData.golpe) pedMesh.userData.golpe(Math.sin((1 - window.TRABAJANDO / 0.35) * Math.PI)); // hachazo / brochazo (pololos.js)
  { const ac = window.accionJugador ? window.accionJugador() : null;
    if (ac && ac.golpe > 0) pedMesh.userData.golpe(Math.sin(Math.min(1, ac.golpe / 0.35) * Math.PI));
    else if (ac && ac.saludo > 0) pedMesh.userData.saludo(ac.saludo);
    else if (ac && ac.forcejeo && pedMesh.userData.estado) pedMesh.userData.estado("forcejeo");
    else pedMesh.userData.reset();
    if (player.estado !== "caido" && ac && ac.heridoN !== undefined && pedMesh.userData._heridoN !== ac.heridoN) { pedMesh.userData._heridoN = ac.heridoN; if (pedMesh.userData.herido) pedMesh.userData.herido(); } }
  for (const p of peds) {
    let mm = pedMeshes.get(p);
    if (!mm) { mm = humano({ jacket: p.col || "#7a5a3a", pants: "#333", hair: "#222", skin: "#c99572" }); scene.add(mm); pedMeshes.set(p, mm); }
    mm.userData.f = frameN; if (mm.userData.lejos) mm.userData.lejos(Math.hypot(p.x - cpx, p.y - cpz) > 32);
    mm.position.set(p.x, H(p.x, p.y) + altPie(p, p.x, p.y), p.y); mm.rotation.y = -p.a; mm.userData.walk(p.walk || 0, 1.6);
  }
  for (const [p, mm] of pedMeshes) if (mm.userData.f !== frameN) { scene.remove(mm); liberar(mm); pedMeshes.delete(p); }
  updateSignals((player.car || player).x, (player.car || player).y);
  POSTES.update(dt, (player.car || player).x, (player.car || player).y);
  // peatones de la ciudad (ropa de Punta Arenas)
  const vj = window.viajeActual ? window.viajeActual() : null, tSal = performance.now() / 1000;
  _mFr.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_mFr);
  for (const p of window.gente || []) {
    const dg = Math.hypot(p.x - cpx, p.y - cpz);
    let mm = genteMeshes.get(p);
    if (!mm) { if (dg >= 130) continue; mm = p.perro ? makePerro(p.ropa.jacket) : humano(p.ropa); scene.add(mm); genteMeshes.set(p, mm); }
    mm.userData.f = frameN;
    mm.visible = dg < 130 && !(p.estado === "subiendo" && vj && vj.fase === "llevar"); // enAuto
    if (mm.visible && dg > 12) { _esF.center.set(p.x, mm.position.y + 1, p.y); if (!_fr.intersectsSphere(_esF)) mm.visible = false; } // fuera de cámara no se dibuja
    if (mm.userData.detalle) mm.userData.detalle(dg);
    if (!mm.visible) continue;
    if (mm.userData.lejos) mm.userData.lejos(dg > 32);
    mm.position.set(p.x, H(p.x, p.y) + (p.alt || (dg < 60 ? altPie(p, p.x, p.y) : 0)), p.y);
    if (p.estado === "caido") {
      if (mm.userData.esQ && mm.userData.caido) { mm.rotation.set(0, -p.fall, 0); mm.userData.caido(true); }
      else { mm.rotation.set(0, -p.fall, -Math.PI / 2, "YXZ"); mm.position.y += 0.25; }
    } else {
      if (mm.userData.esQ && mm.userData.caido) mm.userData.caido(false);
      mm.rotation.set(0, -p.a, 0); mm.userData.walk(p.walk, p.estado === "charla" ? 0.12 : p.estado === "fijo" || p.estado === "malabar" || p.estado === "paro" || p.estado === "espera" || p.estado === "semaforo" || p.estado === "control" || p.estado === "saluda" || p.estado === "llama" || ((p.estado === "servicio" || p.estado === "reclama" || p.estado === "mira" || p.estado === "graba" || p.estado === "pelea") && !p.mov) ? 0 : p.estado === "pelea" ? 1.3 : p.estado === "huye" ? 1.6 : 1);
      mm.userData.reset(); if ((p.estado === "pelea" || p.rina) && p.golpeT > 0 && mm.userData.golpe) mm.userData.golpe(Math.sin((1 - p.golpeT / 0.35) * Math.PI)); else if (p.estado === "llama" || p.estado === "graba") mm.userData.saludo(0); else if (p.estado === "saluda" || (p.estado === "reclama" && p.gritando)) mm.userData.saludo(tSal * (p.estado === "reclama" ? 1.8 : 1));
      if (p.heridoN !== undefined && mm.userData._heridoN !== p.heridoN) { mm.userData._heridoN = p.heridoN; if (mm.userData.herido) mm.userData.herido(); }
      if (p.disparoN !== undefined && mm.userData._disparoN !== p.disparoN) { mm.userData._disparoN = p.disparoN; if (mm.userData.disparo) mm.userData.disparo(); }
      if (mm.userData.estado) mm.userData.estado(p.forcejeo ? "forcejeo" : p.apunta ? "apunta" : p.estado === "reclama" && p.gritando ? "saluda" : p.estado); }
  }
  for (const [p, mm] of genteMeshes) if (mm.userData.f !== frameN) { scene.remove(mm); liberar(mm); genteMeshes.delete(p); }
  { const CN = window.CONOS || [];
    if (!conosIM && CN.length) { const N = 96, mt = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: e || "#000", emissiveIntensity: e ? 0.25 : 0 });
      const g1 = new THREE.CylinderGeometry(0.025, 0.15, 0.68, 12).translate(0, 0.37, 0), g2 = new THREE.CylinderGeometry(0.075, 0.1, 0.11, 12).translate(0, 0.43, 0), g3 = new THREE.BoxGeometry(0.4, 0.035, 0.4).translate(0, 0.018, 0);
      conosIM = [new THREE.InstancedMesh(g1, mt("#ff5a10", "#ff4a00"), N), new THREE.InstancedMesh(g2, mt("#f4f4f4", "#ffffff"), N), new THREE.InstancedMesh(g3, mt("#c43c0a"), N)];
      for (const im of conosIM) { im.castShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); } }
    if (conosIM) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1); let n = 0;
      for (const k of CN) { if (n >= 96) break; if (Math.hypot(k.x - cpx, k.y - cpz) > 160) continue;
        e.set(k.caido ? Math.PI / 2 : 0, -(k.a || 0), 0, "YXZ"); q.setFromEuler(e); v.set(k.x, H(k.x, k.y) + (k.caido ? 0.15 : 0), k.y); M.compose(v, q, s1);
        for (const im of conosIM) im.setMatrixAt(n, M); n++; }
      for (const im of conosIM) { im.count = n; im.instanceMatrix.needsUpdate = true; } } }
  // marcador del viaje (A = recoger, B = destino)
  const ob = window.objetivoViaje && window.objetivoViaje();
  if (!marcador) {
    marcador = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#4ab0ff", transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(marcador);
  }
  marcador.visible = !!ob;
  if (ob) { marcador.position.set(ob.x, H(ob.x, ob.y) + 20, ob.y); marcador.material.color.set(ob.tipo === "A" ? "#4ab0ff" : "#ffd84a"); marcador.material.opacity = 0.2 + Math.sin(performance.now() / 300) * 0.08; }
  // sombra sigue al jugador
  const ff = player.car || player;
  updateAmbiente(dt);
  updateVidaAmbiental(dt);
  if (window.POSES3D) window.POSES3D(dt, pedMesh, genteMeshes, camera); // calle.js: bicis, poses callejeras, objetos y humo
  actualizarPersonas(dt, camera.position, camera);
  updateMarcadores(performance.now() / 1000);
  updateSkid();
  updateSangre();
  updateObjetos();
  updateArmas(performance.now() / 1000);
  if (window.CIUDAD_EXTRA_FRAME) { try { window.CIUDAD_EXTRA_FRAME(dt, camera); } catch (e) {} }

  // cámara
  const f = player.car || player;
  const yaw = player.car ? player.car.a : look.yaw;
  const fx = Math.cos(yaw), fz = Math.sin(yaw);
  // plano cercano según la cámara: más lejos = más precisión de profundidad (evita que el piso parpadee a distancia)
  { const nr = view === 1 ? (player.car ? 1.2 : 0.6) : player.car && A3.AUTOS[player.car.tipo] ? 0.12 : 0.3; if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); } }
  const camLibre = window.FOTO && FOTO.on ? FOTO.cam : window.DRON && DRON.on ? DRON.cam : null; // modo foto (I) o dron del modo X (J)
  if (camLibre) { const c = camLibre, cp = Math.cos(c.pitch); camera.position.set(c.x, c.y, c.z); camera.lookAt(c.x + Math.cos(c.yaw) * cp, c.y + Math.sin(c.pitch), c.z + Math.sin(c.yaw) * cp); if (camera.fov !== c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
  } else if (window.TALLER_CAM && player.car) { // taller: cámara que gira alrededor del auto
    const TC = window.TALLER_CAM, c = player.car, a = c.a + TC.ang, gh = H(c.x, c.y);
    camPos.set(c.x + Math.cos(a) * TC.dist, gh + TC.h, c.y + Math.sin(a) * TC.dist); camera.position.copy(camPos);
    camLook.set(c.x, gh + 0.8, c.y); camera.lookAt(camLook);
  } else if (view === 1) {
    const sp = player.car ? Math.hypot(player.car.vx, player.car.vy) : 0;
    const largoX = player.car ? Math.max(0, (player.car.L || 4.4) - 5.5) : 0; // buses y camiones: cámara más atrás y más alta
    const dist = player.car ? 9 + sp * 0.08 + largoX * 1.1 : 4.2, hgt = player.car ? 3.6 + largoX * 0.42 : 2.1;
    // si hay un edificio entre el jugador y la cámara, acercarla
    let dd = dist;
    for (let d = 1; d <= dist; d += 0.5) {
      const px = f.x - fx * d, pz = f.y - fz * d;
      if (insideBuilding(px, pz, H(px, pz) + hgt)) { dd = Math.max(1.5, d - 1); break; }
    }
    const tx = f.x - fx * dd, tz = f.y - fz * dd, gh = Math.max(H(f.x, f.y), H(tx, tz));
    const k = Math.min(1, dt * (player.car ? 7.5 : 10));
    camPos.x += (tx - camPos.x) * k; camPos.z += (tz - camPos.z) * k; camPos.y += (gh + hgt + look.pitch * -2 - camPos.y) * k;
    if (camPos.distanceTo(_p3.set(f.x, gh, f.y)) > 60) camPos.set(tx, gh + hgt, tz);
    camera.position.copy(camPos);
    camLook.set(f.x + fx * 4, H(f.x + fx * 4, f.y + fz * 4) + (player.car ? 1.3 : 1.5) + look.pitch * 3, f.y + fz * 4);
    camera.lookAt(camLook);
  } else {
    const eyeY = (player.car ? 1.25 : 1.65 + (player.jz || 0) + altPie(player, player.x, player.y)) + H(f.x, f.y);
    const ox = player.car ? fx * 0.1 + fz * 0.35 : 0, oz = player.car ? fz * 0.1 - fx * 0.35 : 0; // conductor a la izquierda
    camera.position.set(f.x + ox, eyeY, f.y + oz);
    const p = look.pitch, cp = Math.cos(p);
    camera.lookAt(f.x + ox + fx * cp * 10, eyeY + Math.sin(p) * 10, f.y + oz + fz * cp * 10);
    const mo = player.car && carMeshes.get(player.car), oj = mo && mo.userData.nuevo && A3.ojo(player.car);
    if (oj) { // desde el asiento del conductor: la cámara va pegada al auto (se inclina con él) y se ve el tablero, el volante y el capó
      mo.updateMatrixWorld(true); camera.position.set(oj[0], oj[1], oj[2]).applyMatrix4(mo.userData.chasis.matrixWorld);
      mo.userData.chasis.getWorldQuaternion(camera.quaternion); camera.quaternion.multiply(_qC.setFromEuler(_eC.set(0, -Math.PI / 2 - (look.lado || 0), 0))).multiply(_qC.setFromEuler(_eC.set(look.pitch * 0.8 - 0.05, 0, 0))); }
    camPos.copy(camera.position);
  }
  // carteles cercanos
  for (const s of labels) {
    const d = Math.hypot(s.position.x - f.x, s.position.z - f.y);
    s.visible = d < 350 && d > 8 && !(window.FOTO && FOTO.on); // en las fotos no salen los carteles
  }
  updateMar(dt);
  skyDome.position.copy(camera.position);
  actualizarVisibles(dt);
  if ((syncT -= dt) <= 0) { syncT = 0.5; sincronizarBorrados(); }
  if (post && CALIDAD > 0) { PASTO_U.uT.value += dt; if (window.CURADO) { post.grade.uniforms.uE.value = CURADO.fuerza(); post.grade.uniforms.uTE.value = CURADO.t; } post.composer.render(dt); } else { PASTO_U.uT.value += dt; conEbrio(() => renderer.render(scene, camera)); }
  { const w = window.wind; if (w) PASTO_U.uV.value += (Math.min(1.6, w.s / 14) - PASTO_U.uV.value) * Math.min(1, dt * 2); }
}

let visT = 0, visX = 1e9, visZ = 1e9, syncT = 0;
function actualizarVisibles(dt, forzar) {
  const cx = camera.position.x, cz = camera.position.z;
  visT -= dt; if (!forzar && visT > 0 && Math.abs(cx - visX) + Math.abs(cz - visZ) < 12) return;
  visT = 0.15; visX = cx; visZ = cz;
  const dEd = window.DIST_EDIF || 1150;
  for (let i = 0; i < bChunks.length; i++) { const me = bChunks[i], c = me.userData.c, dx = c[0] - cx, dz = c[1] - cz, r = me.userData.cerca || dEd, d2 = dx * dx + dz * dz, lj = me.userData.lejos || 0; me.visible = d2 < r * r && d2 >= lj * lj; } // lejos: nivel simple de los árboles
}
function show(on) {
  if (on && !built) build();
  visible = on;
  renderer.domElement.style.display = on ? "block" : "none";
  if (!on && document.pointerLockElement) document.exitPointerLock();
}

const _pv = new THREE.Vector3();
function proyectar(x, z, h) { // mundo -> pantalla (null si queda detrás de la cámara)
  if (!camera) return null;
  _pv.set(x, H(x, z) + h, z).project(camera);
  if (_pv.z > 1) return null;
  return [(_pv.x + 1) / 2 * innerWidth, (1 - _pv.y) / 2 * innerHeight];
}
const _rd = new THREE.Vector3();
function rayo() { camera.getWorldDirection(_rd); return { o: [camera.position.x, camera.position.y, camera.position.z], d: [_rd.x, _rd.y, _rd.z] }; }
window.VISTA3D = { show, render, proyectar, rayo, reconstruirBloque, sincronizarBorrados, info: () => (renderer ? renderer.info : null), _dbg: () => ({ renderer, scene, camera, sun, post }) };
