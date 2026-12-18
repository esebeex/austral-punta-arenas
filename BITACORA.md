# Bitácora de Austral (Punta Arenas)

Registro ordenado de **qué se hizo, cuándo y cuánto**, para detectar rápido si un cambio rompió el juego.
Horas de Chile (UTC−3). El detalle técnico de cada sistema está en `PLAN.md` y `CLAUDE.md`.

## Dónde está todo
| Qué | Dónde |
|---|---|
| Repo principal | `rorritsss/austral-punta-arenas` (GitHub de Rorro). `esebeex` es colaborador y sube por pull request |
| Copia de Seba | `esebeex/austral-punta-arenas` (su `main` viejo del 10 dic quedó como rama `main-antiguo`) |
| Música flaite (mp3) | Solo en el PC de Seba, en `game/assets/musica_flaite/`. No va a GitHub (derechos de autor); sin ella suena el ritmo sintético |
| Fotos de referencia | `referencias/fotos/` (117 fotos, 43 MB). Solo en el PC de Seba, no van a GitHub (son de internet) |
| Notas privadas del editor | `data/editor_pedidos.json`, nunca se sube |

**Para jugar:** `abrir.bat` y abrir http://127.0.0.1:8765/index.html (para probar sin tocar tu partida: `index.html?prueba=1`).
**Quién hizo qué:** todos los commits salen a nombre de `rorritsss` (así está configurado el proyecto). En el registro de abajo, 🏠 = hecho en el PC de Rorro y 💻 = hecho en el PC de Seba.

## Qué es cada .md del proyecto
| Archivo | Para qué sirve | ¿Se sigue actualizando? |
|---|---|---|
| `BITACORA.md` | Este archivo: registro de qué se hizo, cuándo y cuánto | Sí, en cada commit |
| `registro/` | Una **ficha** por tarea (cómo se hizo, conectó y probó, qué falló, qué se puede romper), el último chequeo y cómo funciona todo el registro (`registro/README.md`) | Sí, una ficha por tarea |
| `CONEXIONES.md` | Qué archivo usa o modifica a cuál: dónde chocan los sistemas. Automático | Solo, con `python tools/bitacora.py` |
| `PIZARRA.md` | Lista de tareas: qué está hecho, qué falta, tokens y tiempo aproximado de cada una, y quién aprobó | Sí, cada vez que se termina o se pide algo |
| `PLAN.md` | Bitácora técnica larga: cada pedido, cómo se hizo, pruebas y pendientes | Sí, en cada sesión |
| `CLAUDE.md` | Manual para Claude: archivos, reglas y trampas conocidas. Claude lo lee al empezar | Sí, cuando hay algo nuevo |
| `README.md` | Presentación del juego para quien abra el GitHub: qué es, cómo jugar, controles | Sí, cuando cambia algo visible |
| `HISTORIA.md` | Guion de misiones y personajes ficticios, todavía sin aprobar ni implementar | No, es una propuesta |
| `AUDITORIA.md` | Revisión de bugs del 9 de dic | No, quedó como foto de ese día |
| `CIUDAD_AVANCE.md` | Informe de los detalles de la ciudad (`ciudad_extra.js`) del 9 de dic | No, quedó como foto de ese día |

## Cómo detectar qué cambio rompió algo
0. `python tools/chequeo.py`: en segundos dice si hay un archivo roto (ver `registro/README.md` para el paso a paso completo).
1. Mira abajo el último commit que dice **⚠️ motor** o de tamaño **grande**: suele ser el culpable.
2. `git log --oneline` para ver la lista, y `git show <código> --stat` para ver qué archivos tocó.
3. Para probar una versión vieja sin perder nada: `git switch --detach <código>`, juegas, y vuelves con `git switch main`.
4. Para encontrarlo automáticamente: `git bisect start`, `git bisect bad` (la versión actual está mala) y
   `git bisect good <código que andaba>`. Git te va saltando a versiones intermedias; en cada una pruebas y le dices
   `good` o `bad` hasta que nombra el commit culpable. Termina con `git bisect reset`.
5. Para deshacer un commit sin borrar la historia: `git revert <código>`.

## Registro de tareas: cómo salió cada una
Una fila por tarea: cuándo se pidió, cuándo quedó lista, si funcionó al tiro o costó, y qué se rompió.
Las horas con **~** son aproximadas; **—** = no quedó anotado. Las de "Listo" salen del commit en git.

**Resultado:** ✅ funcionó al primer intento · 🔁 funcionó después de varios intentos (en la misma sesión) ·
🩹 quedó roto y se arregló días después · ↩️ se deshizo (no funcionó o no gustó) · ❌ roto, sin arreglar · ❓ sin confirmar

| # | Pedido | Listo | Tarea | Resultado | Intentos | Qué pasó | Detalle |
|---|---|---|---|---|---|---|---|
| R1 | — | 09/12 07:45 | Juego base (mundo abierto sobre el mapa real) | ❓ | — | La auditoría del 9 dic encontró 3 errores críticos y 11 importantes; no está confirmado cuáles siguen (pizarra 11.1) | AUDITORIA.md |
| R2 | — | 09-10/12 | Barrios con colores de Street View | 🔁 | 2 | Un número negativo dejaba la vista 3D en negro; se arregló en la misma sesión | PLAN: punto 220 |
| R3 | — | 10/12 ~06:38 | Edición de `vista3d.js` | 🔁 | 2 | Un cambio automático rompió el archivo y congeló el juego; se corrigió y desde ahí se revisa la sintaxis después de cada cambio | PLAN: punto 295 |
| R4 | — | 10/12 20:22 | Autos nuevos, camiones, estacionados, robo | ✅ | 1 | | PLAN: "Autos realistas…" |
| R5 | — | 15/12 02:40 | Rendimiento en MEDIOS | ✅ | 1 | De ~27 a ~48 fps sacando la oclusión ambiental de MEDIOS | PLAN: "Auditoría + roadmap grande" |
| R6 | — | 15/12 03:37 | Micro, interurbano y SAMU con carrocería nueva | ↩️ | 1 | Hecho a las 03:00, deshecho 37 min después: no gustó (el frente del bus no queda plano) | PLAN: "revertida la carrocería nueva" |
| R7 | — | 16/12 00:00 | Fachada con foto de la Catedral / María Auxiliadora | ↩️ | 5 | Panel con foto, normal al revés, volumen con torre, panel otra vez… al final se volvió a la iglesia 3D original. **No tocar sin pedido** | CLAUDE.md: "María Auxiliadora" |
| R8 | — | 15/12 03:54 | Mimo, malabaristas, paro, incendios | 🩹 | 2 | Si espantabas al mimo no volvía nunca; arreglado el 18/12 02:48 (3 días después) | PLAN: "FASE 2" → "Qué quedó pendiente" |
| R9 | — | 15/12 17:58 | Atropellos, Carabineros de a pie, sangre, juez, sonidos | ✅ | 1 | | PLAN: "Atropellos realistas…" |
| R10 | — | 15/12 23:01 | Animaciones reales (caída, golpes, forcejeo) | ✅ | 1 | | PLAN: "Animaciones reales" |
| R11 | — | 16/12 00:04 | Cárcel jugable | 🩹 | 2 | Presos sentados y hundidos en el piso, portón transparente, muros invisibles; arreglado el 17/12 15:35 (~39 h después) | PLAN: "Módulo 3" |
| R12 | — | original | Radio APAGADA | 🩹 | 2 | En autos con parlante sonaba igual; se notó el 18/12 03:16 y se arregló a las 03:18 | [📋 ficha](registro/2026-12-18_radio-apagada.md) |
| R13 | 17/12 17:54 | 17/12 18:21 | Vida nocturna | 🔁 | 2 | `ia.js` se caía con gente sin memoria, el HUD se congelaba adentro, E abría el menú equivocado; arreglado en la sesión | [📋 ficha](registro/2026-12-17_vida-nocturna.md) |
| R14 | 17/12 17:54 | 17/12 18:33 | Identidad artística | ✅ | 1 | | [📋 ficha](registro/2026-12-17_identidad-artistica.md) |
| R15 | 17/12 ~22:25 | 17/12 22:36 | Subir a GitHub | 🔁 | 2 | La historia local no calzaba con la de Rorro; se reordenó encima de la suya | — |
| R16 | 17/12 ~22:45 | 17/12 22:59 | Mover el proyecto a `proyectos` | 🔁 | 2 | La carpeta estaba ocupada; se copió, se verificaron los 787 archivos y se borró la original | — |
| R17 | 18/12 ~02:10 | 18/12 02:48 | Yonleixton, extranjeros, autos argentinos | 🔁 | 2 | La línea de deudas no aparecía en el HUD; el prontuario mostraba una edad al azar | [📋 ficha](registro/2026-12-18_yonleixton-extranjeros.md) |
| R18 | 18/12 ~02:20 | 18/12 02:54 | Mapa grande rediseñado | 🔁 | 3 | Nombres debajo de la leyenda, 26 fps (subió a 65), rosa de los vientos deforme | [📋 ficha](registro/2026-12-18_mapa-grande.md) |
| R19 | 18/12 ~02:58 | 18/12 03:05 | Música flaite | 🔁 | 2 | Error de sintaxis en `tuning.js`, pillado antes de jugar | [📋 ficha](registro/2026-12-18_musica-flaite.md) |
| R20 | 18/12 ~03:08 | 18/12 03:13 | Música en minuto al azar | 🔁 | 2 | El servidor no dejaba adelantar el mp3; se le agregó | [📋 ficha](registro/2026-12-18_musica-flaite.md) |
| R21 | 18/12 ~04:05 | 18/12 04:27 | Zonas y modo desarrollador (X) | 🔁 | 3 | Cartel encima del aviso de cámara, nombre del Centro tapado, color sobre el mar | [📋 ficha](registro/2026-12-18_zonas-modo-x.md) |
| R22 | 18/12 ~04:50 | 18/12 04:55 | Sistema de registro (fichas, conexiones, chequeo) | 🔁 | 3 | El mapa de conexiones no veía `W.ZONAS` ni el código dentro de textos, y tardaba 25 s; el chequeo daba 2 falsas alarmas | [📋 ficha](registro/2026-12-18_sistema-de-registro.md) |
| R23 | 18/12 ~05:30 | 18/12 05:56 | Caminos de peatones visibles con X (2.1) | 🔁 | 3 | Las líneas se veían a través de los edificios; se pasaron a 3D | [📋 ficha](registro/2026-12-18_caminos-peatones.md) |
| R24 | 18/12 ~06:05 | 18/12 06:40 | Semáforos, cruces derechos, asustados que huyen y dron del modo X (2.4) | 🔁 | 2 | Python cambió los saltos de línea de `vida.js`; se devolvieron | [📋 ficha](registro/2026-12-18_semaforos-asustados-dron.md) |
| R25 | 18/12 ~06:50 | 18/12 07:05 | Más peatones (45 → 90) sin perder fps | ✅ | 1 | | [📋 ficha](registro/2026-12-18_mas-peatones.md) |

