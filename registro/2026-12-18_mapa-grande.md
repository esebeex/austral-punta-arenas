# Mapa grande rediseñado

| | |
|---|---|
| **Estado** | 🔁 funcionó después de 3 rondas de arreglos en la misma sesión |
| **Pedido** | 2026-12-18 ~02:20 |
| **Listo** | 2026-12-18 02:54 |
| **Commits** | `4db4ae6` |
| **Intentos** | 3 |
| **Pizarra** | H.24 |
| **Chequeo** | ✅ (sintaxis con node) |

## Qué se pidió
Los mensajes aparecían encima del mapa y el mapa estaba saturado de letras. Mejorar su estética "al 100 %".

## Qué se hizo
- Fondo de atlas nocturno: rayado, olas grabadas, costa iluminada, calles con la paleta del juego.
- Etiquetas que no se encuentran (cada nombre reserva su espacio), barrios según importancia y zoom.
- Rosa de los vientos, escala, leyenda, cabecera con pestañas, ruta GPS animada, jugador y destino que pulsan.
- Los avisos y WhatsApp ya no quedan encima del mapa.

## Cómo funciona y cómo se conecta
- **Archivo tocado:** `mapa.js` (casi entero), `game.js` (una línea: `if (!mapaOn) VISTA3D.render(dt)`), `index.html`
  (el mapa queda encima de todo, z-index 30), `yonleixton.js` (WhatsApp espera a que se cierre el mapa).
- **Cómo:** `construirBase()` dibuja una sola vez el fondo grande y reemplaza al de `game.js` envolviendo `toggleMapa`.
  `libre()` lleva una lista de cajas ocupadas para que ningún nombre se monte. Cachés: `fondoC`, `baseChica()`, `errazuriz()`.
- **Usa de otros:** `PUNTOS_MAPA` (puntos.js), `ZONAS` (desde el 18 dic), `CARAB_MAPA`, `FISCALIZA`, `VIDA`, `PAD` (mando).
- **Envuelve o modifica:** `toggleMapa` de `game.js`. `mando.js` modifica `MAPA` (navegar con el control).

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | Nombres debajo de la cabecera y la leyenda | Esas zonas no estaban reservadas | Se reservan antes de poner nombres |
| 1 | El mapa iba a 26 fps | El 3D se seguía dibujando detrás del mapa | No dibujar el 3D con el mapa abierto + cachés del fondo → 65 fps |
| 2 | Rosa de los vientos deforme | Puntas mal calculadas | Se redibujó |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Capturas en zoom 1, medio y alto | Nada encimado | ✅ |
| Rendimiento con el mapa abierto | ≥ 50 fps | 65 fps en todos los zoom |
| Cerrar el mapa | El 3D vuelve a dibujarse | ✅ |

## Riesgos: qué se puede romper
- Mientras el mapa está abierto el 3D no se dibuja: algo que necesite el 3D con el mapa abierto no se va a ver.
- El mapa tapa todo (z-index 30): avisos nuevos deben esperar a que se cierre (`mapaOn`).

## Cómo deshacerlo
`git revert 4db4ae6` (las zonas del 18 dic dibujan sobre este mapa: revertir también `b6f29b6` o ajustar `mapa.js`).

## Pendiente
- Ruta del GPS dibujada sobre la calle en 3D (1.7).
