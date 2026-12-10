// Prolongaciones y caminos de ripio/tierra de los bordes altos de Punta Arenas (investigacion/06_prolongaciones_ripio.md).
// Se carga después de map.js y antes de game.js: parte cada calle candidata donde se acaba la ciudad (pocos edificios
// alrededor) y marca el tramo exterior con r.ripio = "ripio" | "tierra". game.js usa esa marca para el agarre, la rodadura,
// los baches y el polvo; vista3d.js la dibuja sin veredas ni soleras, con huellas, cunetas, cercos y coirón.
(function () {
  const M = window.MAP; if (!M || !M.roads) return;
  const NOMBRE = /^Prolongaci[oó]n (?!Rep[uú]blica)|^Camino (Enap|P[uú]blico|al Santuario)|^Mina Loreto/i;
  const TIERRA = /Mina Loreto|Guillermos|Santuario/i; // tramos altos con barro y turba
  const CEL = 50, grid = new Map(); // centroides de edificios por celda
  for (const b of M.buildings) { let x = 0, z = 0; for (const q of b.p) { x += q[0]; z += q[1]; } x /= b.p.length; z /= b.p.length;
    const k = Math.floor(x / CEL) + "," + Math.floor(z / CEL); grid.set(k, (grid.get(k) || 0) + 1); }
  const dens = (x, z) => { const cx = Math.floor(x / CEL), cz = Math.floor(z / CEL); let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += grid.get((cx + i) + "," + (cz + j)) || 0; return n; };
  const denso = (pts) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 10));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };
  const nuevas = [], info = [];
  for (const r of M.roads) {
    if (!(r.k === "unclassified" || r.k === "residential" || r.k === "tertiary") || r.b) continue;
    const porNombre = NOMBRE.test(r.n || ""); if (!porNombre && r.k !== "unclassified") continue;
    let p = denso(r.p); if (dens(...p[0]) < dens(...p[p.length - 1])) p = p.slice().reverse(); // que parta en el lado urbano
    const rural = p.map(q => dens(q[0], q[1]) < 6); let i0 = -1;
    for (let i = 0; i < p.length; i++) if (rural[i] && rural.slice(i, i + 4).every(Boolean)) { i0 = i; break; }
    if (i0 < 0) continue; const largo = (p.length - i0) * 10; if (!porNombre && largo < 150) continue;
    const tipo = TIERRA.test(r.n || "") ? "tierra" : "ripio";
    if (i0 <= 1) { r.p = p; r.ripio = tipo; info.push([r.n || r.k, largo, tipo]); continue; }
    nuevas.push(Object.assign({}, r, { p: p.slice(i0), ripio: tipo })); r.p = p.slice(0, i0 + 1); info.push([r.n || r.k, largo, tipo]);
  }
  for (const r of nuevas) M.roads.push(r);
  window.CAMINOS_RIPIO = info; // [nombre, metros de ripio, tipo]
})();
