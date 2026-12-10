# Google AI Studio como apoyo de investigación

- Chat guardado en AI Studio (se guarda en tu Google Drive): **"Austral Punta Arenas - Investigacion tecnica"**
  https://aistudio.google.com/prompts/1YF_hHJLoi4s_JD57M6y6-rOp00ZiyjDj
- Modelo Gemini 4 Hydrogen (gratis), con Grounding con Google Search y URL context activados.
- Las instrucciones de sistema guardadas se llaman "Austral – Investigador técnico" (son una copia de 00_INSTRUCCIONES_SISTEMA.md).
- Adjuntos: 01_CONTEXTO_PROYECTO.md y 02_CODIGO_JUEGO.txt.

## Cómo se usa
1. Pídele en el chat una ficha (hay ideas en 03_PRIMERAS_TAREAS.md o en su lista de 10 prioridades). También le puedes
   subir fotos tuyas o de "imagenes referencia" para que mida proporciones.
2. Cuando responda, copia el bloque JSON (botón de copiar del bloque) y guárdalo en `investigacion/NN_nombre.md` o `.json`.
3. Dile a Claude Code: "modela X con la ficha investigacion/NN_...".
4. Si el código cambia mucho, regenera el paquete (pídeselo a Claude Code) y vuelve a adjuntar 01 y 02 en un chat nuevo.
