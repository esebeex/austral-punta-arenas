# Pizarra de Austral

Todo lo que se ha hecho y lo que falta del juego, sin importar quién lo haga: cualquier tarea la puede tomar cualquiera.
Se actualiza cada vez que se termina, se aprueba o se pide algo nuevo. El detalle de cada cambio está en `BITACORA.md`.

**Estados:** ✅ hecho · 🟡 hecho, falta que lo prueben o aprueben · ⬜ por hacer · 💡 idea para más adelante (no hacer aún)

**Tokens:** lo que gasta Claude en leer el código, escribir y probar (k = mil). **Tiempo:** lo que trabaja Claude, sin contar
lo que se demoran en probar. Son estimaciones: si aparece un error difícil, puede costar más.

| Tamaño | Tokens aprox | Tiempo aprox |
|---|---|---|
| Chico | 10k a 80k | 5 a 20 min |
| Mediano | 100k a 250k | 30 min a 1 h |
| Grande | 300k a 600k | 1,5 a 3 h |
| Muy grande | 600k o más | varias sesiones |

**Regla:** cuando una tarea pasa a ✅, se mueve a "Ya hecho" con su enlace al cambio en GitHub y el lugar de
`BITACORA.md` o `PLAN.md` donde quedó cómo se hizo y cómo se probó. Si no está documentada, no se marca como hecha.

**Próximos sugeridos:** 2.2 → 2.3 → 2.5

---

## ✅ Ya hecho

Cada fila enlaza el cambio en GitHub (qué archivos se tocaron y cuándo) y dónde está escrito cómo se hizo y cómo se probó.

