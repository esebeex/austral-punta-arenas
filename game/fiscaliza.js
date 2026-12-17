// Fiscalizaciones, Carabineros que primero advierten, Seguridad Ciudadana y reacciones al exceso de velocidad.
// (Sin violencia gráfica: los NPC caen o arrancan.)
//  1. Exceso de velocidad cerca de gente/tráfico: "¡Vai rajao!", bocinazo o cambio de luces; los flaites: "¡Ohh, medio corte!".
//  2. Carabineros: la primera vez que te ven en falta te llaman la atención por altoparlante; si la misma patrulla te
//     vuelve a pillar, te sigue. Si más de 3 Carabineros distintos te ven en ~28 s, se activa o sube la búsqueda.
//  3. Controles: puntos fijos en Costanera, Bulnes, España, Frei, Colón y Allende + controles al azar en tu camino.
//     Conos, patrulla con balizas, fiscalizadores con chaleco y a veces ambulancia o camioneta de Seguridad Ciudadana.
//     Detente 3 s junto a los conos = aprobado. Pasar de largo o arrancar = búsqueda.
//  4. Seguridad Ciudadana (camionetas blancas con baliza ámbar e inspectores con chaleco): te llaman la atención y
//     avisan a Carabineros mucho más rápido que un transeúnte.
"use strict";
(() => {
  const CFG = { ventanaAvist: 28, maxAvist: 3, tAprobar: 4.5, velExceso: 19.5, velGrave: 27 };
  const D = window.TRANSITO && TRANSITO.DIALOGOS;
  if (D) Object.assign(D, {
    rajao: ["¡Vai rajao!", "¡Oye, vai rajao, weón!", "¡Más despacio po!", "¡Te creí de carrera!", "¡Bájale, que hay niños!", "¡Ya po, tranquilo!", "¡Se te va a acabar la calle!", "¡Pa' dónde vai tan apurao!"],
    corte: ["¡Ohh, medio corte!", "¡Uuh, medio corte el loco!", "¡Ohh, pasó volando!", "¡Esa es la actitud!", "¡Corte, hermano!", "¡Ohh, quién te conoce!"],
    carabAviso: ["¡Conductor, baje la velocidad!", "¡Conductor, reduzca la velocidad, por favor!", "¡Atención conductor! ¡Modere la marcha!", "¡Oiga! ¡Respete los límites!"],
    carabSigue: ["¡Ya se le advirtió! ¡Oríllese!", "¡Deténgase al costado!", "¡Le dijimos que bajara la velocidad! ¡Al costado!"],
    segAviso: ["¡Conductor, modere la velocidad!", "Seguridad Ciudadana: ¡más despacio, por favor!", "¡Atención! ¡Conducción imprudente!", "¡Oiga! ¡Hay peatones!"],
    control: ["Buenas tardes. Licencia y padrón, por favor.", "Control vehicular. Detenga el motor.", "Documentos del vehículo, por favor.", "Control preventivo. Un momento."],
    aprobado: ["Todo en regla. Buen viaje.", "Puede continuar. Maneje con cuidado.", "Gracias, conductor. Siga no más.", "Documentos al día. Buen viaje."],
  });
  const decir = (c, ctx, quien, prio) => window.TRANSITO ? TRANSITO.decir(c, ctx, quien, prio) : false;
  const bocina = (c, pat) => window.SND && SND.bocina && SND.bocina(c, pat);
  const vel = () => { const c = player.car; return c ? Math.hypot(c.vx, c.vy) : 0; };
  const ahora = () => performance.now() / 1000;

  // --- ropa de los fiscalizadores (chaleco: personajes.js y vista3d.js)
  const ROPA_CARAB = () => ({ jacket: "#3a4630", pants: "#b59a6a", hair: "#2a1d14", skin: ["#d6a07c", "#c99572", "#b07a58"][Math.random() * 3 | 0], jockey: "#2e3b24", chaleco: "#d6f03a", zapas: "#1b1b1b", alto: 1, ancho: 1.05 });
  const ROPA_SEG = () => ({ jacket: "#1d2330", pants: "#2a2f3a", hair: "#2a1d14", skin: ["#e2b896", "#d6a07c", "#c99572"][Math.random() * 3 | 0], jockey: "#1d2330", chaleco: "#ffc21a", zapas: "#1b1b1b", alto: 1, ancho: 1 });

  // ---------------------------------------------------------------- 1. exceso de velocidad
  let rajaoCD = 0;
  function reaccionVelocidad() {
    const pc = player.car; if (!pc || pc.dead || vel() < CFG.velExceso || ahora() < rajaoCD) return;
    let mejor = null, bd = 99, tipo = null;
    for (const p of window.gente || []) { if (p.perro || p.estado === "caido" || p.estado === "pelea") continue;
      const d = Math.hypot(p.x - pc.x, p.y - pc.y); if (d < 14 && d < bd) { bd = d; mejor = p; tipo = "p"; } }
    for (const c of cars) { if (!c.npc || c.dead || c === pc || c.persigue || c.serv === "carab") continue;
      const d = Math.hypot(c.x - pc.x, c.y - pc.y); if (d < 18 && d < bd) { bd = d; mejor = c; tipo = "c"; } }
    if (!mejor || Math.random() < 0.35) { rajaoCD = ahora() + 1.5; return; }
    rajaoCD = ahora() + 6 + Math.random() * 4;
    if (tipo === "p") {
      const flaite = mejor.ropa && mejor.ropa.flaite;
      if (decir(mejor, flaite ? "corte" : "rajao", flaite ? "Loco de la esquina" : "Peatón")) { if (!flaite && mejor.estado === "camina") { mejor.estado = "huye"; mejor.timer = 1.2; } }
    } else {
      const r = Math.random();
      if (r < 0.4) bocina(mejor, "enojado"); else if (r < 0.7) mejor.destelloT = 1.2; else { bocina(mejor, "toque"); mejor.destelloT = 0.8; }
      decir(mejor, "rajao", mejor.colectivo ? "Colectivero" : mejor.serv === "micro" ? "Chofer de la micro" : "Conductor");
    }
  }

  // ---------------------------------------------------------------- 2. Carabineros: advertir antes de perseguir + avistamientos
  const avist = new Map(); // unidad → { t: primer avistamiento, aviso: cuándo se le advirtió }
  let escalaCD = 0, segAvisos = [];
  function infraccion() {
    const pc = player.car, v = vel();
    if (pc && v > CFG.velGrave) return "grave";
    if (pc && v > CFG.velExceso + 3) return "exceso";
    if (pc && window.TRANSITO && TRANSITO.enContra > 0.6) return "contra";
    if (!pc && window.ROPA_JUGADOR && ROPA_JUGADOR.cara) return "tapado";
    if (window.PELEA && PELEA.rival && PELEA.rival.estado === "pelea") return "pelea";
    return null;
  }
  const lado = () => player.car ? `del ${{ sedan: "sedán", hatch: "hatchback", pickup: "camioneta", dcab: "camioneta", van: "furgón", suv: "SUV", chico: "auto", coupe: "coupé" }[player.car.tipo] || "vehículo"}` : "";
  function iniciarBusqueda(estrellas, motivo) {
    const f = player.car || player;
    POLI.denunciado = true; POLI.conoce = true; POLI.vistoT = 0; POLI.zona = { x: f.x, y: f.y };
    if (buscado < estrellas) buscado = estrellas; buscadoT = 30;
    flash("¡CARABINEROS!", "#6ea8ff"); if (motivo) sub(motivo, 4);
  }
  function verUnidades(dt, inf) {
    const f = player.car || player, t = ahora();
    for (const [u, a] of avist) if (t - a.t > CFG.ventanaAvist || u.dead) avist.delete(u);
    for (const [, a] of avist) if (a.exp && t - (a.vis || 0) > 0.5) a.exp = Math.max(0, a.exp - dt * 0.6); // sin línea de vista se vacía
    if (!inf && buscado <= 0) return;
    const unidades = [];
    for (const c of cars) if (c.serv === "carab" && !c.dead && (c.npc || c.control)) unidades.push(c);
    for (const p of window.gente || []) if (p.ctrl === "carab" && p.estado === "control") unidades.push(p);
    for (const u of unidades) {
      const d = Math.hypot(u.x - f.x, u.y - f.y); if (d > 70 || !aLaVista(u.x, u.y, f.x, f.y)) continue;
      const key = u.grupo || u; let a = avist.get(key); // un control completo cuenta como una sola unidad
      if (!a) { a = { t, aviso: 0 }; avist.set(key, a); }
      if (!inf || buscado > 0) continue;
      a.vis = t; a.exp = Math.min(1, (a.exp || 0) + dt * (inf === "grave" || inf === "pelea" ? 0.75 : 0.42) * (d < 30 ? 1.3 : 1)); // medidor (carabineros.js)
      if (window.DETEC) DETEC.reportar(u, a.exp, "aviso");
      if (a.exp < 1) continue; a.exp = 0;
      if (inf === "grave" || inf === "pelea") { iniciarBusqueda(1, `<b class="az">Carabineros:</b> "${inf === "pelea" ? "¡Alto! ¡Sepárense!" : "¡Deténgase! ¡Va a exceso de velocidad!"}"`); return; }
      if (!a.aviso) { a.aviso = t; if (u.npc) { u.destelloT = 1.5; bocina(u, "toque"); }
        decir(u, "carabAviso", "Carabineros (altoparlante)", true); }
      else if (t - a.aviso > 5) { // misma patrulla, segunda falta: ahora sí te sigue
        decir(u, "carabSigue", "Carabineros", true); iniciarBusqueda(1, `Carabineros ya te había advertido ${lado()}. Ahora te sigue.`); return; }
    }
    // más de 3 Carabineros distintos te vieron en la ventana → se activa o sube la búsqueda (las alertas de Seguridad Ciudadana cuentan doble)
    segAvisos = segAvisos.filter(x => t - x < CFG.ventanaAvist);
    const vistos = avist.size + segAvisos.length * 2;
    if (vistos > CFG.maxAvist && t > escalaCD && (inf || buscado > 0)) {
      escalaCD = t + CFG.ventanaAvist; avist.clear(); segAvisos = [];
      const n = buscado > 0 ? Math.min(5, buscado + 1) : 1;
      iniciarBusqueda(n, `📻 Varios Carabineros te reportaron: <b class="am">BUSCADO ${"★".repeat(n)}</b>`);
    }
  }

  // ---------------------------------------------------------------- 4. Seguridad Ciudadana
  const segCD = new WeakMap();
  function unidadesSeg() { const u = []; for (const c of cars) if (c.serv === "segciu" && !c.dead) u.push(c); for (const p of window.gente || []) if (p.segciu && p.estado !== "caido") u.push(p); return u; }
  function segCerca(f, r = 90) { for (const u of unidadesSeg()) if (Math.hypot(u.x - f.x, u.y - f.y) < r && aLaVista(u.x, u.y, f.x, f.y)) return u; return null; }
  function verSeguridad(inf) {
    const f = player.car || player, t = ahora();
    if (!inf) return;
    for (const u of unidadesSeg()) {
      if (Math.hypot(u.x - f.x, u.y - f.y) > 55 || t < (segCD.get(u) || 0) || !aLaVista(u.x, u.y, f.x, f.y)) continue;
      segCD.set(u, t + 10);
      if (u.npc) { u.balizaT = 8; u.balizaOn = true; }
      decir(u, "segAviso", "Seguridad Ciudadana", true);
      segAvisos.push(t);
      if (segAvisos.filter(x => t - x < CFG.ventanaAvist).length >= 2 || inf === "pelea" || inf === "grave") { sub("📻 Seguridad Ciudadana avisó a Carabineros por radio.", 3.5); segAvisos.push(t); }
      break;
    }
  }
  // denuncias: si hay Seguridad Ciudadana a la vista, la denuncia sale al tiro y no se puede impedir (no es un transeúnte con celular)
  if (window.TESTIGOS) { const orig = TESTIGOS.delito;
    TESTIGOS.delito = (nuevo, prev) => {
      const f = player.car || player, u = segCerca(f);
      if (!u) return orig(nuevo, prev);
      const r = orig(nuevo, prev); if (r) return r;
      const T = TESTIGOS;
      if (T.pend) { if (T.pend.p && T.pend.p.estado === "llama") T.pend.p.estado = "camina"; T.pend.p = null; T.pend.t = Math.min(T.pend.t, 2.5); }
      else T.pend = { estrellas: nuevo, desc: null, x: f.x, y: f.y, t: 2.5, p: null };
      if (u.npc) { u.balizaT = 10; u.balizaOn = true; }
      sub("📻 <b>Seguridad Ciudadana</b> te vio y está avisando a Carabineros…", 3.5);
      return false;
    };
  }
  let inspT = 20;
  function inspectores(dt) { // de vez en cuando aparecen inspectores a pie (parejas) en las veredas
    inspT -= dt; if (inspT > 0) return; inspT = 35 + Math.random() * 25;
    const f = player.car || player;
    if ((window.gente || []).some(p => p.segciu && Math.hypot(p.x - f.x, p.y - f.y) < 220) || Math.random() < 0.6) return;
    const p = spawnPeaton(f, 50, 160); if (!p) return;
    p.ropa = ROPA_SEG(); p.segciu = true; p.spd = 1.0;
  }

  // ---------------------------------------------------------------- 3. Controles (fiscalizaciones)
  const EJES = ["Avenida Costanera del Estrecho", "Avenida Presidente Manuel Bulnes", "Avenida España", "Avenida Presidente Eduardo Frei Montalva", "Avenida Cristóbal Colón", "Avenida Presidente Salvador Allende Gossens"];
  const CORTO = { "Avenida Costanera del Estrecho": "Costanera", "Avenida Presidente Manuel Bulnes": "Av. Bulnes", "Avenida España": "Av. España", "Avenida Presidente Eduardo Frei Montalva": "Av. Frei", "Avenida Cristóbal Colón": "Av. Colón", "Avenida Presidente Salvador Allende Gossens": "Av. Allende" };
  const PUNTOS = [];
  for (const nom of EJES) { let acum = 0, n = 0;
    for (const r of roads) { if (r.n !== nom || !r.d) continue;
      for (let i = 0; i + 1 < r.p.length && n < 3; i++) { const l = Math.hypot(r.p[i + 1][0] - r.p[i][0], r.p[i + 1][1] - r.p[i][1]); acum += l;
        if (acum > 450 && l > 30) { acum = 0; n++; PUNTOS.push({ r, i, nombre: CORTO[nom], x: (r.p[i][0] + r.p[i + 1][0]) / 2, y: (r.p[i][1] + r.p[i + 1][1]) / 2, cd: 0 }); } } } }
  const CONOS = window.CONOS = [];
  let ctrl = null, azarT = 90 + Math.random() * 60, fijoT = 8;

  function libre(x, y, r) { return !collideWorld(x, y, r) && !inSea(x, y); }
  function crearControl(pt, azar) { if (window.ESTACIONADOS) ESTACIONADOS.quitar(pt.x, pt.y, 24); // libera la orilla
   
    const r = pt.r, a = r.p[pt.i], b = r.p[pt.i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, nx = -dy, ny = dx, hw = (r.w || 8) / 2;
    const cx = pt.x, cy = pt.y, ang = Math.atan2(dy, dx);
    const C = { x: cx, y: cy, dx, dy, nx, ny, nombre: pt.nombre || "", autos: [], gente: [], conos: [], estado: "espera", t: 0, entro: false, avisado: false, dmin: 1e9, azar, seg: Math.random() < 0.4, amb: Math.random() < 0.4 };
    // conos: línea por el eje de la calle (angosta la pasada) y un abanico de entrada en cada sentido
    for (let k = -4; k <= 4; k++) C.conos.push({ x: cx + dx * k * 3.2, y: cy + dy * k * 3.2, a: ang });
    for (const s of [1, -1]) for (let k = 1; k <= 3; k++) C.conos.push({ x: cx + dx * s * (14 + k * 3) + nx * s * k * 0.9, y: cy + dy * s * (14 + k * 3) + ny * s * k * 0.9, a: ang });
    for (const k of C.conos) CONOS.push(k);
    const estac = (serv, off, lat, col, L, W) => { // vehículo detenido en la berma, balizas encendidas
      for (const ll of [lat, lat * 0.75, lat * 0.5]) { const x = cx + dx * off + nx * ll, y = cy + dy * off + ny * ll; if (!libre(x, y, 1.6)) continue;
        const c = newCar(x, y, ang, col); Object.assign(c, { serv, grupo: C, parked: true, control: true, balizaOn: true, L: L || 4.7, W: W || 1.9 }); cars.push(c); C.autos.push(c); return c; }
      return null; };
    estac("carab", 9, hw + 1.6, "#13a03a");
    if (C.seg) estac("segciu", -11, -(hw + 1.6), "#f3f4f4", 5.3);
    if (C.amb) estac("samu", -12, hw + 1.6, "#d4e21a", 5.9, 2.0);
    const fiscal = (lat, off, tipo) => { const x = cx + dx * off + nx * lat, y = cy + dy * off + ny * lat;
      const p = { r: null, i: 0, t: 0, dir: 1, side: 1, spd: 1.1, walk: 0, ropa: tipo === "seg" ? ROPA_SEG() : ROPA_CARAB(), estado: "control", base: "control", timer: 0, x, y, a: Math.atan2(-ny * Math.sign(lat), -nx * Math.sign(lat)), ctrl: tipo === "seg" ? "seg" : "carab" };
      p.bx = x; p.by = y; p.ba = p.a; p.grupo = C; if (tipo === "seg") p.segciu = true; gente.push(p); C.gente.push(p); return p; };
    fiscal(hw - 0.9, 2, "carab"); fiscal(-(hw - 0.9), -2, "carab"); fiscal(hw + 0.6, -5, C.seg ? "seg" : "carab");
    if (C.seg) fiscal(-(hw + 0.6), 6, "seg");
    ctrl = C;
    if (!azar) sub(`🚧 Hay <b class="am">control vehicular</b> más adelante${C.nombre ? " en " + C.nombre : ""}.`, 3.5);
  }
  function quitarControl() {
    const C = ctrl; if (!C) return; ctrl = null;
    for (const c of C.autos) { const i = cars.indexOf(c); if (i >= 0 && c !== player.car) cars.splice(i, 1); }
    for (const p of C.gente) { const i = gente.indexOf(p); if (i >= 0) gente.splice(i, 1); }
    for (const k of C.conos) { const i = CONOS.indexOf(k); if (i >= 0) CONOS.splice(i, 1); }
  }
  function puntoAzar() { // calle principal a 160-320 m, idealmente adelante tuyo
    const f = player.car || player, fa = player.car ? player.car.a : player.a;
    for (let k = 0; k < 40; k++) {
      const a = fa + (Math.random() - 0.5) * 1.6, d = 160 + Math.random() * 160, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d;
      const tmp = []; gQuery(roadGrid, roadSt, x - 25, y - 25, x + 25, y + 25, tmp);
      const cand = tmp.map(j => roads[j]).filter(r => r.d && /primary|secondary|tertiary/.test(r.k));
      if (!cand.length) continue; const r = cand[Math.random() * cand.length | 0];
      for (let i = 0; i + 1 < r.p.length; i++) { const l = Math.hypot(r.p[i + 1][0] - r.p[i][0], r.p[i + 1][1] - r.p[i][1]); if (l < 30) continue;
        const px = (r.p[i][0] + r.p[i + 1][0]) / 2, py = (r.p[i][1] + r.p[i + 1][1]) / 2; if (Math.hypot(px - x, py - y) < 60) return { r, i, x: px, y: py, nombre: r.n && r.n.replace(/^Avenida (Presidente )?/, "Av. ") }; } }
    return null;
  }
  function fallar(grave) {
    const C = ctrl; C.estado = "fallo";
    decir(C.gente[0], "carabSigue", "Carabineros", true);
    iniciarBusqueda(grave ? 2 : 1, `Te arrancaste de la fiscalización${C.nombre ? " en " + C.nombre : ""}. <b class="am">Carabineros te busca.</b>`);
    for (const c of C.autos) if (c.serv === "carab") c.destelloT = 3;
  }
  function updateControl(dt) {
    const f = player.car || player, t = ahora();
    // activar: puntos fijos (cada uno con su enfriamiento) o un control al azar
    if (!ctrl) {
      fijoT -= dt; if (fijoT <= 0) { fijoT = 15;
        const cand = PUNTOS.filter(p => t > p.cd && Math.hypot(p.x - f.x, p.y - f.y) > 140 && Math.hypot(p.x - f.x, p.y - f.y) < 380);
        if (cand.length && Math.random() < 0.3) { const p = cand[Math.random() * cand.length | 0]; p.cd = t + 300; crearControl(p, false); return; } }
      azarT -= dt; if (azarT <= 0) { azarT = 150 + Math.random() * 120; const p = puntoAzar(); if (p) crearControl(p, true); }
      return;
    }
    const C = ctrl, d = Math.hypot(f.x - C.x, f.y - C.y);
    if (d > 420 || (C.estado !== "espera" && d > 200)) { quitarControl(); return; }
    // los conos se pueden botar; el tráfico pasa despacio por el control
    const pc = player.car, v = vel();
    for (const k of C.conos) if (!k.caido && pc && v > 3 && Math.hypot(pc.x - k.x, pc.y - k.y) < 1.3) { k.caido = true; k.a = Math.random() * 6; if (C.estado === "espera" && C.entro) C.choco = true; }
    for (const c of cars) if (c.npc && !c.dead && !c.persigue && Math.hypot(c.x - C.x, c.y - C.y) < 16) c.frenaT = Math.max(c.frenaT || 0, 0.3);
    for (const p of C.gente) if (p.estado === "huye" && gente.includes(p)) { p.estado = "control"; p.x = p.bx; p.y = p.by; p.a = p.ba; p.base = "control"; } // se levanta y vuelve a su puesto
    if (C.estado !== "espera" || !pc) { if (C.estado === "espera" && !pc && C.entro && d > 25) fallar(false); return; }
    if (!C.avisado && d < 70) { C.avisado = true; sub(`🚧 <b class="am">Control vehicular</b>: detente junto a los conos.`, 3); C.gente[0].a = Math.atan2(pc.y - C.gente[0].y, pc.x - C.gente[0].x); }
    if (d < 12) {
      if (!C.entro) { C.entro = true; decir(C.gente[0], "control", "Carabineros", true); }
      if (v < 1.2) { C.t += dt; if ((C.t * 2 | 0) !== ((C.t - dt) * 2 | 0)) sub(`🚧 Fiscalizando… <b class="am">${Math.max(0, Math.ceil(CFG.tAprobar - C.t))} s</b>`, 1); }
      else if (C.t > 0.4) { C.t = 0; sub(`<b class="az">Carabineros:</b> "¡Deténgase completamente!"`, 2); }
      if (C.choco) { fallar(false); return; }
      if (C.t >= 1 && !C.placa) { C.placa = true; sub(`<b class="az">Carabineros:</b> "Licencia, padrón y seguro obligatorio. Voy a revisar la patente <b class="am">${pc.patente || ""}</b>."`, 2.5); }
      if (C.t >= CFG.tAprobar) { // encargo por robo, señales de robo y estado del auto
        const gol = pc.golpes || [], foco = gol.some(g => Math.abs(g.x) > 1.2 && g.f > 0.35), noche = window.CLIMA && CLIMA.noche > 0.4;
        if (pc.robado && (pc.encargo || Math.random() < (pc.vidrioRoto ? 0.85 : 0.3))) { fallar(true); sub(`<b class="az">Carabineros:</b> "¡Este vehículo ${pc.encargo ? "tiene encargo por robo" : pc.vidrioRoto ? "tiene el vidrio quebrado y el puente hecho" : "no está a su nombre"}! ¡Bájese con las manos arriba!"`, 4); return; }
        if (window.CURADO && CURADO.nivel > 12) { const grave = CURADO.nivel > 45, tot = Math.min(dinero, grave ? 250000 : 90000); dinero -= tot; guardar(); C.estado = "ok"; if (window.registrarDelito) registrarDelito("CONDUCCIÓN EN ESTADO DE EBRIEDAD", grave ? "alto" : "bajo"); // alcotest
          flash("ALCOTEST POSITIVO", "#ff4a3a"); sub(`<b class="az">Carabineros:</b> "Sople aquí… ${(CURADO.nivel * 0.022).toFixed(2).replace(".", ",")} gramos por litro. ${grave ? "Queda detenido." : "Tolerancia cero: la licencia se queda conmigo."}" <b class="am">-$${tot.toLocaleString("es-CL")}</b>`, 6); if (grave) setTimeout(() => detener(), 2500); return; }
        C.estado = "ok"; const faltas = []; if (foco) faltas.push(["foco quebrado", noche ? 45000 : 25000]); if (pc.vidrioRoto) faltas.push(["vidrio quebrado", 20000]); if (pc.mod && pc.mod.polar && pc.mod.polar !== 1) faltas.push(["vidrios polarizados", 35000]);
        if (faltas.length) { const tot = Math.max(0, Math.min(dinero, faltas.reduce((q, x) => q + x[1], 0))); dinero -= tot; flash("PARTE EMPADRONADO", "#ffb347"); sub(`<b class="az">Carabineros:</b> "Le voy a cursar un parte por ${faltas.map(x => x[0]).join(" y ")}." <b class="am">-$${tot.toLocaleString("es-CL")}</b>`, 5); }
        else { decir(C.gente[0], "aprobado", "Carabineros", true); flash("FISCALIZACIÓN APROBADA", "#9fe07a"); } }
    } else if (C.entro && d > 16) fallar(v > CFG.velGrave); // pasaste de largo o te arrancaste
    else if (!C.entro && d < 30 && v > CFG.velGrave && Math.abs((f.x - C.x) * C.nx + (f.y - C.y) * C.ny) < 10) { C.entro = true; } // pasada a toda velocidad: cuenta como entrar
  }

  // ---------------------------------------------------------------- bucle
  let acc = 0;
  function update(dt) {
    if (window.EN_INTERIOR) return;
    for (const c of cars) if (c.balizaT > 0) { c.balizaT -= dt; if (c.balizaT <= 0 && !c.control) c.balizaOn = false; }
    updateControl(dt);
    acc += dt; if (acc < 0.3) return; const paso = acc; acc = 0;
    const inf = infraccion();
    reaccionVelocidad(); verUnidades(paso, inf); verSeguridad(inf); inspectores(paso);
  }
  if (window.VIDA) { const u = VIDA.update, h = VIDA.hud; VIDA.update = (dt) => { u(dt); update(dt); };
    VIDA.hud = () => h() + (ctrl && ctrl.estado === "espera" && ctrl.entro ? `<span style="color:#ffb347">🚧 Control: detente ${Math.max(0, Math.ceil(CFG.tAprobar - ctrl.t))} s</span><br>` : ""); }
  window.FISCALIZA = { CFG, PUNTOS, get control() { return ctrl; }, crear: (x, y) => { quitarControl(); const tmp = []; gQuery(roadGrid, roadSt, x - 30, y - 30, x + 30, y + 30, tmp);
    const r = tmp.map(j => roads[j]).find(r => r.d); if (!r) return false; let bi = 0, bd = 1e9; for (let i = 0; i + 1 < r.p.length; i++) { const d = Math.hypot(r.p[i][0] - x, r.p[i][1] - y); if (d < bd) { bd = d; bi = i; } }
    crearControl({ r, i: bi, x: (r.p[bi][0] + r.p[bi + 1][0]) / 2, y: (r.p[bi][1] + r.p[bi + 1][1]) / 2, nombre: r.n }, false); return true; }, quitar: quitarControl, avist };
})();
