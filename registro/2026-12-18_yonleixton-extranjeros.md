# Yonleixton, extranjeros con diálogos y autos argentinos

| | |
|---|---|
| **Estado** | 🔁 funcionó después de 2 arreglos en la misma sesión |
| **Pedido** | 2026-12-18 ~02:10 |
| **Listo** | 2026-12-18 02:48 |
| **Commits** | `2e78ecb` |
| **Intentos** | 2 |
| **Pizarra** | H.23 · pendientes 6.3, 6.4 |
| **Chequeo** | ✅ (sintaxis con node) |

## Qué se pidió
Que el protagonista sea **Yonleixton Maikeljakson**, colombiano sin papeles, con deudas en Colombia y en Punta Arenas,
que necesita plata para irse. Diálogos chistosos "vinagres" entre chilenos y extranjeros (venezolanos, colombianos,
argentinos de compras) y algunos autos argentinos de patente negra que manejen mal.

## Qué se hizo
- Presentación la primera vez; deudas con Don Efraín (Cali, $650.000) y Don Ñato (Punta Arenas, $480.000) con interés
  diario (2 % y 1,5 %, tope el doble); WhatsApp de cobradores, mamá y primo; app **Mis Deudas** (abonos de $50.000,
  pasaporte, pasaje $390.000); final con vuelta de tuerca.
- Prontuario y juez con su nombre, edad (27), nacionalidad y situación migratoria.
- Extranjeros caminando con nombres y frases propias; la IA de la gente habla según su país.
- Autos argentinos: 2,5 % del tráfico (7 % cerca de la Zona Franca y la Costanera): zigzag, frenazos, no ceden, se pasan la roja.
- El mimo vuelve a su puesto si lo espantan y te alejas más de 90 m (arreglo de un error de antes).

## Cómo funciona y cómo se conecta
- **Archivo nuevo:** `yonleixton.js` (`PROTA`, `ARGENTINOS`, `FRASE_PEATON`). Guarda en `localStorage` con `LS + "yonle_*"`.
- **Archivos tocados:** `celular.js` (expone `C.APPS` para apps externas), `vida.js` (respuestas con `FRASE_PEATON`),
  `arrestoUI.js` (prontuario), `ia.js` (país del NPC), `vista3d.js` (patente negra "REPÚBLICA ARGENTINA"),
  `autos3d.js` (los autos con patente especial no van instanciados), `gente.js` (mimo), `servidor_editor.py`.
- **Envuelve o modifica:** `VIDA.hud` (línea de deudas), `spawnNPC` y `updateNPC` de `game.js` (autos argentinos y su
  manejo), `spawnPeaton` (extranjeros), `TRANSITO.DIALOGOS` (frases nuevas). **Estos envoltorios son el punto de
  choque**: otros archivos también envuelven `spawnPeaton` (`gente.js`, `calle.js`).

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | La línea de deudas no aparecía en el HUD | Se envolvió `hudDinero`, que el HUD ya no llama | Envolver `VIDA.hud` |
| 1 | El prontuario mostraba una edad al azar | `arrestoUI.js` sorteaba la edad | Usar `PROTA.edad` |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Presentación, abono de $50.000, WhatsApp | Funcionan | ✅ |
| HUD | "Deudas $1.030.000 · sin pasaporte" | ✅ |
| Extranjeros en la calle | Con nombre y frases | ✅ |
| Auto argentino (`ARGENTINOS.forzar()`) | Patente negra, zigzag, frenazos | ✅ (visto en captura y medido) |
| Final y devolución del pasaporte | Pantalla "¿FIN?" | ✅ |
| Rendimiento y consola | ≥ 50 fps, sin errores | 53 fps en MEDIA, 0 errores |

## Riesgos: qué se puede romper
- Si alguien cambia `spawnNPC`, `updateNPC`, `spawnPeaton` o `VIDA.hud` en `game.js`/`vida.js`, revisar que el envoltorio siga funcionando.
- Los autos con `c.argentino` no pueden ir instanciados (el atlas de patentes es solo chileno).

## Cómo deshacerlo
`git revert 2e78ecb` (y borrar las claves `austral_yonle_*` del navegador si se quiere partir de cero).

## Pendiente
- Misiones con Don Ñato y Don Efraín (6.3), ajustar montos (6.4).
