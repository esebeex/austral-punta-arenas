// Estado "curado": los tragos (locales nocturnos, casino, restoranes) suben CURADO.nivel (0-100) y baja solo con el rato.
// - Vista: doble visión, balanceo, ondas y colores corridos. El shader es uno solo (CURADO.GLSL) y lo usan la gradación de
//   color de la calle (vista3d.js), el postproceso de los locales (noche3d.js) y el envoltorio de interiores (vista3d.js).
// - Cuerpo: los controles llegan tarde, caminas chueco, puedes tropezar y el volante se te va.
// - Con 100 se te apaga la tele: despiertas en la Plaza a la mañana siguiente, con menos plata y con caña.
"use strict";
(() => {
  const C = window.CURADO = { nivel: 0, cana: 0, t: 0, k: 0, apagando: false };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // fuerza del efecto (0-1), suavizada para que el trago "pegue" de a poco
  C.fuerza = () => C.k;
  C.GLSL = `
    vec3 ebrio(sampler2D tx, vec2 uv, float k, float t) {
      vec2 c = uv - 0.5; float r = length(c), g = sin(t * 0.7) * 0.055 * k;
      c = mat2(cos(g), -sin(g), sin(g), cos(g)) * c; c *= 1.0 - 0.08 * k - 0.035 * k * sin(t * 1.1);
      uv = c + 0.5 + k * 0.011 * vec2(sin(uv.y * 7.0 + t * 1.6), cos(uv.x * 6.0 + t * 1.3));
      vec2 d = k * 0.02 * vec2(sin(t * 0.9), 0.35 * cos(t * 0.6)), ca = c * r * k * 0.035;
      vec3 a = vec3(texture2D(tx, uv + d + ca).r, texture2D(tx, uv + d).g, texture2D(tx, uv + d - ca).b);
      vec3 b = vec3(texture2D(tx, uv - d + ca).r, texture2D(tx, uv - d).g, texture2D(tx, uv - d - ca).b);
      vec3 col = mix(a, b, 0.5 * smoothstep(0.0, 0.25, k));
      vec3 s = vec3(0.0); for (int i = 1; i <= 4; i++) s += texture2D(tx, uv - c * r * k * 0.05 * float(i)).rgb;   // bordes borrosos
      col = mix(col, s * 0.25, k * smoothstep(0.12, 0.6, r) * 0.8);
      float l = dot(max(col, 0.0), vec3(0.2126, 0.7152, 0.0722));
      return mix(vec3(l), col, 1.0 + 0.35 * k) * mix(vec3(1.0), vec3(1.08, 1.0, 0.92), k);
    }`;

  // ---------------------------------------------------------------- medidor
  const $m = document.createElement("div");
  $m.style.cssText = "position:fixed;left:322px;bottom:19px;z-index:4;width:190px;display:none;font:bold 12px Arial;color:#fff;text-shadow:0 0 4px #000;pointer-events:none";
  const $negro = document.createElement("div");
  $negro.style.cssText = "position:fixed;inset:0;z-index:30;background:#000;opacity:0;pointer-events:none;transition:opacity 1.4s;display:flex;align-items:center;justify-content:center;font:900 34px 'Arial Black',Arial;color:#ffd84a;letter-spacing:2px;text-align:center";
  document.body.append($m, $negro);
  const NOMBRES = [[85, "Curado como tagua"], [65, "Curado"], [42, "Entonado"], [18, "Alegrito"], [0, "Un traguito"]];
  C.nombre = () => NOMBRES.find(x => C.nivel >= x[0])[1];
  let pintado = "";
  function pintar() {
    const ver = C.nivel > 1 || C.cana > 0, txt = C.nivel > 1 ? "🍺 " + C.nombre() : "🤕 Con caña (come algo)", w = Math.round(C.nivel > 1 ? C.nivel : C.cana / 1.5);
    const k = ver + txt + w; if (k === pintado) return; pintado = k;
    $m.style.display = ver ? "block" : "none";
    $m.innerHTML = `${txt}<div style="height:8px;border-radius:5px;background:#0008;overflow:hidden;margin-top:3px;box-shadow:0 0 0 2px #0006"><div style="height:100%;width:${w}%;background:linear-gradient(90deg,#ffd84a,#ff8a1a,#e0366f);transition:width .4s"></div></div>`;
  }

  // ---------------------------------------------------------------- tomar, comer, bajar
  const dicho = {};
  C.tomar = (n) => {
    if (C.apagando) return; C.nivel = Math.min(100, C.nivel + n); C.cana = 0;
    if (window.SND) SND.caja();
    for (const [min, txt] of [[85, "Te cuesta enfocar. <b>Mejor una agüita.</b>"], [65, "El piso se mueve, y no es el viento."], [42, "Te pusiste cariñoso con todo el mundo."], [18, "Se te calentó el cuerpo."]])
      if (C.nivel >= min) { if (!dicho[min]) { dicho[min] = 1; setTimeout(() => window.sub && sub(txt, 3), 1600); } break; }
    if (C.nivel >= 100) apagar();
  };
  C.bajar = (n) => { C.nivel = Math.max(0, C.nivel - n); C.cana = Math.max(0, C.cana - n * 4); };
  function apagar() { // se te apagó la tele
    C.apagando = true; $negro.textContent = ""; $negro.style.opacity = 1;
    setTimeout(() => {
      if (window.INTERIOR && INTERIOR.dentro) INTERIOR.sacar(START.x, START.y);
      if (window.CASINO && CASINO.dentro) CASINO.salir();
      const c = player.car; if (c) { c.vx = c.vy = 0; c.parked = true; player.car = null; }
      if (window.viajeActual && window.viajeActual() && typeof cancelarViaje === "function") cancelarViaje("Te quedaste dormido. Viaje cancelado.");
      player.x = START.x; player.y = START.y; player.estado = null; player.vx = player.vy = 0;
      const perdida = Math.min(20000, Math.round(dinero * 0.2)); dinero -= perdida; guardar();
      if (window.CLIMA) CLIMA.hora = 8.5;
      C.nivel = 0; C.cana = 150; for (const k in dicho) delete dicho[k];
      $negro.textContent = "SE TE APAGÓ LA TELE";
      setTimeout(() => { $negro.style.opacity = 0; C.apagando = false;
        sub(`Despertaste en la Plaza a las 08:30, con caña${perdida ? ` y <b class="am">${fmt(perdida)}</b> menos` : ""}. Nadie te quiere contar qué pasó.`, 7); }, 2400);
    }, 1500);
  }

  // ---------------------------------------------------------------- cuerpo: lo llaman game.js, interiores.js y casino.js
  let mx = 0, my = 0, vol = 0, tropT = 0;
  C.paso = (x, y, dt) => { // dirección de avance: llega con retraso y se va de lado
    const k = C.k; if (k < 0.02) { mx = x; my = y; return [x, y]; }
    const f = Math.min(1, dt * (14 - 11 * k)); mx += (x - mx) * f; my += (y - my) * f;
    const s = (Math.sin(C.t * 1.3) + 0.6 * Math.sin(C.t * 2.9 + 1)) * 0.42 * k;
    if (view) look.yaw += (Math.sin(C.t * 0.83) + 0.5 * Math.sin(C.t * 1.9)) * 0.28 * k * dt;
    return [mx - my * s, my + mx * s];
  };
  C.volante = (s, dt) => { const k = C.k; if (k < 0.02) { vol = s; return s; }
    vol += (s - vol) * Math.min(1, dt * (12 - 9.5 * k)); return Math.max(-1, Math.min(1, vol + Math.sin(C.t * 1.15) * 0.3 * k)); };
  C.tropezar = (dt, corriendo) => { // solo en la calle, si vas corriendo muy curado
    if ((tropT -= dt) > 0 || !corriendo || C.k < 0.55 || Math.random() > dt * 0.22 * C.k) return;
    tropT = 8; player.estado = "caido"; player.fall = player.a; player.vx = Math.cos(player.a) * 2.5; player.vy = Math.sin(player.a) * 2.5; player.timer = 1.9; player.sangrado = true;
    if (window.SND) SND.golpe(); flash("¡TE FUISTE DE HOCICO!", "#ff8a1a");
  };

  let ant = performance.now();
  function cuadro(now) {
    requestAnimationFrame(cuadro); const dt = Math.min(0.1, (now - ant) / 1000); ant = now; C.t += dt;
    if (!C.apagando) { C.nivel = Math.max(0, C.nivel - dt * 0.33); C.cana = Math.max(0, C.cana - dt); } // 100 → 0 en unos 5 min (4 horas del juego)
    if (C.nivel < 5) for (const k in dicho) delete dicho[k];
    const meta = Math.max(ss(12, 95, C.nivel), C.cana > 0 ? 0.1 : 0); C.k += (meta - C.k) * Math.min(1, dt * 0.8); if (C.k < 0.004 && !meta) C.k = 0;
    const cv2 = document.getElementById("c"); // vista desde arriba (2D): se mece el lienzo
    if (cv2) cv2.style.transform = C.k > 0.02 && !view ? `rotate(${(Math.sin(C.t * 0.7) * 3 * C.k).toFixed(2)}deg) scale(${(1 + 0.08 * C.k).toFixed(3)})` : "";
    pintar();
  }
  requestAnimationFrame(cuadro);
})();
