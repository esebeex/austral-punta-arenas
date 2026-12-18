// Yonleixton Maikeljakson: el protagonista (colombiano, de Cali, sin papeles, endeudado en dos países).
//  1) Historia: presentación la primera vez que se juega y app "Mis Deudas" en el celular (abonar, pasaporte, pasaje, final).
//  2) Cobradores: intereses por día de juego y mensajes de WhatsApp (Don Efraín en Cali, Don Ñato en Punta Arenas, la mamá, el primo).
//  3) Extranjeros en la calle: venezolanos, colombianos y argentinos de compras, con sus propios diálogos, y tallas chilenas.
//  4) Autos argentinos de patente negra (pocos): manejan mal (zigzaguean, frenan de golpe, no ceden, se pasan la roja).
// Humor de calle entre países: tallas sí, odio no (nada de insultos racistas).
"use strict";
(() => {
  const P = (a) => a[Math.random() * a.length | 0], R = (a, b) => a + Math.random() * (b - a);
  const C = (window.GRABADO && GRABADO.PAL) || { noche: "#0d1b2a", petroleo: "#123a4a", crema: "#f4e9d2", coiron: "#e2a93b", rosa: "#f08a7a", violeta: "#5b3a78", tinta: "#0b1119", musgo: "#4f7a55", oxido: "#c4512d" };
  const PRE = typeof LS === "string" ? LS : "austral_";
  const leer = (k, d) => { const v = localStorage.getItem(PRE + "yonle_" + k); return v === null ? d : JSON.parse(v); };
  const escribir = (k, v) => localStorage.setItem(PRE + "yonle_" + k, JSON.stringify(v));

  // ============================================================== 1) el protagonista
  const PROTA = window.PROTA = {
    nombre: "Yonleixton Maikeljakson", apodo: "Yonle", alias: "EL YONLE", origen: "Cali, Colombia", edad: 27,
    deudaCol: leer("deudaCol", 650000), deudaPA: leer("deudaPA", 480000), pasaje: 390000,
    pasaporte: leer("pasaporte", false), fin: leer("fin", false), abonoHoy: { col: false, pa: false },
  };
  const DEUDA0 = { col: 650000, pa: 480000 };
  const guardarP = () => { escribir("deudaCol", PROTA.deudaCol); escribir("deudaPA", PROTA.deudaPA); escribir("pasaporte", PROTA.pasaporte); escribir("fin", PROTA.fin); };
  PROTA.total = () => Math.round(PROTA.deudaCol + PROTA.deudaPA);

  const css = document.createElement("style");
  css.textContent = `
  @keyframes yoFondo{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
  @keyframes yoSube{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  @keyframes yoWsp{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
  #yoIntro{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;font-family:var(--letra,Bahnschrift,sans-serif);
    background:linear-gradient(125deg,${C.noche},${C.violeta},${C.petroleo},${C.noche});background-size:300% 300%;animation:yoFondo 14s ease infinite;color:${C.crema}}
  #yoIntro .caja{max-width:760px;padding:34px 42px;border-radius:18px;background:#0b111999;box-shadow:0 20px 60px #000a,inset 0 0 0 1px #ffffff18}
  #yoIntro h1{margin:0;font-size:44px;letter-spacing:2px;background:linear-gradient(90deg,${C.coiron},${C.rosa});-webkit-background-clip:text;background-clip:text;color:transparent}
  #yoIntro .sub{color:${C.rosa};letter-spacing:4px;font-size:13px;margin:4px 0 18px;text-transform:uppercase}
  #yoIntro p{margin:0 0 11px;font-size:17px;line-height:1.45;opacity:0;animation:yoSube .6s ease-out forwards}
  #yoIntro b{color:${C.coiron}}
  #yoIntro .ok{margin-top:18px;display:inline-block;padding:10px 22px;border-radius:30px;font-weight:bold;cursor:pointer;color:${C.tinta};
    background:linear-gradient(90deg,${C.coiron},${C.rosa});box-shadow:0 6px 18px #0008;opacity:0;animation:yoSube .6s ease-out forwards}
  .yoWsp{position:fixed;right:18px;z-index:12;width:300px;border-radius:14px;overflow:hidden;font-family:var(--letra,Bahnschrift,sans-serif);
    box-shadow:0 10px 30px #000b;animation:yoWsp .4s ease-out;background:#0b1119ee;color:#eee;transition:opacity .6s}
  .yoWsp .cab{padding:7px 12px;background:linear-gradient(90deg,#128c5e,#25d366);color:#fff;font-weight:bold;font-size:13px;display:flex;justify-content:space-between}
  .yoWsp .txt{padding:10px 12px;font-size:14px;line-height:1.35}`;
  document.head.appendChild(css);

  // --- presentación (la primera vez, o desde la app "Mis Deudas")
  const HISTORIA = [
    `Llegó a Punta Arenas porque un primo le dijo que en el sur se ganaban <b>buenas lucas</b>. El primo no le mencionó el viento.`,
    `La visa se le venció hace rato: <b>sin papeles</b>, sin carnet y con una parka que compró en Cali pensando que "el sur" era como Popayán.`,
    `En Cali le debe a <b>Don Efraín</b>, el del gota a gota, que le cobra todos los días por WhatsApp. Todos. Los. Días.`,
    `Acá le debe a <b>Don Ñato</b>, que le arrienda una pieza en la población y le prestó plata "a la buena". A la buena es al 30 % mensual.`,
    `No puede arrancarse: Don Efraín "tiene primos en todas partes" y Don Ñato le guarda el <b>pasaporte</b> en un cajón, "por seguridad".`,
    `La meta: pagarle a los dos, recuperar el pasaporte y juntar para el <b>pasaje</b>. Después, que el viento decida.`,
  ];
  function intro(cb) {
    if (document.getElementById("yoIntro")) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const d = document.createElement("div"); d.id = "yoIntro"; const antes = window.MENU_ABIERTO; window.MENU_ABIERTO = true;
    d.innerHTML = `<div class="caja"><h1>YONLEIXTON MAIKELJAKSON</h1><div class="sub">${PROTA.origen} · varado en Punta Arenas</div>` +
      HISTORIA.map((t, i) => `<p style="animation-delay:${0.4 + i * 0.9}s">${t}</p>`).join("") +
      `<div class="ok" style="animation-delay:${0.6 + HISTORIA.length * 0.9}s">Dale, parce · Enter</div>
      <div style="margin-top:10px;font-size:12px;opacity:.6">Tus deudas están en el celular (↑), en la app <b>Mis Deudas</b>.</div></div>`;
    document.body.appendChild(d);
    const cerrar = () => { removeEventListener("keydown", k, true); d.remove(); window.MENU_ABIERTO = antes; escribir("intro", true); if (cb) cb(); };
    const k = (e) => { if (e.code === "Enter" || e.code === "Escape" || e.code === "Space") { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } };
    addEventListener("keydown", k, true); d.querySelector(".ok").onclick = cerrar;
  }
  PROTA.intro = intro;
  // espera a que termine la pantalla de carga
  const esperar = setInterval(() => { const cg = document.getElementById("carga");
    if (cg && cg.style.display !== "none" && getComputedStyle(cg).display !== "none") return;
    clearInterval(esperar); if (!leer("intro", false)) setTimeout(() => intro(), 900); }, 500);

  // --- WhatsApp de los cobradores (tarjeta arriba a la derecha, de a una)
  const CHATS = {
    efrain: { n: "Don Efraín 🇨🇴", l: [
      "Mijo, buenos días. La cuotica de hoy. No me haga ir hasta allá, que con ese frío no voy, pero le mando a mi sobrino.",
      "Yonleixton, busqué Punta Arenas en el mapa. Queda lejísimos, mijo. Igual le cobro.",
      "Su mamá me dijo que usted anda bien. Qué bueno, mijo. Entonces pague.",
      "🎤 Audio de 4:37 (no lo escuchaste, pero se nota que viene enojado).",
      "El interés subió por el frío que hace allá. Así es la economía, mijo.",
      "Ojo, que mi primo trabaja en el aeropuerto de Santiago. Bueno, vende chicles afuera. Pero lo ve todo.",
    ] },
    nato: { n: "Don Ñato 🧉", l: [
      "Oye, Yonle. El arriendo y la cuota po. Tu pasaporte está bien guardadito, no te preocupí.",
      "Yo cobro a fin de mes, a principio de mes y a mitad de mes. Hoy es mitad de algo, así que paga.",
      "Te vi pasar en un auto que no era tuyo. No pregunto na', pero el interés sube igual.",
      "Mi señora dice que erís buen cabro. Yo digo que me debí.",
      "Se te mojó la pieza con la lluvia. Eso es aparte, ah.",
      "¿Y? ¿Me vai a pagar o te cobro en especies? Me falta leña.",
    ] },
    mama: { n: "Mamá ❤️", l: [
      "Mijo, ¿se está abrigando? Mándeme una foto con un pingüino.",
      "Don Efraín vino a la casa. Le di tinto y se fue. Pero va a volver, mijo.",
      "Le prendí una velita a la Virgen para que le paguen bien en ese trabajo que no me quiere contar cuál es.",
      "¿Ya comió? Allá dicen que comen cordero. Pobrecito el cordero, con ese frío.",
    ] },
    primo: { n: "El Primo Brayan", l: [
      "Primo, ¿cómo le va en el sur? Le dije que se ganaba bien. No le dije dónde.",
      "Primo, ¿me presta? Es que acá en Santiago está todo carísimo. Ya, mentira, no le pido nada.",
      "Primo, una pregunta: ¿allá también es verano en diciembre? Ah, ¿no? Bueno.",
    ] },
  };
  let wspN = 0;
  function whatsapp(quien, txt) {
    if (typeof mapaOn !== "undefined" && mapaOn) { setTimeout(() => whatsapp(quien, txt), 1200); return; } // con el mapa abierto, espera
    const ch = CHATS[quien], t = txt || P(ch.l), d = document.createElement("div"); d.className = "yoWsp"; d.style.top = (70 + (wspN++ % 2) * 8) + "px";
    d.innerHTML = `<div class="cab"><span>💬 ${ch.n}</span><span style="opacity:.8">WhatsApp</span></div><div class="txt">${t}</div>`;
    for (const o of document.querySelectorAll(".yoWsp")) o.remove();
    document.body.appendChild(d); if (window.SND && SND.cel) SND.cel();
    setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 700); }, 7500);
  }
  PROTA.whatsapp = whatsapp;

  // --- intereses por día de juego (con techo: nunca más del doble de la deuda original) y mensajes de cobro
  let horaAnt = window.CLIMA ? CLIMA.hora : 12, proxMsg = 140 + Math.random() * 120;
  function nuevoDia() {
    if (PROTA.fin) return;
    if (PROTA.deudaCol > 0 && !PROTA.abonoHoy.col) PROTA.deudaCol = Math.min(DEUDA0.col * 2, Math.round(PROTA.deudaCol * 1.02));
    if (PROTA.deudaPA > 0 && !PROTA.abonoHoy.pa) PROTA.deudaPA = Math.min(DEUDA0.pa * 2, Math.round(PROTA.deudaPA * 1.015));
    PROTA.abonoHoy = { col: false, pa: false }; guardarP();
    const q = PROTA.deudaCol > 0 ? "efrain" : PROTA.deudaPA > 0 ? "nato" : "mama";
    setTimeout(() => whatsapp(q), 2500);
  }
  setInterval(() => {
    if (!window.CLIMA) return; const h = CLIMA.hora; if (h < horaAnt - 12) nuevoDia(); horaAnt = h;
    if (window.MENU_ABIERTO || (window.FOTO && FOTO.on) || (window.ARRESTO && ARRESTO.activo) || document.getElementById("yoIntro")) return;
    if ((proxMsg -= 1) > 0) return; proxMsg = 240 + Math.random() * 240;
    const r = Math.random(); whatsapp(PROTA.fin ? P(["mama", "primo"]) : r < 0.38 && PROTA.deudaCol > 0 ? "efrain" : r < 0.72 && PROTA.deudaPA > 0 ? "nato" : r < 0.88 ? "mama" : "primo");
  }, 1000);

  // --- HUD: deuda bajo la plata
  if (window.VIDA && VIDA.hud) { const hd0 = VIDA.hud;
    VIDA.hud = function () { const h = hd0(); if (PROTA.fin) return h;
      return h + `<span style="color:${C.rosa};font-size:.85em">Deudas ${fmt(PROTA.total())}${PROTA.pasaporte ? "" : " · sin pasaporte"}</span><br>`; }; }

  // --- app "Mis Deudas" en el celular (celular.js: C.APPS acepta apps con pintar/tecla)
  const APP = { id: "deudas", n: "Mis Deudas", d: "Efraín, Ñato y pasaje", ico: "💸", col: C.rosa, sel: 0 };
  const filas = () => [
    { k: "col", t: "Don Efraín (Cali)", v: PROTA.deudaCol, ok: PROTA.deudaCol <= 0, a: "Abonar $50.000" },
    { k: "pa", t: "Don Ñato (Punta Arenas)", v: PROTA.deudaPA, ok: PROTA.deudaPA <= 0, a: "Abonar $50.000" },
    { k: "pasaje", t: "Pasaje a Cali", v: PROTA.pasaje, ok: PROTA.fin, a: PROTA.deudaCol > 0 || PROTA.deudaPA > 0 ? "Primero las deudas" : "Comprar pasaje" },
    { k: "historia", t: "Mi historia", v: null, a: "Ver" },
  ];
  const barra = (v, v0) => { const p = Math.max(0, Math.min(1, 1 - v / v0)); return `<div style="height:6px;border-radius:3px;background:#ffffff18;margin-top:4px"><div style="height:100%;width:${p * 100}%;border-radius:3px;background:linear-gradient(90deg,${C.coiron},${C.musgo})"></div></div>`; };
  APP.pintar = ($c) => {
    $c.style.display = "block";
    $c.innerHTML = `<div style="font:bold 16px var(--letra,Arial);color:${C.rosa}">💸 MIS DEUDAS</div><div style="color:#9fe07a;margin:4px 0 8px">Tienes ${fmt(dinero)}</div>` +
      filas().map((f, i) => `<div style="padding:8px;border-radius:10px;margin-bottom:6px;background:${i === APP.sel ? "#26303c" : "#15181c"};outline:${i === APP.sel ? "2px solid " + C.rosa : "none"}">
        <div style="display:flex;justify-content:space-between;font-size:12px"><b>${f.t}</b><span style="color:${f.ok ? "#9fe07a" : C.rosa}">${f.v === null ? "" : f.ok ? "✔ listo" : fmt(f.v)}</span></div>
        ${f.k === "col" ? barra(f.v, DEUDA0.col) : f.k === "pa" ? barra(f.v, DEUDA0.pa) : ""}
        ${i === APP.sel && !f.ok ? `<div style="color:#aaa;font-size:11px;margin-top:4px">Enter: ${f.a}</div>` : ""}</div>`).join("") +
      `<div style="font-size:11px;color:#aaa">Pasaporte: ${PROTA.pasaporte ? "✔ recuperado" : "❌ en el cajón de Don Ñato"}</div>` +
      `<div class="pie">↑↓ elegir · Enter · Esc volver</div>`;
  };
  function abonar(k) {
    const campo = k === "col" ? "deudaCol" : "deudaPA"; if (PROTA[campo] <= 0) return;
    const m = Math.min(50000, PROTA[campo], dinero);
    if (m <= 0) { sub("No tienes ni una luca. Sal a trabajar, parce.", 2.5); return; }
    dinero -= m; PROTA[campo] = Math.max(0, PROTA[campo] - m); PROTA.abonoHoy[k] = true; if (typeof guardar === "function") guardar(); guardarP();
    flash(`-${fmt(m)}`, C.rosa);
    if (PROTA[campo] <= 0) {
      if (k === "col") { whatsapp("efrain", "Mijo… ¿me pagó todo? Usted es un hombre de palabra. Le mando un abrazo y una bendición. Y no me vuelva a pedir."); }
      else { PROTA.pasaporte = true; guardarP(); whatsapp("nato", "Ya po, estamos a mano. Pasa a buscar el pasaporte… está medio mojado con mate, pero sirve."); flash("PASAPORTE RECUPERADO", "#9fe07a"); }
    } else whatsapp(k === "col" ? "efrain" : "nato", k === "col" ? P(["Recibido, mijo. Mañana otra vez.", "Gracias, mijo. Dios le pague. Bueno, usted me paga."]) : P(["Ya po, anotado en el cuaderno.", "Bien, Yonle. Quedai debiendo menos. Igual harto."]));
  }
  function comprarPasaje() {
    if (PROTA.deudaCol > 0 || PROTA.deudaPA > 0) { sub("No puedes irte debiendo: Don Ñato tiene tu pasaporte y Don Efraín tiene primos.", 3.5); return; }
    if (dinero < PROTA.pasaje) { sub(`Te faltan ${fmt(PROTA.pasaje - dinero)} para el pasaje.`, 3); return; }
    dinero -= PROTA.pasaje; PROTA.fin = true; guardarP(); if (typeof guardar === "function") guardar();
    if (typeof celAbierto !== "undefined") { celAbierto = false; pintarCel(); } final();
  }
  APP.tecla = (code) => {
    const n = filas().length;
    if (code === "ArrowDown") APP.sel = Math.min(n - 1, APP.sel + 1);
    else if (code === "ArrowUp") { if (APP.sel === 0) { CELULAR.pantalla = "inicio"; } else APP.sel--; }
    else if (code === "Enter") { const f = filas()[APP.sel];
      if (f.k === "historia") { celAbierto = false; pintarCel(); return intro(); }
      if (f.k === "pasaje") comprarPasaje(); else abonar(f.k); }
    pintarCel();
  };
  if (window.CELULAR && CELULAR.APPS) CELULAR.APPS.push(APP);

  // --- final (y su vuelta de tuerca)
  function final() {
    const d = document.createElement("div"); d.id = "yoIntro"; window.MENU_ABIERTO = true; if (document.pointerLockElement) document.exitPointerLock();
    const T = [`Yonleixton pagó todo, recuperó el pasaporte y se subió al avión con una bolsa de chocolates de la Zona Franca.`,
      `A los diez minutos de vuelo, el piloto anunció: <b>"Por fuertes vientos, regresamos a Punta Arenas."</b>`,
      `Ahora no debe nada. Pero sigue aquí. Dicen que el viento no deja irse a nadie que le haya tomado cariño a esto.`];
    d.innerHTML = `<div class="caja"><h1>¿FIN?</h1><div class="sub">Yonleixton Maikeljakson · libre de deudas</div>` +
      T.map((t, i) => `<p style="animation-delay:${0.5 + i * 1.4}s">${t}</p>`).join("") + `<div class="ok" style="animation-delay:${0.8 + T.length * 1.4}s">Seguir jugando · Enter</div></div>`;
    document.body.appendChild(d);
    const cerrar = () => { removeEventListener("keydown", k, true); d.remove(); window.MENU_ABIERTO = false; setTimeout(() => whatsapp("mama", "¡Mijo! ¿Cómo que se devolvió el avión? Bueno, quédese, pero abríguese."), 3000); };
    const k = (e) => { if (e.code === "Enter" || e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } };
    addEventListener("keydown", k, true); d.querySelector(".ok").onclick = cerrar;
  }

  // ============================================================== 3) extranjeros en la calle y diálogos
  const G = window.GENTE, D = window.TRANSITO && TRANSITO.DIALOGOS;
  if (G) {
    const PIEL = ["#e8c0a0", "#d6a07c", "#c99572", "#b07a58", "#8d5a3c", "#6e452c"];
    Object.assign(G.ARQ, {
      venezolano: () => ({ jacket: P(["#7a1c2a", "#1f2a3a", "#e8c81a", "#2a6ab8", "#3a3a3a"]), patron: P([0, 0, 3]), nylon: 0.6, pants: P(["#2d3e5c", "#22262e", "#3a3a3a"]),
        zapas: P(["#f2f2f2", "#1b1b1b", "#c81818"]), beanie: Math.random() < 0.7 ? P(["#7a1c2a", "#e8c81a", "#1b1b1b"]) : null, scarf: null, coat: false, skin: P(PIEL), spd: R(1.1, 1.4) }),
      colombiano: () => ({ jacket: P(["#e8c81a", "#1a3a8a", "#c81818", "#2a2a2a", "#4a6a3a"]), patron: P([0, 3]), nylon: 0.55, pants: P(["#2d3e5c", "#22262e", "#f0f0ec"]),
        zapas: P(["#f2f2f2", "#1b1b1b"]), beanie: Math.random() < 0.6 ? P(["#e8c81a", "#1a3a8a", "#2a2a2a"]) : null, scarf: Math.random() < 0.3 ? "#e8c81a" : null, coat: false, skin: P(PIEL), spd: R(1.15, 1.45) }),
      argentino: () => ({ jacket: P(["#6ab0e8", "#f2f2f2", "#1f2a3a", "#3a3a3a", "#c4ab84"]), patron: 0, nylon: 0.7, pants: P(["#2d3e5c", "#c8b48a", "#22262e"]),
        zapas: P(["#f2f2f2", "#6a6a6a"]), beanie: null, scarf: Math.random() < 0.4 ? P(["#6ab0e8", "#f2f2f2"]) : null, mochila: P(["#d83a2a", "#2a4a6a", "#e8a01a"]), coat: Math.random() < 0.3, spd: R(0.9, 1.15), mira: 1 }),
    });
    Object.assign(G.NOMBRE, { venezolano: "Pana venezolano", colombiano: "Paisano colombiano", argentino: "Argentino de compras" });
    const NOMB = {
      venezolano: ["Yorgelis", "Wuilmer", "Yusmary", "Deivis", "Oriana", "Jhonaiker", "Maryelis", "Endrick"],
      colombiano: ["Yeison", "Leidy Johana", "Brayan Stiven", "Jhon Fredy", "Yuliana", "Wilmar", "Dayana", "Fáber"],
      argentino: ["Facundo (de Río Gallegos)", "Agustina", "Nahuel", "Gonzalo", "Romina", "Lautaro", "Mirta (de Río Grande)", "El Tano"],
    };
    // cuántos extranjeros por zona, y de qué país (más argentinos cerca de la Costanera y de la Zona Franca)
    const ZF = { x: 2000, y: -3330 };
    const nacion = (z, x, y) => {
      const pr = { centro: 0.17, errazuriz: 0.14, costanera: 0.2, barrio: 0.1, croata: 0.05, ripio: 0.04 }[z] ?? 0.08;
      if (Math.random() > pr) return null;
      const nearZF = Math.hypot(x - ZF.x, y - ZF.y) < 1500, arg = z === "costanera" || nearZF ? 0.5 : 0.2, r = Math.random();
      return r < arg ? "argentino" : r < arg + (1 - arg) * 0.52 ? "venezolano" : "colombiano";
    };
    const sp0 = window.spawnPeaton;
    window.spawnPeaton = spawnPeaton = function (cerca, dmin, dmax) {
      const p = sp0(cerca, dmin, dmax); if (!p || p.perro || !p.ropa || p.evento || ["carabinero", "reo", "gendarme"].includes(p.ropa.arq)) return p;
      const n = nacion(G.zona(p.x, p.y), p.x, p.y); if (!n) return p;
      p.ropa = G.vestir(n); p.spd = p.ropa.spd; p.nombre = P(NOMB[n]); return p;
    };

    // --- bancos de frases (las del tránsito van por arquetipo: amb_X, rajao_X, leve_X...)
    const BANCO = {
      amb_venezolano: ["¡Chamo, qué frío tan arrecho! ¿Esto es verano?", "Aquí todos dicen 'po'. ¿Po' qué, pana? ¿Po' qué?", "En Maracaibo con 40 grados y aquí con 4. Mi mamá no me cree.",
        "¡Tequeños, tequeños! Dos lucas, calentitos, pana.", "Ya me aprendí el 'cachai'. Ahora soy de aquí, ¿cachai?", "En Caracas me asaltaban. Aquí me asalta el viento.",
        "Chamo, yo era ingeniero allá. Aquí reparto en bici contra el viento. Es lo mismo, pero en subida.", "¿Arepa? No, pana, eso que venden aquí es una sopaipilla con ínfulas."],
      amb_colombiano: ["¡Parce, qué pena con usted! ¿Me regala la hora?", "Acá le dicen 'once' a comer a las seis. ¿Y a las once qué, parce?", "¡Uy, qué frío tan berraco, mano!",
        "Mi mamá cree que aquí hay pingüinos en la calle. Yo todavía no veo ni uno.", "Me dijeron 'al tiro' y yo me tiré al piso, parce. Casi me muero del susto.",
        "¿Usted también es de Cali? ¡Ay, qué nostalgia! Allá a esta hora uno está en chanclas.", "Aquí la salsa la bailan con parka. Así no se puede, mano.", "Quiubo, parcero. ¿Tiene trabajo? No, yo tampoco. Por eso pregunto."],
      amb_argentino: ["¡Che, qué barato todo acá, boludo! Me llevo tres teles.", "Vinimos de Río Gallegos a comprar zapatillas. El auto lo dejé en doble fila, obvio.",
        "¿Cómo que no se puede estacionar en la vereda? En Argentina sí… bueno, tampoco.", "Ustedes dicen 'po', nosotros 'che'. Al final no se entiende nadie.",
        "Lindo el Estrecho, eh. Igual el de Gallegos tiene más onda.", "¿Me cambiás pesos? ¿Argentinos? ¿Por qué te reís?", "¡Pará, pará! ¿Esta es la Zona Franca o el súper? Para mí es lo mismo, boludo.",
        "Vine por un día y llevo cuatro. Es que el chofer se quedó comprando."],
      rajao_venezolano: ["¡Epa, chamo, frena eso!", "¡Ay, pana, que me matas!", "¡Mira, vale, más despacio!"],
      rajao_colombiano: ["¡Ey, parce, más despacio que me mata!", "¡Uy, mano, qué susto tan berraco!", "¡Ave María, qué forma de manejar!"],
      rajao_argentino: ["¡Pará, loco! ¿Quién te enseñó a manejar, un argentino?", "¡Eh, boludo, frená!", "¡La concha de la lora, casi me pisás!"],
      leve_argentino: ["¡Pero flaco! ¿No me viste?", "¡Che, boludo, frená!", "¡Yo tenía prioridad, me la dio Dios!", "¡En Argentina esto no pasa! … Bueno, pasa todos los días.",
        "¡Te rayé un poquito nomás, no seas llorón!", "¡Uy, perdón, perdón! Es que venía mirando las ofertas.", "¡Che, la culpa es tuya por estar ahí!"],
      contra_argentino: ["¡Uy, perdón! ¿Acá también se maneja por la derecha?", "¡Tranquilo, tranquilo, ya me corro, che!", "¡Me confundí, boludo, el GPS está en porteño!"],
      huye_argentino: ["¡Me voy, che, que me cierra la Zona Franca!", "¡Chau, chau, no me meto en quilombos!"],
      alerta_argentino: ["¡Llamen a la policía… a los pacos, como se diga acá!", "¡Che, esto es un desastre!"],
      manejo_argentino: ["¡Permiso, permiso, voy apurado!", "¡Correte, che!", "¡Dale, dale que no llego!", "¿Y esta rotonda? ¡Al que entra primero, papá!", "¡Bocina es saludo, che!"],
    };
    // tallas chilenas sobre los extranjeros y sobre el propio Yonle (se suman a las que ya había)
    const MAS = {
      amb_tradicional: ["Puro argentino en la Zona Franca, oiga. Se llevan hasta los carros del súper.", "En mis tiempos el único extranjero era el viento… y venía de Argentina igual.",
        "Antes el centro era puro viento. Ahora es viento con reguetón.", "Mi vecino venezolano ya dice 'cachai'. Yo ya digo 'chévere'. Nos vamos a encontrar a la mitad.",
        "¿Arepas en la Bories? Ya, si están buenas, que se queden nomás.", "¿Usted es colombiano? Se le nota en el frío que le da."],
      amb_cuico: ["Mi asesora del hogar es venezolana y es ingeniera. Yo soy ingeniero y no sé hacer arepas.", "Los argentinos vienen a comprar y uno ya no encuentra estacionamiento en la Zona Franca.",
        "¿Colombiano? Qué bien, qué bien… ¿y tiene los papeles al día? Pregunto nomás, por curiosidad."],
      amb_flaite: ["Los argentinos se creen choros, pero con este frío lloran igual que uno.", "¡Wena, Colombia! ¿Teni pega? Yo tampoco, hermano.", "Ese venezolano vende tequeños y le va mejor que a mí, hueón."],
      amb_curaito: ["¡Un colombiano! Hermanito, enséñeme a bailar salsa… mañana, ahora no me puedo parar.", "Los argentinos toman mate y yo tomo… bueno, cada uno con su pena, compadre."],
      rajao_tradicional: ["¡Manejai peor que argentino en la Zona Franca!"], leve: ["¡Manejai como argentino de compras, hueón!"],
    };
    if (D) { Object.assign(D, BANCO); for (const k in MAS) if (D[k]) D[k].push(...MAS[k]); }

    // --- respuestas del menú de la gente (Saludar / Molestar / Robar), según quién sea (vida.js las pide acá)
    const MENU = {
      saludo: {
        venezolano: ["¡Epa, pana! ¿Tú también te viniste por un primo? Ese primo nos engañó a todos.", "¡Hola, mi pana! Colombiano, ¿verdad? Vecinos, chamo. Aquí somos familia."],
        colombiano: ["¡Quiubo, parce! ¿De dónde es usted? ¿Cali? ¡Ay, qué nostalgia, mano!", "¡Paisano! ¿Usted también le debe al gota a gota? Tranquilo, aquí no llegan… por ahora."],
        argentino: ["¡Hola, che! ¿Sabés dónde queda la Zona Franca? Vengo a comprar un plasma y me vuelvo.", "¡Buenas! ¿Colombiano? ¡Qué bien bailan ustedes! Nosotros solo hablamos."],
        tradicional: ["¡Hola mijo! ¿Usted es colombiano? Abríguese, que acá el sol es de adorno.", "Buenas. ¿Colombiano? Mi nuera es de Cali. Cocina rico, pero le pone plátano a todo."],
        cuico: ["Buenas tardes. ¿Colombiano? Qué interesante. Muy interesante. Permiso.", "Hola, hola. ¿Usted es el que lava autos en la Bories? ¿No? Bueno, se parece."],
        flaite: ["¡Wena, Colombia! ¿Qué weá, hermano? ¿Andai con algo?", "¡Oe, el colombiano! ¿Bailai salsa o no? Ya, dale, uno chiquitito."],
        curaito: ["¡Hermanito colombiano! Venga, venga, le presento a mis amigos… ¿dónde se fueron?"],
      },
      molesto: {
        venezolano: ["¡Chamo, no me jodas, que vengo cansado!", "¡Ay, vale, déjame tranquilo!"],
        colombiano: ["¡Parce, no me la monte, pues!", "¡Uy, qué tan cansón, mano!"],
        argentino: ["¡Pará, flaco! ¿Qué te pasa a vos?", "¡Che, no me rompás las pelotas!"],
        tradicional: ["¡Oiga, se vino de tan lejos a puro molestar!", "¡Ya po, mijo, no sea pesado!"],
        cuico: ["¡Voy a llamar a la PDI, ah!", "¡Qué falta de respeto! ¿Usted sabe quién soy yo?"],
        flaite: ["¿Qué te pasa, Colombia? ¿Te creí choro?", "¡Ándate pa' Cali, hueón!"],
      },
      robado: {
        argentino: ["¡Me robó los dólares para la Zona Franca!", "¡Ladrón! ¡Ahora cómo me compro el plasma!"],
        venezolano: ["¡Chamo, me quitaste lo del arriendo!", "¡No, pana, eso era para mandar a Venezuela!"],
        colombiano: ["¡Paisano, a mí no! ¡Somos del mismo lado!", "¡Ladrón! ¡Ni en Cali me habían robado, parce!"],
      },
    };
    window.FRASE_PEATON = (p, tipo) => { const a = p && p.ropa && p.ropa.arq, L = MENU[tipo] && MENU[tipo][a];
      if (!L) return null; if (["tradicional", "cuico", "flaite", "curaito"].includes(a) && Math.random() < 0.5) return null; return P(L); };
  }

  // ============================================================== 4) autos argentinos de patente negra (manejan mal)
  const LET = "ABCDEFGHJKLMNPRSTUVWXYZ";
  const patenteAR = () => `${LET[Math.random() * 23 | 0]}${LET[Math.random() * 23 | 0]}${LET[Math.random() * 23 | 0]} ${100 + Math.random() * 900 | 0}`;
  function argentinizar(c) {
    c.argentino = true; c.patente = patenteAR(); c.ropa = { arq: "argentino" };
    c.noCede = Math.random() < 0.6; c.pasaRojo = Math.random() < 0.45; c.spd *= R(1.05, 1.25); c.argT = R(2, 6);
  }
  if (typeof spawnNPC === "function") { const sn0 = spawnNPC;
    window.spawnNPC = spawnNPC = function (near) {
      const n = cars.length; sn0(near); if (cars.length <= n) return; const c = cars[cars.length - 1];
      if (c.serv || c.colectivo || c.camion) return;
      const z = window.GENTE ? GENTE.zona(c.x, c.y) : "", cerca = Math.hypot(c.x - 2000, c.y + 3330) < 1800 || z === "costanera";
      if (Math.random() < (cerca ? 0.07 : 0.025)) argentinizar(c);
    }; }
  if (typeof updateNPC === "function") { const un0 = updateNPC;
    window.updateNPC = updateNPC = function (c, dt, focus) {
      if (c.argentino && !c.persigue && !(c.stun > 0) && !(c.pasaT > 0)) {
        c.argT -= dt;
        if (c.zigT > 0) { c.zigT -= dt; if (c.zigT <= 0) c.latD = 0; }
        if (c.argT <= 0) { c.argT = R(2.5, 6); const r = Math.random(), cerca = Math.hypot(c.x - focus.x, c.y - focus.y) < 45;
          if (r < 0.35) { c.latD = (Math.random() < 0.5 ? -1 : 1) * R(0.6, 1.3); c.zigT = R(0.8, 1.8); } // zigzag: se le va el auto mirando vitrinas
          else if (r < 0.55) c.frenaT = R(0.5, 1.1); // frenazo sin motivo
          else if (r < 0.75) c.arrancaT = R(1, 2); // acelerón
          else if (cerca && window.SND) SND.bocina(c, "toque"); // bocina "de saludo"
          if (cerca && Math.random() < 0.18 && window.TRANSITO) TRANSITO.decir(c, "manejo", "Conductor argentino"); }
      }
      return un0(c, dt, focus);
    }; }
  if (window.TRANSITO) { const de0 = TRANSITO.decir;
    TRANSITO.decir = (c, ctx, quien, prio) => de0(c, ctx, c && c.argentino ? "Conductor argentino 🇦🇷" : quien, prio); }
  window.ARGENTINOS = { forzar: (c) => { c = c || cars.find(o => o.npc && !o.serv && !o.colectivo && !o.camion && !o.argentino); if (c) argentinizar(c); return c; } };
})();
