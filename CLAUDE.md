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
  `window.ESTILOS_ZONAS` (zonas puntuales pedidas desde el editor) · `arrestoUI.js` secuencia de arresto (esposas/
  prontuario/juez satírico) · `carcel.js` Complejo Penitenciario jugable (Módulo 3) · `fachadas.js` shader PBR
  desde fotos reales. Ver secciones dedicadas más abajo para estas tres.

## Modo editor (flujo con el jugador)
En el juego: O → apuntar → G deja una nota (con Street View del punto) → `data/editor_pedidos.json`. En cada vuelta de
trabajo: leer las notas "pendiente", mirar su Street View, aplicar el cambio (zonas en `estilos_barrios.js`, detalles
en `ciudad_extra.js`, borrar con `game/ediciones.json`) y escribir `estado` y `respuesta`. Ese JSON no se sube a git.

## IA de los NPC
`tools/servidor_editor.py` → `POST /ia/hablar` usa el SDK de Python `anthropic` (modelo `claude-opus-5-5`, effort
low, salida estructurada `{texto, animo}`, fallbacks "default"). Credenciales: `ant auth login` o `ANTHROPIC_API_KEY`;
nunca en el navegador ni en el repo.

## Avance y pendientes
`PLAN.md` es la bitácora técnica (leerla primero). `PIZARRA.md` es la lista de tareas con estado (✅/🟡/⬜/💡), tokens y tiempo: actualizarla al terminar o recibir un pedido. **Registro (obligatorio, ver `registro/README.md`):** antes de commitear, `python tools/chequeo.py` debe decir TODO BIEN; cada tarea lleva su ficha en `registro/` (copiar `registro/PLANTILLA.md`) con el código del commit; `CONEXIONES.md` dice qué otros archivos se pueden romper al tocar uno. Cada tarea terminada se anota también en "Registro de tareas" de BITACORA.md (hora del pedido, hora del commit, resultado ✅/🔁/🩹/↩️/❌/❓, intentos y qué falló); si algo se rompe, se suma a "Puntos débiles". Al pasar una tarea a ✅: moverla a "Ya hecho" con el enlace al commit en GitHub y la sección de BITACORA/PLAN donde quedó cómo se hizo y probó. `BITACORA.md` es el registro por día y hora: después de cada
commit, agregar a mano la sesión (qué se pidió, qué se agregó/arregló) y correr `python tools/bitacora.py`. `AUDITORIA.md` bugs, `HISTORIA.md` guion de misiones (sin aprobar),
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
- Sin marcas ni personas reales imitadas. Nombre/logo/arte: no copiar los de GTA (inspiración de género sí, identidad
  propia); nombres reales de calles/instituciones públicas están bien.
