"""Mapa de conexiones entre los archivos del juego: quién define qué, quién lo usa y quién lo modifica.

Uso (desde la raíz):  python tools/conexiones.py
Escribe CONEXIONES.md (para leer) y registro/conexiones.json (lo usa tools/bitacora.py para avisar
"este cambio afecta a..."). Sirve para saber, antes de tocar un archivo, qué otros se pueden romper.

Cómo detecta (aproximado, pero sin falsos "no pasa nada" en lo importante):
- Scripts clásicos (sin `import`): todo lo declarado arriba del todo (function/const/let/var) es global y lo ven
  los demás. Los módulos (con `import`) solo comparten lo que ponen en `window.X`.
- "Usa": el nombre aparece en otro archivo.
- "Modifica": otro archivo le asigna algo (`X = ...`, `X.algo = ...`, `X.algo.push(...)`), por ejemplo un
  envoltorio (wrapper). Esos son los puntos donde dos sistemas chocan.
- "Choque de nombres": el mismo nombre global declarado en dos scripts clásicos rompe el juego al cargar.
"""
import collections, io, json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(RAIZ, "game")
DATOS = {"map.js", "lejano.js"}  # datos generados: no son código
RUIDO = {"window", "document", "Math", "JSON", "Object", "Array", "Number", "String", "Date", "Map", "Set", "Promise",
         "console", "performance", "localStorage", "THREE", "self", "globalThis", "navigator", "location", "this"}


def orden_carga():
    html = io.open(os.path.join(GAME, "index.html"), encoding="utf-8").read()
    return [s for s in re.findall(r'<script[^>]*src="([^"]+)"', html)]


def sin_comentarios(src):
    src = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), src, flags=re.S)
    return re.sub(r"(?m)(^|[^:\"'\\])//.*$", r"\1", src)


def sin_textos(src):
    """Borra el texto de los strings, pero deja el código que va dentro de `${...}` (ahí también se usan cosas)."""
    def tpl(m):
        return '""' + " ".join(re.findall(r"\$\{((?:[^{}]|\{[^{}]*\})*)\}", m.group(0)))
    src = re.sub(r"`(?:\\.|[^`\\])*`", tpl, src)
    return re.sub(r"\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*'", '""', src)


def nombres_decl(linea):
    """Nombres declarados en una línea `let a = 1, b = [..], c;` (separa por comas fuera de paréntesis)."""
    cuerpo = re.sub(r"^(?:export\s+)?(?:const|let|var)\s+", "", linea)
    out, prof, actual = [], 0, ""
    for ch in cuerpo:
        if ch in "([{": prof += 1
        elif ch in ")]}": prof -= 1
        if ch == "," and prof == 0: out.append(actual); actual = ""; continue
        if ch == ";" and prof == 0: break
        actual += ch
    out.append(actual)
    return [m.group(1) for p in out for m in [re.match(r"\s*([A-Za-z_$][\w$]*)", p)] if m]


def analizar():
    archivos = sorted(f for f in os.listdir(GAME) if f.endswith(".js") and f not in DATOS)
    fuente, modulo, define = {}, {}, collections.defaultdict(set)
    for f in archivos:
        src = sin_textos(sin_comentarios(io.open(os.path.join(GAME, f), encoding="utf-8").read()))
        fuente[f] = src
        modulo[f] = bool(re.search(r"(?m)^\s*import\s", src))
        for m in re.finditer(r"\b(?:window|W|globalThis)\.([A-Za-z_$][\w$]*)\s*=(?!=)", src):
            define[f].add(m.group(1))
        if not modulo[f]:
            for l in src.splitlines():
                m = re.match(r"(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)", l)
                if m: define[f].add(m.group(1))
                elif re.match(r"(?:const|let|var)\s", l): define[f].update(nombres_decl(l))
    orden = {s: i for i, s in enumerate(orden_carga())}
    declara = lambda f, n: (not modulo[f]) and re.search(rf"(?m)^(?:(?:const|let|var)\s[^\n]*\b{re.escape(n)}\b|(?:async\s+)?function\s*\*?\s*{re.escape(n)}\b)", fuente[f])
    duenos, extra_mod, compartidos = {}, collections.defaultdict(lambda: collections.defaultdict(set)), {}
    por_nombre = collections.defaultdict(list)
    for f, ns in define.items():
        for n in ns:
            if n not in RUIDO and len(n) > 2: por_nombre[n].append(f)
    for n, fs in por_nombre.items():
        # dueño = quien lo declara de verdad (function/const/let) o, si todos usan window.X, el primero en cargar
        reales = [f for f in fs if declara(f, n)] or sorted(fs, key=lambda f: orden.get(f, 999))[:1]
        duenos[n] = reales
        for f in fs:
            if f not in reales: extra_mod[f][reales[0]].add(n)  # lo redefine otro archivo = lo modifica
        if len(fs) > 2: compartidos[n] = sorted(fs, key=lambda f: orden.get(f, 999))
    # choques: mismo nombre declarado (no window.X) en 2 scripts clásicos
    choques = []
    for n, fs in duenos.items():
        decl = [f for f in por_nombre[n] if declara(f, n) and not re.search(rf"\bwindow\.{re.escape(n)}\s*=", fuente[f])]
        if len(decl) > 1: choques.append((n, decl))
    usa = collections.defaultdict(lambda: collections.defaultdict(set))       # usa[f][dueño] = {nombres}
    modifica = collections.defaultdict(lambda: collections.defaultdict(set))  # modifica[f][dueño] = {nombres}
    idents = {f: set(re.findall(r"[A-Za-z_$][\w$]*", src)) for f, src in fuente.items()}
    for f, src in fuente.items():
        for n, fs in duenos.items():
            if f in fs or n not in idents[f]: continue
            # si este archivo declara su propia variable con ese nombre, es otra cosa (variable local)
            if re.search(rf"\b(?:const|let|var)\s+{re.escape(n)}\b|\bfunction\s+{re.escape(n)}\b|\(\s*{re.escape(n)}\s*[,)]", src): continue
            pat = re.compile(rf"(?<![\w$.]){re.escape(n)}\b|\bwindow\.{re.escape(n)}\b")
            if not pat.search(src): continue
            for d in fs:
                usa[f][d].add(n)
            if re.search(rf"(?<![\w$.]|\.)(?:window\.)?{re.escape(n)}(?:\.[\w$]+)*\s*=(?![=>])|(?<![\w$.])(?:window\.)?{re.escape(n)}(?:\.[\w$]+)+\.(?:push|unshift|splice)\(", src):
                for d in fs: modifica[f][d].add(n)
    for f, ds in extra_mod.items():
        for d, ns in ds.items(): modifica[f][d] |= ns; usa[f][d] |= ns
    return archivos, modulo, define, usa, modifica, choques, compartidos


