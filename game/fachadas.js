// FACHADAS FOTO-REALISTAS: de una sola foto real de una fachada, genera en canvas los mapas que necesita un
// MeshStandardMaterial para que reaccione bien a la luz, sin modelar nada a mano:
//  - albedo:    la foto, con más contraste (compensa fotos lavadas por el cielo gris de Magallanes).
//  - normal:    sacado de los bordes de la foto con un filtro Sobel sobre la luminancia, así las molduras, cornisas,
//               arcos y columnas de la foto hacen sombra de verdad bajo el sol del juego (en la foto son solo color).
//  - roughness: las zonas oscuras (ventanas, huecos de campana) quedan brillantes como vidrio; lo claro (piedra,
//               estuco) queda mate.
//  - emissive:  las mismas zonas oscuras, en cálido, para que de noche se vean las ventanas encendidas (apagado de
//               día; `actualizarNoche(nivel)` lo sube con CLIMA.noche/encN, igual que las demás luces del juego).
// Si la foto no carga (falta el archivo, error de red), se devuelve un material liso de un color razonable: el
// juego nunca se cae por una foto que falta. `deFoto()` cachea por url: pedirla dos veces no reprocesa la imagen.
export function crearFachadas(THREE) {
  const cache = {}, activos = new Set();
  const cargarImagen = (url) => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = url; });

  function procesar(im, opt) {
    const MAXW = 1024, esc = Math.min(1, MAXW / im.width), w = Math.max(1, Math.round(im.width * esc)), h = Math.max(1, Math.round(im.height * esc));
    const base = document.createElement("canvas"); base.width = w; base.height = h; const g0 = base.getContext("2d"); g0.drawImage(im, 0, 0, w, h);
    const src = g0.getImageData(0, 0, w, h), px = src.data;
    const lum = new Float32Array(w * h); // luminancia 0..1: la usan el Sobel (relieve) y la separación vidrio/piedra
    for (let i = 0, j = 0; i < px.length; i += 4, j++) lum[j] = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;

    // albedo: más contraste y un poco más frío (no reemplaza la gradación de color global del juego, solo compensa
    // que la foto suele venir plana por el cielo nublado)
    const alb = document.createElement("canvas"); alb.width = w; alb.height = h; const ga = alb.getContext("2d");
    { const d = g0.getImageData(0, 0, w, h), p = d.data, cont = opt.contraste ?? 1.16, frio = opt.frio ?? 0.05;
      for (let i = 0; i < p.length; i += 4) { for (let k = 0; k < 3; k++) { const v = (p[i + k] / 255 - 0.5) * cont + 0.5; p[i + k] = Math.max(0, Math.min(255, v * 255)); }
        p[i + 2] = Math.min(255, p[i + 2] + frio * 40); p[i] = Math.max(0, p[i] - frio * 15); } ga.putImageData(d, 0, 0); }

    // normal: Sobel sobre la luminancia; `relieve` más alto = molduras más marcadas
    const nrm = document.createElement("canvas"); nrm.width = w; nrm.height = h; const gn = nrm.getContext("2d"), nd = gn.createImageData(w, h), np = nd.data;
    const fuerza = opt.relieve ?? 2.4, at = (x, y) => lum[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -gx * fuerza, ny = -gy * fuerza, nz = 1, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const o = (y * w + x) * 4; np[o] = (nx * 0.5 + 0.5) * 255; np[o + 1] = (ny * 0.5 + 0.5) * 255; np[o + 2] = (nz * 0.5 + 0.5) * 255; np[o + 3] = 255;
    } gn.putImageData(nd, 0, 0);

    // roughness (vidrio brillante donde está oscuro) + emissive (las mismas ventanas, cálido, para la noche)
    const rug = document.createElement("canvas"); rug.width = w; rug.height = h; const gr = rug.getContext("2d"), rd = gr.createImageData(w, h), rp = rd.data;
    const emi = document.createElement("canvas"); emi.width = w; emi.height = h; const ge = emi.getContext("2d"), ed = ge.createImageData(w, h), ep = ed.data;
    const oscuro = opt.oscuro ?? 0.32;
    for (let j = 0; j < lum.length; j++) { const l = lum[j], vidrio = Math.max(0, Math.min(1, (oscuro - l) / oscuro));
      const o = j * 4, rough = Math.round((0.85 - vidrio * 0.65) * 255); rp[o] = rp[o + 1] = rp[o + 2] = rough; rp[o + 3] = 255;
      const em = Math.round(vidrio * vidrio * 255); ep[o] = em; ep[o + 1] = Math.round(em * 0.72); ep[o + 2] = Math.round(em * 0.35); ep[o + 3] = 255; }
    gr.putImageData(rd, 0, 0); ge.putImageData(ed, 0, 0);
    return { albedo: alb, normal: nrm, roughness: rug, emissive: emi };
  }

  const texDe = (canvas, srgb) => { const t = new THREE.CanvasTexture(canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const respaldo = (opt) => new THREE.MeshStandardMaterial({ color: opt.colorRespaldo || "#cdbfa0", roughness: 0.85 }); // sin foto: color liso, nunca se cae

  function deFoto(url, opt = {}) {
    if (cache[url]) return cache[url];
    const p = cargarImagen(url).then((im) => {
      const { albedo, normal, roughness, emissive } = procesar(im, opt);
      const mat = new THREE.MeshStandardMaterial({ map: texDe(albedo, true), normalMap: texDe(normal, false), roughnessMap: texDe(roughness, false), roughness: 1,
        emissiveMap: texDe(emissive, true), emissive: new THREE.Color(opt.emisivoColor || "#ffd9a0"), emissiveIntensity: 0 });
      mat.normalScale.set(opt.normalScale ?? 1, opt.normalScale ?? 1);
      mat.userData.esFachada = true; mat.userData.aspecto = im.width / im.height; // ancho/alto REAL de la foto (el navegador ya corrigió el giro EXIF): para que quien la use calce el plano sin estirarla
      activos.add(mat); return mat;
    }).catch((e) => { console.warn(`fachada: no cargó "${url}", sigo con color liso`, e); const m = respaldo(opt); return m; });
    cache[url] = p; return p;
  }
  const actualizarNoche = (nivel) => { for (const mat of activos) mat.emissiveIntensity = nivel * 1.4; };
  return { deFoto, actualizarNoche };
}
