/* VowCraft — keepsake objects in real 3D (three.js r160, MIT licence).
   Every object is built from code — no cut-up photos — so lids, walls, ribbons
   and the card move exactly like the real thing. */
import * as THREE from './vendor/three/three.module.min.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eo3 = (t) => 1 - Math.pow(1 - t, 3);
const eob = (t, s = 1.3) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const smooth = (t) => t * t * (3 - 2 * t);
function rng(seed) {
  let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/* ---------------------------------------------------------------
   Textures painted on canvas
   --------------------------------------------------------------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { srgb = true, rep = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function grain(g, w, h, amt, seed) {
  const id = g.getImageData(0, 0, w, h), d = id.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
}
// bookbinding linen, optionally with a tone-on-tone embossed flower pattern
function linenMaps(base, seed, motif) {
  const S = 512, [c, g] = cnv(S, S), [cb, gb] = cnv(S, S), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 2) { const a = r() * 0.07; g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, 0, 1, S); gb.fillStyle = `rgba(255,255,255,${a * 2.4})`; gb.fillRect(x, 0, 1, S); }
  for (let y = 0; y < S; y += 2) { const a = r() * 0.06; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, y, S, 1); gb.fillStyle = `rgba(0,0,0,${a * 2.4})`; gb.fillRect(0, y, S, 1); }
  if (motif) {
    const flower = (gg, x, y, s, col) => {
      gg.fillStyle = col;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; gg.beginPath(); gg.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.44, s * 0.25, a, 0, Math.PI * 2); gg.fill(); }
      gg.beginPath(); gg.arc(x, y, s * 0.2, 0, Math.PI * 2); gg.fill();
    };
    const step = S / 4;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const x = i * step + (j % 2) * step / 2, y = j * step;
      flower(g, x, y, 15, 'rgba(255,255,255,0.13)');
      flower(gb, x, y, 15, 'rgba(255,255,255,0.6)');
    }
  }
  grain(g, S, S, 10, seed + 1); grain(gb, S, S, 26, seed + 2);
  return { map: tex(c, { rep: [2, 2] }), bump: tex(cb, { srgb: false, rep: [2, 2] }) };
}
// cedar wood: grain, a couple of knots and (optionally) a carved panel with a rosette
function woodMaps(seed, { panel = false, light = false } = {}) {
  const Wd = 1024, Hd = 512, [c, g] = cnv(Wd, Hd), [cb, gb] = cnv(Wd, Hd), r = rng(seed);
  const grd = g.createLinearGradient(0, 0, 0, Hd);
  if (light) { grd.addColorStop(0, '#e2b483'); grd.addColorStop(1, '#d39d68'); }
  else { grd.addColorStop(0, '#9c5734'); grd.addColorStop(0.5, '#a9623b'); grd.addColorStop(1, '#8e4c2d'); }
  g.fillStyle = grd; g.fillRect(0, 0, Wd, Hd);
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, Wd, Hd);
  for (let k = 0; k < 170; k++) {
    const y0 = r() * Hd, amp = 2 + r() * 7, f = 0.002 + r() * 0.006, ph = r() * 6.28, dark = r() < 0.55, lw = 0.6 + r() * 2.6, a = 0.08 + r() * 0.2;
    const path = (gg) => { gg.beginPath(); for (let x = -12; x <= Wd + 12; x += 12) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * 0.013 + ph * 2) * 1.4; if (x < 0) gg.moveTo(x, y); else gg.lineTo(x, y); } };
    g.strokeStyle = dark ? `rgba(${light ? '120,70,30' : '70,30,14'},${a})` : `rgba(${light ? '250,215,170' : '205,135,90'},${a * 0.7})`;
    g.lineWidth = lw; path(g); g.stroke();
    gb.strokeStyle = dark ? `rgba(0,0,0,${a * 1.6})` : `rgba(255,255,255,${a})`; gb.lineWidth = lw; path(gb); gb.stroke();
  }
  for (let k = 0; k < 2; k++) {
    const x = 160 + r() * 700, y = 70 + r() * 370;
    for (let q = 9; q > 0; q--) { g.strokeStyle = `rgba(60,25,10,${0.06 + q * 0.012})`; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, q * 7, q * 2.4, 0, 0, Math.PI * 2); g.stroke(); }
  }
  if (panel) {
    // carved inset panel and a rosette (raised edges in the bump map, darker grooves in colour)
    const rr = (gg, x, y, w, h, rad) => { gg.beginPath(); gg.moveTo(x + rad, y); gg.arcTo(x + w, y, x + w, y + h, rad); gg.arcTo(x + w, y + h, x, y + h, rad); gg.arcTo(x, y + h, x, y, rad); gg.arcTo(x, y, x + w, y, rad); gg.closePath(); };
    const m = 46;
    g.strokeStyle = 'rgba(55,22,8,.55)'; g.lineWidth = 5; rr(g, m, m, Wd - 2 * m, Hd - 2 * m, 18); g.stroke();
    g.strokeStyle = 'rgba(235,170,120,.35)'; g.lineWidth = 2; rr(g, m + 4, m + 4, Wd - 2 * m - 8, Hd - 2 * m - 8, 16); g.stroke();
    gb.strokeStyle = '#1a1a1a'; gb.lineWidth = 7; rr(gb, m, m, Wd - 2 * m, Hd - 2 * m, 18); gb.stroke();
    gb.strokeStyle = '#e0e0e0'; gb.lineWidth = 3; rr(gb, m + 6, m + 6, Wd - 2 * m - 12, Hd - 2 * m - 12, 14); gb.stroke();
    const cx = Wd / 2, cy = Hd * 0.56;
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      [[g, 'rgba(60,24,8,.45)', 'rgba(240,180,130,.25)'], [gb, '#2a2a2a', '#d8d8d8']].forEach(([gg, dk, lt]) => {
        gg.save(); gg.translate(cx, cy); gg.rotate(a);
        gg.fillStyle = lt; gg.beginPath(); gg.ellipse(0, -46, 15, 40, 0, 0, Math.PI * 2); gg.fill();
        gg.strokeStyle = dk; gg.lineWidth = 3; gg.stroke(); gg.restore();
      });
    }
    [[g, 'rgba(60,24,8,.5)'], [gb, '#202020']].forEach(([gg, col]) => { gg.strokeStyle = col; gg.lineWidth = 4; gg.beginPath(); gg.arc(cx, cy, 98, 0, Math.PI * 2); gg.stroke(); gg.beginPath(); gg.arc(cx, cy, 16, 0, Math.PI * 2); gg.stroke(); });
  }
  grain(g, Wd, Hd, 8, seed + 3); grain(gb, Wd, Hd, 20, seed + 4);
  return { map: tex(c), bump: tex(cb, { srgb: false }) };
}
// terracotta with a hand-painted olive garland and a Greek-key band
function terracottaMaps(seed, band) {
  const Wd = 2048, Hd = 1024, [c, g] = cnv(Wd, Hd), [cb, gb] = cnv(Wd, Hd), r = rng(seed);
  g.fillStyle = '#b8603d'; g.fillRect(0, 0, Wd, Hd);
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, Wd, Hd);
  for (let k = 0; k < 90; k++) { // soft firing blotches
    const x = r() * Wd, y = r() * Hd, rad = 40 + r() * 180, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = r() < 0.5 ? '214,130,90' : '140,62,35';
    gr.addColorStop(0, `rgba(${col},${0.08 + r() * 0.12})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let y = 0; y < Hd; y += 3) { const a = r() * 0.05; g.fillStyle = `rgba(80,30,10,${a})`; g.fillRect(0, y, Wd, 1); gb.fillStyle = `rgba(0,0,0,${a * 3})`; gb.fillRect(0, y, Wd, 1); }
  for (let k = 0; k < 2600; k++) { const x = r() * Wd, y = r() * Hd, s = 0.6 + r() * 1.8; g.fillStyle = r() < 0.5 ? 'rgba(60,25,10,.35)' : 'rgba(240,200,160,.35)'; g.fillRect(x, y, s, s); }
  const Y = (v) => (1 - v) * Hd, cream = '#f3e6cf', creamB = '#e9d6b4';
  // garland band
  const y0 = Y(band.v1), y1 = Y(band.v0), mid = (y0 + y1) / 2, bh = y1 - y0;
  g.fillStyle = cream; g.fillRect(0, y0 - 6, Wd, 3); g.fillRect(0, y1 + 3, Wd, 3);
  gb.fillStyle = '#9a9a9a'; gb.fillRect(0, y0 - 6, Wd, 3); gb.fillRect(0, y1 + 3, Wd, 3);
  const waves = 10, stemAt = (x) => mid + Math.sin(x / Wd * waves * Math.PI * 2) * bh * 0.16;
  g.strokeStyle = creamB; g.lineWidth = 3.2; g.beginPath();
  for (let x = 0; x <= Wd; x += 6) { const y = stemAt(x); if (!x) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  const leaves = waves * 9;
  for (let k = 0; k < leaves; k++) {
    const x = (k + 0.5) / leaves * Wd, y = stemAt(x), up = k % 2 ? 1 : -1, ang = up * (0.7 + r() * 0.25) - 0.25;
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = k % 3 ? cream : '#dfe2c7';
    g.beginPath(); g.ellipse(0, up * -bh * 0.17, bh * 0.07, bh * 0.2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    if (k % 3 === 1) { g.fillStyle = '#4b3b2b'; g.beginPath(); g.arc(x + 8, y + up * bh * 0.14, bh * 0.045, 0, Math.PI * 2); g.fill(); }
  }
  // Greek key under the shoulder
  if (band.k0 != null) {
    const ky0 = Y(band.k1), ky1 = Y(band.k0), kh = ky1 - ky0, n = 26, w = Wd / n;
    g.strokeStyle = cream; g.lineWidth = Math.max(2.5, kh * 0.12);
    for (let k = 0; k < n; k++) {
      const x = k * w; g.beginPath();
      g.moveTo(x, ky1); g.lineTo(x, ky0); g.lineTo(x + w * 0.75, ky0); g.lineTo(x + w * 0.75, ky0 + kh * 0.7); g.lineTo(x + w * 0.3, ky0 + kh * 0.7);
      g.lineTo(x + w * 0.3, ky0 + kh * 0.38); g.lineTo(x + w * 0.5, ky0 + kh * 0.38); g.stroke();
    }
    g.fillStyle = cream; g.fillRect(0, ky1 + 4, Wd, 2.5);
  }
  grain(g, Wd, Hd, 7, seed + 5); grain(gb, Wd, Hd, 22, seed + 6);
  return { map: tex(c), bump: tex(cb, { srgb: false }) };
}
function liningTex(velvet, frame) {
  const Wd = 512, Hd = 320, [c, g] = cnv(Wd, Hd);
  g.fillStyle = frame; g.fillRect(0, 0, Wd, Hd);
  g.fillStyle = velvet; g.fillRect(26, 26, Wd - 52, Hd - 52);
  g.strokeStyle = 'rgba(214,170,96,.85)'; g.lineWidth = 3; g.strokeRect(34, 34, Wd - 68, Hd - 68);
  grain(g, Wd, Hd, 14, 77);
  return tex(c);
}
function petalTex() {
  const S = 256, [c, g] = cnv(S, S);
  g.translate(S / 2, S * 0.97);
  const path = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-S * 0.5, -S * 0.22, -S * 0.44, -S * 0.82, -S * 0.12, -S * 0.9); g.quadraticCurveTo(0, -S * 0.82, S * 0.12, -S * 0.9); g.bezierCurveTo(S * 0.44, -S * 0.82, S * 0.5, -S * 0.22, 0, 0); g.closePath(); };
  const gr = g.createLinearGradient(0, 0, 0, -S * 0.9); gr.addColorStop(0, '#d8c2c2'); gr.addColorStop(0.35, '#ffffff'); gr.addColorStop(1, '#f6eeee');
  path(); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(150,100,110,.12)'; g.lineWidth = 1.2;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(k * 14, -S * 0.45, k * 26, -S * 0.82); g.stroke(); }
  return tex(c);
}
function flakeTex(seed) {
  const S = 128, [c, g] = cnv(S, S), r = rng(seed);
  g.fillStyle = '#fff'; g.beginPath();
  const n = 9; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rad = S * (0.28 + r() * 0.2); g.lineTo(S / 2 + Math.cos(a) * rad, S / 2 + Math.sin(a) * rad); }
  g.closePath(); g.fill();
  return tex(c, { srgb: false });
}
function leafTex() {
  const Wd = 96, Hd = 256, [c, g] = cnv(Wd, Hd);
  const gr = g.createLinearGradient(0, 0, Wd, 0); gr.addColorStop(0, '#d9dcc4'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#c9ceb0');
  g.fillStyle = gr; g.beginPath(); g.moveTo(Wd / 2, 4); g.bezierCurveTo(Wd * 1.02, Hd * 0.3, Wd * 0.9, Hd * 0.75, Wd / 2, Hd - 4); g.bezierCurveTo(Wd * 0.1, Hd * 0.75, -Wd * 0.02, Hd * 0.3, Wd / 2, 4); g.fill();
  g.strokeStyle = 'rgba(90,100,70,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Wd / 2, 10); g.lineTo(Wd / 2, Hd - 10); g.stroke();
  return tex(c);
}
function dimpleTex() {
  const S = 256, [c, g] = cnv(S, S), r = rng(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 1400; k++) { const x = r() * S, y = r() * S, rad = 1 + r() * 2.2; g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); }
  return tex(c, { srgb: false, rep: [3, 2] });
}
function radialTex(stops, S = 256) {
  const [c, g] = cnv(S, S), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return tex(c);
}
// what the top of a full box looks like: hundreds of petals / fruit / shavings
function heapTex(kind, seed) {
  const S = 512, [c, g] = cnv(S, S), r = rng(seed);
  const K = {
    rose: { base: '#5a1a26', cols: ['#f3c9c5', '#e8a9aa', '#d98289', '#f6e2d6', '#c45d6e', '#efb9b4'], gold: 0.12 },
    ivory: { base: '#18265f', cols: ['#f6efe2', '#efe3cf', '#fff9ee', '#e8dcc4', '#f3e9d8'], gold: 0.3 },
    citrus: { base: '#3b2416' },
    forest: { base: '#2c1d12' }
  }[kind];
  g.fillStyle = K.base; g.fillRect(0, 0, S, S);
  const petal = (x, y, s, a, col) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const gr = g.createLinearGradient(0, -s, 0, s); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s * 0.62, s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = gr; g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.restore();
  };
  if (kind === 'rose' || kind === 'ivory') {
    for (let k = 0; k < 900; k++) petal(r() * S, r() * S, 9 + r() * 14, r() * 6.3, K.cols[(r() * K.cols.length) | 0]);
    for (let k = 0; k < 900 * K.gold; k++) {
      const x = r() * S, y = r() * S, s = 3 + r() * 6; g.fillStyle = r() < 0.5 ? '#e7c574' : '#c99a3d';
      g.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.28; g.lineTo(x + Math.cos(a) * s * (0.6 + r() * 0.6), y + Math.sin(a) * s * (0.6 + r() * 0.6)); } g.fill();
    }
  } else if (kind === 'citrus') {
    for (let k = 0; k < 260; k++) {
      const x = r() * S, y = r() * S, t = r();
      if (t < 0.45) { g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = ['#6f7c4a', '#8b9a63', '#a3ab7c'][(r() * 3) | 0]; g.beginPath(); g.ellipse(0, 0, 5, 17, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      else if (t < 0.85) { const rad = 14 + r() * 8, gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 1, x, y, rad); gr.addColorStop(0, '#fff3a6'); gr.addColorStop(0.5, '#f2c12e'); gr.addColorStop(1, '#b88410'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad * 1.15, rad, r() * 3, 0, Math.PI * 2); g.fill(); }
      else { const rad = 11 + r() * 5, gr = g.createRadialGradient(x - 3, y - 3, 1, x, y, rad); gr.addColorStop(0, '#8a5277'); gr.addColorStop(1, '#3b1630'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); }
    }
  } else {
    for (let k = 0; k < 420; k++) {
      const x = r() * S, y = r() * S, t = r();
      if (t < 0.75) { g.strokeStyle = ['#e7b884', '#d59a62', '#f1cfa0', '#c4844e'][(r() * 4) | 0]; g.lineWidth = 3 + r() * 4; g.beginPath(); const rad = 6 + r() * 10, a0 = r() * 6.3; g.arc(x, y, rad, a0, a0 + 3.5 + r() * 2); g.stroke(); }
      else if (t < 0.93) { g.strokeStyle = '#4f6b3d'; g.lineWidth = 1.6; const a = r() * 6.3, l = 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); for (let q = 0; q < 6; q++) { const px = x + Math.cos(a) * l * q / 6, py = y + Math.sin(a) * l * q / 6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 1) * 6, py + Math.sin(a + 1) * 6); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 1) * 6, py + Math.sin(a - 1) * 6); g.stroke(); } }
      else { g.fillStyle = '#f3ecdc'; g.beginPath(); g.arc(x, y, 4 + r() * 3, 0, Math.PI * 2); g.fill(); }
    }
  }
  grain(g, S, S, 10, seed + 9);
  return tex(c);
}

/* ---------------------------------------------------------------
   Geometry helpers
   --------------------------------------------------------------- */
// a flat band that follows a curve (ribbons, bow loops, wood shavings)
function strip(pts, width, wdir) {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [], tan = V(), w = V();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], u = i / (n - 1), p = pts[i];
    tan.subVectors(b, a).normalize();
    w.copy(wdir(i, u, tan)); w.addScaledVector(tan, -w.dot(tan)).normalize();
    const hw = (typeof width === 'function' ? width(u) : width) / 2;
    pos.set([p.x + w.x * hw, p.y + w.y * hw, p.z + w.z * hw, p.x - w.x * hw, p.y - w.y * hw, p.z - w.z * hw], i * 6);
    uv.set([u, 1, u, 0], i * 4);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ZDIR = () => V(0, 0, 1);
const FLAT = (i, u, t) => V(t.z, 0, -t.x);
function merge(geos) { // tiny merge for non-indexed / indexed position+normal+uv geometries
  const P = [], N = [], U = [], I = []; let off = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) I.push(i + off);
    off += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); return g;
}
function bend(g, fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + fn(p.getX(i), p.getY(i))); g.computeVertexNormals(); return g; }

