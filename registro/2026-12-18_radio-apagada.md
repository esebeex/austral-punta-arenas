# Radio APAGADA que apaga de verdad

| | |
|---|---|
| **Estado** | 🩹 error que venía del juego original; se arregló apenas se notó |
| **Pedido** | 2026-12-18 03:16 ("creo que ya no hay opción de apagar radio") |
| **Listo** | 2026-12-18 03:18 |
| **Commits** | `d6151a4` |
| **Intentos** | 1 |
| **Pizarra** | H.26 |
| **Chequeo** | ✅ (sintaxis con node) |

## Qué se pidió
Que se pueda apagar la radio.

## Qué se hizo
La opción APAGADA existía, pero en autos con parlante de bajo (todos los flaites) prendía un dembow sintético. Ahora es silencio.

## Cómo funciona y cómo se conecta
- **Archivo tocado:** `tuning.js`: se sacó la línea que devolvía el dembow cuando `RADIO.actual === "APAGADA"` y el auto tenía parlante.
- **Se cruza con:** `radio.js` (lista de emisoras) y `flaitemusica.js` (emisora flaite). La música de los autos flaites de la calle sigue sonando, porque viene de ellos.

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| — | APAGADA sonaba en autos con parlante | Regla del juego original: "parlante + radio apagada = dembow" | Se quitó la regla |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Recorrer la ruedita en un auto flaite | APAGADA está en la lista | ✅ |
| Elegir APAGADA con la emisora flaite sonando | Se corta | ✅ |

## Riesgos: qué se puede romper
Ninguno conocido.

## Cómo deshacerlo
`git revert d6151a4`.