## Puntos débiles: dónde se ha roto el juego
| Sistema | Archivos | Veces que falló | Qué pasó | Estado |
|---|---|---|---|---|
| Cambios automáticos a archivos grandes | `vista3d.js`, `tuning.js` | 2 | Un comentario se comió el resto de la línea y el juego no cargó | ✅ Regla: revisar la sintaxis después de cada cambio |
| Catedral / María Auxiliadora | `vista3d.js`, `fachadas.js` | 5 | Ningún intento con foto convenció | ↩️ Iglesia original; no tocar |
| Carrocería de buses | `carroceria.js` | 1 | El generador no hace frentes planos | ↩️ Carrocería vieja |
| Cárcel | `carcel.js` | 3 | Errores visuales al primer día | 🩹 Arreglados; faltan detalles (pizarra 9.5) |
| Interiores y HUD | `game.js`, `ia.js` | 2 | HUD congelado y `ia.js` caído | ✅ Arreglados |
| Gente fija en un puesto | `gente.js`, `vida.js` | 1 | El mimo no volvía | ✅ Arreglado |
| Audio y radio | `radio.js`, `tuning.js`, `servidor_juego.py` | 2 | La radio no se apagaba; los mp3 no adelantaban | ✅ Arreglados |
| Rendimiento | `vista3d.js`, `mapa.js` | 3 | MEDIOS 27 fps, mapa 26 fps, ALTOS 32 fps | 🩹 MEDIOS y mapa arreglados; ❌ ALTOS sigue bajo (pizarra 11.2) |
| Errores de la auditoría del 9 dic | varios | 14 | Pasajero invisible, auto destruido que sigue manejando, memoria 3D, puentes que cuentan como agua… | ❓ Sin revisar (pizarra 11.1) |

## Resumen por etapa
| Fechas | Dónde | Qué se logró |
|---|---|---|
| 09 y 10 dic | 🏠 Rorro | Mundo abierto 3D sobre el mapa real, tráfico, interiores, taller, mando, tele; autos nuevos con abolladuras, robo de autos, camiones (bomberos, basurero, aljibe) |
| 10 dic, madrugada | GitHub de Seba (`esebeex/main`) | Versión paralela más antigua: Errázuriz nocturno, carabineros con audio. Ya está incluida en la de Rorro |
| 15 dic | 🏠 Rorro | Colectivos reales, NPCs con memoria, eventos (mimo, malabaristas, paros, incendios), atropellos realistas, sangre, carabineros de a pie, juez satírico, fachadas con foto |
| 16 y 17 dic | 🏠 Rorro | Cárcel jugable (Módulo 3) y sus arreglos |
| 17 dic, tarde | 💻 Seba | Vida nocturna (5 locales, curado, peleas) e identidad artística (murales, cielo austral, modo foto, música) |
| 18 dic, madrugada | 💻 Seba | Protagonista Yonleixton Maikeljakson, extranjeros con diálogos, autos argentinos, mapa nuevo, música flaite con sonido por distancia, arreglo de la radio |

## Pendientes (al 18 dic)
| Tema | Qué falta |
|---|---|
| Vida nocturna | Confirmar en Street View dónde quedan LUX y Broadway; karaoke; poder subir al altillo de Club K |
| Historia | Misiones con Don Ñato y Don Efraín (hoy solo cobran por WhatsApp); ajustar montos de deudas y pasaje |
| Vehículos | Motos (no existen); animación de subir y bajar del auto |
| Ciudad | Zona Franca caminable (espera fotos del interior); Cerro de la Cruz, Mercado, Muelle Prat |
| Interfaz | Pasar celular y tiendas a la letra y colores nuevos |
| Rendimiento | Gráficos ALTOS ~32 fps por la oclusión ambiental; volver a medir la Costanera en MEDIA |
| Pruebas | Todo con mando PS4/DualSense; conversación con IA de un extranjero |

## Si algo falla: cómo probar rápido cada sistema
Abre el juego con `?prueba=1` (perfil aparte) y en la consola del navegador (F12):
| Sistema | Comando | Archivo |
|---|---|---|
| Presentación de Yonleixton | `PROTA.intro()` | `game/yonleixton.js` |
| WhatsApp de cobradores | `PROTA.whatsapp("nato")` (o `"efrain"`, `"mama"`, `"primo"`) | `game/yonleixton.js` |
| Auto argentino | `ARGENTINOS.forzar()` | `game/yonleixton.js` |
| Música de un auto flaite | `TUNING.flaitear(cars.find(c => c.npc && !c.serv))` | `game/flaitemusica.js` |
| Aurora austral | `ARTE.forzarAurora = true` | `game/arte.js` |
| Paro / incendio | `GENTE.forzarParo()` / `GENTE.forzarIncendio()` | `game/gente.js` |
| Arresto y juez | teclas F8 (delito bajo) / F9 (delito alto) | `game/arrestoUI.js` |
| Cárcel | tecla F10 | `game/carcel.js` |
| Adelantar 3 horas | tecla L | `game/clima.js` |

## Sesiones de trabajo en el PC de Seba (detalle a mano)

