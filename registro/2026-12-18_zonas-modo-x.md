# Zonas Norte / Centro / Sur y modo desarrollador (X)

| | |
|---|---|
| **Estado** | 🔁 funcionó después de 3 rondas de arreglos · delimitación aprobada por Seba |
| **Pedido** | 2026-12-18 ~04:05 ("ya vamo delimitando el mapa") |
| **Listo** | 2026-12-18 04:27 |
| **Commits** | `b6f29b6` |
| **Intentos** | 3 |
| **Pizarra** | H.27 · pendientes 1.4, 1.5, 1.6 |
| **Chequeo** | ✅ (sintaxis con node) |

## Qué se pidió
Dividir la ciudad a gran escala como los sectores de GTA VI (Norte, Centro, Sur) para después trabajar zona por zona;
verlo en una imagen con colores (norte amarillo, centro morado, sur celeste) y en el juego con la tecla X como modo desarrollador.

## Qué se hizo
- 3 zonas con límites reales: Río de las Minas (norte/centro) y Av. Independencia + Av. Salvador Allende (centro/sur).
  188 barrios asignados (112 / 23 / 53).
- Cartel grande al cambiar de zona; la lámina del barrio dice su zona; capa "Zonas" en el mapa grande.
- **X = modo desarrollador**: los límites se ven como cortinas de luz en la calle (sin colisión, el jugador normal no los ve),
  borde de pantalla del color de la zona y panel con zona, barrio, posición, distancia a cada límite, peatones y fps.
- Imagen `referencias/zonas/zonas_punta_arenas.png`.

## Cómo funciona y cómo se conecta
- **Archivo nuevo:** `zonas.js` (`ZONAS`). Los límites son listas de puntos (`LIM_NORTE`, `LIM_SUR`) sacadas del río y
  de las avenidas del mapa, simplificadas y editables a mano. `ZONAS.en(x, y)` compara la posición con la altura del
  límite en esa x. Fuera de las puntas el límite sigue derecho.
- **Archivos tocados:** `mapa.js` (capa y nombres de zona), `arte.js` (zona en la lámina de barrio),
  `editor.js` (publica `window.EDITOR_ON` para que X no choque con la X de "eliminar" del editor), `index.html`.
- **Usa de otros:** `MAP.barrios`, `MAP.sea`, `inSea`, `currentBarrio`, `player`, `mapaOn`, `celAbierto`, `FOTO`,
  `ARRESTO`, `CARCEL`, `VISTA3D.proyectar` (para dibujar las cortinas sobre el 3D), `GRABADO`.
- **Envuelve o modifica:** nada de otros archivos.

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | El cartel se montaba con el aviso "TERCERA PERSONA" | Los dos arriba al centro | Cartel más abajo (25 %) |
| 1 | "ZONA CENTRO" no aparecía en el mapa | Su lugar lo ocupaban los íconos de la Plaza | Nombre en otro punto y siempre visible |
| 2 | El color de las zonas pintaba el mar | El tinte cubría todo el rectángulo | Recorte: rectángulo menos el polígono del mar |
| 2 | Las líneas seguían derecho por el campo del oeste | Extensión horizontal | Se dibujan desde x = −3700 |
| 1 | En node, `ZONAS` no existía | Se definía con `W.ZONAS` (W = window) | Leer `window.ZONAS` en las pruebas |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Barrios nombrados | Lorca Norte · 18 de Septiembre y Panicucci Sur | ✅ |
| Teletransporte a Lorca y a 18 de Septiembre | Cartel ZONA NORTE / ZONA SUR | ✅ (capturas) |
| Mapa grande | 3 zonas, nombres, sin color en el mar | ✅ (captura) |
| X frente al límite del río | Cortina amarilla y panel | ✅ (captura) |
| Costo de X prendido | Bajo | ~2 fps menos (en ALTOS: 26 → 23); apagado no cuesta |
| Consola | Sin errores | 0 errores |

## Riesgos: qué se puede romper
- Si se cambia la tecla X en otro sistema, revisar `zonas.js` (hoy no se activa con editor, foto, mapa, celular ni menús).
- `mapa.js` llama a `ZONAS.dibujarMapa`: si se borra `zonas.js`, el mapa lo salta (revisa `window.ZONAS`).

## Cómo deshacerlo
`git revert b6f29b6`.

## Pendiente
- ✅ Límites aprobados por Seba tal como están (El Pingüino en Centro, Barrio Croata en Norte). ✅ Subido a GitHub.
- Barrios dentro de cada zona, incluida La Chilota (1.6).
