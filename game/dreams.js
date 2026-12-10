// Hotel y Casino Dreams (Costanera / O'Higgins 1235) por fuera, según las fotos de referencia:
// · torre del hotel: planta elíptica, muro cortina azul con losas blancas en cada piso y la aleta blanca vertical
// · zócalo (podio) vidriado azul de 3 pisos con franjas celestes, sobre la huella real de OpenStreetMap
// · volumen del casino: "templo" con 8 columnas, frontón beige con el logo dorado y vidrio azul detrás
// · marquesina del hotel ("HOTEL DREAMS DEL ESTRECHO") sobre la calle de servicio, barandas azules, jardineras y faroles
// · de noche: columnas bañadas de luz, franjas LED en el podio y la corona de la torre, letreros iluminados
// La entrada al casino (casino.js) queda al pie de la escalinata del templo.
"use strict";
(() => {
  const hotelP = pois.find(p => /Dreams/i.test(p.n) && p.c === "hotel") || { x: 159.5, y: 354 };
  // huella del complejo (el edificio OSM que contiene el hotel): queda como sólido, pero no se dibuja
  let iH = -1;
  for (let i = 0; i < M.buildings.length; i++) { const b = blds[i]; if (b && b.p.length > 20 && Math.abs(b.cx - hotelP.x) < 60 && Math.abs(b.cy - hotelP.y) < 60 && pip(hotelP.x, hotelP.y, b.p)) { iH = i; break; } }
  if (iH < 0) { console.warn("dreams: no encontré la huella del hotel"); return; }
  M.buildings[iH].__borrado = true; // vista3d no lo dibuja; blds[iH] sigue siendo sólido
  const huella = blds[iH].p.map(q => [q[0], q[1]]);

  // marco local: z = desde la Costanera hacia adentro, x = a lo largo de la calle
  const ref = [145, 350], tmp = [];
  gQuery(roadGrid, roadSt, ref[0] - 80, ref[1] - 80, ref[0] + 80, ref[1] + 80, tmp);
  let best = null;
  for (const j of tmp) { const r = roads[j]; if (!r.d || r.w < 10) continue;
    for (let k = 1; k < r.p.length; k++) { const a = r.p[k - 1], b = r.p[k], q = nearestOnSeg(ref[0], ref[1], a[0], a[1], b[0], b[1]), d = Math.hypot(q[0] - ref[0], q[1] - ref[1]);
      if (!best || d < best.d) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; best = { d, q, w: r.w, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; } } }
  if (!best) return;
  let n = [-best.u[1], best.u[0]]; if ((ref[0] - best.q[0]) * n[0] + (ref[1] - best.q[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const e1 = [n[1], -n[0]]; // eje x local
  const o = [best.q[0] + n[0] * (best.w / 2 + 4), best.q[1] + n[1] * (best.w / 2 + 4)];
  const W = (x, z) => [o[0] + e1[0] * x + n[0] * z, o[1] + e1[1] * x + n[1] * z];           // local → mundo
  const Lc = (wx, wz) => { const dx = wx - o[0], dz = wz - o[1]; return [dx * e1[0] + dz * e1[1], dx * n[0] + dz * n[1]]; }; // mundo → local
  const rect = (x0, z0, x1, z1) => [W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)];

  // sólidos: templo (escalinata incluida), columnas de la marquesina
  agregarSolido(rect(-17.5, 12.2, 17.5, 32), 20, { pilar: true });
  const CANOPY = { x0: 33, x1: 51, z0: 46, z1: 60 };
  for (const z of [47, 53, 59]) agregarSolido(rect(50.2, z - 0.3, 50.8, z + 0.3), 0, { pilar: true });

  // la puerta del casino: al pie de la escalinata
  const pe = W(0, 11.4);
  if (window.CASINO && CASINO.entrada) {
    Object.assign(CASINO.entrada, { x: pe[0], z: pe[1], a: Math.atan2(n[1], n[0]) });
    const mk = (window.MARCADORES || []).find(m => /CASINO/i.test(m.txt || "")); if (mk) { mk.x = pe[0]; mk.z = pe[1]; }
  }
  window.DREAMS = { o, n, e1, W, Lc, huella };

  // ---------------------------------------------------------------- 3D
  (window.EXTRAS3D = window.EXTRAS3D || []).push(({ THREE, scene, H, registrar, MATS_LAMP }) => {
    const cv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const rnd = (() => { let s = 1235; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const y0 = H(...W(0, 30)) - 0.05;
    const g = new THREE.Group(); g.position.set(o[0], y0, o[1]); g.rotation.y = Math.atan2(n[0], n[1]);
    const add = (geo, mat, x, y, z, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const lamp = (m) => { MATS_LAMP.push(m); return m; };

    // ----- materiales
    const beige = new THREE.MeshStandardMaterial({ color: "#d9d0bd", roughness: 0.82 });
    const beigeOsc = new THREE.MeshStandardMaterial({ color: "#c2b8a3", roughness: 0.85 });
    const blancoF = new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.45, metalness: 0.1 });
    const techo = new THREE.MeshStandardMaterial({ color: "#a7ae9e", roughness: 0.7, metalness: 0.2 });
    const zocalo = new THREE.MeshStandardMaterial({ color: "#3a3d40", roughness: 0.9 });
    const azulBar = new THREE.MeshStandardMaterial({ color: "#2b4fa8", roughness: 0.45, metalness: 0.5 });
    const marco = new THREE.MeshStandardMaterial({ color: "#20242a", roughness: 0.4, metalness: 0.7 });
    const hormigon = new THREE.MeshStandardMaterial({ color: "#a9a69f", roughness: 0.95 });
    // muro cortina: paños azules con reflejo, montantes oscuros, losa blanca por piso; de noche, piezas con luz cálida
    function muroCortina(cols, pisos, banda, tono) {
      const PW = 64, PH = 128, Wd = cols * PW, Hd = pisos * PH;
      const map = cv(Wd, Hd, (c) => { for (let f = 0; f < pisos; f++) for (let k = 0; k < cols; k++) { const x = k * PW, y = f * PH;
          const gr = c.createLinearGradient(0, y, 0, y + PH); const l = 0.85 + rnd() * 0.3;
          gr.addColorStop(0, `rgb(${tono[0] * l + 40 | 0},${tono[1] * l + 50 | 0},${tono[2] * l + 40 | 0})`); gr.addColorStop(1, `rgb(${tono[0] * l | 0},${tono[1] * l | 0},${tono[2] * l | 0})`);
          c.fillStyle = gr; c.fillRect(x, y, PW, PH);
          if (rnd() < 0.3) { c.fillStyle = "rgba(230,240,255,.18)"; c.fillRect(x + 4, y + PH * banda, PW - 8, PH * 0.25); } // reflejo de nube
          c.fillStyle = "#1a1e24"; c.fillRect(x, y, 3, PH); }
        if (banda > 0) { c.fillStyle = "#eef0f0"; for (let f = 0; f < pisos; f++) c.fillRect(0, f * PH, Wd, PH * banda); c.fillStyle = "#c9cccc"; for (let f = 0; f < pisos; f++) c.fillRect(0, f * PH + PH * banda - 3, Wd, 3); } });
      const emi = cv(Wd, Hd, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, Wd, Hd);
        for (let f = 0; f < pisos; f++) for (let k = 0; k < cols; k++) if (rnd() < 0.38) { c.fillStyle = rnd() < 0.8 ? "#ffcf8a" : "#cfe6ff"; c.fillRect(k * PW + 4, f * PH + PH * (banda + 0.05), PW - 8, PH * (0.9 - banda)); } });
      for (const t of [map, emi]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      return { map, emi };
    }
    const vidrio = (tex, rx, ry, ec = "#b89a70") => { const a = tex.map.clone(), b = tex.emi.clone(); for (const t of [a, b]) { t.repeat.set(rx, ry); t.needsUpdate = true; }
      return lamp(new THREE.MeshPhysicalMaterial({ map: a, emissiveMap: b, emissive: ec, emissiveIntensity: 0.3, roughness: 0.08, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 })); };
    const texTorre = muroCortina(8, 8, 0.13, [40, 92, 160]);
    const texPodio = muroCortina(8, 4, 0, [28, 78, 140]);

    // ----- podio: huella real hasta 10 m (recortada para no meterse en el templo)
    { const shape = new THREE.Shape(huella.map(([wx, wz]) => { const [x, z] = Lc(wx, wz); return new THREE.Vector2(x, -Math.max(z, 31)); }));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 10.5, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, -0.5, 0);
      const mt = vidrio(texPodio, 1 / 12.8, 1 / 13.2, "#5a4c3c"); // uv de los costados en metros
      add(geo, [new THREE.MeshStandardMaterial({ color: "#6d7175", roughness: 0.8 }), mt], 0, 0, 0);
      // franjas celestes (LED) en el borde superior y a media altura
      const led = lamp(new THREE.MeshStandardMaterial({ color: "#5fd3ff", emissive: "#3bc8ff", emissiveIntensity: 0.3, roughness: 0.3 }));
      const pts = huella.map(([wx, wz]) => { const [x, z] = Lc(wx, wz); return [x, Math.max(z, 31)]; });
      for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
        for (const y of [3.4, 9.9]) { const s = add(box(L + 0.1, y > 9 ? 0.25 : 0.12, 0.12), led, (ax + bx) / 2, y, (az + bz) / 2, false); s.rotation.y = -Math.atan2(bz - az, bx - ax); } }
    }

    // ----- torre del hotel (planta elíptica)
    const T = { x: -14, z: 52, rx: 22, rz: 10.5, y0: 10, h: 54 };
    { const geo = new THREE.CylinderGeometry(1, 1, T.h, 72, 1, true); geo.scale(T.rx, 1, T.rz);
      const mt = vidrio(texTorre, 8, T.h / (3.4 * 8)); add(geo, mt, T.x, T.y0 + T.h / 2, T.z);
      // tapa y corona
      const cap = new THREE.CircleGeometry(1, 72); cap.rotateX(-Math.PI / 2); cap.scale(T.rx, 1, T.rz); add(cap, techo, T.x, T.y0 + T.h, T.z);
      const corona = new THREE.CylinderGeometry(1, 1, 2.6, 72, 1, true); corona.scale(T.rx + 0.15, 1, T.rz + 0.15);
      add(corona, new THREE.MeshPhysicalMaterial({ color: "#6f93c4", roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), T.x, T.y0 + T.h + 1.3, T.z, false);
      add(box(12, 3.2, 6), new THREE.MeshStandardMaterial({ color: "#d9dcdc", roughness: 0.7 }), T.x + 4, T.y0 + T.h + 1.6, T.z); // sala de máquinas
      const ledC = new THREE.CylinderGeometry(1, 1, 0.3, 72, 1, true); ledC.scale(T.rx + 0.2, 1, T.rz + 0.2);
      add(ledC, lamp(new THREE.MeshStandardMaterial({ color: "#d9a8ff", emissive: "#b45cff", emissiveIntensity: 0.3 })), T.x, T.y0 + T.h + 2.55, T.z, false);
      // aleta blanca vertical (la "cinta" que recorre la fachada de abajo hacia arriba)
      const th0 = -2.35, th1 = -2.0, N = 14, fin = new THREE.Group();
      for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, a0 = th0 + (th1 - th0) * t0, a1 = th0 + (th1 - th0) * t1;
        const p0 = [Math.cos(a0) * (T.rx + 0.35), Math.sin(a0) * (T.rz + 0.35)], p1 = [Math.cos(a1) * (T.rx + 0.35), Math.sin(a1) * (T.rz + 0.35)];
        const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], T.h / N), s = new THREE.Mesh(box(0.9, L, 0.5), blancoF);
        s.position.set(T.x + (p0[0] + p1[0]) / 2, T.y0 + T.h * (t0 + t1) / 2, T.z + (p0[1] + p1[1]) / 2);
        s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p1[0] - p0[0], T.h / N, p1[1] - p0[1]).normalize()); s.castShadow = true; fin.add(s); }
      g.add(fin);
      // letrero de la torre hacia la Costanera
      const logoT = cv(1024, 256, (c) => logo(c, 1024, 256, false));
      const lm = lamp(new THREE.MeshStandardMaterial({ map: logoT, emissiveMap: logoT, emissive: "#ffffff", emissiveIntensity: 0.3, transparent: true, alphaTest: 0.1 }));
      const pl = add(new THREE.PlaneGeometry(16, 4), lm, T.x, T.y0 + T.h - 4.5, T.z - T.rz - 0.4, false); pl.rotation.y = Math.PI; }

    // ----- logo DREAMS: letras doradas, la "A" como arco y estrellas debajo
    function logo(c, w, h, fondo) {
      if (fondo) { c.fillStyle = fondo; c.fillRect(0, 0, w, h); }
      const gr = c.createLinearGradient(0, h * 0.2, 0, h * 0.8); gr.addColorStop(0, "#e8bf4a"); gr.addColorStop(0.5, "#a8761a"); gr.addColorStop(1, "#6e4c0e");
      c.fillStyle = gr; c.strokeStyle = gr; c.textBaseline = "middle"; c.font = `bold ${h * 0.42}px Georgia, 'Times New Roman', serif`;
      const izq = "DRE", der = "MS", wi = c.measureText(izq).width, wd = c.measureText(der).width, hueco = h * 0.42, tot = wi + hueco + wd, x0 = (w - tot) / 2, ym = h * 0.45;
      c.lineWidth = h * 0.02; c.strokeStyle = "#5a3e0c"; c.strokeText(izq, x0, ym); c.strokeText(der, x0 + wi + hueco, ym); c.strokeStyle = gr;
      c.fillText(izq, x0, ym); c.fillText(der, x0 + wi + hueco, ym);
      c.lineWidth = h * 0.045; c.lineCap = "round"; c.beginPath(); c.moveTo(x0 + wi + hueco * 0.08, ym + h * 0.3); c.quadraticCurveTo(x0 + wi + hueco * 0.45, ym - h * 0.55, x0 + wi + hueco * 1.05, ym - h * 0.08); c.stroke();
      c.font = `${h * 0.11}px Arial`; c.fillText("★ ★ ★ ★ ★", x0 + wi * 0.6, ym + h * 0.3);
      c.fillStyle = "rgba(200,150,46,.9)"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(x0 + wi * 0.05 + i * h * 0.04, ym + h * 0.33 - i * 0.6, h * 0.008, 0, 7); c.fill(); }
    }

    // ----- templo del casino
    { const W2 = 35, X0 = -W2 / 2, ZF = 14.2, ZB = 32, HP = 1.2, HC = 11, HE = 2.4, HF = 6;
      add(box(W2, HP, ZB - ZF + 0.6), beigeOsc, 0, HP / 2, (ZF + ZB) / 2 - 0.3);                       // plataforma
      for (let i = 0; i < 3; i++) add(box(27 - i * 0.6, 0.4, 0.65), hormigon, 0, 0.2 + i * 0.4, ZF - 0.33 - (2 - i) * 0.65); // escalinata
      add(box(W2 + 0.4, 0.5, 0.4), zocalo, 0, 0.25, ZF + 0.1, false);
      // columnas (fuste con éntasis, basa y capitel)
      const fuste = new THREE.CylinderGeometry(0.66, 0.76, HC - 1.1, 24), basa = box(1.75, 0.5, 1.75), cap1 = new THREE.CylinderGeometry(0.95, 0.68, 0.4, 24), cap2 = box(1.85, 0.25, 1.85);
      const colX = []; for (let i = 0; i < 8; i++) colX.push(-14.7 + i * 4.2);
      for (const x of colX) { add(basa, beige, x, HP + 0.25, ZF + 0.9); add(fuste, beige, x, HP + 0.5 + (HC - 1.1) / 2, ZF + 0.9); add(cap1, beige, x, HP + HC - 0.45, ZF + 0.9); add(cap2, beige, x, HP + HC - 0.12, ZF + 0.9); }
      // muro cortina detrás de las columnas, con puertas automáticas
      const mtF = vidrio(muroCortina(6, 3, 0, [22, 70, 140]), W2 / 9.6, 1, "#5a4c3c");
      const front = add(new THREE.PlaneGeometry(W2 - 2, HC), mtF, 0, HP + HC / 2, ZF + 3, false); front.rotation.y = Math.PI;
      mtF.map.repeat.set((W2 - 2) / 9.6, 1); mtF.emissiveMap.repeat.copy(mtF.map.repeat);
      for (const x of [-10.5, -2.1, 2.1, 10.5]) { add(box(3, 3.1, 0.15), marco, x, HP + 1.55, ZF + 2.95, false);
        add(box(2.7, 2.8, 0.05), new THREE.MeshPhysicalMaterial({ color: "#0d1a26", roughness: 0.05, metalness: 0.4, emissive: "#ffd9a0", emissiveIntensity: 0.25 }), x, HP + 1.45, ZF + 2.88, false);
        add(box(3.2, 0.12, 0.2), blancoF, x, HP + 3.15, ZF + 2.9, false); }
      for (const s of [-1, 1]) { const lado = add(new THREE.PlaneGeometry(ZB - ZF - 3, HC), mtF, s * (W2 / 2 - 1), HP + HC / 2, (ZF + 3 + ZB) / 2, false); lado.rotation.y = s * Math.PI / 2; }
      // cielo de la galería, entablamento, cornisa y frontón
      add(box(W2 - 1, 0.3, 3.2), beigeOsc, 0, HP + HC - 0.15, ZF + 1.4, false);
      const yE = HP + HC; add(box(W2 + 0.6, HE, ZB - ZF + 0.6), beige, 0, yE + HE / 2, (ZF + ZB) / 2);
      add(box(W2 + 1.2, 0.35, 0.8), blancoF, 0, yE + 0.35, ZF - 0.1, false); add(box(W2 + 1.6, 0.4, 1.1), beige, 0, yE + HE + 0.2, ZF - 0.2);
      const tri = new THREE.Shape([new THREE.Vector2(-W2 / 2 - 0.8, 0), new THREE.Vector2(W2 / 2 + 0.8, 0), new THREE.Vector2(0, HF)]);
      const prisma = new THREE.ExtrudeGeometry(tri, { depth: ZB - ZF + 0.8, bevelEnabled: false }); prisma.translate(0, 0, -(ZB - ZF + 0.8));
      add(prisma, [beige, techo], 0, yE + HE + 0.4, ZB + 0.4); // la tapa delantera del prisma mira a la calle
      { const L = Math.hypot(W2 / 2 + 1, HF), ang = Math.atan2(HF, W2 / 2 + 1); // cornisas inclinadas del frontón
        for (const sd of [-1, 1]) { const c = add(box(L, 0.45, 1.0), blancoF, sd * (W2 / 2 + 1) / 2, yE + HE + 0.4 + HF / 2, ZF - 0.5, false); c.rotation.z = -sd * ang; } }
      // logo en el frontón
      const lt = cv(1024, 256, (c) => logo(c, 1024, 256, false));
      const lgm = lamp(new THREE.MeshStandardMaterial({ map: lt, emissiveMap: lt, emissive: "#ffe2a0", emissiveIntensity: 0.3, transparent: true, alphaTest: 0.1, metalness: 0.6, roughness: 0.3 }));
      const lg = add(new THREE.PlaneGeometry(17, 4.25), lgm, 0, yE + HE + 0.4 + HF * 0.33, ZF - 0.42, false); lg.rotation.y = Math.PI;
      // baños de luz en las columnas (de noche)
      const grad = cv(32, 128, (c) => { const gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, "rgba(255,226,170,1)"); gr.addColorStop(0.6, "rgba(255,226,170,.35)"); gr.addColorStop(1, "rgba(255,226,170,0)");
        c.fillStyle = gr; c.fillRect(0, 0, 32, 128); const gx = c.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.5, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)");
        c.globalCompositeOperation = "destination-out"; c.fillStyle = gx; c.fillRect(0, 0, 32, 128); });
      const bano = lamp(new THREE.MeshStandardMaterial({ color: "#000", emissive: "#5a4628", emissiveMap: grad, emissiveIntensity: 0.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      for (const x of colX) { const p = add(new THREE.PlaneGeometry(1.9, HC - 0.5), bano, x, HP + (HC - 0.5) / 2, ZF + 0.9 - 0.8, false); p.rotation.y = Math.PI;
        add(box(0.35, 0.12, 0.25), lamp(new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#ffe6b0", emissiveIntensity: 0.3 })), x, HP + 0.06, ZF - 0.05, false); }
    }

    // ----- marquesina del hotel sobre la calle de servicio
    { const { x0, x1, z0, z1 } = CANOPY, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, yc = 5.6;
      add(box(x1 - x0, 0.7, z1 - z0), blancoF, cx, yc, cz);
      add(new THREE.PlaneGeometry(x1 - x0 - 1, z1 - z0 - 1).rotateX(Math.PI / 2), lamp(new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff1d6", emissiveIntensity: 0.3 })), cx, yc - 0.36, cz, false);
      for (const z of [47, 53, 59]) { add(new THREE.CylinderGeometry(0.3, 0.3, yc, 16), blancoF, 50.5, yc / 2, z); }
      const tx = cv(1024, 96, (c, w, h) => { c.fillStyle = "#f2f0ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a3550"; c.font = "bold 58px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HOTEL DREAMS DEL ESTRECHO", w / 2, h / 2 + 3); });
      const sm = lamp(new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: "#ffffff", emissiveIntensity: 0.3 }));
      const s = add(new THREE.PlaneGeometry(z1 - z0 - 0.5, 1.2), sm, x1 + 0.02, yc + 0.95, cz, false); s.rotation.y = Math.PI / 2;
      add(box(0.3, 1.3, z1 - z0), blancoF, x1 - 0.15, yc + 0.95, cz, false); }

    // ----- vereda del casino: barandas azules, jardineras, faroles y basureros
    { const poste = box(0.07, 1.0, 0.07), riel = (L) => box(L, 0.05, 0.05);
      for (const [a, b] of [[-24, -15], [15, 24]]) { const L = b - a, xm = (a + b) / 2;
        for (let x = a; x <= b + 0.01; x += 1.5) add(poste, azulBar, x, 0.5, 10.6, false);
        add(riel(L), azulBar, xm, 0.98, 10.6, false); add(riel(L), azulBar, xm, 0.55, 10.6, false); }
      const mata = new THREE.MeshStandardMaterial({ color: "#4e6a3a", roughness: 1 }), bola = new THREE.IcosahedronGeometry(0.45, 0);
      for (const s of [-1, 1]) { add(box(3.4, 0.6, 1.2), hormigon, s * 15.6, 0.3, 12.4); for (let i = 0; i < 4; i++) { const b = add(bola, mata, s * 15.6 + (i - 1.5) * 0.8, 0.85, 12.4, false); b.scale.set(1, 0.8 + rnd() * 0.4, 1); } }
      const farol = new THREE.Group(), cab = lamp(new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#ffe9c0", emissiveIntensity: 0.3 }));
      { const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4, 8), marco); f1.position.y = 2; const f2 = new THREE.Mesh(box(0.45, 0.25, 0.45), cab); f2.position.y = 4.05; farol.add(f1, f2); }
      for (const x of [-26, -20, 20, 26]) { const f = farol.clone(); f.position.set(x, 0, 11.3); g.add(f); }
      const bas = box(0.5, 0.9, 0.5); for (const x of [-18.5, 18.5]) add(bas, marco, x, 0.45, 11.2, false);
      // tótem del casino junto a la vereda
      const tt = cv(256, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a0f3a"); gr.addColorStop(1, "#0b0612"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.save(); c.translate(0, 40); logo(c, w, 128, false); c.restore(); c.fillStyle = "#e9d9ff"; c.font = "bold 34px Arial"; c.textAlign = "center"; c.fillText("CASINO", w / 2, 230); c.fillText("HOTEL", w / 2, 280);
        c.font = "22px Arial"; c.fillStyle = "#c9a0ff"; c.fillText("ABIERTO 24 HORAS", w / 2, 360); c.fillStyle = "#3bd6ff"; c.fillRect(30, 400, w - 60, 6); });
      const tm = lamp(new THREE.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: "#ffffff", emissiveIntensity: 0.3 }));
      const tot = add(box(1.4, 4.2, 0.5), [marco, marco, marco, marco, tm, tm], -30, 2.1, 10.8); tot.rotation.y = 0; }

    g.traverse(o2 => { if (o2.isMesh) o2.matrixAutoUpdate = true; });
    const [wx, wz] = W(0, 40);
    registrar(g, wx, wz, 5000);
    g.matrixAutoUpdate = false; g.updateMatrix(); g.updateMatrixWorld(true);
  });
})();
