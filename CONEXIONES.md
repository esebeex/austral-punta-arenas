# Conexiones entre archivos del juego

**Generado por `python tools/conexiones.py`: no editar a mano.** Se vuelve a generar en cada commit.

Para qué sirve: antes de tocar un archivo, mira **quién lo usa** y **quién lo modifica**: esos son los que se
pueden romper. Si algo falla después de un cambio, busca aquí qué otros archivos dependen del que cambió.

- **Define**: nombres que el archivo deja disponibles para los demás.
- **Lo usan**: archivos que leen o llaman algo de este.
- **Lo modifican**: archivos que le cambian algo desde afuera (envoltorios, listas a las que agregan cosas).
  Ahí es donde dos sistemas se cruzan y donde más fácil se rompe algo.

## Choques de nombres

✅ Ninguno.

## Nombres que escriben varios archivos

Banderas o listas compartidas: si se portan raro, revisar todos los que las tocan.

- `EXTRAS3D`: `noche.js`, `arte.js`, `caminos_dev.js`, `bencineras.js`, `dreams.js`, `calle.js`, `carcel.js`
- `MARCADORES`: `tuning.js`, `casino.js`, `pololos.js`, `gente.js`, `bencineras.js`
- `MENU_ABIERTO`: `vida.js`, `tienda.js`, `tuning.js`, `super.js`, `casino.js`, `celular.js`, `ia.js`, `interiores.js`, `arte.js`, `yonleixton.js`, `puntos.js`
- `pintarCel`: `vida.js`, `pololos.js`, `celular.js`
- `spawnPeaton`: `vida.js`, `gente.js`, `yonleixton.js`, `calle.js`
- `toggleCar`: `game.js`, `robo.js`, `calle.js`

## Archivos más conectados (los más delicados)

| Archivo | Lo usan | Lo modifican | Tipo |
|---|---|---|---|
| `vida.js` | 45 archivos | 33 archivos | script |
| `game.js` | 50 archivos | 22 archivos | script |
| `sonido.js` | 33 archivos | 3 archivos | script |
| `clima.js` | 19 archivos | 2 archivos | script |
| `noche.js` | 11 archivos | 6 archivos | script |
| `transito.js` | 12 archivos | 4 archivos | script |
| `casino.js` | 15 archivos | 1 archivos | script |
| `tuning.js` | 9 archivos | 4 archivos | script |
| `interiores.js` | 16 archivos | 0 archivos | script |
| `pelea.js` | 8 archivos | 4 archivos | script |
| `arrestoUI.js` | 13 archivos | 1 archivos | script |
| `policia.js` | 11 archivos | 2 archivos | script |
| `tienda.js` | 5 archivos | 4 archivos | script |
| `vista3d.js` | 12 archivos | 0 archivos | módulo |
| `mando.js` | 10 archivos | 0 archivos | script |

## Detalle por archivo

Orden de carga en `index.html`: `grabado.js` → `map.js` → `caminos_ripio.js` → `lejano.js` → `game.js` → `fisica.js` → `vida.js` → `clima.js` → `sonido.js` → `combate.js` → `editor.js` → `tienda.js` → `mapa.js` → `radio.js` → `estacionados.js` → `robo.js` → `tuning.js` → `super.js` → `casino.js` → `choques.js` → `transito.js` → `derrape.js` → `pololos.js` → `celular.js` → `armas.js` → `pelea.js` → `policia.js` → `arrestoUI.js` → `fiscaliza.js` → `gente.js` → `costanera_noche.js` → `ia.js` → `estilos_barrios.js` → `ciudad_extra.js` → `interiores.js` → `curado.js` → `adentro.js` → `noche.js` → `arte.js` → `yonleixton.js` → `zonas.js` → `caminos_dev.js` → `dron_dev.js` → `flaitemusica.js` → `bencineras.js` → `tele.js` → `dreams.js` → `camiones.js` → `puntos.js` → `carabineros.js` → `taco.js` → `calle.js` → `mando.js` → `carcel.js` → `vista3d.js`

### `adentro.js`
- **Define:** `ADENTRO`, `PEGAR`
- **Usa de:** `armas.js` (ARMAS); `arrestoUI.js` (registrarDelito); `carcel.js` (FUERZA_EXTRA); `combate.js` (PEGAR); `curado.js` (CURADO); `game.js` (flash); `gente.js` (GENTE); `interiores.js` (INTERIOR); `mando.js` (GLIFO); `noche.js` (NOCHE); `pelea.js` (PELEA); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, buscadoT, golpeT, sub)
- **Lo usan:** `interiores.js`, `interiores3d.js`, `noche.js`
- **Lo modifican:** —

### `armas.js`
- **Define:** `ARMAS`, `RECOGIBLES`
- **Usa de:** `casino.js` (CASINO); `game.js` (flash, mapaOn, player); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, VIDA, quitarPeaton, spawnPeaton, sub)
- **Lo usan:** `adentro.js`, `combate.js`, `ia.js`, `noche.js`, `vista3d.js`
- **Lo modifican:** `noche.js` (ARMAS)

### `arrestoUI.js`
- **Define:** `ARRESTO`, `ArrestoUI`, `delitosCometidos`, `registrarDelito`
- **Usa de:** `carcel.js` (CARCEL); `game.js` (flash); `sonido.js` (SND, stopAllGameplayAudio); `vida.js` (MENU_ABIERTO, detener, sub); `yonleixton.js` (PROTA)
- **Lo usan:** `adentro.js`, `arte.js`, `carcel.js`, `clima.js`, `fiscaliza.js`, `flaitemusica.js`, `game.js`, `noche.js`, `pelea.js`, `robo.js`, `vida.js`, `yonleixton.js`, `zonas.js`
- **Lo modifican:** `carcel.js` (ARRESTO)

