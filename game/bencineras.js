// Bencineras: las 13 estaciones reales de Punta Arenas (POI "bencina" de OpenStreetMap) con marcas parodia
// (Copec → Pecoc, Shell → Shelo, Aramco → Marcoa, Petrobras → Brasopetro, Autogasco → Gascomatic).
// Cada una: losa de hormigón, techo (marquesina) con la franja de colores de su marca, islas con surtidores,
// tienda de conveniencia (se puede entrar: interiores.js la trata como tienda) y tótem de precios junto a la calle.
// En auto, detenido junto a un surtidor: E = lavado y revisión (arregla algo del daño).
"use strict";
(() => {
  const MARCAS = {
    Copec: { n: "Pecoc", tienda: "Prontito", fascia: "#0d3f91", franja: "#e1251b", franja2: "#ffffff", techo: "#f4f4f2", pilar: "#0d3f91", logoFg: "#ffffff" },
    Shell: { n: "Shelo", tienda: "Upita!", fascia: "#ffd100", franja: "#dd1d21", franja2: "#dd1d21", techo: "#f4f4f2", pilar: "#dd1d21", logoFg: "#dd1d21" },
    Aramco: { n: "Marcoa", tienda: "Espacio M", fascia: "#ffffff", franja: "#0a6bb5", franja2: "#00a651", techo: "#f4f4f2", pilar: "#0a6bb5", logoFg: "#0a6bb5" },
    Petrobras: { n: "Brasopetro", tienda: "BR Mania", fascia: "#00843d", franja: "#ffcc00", franja2: "#ffffff", techo: "#f4f4f2", pilar: "#00843d", logoFg: "#ffcc00" },
    Autogasco: { n: "Gascomatic", tienda: "Gasco Café", fascia: "#004b93", franja: "#f39200", franja2: "#ffffff", techo: "#f4f4f2", pilar: "#004b93", logoFg: "#ffffff" },
  };
  const PARODIA = [[/Copec/g, "Pecoc"], [/Shell/g, "Shelo"], [/Aramco/g, "Marcoa"], [/Petrobras/g, "Brasopetro"], [/Autogasco/g, "Gascomatic"]];
  const estaciones = [];
  const tmp = [];
  for (const p of pois) {
    const real = p.n;
    for (const [re, s] of PARODIA) p.n = p.n.replace(re, s); // los carteles del mapa también muestran la parodia
    if (p.c !== "bencina") continue;
    const clave = Object.keys(MARCAS).find(k => real.includes(k)); if (!clave) continue;
    // calle más cercana (la de más jerarquía si empatan)
    gQuery(roadGrid, roadSt, p.x - 70, p.y - 70, p.x + 70, p.y + 70, tmp);
    let best = null;
    for (const j of tmp) { const r = roads[j]; if (!r.d) continue;
      for (let k = 1; k < r.p.length; k++) { const a = r.p[k - 1], b = r.p[k], q = nearestOnSeg(p.x, p.y, a[0], a[1], b[0], b[1]), d = Math.hypot(q[0] - p.x, q[1] - p.y) - r.w * 0.3;
        if (!best || d < best.d) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; best = { d, q, w: r.w, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; } } }
    if (!best) continue;
    let n = [-best.u[1], best.u[0]]; if ((p.x - best.q[0]) * n[0] + (p.y - best.q[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const off = best.w / 2 + 1.5; // borde de la calzada + vereda
    const o = [best.q[0] + n[0] * off, best.q[1] + n[1] * off];
    const P = (a, b) => [o[0] + best.u[0] * a + n[0] * b, o[1] + best.u[1] * a + n[1] * b]; // a = a lo largo de la calle, b = hacia adentro
    const e = { marca: MARCAS[clave], nombre: MARCAS[clave].n, p, o, u: best.u, n, P, ang: Math.atan2(best.u[1], best.u[0]) };
    estaciones.push(e);
    // despejar el terreno: edificios con el centro dentro de la estación (losa de 30 × 30 m)
    const losa = [P(-15, 0), P(15, 0), P(15, 30), P(-15, 30)];
    gQuery(bGrid, bSt, Math.min(...losa.map(q => q[0])), Math.min(...losa.map(q => q[1])), Math.max(...losa.map(q => q[0])), Math.max(...losa.map(q => q[1])), tmp);
    for (const i of tmp) { const b = blds[i]; if (b.p.length && pip(b.cx, b.cy, losa)) { b.p = []; b.h = 0; M.buildings[i].__borrado = true; } }
    // sólidos: tienda, pilares de la marquesina e islas
    const rect = (a0, b0, a1, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
    e.tienda = rect(-7, 21, 7, 29);
    agregarSolido(e.tienda, 3.8, { tipoFijo: "tienda", nombre: e.nombre + " · " + e.marca.tienda });
    for (const a of [-6.5, 6.5]) for (const b of [6.5, 15.5]) agregarSolido(rect(a - 0.25, b - 0.25, a + 0.25, b + 0.25), 0, { pilar: true });
    e.islas = [];
    for (const a of [-3.6, 3.6]) { agregarSolido(rect(a - 0.6, 8.6, a + 0.6, 13.4), 0, { pilar: true }); e.islas.push(P(a, 11)); }
    (window.MARCADORES = window.MARCADORES || []);
  }
  window.BENCINERAS = estaciones;

  // ---------------------------------------------------------------- 3D (vista3d llama a window.EXTRAS3D al construir)
  (window.EXTRAS3D = window.EXTRAS3D || []).push(({ THREE, scene, H, registrar, MATS_LAMP }) => {
    const canvas = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const hormigon = std({ color: "#b9b7b0", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const blanco = std({ color: "#f2f2ef", roughness: 0.5 }), gris = std({ color: "#5c6064", roughness: 0.5, metalness: 0.4 });
    const vidrio = new THREE.MeshPhysicalMaterial({ color: "#2a3e4c", roughness: 0.05, metalness: 0.3, clearcoat: 1, emissive: "#ffe9c4", emissiveIntensity: 0.0 });
    const luzTecho = std({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.6 }); MATS_LAMP && MATS_LAMP.push(luzTecho);
    for (const e of estaciones) {
      const M = e.marca, g = new THREE.Group(), [ox, oz] = e.o, y0 = H(...e.P(0, 12)) + 0.02;
      g.position.set(ox, y0, oz); g.rotation.y = -e.ang; // local: x = a lo largo de la calle, z = hacia adentro (b)
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
      const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
      // losa con juntas y flechas pintadas
      const losaT = canvas(512, 512, (c) => { c.fillStyle = "#bdbbb4"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 3000; i++) { c.fillStyle = Math.random() < 0.5 ? "#0000000c" : "#ffffff10"; c.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
        c.strokeStyle = "#8f8d87"; c.lineWidth = 2; for (let i = 0; i <= 512; i += 85) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.moveTo(0, i); c.lineTo(512, i); c.stroke(); }
        c.fillStyle = "#f0f0ea"; for (const x of [140, 370]) { c.fillRect(x - 6, 40, 12, 60); c.beginPath(); c.moveTo(x - 18, 100); c.lineTo(x + 18, 100); c.lineTo(x, 125); c.fill(); }
        c.fillStyle = "#3a3a38"; for (let i = 0; i < 8; i++) { c.globalAlpha = 0.08; c.beginPath(); c.ellipse(120 + Math.random() * 280, 200 + Math.random() * 120, 30, 14, Math.random(), 0, 7); c.fill(); } c.globalAlpha = 1; });
      const losa = add(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), std({ map: losaT, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 0, 0.03, 15); losa.castShadow = false;
      // marquesina: losa blanca, cenefa con los colores de la marca, luces abajo, 4 pilares
      const W = 16, D = 11, hT = 5.4, zc = 11;
      add(box(W, 0.35, D), blanco, 0, hT, zc);
      const cen = canvas(1024, 64, (c) => { c.fillStyle = M.fascia; c.fillRect(0, 0, 1024, 64); c.fillStyle = M.franja; c.fillRect(0, 40, 1024, 14); c.fillStyle = M.franja2; c.fillRect(0, 54, 1024, 4);
        c.fillStyle = M.logoFg; c.font = "bold 36px Arial Black, Arial"; c.textAlign = "center"; c.fillText(M.n.toUpperCase(), 512, 35); });
      const cenM = std({ map: cen, roughness: 0.4, emissive: "#ffffff", emissiveMap: cen, emissiveIntensity: 0.15 }); MATS_LAMP && MATS_LAMP.push(cenM);
      for (const [x, z, w, ry] of [[0, zc - D / 2 - 0.01, W, 0], [0, zc + D / 2 + 0.01, W, Math.PI], [-W / 2 - 0.01, zc, D, -Math.PI / 2], [W / 2 + 0.01, zc, D, Math.PI / 2]]) {
        const m = add(new THREE.PlaneGeometry(w, 0.95), cenM, x, hT - 0.05, z); m.rotation.y = ry; m.castShadow = false; }
      add(box(W, 0.95, 0.04), std({ color: M.fascia }), 0, hT - 0.05, zc - D / 2 + 0.02).castShadow = false;
      for (let x = -6; x <= 6; x += 4) for (const z of [zc - 2.5, zc + 2.5]) { const l = add(box(1.4, 0.05, 0.5), luzTecho, x, hT - 0.2, z); l.castShadow = false; }
      for (const a of [-6.5, 6.5]) for (const b of [6.5, 15.5]) { add(box(0.45, hT, 0.45), std({ color: M.pilar, roughness: 0.5 }), a, hT / 2, b); add(box(0.6, 1.0, 0.6), blanco, a, 0.5, b); }
      // islas y surtidores
      const surt = canvas(128, 256, (c) => { c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, 128, 256); c.fillStyle = M.fascia; c.fillRect(0, 0, 128, 46); c.fillStyle = M.logoFg; c.font = "bold 20px Arial"; c.textAlign = "center"; c.fillText(M.n, 64, 30);
        c.fillStyle = "#101418"; c.fillRect(16, 62, 96, 52); c.fillStyle = "#6aff8a"; c.font = "bold 16px Consolas, monospace"; c.fillText("$ 0.000", 64, 85); c.fillText("0,00 L", 64, 106);
        for (const [i, col, t] of [[0, "#2e7d32", "93"], [1, "#c62828", "97"], [2, "#212121", "DI"]]) { c.fillStyle = col; c.fillRect(14 + i * 36, 140, 30, 30); c.fillStyle = "#fff"; c.font = "bold 13px Arial"; c.fillText(t, 29 + i * 36, 160); }
        c.fillStyle = "#c9ccd0"; c.fillRect(10, 190, 108, 60); });
      const surtM = std({ map: surt, roughness: 0.5 });
      for (const a of [-3.6, 3.6]) { add(box(1.2, 0.22, 4.8), std({ color: "#d8d6ce" }), a, 0.11, zc); add(box(1.25, 0.06, 4.85), std({ color: M.franja }), a, 0.25, zc);
        for (const dz of [-1.2, 1.2]) { const s = add(box(0.75, 1.9, 0.55), surtM, a, 1.17, zc + dz); s.rotation.y = Math.PI / 2;
          for (const sd of [-1, 1]) { const mg = add(new THREE.TorusGeometry(0.18, 0.025, 6, 12, Math.PI * 1.4), std({ color: "#111" }), a + sd * 0.42, 1.0, zc + dz); mg.rotation.y = Math.PI / 2; } }
        add(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 10), std({ color: "#c8312b" }), a, 0.67, zc + 2.2); } // extintor
      // tienda de conveniencia: muros claros, vitrina iluminada, letrero de la marca
      const tw = 14, td = 8, th = 3.8, tz = 25;
      add(box(tw, th, td), std({ color: "#e9e8e4", roughness: 0.8 }), 0, th / 2, tz);
      add(box(tw + 0.3, 0.3, td + 0.3), std({ color: M.fascia }), 0, th + 0.15, tz);
      const vit = add(new THREE.PlaneGeometry(tw - 2, 2.6), vidrio, 0, 1.45, tz - td / 2 - 0.02); vit.rotation.y = Math.PI; vit.castShadow = false;
      const vitL = add(new THREE.PlaneGeometry(tw - 2, 2.6), std({ color: "#fff1d6", emissive: "#ffe2b0", emissiveIntensity: 0.35, transparent: true, opacity: 0.55 }), 0, 1.45, tz - td / 2 - 0.03); vitL.rotation.y = Math.PI; vitL.castShadow = false; MATS_LAMP && MATS_LAMP.push(vitL.material);
      const let1 = canvas(512, 96, (c) => { c.fillStyle = M.fascia; c.fillRect(0, 0, 512, 96); c.fillStyle = M.franja; c.fillRect(0, 78, 512, 18); c.fillStyle = M.logoFg; c.font = "bold 50px Arial Black, Arial"; c.textAlign = "center"; c.fillText(M.tienda, 256, 62); });
      const lm = std({ map: let1, emissive: "#ffffff", emissiveMap: let1, emissiveIntensity: 0.35 }); MATS_LAMP && MATS_LAMP.push(lm);
      const le = add(new THREE.PlaneGeometry(6, 1.1), lm, 0, th - 0.4, tz - td / 2 - 0.05); le.rotation.y = Math.PI; le.castShadow = false;
      add(box(1.6, 2.3, 0.1), std({ color: "#1c2228", roughness: 0.2 }), 3.5, 1.15, tz - td / 2 - 0.04);
      add(box(1.2, 0.9, 0.8), std({ color: "#3a7ac8" }), -5.6, 0.45, tz - td / 2 - 0.6); // conservadora de hielo
      // tótem de precios junto a la calle
      const tot = canvas(256, 640, (c) => { c.fillStyle = M.fascia; c.fillRect(0, 0, 256, 640); c.fillStyle = M.franja; c.fillRect(0, 150, 256, 16);
        c.fillStyle = M.logoFg; c.font = "bold 46px Arial Black, Arial"; c.textAlign = "center"; c.fillText(M.n.toUpperCase(), 128, 100);
        const precios = [["93", 1289 + (e.p.x | 0) % 40], ["97", 1352 + (e.p.y | 0) % 40], ["DIÉSEL", 1048 + ((e.p.x + e.p.y) | 0) % 30], ["KEROSENE", 1129]];
        precios.forEach(([n, v], i) => { const y = 200 + i * 105; c.fillStyle = "#101418"; c.fillRect(16, y, 224, 88); c.fillStyle = "#fff"; c.font = "bold 22px Arial"; c.textAlign = "left"; c.fillText(n, 28, y + 30);
          c.fillStyle = "#ff3b30"; c.font = "bold 44px Consolas, monospace"; c.textAlign = "right"; c.fillText("$" + v.toLocaleString("es-CL"), 228, y + 76); }); });
      const totM = std({ map: tot, emissive: "#ffffff", emissiveMap: tot, emissiveIntensity: 0.3 }); MATS_LAMP && MATS_LAMP.push(totM);
      const tx = -11.5, tzz = 1.5; add(box(2.4, 6.2, 0.6), std({ color: "#2b2e31" }), tx, 3.1, tzz);
      for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(2.1, 5.3), totM, tx, 3.3, tzz + s * 0.31); if (s < 0) p.rotation.y = Math.PI; p.castShadow = false; }
      g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); });
      registrar(g, ox, oz, 900);
    }
  });

  // ---------------------------------------------------------------- lavado y revisión (en auto junto a un surtidor)
  const $av = document.createElement("div");
  $av.style.cssText = "position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:5;display:none;background:#0d0f12dd;border-radius:6px;padding:6px 12px;font:bold 15px Arial;color:#fff;pointer-events:none";
  document.body.append($av);
  let junto = null;
  setInterval(() => {
    junto = null; const c = player.car;
    if (c && Math.hypot(c.vx, c.vy) < 1) for (const e of estaciones) for (const q of e.islas) if (Math.hypot(q[0] - c.x, q[1] - c.y) < 4.5) junto = e;
    $av.style.display = junto ? "block" : "none";
    if (junto) $av.innerHTML = `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 7px;margin-right:6px">E</span>${junto.nombre} · lavado y revisión $4.000`;
  }, 250);
  addEventListener("keydown", e => {
    if (e.code !== "KeyE" || e.repeat || !junto || !player.car || window.MENU_ABIERTO) return;
    e.stopImmediatePropagation();
    if (dinero < 4000) { sub("No te alcanza para el lavado.", 2); return; }
    dinero -= 4000; guardar(); if (window.SND) SND.caja();
    const c = player.car; c.hp = Math.min(100, c.hp + 30); c.sucio = 0;
    sub(`<b class="am">${junto.nombre}</b>: "Listo, quedó limpiecito y le revisamos el aceite."`, 3);
  }, true);
})();
