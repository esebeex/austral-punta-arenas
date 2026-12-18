"""Chequeo rápido de salud del juego: dice en segundos si algo quedó roto antes de commitear o subir.

Uso (desde la raíz):  python tools/chequeo.py
Sale con código 0 si todo está bien y 1 si algo falla. Deja el resultado en registro/ultimo_chequeo.md.

Revisa:
 1. Sintaxis de todos los .js del juego (un error de sintaxis = pantalla negra).
 2. Que cada <script> de index.html exista.
 3. Que los .json del juego y de data/ se puedan leer.
 4. Que los .py de tools/ compilen.
 5. Choques de nombres globales entre scripts (mismo nombre declarado dos veces = el juego no carga).
 6. Seguridad: que no se suban a git los mp3 de la música flaite ni las notas privadas del editor.
No reemplaza probar en el navegador: eso se anota aparte en la ficha de la tarea.
"""
import datetime, glob, io, json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(RAIZ, "game")
sys.path.insert(0, os.path.join(RAIZ, "tools"))

NODE = r"""
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), out = [];
for (const f of process.argv.slice(1)) {
  const s = fs.readFileSync(f, 'utf8'), nombre = path.basename(f);
  if (/^\s*(import|export)\s/m.test(s)) { // módulo: node --check sobre una copia .mjs
    const tmp = path.join(os.tmpdir(), 'chequeo_' + nombre.replace(/\.js$/, '.mjs')); fs.writeFileSync(tmp, s);
    const r = cp.spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' }); fs.unlinkSync(tmp);
    if (r.status) out.push(nombre + ': ' + (r.stderr.split('\n').find(l => /Error/.test(l)) || 'error de sintaxis'));
  } else { try { new Function(s); } catch (e) { out.push(nombre + ': ' + e.message); } }
}
console.log(JSON.stringify(out));
"""


def main():
    resultados, fallas = [], 0

    def anota(nombre, ok, detalle=""):
        nonlocal fallas
        fallas += 0 if ok else 1
        resultados.append((nombre, ok, detalle))
        print(("OK   " if ok else "FALLA") + " " + nombre + (" - " + detalle if detalle else ""))

    js = sorted(glob.glob(os.path.join(GAME, "*.js")))
    r = subprocess.run(["node", "-e", NODE, *js], capture_output=True, text=True, encoding="utf-8")
    errs = json.loads(r.stdout or "[]") if r.returncode == 0 else [r.stderr.strip()[:300]]
    anota(f"Sintaxis de {len(js)} archivos .js", not errs, "; ".join(errs))

    html = io.open(os.path.join(GAME, "index.html"), encoding="utf-8").read()
    faltan = [s for s in re.findall(r'<script[^>]*src="([^"]+)"', html) if not s.startswith("http") and not os.path.exists(os.path.join(GAME, s))]
    anota("Scripts de index.html existen", not faltan, ", ".join(faltan))

    malos = []
    for f in glob.glob(os.path.join(GAME, "**", "*.json"), recursive=True) + glob.glob(os.path.join(RAIZ, "data", "*.json")):
        try: json.load(io.open(f, encoding="utf-8"))
        except Exception as e: malos.append(f"{os.path.relpath(f, RAIZ)}: {e}")
    anota("Archivos .json se pueden leer", not malos, "; ".join(malos))

    malos = []
    for f in glob.glob(os.path.join(RAIZ, "tools", "*.py")):
        try: compile(io.open(f, encoding="utf-8").read(), f, "exec")
        except Exception as e: malos.append(f"{os.path.basename(f)}: {e}")
    anota("Herramientas .py compilan", not malos, "; ".join(malos))

    import conexiones
    choques = conexiones.analizar()[5]
    anota("Sin choques de nombres globales", not choques, "; ".join(f"{n} en {', '.join(fs)}" for n, fs in choques))

    git = subprocess.run(["git", "ls-files"], cwd=RAIZ, capture_output=True, text=True, encoding="utf-8").stdout.splitlines()
    prohibidos = [f for f in git if re.search(r"musica_flaite/.*\.mp3$|editor_pedidos\.json$", f)]
    anota("Nada privado ni con derechos de autor en git", not prohibidos, ", ".join(prohibidos))

    ahora = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=RAIZ, capture_output=True, text=True).stdout.strip()
    md = [f"# Último chequeo automático", "", f"**{ahora}** sobre el commit `{commit}` (más los cambios sin commitear): "
          + ("✅ todo bien" if not fallas else f"❌ {fallas} falla(s)"), "", "| Revisión | Resultado | Detalle |", "|---|---|---|"]
    md += [f"| {n} | {'✅' if ok else '❌'} | {d.replace('|', '/')} |" for n, ok, d in resultados]
    os.makedirs(os.path.join(RAIZ, "registro"), exist_ok=True)
    io.open(os.path.join(RAIZ, "registro", "ultimo_chequeo.md"), "w", encoding="utf-8", newline="\n").write("\n".join(md) + "\n")
    print("\n" + ("TODO BIEN" if not fallas else f"{fallas} FALLA(S)") + " - detalle en registro/ultimo_chequeo.md")
    sys.exit(1 if fallas else 0)


if __name__ == "__main__":
    main()
