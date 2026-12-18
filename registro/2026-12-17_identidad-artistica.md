# Identidad artística "Grabado del viento"

| | |
|---|---|
| **Estado** | ✅ funcionó al primer intento |
| **Pedido** | 2026-12-17 17:54 |
| **Listo** | 2026-12-17 18:33 |
| **Commits** | `d7eab9e` |
| **Intentos** | 1 |
| **Pizarra** | H.21 |
| **Chequeo** | ✅ (sintaxis con node; el chequeo automático aún no existía) |

## Qué se pidió
Un plan artístico para darle identidad propia al juego (no parecerse a GTA) y ejecutarlo.

## Qué se hizo
- Portada ilustrada animada, letra y paleta propias en el HUD, placa con el nombre de la calle.
- 12 murales para descubrir (E para mirar): $8.000 cada uno y $250.000 al completarlos. Lámina al entrar a un barrio.
- Cielo nuevo: estrellas reales (Cruz del Sur), Vía Láctea, aurora austral, nubes lenticulares, atardecer rosado.
- Modo foto (tecla I) con filtros y postal; música de ambiente generada; hojas y ráfagas; brújula del viento.

## Cómo funciona y cómo se conecta
- **Archivos nuevos:** `grabado.js` (`GRABADO`: dibujo con estilo de grabado, paleta `GRABADO.PAL`), `arte.js` (`ARTE`, `FOTO`).
- **Archivos tocados:** `vista3d.js` (cielo, aurora, cámara del modo foto), `index.html` (letra y estilos), `game.js`, `puntos.js`.
- **Expone:** `GRABADO`, `ARTE`, `FOTO`, `ARTE3D_FRAME`, `ARTE.forzarAurora`.
- **Usa de otros:** `ESTILOS_BARRIOS` (colores de cada barrio para la lámina), `currentBarrio`, `CLIMA`, `SND`, `TALLERES`.
- **Envuelve o modifica:** agrega a `EXTRAS3D` (de `noche.js`) y escribe `MENU_ABIERTO`.

## Qué falló y cómo se arregló
Nada en esta tarea.

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Portada, lámina de barrio, murales | Se ven y cobran | ✅ |
| Aurora (`ARTE.forzarAurora = true`) | Aparece de noche | ✅ |
| Modo foto (I) | Mundo quieto, filtros | ✅ |
| Rendimiento | Sin perder fps | 60 a 64 en MEDIA; 32 a 33 en ALTOS (igual que antes) |

## Riesgos: qué se puede romper
- Con `FOTO.on` el mundo está quieto y `vista3d.js` usa `FOTO.cam`: si algo nuevo se mueve "solo", revisar que respete `FOTO.on`.
- Todo lo nuevo debe usar `GRABADO.PAL` y `var(--letra)` para que el estilo sea parejo.

## Cómo deshacerlo
`git revert d7eab9e`. Ojo: `yonleixton.js`, `zonas.js` y la lámina de barrio usan `GRABADO` y `ARTE`.

## Pendiente
- Pasar celular y tiendas al estilo nuevo (10.2).
