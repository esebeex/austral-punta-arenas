// Radio del auto con emisoras reales por internet (directorio público radio-browser.info).
// Dentro de un auto: ruedita del mouse = cambiar emisora (incluye APAGADA). K = silenciar también la radio.
"use strict";
(() => {
  const EMISORAS = [
    { n: "APAGADA" },
    { n: "Digital FM 99.1 · Punta Arenas", logo: ["https://myradioonline.cl/public/uploads/radio_img/radio-digital-fm/play_250_250.webp", "https://digitalfm.cl/wp-content/themes/digitalfm/assets/images/logo-og.jpg"], col: "#005ca9", u: "https://radio.digitalfm.cl:8000/ptaarenas" },
    { n: "Carnaval · Punta Arenas", logo: ["https://myradioonline.cl/public/uploads/radio_img/radio-carnaval/play_250_250.webp", "https://radiocarnaval.cl/wp-content/uploads/2019/10/favicon-webcarnaval.png"], col: "#e11b22", u: "http://sonando.us.digitalproserver.com/carnaval_puntaarenas.aac" },
    { n: "Radio Presidente Ibáñez · Punta Arenas", logo: ["https://cdn.radoxo.com/images/chile/radio-presidente-ibanez.webp?v=1781780401", "https://www.radiopresidenteibanez.cl/web/wp-content/uploads/2026/06/logo_radio.jpeg"], col: "#1d4f91", u: "https://ibanez.servercl.com:8000/ibanez" },
    { n: "Radio Bío-Bío", logo: ["https://upload.wikimedia.org/wikipedia/commons/0/05/Logo_Biob%C3%ADo_Chile.png", "https://myradioonline.cl/public/uploads/radio_img/radio-bio-bio/play_250_250.webp"], col: "#003b73", u: "https://unlimited3-cl.dps.live/biobiosantiago/mp3/icecast.audio" },
    { n: "Radio Cooperativa", logo: ["https://myradioonline.cl/public/uploads/radio_img/radio-cooperativa/play_250_250.webp", "https://infiny.live/uploads/multimedia/2026/03/s_7a862b87fd3e2886943f5ee50ec59b520.png"], col: "#003da5", u: "https://unlimited3-cl.dps.live/cooperativafm/mp3/icecast.audio" },
    { n: "ADN Radio", logo: ["https://static2.mytuner.mobi/media/tvos_radios/298/adn.40bce09f.jpg", "https://images.seeklogo.com/logo-png/48/1/adn-radio-chile-logo-png_seeklogo-484881.png"], col: "#e30613", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/ADNAAC.aac" },
    { n: "Radio Futuro", logo: ["https://envivo.futuro.cl/build/assets/futurochile/img/300x300.png", "https://myradioonline.cl/public/uploads/radio_img/radio-futuro/play_250_250.webp"], col: "#111111", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/FUTUROAAC.aac" },
    { n: "Pudahuel", logo: ["https://static.mytuner.mobi/media/tvos_radios/291/radio-pudahuel.ce4befcb.jpg", "https://upload.wikimedia.org/wikipedia/commons/f/f0/Radio_Pudahuel_Chile_Logo.png"], col: "#d52b1e", u: "http://26673.live.streamtheworld.com/PUDAHUEL_SC" },
    { n: "Radio Corazón", logo: ["https://yt3.googleusercontent.com/oEScbjItdWhXh3K0No7foA1lxipODzF0XrhL8o3YubTTupmtbw1iCYznDrGIjGDNxgD4GGNm1Gs=s900-c-k-c0x00ffffff-no-rj", "https://myradioonline.cl/public/uploads/radio_img/radio-corazon/play_250_250.webp"], col: "#e2001a", u: "https://24503.live.streamtheworld.com/CORAZON_SC" },
    { n: "FM Dos", logo: ["https://static.mytuner.mobi/media/tvos_radios/327/radio-fm2.de2001c8.png", "https://upload.wikimedia.org/wikipedia/commons/5/58/Logo_Radio_FMDos.png"], col: "#e6007e", u: "http://27403.live.streamtheworld.com:3690/FMDOSAAC_SC" },
    { n: "Rock & Pop", logo: ["https://myradioonline.cl/public/uploads/radio_img/rock-pop/play_250_250.webp", "https://upload.wikimedia.org/wikipedia/commons/c/ce/Rockandpop.jpg"], col: "#1a1a1a", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/ROCK_AND_POPAAC_SC" },
    { n: "Radio Imagina", logo: ["https://envivo.radioimagina.cl/build/assets/radioimaginachile/img/300x300.png", "https://upload.wikimedia.org/wikipedia/commons/b/ba/Radio_Imagina_Chile_Logo.png"], col: "#6b2d8b", u: "https://playerservices.streamtheworld.com/api/livestream-redirect/IMAGINA_SC" },
    { n: "Radio Carolina", logo: ["https://myradioonline.cl/public/uploads/radio_img/radio-carolina/play_250_250.webp", "https://upload.wikimedia.org/wikipedia/commons/a/ab/Radio_Carolina_Chile_Logo.png"], col: "#e61d2b", u: "http://stream.zeno.fm/sri2de2qdlivv" },
  ];
  const audio = new Audio(); audio.preload = "none"; audio.volume = 0.55;
  let idx = +(localStorage.getItem("austral_radio") || 1) % EMISORAS.length, sonando = -1, enAuto = false;
  const cartel = document.createElement("div");
  cartel.style.cssText = "position:fixed;top:14%;left:50%;transform:translateX(-50%);font:900 26px 'Arial Black',Arial;color:#ffd84a;text-shadow:0 0 4px #000,2px 2px 0 #000;pointer-events:none;opacity:0;transition:opacity .4s;z-index:50;text-align:center";
  document.body.appendChild(cartel);
  let cartelT = 0;
  // logo de la emisora en un cuadradito (URLs buscadas por Gemini en AI Studio, 10-12-2026; la 2ª es respaldo).
  // Si ninguna carga (sin internet), cuadro del color de la marca con las iniciales.
  const COLORES = ["#c0392b", "#2c6fbb", "#1e8449", "#8e44ad", "#d35400", "#16a085", "#b7950b", "#34495e"];
  const iniciales = (n) => n.split("·")[0].replace(/^Radio\s+/i, "").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 3).toUpperCase();
  function cuadro(i) {
    const e = EMISORAS[i], col = e.col || COLORES[i % COLORES.length];
    const base = `width:64px;height:64px;border-radius:10px;margin:0 auto 6px;box-shadow:0 2px 8px #000a,0 0 0 2px #ffd84a;overflow:hidden;background:`;
    if (!e.u) return `<div style="${base}#222;display:flex;align-items:center;justify-content:center;font-size:30px">📻</div>`;
    const fb = `<div style='width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#fff;font:900 22px Arial Black,Arial;background:${col}'>${iniciales(e.n)}</div>`;
    const urls = e.logo || [];
    if (!urls.length) return `<div style="${base}${col}">${fb}</div>`;
    const sig = urls[1] ? `if(!this.dataset.r){this.dataset.r=1;this.src='${urls[1]}';return;}` : "";
    return `<div style="${base}#fff"><img src="${urls[0]}" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:contain" onerror="${sig}this.outerHTML=&quot;${fb.replace(/"/g, "'")}&quot;"></div>`;
  }
  function mostrar(txt, i = idx) { cartel.innerHTML = cuadro(i) + "📻 " + txt; cartel.style.opacity = 1; clearTimeout(cartelT); cartelT = setTimeout(() => cartel.style.opacity = 0, 2600); }
  function mudo() { return localStorage.getItem("austral_mudo") === "1"; }
  function aplicar() {
    const quiere = enAuto && EMISORAS[idx].u && !mudo() ? idx : -1;
    if (quiere === sonando) return;
    sonando = quiere;
    if (quiere < 0) { audio.pause(); audio.removeAttribute("src"); audio.load(); return; }
    audio.src = EMISORAS[quiere].u;
    audio.play().catch(() => mostrar(EMISORAS[quiere].n + " · sin señal", quiere));
  }
  audio.addEventListener("error", () => { if (sonando >= 0) mostrar(EMISORAS[sonando].n + " · sin señal", sonando); });
  addEventListener("wheel", e => {
    if (!player.car || mapaOn || window.MENU_ABIERTO) return;
    do idx = (idx + (e.deltaY > 0 ? 1 : -1) + EMISORAS.length) % EMISORAS.length; while (EMISORAS[idx].disponible && !EMISORAS[idx].disponible()); // emisoras que se desbloquean (flaitemusica.js)
    localStorage.setItem("austral_radio", idx); mostrar(EMISORAS[idx].n); sonando = -2; aplicar();
  }, { passive: true });
  addEventListener("keydown", e => { if (e.code === "KeyK") setTimeout(() => { sonando = -2; aplicar(); }, 0); });
  setInterval(() => { // detecta subir/bajar del auto
    const a = !!player.car;
    if (a !== enAuto) { enAuto = a; if (a) mostrar(EMISORAS[idx].n); sonando = -2; aplicar(); }
  }, 250);
  setTimeout(() => { for (const e of EMISORAS) if (e.logo) { const im = new Image(); im.referrerPolicy = "no-referrer"; im.src = e.logo[0]; } }, 4000);
  // corte duro: pausa la radio ya mismo (lo llama stopAllGameplayAudio, sonido.js, al arrestarte). No hace falta
  // "restaurar" nada: el setInterval de arriba la vuelve a prender solo si corresponde (quedaste en auto otra vez).
  function detenerForzado() { audio.pause(); sonando = -1; }
  window.RADIO = { EMISORAS, get actual() { return EMISORAS[idx].n; }, detener: detenerForzado };
})();
