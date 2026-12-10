// FÍSICA DE AUTOS: modelo de dos ejes con neumáticos, motor, caja automática y transferencia de peso.
//  FISICA.mover(c, ctl, dt) → integra velocidad, giro y rpm de un auto manejado. ctl = { acel, freno, volante (-1..1), mano, nitro, agarre, rodadura, teclado }
//  FISICA.contacto(a, b)    → choque entre dos autos como rectángulos reales { nx, ny, pen, px, py } (n apunta de b hacia a) o null
//  FISICA.golpe(c, px, py, nx, ny, v) → registra una abolladura (n = hacia dónde empuja el obstáculo); autos3d.js deforma la lata
// Unidades reales: kg, N·m, m/s, rad. Ejes del auto: u adelante, w a la derecha; el giro positivo es a la derecha (igual que c.a).
(() => {
  const G = 9.81;
  // m masa · T torque máximo · R rpm de corte · marchas (caja × diferencial) · tr tracción (d delantera, t trasera, 4) · mu agarre · bl distancia entre ejes · pd peso adelante · h centro de masa · rr radio de rueda · cx arrastre
  const CAJA = { corta: [14.2, 8.0, 5.3, 3.95, 3.15, 2.6], normal: [13.6, 7.6, 5.0, 3.7, 2.95, 2.4], fuerza: [15.5, 8.8, 5.7, 4.1, 3.2, 2.6], bus: [26, 15, 9.4, 6.4, 4.8, 3.7] };
  const F = {
    sedan: { m: 1260, T: 158, R: 6300, k: "normal", tr: "d", mu: 0.98, bl: 2.68, pd: 0.6, h: 0.54, rr: 0.325, cx: 0.68 },
    hatch: { m: 1120, T: 150, R: 6400, k: "corta", tr: "d", mu: 1.0, bl: 2.5, pd: 0.61, h: 0.53, rr: 0.315, cx: 0.68 },
    chico: { m: 930, T: 108, R: 6300, k: "corta", tr: "d", mu: 0.95, bl: 2.34, pd: 0.61, h: 0.55, rr: 0.29, cx: 0.7 },
    station: { m: 1340, T: 165, R: 6200, k: "normal", tr: "d", mu: 0.97, bl: 2.68, pd: 0.57, h: 0.55, rr: 0.325, cx: 0.7 },
    suv: { m: 1580, T: 210, R: 6000, k: "normal", tr: "4", mu: 0.95, bl: 2.68, pd: 0.57, h: 0.64, rr: 0.36, cx: 0.86 },
    coupe: { m: 1210, T: 205, R: 7000, k: "corta", tr: "t", mu: 1.04, bl: 2.58, pd: 0.54, h: 0.48, rr: 0.315, cx: 0.62 },
    kaze: { m: 1330, T: 355, R: 7600, k: "normal", tr: "t", mu: 1.12, bl: 2.6, pd: 0.54, h: 0.45, rr: 0.315, cx: 0.6 },
    potro: { m: 1720, T: 540, R: 6800, k: "normal", tr: "t", mu: 1.08, bl: 2.72, pd: 0.54, h: 0.49, rr: 0.35, cx: 0.72 },
    pickup: { m: 1760, T: 270, R: 4600, k: "fuerza", tr: "t", mu: 0.88, bl: 3.2, pd: 0.58, h: 0.7, rr: 0.385, cx: 1.1 },
    dcab: { m: 2020, T: 330, R: 4500, k: "fuerza", tr: "4", mu: 0.88, bl: 3.2, pd: 0.56, h: 0.72, rr: 0.385, cx: 1.12 },
    van: { m: 1520, T: 180, R: 5600, k: "normal", tr: "d", mu: 0.9, bl: 3.0, pd: 0.56, h: 0.74, rr: 0.335, cx: 1.1 },
    flatbed: { m: 1900, T: 270, R: 4400, k: "fuerza", tr: "t", mu: 0.84, bl: 2.7, pd: 0.5, h: 0.72, rr: 0.34, cx: 1.3 },
    sprinter: { m: 2750, T: 380, R: 4500, k: "fuerza", tr: "t", mu: 0.86, bl: 3.6, pd: 0.5, h: 0.95, rr: 0.36, cx: 1.7 },
    bus: { m: 11500, T: 1250, R: 2600, k: "bus", tr: "t", mu: 0.74, bl: 5.4, pd: 0.38, h: 1.15, rr: 0.48, cx: 4.2 },
    camion: { m: 14500, T: 1650, R: 2500, k: "bus", tr: "t", mu: 0.74, bl: 4.4, pd: 0.42, h: 1.3, rr: 0.52, cx: 5 } };
  F.porterDC = F.flatbed; F.coach = F.bus;
  // VIVO: cuánto más despierto que un auto real (1 = real). Se siente liviano en ciudad sin perder el peso en frenadas y derrapes.
  const VIVO = { motor: 1.42, agarre: 1.1, volante: 1.75 };
  const ficha = (c) => (c.camion ? F.camion : F[c.tipo]) || F.sedan;
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const torque = (x) => (x > 1 ? Math.max(0, 1 - (x - 1) * 12) : 0.62 + 0.38 * Math.sin(Math.min(1, x / 0.62) * Math.PI / 2) - Math.max(0, x - 0.72) * 0.75); // curva del motor según rpm/corte
  const pac = (al, B) => Math.sin(1.45 * Math.atan(B * al)); // curva del neumático: sube, llega al tope cerca de 8° y cae un poco al patinar

  function mover(c, o, dt) {
    const f = ficha(c), md = c.mod || {}, caja = CAJA[f.k], bl = f.bl, a = bl * (1 - f.pd), b = bl * f.pd, m = f.m * (1 + 0.05 * (md.blindaje || 0)), Iz = m * a * b * 0.92, mu = f.mu * VIVO.agarre * o.agarre * (md.paraD === 1 ? 1.02 : 1) * (md.aleron ? 1.03 : 1);
    const ca = Math.cos(c.a), sa = Math.sin(c.a); let u = c.vx * ca + c.vy * sa, w = -c.vx * sa + c.vy * ca, r = c.av || 0;
    // pedales y volante con recorrido (con teclado no son instantáneos)
    const rp = o.teclado ? 9 : 16; c.pAcel = (c.pAcel || 0) + lim(o.acel - (c.pAcel || 0), -8 * dt, rp * dt); c.pFreno = (c.pFreno || 0) + lim(o.freno - (c.pFreno || 0), -14 * dt, 9 * dt);
    const vel = Math.hypot(u, w), beta = vel > 2 ? Math.atan2(w, Math.abs(u)) : 0;
    const tope = Math.min(0.6, Math.atan((bl * mu * G * 0.95) / Math.max(4, u * u)) + 0.075), busca = o.volante * tope, rv = (o.volante ? 2.6 : 3.6) * VIVO.volante * (1 - 0.4 * Math.min(1, Math.abs(u) / 35)); // a más velocidad, menos recorrido útil
    c.dir = (c.dir || 0) + lim(busca - (c.dir || 0), -rv * dt, rv * dt) * (f.k === "bus" ? 0.55 : 1);
    let de = c.dir; if (u > 4 && Math.abs(beta) > 0.05) de = lim(de + beta * (o.volante && Math.sign(o.volante) !== Math.sign(beta) ? 0.15 : 0.6), -0.62, 0.62); // las ruedas tienden a seguir el movimiento: ayuda a contravolantear
    c.steerVis = lim(de / 0.45, -1, 1);
    // marcha atrás: con el freno, una vez detenido
    let gas = c.pAcel, fre = c.pFreno, rev = false;
    if (u < -0.4 && o.acel) { fre = Math.max(fre, o.acel); gas = 0; } else if (o.freno && u <= 0.6) { rev = true; gas = c.pFreno; fre = 0; }
    c.manoB = !!o.mano && vel > 1; c.frenando = (fre > 0.05 && Math.abs(u) > 0.3) || o.mano;
    // caja automática
    const salud = 0.45 + 0.55 * Math.max(0, c.hp) / 100, R = f.R; if (c.marchaN === undefined) c.marchaN = 1; c.camT = Math.max(0, (c.camT || 0) - dt);
    let g = rev ? caja[0] : caja[c.marchaN - 1], rpm = Math.abs(u) / f.rr * g * 9.549; const emb = Math.max(850, 900 + gas * (R * 0.3)); // embrague/convertidor al partir
    if (!rev && c.camT <= 0) { if (rpm > R * (0.5 + 0.42 * gas) && c.marchaN < caja.length && !c.patina) { c.marchaN++; c.camT = 0.1; } else if (c.marchaN > 1 && rpm < R * (0.24 + 0.24 * gas) && Math.abs(u) / f.rr * caja[c.marchaN - 2] * 9.549 < R * 0.86) { c.marchaN--; c.camT = 0.06; } }
    if (u < 2) c.marchaN = 1; c.reversa = rev; const rpmT = Math.max(emb * (Math.abs(u) < 4 ? 1 : 0.6), Math.min(R * 1.02, rpm)) + (c.patina ? R * 0.18 * gas : 0); c.rpm = (c.rpm || 900) + (Math.max(gas > 0.05 ? rpmT : Math.max(850, rpm), 850) - (c.rpm || 900)) * Math.min(1, dt * 9); c.rpmMax = R;
    const n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n, pend = c.slope || 0; let ax = c.axF || 0, ay = 0, patina = false, sT = 0;
    const peso = m * G;
    for (let i = 0; i < n; i++) {
      const tr = lim((m * ax * f.h) / bl, -peso * 0.3, peso * 0.3), Nd = peso * f.pd - tr, Nt = peso * (1 - f.pd) + tr; // al frenar carga adelante; al acelerar, atrás
      let Fm = 0; if (gas > 0.01 && (c.camT <= 0 || rev)) Fm = gas * f.T * VIVO.motor * torque(Math.max(rpm, emb) / R) * salud * (1 + 0.24 * (md.motor || 0)) * g * 0.88 / f.rr * (rev ? -0.8 : 1); else if (gas <= 0.01 && Math.abs(u) > 1.5) Fm = -Math.sign(u) * f.T * 0.11 * Math.min(1, rpm / (R * 0.5)) * g / f.rr; // freno motor
      if (rev && u < -9) Fm = 0;
      if (o.nitro) Fm += m * 5.5;
      let Xd = 0, Xt = 0; if (f.tr === "d") Xd = Fm; else if (f.tr === "t") Xt = Fm; else { Xd = Fm * 0.42; Xt = Fm * 0.58; }
      const Bf = fre * mu * peso * 0.93; Xd -= Math.sign(u) * Math.min(Bf * 0.66, mu * Nd * 0.95); Xt -= Math.sign(u) * Math.min(Bf * 0.34, mu * Nt * 0.88); // ABS
      let Ld = mu * Nd, Lt = mu * Nt * 1.07, bloq = 1; if (o.mano && vel > 0.5) { Xt = -Math.sign(u) * Lt * 0.62; bloq = 0.5; }
      else if (f.tr === "t" && o.teclado && Math.abs(de) > 0.04) Xt = lim(Xt, -Lt, Lt * Math.max(0.5, 0.95 - Math.abs(o.volante) * 0.4 - Math.abs(beta) * 0.6)); // con teclado el pie dosifica solo en las curvas
      if (Math.abs(Xd) > Ld * 0.98) { if (Math.abs(Fm) > 0 && gas > 0.1) patina = true; Xd = Math.sign(Xd) * Ld * 0.86; } if (Math.abs(Xt) > Lt * 0.98) { if (gas > 0.1) patina = true; Xt = Math.sign(Xt) * Lt * 0.86; }
      const au = Math.max(Math.abs(u), 1.2), ad = Math.atan2(w + a * r, au) - de * Math.sign(u || 1), at = Math.atan2(w - b * r, au), B = o.agarre < 0.75 ? 7 : 10.5;
      const Yd = -Ld * pac(ad, B) * Math.sqrt(Math.max(0.1, 1 - (Xd / Ld) ** 2)), Yt = -Lt * pac(at, B) * bloq * Math.sqrt(Math.max(0.1, 1 - (Xt / Lt) ** 2)); sT = Math.max(sT, Math.abs(at));
      const roce = 0.013 * peso * Math.min(1, Math.abs(u)) + 0.6 * f.cx * u * u + o.rodadura * m * (0.3 + Math.abs(u) / 30) * Math.min(1, Math.abs(u));
      const cd = Math.cos(de), sd = Math.sin(de), X = Xd * cd - Yd * sd + Xt - Math.sign(u) * roce - peso * lim(pend, -0.35, 0.35), Y = Yd * cd + Xd * sd + Yt;
      let du = X / m; const dw = Y / m, dr = (a * (Yd * cd + Xd * sd) - b * Yt) / Iz;
      const u0 = u; u += (du + w * r) * h; w += (dw - u * r) * h; r += dr * h; ax = du; ay = dw;
      if (!(gas > 0.02) && Math.sign(u) !== Math.sign(u0) && u0 !== 0) u = 0; // frenar no hace retroceder
      const q = 1 - lim((Math.abs(u) - 1.5) / 2.5, 0, 1); if (q > 0 && !o.mano) { const rc = u * Math.tan(de) / bl; r += (rc - r) * q * Math.min(1, h * 25); w += (rc * b - w) * q * Math.min(1, h * 25); } // muy lento: rueda sin deslizar (estacionarse)
      if (!o.mano && Math.abs(u) > 6 && !md.motor) { const rm = (mu * G * 1.02) / Math.abs(u), dep = f === F.kaze || f === F.potro || f === F.coupe; if (Math.abs(r) > rm) r += (Math.sign(r) * rm - r) * Math.min(1, h * (dep ? 2.5 : 9)); w *= Math.exp(-(dep ? 1 : 5) * h * lim((Math.abs(beta) - 0.09) * 6, 0, 1)); } // control de estabilidad (los deportivos y los con motor preparado derrapan más)
      r *= Math.exp(-0.5 * h);
    }
    if (!o.acel && !o.freno && Math.abs(u) < 0.6) { u *= Math.exp(-5 * dt); w *= Math.exp(-5 * dt); r *= Math.exp(-6 * dt); if (Math.abs(u) < 0.15) u = 0; } // detenido en caja P
    c.axF = ax; c.patina = patina && vel < 22; c.derrape = sT > 0.16 && vel > 4 ? Math.min(1, (sT - 0.16) * 4) : c.patina ? 0.4 : 0;
    c.av = lim(r, -4, 4); const a1 = c.a + c.av * dt, c1 = Math.cos(a1), s1 = Math.sin(a1); c.vx = c1 * u - s1 * w; c.vy = s1 * u + c1 * w; // con el rumbo nuevo: quien llama hace c.a += c.av * dt
     return { ax, ay, u, w };
  }

  // ---------------------------------------------------------------- choques
  const med = (c) => { const A = window.AUTOS3D && AUTOS3D.AUTOS[c.tipo]; return A ? [(A.xf - A.xb) / 2, A.W / 2, (A.xf + A.xb) / 2] : [(c.L || 4.4) / 2, (c.W || 1.9) / 2, 0]; };
  function contacto(a, b) {
    const [la, wa, oa] = med(a), [lb, wb, ob] = med(b), ca = Math.cos(a.a), sa = Math.sin(a.a), cb = Math.cos(b.a), sb = Math.sin(b.a), ax = a.x + ca * oa, ay = a.y + sa * oa, bx = b.x + cb * ob, by = b.y + sb * ob, dx = ax - bx, dy = ay - by;
    if (dx * dx + dy * dy > (la + lb + 1.5) ** 2) return null; const c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb); let pen = 1e9, nx = 0, ny = 0;
    for (const [ex, ey, R] of [[ca, sa, la + lb * c + wb * s], [-sa, ca, wa + lb * s + wb * c], [cb, sb, lb + la * c + wa * s], [-sb, cb, wb + la * s + wa * c]]) { const p = dx * ex + dy * ey, q = R - Math.abs(p); if (q <= 0) return null; if (q < pen) { pen = q; const k = p < 0 ? -1 : 1; nx = ex * k; ny = ey * k; } }
    // punto de contacto: promedio de las esquinas de uno que caen dentro del otro
    let px = 0, py = 0, n = 0; const esq = (X, Y, cc, ss, l, w, X2, Y2, c2, s2, l2, w2) => { for (const i of [-1, 0, 1]) for (const j of [-1, 1]) { const x = X + cc * l * i - ss * w * j, y = Y + ss * l * i + cc * w * j, qx = (x - X2) * c2 + (y - Y2) * s2, qy = -(x - X2) * s2 + (y - Y2) * c2; if (Math.abs(qx) < l2 + 0.06 && Math.abs(qy) < w2 + 0.06) { px += x; py += y; n++; } } };
    esq(ax, ay, ca, sa, la, wa, bx, by, cb, sb, lb, wb); esq(bx, by, cb, sb, lb, wb, ax, ay, ca, sa, la, wa); if (n) { px /= n; py /= n; } else { px = (ax + bx) / 2; py = (ay + by) / 2; } return { nx, ny, pen, px, py }; }
  function golpe(c, px, py, nx, ny, v) { // v = velocidad del impacto (m/s)
    if (v < 2.2) return; const [l, w, o] = med(c), ca = Math.cos(c.a), sa = Math.sin(c.a), dx = px - c.x, dy = py - c.y; let x = dx * ca + dy * sa, z = -dx * sa + dy * ca, ux = -(nx * ca + ny * sa), uz = -(-nx * sa + ny * ca); // u = hacia afuera del auto
    if (Math.abs(ux) > 0.6) x = o + Math.sign(ux) * l; else z = Math.sign(uz) * w; x = lim(x, o - l, o + l); z = lim(z, -w, w); const f = lim((v - 2) / 15, 0.06, 1) * (c.mod && c.mod.blindaje ? 1 - 0.2 * c.mod.blindaje : 1);
    const L = c.golpes || (c.golpes = []), j = L.find((g) => Math.hypot(g.x - x, g.z - z) < 0.35 && Math.abs(g.nx - ux) < 0.5); if (j && j.tot > 1.1) return; if (j) j.tot += f; if (L.length < 18) L.push({ x, y: 0.5 + Math.random() * 0.2, z, nx: ux, nz: uz, f, tot: f }); }
  const masa = (c) => ficha(c).m;
  // reparte el choque según masas, con giro por el brazo de palanca; devuelve la velocidad de impacto
  function rebote(a, b, K, rest = 0.12) {
    const ma = masa(a), mb = masa(b), rx = K.px - a.x, ry = K.py - a.y, qx = K.px - b.x, qy = K.py - b.y, Ia = ma * 1.9, Ib = mb * 1.9, wa = a.av || 0, wb = b.av || 0;
    const vx = a.vx - wa * ry - (b.vx - wb * qy), vy = a.vy + wa * rx - (b.vy + wb * qx), vn = vx * K.nx + vy * K.ny; if (vn >= 0) return 0;
    const ra = rx * K.ny - ry * K.nx, rb = qx * K.ny - qy * K.nx, j = (-(1 + rest) * vn) / (1 / ma + 1 / mb + (ra * ra) / Ia + (rb * rb) / Ib); let tx = -K.ny, ty = K.nx; const vt = vx * tx + vy * ty, jt = -Math.sign(vt) * Math.min(Math.abs(vt) * 0.4 / (1 / ma + 1 / mb), j * 0.35), Jx = K.nx * j + tx * jt, Jy = K.ny * j + ty * jt;
    a.vx += Jx / ma; a.vy += Jy / ma; a.av = lim(wa + (rx * Jy - ry * Jx) / Ia, -3.5, 3.5); b.vx -= Jx / mb; b.vy -= Jy / mb; b.av = lim(wb - (qx * Jy - qy * Jx) / Ib, -3.5, 3.5); return -vn; }
  window.FISICA = { mover, contacto, golpe, rebote, masa, ficha, medidas: med };
})();
