# Caminos de peatones visibles con X (pizarra 2.1)

| | |
|---|---|
| **Estado** | 🔁 varios intentos |
| **Pedido** | 2026-12-18 ~05:30 |
| **Listo** | 2026-12-18 05:56 (hora del commit) |
| **Commits** | `5273587` |
| **Intentos** | 3 |
| **Pizarra** | 2.1 |
| **Chequeo** | ✅ (`python tools/chequeo.py`) |

## Qué se pidió
Ver en el modo desarrollador (tecla X) por dónde camina la gente: líneas amarillas con flechas, los cruces en otro
color y en rojo lo que esté mal. Es la base para arreglar después que los peatones no pisen la calle (2.2) y los
cruces con semáforo (2.4).

## Qué se hizo
- Con X, en 110 m alrededor del jugador, aparecen pintadas en el suelo (los edificios las tapan):
  - **amarillo** con flechas dobles: la vereda por donde camina cada peatón (se camina en los dos sentidos);
  - **celeste a rayas**: cruce de calzada en una esquina;
  - **verde punteado**: doblar la esquina sin cruzar calle;
  - **rojo**: vereda que cae sobre la calzada, dentro de un edificio o en el mar, y cruces en diagonal por el medio de
    la esquina o que atraviesan un edificio.
- Sobre cada peatón cercano, una flecha con hacia dónde va (celeste si está cruzando) y un aro rojo si está parado en
  la calzada sin estar cruzando.
- El panel de X suma: % de vereda mal ubicada, cruces de calzada, cruces mal hechos y peatones en la calzada.

## Cómo funciona y cómo se conecta
- **Archivos nuevos:** `game/caminos_dev.js` (se carga justo después de `zonas.js`).
- **Archivos tocados:** `game/zonas.js` → el panel de X agrega las filas que otros archivos empujen a `ZONAS.dev.filas`;
  `game/index.html` → carga el archivo nuevo.
- **Expone:** `window.CAMINOS_DEV` (`stats` y `resumen(x, y, radio)` para medir sin dibujar, desde la consola).
- **Usa de otros:** de `vida.js` `puntoVereda`, `fueraDeCalzada`, `enCalzada`, `CAMINABLE` y la misma regla de
  `empezarCruce` (así lo dibujado es exactamente lo que hacen los peatones); de `game.js` `roads`, `roadGrid`, `gQuery`,
  `collideWorld`, `inSea`, `nearestOnSeg`, `view`, `player`; de `vista3d.js` `EXTRAS3D` (THREE, escena y altura del
  terreno) y `VISTA3D.proyectar`.
- **Envuelve o modifica:** nada. Solo lee.

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | Las líneas se veían a través de los edificios | Se dibujaban en un canvas encima de la pantalla | Pasaron a cintas 3D dentro de la escena (solo las flechas de cada peatón siguen en el canvas) |
| 2 | Error de sintaxis al reemplazar el dibujo | El corte automático tomó la línea equivocada | Se rehízo a mano; `node` y `chequeo.py` lo revisan |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| X en la Plaza y en la esquina (-79, 25) vista desde arriba | Veredas, cruces y errores visibles y tapados por edificios | ✅ |
| fps con X y sin X | Sin diferencia | ✅ 21 y 20 (la pestaña de prueba anda lenta igual) |
| Consola | Sin errores del archivo nuevo | ✅ |
| 45 peatones (el máximo de siempre) al mediodía en el Centro, 1 minuto | Ver si caminan por donde deben | 0 % en la calzada; 3,2 % del tiempo dentro de un edificio (esquinas de Bories y Errázuriz); 3 de 5 cruces en diagonal; ninguno pegado |
| `CAMINOS_DEV.resumen(0, 0, 400)` | Números para la 2.2 | 565 de 6.399 puntos de vereda mal (9 %), 91 cruces, 69 cruces mal |

## Riesgos: qué se puede romper
- Si se cambia la forma de caminar en `vida.js` (`puntoVereda`, `fueraDeCalzada`, `empezarCruce`), el dibujo sigue
  usando las funciones nuevas, pero la copia de la regla de cruce de `datosNodo` hay que actualizarla a mano.
- Lo calculado por calle queda guardado: si una calle cambia en vivo (editor), se ve la línea vieja hasta recargar.

## Cómo deshacerlo
`git revert 5273587`.

## Pendiente
- Lo que muestra en rojo es la lista de trabajo de la 2.2: tramos de vereda dentro de edificios (calles angostas como
  Errázuriz y Chiloé), en la Plaza la línea va por el pasto y no por el pastelón, y cruces en diagonal por el medio
  de las esquinas.
