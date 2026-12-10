# CLAUDE.md — Austral (juego de Punta Arenas)

Guía para Claude Code (y cualquiera) que trabaje en este proyecto.

## Qué es
Juego web de mundo abierto, **original** (no usar nombres, arte ni música de GTA ni de otros juegos), sobre el mapa
real de Punta Arenas. Vanilla JS + Three.js r170 (CDN, importmap en `game/index.html`). Sin build: se edita y se recarga.

## Cómo correrlo
- `abrir.bat` → `tools/servidor_juego.py` (estático, **sin caché**, 127.0.0.1:8765) + `tools/servidor_editor.py`
  (127.0.0.1:8766: modo editor y conversación con IA).
- Probar SIEMPRE en una pestaña aparte `http://127.0.0.1:8765/index.html?prueba=N`; respaldar/restaurar las claves
  `austral_*` de localStorage (son la partida del jugador). Las globales de `game.js` se pueden manejar desde la consola
  (`player`, `cars`, `gente`, `setView(n)`, `buscado`, `dinero`...).
- Después de cada edición, verificar sintaxis: `node -e "new Function(require('fs').readFileSync('game/X.js','utf8'))"`
  (para módulos, quitar las líneas `import`). Un `sed` mal hecho ya rompió el juego: verificar siempre.

## Coordenadas
Metros. x = este, y/z = sur, origen Plaza Muñoz Gamero (-53.16260, -70.90810).
`x = (lon - lon0) * cos(lat0) * 111320`, `z = -(lat - lat0) * 110540`.

## Archivos (game/)
- `map.js` (generado por `tools/armar_mapa.py`: calles, 57 mil edificios, POIs, barrios, árboles, DEM) y `lejano.js`.
- `game.js` núcleo 2D: grilla, tráfico (grafo `GN`/`OUT`), física del auto, cámaras, mapa. Scripts clásicos con
  globales compartidas; el orden de carga está en `index.html`.
- `vista3d.js` (módulo) toda la vista 3D: terreno, calles, edificios por material/barrio, autos (CAR_TYPES + tuning
  `c.mod`, `c.modV++` reconstruye), personas, cielo/clima, marcadores (`window.MARCADORES`), letreros
  (`window.LETREROS`), marcas de derrape (`window.MARCAS`), objetos de misiones (`window.OBJETOS_MISION`).
- `personajes.js` (módulo) personas Quaternius con ropa pintada en shader (zonas + "holgar") y animaciones.
- `vida.js` peatones, celular "Ruta Austral" (viajes), menú de interacción, Carabineros (persecución).
- `policia.js` testigos/denuncias/rastro estilo GTA VI · `pelea.js` vida, combos, bloqueo (Q) · `combate.js` golpes
  · `armas.js` palo/pala/martillo/cuchillo + rueda (Tab) · `ia.js` comportamiento y chat con IA de los NPC.
- `choques.js` conductores que reclaman · `derrape.js` marcas + carreras callejeras · `tuning.js` talleres y flaites
  · `pololos.js` app "Muro Austral" (fletes, leña, muralla) · `casino.js`/`casino3d.js` Casino Dreams
  · `super.js` supermercados · `tienda.js` kioscos · `radio.js` radios online · `mapa.js` mapa con zoom y GPS
  · `celular.js` pantalla de inicio del celular (↑ / cruceta arriba; apps Ruta Austral, Muro Austral, GPS)
  · `gente.js` arquetipos de peatones (tradicional, cuico, flaite, curaito, operario, turista) por barrio y hora, con
  diálogos propios · `fiscaliza.js` controles (regla de 3 s), Carabineros que advierten, Seguridad Ciudadana
  · `puntos.js` íconos del minimapa y del mapa grande (talleres, gomerías, bencineras, ropa, Dreams, Plaza, Mercado,
  fiscalización, objetivo) + tiendas de ropa · `caminos_ripio.js` marca prolongaciones de ripio/tierra (`r.ripio`)
  · `transito.js` reacciones y bocinas · `interiores.js`/`interiores3d.js` casas y locales por dentro
  · `mando.js` PS4/DualSense (elige el mando que se mueve; `window.GLIFO(boton, tecla)` y evento `modoinput` para
  avisos que cambian entre teclado y mando) · `bencineras.js` · `dreams.js` · `costanera_noche.js`
  · `clima.js` · `sonido.js` (Web Audio procedural) · `editor.js` modo editor (O) · `ciudad_extra.js` detalles de la
  ciudad (monumentos, paraderos, placas, plazas) · `estilos_barrios.js` colores/materiales por barrio y
  `window.ESTILOS_ZONAS` (zonas puntuales pedidas desde el editor).

## Modo editor (flujo con el jugador)
En el juego: O → apuntar → G deja una nota (con Street View del punto) → `data/editor_pedidos.json`. En cada vuelta de
trabajo: leer las notas "pendiente", mirar su Street View, aplicar el cambio (zonas en `estilos_barrios.js`, detalles
en `ciudad_extra.js`, borrar con `game/ediciones.json`) y escribir `estado` y `respuesta`. Ese JSON no se sube a git.

