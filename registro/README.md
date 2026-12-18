# Registro de Austral: cómo funciona

Todo lo que se hace en el juego queda registrado en 5 lugares que se enlazan entre sí. La idea es que cualquiera
(una persona o Claude) pueda saber en un minuto **si algo está roto, desde cuándo, por qué y qué más puede caer**.

| Dónde | Qué responde | Quién lo escribe |
|---|---|---|
| `PIZARRA.md` | ¿Qué está hecho y qué falta? ¿Cuánto cuesta cada cosa? | A mano, al pedir o terminar algo |
| `BITACORA.md` → **Registro de tareas** | ¿Cuándo se pidió y terminó cada tarea? ¿Funcionó al tiro o costó? | A mano, al terminar cada tarea |
| `BITACORA.md` → **Puntos débiles** | ¿Qué sistemas se han roto antes y cómo están? | A mano, cada vez que algo se rompe |
| `BITACORA.md` → **Registro de commits** | ¿Qué cambió en cada commit, a qué hora, y a qué otros archivos puede afectar? | Automático: `python tools/bitacora.py` |
| `registro/AAAA-MM-DD_tarea.md` (**fichas**) | ¿Cómo se hizo, qué se usó, cómo se conectó, qué falló, cómo se probó, qué se puede romper? | A mano, una por tarea |
| `CONEXIONES.md` | ¿Qué archivos dependen de cuál? ¿Dónde chocan los sistemas? | Automático: `python tools/conexiones.py` |
| `registro/ultimo_chequeo.md` | ¿El juego está sano ahora? (sintaxis, scripts, json, choques, nada privado en git) | Automático: `python tools/chequeo.py` |

Además, `PLAN.md` tiene el detalle técnico largo de cada pedido (sobre todo de antes del 17 de diciembre) y
`CLAUDE.md` las reglas y trampas conocidas.

## Cómo revisar rápido si algo falla
1. `python tools/chequeo.py` → si dice FALLA, ahí está el archivo y la línea.
2. Si el chequeo pasa pero el juego se porta raro: abrir `BITACORA.md` → **Registro de commits**, mirar los últimos
   que dicen **⚠️ motor** o **Puede afectar a** el sistema que falla, y abrir su **📋 Ficha**.
3. **Puntos débiles**: ¿ese sistema ya se había roto antes? La ficha dice cómo se arregló esa vez.
4. `CONEXIONES.md`: ¿quién más toca ese archivo? Ahí suele estar el choque.

## Pasos al terminar una tarea (regla para quien trabaje, incluido Claude)
1. `python tools/chequeo.py` tiene que decir TODO BIEN.
2. Probar en el navegador (`index.html?prueba=N`) y anotar qué se midió.
3. Commit.
4. Escribir la ficha copiando `registro/PLANTILLA.md` (nombre: `AAAA-MM-DD_tema.md`) con el código del commit.
5. Agregar la fila en **Registro de tareas** (y en **Puntos débiles** si algo se rompió).
6. Mover la tarea en `PIZARRA.md` a "Ya hecho" con su enlace.
7. `python tools/bitacora.py` (regenera la bitácora y `CONEXIONES.md`) y commit.

## Fichas
| Fecha | Ficha | Resultado |
|---|---|---|
| 2026-12-17 | [Vida nocturna](2026-12-17_vida-nocturna.md) | 🔁 |
| 2026-12-17 | [Identidad artística](2026-12-17_identidad-artistica.md) | ✅ |
| 2026-12-18 | [Yonleixton, extranjeros y autos argentinos](2026-12-18_yonleixton-extranjeros.md) | 🔁 |
| 2026-12-18 | [Mapa grande rediseñado](2026-12-18_mapa-grande.md) | 🔁 |
| 2026-12-18 | [Música flaite](2026-12-18_musica-flaite.md) | 🔁 |
| 2026-12-18 | [Radio APAGADA](2026-12-18_radio-apagada.md) | 🩹 |
| 2026-12-18 | [Zonas y modo desarrollador](2026-12-18_zonas-modo-x.md) | 🔁 |
| 2026-12-18 | [Sistema de registro](2026-12-18_sistema-de-registro.md) | 🔁 |
| 2026-12-18 | [Caminos de peatones con X](2026-12-18_caminos-peatones.md) | 🔁 |
| 2026-12-18 | [Semáforos, asustados y dron](2026-12-18_semaforos-asustados-dron.md) | 🔁 |
| 2026-12-18 | [Más peatones](2026-12-18_mas-peatones.md) | ✅ |

Las tareas de antes del 17 de diciembre no tienen ficha: su detalle está en `PLAN.md` (la tabla **Registro de tareas**
de la bitácora dice en qué sección).