### `arte.js`
- **Define:** `ARTE`, `ARTE3D_FRAME`, `EXTRAS3D`, `FOTO`, `MENU_ABIERTO`
- **Usa de:** `arrestoUI.js` (ARRESTO); `carcel.js` (CARCEL); `casino.js` (CASINO); `clima.js` (CLIMA); `estilos_barrios.js` (ESTILOS_BARRIOS); `game.js` (bSt, blds, cam, currentBarrio, currentStreet, flash…); `grabado.js` (GRABADO); `ia.js` (ESCRIBIENDO); `interiores.js` (INTERIOR); `noche.js` (EXTRAS3D, NOCHE); `sonido.js` (SND); `tuning.js` (TALLERES); `vida.js` (MENU_ABIERTO, buscado, dinero, fmt, guardar, sub); `vista3d.js` (VISTA3D); `zonas.js` (ZONAS)
- **Lo usan:** `dron_dev.js`, `game.js`, `puntos.js`, `vista3d.js`, `yonleixton.js`, `zonas.js`
- **Lo modifican:** —

### `autos3d.js` (módulo)
- **Define:** —
- **Usa de:** `game.js` (luz, player)
- **Lo usan:** —
- **Lo modifican:** —

### `bencineras.js`
- **Define:** `BENCINERAS`, `EXTRAS3D`, `MARCADORES`
- **Usa de:** `game.js` (agregarSolido, bSt, blds, gQuery, nearestOnSeg, pip…); `noche.js` (EXTRAS3D); `sonido.js` (SND); `tuning.js` (MARCADORES); `vida.js` (MENU_ABIERTO, dinero, guardar, sub)
- **Lo usan:** `puntos.js`
- **Lo modifican:** —

### `calle.js`
- **Define:** `BICI`, `CALLE_ERR`, `EXTRAS3D`, `POSES3D`, `spawnPeaton`, `toggleCar`, `updatePlayer`
- **Usa de:** `clima.js` (CLIMA); `game.js` (PADV, cars, collideWorld, ctx, flash, gQuery…); `gente.js` (GENTE); `interiores.js` (INTERIOR); `mando.js` (GLIFO); `noche.js` (EXTRAS3D); `sonido.js` (SND); `transito.js` (TRANSITO); `vida.js` (CAMINABLE, MENU_ABIERTO, gente, ropaNueva, spawnPeaton, sub)
- **Lo usan:** `vista3d.js`
- **Lo modifican:** —

### `caminos_dev.js`
- **Define:** `CAMINOS_DEV`, `EXTRAS3D`
- **Usa de:** `dron_dev.js` (DRON); `game.js` (collideWorld, gQuery, inSea, mapaOn, player, roadSt…); `noche.js` (EXTRAS3D); `radio.js` (RADIO); `vida.js` (CAMINABLE, ajustarVereda, enCalzada, opcionesCruce, puntoVereda); `vista3d.js` (VISTA3D); `zonas.js` (ZONAS)
- **Lo usan:** —
- **Lo modifican:** —

### `caminos_ripio.js`
- **Define:** `CAMINOS_RIPIO`
- **Usa de:** —
- **Lo usan:** —
- **Lo modifican:** —

### `camiones.js`
- **Define:** `CAMIONES`
- **Usa de:** `game.js` (OUT, cars, ctx, flash, look, nearestNode…); `ia.js` (ESCRIBIENDO); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, VIDA, celAbierto, dinero, fmt, gente…)
- **Lo usan:** `game.js`
- **Lo modifican:** —

### `carabineros.js`
- **Define:** `CARAB_AUDIO`, `CARAB_MAPA`, `DETEC`
- **Usa de:** `casino.js` (CASINO); `game.js` (cars, flash, look, mctx, player); `interiores.js` (INTERIOR); `policia.js` (ROPA_JUGADOR); `sonido.js` (SND); `transito.js` (TRANSITO); `vida.js` (MENU_ABIERTO, POLI, VIDA, aLaVista, buscado, celAbierto)
- **Lo usan:** `fiscaliza.js`, `mapa.js`, `sonido.js`, `taco.js`
- **Lo modifican:** —

### `carcel.js`
- **Define:** `CARCEL`, `EXTRAS3D`, `FUERZA_EXTRA`
- **Usa de:** `arrestoUI.js` (ARRESTO, registrarDelito); `game.js` (agregarSolido, blds, collideWorld, flash, keys, view); `gente.js` (GENTE); `noche.js` (EXTRAS3D); `pelea.js` (PELEA); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, VIDA, aLaVista, buscadoT, gente, sub); `vista3d.js` (VISTA3D)
- **Lo usan:** `adentro.js`, `arrestoUI.js`, `arte.js`, `clima.js`, `pelea.js`, `vida.js`, `zonas.js`
- **Lo modifican:** —

### `carroceria.js`
- **Define:** `OPT`, `cru`, `curva`, `lim`, `mix`, `res`, `uni`
- **Usa de:** —
- **Lo usan:** `robo.js`, `vista3d.js`
- **Lo modifican:** `robo.js` (lim)

