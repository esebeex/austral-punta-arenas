# Peatones con semáforo, sin diagonales, fuera de edificios, asustados que huyen y dron del modo X (pizarra 2.4)

| | |
|---|---|
| **Estado** | 🔁 varios intentos |
| **Pedido** | 2026-12-18 ~06:05 |
| **Listo** | 2026-12-18 06:40 (hora del commit) |
| **Commits** | `235677c`, arreglo de desaparición: ver bitácora |
| **Intentos** | 2 |
| **Pizarra** | 2.4 (y parte de 2.2) |
| **Chequeo** | ✅ (`python tools/chequeo.py`) |

## Qué se pidió
- Que nadie cruce en diagonal por el medio de la esquina: solo por el paso de peatones.
- Que esperen el semáforo y crucen con su verde.
- El asustado (le robaste, le pegaste) sale corriendo, cruza en rojo sin importarle, no atraviesa edificios, corre
  hasta perderse y desaparece a unas dos cuadras o cuando ya no lo ves. Si lo alcanzas, igual le puedes pegar.
- Cámara libre en el modo desarrollador, tipo dron o modo espectador de Minecraft, para recorrer el mapa y arreglar cosas.

## Qué se hizo
- **Cruces:** en cada esquina el peatón dobla por su vereda o cruza DERECHO una calzada; los diagonales y los que
  atraviesan edificios ya no existen.
- **Semáforos:** si la esquina tiene semáforo (a menos de 20 m), espera parado en la vereda mirando al frente y cruza
  cuando los autos de su mismo sentido tienen verde y le alcanza el verde para llegar. Algún apurado se pasa igual
  (5 %, flaites 40 %). Nunca espera más de 45 s.
- **Fuera de los edificios:** si la línea de vereda cae dentro de una casa (esquinas, calles angostas), se empuja hacia
  afuera del muro.
- **Asustados:** el que huye 4,5 s o más (robo, golpe, arma, miedo de la IA) no se calma: corre alejándose de ti, cruza
  en rojo, y desaparece recién cuando ya no lo ves (dobló tras un edificio o quedó fuera de pantalla), nunca frente a
  tus ojos (`loVes` en `vida.js`). Los golpes lo alcanzan igual que antes.
- **Dron (X y luego J):** vuela libre y atraviesa todo; el mundo sigue vivo; el panel y los caminos se calculan
  alrededor del dron; el modo editor (O) apunta hacia donde mira el dron.

## Cómo funciona y cómo se conecta
- **Archivos nuevos:** `game/dron_dev.js` (`window.DRON`).
- **Archivos tocados:** `vida.js` → `tipoCruce`, `opcionesCruce`, `semaforoDe`, `verdePeaton`, `ajustarVereda`, estado
  nuevo `"semaforo"`, `p.asustado`, `p.apurado`, `p.cruce.huye`; `vista3d.js` → la cámara usa `DRON.cam` igual que
  `FOTO.cam`, y `"semaforo"` se anima parado; `caminos_dev.js` → usa `opcionesCruce` y `ajustarVereda` de `vida.js`
  (dibuja justo lo que hacen), cuenta a los que esperan; `zonas.js` → panel con la posición del dron.
- **Usa de otros:** `luz`, `simT`, `SIG` y `heightAt` de `game.js`; `aLaVista` de `vida.js`.
- **Envuelve o modifica:** el dron atrapa las teclas y el ratón en la fase de captura mientras vuela (menos X, O, G, F1-F12
  y las del editor), así el jugador no se mueve ni pega.

## Qué falló y cómo se arregló
| Intento | Qué pasó | Causa | Arreglo |
|---|---|---|---|
| 1 | Todo el archivo `vida.js` aparecía cambiado en git | Python escribió los saltos de línea de Windows | Se devolvieron a los de siempre (LF) |

## Cómo se probó
| Prueba | Esperado | Resultado |
|---|---|---|
| 45 peatones, mediodía, Centro, 45 s + 30 s con todos asustados | Nadie en la calzada, nadie dentro de edificios, nadie en rojo sin razón | 0 % calzada; dentro de edificios de 3,2 % a 0,17 %; cruces con semáforo: 2 en verde, 1 asustado en rojo, 0 mal; asustados nunca dentro de un edificio |
| Asustado a 89 m del jugador | Corre alejándose y desaparece | Desapareció a los 16 s, a ~170 m (regla vieja) |
| 3 asustados, revisando cada 0,1 s si se ven (regla nueva) | Ninguno desaparece a la vista | 0 a la vista; 2 al dejar de verse; 1 seguía corriendo visible a 101 m |
| Dron con W, Espacio | Se mueve el dron, no el jugador | ✅ (con teclas reales el jugador no recibe nada) |
| Consola | Sin errores | ✅ |

## Riesgos: qué se puede romper
- Si se cambia la fase de los semáforos en `game.js` (`luz`, 20 s), hay que cambiar `verdePeaton` (usa 8 s de verde).
- `ajustarVereda` llama a `collideWorld` en cada cuadro por peatón (45): si sube mucho la cantidad, medir fps.
- Archivos que ponen `"huye"` con 4,5 s o más hacen que la persona desaparezca al alejarse: si alguno necesita que
  vuelva (como `costanera_noche.js` o `fiscaliza.js`), ponerle `p.base` o un tiempo menor.

## Cómo deshacerlo
`git revert 235677c`.

## Pendiente
- Queda ~1 % de vereda en rojo: tramos donde el edificio está pegado a la calle en el mapa (José Nogueira frente a la
  Plaza): no hay espacio para la vereda. Va en la 2.2.
