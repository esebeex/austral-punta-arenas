"""Regenera la parte automática de BITACORA.md a partir del historial de git.

Uso (desde la raíz del proyecto):  python tools/bitacora.py
Reescribe solo lo que está entre <!-- AUTO:INICIO --> y <!-- AUTO:FIN -->; el resto se respeta.
"""
import collections, io, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MD = os.path.join(RAIZ, "BITACORA.md")
MOTOR = ("game/game.js", "game/vista3d.js", "game/map.js", "game/fisica.js", "game/index.html")
DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


def git(*a):
    return subprocess.run(["git", *a], cwd=RAIZ, capture_output=True, text=True, encoding="utf-8").stdout


def de_rorro(h):
    ref = "rorro/main" if git("rev-parse", "-q", "--verify", "rorro/main").strip() else None
    return bool(ref) and subprocess.run(["git", "merge-base", "--is-ancestor", h, ref], cwd=RAIZ).returncode == 0


def tipo(t):
    t = t.lower()
    if re.search(r"revert|restaurar", t): return "↩️ Revertido"
    if re.search(r"arregl|corrig|fix|\bbug", t): return "🔧 Arreglo"
    if re.search(r"rendimiento|fps|optimiz", t): return "⚡ Rendimiento"
    if re.search(r"bit[aá]cora|claude\.md|documenta|encargo|investigaci", t): return "📝 Notas"
    return "✨ Agregado"


def commits():
    sep = "\x1e"
    crudo = git("log", "--reverse", "--date=format:%Y-%m-%d|%H:%M|%u", f"--format={sep}%h|%ad|%s%n%b%x1f", "--numstat")
    for bloque in crudo.split(sep)[1:]:
        cab, _, resto = bloque.partition("\n")
        h, fecha, hora, dia, titulo = cab.split("|", 4)
        cuerpo, _, num = resto.partition("\x1f")
        archivos = []
        for l in num.strip().splitlines():
            a, b, f = l.split("\t", 2)
            archivos.append((f, int(a) if a != "-" else 0, int(b) if b != "-" else 0, a == "-"))
        cuerpo = "\n".join(l for l in cuerpo.splitlines() if not l.startswith("Co-Authored-By")).strip()
        yield dict(h=h, fecha=fecha, hora=hora, dia=DIAS[int(dia) - 1], titulo=titulo, cuerpo=cuerpo, archivos=archivos)


def tam(n):
    return "pequeño" if n < 150 else "mediano" if n < 800 else "grande"


def generar():
    por_dia = collections.OrderedDict()
    for c in commits():
        por_dia.setdefault(c["fecha"], []).append(c)
    out = ["## Registro de commits (automático)", "",
           "Hora de Chile. **Origen**: 🏠 PC de Rorro (está en su GitHub) · 💻 este PC. "
           "**⚠️ motor** = tocó archivos centrales (`game.js`, `vista3d.js`, `map.js`, `fisica.js`, `index.html`): "
           "si algo se rompe, sospechar primero de esos.", ""]
    for fecha, cs in reversed(por_dia.items()):
        mas = sum(a for c in cs for _, a, _, _ in c["archivos"])
        menos = sum(b for c in cs for _, _, b, _ in c["archivos"])
        out += [f"### {fecha} ({cs[0]['dia']}) · {len(cs)} commit{'s' * (len(cs) > 1)} · +{mas} / −{menos} líneas", ""]
        for c in reversed(cs):
            mas = sum(a for _, a, _, _ in c["archivos"]); menos = sum(b for _, _, b, _ in c["archivos"])
            motor = any(f in MOTOR for f, *_ in c["archivos"])
            origen = "🏠" if de_rorro(c["h"]) else "💻"
            out.append(f"- **{c['hora']}** {origen} `{c['h']}` {tipo(c['titulo'])} — {c['titulo']}")
            out.append(f"  - Tamaño: {tam(mas + menos)} (+{mas} / −{menos} en {len(c['archivos'])} archivos)"
                       + (" · ⚠️ motor" if motor else ""))
            top = sorted(c["archivos"], key=lambda x: -(x[1] + x[2]))[:6]
            out.append("  - Archivos: " + ", ".join(
                f"`{f}`" + (" (binario)" if bin_ else f" +{a}/−{b}") for f, a, b, bin_ in top)
                + (f" y {len(c['archivos']) - 6} más" if len(c["archivos"]) > 6 else ""))
            if c["cuerpo"]:
                txt = re.sub(r"\s+", " ", c["cuerpo"])
                out.append("  - Detalle: " + (txt[:400] + "…" if len(txt) > 400 else txt))
        out.append("")
    return "\n".join(out).rstrip() + "\n"


def main():
    s = io.open(MD, encoding="utf-8").read()
    a, b = "<!-- AUTO:INICIO -->", "<!-- AUTO:FIN -->"
    i, j = s.index(a) + len(a), s.index(b)
    io.open(MD, "w", encoding="utf-8", newline="\n").write(s[:i] + "\n" + generar() + s[j:])
    print("BITACORA.md actualizada")


if __name__ == "__main__":
    main()