def main():
    archivos, modulo, define, usa, modifica, choques, compartidos = analizar()
    lo_usan = collections.defaultdict(set)
    for f, ds in usa.items():
        for d in ds: lo_usan[d].add(f)
    orden = orden_carga()
    out = ["# Conexiones entre archivos del juego", "",
           "**Generado por `python tools/conexiones.py`: no editar a mano.** Se vuelve a generar en cada commit.", "",
           "Para qué sirve: antes de tocar un archivo, mira **quién lo usa** y **quién lo modifica**: esos son los que se",
           "pueden romper. Si algo falla después de un cambio, busca aquí qué otros archivos dependen del que cambió.", "",
           "- **Define**: nombres que el archivo deja disponibles para los demás.",
           "- **Lo usan**: archivos que leen o llaman algo de este.",
           "- **Lo modifican**: archivos que le cambian algo desde afuera (envoltorios, listas a las que agregan cosas).",
           "  Ahí es donde dos sistemas se cruzan y donde más fácil se rompe algo.", ""]
    out += ["## Choques de nombres", ""]
    if choques:
        out += ["⚠️ El mismo nombre global declarado en dos scripts: el segundo en cargar rompe el juego.", ""]
        out += [f"- `{n}`: " + ", ".join(f"`{f}`" for f in fs) for n, fs in sorted(choques)]
    else:
        out.append("✅ Ninguno.")
    out += ["", "## Nombres que escriben varios archivos", "",
            "Banderas o listas compartidas: si se portan raro, revisar todos los que las tocan.", ""]
    out += [f"- `{n}`: " + ", ".join(f"`{f}`" for f in fs) for n, fs in sorted(compartidos.items())] or ["—"]
    out += ["", "## Archivos más conectados (los más delicados)", "", "| Archivo | Lo usan | Lo modifican | Tipo |", "|---|---|---|---|"]
    mods_de = collections.defaultdict(set)
    for f, ds in modifica.items():
        for d in ds: mods_de[d].add(f)
    rank = sorted(archivos, key=lambda f: -(len(lo_usan[f]) + 2 * len(mods_de[f])))
    for f in rank[:15]:
        out.append(f"| `{f}` | {len(lo_usan[f])} archivos | {len(mods_de[f])} archivos | {'módulo' if modulo[f] else 'script'} |")
    out += ["", "## Detalle por archivo", "", "Orden de carga en `index.html`: " + " → ".join(f"`{s}`" for s in orden), ""]
    for f in archivos:
        out.append(f"### `{f}`" + (" (módulo)" if modulo[f] else ""))
        d = sorted(n for n in define[f] if n not in RUIDO and len(n) > 2)
        out.append("- **Define:** " + (", ".join(f"`{n}`" for n in d[:40]) + (f" y {len(d) - 40} más" if len(d) > 40 else "") if d else "—"))
        out.append("- **Usa de:** " + ("; ".join(f"`{o}` ({', '.join(sorted(ns)[:6])}{'…' if len(ns) > 6 else ''})" for o, ns in sorted(usa[f].items())) or "—"))
        out.append("- **Lo usan:** " + (", ".join(f"`{o}`" for o in sorted(lo_usan[f])) or "—"))
        mods = {o: ns for o, ds in modifica.items() for dd, ns in ds.items() if dd == f for o in [o]}
        out.append("- **Lo modifican:** " + ("; ".join(f"`{o}` ({', '.join(sorted(ns)[:6])})" for o, ns in sorted(mods.items())) or "—"))
        out.append("")
    io.open(os.path.join(RAIZ, "CONEXIONES.md"), "w", encoding="utf-8", newline="\n").write("\n".join(out))
    os.makedirs(os.path.join(RAIZ, "registro"), exist_ok=True)
    js = {f: {"lo_usan": sorted(lo_usan[f]), "lo_modifican": sorted(mods_de[f])} for f in archivos}
    io.open(os.path.join(RAIZ, "registro", "conexiones.json"), "w", encoding="utf-8", newline="\n").write(json.dumps(js, ensure_ascii=False, indent=1))
    print(f"CONEXIONES.md: {len(archivos)} archivos, {len(choques)} choques de nombres")


if __name__ == "__main__":
    main()
