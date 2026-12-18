# Plan de migración a Unreal Engine 5

**Estado:** 💡 idea grande, todavía no se empieza (2026-12-18). Cuando se empiece, cada tarea se marca aquí con ✅/🟡/⬜
como en `PIZARRA.md`, y cada una lleva su ficha en `registro/`.

Pasar el juego a Unreal Engine 5 para que se vea lo más cercano a GTA VI y se abra como un **.exe** (quien solo juega no
necesita Epic ni Unreal; solo quien desarrolla). No hay conversión automática: es rehacer el código con el mismo mapa,
historia, diálogos y reglas. Decidirlo entre los dos. Lo que se arme antes aquí (historia, misiones, cómo se siente
jugar) se aprovecha al migrar.

**Ojo con el tiempo:** "Tiempo" es lo que trabaja Claude. En Unreal ustedes hacen más a mano (editor, Blueprints,
probar), así que el tiempo real de cada fase es unas 3 a 5 veces eso; la columna **Semanas** de abajo ya lo incluye.

| Fase | Qué se logra | Tokens | Tiempo Claude | Semanas reales |
|---|---|---|---|---|
| 0 | Unreal instalado, proyecto y repo listos | 100k | 1 h | 1 |
| 1 | Punta Arenas entera en Unreal, cargando por pedazos | 2M | 12 h | 1–2 |
| 2 | Caminar, manejar, cámaras, día/noche, clima, HUD | 1,9M | 10,5 h | 1–2 |
| 3 | Peatones, tráfico, semáforos, colectivos | 2,2M | 10,5 h | 2–3 |
| 4 | Peleas, armas, Carabineros, arresto, cárcel | 2,4M | 11 h | 2–3 |
| 5 | Locales, interiores, celular, radio, talleres, historia, .exe | 2,9M | 14 h | 3–4 |
| **Total** | **Lo mismo que hoy, en Unreal** | **~11,5M** | **~59 h** | **2 a 4 meses** |

## Fase 0 · Preparar
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.0.1 | Instalar Unreal 5 y crear el proyecto | Desde Epic Games Launcher (una vez), proyecto C++ "Austral", acceso directo al editor en el escritorio | — | 2–3 h (ustedes) |
| 14.0.2 | Aprender lo básico del editor | Moverse, poner objetos, darle Play, guardar | — | 3–5 días (ustedes) |
| 14.0.3 | Repo aparte con Git LFS | Los archivos de Unreal pesan mucho; GitHub normal no sirve | 40k | 30 min |
| 14.0.4 | Reglas y estructura del proyecto | Carpetas, nombres, `CLAUDE.md` del proyecto nuevo | 60k | 30 min |

## Fase 1 · La ciudad
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.1.1 | Relieve | Exportar el DEM de `map.js` a heightmap para el Landscape | 120k | 1 h |
| 14.1.2 | Calles y veredas | Exportar a mallas 3D por bloques (asfalto, solera, vereda, demarcación) | 300k | 2 h |
| 14.1.3 | Los 57 mil edificios | Por bloques, con alturas, techos y estilo por barrio | 400k | 2–3 h |
| 14.1.4 | Mar, costa y Río de las Minas | | 200k | 1 h |
| 14.1.5 | Árboles y pasto | Con el sistema de Foliage | 150k | 45 min |
| 14.1.6 | Carga por pedazos | World Partition + primera prueba caminando en la Plaza | 250k | 1,5 h |
| 14.1.7 | Hitos | Catedral, Plaza, Costanera, monumentos, Cerro de la Cruz | 400k | 2 h |
| 14.1.8 | Materiales | Paleta "Grabado del viento", fachadas, ventanas de noche | 200k | 1 h |

## Fase 2 · Lo básico
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.2.1 | Yonleixton | Caminar, correr, cámara en 3ª persona | 200k | 1 h |
| 14.2.2 | Autos | Chaos Vehicles: manejo, física por superficie (ripio, hielo) | 400k | 2 h |
| 14.2.3 | Subir, bajar y robar autos | Puerta, alarma, puente | 250k | 1,5 h |
| 14.2.4 | Día y noche | Cielo austral con estrellas reales y aurora | 250k | 1,5 h |
| 14.2.5 | Clima | Viento con ráfagas, lluvia, nieve | 250k | 1,5 h |
| 14.2.6 | HUD y mapas | Minimapa, mapa grande, GPS | 350k | 2 h |
| 14.2.7 | Guardar partida | | 100k | 30 min |
| 14.2.8 | Mando PS4/DualSense | | 80k | 30 min |