function makeBow(mat, s) {
  const g = new THREE.Group();
  const loop = (side, k = 1, w = 0.11) => {
    const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(side * 0.08 * k, 0.085 * k, 0), V(side * 0.19 * k, 0.125 * k, 0), V(side * 0.29 * k, 0.095 * k, 0), V(side * 0.3 * k, 0.03 * k, 0), V(side * 0.19 * k, -0.002, 0), V(side * 0.07 * k, 0.004, 0)], true, 'centripetal');
    const m = new THREE.Mesh(strip(c.getPoints(90), w, ZDIR), mat);
    m.rotation.set(-0.28, side * 0.42, -side * 0.06); m.castShadow = true; return m;
  };
  const tail = (side) => {
    const c = new THREE.CatmullRomCurve3([V(0, 0.008, 0), V(side * 0.05, -0.012, 0.07), V(side * 0.1, -0.021, 0.17), V(side * 0.15, -0.0235, 0.29)]);
    const m = new THREE.Mesh(strip(c.getPoints(36), (u) => (u > 0.9 ? lerp(0.095, 0.03, (u - 0.9) / 0.1) : 0.095), FLAT), mat);
    m.castShadow = true; return m;
  };
  const knot = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.055, 0.105, 2, 0.022), mat);
  knot.position.y = 0.018; knot.castShadow = true;
  g.add(loop(1), loop(-1), loop(1, 0.72, 0.085), loop(-1, 0.72, 0.085), tail(1), tail(-1), knot);
  g.scale.setScalar(s);
  return g;
}

