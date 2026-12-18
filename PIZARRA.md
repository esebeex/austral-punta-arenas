# Pizarra de Austral

Lista de lo pedido: qué está hecho, qué falta y cuánto cuesta aproximadamente cada cosa.
Se actualiza cada vez que se termina, se aprueba o se pide algo nuevo. El detalle de cada cambio está en `BITACORA.md`.

**Estados:** ✅ hecho y aprobado · 🟡 hecho, falta que lo prueben o aprueben · ⬜ por hacer · 💡 idea para más adelante (no hacer aún)

**Tokens:** lo que gasta Claude en leer el código, escribir y probar (k = mil). **Tiempo:** lo que trabaja Claude, sin contar
lo que se demoran ustedes en probar. Son estimaciones: una cosa puede salir más cara si aparece un error difícil.

| Tamaño | Tokens aprox | Tiempo aprox | Ejemplo |
|---|---|---|---|
| Chico | 30k a 80k | 10 a 20 min | Arreglar la radio apagada |
| Mediano | 100k a 250k | 30 a 60 min | Zonas con modo X |
| Grande | 300k a 600k | 1 a 3 horas | Mapa rediseñado, música flaite |
| Muy grande | 600k o más | varias sesiones | Carga por bloques de toda la ciudad |

---

## 1. Zonas y modo desarrollador
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 1.1 | Dividir la ciudad en Norte, Centro y Sur | Límites: Río de las Minas y Av. Independencia + Av. Salvador Allende. 188 barrios asignados | ✅ | — | — |
| 1.2 | Imagen para revisar las zonas | `referencias/zonas/zonas_punta_arenas.png` | ✅ | — | — |
| 1.3 | Modo desarrollador (tecla X) | Límites como cortinas de luz, panel con zona, barrio, posición y fps | ✅ | — | — |
| 1.4 | Confirmar barrios dudosos | El Pingüino (quedó en Centro), Barrio Croata (quedó en Norte), dónde queda La Chilota | ⬜ | 30k | 10 min |
| 1.5 | Subir las zonas al GitHub de Rorro | Está en commit local | ⬜ | 10k | 5 min |
| 1.6 | Barrios dentro de cada zona | Revisar los 188 nombres y agregar los que falten o se conozcan distinto | ⬜ | 80k | 30 min |

## 2. Zona Centro (primera zona)
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 2.1 | Caminos de peatones visibles con X | Líneas amarillas con flechas: veredas, cruces en otro color, en rojo lo que esté mal | ⬜ | 150k | 45 min |
| 2.2 | Peatones solo por vereda | Que no pisen la calzada en rotondas, bandejones ni esquinas. Meta: 0 en la calle | ⬜ | 200k | 1 h |
| 2.3 | Senderos de la Plaza y Paseo Colón | Usar los 23 senderos que ya tiene el mapa | ⬜ | 120k | 40 min |
| 2.4 | Cruces con semáforo | Esperan el rojo en la esquina, cruzan con verde, algún apurado se pasa | ⬜ | 250k | 1 a 1,5 h |
| 2.5 | Puntos de escena en la Plaza | Bancas, gente conversando de a 2 o 3, vendedores, alguien con el celular; que no caminen como gallinas sin cabeza | ⬜ | 300k | 1,5 h |
| 2.6 | Gente propia del Centro | Oficinistas, turistas, estudiantes, carabineros a pie; de noche, vida nocturna | ⬜ | 150k | 45 min |

## 3. Zona Norte
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 3.1 | Caminos, veredas y semáforos | Igual que el Centro (2.1 a 2.4), reusando lo ya hecho | ⬜ | 200k | 1 h |
| 3.2 | Feria Alfredo Lorca | Sábados y domingos en Av. Circunvalación frente a la parroquia: puestos, feriantes, caseros | ⬜ | 350k | 2 h |
| 3.3 | Gente propia del Norte | Compradores de la Zona Franca (argentinos con bolsas), trabajadores, gente esperando micro | ⬜ | 150k | 45 min |
| 3.4 | Zona Franca caminable | Espera fotos del interior | ⬜ | 500k | 2 a 3 h |

