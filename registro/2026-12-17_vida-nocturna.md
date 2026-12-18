# Vida nocturna: 5 locales, curado y peleas adentro

| | |
|---|---|
| **Estado** | 🔁 funcionó después de arreglar 4 errores en la misma sesión |
| **Pedido** | 2026-12-17 17:48 (plan) y 17:54 (ejecutar) |
| **Listo** | 2026-12-17 18:21 |
| **Commits** | `808a856` |
| **Intentos** | 2 |
| **Pizarra** | H.20 · pendientes 7.1, 7.2, 7.3 |
| **Chequeo** | ✅ (sintaxis con node en cada archivo; el chequeo automático aún no existía) |

## Qué se pidió
Un plan de vida nocturna con locales reales de Punta Arenas, tragos que curen, poder pegar adentro y efecto de borracho.

## Qué se hizo
- 5 locales (Dejavu, LUX, Club K, Muchacha, Broadway), abiertos de 22:00 a 05:00: barra con carta, pista de baile (B),
  fila en la puerta y guardia.
- Efecto curado por niveles: visión doble, caminar chueco, el auto se va para un lado; caña al otro día, desmayo y
  alcotest en los controles de Carabineros.
- Peleas adentro: el guardia te agarra (F para soltarte), te echa y te veta del local por 3 horas.

## Cómo funciona y cómo se conecta
- **Archivos nuevos:** `curado.js` (`CURADO`: nivel, caña, shader `ebrio`), `adentro.js` (`ADENTRO`: peleas y guardias
  en interiores), `noche.js` (`NOCHE`: locales, horario, carta, música, fila, fachadas), `noche3d.js` (barra, pista, luces).
- **Archivos tocados:** `interiores.js`/`interiores3d.js` (tipo de interior "local nocturno"), `game.js` (HUD adentro),
  `ia.js` (gente sin memoria), `vista3d.js` (shader de borracho, menos detalle en personas lejanas), `personajes.js`,
  `sonido.js` (música del local), `fiscaliza.js` (alcotest), `casino.js`, `clima.js`, `pelea.js`, `puntos.js` (íconos).
- **Expone:** `CURADO`, `ADENTRO`, `NOCHE`, `EXTRAS3D` (lista a la que otros archivos agregan objetos 3D).
- **Usa de otros:** `INTERIOR` (interiores.js), `PELEA`, `ARMAS`, `GENTE`, `SND`, `CLIMA`, `buscado`, `dinero`, `guardar`.
- **Envuelve o modifica:** `EXTRAS3D` lo escriben también `arte.js`, `bencineras.js`, `calle.js`, `carcel.js`, `dreams.js`
  (ver `CONEXIONES.md`).

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | El juego tiraba error al hablar con gente de los locales | `ia.js` suponía que toda persona tenía `ia.recuerdos` | Revisar que exista antes de leerlo |
| 1 | El HUD se quedaba congelado adentro | Adentro la ciudad está en pausa y el HUD se actualizaba con ella | Actualizarlo en `hudAdentro` (`game.js`) |
| 1 | E abría el menú de la gente en vez de la puerta del local | Las dos cosas escuchaban la misma tecla | La puerta tiene prioridad cerca de un local |
| 1 | Había rejas tapando la entrada de los locales | Antejardines generados frente a todas las casas | Se quitan frente a los locales |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Entrar a cada local de noche | Abre, con barra y pista | ✅ |
| Tomar varios tragos | Sube el nivel y aparecen los efectos | ✅ |
| Pegar adentro | El guardia agarra, echa y veta | ✅ |
| Rendimiento | ≥ 50 fps | 60 a 64 fps en MEDIA |

## Riesgos: qué se puede romper
- `CURADO` lo usan 8 archivos (incluido `vista3d.js` y `fiscaliza.js`): cambiar su forma rompe el shader y el alcotest.
- Todo lo que deba seguir vivo adentro de un local va en `I.update` o `hudAdentro`, porque la ciudad está en pausa.

## Cómo deshacerlo
`git revert 808a856` (toca 20 archivos: probar todo el juego después).

## Pendiente
- Ubicar LUX y Broadway en Street View (7.1), karaoke (7.2), altillo de Club K (7.3).
