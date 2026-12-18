# Más peatones: de 45 a 90

| | |
|---|---|
| **Estado** | ✅ funcionó al primer intento |
| **Pedido** | 2026-12-18 ~06:50 |
| **Listo** | 2026-12-18 07:05 (hora del commit) |
| **Commits** | `d4a64de` |
| **Intentos** | 1 |
| **Pizarra** | — (pedido directo) |
| **Chequeo** | ✅ (`python tools/chequeo.py`) |

## Qué se pidió
Más peatones en la calle.

## Qué se hizo
- `GENTE_MAX` pasó de 45 a 90 (`vida.js`; ahora es `let`, se puede cambiar desde la consola para probar).
- Para que no se ponga lento: las personas que quedan fuera de la pantalla no se animan (`personajes.js`,
  `actualizarPersonas` recibe la cámara y revisa si están en el cuadro) y la sombra propia llega a 20 m en vez de 26.

## Cómo funciona y cómo se conecta
- **Archivos tocados:** `vida.js` (`GENTE_MAX`), `personajes.js` (`actualizarPersonas(dt, pos, camara)`, nivel de
  detalle), `vista3d.js` (le pasa la cámara).
- **Envuelve o modifica:** nada. La densidad por zona y hora de `gente.js` sigue igual (fracción de `GENTE_MAX`).

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Lógica de peatones con 90 | Barata | 2,2 ms por cuadro |
| Dibujo por persona visible (antes del ahorro) | — | ~0,7 ms cada una; animación ~6 ms y sombras ~7 ms del total |
| fps a mediodía en la Plaza | 90 como los 45 de antes | Antes: 45 → 21 fps, 90 → 15. Después: 90 → 18,5 fps. (La pestaña de prueba anda lenta porque el juego del usuario estaba abierto al mismo tiempo.) |

## Riesgos: qué se puede romper
- Una persona fuera de pantalla queda congelada en su pose hasta que vuelve al cuadro: si algo la muestra sin la
  cámara principal (espejos, otra vista), se verá quieta.

## Cómo deshacerlo
`git revert d4a64de`.