### `casino.js`
- **Define:** `CASINO`, `MARCADORES`, `MENU_ABIERTO`
- **Usa de:** `curado.js` (CURADO); `game.js` (flash, gQuery, look, nearestOnSeg, player, pois…); `mando.js` (PAD); `sonido.js` (SND); `tienda.js` (TIENDA); `tuning.js` (MARCADORES); `vida.js` (MENU_ABIERTO, cerrarMenu, fmt, guardar, sub); `vista3d.js` (VISTA3D)
- **Lo usan:** `armas.js`, `arte.js`, `carabineros.js`, `combate.js`, `curado.js`, `dreams.js`, `estacionados.js`, `flaitemusica.js`, `game.js`, `interiores.js`, `noche.js`, `puntos.js`, `sonido.js`, `vida.js`, `vista3d.js`
- **Lo modifican:** `vista3d.js` (CASINO)

### `casino3d.js`
- **Define:** —
- **Usa de:** `policia.js` (ROPA_JUGADOR)
- **Lo usan:** —
- **Lo modifican:** —

### `celular.js`
- **Define:** `CELULAR`, `MENU_ABIERTO`, `pintarCel`
- **Usa de:** `clima.js` (CLIMA); `game.js` (mapaOn, toggleMapa); `ia.js` (ESCRIBIENDO); `pololos.js` (POLOLOS); `sonido.js` (SND); `tele.js` (TELE); `vida.js` (MENU_ABIERTO, celAbierto, fmt, pantalla, pintarCel)
- **Lo usan:** `yonleixton.js`
- **Lo modifican:** `yonleixton.js` (CELULAR)

### `choques.js`
- **Define:** `CHOQUES`
- **Usa de:** `game.js` (cars, player); `transito.js` (EVENTO); `vida.js` (buscado, gente, quitarPeaton, ropaFlaite, ropaNueva, sub)
- **Lo usan:** `game.js`, `robo.js`, `taco.js`, `vida.js`
- **Lo modifican:** —

### `ciudad_extra.js`
- **Define:** `CARRITOS`, `CARRITOS_GRUPO`, `CIUDAD_EXTRA`, `CIUDAD_EXTRA_FRAME`, `CIUDAD_EXTRA_INFO`, `JUNTA_COSTANERA`, `KIOSCOS`
- **Usa de:** `clima.js` (CLIMA); `game.js` (areas, blds, cam, roads, wind)
- **Lo usan:** `costanera_noche.js`, `game.js`, `interiores.js`, `tienda.js`, `vista3d.js`
- **Lo modifican:** —

### `clima.js`
- **Define:** `CLIMA`
- **Usa de:** `arrestoUI.js` (ARRESTO); `carcel.js` (CARCEL); `game.js` (flash); `vida.js` (VIDA)
- **Lo usan:** `arte.js`, `calle.js`, `celular.js`, `ciudad_extra.js`, `costanera_noche.js`, `curado.js`, `fiscaliza.js`, `game.js`, `gente.js`, `ia.js`, `interiores.js`, `interiores3d.js`, `noche.js`, `pololos.js`, `sonido.js`, `transito.js`, `tuning.js`, `vista3d.js`, `yonleixton.js`
- **Lo modifican:** `curado.js` (CLIMA); `interiores.js` (CLIMA)

### `combate.js`
- **Define:** `PEGAR`
- **Usa de:** `armas.js` (ARMAS); `casino.js` (CASINO); `game.js` (SIG, bSt, blds, cars, gQuery, pip…); `pelea.js` (PELEA); `sonido.js` (SND); `transito.js` (EVENTO); `vida.js` (__menuCerradoT, buscadoT, cancelarViaje, gente, golpeT, sub…)
- **Lo usan:** `adentro.js`, `mando.js`
- **Lo modifican:** `adentro.js` (PEGAR)

### `costanera_noche.js`
- **Define:** `COSTANERA_NOCHE`
- **Usa de:** `ciudad_extra.js` (CARRITOS, JUNTA_COSTANERA); `clima.js` (CLIMA); `game.js` (cars, newCar, player); `mando.js` (PAD); `sonido.js` (SND); `tienda.js` (TIENDA); `transito.js` (TRANSITO); `vida.js` (MENU_ABIERTO, VIDA, buscado, charlaT, dinero, fmt…)
- **Lo usan:** —
- **Lo modifican:** —

### `curado.js`
- **Define:** `CURADO`
- **Usa de:** `casino.js` (CASINO); `clima.js` (CLIMA); `game.js` (START, flash, look, player); `interiores.js` (INTERIOR); `sonido.js` (SND); `vida.js` (cancelarViaje, dinero, fmt, guardar, sub, viajeActual)
- **Lo usan:** `adentro.js`, `casino.js`, `fiscaliza.js`, `game.js`, `interiores.js`, `noche.js`, `noche3d.js`, `vista3d.js`
- **Lo modifican:** —

### `derrape.js`
- **Define:** `CARRERA`, `MARCAS`
- **Usa de:** `game.js` (OUT, cars, collideWorld, ctx, flash, player); `mapa.js` (GPS); `sonido.js` (SND); `vida.js` (VIDA, dinero, fmt, guardar, sub)
- **Lo usan:** `game.js`, `vista3d.js`
- **Lo modifican:** —

