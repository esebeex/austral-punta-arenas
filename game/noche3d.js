// Interior 3D de los locales nocturnos (noche.js): muebles propios, pista LED, focos que barren al ritmo, bola de espejos,
// humo, pantalla con ecualizador, y el postproceso (bloom + efecto curado). Lo usa interiores3d.js cuando plan.club existe.
// Cantidad de luces reales fija y baja (2 focos + 3 puntos): el resto del color es emisivo o aditivo.
export function armar({ THREE, scene, plan, B, C, mat, own, cv, CAL }) {
  const L = plan.club, { LX, LZ, H } = plan, disco = L.tipo === "disco", pr = plan.pista, [a, b, d] = L.col, NO = window.NOCHE, I = window.INTERIOR;
  const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), lum = (c, k) => { const m = own(new THREE.MeshBasicMaterial({ color: col(c, k) })); m.userData.c = new THREE.Color(c); m.userData.k = k; return m; };
  const cromo = mat("#b9bec6", { metalness: 0.95, roughness: 0.2 }), negro = mat("#101014", { roughness: 0.45 }), cuero = mat(disco ? "#1c1626" : "#5a1f1c", { roughness: 0.45 }), madera = mat("#4a2c1a", { roughness: 0.4 });
  const nA = lum(a, 2.2), nB = lum(b, 2.2), nD = lum(d, 1.6), COPAS = [a, b, d, "#ffcf6a"].map(c => lum(c, 1.1)), pulsan = [[nA, 0], [nB, 0.5]];
  const copa = (g, x, y, z) => { C(g, 0.035, 0.026, 0.12, x, y + 0.06, z, COPAS[(x * 13 + z * 7 & 3)], 8); };
  const tira = (g, w, h, p, x, y, z, m) => { const q = B(g, w, h, p, x, y, z, m); q.userData.noSombra = true; return q; };

  const muebles = {
    barraClub: (g, m) => { const l = m.largo; B(g, l, 1.06, 0.6, 0, 0.53, 0, disco ? negro : madera); B(g, l + 0.1, 0.05, 0.8, 0, 1.09, 0.04, mat("#17171c", { roughness: 0.12, metalness: 0.3 })); tira(g, l, 0.03, 0.02, 0, 1.0, 0.36, nA); tira(g, l, 0.03, 0.02, 0, 0.08, 0.31, nB);
      for (let x = -l / 2 + 0.45; x < l / 2; x += 0.9) { C(g, 0.19, 0.17, 0.07, x, 0.8, 0.75, cuero, 14); C(g, 0.025, 0.025, 0.78, x, 0.39, 0.75, cromo, 6); C(g, 0.17, 0.2, 0.02, x, 0.01, 0.75, cromo, 14); if ((x * 10 | 0) % 2) copa(g, x + 0.2, 1.11, 0.15); }
      for (const x of [-l * 0.2, l * 0.25]) { B(g, 0.1, 0.36, 0.1, x, 1.29, -0.1, cromo); for (const s of [-1, 1]) B(g, 0.03, 0.14, 0.03, x + s * 0.1, 1.42, -0.02, cromo); } },
    repisaClub: (g, m) => { const l = m.largo; B(g, l, 2.3, 0.04, 0, 1.35, -0.16, mat("#1a1a22", { metalness: 0.9, roughness: 0.12 })); for (let i = 0; i < 3; i++) { const y = 1.15 + i * 0.45; B(g, l, 0.03, 0.26, 0, y, 0, mat("#24242c", { roughness: 0.3 })); tira(g, l, 0.015, 0.02, 0, y - 0.02, 0.13, i % 2 ? nB : nA);
        const n = Math.floor((l - 0.3) / 0.17), q = new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 7)), own(new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.15, emissive: "#ffffff", emissiveIntensity: 0.05 })), n), M4 = new THREE.Matrix4(), V = ["#2f6b2c", "#8a3a14", "#d8a63a", "#25427a", "#c9d6da", "#7a1a2a"];
        for (let k = 0; k < n; k++) { M4.makeScale(1, 0.85 + ((k * 7 + i * 3) % 5) * 0.08, 1); M4.setPosition(-l / 2 + 0.2 + k * 0.17, y + 0.15, 0); q.setMatrixAt(k, M4); q.setColorAt(k, col(V[(k * 5 + i * 2) % 6])); } g.add(q); } },
    cabina: (g, m) => { B(g, m.w, 1.05, 0.75, 0, 0.52, 0, negro); for (let i = 0; i < 4; i++) tira(g, m.w * (1 - i * 0.2), 0.04, 0.02, 0, 0.2 + i * 0.22, 0.39, i % 2 ? nB : nA); for (const s of [-1, 1]) { C(g, 0.17, 0.17, 0.05, s * 0.48, 1.08, 0, cromo, 22); C(g, 0.15, 0.15, 0.055, s * 0.48, 1.085, 0, negro, 22); B(g, 0.6, 1.5, 0.6, s * (m.w / 2 + 0.5), 0.75, -0.1, negro); for (const y of [0.45, 1.08]) { const c = C(g, 0.2, 0.2, 0.03, s * (m.w / 2 + 0.5), y, 0.21, mat("#2a2a30", { roughness: 0.8 }), 18); c.rotation.x = Math.PI / 2; } }
      B(g, 0.34, 0.06, 0.3, 0, 1.08, 0, mat("#2c2c33")); tira(g, 0.26, 0.01, 0.05, 0, 1.115, -0.05, nD); },
    escenario: (g, m) => { B(g, m.w, 0.45, m.d, 0, 0.225, 0, madera); tira(g, m.w, 0.04, 0.03, 0, 0.43, m.d / 2, nA); for (const s of [-1, 1]) { B(g, 0.55, 1.1, 0.5, s * (m.w / 2 - 0.35), 1.0, 0.55, negro); C(g, 0.02, 0.02, 1.35, s * 0.02, 1.1, 0.95, cromo, 6); }
      B(g, m.w, 2.6, 0.06, 0, 1.7, -m.d / 2 + 0.05, mat("#6a1220", { roughness: 0.95 })); // telón
      const r = mat("#b3202c", { roughness: 0.25, metalness: 0.3 }), bo = C(g, 0.3, 0.3, 0.4, 1.3, 0.78, 0.2, r, 20); bo.rotation.x = Math.PI / 2; for (const [x, y, z, q] of [[0.95, 1.05, 0.25, 0.15], [1.6, 1.05, 0.25, 0.17], [0.85, 0.95, -0.2, 0.17]]) C(g, q, q, 0.22, x, y, z, r, 16); for (const x of [0.7, 1.9]) { C(g, 0.22, 0.24, 0.01, x, 1.45, 0.2, mat("#c9a24a", { metalness: 0.9, roughness: 0.25 }), 18); C(g, 0.012, 0.012, 1, x, 0.95, 0.2, cromo, 5); } },
    mesaAlta: (g) => { C(g, 0.32, 0.32, 0.04, 0, 1.06, 0, disco ? negro : madera, 22); C(g, 0.03, 0.03, 1.04, 0, 0.52, 0, cromo, 8); C(g, 0.22, 0.24, 0.02, 0, 0.01, 0, cromo, 18); copa(g, -0.12, 1.08, 0.06); copa(g, 0.14, 1.08, -0.05); C(g, 0.03, 0.03, 0.05, 0, 1.1, 0.02, lum("#ffb347", 2.4), 8); },
    mesaBaja: (g, m) => { B(g, m.w, 0.05, m.d, 0, 0.42, 0, negro); B(g, m.w * 0.7, 0.4, m.d * 0.5, 0, 0.2, 0, negro); copa(g, -0.15, 0.45, 0); copa(g, 0.2, 0.45, 0.1); },
    sofaClub: (g, m) => { B(g, m.w, 0.42, m.d, 0, 0.21, 0, cuero); B(g, m.w, 0.6, 0.2, 0, 0.7, -m.d / 2 + 0.1, cuero); for (let x = -m.w / 2 + 0.25; x < m.w / 2; x += 0.4) B(g, 0.02, 0.56, 0.02, x, 0.7, -m.d / 2 + 0.21, negro); tira(g, m.w, 0.03, 0.02, 0, 0.05, m.d / 2, nB); },
  };

  // --- luces
  const amb = new THREE.HemisphereLight(col(b).lerp(col("#4a4a66"), 0.5), "#120c10", disco ? 0.5 : 0.85); scene.add(amb);
  const px = (pr[0] + pr[2]) / 2, pz = (pr[1] + pr[3]) / 2, puntos = [];
  for (const [c, x, y, z, k, r] of [[a, px, H - 0.8, pz, 26, 14], [disco ? b : "#ffb070", disco ? 9.5 : 7, 2.5, LZ - 2.7, disco ? 15 : 20, 10], [disco ? d : "#ff9a5a", 3, 2.6, LZ * 0.5, disco ? 9 : 14, 9]]) { const l = new THREE.PointLight(c, k, r, 1.5); l.position.set(x, y, z); l.userData.k = k; scene.add(l); puntos.push(l); }
  const focos = [0, 1].map(i => { const l = new THREE.SpotLight(i ? b : a, 90, 16, 0.32, 0.6, 1.3); l.position.set(i ? pr[2] : pr[0], H - 0.25, i ? pr[1] : pr[3]); scene.add(l, l.target); return l; });
  // haces visibles (conos aditivos)
  const hazT = cv(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#ffffff"); q.addColorStop(0.5, "#555555"); q.addColorStop(1, "#000000"); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const hG = own(new THREE.ConeGeometry(0.85, H, 20, 1, true).translate(0, -H / 2, 0)), haces = [];
  for (let i = 0; i < (disco ? 6 : 3); i++) { const m = own(new THREE.MeshBasicMaterial({ map: hazT, color: col([a, b, d][i % 3], 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), h = new THREE.Mesh(hG, m); h.userData.noSombra = true; const n = disco ? 6 : 3; h.position.set(pr[0] + (pr[2] - pr[0]) * ((i % 3) + 0.5) / 3, H - 0.15, n === 6 ? (i < 3 ? pr[1] + 0.5 : pr[3] - 0.5) : pz); scene.add(h); haces.push(h);
    const f = new THREE.Mesh(own(new THREE.CylinderGeometry(0.12, 0.16, 0.26, 12)), negro); f.position.copy(h.position); scene.add(f); }
  // truss sobre la pista
  for (const z of [pr[1], pr[3]]) for (const y of [0, 0.25]) { const t = new THREE.Mesh(own(new THREE.CylinderGeometry(0.025, 0.025, pr[2] - pr[0] + 1, 6).rotateZ(Math.PI / 2)), cromo); t.position.set(px, H - 0.12 - y, z); scene.add(t); }

  // --- pista: baldosas LED (discos) o madera con marco de luz (bares)
  let led = null; const nx = Math.round(pr[2] - pr[0]), nz = Math.round(pr[3] - pr[1]), sx = (pr[2] - pr[0]) / nx, sz = (pr[3] - pr[1]) / nz, _c = new THREE.Color(), PAL = [a, b, d].map(c => col(c));
  if (L.piso === "led") { led = new THREE.InstancedMesh(own(new THREE.BoxGeometry(sx - 0.04, 0.04, sz - 0.04)), own(new THREE.MeshBasicMaterial()), nx * nz); const M4 = new THREE.Matrix4(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { M4.makeTranslation(pr[0] + (i + 0.5) * sx, 0.012, pr[1] + (j + 0.5) * sz); led.setMatrixAt(i * nz + j, M4); led.setColorAt(i * nz + j, _c.set("#000")); } led.userData.noSombra = true; scene.add(led); }
  else { const g = new THREE.Group(); B(g, pr[2] - pr[0], 0.03, pr[3] - pr[1], px, 0.005, pz, mat("#8a5a30", { roughness: 0.22 })); for (const z of [pr[1], pr[3]]) tira(g, pr[2] - pr[0], 0.04, 0.05, px, 0.02, z, nA); for (const x of [pr[0], pr[2]]) tira(g, 0.05, 0.04, pr[3] - pr[1], x, 0.02, pz, nA); scene.add(g); }

  // --- bola de espejos + destellos que giran por muros y piso
  const bola = new THREE.Mesh(own(new THREE.IcosahedronGeometry(disco ? 0.42 : 0.28, 4)), own(new THREE.MeshStandardMaterial({ color: "#dfe4ea", metalness: 1, roughness: 0.12, flatShading: true }))); bola.position.set(px, H - 0.75, pz); scene.add(bola); { const g = new THREE.Group(); C(g, 0.01, 0.01, 0.5, px, H - 0.25, pz, cromo, 5); scene.add(g); }
  const nP = disco ? 130 : 80, pos = new Float32Array(nP * 3), cP = new Float32Array(nP * 3), pg = own(new THREE.BufferGeometry()); for (let i = 0; i < nP; i++) { const c = i % 3 ? col("#ffffff") : PAL[i % 2]; cP.set([c.r, c.g, c.b], i * 3); } pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(cP, 3));
  const redondo = cv(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(0.5, "#888"); r.addColorStop(1, "#000"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(pg, own(new THREE.PointsMaterial({ size: 0.2, map: redondo, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }))); pts.frustumCulled = false; scene.add(pts);

  // --- humo bajo, en capas
  const humoT = cv(128, 128, (g) => { for (let i = 0; i < 26; i++) { const x = 34 + Math.random() * 60, y = 34 + Math.random() * 60, r = 10 + Math.random() * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.09)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } });
  const humos = []; for (let i = 0; i < (CAL ? 9 : 4); i++) { const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: humoT, color: col([a, b, d][i % 3], 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }))); s.scale.set(6, 3, 1); s.userData.f = i * 1.7; scene.add(s); humos.push(s); }

  // --- pantalla con ecualizador detrás del DJ y letrero del local
  const pc = document.createElement("canvas"); pc.width = 256; pc.height = 96; const pg2 = pc.getContext("2d"), pT = own(new THREE.CanvasTexture(pc)); pT.colorSpace = THREE.SRGBColorSpace; let pant = null, pT0 = 0;
  if (!L.banda) { pant = new THREE.Mesh(own(new THREE.PlaneGeometry(disco ? 6 : 3.4, disco ? 2.2 : 1.25)), own(new THREE.MeshBasicMaterial({ map: pT, color: col("#ffffff", 1.5) }))); pant.position.set(LX - 0.04, disco ? 3.1 : 2.35, pz); pant.rotation.y = -Math.PI / 2; pant.userData.noSombra = true; scene.add(pant); }
  const barras = new Float32Array(24);
  function ecual(t, p, k) { pg2.fillStyle = "#07060d"; pg2.fillRect(0, 0, 256, 96); for (let i = 0; i < 24; i++) { const v = k ? 0.12 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * (2 + i % 5)) * (i < 7 ? p : 0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i)))) : 0.02; barras[i] += (v - barras[i]) * 0.5; const h = barras[i] * 78, q = pg2.createLinearGradient(0, 92 - h, 0, 92); q.addColorStop(0, b); q.addColorStop(1, a); pg2.fillStyle = q; pg2.fillRect(6 + i * 10.3, 92 - h, 8, h); } pg2.font = "900 26px Arial"; pg2.textAlign = "center"; pg2.globalAlpha = 0.5 + 0.5 * p; pg2.fillStyle = "#fff"; pg2.fillText(L.n.toUpperCase(), 128, 34); pg2.globalAlpha = 1; pT.needsUpdate = true; }
  const nt = own(new THREE.CanvasTexture(NO.neon(L))); nt.colorSpace = THREE.SRGBColorSpace; const nm = own(new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, color: col("#ffffff", 1.6) })), letr = new THREE.Mesh(own(new THREE.PlaneGeometry(disco ? 4.6 : 3, disco ? 2.3 : 1.5)), nm); letr.position.set(disco ? 8 : 5.4, disco ? 3.3 : 2.35, 0.06); letr.userData.noSombra = true; scene.add(letr);
  // líneas de neón en el perímetro del techo
  { const g = new THREE.Group(); for (const z of [0.08, LZ - 0.08]) tira(g, LX, 0.04, 0.04, LX / 2, H - 0.1, z, nA); for (const x of [0.08, LX - 0.08]) tira(g, 0.04, 0.04, LZ, x, H - 0.1, LZ / 2, nB); scene.add(g); }
  // altillo del segundo nivel (Club K): se ve, no se sube
  if (L.altillo) { const g = new THREE.Group(); B(g, 11, 0.16, 2, 14.5, 2.95, 1, negro); tira(g, 11, 0.05, 0.03, 14.5, 2.95, 2.02, nB); B(g, 11, 0.05, 0.05, 14.5, 3.95, 1.95, cromo); for (let x = 9.2; x <= 20; x += 0.9) B(g, 0.03, 0.95, 0.03, x, 3.48, 1.95, cromo); for (const x of [9.3, 19.7]) C(g, 0.08, 0.08, 2.9, x, 1.45, 1.9, cromo, 10); scene.add(g);
    for (let k = 0; k < 4; k++) plan.gente.push({ x: 10.5 + k * 2.5, z: 1.1, a: Math.PI / 2, rol: "altillo", estado: "idle", pose: "baila", alto: 3.03, fuera: true, ver: true, ropa: plan.gente[k % plan.gente.length].ropa }); }
  const casa = own(new THREE.MeshBasicMaterial()); let blancas = 0;

  function frame(dt, st, t) {
    const be = NO.pulso(), f = be % 1, p = NO.cierre ? 0 : Math.exp(-f * 4.5), n = Math.floor(be), vivo = NO.cierre ? 0 : 1; blancas += ((NO.cierre ? 1 : 0) - blancas) * Math.min(1, dt * 2);
    for (const [m, o] of pulsan) m.color.copy(m.userData.c).multiplyScalar(m.userData.k * (vivo ? 0.65 + 0.6 * Math.exp(-((be + o) % 1) * 4) : 0.3));
    puntos[0].color.copy(PAL[(n >> 2) % 3]); puntos[0].intensity = puntos[0].userData.k * (vivo ? 0.55 + 0.6 * p : 0); amb.intensity = (disco ? 0.5 : 0.85) + blancas * 2.2; if (blancas > 0.02) amb.color.lerp(casa.color.set("#fff4e2"), dt * 2);
    focos.forEach((l, i) => { l.intensity = vivo * 90 * (0.55 + 0.45 * p); l.color.copy(PAL[((n >> 2) + i) % 3]); l.target.position.set(px + Math.sin(be * 0.39 + i * 3) * (pr[2] - pr[0]) * 0.45, 0, pz + Math.cos(be * 0.31 + i * 2) * (pr[3] - pr[1]) * 0.45); });
    haces.forEach((h, i) => { h.visible = !!vivo; h.rotation.set(Math.sin(be * 0.39 + i * 1.3) * 0.55, 0, Math.cos(be * 0.27 + i * 2.1) * 0.5); h.material.color.copy(PAL[((n >> 2) + i) % 3]).multiplyScalar(0.12 + 0.2 * Math.exp(-((be + (i % 2) * 0.5) % 1) * 3)); });
    if (led) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const modo = (n >> 3) % 4, di = i - nx / 2 + 0.5, dj = j - nz / 2 + 0.5; let v, q; // cuatro dibujos que cambian cada 8 pulsos
        if (modo === 0) { v = (i + j + n) % 2 ? 1 : 0.08; q = n % 3; } else if (modo === 1) { const r = Math.hypot(di, dj); v = Math.max(0.06, 1 - Math.abs(r - f * 6) * 0.9); q = n % 3; } else if (modo === 2) { v = (i + n) % 4 === 0 ? 1 : 0.1; q = (i + n >> 2) % 3; } else { v = Math.abs(Math.sin(i * 12.9 + j * 78.2 + n * 3.7)) > 0.6 ? 1 : 0.07; q = (i * 3 + j * 5 + n) % 3; }
        led.setColorAt(i * nz + j, _c.copy(PAL[q]).multiplyScalar((vivo ? v * (0.35 + 0.75 * p) : 0.03) * 0.95)); } led.instanceColor.needsUpdate = true; }
    bola.rotation.y = t * 0.5;
    for (let i = 0; i < nP; i++) { const a1 = i * 2.39996 + t * 0.28, y = 1 - 1.7 * ((i + 0.5) / nP), r = Math.sqrt(1 - Math.min(1, y * y)), dx = Math.cos(a1) * r, dz = Math.sin(a1) * r, o = bola.position; // rayo desde la bola hasta el muro, piso o techo
      const k = Math.min(dx > 0 ? (LX - 0.06 - o.x) / dx : (0.06 - o.x) / (dx || -1e-6), dz > 0 ? (LZ - 0.06 - o.z) / dz : (0.06 - o.z) / (dz || -1e-6), y > 0 ? (H - 0.06 - o.y) / y : (0.06 - o.y) / (y || -1e-6)); pos[i * 3] = o.x + dx * k; pos[i * 3 + 1] = o.y + y * k; pos[i * 3 + 2] = o.z + dz * k; } pg.attributes.position.needsUpdate = true; pts.visible = !!vivo;
    humos.forEach((s, i) => { const q = t * 0.08 + s.userData.f; s.position.set(px + Math.sin(q) * (pr[2] - pr[0]) * 0.6, 0.7 + (i % 3) * 0.7, pz + Math.cos(q * 1.3) * (pr[3] - pr[1]) * 0.6); s.material.opacity = vivo * (0.35 + 0.25 * p); });
    if (pant && (pT0 -= dt) <= 0) { pT0 = 0.05; ecual(t, p, vivo); } nm.color.setScalar(vivo ? 1.3 + 0.5 * p : 0.3);
  }
  // instrumentos que sigue la mano del músico
  function instrumento(tipo) { const g = new THREE.Group(); if (tipo === "guitarra") { B(g, 0.36, 0.28, 0.07, 0, 0, 0, mat("#c2541a", { roughness: 0.2 })); B(g, 0.62, 0.05, 0.04, 0.46, 0.02, 0, mat("#3a2214")); B(g, 0.14, 0.09, 0.04, 0.82, 0.02, 0, negro); } else if (tipo === "micro") { C(g, 0.014, 0.014, 1.5, 0, 0.75, 0, cromo, 6); C(g, 0.04, 0.03, 0.1, 0, 1.54, 0, negro, 10); C(g, 0.16, 0.18, 0.02, 0, 0.01, 0, negro, 14); } return g; }
  return { muebles, frame, instrumento };
}