/* ---------------------------------------------------------------
   Objects
   --------------------------------------------------------------- */
const rb = (w, h, d, mats, r = 0.006) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mats); m.castShadow = true; m.receiveShadow = true; return m; };
const six = (M, o) => [o.px || M.outer, o.nx || M.outer, o.py || M.outer, o.ny || M.outer, o.pz || M.outer, o.nz || M.outer];

// open box: base + four walls hinged at their outer bottom edge (so they can fold open)
function boxBody(body, d, M) {
  const { W, H, D, t, rw } = d, walls = [];
  const base = rb(W - 2 * t + 0.002, t, D - 2 * t + 0.002, six(M, { py: M.inner })); base.position.y = t / 2; body.add(base);
  const r = Math.min(0.006, t * 0.3), rt = 0.003;
  const defs = [
    ['x', 1, V(0, 0, D / 2), [W, H, t], V(0, H / 2, -t / 2), { pz: M.outer, nz: M.inner, py: M.edge }, V(0, H / 2, rt / 2), [rw, H - 0.004, rt]],
    ['x', -1, V(0, 0, -D / 2), [W, H, t], V(0, H / 2, t / 2), { nz: M.outer, pz: M.inner, py: M.edge }, V(0, H / 2, -rt / 2), [rw, H - 0.004, rt]],
    ['z', 1, V(-W / 2, 0, 0), [t, H, D - 2 * t], V(t / 2, H / 2, 0), { nx: M.outer, px: M.inner, py: M.edge }, V(-rt / 2, H / 2, 0), [rt, H - 0.004, rw]],
    ['z', -1, V(W / 2, 0, 0), [t, H, D - 2 * t], V(-t / 2, H / 2, 0), { px: M.outer, nx: M.inner, py: M.edge }, V(rt / 2, H / 2, 0), [rt, H - 0.004, rw]]
  ];
  for (const [axis, sign, pp, size, off, faces, rpos, rsize] of defs) {
    const piv = new THREE.Group(); piv.position.copy(pp); piv.userData = { axis, sign };
    const m = rb(size[0], size[1], size[2], six(M, faces), r); m.position.copy(off); piv.add(m);
    if (M.ribbon && rw) { const rib = new THREE.Mesh(new THREE.BoxGeometry(...rsize), M.ribbon); rib.position.copy(rpos); rib.castShadow = true; piv.add(rib); }
    body.add(piv); walls.push(piv);
  }
  return walls;
}
function heapMesh(w, d, mat, round) {
  let g;
  if (round) { g = new THREE.CircleGeometry(w, 48); g.rotateX(-Math.PI / 2); }
  else { g = new THREE.PlaneGeometry(w, d, 18, 18); g.rotateX(-Math.PI / 2); }
  const p = g.attributes.position, r = rng(3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const k = round ? Math.max(0, 1 - (x * x + z * z) / (w * w)) : Math.max(0, 1 - Math.pow(2 * x / w, 2)) * Math.max(0, 1 - Math.pow(2 * z / d, 2));
    p.setY(i, 0.05 * Math.pow(k, 0.55) + (k > 0.02 ? (r() - 0.5) * 0.008 : 0));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

function buildBox(d, M, opt) {
  const { W, H, D, t, lidH, gap, rw } = d;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const walls = boxBody(body, d, M);
  if (M.trim) { // gold line around the foot of the box
    const tt = 0.008;
    [[V(0, tt / 2, D / 2 + tt / 2), [W + tt * 2, tt, tt]], [V(0, tt / 2, -D / 2 - tt / 2), [W + tt * 2, tt, tt]], [V(-W / 2 - tt / 2, tt / 2, 0), [tt, tt, D]], [V(W / 2 + tt / 2, tt / 2, 0), [tt, tt, D]]]
      .forEach(([p, s]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), M.trim); m.position.copy(p); body.add(m); });
  }
  const lid = new THREE.Group(); root.add(lid);
  const LW = W + 2 * (gap + t), LD = D + 2 * (gap + t), li = M.lidInner || M.inner, r = Math.min(0.006, t * 0.3);
  const top = rb(LW, t, LD, six(M, { ny: li })); top.position.y = t / 2; lid.add(top);
  [[[LW, lidH, t], V(0, t - lidH / 2, LD / 2 - t / 2), { nz: li }], [[LW, lidH, t], V(0, t - lidH / 2, -LD / 2 + t / 2), { pz: li }],
    [[t, lidH, LD - 2 * t], V(-LW / 2 + t / 2, t - lidH / 2, 0), { px: li }], [[t, lidH, LD - 2 * t], V(LW / 2 - t / 2, t - lidH / 2, 0), { nx: li }]]
    .forEach(([s, p, f]) => { const m = rb(s[0], s[1], s[2], six(M, f), r); m.position.copy(p); lid.add(m); });
  if (M.ribbon) {
    const rt = 0.003, add = (s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), M.ribbon); m.position.copy(p); m.castShadow = true; lid.add(m); };
    add([LW + 0.006, rt, rw], V(0, t + rt / 2, 0));
    add([rw, rt, LD + 0.006], V(0, t + rt / 2 + 0.0006, 0));
    add([rw, lidH, rt], V(0, t - lidH / 2, LD / 2 + rt / 2)); add([rw, lidH, rt], V(0, t - lidH / 2, -LD / 2 - rt / 2));
    add([rt, lidH, rw], V(-LW / 2 - rt / 2, t - lidH / 2, 0)); add([rt, lidH, rw], V(LW / 2 + rt / 2, t - lidH / 2, 0));
    const bow = makeBow(M.bow || M.ribbon, Math.min(LW, LD) * 0.95); bow.position.y = t + 0.024; bow.rotation.y = opt.bowYaw || 0; lid.add(bow);
  }
  if (M.trim) {
    const tt = 0.0075, add = (s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), M.trim); m.position.copy(p); lid.add(m); };
    for (const y of [t, t - lidH + tt / 2]) {
      add([LW + tt, tt, tt], V(0, y, LD / 2)); add([LW + tt, tt, tt], V(0, y, -LD / 2));
      add([tt, tt, LD + tt], V(-LW / 2, y, 0)); add([tt, tt, LD + tt], V(LW / 2, y, 0));
    }
  }
  const iw = W - 2 * t - 0.008, id = D - 2 * t - 0.008;
  const heap = heapMesh(iw, id, M.heap); body.add(heap);
  return {
    root, body, lid, walls, heap, kind: 'box',
    dims: { W, H, D, t, iw, id, top: H, floor: t, fill: H * opt.fill, round: false },
    frames: (() => {
      const [hx, hy, hz] = opt.hover.p, tiltUp = (LD / 2) * Math.sin(Math.abs(opt.hover.r[0]));
      const reach = opt.finale === 'unfold' ? Math.max(0.92, W / 2 + H * Math.sin(1.22) * 0.92) : 0.92;
      return [
        { min: [Math.min(-W / 2, hx - LW / 2), 0, Math.min(-D / 2, hz - LD / 2)], max: [Math.max(W / 2, hx + LW / 2), hy + t + 0.13 + tiltUp, Math.max(D / 2, hz + LD / 2)] },
        { min: [-0.92, -0.06, -0.92], max: [0.92, H + t + 0.16, 0.92] },
        { min: [-reach, -0.06, -reach], max: [reach, opt.finale === 'unfold' ? H * 0.5 : H + 0.05, reach] }
      ];
    })()
  };
}