### 2026-12-17 (jueves)
- **16:26** Se descarga el ZIP del repo de Rorro (`austral-punta-arenas-main.zip`, 32 MB).
- **16:51** Se abre el proyecto y se leen `CLAUDE.md` y `PLAN.md`.
- **17:48** Pedido: plan detallado para la vida nocturna.
- **17:54** Pedido: que los tragos curen, se pueda pegar adentro y haya efecto borracho; después, un plan artístico para darle identidad al juego, y ejecutarlo.
- **17:57** Commit `49e3e26` en el git local: respaldo del ZIP tal como llegó. Luego se reemplazó por la historia real de Rorro.
- **18:21** Commit **vida nocturna**: `curado.js`, `adentro.js`, `noche.js`, `noche3d.js` y cambios en `game.js`/`ia.js`.
  - ✨ Agregado: 5 locales (Dejavu, LUX, Club K, Muchacha, Broadway), de 22:00 a 05:00, con barra, baile, fila y guardia.
  - ✨ Agregado: efecto curado (visión doble, caminar chueco, auto que se va), caña, desmayo y alcotest.
  - ✨ Agregado: peleas adentro; el guardia te agarra (F para soltarse), te echa y te veta por 3 horas.
  - 🔧 Arreglos: `ia.js` se caía con gente sin memoria; el HUD se congelaba dentro de los edificios; E abría el menú de la gente en vez de la puerta del local; se quitaron las rejas frente a los locales.
  - ⚡ Personas más livianas: menos detalle de lejos, sin sombra a más de 26 m y no se dibujan fuera de cámara.
- **18:33** Commit **identidad artística**: `grabado.js` y `arte.js` nuevos, y cambios en `vista3d.js`, `index.html`, `game.js` y `puntos.js`.
  - ✨ Portada ilustrada animada, letra y paleta propias en el HUD, placa de calle.
  - ✨ 12 murales (E para mirar, paga $8.000 cada uno y $250.000 al completarlos), lámina al entrar a un barrio, brújula del viento.
  - ✨ Cielo nuevo: estrellas reales (Cruz del Sur), Vía Láctea, aurora austral, nubes lenticulares, atardecer rosado.
  - ✨ Modo foto (tecla I) con filtros y postal; música de ambiente generada; hojas y ráfagas.
  - Rendimiento medido: 60 a 64 fps en MEDIA; 32 a 33 en ALTOS (igual que antes, por la oclusión ambiental).
- **22:36** Los dos commits se montan sobre la historia de Rorro y se suben a `esebeex/austral-punta-arenas`, rama `vida-nocturna-y-arte`.
- **22:59** El proyecto se mueve de Descargas a la carpeta `proyectos` del PC de Seba (copia verificada: 787 archivos, idénticos). Se crea esta bitácora.
- **Pendiente al cierre:** confirmar la ubicación de LUX y Broadway en Street View, karaoke, altillo de Club K, pasar celular/tiendas/mapa al estilo nuevo, probar con mando, motos, Zona Franca.

### 2026-12-18 (viernes)
- **02:02** Se sube todo a `esebeex/austral-punta-arenas` para compartirlo.
  - El `main` antiguo de esa copia (del 10 de dic) quedó respaldado en GitHub como rama `main-antiguo`; ahora `main` tiene todo al día.
- **02:48 y 02:54** Pedido: protagonista con historia, diálogos chistosos con extranjeros, autos argentinos y mapa más bonito.
  - ✨ Protagonista **Yonleixton Maikeljakson** (colombiano de Cali, sin papeles): presentación la primera vez, deudas con Don Efraín (Cali) y Don Ñato (Punta Arenas), intereses diarios, WhatsApp de cobradores, mamá y primo, app **Mis Deudas** en el celular, pasaporte, pasaje y final con vuelta de tuerca. Archivo nuevo `game/yonleixton.js`.
  - ✨ Prontuario y juez con su nombre, nacionalidad y situación migratoria.
  - ✨ Venezolanos, colombianos y argentinos de compras caminando por la ciudad, con nombres y frases propias, y tallas chilenas sobre ellos y sobre Yonle. La IA de las personas habla según su país.
  - ✨ Autos argentinos de patente negra (2,5 % de los autos, 7 % cerca de la Zona Franca y la Costanera): zigzaguean, frenan de golpe, no ceden y se pasan la roja.
  - ✨ Mapa grande rediseñado: estilo atlas nocturno, olas grabadas, costa iluminada, rosa de los vientos, escala, leyenda, ruta GPS animada y etiquetas que no se encuentran.
  - 🔧 Los avisos y WhatsApp ya no quedan encima del mapa. El mimo vuelve a su puesto si lo espantan.
  - ⚡ Con el mapa abierto el 3D no se dibuja: el mapa pasó de 26 a 65 fps. Juego en MEDIA: 53 fps en la Plaza.
- **03:05** Pedido: música flaite "bajo reventando" en los autos flaites y en la radio.
  - ✨ 12 temas saturados del usuario en `game/assets/musica_flaite/` (lista en `lista.json`). **Los mp3 no se suben a GitHub** (derechos de autor y 84 MB): quien baje el juego escucha el dembow sintético de siempre.
  - ✨ Autos flaites del tráfico: prenden y apagan la música en ratos al azar; suena desde el auto con volumen por distancia, solo el bajo de lejos y paneo izquierda/derecha (`game/flaitemusica.js`).
  - ✨ Emisora "🔊 Bajo Reventando" en la radio si vas en un auto flaite; se desbloquea para siempre al tunear tu auto flaite (suspensión bajada + parlante + neón o polarizado), con aviso.
  - Probado: volumen 0,90 a 4 m, 0,42 a 60 m (solo bajo), silencio a 400 m; radio, desbloqueo y corte al bajarse.
- **03:13** 🔧 La música flaite ahora parte siempre en un minuto al azar del tema (autos y radio). El servidor del juego (`tools/servidor_juego.py`) aprendió a entregar pedazos de archivo para poder adelantar. Probado: minuto esperado = minuto real.
- **03:18** 🔧 La radio no se podía apagar en autos con parlante (todos los flaites): con APAGADA sonaba el dembow sintético de `tuning.js`. Ahora APAGADA es silencio. Probado: APAGADA aparece en la ruedita y la emisora flaite se corta.
- **03:53** Rorro invita a `esebeex` como colaborador; se ordenan los `.md` (bitácora, README) y todo lo del 17 y 18 de diciembre se manda a su repo en un pull request.

- **04:27** Pedido: dividir el mapa en zonas grandes, como los sectores de GTA VI (después se trabaja zona por zona: caminos de peatones, semáforos).
  - ✨ `game/zonas.js`: **Zona Norte** (amarillo), **Zona Centro** (morado) y **Zona Sur** (celeste). Límites: Río de las Minas (norte/centro) y Av. Independencia + Av. Salvador Allende (centro/sur). Los 188 barrios del mapa quedan asignados a una zona (112 / 23 / 53).
  - ✨ Cartel grande al entrar a otra zona; la lámina de barrio dice a qué zona pertenece; capa "Zonas" en el mapa grande (se puede ocultar en CAPAS).
  - ✨ **Tecla X = modo desarrollador**: los límites se ven como cortinas de luz en la calle (sin colisión, el jugador normal no los ve), con panel de zona, barrio, posición, distancia a cada límite, peatones y fps.
  - 📝 Imagen para revisar: `referencias/zonas/zonas_punta_arenas.png`. Por confirmar: El Pingüino (quedó en Centro), Barrio Croata (quedó en Norte), dónde está La Chilota.

- **05:00** Se sube todo a GitHub (repo de Rorro y de Seba): zonas, modo X, pizarra y sistema de registro. Chequeo: TODO BIEN.

- **05:25** La carpeta `imagenes referencia` se mueve de Descargas a `referencias/fotos/` (117 archivos, verificados uno por uno, y se borra de Descargas). Queda fuera de git.

- **05:30** ✅ Seba aprueba los límites de las zonas tal como están: la franja del Centro corresponde al centro real; El Pingüino queda en Centro y Barrio Croata en Norte.

<!-- Para agregar una sesión nueva: copia el bloque de arriba con la fecha nueva y escribe qué se pidió y qué se hizo. -->

<!-- AUTO:INICIO -->
## Registro de commits (automático)

Hora de Chile. **Origen**: 🏠 PC de Rorro (está en su GitHub) · 💻 este PC. **⚠️ motor** = tocó archivos centrales (`game.js`, `vista3d.js`, `map.js`, `fisica.js`, `index.html`): si algo se rompe, sospechar primero de esos. **Puede afectar a**: archivos que usan o modifican lo que se tocó (según `CONEXIONES.md` de hoy): si algo se rompe después de ese commit, revisar esos. **📋 Ficha**: cómo se hizo, conectó y probó.

