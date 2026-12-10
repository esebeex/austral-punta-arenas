// Mando de PS4 (DualShock 4) / DualSense / DSX (que lo muestra como mando de Xbox): Gamepad API con el mapeo estándar.
// Índices estándar: 0 ✕ · 1 ○ · 2 □ · 3 △ · 4 L1 · 5 R1 · 6 L2 · 7 R2 · 8 Share · 9 Options · 10 L3 · 11 R3 · 12-15 cruceta ↑↓←→ · 16 PS · 17 touchpad.
// Los ejes van directo al juego (window.PAD: lx, ly, rx, ry, l2, r2); los botones se traducen a las mismas teclas que usa el
// teclado (así teclado/mouse y mando conviven sin pisarse). Con el mapa abierto el mando maneja el mapa.
// Vibración (si el navegador la permite): choques, baches, nitro y alertas. Barra de luz: solo por WebHID con un DS4 por USB
// (Chrome/Edge; si DSX tiene tomado el mando, el navegador no lo ve: ahí el color se elige en DSX).
"use strict";
(() => {
  const LS_K = "austral_mando";
  const SIM = ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "SHARE", "OPTIONS", "L3", "R3", "↑", "↓", "←", "→", "PS", "TOUCHPAD"];
  const COL = { 0: "#7fb2ff", 1: "#ff6b6b", 2: "#ff8ad8", 3: "#4fe0b0" };
  // acciones reasignables (botón por defecto)
  const ACC = [
    { id: "saltar", n: "Saltar (a pie)", b: 0 }, { id: "nitro", n: "Nitro (auto)", b: 0 },
    { id: "interactuar", n: "Interactuar / comprar (E)", b: 1 }, { id: "pegar", n: "Pegar (a pie)", b: 2 },
    { id: "auto", n: "Subir / bajar del auto (F)", b: 3 }, { id: "bloquear", n: "Bloquear (a pie)", b: 4 },
    { id: "radio", n: "Radio siguiente (auto)", b: 4 }, { id: "correr", n: "Correr (a pie)", b: 5 },
    { id: "freno", n: "Freno de mano (auto)", b: 5 }, { id: "frenar", n: "Frenar / reversa (auto)", b: 6 },
    { id: "acelerar", n: "Acelerar (auto)", b: 7 }, { id: "mapa", n: "Mapa", b: 17 }, { id: "ayuda", n: "Ayuda / controles", b: 9 },
    { id: "bocina", n: "Bocina (auto) / taparse la cara", b: 10 }, { id: "camara", n: "Cambiar cámara", b: 11 },
    { id: "celular", n: "Celular", b: 12 }, { id: "silencio", n: "Silenciar sonido", b: 13 }, { id: "mapa2", n: "Mapa (alternativo)", b: 8 },
  ];
  const guard = JSON.parse(localStorage.getItem(LS_K) || "{}");
  for (const a of ACC) if (guard.b && guard.b[a.id] !== undefined) a.b = guard.b[a.id];
  const VIBS = [0, 0.5, 1], VIBN = ["apagada", "suave", "normal"];
  let vibI = guard.vib ?? 1;
  const guardar = () => localStorage.setItem(LS_K, JSON.stringify({ b: Object.fromEntries(ACC.map(a => [a.id, a.b])), vib: vibI }));
  const btn = (id) => ACC.find(a => a.id === id).b;

  const PAD = window.PAD = { conectado: false, nombre: "", lx: 0, ly: 0, rx: 0, ry: 0, l2: 0, r2: 0, botones: [], ultimo: 0, usandoPad: false, esperando: -1, SIM,
    get vib() { return VIBS[vibI]; } };
  const zona = (v, z = 0.14) => Math.abs(v) < z ? 0 : Math.sign(v) * (Math.abs(v) - z) / (1 - z);

  // --- teclas sintéticas: el juego reacciona igual que con el teclado
  const sostenidas = new Set();
  const tecla = (code, abajo) => {
    if (abajo && sostenidas.has(code)) return; if (!abajo && !sostenidas.has(code)) return;
    abajo ? sostenidas.add(code) : sostenidas.delete(code);
    const key = code.startsWith("Key") ? code.slice(3).toLowerCase() : code === "Space" ? " " : code.startsWith("Digit") ? code.slice(5) : code;
    dispatchEvent(new KeyboardEvent(abajo ? "keydown" : "keyup", { code, key, bubbles: true, cancelable: true }));
  };
  const toque = (code) => { tecla(code, true); setTimeout(() => tecla(code, false), 60); };
  const soltarTodo = () => { for (const c of [...sostenidas]) tecla(c, false); };

  // --- vibración
  let gpAct = null;
  function vibrar(fuerte, debil, ms) {
    const k = VIBS[vibI]; if (!k || !gpAct || !gpAct.vibrationActuator) return;
    try { gpAct.vibrationActuator.playEffect("dual-rumble", { duration: ms, strongMagnitude: Math.min(1, fuerte * k), weakMagnitude: Math.min(1, debil * k) }); } catch (e) {}
  }
  PAD.vibrar = vibrar;

  // --- barra de luz (WebHID, DS4 por USB)
  let hid = null, colorAct = "", colorT = 0;
  async function conectarLuz() {
    if (!navigator.hid) { sub("Este navegador no tiene WebHID: el color de la barra se puede elegir en DSX.", 4); return; }
    try { const [d] = await navigator.hid.requestDevice({ filters: [{ vendorId: 0x054c }] }); if (!d) return; if (!d.opened) await d.open(); hid = d; colorAct = ""; sub(`Barra de luz conectada: <b>${d.productName}</b>`, 3); }
    catch (e) { sub("No se pudo abrir el mando por WebHID (si DSX lo tiene tomado, elige el color en DSX).", 4); }
  }
  function luz(hex) {
    if (!hid || hex === colorAct) return; colorAct = hex; const c = parseInt(hex.slice(1), 16);
    const r = new Uint8Array(31); r[0] = 0x07; r[5] = c >> 16; r[6] = (c >> 8) & 255; r[7] = c & 255; // reporte 0x05 del DS4 por USB
    hid.sendReport(0x05, r).catch(() => { hid = null; });
  }
  function colorEstado() {
    const t = performance.now();
    if (typeof buscado !== "undefined" && buscado > 0) return (t / 250 | 0) % 2 ? "#ff1020" : "#1030ff"; // balizas
    const C = window.FISCALIZA && FISCALIZA.control; if (C && C.estado === "espera" && C.avisado) return "#ff9a00"; // control vehicular
    if (window.TESTIGOS && TESTIGOS.pend) return "#ffd000";
    if (player.car && player.car.nitroOn) return "#00e5ff";
    return "#2050ff";
  }

  // --- leyenda con símbolos de PS4 (reemplaza la ayuda de teclado mientras usas el mando)
  const $ay = document.getElementById("ayuda"), ayTeclado = $ay ? $ay.innerHTML : "";
  const S = (id) => { const b = btn(id); return `<b style="color:${COL[b] || "#ffd84a"}">${SIM[b] || "?"}</b>`; };
  function ayudaPad() {
    return `<b>MANDO</b> · stick izq. mover · stick der. cámara · ${S("mapa")} mapa · ${S("ayuda")} ocultar ayuda<br>` +
      `<b>A PIE</b> ${S("saltar")} saltar · ${S("correr")} correr · ${S("pegar")} pegar · ${S("bloquear")} bloquear · ${S("interactuar")} interactuar · ${S("auto")} subir al auto · ${S("bocina")} taparse la cara<br>` +
      `<b>AUTO</b> ${S("acelerar")} acelerar · ${S("frenar")} frenar/reversa · ${S("freno")} freno de mano · ${S("nitro")} nitro · ${S("bocina")} bocina · ${S("radio")} radio · ${S("auto")} bajarse<br>` +
      `${S("camara")} cámara · ${S("celular")} celular · ${S("silencio")} silenciar · ←/→ radio · Ajustes y reasignar botones: mapa → pestaña MANDO (R1)`;
  }
  let ayudaModo = "";
  function actualizarAyuda() { const m = PAD.usandoPad ? "pad" : "tec"; if (m === ayudaModo) return; ayudaModo = m; if ($ay) $ay.innerHTML = m === "pad" ? ayudaPad() : ayTeclado;
    dispatchEvent(new Event("modoinput")); } // los avisos del HUD se redibujan con teclas o botones al instante
  // --- botones adaptativos para cualquier aviso: GLIFO("x" | "o" | "cuadrado" | "triangulo" | "l1" | "r1" | "cruceta" | "rs", "Tecla")
  const GL = { x: ["✕", "#7fb2ff"], o: ["○", "#ff6a6a"], cuadrado: ["□", "#ff8ad8"], triangulo: ["△", "#4ae0a0"], l1: ["L1", "#ddd"], r1: ["R1", "#ddd"], cruceta: ["✛", "#ddd"], rs: ["R3 ⟲", "#ddd"], ls: ["L ⇕", "#ddd"] };
  const insignia = (t, c, fondo) => `<span style="display:inline-block;min-width:20px;text-align:center;padding:0 6px;margin-right:5px;border-radius:${fondo ? 4 : 11}px;background:${fondo || "#111c"};color:${c};border:1px solid ${c};font:bold 13px Arial;line-height:20px">${t}</span>`;
  window.GLIFO = (pad, tecla) => PAD.usandoPad ? insignia(GL[pad] ? GL[pad][0] : pad, GL[pad] ? GL[pad][1] : "#ddd") : insignia(tecla, "#111", "#ffd84a");
  PAD.S = S;
  addEventListener("keydown", e => { if (e.isTrusted) { PAD.usandoPad = false; actualizarAyuda(); } }, true);
  addEventListener("mousedown", e => { if (e.isTrusted) { PAD.usandoPad = false; actualizarAyuda(); } }, true);
  // subtítulos: con el mando, las teclas de los avisos se muestran como botones
  if (window.sub) { const s0 = window.sub; window.sub = (t, d) => s0(PAD.usandoPad && typeof t === "string" ? t.replace(/<b>E<\/b>/g, S("interactuar")).replace(/<b>F<\/b>/g, S("auto")).replace(/<b>M<\/b>/g, S("mapa")).replace(/<b>T<\/b>/g, S("celular")) : t, d); }

  // --- panel de la pestaña MANDO del mapa
  const nAcc = ACC.length;
  PAD.filasMapa = () => [
    ...ACC.map((a, i) => ({ t: a.n, d: PAD.esperando === i ? "aprieta un botón…" : SIM[a.b] || "#" + a.b, dc: PAD.esperando === i ? "#ffd84a" : COL[a.b] || "#ddd" })),
    { t: "Vibración", d: VIBN[vibI], dc: "#ddd" }, { t: "Probar vibración", d: "▶", dc: "#ddd" },
    { t: "Barra de luz (WebHID, DS4 por USB)", d: hid ? "conectada" : "conectar", dc: hid ? "#9fe07a" : "#ddd" },
    { t: "Restaurar botones por defecto", d: "↺", dc: "#ddd" },
  ];
  PAD.pieMapa = () => `✕ elegir / reasignar · ↑↓ moverse · ○ volver\nApretando ahora: ${PAD.botones.length ? PAD.botones.map(i => (SIM[i] || "?") + " (#" + i + ")").join(" ") : "—"} · ${PAD.nombre ? PAD.nombre.slice(0, 40) : "sin mando"}`;
  PAD.elegirFila = (i) => {
    if (i < nAcc) { PAD.esperando = i; return; }
    const j = i - nAcc;
    if (j === 0) { vibI = (vibI + 1) % VIBS.length; guardar(); vibrar(0.6, 0.6, 250); }
    else if (j === 1) { vibrar(1, 0.4, 200); setTimeout(() => vibrar(0.2, 0.9, 300), 260); }
    else if (j === 2) conectarLuz();
    else if (j === 3) { const def = [0, 0, 1, 2, 3, 4, 4, 5, 5, 6, 7, 17, 9, 10, 11, 12, 13, 8]; ACC.forEach((a, k) => a.b = def[k]); guardar(); ayudaModo = ""; flash("BOTONES POR DEFECTO", "#9fe07a"); }
  };

  // --- bucle de lectura
  const reg = {}; let activo = -1;
  let prev = [], tPrev = performance.now(), repT = {}, vPrev = 0, hPrev = [0, 0], nitroT = 0, buscPrev = 0, ctrlAvisado = false, hpPrev = 100, stickT = 0, stickDir = "";
  const apretado = (b) => PAD.botones.includes(b);
  const nuevo = (b) => apretado(b) && !prev.includes(b);
  const repetir = (b, dt, primero = 0.35, cada = 0.12) => { if (!apretado(b)) { repT[b] = 0; return false; } if (!prev.includes(b)) { repT[b] = primero; return true; } repT[b] -= dt; if (repT[b] <= 0) { repT[b] = cada; return true; } return false; };
  function leer() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length >= 16) : [];
    // con DSX el navegador puede ver DOS mandos: el físico (tomado por DSX, con valores pegados) y el virtual. Se usa el que
    // CAMBIA de estado (el que estás tocando); uno que nunca cambia desde que apareció se ignora.
    const tt = performance.now();
    for (const p of pads) { const firma = p.buttons.map(b => b.pressed ? 1 : 0).join("") + "|" + p.axes.map(v => Math.round(v * 10)).join(",");
      const r = reg[p.index] || (reg[p.index] = { firma, cambio: 0 }); if (r.firma !== firma) { r.firma = firma; r.cambio = tt; } }
    let gp = null, mejor = 0; for (const p of pads) { const r = reg[p.index]; if (r.cambio > mejor) { mejor = r.cambio; gp = p; } }
    if (gp) activo = gp.index; else if (activo >= 0) gp = pads.find(p => p.index === activo) || null;
    gpAct = gp;
    if (!gp) { if (PAD.conectado) { PAD.conectado = false; soltarTodo(); PAD.lx = PAD.ly = PAD.rx = PAD.ry = PAD.l2 = PAD.r2 = 0; } return null; }
    if (!PAD.conectado || PAD.nombre !== gp.id) { PAD.conectado = true; PAD.nombre = gp.id; }
    const B = gp.buttons, A = gp.axes; const bs = [];
    for (let i = 0; i < B.length; i++) if (B[i].pressed || B[i].value > 0.5) bs.push(i);
    PAD.botones = bs;
    const lx = zona(A[0] || 0), ly = zona(A[1] || 0), rx = zona(A[2] || 0), ry = zona(A[3] || 0);
    const l2 = (B[btn("frenar")] && B[btn("frenar")].value) || 0, r2 = (B[btn("acelerar")] && B[btn("acelerar")].value) || 0;
    if (bs.length || Math.abs(lx) + Math.abs(ly) + Math.abs(rx) + Math.abs(ry) > 0.2 || l2 > 0.1 || r2 > 0.1) { if (!PAD.usandoPad) { PAD.usandoPad = true; actualizarAyuda(); } }
    return { lx, ly, rx, ry, l2, r2 };
  }
  function bucle() {
    requestAnimationFrame(bucle);
    const t = performance.now(), dt = Math.min(0.1, (t - tPrev) / 1000); tPrev = t;
    const ax = leer(); if (!ax) { prev = []; return; }
    const mapa = typeof mapaOn !== "undefined" && mapaOn, menu = !!window.MENU_ABIERTO;
    if (window.MAPA) MAPA.cursor = PAD.usandoPad;

    // reasignación: el próximo botón nuevo queda asignado a la acción elegida
    if (PAD.esperando >= 0) { const b = PAD.botones.find(x => !prev.includes(x));
      if (b !== undefined) { const a = ACC[PAD.esperando]; a.b = b; PAD.esperando = -1; guardar(); ayudaModo = ""; flash(`${a.n.toUpperCase()}: ${SIM[b] || "#" + b}`, "#9fe07a"); }
      PAD.lx = PAD.ly = PAD.rx = PAD.ry = PAD.l2 = PAD.r2 = 0; prev = PAD.botones.slice(); return; }

    if (mapa) { // --- el mando maneja el mapa (el personaje queda quieto)
      soltarTodo(); PAD.lx = PAD.ly = PAD.rx = PAD.ry = PAD.l2 = PAD.r2 = 0;
      if (window.MAPA) {
        const v = 620 * dt; MAPA.mover((ax.lx + ax.rx * 0.5) * v, (ax.ly + ax.ry * 0.5) * v);
        if (ax.r2 > 0.05) MAPA.zoom(1 + ax.r2 * 2.2 * dt); if (ax.l2 > 0.05) MAPA.zoom(1 / (1 + ax.l2 * 2.2 * dt));
        if (nuevo(5)) MAPA.pestana(1); if (nuevo(4)) MAPA.pestana(-1);
        if (repetir(12, dt)) MAPA.fila(-1); if (repetir(13, dt)) MAPA.fila(1);
        if (nuevo(0)) MAPA.aceptar(); if (nuevo(3)) MAPA.centrar();
        if (nuevo(1)) MAPA.atras(); else if (nuevo(btn("mapa")) || nuevo(btn("mapa2"))) toggleMapa();
      }
      prev = PAD.botones.slice(); return;
    }
    if (!menu) PAD.menuRx = PAD.menuRy = 0;
    if (menu) { // --- menús (tiendas, casino, celular, IA): cruceta + ✕ aceptar + ○ salir
      soltarTodo(); PAD.lx = PAD.ly = PAD.rx = PAD.ry = PAD.l2 = PAD.r2 = 0;
      if (repetir(12, dt)) toque("ArrowUp"); if (repetir(13, dt)) toque("ArrowDown"); if (repetir(14, dt)) toque("ArrowLeft"); if (repetir(15, dt)) toque("ArrowRight");
      { const sx = Math.abs(ax.lx) > 0.6 ? Math.sign(ax.lx) : 0, sy = Math.abs(ax.ly) > 0.6 ? Math.sign(ax.ly) : 0, dir = sy ? (sy < 0 ? "ArrowUp" : "ArrowDown") : sx ? (sx < 0 ? "ArrowLeft" : "ArrowRight") : ""; // stick izquierdo = cruceta
        if (!dir) { stickT = 0; stickDir = ""; } else if (dir !== stickDir) { stickDir = dir; stickT = 0.42; toque(dir); } else if ((stickT -= dt) <= 0) { stickT = 0.14; toque(dir); } }
      PAD.menuRx = Math.abs(ax.rx) > 0.15 ? ax.rx : 0; PAD.menuRy = Math.abs(ax.ry) > 0.15 ? ax.ry : 0; // stick derecho: girar la cámara del taller
      if (nuevo(0)) toque("Enter"); if (nuevo(1)) toque("Escape"); if (nuevo(3)) toque("KeyY"); if (nuevo(2)) toque("KeyN"); if (nuevo(4)) toque("BracketLeft"); if (nuevo(5)) toque("BracketRight");
      if (nuevo(btn("interactuar")) && btn("interactuar") !== 1) toque("KeyE");
      prev = PAD.botones.slice(); return;
    }
    // --- juego
    Object.assign(PAD, ax);
    const auto = !!player.car;
    const hold = (id, code, ok = true) => { const b = btn(id); tecla(code, ok && apretado(b)); };
    if (auto) { tecla("KeyQ", false); hold("freno", "Space"); hold("nitro", "ShiftLeft"); }
    else { hold("saltar", "Space"); hold("correr", "ShiftLeft"); hold("bloquear", "KeyQ"); }
    if (nuevo(btn("interactuar"))) toque("KeyE");
    if (nuevo(btn("auto"))) { soltarTodo(); toque("KeyF"); }
    if (!auto && nuevo(btn("pegar")) && window.PEGAR) PEGAR();
    if (nuevo(btn("bocina"))) toque(auto ? "KeyB" : "KeyU");
    if (nuevo(btn("camara"))) toque("KeyC");
    if (nuevo(btn("mapa")) || nuevo(btn("mapa2"))) { soltarTodo(); toggleMapa(); }
    if (nuevo(btn("ayuda"))) toque("KeyH");
    if (nuevo(btn("celular"))) toque("KeyT");
    if (nuevo(btn("silencio"))) toque("KeyK");
    if (auto && (nuevo(btn("radio")) || nuevo(15))) dispatchEvent(new WheelEvent("wheel", { deltaY: 100 }));
    if (auto && nuevo(14)) dispatchEvent(new WheelEvent("wheel", { deltaY: -100 }));
    prev = PAD.botones.slice();

    // --- vibración según lo que pasa
    const c = player.car;
    if (c && !c.dead) {
      const v = Math.hypot(c.vx, c.vy), dv = vPrev - v;
      if (dv > 4) vibrar(Math.min(1, dv / 14), Math.min(1, dv / 10), 160 + Math.min(200, dv * 12)); // choque
      if (c.hp < hpPrev - 3) vibrar(0.7, 0.5, 180);
      const h = heightAt(c.x, c.y), acc = Math.abs(h - 2 * hPrev[0] + hPrev[1]) / Math.max(1e-4, dt * dt); hPrev = [h, hPrev[0]];
      if (v > 6 && acc > 18) vibrar(0, Math.min(0.6, acc / 120), 70); // baches / lomos de toro
      if (c.nitroOn) { nitroT -= dt; if (nitroT <= 0) { nitroT = 0.1; vibrar(0.25, 0.55, 130); } }
      vPrev = v; hpPrev = c.hp;
    } else { vPrev = 0; hpPrev = 100; }
    if (typeof buscado !== "undefined") { if (buscado > buscPrev) { vibrar(0.8, 0.4, 260); setTimeout(() => vibrar(0.8, 0.4, 260), 380); } buscPrev = buscado; }
    const C = window.FISCALIZA && FISCALIZA.control; const av = !!(C && C.avisado && C.estado === "espera"); if (av && !ctrlAvisado) { vibrar(0.2, 0.6, 120); setTimeout(() => vibrar(0.2, 0.6, 120), 220); } ctrlAvisado = av;
    colorT -= dt; if (hid && colorT <= 0) { colorT = 0.12; luz(colorEstado()); }
  }
  addEventListener("gamepadconnected", e => { flash("MANDO CONECTADO", "#7fb2ff"); sub(`🎮 <b>${e.gamepad.id.replace(/\(.*?\)/g, "").trim() || "Mando"}</b> conectado. ${SIM[btn("mapa")]}: mapa · ${SIM[btn("ayuda")]}: controles.`, 4); PAD.usandoPad = true; ayudaModo = ""; actualizarAyuda(); });
  addEventListener("gamepaddisconnected", () => { flash("MANDO DESCONECTADO", "#ff7a6a"); soltarTodo(); PAD.usandoPad = false; actualizarAyuda(); });
  requestAnimationFrame(bucle);
})();
