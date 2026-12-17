// Complejo Penitenciario de Punta Arenas (Módulo 3) — prototipo jugable estilo Hard Time III.
// Dirección real: Av. Circunvalación / Gral. Ramón Cañas Montalva 2080. El edificio NO existe como polígono en los
// datos de OpenStreetMap que trae map.js (solo la AVENIDA está mapeada, como calle). Se tomó un tramo real de
// "Avenida Circunvalación General Ramón Cañas Montalva" (confirmado buscando el nombre exacto en M.roads) y se
// desplazó el recinto 75 m hacia el lado despejado de esa avenida (se comprobó con un script aparte que ese lado
// no tiene edificios OSM ni otras calles en ~90 m a la redonda, a diferencia del lado opuesto que es residencial
// denso). Las coordenadas de abajo ya están resueltas a mano (no se recalculan en tiempo real buscando el nombre
// de la calle: así no depende de que M.roads conserve exactamente este tramo si el mapa se regenera).
//
// Arquitectura: la cárcel es UN LUGAR MÁS del mundo abierto (no usa el patrón de interiores.js). El jugador se
// mueve con el WASD de siempre (game.js) y choca con los muros reales (agregarSolido, igual que bencineras.js);
// la población (reos/gendarmes) son objetos comunes del array `gente` de vida.js, así que vista3d.js los anima y
// dibuja solos. Este módulo solo administra: el reloj acelerado de la condena, el HUD, las interacciones (E) y
// la IA simple de gendarmes (parecida a FOOT/updateCarabinerosPie de vida.js, pero sin armas de fuego).
"use strict";
(() => {
  // ---------------------------------------------------------------- 1) Ubicación y geometría del recinto
  // Punto medio de un tramo real de Av. Circunvalación Gral. Ramón Cañas Montalva: [-1734.5,-2417.3]..[-1801.8,-2270.1]
  const ROAD_MX = -1768.15, ROAD_MY = -2343.7;
  const ux = -0.41580356314133265, uy = 0.9094544501397374;   // eje largo, paralelo a la avenida
  const nx = -0.9094544501397374, ny = -0.41580356314133265;  // eje corto, de la avenida hacia adentro del recinto
  const ANG = Math.atan2(uy, ux);
  const HL = 65, HW = 45; // medio largo / medio ancho del recinto (130 x 90 m)
  const Cx = ROAD_MX + nx * 75, Cy = ROAD_MY + ny * 75; // centro del recinto, 75 m adentro de la avenida
  const L2W = (s, t) => [Cx + ux * s + nx * t, Cy + uy * s + ny * t];
  const W2L = (x, y) => { const dx = x - Cx, dy = y - Cy; return [dx * ux + dy * uy, dx * nx + dy * ny]; };
  const GATE = L2W(0, -HW);                 // portón, en medio del muro que da a la avenida
  const GATE_OUT = L2W(0, -HW - 9);         // afuera, del lado de la calle
  const PATIO_IN = L2W(0, -18);             // punto de entrada al patio, para teletransportes
  // "tu celda" (primera celda del pabellón): coordenada local (-62.5, 25), la MISMA que usa la litera visual más
  // abajo (`s - 2.5, ..., 25` con s=-60 para i=0) — antes este punto estaba 6.5 m del mueble real (en el aire, cerca
  // del WC), así que el aviso "dormir en la litera" podía aparecer parado donde no había nada que ver.
  const CELDA1 = L2W(-62.5, 25);
  const VISITA_PTO = L2W(35, -40);          // puerta de visitas (forzar fuga)
  const PESAS_PTO = L2W(-42, -12);
  const COMEDOR_PTO = L2W(20, 28);
  const SILLAS_PTOS = [L2W(15, 0), L2W(-25, 8)];

  // limpia cualquier edificio OSM cuyo centro caiga dentro del recinto (igual que bencineras.js con las estaciones)
  const RECINTO_POLY = [L2W(-HL, -HW), L2W(HL, -HW), L2W(HL, HW), L2W(-HL, HW)];
  function pipLocal(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  for (const b of blds) { if (!b.p.length) continue; if (pipLocal(b.cx, b.cy, RECINTO_POLY)) { b.p = []; b.h = 0; } }

  // ---------------------------------------------------------------- 2) Colisión real (muros + pabellones)
  const G = 1.1; // grosor de muro
  const muroS = (s0, s1, t) => [L2W(s0, t - G / 2), L2W(s1, t - G / 2), L2W(s1, t + G / 2), L2W(s0, t + G / 2)];
  const muroT = (s, t0, t1) => [L2W(s - G / 2, t0), L2W(s + G / 2, t0), L2W(s + G / 2, t1), L2W(s - G / 2, t1)];
  const MP = 5.5; // medio ancho del hueco del portón
  agregarSolido(muroS(-HL - G, -MP, -HW), 5.2, { jail: 1 });           // muro frontal, izq del portón
  agregarSolido(muroS(MP, HL + G, -HW), 5.2, { jail: 1 });              // muro frontal, der del portón
  agregarSolido(muroS(-HL - G, HL + G, HW), 5.2, { jail: 1 });          // muro de fondo
  agregarSolido(muroT(-HL, -HW - G, HW + G), 5.2, { jail: 1 });         // muro lateral izquierdo
  agregarSolido(muroT(HL, -HW - G, HW + G), 5.2, { jail: 1 });          // muro lateral derecho
  // el hueco del portón (de -MP a MP) quedaba SIN colisión ninguna: las hojas del portón (gateL/gateR, más abajo)
  // son solo visuales, nunca se registraron como sólido — se podía caminar derecho a través del portón "cerrado"
  // en cualquier momento, sin forzar nada. Sólido aparte para ese tramo, que se abre/cierra de verdad junto con las
  // hojas visuales (setPortonSolido, llamado desde abrirPorton/cerrarPorton).
  const gateSolido = agregarSolido(muroS(-MP, MP, -HW), 5.2, { jail: 1, puerta: true });
  const GATE_POLY_CERRADO = gateSolido.p.map(pt => pt.slice());
  const GATE_POLY_ABIERTO = GATE_POLY_CERRADO.map(([px, py]) => [px + 9000, py + 9000]); // lejos: pushOut nunca encuentra colisión ahí
  function setPortonSolido(abierto) { gateSolido.p = abierto ? GATE_POLY_ABIERTO : GATE_POLY_CERRADO; }
  // pabellón de celdas: abierto hacia el patio (t=14), muros en los otros 3 lados
  agregarSolido(muroS(-64, -14, 43), 4, { jail: 1 });
  agregarSolido(muroT(-64, 14, 43), 4, { jail: 1 });
  agregarSolido(muroT(-14, 14, 43), 4, { jail: 1 });
  // comedor: abierto hacia el patio (t=14), muros en los otros 3 lados
  agregarSolido(muroS(-10, 62, 43), 4, { jail: 1 });
  agregarSolido(muroT(-10, 14, 43), 4, { jail: 1 });
  agregarSolido(muroT(62, 14, 43), 4, { jail: 1 });

  // ---------------------------------------------------------------- 3) Visual 3D (vista3d llama a window.EXTRAS3D)
  let gateL = null, gateR = null; // hojas del portón: se abren en fuga()/liberado()
  (window.EXTRAS3D = window.EXTRAS3D || []).push(({ THREE, scene, H, registrar, MATS_LAMP }) => {
    const std = (o) => new THREE.MeshStandardMaterial(o);
    const hormigon = std({ color: "#aeada6", roughness: 0.92 });
    const hormigonOsc = std({ color: "#8d8c86", roughness: 0.95 });
    const metal = std({ color: "#3a3e42", roughness: 0.55, metalness: 0.6 });
    const metalOsc = std({ color: "#1c1f22", roughness: 0.5, metalness: 0.6 });
    const alambre = std({ color: "#cfd2d6", roughness: 0.4, metalness: 0.7 });
    const madera = std({ color: "#6b5236", roughness: 0.85 });
    const colchon = std({ color: "#3a5f8a", roughness: 0.9 });
    const blanco = std({ color: "#e7e6e0", roughness: 0.5 });
    const luzTecho = std({ color: "#fff", emissive: "#ffe9b8", emissiveIntensity: 0.5 }); MATS_LAMP && MATS_LAMP.push(luzTecho);

    const g = new THREE.Group(); const y0 = H(Cx, Cy);
    g.position.set(Cx, y0, Cy); g.rotation.y = -ANG;
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

    // ---- piso del patio (losa de hormigón)
    add(new THREE.PlaneGeometry(HL * 2 - 2, HW * 2 - 2).rotateX(-Math.PI / 2), hormigon, 0, 0.03, 0).receiveShadow = true;

    // ---- muro perimetral (4 paños, con el hueco del portón) + alambre de púas arriba
    const ALTO = 5.2, ESP = 1.0;
    const panio = (s0, s1, t) => { const w = s1 - s0; add(box(w, ALTO, ESP), hormigonOsc, (s0 + s1) / 2, ALTO / 2, t); };
    panio(-HL, -MP, -HW); panio(MP, HL, -HW); panio(-HL, HL, HW);
    add(box(ESP, ALTO, HW * 2), hormigonOsc, -HL, ALTO / 2, 0);
    add(box(ESP, ALTO, HW * 2), hormigonOsc, HL, ALTO / 2, 0);
    // púas: una línea de pequeños rombos inclinados sobre cada paño del muro
    for (const [s0, s1, t, vertical] of [[-HL, -MP, -HW, 0], [MP, HL, -HW, 0], [-HL, HL, HW, 0], [-HW, HW, -HL, 1], [-HW, HW, HL, 1]]) {
      const n = Math.max(2, Math.round((s1 - s0) / 3.2));
      for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n;
        const x = vertical ? t : s, z = vertical ? s : t;
        const pua = add(box(0.9, 0.09, 0.09), alambre, x, ALTO + 0.18, z); pua.rotation.y = vertical ? Math.PI / 2 + 0.6 : 0.6; pua.castShadow = false; }
    }
    // portón vehicular/peatonal: dos hojas metálicas con rejilla simple (líneas horizontales)
    { const hojaW = MP - 0.3, hojaH = 3.6;
      const hoja = () => { const grp = new THREE.Group();
        add(box(0.12, hojaH, ESP + 0.1), metalOsc, 0, 0, 0, grp);
        for (let k = -2; k <= 2; k++) add(box(hojaW, 0.1, ESP + 0.12), metal, hojaW / 2, k * hojaH / 5, 0, grp);
        return grp; };
      gateL = hoja(); gateL.position.set(-0.12, hojaH / 2, -HW); g.add(gateL);
      gateR = hoja(); gateR.position.set(0.12, hojaH / 2, -HW); gateR.rotation.y = Math.PI; g.add(gateR);
    }
    // 4 garitas en las esquinas (torre simple + techo)
    for (const [s, t] of [[-59, -40], [59, -40], [59, 40], [-59, 40]]) {
      const base = add(box(2.6, 4.4, 2.6), hormigon, s, 2.2, t);
      const cab = add(box(3.1, 1.9, 3.1), blanco, s, 5.35, t);
      add(new THREE.ConeGeometry(2.5, 1.3, 4), hormigonOsc, s, 6.9, t).rotation.y = Math.PI / 4;
      for (const dz of [-1, 1]) add(new THREE.PlaneGeometry(1.0, 1.0), std({ color: "#1a2630", roughness: 0.2 }), s, 5.35, t + dz * 1.56);
    }

    // ---- pesas / barra de dominadas (patio)
    { const [bx, bz] = W2L(...PESAS_PTO);
      const barra = (x, z) => { add(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 10), metal, x, 0.9, z).rotation.z = Math.PI / 2;
        for (const s2 of [-1, 1]) add(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), metalOsc, x + s2 * 0.68, 0.9, z); };
      barra(bx - 2.2, bz); barra(bx, bz);
      // marco de dominadas
      const marco = new THREE.Group(); marco.position.set(bx + 3, 0, bz);
      add(box(0.12, 2.3, 0.12), metal, -1.1, 1.15, 0, marco); add(box(0.12, 2.3, 0.12), metal, 1.1, 1.15, 0, marco);
      add(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), metal, 0, 2.3, 0, marco).rotation.z = Math.PI / 2; g.add(marco);
      for (const [x, z] of [[bx - 6, bz + 4], [bx + 6, bz - 3]]) { add(box(1.6, 0.4, 0.5), madera, x, 0.2, z); } // bancas sueltas
    }
    for (const [x, z] of [[8, -16], [-8, 12], [30, 0]]) add(box(1.6, 0.4, 0.5), madera, x, 0.2, z); // más bancas en el patio

    // ---- sillas/escobas del patio (objetos improvisados recogibles — mango marcado, geometría simple)
    for (const pto of SILLAS_PTOS) { const [sx, sz] = W2L(...pto);
      add(box(0.45, 0.45, 0.45), madera, sx, 0.22, sz); add(box(0.45, 0.04, 0.45), madera, sx, 0.47, sz); }

    // paredes del pabellón de celdas y del comedor: antes SOLO existían como colisión (agregarSolido más arriba),
    // sin ninguna geometría visible — eran paredes literalmente invisibles que frenaban al jugador en mitad del
    // patio sin que se viera nada ahí. Mismas coordenadas (s0,s1,t)/(s,t0,t1) que esos `agregarSolido`, para que
    // colisión y visual coincidan exactamente. Con techo plano simple, para que se lean como edificio y no como
    // paredes sueltas flotando.
    const paredS = (s0, s1, t, alto = 3.4) => add(box(s1 - s0, alto, 0.3), hormigonOsc, (s0 + s1) / 2, alto / 2, t);
    const paredT = (s, t0, t1, alto = 3.4) => add(box(0.3, alto, t1 - t0), hormigonOsc, s, alto / 2, (t0 + t1) / 2);
    const techo = (s0, s1, t0, t1, alto = 3.4) => add(box(s1 - s0 + 0.6, 0.2, t1 - t0 + 0.6), hormigon, (s0 + s1) / 2, alto + 0.1, (t0 + t1) / 2);
    paredS(-64, -14, 43); paredT(-64, 14, 43); paredT(-14, 14, 43); techo(-64, -14, 14, 43); // pabellón de celdas
    paredS(-10, 62, 43); paredT(-10, 14, 43); paredT(62, 14, 43); techo(-10, 62, 14, 43);    // comedor

    // ---- pabellón de celdas (6 celdas abiertas hacia el patio)
    for (let i = 0; i < 6; i++) { const s = -60 + i * 8;
      add(box(0.9, 2.3, 2.6), madera, s - 2.5, 1.15, 25, g); // litera (bloque simplificado: 2 camas apiladas)
      add(box(2.6, 0.18, 0.9), madera, s - 2.5, 0.75, 25.6, g);
      add(box(1.6, 0.14, 0.7), colchon, s - 2.5, 0.9, 25.6, g); add(box(1.6, 0.14, 0.7), colchon, s - 2.5, 1.95, 25.6, g);
      add(new THREE.CylinderGeometry(0.22, 0.26, 0.38, 12), blanco, s + 2, 0.19, 36, g); // WC simplificado
      add(box(0.5, 0.05, 0.4), blanco, s + 2, 0.5, 35.6, g);
      if (i === 0) add(box(0.06, 0.4, 2.2), metal, s - 4, 1.2, 30, g); // reja lateral de la celda marcada
    }

    // ---- comedor (mesas largas en dos filas)
    for (let i = 0; i < 4; i++) { const s = 0 + i * 12;
      add(box(1.1, 0.8, 7), madera, s, 0.4, 24); add(box(0.4, 0.4, 7), madera, s - 0.9, 0.2, 24); add(box(0.4, 0.4, 7), madera, s + 0.9, 0.2, 24);
      for (const k of [-3, -1, 1, 3]) add(box(0.4, 0.03, 0.3), metal, s + (k % 2 ? 0.75 : -0.75), 0.82, 24 + k); // "bandejas"
      add(box(1.1, 0.8, 7), madera, s, 0.4, 36);
    }

    // ---- caseta de visitas (donde se fuerza la puerta)
    { const [vx, vz] = W2L(...VISITA_PTO);
      add(box(5, 3.4, 4), hormigon, vx, 1.7, vz);
      const puerta = add(box(0.12, 2.1, 1.1), metalOsc, vx - 2.1, 1.05, vz - 2.05); puerta.castShadow = false;
    }
    g.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); });
    registrar(g, Cx, Cy, 750);
  });

  // ---------------------------------------------------------------- 4) Población (reos + gendarmes)
  // Objetos normales de `gente` (vida.js): se animan y dibujan solos (vista3d.js). Estado "servicio" es un estado
  // seguro de vida.js para peds sin vereda asignada (hace "continue" sin tocarlos ANTES de la lógica de vereda que
  // requeriría p.r — ver investigación de este módulo): lo usamos como "estoy en pausa, muévanme yo mismo" para
  // todos los reos/gendarmes, y actualizamos x/y/a/walk a mano en nuestro propio update(dt), que corre SIEMPRE
  // después de vida.js en la misma cadena (carcel.js se carga al final de index.html).
  // OJO: NO usar "sentado" para esto — vida.js también lo trata como seguro (fuerza walk=0 y continue), pero
  // personajes.js (animaciones Quaternius, agregado esta misma sesión) mapea literalmente "sentado" a la animación
  // de estar sentado (Sitting_Idle_Loop) sin importar lo que haga walk() — por eso toda la población se veía
  // sentada todo el rato, deslizándose por el suelo en esa pose. "servicio" no tiene ningún mapeo especial en
  // personajes.js, así que camina/para normal según el flag p.mov (ver patrullar/deambular más abajo).
  const POBLACION = [];
  function crearNPC(tipo, s, t, extra) {
    const [x, y] = L2W(s, t);
    const p = Object.assign({ x, y, a: 0, estado: "servicio", walk: 0, timer: 0, mov: false,
      ropa: GENTE.vestir(tipo), evento: true, ia: {}, spd: tipo === "gendarme" ? 1.15 : 1.05,
      _jail: true, _tipo: tipo, _home: [x, y], _safeX: x, _safeY: y, _pausaT: 1 + Math.random() * 2 }, extra || {});
    gente.push(p); POBLACION.push(p); return p;
  }
  const GENDARMES = [
    crearNPC("gendarme", 0, 0, { _ruta: [[-40, -20], [30, -20], [30, 5], [-40, 5]], _ri: 0 }),
    crearNPC("gendarme", 0, 0, { _ruta: [[-58, 17], [-18, 17]], _ri: 0 }),
    crearNPC("gendarme", 0, 0, { _ruta: [[2, 17], [50, 17]], _ri: 0 }),
    crearNPC("gendarme", 0, 0, { _ruta: [[-10, -38], [30, -38]], _ri: 0 }),
  ].map((p, i) => { const [x, y] = L2W(...p._ruta[0]); p.x = x; p.y = y; p._safeX = x; p._safeY = y; return p; });
  const REOS_HOME = [[-45, -14], [-44, -18], [-20, -10], [0, -5], [20, -10], [-10, 20], [30, 20], [-35, 24], [10, 30], [40, 5]];
  const NOMBRES_REOS = ["El Flaco", "El Pulga", "El Negro", "El Tati", "El Huaso", "El Troncal", "El Colo", "El Rengo", "El Chico Soto", "El Mañungo"];
  const REOS = REOS_HOME.map(([s, t], i) => crearNPC("reo", s, t, { _home2: [s, t], nombre: NOMBRES_REOS[i], _wander: 6 + Math.random() * 4 }));
  const FRASES_REOS = [
    "¿Tiene un cigarro, compadre?", "Cuente los días con los dedos, a mí ya se me acabaron los dedos.",
    "Yo aquí adentro ya soy otro hombre... igual de pelado, pero otro.", "No se meta con el de la litera de arriba, ronca pero pega fuerte.",
    "El rancho de hoy día está más malo que ayer, y eso que ayer estaba malo.", "Afuera me esperan... creo.",
    "¿Usted también está por desórdenes? Aquí todos estamos por 'desórdenes'.", "Cuando salga me voy derechito a la Costanera a tomar aire.",
    "Shh... ahí viene el gendarme, haga como que entrena.", "Dicen que si te portas bien, hasta te dejan ver las noticias.",
  ];

  // ---------------------------------------------------------------- 5) Estado de la condena
  let dentro = false, diasTotales = 0, dias = 0, horaC = 8;
  let vidaMostrada = 100, energia = 70, respeto = 30;
  let entrenPerm = 0, armaTempT = 0;
  let tieneLlave = false, forzandoT = 0;
  let grab = null, grabT = 0;
  const dialogoT = new WeakMap();
  window.FUERZA_EXTRA = 1;
  function recalcFuerza() { window.FUERZA_EXTRA = 1 + entrenPerm + (armaTempT > 0 ? 0.35 : 0); }

  function enCelda1(f, r = 7) { return Math.hypot(f.x - CELDA1[0], f.y - CELDA1[1]) < r; }
  function dentroDelRecinto(f) { const [s, t] = W2L(f.x, f.y); return Math.abs(s) < HL + 3 && Math.abs(t) < HW + 3; }

  // ---------------------------------------------------------------- 6) HUD
  const $h = document.createElement("div");
  $h.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:4;display:none;font:bold 13px Arial;color:#fff;text-align:center;text-shadow:0 0 4px #000;pointer-events:none;background:#0d0f12cc;border-radius:8px;padding:8px 18px;min-width:260px";
  document.body.appendChild($h);
  const barra = (pct, col) => `<div style="width:120px;height:7px;background:#0008;border-radius:4px;overflow:hidden;display:inline-block;vertical-align:middle;margin:0 4px"><div style="height:100%;width:${Math.max(0, Math.min(100, pct))}%;background:${col}"></div></div>`;
  function pintarHUD() {
    if (!dentro) { $h.style.display = "none"; return; }
    $h.style.display = "block";
    const hh = Math.floor(horaC) % 24, mm = Math.floor((horaC % 1) * 60);
    const libre = hh >= 8 && hh < 20;
    const diaActual = Math.max(1, diasTotales - dias + 1);
    vidaMostrada = window.PELEA ? PELEA.vida : vidaMostrada;
    $h.innerHTML = `COMPLEJO PENITENCIARIO · DÍA ${diaActual} DE ${diasTotales}<br>` +
      `<span style="color:#ffd84a">${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}</span> · ` +
      `<span style="color:${libre ? "#9fe07a" : "#ff8a5a"}">${libre ? "PATIO LIBRE" : "ENCIERRO EN CELDA"}</span><br>` +
      `VIDA${barra(vidaMostrada, vidaMostrada > 40 ? "#6fd36a" : "#e0483a")} ENERGÍA${barra(energia, "#6ea8ff")} RESPETO${barra(respeto, "#e8c84a")}`;
  }

  // aviso flotante "E interactuar" sobre el punto más cercano (igual patrón que el resto del juego: posición de
  // pantalla vía VISTA3D.proyectar, con reserva 2D si la cámara 3D todavía no está lista)
  const $av = document.createElement("div");
  $av.style.cssText = "position:fixed;display:none;z-index:5;transform:translate(-50%,-100%);background:#0d0f12dd;border-radius:6px;padding:5px 10px;font:bold 14px Arial;color:#fff;white-space:nowrap;pointer-events:none;box-shadow:0 3px 10px #0008";
  document.body.appendChild($av);
  function proy(x, y, h) { return (view && window.VISTA3D && VISTA3D.proyectar) ? VISTA3D.proyectar(x, y, h) : [SX(x), SY(y) - 30]; }
  function pintarAviso(pto, texto) {
    if (!pto) { $av.style.display = "none"; return; }
    const sp = proy(pto[0], pto[1], 1.9); if (!sp) { $av.style.display = "none"; return; }
    $av.innerHTML = `<span style="background:#ffd84a;color:#111;border-radius:4px;padding:1px 6px;margin-right:6px">E</span>${texto}`;
    $av.style.left = sp[0] + "px"; $av.style.top = sp[1] + "px"; $av.style.display = "block";
  }

  // ---------------------------------------------------------------- 7) Entrar / salir
  function reiniciarPoblacion() {
    for (const p of GENDARMES) { p.estado = "servicio"; p.mov = false; p.hp = undefined; const [x, y] = L2W(...p._ruta[0]); p.x = p._safeX = x; p.y = p._safeY = y; p._ri = 0; p._llaveSoltada = false; }
    for (const p of REOS) { p.estado = "servicio"; p.mov = false; p.hp = undefined; const [x, y] = L2W(...p._home2); p.x = p._safeX = x; p.y = p._safeY = y; }
    grab = null; grabT = 0; tieneLlave = false; forzandoT = 0; llaveEnSuelo = null;
  }
  function entrar(diasNuevos) {
    const d = Math.max(1, diasNuevos | 0);
    if (dentro) { dias += d; diasTotales += d; } else { dias = d; diasTotales = d; horaC = 8; }
    dentro = true; window.CARCEL.dentro = true;
    if (window.ARRESTO) ARRESTO.activo = false; // por si acaso: adentro se juega, no es una cutscene
    player.car = null; player.x = PATIO_IN[0]; player.y = PATIO_IN[1]; player.a = ANG + Math.PI / 2;
    buscado = 0; buscadoT = 0;
    flash("COMPLEJO PENITENCIARIO", "#ff8a5a"); sub(`Entras con una condena de <b class="am">${d} día${d === 1 ? "" : "s"}</b>.`, 4);
  }
  function abrirPorton(cb) { if (window.SND) SND.puerta(true); setPortonSolido(true);
    if (gateL && gateR) { gateL.rotation.y = -1.85; gateR.rotation.y = Math.PI + 1.85; } if (cb) setTimeout(cb, 10); }
  function cerrarPorton() { setPortonSolido(false); if (gateL && gateR) { gateL.rotation.y = 0; gateR.rotation.y = Math.PI; } }
  function salir(x, y) { dentro = false; window.CARCEL.dentro = false; player.x = x; player.y = y; reiniciarPoblacion(); recalcFuerza();
    setTimeout(cerrarPorton, 2500); }
  function liberado() { abrirPorton(); flash("CONDENA CUMPLIDA — EN LIBERTAD", "#9fe07a"); sub("Sales del complejo. Que no se repita.", 5);
    salir(GATE_OUT[0], GATE_OUT[1]); }
  function fuga() { abrirPorton(); flash("¡FUGA!", "#ff4a3a"); sub("Te arrancaste del Complejo Penitenciario.", 4);
    buscado = Math.max(buscado, 4); buscadoT = 40;
    if (window.registrarDelito) registrarDelito("FUGA DE RECINTO PENITENCIARIO", "alto");
    salir(GATE_OUT[0], GATE_OUT[1]);
  }
  function capturado(motivo) { dias += 1; diasTotales += 1; sub(motivo, 3); flash("TE PILLARON", "#ff8a5a"); if (window.SND) SND.puerta(false);
    player.x = CELDA1[0]; player.y = CELDA1[1]; grab = null; grabT = 0; respeto = Math.max(0, respeto - 4);
  }
  let llaveEnSuelo = null;

  // ---------------------------------------------------------------- 8) Interacciones (E)
  function objetivoCercano() {
    const f = player;
    if (!player.car) {
      if (dentro && enCelda1(f, 6)) return { tipo: "dormir", pto: CELDA1, txt: "dormir en la litera" };
      if (dentro && Math.hypot(f.x - COMEDOR_PTO[0], f.y - COMEDOR_PTO[1]) < 9) return { tipo: "comer", pto: COMEDOR_PTO, txt: "comer en el comedor" };
      if (dentro && Math.hypot(f.x - PESAS_PTO[0], f.y - PESAS_PTO[1]) < 7) return { tipo: "entrenar", pto: PESAS_PTO, txt: "entrenar (+fuerza, -energía)" };
      if (dentro && llaveEnSuelo && Math.hypot(f.x - llaveEnSuelo[0], f.y - llaveEnSuelo[1]) < 2.2) return { tipo: "llave", pto: llaveEnSuelo, txt: "tomar la llave" };
      if (dentro && tieneLlave && Math.hypot(f.x - GATE[0], f.y - GATE[1]) < 8) return { tipo: "fugaLlave", pto: GATE, txt: "abrir el portón con la llave" };
      if (dentro && dias <= 0 && Math.hypot(f.x - GATE[0], f.y - GATE[1]) < 8) return { tipo: "salida", pto: GATE, txt: "salir (condena cumplida)" };
      for (const pto of SILLAS_PTOS) if (dentro && Math.hypot(f.x - pto[0], f.y - pto[1]) < 2.4) return { tipo: "silla", pto, txt: "tomar silla improvisada" };
      if (dentro && Math.hypot(f.x - VISITA_PTO[0], f.y - VISITA_PTO[1]) < 3) return { tipo: "forzar", pto: VISITA_PTO, txt: "forzar la puerta (mantén E)" };
      let best = null, bd = 2.3;
      for (const p of REOS) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < bd) { bd = d; best = p; } }
      if (best) return { tipo: "hablar", pto: [best.x, best.y], txt: "hablar", npc: best };
    }
    return null;
  }
  function accion(obj) {
    switch (obj.tipo) {
      case "dormir": {
        energia = 100; horaC = 8; dias = Math.max(0, dias - 1); respeto = Math.min(100, respeto + 1);
        if (window.SND) SND.puerta(false);
        if (dias <= 0) { sub("Amaneces por última vez acá adentro.", 3); setTimeout(liberado, 1200); }
        else sub(`Amaneces. Quedan <b class="am">${dias} día${dias === 1 ? "" : "s"}</b>.`, 3);
        break; }
      case "comer": energia = Math.min(100, energia + 25); if (window.PELEA) PELEA.vida = Math.min(100, PELEA.vida + 8);
        sub("Comes el rancho de la cárcel. Ni tan malo.", 2.5); break;
      case "entrenar": if (energia < 12) { sub("Estás muy cansado para entrenar.", 2); break; }
        energia = Math.max(0, energia - 15); entrenPerm = Math.min(0.6, entrenPerm + 0.03); recalcFuerza();
        sub("Entrenas en el patio. Pegas un poco más fuerte.", 2.5); if (window.SND) SND.golpe(); break;
      case "silla": armaTempT = 25; recalcFuerza(); sub("Tomas una silla improvisada. Por un rato pegas más fuerte.", 2.5); break;
      case "llave": tieneLlave = true; llaveEnSuelo = null; sub("Tomas la llave del gendarme caído.", 2.5); flash("¡LLAVE!", "#ffd84a"); break;
      case "fugaLlave": fuga(); break;
      case "salida": liberado(); break;
      case "hablar": { const p = obj.npc, t = dialogoT.get(p) || 0; if (performance.now() < t) break; dialogoT.set(p, performance.now() + 4000);
        sub(`<b class="az">${p.nombre}:</b> "${FRASES_REOS[Math.random() * FRASES_REOS.length | 0]}"`, 3); break; }
    }
  }
  addEventListener("keydown", e => {
    if (e.code !== "KeyE" || e.repeat || window.MENU_ABIERTO || !dentro && !objetivoCercano()) return;
    const obj = objetivoCercano(); if (!obj || obj.tipo === "forzar") return; // "forzar" se maneja sostenido, abajo
    e.stopImmediatePropagation(); accion(obj);
  });

  // ---------------------------------------------------------------- 9) F10: ir directo al patio (prueba rápida)
  addEventListener("keydown", e => {
    if (e.code !== "F10" || e.repeat || window.MENU_ABIERTO) return;
    e.preventDefault();
    if (!dentro) entrar(1); else { player.car = null; player.x = PATIO_IN[0]; player.y = PATIO_IN[1]; flash("TELETRANSPORTADO AL PATIO", "#ffd84a"); }
  });

  // ---------------------------------------------------------------- 10) IA de la población + lógica de la condena
  // Solo dejamos que un ped mío esté en "servicio" (mi IA propia), "pelea" (lo maneja pelea.js solo, no necesita
  // vereda) o "caido" (lo maneja vida.js solo, tampoco necesita vereda). Cualquier OTRO estado (p.ej. "huye",
  // "mira"/"graba" por EVENTO() de combate cerca, etc.) terminaría en el camino de vereda real de vida.js
  // (anclarPeaton/quitarPeaton), que puede teletransportarlo a una vereda de la ciudad o borrarlo del array
  // `gente` — así que lo revertimos ANTES de que llegue a pasar (este update corre siempre después del de vida.js).
  function safe(p) {
    if (!gente.includes(p)) gente.push(p); // nunca debe desaparecer: se auto-repone igual, por si acaso
    if (p.estado !== "servicio" && p.estado !== "pelea" && p.estado !== "caido") {
      if (p.hp !== undefined && p.hp <= 0) { p.estado = "servicio"; p.mov = false; p.walk = 0; } // quedó K.O.: que no "arranque", solo descansa donde cayó
      else { p.estado = "servicio"; p.mov = false; p.x = p._safeX; p.y = p._safeY; p.walk = 0; }
    }
    if (p.estado === "caido" && p.hp <= 0 && !p._contado) { p._contado = true; respeto = Math.min(100, respeto + (p._tipo === "gendarme" ? 8 : 4)); }
  }
  // p.mov: vista3d.js solo anima el ciclo de caminar para estado "servicio" cuando p.mov es verdadero (si no, queda
  // de pie quieto) — hay que ponerlo a mano cada cuadro, no es automático por mover x/y.
  function patrullar(p, dt) {
    const wp = p._ruta[p._ri]; const [wx, wy] = L2W(wp[0], wp[1]);
    const d = Math.hypot(wx - p.x, wy - p.y);
    if (p._pausaT > 0) { p._pausaT -= dt; p.mov = false; return; }
    if (d < 1.4) { p._ri = (p._ri + 1) % p._ruta.length; p._pausaT = 1 + Math.random() * 2; p.mov = false; return; }
    p.mov = true;
    const v = 1.15; p.a = Math.atan2(wy - p.y, wx - p.x); p.x += (wx - p.x) / d * v * dt; p.y += (wy - p.y) / d * v * dt; p.walk += dt * v * 4.5;
    const h = collideWorld(p.x, p.y, 0.4); if (h) { p.x += h[0]; p.y += h[1]; }
    p._safeX = p.x; p._safeY = p.y;
  }
  function deambular(p, dt) {
    p._pausaT -= dt;
    if (!p._wx || Math.hypot(p._wx - p.x, p._wy - p.y) < 0.6 || p._pausaT <= 0) {
      if (p._pausaT > 0) { p.mov = false; return; } // sigue parado
      const [hx, hy] = L2W(...p._home2), ang = Math.random() * Math.PI * 2, r = Math.random() * p._wander;
      p._wx = hx + Math.cos(ang) * r; p._wy = hy + Math.sin(ang) * r; p._pausaT = 2 + Math.random() * 5;
      p.mov = false; return;
    }
    p.mov = true;
    const d = Math.hypot(p._wx - p.x, p._wy - p.y), v = 0.75;
    p.a = Math.atan2(p._wy - p.y, p._wx - p.x); p.x += (p._wx - p.x) / d * v * dt; p.y += (p._wy - p.y) / d * v * dt; p.walk += dt * v * 4.5;
    const h = collideWorld(p.x, p.y, 0.4); if (h) { p.x += h[0]; p.y += h[1]; }
    p._safeX = p.x; p._safeY = p.y;
  }
  function jugadorSospechoso() {
    const hh = horaC % 24, libre = hh >= 8 && hh < 20;
    if (!libre && !enCelda1(player, 7)) return true;
    if (window.PELEA && PELEA.rival) return true;
    if (armaTempT > 0) return true;
    return false;
  }
  function gendarmesIA(dt) {
    if (grab) {
      const p = grab, d = Math.hypot(p.x - player.x, p.y - player.y); grabT -= dt; p.forcejeo = true; p.mov = false;
      if (d > 4.5) { grab = null; p.forcejeo = false; p._chaseT = 5; } // se te escapó por ahora: te persigue un rato
      else if (grabT <= 0) { p.forcejeo = false; capturado("Un gendarme te sorprendió fuera de tu celda."); }
      return;
    }
    for (const p of GENDARMES) {
      p.forcejeo = false;
      if (p.estado === "pelea" || p.estado === "caido") { // te está peleando o está K.O.: no patrulla
        if (p.estado === "caido" && p.hp <= 0 && !p._llaveSoltada) { p._llaveSoltada = true; llaveEnSuelo = [p.x, p.y]; sub("Al gendarme se le cayó la llave.", 3); }
        continue;
      }
      if (p._chaseT > 0) { p._chaseT -= dt; const d = Math.hypot(player.x - p.x, player.y - p.y);
        if (d < 2.6 && aLaVista(p.x, p.y, player.x, player.y)) { grab = p; grabT = 2.6; p.mov = false; sub(`<b class="az">Gendarme:</b> "¡Alto ahí! ¡Quieto!" — <b>F</b> forcejear, o quédate quieto`, 2.5); flash("¡TE AGARRARON!", "#ff8a5a"); continue; }
        if (d > 0.1) { p.mov = true; const v = 1.5; p.a = Math.atan2(player.y - p.y, player.x - p.x); p.x += (player.x - p.x) / d * v * dt; p.y += (player.y - p.y) / d * v * dt; p.walk += dt * v * 4.5;
          const h = collideWorld(p.x, p.y, 0.4); if (h) { p.x += h[0]; p.y += h[1]; } p._safeX = p.x; p._safeY = p.y; } else p.mov = false;
        continue;
      }
      patrullar(p, dt);
      if (dentro && jugadorSospechoso()) { const d = Math.hypot(player.x - p.x, player.y - p.y);
        if (d < 10 && aLaVista(p.x, p.y, player.x, player.y)) { p._chaseT = 8; }
      }
    }
  }
  addEventListener("keydown", e => { if (e.code !== "KeyF" || e.repeat || !grab || window.MENU_ABIERTO) return;
    const p = grab, chance = 0.5; grab = null;
    if (Math.random() < chance) { sub("Te zafaste del agarre.", 2.5); flash("¡TE ZAFASTE!", "#9fe07a"); p._chaseT = 4; }
    else { sub("No pudiste zafarte.", 2); capturado("Te redujo un gendarme."); } });

  function forzarPuerta(dt) {
    const cerca = Math.hypot(player.x - VISITA_PTO[0], player.y - VISITA_PTO[1]) < 3;
    const visto = GENDARMES.some(p => p.estado !== "caido" && Math.hypot(p.x - player.x, p.y - player.y) < 14 && aLaVista(p.x, p.y, player.x, player.y));
    if (dentro && cerca && !player.car && keys["KeyE"] && !visto) {
      forzandoT += dt; if (forzandoT === dt && window.SND) SND.puerta(false);
      if (forzandoT >= 3.5) { forzandoT = 0; fuga(); }
    } else forzandoT = Math.max(0, forzandoT - dt * 2);
  }

  function update(dt) {
    for (const p of POBLACION) safe(p);
    for (const p of REOS) { if (p.estado === "pelea" || p.estado === "caido" || p === grab) continue; deambular(p, dt); }
    gendarmesIA(dt);
    if (!dentro) { pintarHUD(); $av.style.display = "none"; return; }
    horaC = (horaC + dt / 6) % 24;
    armaTempT = Math.max(0, armaTempT - dt); recalcFuerza();
    if (energia < 100 && Math.random() < dt * 0.02) energia = Math.min(100, energia + 1); // descansa de a poco parado
    forzarPuerta(dt);
    pintarHUD();
    const obj = objetivoCercano();
    pintarAviso(obj ? obj.pto : null, obj ? obj.txt : "");
  }
  const _vidaUpd = window.VIDA.update;
  window.VIDA.update = (dt) => { _vidaUpd(dt); update(dt); };

  window.CARCEL = { dentro: false, entrar };
})();
