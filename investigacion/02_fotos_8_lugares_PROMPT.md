# Ficha 02 · Análisis riguroso de 38 fotos (8 lugares) + prompt para Claude Code
Fuente: Google AI Studio, Gemini 4 Hydrogen, 09-12-2026, 23:33. Fotos de `Downloads\imagenes referencia` (subcarpetas
errazuriz, unimarc lautaro navarro, aduana, pdi, cruz verde, zona franca, mall espacio urbano, dreams).
Las medidas se estimaron desde las fotos tomando como referencia pisos de ~3 m, puertas de 2,1 m, autos de 4,5 m y
personas de 1,7 m. La respuesta completa, con el análisis foto por foto y las 8 fichas JSON, está en el chat de AI Studio
(ver para_ai_studio/LEEME.md).

## Prioridades y qué cambiar (resumen de su contraste con el código)

### P1 · Hotel y Casino Dreams (dreams.js, casino3d.js, interiores)
- Marca: cambiar "DREAMS" por la parodia **"SUEÑOS"** / "HOTEL SUEÑOS DEL ESTRECHO". La regla del proyecto lo pide; el usuario
  tiene que confirmarlo.
- Techo del templo: pasar de #a7ae9e a pizarra **#3b4048**.
- Marquesina del hotel: va al frente izquierdo del podio, bajo la torre. Es una celosía blanca abierta (#eceae4) de doble viga
  sobre columnas finas.
- Torre: ~12 pisos (~42-45 m). La aleta blanca va en el sector frontal-izquierdo y hay una muesca o terraza remetida en el
  extremo superior derecho (2 últimos pisos), con antepecho de vidrio azul. Vidrio de la torre #2b5e99, del podio #184273.
- Casino: alfombra #4a1812 con medallones dorados #c99038; 6 columnas café #2b1e1a (r 0,85 m, h 6 m) con ranuras LED ámbar
  #ffaa2a; friso calado retroiluminado #d84a18; zona VIP con cielo morado #8f2bff y letrero curvo "PLATINO".
- Hotel por dentro:
  - Habitaciones: muros beige, madera #3b281e, pieceras #6e543e, tabique de vidrio al baño y ventanal al Estrecho.
  - Gimnasio: piso #d4d6d4, trotadoras mirando al mar.
  - Piscina temperada: curva, en recinto semicircular vidriado con estructura blanca, deck #3a3c40 y jacuzzi.

### P2 · Calle Errázuriz de noche
- Calzada de hormigón #8a8c90 y franja angosta de pasto entre la vereda y la solera.
- Local nocturno esquinero, arquetipo "Varón Rojo" → parodia **"BARÓN ROJO CLUB"**:
  - Volumen: 1 piso (~4 m), estuco azul cobalto #16449c, cornisa #24272b, puerta negra en la esquina y 3 vanos con cortinas
    #4a3b30.
  - De noche: tira LED azul #1b6eff bajo el alero, letrero rojo-ámbar y local vecino con luz magenta #e61a6b.
  - Ojo: según el propio Gemini, el Varón Rojo real está al poniente de Bories/Nogueira y solo sirve como arquetipo.
- Props: jabas amarillas de cerveza en la vereda (0,4×0,3×0,3 m, #e8c21a), cables aéreos densos, señales azules
  "E CONCESIONADO" y semáforos negros con contador.
- Fachadas: Club Croata (812, crema #e2d9c5, balcones, "8Treinta"), "PUB EL GALEÓN" (859, #252629), "IKONIK PUB" (856),
  Stubenrauch (799, ladrillo #b85a48 y mansarda) y las casonas de la cuadra 900 con ventanales ámbar #ffb86c.
  Otros colores del eje: ladrillo #8f4638, ocre #d9a438, crema #e4dccb, zinc verde #4f7a58. Faroles cálidos #ffbe55.

### P3 · Cuartel PDI, Errázuriz 977 (-53.16549, -70.90643)
- Prisma de ~24×24 m con esquina ochavada; 4 pisos, 13,5 m.
- Fachada: marcos de estuco beige rosáceo #ccb8ab y nichos rehundidos con enchape café #7a4939 y pares de ventanas
  cuadradas; ojos de buey en los costados.
- 4º piso: zinc vertical azul rey #1f5aa6.
- Acceso: pórtico beige saliente con escudo y letras rojas "PDI" (es institución pública, va con su nombre real).
- Atrio de hormigón elevado +0,5 m, con muretes blancos, peldaños, rampa y 3 mástiles (PDI, Chile, Magallanes). Delante,
  1 o 2 SUV PDI.

### P4 · Mall Espacio Urbano Pionero → parodia "ESPACIO AUSTRAL PIONERO" ("RIPIO" por Ripley, "LIDERAZGO" por Lider)
- Planta en L/U de ~180×95 m y 12-15 m de alto.
- Alas: terracota #9e6c4e sobre zócalo negro #1b1d20, con rampa vehicular.
- Centro: panel gris #b6bcc2 y muro cortina de 3 niveles #1e2a36, con 3 mástiles delante.
- Torreón de malla metálica negra perforada #1e2024 con letrero naranja #f28c1e.
- Gran techo plano volado que sube hacia Av. Frei, con borde #33363b, sobre pilares altos y delgados #3d4045 (12-13 m).
  De noche, una grilla de downlights cálidos #ffd9a0 bajo el alero (MATS_LAMP).
- Reja galvanizada de 1,1 m en la vereda de Av. Frei.
- Interior: tipo "mall" con atrio ovalado de 2 pisos, lucarna con costillas negras, friso con siluetas de pingüinos y
  selk'nam, barandas de vidrio con pasamano de madera, piso crema/terracota y escalera mecánica central.

### P5 · Farmacia de la Plaza → parodia "CRUZ AUSTRAL 24h", y su vecino → "EL ARTE DEL ABRIGO"
- Farmacia: esquina con ochavo, 2 pisos (~18×14 m, 7,8 m más una cubierta inclinada de ~2,2 m).
  - Muros gris carbón #2c302e, cornisa blanca #f2f2ef, zinc negro #1f2224 (con nieve) y 4 ventanas blancas por fachada.
  - Faja verde #007a3d, recuadros rojos "ABIERTO 24 HORAS", puerta de 4 hojas en el ochavo y jardinera negra.
- Vecino: piedra beige #cfc5b2, 3 arcos con balcón de fierro y vitrina de madera #3a261c.
- En la esquina, semáforo con contador peatonal y cámara.

### P6 · Zona Franca: Módulo Central y 4 tiendas ancla
- Parodias: ZONASUR / MÓDULO CENTRAL, Pérez & Pérez (Sánchez & Sánchez), GIGASTORE (Megastore), NEWPORT (Newark) y ROVAL (Rofil).
- **Módulo Central**, exterior:
  - Faja de listones de madera #7e583b y torreón acanalado #5f6f82 con logo "ZS".
  - Pórtico blanco #ecebe6 sobre 4 columnas grises con el texto "MODULO CENTRAL".
  - Bolardos hemisféricos blancos y soleras amarillas.
  - Ala de enchape ladrillo café #8c6248 y pabellón vidriado con diagonales blancas.
- **Módulo Central**, interior: patio de comidas de doble altura (~7,5 m) con sillas rojas #c82828, viga burdeo, barandas de
  vidrio y cielo con banda amarilla curva.
- **Pérez & Pérez**: caja de zinc plata #b8bec4 con filete rojo #b8242a, pórtico rojo/gris de ~8,5 m, letrero de doble óvalo
  y ala de ladrillo beige #b8aa96 con banda de vidrio espejo #4f83b0.
- **GIGASTORE**: gris oscuro #2f3236 con visera curva roja y negra y doble altura vidriada.
- **NEWPORT**: nave blanca #f0f2f4 con molduras azul rey #1355a6 y frontón triangular sobre 2 columnas plateadas (~7,5 m).
- **ROVAL**: blanca, 2 pisos (~9,5 m), cinta de ventanas sobre franja roja #d81e1a y marquesina azul acanalada #1b62a8.

### P7 · Unimarc de Lautaro Navarro → parodia "UNISUR"
- Exterior:
  - Caja de 2 pisos (~50×35 m, 7,5 m) en hormigón gris carbón #3c3f42, con ventanas corridas en el 2º piso.
  - Acceso esquinero rojo #e01f1f y torre ciega (~8,5 m) con 2 cubos rojos iluminados.
  - Playa de estacionamiento con cebra y borde rojo en la vereda.
- Interior (GEN.tienda): cielo industrial #24272c con hileras de tubos LED, porcelanato brillante #d8d2c5 (roughness 0,2),
  islas bajas de congeladores blancos con cenefa fucsia y murales "CONGELADOS" / "ABARROTES".

### P8 · Aduana (confianza media: primero hay que ubicar la huella en map.js)
- Volumen: 3 niveles (~9 m) con la esquina izquierda curva y un ala trasera de ~6 m.
- Fachada: estuco crema #e8dfb5 con 3 bandas mostaza #b8883a y pares de ventanas verticales de vidrio oscuro #22303c.
- Acceso: alero negro #1e2022 sobre una doble puerta.
- Delante: mástil blanco sobre base piramidal y tótem tricolor.

## Reglas que repite para Claude Code
Nombres reales para calles y edificios públicos (PDI, Aduana, Club Croata) y parodia para toda marca privada. Usar
MATS_LAMP para las luces nocturnas, MATS_NIEVE para los techos, agregarSolido para las colisiones, merge/InstancedMesh
para los draw calls y revisar la sintaxis después de cada edición.