## 4. Zona Sur
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 4.1 | Caminos, veredas y semáforos | Igual que el Centro, reusando lo ya hecho | ⬜ | 200k | 1 h |
| 4.2 | Gente propia del Sur | Pobla: vecinos en la puerta, cabros en la esquina, perros, señoras con el pan, flaites con parlante | ⬜ | 150k | 45 min |

## 5. Ciudad completa (técnico)
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 5.1 | Niveles de detalle en edificios | Versión simple de lejos, como GTA | 💡 | 400k | 2 h |
| 5.2 | Carga por bloques | Construir solo lo cercano: pantalla de carga más corta y menos memoria | 💡 | 700k | varias sesiones |
| 5.3 | Rendimiento en gráficos ALTOS | Hoy ~32 fps por la oclusión ambiental | ⬜ | 200k | 1 h |

## 6. Historia y personajes
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 6.1 | Yonleixton Maikeljakson | Deudas, WhatsApp, app Mis Deudas, pasaporte, final | ✅ | — | — |
| 6.2 | Extranjeros con diálogos | Venezolanos, colombianos, argentinos y tallas chilenas | ✅ | — | — |
| 6.3 | Autos argentinos de patente negra | Manejan mal, más cerca de la Zona Franca | ✅ | — | — |
| 6.4 | Misiones con Don Ñato y Don Efraín | Hoy solo cobran por WhatsApp | ⬜ | 500k | 2 a 3 h |
| 6.5 | Ajustar montos de deudas y pasaje | Hoy: $650.000 Cali, $480.000 Punta Arenas, pasaje $390.000 | ⬜ | 30k | 10 min |
| 6.6 | Diálogos chilenos | Los está haciendo Rorro | — | — | — |

## 7. Vida nocturna y música
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 7.1 | 5 locales, curado, peleas, guardias | Dejavu, LUX, Club K, Muchacha, Broadway | ✅ | — | — |
| 7.2 | Música flaite con sonido por distancia | Parte en minuto al azar; emisora que se desbloquea tuneando | ✅ | — | — |
| 7.3 | Radio APAGADA que apague de verdad | | ✅ | — | — |
| 7.4 | Ubicar LUX y Broadway en Street View | | ⬜ | 60k | 20 min |
| 7.5 | Karaoke | | ⬜ | 250k | 1 h |
| 7.6 | Altillo de Club K | | ⬜ | 150k | 45 min |

## 8. Interfaz, vehículos y ciudad
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 8.1 | Mapa grande rediseñado | Atlas nocturno, sin letras encimadas, 65 fps | ✅ | — | — |
| 8.2 | Celular y tiendas con el estilo nuevo | Letra y colores del juego | ⬜ | 250k | 1 h |
| 8.3 | Motos | No existen todavía | ⬜ | 500k | 2 a 3 h |
| 8.4 | Animación de subir y bajar del auto | Las animaciones ya vienen en los modelos | ⬜ | 200k | 1 h |
| 8.5 | Cerro de la Cruz, Mercado, Muelle Prat | Comparar con Street View | ⬜ | 300k c/u | 1,5 h c/u |
| 8.6 | Probar todo con mando PS4/DualSense | Lo prueban ustedes con el mando | ⬜ | 50k | 20 min |

## 9. Orden del proyecto
| # | Tarea | Detalle | Estado | Tokens | Tiempo |
|---|---|---|---|---|---|
| 9.1 | Proyecto en `proyectos`, bitácora y .md ordenados | | ✅ | — | — |
| 9.2 | Seba colaborador del repo de Rorro | | ✅ | — | — |
| 9.3 | Mover `imagenes referencia` de Descargas al proyecto | A `referencias/`, para que no quede nada en Descargas | ⬜ | 10k | 5 min |
| 9.4 | Versiones con nombre (v0.6.0 · …) | Cuando lo digan | 💡 | 30k | 10 min |
| 9.5 | Mapa de secciones para trabajar por partes | Cuando lo digan | 💡 | 60k | 20 min |
| 9.6 | Pasarles los mp3 de la música flaite a Rorro | Aparte, no por GitHub | ⬜ | — | lo hacen ustedes |

---

## Aprobados
| Fecha | Qué | Aprobó |
|---|---|---|
| 2026-12-18 | Zonas Norte / Centro / Sur (delimitación) | Seba |