### `dreams.js`
- **Define:** `DREAMS`, `EXTRAS3D`
- **Usa de:** `casino.js` (CASINO); `game.js` (agregarSolido, blds, gQuery, nearestOnSeg, pip, pois…); `noche.js` (EXTRAS3D); `tuning.js` (MARCADORES)
- **Lo usan:** —
- **Lo modifican:** —

### `dron_dev.js`
- **Define:** `DRON`
- **Usa de:** `arte.js` (FOTO); `game.js` (collideWorld, flash, heightAt, inSea, mapaOn, player…); `vista3d.js` (VISTA3D); `zonas.js` (ZONAS)
- **Lo usan:** `caminos_dev.js`, `vista3d.js`, `zonas.js`
- **Lo modifican:** —

### `editor.js`
- **Define:** `EDITOR_ON`
- **Usa de:** `game.js` (__mapaT, bSt, blds, cam, currentBarrio, currentStreet…); `vida.js` (sub); `vista3d.js` (VISTA3D)
- **Lo usan:** —
- **Lo modifican:** —

### `estacionados.js`
- **Define:** `ESTACIONADOS`
- **Usa de:** `casino.js` (CASINO); `game.js` (CAR_COLS, alAgua, cars, collideWorld, enRio, gQuery…); `interiores.js` (INTERIOR)
- **Lo usan:** `fiscaliza.js`
- **Lo modifican:** —

### `estilos_barrios.js`
- **Define:** `ESTILOS_BARRIOS`, `ESTILOS_ZONAS`
- **Usa de:** —
- **Lo usan:** `arte.js`, `vista3d.js`
- **Lo modifican:** —

### `fachadas.js`
- **Define:** —
- **Usa de:** —
- **Lo usan:** —
- **Lo modifican:** —

### `fiscaliza.js`
- **Define:** `CONOS`, `FISCALIZA`
- **Usa de:** `arrestoUI.js` (registrarDelito); `carabineros.js` (DETEC); `clima.js` (CLIMA); `curado.js` (CURADO); `estacionados.js` (ESTACIONADOS); `game.js` (cars, collideWorld, ctx, flash, gQuery, inSea…); `pelea.js` (PELEA); `policia.js` (ROPA_JUGADOR, TESTIGOS); `sonido.js` (SND); `transito.js` (TRANSITO); `vida.js` (POLI, VIDA, aLaVista, buscado, buscadoT, detener…)
- **Lo usan:** `mando.js`, `mapa.js`, `puntos.js`, `taco.js`, `vista3d.js`
- **Lo modifican:** —

### `fisica.js`
- **Define:** `FISICA`
- **Usa de:** —
- **Lo usan:** `game.js`
- **Lo modifican:** —

### `flaitemusica.js`
- **Define:** `MUSICA_FLAITE`
- **Usa de:** `arrestoUI.js` (ARRESTO); `casino.js` (CASINO); `game.js` (cars, flash, look, player); `interiores.js` (INTERIOR); `radio.js` (RADIO); `sonido.js` (SND); `vida.js` (sub)
- **Lo usan:** `tuning.js`
- **Lo modifican:** —

