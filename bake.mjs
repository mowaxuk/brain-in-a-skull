// Sculpts the brain and the skull and saves them as meshes. Run by hand: node bake.mjs <outdir>
import fs from 'fs'; const out = process.argv[2] || 'static';
const { sqrt, abs, min, max, sin, cos, hypot } = Math, cl = (x, a, b) => min(b, max(a, x));
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }, smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = hypot(a, b, d), k1 = hypot(a / r[0], b / r[1], d / r[2]); return k1 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, a, b, r, r2 = r) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(px - bx * t, py - by * t, pz - bz * t) - (r + (r2 - r) * t); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// folds: many waves of one wavelength in random directions make a brain-like maze
const W = Array.from({ length: 16 }, () => { const u = rnd() * 2 - 1, f = rnd() * 6.2832, r = sqrt(1 - u * u), k = 24 + rnd() * 6; return [r * cos(f) * k, u * k, r * sin(f) * k, rnd() * 6.2832]; });
const maze = (x, y, z) => { let s = 0; for (const w of W) s += cos(x * w[0] + y * w[1] + z * w[2] + w[3]); return s / 2.83; };
const st = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function brain(x, y, z) { const ax = abs(x);
  let d = ell(ax, y, z, [.30, y > .16 ? .16 : .16, 0], [.51, y > .16 ? .66 : .50, 1.07]);
  d = smin(d, ell(ax, y, z, [.44, -.20, .22], [.29, .23, .56]), .10);                        // temporal lobe
  d += .05 * Math.exp(-(((y + .02 - (z - .2) * -.22) / .035) ** 2)) * st(.45, .62, ax) * st(-.45, -.2, z) * st(.95, .7, z);   // the long side groove
  d = smax(d, .022 - ax, .05);
  const h = d < .12 ? st(.03, .55, abs(maze(x, y, z))) : 1; d -= .034 * h - .017;
  let t = h, c = ell(ax, y, z, [.24, -.50, -.62], [.40, .27, .40]); if (c < .1) { const g = st(.05, .8, abs(sin(y * 46 + 2.2 * sin(z * 3.2) + ax * 5))); c -= .016 * g; if (c < d) t = g; }
  let s = cap(x, y, z, [0, -.28, -.16], [0, -.78, -.34], .15, .105); s = smin(s, cap(x, y, z, [0, -.78, -.34], [0, -2.15, -.46], .085, .06), .08); s = smin(s, ell(x, y, z, [0, -.46, -.17], [.2, .15, .17]), .06);
  const b = min(d, c); if (s < b) t = .75; return [min(b, s), t, s < b ? 1 : 0]; }