function buildChest(d, M) {
  const { W, H, D, t } = d;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  boxBody(body, { ...d, rw: 0 }, M);
  const brass = M.brass, add = (geo, p, parent = body, rot) => { const m = new THREE.Mesh(geo, brass); m.position.copy(p); if (rot) m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(new THREE.BoxGeometry(0.06, H - 0.006, 0.006), V(sx * (W / 2 - 0.03), H / 2, sz * (D / 2 + 0.003)));
    add(new THREE.BoxGeometry(0.006, H - 0.006, 0.06), V(sx * (W / 2 + 0.003), H / 2, sz * (D / 2 - 0.03)));
  }
  add(new RoundedBoxGeometry(0.11, 0.12, 0.012, 2, 0.004), V(0, H - 0.07, D / 2 + 0.006));
  const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 20), new THREE.MeshStandardMaterial({ color: 0x1a120a, roughness: 0.6 }));
  kh.rotation.x = Math.PI / 2; kh.position.set(0, H - 0.085, D / 2 + 0.0135); body.add(kh);
  const hg = new THREE.TorusGeometry(0.06, 0.009, 10, 28, Math.PI); hg.rotateZ(Math.PI); hg.rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) {
    add(hg, V(sx * (W / 2 + 0.014), H * 0.66, 0));
    add(new THREE.BoxGeometry(0.008, 0.04, 0.03), V(sx * (W / 2 + 0.004), H * 0.66, -0.06));
    add(new THREE.BoxGeometry(0.008, 0.04, 0.03), V(sx * (W / 2 + 0.004), H * 0.66, 0.06));
  }
  // curved lid on a hinge along the back edge
  const R = D / 2, k = 0.6, hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); root.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, D / 2); hinge.add(lid);
  const cg = new THREE.CylinderGeometry(R, R, W, 56, 1, false, 0, Math.PI); cg.rotateZ(Math.PI / 2); cg.scale(1, k, 1);
  const dome = new THREE.Mesh(cg, [M.dome, M.outerPlain, M.outerPlain]); dome.castShadow = true; dome.receiveShadow = true; lid.add(dome);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.lidLining || M.inner); under.rotation.x = Math.PI / 2; under.position.y = 0.001; lid.add(under);
  for (const x of [-W * 0.33, W * 0.33]) {
    const bg = new THREE.CylinderGeometry(R * 1.01, R * 1.01, 0.05, 56, 1, true, 0, Math.PI); bg.rotateZ(Math.PI / 2); bg.scale(1, k, 1);
    add(bg, V(x, 0, 0), lid).material = brass;
  }
  add(new RoundedBoxGeometry(0.075, 0.1, 0.012, 2, 0.004), V(0, -0.025, D / 2 + 0.008), lid);
  const iw = W - 2 * t - 0.008, id = D - 2 * t - 0.008;
  const heap = heapMesh(iw, id, M.heap); body.add(heap);
  return {
    root, body, hinge, lid, walls: [], heap, kind: 'chest',
    dims: { W, H, D, t, iw, id, top: H, floor: t, fill: H * 0.62, round: false },
    frames: [
      { min: [-W / 2 - 0.03, 0, -D / 2 - 0.36], max: [W / 2 + 0.03, H + D * 0.98, D / 2 + 0.03] },
      { min: [-0.92, -0.06, -0.92], max: [0.92, H + R * k + 0.02, 0.92] },
      { min: [-0.92, -0.06, -0.92], max: [0.92, H + D * 0.98, 0.92] }
    ]
  };
}

function lathe(points, segs = 72) { return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs); }
function resample(pts, n) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  return c.getSpacedPoints(n).map((p) => [Math.max(0, p.x), p.y]);
}
function buildUrn(M, seed) {
  const outer = [[0.0, 0.0], [0.2, 0.0], [0.245, 0.006], [0.252, 0.026], [0.215, 0.052], [0.206, 0.078], [0.25, 0.12], [0.34, 0.19], [0.43, 0.29], [0.49, 0.41], [0.505, 0.51], [0.488, 0.61], [0.44, 0.69], [0.385, 0.75], [0.352, 0.79], [0.348, 0.82], [0.366, 0.845], [0.378, 0.866], [0.372, 0.88]];
  const inner = [[0.348, 0.884], [0.326, 0.874], [0.318, 0.84], [0.33, 0.79], [0.38, 0.73], [0.43, 0.65], [0.452, 0.55], [0.43, 0.4], [0.33, 0.24], [0.18, 0.15], [0.0, 0.13]];
  const op = resample(outer, 120), ip = resample(inner, 40), prof = [...op, ...ip], n = prof.length;
  // v (0 bottom … 1 top of the profile) of the painted bands
  const vAt = (y) => { let best = 0, bd = 9; for (let j = 0; j < op.length; j++) { const dd = Math.abs(op[j][1] - y); if (dd < bd) { bd = dd; best = j; } } return best / (n - 1); };
  const maps = terracottaMaps(seed, { v0: vAt(0.42), v1: vAt(0.6), k0: vAt(0.665), k1: vAt(0.705) });
  const mat = new THREE.MeshStandardMaterial({ map: maps.map, bumpMap: maps.bump, bumpScale: 1.2, roughness: 0.82, vertexColors: true });
  const g = lathe(prof, 96), cols = [], P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const j = i % n, sh = j < op.length ? 1 : lerp(0.5, 0.16, (j - op.length) / ip.length); cols.push(sh, sh, sh); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const urn = new THREE.Mesh(g, mat); urn.castShadow = true; urn.receiveShadow = true; body.add(urn);
  const top = 0.884;
  const lid = new THREE.Group(); lid.position.y = top; root.add(lid);
  const lp = resample([[0.0, 0.215], [0.045, 0.21], [0.068, 0.19], [0.05, 0.168], [0.065, 0.145], [0.14, 0.128], [0.25, 0.1], [0.34, 0.06], [0.39, 0.024], [0.395, 0.004], [0.37, -0.004], [0.322, -0.006], [0.312, -0.034], [0.0, -0.036]], 70);
  const lm = new THREE.MeshStandardMaterial({ map: maps.map, bumpMap: maps.bump, bumpScale: 1.2, roughness: 0.8, side: THREE.DoubleSide });
  const lidMesh = new THREE.Mesh(lathe(lp, 72), lm); lidMesh.castShadow = true; lid.add(lidMesh);
  const heap = heapMesh(0.33, 0, M.heap, true); body.add(heap);
  const innerR = (y) => { for (let j = 1; j < ip.length; j++) { const a = ip[j - 1], b = ip[j]; if ((a[1] - y) * (b[1] - y) <= 0) return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return 0.32; };
  return {
    root, body, lid, walls: [], heap, kind: 'urn', innerR,
    dims: { W: 1.0, H: top, D: 1.0, t: 0.03, iw: 0.42, id: 0.42, top, floor: 0.6, fill: 0.84, round: true, mouth: 0.32 },
    frames: [
      { min: [-0.52, 0, -0.52], max: [0.86, 1.52, 0.52] },
      { min: [-0.92, -0.06, -0.92], max: [0.92, top + 0.22, 0.92] },
      { min: [-0.92, -0.06, -0.92], max: [0.92, top + 0.06, 0.92] }
    ]
  };
}

function buildPlatter(topTex, gold) {
  const g = new THREE.Group();
  const top = new THREE.MeshPhysicalMaterial({ map: topTex, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.92, 0.05, 96, 1), [gold, top, gold]);
  m.position.y = 0.025; m.receiveShadow = true; m.castShadow = true; g.add(m);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.905, 0.009, 10, 128), gold); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; g.add(rim);
  return g;
}

/* ---------------------------------------------------------------
   Ingredients (instanced, fully deterministic from the story position)
   --------------------------------------------------------------- */
