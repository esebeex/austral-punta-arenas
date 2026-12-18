// Secuencia de arresto, estilo TV chilena: esposas → prontuario ("Alerta Máxima") → audiencia con el juez (satírica,
// probabilidad invertida) → libre o cárcel (carcel.js, Módulo 3). La llama detener() (vida.js) una vez que ya hizo lo
// suyo (multa, teletransporte a la comisaría, limpiar buscado). Mientras dura, el mundo queda congelado: game.js no
// mueve al jugador (window.ARRESTO.activo) y clima.js no avanza el reloj.
// delitosCometidos: lista de los delitos de ESTA racha de búsqueda (se arma con registrarDelito() desde vida.js,
// pelea.js, game.js y robo.js en sus puntos de siempre) y se limpia después de cada audiencia, libre o preso.
"use strict";
(() => {
  const ARRESTO = window.ARRESTO = { activo: false };
  const DC = window.delitosCometidos = [];
  window.registrarDelito = (tipo, nivel) => DC.push({ tipo, nivel });

  const ALIAS = "EL AUSTRAL";
  const NOMBRES = ["BASTIÁN SOTO", "MATÍAS OYARZÚN", "CRISTÓBAL VERA", "IGNACIO MANSILLA", "FELIPE BARRÍA", "JOAQUÍN CÁRCAMO", "DIEGO MANQUEPILLÁN"];

  const $ov = document.createElement("div");
  $ov.style.cssText = "position:fixed;inset:0;z-index:200;display:none;font-family:Arial,Helvetica,sans-serif;pointer-events:none;overflow:hidden";
  document.body.appendChild($ov);

  const $style = document.createElement("style");
  $style.textContent = `
    @keyframes arrFade { from { opacity:0 } to { opacity:1 } }
    @keyframes arrShake { 0%,100%{ transform:translate(0,0) } 20%{ transform:translate(-7px,4px) } 40%{ transform:translate(6px,-5px) } 60%{ transform:translate(-5px,3px) } 80%{ transform:translate(4px,-2px) } }
    @keyframes arrCuffClose { 0%{ transform:scale(2.6) rotate(-35deg); opacity:0 } 55%{ transform:scale(1) rotate(6deg); opacity:1 } 72%{ transform:scale(0.92) rotate(-4deg) } 100%{ transform:scale(1) rotate(0) } }
    @keyframes arrStamp { 0%{ transform:translateY(-160px) rotate(-18deg) scale(1.5); opacity:0 } 58%{ transform:translateY(6px) rotate(-9deg) scale(1); opacity:1 } 100%{ transform:translateY(0) rotate(-10deg) scale(1); opacity:1 } }
    @keyframes arrSlideUp { from{ transform:translateY(14px); opacity:0 } to{ transform:translateY(0); opacity:1 } }
  `;
  document.head.appendChild($style);

  // --- sonidos cortos (sin archivos: reusa el motor de Web Audio de sonido.js)
  function metalico() { const A = window.SND && SND._ctx(); if (!A) return; const M = SND._master(); const t = A.currentTime;
    for (let i = 0; i < 2; i++) { const o = A.createOscillator(), g = A.createGain(), bp = A.createBiquadFilter();
      o.type = "square"; o.frequency.setValueAtTime(1900 - i * 450, t + i * 0.09); bp.type = "highpass"; bp.frequency.value = 900;
      g.gain.setValueAtTime(0.22, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.08);
      o.connect(bp); bp.connect(g); g.connect(M); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.09); } }
  function tecla() { if (window.SND) SND.cel(); }
  function golpeGrave() { if (window.SND) SND.golpe(); }

  // --- Paso 1: esposas ("en su propia trampa")
  function pasoEsposas(cb) {
    $ov.innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 38%,#000 100%);animation:arrFade .3s both"></div>
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;animation:arrShake .5s both">
        <svg width="230" height="150" viewBox="0 0 230 150" style="animation:arrCuffClose .5s ease-out both;filter:drop-shadow(0 4px 8px #000a)">
          <circle cx="75" cy="75" r="48" fill="none" stroke="#cfd4da" stroke-width="17"/>
          <circle cx="155" cy="75" r="48" fill="none" stroke="#cfd4da" stroke-width="17"/>
          <circle cx="75" cy="75" r="48" fill="none" stroke="#4a4f56" stroke-width="3"/>
          <circle cx="155" cy="75" r="48" fill="none" stroke="#4a4f56" stroke-width="3"/>
          <rect x="105" y="64" width="20" height="22" rx="3" fill="#8a8f96" stroke="#4a4f56" stroke-width="2"/>
        </svg>
      </div>
      <div id="arrSello" style="position:absolute;top:36%;left:50%;transform:translate(-50%,-50%) rotate(-10deg);font:900 64px 'Arial Black',Arial;color:#ff2a2a;border:7px solid #ff2a2a;padding:4px 28px;border-radius:10px;opacity:0;text-shadow:2px 2px 0 #000;letter-spacing:2px;background:#0003"></div>
    `;
    metalico();
    setTimeout(() => { const $s = document.getElementById("arrSello"); if (!$s) return;
      $s.textContent = Math.random() < 0.5 ? "DETENIDO" : "PILLAO"; $s.style.animation = "arrStamp .45s ease-out both"; golpeGrave(); }, 300);
    setTimeout(cb, 2200);
  }

  // --- Paso 2: prontuario estilo "Alerta Máxima"
  function pasoProntuario(cb) {
    const tipos = [...new Set(DC.map(d => d.tipo))], lista = tipos.length ? tipos : ["DESÓRDENES EN LA VÍA PÚBLICA"];
    const edad = window.PROTA ? PROTA.edad : 18 + Math.floor(Math.random() * 22), nombre = window.PROTA ? PROTA.nombre.toUpperCase() : NOMBRES[Math.random() * NOMBRES.length | 0];
    $ov.innerHTML = `
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,#040810,#0a1220 55%,#05070c)"></div>
      <div style="position:absolute;inset:0;opacity:.3;background:repeating-linear-gradient(90deg,#000 0 16px,transparent 16px 64px);filter:blur(2px)"></div>
      <div style="position:absolute;inset:0;opacity:.07;background:repeating-linear-gradient(0deg,#9fe0ff 0 1px,transparent 1px 34px),repeating-linear-gradient(90deg,#9fe0ff 0 1px,transparent 1px 34px)"></div>
      <div style="position:absolute;top:14px;left:22px;font:900 21px Arial;color:#ffd84a;text-shadow:0 0 6px #000;letter-spacing:.5px">#AlertaAustral</div>
      <div style="position:absolute;top:10px;right:22px;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,#2c4a7a99,#0a1220cc);border:2px solid #6ea8ff99;display:flex;align-items:center;justify-content:center;font:900 19px Arial;color:#cfe0ff">PA</div>
      <div style="position:absolute;left:6%;top:20%;display:flex">
        <div style="display:flex;flex-direction:column;justify-content:space-between;height:280px;margin-right:8px;font:bold 11px Arial;color:#9fb0c4;text-align:right">
          <span>1.80 —</span><span>1.70 —</span><span>1.60 —</span><span>1.50 —</span>
        </div>
        <div style="width:210px;height:280px;background:#1a2230;border:4px solid #ffd84a;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;position:relative;box-shadow:0 0 18px #000a">
          <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 68px,#ffffff22 68px 70px)"></div>
          <div style="font-size:150px;line-height:250px;filter:drop-shadow(0 0 6px #000)">🧍</div>
        </div>
      </div>
      <div id="arrDatos" style="position:absolute;left:38%;top:18%;width:56%;color:#fff;font:15px Arial;line-height:1.7"></div>
      <div style="position:absolute;bottom:18px;right:24px;color:#9fb0c4;font:12px Arial;opacity:.8">Espacio: saltar</div>
    `;
    const $d = document.getElementById("arrDatos");
    const items = [
      `<div style="font:900 25px Arial;color:#ffd84a;border-bottom:3px solid #ffd84a;padding-bottom:5px;margin-bottom:10px;letter-spacing:3px">PRONTUARIO</div>`,
      `<div style="margin-bottom:8px"><span style="color:#ffd84a;font-weight:bold">NOMBRE</span> <b>${nombre}</b> &nbsp;&nbsp; <span style="color:#ffd84a;font-weight:bold">ALIAS</span> <b>"${window.PROTA ? PROTA.alias : ALIAS}"</b></div>`,
      ...(window.PROTA ? [`<div style="margin-bottom:8px"><span style="color:#ffd84a;font-weight:bold">NACIONALIDAD</span> <b>COLOMBIANA</b> &nbsp;&nbsp; <span style="color:#ffd84a;font-weight:bold">SITUACIÓN MIGRATORIA</span> <b style="color:#ff8a7a">IRREGULAR (VISA VENCIDA)</b></div>`] : []),
      `<div style="margin-bottom:8px"><span style="color:#ffd84a;font-weight:bold">EDAD</span> <b>${edad} AÑOS</b></div>`,
      `<div><span style="color:#ffd84a;font-weight:bold">ANTECEDENTES / DENUNCIAS</span><ul style="margin:6px 0 0 20px;padding:0">${lista.map(x => `<li>${x}</li>`).join("")}</ul></div>`,
    ];
    let i = 0, cerrado = false;
    const pintar = () => { $d.innerHTML = items.slice(0, i).map(h => `<div style="animation:arrSlideUp .3s ease-out both">${h}</div>`).join(""); };
    function paso() { if (cerrado) return; i++; pintar(); tecla();
      if (i < items.length) setTimeout(paso, 800); else setTimeout(() => { if (!cerrado) { cerrado = true; removeEventListener("keydown", salto); cb(); } }, 1700); }
    function salto(e) { if (e.code !== "Space" || cerrado) return; e.preventDefault(); cerrado = true; i = items.length; pintar();
      removeEventListener("keydown", salto); setTimeout(cb, 250); }
    addEventListener("keydown", salto);
    paso();
  }

  // --- Paso 3: audiencia con el juez (probabilidad invertida: delito grave → casi siempre libre; solo menores → casi siempre preso)
  const LIBRES = [
    `"Considerando que el imputado es joven, tiene irreprochable conducta anterior (de hace 5 minutos) y los deportivos robados tenían seguro, queda con firma mensual y clases de ética. ¡Váyase para la casa!"`,
    `"Por un error de tipeo en el parte policial, se declara ilegal la detención. Queda libre con prohibición de acercarse a la Costanera los martes."`,
    `"Se ordena la expulsión del imputado del territorio nacional. Como la PDI no tiene presupuesto para el pasaje, queda libre con la obligación de irse solo. ¡Buen viaje, caballero!"`,
  ];
  const PRESOS = [
    `"¡Inaceptable! Pegarle un charchazo a un vecino o rayar un espejo demuestra un peligro inminente para la sociedad magallánica. ¡Prisión preventiva efectiva en Circunvalación! ¡Gendarmería, llévenselo!"`,
    `"Cero tolerancia con los desórdenes menores en la plaza. Se decreta internación inmediata en el Complejo Penitenciario de Punta Arenas."`,
    `"El imputado no tiene papeles, no tiene domicilio y no tiene parka. Lo único que tiene son deudas. Prisión preventiva: al menos allá hay calefacción."`,
  ];
  function pasoJuez() {
    const alto = DC.some(d => d.nivel === "alto"), libre = Math.random() < (alto ? 0.8 : 0.2);
    const frase = (libre ? LIBRES : PRESOS)[Math.random() * (libre ? LIBRES : PRESOS).length | 0];
    $ov.innerHTML = `
      <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 28%,#3a2a1a,#140d08 78%)"></div>
      <svg width="240" height="280" style="position:absolute;left:50%;top:5%;transform:translateX(-50%)" viewBox="0 0 240 280">
        <rect x="55" y="34" width="130" height="36" rx="8" fill="#efe7d6"/>
        <rect x="40" y="46" width="30" height="46" rx="10" fill="#efe7d6"/><rect x="170" y="46" width="30" height="46" rx="10" fill="#efe7d6"/>
        <circle cx="120" cy="92" r="40" fill="#d6a07c"/>
        <circle cx="103" cy="84" r="4" fill="#16130f"/><circle cx="137" cy="84" r="4" fill="#16130f"/>
        <ellipse id="arrBoca" cx="120" cy="104" rx="11" ry="4" fill="#5a2a2a"/>
        <rect x="55" y="128" width="130" height="140" rx="16" fill="#1d1d2a"/>
        <rect x="100" y="128" width="40" height="140" fill="#2a2a3a"/>
      </svg>
      <div id="arrMazo" style="position:absolute;left:50%;top:58%;transform:translateX(-50%)">
        <svg width="80" height="80" viewBox="0 0 80 80"><rect x="6" y="34" width="62" height="13" rx="4" fill="#8a5a2a"/><rect x="34" y="8" width="10" height="62" rx="4" fill="#6a4018"/></svg>
      </div>
      <div id="arrSubJuez" style="position:absolute;left:8%;right:8%;bottom:12%;color:#ffe9b0;font:bold 19px Arial;text-align:center;text-shadow:1px 1px 3px #000;min-height:96px"></div>
    `;
    const $boca = document.getElementById("arrBoca");
    const linea = (texto, cb2) => {
      const $s = document.getElementById("arrSubJuez"); if (!$s) return; $s.textContent = "";
      let i = 0; const iv = setInterval(() => { i++; $s.textContent = texto.slice(0, i);
        if ($boca) $boca.setAttribute("ry", 3 + Math.random() * 6); if (i % 2 === 0) tecla();
        if (i >= texto.length) { clearInterval(iv); if ($boca) $boca.setAttribute("ry", 4); setTimeout(cb2, 700); } }, 26);
    };
    linea(`"Según los partes acumulados de Carabineros, procedo a dictar sentencia..."`, () => {
      linea(frase, () => { const $m = document.getElementById("arrMazo"); if ($m) $m.style.animation = "arrShake .4s both"; golpeGrave();
        setTimeout(() => terminar(libre), 900); });
    });
  }

  function terminar(libre) {
    if (libre) { DC.length = 0; flash("¡LIBRE!", "#9fe07a"); sub("Queda usted en libertad. Que le vaya bien.", 4); cerrar(); }
    else {
      const dias = 3 + Math.floor(Math.random() * 4); // 3 a 6 días
      DC.length = 0; flash("CONDENADO", "#ff4a3a"); sub(`El juez lo condena a <b class="am">${dias} días</b> en el Complejo Penitenciario de Punta Arenas.`, 5);
      cerrar();
      if (window.CARCEL && CARCEL.entrar) setTimeout(() => CARCEL.entrar(dias), 400);
    }
  }
  function cerrar() { ARRESTO.activo = false; $ov.style.display = "none"; $ov.innerHTML = "";
    const c = document.getElementById("c"); if (c) c.style.filter = ""; }

  function iniciar() {
    if (ARRESTO.activo) return;
    ARRESTO.activo = true;
    if (window.stopAllGameplayAudio) stopAllGameplayAudio();
    const c = document.getElementById("c"); if (c) c.style.filter = "grayscale(.65) brightness(.45) contrast(1.1)";
    $ov.style.display = "block";
    pasoEsposas(() => pasoProntuario(pasoJuez));
  }
  window.ArrestoUI = { iniciar };

  // --- teclas de prueba: F8 arresto con delito bajo (80% preso), F9 arresto con delito alto (80% libre)
  addEventListener("keydown", e => {
    if (e.repeat || ARRESTO.activo || window.MENU_ABIERTO) return;
    if (e.code === "F8") { e.preventDefault(); DC.length = 0; registrarDelito("DESÓRDENES EN LA VÍA PÚBLICA", "bajo"); if (typeof detener === "function") detener(); }
    else if (e.code === "F9") { e.preventDefault(); DC.length = 0; registrarDelito("PERSECUCIÓN POLICIAL CON FUGA", "alto"); if (typeof detener === "function") detener(); }
  });
})();