- **2026-12-15: se levantó la regla de "sin violencia gráfica".** Decisión explícita del usuario ("no es un juego
  para niños"). Combate, atropellos, peleas y disparos de Carabineros SÍ pueden tener sangre/heridas visibles — no
  hay que suavizarlos a propósito. Mantener esto al seguir trabajando; no es necesario revisar comentarios viejos
  que digan lo contrario.
- Nunca publicar/mencionar el contenido de `data/editor_pedidos.json`.
- Git: identidad `rorritsss <198687194+rorritsss@users.noreply.github.com>`, trailer
  `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`. **Nunca pushear sin que el usuario lo pida
  explícitamente en ese momento** (commitear localmente sí, sin pedir permiso).

## Fotos de referencia
`referencias/fotos/` (solo local, en `.gitignore`): fotos de lugares, autos y calles para comparar al modelar. `referencias/zonas/` sí va a git.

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
- Colectivos reales (9 líneas, patente amarilla, cartel de tarifa). Micro/interurbano/SAMU: se probó la carrocería
  nueva (bus/sprinter) y se REVIRTIÓ a la vieja a pedido del usuario — no reintentar sin que lo pida.
- El juego arranca directo en 3ª persona, con pantalla de carga estilo GTA (radar) mientras arma el mundo 3D (antes
  partía en 2D). GTAO (oclusión ambiental) corre solo en gráficos ALTOS, por rendimiento.

## Fachadas foto-realistas (`game/fachadas.js`, Fase 1, 2026-12-11/15)
`FACHADAS.deFoto(url, opt)` descarga una foto real y le saca, con un canvas: albedo (más contraste), **normal map
real** (Sobel sobre la luminancia → relieve de molduras), roughness (vidrio brillante donde está oscuro) y emissive
(ventanas cálidas de noche). Cachea por url. Si falla la foto, cae a un material de respaldo liso (nunca rompe).
Se usa pegando la foto como panel sobre un volumen genérico (`extruirConFachada` + `texFachada()` de ventanas
sintéticas en el resto). Patrón ya probado en la Catedral/María Auxiliadora (ver abajo) y pensado para más hitos.

### María Auxiliadora / Catedral de Punta Arenas: historia y estado final — NO TOCAR sin que el usuario lo pida
`buscar("Catedral de Punta Arenas")` es el edificio real (el POI "Maria Auxiliadora" solo es la estatua de al lado).
Se intentó, en orden: (1) panel plano con la foto completa sobre volumen genérico — el usuario lo aceptó un
tiempo, pero esta manzana del centro tiene el edificio pegado a sus vecinos en 5 de 6 bordes (confirmado con
`collideWorld` en varias direcciones), así que **`edgeFrame()` elige el borde por vista despejada real, no por el
más largo** — y su normal `F.nx,F.nz` apunta hacia el CENTROIDE del polígono (adentro), no hacia afuera: si se
reusa ese patrón en otro hito, negar el signo al llamar `despejado()`, no asumir "hacia afuera". (2) Un agente
construyó un volumen con torre separada + foto cortada en franjas (cara por cara) — el usuario lo rechazó dos
veces ("tu agente fue un fracaso"). (3) **Estado final, el que quedó**: se sacó el bloque con foto por completo.
Resulta que el bloque ORIGINAL del proyecto (desde el primer commit) nunca se había borrado — seguía dormido en
`vista3d.js` detrás de un `!map.has(ca)`, sustituido pero no eliminado cuando se agregó el bloque con foto. Es la
iglesia genérica 3D de siempre: nave extruida con fachada de arcos (`texArcos`, blanca con pilastras crema) + torre
aparte (caja + banda + campanario + cúpula cónica + cruz), SIN foto, centrada en el borde más cercano a la plaza.
**Lección:** cuando un bloque "nuevo" reemplaza a uno viejo en este archivo, BORRAR el viejo, no dejarlo dormido
detrás de un `!map.has()` — cuesta encontrarlo de nuevo. No volver a meterle una foto real a este edificio salvo
pedido explícito del usuario.

## Sistemas de combate/policía nuevos (2026-12-15/16 — ver PLAN.md para el detalle completo)
- **Atropellos realistas** (`vida.js`/`game.js`): la víctima sale lanzada según la velocidad real del auto
  (`p.vx/vy`), desliza con fricción y rebote contra `collideWorld`, y recién al pararse empieza a contar el tiempo
  tirado (antes era instantáneo y fijo). Mismo tratamiento para el jugador atropellado (`game.js
  updateCaidoJugador`). Deja sangre en el impacto y otra mancha al terminar de deslizar.
- **Sangre** (`vista3d.js`): `window.sangrar(x,y,fuerza)` agrega un splat a un `InstancedMesh` compartido (`SANGRE`,
  cap 220, FIFO). Se llama desde atropellos, golpes (`pelea.js`), disparos (`heridoJugador`). Textura de sangre
  generada por canvas con PRNG, no un archivo.
- **Animaciones reales de Quaternius** (`personajes.js`, consumidas por `vista3d.js`): el rig trae 43 clips de la
  Universal Animation Library; conectados hoy: `Death01` (caída real, reemplaza el hack viejo de rotar el mesh a la
  fuerza — `userData.caido(on)`), `Hit_Chest`/`Hit_Head` (flinch al recibir golpe/balazo sin caer —
  `userData.herido()`), `Push_Loop` (forcejeo de arresto — `estado("forcejeo")`), `Pistol_Aim_Neutral`/`Pistol_Shoot`
  (Carabinero apuntando/disparando — `estado("apunta")` + `userData.disparo()`). Patrón para "golpe recibido": un
  contador con flanco de subida (`p.heridoN`/`p.disparoN`, o `window.jugadorHeridoN` para el jugador) que quien
  inflige el daño incrementa, y `vista3d.js` detecta el cambio y dispara la animación una vez.
  **GOTCHA importante**: `estado: "sentado"` en cualquier `gente` mapea DIRECTO a la animación de estar sentado
  (`Sitting_Idle_Loop`) sin importar lo que haga `walk()` — no usarlo como placeholder "de pie quieto, lo muevo yo"
  para NPCs custom (pasó en `carcel.js`: toda la población se veía sentada y hundida en el piso). Para eso usar
  `estado: "servicio"` (vida.js lo trata como "no tocar, continue" sin más) + un flag `p.mov` (true mientras se
  mueve de verdad) para que `vista3d.js` anime caminar/parado según corresponda. Quedan sin conectar: `Sitting_Enter/
  Exit` (subir/bajar de auto con animación), `Roll`, `Crouch_*`.
- **Carabinero de a pie** (`gente.js` arquetipo `carabinero`, uniforme verde oliva; `vida.js` mecánica `FOOT`): con
  `buscado > 0`, un carabinero de a pie que te alcanza de cerca y a la vista te agarra — `F` para forcejear (chance
  según `buscado`) o quedarte quieto y que te detengan (`detener()`, multa incluida); si te alejas en vez de
  entregarte, te disparan (probabilidad según distancia). Usa `PELEA.vida`/`PELEA.herir()` (NO tiene su propio hp:
  antes de esto había un `player.hp` separado, se unificó). Si el balazo es grave, termina la persecución y manda al
  hospital, como cualquier pelea. "Se suben al auto y te siguen" no necesitó código nuevo: ya lo hacía el sistema de
  patrullas existente (`patrullar`/`soltarPatrulla`/`aparecerPatrulla`) en cuanto `buscado > 0`.
- **Sonidos reales de Carabineros** (`carabineros.js` + `game/assets/sonido/carabineros/*.mp3`): bocina de escolta,
  bocina para pedir el paso, sirena de persecución — grabaciones reales del usuario, con respaldo sintético si por
  algo no cargan (nunca queda mudo). La sirena de persecución reemplaza en caliente las 2 voces osciladoras una vez
  decodificado el archivo.
- **Prontuario/arresto**: `DELITOS` (vida.js, contadores lifetime: choques/atropellados/muertos/robados,
  persistidos en localStorage) vs. `window.delitosCometidos`/`registrarDelito(tipo,nivel)` (`arrestoUI.js`, array de
  ESTA racha de búsqueda, clasificado "bajo"/"alto", se limpia después de cada audiencia).

## Módulo de arresto (`game/arrestoUI.js`, 2026-12-16) y corte de audio (`sonido.js`)
- `detener()` (vida.js, cuando te atrapa Carabineros) ya no solo teleporta y multa: dispara `ArrestoUI.iniciar()` —
  secuencia de esposas (sello "DETENIDO"/"PILLAO") → pantalla de prontuario estilo "Alerta Máxima" (ficha + lista de
  delitos, revelado uno por uno, Espacio para saltar) → audiencia con un juez satírico con **probabilidad
  invertida**: solo delitos "bajo" → 80% preso; algún delito "alto" → 80% libre. Si sale preso, llama a
  `window.CARCEL.entrar(dias)` (3-6 días). `window.ARRESTO.activo` congela a `player` en `game.js` y el reloj en
  `clima.js` mientras dura la secuencia (no así dentro de la cárcel, que sí es jugable). Teclas de prueba: `F8`
  (simula arresto con delito bajo), `F9` (delito alto).
- `window.stopAllGameplayAudio()` (sonido.js): corte duro (sin rampa) de todos los loops de audio del juego — motor/
  viento/mar/ruedas/tráfico/lluvia/sirena sintética (sonido.js), las 2 voces de sirena real/sintética
  (`CARAB_AUDIO.pararTodo`), y pausa la radio del auto (`RADIO.detener`). Se llama al empezar la secuencia de
  arresto para que nada quede pegado sonando. No hace falta "restaurar" nada: los loops de mezcla recalculan solos
  según el estado real del juego la próxima vuelta.

## Cárcel (`game/carcel.js`, Módulo 3, 2026-12-16)
Complejo Penitenciario de Punta Arenas: NO existe como building en OSM (solo la avenida Circunvalación está
mapeada), así que el recinto se ubicó a mano, 75 m adentro del lado despejado de esa avenida, con coordenadas fijas
en el código (no se recalculan buscando el nombre de la calle). Es un LUGAR MÁS del mundo abierto (no el patrón de
`interiores.js`): el jugador se mueve con el WASD de siempre y choca con muros reales (`agregarSolido`, igual que
`bencineras.js`); la población (reos/gendarmes, arquetipos nuevos en `gente.js`, CERO overoles naranjos) son
objetos comunes de `gente` — `vista3d.js` los anima y dibuja solos. HUD propio con reloj acelerado (1h = 6s),
días de condena, barras vida/energía/respeto. Interacciones con E (dormir/comer/entrenar/hablar), IA de gendarmes
(agarre/forcejeo/captura), dos salidas (cumplir condena o fugarse noqueando a un gendarme por su llave, o forzando
la puerta de visitas). `F10`: teletransporte directo al patio (prueba rápida).
**Gotchas ya encontrados y arreglados** (si se toca este archivo, no repetirlos): (1) el hueco del portón necesita
su PROPIO `agregarSolido` — las hojas visuales del portón no bloquean nada por sí solas; se abre/cierra de verdad
mutando los puntos del polígono (`setPortonSolido`), no solo rotando las hojas. (2) cualquier estructura con
colisión (`agregarSolido`) necesita su geometría VISUAL a juego (paredes + techo) o queda como "muro invisible"
que frena sin que se vea nada ahí. (3) ver el gotcha de `estado: "sentado"` más arriba.

## Debug keys activas
`K` silencia todo. `L` adelanta 3 horas. `U` taparse la cara. `Tab`/rueda del mando = menú de armas. `F8`/`F9`
(`arrestoUI.js`): simular arresto con delito bajo/alto. `F10` (`carcel.js`): teletransporte al patio de la cárcel.

## Vida nocturna (2026-12-17)
- `game/curado.js` (`CURADO`: nivel, caña, shader `ebrio`), `game/adentro.js` (`ADENTRO`: peleas y guardias en interiores),
  `game/noche.js` (`NOCHE`: locales, horario, carta, música, fila, fachadas), `game/noche3d.js` (mobiliario y luces del interior).
- Teclas adentro de un local: B bailar, clic pegar, Q bloquear, F soltarse del guardia.
- Adentro de un edificio la ciudad está en pausa: lo que deba seguir vivo va en `I.update` o en `hudAdentro` (game.js).
- **GOTCHA al medir fps**: revisar `prueba_austral_calidad` antes de comparar. En ALTOS (2) el GTAO baja a la mitad los fps.
- **GOTCHA**: la gente con `ia:{}` no tiene `recuerdos`.

## Identidad artística (2026-12-17)
- Paleta y letra: usar `GRABADO.PAL` y `var(--letra)` en todo lo nuevo; nada de Arial Black ni cajas negras planas.
- `game/grabado.js` (dibujo) y `game/arte.js` (`ARTE`, `FOTO`). `ARTE.forzarAurora = true` muestra la aurora para probar.
- Con `FOTO.on` el mundo está quieto y `vista3d.js` usa `FOTO.cam`.
- **GOTCHA**: las casas de menos de 260 m² no se dibujan con `b.h`, sino con los pisos del estilo del barrio.

## Protagonista y extranjeros (2026-12-18)
- El jugador es **Yonleixton Maikeljakson**, colombiano de Cali sin papeles, con deudas en Cali y en Punta Arenas: `game/yonleixton.js` (`PROTA`).
- Humor entre chilenos y extranjeros: tallas picantes sí, insultos racistas u odio no.
- Apps nuevas del celular: empujar a `CELULAR.APPS` un objeto con `pintar($cel)` y `tecla(code)`.
- **GOTCHA**: el mapa grande tapa todo (z-index 30) y mientras está abierto no se dibuja el 3D (`game.js`, `if (!mapaOn)`).
- **GOTCHA**: los autos con patente especial no pueden ir instanciados (el atlas de patentes es solo chileno): ver `instanciable` en `autos3d.js`.

## Música flaite (2026-12-18)
- `game/flaitemusica.js`: temas en `game/assets/musica_flaite/` + `lista.json`. **Los mp3 están en `.gitignore`: nunca subirlos** (derechos de autor).
- Emisoras que se desbloquean: objeto en `RADIO.EMISORAS` con `disponible()`; radio.js las salta si devuelve false.

## Zonas (2026-12-18)
- `game/zonas.js` (`ZONAS`): Norte / Centro / Sur. Límites = listas de puntos `LIM_NORTE` (Río de las Minas) y `LIM_SUR` (Independencia + Salvador Allende), editables a mano. `ZONAS.en(x, y)`, `ZONAS.deBarrio(nombre)`, `ZONAS.listar()`; cada barrio de `MAP.barrios` recibe `b.zona`.
- **Tecla X = modo desarrollador** (`ZONAS.dev`): todo lo que sea "de atrás" (caminos de peatones, etc.) se debe mostrar ahí, nunca al jugador normal. No se activa con el editor (O), modo foto, mapa, celular ni menús (`window.EDITOR_ON` lo pone `editor.js`).
- `game/caminos_dev.js` (`CAMINOS_DEV`): con X pinta en 3D veredas (amarillo), cruces (celeste), esquinas (verde) y errores (rojo) con las mismas funciones de `vida.js`; `CAMINOS_DEV.resumen(x, y, radio)` mide sin dibujar. Para sumar filas al panel de X: `ZONAS.dev.filas.push(fila => html)`.
- `game/dron_dev.js` (`DRON`): con X y luego J, cámara libre tipo espectador (WASD, ratón, Espacio/Shift, Ctrl, rueda, Enter baja al jugador ahí). `vista3d.js` usa `DRON.cam` como `FOTO.cam`, pero el mundo sigue andando.
- Peatones (`vida.js`): en las esquinas solo cruces derechos (`opcionesCruce`), esperan el verde (estado `"semaforo"`, `verdePeaton`), `ajustarVereda` los saca de los edificios. `p.asustado` (huye 4,5 s o más) corre hasta perderse y se borra solo cuando el jugador ya no lo ve (`loVes`), nunca a la vista.
- **GOTCHA**: al editar con Python, abrir con `newline=""`: si no, cambia los saltos de línea de todo el archivo.
- Plan: trabajar por zona (primero el Centro/Plaza): caminos de peatones por vereda, cruces con semáforo, plazas con gente paseando.