function itemKinds(assets) {
  const DS = THREE.DoubleSide, L = (n) => { const t = assets.loader.load(`assets/story/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const lemonG = new THREE.SphereGeometry(0.5, 28, 20);
  { const p = lemonG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.abs(y) / 0.5; p.setY(i, y * 1.2 + Math.sign(y) * Math.pow(Math.max(0, k - 0.82) / 0.18, 2) * 0.09); } lemonG.computeVertexNormals(); }
  const figG = lathe(resample([[0, -0.5], [0.3, -0.44], [0.46, -0.22], [0.42, 0.06], [0.24, 0.3], [0.1, 0.42], [0.06, 0.5], [0.05, 0.58], [0, 0.6]], 30), 24);
  { const cols = [], p = figG.attributes.position, a = new THREE.Color('#4a1f3f'), b = new THREE.Color('#7c8a45'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.copy(a).lerp(b, smooth(seg(p.getY(i), 0.05, 0.5))); cols.push(c.r, c.g, c.b); } figG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); }
  const helix = (turns, r0, r1, pitch, n = 70) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = u * turns * Math.PI * 2, r = lerp(r0, r1, u); return V(Math.cos(a) * r, u * pitch - pitch / 2, Math.sin(a) * r); });
  const spiral = (turns, r0, r1, n = 70) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = u * turns * Math.PI * 2, r = lerp(r0, r1, u); return V(Math.cos(a) * r, Math.sin(a) * r, u * 0.08 - 0.04); });
  const sprigG = merge([new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2)]);
  return {
    petal: { geo: bend(new THREE.PlaneGeometry(0.85, 1, 6, 6), (x, y) => 0.22 * x * x - 0.08 * y), mat: new THREE.MeshStandardMaterial({ map: assets.petal, alphaTest: 0.45, side: DS, roughness: 0.55 }), size: 0.08, flat: true, light: true },
    blossomBlush: { geo: bend(new THREE.PlaneGeometry(1, 1, 6, 6), (x, y) => 0.16 * (x * x + y * y)), mat: new THREE.MeshStandardMaterial({ map: L('blossom-blush'), alphaTest: 0.45, side: DS, roughness: 0.6 }), size: 0.13, flat: true, light: true },
    blossomIvory: { geo: bend(new THREE.PlaneGeometry(1, 1, 6, 6), (x, y) => 0.16 * (x * x + y * y)), mat: new THREE.MeshStandardMaterial({ map: L('blossom-ivory'), alphaTest: 0.45, side: DS, roughness: 0.6 }), size: 0.13, flat: true, light: true },
    foil: { geo: bend(new THREE.PlaneGeometry(1, 1, 5, 5), (x, y) => Math.sin(x * 9 + y * 5) * 0.05 + Math.cos(y * 11) * 0.03), mat: new THREE.MeshStandardMaterial({ color: 0xd9b25e, metalness: 1, roughness: 0.28, alphaMap: assets.flake, alphaTest: 0.5, side: DS }), size: 0.05, flat: true, light: true, spin: 9 },
    curl: { geo: strip(helix(1.7, 0.1, 0.07, 0.14), 0.06, () => V(0, 1, 0)), mat: assets.curlMat, size: 1, flat: false, light: true, spin: 4 },
    shaving: { geo: strip(spiral(1.5, 0.12, 0.035), 0.06, ZDIR), mat: new THREE.MeshStandardMaterial({ map: assets.woodLight, roughness: 0.62, side: DS }), size: 1, flat: false, light: true, spin: 5 },
    lemon: { geo: lemonG, mat: new THREE.MeshStandardMaterial({ color: 0xf0c02a, roughness: 0.42, bumpMap: assets.dimple, bumpScale: 2 }), size: 0.1, flat: false, round: true },
    fig: { geo: figG, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), size: 0.1, flat: false, round: true },
    sprig: { geo: sprigG, mat: new THREE.MeshStandardMaterial({ map: L('rosemary'), alphaTest: 0.45, side: DS, roughness: 0.7 }), size: 0.2, flat: false, light: true },
    leaf: { geo: bend(new THREE.PlaneGeometry(0.36, 1, 2, 8), (x, y) => 0.08 * Math.cos(y * Math.PI) - 0.1 * x * x), mat: new THREE.MeshStandardMaterial({ map: assets.leaf, alphaTest: 0.45, side: DS, roughness: 0.6 }), size: 0.12, flat: true, light: true }
  };
}

/* ---------------------------------------------------------------
   The card (front with the couple's names, plain back) — can roll into a scroll
   --------------------------------------------------------------- */
const CW = 0.56, CH = 0.78;
function drawCard(g, Wc, Hc, c) {
  const paper = c.paper || '#fbf6ec', ink = c.ink || '#2b211a', acc = c.accent || '#a8823e';
  g.clearRect(0, 0, Wc, Hc);
  g.fillStyle = paper; g.fillRect(0, 0, Wc, Hc);
  const vg = g.createRadialGradient(Wc / 2, Hc / 2, Hc * 0.2, Wc / 2, Hc / 2, Hc * 0.75); vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(120,90,50,.13)');
  g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
  grain(g, Wc, Hc, 9, 11);
  g.strokeStyle = acc; g.lineWidth = 4; g.strokeRect(36, 36, Wc - 72, Hc - 72);
  g.lineWidth = 1.5; g.strokeRect(52, 52, Wc - 104, Hc - 104);
  for (const [x, y] of [[44, 44], [Wc - 44, 44], [44, Hc - 44], [Wc - 44, Hc - 44]]) { g.fillStyle = acc; g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 11, y); g.lineTo(x, y + 11); g.lineTo(x - 11, y); g.fill(); }
  const fD = c.fontD || 'Georgia, serif', fB = c.fontB || 'system-ui, sans-serif', rtl = !!c.rtl;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = rtl ? 'rtl' : 'ltr';
  const spaced = (txt, x, y, font, sp, col) => {
    g.font = font; g.fillStyle = col;
    if (rtl || !sp) { g.fillText(txt, x, y); return; }
    const chars = Array.from(txt), ws = chars.map((ch) => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
    let cx = x - tot / 2; g.textAlign = 'left';
    chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += ws[i] + sp; }); g.textAlign = 'center';
  };
  const fit = (txt, max, size, fam, style = '') => { let s = size; g.font = `${style} ${s}px ${fam}`; while (s > 26 && g.measureText(txt).width > max) { s -= 2; g.font = `${style} ${s}px ${fam}`; } return `${style} ${s}px ${fam}`; };
  // monogram
  g.strokeStyle = acc; g.lineWidth = 2.5; g.beginPath(); g.arc(Wc / 2, 225, 74, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 1; g.beginPath(); g.arc(Wc / 2, 225, 64, 0, Math.PI * 2); g.stroke();
  g.font = `${rtl ? '' : 'italic'} 58px ${fD}`; g.fillStyle = ink; g.fillText(c.mono || '', Wc / 2, rtl ? 236 : 228);
  spaced(rtl ? (c.kicker || '') : (c.kicker || '').toUpperCase(), Wc / 2, 375, `600 ${rtl ? 38 : 27}px ${fB}`, rtl ? 0 : 6, acc);
  const big = rtl ? 96 : 112;
  g.fillStyle = ink;
  g.font = fit(c.nameA || '', Wc - 180, big, fD); g.fillText(c.nameA || '', Wc / 2, rtl ? 520 : 528);
  g.font = `${rtl ? '' : 'italic'} ${rtl ? 64 : 76}px ${fD}`; g.fillStyle = acc; g.fillText(c.amp || '&', Wc / 2, rtl ? 650 : 652);
  g.fillStyle = ink; g.font = fit(c.nameB || '', Wc - 180, big, fD); g.fillText(c.nameB || '', Wc / 2, rtl ? 780 : 774);
  g.strokeStyle = acc; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Wc / 2 - 110, 880); g.lineTo(Wc / 2 - 16, 880); g.moveTo(Wc / 2 + 16, 880); g.lineTo(Wc / 2 + 110, 880); g.stroke();
  g.fillStyle = acc; g.beginPath(); g.moveTo(Wc / 2, 870); g.lineTo(Wc / 2 + 9, 880); g.lineTo(Wc / 2, 890); g.lineTo(Wc / 2 - 9, 880); g.fill();
  g.font = fit(c.date || '', Wc - 200, rtl ? 40 : 34, fB, '500'); g.fillStyle = ink;
  if (rtl) g.fillText(c.date || '', Wc / 2, 968); else spaced((c.date || '').toUpperCase(), Wc / 2, 968, g.font, 4, ink);
  g.font = fit(c.venue || '', Wc - 200, rtl ? 38 : 34, fB); g.fillStyle = ink; g.globalAlpha = 0.85; g.fillText(c.venue || '', Wc / 2, 1040); g.globalAlpha = 1;
  if (c.time) { g.font = `${rtl ? 36 : 31}px ${fB}`; g.globalAlpha = 0.75; g.fillText(c.time, Wc / 2, 1100); g.globalAlpha = 1; }
  // little sprig at the foot
  g.strokeStyle = acc; g.lineWidth = 2; g.beginPath(); g.moveTo(Wc / 2 - 60, 1205); g.quadraticCurveTo(Wc / 2, 1180, Wc / 2 + 60, 1205); g.stroke();
  for (let k = -2; k <= 2; k++) { g.fillStyle = acc; g.beginPath(); g.ellipse(Wc / 2 + k * 24, 1192 - Math.abs(k) * -3, 5, 11, k * 0.5, 0, Math.PI * 2); g.fill(); }
}

/* ---------------------------------------------------------------
   Designs
   --------------------------------------------------------------- */
const DESIGNS = {
  solene: { kind: 'box', yaw: -0.52, el: 0.46, shadow: 0x4a2a20,
    dims: { W: 1.0, H: 0.64, D: 1.0, t: 0.03, lidH: 0.2, gap: 0.007, rw: 0.12 },
    hover: { p: [0.08, 1.12, -0.24], r: [-0.5, 0.2, 0.06] }, fill: 0.62, finale: 'unfold',
    heap: 'rose', platter: 'stone-cream', card: { paper: '#fcf7ef', ink: '#2b1d18', accent: '#a26e57' },
    items: [[{ k: 'petal', n: 34, cols: ['#f6d3cf', '#eeb6b4', '#e39aa0', '#f9e7de', '#d77d88'] }, { k: 'blossomBlush', n: 7 }], [{ k: 'curl', n: 7 }, { k: 'foil', n: 26 }]] },
  vespera: { kind: 'box', yaw: -0.4, el: 0.44, shadow: 0x000000,
    dims: { W: 1.14, H: 0.42, D: 0.86, t: 0.03, lidH: 0.15, gap: 0.007, rw: 0.1 },
    hover: { p: [0.06, 0.94, -0.26], r: [-0.48, 0.16, 0.05] }, fill: 0.6, finale: 'lift',
    heap: 'ivory', platter: 'marble-black', card: { paper: '#f8f3e8', ink: '#16120d', accent: '#a8843f' },
    items: [[{ k: 'petal', n: 26, cols: ['#fbf4e8', '#f3e8d6', '#fffaf0', '#ecdcc2'] }, { k: 'blossomIvory', n: 8 }], [{ k: 'foil', n: 40 }, { k: 'curl', n: 5 }]] },
  verbena: { kind: 'urn', yaw: 0, el: 0.36, shadow: 0x5a3010,
    hover: { p: [0.42, 1.16, 0.08], r: [0.1, 0, -0.46] }, finale: 'scroll',
    heap: 'citrus', platter: 'slate', card: { paper: '#fbf5e6', ink: '#2f2a18', accent: '#6f7a3a' },
    items: [[{ k: 'lemon', n: 7 }, { k: 'fig', n: 5 }], [{ k: 'sprig', n: 6 }, { k: 'leaf', n: 14, cols: ['#a7b07e', '#8f9a68', '#c1c79c', '#7f8a5a'] }]] },
  cedar: { kind: 'chest', yaw: -0.36, el: 0.42, shadow: 0x3a2412,
    dims: { W: 1.16, H: 0.48, D: 0.7, t: 0.04 }, finale: 'hinge',
    heap: 'forest', platter: 'stone-cream', card: { paper: '#fbf6ea', ink: '#2a2016', accent: '#5f6f45' },
    items: [[{ k: 'shaving', n: 14 }, { k: 'sprig', n: 6 }], [{ k: 'blossomIvory', n: 6 }, { k: 'foil', n: 14 }, { k: 'leaf', n: 8, cols: ['#7d8f5c', '#97a874', '#6a7b4c'] }]] }
};

export function createStory(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  let dpr = Math.min(window.devicePixelRatio || 1, 2), W = 1, H = 1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x8a7060, 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
  key.position.set(-2.4, 4.6, 3.2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.015; key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xe6ecff, 1.1); rim.position.set(2.8, 2.4, -3); scene.add(rim);
  const spot = new THREE.SpotLight(0xffe0b5, 0, 0, 0.5, 0.75, 1.2); spot.position.set(0.3, 5.2, 2.4); spot.castShadow = false; scene.add(spot, spot.target);
  const glowL = new THREE.PointLight(0xffc37a, 0, 4, 1.6); scene.add(glowL);

  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.2, color: 0x3a2416 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), shadowMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(40,22,12,.75)'], [0.45, 'rgba(40,22,12,.35)'], [1, 'rgba(40,22,12,0)']]), transparent: true, depthWrite: false, toneMapped: false }));
  blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; scene.add(blob);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, 'rgba(255,236,200,1)'], [0.3, 'rgba(255,214,150,.45)'], [1, 'rgba(255,200,120,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false }));
  scene.add(glow);

  const loader = new THREE.TextureLoader();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a957, metalness: 1, roughness: 0.26 });
  const assets = { loader, petal: petalTex(), flake: flakeTex(5), leaf: leafTex(), dimple: dimpleTex(), woodLight: woodMaps(41, { light: true }).map, curlMat: null };

  // card
  const [cc, cg] = cnv(1000, 1400);
  const cardTex = tex(cc); cardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const cardGeo = new THREE.PlaneGeometry(CW, CH, 56, 1), cardBase = cardGeo.attributes.position.array.slice();
  const card = new THREE.Group();
  const cardFront = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: cardTex, color: 0xf4f4f4, toneMapped: false, side: THREE.FrontSide }));
  const cardBackMat = new THREE.MeshBasicMaterial({ color: 0xf3ead8, toneMapped: false, side: THREE.BackSide });
  const cardBack = new THREE.Mesh(cardGeo, cardBackMat);
  cardFront.castShadow = true; card.add(cardFront, cardBack); card.visible = false; scene.add(card);
  let rolled = -1;
  function rollCard(roll) {
    if (Math.abs(roll - rolled) < 1e-4) return; rolled = roll;
    const pos = cardGeo.attributes.position.array, L = (1 - roll) * CW, r0 = 0.03;
    for (let i = 0; i < pos.length; i += 3) {
      const x = cardBase[i], s = Math.abs(x), sg = x < 0 ? -1 : 1;
      if (s <= L / 2) { pos[i] = x; pos[i + 2] = 0; } else {
        const a = (s - L / 2) / r0, rr = r0 * Math.max(0.3, 1 - a * 0.028);
        pos[i] = sg * (L / 2 + rr * Math.sin(a)); pos[i + 2] = -(r0 - rr * Math.cos(a));
      }
    }
    cardGeo.attributes.position.needsUpdate = true; cardGeo.computeVertexNormals();
  }

  const stage = new THREE.Group(); scene.add(stage);
  let cur = null, curId = '', platter = null, items = [], kinds = null;
  const platters = {};
  const allMats = new Set();

  function mats(id) {
    const reg = (m, env = 1) => { m.userData.env = env; allMats.add(m); return m; };
    if (id === 'solene') {
      const lin = linenMaps('#e0b2a6', 12, true), linIn = linenMaps('#f4e6dc', 13, false);
      return {
        outer: reg(new THREE.MeshPhysicalMaterial({ map: lin.map, bumpMap: lin.bump, bumpScale: 1.4, roughness: 0.78, sheen: 0.4, sheenColor: 0xffffff, sheenRoughness: 0.6 })),
        inner: reg(new THREE.MeshPhysicalMaterial({ color: 0x5e1a28, roughness: 0.92, sheen: 0.8, sheenColor: 0xb8586c, sheenRoughness: 0.5 })),
        lidInner: reg(new THREE.MeshStandardMaterial({ map: linIn.map, roughness: 0.85 })),
        edge: reg(new THREE.MeshStandardMaterial({ map: linIn.map, roughness: 0.85 })),
        ribbon: reg(new THREE.MeshPhysicalMaterial({ color: 0xd9bb86, roughness: 0.3, metalness: 0.15, sheen: 0.8, sheenColor: 0xfff2d2, sheenRoughness: 0.3, clearcoat: 0.3, side: THREE.DoubleSide })),
        heap: reg(new THREE.MeshStandardMaterial({ map: heapTex('rose', 21), roughness: 0.7 }))
      };
    }
    if (id === 'vespera') {
      return {
        outer: reg(new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.55, clearcoat: 0.55, clearcoatRoughness: 0.12 }), 0.2),
        inner: reg(new THREE.MeshPhysicalMaterial({ color: 0x0f1a4a, roughness: 0.9, sheen: 1, sheenColor: 0x4f68c4, sheenRoughness: 0.5 })),
        edge: gold, trim: gold,
        ribbon: reg(new THREE.MeshPhysicalMaterial({ color: 0xefe4cf, roughness: 0.32, sheen: 0.9, sheenColor: 0xffffff, sheenRoughness: 0.3, clearcoat: 0.25, side: THREE.DoubleSide })),
        heap: reg(new THREE.MeshStandardMaterial({ map: heapTex('ivory', 22), roughness: 0.7 }))
      };
    }
    if (id === 'cedar') {
      const wp = woodMaps(31, { panel: true }), wd = woodMaps(32), wdome = woodMaps(33);
      wdome.map.center.set(0.5, 0.5); wdome.map.rotation = Math.PI / 2; wdome.bump.center.set(0.5, 0.5); wdome.bump.rotation = Math.PI / 2;
      const wm = (m) => reg(new THREE.MeshPhysicalMaterial({ map: m.map, bumpMap: m.bump, bumpScale: 1.6, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }));
      return {
        outer: wm(wp), outerPlain: wm(wd), dome: wm(wdome), edge: wm(wd),
        inner: reg(new THREE.MeshPhysicalMaterial({ color: 0x22382a, roughness: 0.92, sheen: 0.8, sheenColor: 0x7fb08a, sheenRoughness: 0.5 })),
        brass: reg(new THREE.MeshStandardMaterial({ color: 0xb88f4e, metalness: 1, roughness: 0.38 })),
        lidLining: reg(new THREE.MeshPhysicalMaterial({ map: liningTex('#22382a', '#7a4428'), roughness: 0.9, sheen: 0.8, sheenColor: 0x7fb08a, sheenRoughness: 0.5 })),
        heap: reg(new THREE.MeshStandardMaterial({ map: heapTex('forest', 23), roughness: 0.75 }))
      };
    }
    return { heap: reg(new THREE.MeshStandardMaterial({ map: heapTex('citrus', 24), roughness: 0.7 })) };
  }

  function build(id) {
    const D = DESIGNS[id], M = mats(id);
    let rig;
    if (D.kind === 'box') rig = buildBox(D.dims, M, D);
    else if (D.kind === 'chest') rig = buildChest(D.dims, M);
    else rig = buildUrn(M, 51);
    rig.D = D; rig.id = id;
    rig.root.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => allMats.add(m)); });
    // ingredients
    assets.curlMat = M.ribbon || new THREE.MeshPhysicalMaterial({ color: 0xe9dcc0, roughness: 0.35, sheen: 0.8, sheenColor: 0xffffff, side: THREE.DoubleSide });
    kinds = itemKinds(assets);
    const r = rng(id.length * 97 + 13), dm = rig.dims, list = [];
    const level = (P) => lerp(dm.floor, dm.fill, 0.56 * smooth(seg(P, 0.25, 1.0)) + 0.44 * smooth(seg(P, 1.25, 2.0)));
    rig.level = level;
    D.items.forEach((set, si) => {
      const total = set.reduce((a, s) => a + s.n, 0); let idx = 0;
      set.forEach((spec) => {
        const K = kinds[spec.k], mesh = new THREE.InstancedMesh(K.geo, K.mat, spec.n);
        mesh.frustumCulled = false; mesh.castShadow = !K.light; mesh.receiveShadow = true;
        if (spec.cols) { const c = new THREE.Color(); for (let i = 0; i < spec.n; i++) mesh.setColorAt(i, c.set(spec.cols[(r() * spec.cols.length) | 0])); }
        rig.body.add(mesh);
        for (let i = 0; i < spec.n; i++, idx++) {
          const u = (idx + r() * 0.8) / total, dur = K.light ? 0.36 + r() * 0.1 : 0.3 + r() * 0.06;
          const a = si + 0.1 + (0.86 - dur) * u, b = a + dur;
          const rad = dm.round ? Math.sqrt(r()) * dm.mouth * 0.62 : 0;
          const ang = r() * Math.PI * 2;
          const rx = dm.round ? Math.cos(ang) * rad : (r() - 0.5) * dm.iw * 0.84, rz = dm.round ? Math.sin(ang) * rad : (r() - 0.5) * dm.id * 0.84;
          const sc = K.size * (0.8 + r() * 0.45);
          const lift = K.round ? sc * 0.42 : 0.012;
          const yaw = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * Math.PI * 2);
          const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5));
          const base = K.flat ? new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2) : new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3));
          const spinIn = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), r() * Math.PI * 2);
          const rest = yaw.clone().multiply(tilt).multiply(base).multiply(spinIn);
          const spreadR = 1.55 + r() * 0.7, spill = V(rx * spreadR, 0, rz * spreadR);
          if (spill.length() > 0.8) spill.setLength(0.8 - r() * 0.1);
          list.push({ mesh, i, a, b, rx, rz, ry: level(b) + lift + r() * 0.01, sc, rest, sx: rx * 0.4 + (r() - 0.5) * 0.25, sz: rz * 0.4 + (r() - 0.5) * 0.2, sy: dm.top + 2.6 + r() * 0.6,
            axis: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: (K.spin || 2.5) * (0.6 + r() * 0.8), ph: r() * 6.3, light: !!K.light, spill, flatSpill: K.flat || K.light });
        }
      });
    });
    rig.items = list;
    return rig;
  }

  function setDesign(id) {
    if (!DESIGNS[id]) return;
    if (curId === id && cur) return;
    if (cur) stage.remove(cur.root);
    curId = id;
    cur = (setDesign.cache[id] = setDesign.cache[id] || build(id));
    stage.add(cur.root);
    if (platter) stage.remove(platter);
    const pk = cur.D.platter;
    if (!platters[pk]) { const t = loader.load(`assets/story/${pk}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; platters[pk] = buildPlatter(t, gold); }
    platter = platters[pk]; stage.add(platter);
    shadowMat.color.set(cur.D.shadow);
    cardBackMat.color.set(cur.D.card.paper);
    rolled = -1;
  }
  setDesign.cache = {};

  let cardKey = '';
  async function setCard(c) {
    const k = JSON.stringify(c) + curId; if (k === cardKey) return; cardKey = k;
    const D = cur ? cur.D.card : {};
    const data = { ...D, ...c };
    try { if (document.fonts) await Promise.all([document.fonts.load(`112px ${data.fontD}`, data.nameA + data.nameB), document.fonts.load(`600 25px ${data.fontB}`, data.kicker)]); } catch (e) { /* fall back to system fonts */ }
    if (k !== cardKey) return;
    drawCard(cg, cc.width, cc.height, data);
    cardTex.needsUpdate = true;
  }

  function resize(w, h, ratio) {
    W = Math.max(1, w); H = Math.max(1, h); dpr = Math.min(ratio || 1, 2) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }

  // adaptive quality for slower phones
  let quality = 1, slow = 0, lastT = 0, frames = 0;
  function watchPerf(now) {
    if (lastT && ++frames > 120) { const dt = now - lastT; if (dt < 250) slow = dt > 34 ? slow + 1 : Math.max(0, slow - 1); }
    lastT = now;
    if (slow > 60 && quality > 0.75) { quality = Math.max(0.7, quality - 0.15); slow = 0; resize(W, H, window.devicePixelRatio || 1); if (quality < 0.8) renderer.shadowMap.enabled = false; }
  }

  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpV = V(), tmpS = V(), m4 = new THREE.Matrix4(), target = V(), fwd = V();
  const camQ = new THREE.Quaternion(), startQ = new THREE.Quaternion();
  const mixF = (a, b, t) => ({ min: a.min.map((v, i) => lerp(v, b.min[i], t)), max: a.max.map((v, i) => lerp(v, b.max[i], t)) });
  let envK = -1;

  function render(st) {
    if (!cur) return null;
    const { P, I, t } = st, rig = cur, D = rig.D, dm = rig.dims, red = !!st.reduce;
    watchPerf(performance.now());
    const appear = red ? 1 : eo3(seg(I, 0, 0.42));
    const open = (red ? 1 : eio(seg(I, 0.3, 1))) * (1 - eio(seg(P, 2.04, 2.5)));
    const fn = seg(P, 3.06, 3.8), cr = seg(P, 3.24, 4.0), dk = eio(seg(P, 2.0, 2.42));
    canvas.style.opacity = appear.toFixed(3);

    // object: hop onto the platter, gentle idle sway
    const hop = Math.sin(Math.PI * seg(P, 2.36, 2.86)) * 0.17;
    const onPl = 0.05 * eio(seg(P, 2.5, 2.86));
    rig.root.position.y = onPl + hop + (1 - appear) * 0.14;
    const sway = red ? 0 : (D.kind === 'urn' ? t * 0.16 : Math.sin(t * 0.33) * 0.07);
    rig.root.rotation.y = D.yaw + sway * (D.kind === 'urn' ? 1 : 1 - 0.5 * fn);
    const pin = eo3(seg(P, 2.34, 2.78));
    platter.visible = P > 2.34;
    platter.position.y = lerp(-0.12, 0, pin); platter.scale.setScalar(lerp(0.84, 1, pin));

    // lid / walls
    const bob = red ? 0 : Math.sin(t * 1.25) * 0.014 * open;
    if (rig.kind === 'box' || rig.kind === 'urn') {
      const hp = D.hover, L = rig.lid;
      L.position.set(hp.p[0] * open, dm.top + (hp.p[1] - dm.top) * open + bob, hp.p[2] * open);
      L.rotation.set(hp.r[0] * open, hp.r[1] * open, hp.r[2] * open);
      const e = eio(seg(fn, 0, D.finale === 'lift' ? 0.7 : 0.55));
      L.position.y += e * 2.4; L.position.x += e * (D.finale === 'lift' ? 0.12 : 0.5); L.position.z -= e * 0.35;
      L.rotation.x += -0.45 * e; L.rotation.z += (D.finale === 'lift' ? 0.18 : -0.5) * e;
      L.visible = e < 0.999;
    }
    if (rig.kind === 'chest') {
      const a = Math.max(1.86 * open, 1.92 * eob(seg(fn, 0.04, 0.62), 1.2));
      rig.hinge.rotation.x = -a;
    }
    let unfold = 0;
    if (D.finale === 'unfold') {
      rig.walls.forEach((w, k) => { const a = 1.22 * eob(seg(fn, 0.2 + k * 0.05, 0.7 + k * 0.05), 1.25); w.rotation[w.userData.axis] = w.userData.sign * a; });
      unfold = eio(seg(fn, 0.2, 0.75));
    }

    // heap of petals / fruit rises as the ingredients land
    const lvl = rig.level(P);
    rig.heap.visible = lvl > dm.floor + 0.012;
    rig.heap.position.y = lerp(lvl, dm.floor + 0.004, unfold);
    if (dm.round) { const r = rig.innerR(lvl + 0.02); rig.heap.scale.setScalar(Math.max(0.2, (r - 0.012) / 0.33)); }
    else rig.heap.scale.set(1, lerp(1, 0.4, unfold), 1);

    // ingredients
    let dirty = new Set();
    for (const it of rig.items) {
      let s = it.sc;
      if (P <= it.a) { s = 0; tmpV.set(0, -9, 0); tmpQ.identity(); }
      else {
        const u = seg(P, it.a, it.b);
        const fall = it.light ? Math.pow(u, 1.55) : u * u;
        const sway = it.light ? Math.sin(u * Math.PI * 2.2 + it.ph) * 0.07 * (1 - u) : 0;
        tmpV.set(lerp(it.sx, it.rx, smooth(u)) + sway, lerp(it.sy, it.ry, fall), lerp(it.sz, it.rz, smooth(u)) + sway * 0.6);
        tmpQ2.setFromAxisAngle(it.axis, (1 - u) * it.spin);
        tmpQ.copy(it.rest).multiply(tmpQ2);
        if (unfold > 0) {
          const e = eio(seg(fn, 0.28, 0.85)), arc = Math.sin(Math.PI * e) * 0.18;
          tmpV.x = lerp(tmpV.x, it.spill.x, e); tmpV.z = lerp(tmpV.z, it.spill.z, e);
          tmpV.y = lerp(tmpV.y, 0.012 + (it.flatSpill ? 0 : it.sc * 0.4), e) + arc;
        }
        if (D.kind === 'urn' && tmpV.y < lvl - 0.05 && u >= 1) s = 0; // buried in the jar
      }
      tmpS.setScalar(Math.max(s, 1e-5));
      m4.compose(tmpV, tmpQ, tmpS);
      it.mesh.setMatrixAt(it.i, m4); dirty.add(it.mesh);
    }
    dirty.forEach((m) => { m.instanceMatrix.needsUpdate = true; });

    // lights: brighter for daylight scenes, a warm spotlight once the night section arrives
    key.intensity = lerp(2.4, 1.15, dk); hemi.intensity = lerp(0.7, 0.12, dk); rim.intensity = lerp(1.1, 1.8, dk);
    spot.intensity = lerp(0, 24, dk);
    const ek = lerp(1, 0.42, dk);
    if (Math.abs(ek - envK) > 0.002) { envK = ek; allMats.forEach((m) => { m.envMapIntensity = ek * (m.userData.env ?? 1); }); gold.envMapIntensity = lerp(1, 0.75, dk); }
    shadowMat.opacity = lerp(0.2, 0.32, dk);

    // camera framing: fit the object into the space between headline and text
    const F = rig.frames;
    let fr = F[0];
    if (P > 2.3) fr = mixF(F[0], F[1], eio(seg(P, 2.3, 2.95)));
    if (P > 3.0) fr = mixF(fr, F[2], eio(seg(P, 3.0, 3.7)));
    const el = lerp(D.el, 0.3, eio(seg(P, 3.0, 3.7)));
    const band = st.band, pad = 6, bandH = Math.max(90, band.bottom - band.top - pad * 2), bandW = W - 30;
    const tanv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), bcy = (band.top + band.bottom) / 2;
    rig.root.updateMatrixWorld();
    const cyL = (fr.min[1] + fr.max[1]) / 2 + rig.root.position.y;
    let dist = 4, oy = H / 2 - bcy;
    const place = () => {
      target.set(0, cyL, 0);
      camera.position.set(0, cyL + Math.sin(el) * dist, Math.cos(el) * dist);
      camera.lookAt(target);
      camera.setViewOffset(W, H, 0, oy, W, H);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    };
    const measureBox = () => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let k = 0; k < 8; k++) {
        tmpV.set(k & 1 ? fr.max[0] : fr.min[0], k & 2 ? fr.max[1] : fr.min[1], k & 4 ? fr.max[2] : fr.min[2]).applyMatrix4(rig.root.matrixWorld).project(camera);
        const x = (tmpV.x + 1) / 2 * W, y = (1 - tmpV.y) / 2 * H;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    };
    for (let pass = 0; pass < 3; pass++) {
      place();
      const b = measureBox(), s = Math.max((b.y1 - b.y0) / bandH, (b.x1 - b.x0) / bandW);
      dist *= pass < 2 ? s : 1;
      if (pass === 2) { oy += (b.y0 + b.y1) / 2 - bcy; place(); }
    }
    key.target.position.set(0, 0.3, 0); spot.target.position.set(0, 0.4, 0);

    // contact shadow under the object
    const footW = rig.kind === 'urn' ? 1.15 : dm.W + 0.34, footD = rig.kind === 'urn' ? 1.15 : dm.D + 0.34;
    blob.scale.set(footW * (1 + hop * 1.5), footD * (1 + hop * 1.5), 1);
    blob.rotation.z = rig.root.rotation.y;
    blob.position.set(0, (P > 2.34 ? 0.0515 * pin : 0) + 0.002, 0);
    blob.material.opacity = (1 - hop * 3.5) * appear * lerp(0.55, 0.8, dk) * (1 - unfold * 0.5);

    // the card: rises from inside, then comes forward to the guest
    let cardInfo = null;
    card.visible = cr > 0;
    if (cr > 0) {
      rig.root.updateMatrixWorld();
      const startLocal = V(0, rig.kind === 'urn' ? dm.top - 0.42 : lvl - 0.2, 0);
      const p0 = startLocal.applyMatrix4(rig.root.matrixWorld);
      const p1 = V(0, rig.root.position.y + dm.top + (rig.kind === 'urn' ? 0.12 : CH * 0.18), 0);
      fwd.set(0, 1 - 2 * bcy / H, 0.5).unproject(camera).sub(camera.position).normalize(); // ray through the middle of the free space
      const pxPerUnitAt = (d0) => H / (2 * d0 * tanv);
      const dW = (CW * H) / (2 * tanv * 0.6 * bandW), dH = (CH * H) / (2 * tanv * 0.9 * bandH);
      const dc = Math.max(dW, dH, 0.8);
      const p2 = camera.position.clone().addScaledVector(fwd, dc);
      const e1 = eio(seg(cr, 0, 0.45)), e2 = eio(seg(cr, 0.26, 1));
      const a = p0.clone().lerp(p1, e1), pos = a.lerp(p2, e2);
      if (!red) pos.y += Math.sin(t * 1.3) * 0.012 * e2;
      card.position.copy(pos);
      camQ.copy(camera.quaternion);
      startQ.setFromAxisAngle(V(0, 1, 0), rig.root.rotation.y);
      card.quaternion.slerpQuaternions(startQ, camQ, smooth(seg(cr, 0.12, 0.85)));
      if (!red) card.rotateZ(Math.sin(t * 0.9) * 0.012 * e2);
      rollCard(D.finale === 'scroll' ? 1 - eio(seg(cr, 0.5, 0.95)) : 0);
      tmpV.copy(pos).project(camera);
      cardInfo = { x: (tmpV.x + 1) / 2 * W, y: (1 - tmpV.y) / 2 * H, w: CW * pxPerUnitAt(pos.distanceTo(camera.position)), p: e2 };
    }
    // warm light from inside + halo behind the card
    const g = seg(fn, 0.05, 0.6) * (1 - 0.35 * seg(cr, 0.7, 1));
    rig.root.updateMatrixWorld();
    glowL.position.copy(V(0, dm.top * 0.75, 0).applyMatrix4(rig.root.matrixWorld)); glowL.intensity = g * 2.2;
    glow.material.opacity = cr > 0 ? 0.55 * seg(cr, 0.1, 0.6) : 0;
    if (cr > 0) { glow.position.copy(card.position).addScaledVector(fwd, 0.3); glow.scale.setScalar(CH * 2.1); }

    renderer.render(scene, camera);
    return { card: cardInfo, glow: g };
  }

  function project(x, y, z) { tmpV.set(x, y, z).project(camera); return { x: (tmpV.x + 1) / 2 * W, y: (1 - tmpV.y) / 2 * H }; }
  function dispose() { renderer.dispose(); }
  return { setDesign, setCard, resize, render, project, dispose, designs: Object.keys(DESIGNS) };
}
