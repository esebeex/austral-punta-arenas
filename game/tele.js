// Tele: señal abierta chilena EN VIVO (transmisiones oficiales de cada canal en YouTube).
// Adentro de una casa o depto, frente a la tele: E = prender. Cambiar canal: ← → / ↑ ↓ / ruedita / números 1-0.
// E o Esc = apagar. Si un canal no está transmitiendo en vivo en ese momento, YouTube lo avisa en la misma pantalla.
"use strict";
(() => {
  const CANALES = [
    { n: "TVN", id: "UCaVaCaiG6qRzDiJDuEGKOhQ", col: "#e30613" },
    { n: "24 Horas", id: "UCTXNz3gjAypWp3EhlIATEJQ", col: "#d4001a" },
    { n: "Mega", id: "UCHt100ttEKfNc4Txiwfg7Xw", col: "#00a0df" },
    { n: "Meganoticias", id: "UCLzG3FjYsHguKNkS4pD5tLw", col: "#0a4da2" },
    { n: "Chilevisión", id: "UC8EdTmyUaFIfZvVttJ9lgIA", col: "#e2001a" },
    { n: "CHV Noticias", id: "UCFXNWE_J-7Y8t0rCTnWxkDw", col: "#1d1d1b" },
    { n: "Canal 13", id: "UCa2Vp5rWMDookbbWuT3wrxg", col: "#ff6a00" },
    { n: "T13 En Vivo", id: "UCcN4_P_wBoKZZHOUaJJLwoQ", col: "#ff4f00" },
    { n: "CNN Chile", id: "UCpOAcjJNAp0Y0fhznRrXIJQ", col: "#cc0000" },
    { n: "TV+", id: "UCZnboDa_k5jxFCGp6jVhpUQ", col: "#7a2fd0" },
  ];
  const LSK = (new URLSearchParams(location.search).has("prueba") ? "prueba_" : "") + "austral_canal";
  let idx = Math.max(0, Math.min(CANALES.length - 1, +(localStorage.getItem(LSK) || 0) || 0)), tCambio = 0;

  const $ = document.createElement("div");
  $.style.cssText = "position:fixed;inset:0;z-index:9;display:none;background:radial-gradient(#0008,#000d);align-items:center;justify-content:center;flex-direction:column";
  $.innerHTML = `<div style="position:relative;width:min(78vw,132vh);aspect-ratio:16/9;background:#050505;border:14px solid #111;border-bottom-width:22px;border-radius:10px;box-shadow:0 0 0 2px #2a2a2a,0 30px 80px #000">
      <iframe allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>
      <canvas width="160" height="90" style="position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;display:none"></canvas>
      <div class="osd" style="position:absolute;left:18px;top:14px;font:bold 34px Arial;color:#7dff6a;text-shadow:2px 2px 0 #000;pointer-events:none"></div>
      <div style="position:absolute;right:16px;bottom:-19px;font:bold 11px Arial;color:#888;letter-spacing:2px">AUSTRAL·TV</div></div>
    <div style="margin-top:14px;font:14px Arial;color:#ddd;background:#0009;padding:6px 14px;border-radius:6px">
      <b style="color:#ffd84a">← →</b> o ruedita = cambiar canal · <b style="color:#ffd84a">1-0</b> = ir al canal · <b style="color:#ffd84a">E</b> = apagar</div>`;
  document.body.append($);
  const $if = $.querySelector("iframe"), $nieve = $.querySelector("canvas"), $osd = $.querySelector(".osd");
  const OPC = "autoplay=1&rel=0&modestbranding=1&playsinline=1";
  // el servidor del juego (tools/servidor_juego.py, /tele) dice qué transmisión en vivo tiene el canal ahora
  async function enVivo(c) {
    try { const r = await fetch("tele?c=" + c.id); if (!r.ok) throw 0; const j = await r.json(); return j.vid ? `https://www.youtube.com/embed/${j.vid}?${OPC}` : null; }
    catch { return `https://www.youtube.com/embed/live_stream?channel=${c.id}&${OPC}`; } // sin servidor: que YouTube decida
  }
  // carta de ajuste cuando el canal no está transmitiendo
  const $sin = document.createElement("div");
  $sin.style.cssText = "position:absolute;inset:0;display:none;background:linear-gradient(90deg,#c0c0c0 0 14.3%,#c0c000 0 28.6%,#00c0c0 0 42.9%,#00c000 0 57.2%,#c000c0 0 71.5%,#c00000 0 85.8%,#0000c0 0);align-items:center;justify-content:center";
  $sin.innerHTML = `<div style="background:#000c;color:#fff;font:bold 26px Arial;padding:12px 22px;border-radius:6px;text-align:center">SIN SEÑAL EN VIVO<div style="font:15px Arial;color:#ccc;margin-top:6px">Este canal no está transmitiendo ahora. Prueba otro con ← →</div></div>`;
  $if.parentNode.insertBefore($sin, $nieve);

  // nieve (estática) mientras cambia de canal
  const gN = $nieve.getContext("2d"), img = gN.createImageData(160, 90);
  function nieve() { const d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } gN.putImageData(img, 0, 0); }

  let osdT = 0;
  function sintonizar() {
    const c = CANALES[idx]; localStorage.setItem(LSK, idx);
    $osd.innerHTML = `${idx + 1} <span style="font-size:22px;color:#fff;background:${c.col};padding:1px 8px;border-radius:4px;vertical-align:middle">${c.n}</span>`;
    $osd.style.display = "block"; osdT = performance.now();
    $nieve.style.display = "block"; tCambio = performance.now();
    $if.src = "about:blank"; $sin.style.display = "none"; const yo = ++sintonizar.n;
    enVivo(c).then(u => { if (yo !== sintonizar.n || !T.on) return; if (u) $if.src = u; else $sin.style.display = "flex"; });
    if (window.SND && SND.click) SND.click();
  }
  sintonizar.n = 0;
  const T = window.TELE = {
    on: false, canales: CANALES,
    prender() { if (T.on) return; T.on = true; $.style.display = "flex"; sintonizar(); if (window.sub) sub("Prendiste la tele.", 1.5); },
    apagar() { if (!T.on) return; T.on = false; $.style.display = "none"; $if.src = "about:blank"; sintonizar.n++; },
    canal(k) { idx = (k + CANALES.length) % CANALES.length; sintonizar(); },
    // la llaman los manejadores de teclado (interiores.js) mientras la tele está prendida
    tecla(e) {
      if (e.repeat && !/Arrow/.test(e.code)) return;
      if (e.code === "KeyE" || e.code === "Escape") T.apagar();
      else if (e.code === "ArrowRight" || e.code === "ArrowUp" || e.code === "PageUp" || e.code === "KeyD" || e.code === "KeyW") T.canal(idx + 1);
      else if (e.code === "ArrowLeft" || e.code === "ArrowDown" || e.code === "PageDown" || e.code === "KeyA" || e.code === "KeyS") T.canal(idx - 1);
      else if (/^Digit\d$/.test(e.code)) { const n = +e.code.slice(-1); T.canal(n === 0 ? 9 : n - 1); }
    },
  };
  addEventListener("keydown", (e) => { if (!T.on) return; e.stopImmediatePropagation(); e.preventDefault(); T.tecla(e); }, true);
  addEventListener("wheel", (e) => { if (!T.on) return; e.stopImmediatePropagation(); T.canal(idx + (e.deltaY > 0 ? 1 : -1)); }, { capture: true, passive: true });
  $.addEventListener("mousedown", (e) => { if (e.target === $) T.apagar(); });

  // animación: estática al cambiar canal, OSD que se esconde, y la pantalla 3D de la tele que parpadea con la imagen
  let tCorte = 0, hue = 0.6, encendida = false;
  (function loop(now) {
    requestAnimationFrame(loop);
    const P = window.PANTALLAS_TV || [];
    if (!T.on) { if (encendida) { for (const m of P) { m.emissive.set("#2a4a6a"); m.emissiveIntensity = 0.6; } encendida = false; } return; }
    encendida = true;
    if ($nieve.style.display === "block") { nieve(); if (now - tCambio > 900) $nieve.style.display = "none"; }
    if (now - osdT > 4000) $osd.style.display = "none";
    if (now > tCorte) { tCorte = now + 1200 + Math.random() * 3000; hue = Math.random(); } // "cambio de plano"
    for (const m of P) { m.emissive.setHSL(hue, 0.35, 0.55); m.emissiveIntensity = 1.2 + Math.sin(now / 90) * 0.15; }
  })(0);
  // si sales de la casa con la tele prendida, se apaga sola
  setInterval(() => { if (T.on && !(window.INTERIOR && INTERIOR.dentro)) T.apagar(); }, 500);
})();