### 2026-12-18 (viernes) · 40 commits · +5232 / −1503 líneas

- **07:05** 💻 `d4a64de` ✨ Agregado — Peatones: 90 en vez de 45; las personas fuera de pantalla no se animan y su sombra llega a 20 m
  - Tamaño: pequeño (+14 / −6 en 3 archivos) · ⚠️ motor
  - Archivos: `game/personajes.js` +12/−4, `game/vida.js` +1/−1, `game/vista3d.js` +1/−1
  - Puede afectar a 45 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - 📋 Ficha: [Más peatones: de 45 a 90](registro/2026-12-18_mas-peatones.md)
- **06:44** 💻 `bf1ada8` 📝 Notas — Bitacora: registro al dia
  - Tamaño: pequeño (+9 / −2 en 2 archivos)
  - Archivos: `BITACORA.md` +8/−1, `CONEXIONES.md` +1/−1
- **06:43** 💻 `69d92ef` 🔧 Arreglo — Asustados: desaparecen solo cuando ya no los ves, nunca frente a tus ojos
  - Tamaño: pequeño (+21 / −8 en 4 archivos)
  - Archivos: `game/vida.js` +14/−3, `registro/2026-12-18_semaforos-asustados-dron.md` +5/−3, `CLAUDE.md` +1/−1, `registro/ultimo_chequeo.md` +1/−1
  - Puede afectar a 45 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
- **06:41** 💻 `c33ee1f` ✨ Agregado — Registro: semaforos, asustados y dron (2.4)
  - Tamaño: mediano (+153 / −50 en 8 archivos)
  - Archivos: `BITACORA.md` +43/−31, `registro/2026-12-18_semaforos-asustados-dron.md` +67/−0, `CONEXIONES.md` +19/−13, `registro/conexiones.json` +13/−0, `PIZARRA.md` +4/−3, `registro/ultimo_chequeo.md` +2/−2 y 2 más
- **06:40** 💻 `235677c` ✨ Agregado — Peatones: semaforos, cruces derechos, fuera de edificios y asustados que huyen; dron en modo X
  - Tamaño: mediano (+361 / −215 en 6 archivos) · ⚠️ motor
  - Archivos: `game/caminos_dev.js` +180/−195, `game/vida.js` +81/−15, `game/dron_dev.js` +93/−0, `game/vista3d.js` +3/−2, `game/zonas.js` +2/−2, `game/index.html` +2/−1
  - Puede afectar a 42 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `camiones.js`, `carabineros.js`, `carcel.js`, `casino.js` y más
  - 📋 Ficha: [Peatones con semáforo, sin diagonales, fuera de edificios, asustados que huyen y dron del modo X (pizarra 2.4)](registro/2026-12-18_semaforos-asustados-dron.md)
- **06:14** 💻 `dc17d3f` ✨ Agregado — Ficha 2.1: prueba con 45 peatones
  - Tamaño: pequeño (+66 / −65 en 1 archivos)
  - Archivos: `registro/2026-12-18_caminos-peatones.md` +66/−65
- **05:57** 💻 `59bea64` 📝 Notas — Registro: caminos de peatones (2.1), ficha, pizarra y bitacora
  - Tamaño: grande (+646 / −550 en 8 archivos)
  - Archivos: `CLAUDE.md` +241/−240, `PIZARRA.md` +211/−211, `registro/README.md` +49/−48, `BITACORA.md` +42/−33, `registro/2026-12-18_caminos-peatones.md` +65/−0, `CONEXIONES.md` +21/−15 y 2 más
- **05:56** 💻 `5273587` ✨ Agregado — Modo X: caminos de peatones visibles (veredas, cruces y lo que esta mal)
  - Tamaño: mediano (+457 / −260 en 3 archivos) · ⚠️ motor
  - Archivos: `game/zonas.js` +137/−136, `game/index.html` +125/−124, `game/caminos_dev.js` +195/−0
  - Puede afectar a 3 archivos que dependen de lo tocado: `arte.js`, `dron_dev.js`, `mapa.js`
  - 📋 Ficha: [Caminos de peatones visibles con X (pizarra 2.1)](registro/2026-12-18_caminos-peatones.md)
- **05:49** 🏠 `41ad7a2` ✨ Agregado — Pizarra: La Pingüino queda en Centro; renombrarla en la tarea 1.6
  - Tamaño: pequeño (+3 / −3 en 2 archivos)
  - Archivos: `BITACORA.md` +2/−2, `PIZARRA.md` +1/−1
- **05:47** 🏠 `47f7c27` ✨ Agregado — Zonas: límites aprobados tal como están
  - Tamaño: pequeño (+10 / −7 en 4 archivos)
  - Archivos: `BITACORA.md` +4/−2, `PIZARRA.md` +3/−3, `registro/2026-12-18_zonas-modo-x.md` +2/−1, `registro/ultimo_chequeo.md` +1/−1
- **05:26** 🏠 `45e67cb` ✨ Agregado — Fotos de referencia movidas al proyecto (solo locales, fuera de git)
  - Tamaño: pequeño (+14 / −3 en 5 archivos)
  - Archivos: `BITACORA.md` +7/−1, `.gitignore` +3/−0, `CLAUDE.md` +3/−0, `registro/ultimo_chequeo.md` +1/−1, `PIZARRA.md` +0/−1
- **05:20** 🏠 `7f7938d` ✨ Agregado — Pizarra: zonas ya están en GitHub
  - Tamaño: pequeño (+12 / −11 en 3 archivos)
  - Archivos: `BITACORA.md` +10/−8, `PIZARRA.md` +1/−2, `registro/ultimo_chequeo.md` +1/−1
- **04:57** 🏠 `e061d2c` 🔧 Arreglo — Bitácora: enlaza solo la ficha de cada tarea y reconoce mejor los arreglos
  - Tamaño: pequeño (+6 / −6 en 3 archivos)
  - Archivos: `BITACORA.md` +2/−3, `tools/bitacora.py` +3/−2, `registro/ultimo_chequeo.md` +1/−1
- **04:56** 🏠 `9faa48a` 📝 Notas — Ficha del sistema de registro y bitácora al día
  - Tamaño: pequeño (+83 / −37 en 4 archivos)
  - Archivos: `registro/2026-12-18_sistema-de-registro.md` +66/−0, `BITACORA.md` +15/−35, `PIZARRA.md` +1/−1, `registro/ultimo_chequeo.md` +1/−1
- **04:55** 🏠 `ffabdf9` ✨ Agregado — Registro completo: fichas por tarea, mapa de conexiones entre archivos (CONEXIONES.md) y chequeo automático de salud del juego
  - Tamaño: grande (+1965 / −27 en 17 archivos)
  - Archivos: `registro/conexiones.json` +747/−0, `CONEXIONES.md` +398/−0, `tools/conexiones.py` +156/−0, `BITACORA.md` +69/−25, `tools/chequeo.py` +85/−0, `registro/2026-12-18_zonas-modo-x.md` +62/−0 y 11 más
  - 📋 Ficha: [Sistema de registro: fichas, conexiones y chequeo](registro/2026-12-18_sistema-de-registro.md)
- **04:48** 🏠 `9689524` 📝 Notas — Bitácora: registro de cada tarea (pedido, listo, resultado, intentos, qué falló) y puntos débiles del juego
  - Tamaño: pequeño (+49 / −2 en 2 archivos)
  - Archivos: `BITACORA.md` +48/−1, `CLAUDE.md` +1/−1
- **04:46** 🏠 `0f45307` 📝 Notas — Pizarra: todas las tareas del proyecto (hechas, pendientes e ideas) enlazadas a sus commits y a su documentación
  - Tamaño: mediano (+201 / −91 en 3 archivos)
  - Archivos: `PIZARRA.md` +196/−89, `BITACORA.md` +4/−1, `CLAUDE.md` +1/−1
