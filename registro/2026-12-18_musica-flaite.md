# Música flaite "bajo reventando"

| | |
|---|---|
| **Estado** | 🔁 funcionó después de 2 arreglos (uno en cada parte) |
| **Pedido** | 2026-12-18 ~02:58 (música) y ~03:08 (minuto al azar) |
| **Listo** | 2026-12-18 03:05 y 03:13 |
| **Commits** | `09b20af` `3f2b40a` |
| **Intentos** | 2 + 2 |
| **Pizarra** | H.25 · pendiente 12.2 (pasarle los mp3 a Rorro) |
| **Chequeo** | ✅ (sintaxis con node) |

## Qué se pidió
Que los autos flaites suenen con 12 temas de bajo saturado, con sonido realista por distancia y a ratos al azar;
que en un auto flaite la radio tenga esos temas; que tunear tu auto como flaite los desbloquee con aviso. Después:
que cada tema parta **sí o sí** en un minuto al azar.

## Qué se hizo
- Los autos flaites del tráfico prenden y apagan la música en ratos al azar; suena desde el auto, solo el bajo de lejos.
- Emisora "🔊 Bajo Reventando" en autos flaites; se desbloquea para siempre al tunear (suspensión bajada + parlante + neón o polarizado).
- Cada auto parte su tema entre el 10 % y el 90 %; si te alejas y vuelves, el tema siguió avanzando. La radio también parte a mitad de tema.

## Cómo funciona y cómo se conecta
- **Archivo nuevo:** `flaitemusica.js` (`MUSICA_FLAITE`). Temas en `game/assets/musica_flaite/` + `lista.json`.
  **Los mp3 están en `.gitignore` y nunca se suben** (derechos de autor, 84 MB).
- **Cadena de audio:** elemento `<audio>` → graves (lowshelf) → filtro que cierra con la distancia (lowpass) →
  izquierda/derecha según el ángulo de la cámara → volumen `0,95·(1 − d/150)^1,7` → salida general del juego (`SND`).
  Solo 2 voces: los 2 autos flaites más cercanos.
- **Archivos tocados:** `radio.js` (salta emisoras con `disponible()` falso), `tuning.js` (apaga el dembow sintético
  de los autos del tráfico si hay mp3), `tools/servidor_juego.py` (responde pedidos por pedazos — Range — para poder adelantar).
- **Envuelve o modifica:** agrega una emisora a `RADIO.EMISORAS` y envuelve `RADIO.detener` (`radio.js`).

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | `tuning.js` con error de sintaxis (pillado antes de jugar) | Un comentario `//` se comió el resto de la línea | Comentario a su propia línea |
| 1 (minuto al azar) | Los temas partían igual desde el segundo 0 | `servidor_juego.py` no aceptaba pedidos por pedazos, y sin eso el navegador no puede adelantar | Se agregó Range (206 / 416) al servidor |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Volumen a 4 m / 60 m / 400 m | Fuerte / solo bajo / nada | 0,90 · 0,42 (filtro 366 Hz) · apagado |
| Izquierda/derecha | Cambia al girar la cámara | ✅ |
| Emisora en auto normal / flaite | No aparece / suena con nombre del tema | ✅ |
| Desbloqueo al tunear | Aviso y queda guardado | ✅ |
| Minuto al azar en 4 autos (esperado/real) | Iguales | 2,56/2,56 · 2,73/2,72 · 0,05/0,06 · 2,38/2,38 min |
| Servidor | Responde 206 | ✅ con curl |

## Riesgos: qué se puede romper
- Si se cambia `tools/servidor_juego.py` y se pierde Range, los temas vuelven a partir desde 0 (no tira error, solo se nota al escuchar).
- Sin los mp3 (quien baja de GitHub), el juego usa el ritmo sintético de siempre.

## Cómo deshacerlo
`git revert 3f2b40a 09b20af`.

## Pendiente
- Pasarle los mp3 a Rorro aparte (12.2).