## IA de los NPC
`tools/servidor_editor.py` → `POST /ia/hablar` usa el SDK de Python `anthropic` (modelo `claude-opus-5-5`, effort
low, salida estructurada `{texto, animo}`, fallbacks "default"). Credenciales: `ant auth login` o `ANTHROPIC_API_KEY`;
nunca en el navegador ni en el repo.

## Avance y pendientes
`PLAN.md` es la bitácora (leerla primero). `AUDITORIA.md` bugs, `HISTORIA.md` guion de misiones (sin aprobar),
`CIUDAD_AVANCE.md` detalles de la ciudad.

## Sistemas recientes (ver PLAN.md, iteraciones h-l)
- Taller estilo GTA (`tuning.js`): categorías → piezas → variantes con vista previa en vivo, barras de estadísticas y
  cámara orbital (`window.TALLER_CAM`). La física del tuning entra por `perfilAuto` (frenos, transmisión, turbo,
  suspensión, neumáticos). Gomerías = talleres con `gomeria: true` (solo Reparar + Ruedas).
- Física por superficie y vehículo en `game.js` (`PERFIL_AUTO`, `SUPERFICIES`, `superficieEn`, `suspension`).
- Árboles procedurales de Magallanes en `vista3d.js` (`geoArbol`, viento en shader, 2 LOD, `ARBOLES.otono`).
- Gráficos: sombra alineada a texeles, GTAO (calidad media/alta), bloom con umbral HDR, F2 cambia calidad.
- Avisos: `flash()` = letrero chico arriba; `tinte(color)` = borde de pantalla (rojo atropello/daño, verde Carabineros).
- Baliza de objetivo (`updateBaliza`) = mismo objetivo que el GPS, el minimapa y el celular.
- Con un menú abierto (`window.MENU_ABIERTO`) el mando manda flechas/Enter/Escape y Enter no baja del auto.

## Reglas
- Fidelidad a Punta Arenas: comparar con Street View antes de modelar un lugar.
- Rendimiento: medir fps (meta ≥ 50); usar InstancedMesh/fusión de geometrías; LOD por distancia.
- Nada de violencia gráfica (la gente cae y huye). Sin marcas ni personas reales imitadas.

## Investigación (Google AI Studio)
- `para_ai_studio/` paquete y LEEME del chat de investigación en AI Studio (Gemini + búsqueda de Google).
- `investigacion/` fichas de modelado ya investigadas (01 = calle Errázuriz). Usarlas al modelar; validar en Street View lo marcado como estimado.

- `game/carabineros.js`: audio policial posicional, balizas por estado (`c.balizaEstado`), sector rojo de búsqueda (`CARAB_MAPA`), medidor de detección (`window.DETEC`).
- `game/calle.js`: Errázuriz nocturno, poses callejeras (`p.pose`, `p.prop`), humo, bicicletas (`window.BICI`), gancho `window.POSES3D` desde vista3d.

## Modelado 3D con Sculta
- Skill `sculta` + CLI (`npm install -g sculta-3d@0.4.6 --ignore-scripts`; github.com/wrong-nebula/sculta). Usarla para modelos duros: vehículos,
  mobiliario, monumentos geométricos, máquinas. No sirve para personas, árboles ni terreno.
- Fuentes en `tools/sculta/X.sculta`; compilar con `sculta eval --strict --scene --out X.glb --render X.png X.sculta` y MIRAR el PNG antes de usarlo.
- Z hacia arriba, metros, frente hacia +X. Las listas solo aceptan `range()`; para posiciones sueltas usar `at=[(x,y,z), ...]`.
- Integración: copiar el .glb a `game/modelos/vehiculos/` y agregarlo a `CAMION` en `vista3d.js`. Se fusiona por NOMBRE de material (`pintura`, `vidrio`, `negro`, `cromo`, `foco`, `tras`, `balA`, `balB`, `aluminio`...); las piezas con material `goma` son solo de la vista previa (las ruedas las pone el juego).
- Ojo con 0.4.6: no existe `%` ni `rings=` en `torus`, aunque la skill los mencione.

## Autos (desde 2026-12-10)
- Modelos: `game/carroceria.js` (medidas reales por tipo). Dibujo: `game/autos3d.js`. Manejo y choques: `game/fisica.js`. Estacionados: `game/estacionados.js`. Subir/robar: `game/robo.js`.
- Para ajustar una forma usa `game/estudio.html`, no el juego. Una normal nula o un NaN en la geometría deja un cuadrado negro en pantalla (lo esparce el bloom).
- En `fisica.js` la velocidad se devuelve con el rumbo nuevo: quien llama debe hacer `c.a += c.av * dt`.
- Campos del auto: `golpes`, `puerta`, `cerrado`, `vidrioRoto`, `alarmaT`, `puenteT`, `robado`, `encargo`, `estac`. Reparar = `golpes = []` y subir `modV`.
