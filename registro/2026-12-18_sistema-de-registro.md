# Sistema de registro: fichas, conexiones y chequeo

| | |
|---|---|
| **Estado** | 🔁 funcionó después de 3 rondas de ajustes en la misma sesión |
| **Pedido** | 2026-12-18 ~04:50 ("quiero logs buenos, no decentes, excelentes") |
| **Listo** | 2026-12-18 04:55 |
| **Commits** | `ffabdf9` |
| **Intentos** | 3 |
| **Pizarra** | H.22 |
| **Chequeo** | ✅ TODO BIEN (6 de 6) |

## Qué se pidió
Registros con los que cualquiera (Seba o Claude) sepa al tiro si hay fallas, si una tarea quedó bien, si arreglar algo
rompió otra cosa, dónde chocan los sistemas, y qué se usó, cómo se conectó y cómo se programó cada cosa.

## Qué se hizo
- **Fichas** (`registro/`): una por tarea, con la misma plantilla: estado, horas, commits, qué se hizo, cómo se conecta,
  qué falló y cómo se arregló, cómo se probó, qué se puede romper y cómo deshacerlo. Fichas escritas para todo lo del 17 y 18 de diciembre.
- **Mapa de conexiones** (`tools/conexiones.py` → `CONEXIONES.md`): para cada archivo del juego, qué deja disponible,
  qué usa de otros, quién lo usa y quién lo modifica desde afuera. Lista los nombres que escriben varios archivos y los
  archivos más delicados (`vida.js` y `game.js`: los usan unos 45 archivos y los modifican más de 20).
- **Chequeo automático** (`tools/chequeo.py`): en ~7 s revisa la sintaxis de los 60 `.js`, que existan los scripts de
  `index.html`, los `.json`, las herramientas `.py`, choques de nombres globales, y que no haya mp3 ni notas privadas en git.
- **Bitácora conectada:** cada commit del registro automático dice **a qué archivos puede afectar** y enlaza su **📋 ficha**.
  Se ocultan los commits "registro al día", que solo regeneran la bitácora.

## Cómo funciona y cómo se conecta
- `conexiones.py` lee cada `.js` (sin comentarios ni textos, pero dejando el código dentro de `${…}`), detecta lo que
  cada uno declara arriba del todo o pone en `window.X`, y busca esos nombres en los demás. Si otro archivo asigna
  `X = …`, `X.algo = …` o `X.lista.push(…)`, lo cuenta como "lo modifica". Si un archivo declara su propia variable con
  el mismo nombre, no la cuenta (es otra cosa). Escribe `CONEXIONES.md` y `registro/conexiones.json`.
- `bitacora.py` corre `conexiones.py`, lee `conexiones.json` para el "Puede afectar a" y busca en `registro/*.md` los
  códigos de commit para enlazar las fichas.
- `chequeo.py` usa un solo proceso de node: scripts clásicos con `new Function`, módulos con `node --check` sobre una
  copia `.mjs`. Reusa `conexiones.analizar()` para los choques. Deja `registro/ultimo_chequeo.md`.

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | `zonas.js` aparecía sin definir nada | Publica con `W.ZONAS` (W = window) | Reconocer `W.` y `globalThis.` |
| 1 | `MENU_ABIERTO` y parecidos metían mucho ruido | Lo escriben 11 archivos | Lista aparte de "nombres que escriben varios archivos" |
| 1 | Tardaba 25 s | Una búsqueda por cada nombre en cada archivo | Primero mirar si la palabra aparece → 7 s |
| 2 | No veía que `arte.js` usa `ZONAS` | Se borraba el código dentro de `${…}` | Conservar ese código |
| 1 (chequeo) | 5 módulos marcados como rotos | Módulos que solo exportan no se detectaban como módulos | Detectar `import` o `export`; revisar con `node --check` |
| 1 (chequeo) | Las 11 herramientas .py marcadas como rotas | En Windows no se puede compilar hacia `nul` | Compilar en memoria |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| Chequeo con el juego sano | TODO BIEN | ✅ 6 de 6 |
| Romper `radio.js` a propósito (script) | FALLA con el archivo y el error | ✅ "radio.js: Function statements require a function name" |
| Romper `noche3d.js` a propósito (módulo) | FALLA con el archivo | ✅ "noche3d.js: Unexpected token '='" |
| Archivos restaurados después | Sin cambios en git | ✅ |
| Conexiones de `zonas.js` | La usan `arte.js` y `mapa.js` | ✅ |

## Riesgos: qué se puede romper
- El mapa de conexiones es aproximado (lee texto, no ejecuta): puede marcar de más, pero lo importante (envoltorios,
  listas compartidas, choques de nombres) sí lo detecta.
- El chequeo no reemplaza probar en el navegador: un error que solo aparece al jugar no lo ve.

## Cómo deshacerlo
`git revert ffabdf9` (los .md del registro quedan como estaban antes).

## Pendiente
- Un chequeo en el navegador automático (abrir el juego, esperar que cargue, revisar errores de consola y fps) para sumarlo al chequeo.
