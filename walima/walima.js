/* Zainab & Hamza — winter Walima (VowCraft)
   All artwork is painted in code: the snowy lodge at sunset, white winter roses,
   eucalyptus, navy berries, the embossed lace envelope and the gold line drawings. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const f1 = (n) => Math.round(n * 10) / 10;
  function rng(seed) { let s = seed >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* =========================================================
     Painted flowers & foliage (SVG)
     ========================================================= */
  const DEFS = `
  <linearGradient id="creaseGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e1a8"/><stop offset=".5" stop-color="#c9a461"/><stop offset="1" stop-color="#f3dc9e"/></linearGradient>
  <radialGradient id="gPetal" cx=".5" cy="1" r="1.15"><stop offset="0" stop-color="#d9dee7"/><stop offset=".45" stop-color="#f4f4f6"/><stop offset="1" stop-color="#ffffff"/></radialGradient>
  <radialGradient id="gPetal2" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#cfd5df"/><stop offset=".6" stop-color="#f1f1f3"/><stop offset="1" stop-color="#ffffff"/></radialGradient>
  <radialGradient id="gCore" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#c6ccd6"/><stop offset=".7" stop-color="#e9ebef"/><stop offset="1" stop-color="#ffffff"/></radialGradient>
  <linearGradient id="gEuc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9cbc7"/><stop offset="1" stop-color="#8ba29f"/></linearGradient>
  <linearGradient id="gFrost" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9d5de"/><stop offset=".5" stop-color="#a9b8c6"/><stop offset="1" stop-color="#8e9fb2"/></linearGradient>
  <radialGradient id="gBerry" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#5d6f93"/><stop offset=".5" stop-color="#2e3d5c"/><stop offset="1" stop-color="#1b2539"/></radialGradient>
  <radialGradient id="gBlue" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#c9d4e4"/><stop offset="1" stop-color="#8fa3bf"/></radialGradient>
  <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9d08f"/><stop offset=".5" stop-color="#c9a461"/><stop offset="1" stop-color="#a8823e"/></linearGradient>`;

  function rose(x, y, r, rot = 0) {
    const pet = (s, a) => `<path transform="rotate(${a}) scale(${s})" d="M0 0C-.64-.16-.74-.92 0-1.02C.74-.92.64-.16 0 0Z"/>`;
    let o = `<ellipse cx="${f1(x + r * .14)}" cy="${f1(y + r * .2)}" rx="${f1(r * 1.04)}" ry="${f1(r * .94)}" fill="#55657e" opacity=".13"/>`;
    o += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${f1(r)})" stroke="#c4ccd7" stroke-width=".03" stroke-linejoin="round">`;
    o += `<g fill="url(#gPetal)">${[0, 1, 2, 3, 4, 5].map((i) => pet(1, i * 60 + 10)).join('')}</g>`;
    o += `<g fill="url(#gPetal2)">${[0, 1, 2, 3, 4].map((i) => pet(.74, i * 72 + 40)).join('')}</g>`;
    o += `<g fill="url(#gPetal)">${[0, 1, 2, 3].map((i) => pet(.5, i * 90 + 15)).join('')}</g>`;
    o += `<circle r=".27" fill="url(#gCore)"/>`;
    o += `<path d="M-.17.03C-.2-.15.06-.24.16-.08.22.06.05.17-.06.1-.12.05-.08-.04 0-.04" fill="none" stroke="#aeb7c4" stroke-width=".035" stroke-linecap="round"/></g>`;
    return o;
  }
  // a gently curving stem with leaves along it
  function spray(x, y, ang, len, kind, R, bend = .25) {
    const a = ang * Math.PI / 180, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    const nx = -Math.sin(a), ny = Math.cos(a), b = (R() - .5) * 2 * bend * len;
    const cx = (x + ex) / 2 + nx * b, cy = (y + ey) / 2 + ny * b;
    const pt = (t) => [(1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey];
    const tan = (t) => Math.atan2(2 * (1 - t) * (cy - y) + 2 * t * (ey - cy), 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx)) * 180 / Math.PI;
    const stemCol = kind === 'gold' ? 'url(#gGold)' : kind === 'euc' ? '#8ea39f' : '#9aabbb';
    let o = `<path d="M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(ex)} ${f1(ey)}" fill="none" stroke="${stemCol}" stroke-width="${kind === 'gold' ? 1 : 1.4}" stroke-linecap="round"/>`;
    const n = Math.max(3, Math.round(len / (kind === 'euc' ? 15 : 13)));
    for (let i = 1; i <= n; i++) {
      const t = i / (n + .4), [px, py] = pt(t), ta = tan(t), side = i % 2 ? 1 : -1, s = 1 - t * .45;
      if (kind === 'euc') {
        const rr = 7.5 * s;
        o += `<ellipse transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(ta + side * 50)}) translate(${f1(rr * .9)} 0)" rx="${f1(rr)}" ry="${f1(rr * .82)}" fill="url(#gEuc)" stroke="#e3ecea" stroke-width=".7"/>`;
      } else if (kind === 'frost') {
        const l = 17 * s;
        o += `<path transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(ta + side * 38)})" d="M0 0C${f1(l * .3)} ${f1(-l * .22)} ${f1(l * .75)} ${f1(-l * .18)} ${f1(l)} 0C${f1(l * .75)} ${f1(l * .18)} ${f1(l * .3)} ${f1(l * .22)} 0 0Z" fill="url(#gFrost)" stroke="#f2f6f9" stroke-width=".8"/>`;
        o += `<path transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(ta + side * 38)})" d="M1 0H${f1(l * .85)}" stroke="#fff" stroke-width=".6" opacity=".8"/>`;
      } else {
        const l = 7 * s;
        o += `<path transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(ta + side * 45)})" d="M0 0C${f1(l * .4)} ${f1(-l * .3)} ${f1(l * .8)} ${f1(-l * .2)} ${f1(l)} 0C${f1(l * .8)} ${f1(l * .2)} ${f1(l * .4)} ${f1(l * .3)} 0 0Z" fill="url(#gGold)"/>`;
      }
    }
    if (kind === 'gold') o += `<circle cx="${f1(ex)}" cy="${f1(ey)}" r="1.6" fill="url(#gGold)"/>`;
    return o;
  }
  function berries(x, y, n, R, r0 = 3.4) {
    let o = '';
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = R() * r0 * 2.6, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d, r = r0 * (.75 + R() * .5);
      o += `<path d="M${f1(x)} ${f1(y)}L${f1(bx)} ${f1(by)}" stroke="#6d7b8f" stroke-width=".6"/>`;
      o += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(r)}" fill="url(#gBerry)"/><circle cx="${f1(bx - r * .35)}" cy="${f1(by - r * .35)}" r="${f1(r * .28)}" fill="#fff" opacity=".7"/>`;
    }
    return o;
  }
  function bloom(x, y, r, R) {
    let o = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(R() * 72)})">`;
    for (let i = 0; i < 5; i++) o += `<ellipse transform="rotate(${i * 72}) translate(0 ${f1(-r * .55)})" rx="${f1(r * .42)}" ry="${f1(r * .55)}" fill="url(#gBlue)" stroke="#eef2f8" stroke-width=".6"/>`;
    return o + `<circle r="${f1(r * .26)}" fill="#efe0b8"/><circle r="${f1(r * .11)}" fill="#c9a461"/></g>`;
  }
  function cluster(spec) {
    const R = rng(spec.seed); let back = '', mid = '', front = '';
    spec.sprays.forEach(([x, y, ang, len, kind]) => { back += spray(x, y, ang, len, kind, R); });
    (spec.berries || []).forEach(([x, y, n]) => { mid += berries(x, y, n, R); });
    (spec.blooms || []).forEach(([x, y, r]) => { mid += bloom(x, y, r, R); });
    (spec.roses || []).forEach(([x, y, r]) => { front += rose(x, y, r, R() * 60); });
    (spec.front || []).forEach(([x, y, ang, len, kind]) => { front += spray(x, y, ang, len, kind, R, .15); });
    return back + mid + front;
  }
  const CORNER = { seed: 11,
    sprays: [[14, 190, -86, 150, 'euc'], [16, 192, -62, 170, 'frost'], [20, 192, -38, 160, 'euc'], [22, 194, -12, 190, 'frost'], [18, 194, -74, 120, 'gold'], [24, 194, -24, 150, 'gold'], [24, 196, -2, 130, 'euc']],
    berries: [[74, 112, 6], [128, 160, 5], [40, 84, 5], [150, 128, 4]],
    blooms: [[98, 140, 11], [62, 136, 8], [136, 150, 7], [50, 116, 6]],
    roses: [[46, 158, 34], [104, 176, 25], [26, 110, 20], [146, 182, 14]],
    front: [[66, 192, -6, 70, 'frost']] };
  const SIDE = { seed: 23,
    sprays: [[6, 196, -84, 170, 'euc'], [8, 200, -66, 150, 'frost'], [6, 204, 84, 170, 'euc'], [8, 200, 66, 150, 'frost'], [6, 198, -50, 90, 'gold'], [6, 202, 52, 90, 'gold'], [10, 200, -20, 70, 'euc'], [10, 202, 22, 70, 'frost']],
    berries: [[46, 150, 6], [50, 256, 5], [28, 96, 4], [30, 306, 4]],
    blooms: [[58, 206, 9], [40, 120, 7], [42, 282, 7]],
    roses: [[24, 200, 30], [42, 246, 19], [36, 158, 17]] };
  const TOP = { seed: 37,
    sprays: [[150, 40, 180, 150, 'euc'], [150, 44, 196, 130, 'frost'], [150, 40, 0, 150, 'euc'], [150, 44, -16, 130, 'frost'], [150, 46, 168, 100, 'gold'], [150, 46, 12, 100, 'gold'], [140, 48, 150, 80, 'frost'], [160, 48, 30, 80, 'frost']],
    berries: [[100, 40, 5], [204, 42, 5], [76, 50, 4], [228, 52, 4]],
    blooms: [[118, 60, 8], [186, 60, 8], [92, 34, 6], [210, 34, 6]],
    roses: [[150, 44, 26], [120, 52, 17], [181, 52, 17]] };

  // gold arabesque crest above the invitation card
  const CREST = `<g fill="none" stroke="url(#gGold)" stroke-width="1.3" stroke-linecap="round">
    <path d="M110 6l4 9 9-4-4 9 9 4-9 4 4 9-9-4-4 9-4-9-9 4 4-9-9-4 9-4-4-9 9 4z" fill="#fff" stroke-width="1.2"/>
    <circle cx="110" cy="24" r="3.2" fill="url(#gGold)" stroke="none"/>
    <path d="M110 46c-10 0-18 8-30 8-14 0-22-12-34-12-9 0-15 6-15 12 0 5 4 8 8 8 5 0 7-4 6-7"/>
    <path d="M110 46c10 0 18 8 30 8 14 0 22-12 34-12 9 0 15 6 15 12 0 5-4 8-8 8-5 0-7-4-6-7"/>
    <path d="M92 40c-6-10-20-12-28-4M128 40c6-10 20-12 28-4M70 30c-8-6-20-4-26 4M150 30c8-6 20-4 26 4"/>
    <path d="M96 52c4 5 9 7 14 7s10-2 14-7"/>
    <circle cx="44" cy="34" r="1.8" fill="url(#gGold)" stroke="none"/><circle cx="176" cy="34" r="1.8" fill="url(#gGold)" stroke="none"/>
    <circle cx="20" cy="56" r="1.5" fill="url(#gGold)" stroke="none"/><circle cx="200" cy="56" r="1.5" fill="url(#gGold)" stroke="none"/>
    <path d="M64 36c2-6 8-8 12-5-4 1-7 3-8 7M156 36c-2-6-8-8-12-5 4 1 7 3 8 7" fill="url(#gGold)" stroke="none"/></g>`;

  // gold line drawings for the program (each shape gets pathLength=1 so it can "draw" itself)
  const LINE = {
    artArch: `<path d="M24 108V58a36 36 0 0 1 72 0v50"/><path d="M33 108V60a27 27 0 0 1 54 0v48"/><path d="M8 108h104"/>
      <circle cx="60" cy="20" r="5"/><path d="M57 20a3 3 0 1 1 6 0"/><path d="M54 22c-7-5-13-3-16 1 5 2 11 2 16-1zM66 22c7-5 13-3 16 1-5 2-11 2-16-1z"/>
      <circle cx="25" cy="102" r="4.5"/><path d="M22 102a3 3 0 1 1 6 0"/><path d="M18 106c-6-3-9 0-10 3 4 1 8 0 10-3zM30 98c4-6 8-6 10-4-3 3-6 4-10 4z"/>
      <circle cx="95" cy="102" r="4.5"/><path d="M92 102a3 3 0 1 1 6 0"/><path d="M102 106c6-3 9 0 10 3-4 1-8 0-10-3zM90 98c-4-6-8-6-10-4 3 3 6 4 10 4z"/>
      <path d="M60 26v22"/><path d="M53 50h14l-2 4v14l2 4H53l2-4V54z"/><path d="M55 54h10M55 68h10"/><path d="M60 57c-2.5 3.5-1.5 6.5 0 7.5 1.5-1 2.5-4 0-7.5z"/><path d="M57 72l3 4 3-4"/>`,
    artCouple: `<circle cx="44" cy="30" r="8"/><path d="M40 39v4M48 39v4"/><path d="M30 52c3-7 9-9 14-9s11 2 14 9"/>
      <path d="M30 52l-2 56M58 52l1 25M44 46l-4 16 4 9 4-9z"/><path d="M41 46l3 2 3-2v4l-3-2-3 2z"/><path d="M38 77l1 31M50 77l-1 31"/>
      <circle cx="77" cy="32" r="7.5"/><path d="M71 26c-9 10-12 34-8 64M84 27c4 8 4 18 2 26"/><path d="M71 49c3-3 9-3 12 0l-2 15h-8z"/>
      <path d="M73 64c-6 14-14 30-18 44h46c-4-14-11-30-18-44"/><path d="M58 54c4 6 7 11 8 16M72 52c-1 7-3 13-6 18"/>
      <circle cx="66" cy="72" r="2.6"/><circle cx="62" cy="74" r="2"/><circle cx="69" cy="75" r="2"/><path d="M66 76l-1 8"/>`,
    artDinner: `<path d="M12 94c18 9 78 9 96 0"/><path d="M20 90h80"/><path d="M26 90a34 32 0 0 1 68 0"/><path d="M34 84a26 22 0 0 1 16-18"/>
      <path d="M60 58v-6"/><circle cx="60" cy="49" r="3.5"/><path d="M52 40c-4-5 0-9-3-14M60 38c-4-5 0-9-3-14M68 40c-4-5 0-9-3-14"/>
      <path d="M10 70v20M8 70c0-5 4-5 4 0M110 70v20M108 70c0-5 4-5 4 0"/><path d="M10 64c-2-3 0-6 0-8 0 2 2 5 0 8zM110 64c-2-3 0-6 0-8 0 2 2 5 0 8z"/>
      <path d="M36 104h48"/>`,
    artCake: `<path d="M24 106h72M60 106v8M46 114h28"/><rect x="30" y="84" width="60" height="22" rx="2"/><rect x="38" y="64" width="44" height="20" rx="2"/><rect x="46" y="46" width="28" height="18" rx="2"/>
      <path d="M30 90c5 4 10 4 15 0s10-4 15 0 10 4 15 0 10-4 15 0M38 70c4 3 8 3 11 0s7-3 11 0 7 3 11 0 7-3 11 0M46 52c3 3 6 3 9 0s6-3 10 0 6 3 9 0"/>
      <circle cx="38" cy="98" r="3"/><circle cx="82" cy="98" r="3"/><circle cx="60" cy="77" r="3"/><path d="M35 101c-3 1-5 0-6-2M85 101c3 1 5 0 6-2"/>
      <path d="M60 46v-8"/><path d="M60 38c-5-6-11-2-8 3l8 6 8-6c3-5-3-9-8-3z"/><path d="M98 40l2 4 4 1-4 1-2 4-2-4-4-1 4-1zM20 54l1.5 3 3 1-3 1-1.5 3-1.5-3-3-1 3-1z"/>`,
    artLodge: `<path d="M18 92h84"/><path d="M30 92V62l30-26 30 26v30"/><path d="M24 64l36-32 36 32"/><path d="M26 61c10-7 22-20 34-30 12 10 24 23 34 30"/>
      <path d="M52 92V74h16v18"/><rect x="36" y="66" width="10" height="10"/><rect x="74" y="66" width="10" height="10"/><path d="M60 46l-6 8h12z"/>
      <path d="M78 46V34h7v18"/><path d="M80 30c-2-4 2-6 0-10M84 28c-2-4 2-6 0-10"/>
      <path d="M12 92l6-16 6 16M10 82l8-12 8 12M98 92l6-16 6 16M96 82l8-12 8 12"/><path d="M44 104c6-4 26-4 32 0"/>`
  };
  const lineSVG = (id) => `<g class="lineart">${LINE[id].replace(/<(path|circle|rect|ellipse)\b/g, '<$1 pathLength="1"')}</g>`;

  function buildDefs() {
    const sym = (id, vb, body) => `<symbol id="${id}" viewBox="${vb}" overflow="visible">${body}</symbol>`;
    $('#art').innerHTML = `<defs>${DEFS}</defs>` +
      sym('clCorner', '0 0 240 200', cluster(CORNER)) +
      sym('clSide', '0 0 120 400', cluster(SIDE)) +
      sym('clTop', '0 0 300 90', cluster(TOP)) +
      sym('crest', '0 0 220 70', CREST) +
      Object.keys(LINE).map((k) => sym(k, '0 0 120 120', lineSVG(k))).join('');
    // program & venue drawings are copied in (not <use>) so they can draw themselves on scroll
    $$('.ev-art svg, .venue-ico').forEach((s) => { const id = $('use', s).getAttribute('href').slice(1); s.innerHTML = lineSVG(id); });
  }

  /* =========================================================
     Arches
     ========================================================= */
  // a Moorish multifoil arch: straight sides, a lobed semicircular top
  function archD(x0, y0, x1, y1, lobes = 9, bulge = .6) {
    const r = (x1 - x0) / 2, cx = x0 + r, cy = y0 + r;
    let d = `M${f1(x0)} ${f1(y1)}L${f1(x0)} ${f1(cy)}`;
    for (let i = 1; i <= lobes; i++) {
      const a = Math.PI - (Math.PI * i) / lobes, px = cx + r * Math.cos(a), py = cy - r * Math.sin(a);
      const pa = Math.PI - (Math.PI * (i - 1)) / lobes, qx = cx + r * Math.cos(pa), qy = cy - r * Math.sin(pa);
      const chord = Math.hypot(px - qx, py - qy);
      d += `A${f1(chord * bulge)} ${f1(chord * bulge)} 0 0 1 ${f1(px)} ${f1(py)}`;
    }
    return d + `L${f1(x1)} ${f1(y1)}Z`;
  }
  function drawCardArches() {
    $$('.arch-card').forEach((card) => {
      const w = card.offsetWidth, h = card.offsetHeight, svg = $('.arch-frame', card);
      if (!w || !h) return;
      const lobes = 11;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.innerHTML = `<defs><filter id="sh${w}x${h}" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#3a332c" flood-opacity=".12"/></filter></defs>
        <path d="${archD(1, 1, w - 1, h - 1, lobes)}" fill="#fff" filter="url(#sh${w}x${h})"/>
        <path d="${archD(1.5, 1.5, w - 1.5, h - 1.5, lobes)}" fill="none" stroke="url(#gGold)" stroke-width="1.8"/>
        <path d="${archD(9, 9, w - 9, h - 9, lobes)}" fill="none" stroke="#4A5A72" stroke-width=".9" opacity=".75"/>
        <path d="${archD(12, 12, w - 12, h - 12, lobes)}" fill="none" stroke="url(#gGold)" stroke-width=".5" opacity=".7"/>`;
    });
  }

  /* =========================================================
     Hero: snowy lodge at sunset inside a golden arch
     ========================================================= */
  const HA = { x0: 28, y0: 26, x1: 372, y1: 604 };
  function pine(x, base, h, w, col, snow = true) {
    let o = `<rect x="${f1(x - w * .045)}" y="${f1(base - h * .1)}" width="${f1(w * .09)}" height="${f1(h * .12)}" fill="#3a2b24"/>`;
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const top = base - h + i * h * .16, bot = top + h * .34, hw = (w / 2) * (.32 + .68 * (i + 1) / tiers);
      o += `<path d="M${f1(x)} ${f1(top)}L${f1(x + hw)} ${f1(bot)}Q${f1(x)} ${f1(bot + h * .05)} ${f1(x - hw)} ${f1(bot)}Z" fill="${col}"/>`;
      if (snow) {
        o += `<path d="M${f1(x - hw)} ${f1(bot)}Q${f1(x)} ${f1(bot + h * .05)} ${f1(x + hw)} ${f1(bot)}L${f1(x + hw * .82)} ${f1(bot - h * .022)}Q${f1(x)} ${f1(bot + h * .012)} ${f1(x - hw * .7)} ${f1(bot - h * .03)}Z" fill="#fbfcff"/>`;
        o += `<path d="M${f1(x)} ${f1(top + 1)}L${f1(x - hw * .55)} ${f1(top + (bot - top) * .62)}L${f1(x - hw * .34)} ${f1(top + (bot - top) * .56)}Z" fill="#f2f5fb" opacity=".8"/>`;
      }
    }
    return o;
  }
  function heroLayers() {
    const R = rng(91);
    // sky
    let stars = ''; for (let i = 0; i < 26; i++) stars += `<circle cx="${f1(40 + R() * 320)}" cy="${f1(-140 + R() * 300)}" r="${f1(.5 + R() * .9)}" fill="#fff" opacity="${f1(.35 + R() * .5)}"/>`;
    const cloud = (x, y, rx, ry, c, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#hCloud${c})" opacity="${o}"/>`;
    const sky = `<defs>
        <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8fc4"/><stop offset=".3" stop-color="#c8a8d3"/><stop offset=".52" stop-color="#eeb7c7"/><stop offset=".72" stop-color="#f8c9a6"/><stop offset=".86" stop-color="#f6d399"/><stop offset="1" stop-color="#f9e2b7"/></linearGradient>
        <radialGradient id="hSun"><stop offset="0" stop-color="#fffbea"/><stop offset=".18" stop-color="#fff0c4" stop-opacity=".95"/><stop offset=".5" stop-color="#f9d59c" stop-opacity=".45"/><stop offset="1" stop-color="#f6d399" stop-opacity="0"/></radialGradient>
        <radialGradient id="hCloudP"><stop offset="0" stop-color="#fbd3dc" stop-opacity=".95"/><stop offset="1" stop-color="#fbd3dc" stop-opacity="0"/></radialGradient>
        <radialGradient id="hCloudW"><stop offset="0" stop-color="#fff7f0" stop-opacity=".9"/><stop offset="1" stop-color="#fff7f0" stop-opacity="0"/></radialGradient>
        <radialGradient id="hCloudL"><stop offset="0" stop-color="#dccbe9" stop-opacity=".9"/><stop offset="1" stop-color="#dccbe9" stop-opacity="0"/></radialGradient></defs>
      <rect x="-40" y="-220" width="480" height="720" fill="url(#hSky)"/>${stars}
      <circle cx="200" cy="405" r="230" fill="url(#hSun)"/><circle cx="200" cy="402" r="20" fill="#fff8e1" opacity=".9"/>
      ${cloud(110, 150, 110, 16, 'L', .8)}${cloud(300, 120, 120, 14, 'L', .7)}${cloud(80, 250, 120, 18, 'P', .9)}${cloud(320, 270, 110, 16, 'P', .85)}
      ${cloud(200, 320, 150, 16, 'W', .75)}${cloud(60, 340, 90, 10, 'W', .6)}${cloud(340, 350, 90, 10, 'P', .7)}`;
    // mountains
    const mtn = `<defs><linearGradient id="hM1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3a1c9"/><stop offset="1" stop-color="#e3cfdc"/></linearGradient>
        <linearGradient id="hM2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9688b3"/><stop offset="1" stop-color="#cdb8d0"/></linearGradient></defs>
      <path d="M-40 420L10 362 48 384 104 330 150 372 204 338 252 376 304 326 352 366 440 340V520H-40Z" fill="url(#hM1)"/>
      <path d="M104 330l-17 18 9-2 8 7 7-9 9 4zM204 338l-14 15 8-1 6 6 6-8 9 3zM304 326l-17 17 9-2 7 7 8-9 9 3zM10 362l-12 14 7-1 5 5 5-7 7 2z" fill="#f6f0f8" opacity=".92"/>
      <path d="M-40 440L30 400 78 418 132 392 186 420 236 398 292 424 344 396 440 430V540H-40Z" fill="url(#hM2)" opacity=".95"/>
      <path d="M132 392l-10 10 6-1 4 4 4-6 6 2zM344 396l-10 10 6-1 4 4 5-6 6 2zM30 400l-9 9 5 0 4 4 4-5 5 1z" fill="#f3ecf6" opacity=".85"/>`;
    // forest, snowfield and lodge
    let forest = ''; for (let x = -30; x < 430; x += 9 + R() * 7) { const h = 22 + R() * 26; forest += `<path d="M${f1(x)} ${f1(452 - h)}L${f1(x + h * .28)} 452H${f1(x - h * .28)}Z" fill="${R() < .5 ? '#6e6a91' : '#625f86'}"/><path d="M${f1(x)} ${f1(452 - h)}l${f1(-h * .1)} ${f1(h * .32)}h${f1(h * .2)}z" fill="#efeaf4" opacity=".7"/>`; }
    const bulbs = Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = 140 + 120 * t, y = 449 + Math.sin(Math.PI * t) * 9; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.9" fill="#fff3c6"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="url(#hGlow)" opacity=".7"/>`; }).join('');
    const win = (x, y, w, h) => `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="4" fill="url(#hGlow)" opacity=".75"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#hWin)"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#4d3427" stroke-width="1.6"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#4d3427" stroke-width="1.8"/>`;
    const lanterns = [[176, 548], [158, 584], [226, 548], [244, 584]].map(([x, y]) => `<circle cx="${x}" cy="${y - 13}" r="10" fill="url(#hGlow)"/><path d="M${x} ${y}v-10" stroke="#3d2d25" stroke-width="1.4"/><rect x="${x - 2.6}" y="${y - 17}" width="5.2" height="7" rx="1" fill="#ffdc8f" stroke="#3d2d25" stroke-width=".8"/>`).join('');
    const lodge = `<defs>
        <linearGradient id="hSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf4"/><stop offset=".5" stop-color="#f3f0f7"/><stop offset="1" stop-color="#dfe2ef"/></linearGradient>
        <radialGradient id="hGlow"><stop offset="0" stop-color="#ffd98f" stop-opacity=".95"/><stop offset=".45" stop-color="#f6c36f" stop-opacity=".45"/><stop offset="1" stop-color="#f6c36f" stop-opacity="0"/></radialGradient>
        <linearGradient id="hWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset="1" stop-color="#ffbd5c"/></linearGradient>
        <linearGradient id="hWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3c2d"/><stop offset=".5" stop-color="#6e4a37"/><stop offset="1" stop-color="#4e3428"/></linearGradient></defs>
      ${forest}
      <path d="M-40 458Q60 436 150 452T300 448T440 452V700H-40Z" fill="url(#hSnow)"/>
      <ellipse cx="200" cy="520" rx="150" ry="34" fill="url(#hGlow)" opacity=".75"/>
      <path d="M200 506C192 530 160 556 150 620H250C240 560 208 530 200 506Z" fill="#e7e2ee" opacity=".8"/>
      <rect x="88" y="466" width="56" height="42" fill="url(#hWood)"/><path d="M84 470L144 446V470Z" fill="#6b4a38"/>
      <path d="M80 472Q84 466 90 465L146 443 147 452 92 474Q86 478 80 472Z" fill="#fff"/>${win(103, 478, 22, 18)}
      <rect x="142" y="438" width="116" height="70" fill="url(#hWood)"/>
      <path d="M160 438v70M180 438v70M220 438v70M240 438v70" stroke="#47302a" stroke-width="2.4" opacity=".7"/><path d="M142 472h116" stroke="#47302a" stroke-width="2.4" opacity=".6"/>
      <path d="M200 370L122 446H278Z" fill="url(#hWood)"/>
      <rect x="232" y="382" width="13" height="34" fill="#7b6c66"/><path d="M230 383h17v-5h-17z" fill="#fff"/>
      <path d="M238 374c-6-8 6-14 0-22s6-14 2-22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>
      <path d="M200 392L168 432H232Z" fill="url(#hWin)"/><path d="M188 398l-6 10 6 2zM200 392v40M178 419h44" stroke="#4d3427" stroke-width="1.8" fill="none"/>
      <circle cx="200" cy="415" r="44" fill="url(#hGlow)" opacity=".55"/>
      <path d="M112 450Q116 446 121 444L200 364 279 444Q285 446 288 451Q276 456 266 447L200 383 134 447Q124 456 112 450Z" fill="#fff"/>
      <path d="M134 447L200 383 266 447" fill="none" stroke="#d9dfec" stroke-width="2"/>
      ${win(152, 452, 24, 30)}${win(224, 452, 24, 30)}
      <rect x="188" y="460" width="24" height="48" fill="url(#hWin)"/><path d="M188 460h24v48h-24z" fill="none" stroke="#4d3427" stroke-width="2"/><circle cx="207" cy="486" r="1.4" fill="#4d3427"/>
      <path d="M140 448Q200 466 260 448" fill="none" stroke="#3d2d25" stroke-width=".8"/>${bulbs}
      <path d="M136 508h128" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      ${lanterns}`;
    // foreground pines and drifts
    const front = `<defs><linearGradient id="hDrift" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4e6f1"/></linearGradient></defs>
      ${pine(52, 612, 272, 118, '#2e4256')}${pine(104, 616, 190, 84, '#3a5168')}${pine(18, 600, 200, 80, '#34495f')}
      ${pine(350, 612, 282, 122, '#2e4256')}${pine(298, 620, 180, 80, '#3a5168')}${pine(388, 602, 210, 86, '#34495f')}
      <path d="M-40 576Q60 556 140 584T300 578T440 572V700H-40Z" fill="url(#hDrift)"/>
      <path d="M-40 600Q90 588 200 604T440 596" fill="none" stroke="#d8deeb" stroke-width="2"/>`;
    return [['sky', sky, .22], ['mtn', mtn, .15], ['lodge', lodge, .08], ['front', front, 0]];
  }
  let layers = [];
  function buildHero() {
    const arch = $('#heroArch'), host = $('#heroSvg'), d = archD(HA.x0, HA.y0, HA.x1, HA.y1, 9);
    // painted layers in a masked window, each its own layer so parallax stays smooth
    const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 620' preserveAspectRatio='none'><path d='${d}'/></svg>`)}")`;
    const win = document.createElement('div'); win.className = 'scene';
    Object.assign(win.style, { position: 'absolute', inset: '0', WebkitMask: `${mask} 0 0 / 100% 100% no-repeat`, mask: `${mask} 0 0 / 100% 100% no-repeat` });
    layers = heroLayers().map(([name, body, k]) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 400 620'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
      Object.assign(s.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', overflow: 'visible', willChange: 'transform' });
      s.innerHTML = body; win.append(s); return { s, k };
    });
    arch.insertBefore(win, host);
    // the golden frame (static, so its glow is painted only once)
    host.innerHTML = `<defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
        <linearGradient id="frameGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dfa3"/><stop offset=".4" stop-color="#c9a461"/><stop offset="1" stop-color="#e3c47e"/></linearGradient></defs>
      <path d="${d}" fill="none" stroke="#f6d399" stroke-width="12" opacity=".75" filter="url(#glow)"/>
      <path d="${archD(HA.x0 - 7, HA.y0 - 7, HA.x1 + 7, HA.y1 + 7, 9)}" fill="none" stroke="url(#frameGold)" stroke-width="1.2" opacity=".85"/>
      <path d="${d}" fill="none" stroke="url(#frameGold)" stroke-width="3.2"/>
      <path d="${archD(HA.x0 + 6, HA.y0 + 6, HA.x1 - 6, HA.y1 - 6, 9)}" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/>`;
    // hanging lights and snowflakes from the top of the arch
    const flake = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><g stroke='#000' stroke-width='1.6' stroke-linecap='round' fill='none'><path d='M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M12 5l-2.4-2.2M12 5l2.4-2.2M12 19l-2.4 2.2M12 19l2.4 2.2'/></g></svg>")}")`;
    const lights = $('#lights'); lights.style.setProperty('--flake', flake);
    const r = (HA.x1 - HA.x0) / 2, cx = HA.x0 + r, cy = HA.y0 + r;
    [[62, 30], [92, 22], [122, 13], [278, 13], [308, 22], [338, 30]].forEach(([x, len], i) => {
      const yTop = cy - Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))) + 4;
      const st = document.createElement('span'); st.className = 'str';
      Object.assign(st.style, { left: (x / 4) + '%', top: (yTop / 6.2) + '%', height: len + '%', animationDelay: (-i * 1.3) + 's', animationDuration: (5 + i % 3) + 's' });
      const n = Math.round(len / 7);
      for (let k = 1; k <= n; k++) { const b = document.createElement('i'); b.style.top = (k / (n + 1) * 100) + '%'; b.style.animationDelay = (-(i * 3 + k) * .37) + 's'; st.append(b); }
      st.append(document.createElement('b')); lights.append(st);
    });
  }

  /* =========================================================
     Envelope with embossed lace
     ========================================================= */
  const env = $('#envelope');
  function flapPath(ctx, kind, W, H) {
    const P = {
      left: [[0, -4], [W * .56, H * .5], [0, H + 4]], right: [[W, -4], [W * .44, H * .5], [W, H + 4]],
      bottom: [[-4, H], [W / 2, H * .44], [W + 4, H]], top: [[-4, 0], [W / 2, H * .56], [W + 4, 0]], topback: [[-4, 0], [W / 2, H * .56], [W + 4, 0]]
    }[kind];
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    ctx.arcTo(P[1][0], P[1][1], P[2][0], P[2][1], Math.min(W, H) * .06);
    ctx.lineTo(P[2][0], P[2][1]);
    if (kind === 'top' || kind === 'topback') { ctx.lineTo(W + 4, -40); ctx.lineTo(-4, -40); }
    ctx.closePath();
    return P;
  }
  function medallion(ctx, R) { // lace / damask relief, drawn around (0,0)
    const ring = (rr, n, s, fn) => { for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate((i / n) * Math.PI * 2 + s); ctx.translate(0, -rr); fn(); ctx.restore(); } };
    const leaf = (l, w) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(w, -l * .3, w * .8, -l * .8, 0, -l); ctx.bezierCurveTo(-w * .8, -l * .8, -w, -l * .3, 0, 0); ctx.fill(); ctx.stroke(); };
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ring(R, 32, 0, () => { ctx.beginPath(); ctx.arc(0, 0, R * .065, Math.PI, 0); ctx.stroke(); });
    ring(R * .88, 40, 0, () => { ctx.beginPath(); ctx.arc(0, 0, R * .016 + .6, 0, Math.PI * 2); ctx.fill(); });
    ring(R * .3, 8, 0, () => leaf(R * .5, R * .13));
    ring(R * .32, 8, Math.PI / 8, () => leaf(R * .3, R * .08));
    ring(R * .62, 8, Math.PI / 8, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(R * .12, -R * .06, R * .1, -R * .2, 0, -R * .2); ctx.bezierCurveTo(-R * .08, -R * .18, -R * .02, -R * .1, R * .05, -R * .12); ctx.stroke(); });
    ctx.beginPath(); ctx.arc(0, 0, R * .24, 0, Math.PI * 2); ctx.stroke();
    ring(R * .14, 10, 0, () => { ctx.beginPath(); ctx.ellipse(0, 0, R * .035, R * .07, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.beginPath(); ctx.arc(0, 0, R * .055, 0, Math.PI * 2); ctx.fill();
  }
  function laceEdge(ctx, a, b, inset, s) { // scallops + dots running parallel to a flap edge
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, n = Math.floor(L / (s * 2.2));
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(uy, ux));
    for (let i = 1; i < n; i++) {
      const x = i * L / n;
      ctx.beginPath(); ctx.arc(x, inset, s, Math.PI, 0, false); ctx.stroke();
      ctx.beginPath(); ctx.arc(x - L / n / 2, inset + s * .9, s * .22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(s * 2, inset + s * 2); ctx.lineTo(L - s * 2, inset + s * 2); ctx.stroke();
    ctx.restore();
  }
  function embossed(ctx, paper, dpr, draw) {
    const pass = (col, ox, oy, blur, fill) => { ctx.save(); ctx.shadowColor = col; ctx.shadowOffsetX = ox * dpr; ctx.shadowOffsetY = oy * dpr; ctx.shadowBlur = blur * dpr; ctx.fillStyle = fill; ctx.strokeStyle = fill; draw(); ctx.restore(); };
    pass('rgba(255,255,255,.95)', -1.1, -1.1, 1.2, paper);
    pass('rgba(105,88,62,.34)', 1.3, 1.5, 2.2, paper);
    pass('rgba(0,0,0,0)', 0, 0, 0, paper);
  }
  function paintFlap(cv) {
    const kind = cv.dataset.flap, W = env.clientWidth, H = env.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const tone = { top: ['#fdfcf9', '#f3efe7'], bottom: ['#f6f2ea', '#ece6da'], left: ['#f8f5ef', '#ece7dd'], right: ['#f4f0e9', '#e9e3d7'], topback: ['#f4e9cf', '#e8d6ad'] }[kind];
    // the flap itself, casting its shadow on the flaps beneath
    ctx.save(); ctx.shadowColor = 'rgba(70,55,35,.22)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = kind === 'top' ? 6 : kind === 'bottom' ? -4 : 0; ctx.shadowOffsetX = kind === 'left' ? 4 : kind === 'right' ? -4 : 0;
    const P = flapPath(ctx, kind, W, H); ctx.fillStyle = tone[0]; ctx.fill(); ctx.restore();
    ctx.save(); flapPath(ctx, kind, W, H); ctx.clip();
    const cxy = { top: [W / 2, H * .22], bottom: [W / 2, H * .8], left: [W * .19, H / 2], right: [W * .81, H / 2], topback: [W / 2, H * .22] }[kind];
    const g = ctx.createRadialGradient(cxy[0], cxy[1], 0, cxy[0], cxy[1], Math.max(W, H) * .75); g.addColorStop(0, tone[0]); g.addColorStop(1, tone[1]);
    ctx.fillStyle = g; ctx.fillRect(0, -40, W, H + 40);
    // paper grain
    const R = rng(kind.length * 31); ctx.globalAlpha = .05;
    for (let i = 0; i < 900; i++) { ctx.fillStyle = R() < .5 ? '#000' : '#fff'; ctx.fillRect(R() * W, R() * H, 1, 1); }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    const Rm = Math.min(W, H) * (kind === 'left' || kind === 'right' ? .15 : .19);
    const paper = tone[0];
    embossed(ctx, kind === 'topback' ? '#efe0bd' : paper, dpr, () => {
      ctx.save(); ctx.translate(cxy[0], cxy[1]); medallion(ctx, Rm); ctx.restore();
      // flourishes either side of the medallion
      [-1, 1].forEach((sd) => {
        ctx.save(); ctx.translate(cxy[0], cxy[1]);
        if (kind === 'left' || kind === 'right') ctx.rotate(Math.PI / 2);
        ctx.scale(sd, 1);
        ctx.beginPath(); ctx.moveTo(Rm * 1.1, 0); ctx.bezierCurveTo(Rm * 1.5, -Rm * .35, Rm * 1.9, Rm * .3, Rm * 2.3, -Rm * .1); ctx.stroke();
        for (let k = 0; k < 4; k++) { const x = Rm * (1.3 + k * .28), y = Math.sin(k * 1.7) * Rm * .12; ctx.beginPath(); ctx.ellipse(x, y - Rm * .1, Rm * .05, Rm * .11, .6 * sd, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.arc(Rm * 2.35, -Rm * .1, Rm * .05, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      if (kind === 'top' || kind === 'topback') { laceEdge(ctx, [W / 2, H * .56], [0, 0], -18, 6); laceEdge(ctx, [W, 0], [W / 2, H * .56], -18, 6); }
      if (kind === 'bottom') { laceEdge(ctx, [0, H], [W / 2, H * .44], 18, 6); laceEdge(ctx, [W / 2, H * .44], [W, H], 18, 6); }
      if (kind === 'left') { laceEdge(ctx, [0, 0], [W * .56, H * .5], 16, 5); laceEdge(ctx, [W * .56, H * .5], [0, H], 16, 5); }
      if (kind === 'right') { laceEdge(ctx, [W * .44, H * .5], [W, 0], -16, 5); laceEdge(ctx, [W, H], [W * .44, H * .5], -16, 5); }
    });
    ctx.restore();
    return P;
  }
  function paintEnvelope() {
    if (!env || env.hidden) return;
    $$('.flap', env).forEach(paintFlap);
    const W = env.clientWidth, H = env.clientHeight, cr = $('#creases');
    cr.setAttribute('viewBox', `0 0 ${W} ${H}`);
    cr.innerHTML = [[[0, 0], [W / 2, H * .56]], [[W, 0], [W / 2, H * .56]], [[0, H], [W / 2, H * .44]], [[W, H], [W / 2, H * .44]]]
      .map(([a, b]) => `<path pathLength="1" d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}"/>`).join('');
    env.style.setProperty('--apex', '56%');
  }

  /* =========================================================
     Music: a soft winter music-box lullaby (Web Audio, no files)
     ========================================================= */
  const Music = (() => {
    let ac = null, master = null, on = false, timer = 0, next = 0, step = 0;
    const btn = $('#music'), BEAT = .42;
    const CH = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]];
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function bell(t, m, v) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain();
      o.type = 'sine'; o.frequency.value = hz(m); o2.type = 'sine'; o2.frequency.value = hz(m) * 3.01;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + 2.4);
      g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(v * .18, t + .005); g2.gain.exponentialRampToValueAtTime(.0005, t + .5);
      o.connect(g).connect(master); o2.connect(g2).connect(master); o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + .6);
    }
    function pad(t, notes, dur) {
      notes.forEach((m, i) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(m - 12); o.detune.value = (i - 1) * 6;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + 1.2); g.gain.setValueAtTime(.022, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur + .8);
        o.connect(g).connect(master); o.start(t); o.stop(t + dur + 1);
      });
    }
    const PAT = [12, 16, 19, 24, 19, 16, 12, 7];
    function tick() {
      while (next < ac.currentTime + .35) {
        const bar = Math.floor(step / 8), i = step % 8, ch = CH[bar % 4];
        if (i === 0) pad(next, ch, BEAT * 8);
        const pick = PAT[i], m = (pick % 12 === 0 ? ch[0] : pick % 12 === 4 || pick === 16 ? ch[1] : ch[2]) + (pick >= 12 ? 12 : 0) + (pick >= 24 ? 12 : 0);
        bell(next, m, i === 0 ? .07 : i === 3 ? .055 : .035);
        if (i === 3 && bar % 2 === 1) bell(next + BEAT * 2, ch[2] + 24, .04);
        next += BEAT; step++;
      }
    }
    function start() {
      try {
        if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; master.connect(lp).connect(ac.destination); master.gain.value = 0; }
        ac.resume();
        master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(.55, ac.currentTime + 3);
        next = Math.max(next, ac.currentTime + .1); clearInterval(timer); timer = setInterval(tick, 120); tick();
        on = true; btn.setAttribute('aria-pressed', 'true');
      } catch (e) { /* no audio on this device */ }
    }
    function stop() {
      if (!ac) return; on = false; btn.setAttribute('aria-pressed', 'false');
      master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(master.gain.value, ac.currentTime); master.gain.linearRampToValueAtTime(0, ac.currentTime + .6);
      setTimeout(() => { if (!on) { clearInterval(timer); ac.suspend(); } }, 700);
    }
    btn.addEventListener('click', () => { if (on) { stop(); try { localStorage.setItem('walima-zh-music', 'off'); } catch (e) {} } else { start(); try { localStorage.removeItem('walima-zh-music'); } catch (e) {} } });
    document.addEventListener('visibilitychange', () => { if (!ac || !on) return; if (document.hidden) ac.suspend(); else ac.resume(); });
    const muted = () => { try { return localStorage.getItem('walima-zh-music') === 'off'; } catch (e) { return false; } };
    return { start, stop, muted };
  })();

  /* =========================================================
     Opening
     ========================================================= */
  const main = $('#main');
  let opened = false;
  function open() {
    if (opened) return; opened = true;
    if (!Music.muted()) Music.start();
    env.classList.add('opening');
    const T = REDUCE ? [0, 200, 500] : [380, 1500, 2600];
    setTimeout(() => env.classList.add('parting'), T[0]);
    setTimeout(() => {
      document.body.classList.remove('locked'); main.classList.add('show'); env.classList.add('gone');
      window.scrollTo(0, 0); revealHero();
    }, T[1]);
    setTimeout(() => { env.hidden = true; }, T[2]);
  }
  $('#seal').addEventListener('click', open);

  /* =========================================================
     Scroll: reveals, timeline, parallax
     ========================================================= */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  function revealHero() { $$('.hero .rv').forEach((el) => el.classList.add('in')); }
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY, hh = $('#hero').offsetHeight;
      if (y < hh * 1.1 && !REDUCE) { const sc = $('#heroArch').offsetHeight / 620; layers.forEach((l) => { l.s.style.transform = `translate3d(0,${f1(y * l.k * sc * .9)}px,0)`; }); }
      const tl = $('#timeline').getBoundingClientRect(), vh = innerHeight;
      $('#tlFill').style.setProperty('--p', clamp((vh * .7 - tl.top) / tl.height, 0, 1).toFixed(3));
    });
  }

  /* =========================================================
     Floating snow & golden dust
     ========================================================= */
  function snow() {
    const cv = $('#snow'), ctx = cv.getContext('2d');
    if (REDUCE) { cv.remove(); return; }
    let W = 0, H = 0, dpr = 1, flakes = [];
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 32;
    { const g = sprite.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,250,236,.9)'); gr.addColorStop(.6, 'rgba(232,200,130,.35)'); gr.addColorStop(1, 'rgba(232,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
    function size() {
      W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp(W * H / 8500, 26, 70));
      while (flakes.length < n) flakes.push(make(true)); flakes.length = n;
    }
    const make = (any) => ({ x: Math.random() * W, y: any ? Math.random() * H : -10, r: 2 + Math.random() * 4.5, vy: 12 + Math.random() * 26, ph: Math.random() * 6.3, sw: 8 + Math.random() * 18, a: .45 + Math.random() * .5 });
    let last = 0;
    function frame(t) {
      requestAnimationFrame(frame);
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      if (document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.vy * dt; f.ph += dt * .8;
        if (f.y > H + 10) Object.assign(f, make(false));
        ctx.globalAlpha = f.a; ctx.drawImage(sprite, f.x + Math.sin(f.ph) * f.sw - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
      ctx.globalAlpha = 1;
    }
    size(); addEventListener('resize', size); requestAnimationFrame(frame);
  }

  /* =========================================================
     Countdown & RSVP
     ========================================================= */
  function countdown() {
    const when = new Date('2027-01-23T16:00:00+04:30'), el = $('#countdown');
    const upd = () => {
      const d = Math.ceil((when - Date.now()) / 864e5);
      el.textContent = d > 1 ? `${d} days to go` : d === 1 ? 'Tomorrow, Insha’Allah' : d === 0 ? 'Today is the day' : 'Thank you for celebrating with us';
    };
    upd(); setInterval(upd, 6e4);
  }
  function rsvp() {
    const KEY = 'walima-zh-rsvp', form = $('#rsvpForm'), name = $('#rName'), out = $('#rGuests'), gf = $('#guestsField');
    let att = 'yes', guests = 2;
    const setAtt = (v) => { att = v; $$('.toggle button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.att === v))); gf.classList.toggle('off', v === 'no'); };
    const setG = (n) => { guests = clamp(n, 1, 8); out.textContent = guests; $$('.stepper button').forEach((b) => { b.disabled = (b.dataset.step === '-1' && guests <= 1) || (b.dataset.step === '1' && guests >= 8); }); };
    $$('.toggle button').forEach((b) => b.addEventListener('click', () => setAtt(b.dataset.att)));
    $$('.stepper button').forEach((b) => b.addEventListener('click', () => setG(guests + Number(b.dataset.step))));
    const show = (r) => {
      form.hidden = true; $('#thanks').hidden = false;
      $('#thanksName').textContent = `, ${r.name.split(' ')[0]}`;
      $('#thanksMsg').textContent = r.att === 'yes' ? `We have saved ${r.guests === 1 ? 'a place for you' : `${r.guests} places for your party`}. We look forward to celebrating with you.` : 'We will miss you — thank you for letting us know, and for your duas.';
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = name.value.trim();
      $('#rNameErr').hidden = !!n;
      if (!n) { name.focus(); return; }
      const r = { name: n, att, guests: att === 'yes' ? guests : 0, at: new Date().toISOString() };
      try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (err) {}
      show(r);
    });
    name.addEventListener('input', () => { if (name.value.trim()) $('#rNameErr').hidden = true; });
    $('#editRsvp').addEventListener('click', () => { form.hidden = false; $('#thanks').hidden = true; name.focus(); });
    setAtt('yes'); setG(2);
    try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r && r.name) { name.value = r.name; setAtt(r.att); if (r.guests) setG(r.guests); show(r); } } catch (e) {}
  }

  /* =========================================================
     Boot
     ========================================================= */
  buildDefs();
  buildHero();
  paintEnvelope();
  drawCardArches();
  countdown(); rsvp(); snow();
  $$('.rv:not(.hero .rv), .ev').forEach((el) => io.observe(el));
  addEventListener('scroll', onScroll, { passive: true });
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!opened) paintEnvelope(); drawCardArches(); onScroll(); }, 150); });
  if (document.fonts) document.fonts.ready.then(() => { drawCardArches(); });
  const ro = new ResizeObserver(() => drawCardArches()); $$('.arch-card').forEach((c) => ro.observe(c));
  onScroll();
  // a guest returning to the link later can skip straight in with #open
  if (location.hash === '#open') { REDUCE ? open() : setTimeout(open, 300); }
})();
