# Austral — Punta Arenas (juego top-down estilo años 90)

Juego original de mundo abierto visto desde arriba, sobre el mapa REAL de Punta Arenas (OpenStreetMap).
Nombre de trabajo: "Austral". (No usar nombre/logo/arte de GTA: inspiración de género, identidad propia.)

**2026-12-15: se levantó la regla de "sin violencia gráfica".** El usuario la sacó explícitamente ("no es un juego
para niños"). De ahora en adelante el combate, los atropellos, las peleas y los disparos de Carabineros SÍ pueden
tener sangre/heridas visibles y ser gráficos — ya no hay que suavizarlos ni evitarlos a propósito. Las menciones de
"sin violencia gráfica" en entradas viejas de este archivo (y comentarios en el código de combate.js, pelea.js,
gente.js, vida.js) reflejan el criterio ANTERIOR y quedan obsoletas; no hace falta reescribir cada una, pero no
seguir ese criterio en código nuevo.

## Cómo correrlo
- Doble clic en `abrir.bat` (levanta servidor local en 127.0.0.1:8765 y abre el navegador).
- Regenerar mapa: `python tools/bajar_mapa.py` (Overpass, ~5 MB) y luego `python tools/armar_mapa.py` (~4 s) -> `game/map.js`.

## Estado actual (fase 1 — prototipo) ✅
- Mapa: 4.609 calles, 3.033 edificios reales OSM + ~36.700 casas procedurales para rellenar manzanas
  (OSM tiene pocos edificios en Punta Arenas), parques, canchas, ríos, Estrecho de Magallanes, muelle.
- Edificios con perspectiva desde arriba (muros + techo), techos de zinc de colores, casas a dos aguas.
- A pie (WASD, Shift correr) y en auto (física arcade, derrape con freno de mano).
- Robar autos con F (el conductor sale arrancando). Daño, humo, autos que se queman.
- Tráfico: ~55 autos NPC siguiendo el grafo de calles real, por la derecha, respetan sentido único, frenan ante obstáculos.
- Caer al Estrecho = respawn en la Plaza. Viento austral con ráfagas que empuja peatones y autos.
- HUD: nombre de la calle actual, velocidad, daño, viento, minimapa circular.

## Fase 1.5 — fidelidad y cámaras ✅ (2026-12-09)
- Investigación: "la ciudad de los techos rojos" (techos metálicos rojos, más colores desde 1970), casas de madera
  con tinglado y dos aguas, centro con palacios neoclásicos de piedra, galpones de zinc en la zona industrial.
  -> techos ~50% rojos, muros pastel de tinglado, piedra + mansarda en el centro, galpones grises.
- 11.238 árboles: plazas, bandejones (Colón, Bulnes, España, Independencia, que ya son parques en OSM) y cipreses del cementerio.
- 440 puntos de interés con ícono (`tools/bajar_pois.py`): museos, palacios, monumentos, iglesias, hospitales,
  bomberos, malls, estadios, etc. 188 barrios: el HUD muestra la calle + el barrio.
- **M** mapa completo · **V** abre el Street View real de Google donde estás · **C** cámara:
  desde arriba (2D) / tercera persona / primera persona (3D con Three.js, `game/vista3d.js`, mouse para mirar).
- 3D: Monumento a Magallanes en la plaza, cruz del Cerro de la Cruz, carteles flotantes de lugares.

## Loop de mejora continua (desde 2026-12-09)
Cada iteración: 1 lugar real investigado con fotos/Street View + mejoras de realismo. Probar en pestaña aparte
(`index.html?prueba=1`) para no reiniciar la partida del usuario.

### Iteración 1 ✅
- Autos PBR con reflejos (clearcoat + mapa de entorno de cielo patagónico), carrocerías perfiladas: sedán, hatch,
  pickup, furgón (Hiace/H100), camioncito plano (Porter); llantas metálicas que giran, focos, parachoques cromados.
- Colores de autos como en Street View: mayoría blanco/plata/gris/negro.
- Personaje humano articulado (caderas, torso, brazos/piernas con codos/rodillas, gorro) con animación de caminar/correr.
- Sombras dinámicas, tone mapping ACES, cielo nublado.
- Monumento a Magallanes (desde fotos de Wikimedia): escalinata octogonal de granito, figuras sentadas,
  pedestal de bronce, proa con cañón y Magallanes arriba; 8 faroles negros alrededor.
- RELIEVE REAL: tiles Terrarium (AWS Open Data, SRTM) -> grilla 25 m (`tools/bajar_relieve.py`); 0 m costa -> ~300 m cerros oeste.
  Terreno 3D, calles/edificios/árboles siguen la pendiente, autos se inclinan, la pendiente frena/acelera,
  HUD muestra altura y % de subida/bajada; sombreado de relieve en la vista 2D.
- SEMÁFOROS reales de OSM (142) + PARE (24) + pasos de cebra (276). Ciclo de 20 s por eje; NPC paran en rojo.
  Postes ubicados en la franja de vereda (búsqueda alrededor del nodo; 308/308 fuera de calzada).
- Mobiliario de Street View: postes de concreto con luminaria tipo cobra + 3 cables en barrios; faroles negros de
  fierro y basureros cilíndricos negros en el centro; semáforos de caja negra.

### Arreglos reportados por el usuario
- Calles "bugueadas" en 3D (vereda sobre asfalto, manchas negras, pasto tapando la calle): las cintas de calle ahora
  toman la altura en cada borde (pendiente lateral), áreas subdivididas a ~8 m para seguir el relieve, orden de
  profundidad con polygonOffset (terreno < áreas < vereda < asfalto < líneas).
- Cámara 3ª persona se metía dentro de casas: ahora se acerca si hay un edificio entre jugador y cámara.
- 1ª persona en furgón/camioneta mostraba ruedas/focos flotando: se oculta el auto propio en esa vista.

### Ríos en su cauce (pedido del usuario)
- Investigación: Río de las Minas canalizado con muros de hormigón armado y fondo enlosado entre puentes Frei y
  Zenteno (~1 km, obras MOP/DOH tras el desborde de 2012 que inundó 97 ha del centro). La ciudad la cruzan 5 cauces:
  estero La Mano (barrio en el zanjón), río Las Minas, esteros Pitet/D'Agostini, Llau-Llau y Bitsch.
  Street View (puente Lautaro Navarro): cauce ~11 m, ~2.5-3 m bajo la calle, baranda metálica verde, agua turbia.
- Implementado: `armar_mapa.py` guarda ancho/profundidad/tipo por cauce (canal Las Minas 11 m x 2.8 m; zanjones
  La Mano 6 x 3.0; ríos 7 x 2.0; esteros 3 x 1.3) y marca tramos entubados (culvert) y calles-puente (bridge).
  3D: muros + fondo + agua reflectante, taludes de pasto en zanjones, baranda verde (salvo sobre puentes),
  parapetos en los 47 puentes, terreno rebajado y franjas de orilla a nivel de calle; riberas OSM omitidas.
  2D: canal con bordes de hormigón y baranda. Caer al cauce = "¡AL RÍO DE LAS MINAS!" y respawn.
- Pendiente: unión entre tramos del río deja un trozo de talud vertical; cascada/rejas en tramos entubados;
  datos más finos de relieve (curvas de nivel municipales / IDE Chile) para mejorar el DEM de 25 m.

### Gente + celular con viajes (pedido del usuario) — `game/vida.js`
- 45 peatones caminando por las veredas con ropa de Punta Arenas (clima: viento casi constante, frío todo el año):
  parkas/cortavientos mayormente oscuros (algunos colores), gorros, bufandas, abrigos largos, jeans/pantalón oscuro,
  pelo y piel variados (incluye personas mayores con canas). Si los chocas caen y luego se levantan y arrancan.
- Celular (T) con app propia "Ruta Austral": ofertas de viaje (Y aceptar / N rechazar). Recoger al pasajero en el
  punto A (marcador azul), se sube al auto, llevarlo al punto B (marcador amarillo; POIs reales: malls, hospitales,
  museos, restoranes…). Texto abajo estilo GTA ("Lleva a Doña Marta a Mall Espacio Urbano"), charla local del pasajero,
  flecha en el borde de pantalla, letra A/B en el minimapa, columna de luz en 3D. Pago CLP según km + propina por
  5 estrellas; se descuentan estrellas por daño, atropellos o demora. Dinero/viajes/estrellas guardados (localStorage).
- Ideas siguientes: tipos de pasajero (turista con mochila hacia el Muelle, estudiante hacia la UMAG), viajes
  nocturnos, colectivos de línea, ranking de conductor, comprar autos con lo ganado.

### Costanera, mar y horizonte (pedido del usuario)
- Bugs: el polígono del mar fallaba al triangular (no había mar en 3D) -> plano de agua + parche de olas animado
  (amplitud según el viento) + espuma en la orilla. La altura de calles (heightAt) ahora usa la MISMA triangulación
  que la malla del terreno. SRTM tosco en la orilla daba "subida 22%" en la Costanera: el DEM cerca del mar se
  limita a una rampa suave (2 m + 4.5 % por metro desde el agua, distancia chamfer en armar_mapa.py).
- Street View (Costanera frente a la plaza): calzada doble de HORMIGÓN gris claro, bandejón con soleras amarillas,
  franja de pasto seco, ciclovía ROJO LADRILLO con línea blanca segmentada, paseo ancho de hormigón claro, hilera de
  pilares cuadrados de hormigón, faroles delgados oscuros, parapeto blanco ondulado; torre de vidrio Dreams y galpones
  de techo verde hacia la ciudad. Implementado en `buildCostanera()` (solo en la calzada que da al mar, por votación).
- Calles 3D en gris hormigón (como Punta Arenas) en vez de asfalto oscuro.
- Horizonte: `tools/armar_lejano.py` -> `game/lejano.js` (Terrarium z11, 94x61 km, máx 856 m): cerros del oeste
  (Reserva Nacional Magallanes / Cerro Mirador ~600 m, bosque de lenga en tonos oscuros) y Tierra del Fuego con bruma
  propia por distancia; cúpula de cielo; niebla exponencial; bloques de edificios > 1.7 km se ocultan.
- Pendiente: torre Dreams (cilindro de vidrio), letras "PUNTA ARENAS", Muelle Prat con barcos, 2D de la Costanera.

### Autos v2 + interacción con peatones
- Autos: pilares B/C, costuras de puertas, manillas, espejos, parrilla, tapabarros negros, llantas de 6 rayos con
  maza, patentes chilenas aleatorias (BBBB·12, canvas), parachoques; ruedas delanteras giran con la dirección;
  suspensión (cabeceo al frenar/acelerar, balanceo en curvas); luces de freno (jugador y NPC).
  Tipos: sedán, hatch, furgón, camioncito, camioneta 4x4 doble cabina con caja; colectivos negros con letrero amarillo
  de línea en el techo (14 % del tráfico).
- Clic derecho cerca de un peatón: menú 1 Saludar / 2 Molestar / 3 Pegar / 4 Robar (mouse o teclas, Esc cierra).
  Animación de golpe/saludo; el peatón cae y se levanta o arranca (sin violencia gráfica). Robar da $1.500-$15.500
  (65 % de éxito). Pegar/robar suben "BUSCADO ★" (baja con el tiempo). Pendiente: carabineros que persiguen.
- Terreno 3D ahora casi a ras (-0.1 m): ya no flotan autos ni gente sobre el pasto.

### Sonido ✅ (idea 7) — `game/sonido.js`
- Web Audio procedural (sin archivos): motor con 5 marchas (tono según velocidad/acelerador), viento según ráfagas
  (fuerte a pie, apagado en el auto), oleaje y gaviotas cerca del mar, chirrido al derrapar, choques, explosión,
  bocina (B), pasos, tráfico cercano, alarma al robar auto, celular/aviso de viaje/caja registradora. K silencia.

### Pegar con clic izquierdo ✅ — `game/combate.js`
- A pie, clic izquierdo golpea lo que está enfrente: persona (cae, grita, BUSCADO+1), auto (golpe metálico, -2 hp,
  bocina del conductor o alarma si está estacionado), casa de tinglado (madera hueca), edificio (concreto o vidrio),
  árbol (hojas), poste/semáforo (metal agudo), aire (zumbido). Sonidos procedurales por material.

### Interacción estilo GTA VI ✅
- Al acercarte (<6 m, se mantiene hasta 7.5 m) aparece sobre la persona "Clic der. Interactuar · E"; la persona se
  detiene y te mira; el menú (con su nombre) sale al lado. Antes fallaba por radio de 3.5 m sin aviso.

### COLA APROBADA POR EL USUARIO (hacer en este orden en las próximas iteraciones del loop)
1. ✅ Huellas reales de edificios: usuario autorizó; `pip install duckdb`; `tools/bajar_edificios.py` (Overture release
   2026-11-18.0: 59.239 plantas = Google Open Buildings 33.987 + Microsoft ML 22.250 + OSM 3.002, 12 MB) ->
   armar_mapa.py usa estas plantas en vez del relleno procedural (40.240 casas 4 lados con techo a dos aguas +
   14.382 otros; 42 descartadas sobre calzadas). Total 57.655 edificios, map.js 8.6 MB. 3D ~37 fps medido con la
   pestaña del usuario también en 3D (pendiente optimizar: LOD de bloques lejanos / sombras solo cerca).
2. (en curso) Emblemáticos — HECHOS: Hotel Cabo de Hornos (1962, 8 pisos, piedra beige, galería de arcos; sobre su
   planta OSM), Torre Dreams (cilindro de vidrio azul r=14 m, 42 m, losas marcadas, basamento claro), letras
   PUNTA ARENAS en la Costanera. Sistema: `emblematicos()` reemplaza el bloque genérico de la planta que contiene el POI;
   `extruirConFachada()` + texturas canvas (texFachada/texArcos) reutilizables para la idea 3.
   + Palacio Sara Braun / Palacio Braun-Menéndez / Palacio José Menéndez (beige-amarillo, 2 pisos, mansarda oscura con
   buhardas), Catedral (blanca con arcos, campanario de 30 m con cúpula de pizarra y cruz), Teatro Municipal (crema,
   ventanales en arco), Palacio de Gobierno (piedra gris). Colores tomados de Street View de la plaza.
   ✅ Arreglado: el paseo de la Costanera ya no se construye del lado donde hay edificios (tramo Dreams).
   PENDIENTES:
   Gobernación, Mall Espacio Urbano, Zona Franca, Muelle Prat con barcos, letras PUNTA ARENAS.
3. ✅ Materiales (Fable, 2026-12-09): texMuro() 5 tipos (T tinglado, E estuco, P piedra centro con vitrinas, L ladrillo,
   G galpón zinc) 4x4 módulos con ventanas/cortinas/puertas + emissiveMap de ventanas encendidas; techos zinc
   acanalado; calles con textura de losas de hormigón (MeshStandard, se mojan). Un mesh por material por bloque.
4. ✅ Clima y hora (`game/clima.js` + buildCielo/updateAmbiente en vista3d.js): día de 30 min, sol por el NORTE,
   cielo con shader (sol/luna, estrellas, nubes fbm movidas por el viento), atardecer, noche con ventanas, faroles
   (pozos de luz aditivos), faros (SpotLight del jugador + luz en el suelo por auto), lluvia/nieve con partículas,
   calles mojadas, nieve acumulada (emissive blanco), menos agarre, sonido de lluvia. L = +3 h, P = clima.
   Rendimiento: LOD de autos (detalles <55 m), gente <130 m, postes sin sombra -> 52 fps (antes 37).
   PENDIENTE de 4: árboles/banderas con viento. PEDIDO NUEVO: más realismo en modelos de gente y autos
   (límite de lo procedural: proponer modelos GLTF libres CC0 — requiere permiso de descarga).
5. Señalética chilena: carteles de calle negros con nombre real, señales verdes, paraderos, kioscos.
6. Transporte: micros con recorridos, colectivos por línea, carabineros (verde/blanco) que persiguen si BUSCADO.

### Ideas para que se parezca más a Punta Arenas (propuestas al usuario)
1. Huellas reales de edificios (Microsoft/Overture building footprints) en vez de casas procedurales.
2. Edificios emblemáticos modelados con fotos: Palacio Sara Braun, Catedral, Torre Dreams, Hotel Cabo de Hornos,
   Teatro Municipal, Gobernación, Mall Espacio Urbano, galpones de Zona Franca, Muelle Prat con barcos.
3. Texturas por material: tinglado de madera, zinc acanalado, ladrillo, estuco; techos de zinc con brillo.
4. Clima patagónico: nubes rápidas, lluvia/aguanieve, nieve en julio (menos agarre), árboles/banderas con viento,
   días largos en verano y cortos en invierno, noche con luces.
5. Señalética chilena: carteles de calle negros, señales verdes, paraderos, kioscos.
6. Transporte real: micros con recorridos, colectivos por línea, carabineros (verde/blanco) con persecución.
7. Sonido: viento, gaviotas en la Costanera, motores, radio local inventada.

### Observaciones Street View pendientes de modelar
- Centro: edificios de piedra beige con arcos en planta baja (Hotel Cabo de Hornos en la plaza), neoclásico blanco.
- Carteles de calle negros con letras blancas y flecha; carteles verdes de dirección.
- Barrios: departamentos con techo a 2 aguas muy inclinado (rojo/verde), galpones de zinc verde, muros de contención
  de piedra, rejas negras, pasto seco amarillento, calles de concreto agrietado.
- Gente: parkas/chaquetas oscuras, gorros (viento y frío) -> variar ropa de peatones.
- Árboles: cipreses macrocarpa grandes y oscuros (plaza), álamos, notros; pocos árboles en poblaciones.
- Próximos lugares: Palacio Sara Braun, Catedral, Muelle Prat, Cementerio Sara Braun (cipreses recortados),
  Costanera (letras PUNTA ARENAS, monumento Abrazo del Estrecho), Zona Franca, Teatro Municipal,
  Monumento al Ovejero, Estadio Fiscal, Mall Espacio Urbano, Nao Victoria.
- Técnico: agrupar instancias (postes/árboles) por bloques para culling si baja el fps en equipos lentos.

## Opción foto-realista (investigada, no hecha)
- Google Photorealistic 3D Tiles + 3d-tiles-renderer (three.js): requiere API key con facturación y hay que
  confirmar cobertura en Punta Arenas. Manejar "sobre" el mesh es difícil (colisiones con malla fotogramétrica).
- Simuladores tipo Street View (saltan entre panoramas) se ven reales pero no son mundo abierto.

## Fase 2 — afinar
- [ ] Peatones caminando por veredas (atropellos, huyen).
- [ ] Semáforos en avenidas principales (Bulnes, Colón, Independencia, España, Costanera).
- [ ] Mejor relleno: segunda fila de casas / patios, edificios por tipo (galpones en zona franca, poblaciones).
- [ ] Hitos reconocibles a mano: Plaza de Armas con el monumento, Muelle Prat, Zona Franca, Cerro de la Cruz, Costanera, Cementerio, Estadio Fiscal, Mall Espacio Urbano.
- [ ] Sprites pixel-art propios para autos (micros, colectivos negros/amarillos, camionetas 4x4, Lada Niva).
- [ ] Sonido: motor, choques, viento, radio local inventada.
- [ ] Nieve/hielo en invierno (menos grip), día/noche.

## Fase 3 — juego
- [ ] Misiones con teléfonos públicos / encargos, dinero, nivel de "buscado" y carabineros persiguiendo.
- [ ] Guardar partida, tienda de pintura/taller.
- [ ] Mapa completo con zonas (Barrio Prat, Río de la Mano, 18 de Septiembre, Zona Franca, Playa Norte).

## Notas técnicas
- Coordenadas en metros, x=este, y=sur, origen Plaza Muñoz Gamero (-53.1626, -70.9081).
- Grilla espacial de 50 m para culling y colisiones. 60 fps con ~80-300 edificios visibles.
- El grafo de tráfico une calles por coordenadas idénticas de nodos OSM.

### Equipo de agentes (2026-12-09, pedido del usuario) y estado
- Auditor de bugs -> AUDITORIA.md (3 críticos, 11 importantes, 20 menores). ARREGLADOS: pasajero invisible, destinos
  inalcanzables, partículas sin límite en 3D, tráfico bloqueado por estacionados, clic que pegaba sin querer.
  PENDIENTES: resto de AUDITORIA.md (NPC destruidos siguen manejando, dispose() en vista3d, respawn en puentes/muelle...).
- Investigador de lugares -> data/investigacion_lugares.md (geometría confirmada; colores casi todos estimados).
- Investigador visual (con Chrome, autorizado por el usuario) -> data/diseno_vehiculos.md (micros RED, Carabineros, SAMU...).
- Encargado de ciudad -> game/ciudad_extra.js (gancho window.CIUDAD_EXTRA(ctx) en vista3d.js) + CIUDAD_AVANCE.md.
- Guionista -> HISTORIA.md ("Austral — Contra el viento", Bruno "Chulengo" Oyarzo; 15 misiones + 10 secundarias;
  3 primeras en JSON). ESPERA visto bueno del usuario antes de programar misiones.
- Modelos Kenney CC0 descargados en game/modelos (NO usados: estilo caricatura). Autos y gente se mejoran por código:
  carrocería con esquinas redondeadas y pasos de rueda, humanos con ojos/cuello/pelo largo/mochila/tallas.
- SIGUIENTE: integrar diseno_vehiculos.md (micro RED, Carabineros con persecución si BUSCADO, ambulancia), revisar en
  pantalla ciudad_extra.js, programar misión 1 cuando el usuario apruebe la historia.
- (04:55) Estilos por barrio: `estilos` en vista3d.js (auto por nombre/tamaño; manda game/estilos_barrios.js del agente de
  barrios con Street View; lista en data/barrios_lista.json). BUG arreglado: `h >> 4` daba índice negativo -> pantalla negra en 3D.
- Vehículos de servicio (data/diseno_vehiculos.md): c.serv = micro (bus Red 9 m), carab (camioneta blanca con frente
  verde, damero, baliza roja/verde), samu (furgón amarillo, chevrones azules), taxi (negro techo amarillo); colectivos
  con cartel fucsia/rojo. Balizas parpadean de noche o con c.sirena. PENDIENTE: persecución de Carabineros con BUSCADO,
  Bomberos, recorridos de micros, dibujo 2D propio de estos vehículos.
- (05:00) Plaza de Armas: armar_mapa.py descarta plantas Overture dentro de parques/canchas (114 falsas); en vista3d
  todo edificio a <62 m del centro de la plaza se reemplaza por el quiosco octogonal vidriado de techo verde; árboles
  de la plaza x1.9; bancas rojas en senderos. PENDIENTE plaza: pavimento beige perimetral, bolardos negros, rejas bajas
  de los prados, puestos de artesanía, troncos gruesos de macrocarpa.
- (05:10) Costanera sin casas: armar_mapa.py descarta plantas Overture entre "Costanera del Estrecho" y el mar (33).
  Veredas: 3,2 m por lado con textura de pastelones y solera. buildRejas(): rejas de antejardín (8 colores, 1,1-1,5 m,
  con entradas, solo donde hay casa detrás y fuera del centro), por bloques de 400 m visibles a <600 m.
  Parque María Behety (-1402, 1814): reja perimetral verde oscuro de 2 m con accesos.
  ciudad_extra.js revisado en pantalla (muelle, cementerio, placas de calle OK). PENDIENTE: quitar bancas/kiosco
  duplicados de la plaza; rejas en otros parques cerrados; medir fps en limpio.

### MODO EDITOR (pedido del usuario, 2026-12-09) — game/editor.js + tools/servidor_editor.py (127.0.0.1:8766)
- Tecla O: mira en pantalla que identifica lo apuntado (casa/edificio con nombre/árbol/suelo, calle, barrio).
  X elimina (game/ediciones.json, se aplica al cargar; en 3D al recargar), Z deshace, G escribe nota para la IA.
- Notas -> data/editor_pedidos.json: {id, texto, x, z, lat, lon, rumbo, calle, barrio, objeto, streetview, estado, respuesta}.
- **EN CADA VUELTA DEL LOOP**: leer data/editor_pedidos.json; para cada pedido "pendiente": abrir su `streetview`
  (pestaña propia; miniatura streetviewpixels con el panoid), comparar con el juego, aplicar el cambio, y escribir en el
  mismo JSON `estado` ("hecho" / "no se pudo" / "duda") y `respuesta` (1-2 frases; el jugador las ve en el panel del editor).
- abrir.bat levanta ambos servidores. En esta sesión el 8766 corre en segundo plano.
- (05:25) Saltar (Espacio a pie; player.jz), kioscos (game/tienda.js: E cerca de window.KIOSCOS -> café $1.500 corre
  +30 % 90 s, bebida $1.200, cigarros $4.500 humo, diario $800 con titulares). Vida ambiental en vista3d.js: 40 gaviotas
  cerca de la costa (7 tierra adentro), humo de chimeneas de ~60 casas cercanas arrastrado por el viento, perros quiltros
  (13 % de los peatones, makePerro). Plaza: explanada beige + bolardos. Nota #1 del editor respondida.
  PENDIENTE "más vida": gente sentada en bancas, conversando en grupos, gente esperando en paraderos, hojas/papeles con
  el viento, pájaros en el suelo, luces en vitrinas, sonidos de ciudad (ladridos, voces), kioscos también en 2D.
- (05:40) Editor: J teletransporta a la mira; con M abierto, clic en el mapa teletransporta (window.__mapaT).
  Vida: grupos de 2-3 conversando (estado "charla"), hojas/papeles con el viento (160 puntos), ladridos de quiltros.
  Agente de barrios TERMINÓ: game/estilos_barrios.js con 79 barrios desde Street View (24 de casas iguales); 52 sin
  cobertura en su punto y 57 sin revisar (data/estilos_barrios_notas.md). Colores estimados a ojo.
  PENDIENTE: reintentar barrios sin cobertura con puntos sobre avenidas; bloques de departamentos (Cardenal Silva
  Henríquez 3 pisos, Población Naval 4-5 pisos); gente sentada en bancas y en paraderos; Carabineros persiguiendo.
- (06:20) game/mapa.js NUEVO: mapa grande con zoom (rueda, 1x-14x), arrastre, nombres de calles al acercar, y GPS
  estilo GTA (clic = destino, clic derecho = quitar; Dijkstra sobre GN/OUT respetando sentidos; ruta morada en mapa y
  minimapa; distancia en HUD; también traza la ruta de los viajes Ruta Austral). window.GPS = {ir, quitar, destino, ruta}.
  Notas del editor: #5 zona ladrillo 2 pisos (window.ESTILOS_ZONAS en estilos_barrios.js), #8 sin árboles
  (ediciones.json "sin_arboles"); #2,3,4,6,7,9 delegadas al agente del sector. 3 agentes corriendo: sector/notas,
  lógica (bugs+Carabineros), motor 3D (rendimiento). PENDIENTE GPS: línea de ruta dibujada sobre la calle en 3D.
- (radio) game/radio.js: 13 emisoras reales online (3 de Punta Arenas), ruedita cambia en el auto. SIN PROBAR en navegador. Agentes cortados por créditos: revisar su trabajo a medias.

## 2026-12-09 (Opus 5.5) — autos, tuning, flaites, supermercados, Casino Dreams
- BUGS: gente en la calzada (esquinas) → vida.js fueraDeCalzada() empuja a la vereda (11→0 en prueba); window.enCalzada(x,y)
  la usan faroles/postes (vista3d buildStreetFurniture) para no quedar en la calle que cruza; parpadeo del piso → near
  dinámico (0.6 a pie / 1.2 en auto en 3ª persona); GPS del radar: recorte por proyección + clip al círculo.
- Servidor sin caché: tools/servidor_juego.py (abrir.bat lo usa). Antes el navegador servía JS viejos.
- AUTOS: tipos nuevos chico, suv, coupe, station. Tuning en c.mod {polar, neon, aleron 1|2, llanta, bajado, led, franja,
  motor 0-3, parlante, mate}; c.modV++ reconstruye la malla (vista3d). game.js: motor sube vel/acel.
- tuning.js: 3 talleres (Zona Franca, 18 de Septiembre, Costanera) con marcador 3D; menú E en el auto. 8 % de NPC son
  flaites (bajados, polarizados, neón, alerón de fibra) con dembow procedural que se oye según distancia.
- window.MARCADORES [{x,z,col,txt}] y window.LETREROS [{x,z,a,txt,bg,fg}] → vista3d los construye solos.
- Gente flaite (11 %): buzo con franjas, jockey (a veces al revés), zapatillas blancas, banano, cadena.
- super.js: 22 supermercados OSM con letrero iluminado y compras (marraqueta, palta, Austral, energética...).
- casino.js + casino3d.js: Casino Dreams (entrada en la Costanera frente al hotel, marcador morado). Interior 56×36 m,
  ~150 tragamonedas, 2 ruletas, 3 blackjack, póker decorativa, bar, caja, crupieres y jugadores. Juegos: tragamonedas,
  ruleta europea (colores, par/impar, mitades, docenas, pleno), blackjack (3:2, doblar; SIN dividir), bar.
- PENDIENTE (pedidos del usuario 09-12): marcas de derrape; autos más realistas; carreras callejeras (flaite te reta al
  ponerse al lado); choques: el otro conductor se baja y te grita ("te voy a funar..."); celular con app social de
  "pololos" (fletes, cortar leña, pintar muralla rayada); notas del editor 13-18; bacará/póker jugables.
- choques.js: chocar fuerte un auto → el conductor se baja, camina hacia ti con los brazos en alto y reclama (3 frases:
  "te voy a funar en el grupo de Facebook / en el matinal", seguro, pacos...). Si te vas, grita tu patente. Flaites y
  señoras tienen frases propias. Carabineros: sube BUSCADO. Estado "reclama" de vida.js.
- derrape.js: marcas de derrape (window.MARCAS, 3000 segmentos; vista3d updateSkid + 2D) y CARRERAS: un flaite junto a
  ti (≤13 m, misma dirección) te reta por $5-20 mil; Y acepta → cuenta 3-2-1, meta a 0,9-1,9 km con GPS, el rival sigue
  la ruta de Dijkstra (GPS.calc) frenando en curvas. Ganas el doble o pierdes la apuesta.
- pololos.js: app "Muro Austral" en el celular (Q cambia de app): fletes (piden camioneta/furgón; pago baja si dañas la
  carga), partir leña, pintar muralla rayada, palear nieve (solo con nieve), encomiendas. Objetos 3D en
  window.OBJETOS_MISION (leña que se parte, grafiti que se borra, refri y cajas, montón de nieve).
- armas.js: palo, pala, martillo y cuchillo tirados en veredas (6 cerca, pasar encima para tomar; se guardan en
  LS+"armas"). Rueda de objetos: mantener Tab (mouse o 1-5), ruedita a pie cambia. combate.js: alcance/daño/sonido por
  arma, la gente huye al verte armado, más BUSCADO. vista3d: modeloArma() en el suelo (anillo amarillo) y en la mano
  (userData.antebrazo). Chasis oscuro bajo todos los autos (se veía la calle: "auto flotando").
- OJO: un sed rompió vista3d.js (comentario // tragándose el resto de la línea) ~6:38; corregido. Verificar SIEMPRE con
  node después de cada sed. Pestaña del usuario se congeló (probablemente cargó un archivo a medio editar) → F5.
- PENDIENTE: ver el arma en la mano de cerca (no verificado en captura); notas del editor 13-18; autos más realistas
  (perfil/proporciones, retrovisores, manillas mejores); modelos de personas realistas (preguntado por el usuario).
- policia.js (estilo GTA VI): el delito ya NO trae patrullas solo. TESTIGOS.delito() (llamado desde updatePolicia al
  subir "buscado"): si una patrulla te ve (≤55 m, a la vista) → persecución; si no, un testigo a la vista (≤35 m) saca
  el celular (estado "llama", 6-9 s; si lo botas antes no hay denuncia) o un conductor anota la patente (9-13 s).
  Denuncia = POLI.zona (rastro) + POLI.desc (auto tipo/color/patente o parka/cara). Patrullas van a la zona y la
  recorren; TESTIGOS.mirar() las hace reconocerte: mismo auto 100 %, mismo tipo+color 50 %, a pie misma parka 70 %,
  otra parka 12 % (cara visible) / 25 % si andas tapado. Te pierden de vista 6 s → vuelven a buscar. U = taparse la cara;
  parka/gorro nuevos en supermercados (ROPA_JUGADOR, LS+"ropa"). Probado: testigo→denuncia→búsqueda; misma ropa
  reconocido, otra ropa no.
- Autos: parabrisas y luneta como paneles propios fuera de la carrocería (+marco de goma); vidrio lateral más visible.
  NPC chocados quedan donde los empujas (stun 0,7 s); flaites: van pegados, aceleran/frenan brusco, 60 % se pasa la
  roja, tocan la bocina; el rival de carrera ahora choca con los autos.
- Quaternius descargado (CC0) en descargas/quaternius: personajes.zip (versión gratis: SOLO 2 cuerpos base "Superhero"
  hombre/mujer sin ropa + pelos) y animaciones.zip (UAL1_Standard.glb, ~120 animaciones). Falta decidir con el usuario.
- PERSONAS QUATERNIUS (opción 1 elegida por el usuario): game/personajes.js (módulo) carga modelos/q/ (cuerpos
  Superhero hombre/mujer CC0, texturas pesadas reemplazadas por blanco.png, + animaciones.glb UAL1 con 43 clips; mismos
  nombres de huesos). La ropa se pinta en el shader por zonas de la pose T (zapatos, pantalón, parka con mangas,
  bufanda, pelo/gorro, máscara, franjas de buzo) evaluadas por píxel, e infladas por normal. Cuerpo angostado (x0,9).
  vista3d: humano(o) usa crearPersona cuando cargó (si falla, makeHuman de antes); actualizarPersonas() en render y en
  el casino (mixer solo < 90 m). Estados: idle/walk/jog/sprint/talk (charla, saluda, llama, reclama)/sit/punch.
  importmap agrega "three/addons/". fps medido: plaza 55, barrio 60 con 45 personas. Arma en la mano (hand_r) sin
  verificar orientación.
- Personas v2 (pedido: "se ven musculosos y la piel sobrepasa la ropa"): personajes.js holgar() empuja la tela de la
  pose T hasta formas lisas (elipse de torso/cadera, cilindros de mangas y piernas, medidos del modelo) y suaviza la
  normal → tapa músculos y piel. Estampados al azar: parka lisa / acolchada (42 %) / cuadrillé / polar; pantalón jeans
  (50 %) con costura; buzo flaite con franjas. Hombros y parte de arriba de brazos ahora con parka; cejas ocultas (eran
  tarjeta con alfa); línea del pelo sobre los ojos. Backup: personajes.v1.bak.js. Las sombras siguen con el cuerpo
  original (material de sombra sin la ropa) — detalle menor.
- IA DE NPC (ia.js): (1) comportamiento sin internet: window.EVENTO(tipo,x,y) desde combate.js (pelea/arma) y
  choques.js (choque) → según carácter (valor/curiosidad) huyen, se acercan a mirar ("mira") o graban con el celular
  ("graba"); memoria p.ia.recuerdos (saludó/molestó/pegó/robó/conversó) → te reconocen después ("¡Ese es el que me
  pegó!"), saludan si los saludaste; lluvia/nieve = caminan apurados; de noche menos gente (14 entre 1-6 am).
  (2) "5. Conversar" en el menú de una persona: chat de texto. tools/servidor_editor.py POST /ia/hablar llama a la API
  de Claude (SDK Python, claude-opus-5-5, effort low, structured output {texto, animo}, fallbacks "default") con la
  ficha del NPC (nombre, edad, carácter, barrio, hora, clima, recuerdos, cómo te ve). GET /ia/estado. Sin credenciales
  responde con frases simples. Credenciales: `ant auth login` o ANTHROPIC_API_KEY (no hay ninguna configurada hoy).
  Filtro de teclas en index.html (window.ESCRIBIENDO + __teclaTexto) para escribir sin mover al personaje.
- Loop 09-12 (notas del editor): #17 zona casas blancas teja roja (Los Jazmines NO), #16 zona techos de colores (Los
  Gladiolos), zona ladrillo de #5 reducida a r=60 (tapaba las otras). #4/#9/#10 los había terminado el agente (plazas con
  juegos en Lomas del Estrecho, El Ovejero) → verificados y marcados hechos. #18: edificio con medio cuerpo en la calle;
  además 53 edificios con el centro en plena calzada borrados vía ediciones.json (lista generada con enCalzada).
  #14: Circunnavegación naranja (corten) sobre loma. PENDIENTES: notas 2, 3, 6, 7, 11, 12, 13, 15.
- PELEAS (pelea.js): vida del jugador (barra abajo, se recupera sola; 0 = HOSPITALIZADO, cobra hasta $15.000) y de
  la gente (100; flaite 120). Golpe = aturde (retrocede); combo de 3 = remate al suelo; 0 vida = K.O. 12 s. Según
  valor/flaite la persona arranca o pelea (estado "pelea": se acerca, se cubre, pega c/1,3-2,2 s, 5-10 de daño).
  Q = bloquear (75 % menos; bloqueo deja al rival "abierto" → +50 % daño). Barra del rival arriba. Solo el 1er golpe
  a una persona suma estrellas/testigos.
- CRUCE DE CALLES (vida.js empezarCruce/cruzar): al final de la cuadra el peatón sigue por otra calle de esa esquina
  cruzando la calzada (estado "cruza"); 25 % se devuelve. Los autos NPC frenan ante el que cruza (game.js check).
- OJO: la pestaña del usuario seguía con la versión vieja (sin recargar): varias quejas (farol en la calle, autos
  viejos) ya estaban corregidas → pedir Ctrl+F5.

### Iteración 10-12-2026 (pedidos del usuario: choques, postes, bencineras, interiores, autos, gráficos)
- BUG auto robado "pegado" en 3D: el conductor que arranca (peds) usaba makeHuman/Quaternius sin userData.lejos → error en
  cada frame y la cámara congelada. Arreglado (vista3d, peds). Estrellas: ya no quedan en negativo (vida.js).
- Choques: NPC aturdido = cuerpo físico (sale empujado, choca con otros, vuelve a la calle más cercana); NPC ceden el paso en
  cruces (6 % no respeta, flaites 50 %) y chocan entre ellos (npcChoques). POSTES (window.POSTES, vista3d): 14 mil postes,
  faroles, semáforos (un grupo por poste), PARE y basureros se botan a > 16 km/h y caen girando; se reponen a > 450 m.
- Bencineras (bencineras.js): 13 estaciones reales de OSM con marca parodia (Pecoc, Shelo, Marcoa, Brasopetro, Gascomatic):
  losa, marquesina con cenefa de la marca, islas con surtidores, tienda (se entra) y tótem de precios. E en auto junto al
  surtidor = lavado/revisión $4.000 (+30 % del auto). game.js agregarSolido(p, h, extra) para sólidos nuevos.
- Interiores procedurales (interiores.js + interiores3d.js): E frente al muro de cualquier edificio. Tipo por POI (hospital,
  tienda, restorán, iglesia, colegio, hotel, oficina, museo) o casa/departamento/galpón; semilla = índice del edificio
  (misma casa = mismo interior). BSP de piezas con puertas, muebles por pieza (estufa a leña en el living), gente, menús
  (caja, barra, admisión, recepción), refri = comer, cama = dormir. Casas ajenas: los dueños llaman a Carabineros a los 14 s.
- Taller: 1 mejora GRATIS (primera vez), blindaje 1-3 (−23 % daño por nivel, defensa/placas/rejas), nitro (Shift izq.,
  barra en el HUD, llama azul), motor hasta nivel 5.
- Autos (fotos en Descargas/imagenes referencia): carrocerías moldeadas (costados curvos, techo angosto, nariz/cola afinadas,
  factorAncho/moldear), Porter doble cabina, ambulancia SAMU tipo Sprinter, Carabineros sedán/SUV verde con puertas blancas,
  PDI SUV blanca con franjas azules, bus interurbano morado "Buses Hernández".
- Gráficos: veredas elevadas 15 cm con solera y rampas en los cruces; asfalto gastado en avenidas (líneas de borde),
  adoquines en el casco histórico, pavimento mojado que brilla; suelo con manchas de pasto seco; 110 mil matas de pasto
  con viento; árboles inclinados por el viento del oeste; sol más bajo (sombras largas); postproceso: etalonaje frío +
  viñeta, y en ALTOS oclusión ambiental GTAO + sombras 4096. F2 cambia gráficos (bajos/medios/altos). Medido: medios 65 fps,
  altos 44 fps (con otra pestaña del juego abierta).
- PENDIENTE de la especificación visual: playa de arena oscura/rocas en la Costanera, señalética (Ceda el Paso, nombres de
  calles), más paraderos techados, bandejones con solerillas propias, oleaje más dinámico; crash en peleas (no reproducido).

### Iteración 09-12-2026 (b): tele con señal abierta + Hotel y Casino Dreams por fuera
- tele.js: en casas/deptos, frente a la tele (living y dormitorio) E = prender. 10 canales (TVN, 24 Horas, Mega,
  Meganoticias, Chilevisión, CHV Noticias, Canal 13, T13 En Vivo, CNN Chile, TV+) con sus transmisiones oficiales de
  YouTube. ← → / ruedita / 1-0 cambian canal, E/Esc apaga; estática al cambiar, OSD con el número y la pantalla 3D
  parpadea. tools/servidor_juego.py tiene /tele?c=<canal> que averigua la transmisión en vivo del momento (caché
  2 min); si el canal no está en vivo sale la carta de ajuste "SIN SEÑAL". Sin el servidor usa live_stream?channel=.
- dreams.js: reemplaza el modelo antiguo (emblematicos en vista3d; ahora se salta si el edificio está __borrado).
  Torre elíptica de vidrio azul con losas blancas y la aleta blanca, podio vidriado sobre la huella OSM con franjas
  LED celestes, templo del casino (8 columnas, frontón con logo dorado, escalinata, puertas automáticas), marquesina
  "HOTEL DREAMS DEL ESTRECHO", barandas azules, jardineras, faroles y tótem. De noche: ventanas encendidas, baños de
  luz en las columnas, corona morada. La entrada de casino.js se movió al pie de la escalinata.
- PENDIENTE (pedido del usuario): Errázuriz de noche (bares, letreros, grupos, riñas), combate cuerpo a cuerpo con
  esquive/bloqueo/combos y armas contundentes/blancas, armas de fuego como escalada excepcional, eventos nocturnos,
  respuesta policial gradual, baches y pavimento que afecten la conducción.

### Iteración 10-12-2026 · Vehículos con más detalle (vista3d.js)
- Carrocería: tapabarros ensanchados sobre cada rueda, normales analíticas en los costados (pintura lisa, sin triángulos), forro oscuro dentro de los pasos de rueda.
- Ruedas: neumático torneado con perfil (40 segmentos), llanta de aleación de 5 rayos con pernos, disco y caliper; llanta de acero en furgones, Porter, SAMU y micros. Radio por tipo (`T.rr`: micro 0,5, interurbano 0,52…).
- Detalles: marcos de goma en las ventanas, moldura cromada de cintura, espejos con brazo y luna, limpiaparabrisas, manillas embutidas, parachoques con volumen + faldón rugoso + toma de aire, parrilla hundida con lamas, focos con carcasa/reflector/ampolletas/mica e intermitente, focos traseros con retroceso.
- Ópticas y balizas calculadas desde el perfil real (`perfilY`/`perfilX`); barras de luces con domo transparente y destelladores en la parrilla (Carabineros, PDI) y en las esquinas del cajón (SAMU).
- Arreglado: barras de luces, techo de taxi, letrero de colectivo, techo blanco de la SUV de Carabineros y franjas de tuning quedaban enterrados en el techo (bisel de 14 cm).
- Materiales PBR: `rugosoMat` (plástico con grano), `reflMat`, `micaMat`, `ambarMat`, `rejillaMat`, `pasoMat`; todo se fusiona por material (clave `v2|…`).
- Respaldo de la versión anterior: scratchpad `vista3d.antes_autos.js`.
- Dreams/Sueños: en pausa por pedido de Sebastián (el logo lo ve Gemini). Errázuriz de noche + peleas: siguiente.

### Iteración 10-12-2026 (b) · Logos de radio + investigación tanda 3
- radio.js: al cambiar de emisora aparece un cuadradito de 64 px con el logo (URLs buscadas por Gemini, verificadas: las 13 cargan; la 2ª URL es respaldo). Sin internet: cuadro del color de la marca con las iniciales. Precarga a los 4 s.
- Gemini analizó 25 fotos nuevas → `investigacion/03_fotos_25_vehiculos_lugares.md` (bomberos, basurero, aljibe, "KAZE GT", "POTRO 5.0", Goleta Ancud real, Mirador Cerro de la Cruz, playa y mobiliario de la Costanera, ciclovía de Av. España, embotelladora "KOLA AUSTRAL" en Zenteno 730).

### Iteración 10-12-2026 (c) · Reacciones de tránsito (transito.js)
- Roce (1,2–5 m/s): el NPC frena 1–2 s, bocina (toque/ráfaga/enojado según genio) y reclama sin pelear. Al 4º roce en 25 s escala.
- Contra el tránsito: autos que vienen de frente en su pista (4–42 m, ±2,4 m) hacen cambio de luces (`c.destelloT` → `destelloMat` en vista3d.js), frenan (`c.frenaT`) y tocan bocina; frase "contra" con enfriamiento de 5 s.
- Choque fuerte/reiterado según perfil (`TRANSITO.perfil`): normal → se baja a reclamar / reclama desde el auto / arranca (`c.arrancaT`) / alerta a Carabineros (sube `buscado` y pasa por los testigos de policia.js); flaite o "curaito" (de noche, 22 %) → se baja a encararte por la ventana hasta 25 s y si te bajas pelea (pelea.js); chofer de micro/SAMU → bocinazo largo; Carabineros → choques.js.
- Diálogos por contexto (leve, contra, noche, alerta, huye, chofer, paco): mazo barajado sin repetir, nunca la misma frase seguida en el mismo auto, enfriamiento global 2,2 s, globo sobre el auto en 3D + subtítulo.
- Bocinas: `game/sonidos/bocina_{auto,furgon,bus,camion}.mp3|ogg|wav` si existen (ver LEEME.txt); si no, procedural de dos tonos con timbre por tipo (bus/camión: bocina de aire), tono propio por vehículo, volumen y paneo por distancia/lado, máx. 3 por segundo y 2,5–4 s por auto. `SND.bocina(c, patron)`.
- game.js: `esperaT`/`frenaT`/`arrancaT` en updateNPC; llamada a `CHOQUES.roce` en carCollide.
- ARREGLO (10-12-2026): juego pegado por `puntoVereda` (vida.js) con peatón sin vereda (`p.r` undefined): el conductor que se bajó a pelear pasaba a "huye" y el caminante genérico reventaba en cada cuadro. Ahora se ancla a la vereda más cercana o se retira.

### Iteración 10-12-2026 (d) · Lista de Gemini (tanda 3), prioridad 1
- [x] Goleta Ancud (ciudad_extra.js, etapa `goleta_ancud`) rehecha según foto 25: plaza gris enterrada, 3 peldaños circulares, pileta r 9 m con bordillo de 52 bloques y agua oscura (mesh propio), basamento crema, bloque de popa con juntas, cuña de proa en piedra con la proa hacia tierra, bauprés de bronce, 7 tripulantes en cubierta + 4 en la popa con bandera + 4 trepando por los costados, Pincoya y Millalobo en bronce verdoso sobre rocas en el agua, fila de 5 mástiles blancos (8,7 m) hacia el mar. Respaldo: scratchpad `ciudad_extra.antes_goleta.js`.
- [ ] Mirador Cerro de la Cruz · [ ] Costanera (playa oscura, bancas, cortavientos, faroles, sector puerto) · [ ] Av. España ciclovía · [ ] Embotelladora Zenteno 730 · [ ] Vehículos: bomberos, basurero, aljibe, KAZE GT, POTRO 5.0

### Iteración 10-12-2026 (e) · Fiscalizaciones, Seguridad Ciudadana, mando PS4 y mapa con pestañas
- [x] `game/fiscaliza.js`: "¡Vai rajao!" / "¡Ohh, medio corte!" (flaites) con bocinas y cambio de luces, con enfriamiento · Carabineros advierten por altoparlante y a la 2ª falta te siguen (faltas graves: al tiro) · más de 3 Carabineros distintos en 28 s = se activa o sube la búsqueda (un control cuenta como 1; las alertas de Seguridad Ciudadana cuentan doble) · controles en 18 puntos de Costanera, Bulnes, España, Frei, Colón y Allende + controles al azar adelante tuyo: conos, patrulla con balizas, fiscalizadores con chaleco, a veces SAMU y Seguridad Ciudadana; detenerse 3 s = aprobado, pasar de largo/arrancar/botar conos = búsqueda (2★ si pasas a más de 97 km/h) · Seguridad Ciudadana: camioneta doble cabina o van blanca con franja azul y baliza ámbar (nuevo tipo `dcab`), inspectores a pie con chaleco; llaman la atención y denuncian en 2,5 s sin que se pueda impedir. Ajustes en `FISCALIZA.CFG`.
- [x] Chaleco reflectante (`ropa.chaleco`) en los dos modelos de persona · conos instanciados (`window.CONOS`) · estado de peatón `control`.
- [x] `game/mando.js`: Gamepad API (DS4/DualSense/DSX), símbolos PS4 en la ayuda y en los avisos, ejes analógicos (acelerador/freno R2/L2, dirección con curva, caminar relativo a la cámara, cámara con el stick derecho), reasignar botones y probar en mapa → MANDO, vibración configurable (choques, baches, nitro, búsqueda, control), barra de luz por WebHID (DS4 por USB; con DSX se elige en DSX).
- [x] `game/mapa.js`: pestañas MAPA / CAPAS / MANDO (R1/L1 o 1/2/3), capas (bencineras, talleres, Casino Dreams y Plaza Muñoz Gamero, corredor Errázuriz, fiscalizaciones, barrios), cursor del mando con nombre de lo que hay debajo, ✕ marcar/quitar destino, △ centrar en mí/destino, ○ volver/cerrar, L2/R2 zoom, flecha al destino fuera de pantalla. Con el mapa abierto el personaje no recibe órdenes.

### Iteración 10-12-2026 (f) · Mirador Cerro de la Cruz + Costanera / Río de las Minas (tanda 4 de Gemini)
- [x] Mirador (etapa `cerro_de_la_cruz`): plataforma de hormigón, murete curvo h 0,55 con candados, baranda verde #1f4d3b con marcos cuadrados, rosa de los vientos de bronce con N/S/E/O en el piso, 4 faroles negros, casona amarilla "Hostal de la Cruz" (solo si hay espacio libre: en el mapa actual no cupo). La cruz blanca (vista3d.js) se corrió 14 m detrás de la plataforma.
- [x] Etapa `costanera_rio_minas`: pasarela "canoa" con cercha y madera · Parque Dinosaurio (caseta grafiteada con terraza y bandera roja, 2 torres naranjas con puente colgante, dinosaurio verde con tobogán, pterodáctilo morado, cúpula de cuerdas, pérgola, bancas, reja negra con portones, letrero) · estacionamiento con 25 cajones a 60° · 5 tableros de básquetbol + bancas en zigzag · 6 tótems con luz · skatepark (quarters, wallride, funbox, rieles, ledges, murales, focos).
- [x] `game/costanera_noche.js`: junta tuning de noche (6–12 autos con neón, grupos conversando con diálogos, música de bombo según distancia, trompos con marcas cada 45–90 s, se van si llega Carabineros) + 3 carritos de comida visibles solo de noche, E/○ para comprar.
- Investigación: `investigacion/04_costanera_rio_minas_skatepark_dinosaurios.md`.
- [x] Arreglo 10-12-2026: con DSX el navegador ve 2 mandos (DualSense físico con valores pegados + DS4 virtual); mando.js ahora usa el que cambia de estado y el teclado tiene prioridad sobre el stick (game.js).
- [ ] Tanda 5 (investigacion/05_costanera_centro_edificios.md): Hotel "Don Diego", Mercado Municipal, Armada, entrada Parque María Behety, reloj + puerto, murales, pontón, bencinera, cauce del río.
- [x] 10-12-2026 (g) Tanda 5 modelada en vista3d.js (`emblematicosCostanera`): Hotel "Don Diego" (lámina de 8 pisos, bóveda verde, tímpanos terracota con rosetón, marquesina, ventanas encendidas de noche) + lomo de toro con bolardos en la Costanera; Mercado Municipal (12 vanos en arco de ladrillo, muro cortina con arco rebajado, montantes y ventilas, bóveda de zinc, alero del portal). Reloj de la Costanera rehecho (3 peldaños, columna acanalada, cúpula). Pendiente: los dos edificios amarillos junto al reloj, Armada, pórtico del Parque María Behety, murales, pontón, bencinera antigua, ala de ladrillo del Mercado (OSM no la trae en el mismo polígono).
- [x] Calles: veredas del bandejón de doble vía que se pisaban (parpadeo en la Costanera) se omiten (`enCalzadaParalela`, vida.js); jerarquía de alturas: áreas 0,03/0,05 < senderos 0,055 < servicio 0,065 < asfalto 0,08 < demarcación 0,11 < veredas 0,23.
- [x] Conducción (game.js): perfiles por vehículo (bus/interurbano pesado, SAMU/Porter/furgón/camioneta medio, SUV, chico, normal), superficies (asfalto, ripio, tierra, pasto) × clima, suspensión con cabeceo, balanceo y rebote (calamina y `window.LOMOS`), polvo en 3D.
- [x] `caminos_ripio.js`: 31 tramos de prolongaciones y caminos periurbanos pasan a ripio/tierra (sin veredas, huellas, cunetas, cercos, postes, coirón); investigación en `investigacion/06_prolongaciones_ripio.md`.
- [x] 10-12-2026 (h) Celular con pantalla de inicio (`celular.js`): ↑ o cruceta arriba abre/cierra, flechas/cruceta navegan, Enter/✕ abre, Esc/○ vuelve. Apps: Ruta Austral (viajes), Muro Austral (trabajos), GPS. Funciona adentro de los edificios. Ojo: ↑ ya no acelera (acelerar con W o R2).
- [x] Baliza de objetivo (vista3d.js `updateBaliza`): haz de luz vertical pulsante de 90 m con anillo en el suelo en el destino del GPS, del viaje o del trabajo; el núcleo se ve a través de los edificios; se apaga al llegar.
- [x] Interiores: el mando mueve (stick izq.), gira la cámara (stick der.) y navega los menús (cruceta + ✕/○).
- [x] Árboles procedurales (vista3d.js `geoArbol`): lenga, ñirre (copa en bandera al este), coigüe, ciprés y macrocarpa de la plaza; tronco curvo con corteza, ramas primarias y secundarias, racimos de hojas con alfa; viento en el shader (tronco, ramas, hojas); otoño automático de marzo a mayo (`ARBOLES.otono`); 2 niveles de detalle (corte a 250 m); excluidos del GTAO (si no, salían cuadrados grises).
- [x] 10-12-2026 (i) Gente de Punta Arenas (`game/gente.js`): 6 arquetipos (tradicional, cuico, flaite, curaito, operario, turista) con ropa propia, PBR por tela (nylon brillante, cuero, cinta reflectante que brilla) y paso propio (curaito tambalea, turista se detiene a mirar). Mezcla y densidad según zona (centro, Barrio Croata, Errázuriz, Costanera/Dreams, ripio) y hora. Diálogos por arquetipo con enfriamiento por persona y sin repetir; comentarios al pasar a pie. El cuico llama a Carabineros en 3-4,5 s (el resto, 6-9 s). Las fiscalizaciones, la regla de 3 Carabineros y la Seguridad Ciudadana ya estaban en `fiscaliza.js`.
- [x] Gráficos: sombra del sol alineada a la grilla de texeles (no titila) y centrada adelante de la cámara; rango 60/85/115 m según calidad; normalBias. Oclusión GTAO también en calidad media (8 muestras). Bloom suave solo en luces intensas (umbral alto de día, bajo de noche). Exposición y niebla atmosférica según la hora; relleno nocturno más alto. Interiores: 1-2 luces principales con sombra (según calidad), sombras en muebles y mapa de reflejos propio. F2 cambia la calidad.
- [ ] Pendiente gente: armas de riña de los flaites (palo), autos por zona (más modernos en Barrio Croata, camionetas en el ripio), mochila y cámara en los modelos Quaternius.
- [x] 10-12-2026 (j) Taller estilo GTA (`tuning.js`): 6 categorías (Reparar/Lavar, Rendimiento, Carrocería, Ruedas y neumáticos, Pintura y acabados, Luces y detalles) → piezas → variantes con ◀ ▶ y vista previa en vivo (se revierte si no compras). Barras Velocidad/Aceleración/Frenado/Tracción/Ripio (blanco = actual, verde/rojo = cambio). Cámara orbital (stick der., Z/X o arrastrar el mouse). Física: frenos, transmisión, turbo, suspensión (deportiva/rally/bajada) y neumáticos (deportivos/todo terreno/invierno) vía `perfilAuto`. Piezas nuevas en vista3d: parachoques deportivo/rally, faldones, capó con toma/carbono, espejos, aro, color de llanta, color secundario, acabado metálico/mate/perlado y polarizado en 3 niveles.
- [x] Botones adaptativos (`window.GLIFO` en mando.js + evento `modoinput`): el menú de personas usa ✕ Saludar, △ Conversar, □ Molestar, R1 Pegar, L1 Robar, ○ Cerrar (teclado: 1-5 / Esc); el aviso "Interactuar" y el blackjack del casino también cambian al instante entre teclado y mando. En los menús, el stick izquierdo navega igual que la cruceta. Enter ya no baja del auto si hay un menú abierto.
- [x] 10-12-2026 (k) Puntos clave (`game/puntos.js`, registro único `PUNTOS_MAPA.todos()`): talleres 🔧 (cuadrado naranjo), gomerías 🛞 (cuadrado amarillo; 3 nuevas en Av. España, Bulnes y Frei, solo Reparar + Ruedas), bencineras ⛽ (círculo verde), tiendas de ropa 👕 (círculo rosado; venden parka y gorro), Casino Dreams y Plaza (estrellas), Mercado 🛒, fiscalización activa 🚧 (rombo) y objetivo (estrella con el color de la luz en la calle). Minimapa: íconos recortados al círculo, flecha en el borde con distancia para el objetivo y flechas para puntos importantes a menos de ~1,5 km. Mapa grande: capa nueva "Gomerías · Ropa · Mercado · Plaza" con los mismos íconos.
- [x] 10-12-2026 (l) Avisos estilo GTA VI: ¡CUIDADO! ya no tapa la pantalla (solo tinte rojo en los bordes); búsqueda de Carabineros = destello verde en los bordes + letrero chico arriba; daño/auto destruido = tinte rojo. El texto de flash() ahora es un letrero chico arriba (30 px) en vez de 64 px al medio.
- [x] 10-12-2026 (m) Carabineros (`game/carabineros.js`): audio posicional (2 sirenas con paneo, Doppler suave, filtro en interiores; sonidos cortos con pausas: bocina policial de dos tonos graves, yelp, altoparlante, hi-lo de fiscalización, bip de Seguridad Ciudadana, radio de patrulla; bocina para despejar tránsito). Balizas por estado (`c.balizaEstado`): verde patrullaje, verde/rojo búsqueda en el sector, rojo persecución. Sector rojo de búsqueda (230 m) en minimapa y mapa grande cuando te buscan sin verte. Medidor semicircular arriba al centro (`window.DETEC`) con triángulo direccional: se llena mientras un Carabinero te ve en falta (llamado de atención en fiscaliza.js al llenarse, ~2 s) o te reconoce si te buscan (según tu disfraz) → "¡TE VIERON!". Se oculta con celular, mapa o menús abiertos.
- [x] 10-12-2026 (n) Calle (`game/calle.js`): Errázuriz de noche (letreros rojos/rosados/ámbar en fachadas, luz en accesos, reflejos aditivos en vereda y calzada, 4 luces puntuales que siguen al jugador; se apagan de día). Gente callejera: poses `p.pose` vereda (cuneta) / apoyado (muro) / tirado (reacciona si pasas cerca: se sienta y te habla), caminar lento y tambaleante (curaito), botella o cigarro en la mano con humo y bocanadas; más frecuentes en Errázuriz y de noche (se generan extra si hay pocos). Bicis (`window.BICI`): ciclistas NPC por el borde derecho de la calle (frenan detrás de autos, timbre si estás adelante, se asustan con la bocina, si los chocas cae la bici y la persona sale arrancando) y bicis estacionadas; F/△ subir/bajar (o quitársela a un ciclista), W/R2 pedalear, S/L2 frenar, Shift/R1 fuerte, B timbre; ripio/tierra/pasto más lento y con bamboleo. vista3d llama `window.POSES3D` antes de animar personas.

### 10-12-2026 · Fusión con la versión del computador del hermano
- Instalada la versión avanzada (zip) sobre la copia de la torre; era continuación directa del primer commit (sin conflictos). Respaldo: tag git `respaldo-antes-hermano`. `data/editor_pedidos.json` conservado.
- Prueba en la torre, sin errores: plaza, Dreams, Costanera en auto, Lomas del Estrecho, celular, pelea, patrullas, /tele.
- FPS en la torre (plaza): BAJOS 60 · MEDIOS 33 · ALTOS 33. Costanera en MEDIOS: 24. PENDIENTE: optimizar MEDIOS (el salto está entre calidad 0 y 1: GTAO + bloom + resolución).
- Encargo para AI Studio con las 8 notas del editor abiertas: `investigacion/07_notas_editor_PROMPT.md`.

### 10-12-2026 · Camiones de servicio (Sculta) y mejora de vehículos
- `camiones.js` + `vista3d.js` (`CAMION`, `camGeo`, `camionMesh`) + `game/modelos/vehiculos/*.glb` (fuentes en `tools/sculta/`), según fichas de `investigacion/03`:
  - BOMBEROS: un auto destruido arde 75 s (antes 6); a los ~4 s parte un carro con sirena por `rutaPoli` (`c.rutaN` en updateNPC), los autos le abren paso, bajan 2 bomberos, apagan y se van. Manejándolo: Q sirena, R agua; apagar paga $12.000.
  - BASURERO: 6 m/s, para 4,6 s cada 60 m; 2 recolectores (estado de peatón `servicio`, altura `p.alt`) bajan y vuelven colgados. ALJIBE: circula.
- 3D: `updateFuego` (llamas, humo con viento, agua de `CAMIONES.agua`, 1 luz puntual). Antes el fuego no se veía en 3D.
- Autos: perfiles `CAR_TYPES` rehechos (el bisel suma 0,14 m: los puntos van por dentro de la medida real), techos curvos, ancho por tipo, caja de pick-up visible, lente trasero rojo, altura +0,075 por el asfalto. Nuevos `kaze` ("KAZE GT") y `potro` ("POTRO 5.0") con `PERFIL_AUTO` propio.
- Choques y distancia de seguimiento según el largo (`sepAutos`, `extL`); cámara más atrás en vehículos largos.
- Pasto: todas las matas se revisan contra la calzada (+0,6 s de carga); antes solo el 15 %.
- PENDIENTE: fps en MEDIOS (plaza 29); modelar con Sculta micro, furgón, Porter y ambulancia al nivel de los camiones; incendios como evento al azar.

## 2026-12-10 · Autos realistas, física, estacionados, abolladuras y robo con puerta
Pedido: autos más realistas y manejo realista primero; muchos autos estacionados; después controles, choques que abollen y robos abriendo la puerta.
- `game/carroceria.js`: genera la carrocería como superficie continua (11 modelos en `AUTOS`, ópticas en `OPT`), con interior, conductor, volante y puerta aparte. Banco de pruebas: `game/estudio.html` (consola: `poner`, `ver`, `limpiar`).
- `game/autos3d.js`: autos comunes instanciados (2 niveles) y malla propia para el tuyo, servicios, tuneados, abollados o con la puerta abierta. Libreas y tuning rehechos sobre la curva. Primera persona dentro del auto con tablero y volante que funcionan.
- `game/fisica.js`: dos ejes con neumáticos, motor, caja automática, transferencia de peso, ABS y control de estabilidad. Fichas por modelo en `F`. Choques como rectángulos reales con masas y giro. Probado sin navegador: sedán 0-100 en 10,6 s, frenado 100-0 en 48 m, radio 21 m a 50 km/h.
- `game/estacionados.js`: cupos fijos por calle (densidad `DENS`), hasta 190 autos cerca; medio subidos a la vereda en calles angostas de doble sentido.
- `game/robo.js`: caminar a la puerta, abrir, sacar al conductor (o que arranque), forzar la chapa (F) o quebrar el vidrio (G), puente, alarma. La víctima denuncia y el auto queda con encargo.
- `game/fiscaliza.js`: el control revisa la patente (encargo por robo), focos, vidrio y polarizado; cursa partes.
- Corregido: los autos se inclinaban al revés en cerros, frenadas y curvas.
- Rendimiento en MEDIA: 28-31 fps en la plaza con 190 estacionados y 70 en tráfico (antes ~29 sin estacionados).
Falta: micro, furgones de reparto, Porter y ambulancia siguen con el modelo antiguo y sin puerta; los espejos no reflejan de verdad; con mando, forzar la chapa avanza solo (no probado).

### 2026-12-10 (tarde) · Manejo más liviano, estacionados y "taco"
- `fisica.js`: constante `VIVO` (motor 1.42, agarre 1.1, volante 1.75) = cuánto más despierto que el auto real. Es la perilla para ajustar si se siente pesado o nervioso.
- `estacionados.js`: en calles chicas quedan con más de medio auto sobre la vereda; nadie se estaciona a menos de 16 m de una avenida; Costanera y Bulnes vacías; España y Colón de repente (`densidad(r)`).
- `taco.js` (nuevo): si tapas la pista, bocinas → reclamos → puteadas → te adelantan o se bajan. Con Carabineros a la vista: dos avisos y detención por obstruir. Si no hay patrulla, alguien llama. No molesta en luz roja, con autos detenidos delante, en un control ni orillado. También vale para el auto botado en la pista y para ti a pie.
- Corregido: `transito.js` usaba `c.golpes` como contador y chocaba con la lista de abolladuras (ahora `nGolpes`). Autos en sentido contrario ya no se quedan trabados frente a uno detenido.

## 2026-12-15 · Auditoría + roadmap grande (2 encargos pegados por el usuario)

### A) Roadmap "Austral GTA" (realismo general) — FASE 1 en curso
Pedido en 4 fases (ejecutar una por turno). **Hecho hoy (commiteado):**
- `game/index.html` + `game/game.js`: el juego parte directo en tercera persona; mientras arma el mundo 3D se ve una pantalla de carga estilo GTA (radar girando, "AUSTRAL / PUNTA ARENAS", barra y tip al azar) sobre el 2D de fondo; al terminar, entra solo (sin apretar C). Commit `18ee1cf`.
- `game/vista3d.js`: el GTAO (oclusión ambiental) corre SOLO en gráficos ALTOS (antes corría también en MEDIOS y era casi todo el costo: medido 27→50 fps en la plaza al apagarlo). MEDIOS pasó de ~27 a ~48 fps; ALTOS queda igual (~25 fps, es la calidad máxima a propósito). Commit `9e273aa`.
- **Terminado y commiteado:** micro/colectivo, interurbano y la ambulancia SAMU ya usan la carrocería nueva. `game/carroceria.js`: perfiles `bus` (9 m) y `sprinter` (furgón alto, 5,9 m) con ópticas en `OPT`. `game/autos3d.js`: librea de los 3 (micro: techo claro + letrero "RED" + LED ámbar; interurbano: morado "Buses Hernández" + estrellas; SAMU: amarillo-damero azul, "SAMU"/"131", baliza azul/roja). `game/vista3d.js`: `interurbano` ahora reusa el molde `bus` (antes apuntaba a un `coach` que no existía).
  - **Límite real, no arreglado:** el generador (pensado para autos, con nariz/cola redondeada) no logra un frente de bus genuinamente plano por más que se le suban los exponentes — lo intenté dos veces (una dejó el frente con una curva bus-ish pero con las ópticas corridas/dobles) y las dos rompieron la geometría del parachoques (una "sábana" de malla reventada saliendo del paragolpes). Quedó revertido a la forma segura: un frente redondeado tipo "minibús/van larga", no un bus de ciudad con cara plana de verdad. Si se quiere un bus con cara plana en serio, hay que escribir un generador de nariz/cola aparte para vehículos de caja (no reusar `punta()`), no seguir parchando este.
  - Nota técnica para la próxima vez que se toque: en este generador, `calco()` (los calcos que siguen la carrocería) solo tiene dónde apoyarse hasta la línea de hombro `sh(x)` — más arriba de eso (donde empiezan las ventanas) no sirve. La franja/nombre de empresa y el damero de la SAMU quedaron en la banda baja por eso, no por elección estética.
- **Ya estaba hecho de sesiones anteriores** (no hay que repetirlo): autos con vidrios físicos/luces funcionales/llantas que giran/pintura metálica (`carroceria.js`+`autos3d.js`), manejo realista con peso/neumáticos/caja automática (`fisica.js`), abolladuras por choque, robo con animación de puerta (`robo.js`), autos estacionados en la calle (`estacionados.js`), reclamos si tapas el tránsito (`taco.js`).
- **Pendiente, no empezado:** terminar micro/furgón/ambulancia (lo de arriba), y después las fases 2 a 4. Texto ORIGINAL completo del pedido (para no perder ningún detalle):

> **FASE 2 (NPCs con Memoria + Celular "Alerta Magallanes" + TV en Vivo + Eventos Callejeros):**
> - **NPCs con memoria:** Si el jugador choca, golpea o molesta a un NPC, este recuerda la agresión (estado persistente temporal/zonal), reacciona acorde si el jugador se baja a hablarle y usa líneas de diálogo bien chilenas/magallánicas.
> - **TV Funcional:** Conectar la señal de ITV Patagonia (`https://www.itvpatagonia.com/senal-en-vivo/`) y noticias de `https://www.elpinguino.com/` en la TV del juego (implementando un reproductor/overlay o iframe con manejo de fallback por si el navegador bloquea el embebido directo).
> - **Celular + App "Alerta Magallanes":** UI de smartphone funcional con un grupo estilo Facebook ("Alerta Magallanes - 97 mil miembros") que publica alertas dinámicas compartidas de *El Pingüino*, *ITV Patagonia*, *Soberanía Radio* y vecinos (con comentarios chilenos) que generan eventos reales en el mapa y permiten marcar la ruta.
> - **Eventos y Personajes Locales:** Colisiones auto/moto, incendios aleatorios de casas, manifestaciones/paro de profesores o sindicatos con batucada en Plaza Muñoz Gamero o Zona Franca, malabaristas con fuego en semáforos y el mimo famoso de la Costanera.
>
> **FASE 3 (Comisarías y Cárcel a Escala Real):**
> - Estructurar visualmente las Comisarías de Punta Arenas.
> - Modelar la Cárcel a escala real con patio y celdas jugables.
> - Mecánica de arresto escalonado: delitos menores llevan a Comisaría (multa/espera corta); delitos graves llevan encerrado a la Cárcel, donde el jugador debe cumplir condena, hacer tareas o buscar cómo fugarse.
>
> **FASE 4 (Puertos, Crucero y Navegación):**
> - Modelar con detalle Puerto Prat y Puerto Mardones.
> - Ubicar el crucero chileno *Magellan Explorer* en la bahía.
> - Implementar físicas básicas de navegación en el agua (lanchas/embarcaciones).

(La Fase 1 de este mismo pedido —rendimiento, autos estacionados, gráficos/físicas de autos— ya está hecha de sesiones anteriores + lo de hoy, salvo micro/furgón/ambulancia que quedó a medio camino, arriba.)

### B) NUEVO: vida nocturna (carrete) — solo auditado, CERO código escrito
5 locales reales a mapear con interior jugable:
1. **LUX (Ex Bunker)** — Pdte. Pedro Montt 927 (disco urbano/electrónico).
2. **Club K** — Gobernador Carlos Bories 655 (disco 2 niveles, perreo/guaracha/retro).
3. **Muchacha** — Av. Pdte. Manuel Bulnes 0574 (bar/restobar, letrero de sandía, reggaetón, karaoke).
4. **Broadway** — Av. Pdte. Manuel Bulnes 0603 (frente a Muchacha; música en vivo y pista).
5. **Pub Dejavu** — Maipú 403 (pub clásico, barra, pista).

Mecánicas pedidas: afuera de noche, gente haciendo fila/carreteando + música amortiguada por distancia; adentro, barra con tragos (piscola/mojito/schop) que suben un estado "curado" (cámara tambaleante, controles desfasados, se baja solo con el tiempo), pista de baile con tecla para bailar, peleas adentro/afuera, y **Guardias de Seguridad** (más vida/daño que un NPC normal) que si arma pelea te persiguen, te agarran y te echan a la calle (afuera tirado, entrada bloqueada un rato).

Auditoría (respondida, sin tocar archivos):
- Día/noche: `clima.js` → `CLIMA.hora`/`CLIMA.noche` (0-1), ya usado en `vista3d.js` como `encN` para luces; ahí enganchan letreros y spawn nocturno.
- Interiores: reusar el patrón que ya existe (`interiores.js`+`interiores3d.js`, como el Casino): al cruzar la puerta se pausa la ciudad y se carga una escena 3D aparte, sin costo de FPS en la calle. Hace falta un `tipoFijo` nuevo ("disco"/"bar") con su propio plano.
- Peleas/Guardias: `pelea.js` ya trata a cualquier `gente` como peleador genérico (vida, combos, bloqueo); un Guardia es la misma máquina de estados con más HP/daño (como ya existe para el flaite: 120 HP). El agarre+expulsión es mecánica nueva, no existe todavía.
Quedé esperando que el usuario confirme el orden de la Fase 1 (fachadas+letreros → interior disco → gente carreteando afuera) antes de escribir código.

## 2026-12-15 (tarde) · Carpeta de fotos de referencia del usuario + colectivos reales + encargo Palacio Sara Braun

### Carpeta nueva "E:\Austral punta arenas" (fuera del proyecto)
El usuario fue juntando fotos reales de Punta Arenas ahí, en subcarpetas por tema. Un agente las catalogó todas (sin tocar
el proyecto). Resumen de lo que hay y prioridad para modelar en 3D, de mayor a menor valor:
1. **Colectivos** (9 fotos con ficha exacta: línea, destino, modelo/año del auto, patente, color letrero de techo,
   empresa) → **ya implementado** (ver abajo).
2. **Barco Lonsdale** (naufragio oxidado en la playa, muy reconocible, proa intacta + costillas de acero expuestas).
3. **Costanera: letras "Punta Arenas" + estatua de Shackleton + monumento de proa de piedra** (trío icónico, misma plaza).
4. **Santuario María Auxiliadora** (Av. Bulnes): fachada neogótica, rosetón, 2 torres con pináculos, pórtico de 3 arcos.
5. **Monumento al Ovejero** (Av. Bulnes): pastor + caballo + rebaño de ovejas en bronce.
También hay fotos de referencia de ambiente (amanecer, Chapuzón del Estrecho, Estadio Fiscal con vista aérea) para
atmósfera/skybox, sin modelar como geometría aparte.

### Colectivos reales (terminado, commiteado)
`game/game.js` (`COLECTIVOS_REAL`), `game/vista3d.js` (`plateTex` con patente amarilla, `signTex` con los colores reales
por línea), `game/autos3d.js` (cartón de tarifa "$900 AHORA" pegado al parabrisas por dentro, se lee desde afuera).
9 líneas reales con su auto/color/letrero de techo verificados en las fotos (011 Tacopa azul marino, 12 Libertad negro
letrero verde, 14 Libertad negro letrero chico, 111 Esfuerzo y Unidad gris carbón letrero blanco/rojo, 120 Los
Glaciares negro letrero naranja, 130 Los Glaciares azul oscuro, 220 Renacer gris grafito letrero rojo, 300 Esfuerzo y
Unidad negro letrero rojo/blanco, 714 Transportes Estrecho de Magallanes negro letrero amarillo). Patente de fondo
amarillo (es lo real para taxis/colectivos en Chile, no la patente blanca de un particular). Probado en el juego: 9
líneas, sin errores, FPS normal.

### Encargo nuevo: Palacio Sara Braun (esperando que el usuario lo pegue en AI Studio)
El usuario agregó 2 fotos propias en `E:\Austral punta arenas\Palacio sara braun\`. Pidió el mismo tratamiento que al
Dreams (la ficha de más detalle que hay hasta ahora) pero llevado al máximo: `investigacion/08_palacio_sara_braun_PROMPT.md`
(escrito, sin respuesta todavía). Coordenadas reales calculadas desde el Hotel José Nogueira ya presente en `map.js`
(hoy el hotel funciona adentro del palacio): -53.161862, -70.907884, frente a Plaza Muñoz Gamero. Pide volumetría
completa, las 2 fachadas, el invernadero de fierro y vidrio de la esquina (rasgo más característico), techumbre con
torreones/mansardas azul pizarra, reja y jardín, interior si se puede, e historia (arquitecto Numa Mayer, 1895-1899,
hoy Club de la Unión + Hotel Nogueira, monumento nacional).

## 2026-12-15 (noche) · Fachadas foto-realistas (shader PBR desde una foto) + Santuario María Auxiliadora

### Pedido del usuario (texto original completo, lo generó Gemini, el usuario lo valida)
> Queremos elevar radicalmente el realismo arquitectónico de la Plaza y los edificios patrimoniales de Punta Arenas
> —empezando por el Monumento / Santuario María Auxiliadora (edificio en esquina) y los edificios históricos
> alrededor de la plaza— usando fotos reales de fachadas combinadas con shaders PBR para mantener el detalle
> neoclásico sin destruir los FPS.
> **FASE 1** (sistema reutilizable): carpeta `assets/fachadas/`, cargador de edificios patrimoniales, material/shader
> que desde UNA foto genere en canvas: albedo (foto corregida en contraste), normal/bump procedural (bordes/relieves
> vía Sobel), roughness/specular (vidrio de ventanas vs. piedra/estuco mate), emissive nocturno (ventanas cálidas de
> noche); con fallback automático si falta una foto.
> **FASE 2**: reemplazar el bloque genérico de María Auxiliadora (y después otros hitos clave de la plaza) por
> geometría fiel pero optimizada: esquina en ochava/chaflán real, cornisas, zócalo, techumbre/torre según corresponda,
> UV limpio por cara (front/side/corner) para que las fotos calcen sin estirarse. Presupuesto: no bajar de 60 fps.
El usuario aclaró después: quiere **combinar** esto con el sistema ya existente (no reemplazarlo) — usar fotos reales
donde hay buena foto, sacarles ahí mismo normal/roughness/emissive, y seguir con `texFachada()` procedural (colores
hex de las fichas de investigación) donde no hay foto. Encaja natural: `texFachada()` ya pinta la fachada en un
canvas; meterle una foto real de fondo en vez de rectángulos de color es extender esa misma función, no un sistema
paralelo.

### Auditoría (respondida, sin tocar código de juego)
- Materiales/shaders hoy: los ~3.000 edificios OSM genéricos usan `MeshLambertMaterial` + textura de canvas genérica
  de ventanas (tintada por color de vértice). Los hitos ya hechos a mano (Mall, Dreams, etc.) usan `MeshStandardMaterial`
  + `texFachada()`, canvas **procedural** (no foto). Ninguno carga hoy una foto JPG como textura.
- Carga de assets: `tools/servidor_juego.py` sirve TODO `game/` como estático sin caché, mismo origen — cero problema
  de CORS. Ya hay precedente (`game/modelos/vehiculos/*.glb`). La carpeta de fotos va en `game/assets/fachadas/`
  (dentro de `game/`, no en la raíz), así el server ya la sirve sin tocarlo.
- Ubicación: el Santuario María Auxiliadora **no está modelado a mano todavía** — es uno más de los polígonos reales
  de OSM (`M.buildings`, cada uno su contorno real `p:[[x,y],...]` + altura; no son cajas con rotación). Si OSM mapeó
  bien el chaflán de la esquina, esa forma ya viene gratis en el polígono; falta revisarlo cuando toque la Fase 2.

### Encargo María Auxiliadora para Gemini (escrito, esperando respuesta)
El usuario ya tenía 5 fotos en su carpeta de referencias (no hizo falta pedir nuevas): 1 en Avenida Bulnes + 4 en una
carpeta nueva "(PLAZA) Monumento maria auxiliadora edifico en la plaza", una de ellas marcada "vista lateral" (clave:
es la única que muestra el costado con el techo rojo a dos aguas). `investigacion/09_maria_auxiliadora_PROMPT.md`
(escrito, sin respuesta todavía). De las fotos ya se ve a ojo: torre única con chapitel rojo puntiagudo + cruz y
4 florones en las esquinas de la base del chapiter, cuerpo de 2 relojes, campanario de arcos, óculo circular; fachada
con frontón triangular, ventanal de abanico grande, pilastras, 2 óculos, puerta central; muro crema/blanco con fajas
ocre-amarillas marcando pilastras y marcos (no parejo); nave lateral con fila de ventanas de arco y techo rojo a dos
aguas; reja de fierro negro; un monumento con columna y estatua justo al lado, dentro de la misma reja (sin
identificar todavía). Se pidió a Gemini medidas en metros Y en fracción del ancho/alto de cada cara, para el mapeo UV.

### Fase 1 del sistema de fachadas: HECHA y commiteada (no hacía falta esperar a Gemini, es infraestructura genérica)
`game/fachadas.js` (nuevo, módulo ES): `crearFachadas(THREE).deFoto(url, opts)` devuelve una `Promise<MeshStandardMaterial>`
con 4 mapas sacados de UNA sola foto en canvas: albedo (foto con más contraste y un poco más fría), normal (filtro
Sobel sobre la luminancia: las molduras/cornisas/arcos de la foto hacen sombra de verdad), roughness (lo oscuro de
la foto -ventanas, huecos de campana- queda brillante como vidrio; lo claro -piedra/estuco- mate) y emissive (las
mismas zonas oscuras, cálidas, para las ventanas encendidas de noche — `F.actualizarNoche(nivel)` lo sube con
CLIMA.noche). Si la foto no carga, devuelve un material liso de respaldo: no truena. `game/assets/fachadas/` (nueva
carpeta, la sirve el server sin tocarlo) con 2 fotos de prueba copiadas de la carpeta de referencias del usuario:
`maria_auxiliadora_frente.jpg` y `maria_auxiliadora_lateral.jpg`. Probado en `game/fachadas_test.html` (banco de
pruebas nuevo, como `estudio.html` pero para fachadas): se ve el relieve de las cornisas/frontón reaccionando a la
luz, de noche se encienden el reloj/óculos/vitral Y HASTA el farol de fondo (estaba en la foto), y la 3ª foto que no
existe cae al color liso sin error en consola. Capturas verificadas a ojo.
**Pendiente (Fase 2, esperando la respuesta de Gemini en `investigacion/09_maria_auxiliadora.md`):** reemplazar el
polígono genérico OSM del Santuario por geometría propia (chaflán si corresponde, cornisas, zócalo, torre) con UV
limpio por cara, y aplicarle este material en vez de uno liso. Ahí sí hace falta la ficha de Gemini con proporciones
exactas: sin eso, el UV queda adivinado y hay que rehacerlo.

### Idea del usuario: escalar esto a toda la ciudad con agentes que recorran Street View
Textual: usar un agente que navegue Street View (p. ej. cada 1 km por Av. España), saque capturas, y con eso arme
fachadas/calles como las de `fachadas.js`; otro agente igual pero para edificios puntuales. Es la extensión natural
del sistema de hoy, pero **ojo con el token**: la razón original de investigar con Gemini en vez de con Claude
([[feedback_austral_ai_studio_investiga]] en la memoria) fue justo ahorrar token evitando que Claude navegue mucho la
web/Street View. Navegar Street View con un agente usando Claude-in-Chrome (en vez de pedírselo a Gemini) es volver a
gastar harto token por esa vía. Antes de montar esto en serio, preguntarle al usuario si prefiere: (a) un agente de
este lado recorriendo Street View de verdad (más caro, más directo), o (b) escribir un encargo para que Gemini
describa el tramo de calle y el usuario adjunte sus propias capturas de Street View (más barato, mismo patrón que ya
se usa). Por ahora, idea capturada, sin empezar.

### 2026-12-15: revertida la carrocería nueva de micro/interurbano/SAMU (no le gustó al usuario)
El usuario probó el resultado de `a3feff3`/`0f6d094` (micro, bus interurbano y ambulancia SAMU migrados a la
carrocería nueva `bus`/`sprinter` de `carroceria.js`, con librea en `autos3d.js`) y dijo textual: "las micros y
buses quedaron raras, estaban bien como estaban antes en realidad". Se revirtió SOLO eso:
- `game/vista3d.js`: el mapeo de `defTipo()` vuelve a `interurbano: "coach"` (estaba en `"bus"`).
- `game/carroceria.js`: se borraron las entradas `bus` y `sprinter` de `AUTOS` y de `OPT` (las que se habían agregado
  para esta carrocería nueva).
- `game/autos3d.js`: se borraron los 3 bloques `if (c.serv === "micro"/"interurbano"/"samu")` de librea que dibujaban
  sobre la carrocería nueva. Se dejó intacto el cartón "$900 AHORA" de colectivos y la patente amarilla
  (`D.plateTex(c.patente, !!c.colectivo)`), que es de otro pedido y sí le gustó al usuario.
- Como `AUTOS.bus`/`AUTOS.sprinter` ya no existen, el chequeo `if (A3.AUTOS[c.tipo])` en `carMesh()` (vista3d.js)
  vuelve a fallar para estos vehículos y caen solos al `carMesh()` viejo, que ya tenía (sin tocar) sus propios
  bloques `if (c.serv === "micro"/"interurbano"/"samu")` con la librea de antes (micro blanco con banda de ventanas
  negra, interurbano morado "Buses Hernández" con estrellas, SAMU amarillo limón con damero y "SAMU"/"131"/"L-36").
  No hizo falta tocar `carMesh()` para nada.
- Probado visualmente en `http://127.0.0.1:8765/index.html?prueba=918`: se generaron un micro, un interurbano y una
  SAMU con `newCar()` + `c.serv`, y se confirmó con capturas que volvieron al modelo viejo (no a la "van redondeada"
  de la carrocería nueva) — se ve la bus morada "Buses Hernández ★★★★★", la SAMU limón boxy con "SAMU"/"131"/"L-36",
  y el micro blanco. Sin errores en consola (recargando la página desde cero para capturar el log completo).

## 2026-12-15 (noche) · FASE 2: "Eventos y Personajes Locales" (del roadmap grande del mediodía)

Pedido (parte de FASE 2, ver más arriba): colisiones auto/moto, incendios aleatorios de casas, manifestaciones/paro
con batucada en Plaza Muñoz Gamero o Zona Franca, malabaristas con fuego en semáforos y el mimo famoso de la
Costanera. Se hicieron 4 de las 5 piezas (orden sugerido 1→4); la 5ª (motos/colisiones) quedó sin empezar, explicado
abajo. NPCs con memoria (`ia.js`/`vida.js`) NO se tocó, TV y celular "Alerta Magallanes" tampoco (no eran parte de
este encargo).

### Qué se hizo
- **El mimo de la Costanera** (`game/gente.js`): NPC fijo de por vida, parado en la vereda real más cercana al POI
  "Costanera" del mapa (x≈504, y≈199, con "Reloj histórico" junto al puerto como alterno si no hay vereda cerca),
  vestido blanco y negro con piel pálida (lo más parecido a un mimo que da el sistema de ropa por capas de
  `personajes.js`: no hay "cara pintada" de verdad, es una aproximación con los campos que ya existen). Te queda
  mirando si te acercas a menos de 16 m y cada 8-17 s (si sigues cerca) hace un gesto exagerado (reusa la animación
  de "saludo" que ya existe) con un aviso en pantalla.
- **Malabaristas de fuego en semáforos** (`game/gente.js` + `game/vista3d.js`): 2-3 NPCs fijos, parados junto a
  semáforos reales con tráfico (`window.SIG`, los mismos que usa `buildSignals()`), vestidos de colores vivos. Cada
  uno hace girar 3 "antorchas" (puntos de fuego en cascada, patrón real de malabares) a la altura de la mano. Rotan
  de poste cada 75-120 s. El fuego reusa el mismo estilo visual que los autos quemados pero por un sistema nuevo e
  independiente (ver abajo), para no arriesgar romper ese otro.
- **Manifestación/paro con batucada** (`game/gente.js`): evento esporádico (cada ~4-9 min, dura 100-170 s): 6-12
  NPCs parados en círculo en la Plaza Muñoz Gamero o en la Zona Franca (50/50), con un letrero flotante "PARO
  DOCENTE" (reusa `window.MARCADORES`, el mismo sistema de carteles con haz de luz que ya existía) y batucada
  (surdo+caixa+agogó) generada con Web Audio (osciladores + el ruido que ya crea `sonido.js`, expuesto vía
  `SND._ctx()/_master()/_ruido()`), más fuerte cerca del foco. De vez en cuando algún manifestante grita una consigna
  (subtítulo). Simplificación a propósito: están "parados" (alternativa que el mismo pedido permitía), no caminando
  en círculo de verdad.
- **Incendios de casas al azar** (`game/gente.js` + `game/vista3d.js`): evento esporádico y poco frecuente: fuego y
  humo visibles saliendo de un edificio real cercano al jugador (`blds`/`bGrid` de `game.js`, descartando hitos con
  nombre y edificios grandes: busca algo del tamaño de una casa), con aviso en pantalla, y se apaga solo a los
  55-90 s con un segundo aviso ("Bomberos llegó y apagó el incendio, fuera de cámara"). **Límite conocido y a
  propósito, tal como permitía el pedido**: NO se conectó el camión de bomberos real (`camiones.js`): su despacho
  exige que el foco en llamas sea un elemento de `cars` (revisa `cars.includes(f)`), y una casa no es un auto;
  meterla igual en `cars` arriesgaba romper el dibujo/física/choques de autos de verdad para ahorrarse poco. Si se
  quiere el camión de verdad apagando una casa, lo más limpio es sumarle a `camiones.js` un tipo de misión que no
  dependa de `cars.includes`, no seguir parchando esto.
- **Sistema de fuego/humo genérico en puntos fijos** (`game/vista3d.js`, nuevo `updateFuegoExtra()` + `window.
  FUEGOS_EXTRA`): igual estilo visual que el fuego de los autos quemados (`updateFuego`) pero con sus propios
  buffers y sin tocar ese código ni depender de `cars`; lo usan tanto las antorchas de los malabaristas como los
  incendios de casas. `f.h` es la altura SOBRE EL SUELO (el motor le suma el terreno con `H(x,y)`); ojo con esto si
  se reusa este sistema para algo nuevo — el primer intento sumaba la altura del terreno dos veces y el fuego
  quedaba invisible 40-50 m en el aire (se detectó y corrigió durante la prueba, ver abajo).
- Estados nuevos de `gente`: `"fijo"` (mimo), `"malabar"` (malabarista) y `"paro"` (manifestante). `game/vida.js` solo
  recibió 2 líneas: una para no despachar por lejanía a los NPCs marcados `p.evento`, y otra que delega el tick de
  esos 3 estados en `GENTE.tickEvento(p, dt)` (toda la lógica vive en `gente.js`). No se tocó nada de `ia.js` ni de
  la lógica de memoria de NPCs en `vida.js`.
- Para probar sin esperar al azar: `GENTE.forzarParo()` y `GENTE.forzarIncendio()` desde la consola del navegador.

### Qué se probó de verdad (en `http://127.0.0.1:8765/index.html?prueba=121`, pestaña propia, sin tocar la del
usuario) y con qué evidencia
- Sintaxis: `node --check`/`new Function(...)` sobre `gente.js`, `vida.js` y `vista3d.js` (módulo ES) sin errores.
- Consola del navegador sin errores durante toda la sesión de pruebas (varias recargas, varios eventos forzados).
- **Mimo**: capturado de pie en la Costanera real, vestido blanco/negro; al acercarse apareció el aviso "El mimo te
  queda mirando y te imita con un gesto exagerado." exactamente como en el código.
- **Malabarista**: capturado junto a un semáforo real (poste con luces); se confirmó por datos que las 3 "bolas" de
  `window.FUEGOS_EXTRA` orbitan la posición de la mano, y tras corregir el bug de altura (ver arriba) se vio el
  fuego como un resplandor girando junto al personaje en la captura.
- **Paro/batucada**: `GENTE.forzarParo()` generó 6 manifestantes en la Zona Franca con el letrero "PARO DOCENTE"
  flotando (visible en captura) y apareció el subtítulo "Manifestante: ¡El que no salta, paga el paro!". El audio en
  sí no se puede verificar por captura de pantalla, pero se confirmó que `AudioContext` queda "running" tras el
  primer clic y que el bucle de la batucada corre sin lanzar errores por varios segundos con el jugador dentro del
  rango.
- **Incendio de casa**: `GENTE.forzarIncendio()` eligió un edificio real cercano y bajó su `burn` de 18 a 0 en tiempo
  real (confirmado por consola), mostrando el aviso de inicio y el de apagado. El HUMO se vio claramente en una
  captura (una bruma gris sobre la fachada de un edificio). La LLAMA naranja en sí no se alcanzó a enmarcar bien en
  una casa concreta en el tiempo de prueba (Punta Arenas centro es denso: casi todos los ángulos cercanos quedaban
  tapados por otro edificio, o directo al agua — lo que además reveló que el motor ya tiene un `respawn()` que te
  manda de vuelta a la Plaza si quedas "¡AL ESTRECHO!", nada que ver con este código), pero usa exactamente el mismo
  renderizador (`updateFuegoExtra`) que sí se vio funcionando en el malabarista, así que se da por verificado por
  construcción + por los datos (burn bajando, avisos, sin errores).
- Nota aparte (no es un bug, es del motor): al mover al jugador por consola sin validar colisión/agua, el juego lo
  puede regresar solo cerca del punto de partida (`respawn()` en `game.js`, por caer "¡AL ESTRECHO!"). Pasó varias
  veces durante las pruebas manuales; no tiene relación con el código nuevo.

### Qué quedó pendiente
- **Colisiones auto/moto (punto 5 del pedido)**: NO se hizo. Es la pieza más grande (hay que crear un vehículo
  "moto" de verdad: no existen motos como tipo de NPC hoy — `AUTOS` en `carroceria.js` y `spawnNPC` en `game.js` solo
  tienen autos/camionetas/camiones — más su propia física de 2 ruedas y colisión). Tal como permitía el pedido, se
  dejó sin empezar en vez de hacerla a medias y arriesgar romper el motor de autos. Para la próxima sesión: sería el
  primer punto a abordar, separado de todo lo de hoy.
- El mimo y los malabaristas son interactuables con el menú de clic derecho (Saludar/Molestar/Pegar/Robar) como
  cualquier peatón — es a propósito (no se les excluyó), pero ojo: si el jugador los molesta/pega/roba, el mismo
  mecanismo que ya existe para la gente de paradero los libera de su "base" fijo y se van caminando para siempre (no
  vuelven solos a su puesto); los malabaristas sí se reponen porque la rotación periódica mete uno nuevo tarde o
  temprano, el mimo no se repone si lo espantan.
- No se afinó a mano el balance de frecuencia/duración de los eventos esporádicos (paro e incendio): son valores
  razonables a ojo, no vistos corriendo una sesión larga real.

## 2026-12-15 (noche) · Nuevo pedido: Zona Franca Módulo Central como zona jugable (sin pantalla de carga)

El usuario pidió explícitamente que el Módulo Central de la Zona Franca NO sea un interior aparte (a diferencia del
Casino, que sí usa el patrón de escena separada en pausa de `interiores.js`): quiere que sea parte del mundo abierto,
caminable sin transición, con: NPCs "vitrineando" (mirando vitrinas, estado nuevo), pista de patinaje en hielo, el
cine cerca de la entrada, el patio de comidas, y las tiendas alrededor de esos puntos.

Busqué en la web (no encontré plano oficial, zonaustral.cl no está indexado con esa info):
- [Chócale — historia de la Zona Franca](https://chocale.cl/2025/09/zona-franca-de-punta-arenas-la-historia-del-corazon-comercial-del-extremo-austral-de-chile/)
- [Adrian Barabino — guía de compras 2026](https://adrianbarabino.com/2026/09/compras-punta-arenas-precios-zona-franca-centro/)
- [Chilopina — reseñas del Módulo Central](https://chilopina.com/centro-comercial/punta-arenas/modulo-central-zona-franca/)
- [Zonaustral — sitio oficial](https://zonaustral.cl/zona-franca/)
Datos sueltos encontrados: 2 pisos + ampliación con cine y pista de patinaje; patio de comidas con KFC/Juan
Maestro/Tommy Beans; Sánchez y Sánchez cerca de la entrada; Newark y Mega con isla propia; zona de juegos/bowling
"Peterland". Sin plano ni distribución exacta en ninguna fuente.

Escrito `investigacion/10_zona_franca_modulo_central_PROMPT.md` (mismo patrón que los encargos anteriores: el
usuario pega en AI Studio, adjunta sus propias fotos si tiene, Gemini responde con un "mapa hablado" aproximado del
recorrido). **Pendiente**: que el usuario responda si tiene fotos del interior y pegue el encargo en Gemini; recién
con esa respuesta (`investigacion/10_zona_franca_modulo_central.md`) conviene empezar a modelar la zona, para no
inventar una distribución que no se parezca al lugar real.

Nota técnica para cuando se construya: al ser parte del mundo abierto (no una escena en pausa aparte), esta zona
necesita pensarse como un edificio normal del mapa (geometría + NPCs + render con costo FPS real, no gratis como
los interiores actuales) — probablemente conviene generarla como un `__emb` grande (como María Auxiliadora u otros
hitos) con varias salas/sectores dentro del mismo volumen, no como un interior tipo Casino.

## 2026-12-15 (noche) · Atropellos realistas + Carabineros de a pie (pedido nuevo)

Pedido: (1) que atropellar a un NPC (o que atropellen al jugador) sea realista según la velocidad, no solo "se cae
al piso"; (2) Carabineros de a pie, modelados tal cual son, con mecánica de arresto: si te agarran/pegan mucho te
caes y te arrestan, puedes forcejear o detenerte, si no te detienes te disparan, si escapas se suben al auto y te
siguen.

**Hecho y probado (commits `16ed8e2` y `75149b8`):**
- Atropellos: el peatón (y ahora también el jugador, que antes ni siquiera podía ser atropellado — los autos solo
  lo empujaban como un obstáculo) sale lanzado en la dirección del golpe a una fracción de la velocidad real del
  auto, desliza con fricción (rebota un poco si choca contra un muro) hasta pararse, y el tiempo tirado también
  escala con la velocidad (2.2 s a baja velocidad, hasta 9 s a más de 60 km/h). Mientras el jugador está tirado no
  puede moverse hasta pararse solo.
- Carabinero de a pie: nuevo arquetipo de peatón (uniforme verde oscuro, gorra oscura), patrulla el centro como
  cualquier peatón más. Es solo la base visual + presencia en el mundo todavía.

**Decisión del usuario:** eligió vida real — que te puedan herir de verdad y quedar K.O. (no solo un susto).

**Hecho y probado (commit `5061e57`):** mecánica completa de arresto a pie, sobre el sistema de `buscado`/POLI que
ya existía. Con `buscado > 0`, un Carabinero de a pie que te alcanza de cerca (≤2,6 m) y a la vista te agarra:
- **F** para forcejear: probabilidad de zafarte según cuántas estrellas tengas (más estrellas, más difícil).
- Quedarte quieto (no apretar nada): a los 2,8 s te detienen — reusa `detener()` (la misma multa que ya existía
  para las patrullas en auto).
- Si en vez de quedarte quieto te alejas: no te detuviste, te disparan (probabilidad según distancia). Nuevo
  `player.hp` (100 por defecto, se regenera solo con el tiempo si no estás en apuros): un disparo que pega lo baja
  de verdad, sin sangre ni gore (mismo criterio que las peleas de `pelea.js`). En 0 quedas "herido", te curan, te
  sueltan y te reubican cerca de la comisaría — sin pantalla de "game over", el juego sigue sin violencia gráfica.
- HUD: corazón rojo/naranja con el % de vida cuando baja de 100.

Probado a nivel de función en el navegador (con `buscado` real, sin saltarse el flujo de testigos): confirmados
los 3 caminos (te detienen / te zafas / te disparan) y el ciclo completo de llegar a 0 de vida y recuperarse.

**Pendiente para después** (no pedido explícitamente todavía, pero es la continuación natural): que un carabinero
de a pie que te pierde de vista pida refuerzos por radio y esto se note en el sistema de patrullas en auto (hoy
"se suben al auto y te siguen" ya pasa automáticamente apenas `buscado > 0` gracias al sistema de patrullas
existente, independiente de si fue un carabinero de a pie el que te vio — no hizo falta código nuevo para eso).

### Archivos tocados
- `game/gente.js`: todo el bloque nuevo (mimo, malabaristas, batucada, paro, incendio, el dispatcher).
- `game/vida.js`: 2 líneas (exclusión de `p.evento` del despacho por lejanía; delegación de los 3 estados nuevos a
  `GENTE.tickEvento`).
- `game/vista3d.js`: nueva función `updateFuegoExtra()` + `window.FUEGOS_EXTRA`, su llamada junto a `updateFuego()`,
  y se agregaron los 3 estados nuevos a la lista de poses "de pie quieto" del renderizado de peatones.

## 2026-12-15 (noche) · Fachadas María Auxiliadora: encontrada y arreglada la causa real de "no se ve"

El usuario reportó varias veces que el Santuario/Catedral se veía "igual" después de meterle las fotos reales.
Diagnóstico a fondo (con mucho ensayo y error en el navegador, puppeteando al jugador):

1. Primero se encontró y arregló un bug más chico: el código buscaba el POI `"Maria Auxiliadora"` (la estatua suelta
   de al lado, que no está dentro de ningún edificio) en vez de `"Catedral de Punta Arenas"` (el edificio real, índice
   59 en `blds`, es como el mapa le dice al Santuario). Eso ya estaba arreglado antes de esta sesión.
2. Con el nombre correcto, los 2 paneles con foto SÍ cargaban y se posicionaban bien sobre el polígono real (verificado
   con scene-graph, matrixWorld, muestreo de píxeles de la textura: todo perfecto). El problema real era otro:
   **los dos bordes más largos del polígono real (39 m y 33.5 m, elegidos por ser "el borde más largo" = la fachada
   principal) dan de lleno contra edificios vecinos pegados**, confirmado recorriendo los 6 bordes del polígono y
   probando `collideWorld` hacia afuera de cada uno: 5 de los 6 bordes están bloqueados incluso a 2 metros (sin
   espacio ni para una vereda), solo un borde chico (3.8 m) tiene vista despejada. O sea: la foto nunca se podía ver
   caminando, por más vueltas que uno le diera, porque literalmente no hay por dónde pararse a mirarla.
3. Esto probablemente es un problema de cómo se generaron/separaron los edificios vecinos en esa manzana específica del
   centro (quedaron pegados sin espacio), no un bug del sistema de fachadas en sí — queda para revisar en otra sesión
   si vale la pena (tocaría la generación de edificios/calles, no las fachadas).
4. **Arreglo aplicado ahora**: en vez de elegir el "frente" y el "lateral" por ser los bordes más largos, se eligen por
   `collideWorld` real (cuál de los 6 bordes tiene vista despejada hacia afuera), priorizando el más largo ENTRE los
   despejados; si no hay un segundo borde despejado y no paralelo, no se pone panel lateral (mejor nada que una foto
   tapada). Nueva función chica `edgeFrame(p, v)` junto a `marcoEdif` (igual que esa, pero por índice de borde en vez
   de por puntaje).
5. **Verificado de verdad**: con colisión real (no modo fantasma, no hackeos de cámara), caminando normal hasta el
   punto alcanzable, se ve clarísima la foto real de la torre/reloj/fachada blanca de la iglesia, con el relieve del
   normal map reaccionando a la luz. Sin errores de consola.
6. El panel quedó más chico de lo soñado (el único borde libre mide 3.8 m, se ve un "cartel" con la foto, no la
   fachada completa a escala) — es lo que hay mientras no se revise por qué ese bloque quedó tan apretado. Cuando
   llegue la respuesta de Gemini (`investigacion/09_maria_auxiliadora.md`) y se haga el modelado real con geometría
   propia (no un polígono genérico + 2 fotos), conviene retomar este hallazgo para no repetir el mismo error de
   elegir "el borde más largo" a ciegas.

## 2026-12-15 (noche) · Animaciones reales de Quaternius: caída, golpes recibidos, forcejeo y disparo de Carabineros

El usuario dijo que las animaciones seguían toscas (la caída en particular: el peatón/jugador se veía como un maniquí
rotado a la fuerza, sin reacción a golpes ni disparos). Antes de tocar nada se revisó qué animaciones reales ya
existen sin usar: `game/modelos/q/animaciones.glb` (Universal Animation Library de Quaternius, cargado por
`game/personajes.js`) trae 43 clips, de los cuales solo 9 estaban conectados (Idle/Walk/Jog/Sprint/Talk/Sit/Drive/
Punch_Jab/Punch_Cross). Quedaban sin usar, entre otros: `Death01`, `Hit_Chest`, `Hit_Head`, `Push_Loop`,
`Pistol_Aim_Neutral`, `Pistol_Shoot`, `Sitting_Enter/Exit`, `Roll`, `Crouch_*`.

**Se conectaron 4 de esos clips** (quedan los demás — Sitting_Enter/Exit para subir/bajar de auto, Roll, etc. — para
una próxima pasada si se pide):
- **`Death01`** reemplaza el hack de `mm.rotation.set(0,-fall,-Math.PI/2)` (rotar el grupo entero a la fuerza) cuando
  el personaje usa el rig de Quaternius (`userData.esQ`): ahora se reproduce la animación real de caída una vez
  (`clampWhenFinished`) y al pararse se vuelve a Idle con fade. El hack viejo de rotación se dejó solo como respaldo
  para el modelo procedural (`makeHuman`/LOD lejano), que no tiene animaciones. Aplica tanto al jugador (atropello)
  como a la gente (atropello, K.O. de pelea).
- **`Hit_Chest`/`Hit_Head`**: reacción corta ("flinch") cuando golpean a alguien sin tumbarlo — un peatón aturdido en
  pelea, el jugador recibiendo un golpe sin quedar en 0 de vida, o un balazo de Carabineros que no es grave. Antes no
  había NINGUNA animación en esos casos (el personaje seguía parado como si nada).
- **`Push_Loop`**: pose de forcejeo cuando un Carabinero de a pie te agarra (mecánica de arresto de la sesión
  anterior) — tanto el jugador como el carabinero quedan en esa pose mientras dura el agarre, en vez de quedarse en
  Idle como si no pasara nada.
- **`Pistol_Aim_Neutral`/`Pistol_Shoot`**: el carabinero que te tiene a tiro queda apuntando (loop) y dispara (clip
  de una sola pasada) cada vez que realmente gatilla, en vez de quedarse en su animación de caminar/esperar normal
  mientras suena el disparo.

### Cómo funciona (patrón reusado para los 4)
`game/personajes.js` (`crearPersona`) expone los hooks nuevos `userData.caido(on)`, `userData.herido()`,
`userData.disparo()`, y extendió `userData.estado(e)`/`LOOPS` con `"forcejeo"→push` y `"apunta"→aim`. `golpeando`
(el mismo timer que ya gateaba los golpes de puño) también gatea `herido`/`disparo` para no pisar animaciones. Un
flag `muriendo` evita que el loop normal de `ir(forzado||quiere)` le gane la pelea a `Death01` mientras está activo.

`game/vista3d.js` llama estos hooks desde los dos lugares que ya actualizaban al jugador y a `gente` cada frame.
Para golpes/disparos recibidos se usa un patrón de contador con flanco de subida (`p.heridoN`/`p.disparoN`, más
`window.jugadorHeridoN` para el jugador): quien causa el golpe incrementa el contador, vista3d.js detecta el cambio
y dispara la animación una vez — evita duplicar lógica de "¿ya la mostré?" en cada lugar que inflige daño.

`game/vida.js` (`updateCarabinerosPie`) ahora marca `p.forcejeo`/`p.apunta` en el carabinero correspondiente mientras
dura cada situación, e incrementa `p.disparoN` cada vez que de verdad gatilla (pegue o no el tiro — igual que ya
sonaba el disparo en ambos casos). `game/pelea.js` incrementa `p.heridoN`/`window.jugadorHeridoN` en los golpes que
no tumban a nadie.

### Verificado en navegador
Con el jugador de prueba: caída real (se ve tendido con los brazos extendidos, no rotado en bloque) y recuperación
limpia a Idle sin quedar congelado en la pose muerta; flinch del jugador (golpe/balazo) sin errores; forcejeo
disparado y visible al colocar un carabinero pegado al jugador con `FOOT.grab`; un carabinero real de `gente`
puesto cerca de cámara mostró el brazo extendido en pose de apuntar (`Pistol_Aim`) al marcarle `apunta`/`disparoN`.
Cero errores de consola en todas las pruebas.

### Archivos tocados
- `game/personajes.js`: hooks `caido`/`herido`/`disparo`, extensión de `LOOPS`/`estado`, guard `muriendo` en `tick`.
- `game/vista3d.js`: jugador y `gente` ahora llaman `caido()`/`herido()`/`disparo()`/`estado("forcejeo"|"apunta")`
  cuando el mesh es Quaternius; el hack de rotación manual quedó solo de respaldo para el modelo procedural.
- `game/vida.js`: `window.jugadorHeridoN`, `accionJugador()` ahora reporta `forcejeo`/`heridoN`, `heridoJugador()`
  incrementa el contador en los disparos no graves, `updateCarabinerosPie()` marca `forcejeo`/`apunta`/`disparoN`.
- `game/pelea.js`: `P.golpear` incrementa `p.heridoN` en el golpe que aturde sin tumbar; `herir()` incrementa
  `window.jugadorHeridoN` en los golpes que no te mandan al hospital.

## 2026-12-15 (noche) · Fachada María Auxiliadora: el "cuadrado liso" no era el borde chico, era la normal al revés

El usuario volvió a reportar que la veía "como un cuadrado" sin el shader de foto real, después del arreglo anterior
(el de `edgeFrame`/bordes despejados, entrada de arriba). Esa entrada se queda corta: diagnóstico más a fondo (con el
jugador de prueba movido por consola, inspeccionando el scene-graph de Three.js directo vía `window.VISTA3D._dbg()`)
encontró que **había un segundo bug, más grave, debajo del primero**:

1. `edgeFrame(p, v)` calcula `nx,nz` como la perpendicular "hacia la izquierda" de la dirección del borde — pero la
   condición que decide el sentido de esa dirección (para que el borde quede orientado igual que `marcoEdif`) termina
   dejando `nx,nz` apuntando hacia el **centroide del polígono** (o sea: hacia ADENTRO del edificio), no hacia la
   calle. Confirmado con `collideWorld` directo en consola: avanzando 1-6 m en `+n` desde cualquier borde, siempre
   choca (y más profundo mientras más lejos — señal de que se mete más y más adentro del edificio); en `-n`, nunca
   choca en ningún borde real.
2. Por eso `despejado()` (que uso 1-6 m en `+n` para decidir si un borde "se ve desde la calle") estaba mirando para
   el lado equivocado: los 4 bordes realmente abiertos (33.5 m, 39.1 m, 23.1 m, 19.3 m — calles reales, confirmado
   caminando) daban "bloqueado" porque el escaneo se metía al propio edificio, y el ÚNICO borde que por casualidad
   daba "libre" con la normal al revés era un recoveco de 3.8 m — ahí es donde terminaba el panel "frente" (foto de
   5×3.75 m, perdida en una esquina). Eso es lo que la entrada anterior describió como "no hay borde más grande
   disponible, es lo que hay" — en realidad SÍ había bordes grandes disponibles, el chequeo los descartaba por error.
3. Arreglado el signo (negar `nx,nz` al llamar `despejado()`), el borde elegido pasa a ser el de 39.1 m — el que de
   verdad da a la calle (confirmado con el prompt "E: Entrar" apareciendo justo ahí) — pero **la foto seguía sin
   verse**, ahora por un tercer bug de la misma familia: el panel usa `grupoLocal(F, base)`, que rota el grupo con
   `F.ry` (calculado con la misma `ux,uz` del punto 1); la cara `+Z` por defecto de un `PlaneGeometry` sin rotar, tras
   esa rotación, apunta otra vez hacia el centroide — y el offset `z=0.08` (para que el panel sobresalga un poco de
   la pared y no haga z-fighting) lo empujaba 8 cm hacia ADENTRO del muro en vez de hacia afuera. El panel existía,
   tenía la foto real cargada (confirmado por scene-graph: `hasMap:true`, tamaño y posición correctos), pero quedaba
   enterrado dentro del muro, mirando para el lado que no se ve — por fuera, la cámara solo veía la textura genérica
   de ventanas de la extrusión (`texFachada`), que está justo delante. Activar `material.side = DoubleSide` para
   descartar culling no cambió nada (confirmando que era un problema de profundidad/posición, no de cara trasera).
4. **Arreglo**: en `panel()` (dentro del bloque de María Auxiliadora en `vista3d.js`), `me.position.z = -0.08` (antes
   `+0.08`) y `me.rotation.y = Math.PI` en el propio mesh del panel (gira solo la foto, no el grupo completo, así no
   se desarma el mapeo de posición a lo largo del borde).
5. **Verificado de verdad**: caminando con colisión real hasta un punto alcanzable frente al borde largo, se ve
   clarísima la foto real de la torre, el reloj, el rosetón y la puerta de la catedral, con el relieve del normal map
   reaccionando a la luz del juego — ya no un "cuadrado" ni la textura genérica. Sin errores de consola. Ojo: para
   probar esto hubo que mover también `look.yaw` (no solo `player.a` ni `player.x/y`) — la cámara en 3ª persona a pie
   usa `look.yaw` (mouse-look), no el ángulo de movimiento del jugador; y el viento del juego (puede superar 70 km/h)
   mueve al jugador de verdad entre un `javascript_exec` y el siguiente, así que conviene tomar el screenshot lo más
   pegado posible al teleport/giro de cámara.
6. Pendiente real (no es bug, es la forma del edificio): el panel lateral (`Fl`) quedó en un borde de 23 m con la
   foto `maria_auxiliadora_lateral.jpg`, capado a 46% de altura (nave, sin torre) — no se verificó visualmente ese
   lado en esta pasada, solo por scene-graph (tamaño/posición correctos). Cuando llegue la ficha de Gemini
   (`investigacion/09_maria_auxiliadora.md`) y se modele el edificio de verdad (geometría propia, no polígono
   genérico + fotos), este hallazgo de `edgeFrame`/normal-al-revés no debería hacer falta — era un parche para
   mientras tanto.
7. Nota para el futuro: `edgeFrame()`/`marcoEdif()` no se tocaron (el fix quedó local, en el único lugar que los usa
   así). Si se reusa este patrón de "normal hacia afuera de un borde elegido" en otro hito, conviene probar el signo
   con `collideWorld` antes de confiar en `nx,nz` tal cual — no es un normal "hacia afuera" por default.

### Corrección de rumbo: el panel plano no alcanzaba, había que modelar un volumen de verdad

El arreglo de arriba (puntos 1-7) dejó la foto donde corresponde, pero el usuario vio el resultado y lo rechazó por
el enfoque, no por un bug: *"de verdad pego un cubo y le pego la imagen de la catedral? HORRIBLE muy mal hecho, la
idea es hacer una forma 3D de la catedral, cortar la imagen y pegarla parte por parte, si hay partes que no tienen
[foto] se aproximan con el mismo color"*. Con razón: lo de arriba era literalmente eso — un panel plano con la foto
completa clavado sobre un bloque liso con ventanas sintéticas. El bug de signo (puntos 1-4) sigue siendo válido y se
mantiene (es la base para que cualquier geometría nueva quede orientada bien), pero el resto se rehizo:

8. **Volumen nuevo** (reemplaza `extruirConFachada` + panel plano para este edificio): nave extruida desde el
   polígono real hasta `Hnave=13 m` + techo plano, y una **torre aparte** (`BoxGeometry` angosto de `Htorre=20 m` +
   chapitel piramidal de 4 caras `ConeGeometry` de `spireH=5 m`) **centrada en el borde del frente** — en la foto
   real la torre está al medio de la fachada, no en una esquina (se vio clarísimo recortando la foto con líneas guía
   cada 10% directo en el navegador: la torre va de x=37%-57%, no en un extremo). Primer intento la puso pegada a
   `Ff.a` (una punta del borde) y quedaba rara; se corrigió a `Ff.L/2` (el centro).
9. **Fotos cortadas en pedazos y repartidas por cara**, no una sola imagen estirada: `recorteTex(im, x0,x1,y0,y1)`
   recorta franjas de la foto real tanto a lo ancho como a lo alto (antes solo se cortaba a lo ancho, con el cielo y
   la vereda de la foto completa estirados en toda la altura del muro — por eso en las primeras pruebas de este
   mismo cambio se veía "mitad cielo, mitad vereda" en vez de la fachada). Con las líneas guía se midió a ojo: la
   torre (reloj + campanario, sin el chapitel) va de 8%-48% de alto y 37%-57% de ancho; la nave (fachada + rosetón +
   puerta, sin cielo ni vereda) va de 28%-82% de alto y 12%-92% de ancho. Cada recorte se aplica como textura propia
   a la cara 3D que corresponde: la cara `-Z` (afuera) de la torre, y el muro completo del borde `Ff` (nave). El
   lateral (`Fl`) sigue usando `FACHADAS.deFoto()` completo (con su normal map de relieve), sin cortar — es una sola
   foto ya recortada de antes.
10. **Caras sin foto con color liso de la MISMA foto, no textura sintética**: se eliminó `texFachada()`/`crema`
    (ventanas sintéticas) de este edificio por completo. `colorMuro(im)` muestrea un parche de 24×24 de una zona de
    muro liso real de la foto (junto a la puerta, sin vidrio del rosetón ni cielo ni vereda: x=15%-30%, y=52%-70%) y
    promedia su color; ESE color (no un valor inventado) se usa en un solo `MeshStandardMaterial` (`muroProm`) que
    comparten TODAS las paredes genéricas del polígono (las que no tienen vista despejada) y las 5 caras de la torre
    sin foto — al cargar la imagen se le cambia el color una vez y se actualiza solo en todos lados porque es el
    mismo objeto de material. El techo sigue con el tono rojizo-teja de siempre (`#7d4a3a`), igual que otros hitos.
11. **Verificado de verdad** (navegador, colisión real, sin hackear nada): desde varios puntos alrededor del
    edificio se ve una silueta reconocible — torre blanca angosta con campanario y chapitel oscuro a un lado, nave
    ancha con pediment, rosetón y puerta arqueada al centro, lateral con su propia foto al otro lado — ya no un cubo
    con una foto pegada ni franjas de cielo/vereda fuera de lugar. Sin errores de consola. Esta zona de la ciudad es
    de calles angostas con edificios pegados: varios puntos de prueba terminaron dentro de un zaguán o pegados a un
    vecino (cámara casi sin aire, imagen borrosa) antes de dar con un ángulo despejado — no es un bug, es lo apretado
    que quedó esa manzana (ver punto 3 de la entrada original).
12. Pendiente real: la cara lateral de la torre (la que no es `-Z`, o sea sus costados y el `+Z` interior) sigue con
    el color promedio liso, igual que antes — no tiene foto propia porque no se fotografió ese ángulo. El chapitel
    (cono) no lleva textura, solo el color rojizo del techo — una cruz o veleta encima quedaría mejor pero no se hizo
    (alcance mínimo pedido: "así de simple"). Las proporciones (13 m nave / 20 m torre / 5 m chapitel, ancho de torre
    ~22% del frente) son a ojo desde la foto, no una medida real; cuando llegue la ficha de Gemini
    (`investigacion/09_maria_auxiliadora.md`) conviene revisar si conviene ajustarlas.
13. Archivo tocado: solo `game/vista3d.js` (bloque de María Auxiliadora dentro de `emblematicos()`); no se tocó
    `fachadas.js` ni ningún otro hito — `recorteTex`/`colorMuro` quedaron locales a este bloque, no se generalizaron
    (si otro edificio necesita lo mismo, conviene sacarlos a una función compartida recién ahí, no antes).

### Revertido: el volumen con torre tampoco convenció — se volvió al panel plano (puntos 1-7)

El usuario vio el resultado de los puntos 8-13 (torre + nave + fotos recortadas por cara) y lo rechazó también:
"mejor devuelve el mapeo 3D de iglesia anterior, tu agente fue un fracaso y lo hizo muy mal". Se revirtió el bloque
de María Auxiliadora en `vista3d.js` a la versión de los puntos 1-7 (panel plano con la foto completa + cuerpo
genérico con `texFachada()`, elegido por vista despejada real) — **el único cambio de los puntos 8-13 que se
conservó** es el sentido del panel (`me.position.z = -0.08` y `me.rotation.y = Math.PI`, punto 4), porque sin eso
la foto queda mirando hacia adentro del muro. Verificado de nuevo en el navegador (teletransporte a los POI reales,
`pois.find(q=>q.n==="Catedral de Punta Arenas")`): se ve la foto real de la torre/reloj/fachada sobre el volumen
genérico, sin errores de consola — es la versión que el usuario había aceptado antes de pedir el volumen con torre.
No se reintente el enfoque de "torre + nave con fotos recortadas" sin que el usuario lo pida explícitamente de
nuevo: ya se probó dos veces y las dos veces se rechazó el resultado visual, aunque el código en sí no tenía bugs
la segunda vez. Si se retoma este edificio, mejor esperar la ficha real de Gemini
(`investigacion/09_maria_auxiliadora.md`) y modelarlo de una sola vez con medidas reales, no a ojo por iteración.

### Segundo revert: ni el panel plano — el usuario quería la iglesia genérica 3D de SIEMPRE, sin foto

El revert de arriba (al panel plano con foto completa) tampoco era lo que el usuario pedía: "no, no al panel plano,
que antes habías hecho una iglesia genérica 3D". Investigando el historial (`git log -S"Catedral de Punta Arenas"`)
se encontró algo importante: el bloque ORIGINAL del proyecto (desde el primer commit, `714a2b0`) nunca se borró —
sigue completo en `vista3d.js`, más abajo en `emblematicos()` (usa los helpers `baseDe`/`centro`/`matA`/`texArcos`,
definidos después del punto donde vivía el bloque con foto): nave extruida con fachada de arcos (`texArcos`, blanco
con pilastras crema) + una torre aparte (caja blanca + banda crema + campanario + cúpula cónica + cruz), **sin foto
real**, centrada en el borde más cercano a la plaza. Lo que pasó es que el bloque con foto (agregado después, en
`ca74dbf`) registraba el mismo índice de edificio PRIMERO en el `Map`, y el bloque original tiene una guarda
`!map.has(ca)` que lo hacía no ejecutarse nunca mientras el otro bloque siguiera ahí — quedó substituido mas no
borrado. Arreglo: se sacó por completo el bloque con foto (el de arriba, el que yo mismo había dejado al revertir)
en vez de reemplazarlo por un duplicado — así el bloque original, que ya estaba ahí dormido, vuelve a tomar el
control solo. Verificado en el navegador (teletransporte a `pois.find(q=>q.n==="Catedral de Punta Arenas")`, varias
posiciones probando con `collideWorld` en 16 direcciones para encontrar un ángulo despejado — esta manzana es
angosta, cuesta encontrar un punto con aire): se ve la torre blanca con el arco del campanario, la cúpula oscura y
la cruz, sobre el cuerpo con arcos — la iglesia genérica de toda la vida, sin ninguna foto. Sin errores de consola.
Lección para la próxima vez que se toque este edificio (o cualquier otro con un bloque "nuevo" reemplazando uno
viejo): BORRAR el bloque anterior en vez de dejarlo dormido detrás de un `!map.has()`, para no tener que acordarse
de que existe. `investigacion/09_maria_auxiliadora.md` sigue pendiente si en algún momento se quiere retomar la
idea de la foto real — pero por ahora el pedido explícito del usuario es dejarlo así, sin foto.

## 2026-12-15 (noche) · Módulo 3: Complejo Penitenciario de Punta Arenas (carcel.js), jugable de verdad

Se reemplazó el stub de `game/carcel.js` por el prototipo completo de cárcel (estilo Hard Time III) al que
`game/arrestoUI.js` (Módulo 2, de otra sesión de esta misma tarde) manda al jugador cuando el juez lo condena.

1. **Ubicación real**: "Av. Circunvalación / Gral. Ramón Cañas Montalva 2080" no existe como *building* en los
   datos OSM que trae `map.js` (se confirmó con un script Node aparte que carga `map.js` y busca el nombre) — solo
   existe la AVENIDA, como calle (`"Avenida Circunvalación General Ramón Cañas Montalva"`, 29 tramos). Se tomó un
   tramo real de esa avenida y se desplazó el recinto 75 m hacia el lado despejado (se midió la densidad de
   edificios OSM alrededor de varios tramos candidatos; el lado elegido tiene 0 edificios y 0 calles con auto en
   90 m a la redonda, a diferencia del lado opuesto que es residencial denso). Las coordenadas quedaron fijas en
   el código (no se recalculan buscando el nombre de la calle en tiempo real, para no depender de que `map.js`
   conserve exactamente ese tramo si se regenera el mapa). Cualquier building OSM que caiga dentro del polígono del
   recinto se borra (`b.p=[]; b.h=0`), igual que hace `bencineras.js` con sus estaciones.
2. **Arquitectura = otro lugar del mundo abierto**, no el patrón de `interiores.js`: el jugador se mueve con el
   WASD de siempre (`game.js` sigue corriendo el loop completo, `VIDA.update` nunca se pausa estando adentro) y
   choca con muros reales registrados vía `agregarSolido` (perímetro con el hueco del portón + 3 muros del
   pabellón de celdas + 3 del comedor, verificado con `collideWorld` en varios puntos). Lo visual (muros de
   hormigón, alambre de púas, 4 garitas, portón de 2 hojas que se abren en fuga/liberación, patio, pesas/barra de
   dominadas, pabellón de 6 celdas con litera+colchoneta+WC, comedor con mesas, caseta de visitas) se agrega una
   sola vez al cargar vía `window.EXTRAS3D` (el mismo gancho que usa `bencineras.js`), dentro de un `THREE.Group`
   rotado para alinearse con la avenida.
3. **Reos y gendarmes son peds normales de `gente`** (vida.js los anima/dibuja solos, sin tocar `vista3d.js`): se
   agregaron los arquetipos `reo` (CERO overoles naranjos — poleras a rayas blanco/negro/azul/rojo, buzos,
   polerones, gorro jockey, a veces pañuelo tapando la cara, 6 combinaciones al azar) y `gendarme` (uniforme
   gris-oliva, deliberadamente distinto del verde de Carabineros) en `game/gente.js` (`ARQ`, `NOMBRE`, `vestir()`),
   siguiendo el mismo patrón que ya usa `carabinero`. 10 reos + 4 gendarmes se crean una vez al cargar el módulo.
   **Gotcha encontrado investigando** (no estaba documentado antes): un ped sin `estado` reconocido por
   `updateGente()` de `vida.js` cae en el camino de "vereda real" (`anclarPeaton`/`quitarPeaton`), que puede
   teletransportar al ped a la vereda real más cercana de la ciudad o borrarlo del array `gente` para siempre —
   nada de esto es evidente mirando el código una sola vez. Se resolvió dejando a todos los míos siempre en
   `estado:"sentado"` (uno de los pocos estados que `vida.js` trata con un `continue` inofensivo antes de llegar
   a ese camino) y moviéndolos a mano (x/y/a/walk) en mi propio `update(dt)`, que se engancha a `window.VIDA.update`
   AL FINAL de la cadena (carcel.js se carga último) — y además, por si algo externo (`EVENTO()` de combate/choques
   cercanos, el propio `decidir()` de `pelea.js` al perder una pelea) le cambia el `estado` a otra cosa, una función
   `safe()` lo revierte a `"sentado"` ANTES de que le toque correr ese camino de vereda (whitelist: solo
   `"sentado"`/`"pelea"`/`"caido"` sobreviven sin tocar). También se les puso `ia:{}` (evita que el culling de
   `ia.js` por exceso de gente los borre) y `evento:true` (evita el culling por lejanía).
4. **Bug de integración real encontrado y arreglado** (no en `arrestoUI.js`, que no se tocó): `vida.js` ya tenía su
   propio listener global de `KeyE` (línea ~548) que abre el menú genérico "Saludar/Conversar/Molestar/Pegar/Robar"
   sobre cualquier `gente` a menos de 7.5 m — como se registra ANTES que el de `carcel.js` (se carga antes en
   `index.html`), siempre ganaba la carrera y dejaba sin efecto TODAS las interacciones de la cárcel (dormir, comer,
   entrenar, hablar) cada vez que había un reo/gendarme cerca, que es casi siempre en un patio con 14 personas. Se
   agregó `&& !(window.CARCEL && CARCEL.dentro)` a esa condición en `vida.js`, exactamente con el mismo patrón que
   ya usaba para excluir `CASINO.dentro`/`POLOLOS.trabajo`. Encontrado jugando de verdad en el navegador (el mensaje
   de diálogo nunca aparecía hasta aplicar este fix).
5. **Mecánicas completas**: HUD propio (`DÍA X DE Y`, reloj acelerado 1h=6s independiente del de `CLIMA`,
   PATIO LIBRE/ENCIERRO EN CELDA, barras vida/energía/respeto), interacciones con E (dormir en la litera → avanza a
   las 08:00 y resta 1 día, cumplida la condena libera solo; comer; entrenar → sube `window.FUERZA_EXTRA`
   permanentemente, leído por `pelea.js` en el cálculo de daño del golpe, `1` fuera de la cárcel; tomar una silla
   del patio → buff temporal de daño; hablar con un reo → frase canera al azar), IA de gendarmes (patrullan rutas
   fijas; si te pillan fuera de tu celda en toque de queda, peleando o con un arma de improviso, y tienen línea de
   vista, te agarran — ventana de 2.6 s para forcejear con F o te capturan: +1 día — si te alejas, te persiguen un
   rato en vez de dispararte, no hay armas de fuego), dos salidas reales (cumplir la condena, o fugarte noqueando a
   un gendarme — hp≤0 por el `PELEA.golpear` normal del juego — y tomando la llave que suelta, o forzando la puerta
   de visitas con E sostenido 3.5 s sin que te vea ningún gendarme — ambas abren el portón, te sacan a la avenida,
   y si es fuga: `buscado=4`, `registrarDelito("FUGA DE RECINTO PENITENCIARIO","alto")`). `F10` teletransporta al
   patio (si no estás preso, te mete con 1 día de condena para poder probar el flujo completo rápido; si ya estás
   adentro, solo reposiciona).
6. **Verificado jugando en el navegador de verdad** (pestañas `?prueba=650`/`651` nuevas, cerradas al terminar):
   cero errores de consola en una corrida limpia; `F10` funciona y muestra el HUD con el patio, los muros, una
   garita y el hueco del portón con la avenida real (incluso el cartel de calle del juego dice "AVENIDA
   CIRCUNVALACIÓN GENERAL RAMÓN CAÑAS MONTALVA" al pararse ahí, confirmando la ubicación); se ve población con ropa
   de reo (rayas blanco/negro) y de gendarme caminando/paradas en el patio; `collideWorld` bloquea los 4 muros y el
   costado del portón pero deja pasar el hueco central (probado en 6 puntos distintos); hablar con un reo (E cerca)
   muestra el diálogo; dormir en la litera resta el día y, al llegar a 0, dispara "CONDENA CUMPLIDA — EN LIBERTAD"
   y saca al jugador afuera del portón; entrenar en las pesas sube `FUERZA_EXTRA` (confirmado leyendo la variable);
   noquear a un gendarme (`PELEA.golpear` repetido) deja la llave en el suelo, tomarla y usarla en el portón dispara
   "¡FUGA!", sube el nivel de búsqueda (el sistema de testigos/Carabineros de la ciudad reaccionó solo, sin tocar
   nada de `vida.js` más que el fix del punto 4) y agrega el delito al prontuario; el forcejeo (agarre de gendarme
   por pelear cerca) se probó end-to-end incluyendo la ruta de captura por tiempo agotado.
   **Gotcha de esta sesión de pruebas, no del juego**: en una prueba anterior usé `Math.random = () => X` y después
   un `delete Math.random` para "restaurarlo", lo que en realidad lo dejó `undefined` y tiró ~600 excepciones en
   consola — no es un bug de `carcel.js`, fue un error mío de la propia prueba en una pestaña descartable; se
   confirmó cerrando esa pestaña y repitiendo todo en una pestaña nueva y limpia (cero errores).
7. **Lo que quedó simplificado a propósito** (prototipo, no producción): la IA de gendarmes es muy simple (rutas
   fijas punto a punto, sin A*, igual que pidió el encargo); un ped mío que pierde una pelea y "debería arrancar"
   en vez de eso se queda parado donde estaba (se bloqueó la fuga real por la razón del punto 3 — visualmente se
   nota como que "se calma" de golpe en vez de huir, no hay forma simple de arreglar eso sin exponerlos al mismo
   riesgo de vereda real); la llave del gendarme caído es solo un marcador de interacción (aviso flotante + recoger
   con E), no un objeto 3D brillante en el suelo (la nota del encargo decía "opcionalmente"); el aviso flotante
   "E interactuar" es uno propio (mismo patrón de proyección `VISTA3D.proyectar` que usa `vida.js`, no el mismo
   `<div>` compartido, para no interferir con su sistema de menú); el piso del patio quedó con un hormigón bastante
   plano/claro (sin el nivel de detalle de textura que tienen los hitos reales del centro); el suelo de la cárcel
   no tiene colisión interior detallada dentro de cada celda (las 6 celdas comparten el volumen abierto del
   pabellón); RESPETO solo sube al noquear reos/gendarmes y al dormir, no tiene más usos todavía (el encargo no
   pedía una mecánica específica para gastarlo). Archivos tocados: `game/carcel.js` (reescrito completo),
   `game/gente.js` (arquetipos `reo`/`gendarme`), `game/pelea.js` (una línea: `FUERZA_EXTRA` en el daño base),
   `game/vida.js` (una línea: excluir `CARCEL.dentro` del listener de `KeyE` genérico) — `game/index.html` y
   `game/arrestoUI.js` no se tocaron (el `<script>` de `carcel.js` ya estaba agregado por el encargo).

## Vida nocturna (2026-12-17)
1. Cinco locales entrables de 22:00 a 05:00 (Dejavu, LUX, Club K, Muchacha, Broadway): fachada con neón, fila, guardia,
   entrada pagada, barra, pista, DJ o banda y música procedural propia por local. Ubicaciones en `investigacion/11_vida_nocturna.md`.
2. Los tragos curan: medidor, visión doble, paso chueco, auto que se va solo, alcotest en los controles; a 100 se apaga la
   tele y despiertas en la Plaza a las 08:30 con caña. Agua y comida bajan el nivel.
3. Se puede pegar adentro de cualquier interior. En un local el guardia persigue, agarra (F para soltarse), bota a la calle y veta 3 h.
4. Arreglos de paso: puerta de iglesias en `interiores.js`; `ia.js` se caía con `ia:{}`; el HUD quedaba congelado adentro.
5. Personas (`personajes.js`): cuerpo liviano a más de 14 m, sin sombra a más de 26 m, no se dibujan fuera de cámara.
6. Pendiente: confirmar LUX y Broadway en Street View; karaoke; subir al altillo de Club K (hoy es solo visual).

## Identidad artística "Grabado del viento" (2026-12-17)
1. `grabado.js`: dibujante por código (paleta, achurado, 12 motivos, láminas de barrio, portada animada). Sin imágenes ajenas.
2. `arte.js`: 12 murales con relato y pago ($8.000 cada uno, $250.000 el último), lámina al entrar a un barrio, brújula del viento
   en el minimapa, modo foto (I), música de ambiente generada, hojas y ráfagas dibujadas.
3. Cielo (`buildCielo`): estrellas reales (Cruz del Sur, punteros, Canopus, Orión) que giran con la hora, Vía Láctea, aurora
   (20 % de las noches despejadas, 00 a 04 h), nubes lenticulares, atardecer rosado y violeta. Color por hora en `uLuz`/`uSom`.
4. HUD y portada con letra Bahnschrift (`--letra`) y paleta propia.
5. Medido a 1920x945 en la Plaza y Club K: 55 a 60 fps sin oclusión ambiental, 32 a 33 en ALTOS (el GTAO ya era así de caro).
6. Pendiente: pasar a la letra y paleta nuevas los menús viejos (celular, tiendas, mapa grande); probar todo con mando.

## 2026-12-18 · Protagonista, extranjeros, autos argentinos y mapa nuevo
1. `game/yonleixton.js`: `PROTA` (deudas `deudaCol`/`deudaPA`, `pasaje`, `pasaporte`, `fin`; guardado en `LS+"yonle_*"`), presentación
   (`PROTA.intro()`), WhatsApp (`PROTA.whatsapp(quien)`), app "Mis Deudas" (`CELULAR.APPS` acepta apps con `pintar`/`tecla`), final.
2. Extranjeros: arquetipos `venezolano`, `colombiano`, `argentino` en `GENTE.ARQ`; bancos `amb_/rajao_/leve_/contra_/huye_/manejo_<arq>`
   en `TRANSITO.DIALOGOS`; respuestas del menú vía `window.FRASE_PEATON(p, "saludo"|"molesto"|"robado")`. IA: campo `origen`.
3. Autos argentinos: `c.argentino`, patente negra (`plateTex(txt, "ar")`, no van instanciados), mal manejo en el envoltorio de `updateNPC`.
   Para probar: `ARGENTINOS.forzar()`.
4. Mapa (`mapa.js`): base propia `construirBase()` (reemplaza a `buildMapaBase`), etiquetas con cajas (`libre()`), barrios por
   importancia (`rangos()`), z-index 30 y el 3D en pausa mientras está abierto.
5. Pendiente: ver con el usuario si quiere misiones con Don Ñato o Don Efraín (cobradores que te persiguen) y ajustar montos.

## 2026-12-18 · Música flaite "bajo reventando"
- `game/flaitemusica.js` (`MUSICA_FLAITE`): 2 voces Web Audio (lowshelf + pasa-bajos + paneo + volumen) para los 2 autos flaites más
  cercanos que tengan la música prendida (`c._mus`, cambia en ratos al azar). Emisora `🔊 Bajo Reventando` agregada a `RADIO.EMISORAS`
  con `disponible()` (radio.js salta las emisoras no disponibles). Desbloqueo guardado en `LS+"radioFlaite"`.
- Los temas reales apagan el dembow sintético de los autos del tráfico (`tuning.js`), que sigue si faltan los mp3.
- Cada auto y la radio arrancan el tema en un minuto al azar (entre el 10 % y el 90 %): `tools/servidor_juego.py` ahora responde pedidos por pedazos (Range), sin eso el navegador no puede adelantar.
