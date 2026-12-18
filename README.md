# Austral — Punta Arenas

Juego de mundo abierto (vista desde arriba, tercera y primera persona) sobre el mapa real de Punta Arenas, Chile:
calles, edificios, relieve, Costanera, Casino Dreams, supermercados, Carabineros, peleas, tuning, carreras, celular
con viajes y trabajos, y gente con IA.

**La historia:** eres **Yonleixton Maikeljakson**, colombiano de Cali, sin papeles y varado en Punta Arenas. Le debes a
Don Efraín (el del gota a gota en Cali) y a Don Ñato (que te arrienda la pieza y te guarda el pasaporte). Junta la plata,
paga y cómprate el pasaje… si el viento te deja.

**Lo que hay:** vida nocturna (5 locales, tragos, efecto curado, guardias), cárcel jugable, juez satírico, venezolanos,
colombianos y argentinos con sus tallas, autos argentinos de patente negra que manejan mal, autos flaites con el bajo
reventando, murales para descubrir, cielo austral con aurora, modo foto y mapa con GPS.

## Cómo jugar
1. Instala [Python 3](https://www.python.org/downloads/) (marca "Add to PATH").
2. Descarga este repositorio (botón verde **Code → Download ZIP**) y descomprímelo.
3. Doble clic en `abrir.bat` (Windows). Se abre el juego en el navegador (`http://127.0.0.1:8765`).
   En Mac/Linux: `python tools/servidor_juego.py` y abre esa dirección.

Controles: WASD caminar/manejar · F subir/bajar del auto · C cambiar cámara · M mapa con GPS · T celular ·
clic izquierdo pegar · Q bloquear · Tab objetos · clic derecho / E interactuar · ↑ celular (Mis Deudas) ·
ruedita del mouse en el auto: radio · I modo foto · K silenciar · H ayuda.

**Opcional — conversar con la gente usando IA:** en una terminal `ant auth login` (cuenta de Claude Console) o define
`ANTHROPIC_API_KEY`, instala `pip install anthropic` y abre el juego con `abrir.bat`. Sin eso responden frases simples.

Datos del mapa © OpenStreetMap contributors (ODbL) y Overture Maps. Personajes y animaciones: Quaternius (CC0).
Autos de prueba: Kenney (CC0). Juego original, sin relación con otras marcas o juegos.

## Documentación
- `BITACORA.md`: qué se hizo cada día y a qué hora, pendientes y cómo probar cada sistema si algo falla.
- `PLAN.md`: detalle técnico de cada pedido. `CLAUDE.md`: guía de archivos, reglas y trampas conocidas.