const arc = (i, n, R) => { const a = (i + .5) / n * 1.42; return [R * sin(a) * 1.0, .74 + (R + .04) * cos(a)]; };
const up = Array.from({ length: 7 }, (_, i) => arc(i, 7, .385)), lo = Array.from({ length: 7 }, (_, i) => arc(i, 7, .355));
function skull(x, y, z) { const X = abs(x);
  let d = ell(X, y, z, [0, .15, -.07], [.97, .96, 1.25]);
  d = smin(d, ell(X, y, z, [0, .10, .80], [.70, .44, .42]), .16);
  d = smax(d, -ell(X, y, z, [1.16, -.10, .72], [.34, .46, .42]), .14);                       // temples
  d = smin(d, cap(X, y, z, [.10, -.10, 1.13], [.58, -.07, .96], .095, .085), .10);            // brow
  d = smin(d, cap(X, y, z, [.64, -.08, .90], [.68, -.50, .80], .075), .08);
  d = smin(d, ell(X, y, z, [0, -.68, .82], [.43, .48, .34]), .10); d = smin(d, ell(X, y, z, [0, -1.0, .80], [.43, .17, .33]), .08);                            // upper jaw
  d = smin(d, cap(X, y, z, [.30, -.60, 1.00], [.68, -.53, .80], .10, .10), .10);              // cheekbone
  d = smin(d, cap(X, y, z, [.70, -.53, .78], [.93, -.46, .34], .062, .05), .06); d = smin(d, cap(X, y, z, [.93, -.46, .34], [.86, -.42, -.06], .05), .06);
  d = smin(d, cap(X, y, z, [0, -.14, 1.16], [0, -.42, 1.27], .075, .055), .07);               // nose bone
  d = smin(d, ell(X, y, z, [.70, -.70, -.20], [.12, .20, .14]), .10);
  d = smax(d, -ell(X, y, z, [.365, -.385, 1.13], [.25, .215, .43]), .05);                     // eye sockets
  d = smax(d, -smin(ell(X, y, z, [.085, -.76, 1.20], [.085, .13, .34]), ell(X, y, z, [0, -.60, 1.20], [.075, .19, .34]), .06), .03);
  d = smax(d, -smax(ell(X, y, z, [0, .1, -.06], [.885, .865, 1.15]), -(y + .07 + 1.3 * (.78 - z)) * .61, .06), .03);                         // hollow for the brain
  d = smax(d, -cap(X, y, z, [0, -.5, -.3], [0, -1.2, -.4], .2), .04);
  for (const t of up) d = min(d, smin(cap(X, y, z, [t[0], -1.02, t[1]], [t[0], -1.17, t[1] + .01], .039, .034), d, .015));
  let j = cap(X, y, z, [.05, -1.60, 1.02], [.62, -1.36, .28], .125, .11);                     // lower jaw
  j = smin(j, cap(X, y, z, [.62, -1.36, .28], [.80, -.62, .06], .10, .07), .10); j = smin(j, cap(X, y, z, [.64, -1.22, .28], [.74, -.84, .22], .13, .06), .12);
  j = smin(j, ell(X, y, z, [0, -1.64, 1.06], [.20, .12, .13]), .10); j = smin(j, cap(X, y, z, [.0, -1.46, 1.04], [.34, -1.42, .84], .08), .10);
  for (const t of lo) j = min(j, smin(cap(X, y, z, [t[0], -1.265, t[1]], [t[0], -1.40, t[1]], .033, .037), j, .015));
  d = min(d, j);
  if (y < -.85 && z < .2) for (let i = 0; i < 6; i++) { const cy = -1.03 - i * .215, cz = -.30 - .03 * i + .05 * sin(i * .8);   // neck bones
    let v = ell(X, y, z, [0, cy, cz + .07], [.205, .082, .15]); v = smin(v, cap(X, y, z, [.14, cy, cz - .05], [.30, cy - .02, cz - .06], .055), .05); v = smin(v, cap(X, y, z, [0, cy - .01, cz - .17], [0, cy - .07, cz - .40], .05, .045), .06); v = smin(v, cap(X, y, z, [.17, cy, cz - .06], [.0, cy, cz - .19], .045), .04); d = min(d, v); }
  return [d, 1, 0]; }
function mesh(f, lo, hi, s, name) { const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / s) + 1), [nx, ny, nz] = n, g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[id(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s)[0];
  const vi = new Int32Array(g.length).fill(-1), P = [], H = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0, c = 0, p = [0, 0, 0]; const v = []; for (let q = 0; q < 8; q++) { v[q] = g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m++; } if (!m || m === 8) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const t = v[a] / (v[a] - v[a | b]); p[0] += (a & 1) + (b === 1 ? t : 0); p[1] += (a >> 1 & 1) + (b === 2 ? t : 0); p[2] += (a >> 2) + (b === 4 ? t : 0); c++; }
    const q = [lo[0] + (i + p[0] / c) * s, lo[1] + (j + p[1] / c) * s, lo[2] + (k + p[2] / c) * s]; vi[id(i, j, k)] = P.length / 3; P.push(...q); const r = f(...q); H.push(r[2] ? 255 : Math.round(r[1] * 250)); }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = g[id(i, j, k)] < 0;
    for (const [e, u, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (a === g[id(i + e[0], j + e[1], k + e[2])] < 0) continue; const c = (p, q) => vi[id(i - p * u[0] - q * w[0], j - p * u[1] - q * w[1], k - p * u[2] - q * w[2])], A = c(1, 1), B = c(0, 1), C = c(0, 0), D = c(1, 0); if (min(A, B, C, D) < 0) continue; a ? I.push(A, B, C, A, C, D) : I.push(A, C, B, A, D, C); } }
  const nv = P.length / 3, b = Buffer.alloc(8 + nv * 8 + I.length * 4); b.writeUInt32LE(nv, 0); b.writeUInt32LE(I.length, 4); P.forEach((v, q) => b.writeInt16LE(Math.round(v * 10000), 8 + q * 2)); H.forEach((v, q) => b.writeUInt8(v, 8 + nv * 6 + q)); I.forEach((v, q) => b.writeUInt32LE(v, 8 + nv * 8 + q * 4));
  fs.writeFileSync(`${out}/${name}.bin`, b); console.log(name, nv, 'points', I.length / 3, 'faces', b.length >> 10, 'KB'); }
const which = process.argv[3];
if (which !== 'skull') mesh(brain, [-.95, -2.3, -1.2], [.95, .95, 1.2], .0185, 'brain');
if (which !== 'brain') mesh(skull, [-1.1, -2.45, -1.45], [1.1, 1.2, 1.42], .0245, 'skull');