// Postproceso del local: bloom para los neones y el efecto curado. Devuelve null en gráficos bajos.
export async function crearPost({ THREE, renderer, scene, camera, CAL }) {
  if (!CAL) return null; const base = "three/addons/postprocessing/";
  const [{ EffectComposer }, { RenderPass }, { OutputPass }, { ShaderPass }, { UnrealBloomPass }] = await Promise.all(["EffectComposer", "RenderPass", "OutputPass", "ShaderPass", "UnrealBloomPass"].map(n => import(base + n + ".js")));
  const v = renderer.getSize(new THREE.Vector2()), comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(v.x, v.y, { type: THREE.HalfFloatType, samples: CAL >= 2 ? 4 : 2 })); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(v.x, v.y);
  comp.addPass(new RenderPass(scene, camera)); const bl = new UnrealBloomPass(new THREE.Vector2(v.x / 2, v.y / 2), 0.55, 0.6, 1.0); comp.addPass(bl);
  const eb = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uE: { value: 0 }, uT: { value: 0 } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uE, uT; varying vec2 vUv; ${window.CURADO.GLSL} void main(){ gl_FragColor = vec4(ebrio(tDiffuse, vUv, uE, uT), 1.0); }` }); comp.addPass(eb); comp.addPass(new OutputPass());
  return { render(dt) { const k = CURADO.fuerza(); eb.enabled = k > 0.004; eb.uniforms.uE.value = k; eb.uniforms.uT.value = CURADO.t; comp.render(dt); }, talla() { const s = renderer.getSize(v); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(s.x, s.y); }, dispose() { for (const p of comp.passes) p.dispose && p.dispose(); comp.dispose(); } };
}