| # | Qué | Fecha | Cambio en GitHub | Cómo se hizo y probó |
|---|---|---|---|---|
| H.1 | Mapa real de Punta Arenas en 3D: calles, edificios, relieve, mar, clima y hora | 09 dic | [`714a2b0`](https://github.com/rorritsss/austral-punta-arenas/commit/714a2b0) | PLAN: "Plan del mundo 3D" (puntos 1 a 4) |
| H.2 | Interiores, tráfico, taller de tuning, mando PS4/DualSense, tele | 10 dic | [`73a19cc`](https://github.com/rorritsss/austral-punta-arenas/commit/73a19cc) | PLAN: "Fusión con la versión del computador del hermano" |
| H.3 | Camiones de bomberos, basurero y aljibe (modelados con Sculta) | 10 dic | [`92382a1`](https://github.com/rorritsss/austral-punta-arenas/commit/92382a1) [`2fa2667`](https://github.com/rorritsss/austral-punta-arenas/commit/2fa2667) | PLAN: "Camiones de servicio (Sculta)" |
| H.4 | Autos nuevos: carrocería, abolladuras, física de neumáticos | 10 dic | [`baebdec`](https://github.com/rorritsss/austral-punta-arenas/commit/baebdec) | PLAN: "Autos realistas, física, estacionados…" |
| H.5 | Autos estacionados, robo con puerta, alarma, encargo por robo, controles | 10 dic | [`5cea9da`](https://github.com/rorritsss/austral-punta-arenas/commit/5cea9da) [`c9735d8`](https://github.com/rorritsss/austral-punta-arenas/commit/c9735d8) | PLAN: "Manejo más liviano, estacionados y taco" |
| H.6 | Pantalla de carga estilo GTA y arranque en tercera persona | 15 dic | [`18ee1cf`](https://github.com/rorritsss/austral-punta-arenas/commit/18ee1cf) | CLAUDE.md: "Autos (desde 2026-12-10)" |
| H.7 | Rendimiento: oclusión ambiental solo en ALTOS (MEDIOS de ~27 a ~48 fps) | 15 dic | [`9e273aa`](https://github.com/rorritsss/austral-punta-arenas/commit/9e273aa) | PLAN: "Auditoría + roadmap grande" |
| H.8 | Colectivos reales (9 líneas, patente amarilla, tarifa) | 15 dic | [`0f6d094`](https://github.com/rorritsss/austral-punta-arenas/commit/0f6d094) | PLAN: "Colectivos reales" |
| H.9 | NPC con memoria (recuerdan choques, golpes, robos y atropellos) | 15 dic | [`a1fda3d`](https://github.com/rorritsss/austral-punta-arenas/commit/a1fda3d) | PLAN: "FASE 2: Eventos y Personajes Locales" |
| H.10 | Fachadas desde fotos reales (relieve, brillo, ventanas de noche) | 15 dic | [`02dd967`](https://github.com/rorritsss/austral-punta-arenas/commit/02dd967) | PLAN: "Fase 1 del sistema de fachadas" |
| H.11 | Mimo, malabaristas, paro con batucada, incendios | 15 dic | [`a67acee`](https://github.com/rorritsss/austral-punta-arenas/commit/a67acee) | PLAN: "FASE 2: Eventos y Personajes Locales" |
| H.12 | Atropellos realistas según la velocidad | 15 dic | [`16ed8e2`](https://github.com/rorritsss/austral-punta-arenas/commit/16ed8e2) | PLAN: "Atropellos realistas + Carabineros de a pie" |
| H.13 | Carabineros de a pie: agarre, forcejeo, disparo | 15 dic | [`75149b8`](https://github.com/rorritsss/austral-punta-arenas/commit/75149b8) [`5061e57`](https://github.com/rorritsss/austral-punta-arenas/commit/5061e57) | PLAN: "Atropellos realistas + Carabineros de a pie" |
| H.14 | Sangre visible y vida del jugador unificada | 15 dic | [`94a2a1f`](https://github.com/rorritsss/austral-punta-arenas/commit/94a2a1f) | CLAUDE.md: "Sistemas de combate/policía nuevos" |
| H.15 | Arresto con esposas, prontuario y juez satírico | 15 dic | [`04713e1`](https://github.com/rorritsss/austral-punta-arenas/commit/04713e1) [`e35c74c`](https://github.com/rorritsss/austral-punta-arenas/commit/e35c74c) | CLAUDE.md: "Módulo de arresto" |
| H.16 | Sonidos reales de Carabineros | 15 dic | [`ca9fb3d`](https://github.com/rorritsss/austral-punta-arenas/commit/ca9fb3d) | CLAUDE.md: "Sistemas de combate/policía nuevos" |
| H.17 | Animaciones reales: caída, golpes, forcejeo, disparo | 15 dic | [`64d8307`](https://github.com/rorritsss/austral-punta-arenas/commit/64d8307) | PLAN: "Animaciones reales de Quaternius" |
| H.18 | Catedral / María Auxiliadora: vuelve a la iglesia 3D original (no tocar) | 16 dic | [`04f2810`](https://github.com/rorritsss/austral-punta-arenas/commit/04f2810) | CLAUDE.md: "María Auxiliadora" |
| H.19 | Cárcel jugable (Módulo 3) y sus arreglos | 16 y 17 dic | [`7948a60`](https://github.com/rorritsss/austral-punta-arenas/commit/7948a60) [`e45323f`](https://github.com/rorritsss/austral-punta-arenas/commit/e45323f) | PLAN: "Módulo 3: Complejo Penitenciario" |
| H.20 | Vida nocturna: 5 locales, curado, peleas y guardias | 17 dic | [`808a856`](https://github.com/rorritsss/austral-punta-arenas/commit/808a856) | BITACORA: 17 dic 18:21 · PLAN: "Vida nocturna" |
| H.21 | Identidad artística: murales, cielo austral, modo foto, música | 17 dic | [`d7eab9e`](https://github.com/rorritsss/austral-punta-arenas/commit/d7eab9e) | BITACORA: 17 dic 18:33 · PLAN: "Identidad artística" |
| H.22 | Bitácora, pizarra, .md ordenados y registro completo (fichas, conexiones, chequeo) | 17 y 18 dic | [`796d938`](https://github.com/rorritsss/austral-punta-arenas/commit/796d938) [`80df39c`](https://github.com/rorritsss/austral-punta-arenas/commit/80df39c) [`1e34036`](https://github.com/rorritsss/austral-punta-arenas/commit/1e34036) [`ffabdf9`](https://github.com/rorritsss/austral-punta-arenas/commit/ffabdf9) | [📋 ficha](registro/2026-12-18_sistema-de-registro.md) |
| H.23 | Yonleixton, extranjeros con diálogos, autos argentinos | 18 dic | [`2e78ecb`](https://github.com/rorritsss/austral-punta-arenas/commit/2e78ecb) | BITACORA: 18 dic 02:48 · PLAN: "Protagonista, extranjeros…" |
| H.24 | Mapa grande rediseñado (65 fps) | 18 dic | [`4db4ae6`](https://github.com/rorritsss/austral-punta-arenas/commit/4db4ae6) | BITACORA: 18 dic 02:54 |
| H.25 | Música flaite por distancia, emisora y minuto al azar | 18 dic | [`09b20af`](https://github.com/rorritsss/austral-punta-arenas/commit/09b20af) [`3f2b40a`](https://github.com/rorritsss/austral-punta-arenas/commit/3f2b40a) | BITACORA: 18 dic 03:05 y 03:13 · PLAN: "Música flaite" |
| H.26 | Radio APAGADA que apaga de verdad | 18 dic | [`d6151a4`](https://github.com/rorritsss/austral-punta-arenas/commit/d6151a4) | BITACORA: 18 dic 03:18 |
| H.27 | Zonas Norte / Centro / Sur y modo desarrollador con X | 18 dic | [`b6f29b6`](https://github.com/rorritsss/austral-punta-arenas/commit/b6f29b6) | BITACORA: 18 dic (zonas) · CLAUDE.md: "Zonas" |
| H.28 | Caminos de peatones visibles con X: veredas, cruces y lo que está mal (falta que Seba lo mire) | 18 dic | [`5273587`](https://github.com/rorritsss/austral-punta-arenas/commit/5273587) | [📋 ficha](registro/2026-12-18_caminos-peatones.md) |
| H.29 | Peatones: esperan el semáforo y cruzan con su verde, solo cruces derechos, fuera de los edificios; los asustados huyen en rojo hasta perderse | 18 dic | [`235677c`](https://github.com/rorritsss/austral-punta-arenas/commit/235677c) | [📋 ficha](registro/2026-12-18_semaforos-asustados-dron.md) |
| H.30 | Dron / modo espectador en el modo X (J): vuela libre para revisar y arreglar | 18 dic | [`235677c`](https://github.com/rorritsss/austral-punta-arenas/commit/235677c) | [📋 ficha](registro/2026-12-18_semaforos-asustados-dron.md) |
| H.31 | Más peatones: 90 en vez de 45, sin perder fps (no se animan los que están fuera de pantalla) | 18 dic | [`d4a64de`](https://github.com/rorritsss/austral-punta-arenas/commit/d4a64de) | [📋 ficha](registro/2026-12-18_mas-peatones.md) |

---|---|
| Mundo | Mapa real de Punta Arenas en 3D: calles, 57 mil edificios, relieve, mar, árboles con viento, clima y hora, cielo austral con aurora |
| Zonas | Norte / Centro / Sur, cartel al entrar, capa en el mapa, imagen para revisar y modo desarrollador con X |
| Tránsito | Tráfico con semáforos, colectivos reales (9 líneas), micros, camiones (bomberos, basurero, aljibe), autos estacionados, taco |
| Autos | Medidas reales, abolladuras, física por superficie, derrapes y carreras, tuning en talleres y gomerías, robo con puerta y puente |
| Gente | Arquetipos por barrio y hora, NPC con memoria y conversación con IA, mimo, malabaristas, paros, incendios |
| Calle | Extranjeros con diálogos, autos argentinos de patente negra, música flaite por distancia y en minuto al azar |
| Policía | Testigos y denuncias, Carabineros en auto y a pie con audio real, arresto con prontuario y juez satírico, cárcel jugable |
| Combate | Peleas, armas (palo, pala, martillo, cuchillo), atropellos realistas, sangre, animaciones de golpe y caída |
| Historia | Yonleixton Maikeljakson: deudas, WhatsApp, app Mis Deudas, pasaporte, final |
| Noche | 5 locales (Dejavu, LUX, Club K, Muchacha, Broadway), tragos, curado, peleas y guardias |
| Lugares | Casino Dreams, supermercados, kioscos, bencineras, interiores de casas, fachadas desde fotos reales, hitos de la Costanera, mirador Cerro de la Cruz |
| Arte | Portada, letra y paleta propias, 12 murales, modo foto, música de ambiente |
| Interfaz | Mapa grande rediseñado (65 fps), GPS, celular (Ruta Austral, Muro Austral, Mis Deudas), radio con emisoras reales, tele, mando PS4/DualSense, modo editor (O) |
| Orden | Proyecto en `proyectos`, bitácora, pizarra, `.md` ordenados, los dos con permiso en el GitHub |

---

## ⬜ Lo que falta

### 1. Zonas y mapa
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 1.6 | Barrios dentro de cada zona | Revisar los 188 nombres y agregar los que falten o se conozcan distinto (por ejemplo La Chilota, que no aparece en el mapa, y "El Pingüino" → "La Pingüino", como se dice allá) | 80k | 30 min |
| 1.7 | Ruta del GPS dibujada sobre la calle en 3D | Hoy solo se ve en el mapa y el minimapa | 150k | 45 min |

### 2. Zona Centro
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 2.2 | Peatones solo por vereda | Que no pisen la calzada en rotondas, bandejones ni esquinas. Meta: 0 en la calle. Ya no cruzan en diagonal ni entran a edificios; queda ~1 % en rojo con X donde el edificio está pegado a la calle (José Nogueira frente a la Plaza). Medir con `CAMINOS_DEV.resumen()` | 200k | 1 h |
| 2.3 | Senderos de la Plaza y Paseo Colón | Usar los 23 senderos que ya tiene el mapa | 120k | 40 min |
| 2.5 | Plaza viva | | 300k | 1,5 h |
| 2.5.1 | ↳ Puntos de escena | Bancas, gente conversando de a 2 o 3, vendedores, alguien con el celular | | |
| 2.5.2 | ↳ Gente esperando en paraderos | | | |
| 2.5.3 | ↳ Hojas y papeles con el viento | | | |
| 2.6 | Plaza más fiel a la real | Pavimento beige alrededor, bolardos negros, rejas bajas | 120k | 40 min |
| 2.7 | Gente propia del Centro | Oficinistas, turistas, estudiantes, carabineros a pie; de noche, vida nocturna | 150k | 45 min |

### 3. Zona Norte
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 3.1 | Caminos, veredas y semáforos | Igual que el Centro (2.1 a 2.4), reusando lo hecho | 200k | 1 h |
| 3.2 | Feria Alfredo Lorca | Sábados y domingos en Av. Circunvalación frente a la parroquia: puestos, feriantes, caseros | 350k | 2 h |
| 3.3 | Gente propia del Norte | Compradores de la Zona Franca (argentinos con bolsas), trabajadores, gente esperando micro | 150k | 45 min |
| 3.4 | Zona Franca, Módulo Central caminable | Sin pantalla de carga: vitrinas, pista de patinaje, cine, patio de comidas. Espera fotos del interior y la ficha de Gemini (`investigacion/10_…`) | 600k | varias sesiones |

### 4. Zona Sur
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 4.1 | Caminos, veredas y semáforos | Igual que el Centro, reusando lo hecho | 200k | 1 h |
| 4.2 | Gente propia del Sur | Vecinos en la puerta, cabros en la esquina, perros, señoras con el pan, flaites con parlante | 150k | 45 min |

### 5. Lugares de la ciudad
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 5.1 | Palacio Sara Braun | Espera la ficha de Gemini (`investigacion/08_…`); invernadero de la esquina, mansardas, reja y jardín | 400k | 2 h |
| 5.2 | Comisarías de Punta Arenas | Delitos menores a comisaría (multa, espera corta) | 300k | 1,5 h |
| 5.3 | Puertos y mar | | 900k | varias sesiones |
| 5.3.1 | ↳ Muelle Prat con barcos | | 300k | 1,5 h |
| 5.3.2 | ↳ Puerto Mardones | | 250k | 1 h |
| 5.3.3 | ↳ Crucero Magellan Explorer en la bahía | | 150k | 45 min |
| 5.3.4 | ↳ Navegar en lanchas | Física básica en el agua | 500k | 2 a 3 h |
| 5.4 | Cerro de la Cruz y Mercado Municipal | Comparar con Street View | 300k c/u | 1,5 h c/u |
| 5.5 | Gobernación y Mall Espacio Urbano | | 250k c/u | 1 h c/u |
| 5.6 | Letras "PUNTA ARENAS" | | 80k | 30 min |
| 5.7 | Costanera más real | Playa de arena oscura y rocas, señalética (Ceda el Paso, nombres de calles) | 200k | 1 h |
| 5.8 | Detalles que faltan | | 300k | 1,5 h |
| 5.8.1 | ↳ Indio Desconocido (cementerio) | | | |
| 5.8.2 | ↳ Puestos de flores frente al cementerio | | | |
| 5.8.3 | ↳ Parque de los Dinosaurios y skatepark | | | |
| 5.8.4 | ↳ Flechas de sentido en los carteles de calle | | | |
| 5.9 | Río de las Minas | Arreglar la unión entre tramos (talud vertical) y rejas en tramos entubados | 100k | 30 min |
| 5.10 | Colisión de los detalles de la ciudad | Monumentos, paraderos y placas hoy no bloquean al jugador ni a los autos | 200k | 1 h |
| 5.11 | Nieve sobre los detalles nuevos y letreros más luminosos de noche | | 60k | 20 min |

### 6. Historia y misiones
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 6.1 | Decidir qué pasa con el guion de `HISTORIA.md` | Tiene 15 misiones con otro protagonista (Bruno "Chulengo"); adaptarlas a Yonleixton o descartarlas | 100k | 40 min |
| 6.2 | Primeras 3 misiones jugables | El guion ya trae sus datos listos para programar | 600k | varias sesiones |
| 6.3 | Misiones con Don Ñato y Don Efraín | Hoy solo cobran por WhatsApp | 500k | 2 a 3 h |
| 6.4 | Ajustar montos de deudas y pasaje | Hoy: $650.000 Cali, $480.000 Punta Arenas, pasaje $390.000 | 30k | 10 min |
| 6.5 | Tipos de pasajero en Ruta Austral | Turista con mochila al muelle, estudiante a la UMAG | 150k | 45 min |
| 6.6 | Diálogos chilenos | En curso | — | — |

### 7. Noche y música
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 7.1 | Ubicar LUX y Broadway en Street View | | 60k | 20 min |
| 7.2 | Karaoke | | 250k | 1 h |
| 7.3 | Altillo de Club K | | 150k | 45 min |

### 8. Vehículos
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 8.1 | Motos | No existen: modelo, física de 2 ruedas, motos en el tráfico | 500k | 2 a 3 h |
| 8.1.1 | ↳ Choques auto/moto | | 150k | 45 min |
| 8.2 | Micro, furgón, Porter y ambulancia | Siguen con el modelo antiguo y sin puerta. Ojo: la carrocería nueva del micro ya se rechazó una vez | 400k | 2 h |
| 8.3 | Autos por zona | Más modernos en Barrio Croata, camionetas en el ripio | 100k | 30 min |
| 8.4 | Animación de subir y bajar del auto | Las animaciones ya vienen en los modelos | 200k | 1 h |
| 8.5 | Espejos que reflejen de verdad | | 150k | 45 min |
| 8.6 | Forzar la chapa con mando | Avanza solo, sin probar | 40k | 15 min |

### 9. Gente y combate
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 9.1 | Flaites con armas de riña (palo) | | 100k | 30 min |
| 9.2 | Mochila y cámara en los modelos de personas | | 100k | 30 min |
| 9.3 | Animaciones sin usar | Rodar, agacharse | 150k | 45 min |
| 9.4 | Ajustar cuánto duran y cada cuánto salen paros e incendios | | 50k | 20 min |
| 9.5 | Cárcel más completa | El reo que pierde una pelea no arranca; llave 3D en el suelo; colisión en cada celda; usos del respeto | 200k | 1 h |

### 10. Celular e interfaz
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 10.1 | App "Alerta Magallanes" | Grupo estilo Facebook con alertas de vecinos y noticias que generan eventos en el juego | 400k | 2 h |
| 10.2 | Celular y tiendas con el estilo nuevo | Letra y colores del juego | 250k | 1 h |
| 10.3 | Probar todo con mando PS4/DualSense | | 50k | 20 min |

### 11. Errores y rendimiento
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 11.1 | Revisar qué errores de `AUDITORIA.md` siguen | Auto NPC destruido que sigue manejando, memoria 3D que no se libera, caminar por un puente o el muelle cuenta como caer al agua, y otros | 150k | 45 min |
| 11.2 | Rendimiento en gráficos ALTOS | Hoy ~32 fps por la oclusión ambiental | 200k | 1 h |
| 11.3 | Rendimiento en la Costanera (MEDIOS) | Volver a medir | 80k | 30 min |
| 11.4 | Notas pendientes del modo editor | Revisarlas una por una | 100k | 40 min |

### 12. Orden del proyecto
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 12.2 | Pasar los mp3 de la música flaite | Aparte, no por GitHub | — | a mano |

---

## 💡 Para más adelante

| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 13.1 | Niveles de detalle en edificios | Versión simple de lejos, como GTA | 400k | 2 h |
| 13.2 | Carga por bloques | Construir solo lo cercano: carga más corta, menos memoria | 700k+ | varias sesiones |
| 13.3 | Fachadas con foto en toda la ciudad | Agentes que recorran Street View | 1M+ | varias sesiones |
| 13.4 | Versiones con nombre | v0.6.0 · …, cuando lo digan | 30k | 10 min |
| 13.5 | Mapa de secciones | Para trabajar por partes, cuando lo digan | 60k | 20 min |

---

## 💡 14. Migración a Unreal Engine 5 (la idea grande, no empezar aún)

Pasar el juego a Unreal Engine 5 para que se vea lo más cercano a GTA VI y se abra como un **.exe** (quien solo juega no
necesita Epic ni Unreal; solo quien desarrolla). No hay conversión automática: es rehacer el código con el mismo mapa,
historia, diálogos y reglas. Decidirlo entre los dos. Lo que se arme antes aquí (historia, misiones, cómo se siente
jugar) se aprovecha al migrar.

**Ojo con el tiempo:** "Tiempo" es lo que trabaja Claude. En Unreal ustedes hacen más a mano (editor, Blueprints,
probar), así que el tiempo real de cada fase es unas 3 a 5 veces eso; la columna **Semanas** de abajo ya lo incluye.

| Fase | Qué se logra | Tokens | Tiempo Claude | Semanas reales |
|---|---|---|---|---|
| 0 | Unreal instalado, proyecto y repo listos | 100k | 1 h | 1 |
| 1 | Punta Arenas entera en Unreal, cargando por pedazos | 2M | 12 h | 1–2 |
| 2 | Caminar, manejar, cámaras, día/noche, clima, HUD | 1,9M | 10,5 h | 1–2 |
| 3 | Peatones, tráfico, semáforos, colectivos | 2,2M | 10,5 h | 2–3 |
| 4 | Peleas, armas, Carabineros, arresto, cárcel | 2,4M | 11 h | 2–3 |
| 5 | Locales, interiores, celular, radio, talleres, historia, .exe | 2,9M | 14 h | 3–4 |
| **Total** | **Lo mismo que hoy, en Unreal** | **~11,5M** | **~59 h** | **2 a 4 meses** |

### Fase 0 · Preparar
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.0.1 | Instalar Unreal 5 y crear el proyecto | Desde Epic Games Launcher (una vez), proyecto C++ "Austral", acceso directo al editor en el escritorio | — | 2–3 h (ustedes) |
| 14.0.2 | Aprender lo básico del editor | Moverse, poner objetos, darle Play, guardar | — | 3–5 días (ustedes) |
| 14.0.3 | Repo aparte con Git LFS | Los archivos de Unreal pesan mucho; GitHub normal no sirve | 40k | 30 min |
| 14.0.4 | Reglas y estructura del proyecto | Carpetas, nombres, `CLAUDE.md` del proyecto nuevo | 60k | 30 min |

### Fase 1 · La ciudad
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.1.1 | Relieve | Exportar el DEM de `map.js` a heightmap para el Landscape | 120k | 1 h |
| 14.1.2 | Calles y veredas | Exportar a mallas 3D por bloques (asfalto, solera, vereda, demarcación) | 300k | 2 h |
| 14.1.3 | Los 57 mil edificios | Por bloques, con alturas, techos y estilo por barrio | 400k | 2–3 h |
| 14.1.4 | Mar, costa y Río de las Minas | | 200k | 1 h |
| 14.1.5 | Árboles y pasto | Con el sistema de Foliage | 150k | 45 min |
| 14.1.6 | Carga por pedazos | World Partition + primera prueba caminando en la Plaza | 250k | 1,5 h |
| 14.1.7 | Hitos | Catedral, Plaza, Costanera, monumentos, Cerro de la Cruz | 400k | 2 h |
| 14.1.8 | Materiales | Paleta "Grabado del viento", fachadas, ventanas de noche | 200k | 1 h |

### Fase 2 · Lo básico
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.2.1 | Yonleixton | Caminar, correr, cámara en 3ª persona | 200k | 1 h |
| 14.2.2 | Autos | Chaos Vehicles: manejo, física por superficie (ripio, hielo) | 400k | 2 h |
| 14.2.3 | Subir, bajar y robar autos | Puerta, alarma, puente | 250k | 1,5 h |
| 14.2.4 | Día y noche | Cielo austral con estrellas reales y aurora | 250k | 1,5 h |
| 14.2.5 | Clima | Viento con ráfagas, lluvia, nieve | 250k | 1,5 h |
| 14.2.6 | HUD y mapas | Minimapa, mapa grande, GPS | 350k | 2 h |
| 14.2.7 | Guardar partida | | 100k | 30 min |
| 14.2.8 | Mando PS4/DualSense | | 80k | 30 min |

### Fase 3 · Vida en la calle
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.3.1 | Peatones | Modelos, ropa, arquetipos por barrio y hora (Mass AI para multitudes) | 500k | 2–3 h |
| 14.3.2 | Caminos, cruces y semáforos | Lo hecho en la 2.1/2.4, más asustados que huyen | 300k | 1,5 h |
| 14.3.3 | Tráfico | Grafo de calles, semáforos, adelantar, taco | 500k | 2–3 h |
| 14.3.4 | Colectivos, micros y camiones de servicio | | 300k | 1,5 h |
| 14.3.5 | Autos estacionados | | 150k | 45 min |
| 14.3.6 | Reacciones y diálogos chilenos | Bocinas, reclamos, extranjeros | 250k | 1 h |
| 14.3.7 | Conversación con IA | | 150k | 45 min |

### Fase 4 · Acción
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.4.1 | Peleas | Golpes, combos, bloqueo, vida | 400k | 2 h |
| 14.4.2 | Armas y rueda | Palo, pala, martillo, cuchillo | 250k | 1 h |
| 14.4.3 | Atropellos y sangre | Física de muñeco (ragdoll) | 250k | 1 h |
| 14.4.4 | Testigos y búsqueda | Denuncias, nivel de búsqueda | 250k | 1 h |
| 14.4.5 | Carabineros | En auto y a pie, con su audio real | 400k | 2 h |
| 14.4.6 | Arresto, prontuario y juez | | 200k | 1 h |
| 14.4.7 | Cárcel jugable | | 500k | 2–3 h |
| 14.4.8 | Asustados que huyen | | 100k | 30 min |

### Fase 5 · Lo demás y el .exe
| # | Tarea | Detalle | Tokens | Tiempo |
|---|---|---|---|---|
| 14.5.1 | Interiores de casas y locales | | 400k | 2 h |
| 14.5.2 | Vida nocturna | 5 locales, tragos, curado, guardias | 500k | 2–3 h |
| 14.5.3 | Celular y apps | Ruta Austral, Muro Austral, Mis Deudas, GPS | 400k | 2 h |
| 14.5.4 | Radio y música flaite | | 200k | 1 h |
| 14.5.5 | Talleres de tuning y gomerías | | 400k | 2 h |
| 14.5.6 | Casino, supermercados, kioscos, bencineras | | 400k | 2 h |
| 14.5.7 | Historia de Yonleixton | Deudas, WhatsApp, pasaporte, final | 250k | 1 h |
| 14.5.8 | Murales, modo foto e identidad artística | | 250k | 1 h |
| 14.5.9 | Empaquetar el .exe | Probarlo en otro PC (el de Rorro) y subirlo a Drive o Mega | 60k | 30 min |

---

## Aprobados
| Fecha | Qué | Aprobó |
|---|---|---|
| 2026-12-18 | Zonas Norte / Centro / Sur (delimitación) | Seba |
| 2026-12-18 | Límites finales tal como están: El Pingüino en Centro, Barrio Croata en Norte | Seba |
