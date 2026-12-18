"""Servidor estático del juego (carpeta game/) en 127.0.0.1:8765 sin caché: al recargar siempre se ven los últimos cambios.
/tele?c=<id de canal de YouTube> -> {"vid": "...", "live": true/false}: la transmisión en vivo actual del canal (la usa tele.js;
el navegador no puede preguntarle esto a YouTube directamente). Se guarda 2 minutos por canal."""
import http.server, functools, os, json, re, time, urllib.request, urllib.parse
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "game")
CACHE = {}

def en_vivo(canal):
    if not re.fullmatch(r"UC[\w-]{22}", canal or ""):
        return {"vid": None, "live": False}
    c = CACHE.get(canal)
    if c and time.time() - c[0] < 120:
        return c[1]
    req = urllib.request.Request("https://www.youtube.com/channel/%s/live" % canal, headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "es-CL,es;q=0.9"})
    try:
        html = urllib.request.urlopen(req, timeout=8).read().decode("utf-8", "ignore")
        m = re.search(r'<link rel="canonical" href="https://www\.youtube\.com/watch\?v=([\w-]{11})"', html)
        vid = m.group(1) if m else None
        live = bool(vid) and ('"isLiveNow":true' in html or '"isLive":true' in html) and 'LIVE_STREAM_OFFLINE' not in html
        r = {"vid": vid if live else None, "live": live}
    except Exception:
        r = {"vid": None, "live": False}
    CACHE[canal] = (time.time(), r)
    return r

class SinCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()
    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/tele":
            canal = urllib.parse.parse_qs(u.query).get("c", [""])[0]
            body = json.dumps(en_vivo(canal)).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(body)
            return
        rango = self.headers.get("Range")
        ruta = self.translate_path(u.path)
        if rango and os.path.isfile(ruta):  # pedazos de un archivo: el navegador los usa para adelantar audios (música flaite)
            m = re.match(r"bytes=(\d*)-(\d*)", rango); tam = os.path.getsize(ruta)
            if m and (m.group(1) or m.group(2)):
                ini = int(m.group(1)) if m.group(1) else max(0, tam - int(m.group(2)))
                fin = min(int(m.group(2)), tam - 1) if m.group(1) and m.group(2) else tam - 1
                if ini >= tam:
                    self.send_response(416); self.send_header("Content-Range", "bytes */%d" % tam); self.end_headers(); return
                self.send_response(206); self.send_header("Content-Type", self.guess_type(ruta)); self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", "bytes %d-%d/%d" % (ini, fin, tam)); self.send_header("Content-Length", str(fin - ini + 1)); self.end_headers()
                with open(ruta, "rb") as fh:
                    fh.seek(ini); falta = fin - ini + 1
                    while falta > 0:
                        bloque = fh.read(min(65536, falta))
                        if not bloque: break
                        try: self.wfile.write(bloque)
                        except (BrokenPipeError, ConnectionResetError): return
                        falta -= len(bloque)
                return
        super().do_GET()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(SinCache, directory=RAIZ)).serve_forever()
