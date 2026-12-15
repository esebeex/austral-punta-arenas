# Encargo 09 · Santuario María Auxiliadora, fachada foto-realista (para pegar en AI Studio)
Pegar el texto de abajo en el chat "Austral Punta Arenas - Investigacion tecnica". Adjuntar las 5 fotos propias:
`E:\Austral punta arenas\Avenida bulnes\santuario maria auxuliadora.jpg` y las 4 de
`E:\Austral punta arenas\(PLAZA) Monumento maria auxiliadora edifico en la plaza\` (incluye una marcada "vista lateral":
esa es clave, es la única que muestra el costado con el techo rojo). La respuesta se guarda en
`investigacion/09_maria_auxiliadora.md` y Claude Code arma con eso un sistema de fachada con foto real + mapas de
normal/rugosidad/emisivo generados en canvas (no solo geometría con color liso), así que esta vez además de los
colores necesito proporciones exactas: no "varias ventanas", sino cuántas, dónde, y qué fracción del ancho/alto
ocupa cada parte — lo que falte, lo invento yo y se nota.

---
Investiga el **Santuario (o Iglesia) María Auxiliadora**, en Punta Arenas, frente/junto a la Plaza Muñoz Gamero.
Ya tengo 5 fotos propias (3 de la fachada principal desde distintos ángulos, 1 de la fachada principal al atardecer y
1 lateral con el techo rojo a la vista) — úsalas como base y complementa con lo que encuentres en la web (Wikipedia,
Memoria Chilena, fotos turísticas, Street View) solo para lo que las fotos no muestren bien (el costado opuesto, el
plano, la historia).

Para cada parte, con el MISMO nivel de detalle que las fichas anteriores de `investigacion/` (colores en hex,
materiales) pero esta vez TAMBIÉN con proporciones en fracción del ancho/alto de cada cara (ej. "la puerta ocupa
del 40% al 60% del ancho de la fachada, centrada") para poder armar el mapeo UV sin adivinar:

1. **Torre central** (la pieza más alta, sobre la fachada principal):
   - De abajo hacia arriba, identifica cada "piso"/cuerpo de la torre y su altura aproximada en metros: cuerpo liso con
     un óculo circular cerca de la base, cuerpo de campanario (arcos de medio punto, cuántos huecos de campana se ven
     por cara), cuerpo de relojes (un reloj circular por cara, con su propio remate curvo), balaustrada si la hay entre
     cuerpos, y el remate final: chapitel/cúpula puntiaguda de color (¿rojo/teja oscuro?), con florones/jarrones
     decorativos en las 4 esquinas de su base y una cruz en la punta.
   - Ancho de la torre vs. ancho total de la fachada (fracción).
2. **Fachada principal** (frontón bajo la torre, donde está la puerta):
   - Forma del remate: frontón triangular con cornisa/dentellones — medidas del triángulo.
   - Debajo del frontón: ventanal grande en forma de abanico/medio punto con parteluces radiales (tipo vitral),
     posición y tamaño como fracción del ancho/alto de esa cara.
   - Pilastras: cuántas, con qué capitel (¿corintio?), separación entre ellas.
   - Más abajo: 1 óculo circular a cada lado (¿a qué altura?), y la puerta principal (forma, material, color, ancho).
   - Color de muro base (parece crema/blanco) y de las fajas/pilastras (parece ocre/amarillo mostaza): hex de cada uno,
     y el patrón exacto de dónde va cada color (el amarillo marca pilastras y marcos, no es parejo).
3. **Nave lateral** (el cuerpo largo de 1 piso que sale hacia el costado, visible en la foto "vista lateral"):
   - Cuántas ventanas de arco de medio punto hay en fila, separación entre ellas, altura, mismo tratamiento de color
     que la fachada (fajas amarillas) o no.
   - Techo: a dos aguas, color (rojo/teja), material (zinc pintado probablemente), pendiente aproximada.
   - Largo total de la nave vs. ancho de la fachada principal (fracción o proporción, ej. "2.5 veces").
4. **Qué hay justo al lado** (se ve en una de las fotos un monumento con una columna y una estatua arriba, dentro de
   la misma reja): identifica qué monumento es exactamente (nombre, a quién/qué representa) si lo puedes verificar;
   si no, descríbelo igual (columna con capitel, pedestal, estatua de qué, color/material) y márcalo como "sin
   verificar" si no encuentras la fuente.
5. **Reja perimetral**: altura, color (negro probablemente), diseño de los barrotes y remates, portón de acceso.
6. **Historia breve**: orden religiosa (salesianos), año de construcción, arquitecto si se conoce, protección
   patrimonial si la tiene.

Para cada punto: resumen de 3 líneas como máximo y el bloque JSON del formato acordado (mismo esquema que las fichas
anteriores). Colores en hex, medidas en metros Y en fracción del ancho/alto de la cara correspondiente. Lo que no
puedas verificar con una fuente razonable va en "dudas": no lo rellenes ni inventes. Al final, un párrafo que diga
qué tan completo quedó el mapeo de las 2 fachadas (frontal y lateral) para texturizar sin estirar ni adivinar.