### `game.js`
- **Define:** `$calle`, `$carga`, `$crTip`, `$hud`, `$mapa`, `$tinte`, `AREAS_VERDES`, `AREA_COL`, `CAR_COLS`, `CELL`, `COLECTIVOS_REAL`, `COLEC_COL`, `DEM`, `DRIV`, `LIGHT`, `MUELLES`, `NPC_MAX`, `ONEWAY`, `OUT`, `PADV`, `PERFIL_AUTO`, `POI_ICON`, `POI_TOP`, `PRAT`, `PRAT_ALTO`, `ROOF`, `ROOF_L`, `ROOF_S`, `SHADES`, `SIG`, `START`, `SUPERFICIES`, `TINTES`, `TIPS`, `VIEW_N`, `WALL`, `__mapaT`, `_sep`, `aGrid`, `aSt` y 124 más
- **Usa de:** `arrestoUI.js` (ARRESTO, registrarDelito); `arte.js` (FOTO); `camiones.js` (CAMIONES); `casino.js` (CASINO); `choques.js` (CHOQUES); `ciudad_extra.js` (KIOSCOS); `clima.js` (CLIMA); `curado.js` (CURADO); `derrape.js` (CARRERA); `fisica.js` (FISICA); `interiores.js` (INTERIOR); `mando.js` (PAD); `robo.js` (ROBO); `sonido.js` (SND); `tienda.js` (TIENDA); `transito.js` (EVENTO); `vida.js` ($aviso, DELITOS, MENU_ABIERTO, ROBADO, VIDA, buscado…); `vista3d.js` (VISTA3D, sangrar)
- **Lo usan:** `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `autos3d.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js`, `casino.js`, `celular.js`, `choques.js`, `ciudad_extra.js`, `clima.js`, `combate.js`, `costanera_noche.js`, `curado.js`, `derrape.js`, `dreams.js`, `dron_dev.js`, `editor.js`, `estacionados.js`, `fiscaliza.js`, `flaitemusica.js`, `gente.js`, `grabado.js`, `ia.js`, `interiores.js`, `mando.js`, `mapa.js`, `noche.js`, `pelea.js`, `personajes.js`, `policia.js`, `pololos.js`, `puntos.js`, `radio.js`, `robo.js`, `sonido.js`, `super.js`, `taco.js`, `tienda.js`, `transito.js`, `tuning.js`, `vida.js`, `vista3d.js`, `yonleixton.js`, `zonas.js`
- **Lo modifican:** `autos3d.js` (luz); `calle.js` (last, look, player, toggleCar, updatePlayer); `camiones.js` (ctx); `carabineros.js` (mctx); `casino.js` (look, player); `ciudad_extra.js` (areas, blds, roads); `costanera_noche.js` (player); `curado.js` (player); `derrape.js` (ctx); `dron_dev.js` (player); `editor.js` (cam, player); `interiores.js` (look, player); `mapa.js` (__mapaT, drawMapa, mapaS, mctx, toggleMapa); `noche.js` (player); `pelea.js` (player); `pololos.js` (look, player); `robo.js` (look, player, toggleCar); `sonido.js` (damage, flash); `taco.js` (ctx); `tuning.js` (perfilAuto); `vida.js` (ctx, look, mctx, player); `yonleixton.js` (spawnNPC, updateNPC)

### `gente.js`
- **Define:** `FUEGOS_EXTRA`, `GENTE`, `MARCADORES`, `ropaNueva`, `spawnPeaton`
- **Usa de:** `clima.js` (CLIMA); `game.js` (SIG, bSt, blds, collideWorld, currentBarrio, gQuery…); `interiores.js` (INTERIOR); `sonido.js` (SND); `transito.js` (TRANSITO); `tuning.js` (MARCADORES); `vida.js` (GENTE_MAX, MENU_ABIERTO, VIDA, anclaVereda, gente, posPeaton…)
- **Lo usan:** `adentro.js`, `calle.js`, `carcel.js`, `noche.js`, `vida.js`, `yonleixton.js`
- **Lo modifican:** —

### `grabado.js`
- **Define:** `GRABADO`
- **Usa de:** `game.js` (luz)
- **Lo usan:** `arte.js`, `yonleixton.js`, `zonas.js`
- **Lo modifican:** —

### `ia.js`
- **Define:** `ESCRIBIENDO`, `EVENTO`, `MENU_ABIERTO`, `__teclaTexto`
- **Usa de:** `armas.js` (ARMAS); `clima.js` (CLIMA); `game.js` (collideWorld, currentBarrio, currentStreet, player); `policia.js` (ROPA_JUGADOR); `transito.js` (EVENTO); `vida.js` (MENU_ABIERTO, VIDA, aLaVista, anclarPeaton, gente, quitarPeaton…); `yonleixton.js` (PROTA)
- **Lo usan:** `arte.js`, `camiones.js`, `celular.js`
- **Lo modifican:** —

### `interiores.js`
- **Define:** `INTERIOR`, `MENU_ABIERTO`
- **Usa de:** `adentro.js` (ADENTRO); `casino.js` (CASINO); `ciudad_extra.js` (KIOSCOS); `clima.js` (CLIMA); `curado.js` (CURADO); `game.js` (PADV, bSt, blds, flash, gQuery, look…); `noche.js` (NOCHE); `pelea.js` (PELEA); `sonido.js` (SND); `tele.js` (TELE); `tienda.js` (TIENDA); `vida.js` (MENU_ABIERTO, buscadoT, celAbierto, cerrarMenu, fmt, gente…); `vista3d.js` (VISTA3D)
- **Lo usan:** `adentro.js`, `arte.js`, `calle.js`, `carabineros.js`, `curado.js`, `estacionados.js`, `flaitemusica.js`, `game.js`, `gente.js`, `interiores3d.js`, `noche.js`, `noche3d.js`, `puntos.js`, `sonido.js`, `tele.js`, `vista3d.js`
- **Lo modifican:** —

### `interiores3d.js` (módulo)
- **Define:** `PANTALLAS_TV`
- **Usa de:** `adentro.js` (ADENTRO); `clima.js` (CLIMA); `interiores.js` (INTERIOR); `policia.js` (ROPA_JUGADOR); `vida.js` (jugadorHeridoN)
- **Lo usan:** `tele.js`
- **Lo modifican:** —

### `mando.js`
- **Define:** `GLIFO`, `PAD`, `sub`
- **Usa de:** `combate.js` (PEGAR); `fiscaliza.js` (FISCALIZA); `game.js` (flash, heightAt, mapaOn, player, toggleMapa); `mapa.js` (MAPA); `policia.js` (TESTIGOS); `vida.js` (MENU_ABIERTO, buscado, sub)
- **Lo usan:** `adentro.js`, `calle.js`, `casino.js`, `costanera_noche.js`, `game.js`, `mapa.js`, `puntos.js`, `robo.js`, `tuning.js`, `vida.js`
- **Lo modifican:** —

### `mapa.js`
- **Define:** `GPS`, `MAPA`, `__mandoPanel`, `__mapaT`, `toggleMapa`
- **Usa de:** `carabineros.js` (CARAB_MAPA); `fiscaliza.js` (FISCALIZA); `game.js` (OUT, POI_ICON, POI_TOP, __mapaT, areas, bSt…); `mando.js` (PAD); `puntos.js` (PUNTOS_MAPA); `vida.js` (VIDA, aceptar, objetivoViaje, rutaDe, viaje); `zonas.js` (ZONAS)
- **Lo usan:** `derrape.js`, `mando.js`, `pololos.js`, `puntos.js`
- **Lo modifican:** `mando.js` (MAPA)

### `noche.js`
- **Define:** `EXTRAS3D`, `NOCHE`
- **Usa de:** `adentro.js` (ADENTRO); `armas.js` (ARMAS); `arrestoUI.js` (ARRESTO); `casino.js` (CASINO); `clima.js` (CLIMA); `curado.js` (CURADO); `game.js` (bSt, blds, collideWorld, flash, gQuery, pip…); `gente.js` (GENTE); `interiores.js` (INTERIOR); `pelea.js` (PELEA); `sonido.js` (SND); `vida.js` (buscado, dinero, fmt, gente, guardar, quitarPeaton…)
- **Lo usan:** `adentro.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `carcel.js`, `dreams.js`, `interiores.js`, `noche3d.js`, `puntos.js`, `vista3d.js`
- **Lo modifican:** `arte.js` (EXTRAS3D); `bencineras.js` (EXTRAS3D); `calle.js` (EXTRAS3D); `caminos_dev.js` (EXTRAS3D); `carcel.js` (EXTRAS3D); `dreams.js` (EXTRAS3D)

