// Calle: ambiente nocturno de Errázuriz, poses callejeras de la gente (sentados en la cuneta, apoyados en el muro,
// tirados en la vereda, caminando lento, con botella o cigarro y humo) y bicicletas (ciclistas NPC + bici manejable).
// Sin violencia gráfica: si chocas a un ciclista, cae la bici y la persona sale arrancando.
//  - ERRÁZURIZ (noche): letreros luminosos rojos/ámbar en las fachadas, luz cálida en los accesos, reflejos en vereda
//    y calzada (manchas aditivas) y 3 luces puntuales que siguen al jugador. De día se apagan solos (CLIMA.noche).
//  - GENTE: al aparecer (spawnPeaton) se decide pose y objeto según zona y hora; en Errázuriz de noche hay más.
//    p.pose = "vereda" | "apoyado" | "tirado" (p.estado = "sentado": vida.js los deja quietos). p.prop = "botella" | "cigarro".
//  - BICIS: window.BICI. F / △ para subir o bajar (botón de subir al auto). W/R2 pedalear, S/L2 frenar, A/D o stick
//    para doblar, Shift/R1 pedalear fuerte, B timbre. En ripio/tierra/pasto: más lenta y se bambolea.
//  vista3d.js llama a window.POSES3D(dt, pedMesh, genteMeshes, camera) antes de animar a las personas.
"use strict";
(() => {
  const noche = () => (window.CLIMA ? CLIMA.noche || 0 : 0), ahora = () => performance.now() / 1000;
  const P = l => l[Math.random() * l.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const zonaDe = (x, y) => (window.GENTE && GENTE.zona ? GENTE.zona(x, y) : "centro");
  const D = window.TRANSITO && TRANSITO.DIALOGOS;
  if (D) Object.assign(D, {
    tirado: ["Mmm… déjeme dormir, oiga.", "¿Qué hora es?… da lo mismo.", "Estoy descansando la vista nomás.", "No me pise, compadre.", "Ya me paro, ya me paro…", "¿Usted me conoce?"],
    vereda: ["Aquí, mirando pasar los autos.", "Frío el cemento, ¿ah?", "¿Tiene fuego?", "Esperando a un amigo que nunca llega.", "La Errázuriz de noche es otra cosa."],
    apoyado: ["¿Qué onda?", "Aquí, haciendo hora.", "Está buena la noche.", "Ojo, que andan los Carabineros dando vueltas.", "Nah, tranquilo nomás."],
    ciclista: ["¡Oiga, tranquilo con la bocina!", "¡Respete al ciclista, po!", "¡Voy por mi lado!", "¡Casi me bota!"],
    ciclistaTimbre: ["¡Permiso, permiso!", "¡Ojo, que voy pasando!", "¡Cuidado ahí!"],
    ciclistaCae: ["¡Ay! ¡Mire por dónde maneja!", "¡Me botó! ¡Mi bicicleta!"],
    biciRobada: ["¡Mi bici! ¡Devuélvamela!", "¡Oiga! ¡Esa bici es mía!"],
  });
  const decir = (o, ctx, quien, prio) => window.TRANSITO && TRANSITO.decir(o, ctx, quien, prio);
  const R3 = {};
  (window.EXTRAS3D = window.EXTRAS3D || []).push(({ THREE, scene, H, humano }) => {
    Object.assign(R3, { T: THREE, scene, H, humano }); R3.glow = texGlow(); armarErrazuriz(); armarHumo(); armarProps();
  });
  function texGlow() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new R3.T.CanvasTexture(c); t.colorSpace = R3.T.SRGBColorSpace; return t; }

  // ================= 1. ERRÁZURIZ DE NOCHE
  const ERR = window.CALLE_ERR = { pts: [], mats: [], luces: [] };
  function armarErrazuriz() {
    const T = R3.T, sel = roads.filter(r => /Errázuriz/.test(r.n || "") && r.p.length > 1 && r.w);
    const COLS = ["#ff2238", "#ff3d8b", "#ffa63a", "#ff5a1e", "#ff2238", "#ff7ab8"]; let k = 0;
    for (const r of sel) for (let i = 1; i < r.p.length; i++) { const [ax, ay] = r.p[i - 1], [bx, by] = r.p[i], L = Math.hypot(bx - ax, by - ay); if (L < 4) continue;
      const ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let t = 6 + (k % 5) * 2; t < L - 3; t += 9 + (k * 7) % 7) { k++; const s = (k * 5) % 3 ? 1 : -1, nx = -uy * s, ny = ux * s;
        let o = r.w / 2 + 3.2; while (o > r.w / 2 + 1.7 && collideWorld(ax + ux * t + nx * o, ay + uy * t + ny * o, 0.25)) o -= 0.35;
        ERR.pts.push({ x: ax + ux * t + nx * o, y: ay + uy * t + ny * o, a: Math.atan2(uy, ux), nx, ny, o, w: r.w, col: COLS[k % COLS.length], ex: ax + ux * t + nx * (r.w / 2 - 1.2), ey: ay + uy * t + ny * (r.w / 2 - 1.2) }); } }
    const N = ERR.pts.length; if (!N) return;
    const mBasic = (o) => new T.MeshBasicMaterial(Object.assign({ color: "#fff", toneMapped: false }, o));
    const mLet = mBasic({}), mPta = mBasic({}), mCh = mBasic({ map: R3.glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
    const im = (g, m, n) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; R3.scene.add(x); return x; };
    const iLet = im(new T.BoxGeometry(2.4, 0.6, 0.08), mLet, N), iPta = im(new T.PlaneGeometry(1.2, 2.1), mPta, N), iCh = im(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mCh, N * 2);
    const M4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), c = new T.Color(), cw = new T.Color("#ffc27a");
    ERR.pts.forEach((p, i) => { const h = R3.H(p.x, p.y), fa = Math.atan2(-p.ny, -p.nx); // mira hacia la calle
      e.set(0, -p.a, 0); q.setFromEuler(e); v.set(p.x - p.nx * 0.15, h + 3.1, p.y - p.ny * 0.15); M4.compose(v, q, sc.set(1, 1, 1)); iLet.setMatrixAt(i, M4); iLet.setColorAt(i, c.set(p.col));
      e.set(0, -fa + Math.PI / 2, 0); q.setFromEuler(e); v.set(p.x + p.nx * 0.25, h + 1.08, p.y + p.ny * 0.25); M4.compose(v, q, sc.set(1, 1, 1)); iPta.setMatrixAt(i, M4); iPta.setColorAt(i, c.set(p.col).lerp(cw, 0.6).multiplyScalar(0.55));
      e.set(0, -p.a, 0); q.setFromEuler(e); v.set(p.x - p.nx * 1.6, h + 0.035, p.y - p.ny * 1.6); M4.compose(v, q, sc.set(6.5, 1, 4.5)); iCh.setMatrixAt(i * 2, M4); iCh.setColorAt(i * 2, c.set(p.col).multiplyScalar(0.8));
      v.set(p.ex, R3.H(p.ex, p.ey) + 0.03, p.ey); M4.compose(v, q, sc.set(2.2, 1, 9)); iCh.setMatrixAt(i * 2 + 1, M4); iCh.setColorAt(i * 2 + 1, c.set(p.col).multiplyScalar(0.45)); }); // reflejo largo en la calzada
    ERR.mats = [mLet, mPta, mCh];
    for (let i = 0; i < 4; i++) { const l = new T.PointLight("#ff4a3a", 0, 26, 2); l.castShadow = false; R3.scene.add(l); ERR.luces.push(l); }
  }
  let errT = 0;
  function animarErrazuriz(dt) {
    if (!ERR.mats.length) return; const n = noche(), f = (player.car || player), lluvia = window.CLIMA && CLIMA.lluvia ? 1.4 : 1;
    const parp = 0.9 + 0.1 * Math.sin(performance.now() / 90) * Math.sin(performance.now() / 370);
    ERR.mats[0].color.setScalar(0.18 + n * 4 * parp); ERR.mats[1].color.setScalar(0.05 + n * 0.85);
    ERR.mats[2].opacity = Math.min(1, n * 0.9 * lluvia); ERR.mats[2].visible = n > 0.05;
    if ((errT -= dt) > 0) return; errT = 0.4;
    const cerca = ERR.pts.map(p => [p, Math.hypot(p.x - f.x, p.y - f.y)]).filter(q => q[1] < 80).sort((a, b) => a[1] - b[1]).slice(0, 4);
    ERR.luces.forEach((l, i) => { const q = cerca[i]; if (!q || n < 0.1) { l.intensity = 0; return; } const p = q[0];
      l.color.set(p.col); l.intensity = n * 70; l.position.set(p.x - p.nx * 1.2, R3.H(p.x, p.y) + 2.6, p.y - p.ny * 1.2); });
  }

  // ================= 2. GENTE CALLEJERA: poses, objetos en la mano y humo
  function decorar(p, forzar) {
    if (!p || p.perro || !p.ropa || p.r === undefined) return p;
    const z = zonaDe(p.x, p.y), n = noche() > 0.5, arq = p.ropa.arq || "tradicional";
    const callejero = z === "errazuriz" || (n && (z === "centro" || z === "barrio"));
    const pq = forzar ? 1 : z === "errazuriz" ? (n ? 0.38 : 0.14) : callejero ? 0.12 : 0.04;
    if (Math.random() < pq && p.r && p.r.p && p.r.p[p.i + 1]) {
      const pose = arq === "curaito" ? P(["tirado", "tirado", "vereda", "vereda", "apoyado"]) : arq === "flaite" ? P(["apoyado", "vereda"]) : arq === "turista" || arq === "cuico" ? "apoyado" : P(["vereda", "apoyado", "apoyado"]);
      const [ax, ay] = p.r.p[p.i], [bx, by] = p.r.p[p.i + 1], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L;
      const tx = uy * p.side, ty = -ux * p.side; // hacia la calzada
      const d = pose === "vereda" ? 1.05 : pose === "apoyado" ? -1.3 : 0.2, nx = p.x + tx * d, ny = p.y + ty * d;
      if (!collideWorld(nx, ny, 0.3)) { p.x = nx; p.y = ny; }
      p.pose = pose; p.estado = p.base = "sentado"; p.a = pose === "tirado" ? Math.atan2(uy, ux) + (Math.random() < 0.5 ? 0 : Math.PI) : Math.atan2(ty, tx);
    } else if (arq === "curaito" || (callejero && Math.random() < 0.2)) { p.spd *= arq === "curaito" ? 0.5 : 0.7; p.lento = true; if (arq === "curaito") p.tamb = p.tamb || 1; }
    const pp = arq === "curaito" ? 0.75 : arq === "flaite" ? (callejero ? 0.6 : 0.3) : callejero ? 0.25 : 0.07;
    if (Math.random() < pp) p.prop = arq === "curaito" ? (Math.random() < 0.8 ? "botella" : "cigarro") : arq === "flaite" ? (Math.random() < 0.7 ? "cigarro" : "botella") : Math.random() < 0.85 ? "cigarro" : "botella";
    p.accT = ahora() + 2 + Math.random() * 8; return p;
  }
  if (typeof spawnPeaton === "function") { const sp0 = spawnPeaton; spawnPeaton = window.spawnPeaton = function (...a) { return decorar(sp0.apply(this, a)); }; }
  // más vida de noche en Errázuriz: si hay poca gente quieta cerca, aparece alguien en la cuneta o en un muro
  setInterval(() => { if (player.car && Math.hypot(player.car.vx, player.car.vy) > 15) return;
    const f = player.car || player; if (noche() < 0.5 || zonaDe(f.x, f.y) !== "errazuriz" || (window.INTERIOR && INTERIOR.dentro)) return;
    const n = gente.filter(p => p.pose && Math.hypot(p.x - f.x, p.y - f.y) < 110).length;
    if (n < 9 && typeof spawnPeaton === "function") { const sp = spawnPeaton; const p = sp({ x: f.x, y: f.y }, 25, 100); if (p && !p.pose) decorar(p, true); }
  }, 1500);
  // tirados: reaccionan si pasas cerca (se sientan, te hablan y después se vuelven a acostar)
  setInterval(() => { const f = player.car || player, t = ahora(), v = player.car ? Math.hypot(player.car.vx, player.car.vy) : 0;
    for (const p of gente) { if (!p.pose || p.estado !== "sentado") continue;
      if (p.levT && t > p.levT) { p.pose = "tirado"; p.levT = 0; }
      const d = Math.hypot(p.x - f.x, p.y - f.y);
      if (p.pose === "tirado" && d < (player.car ? 6 : 3.2) && v < 12 && !(t < (p.reacT || 0))) { p.reacT = t + 25; p.pose = "vereda"; p.levT = t + 9; decir(p, "tirado", "Vecino"); }
      else if ((p.pose === "vereda" || p.pose === "apoyado") && d < 2.6 && !player.car && !(t < (p.reacT || 0)) && Math.random() < 0.08) { p.reacT = t + 30; decir(p, p.pose, "Vecino"); } }
  }, 250);
  // objetos: botella y cigarro (siguen el hueso de la mano) + humo
  const PR = { geo: null };
  function armarProps() { const T = R3.T;
    PR.botG = new T.CylinderGeometry(0.036, 0.04, 0.2, 8).translate(0, 0.1, 0); PR.cuelloG = new T.CylinderGeometry(0.012, 0.03, 0.09, 8).translate(0, 0.245, 0);
    PR.botM = new T.MeshStandardMaterial({ color: "#3d5a24", roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 });
    PR.cigG = new T.CylinderGeometry(0.006, 0.006, 0.085, 5).rotateZ(Math.PI / 2); PR.cigM = new T.MeshStandardMaterial({ color: "#f1ede4", roughness: 0.8 });
    PR.brasaG = new T.SphereGeometry(0.009, 6, 4).translate(0.044, 0, 0); PR.brasaM = new T.MeshBasicMaterial({ color: "#ff6a1a", toneMapped: false }); }
  function crearProp(tipo) { const T = R3.T, g = new T.Group();
    if (tipo === "botella") { g.add(new T.Mesh(PR.botG, PR.botM)); g.add(new T.Mesh(PR.cuelloG, PR.botM)); }
    else { g.add(new T.Mesh(PR.cigG, PR.cigM)); g.add(new T.Mesh(PR.brasaG, PR.brasaM)); }
    R3.scene.add(g); return g; }
  const HU = { lista: [], i: 0 };
  function armarHumo() { const T = R3.T; for (let i = 0; i < 56; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: R3.glow, color: "#cfcfcf", transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; R3.scene.add(s); HU.lista.push({ s, vida: 0, max: 1 }); } }
  function humo(x, y, z, tam = 1) { if (!HU.lista.length) return; const h = HU.lista[HU.i++ % HU.lista.length]; h.s.position.set(x, y, z); h.vida = h.max = 1.6 + tam * 1.2; h.tam = tam; h.vx = (Math.random() - 0.5) * 0.2; h.vz = (Math.random() - 0.5) * 0.2; h.s.visible = true; }
  function animarHumo(dt) { const w = typeof wind !== "undefined" ? wind : { a: 0, s: 0 }, wx = Math.cos(w.a) * Math.min(w.s, 60) * 0.012, wz = Math.sin(w.a) * Math.min(w.s, 60) * 0.012;
    for (const h of HU.lista) { if (h.vida <= 0) continue; h.vida -= dt; const k = 1 - h.vida / h.max; if (h.vida <= 0) { h.s.visible = false; continue; }
      h.s.position.x += (h.vx + wx * k) * dt; h.s.position.z += (h.vz + wz * k) * dt; h.s.position.y += (0.28 + 0.2 * h.tam) * dt;
      const sz = (0.07 + k * 0.45) * h.tam; h.s.scale.set(sz, sz, sz); h.s.material.opacity = (1 - k) * 0.35 * Math.min(1, k * 6); } }
  const _v = { x: 0, y: 0, z: 0 };
  function manoDe(mm) { const T = R3.T; if (mm.userData._mano === undefined) { mm.userData._mano = mm.userData.antebrazo || null; let cab = null; mm.traverse(o => { if (!cab && o.isBone && /^head$/i.test(o.name)) cab = o; }); mm.userData._cab = cab; }
    const v = (PR.v || (PR.v = new T.Vector3()));
    if (mm.userData._mano) { mm.userData._mano.getWorldPosition(v); return v; }
    const a = -mm.rotation.y; v.set(mm.position.x + Math.cos(a) * 0.15 - Math.sin(a) * 0.28, mm.position.y + 0.95, mm.position.z + Math.sin(a) * 0.15 + Math.cos(a) * 0.28); return v; }
  function cabezaDe(mm) { const T = R3.T, v = (PR.c || (PR.c = new T.Vector3()));
    if (mm.userData._cab) { mm.userData._cab.getWorldPosition(v); v.y += 0.08; } else v.set(mm.position.x, mm.position.y + 1.6, mm.position.z);
    const a = -mm.rotation.y; v.x += Math.cos(a) * 0.14; v.z += Math.sin(a) * 0.14; return v; }

  // ================= 3. BICICLETAS
  const BICI = window.BICI = { lista: [], yo: null };
  const COLB = ["#c0392b", "#1f5fa8", "#2c2c2c", "#e2b714", "#2e8b57", "#d35400", "#8e9aa6", "#f2f2f2"];
  const VMAX = { asfalto: 9, ripio: 6, tierra: 5.2, pasto: 3.8 }, ROCE = { asfalto: 0.12, ripio: 0.5, tierra: 0.7, pasto: 1.1 };
  function nueva(x, y, a, o = {}) { const b = Object.assign({ x, y, a, v: 0, lean: 0, steer: 0, rot: 0, crank: 0, wob: 0, susto: 0, col: P(COLB), npc: false, parked: true, caida: 0 }, o); BICI.lista.push(b); return b; }
  function segPos(b) { const r = b.r, [ax, ay] = r.p[b.i], [bx, by] = r.p[b.i + 1], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, dx = ux * b.dir, dy = uy * b.dir, off = r.w / 2 - 0.95;
    return [ax + ux * b.t - dy * off, ay + uy * b.t + dx * off, Math.atan2(dy, dx), L]; }
  const _tq = [];
  function siguienteTramo(b) { // al final del tramo: el siguiente punto de la calle o una calle que salga de esa esquina
    const r = b.r, last = r.p.length - 2;
    if (b.dir > 0 && b.i < last) { b.i++; b.t = 0; return; } if (b.dir < 0 && b.i > 0) { b.i--; b.t = Math.hypot(r.p[b.i + 1][0] - r.p[b.i][0], r.p[b.i + 1][1] - r.p[b.i][1]); return; }
    const [ex, ey] = b.dir > 0 ? r.p[r.p.length - 1] : r.p[0]; gQuery(roadGrid, roadSt, ex - 4, ey - 4, ex + 4, ey + 4, _tq); const op = [];
    for (const j of _tq) { const q = roads[j]; if (q === r || !q.d || !q.w || q.p.length < 2) continue;
      if (Math.hypot(q.p[0][0] - ex, q.p[0][1] - ey) < 3) op.push([q, 0, 1]); else if (Math.hypot(q.p[q.p.length - 1][0] - ex, q.p[q.p.length - 1][1] - ey) < 3) op.push([q, q.p.length - 2, -1]); }
    if (!op.length) { b.dir = -b.dir; return; }
    const [q, i, dir] = P(op); b.r = q; b.i = i; b.dir = dir; b.t = dir > 0 ? 0 : Math.hypot(q.p[i + 1][0] - q.p[i][0], q.p[i + 1][1] - q.p[i][1]); }
  function spawnCiclista(f) { const tmp = [];
    for (let k = 0; k < 12; k++) { const an = Math.random() * 6.283, d = 70 + Math.random() * 130, x = f.x + Math.cos(an) * d, y = f.y + Math.sin(an) * d;
      gQuery(roadGrid, roadSt, x - 25, y - 25, x + 25, y + 25, tmp); const c = tmp.map(j => roads[j]).filter(r => r.d && r.w >= 6 && r.w < 20 && r.p.length > 1); if (!c.length) continue;
      const r = P(c), i = Math.random() * (r.p.length - 1) | 0, L = Math.hypot(r.p[i + 1][0] - r.p[i][0], r.p[i + 1][1] - r.p[i][1]);
      const b = { r, i, t: Math.random() * L, dir: Math.random() < 0.5 ? 1 : -1 }; const [px, py, pa] = segPos(b); if (collideWorld(px, py, 0.4) || inSea(px, py)) continue;
      return nueva(px, py, pa, Object.assign(b, { npc: true, parked: false, vmax: 4.2 + Math.random() * 2.3, v: 3, ropa: typeof ropaNueva === "function" ? ropaNueva() : { jacket: "#355", pants: "#222", hair: "#222", skin: "#c99572" } })); }
    return null; }
  function spawnEstacionada(f) { const tmp = [];
    for (let k = 0; k < 10; k++) { const an = Math.random() * 6.283, d = 25 + Math.random() * 70, x = f.x + Math.cos(an) * d, y = f.y + Math.sin(an) * d;
      gQuery(roadGrid, roadSt, x - 20, y - 20, x + 20, y + 20, tmp); const c = tmp.map(j => roads[j]).filter(r => r.w && r.p.length > 1 && CAMINABLE.has(r.k)); if (!c.length) continue;
      const r = P(c), i = Math.random() * (r.p.length - 1) | 0, s = Math.random() < 0.5 ? 1 : -1, [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, t = Math.random() * L, o = r.w / 2 + 0.55;
      const px = ax + ux * t - uy * o * s, py = ay + uy * t + ux * o * s; if (collideWorld(px, py, 0.5) || inSea(px, py)) continue;
      return nueva(px, py, Math.atan2(uy, ux) + (Math.random() < 0.5 ? 0 : Math.PI), { lean: 0.12 * s }); }
    return null; }
  setInterval(() => { // población de bicis alrededor del jugador
    if (typeof roads === "undefined" || (window.INTERIOR && INTERIOR.dentro)) return; const f = player.car || player, n = noche() > 0.5;
    BICI.lista = BICI.lista.filter(b => b === BICI.yo || Math.hypot(b.x - f.x, b.y - f.y) < (b.npc ? 280 : 330));
    const npc = BICI.lista.filter(b => b.npc).length, est = BICI.lista.filter(b => !b.npc && b !== BICI.yo && Math.hypot(b.x - f.x, b.y - f.y) < 140).length;
    if (npc < (n ? 2 : 5)) spawnCiclista(f); if (est < 2 && !player.car) spawnEstacionada(f);
  }, 1000);
  function caer(b, porJugador) { if (!b.npc) return; b.npc = false; b.parked = true; b.caida = 1; b.v = 0;
    peds.push({ x: b.x + Math.sin(b.a) * 1.2, y: b.y - Math.cos(b.a) * 1.2, a: b.a, flee: 6, col: b.ropa ? b.ropa.jacket : "#355" });
    decir(b, "ciclistaCae", "Ciclista", true); if (porJugador) flash("¡CUIDADO! BOTASTE A UN CICLISTA", "#ff8a6a"); }
  function moverNPC(b, dt) {
    const [, , , L] = segPos(b), rip = b.r.ripio ? 1 : 0, dir = [Math.cos(b.a), Math.sin(b.a)]; let meta = rip ? Math.min(b.vmax, 3.6) : b.vmax;
    for (const c of cars) { if (c.dead) continue; const rx = c.x - b.x, ry = c.y - b.y; if (Math.abs(rx) > 14 || Math.abs(ry) > 14) continue;
      const al = rx * dir[0] + ry * dir[1], la = Math.abs(rx * dir[1] - ry * dir[0]); if (al > 0 && al < 9 && la < 2.3) meta = Math.min(meta, Math.max(0, (al - 3.5) * 1.1));
      if (c === player.car && Math.hypot(rx, ry) < 2.1 && Math.hypot(c.vx, c.vy) > 3) { caer(b, true); return; }
      if (c === player.car && Math.hypot(rx, ry) < 5 && Math.hypot(c.vx, c.vy) > 9 && !(ahora() < (b.reacT || 0))) { b.reacT = ahora() + 8; b.susto = 1.2; decir(b, "ciclista", "Ciclista"); } }
    if (!player.car) { const rx = player.x - b.x, ry = player.y - b.y, al = rx * dir[0] + ry * dir[1], la = Math.abs(rx * dir[1] - ry * dir[0]);
      if (al > 0 && al < 7 && la < 1.6) { meta = Math.min(meta, 1.2); if (!(ahora() < (b.timT || 0))) { b.timT = ahora() + 5; timbre(b.x, b.y); if (Math.random() < 0.5) decir(b, "ciclistaTimbre", "Ciclista"); } } }
    b.v += clamp(meta - b.v, -4 * dt, 1.4 * dt); b.t += b.v * dt * b.dir;
    if (b.t > L || b.t < 0) siguienteTramo(b);
    const [px, py, pa] = segPos(b), d = Math.hypot(px - b.x, py - b.y);
    if (d > 6) { b.x = px; b.y = py; b.a = pa; } else { b.x += (px - b.x) * Math.min(1, dt * 5); b.y += (py - b.y) * Math.min(1, dt * 5); }
    const da = angD(pa, b.a); b.a += da * Math.min(1, dt * 4); b.susto = Math.max(0, b.susto - dt);
    b.lean += (clamp(da * b.v * 0.25, -0.35, 0.35) + Math.sin(ahora() * 9) * 0.12 * b.susto + (rip ? Math.sin(ahora() * 5 + b.x) * 0.04 : 0) - b.lean) * Math.min(1, dt * 5);
    b.rot += b.v * dt / 0.34; if (meta > 0.5) b.crank += b.v * dt * 1.9;
  }
  if (window.SND && SND.bocina) { const bo = SND.bocina; SND.bocina = (c, pat) => { const r = bo(c, pat);
    if (c) for (const b of BICI.lista) if (b.npc && Math.hypot(b.x - c.x, b.y - c.y) < 18) { b.susto = 1.4; if (c === player.car && !(ahora() < (b.reacT || 0))) { b.reacT = ahora() + 8; decir(b, "ciclista", "Ciclista"); } }
    return r; }; }
  function timbre(x, y) { const A = window.SND && SND._ctx && SND._ctx(), M = A && SND._master(); if (!A || !M || A.state !== "running") return;
    const f = player.car || player, d = Math.hypot(x - f.x, y - f.y); if (d > 40) return; const vol = 0.13 * Math.pow(1 - d / 40, 1.5), t0 = A.currentTime;
    for (const [ini, fr] of [[0, 2380], [0.13, 2380]]) { const o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(); o.type = "sine"; o.frequency.value = fr; o2.type = "sine"; o2.frequency.value = fr * 2.76;
      g.gain.setValueAtTime(0.0001, t0 + ini); g.gain.exponentialRampToValueAtTime(vol, t0 + ini + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ini + 0.5);
      o.connect(g); o2.connect(g); g.connect(M); o.start(t0 + ini); o2.start(t0 + ini); o.stop(t0 + ini + 0.55); o2.stop(t0 + ini + 0.55); } }
  BICI.timbre = timbre;
  // --- jugador en bici
  function biciCerca(max) { let best = null, bd = max; for (const b of BICI.lista) { if (b === BICI.yo) continue; const d = Math.hypot(b.x - player.x, b.y - player.y); if (d < bd) { bd = d; best = b; } } return [best, bd]; }
  function autoMasCerca() { let m = 1e9; for (const c of cars) if (!c.dead) m = Math.min(m, Math.hypot(c.x - player.x, c.y - player.y)); return m; }
  const glifo = (p, k) => (window.GLIFO ? GLIFO(p, k) : `<b>${k}</b>`);
  function subir(b) {
    if (b.npc) { peds.push({ x: b.x + Math.sin(b.a) * 1.2, y: b.y - Math.cos(b.a) * 1.2, a: b.a, flee: 5, col: b.ropa ? b.ropa.jacket : "#355" }); decir(b, "biciRobada", "Ciclista", true); flash("¡BICI ROBADA!", "#ffd84a"); }
    b.npc = false; b.parked = false; b.caida = 0; b.mia = true; b.v = Math.min(b.v, 2); BICI.yo = b; player.x = b.x; player.y = b.y; player.jz = 0; look.yaw = player.a = b.a;
    sub(`En bicicleta: ${glifo("R2", "W")} pedalear · ${glifo("L2", "S")} frenar · ${glifo("r1", "Shift")} pedalear fuerte · ${glifo("L3", "B")} timbre · ${glifo("triangulo", "F")} bajarse`, 5); }
  function bajar(botado) { const b = BICI.yo; if (!b) return; BICI.yo = null; b.parked = true; b.steer = 0;
    if (botado || b.v > 6) { b.caida = 1; } else b.lean = 0.12; b.v = 0;
    player.x = b.x + Math.sin(b.a) * 0.9; player.y = b.y - Math.cos(b.a) * 0.9; const h = collideWorld(player.x, player.y, 0.45); if (h) { player.x += h[0]; player.y += h[1]; } player.a = look.yaw = b.a; }
  BICI.bajar = bajar;
  if (typeof toggleCar === "function") { const tc0 = toggleCar;
    toggleCar = window.toggleCar = function () {
      if (BICI.yo) return bajar();
      if (!player.car) { const [b, d] = biciCerca(2.6); if (b && d <= autoMasCerca()) return subir(b); }
      return tc0(); }; }
  function pedalear(b, dt) {
    const pd = typeof PADV === "function" ? PADV() : null;
    let acel = K("KeyW", "ArrowUp") ? 1 : 0, fre = K("KeyS", "ArrowDown") ? 1 : 0, giro = (K("KeyD", "ArrowRight") ? 1 : 0) - (K("KeyA", "ArrowLeft") ? 1 : 0);
    if (pd) { acel = Math.max(acel, pd.r2 || 0, -pd.ly > 0.3 ? -pd.ly : 0); fre = Math.max(fre, pd.l2 || 0, pd.ly > 0.5 ? pd.ly : 0); if (Math.abs(pd.lx) > 0.15) giro = pd.lx;
      look.yaw += pd.rx * 3.2 * dt; look.pitch = clamp(look.pitch - pd.ry * 2.2 * dt, -1.2, 1.2); }
    const sup = typeof superficieEn === "function" ? superficieEn(b.x, b.y) : "asfalto", fuerte = K("ShiftLeft", "ShiftRight") ? 1.25 : 1;
    const vmax = (VMAX[sup] || 8) * fuerte, roce = ROCE[sup] || 0.2;
    b.v += acel * 4.3 * fuerte * Math.max(0, 1 - b.v / vmax) * dt - fre * 6.5 * dt - (roce + b.v * b.v * 0.004) * dt;
    if (b.v > vmax) b.v -= (b.v - vmax) * dt * 1.5; b.v = Math.max(0, b.v);
    b.steer += (giro - b.steer) * Math.min(1, dt * 6);
    const malo = sup !== "asfalto" ? 1 : 0; b.wob = b.wob * 0.92 + (Math.random() - 0.5) * 0.9 * malo * Math.min(1, b.v / 4);
    const giroR = (b.steer * 2.3 / (1 + b.v * 0.11)) * Math.min(1, (b.v + 0.4) / 2) + b.wob * 0.5;
    b.a += giroR * dt;
    const ox = b.x, oy = b.y; b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
    if (typeof inSea === "function" && inSea(b.x, b.y)) { b.x = ox; b.y = oy; b.v = 0; }
    const h = collideWorld(b.x, b.y, 0.45); if (h) { b.x += h[0]; b.y += h[1]; if (b.v > 7.5) { flash("¡CUIDADO! TE CAÍSTE", "#ff8a6a"); bajar(true); return; } if (b.v > 3) b.v *= 0.4; }
    for (const c of cars) { if (c.dead) continue; const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy); if (d > 2.3 || !d) continue;
      const rel = Math.hypot((c.vx || 0) - Math.cos(b.a) * b.v, (c.vy || 0) - Math.sin(b.a) * b.v);
      if (rel > 6) { flash("¡CUIDADO! TE BOTARON DE LA BICI", "#ff8a6a"); bajar(true); return; }
      b.x = c.x + dx / d * 2.3; b.y = c.y + dy / d * 2.3; b.v *= 0.6; }
    b.lean += (clamp(b.steer * b.v * 0.075, -0.5, 0.5) + b.wob * 0.15 - b.lean) * Math.min(1, dt * 6);
    b.rot += b.v * dt / 0.34; if (acel > 0.1) b.crank += Math.max(b.v, 1.5) * dt * 1.9;
    player.x = b.x; player.y = b.y; player.a = b.a; player.jz = 0; player.vz = 0; player.walk += b.v * dt;
    if (b.v > 1.5 && !(pd && Math.abs(pd.rx) > 0.15)) look.yaw += angD(b.a, look.yaw) * Math.min(1, dt * 2.2); // la cámara se pone detrás
    if (window.SND && SND.paso && acel > 0.2 && sup !== "asfalto" && Math.random() < dt * b.v * 0.6) SND.paso(); // crujido del ripio
  }
  if (typeof updatePlayer === "function") { const up0 = updatePlayer;
    updatePlayer = window.updatePlayer = function (dt) { if (BICI.yo && player.car) BICI.yo = null; if (BICI.yo) return pedalear(BICI.yo, dt); return up0(dt); }; }
  addEventListener("keydown", e => { if (e.code === "KeyB" && BICI.yo && !e.repeat) timbre(player.x, player.y); });
  // aviso contextual: "△ Subir a la bicicleta"
  const $av = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:5;pointer-events:none;font:bold 14px Arial;color:#fff;background:#000a;padding:5px 12px;border-radius:14px;display:none";
  document.body.appendChild($av); let avTxt = "";
  setInterval(() => { let t = "";
    if (!player.car && !BICI.yo && !window.MENU_ABIERTO) { const [b, d] = biciCerca(2.6); if (b && d <= autoMasCerca()) t = `${glifo("triangulo", "F")} ${b.npc ? "Quitarle la bicicleta" : "Subir a la bicicleta"}`; }
    if (t !== avTxt) { avTxt = t; $av.innerHTML = t; $av.style.display = t ? "" : "none"; } }, 200);
  addEventListener("modoinput", () => { avTxt = ""; });

  // ================= MALLAS 3D (bicis, ciclistas, poses, objetos)
  const BM = new Map(), RIDERS = new Map(), PROPS = new Map(); let bGeo = null, frameN = 0;
  function geoBici() { const T = R3.T; if (bGeo) return bGeo;
    const tubo = (a, b, r) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); const g = new T.CylinderGeometry(r, r, L, 6); g.rotateZ(-Math.atan2(dx, dy)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); return g; };
    const R = [-0.52, 0.34], F = [0.52, 0.34], BB = [0, 0.3], S = [-0.12, 0.82], HD = [0.42, 0.86];
    bGeo = { cuadro: [tubo(R, BB, 0.018), tubo(R, S, 0.016), tubo(BB, S, 0.022), tubo(S, HD, 0.022), tubo(BB, HD, 0.025), tubo(HD, F, 0.02), tubo(S, [-0.14, 0.92], 0.014), tubo(HD, [0.4, 1.0], 0.02)],
      rueda: new T.TorusGeometry(0.32, 0.032, 6, 22), rayos: new T.CircleGeometry(0.3, 12), manubrio: new T.CylinderGeometry(0.016, 0.016, 0.56, 6).rotateX(Math.PI / 2).translate(0.4, 1.0, 0),
      asiento: new T.BoxGeometry(0.26, 0.05, 0.12).translate(-0.15, 0.94, 0), biela: new T.BoxGeometry(0.03, 0.34, 0.03), pedal: new T.BoxGeometry(0.09, 0.02, 0.07),
      luz: new T.BoxGeometry(0.04, 0.05, 0.07) };
    bGeo.mNeg = new T.MeshStandardMaterial({ color: "#151515", roughness: 0.75 }); bGeo.mRay = new T.MeshStandardMaterial({ color: "#aaa", metalness: 0.8, roughness: 0.3, transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false });
    bGeo.mLuzF = new T.MeshBasicMaterial({ color: "#fff6d8", toneMapped: false }); bGeo.mLuzT = new T.MeshBasicMaterial({ color: "#ff2020", toneMapped: false }); bGeo.mats = {};
    return bGeo; }
  function mallaBici(b) { const T = R3.T, G = geoBici(), g = new T.Group(), mc = G.mats[b.col] || (G.mats[b.col] = new T.MeshStandardMaterial({ color: b.col, metalness: 0.45, roughness: 0.4 }));
    for (const q of G.cuadro) { const m = new T.Mesh(q, mc); m.castShadow = true; g.add(m); }
    const ruedas = [-0.52, 0.52].map(x => { const w = new T.Group(); w.position.set(x, 0.34, 0); const t = new T.Mesh(G.rueda, G.mNeg); t.castShadow = true; w.add(t); w.add(new T.Mesh(G.rayos, G.mRay)); g.add(w); return w; });
    const m1 = new T.Mesh(G.manubrio, G.mNeg), m2 = new T.Mesh(G.asiento, G.mNeg); g.add(m1); g.add(m2);
    const crank = new T.Group(); crank.position.set(0, 0.3, 0); for (const s of [1, -1]) { const bi = new T.Mesh(G.biela, G.mNeg); bi.position.set(0, -0.17 * s, 0.09 * s); crank.add(bi); const pe = new T.Mesh(G.pedal, G.mNeg); pe.position.set(0, -0.34 * s, 0.13 * s); crank.add(pe); } g.add(crank);
    const lf = new T.Mesh(G.luz, G.mLuzF); lf.position.set(0.47, 0.95, 0); g.add(lf); const lt = new T.Mesh(G.luz, G.mLuzT); lt.position.set(-0.3, 0.86, 0); g.add(lt);
    g.userData = { ruedas, crank, luces: [lf, lt] }; R3.scene.add(g); return g; }
  function soltar(mm) { R3.scene.remove(mm); if (mm.userData.liberar) mm.userData.liberar(); }
  let avisoErr = false;
  window.POSES3D = function (dt, pedMesh, genteMeshes, camera) {
    if (!R3.T) return; frameN++; const cx = camera.position.x, cz = camera.position.z, n = noche();
    try { animarErrazuriz(dt); animarHumo(dt);
      for (const b of BICI.lista) if (b.npc) moverNPC(b, dt);
      // bicis
      for (const b of BICI.lista) { const d = Math.hypot(b.x - cx, b.y - cz); if (d > 150) continue;
        let m = BM.get(b); if (!m) { m = mallaBici(b); BM.set(b, m); } m.userData.f = frameN;
        const h = R3.H(b.x, b.y); m.position.set(b.x, h + (b.caida ? 0.06 : 0), b.y); m.rotation.set(b.caida ? 1.42 : b.lean, -b.a, 0, "YXZ");
        for (const w of m.userData.ruedas) w.rotation.z = -b.rot; m.userData.crank.rotation.z = -b.crank;
        const luz = n > 0.4 && (b.npc || b === BICI.yo); m.userData.luces[0].visible = m.userData.luces[1].visible = luz || d < 40;
        // ciclista NPC
        if (b.npc && d < 110 && R3.humano) { let r = RIDERS.get(b); if (!r) { r = R3.humano(b.ropa); R3.scene.add(r); RIDERS.set(b, r); } r.userData.f = frameN;
          posarJinete(r, b, h); if (r.userData.lejos) r.userData.lejos(d > 32); } }
      for (const [b, m] of BM) if (m.userData.f !== frameN) { R3.scene.remove(m); BM.delete(b); }
      for (const [b, r] of RIDERS) if (r.userData.f !== frameN || !b.npc) { soltar(r); RIDERS.delete(b); }
      // jugador en bici
      if (BICI.yo && pedMesh && pedMesh.visible) posarJinete(pedMesh, BICI.yo, R3.H(BICI.yo.x, BICI.yo.y));
      // gente: poses y objetos
      const t = ahora();
      for (const [p, mm] of genteMeshes) { if (!mm.visible) continue;
        if (p.pose && p.estado === "sentado") {
          if (p.pose === "vereda") { mm.position.y -= 0.33; }
          else if (p.pose === "apoyado") { mm.userData.reset && mm.userData.reset(); mm.userData.walk && mm.userData.walk(0, 0); mm.rotation.set(0, -p.a, 0.1); }
          else { mm.userData.reset && mm.userData.reset(); mm.userData.walk && mm.userData.walk(0, 0); mm.rotation.set(0, -p.a, -Math.PI / 2, "YXZ"); mm.position.y += 0.2; } }
        if (p.lento && p.estado === "camina" && p.ropa.arq === "curaito") mm.rotation.z = Math.sin(t * 2.3 + p.walk) * 0.08; // paso tambaleante
        const dd = Math.hypot(p.x - cx, p.y - cz);
        if (p.prop && dd < 45 && p.pose !== "tirado" && p.estado !== "caido" && p.estado !== "huye") {
          let pr = PROPS.get(p); if (!pr) { pr = crearProp(p.prop); PROPS.set(p, pr); } pr.userData.f = frameN;
          const v = manoDe(mm), a = -mm.rotation.y; pr.position.copy(v);
          let acc = 0; if (t > p.accT) { if (t > p.accT + 1.8) { p.accT = t + 7 + Math.random() * 8; } else acc = Math.sin((t - p.accT) / 1.8 * Math.PI); }
          if (acc && !p.accHecho && p.estado === "sentado") { p.accHecho = true; mm.userData.saludo && mm.userData.saludo(); }
          if (!acc) p.accHecho = false;
          if (p.prop === "botella") { pr.rotation.set(0, -a, acc * 2.0, "YXZ"); }
          else { pr.rotation.set(0, -a + 0.4, -0.3, "YXZ"); pr.children[1].material.color.setScalar(acc ? 1.8 : 1);
            if (Math.random() < dt * 2.2) humo(v.x + Math.cos(a) * 0.05, v.y + 0.04, v.z + Math.sin(a) * 0.05, 0.35);
            if (acc > 0.95 && !p.bocanada) { p.bocanada = true; const c = cabezaDe(mm); for (let i = 0; i < 4; i++) humo(c.x, c.y - 0.05, c.z, 1); } if (!acc) p.bocanada = false; } } }
      for (const [p, pr] of PROPS) if (pr.userData.f !== frameN) { R3.scene.remove(pr); PROPS.delete(p); }
    } catch (e) { if (!avisoErr) { avisoErr = true; console.warn("calle.js POSES3D", e); } }
  };
  function posarJinete(r, b, h) { const a = b.a; r.position.set(b.x - Math.cos(a) * 0.16, h + 0.42, b.y - Math.sin(a) * 0.16); r.rotation.set(b.lean, -a, -0.12, "YXZ");
    if (r.userData.estado) r.userData.estado("maneja"); else if (r.userData.walk) r.userData.walk(0, 0); }
})();
