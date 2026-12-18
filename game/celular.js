// Celular con pantalla de inicio: ↑ (teclado) o cruceta arriba (mando, vía mando.js → KeyT) lo abre y lo cierra.
// Flechas / cruceta / stick mueven la selección, Enter o ✕ abre la app, Esc u ○ vuelve atrás (y en el inicio cierra).
// Apps: Ruta Austral (viajes tipo app de transporte, vida.js), Muro Austral (red social con trabajos, pololos.js),
// GPS (abre el mapa). Mientras está abierto marca MENU_ABIERTO para que el mando mande flechas/Enter/Esc.
"use strict";
(() => {
  const $cel = document.getElementById("cel");
  const APPS = [
    { id: "ruta", n: "Ruta Austral", d: "Viajes", ico: "🚗", col: "#ffd84a" },
    { id: "muro", n: "Muro Austral", d: "Trabajos y pololos", ico: "📣", col: "#4a8cff" },
    { id: "gps", n: "GPS", d: "Mapa y destino", ico: "🗺️", col: "#9fe07a" },
  ];
  const C = window.CELULAR = { pantalla: "inicio", sel: 0, selPost: 0, APPS }; // otras apps se suman con { id, n, d, ico, col, pintar($cel), tecla(code) }
  const appExt = (id) => APPS.find(a => a.id === id && a.pintar);
  let menuPropio = false;
  const tecla = (code) => { const k = code.startsWith("Digit") ? code.slice(-1) : code.replace(/^Key/, "").toLowerCase();
    dispatchEvent(new KeyboardEvent("keydown", { code, key: k, bubbles: true })); dispatchEvent(new KeyboardEvent("keyup", { code, key: k, bubbles: true })); };
  const appActual = () => window.POLOLOS ? POLOLOS.app : "ruta";
  function irApp(id) {
    if (appExt(id)) { C.pantalla = id; pintarCel(); if (window.SND && SND.cel) SND.cel(); return; }
    if (id === "gps") { cerrar(); if (typeof toggleMapa === "function" && !mapaOn) toggleMapa(); return; }
    C.pantalla = id; C.selPost = 0; if (appActual() !== id) tecla("KeyQ"); else pintarCel(); if (window.SND && SND.cel) SND.cel();
  }
  function cerrar() { if (!celAbierto) return; celAbierto = false; pintarCel(); }
  function pintarInicio() {
    const h = new Date(), hora = window.CLIMA ? `${String(Math.floor(CLIMA.hora)).padStart(2, "0")}:${String(Math.floor(CLIMA.hora % 1 * 60)).padStart(2, "0")}` : h.toTimeString().slice(0, 5);
    $cel.style.display = "block";
    $cel.innerHTML = `<div style="text-align:center;color:#ddd;font:bold 30px Arial;margin:4px 0 2px">${hora}</div><div style="text-align:center;color:#888;font-size:11px;margin-bottom:12px">Punta Arenas · ${typeof fmt === "function" ? fmt(dinero) : ""}</div>` +
      `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">` + APPS.map((a, i) => `<div style="padding:10px 4px;border-radius:12px;text-align:center;background:${i === C.sel ? "#26303c" : "#15181c"};outline:${i === C.sel ? "2px solid " + a.col : "none"}">
        <div style="font-size:28px">${a.ico}</div><div style="color:${a.col};font-weight:bold;font-size:12px">${a.n}</div><div style="color:#888;font-size:10px">${a.d}</div></div>`).join("") + `</div>` +
      `<div class="pie">↑↓←→ elegir · Enter/✕ abrir · Esc/○ o ↑ cerrar</div>`;
  }
  const pintarApp = window.pintarCel;
  window.pintarCel = function () {
    if (celAbierto && !window.MENU_ABIERTO) { window.MENU_ABIERTO = true; menuPropio = true; }
    if (!celAbierto && menuPropio) { window.MENU_ABIERTO = false; menuPropio = false; }
    if (!celAbierto) { $cel.style.display = "none"; return; }
    if (C.pantalla === "inicio") return pintarInicio();
    if (appExt(C.pantalla)) return appExt(C.pantalla).pintar($cel);
    pintarApp();
    if (C.pantalla === "muro") { const cards = [...$cel.querySelectorAll(".card")]; if (cards.length > 1 || (cards[0] && !/curso/.test(cards[0].textContent))) { C.selPost = Math.min(C.selPost, cards.length - 1); cards.forEach((d, i) => d.style.outline = i === C.selPost ? "2px solid #4a8cff" : ""); } }
    $cel.insertAdjacentHTML("beforeend", `<div style="color:#777;font-size:10px;text-align:center;margin-top:4px">Esc/○: volver al inicio</div>`);
  };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || window.ESCRIBIENDO) return;
    if (!celAbierto) {
      if (e.code === "KeyT") { C.pantalla = "inicio"; C.sel = 0; return; } // vida.js lo abre
      if (e.code === "ArrowUp" && !e.repeat && !mapaOn && !window.MENU_ABIERTO && !(window.TELE && TELE.on)) { e.stopImmediatePropagation(); e.preventDefault(); C.pantalla = "inicio"; C.sel = 0; celAbierto = true; pintarCel(); if (window.SND && SND.cel) SND.cel(); }
      return;
    }
    const nav = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", "Escape"];
    if (e.code === "KeyT") { if (C.pantalla !== "inicio") { e.stopImmediatePropagation(); C.pantalla = "inicio"; pintarCel(); } return; }
    if (!nav.includes(e.code)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (C.pantalla === "inicio") {
      if (e.code === "Escape" || (e.code === "ArrowUp" && C.sel < 2)) return cerrar();
      if (e.code === "ArrowUp") C.sel -= 2; else if (e.code === "ArrowDown") C.sel = Math.min(APPS.length - 1, C.sel + 2);
      else if (e.code === "ArrowLeft") C.sel = Math.max(0, C.sel - 1); else if (e.code === "ArrowRight") C.sel = Math.min(APPS.length - 1, C.sel + 1);
      else if (e.code === "Enter") return irApp(APPS[C.sel].id);
      return pintarCel();
    }
    if (e.code === "Escape") { C.pantalla = "inicio"; return pintarCel(); }
    if (appExt(C.pantalla)) return appExt(C.pantalla).tecla(e.code);
    if (C.pantalla === "ruta") { if (e.code === "Enter") tecla("KeyY"); else if (e.code === "ArrowUp") { C.pantalla = "inicio"; pintarCel(); } return; }
    if (C.pantalla === "muro") {
      const n = $cel.querySelectorAll(".card").length;
      if (e.code === "ArrowDown") { C.selPost = Math.min(n - 1, C.selPost + 1); pintarCel(); }
      else if (e.code === "ArrowUp") { if (C.selPost > 0) { C.selPost--; pintarCel(); } else { C.pantalla = "inicio"; pintarCel(); } }
      else if (e.code === "Enter") { if (window.POLOLOS && POLOLOS.trabajo) return; tecla("Digit" + (C.selPost + 1)); }
    }
  }, true);
  // si una app cerró el celular por su cuenta (aceptaste un viaje o un trabajo), se suelta el menú
  setInterval(() => { if (!celAbierto && menuPropio) { window.MENU_ABIERTO = false; menuPropio = false; } }, 250);
})();