### `noche3d.js`
- **Define:** —
- **Usa de:** `curado.js` (CURADO); `interiores.js` (INTERIOR); `noche.js` (NOCHE)
- **Lo usan:** —
- **Lo modifican:** —

### `pelea.js`
- **Define:** `PELEA`, `jugadorHeridoN`
- **Usa de:** `arrestoUI.js` (registrarDelito); `carcel.js` (FUERZA_EXTRA); `game.js` (START, collideWorld, flash, nearestNode, player, pois); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, VIDA, celAbierto, fmt, gente, guardar…); `vista3d.js` (sangrar)
- **Lo usan:** `adentro.js`, `carcel.js`, `combate.js`, `fiscaliza.js`, `interiores.js`, `noche.js`, `transito.js`, `vida.js`
- **Lo modifican:** `carcel.js` (PELEA); `interiores.js` (PELEA); `noche.js` (PELEA); `transito.js` (PELEA)

### `personajes.js` (módulo)
- **Define:** —
- **Usa de:** `game.js` (cam)
- **Lo usan:** —
- **Lo modifican:** —

### `policia.js`
- **Define:** `ROPA_JUGADOR`, `TESTIGOS`
- **Usa de:** `game.js` (cars, flash, player); `vida.js` (MENU_ABIERTO, POLI, VIDA, aLaVista, buscadoT, estrellas…)
- **Lo usan:** `carabineros.js`, `casino3d.js`, `fiscaliza.js`, `ia.js`, `interiores3d.js`, `mando.js`, `puntos.js`, `robo.js`, `super.js`, `vida.js`, `vista3d.js`
- **Lo modifican:** `fiscaliza.js` (TESTIGOS); `robo.js` (TESTIGOS)

### `pololos.js`
- **Define:** `MARCADORES`, `OBJETOS_MISION`, `POLOLOS`, `TRABAJANDO`, `pintarCel`
- **Usa de:** `clima.js` (CLIMA); `game.js` (bSt, blds, currentBarrio, currentStreet, flash, gQuery…); `mapa.js` (GPS); `sonido.js` (SND); `tuning.js` (MARCADORES); `vida.js` ($cel, VIDA, fmt, guardar, pintarCel, sub)
- **Lo usan:** `celular.js`, `puntos.js`, `vida.js`, `vista3d.js`
- **Lo modifican:** —

### `puntos.js`
- **Define:** `MENU_ABIERTO`, `PUNTOS_MAPA`
- **Usa de:** `arte.js` (ARTE); `bencineras.js` (BENCINERAS); `casino.js` (CASINO); `fiscaliza.js` (FISCALIZA); `game.js` (mctx, player, pois); `interiores.js` (INTERIOR); `mando.js` (GLIFO); `mapa.js` (GPS); `noche.js` (NOCHE); `policia.js` (TESTIGOS); `pololos.js` (POLOLOS); `sonido.js` (SND); `tuning.js` (MARCADORES, TALLERES); `vida.js` (MENU_ABIERTO, VIDA, dinero, fmt, guardar, objetivo…)
- **Lo usan:** `mapa.js`
- **Lo modifican:** —

### `radio.js`
- **Define:** `RADIO`
- **Usa de:** `game.js` (mapaOn, player); `vida.js` (MENU_ABIERTO, detener)
- **Lo usan:** `caminos_dev.js`, `flaitemusica.js`, `sonido.js`
- **Lo modifican:** `caminos_dev.js` (RADIO); `flaitemusica.js` (RADIO)

### `robo.js`
- **Define:** `ROBO`, `toggleCar`
- **Usa de:** `arrestoUI.js` (registrarDelito); `carroceria.js` (lim); `choques.js` (CHOQUES); `game.js` (PADV, cars, collideWorld, flash, keys, look…); `mando.js` (PAD); `policia.js` (ROPA_JUGADOR, TESTIGOS); `sonido.js` (SND); `vida.js` (estrellas, pick, sub)
- **Lo usan:** `game.js`
- **Lo modifican:** —