- **04:40** 🏠 `1e34036` ✨ Agregado — Pizarra de tareas (PIZARRA.md): hecho, falta, tokens y tiempo aproximado
  - Tamaño: pequeño (+112 / −2 en 3 archivos)
  - Archivos: `PIZARRA.md` +106/−0, `BITACORA.md` +5/−1, `CLAUDE.md` +1/−1
- **04:27** 🏠 `b6f29b6` ✨ Agregado — Zonas de Punta Arenas (Norte, Centro, Sur): cartel al entrar, capa en el mapa y modo desarrollador con la tecla X
  - Tamaño: mediano (+155 / −4 en 8 archivos) · ⚠️ motor
  - Archivos: `game/zonas.js` +136/−0, `game/mapa.js` +5/−2, `BITACORA.md` +6/−0, `CLAUDE.md` +5/−0, `game/arte.js` +1/−1, `game/editor.js` +1/−1 y 2 más
  - Puede afectar a 9 archivos que dependen de lo tocado: `caminos_dev.js`, `derrape.js`, `dron_dev.js`, `game.js`, `mando.js`, `pololos.js`, `puntos.js`, `vista3d.js`, `yonleixton.js`
  - 📋 Ficha: [Zonas Norte / Centro / Sur y modo desarrollador (X)](registro/2026-12-18_zonas-modo-x.md)
- **03:54** 🏠 `80df39c` 📝 Notas — Documentación ordenada: bitácora con pendientes y pruebas rápidas, README al día
  - Tamaño: pequeño (+63 / −25 en 2 archivos)
  - Archivos: `BITACORA.md` +49/−24, `README.md` +14/−1
- **03:18** 🏠 `d6151a4` 🔧 Arreglo — Radio: APAGADA vuelve a apagar la música (el parlante flaite ya no la prende solo)
  - Tamaño: pequeño (+7 / −2 en 2 archivos)
  - Archivos: `BITACORA.md` +6/−1, `game/tuning.js` +1/−1
  - Puede afectar a 9 archivos que dependen de lo tocado: `arte.js`, `bencineras.js`, `casino.js`, `dreams.js`, `gente.js`, `pololos.js`, `puntos.js`, `taco.js`, `vista3d.js`
  - 📋 Ficha: [Radio APAGADA que apaga de verdad](registro/2026-12-18_radio-apagada.md)
- **03:13** 🏠 `3f2b40a` ✨ Agregado — Música flaite: cada tema parte en un minuto al azar (servidor con pedidos por rango)
  - Tamaño: pequeño (+36 / −9 en 4 archivos)
  - Archivos: `tools/servidor_juego.py` +20/−0, `game/flaitemusica.js` +9/−7, `BITACORA.md` +6/−1, `PLAN.md` +1/−1
  - Puede afectar a 1 archivos que dependen de lo tocado: `tuning.js`
  - 📋 Ficha: [Música flaite "bajo reventando"](registro/2026-12-18_musica-flaite.md)
- **03:05** 🏠 `09b20af` ✨ Agregado — Música flaite: temas saturados desde los autos flaites (sonido por distancia) y emisora Bajo Reventando que se desbloquea tuneando
  - Tamaño: mediano (+163 / −4 en 9 archivos) · ⚠️ motor
  - Archivos: `game/flaitemusica.js` +85/−0, `game/assets/musica_flaite/lista.json` +50/−0, `BITACORA.md` +10/−1, `PLAN.md` +7/−0, `CLAUDE.md` +4/−0, `game/tuning.js` +2/−2 y 3 más
  - Puede afectar a 11 archivos que dependen de lo tocado: `arte.js`, `bencineras.js`, `caminos_dev.js`, `casino.js`, `dreams.js`, `gente.js`, `pololos.js`, `puntos.js`, `sonido.js`, `taco.js` y más
  - 📋 Ficha: [Música flaite "bajo reventando"](registro/2026-12-18_musica-flaite.md)
- **02:54** 🏠 `4db4ae6` 📝 Notas — Mapa grande rediseñado (atlas nocturno, etiquetas sin encimarse, 3D en pausa) y bitácora del 18 de diciembre
  - Tamaño: mediano (+183 / −66 en 7 archivos) · ⚠️ motor
  - Archivos: `game/mapa.js` +146/−63, `BITACORA.md` +16/−1, `PLAN.md` +11/−0, `CLAUDE.md` +7/−0, `game/game.js` +1/−1, `game/index.html` +1/−1 y 1 más
  - Puede afectar a 48 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más
  - 📋 Ficha: [Mapa grande rediseñado](registro/2026-12-18_mapa-grande.md)
- **02:48** 🏠 `2e78ecb` ✨ Agregado — Protagonista Yonleixton Maikeljakson (deudas, WhatsApp, final), extranjeros con diálogos y autos argentinos de patente negra
  - Tamaño: mediano (+355 / −16 en 10 archivos) · ⚠️ motor
  - Archivos: `game/yonleixton.js` +324/−0, `game/vida.js` +5/−5, `game/arrestoUI.js` +6/−3, `game/vista3d.js` +4/−3, `game/celular.js` +5/−1, `tools/servidor_editor.py` +4/−1 y 4 más
  - Puede afectar a 40 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js`, `casino.js` y más
  - 📋 Ficha: [Yonleixton, extranjeros con diálogos y autos argentinos](registro/2026-12-18_yonleixton-extranjeros.md)
- **02:02** 🏠 `0af280e` 📝 Notas — Bitácora: sesión del 18 de diciembre (subida a GitHub)
  - Tamaño: pequeño (+9 / −1 en 1 archivos)
  - Archivos: `BITACORA.md` +9/−1

### 2026-12-17 (jueves) · 8 commits · +1586 / −116 líneas

- **23:02** 🏠 `4d89668` 📝 Notas — Bitácora: qué es cada .md del proyecto
  - Tamaño: pequeño (+11 / −0 en 1 archivos)
  - Archivos: `BITACORA.md` +11/−0
- **23:01** 🏠 `57895c9` 📝 Notas — Bitácora: incluye su propio commit
  - Tamaño: pequeño (+4 / −1 en 1 archivos)
  - Archivos: `BITACORA.md` +4/−1
- **23:01** 🏠 `796d938` 📝 Notas — Bitácora por día y hora (BITACORA.md) con registro automático desde git
  - Tamaño: mediano (+313 / −1 en 3 archivos)
  - Archivos: `BITACORA.md` +221/−0, `tools/bitacora.py` +90/−0, `CLAUDE.md` +2/−1
- **18:33** 🏠 `d7eab9e` ✨ Agregado — Identidad artística: grabados, murales, cielo austral, modo foto y música de ambiente
  - Tamaño: mediano (+354 / −37 en 8 archivos) · ⚠️ motor
  - Archivos: `game/arte.js` +146/−0, `game/grabado.js` +119/−0, `game/vista3d.js` +45/−21, `game/index.html` +21/−13, `PLAN.md` +10/−0, `game/game.js` +5/−3 y 2 más
  - Puede afectar a 46 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - 📋 Ficha: [Identidad artística "Grabado del viento"](registro/2026-12-17_identidad-artistica.md)
- **18:21** 🏠 `808a856` ✨ Agregado — Vida nocturna: 5 locales, efecto curado y peleas en interiores
  - Tamaño: mediano (+731 / −50 en 20 archivos) · ⚠️ motor
  - Archivos: `game/noche.js` +225/−0, `game/adentro.js` +145/−0, `game/noche3d.js` +99/−0, `game/curado.js` +98/−0, `game/interiores.js` +32/−16, `game/interiores3d.js` +33/−12 y 14 más
  - Puede afectar a 38 archivos que dependen de lo tocado: `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - 📋 Ficha: [Vida nocturna: 5 locales, curado y peleas adentro](registro/2026-12-17_vida-nocturna.md)
