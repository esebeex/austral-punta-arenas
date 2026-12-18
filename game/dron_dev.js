// dron_dev.js — Cámara dron / modo espectador del MODO DESARROLLADOR (X, después J). Vuela libre por el mapa,
// atraviesa paredes y el mundo sigue vivo (peatones, autos, semáforos). Sirve para revisar y arreglar cosas: con el
// dron puesto, el modo editor (O) apunta hacia donde mira el dron. vista3d.js usa DRON.cam igual que FOTO.cam.
// Controles: W A S D mover hacia donde miras · ratón mirar (clic para atrapar el ratón) · Espacio subir · Shift bajar
// · Ctrl rápido · rueda velocidad · Enter bajar al jugador aquí · J o Esc salir.
(function () {
  const W = window;
  const D = W.DRON = { on: false, vel: 18, cam: { x: 0, y: 40, z: 0, yaw: 0, pitch: -0.8, fov: 60 } };
  const tec = {};
  const PASAN = new Set(["KeyX", "KeyO", "KeyG", "F1", "F2", "F3", "F4", "F5", "F11", "F12"]); // siguen llegando al juego
  const MUEVE = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "Space", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight"]);
  const suelo = (x, z) => (typeof heightAt === "function" ? heightAt(x, z) : 0);

  const $h = document.createElement("div");
  $h.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:6;display:none;pointer-events:none;padding:10px 18px;border-radius:14px;background:linear-gradient(120deg,#1a0f24ee,#0b1a26ee);box-shadow:0 10px 30px #000a,inset 0 0 0 1px #ffffff22;color:#f4e9d2;font:500 13px/1.6 var(--letra,Bahnschrift,sans-serif);text-align:center;white-space:nowrap";
  document.body.append($h);
  const $mira = document.createElement("div");
  $mira.style.cssText = "position:fixed;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;border:2px solid #5fd0ff;box-shadow:0 0 10px #5fd0ff;z-index:6;display:none;pointer-events:none";
  document.body.append($mira);
  const k = (t) => `<b style="color:#f5c518">${t}</b>`;
  function pintar() {
    const c = D.cam;
    $h.innerHTML = `<div style="font:800 12px var(--letra);letter-spacing:3px;background:linear-gradient(90deg,#5fd0ff,#a259ff,#f5c518);-webkit-background-clip:text;background-clip:text;color:transparent">DRON · MODO ESPECTADOR</div>`
      + `${k("WASD")} mover · ${k("ratón")} mirar (clic) · ${k("Espacio")}/${k("Shift")} subir/bajar · ${k("Ctrl")} rápido · ${k("rueda")} velocidad ${D.vel.toFixed(0)} m/s · ${k("Enter")} bajar aquí · ${k("J")} salir`
      + `<div style="opacity:.7">altura ${(c.y - suelo(c.x, c.z)).toFixed(0)} m · ${c.x.toFixed(0)}, ${c.z.toFixed(0)}</div>`;
  }

  D.abrir = function () {
    if (D.on || !W.VISTA3D || typeof view === "undefined" || !view) return;
    const r = VISTA3D.rayo(), f = player.car || player;
    Object.assign(D.cam, { x: f.x - Math.cos(Math.atan2(r.d[2], r.d[0])) * 25, z: f.y - Math.sin(Math.atan2(r.d[2], r.d[0])) * 25,
      y: suelo(f.x, f.y) + 30, yaw: Math.atan2(r.d[2], r.d[0]), pitch: -0.75 });
    D.fov0 = VISTA3D._dbg().camera.fov; D.cam.fov = D.fov0;
    D.on = true; for (const c in tec) tec[c] = false;
    $h.style.display = $mira.style.display = "block"; pintar();
    if (typeof flash === "function") flash("DRON · J para salir", "#5fd0ff");
  };
  D.cerrar = function () {
    if (!D.on) return; D.on = false;
    const cam = W.VISTA3D && VISTA3D._dbg().camera; if (cam && D.fov0 && cam.fov !== D.fov0) { cam.fov = D.fov0; cam.updateProjectionMatrix(); }
    $h.style.display = $mira.style.display = "none";
    if (document.pointerLockElement) document.exitPointerLock();
  };
  D.bajar = function () { // deja al jugador (a pie) en el suelo bajo el dron
    if (player.car) { if (typeof flash === "function") flash("Bájate del auto para usar esto", "#ff7a6a"); return; }
    const c = D.cam; let x = c.x, y = c.z;
    for (let i = 0; i < 4; i++) { const h = collideWorld(x, y, 0.5); if (!h) break; x += h[0] * 1.1; y += h[1] * 1.1; }
    if (inSea(x, y)) { if (typeof flash === "function") flash("Ahí es mar", "#ff7a6a"); return; }
    player.x = x; player.y = y; if ("vx" in player) { player.vx = 0; player.vy = 0; }
    D.cerrar(); if (typeof flash === "function") flash("Jugador movido aquí", "#9fe07a");
  };

  addEventListener("keydown", e => {
    if (W.ESCRIBIENDO || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    if (!D.on) {
      if (e.code === "KeyJ" && !e.repeat && W.ZONAS && ZONAS.dev && ZONAS.dev.on && !W.EDITOR_ON && !(typeof mapaOn !== "undefined" && mapaOn) && !W.MENU_ABIERTO && !(W.FOTO && FOTO.on)) { e.stopImmediatePropagation(); D.abrir(); }
      return;
    }
    if (W.EDITOR_ON && e.code !== "KeyJ" && !MUEVE.has(e.code)) return; // con el editor abierto, sus teclas funcionan
    if (e.ctrlKey && !MUEVE.has(e.code)) return;
    if (PASAN.has(e.code)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    tec[e.code] = true; if (e.repeat) return;
    if (e.code === "KeyJ" || e.code === "Escape") D.cerrar();
    else if (e.code === "Enter") D.bajar();
  }, true);
  addEventListener("keyup", e => { if (tec[e.code]) { tec[e.code] = false; if (D.on) e.stopImmediatePropagation(); } }, true);
  for (const ev of ["mousedown", "mouseup", "click", "contextmenu", "wheel"]) addEventListener(ev, e => {
    if (!D.on || (e.target && /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))) return;
    e.stopImmediatePropagation();
    if (ev === "click" && !document.pointerLockElement) document.body.requestPointerLock?.()?.catch?.(() => {});
    if (ev === "wheel") { D.vel = Math.max(3, Math.min(250, D.vel * (e.deltaY > 0 ? 0.85 : 1.18))); pintar(); }
  }, true);
  addEventListener("mousemove", e => {
    if (!D.on) return; e.stopImmediatePropagation(); if (!document.pointerLockElement) return;
    D.cam.yaw += e.movementX * 0.0022; D.cam.pitch = Math.max(-1.55, Math.min(1.4, D.cam.pitch - e.movementY * 0.0022));
  }, true);

  let t0 = performance.now(), pintT = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - t0) / 1000); t0 = t;
    if (!D.on) return;
    if (!(W.ZONAS && ZONAS.dev && ZONAS.dev.on) || (typeof mapaOn !== "undefined" && mapaOn) || typeof view === "undefined" || !view) { D.cerrar(); return; }
    const c = D.cam, v = D.vel * (tec.ControlLeft || tec.ControlRight ? 3 : 1) * dt;
    const a = (tec.KeyW ? 1 : 0) - (tec.KeyS ? 1 : 0), l = (tec.KeyD ? 1 : 0) - (tec.KeyA ? 1 : 0), u = (tec.Space ? 1 : 0) - (tec.ShiftLeft || tec.ShiftRight ? 1 : 0);
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    c.x += (cy * cp * a - sy * l) * v; c.z += (sy * cp * a + cy * l) * v; c.y += (sp * a + u) * v;
    c.y = Math.max(suelo(c.x, c.z) + 0.6, Math.min(900, c.y));
    if ((pintT -= dt) <= 0) { pintT = 0.25; pintar(); }
  }
  requestAnimationFrame(loop);
})();