### `sonido.js`
- **Define:** `SND`, `damage`, `flash`, `stopAllGameplayAudio`
- **Usa de:** `carabineros.js` (CARAB_AUDIO); `casino.js` (CASINO); `clima.js` (CLIMA); `game.js` (cars, damage, flash, inSea, keys, player…); `interiores.js` (INTERIOR); `radio.js` (RADIO); `vida.js` (ROBADO, gente, viaje)
- **Lo usan:** `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `camiones.js`, `carabineros.js`, `carcel.js`, `casino.js`, `celular.js`, `combate.js`, `costanera_noche.js`, `curado.js`, `derrape.js`, `fiscaliza.js`, `flaitemusica.js`, `game.js`, `gente.js`, `interiores.js`, `noche.js`, `pelea.js`, `pololos.js`, `puntos.js`, `robo.js`, `super.js`, `taco.js`, `tele.js`, `tienda.js`, `transito.js`, `tuning.js`, `vida.js`, `yonleixton.js`
- **Lo modifican:** `calle.js` (SND); `carabineros.js` (SND); `transito.js` (SND)

### `super.js`
- **Define:** `LETREROS`, `MENU_ABIERTO`, `SUPERS`
- **Usa de:** `game.js` (gQuery, nearestOnSeg, player, pois, roadSt, roads); `policia.js` (TESTIGOS); `sonido.js` (SND); `tienda.js` (TIENDA); `vida.js` (MENU_ABIERTO, fmt, guardar, sub)
- **Lo usan:** `vista3d.js`
- **Lo modifican:** —

### `taco.js`
- **Define:** `TACO`
- **Usa de:** `carabineros.js` (CARAB_AUDIO); `choques.js` (CHOQUES); `fiscaliza.js` (FISCALIZA); `game.js` (ONEWAY, cars, ctx, flash, lanePos, luz…); `sonido.js` (SND); `transito.js` (TRANSITO); `tuning.js` (TALLER_CAM); `vida.js` (MENU_ABIERTO, POLI, VIDA, aLaVista, aparecerPatrulla, buscado…)
- **Lo usan:** —
- **Lo modifican:** —

### `tele.js`
- **Define:** `TELE`
- **Usa de:** `interiores.js` (INTERIOR); `interiores3d.js` (PANTALLAS_TV); `sonido.js` (SND); `vida.js` (sub)
- **Lo usan:** `celular.js`, `interiores.js`
- **Lo modifican:** —

### `tienda.js`
- **Define:** `MENU_ABIERTO`, `TIENDA`
- **Usa de:** `ciudad_extra.js` (KIOSCOS); `game.js` (parts, player); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, fmt, guardar, sub)
- **Lo usan:** `casino.js`, `costanera_noche.js`, `game.js`, `interiores.js`, `super.js`
- **Lo modifican:** `casino.js` (TIENDA); `costanera_noche.js` (TIENDA); `interiores.js` (TIENDA); `super.js` (TIENDA)

### `transito.js`
- **Define:** `EVENTO`, `TRANSITO`
- **Usa de:** `clima.js` (CLIMA); `game.js` (cars, player, view); `pelea.js` (PELEA); `sonido.js` (SND); `vida.js` (buscadoT, sub); `vista3d.js` (VISTA3D)
- **Lo usan:** `calle.js`, `carabineros.js`, `choques.js`, `combate.js`, `costanera_noche.js`, `fiscaliza.js`, `game.js`, `gente.js`, `ia.js`, `taco.js`, `vida.js`, `yonleixton.js`
- **Lo modifican:** `carabineros.js` (TRANSITO); `gente.js` (TRANSITO); `ia.js` (EVENTO); `yonleixton.js` (TRANSITO)

### `tuning.js`
- **Define:** `MARCADORES`, `MENU_ABIERTO`, `TALLERES`, `TALLER_CAM`, `TUNING`
- **Usa de:** `clima.js` (CLIMA); `flaitemusica.js` (MUSICA_FLAITE); `game.js` (OUT, barrios, cars, collideWorld, nearestNode, perfilAuto…); `mando.js` (GLIFO, PAD); `sonido.js` (SND); `vida.js` (MENU_ABIERTO, fmt, guardar, hacer, sub)
- **Lo usan:** `arte.js`, `bencineras.js`, `casino.js`, `dreams.js`, `gente.js`, `pololos.js`, `puntos.js`, `taco.js`, `vista3d.js`
- **Lo modifican:** `bencineras.js` (MARCADORES); `casino.js` (MARCADORES); `gente.js` (MARCADORES); `pololos.js` (MARCADORES)

### `vida.js`
- **Define:** `$aviso`, `$cel`, `$menu`, `$sub`, `ACC_P`, `ADJ`, `CAMINABLE`, `CHARLA`, `COMI`, `DELITOS`, `DEST_CAT`, `FOOT`, `GENTE_MAX`, `MENU_ABIERTO`, `MOLESTO`, `MULTA`, `NOMBRES`, `PARA`, `POLI`, `ROBADO`, `ROPA`, `SALUDOS`, `SENTENCIAS`, `VIDA`, `__menuCerradoT`, `_hud`, `_semEsq`, `_tmpCruce`, `_tmpVer`, `_upd`, `aLaVista`, `abrirMenu`, `accionJugador`, `aceptar`, `adj`, `ajustarVereda`, `anclaVereda`, `anclarPeaton`, `aparecerPatrulla`, `audienciaJuez` y 79 más
- **Usa de:** `arrestoUI.js` (ArrestoUI, registrarDelito); `carcel.js` (CARCEL); `casino.js` (CASINO); `choques.js` (CHOQUES); `game.js` (ONEWAY, OUT, SIG, START, alAgua, cars…); `gente.js` (GENTE); `mando.js` (GLIFO, PAD); `pelea.js` (PELEA); `policia.js` (TESTIGOS); `pololos.js` (POLOLOS); `sonido.js` (SND); `transito.js` (EVENTO); `vista3d.js` (VISTA3D, sangrar); `yonleixton.js` (FRASE_PEATON)
- **Lo usan:** `adentro.js`, `armas.js`, `arrestoUI.js`, `arte.js`, `bencineras.js`, `calle.js`, `caminos_dev.js`, `camiones.js`, `carabineros.js`, `carcel.js`, `casino.js`, `celular.js`, `choques.js`, `clima.js`, `combate.js`, `costanera_noche.js`, `curado.js`, `derrape.js`, `editor.js`, `fiscaliza.js`, `flaitemusica.js`, `game.js`, `gente.js`, `ia.js`, `interiores.js`, `interiores3d.js`, `mando.js`, `mapa.js`, `noche.js`, `pelea.js`, `policia.js`, `pololos.js`, `puntos.js`, `radio.js`, `robo.js`, `sonido.js`, `super.js`, `taco.js`, `tele.js`, `tienda.js`, `transito.js`, `tuning.js`, `vista3d.js`, `yonleixton.js`, `zonas.js`
- **Lo modifican:** `adentro.js` (buscadoT); `armas.js` (VIDA); `arte.js` (MENU_ABIERTO); `calle.js` (spawnPeaton); `camiones.js` (VIDA); `carabineros.js` (POLI, VIDA); `carcel.js` (VIDA, buscadoT); `casino.js` (MENU_ABIERTO); `celular.js` (MENU_ABIERTO, celAbierto, pintarCel); `choques.js` (buscado); `clima.js` (VIDA); `combate.js` (buscadoT, golpeT); `costanera_noche.js` (VIDA, gente); `derrape.js` (VIDA); `fiscaliza.js` (POLI, VIDA, buscado, buscadoT); `game.js` ($aviso); `gente.js` (VIDA, ropaNueva, spawnPeaton); `ia.js` (MENU_ABIERTO, VIDA, saludoT); `interiores.js` (MENU_ABIERTO, buscadoT); `mando.js` (sub); `mapa.js` (VIDA, rutaDe); `noche.js` (gente); `pelea.js` (VIDA, jugadorHeridoN); `policia.js` (POLI, VIDA, buscadoT); `pololos.js` ($cel, VIDA, pintarCel); `puntos.js` (MENU_ABIERTO, VIDA); `robo.js` (pick); `super.js` (MENU_ABIERTO); `taco.js` (POLI, VIDA, buscado, buscadoT); `tienda.js` (MENU_ABIERTO); `transito.js` (buscadoT); `tuning.js` (MENU_ABIERTO); `yonleixton.js` (MENU_ABIERTO, VIDA, celAbierto, spawnPeaton)

### `vista3d.js` (módulo)
- **Define:** `ARBOLES`, `PASTO_N`, `SANGRE`, `VISTA3D`, `__arb`, `__ripMat`, `sangrar`
- **Usa de:** `armas.js` (ARMAS, RECOGIBLES); `arte.js` (FOTO); `calle.js` (POSES3D); `carroceria.js` (mix); `casino.js` (CASINO); `ciudad_extra.js` (CIUDAD_EXTRA, CIUDAD_EXTRA_FRAME); `clima.js` (CLIMA); `curado.js` (CURADO); `derrape.js` (MARCAS); `dron_dev.js` (DRON); `estilos_barrios.js` (ESTILOS_BARRIOS, ESTILOS_ZONAS); `fiscaliza.js` (CONOS); `game.js` (cars, collideWorld, enCauce, heightAt, inSea, look…); `interiores.js` (INTERIOR); `noche.js` (EXTRAS3D); `policia.js` (ROPA_JUGADOR); `pololos.js` (OBJETOS_MISION, TRABAJANDO); `super.js` (LETREROS); `tuning.js` (MARCADORES, TALLER_CAM); `vida.js` (accionJugador, enCalzada, enCalzadaParalela, gente, objetivoViaje, viajeActual)
- **Lo usan:** `arte.js`, `caminos_dev.js`, `carcel.js`, `casino.js`, `dron_dev.js`, `editor.js`, `game.js`, `interiores.js`, `pelea.js`, `transito.js`, `vida.js`, `zonas.js`
- **Lo modifican:** —

### `yonleixton.js`
- **Define:** `ARGENTINOS`, `FRASE_PEATON`, `MENU_ABIERTO`, `PROTA`, `spawnNPC`, `spawnPeaton`, `updateNPC`
- **Usa de:** `arrestoUI.js` (ARRESTO); `arte.js` (FOTO); `celular.js` (CELULAR); `clima.js` (CLIMA); `game.js` (cars, ctx, flash, mapaOn, spawnNPC, updateNPC); `gente.js` (GENTE); `grabado.js` (GRABADO); `sonido.js` (SND); `transito.js` (TRANSITO); `vida.js` (MENU_ABIERTO, VIDA, celAbierto, fmt, guardar, pintarCel…)
- **Lo usan:** `arrestoUI.js`, `ia.js`, `vida.js`
- **Lo modifican:** —

### `zonas.js`
- **Define:** `ZONAS`
- **Usa de:** `arrestoUI.js` (ARRESTO); `arte.js` (FOTO); `carcel.js` (CARCEL); `dron_dev.js` (DRON); `game.js` (currentBarrio, flash, inSea, mapaOn, player); `grabado.js` (GRABADO); `vida.js` (celAbierto); `vista3d.js` (VISTA3D)
- **Lo usan:** `arte.js`, `caminos_dev.js`, `dron_dev.js`, `mapa.js`
- **Lo modifican:** `caminos_dev.js` (ZONAS)