- **15:43** 🏠 `b2a4b4d` 📝 Notas — Actualiza CLAUDE.md con todo lo nuevo desde el 2026-12-10
  - Tamaño: pequeño (+111 / −2 en 1 archivos)
  - Archivos: `CLAUDE.md` +111/−2
  - Detalle: Documenta, para arrancar una sesion nueva sin tener que releer PLAN.md completo: el levantamiento de la regla de violencia grafica, fachadas foto-realistas (fachadas.js) y la historia completa de Maria Auxiliadora (por que quedo sin foto, no reintentar sin que lo pida el usuario), atropellos realistas + sangre, las animaciones reales de Quaternius conectadas (y el gotcha de estado "sentado" vs "se…
- **15:35** 🏠 `e45323f` 🔧 Arreglo — Carcel: arregla gente sentada, porton transparente, litera y muros invisibles
  - Tamaño: pequeño (+54 / −23 en 1 archivos)
  - Archivos: `game/carcel.js` +54/−23
  - Puede afectar a 7 archivos que dependen de lo tocado: `adentro.js`, `arrestoUI.js`, `arte.js`, `clima.js`, `pelea.js`, `vida.js`, `zonas.js`
  - Detalle: - estado "sentado" (placeholder "seguro" para NPCs sin vereda) chocaba con el mapeo de animaciones Quaternius agregado esta sesion (ese estado fuerza la pose de sentado sin importar el movimiento) -> toda la poblacion se veia sentada y hundida en el piso. Cambiado a "servicio" (igual de seguro en vida.js, sin animacion forzada), con un flag p.mov para que vista3d.js anime caminar/parado segun corr…

### 2026-12-16 (miércoles) · 2 commits · +571 / −45 líneas

- **00:04** 🏠 `7948a60` ✨ Agregado — Módulo 3: Complejo Penitenciario de Punta Arenas jugable (carcel.js)
  - Tamaño: mediano (+529 / −7 en 5 archivos)
  - Archivos: `game/carcel.js` +412/−3, `PLAN.md` +91/−0, `game/gente.js` +20/−2, `game/vida.js` +4/−1, `game/pelea.js` +2/−1
  - Puede afectar a 42 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `casino.js` y más
  - Detalle: Reemplaza el stub de carcel.js por el prototipo completo (ubicado sobre un tramo real de Av. Circunvalación Gral. Ramón Cañas Montalva, ya que el edificio no existe en los datos OSM): muros con colisión real, portón, garitas, patio, pesas, pabellón de celdas, comedor y caseta de visitas (EXTRAS3D), población de reos/gendarmes (nuevos arquetipos en gente.js) con IA de patrulla/persecución simple, H…
- **00:00** 🏠 `04f2810` ↩️ Revertido — Maria Auxiliadora: restaurar la iglesia generica 3D original (sin foto)
  - Tamaño: pequeño (+42 / −38 en 2 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +5/−38, `PLAN.md` +37/−0
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El usuario tampoco queria el panel plano con foto: pedia la iglesia generica 3D de siempre (torre + campanario + cupula + cruz, sin foto real). Se encontro que ese bloque original (desde el primer commit del proyecto) nunca se borro, solo quedo dormido detras de un !map.has() cuando se agrego el bloque con foto despues. Se saca el bloque con foto por completo (no se reemplaza por un duplicado) par…

### 2026-12-15 (martes) · 27 commits · +1767 / −249 líneas

- **23:52** 🏠 `a621824` ↩️ Revertido — Revertir Maria Auxiliadora al panel plano: el volumen con torre no convencio
  - Tamaño: pequeño (+25 / −68 en 1 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +25/−68
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El usuario rechazo el resultado del intento de volumen 3D (nave+torre separada, foto cortada por partes): dos iteraciones del mismo enfoque y las dos veces no convencio visualmente. Vuelve a la version anterior (panel plano con la foto completa + cuerpo generico con texFachada), conservando solo el sentido del panel (mirando hacia afuera, no hacia el muro) del intento descartado.
- **23:45** 🏠 `214b1e3` ✨ Agregado — Maria Auxiliadora: volumen real (nave+torre centrada) en vez de panel plano
  - Tamaño: pequeño (+116 / −28 en 2 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +68/−28, `PLAN.md` +48/−0
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El usuario rechazo el enfoque anterior (un cubo liso con la foto completa pegada encima): pidio una forma 3D que se parezca de verdad, la foto cortada en pedazos aplicados cara por cara, y color liso sacado de la misma foto donde no hay cobertura, en vez de la textura sintetica de ventanas. - Reemplaza extruirConFachada+panel por geometria propia: nave extruida (13 m) + techo plano, y una torre ap…
- **23:28** 🏠 `e35c74c` ✨ Agregado — Corte de audio al arrestar + secuencia de esposas/prontuario/juez satírico
  - Tamaño: mediano (+218 / −6 en 11 archivos) · ⚠️ motor
  - Archivos: `game/arrestoUI.js` +168/−0, `game/sonido.js` +15/−0, `game/vida.js` +8/−2, `game/carabineros.js` +6/−1, `game/carcel.js` +6/−0, `game/radio.js` +4/−1 y 5 más
  - Puede afectar a 43 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `casino.js`, `celular.js` y más
  - Detalle: Módulo 1: stopAllGameplayAudio() centralizado en sonido.js, que corta de golpe (sin rampa) los loops de motor/viento/mar/ruedas/tráfico/lluvia/ sirena sintética, las 2 voces de sirena real/sintética de carabineros.js y pausa la radio del auto (radio.js) — nada queda pegado al ser arrestado. Módulo 2 (game/arrestoUI.js, nuevo): registrarDelito()/delitosCometidos clasifica cada delito (bajo/alto) en…
- **23:18** 🏠 `935e812` 🔧 Arreglo — Fachada Maria Auxiliadora: arregla normal al reves (edgeFrame apunta al centroide)
  - Tamaño: pequeño (+59 / −2 en 2 archivos) · ⚠️ motor
  - Archivos: `PLAN.md` +49/−0, `game/vista3d.js` +10/−2
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El fix anterior (elegir borde por vista despejada real) seguia sin mostrar la foto: edgeFrame() calcula nx,nz apuntando hacia el centroide del poligono (no hacia afuera), asi que despejado() escaneaba hacia ADENTRO del propio edificio y rechazaba los 4 bordes realmente abiertos, quedandose con un recoveco de 3.8 m por descarte. Confirmado con collideWorld directo en consola (+n choca siempre y mas…
- **23:01** 🏠 `64d8307` ✨ Agregado — Animaciones reales de Quaternius: caída, golpes recibidos, forcejeo y disparo
  - Tamaño: pequeño (+100 / −14 en 5 archivos) · ⚠️ motor
  - Archivos: `PLAN.md` +58/−0, `game/vista3d.js` +19/−6, `game/personajes.js` +13/−4, `game/vida.js` +8/−3, `game/pelea.js` +2/−1
  - Puede afectar a 44 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - Detalle: Conecta 4 clips de la Universal Animation Library que ya venían con el personaje pero no se usaban (Death01, Hit_Chest/Head, Push_Loop, Pistol_Aim/Shoot). Reemplaza el hack de rotar el mesh a la fuerza al caer por la animación real de caída, agrega reacción a golpes/balazos que no tumban, pose de forcejeo durante el arresto de Carabineros, y pose de apuntar/disparar para el carabinero que dispara.
- **17:58** 🏠 `ca9fb3d` ✨ Agregado — Sonidos reales de Carabineros: bocina de escolta, pedir el paso y sirena de persecucion
  - Tamaño: pequeño (+37 / −6 en 4 archivos)
  - Archivos: `game/carabineros.js` +37/−6, `game/assets/sonido/carabineros/bocina_escolta.mp3` (binario), `game/assets/sonido/carabineros/bocina_pedir_paso.mp3` (binario), `game/assets/sonido/carabineros/sirena_persecucion.mp3` (binario)
  - Puede afectar a 4 archivos que dependen de lo tocado: `fiscaliza.js`, `mapa.js`, `sonido.js`, `taco.js`
  - Detalle: 3 grabaciones del usuario (antes en E:\Austral punta arenas\sounds fx\carabineros, copiadas a game/assets/sonido/carabineros/ para que el servidor local las sirva) reemplazan/complementan el sintetizador procedural que ya existia en carabineros.js: - bocina_escolta.mp3: llamar la atencion (bocinaPol), se intenta primero que la sintetica. - bocina_pedir_paso.mp3: nuevo tipo "pedirPaso", usado espec…
- **17:55** 🏠 `04713e1` ✨ Agregado — Audiencia con el juez al ser detenido: lee tu prontuario y dicta una condena irrisoria
  - Tamaño: pequeño (+21 / −2 en 2 archivos) · ⚠️ motor
  - Archivos: `game/vida.js` +19/−1, `game/game.js` +2/−1
  - Puede afectar a 51 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más
  - Detalle: Nuevo prontuario persistente (DELITOS: choques, atropellados, "fallecidos" segun velocidad del atropello, robos), incrementado en los puntos donde ya ocurrian esos eventos (vida.js atropello y robo, game.js choque de autos con danio). Al detenerte (detener(), tanto por patrulla en auto como por el nuevo agarre a pie), ademas de la multa de siempre, una secuencia de texto satiriza una audiencia jud…
- **17:51** 🏠 `94a2a1f` ✨ Agregado — Sangre visible en golpes, atropellos y disparos; unifica la vida del jugador
  - Tamaño: pequeño (+56 / −21 en 4 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +35/−0, `game/vida.js` +16/−18, `game/game.js` +3/−2, `game/pelea.js` +2/−1
  - Puede afectar a 49 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más
  - Detalle: Nuevo window.sangrar(x,y,fuerza) en vista3d.js: decals de sangre en el suelo (InstancedMesh, textura de canvas, buffer FIFO de 220). Se llama desde vida.js (atropellos a peatones y al jugador, golpe con el menu de interaccion), pelea.js (P.golpear, cada golpe que conecta) y el disparo de Carabineros a pie. Splat en el impacto y otro donde queda tendido (charco), sin duplicar via un flag p.sangrado…
- **17:40** 🏠 `d27fb19` ✨ Agregado — Se levanta la regla de "sin violencia graficia": decision explicita del usuario
  - Tamaño: pequeño (+7 / −0 en 1 archivos)
  - Archivos: `PLAN.md` +7/−0
  - Detalle: El combate, los atropellos y los disparos de Carabineros ya pueden tener sangre/heridas visibles de ahora en adelante. Las menciones viejas de "sin violencia grafica" en comentarios de codigo quedan como criterio obsoleto, no hace falta reescribirlas todas.
- **17:34** 🏠 `f4b33c0` 📝 Notas — Bitacora: mecanica de arresto a pie completa, decision de vida real aplicada
  - Tamaño: pequeño (+20 / −9 en 1 archivos)
  - Archivos: `PLAN.md` +20/−9
- **17:34** 🏠 `5061e57` ✨ Agregado — Carabineros de a pie: agarre, forcejeo, disparo con vida real del jugador
  - Tamaño: pequeño (+67 / −2 en 1 archivos)
  - Archivos: `game/vida.js` +67/−2
  - Puede afectar a 45 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - Detalle: Con buscado > 0, un Carabinero de a pie que te alcanza de cerca y a la vista te agarra: F para forcejear (probabilidad segun estrellas) o quedarte quieto para que te detengan (reusa detener() que ya existia para las patrullas en auto, multa incluida). Si en vez de quedarte quieto te alejas, no te detuviste: te disparan, con probabilidad segun distancia. Nuevo player.hp (100 por defecto, se regener…
- **04:25** 🏠 `3da506a` 📝 Notas — Bitacora: atropellos realistas + carabinero a pie (primera pieza), decision pendiente
  - Tamaño: pequeño (+26 / −0 en 1 archivos)
  - Archivos: `PLAN.md` +26/−0
- **04:25** 🏠 `75149b8` ✨ Agregado — Carabinero de a pie: nuevo arquetipo de peaton (uniforme verde, primera pieza)
  - Tamaño: pequeño (+14 / −10 en 1 archivos)
  - Archivos: `game/gente.js` +14/−10
  - Puede afectar a 6 archivos que dependen de lo tocado: `adentro.js`, `calle.js`, `carcel.js`, `noche.js`, `vida.js`, `yonleixton.js`
  - Detalle: Se agrega "carabinero" al sistema de arquetipos de gente.js (mismo patron que tradicional/ cuico/flaite/etc.): uniforme verde oscuro, gorra oscura, patrulla el centro como cualquier peaton (peso bajo en centro/errazuriz/costanera, nulo en barrios/ripio). Probado en el navegador: se ve el uniforme correcto, sin errores de consola. Esto es solo la base visual + presencia en el mundo. Pendiente para …
- **04:20** 🏠 `16ed8e2` ✨ Agregado — Atropellos realistas segun velocidad, tanto a peatones como al jugador
  - Tamaño: pequeño (+43 / −6 en 3 archivos) · ⚠️ motor
  - Archivos: `game/game.js` +26/−2, `game/vida.js` +15/−3, `game/vista3d.js` +2/−1
  - Puede afectar a 50 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más
  - Detalle: Antes: el peaton atropellado simplemente "caia" en el sitio por 3s fijos, sin importar la velocidad del auto. Ahora sale lanzado en la direccion del impacto a una fraccion de la velocidad real del auto, desliza con friccion (rebota un poco contra muros) hasta pararse, y el tiempo tirado tambien escala con la velocidad (2.2s a baja velocidad, hasta 9s a mas de 60 km/h). Mismo tratamiento nuevo para…
- **04:15** 🏠 `37ac968` 📝 Notas — Encargo para Gemini: layout del Modulo Central de la Zona Franca
  - Tamaño: pequeño (+73 / −0 en 2 archivos)
  - Archivos: `investigacion/10_zona_franca_modulo_central_PROMPT.md` +46/−0, `PLAN.md` +27/−0
  - Detalle: El usuario quiere esa zona como parte del mundo abierto (sin pantalla de carga), no como interior aparte: patio de comidas, cine, pista de patinaje, NPCs vitrineando. No hay plano oficial en la web, asi que se escribe el prompt para que Gemini investigue con fotos propias del usuario y arme un "mapa hablado" del recorrido antes de modelar.
- **04:13** 🏠 `a126972` ✨ Agregado — Maria Auxiliadora: cuerpo general con textura de ventanas, no color plano
  - Tamaño: pequeño (+5 / −1 en 1 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +5/−1
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El usuario vio el edificio como "un bloque blanco": la foto real solo cubre el unico borde con vista despejada (5m de 39m de perimetro), y el resto usaba un MeshStandardMaterial sin textura (color solido), que se ve como un bloque liso desde cualquier otro angulo. Ahora el cuerpo usa texFachada() con ventanas, igual que otros hitos del juego.
- **04:06** 🏠 `ca74dbf` ✨ Agregado — Fachadas Maria Auxiliadora: elegir frente/lateral por vista despejada real, no por borde mas largo
  - Tamaño: pequeño (+53 / −5 en 3 archivos) · ⚠️ motor
  - Archivos: `PLAN.md` +32/−0, `game/vista3d.js` +19/−4, `game/fachadas.js` +2/−1
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: El borde mas largo del poligono de la Catedral da de lleno contra edificios vecinos pegados (5 de 6 bordes bloqueados incluso a 2m); por eso la foto nunca se veia caminando. Ahora se eligen los bordes con collideWorld real hacia afuera, priorizando el mas largo que de verdad tenga vista. Verificado in-game con colision real: se ve la foto de la torre/reloj de la iglesia.
- **03:54** 🏠 `a67acee` ✨ Agregado — FASE 2: mimo de la Costanera, malabaristas de fuego, paro con batucada e incendios de casas
  - Tamaño: mediano (+343 / −4 en 4 archivos) · ⚠️ motor
  - Archivos: `game/gente.js` +185/−1, `PLAN.md` +106/−0, `game/vista3d.js` +50/−2, `game/vida.js` +2/−1
  - Puede afectar a 44 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
  - Detalle: Eventos y Personajes Locales del roadmap grande: NPC fijo del mimo en la Costanera, malabaristas de fuego rotando por semáforos reales, manifestación esporádica con letrero y batucada procedural (Plaza Muñoz Gamero / Zona Franca), e incendios aleatorios de casas con fuego/humo que se apagan solos. Nuevo sistema de fuego genérico en puntos fijos (vista3d.js updateFuegoExtra) independiente del de lo…
- **03:37** 🏠 `ee17de6` ↩️ Revertido — Revertir micro/interurbano/SAMU a la carroceria vieja: el usuario prefiere como estaban
  - Tamaño: pequeño (+22 / −37 en 4 archivos) · ⚠️ motor
  - Archivos: `game/autos3d.js` +0/−23, `PLAN.md` +20/−0, `game/carroceria.js` +1/−13, `game/vista3d.js` +1/−1
  - Puede afectar a 13 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `robo.js` y más
- **03:33** 🏠 `b69aa28` 📝 Notas — Bitacora: Fase 1 de fachadas foto-realistas terminada y probada
  - Tamaño: pequeño (+16 / −4 en 1 archivos)
  - Archivos: `PLAN.md` +16/−4
- **03:33** 🏠 `02dd967` ✨ Agregado — Fachadas foto-realistas (Fase 1): de una foto saca albedo+normal(Sobel)+roughness+emissive nocturno, con respaldo si falta la foto
  - Tamaño: pequeño (+101 / −0 en 4 archivos)
  - Archivos: `game/fachadas.js` +67/−0, `game/fachadas_test.html` +34/−0, `game/assets/fachadas/maria_auxiliadora_frente.jpg` (binario), `game/assets/fachadas/maria_auxiliadora_lateral.jpg` (binario)
- **03:28** 🏠 `56b5b9a` 📝 Notas — Encargo Maria Auxiliadora para Gemini (fachada foto-realista) + bitacora del sistema de shaders pedido
  - Tamaño: pequeño (+100 / −0 en 2 archivos)
  - Archivos: `investigacion/09_maria_auxiliadora_PROMPT.md` +53/−0, `PLAN.md` +47/−0
- **03:26** 🏠 `a1fda3d` ✨ Agregado — NPCs con memoria: atropellarlos tambien queda grabado (antes solo pegarles o robarles)
  - Tamaño: pequeño (+11 / −6 en 2 archivos)
  - Archivos: `game/ia.js` +9/−5, `game/vida.js` +2/−1
  - Puede afectar a 44 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
- **03:20** 🏠 `0f6d094` 📝 Notas — Colectivos reales de Punta Arenas (9 lineas, patente amarilla, cartel de tarifa); encargo Palacio Sara Braun
  - Tamaño: pequeño (+101 / −7 en 5 archivos) · ⚠️ motor
  - Archivos: `investigacion/08_palacio_sara_braun_PROMPT.md` +42/−0, `PLAN.md` +33/−0, `game/game.js` +15/−1, `game/vista3d.js` +6/−5, `game/autos3d.js` +5/−1
  - Puede afectar a 48 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
- **03:00** 🏠 `a3feff3` ✨ Agregado — Micro, interurbano y ambulancia SAMU sobre la carroceria nueva (bus/sprinter), con librea
  - Tamaño: pequeño (+89 / −3 en 4 archivos) · ⚠️ motor
  - Archivos: `PLAN.md` +46/−0, `game/autos3d.js` +26/−0, `game/carroceria.js` +16/−2, `game/vista3d.js` +1/−1
  - Puede afectar a 13 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `robo.js` y más
- **02:40** 🏠 `9e273aa` ⚡ Rendimiento — Rendimiento: la oclusion ambiental (GTAO) corre solo en graficos ALTOS
  - Tamaño: pequeño (+5 / −3 en 1 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +5/−3
  - Puede afectar a 12 archivos que dependen de lo tocado: `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js` y más
  - Detalle: Medido en la plaza: con GTAO en MEDIOS costaba ~27 fps; sin el, ~50 fps (el bloom y la gradacion de color casi no pesan). MEDIOS pasa de ~27 a ~48 fps; ALTOS queda igual (~25 fps, su proposito es la calidad maxima).
- **02:32** 🏠 `18ee1cf` ✨ Agregado — El juego parte directo en tercera persona, con pantalla de carga estilo GTA (radar) mientras arma el mundo 3D
  - Tamaño: pequeño (+39 / −5 en 2 archivos) · ⚠️ motor
  - Archivos: `game/index.html` +21/−2, `game/game.js` +18/−3
  - Puede afectar a 50 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más

### 2026-12-10 (jueves) · 6 commits · +14658 / −430 líneas

- **20:22** 🏠 `c9735d8` ✨ Agregado — Manejo mas liviano, estacionados fuera de avenidas y reclamos por tapar el transito
  - Tamaño: pequeño (+126 / −20 en 9 archivos) · ⚠️ motor
  - Archivos: `game/taco.js` +91/−0, `game/estacionados.js` +11/−8, `game/fisica.js` +9/−7, `PLAN.md` +6/−0, `game/game.js` +4/−1, `game/transito.js` +2/−2 y 3 más
  - Puede afectar a 47 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js` y más
- **19:36** 🏠 `5cea9da` 📝 Notas — Autos estacionados, robo con puerta, alarma, encargo por robo y controles que revisan el auto
  - Tamaño: mediano (+161 / −12 en 11 archivos) · ⚠️ motor
  - Archivos: `game/robo.js` +68/−0, `game/estacionados.js` +47/−0, `game/fiscaliza.js` +10/−3, `game/game.js` +8/−5, `PLAN.md` +12/−0, `CLAUDE.md` +6/−0 y 5 más
  - Puede afectar a 45 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
- **19:25** 🏠 `baebdec` ✨ Agregado — Autos nuevos: carroceria continua, interior, instancias, abolladuras y fisica de neumaticos
  - Tamaño: mediano (+707 / −51 en 9 archivos) · ⚠️ motor
  - Archivos: `game/carroceria.js` +326/−0, `game/autos3d.js` +185/−0, `game/fisica.js` +101/−0, `game/game.js` +22/−35, `game/vista3d.js` +32/−12, `game/estudio.html` +36/−0 y 3 más
  - Puede afectar a 47 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
- **18:44** 🏠 `2fa2667` ✨ Agregado — Camiones de bomberos, basurero y aljibe; fuego en 3D; autos con proporciones reales
  - Tamaño: mediano (+391 / −77 en 23 archivos) · ⚠️ motor
  - Archivos: `game/vista3d.js` +115/−33, `game/camiones.js` +122/−0, `game/game.js` +42/−19, `tools/sculta/bomberos.sculta` +39/−19, `tools/sculta/basurero.sculta` +28/−0, `tools/sculta/aljibe.sculta` +26/−0 y 17 más
  - Puede afectar a 46 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `carabineros.js`, `carcel.js` y más
- **18:26** 🏠 `92382a1` ✨ Agregado — Sculta para modelado 3D y primer modelo: carro de bomberos
  - Tamaño: pequeño (+26 / −0 en 4 archivos)
  - Archivos: `tools/sculta/bomberos.sculta` +19/−0, `CLAUDE.md` +7/−0, `tools/sculta/bomberos.glb` (binario), `tools/sculta/bomberos.png` (binario)
- **18:09** 🏠 `73a19cc` 📝 Notas — Integra la version avanzada (interiores, trafico, taller, mando, tele) y encargo de investigacion 07
  - Tamaño: grande (+13247 / −270 en 48 archivos) · ⚠️ motor
  - Archivos: `para_ai_studio/02_CODIGO_JUEGO.txt` +7896/−0, `game/vista3d.js` +943/−126, `para_ai_studio/01_CONTEXTO_PROYECTO.md` +575/−0, `game/interiores.js` +400/−0, `game/calle.js` +313/−0, `game/ciudad_extra.js` +245/−28 y 42 más
  - Puede afectar a 26 archivos que dependen de lo tocado: `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `caminos_dev.js`, `camiones.js`, `carcel.js`, `casino3d.js`, `curado.js` y más

### 2026-12-09 (miércoles) · 1 commit · +404262 / −0 líneas

- **07:45** 🏠 `714a2b0` ✨ Agregado — Austral: juego de mundo abierto en Punta Arenas
  - Tamaño: grande (+404262 / −0 en 674 archivos) · ⚠️ motor
  - Archivos: `data/osm_raw.json` +196212/−0, `data/pois_raw.json` +9100/−0, `data/modelos/car-kit/Models/OBJ format/kart-oobi.obj` +6371/−0, `data/modelos/car-kit/Models/OBJ format/kart-oodi.obj` +6023/−0, `data/modelos/car-kit/Models/OBJ format/kart-oopi.obj` +6017/−0, `data/modelos/car-kit/Models/OBJ format/kart-oozi.obj` +5992/−0 y 668 más
  - Puede afectar a 31 archivos que dependen de lo tocado: `adentro.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js` y más
<!-- AUTO:FIN -->