## Fase 3 · Vida en la calle
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.3.1 | Peatones | Modelos, ropa, arquetipos por barrio y hora (Mass AI para multitudes) | 500k | 2–3 h |
| 14.3.2 | Caminos, cruces y semáforos | Lo hecho en la 2.1/2.4, más asustados que huyen | 300k | 1,5 h |
| 14.3.3 | Tráfico | Grafo de calles, semáforos, adelantar, taco | 500k | 2–3 h |
| 14.3.4 | Colectivos, micros y camiones de servicio | | 300k | 1,5 h |
| 14.3.5 | Autos estacionados | | 150k | 45 min |
| 14.3.6 | Reacciones y diálogos chilenos | Bocinas, reclamos, extranjeros | 250k | 1 h |
| 14.3.7 | Conversación con IA | | 150k | 45 min |

## Fase 4 · Acción
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.4.1 | Peleas | Golpes, combos, bloqueo, vida | 400k | 2 h |
| 14.4.2 | Armas y rueda | Palo, pala, martillo, cuchillo | 250k | 1 h |
| 14.4.3 | Atropellos y sangre | Física de muñeco (ragdoll) | 250k | 1 h |
| 14.4.4 | Testigos y búsqueda | Denuncias, nivel de búsqueda | 250k | 1 h |
| 14.4.5 | Carabineros | En auto y a pie, con su audio real | 400k | 2 h |
| 14.4.6 | Arresto, prontuario y juez | | 200k | 1 h |
| 14.4.7 | Cárcel jugable | | 500k | 2–3 h |
| 14.4.8 | Asustados que huyen | | 100k | 30 min |

## Fase 5 · Lo demás y el .exe
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.5.1 | Interiores de casas y locales | | 400k | 2 h |
| 14.5.2 | Vida nocturna | 5 locales, tragos, curado, guardias | 500k | 2–3 h |
| 14.5.3 | Celular y apps | Ruta Austral, Muro Austral, Mis Deudas, GPS | 400k | 2 h |
| 14.5.4 | Radio y música flaite | | 200k | 1 h |
| 14.5.5 | Talleres de tuning y gomerías | | 400k | 2 h |
| 14.5.6 | Casino, supermercados, kioscos, bencineras | | 400k | 2 h |
| 14.5.7 | Historia de Yonleixton | Deudas, WhatsApp, pasaporte, final | 250k | 1 h |
| 14.5.8 | Murales, modo foto e identidad artística | | 250k | 1 h |
| 14.5.9 | Empaquetar el .exe | Probarlo en otro PC (el de Rorro) y subirlo a Drive o Mega | 60k | 30 min |

## Por qué Unreal
- Es el motor más cercano a GTA VI en lo visual: luz realista (Lumen), mucho detalle (Nanite) y mundos abiertos que
  cargan por pedazos (World Partition).
- Trae física de autos (Chaos Vehicles), multitudes (Mass AI) y animaciones.
- Gratis hasta que el juego gane más de un millón de dólares.
- El PC de Seba aguanta: RTX 2060, 48 GB de RAM, Ryzen 7 3700X, disco de sobra.

## Lo que cambia al trabajar
- **Mejor:** lo visual se arregla a mano en el editor (poner, mover, iluminar) y se ve al tiro.
- **Más lento con Claude:** el C++ tarda minutos en compilar, Claude no ve el editor (solo capturas) y no puede
  editar Blueprints. Claude escribe el código, genera los datos del mapa y guía; ustedes arman en el editor.
- El juego terminado se empaqueta como un **.exe**: para jugar no se necesita Epic ni Unreal.

## Regla de oro: hecho para trabajar con Claude
Seba y Rorro trabajan siempre dando instrucciones a Claude. Por eso el proyecto se arma para que Claude pueda hacer
casi todo sin tocar el editor:
- **Código en C++, no en Blueprints** (Claude no puede editar Blueprints). Si hace falta alguno, que sea mínimo y solo
  llame a C++.
- **Datos en archivos de texto** (JSON o tablas CSV importadas como DataTables): peatones, autos, locales, diálogos,
  misiones, precios. Claude los cambia directo.
- **El mapa se genera con scripts** desde los datos de siempre (`map.js` / OSM), no a mano.
- Cada uno necesita **Unreal instalado** en el PC desde donde le pide cosas a Claude (para compilar, probar y
  empaquetar). **No hace falta tenerlo abierto**: Claude compila, importa, abre el juego para probar y empaqueta desde
  la terminal. Mejor con el editor cerrado mientras Claude compila.
- El modo desarrollador (X: dron, caminos, panel, notas del editor) va dentro del juego. Se empaqueta en
  **Development** para ustedes y en **Shipping** (sin modo X ni consola) para jugadores.

## Primer paso cuando se decida
Fase 0 completa y la tarea 14.1.6 con solo la Plaza y unas cuadras: así se ve cómo queda antes de mudar todo.

