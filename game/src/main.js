// TWIN TIDES — the harbour that changed overnight.
// A spot-the-difference game: two near-identical pictures side by side,
// markers on the differences found, a counter of how many remain, and a
// ledger that names every slip the night moved. 8 worlds x 4 plates,
// 348 named slips, 7 slip kinds, blink comparator, loupe, atlas,
// daily seeded plate and endless tide mode. All art drawn in code.
'use strict';
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 800;
const PANEL = { y: 92, w: 596, h: 548, lx: 24, rx: 660 };
const offL = document.createElement('canvas'); offL.width = PANEL.w; offL.height = PANEL.h;
const offR = document.createElement('canvas'); offR.width = PANEL.w; offR.height = PANEL.h;

// ---------- seeded rng ----------
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- worlds ----------
const WORLDS = [
  { name: 'Harbour Dawn', sky: ['#ffe3b3', '#ffb08a'], far: '#8a7a9e', mid: '#4a6a7a', ground: '#2e6f8e', ground2: '#1d4e66', sun: '#fff3c4', sunY: 0.30, water: true,
    kinds: ['boat', 'buoy', 'house', 'lamp', 'gull', 'cloud', 'flag', 'barrel', 'crate', 'sign', 'tree', 'shell'],
    plates: ['First Light Quay', 'The Fish Market', 'Gull Rock Anchorage', 'Lantern Pier at Dusk'] },
  { name: 'Night Market', sky: ['#2b2a5e', '#7a3b69'], far: '#3d2c63', mid: '#2a2148', ground: '#4a2c4f', ground2: '#35203c', sun: '#f7e8b0', sunY: 0.16, moon: true,
    kinds: ['lantern', 'house', 'stall', 'lamp', 'star', 'flag', 'barrel', 'crate', 'sign', 'umbrella', 'tree', 'balloon'],
    plates: ['Paper Lantern Row', 'The Spice Stalls', 'Rooftop Tea Garden', 'Midnight Fair'] },
  { name: 'Alpine Village', sky: ['#bfe6ff', '#eaf7ff'], far: '#9db8d6', mid: '#5f83a8', ground: '#eef6fb', ground2: '#cfe3f2', sun: '#fff8d6', sunY: 0.18, snow: true,
    kinds: ['chalet', 'pine', 'snowman', 'lamp', 'cloud', 'flag', 'rock', 'sign', 'tree', 'bird', 'crate', 'star'],
    plates: ['Pinewood Hamlet', 'The Frozen Millpond', 'Chapel Hill', 'Blizzard Pass'] },
  { name: 'Desert Caravan', sky: ['#ffe3ae', '#ffb36b'], far: '#d98e5f', mid: '#b96a44', ground: '#e8b877', ground2: '#cf9450', sun: '#fff0b8', sunY: 0.24,
    kinds: ['tent', 'cactus', 'rock', 'flag', 'sign', 'barrel', 'crate', 'bird', 'cloud', 'lamp', 'umbrella', 'star'],
    plates: ['The Salt Flats Camp', 'Oasis of Seven Palms', 'Dune Sea Crossing', 'Caravanserai Gate'] },
  { name: 'Rainforest Falls', sky: ['#a8e6c9', '#e2f7d9'], far: '#4d9a72', mid: '#2f7355', ground: '#1f5c43', ground2: '#16452f', sun: '#fff6c9', sunY: 0.15, falls: true,
    kinds: ['tree', 'mushroom', 'flower', 'bird', 'rock', 'sign', 'lantern', 'cloud', 'buoy', 'shell', 'flag', 'crate'],
    plates: ['Canopy Walkway', 'The Twin Waterfalls', 'Orchid Hollow', 'Riverbend Camp'] },
  { name: 'Bakery Street', sky: ['#ffe9c9', '#ffd1dc'], far: '#d99a8a', mid: '#a96a72', ground: '#8a6a5e', ground2: '#6e5148', sun: '#fff3c4', sunY: 0.20,
    kinds: ['house', 'stall', 'lamp', 'sign', 'umbrella', 'barrel', 'crate', 'flower', 'tree', 'flag', 'bird', 'balloon'],
    plates: ['Croissant Corner', 'The Flour Mill Lane', 'Window-Box Row', 'Sunday Market Square'] },
  { name: 'Undersea Reef', sky: ['#0f5e8c', '#083a5e'], far: '#0d4a73', mid: '#0a3a5c', ground: '#d9c48f', ground2: '#b89a5e', sun: '#bfeaff', sunY: 0.10, water: true, sea: true,
    kinds: ['fish', 'coral', 'shell', 'rock', 'star', 'buoy', 'boat', 'lantern', 'flower', 'sign', 'crate', 'mushroom'],
    plates: ['Kelp Cathedral', 'The Sunken Bell', 'Coral Market', 'Abyssal Garden'] },
  { name: 'Starport Dusk', sky: ['#1c2a5e', '#5e2a6e'], far: '#2c3568', mid: '#1e2448', ground: '#3a3f66', ground2: '#282c4a', sun: '#ffd9a0', sunY: 0.34, moon: true,
    kinds: ['rocket', 'planet', 'star', 'lamp', 'sign', 'crate', 'barrel', 'flag', 'balloon', 'house', 'tree', 'lantern'],
    plates: ['Pad Nine at Dusk', 'The Customs Dome', 'Rover Yard', 'Last Ferry to Orbit'] },
];
const PALETTE = ['#e4572e', '#f2a03d', '#f7d154', '#7fb069', '#2a9d8f', '#277da1', '#5e60ce', '#9d4edd', '#ef476f', '#ffffff', '#8a5a44', '#37474f'];
const NOUN = { boat: 'fishing boat', buoy: 'harbour buoy', house: 'cottage', chalet: 'chalet', lamp: 'street lamp', gull: 'gull', bird: 'songbird', cloud: 'cloud', flag: 'signal flag', barrel: 'oak barrel', crate: 'fish crate', sign: 'painted sign', tree: 'plane tree', pine: 'pine', shell: 'conch shell', lantern: 'paper lantern', stall: 'market stall', star: 'star', umbrella: 'parasol', balloon: 'balloon', snowman: 'snowman', rock: 'boulder', tent: 'caravan tent', cactus: 'saguaro', mushroom: 'toadstool', flower: 'orchid', fish: 'reef fish', coral: 'coral fan', rocket: 'ferry rocket', planet: 'ringed planet' };
const BAND = { cloud: [0.04, 0.30], gull: [0.06, 0.34], bird: [0.08, 0.38], star: [0.03, 0.40], balloon: [0.06, 0.36], planet: [0.05, 0.30], rocket: [0.30, 0.72], fish: [0.18, 0.78], boat: [0.52, 0.80], buoy: [0.58, 0.86], house: [0.44, 0.74], chalet: [0.44, 0.74], stall: [0.50, 0.76], tent: [0.50, 0.76], tree: [0.42, 0.76], pine: [0.40, 0.76], lamp: [0.48, 0.78], lantern: [0.30, 0.66], flag: [0.40, 0.72], sign: [0.56, 0.84], snowman: [0.58, 0.84], cactus: [0.52, 0.82], coral: [0.60, 0.90], mushroom: [0.66, 0.92], flower: [0.70, 0.94], shell: [0.74, 0.95], rock: [0.66, 0.94], barrel: [0.68, 0.92], crate: [0.68, 0.92], umbrella: [0.54, 0.82] };
const SLIP_KINDS = ['vanished', 'appeared', 'repainted', 'resized', 'shifted', 'mirrored', 'pattern'];
const SLIP_TEXT = {
  vanished: n => `the ${n} vanished overnight`,
  appeared: n => `a ${n} appeared from nowhere`,
  repainted: n => `the ${n} was repainted`,
  resized: n => `the ${n} changed size`,
  shifted: n => `the ${n} drifted sideways`,
  mirrored: n => `the ${n} faces the other way`,
  pattern: n => `the ${n} lost its stripes`,
};

// ---------- object art (all drawn in code, no assets) ----------
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function tri(g, x1, y1, x2, y2, x3, y3) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); }
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255), gg = clamp(((n >> 8) & 255) * f, 0, 255), b = clamp((n & 255) * f, 0, 255);
  return `rgb(${r | 0},${gg | 0},${b | 0})`;
}
// draw one object centred at (0,0), size s (~half-width), colour c, flip f, stripes p
function drawObj(g, kind, s, c, f, p, t) {
  g.save(); g.scale(f, 1); g.lineJoin = 'round';
  const d = shade(c, 0.68), l = shade(c, 1.25);
  switch (kind) {
    case 'house': case 'chalet': {
      g.fillStyle = '#f6ead8'; rr(g, -s * .8, -s * .2, s * 1.6, s * 1.1, 3); g.fill();
      g.fillStyle = c; tri(g, -s, -s * .2, s, -s * .2, 0, -s * 1.05); g.fill();
      g.fillStyle = d; rr(g, s * .42, -s * .95, s * .3, s * .55, 2); g.fill();
      g.fillStyle = '#5a3d2b'; rr(g, -s * .22, s * .28, s * .44, s * .62, 3); g.fill();
      g.fillStyle = '#ffd76e'; rr(g, -s * .62, s * .08, s * .34, s * .34, 2); g.fill(); rr(g, s * .3, s * .08, s * .34, s * .34, 2); g.fill();
      if (p) { g.fillStyle = c; for (let i = 0; i < 3; i++) g.fillRect(-s * .8, s * .62 + i * s * .1, s * 1.6, s * .05); }
      break; }
    case 'tree': {
      g.fillStyle = '#6b4632'; g.fillRect(-s * .12, 0, s * .24, s * .95);
      g.fillStyle = c; circ(g, 0, -s * .45, s * .72); g.fill(); circ(g, -s * .5, -s * .1, s * .45); g.fill(); circ(g, s * .5, -s * .1, s * .45); g.fill();
      g.fillStyle = l; circ(g, -s * .25, -s * .62, s * .3); g.fill();
      if (p) { g.fillStyle = '#ef476f'; [[-.4, -.3], [.3, -.55], [.05, -.15], [-.15, -.8]].forEach(([x, y]) => { circ(g, x * s, y * s, s * .11); g.fill(); }); }
      break; }
    case 'pine': {
      g.fillStyle = '#5a3d2b'; g.fillRect(-s * .1, s * .55, s * .2, s * .4);
      g.fillStyle = c; for (let i = 0; i < 3; i++) { const w = s * (0.95 - i * .24), y = s * .62 - i * s * .5; tri(g, -w, y, w, y, 0, y - s * .72); g.fill(); }
      g.fillStyle = '#ffffff'; tri(g, -s * .2, -s * .82, s * .2, -s * .82, 0, -s * 1.1); g.fill();
      if (p) { g.fillStyle = '#ffd76e'; [[0, -.35], [-.3, .1], [.28, .3]].forEach(([x, y]) => { circ(g, x * s, y * s, s * .09); g.fill(); }); }
      break; }
    case 'lamp': {
      g.fillStyle = '#2f3e46'; g.fillRect(-s * .07, -s * .7, s * .14, s * 1.65);
      g.fillStyle = '#ffd76e'; circ(g, 0, -s * .85, s * .34); g.fill();
      g.strokeStyle = '#2f3e46'; g.lineWidth = s * .09; circ(g, 0, -s * .85, s * .34); g.stroke();
      g.fillStyle = c; tri(g, -s * .48, -s * 1.08, s * .48, -s * 1.08, 0, -s * 1.42); g.fill();
      break; }
    case 'lantern': {
      g.strokeStyle = '#3a2c4a'; g.lineWidth = s * .06; g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(0, -s * .78); g.stroke();
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s * .62, s * .8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = d; g.lineWidth = s * .05;
      for (const k of [-.38, 0, .38]) { g.beginPath(); g.ellipse(k * s, 0, s * .24, s * .78, 0, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#ffd76e'; g.fillRect(-s * .3, -s * .9, s * .6, s * .14); g.fillRect(-s * .3, s * .76, s * .6, s * .14);
      if (p) { g.fillStyle = '#fff3c4'; circ(g, 0, 0, s * .2); g.fill(); }
      break; }
    case 'boat': {
      g.fillStyle = c; g.beginPath(); g.moveTo(-s, s * .25); g.lineTo(s, s * .25); g.lineTo(s * .68, s * .78); g.lineTo(-s * .68, s * .78); g.closePath(); g.fill();
      g.fillStyle = d; g.fillRect(-s, s * .12, s * 2, s * .16);
      g.strokeStyle = '#5a3d2b'; g.lineWidth = s * .1; g.beginPath(); g.moveTo(0, s * .2); g.lineTo(0, -s * 1.15); g.stroke();
      g.fillStyle = '#ffffff'; tri(g, s * .08, -s * 1.1, s * .08, s * .05, s * .78, s * .05); g.fill();
      g.fillStyle = l; tri(g, -s * .08, -s * .95, -s * .08, s * .05, -s * .62, s * .05); g.fill();
      if (p) { g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { circ(g, (i - 1) * s * .42, s * .5, s * .11); g.fill(); } }
      break; }
    case 'buoy': {
      g.fillStyle = c; tri(g, -s * .55, s * .8, s * .55, s * .8, 0, -s * .7); g.fill();
      if (p) { g.fillStyle = '#ffffff'; g.fillRect(-s * .36, s * .05, s * .72, s * .26); g.fillRect(-s * .2, -s * .42, s * .4, s * .2); }
      g.fillStyle = '#ffd76e'; circ(g, 0, -s * .85, s * .2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = s * .07; g.beginPath(); g.ellipse(0, s * .88, s * .8, s * .16, 0, 0, Math.PI * 2); g.stroke();
      break; }
    case 'gull': case 'bird': {
      const flap = Math.sin(t * 6 + s) * s * .18;
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s * .62, s * .34, -.15, 0, Math.PI * 2); g.fill();
      g.fillStyle = l; tri(g, -s * .1, -s * .1, -s * .95, -s * .62 - flap, s * .25, -s * .28); g.fill();
      g.fillStyle = '#ffffff'; circ(g, s * .55, -s * .22, s * .26); g.fill();
      g.fillStyle = '#f2a03d'; tri(g, s * .78, -s * .22, s * 1.08, -s * .12, s * .78, -s * .04); g.fill();
      g.fillStyle = '#22303a'; circ(g, s * .6, -s * .28, s * .06); g.fill();
      if (p) { g.fillStyle = d; tri(g, -s * .55, 0, -s * 1.05, s * .3, -s * .4, s * .32); g.fill(); }
      break; }
    case 'cloud': {
      g.fillStyle = c; circ(g, -s * .45, s * .1, s * .42); g.fill(); circ(g, 0, -s * .18, s * .55); g.fill(); circ(g, s * .5, s * .08, s * .4); g.fill();
      rr(g, -s * .8, s * .02, s * 1.6, s * .42, s * .2); g.fill();
      if (p) { g.strokeStyle = '#7fc8e8'; g.lineWidth = s * .07; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * s * .4, s * .55); g.lineTo(i * s * .4 - s * .12, s * .9); g.stroke(); } }
      break; }
    case 'flag': {
      g.strokeStyle = '#5a3d2b'; g.lineWidth = s * .09; g.beginPath(); g.moveTo(0, s * .95); g.lineTo(0, -s * 1.1); g.stroke();
      const wv = Math.sin(t * 4 + s * 2) * s * .1;
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -s * 1.1); g.quadraticCurveTo(s * .55, -s * 1.22 + wv, s * 1.05, -s * .92 + wv);
      g.quadraticCurveTo(s * .55, -s * .72 + wv, 0, -s * .58); g.closePath(); g.fill();
      if (p) { g.fillStyle = '#ffffff'; circ(g, s * .42, -s * .86 + wv * .6, s * .16); g.fill(); }
      break; }
    case 'barrel': {
      g.fillStyle = c; rr(g, -s * .55, -s * .8, s * 1.1, s * 1.6, s * .3); g.fill();
      g.fillStyle = d; g.fillRect(-s * .58, -s * .45, s * 1.16, s * .14); g.fillRect(-s * .58, s * .32, s * 1.16, s * .14);
      g.fillStyle = l; g.fillRect(-s * .2, -s * .8, s * .16, s * 1.6);
      break; }
    case 'crate': {
      g.fillStyle = c; rr(g, -s * .75, -s * .6, s * 1.5, s * 1.3, 3); g.fill();
      g.strokeStyle = d; g.lineWidth = s * .1; rr(g, -s * .75, -s * .6, s * 1.5, s * 1.3, 3); g.stroke();
      g.beginPath(); g.moveTo(-s * .75, -s * .6); g.lineTo(s * .75, s * .7); g.moveTo(s * .75, -s * .6); g.lineTo(-s * .75, s * .7); g.stroke();
      if (p) { g.fillStyle = '#ef476f'; circ(g, -s * .3, -s * .78, s * .2); g.fill(); circ(g, s * .25, -s * .8, s * .2); g.fill(); }
      break; }
    case 'sign': {
      g.fillStyle = '#5a3d2b'; g.fillRect(-s * .08, -s * .2, s * .16, s * 1.15);
      g.fillStyle = c; rr(g, -s * .85, -s * .95, s * 1.7, s * .72, s * .12); g.fill();
      g.fillStyle = '#ffffff'; circ(g, 0, -s * .59, s * .2); g.fill();
      if (p) { g.fillStyle = d; g.fillRect(-s * .6, -s * .34, s * 1.2, s * .1); }
      break; }
    case 'shell': {
      g.fillStyle = c; g.beginPath(); g.arc(0, s * .45, s * .8, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = d; g.lineWidth = s * .06;
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, s * .45); g.lineTo(i * s * .36, s * .45 - Math.sqrt(Math.max(0, .64 - (i * .36) ** 2)) * s); g.stroke(); }
      if (p) { g.fillStyle = '#ffffff'; circ(g, 0, s * .1, s * .14); g.fill(); }
      break; }
    case 'stall': {
      g.fillStyle = '#8a5a44'; rr(g, -s * .8, s * .05, s * 1.6, s * .85, 3); g.fill();
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : c; g.beginPath(); g.moveTo(-s + i * s * .5, -s * .25); g.lineTo(-s * .75 + i * s * .5, -s * .95); g.lineTo(-s * .25 + i * s * .5, -s * .95); g.lineTo(-s * .5 + i * s * .5, -s * .25); g.closePath(); g.fill(); }
      g.fillStyle = '#ffd76e'; for (let i = 0; i < 3; i++) { circ(g, (i - 1) * s * .45, s * .32, s * .17); g.fill(); }
      if (p) { g.fillStyle = '#ef476f'; circ(g, 0, -s * .02, s * .15); g.fill(); }
      break; }
    case 'umbrella': {
      g.strokeStyle = '#5a3d2b'; g.lineWidth = s * .08; g.beginPath(); g.moveTo(0, -s * .5); g.lineTo(0, s * .95); g.stroke();
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : c; g.beginPath(); g.moveTo(0, -s * .95); g.arc(0, -s * .1, s * 1.05, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); g.closePath(); g.fill(); }
      break; }
    case 'balloon': {
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -s * .35, s * .68, s * .85, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = l; g.beginPath(); g.ellipse(-s * .22, -s * .6, s * .2, s * .38, -.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a3d2b'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(0, s * .5); g.quadraticCurveTo(s * .25, s * .85, 0, s * 1.2); g.stroke();
      if (p) { g.fillStyle = '#ffffff'; circ(g, s * .2, -s * .2, s * .15); g.fill(); circ(g, -s * .3, -s * .05, s * .11); g.fill(); }
      break; }
    case 'star': {
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? s * .45 : s; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.fill();
      if (p) { g.fillStyle = '#ffffff'; circ(g, 0, 0, s * .18); g.fill(); }
      break; }
    case 'snowman': {
      g.fillStyle = '#ffffff'; circ(g, 0, s * .45, s * .62); g.fill(); circ(g, 0, -s * .42, s * .42); g.fill();
      g.fillStyle = c; g.fillRect(-s * .42, -s * .72, s * .84, s * .16); g.fillRect(-s * .28, -s * 1.12, s * .56, s * .44);
      g.fillStyle = '#f27d16'; tri(g, s * .1, -s * .42, s * .62, -s * .34, s * .1, -s * .26); g.fill();
      g.fillStyle = '#22303a'; circ(g, -s * .15, -s * .55, s * .06); g.fill(); circ(g, s * .15, -s * .55, s * .06); g.fill();
      if (p) { g.fillStyle = '#ef476f'; g.fillRect(-s * .34, -s * .08, s * .68, s * .16); }
      break; }
    case 'rock': {
      g.fillStyle = c; g.beginPath(); g.moveTo(-s, s * .7); g.lineTo(-s * .6, -s * .35); g.lineTo(-s * .05, -s * .75); g.lineTo(s * .65, -s * .3); g.lineTo(s, s * .7); g.closePath(); g.fill();
      g.fillStyle = l; tri(g, -s * .05, -s * .75, s * .65, -s * .3, -s * .1, s * .7); g.fill();
      if (p) { g.fillStyle = '#7fb069'; circ(g, -s * .35, -s * .3, s * .2); g.fill(); }
      break; }
    case 'tent': {
      g.fillStyle = c; tri(g, -s * 1.05, s * .85, s * 1.05, s * .85, 0, -s * .95); g.fill();
      g.fillStyle = d; tri(g, -s * .38, s * .85, s * .38, s * .85, 0, -s * .1); g.fill();
      g.fillStyle = '#ffd76e'; tri(g, 0, -s * .95, s * .5, -s * .78, 0, -s * .6); g.fill();
      if (p) { g.fillStyle = '#ffffff'; g.fillRect(-s * .8, s * .45, s * 1.6, s * .12); }
      break; }
    case 'cactus': {
      g.fillStyle = c; rr(g, -s * .28, -s * 1.0, s * .56, s * 1.95, s * .28); g.fill();
      rr(g, -s * .85, -s * .45, s * .34, s * .8, s * .17); g.fill(); rr(g, s * .52, -s * .7, s * .34, s * .95, s * .17); g.fill();
      g.fillRect(-s * .85, s * .05, s * .6, s * .3); g.fillRect(s * .28, -s * .05, s * .58, s * .3);
      if (p) { g.fillStyle = '#ef476f'; circ(g, 0, -s * 1.05, s * .18); g.fill(); }
      break; }
    case 'mushroom': {
      g.fillStyle = '#f6ead8'; rr(g, -s * .3, -s * .1, s * .6, s * .95, s * .2); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(0, -s * .05, s * .95, Math.PI, 0); g.closePath(); g.fill();
      if (p) { g.fillStyle = '#ffffff'; [[-.45, -.45], [.1, -.7], [.5, -.35]].forEach(([x, y]) => { circ(g, x * s, y * s, s * .15); g.fill(); }); }
      break; }
    case 'flower': {
      g.strokeStyle = '#2f7a4d'; g.lineWidth = s * .09; g.beginPath(); g.moveTo(0, s * .95); g.quadraticCurveTo(s * .15, s * .3, 0, -s * .25); g.stroke();
      g.fillStyle = '#2f7a4d'; g.beginPath(); g.ellipse(s * .3, s * .45, s * .34, s * .15, -.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circ(g, Math.cos(a) * s * .42, -s * .45 + Math.sin(a) * s * .42, s * .3); g.fill(); }
      g.fillStyle = '#ffd76e'; circ(g, 0, -s * .45, s * .26); g.fill();
      break; }
    case 'fish': {
      const wag = Math.sin(t * 5 + s * 3) * s * .12;
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s * .85, s * .42, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = d; tri(g, -s * .7, 0, -s * 1.25, -s * .5 + wag, -s * 1.25, s * .5 + wag); g.fill();
      if (p) { g.fillStyle = '#ffffff'; g.fillRect(-s * .25, -s * .4, s * .22, s * .8); g.fillRect(s * .28, -s * .36, s * .18, s * .72); }
      g.fillStyle = '#ffffff'; circ(g, s * .5, -s * .12, s * .13); g.fill();
      g.fillStyle = '#22303a'; circ(g, s * .53, -s * .12, s * .06); g.fill();
      break; }
    case 'coral': {
      g.strokeStyle = c; g.lineWidth = s * .22; g.lineCap = 'round';
      const branch = (x, y, a, len, w) => { if (len < s * .3) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); branch(x2, y2, a - .55, len * .68, w * .7); branch(x2, y2, a + .5, len * .68, w * .7); };
      branch(0, s * .9, -Math.PI / 2, s * .85, s * .26);
      if (p) { g.fillStyle = '#ffd76e'; circ(g, -s * .5, -s * .5, s * .13); g.fill(); circ(g, s * .55, -s * .65, s * .13); g.fill(); }
      break; }
    case 'rocket': {
      g.fillStyle = '#eef2f6'; g.beginPath(); g.moveTo(0, -s * 1.25); g.quadraticCurveTo(s * .55, -s * .5, s * .5, s * .55); g.lineTo(-s * .5, s * .55); g.quadraticCurveTo(-s * .55, -s * .5, 0, -s * 1.25); g.fill();
      g.fillStyle = c; tri(g, -s * .5, s * .1, -s * .95, s * .85, -s * .45, s * .85); g.fill(); tri(g, s * .5, s * .1, s * .95, s * .85, s * .45, s * .85); g.fill();
      g.fillStyle = '#277da1'; circ(g, 0, -s * .35, s * .26); g.fill();
      g.strokeStyle = c; g.lineWidth = s * .08; circ(g, 0, -s * .35, s * .26); g.stroke();
      if (p) { g.fillStyle = '#ffb36b'; tri(g, -s * .3, s * .6, s * .3, s * .6, 0, s * 1.25 + Math.sin(t * 9) * s * .12); g.fill(); }
      break; }
    case 'planet': {
      g.fillStyle = c; circ(g, 0, 0, s * .72); g.fill();
      g.fillStyle = l; circ(g, -s * .25, -s * .3, s * .2); g.fill(); circ(g, s * .3, s * .25, s * .16); g.fill();
      g.strokeStyle = '#ffd76e'; g.lineWidth = s * .13; g.beginPath(); g.ellipse(0, s * .12, s * 1.2, s * .32, -.22, 0, Math.PI * 2); g.stroke();
      break; }
    default: { g.fillStyle = c; circ(g, 0, 0, s * .7); g.fill(); }
  }
  g.restore();
}

// ---------- plate generation ----------
function makePlate(worldIdx, plateIdx, seedOverride) {
  const world = WORLDS[worldIdx];
  const seed = seedOverride != null ? seedOverride : (worldIdx * 1000 + plateIdx * 77 + 12345);
  const r = rng(seed);
  const diffCount = 7 + plateIdx * 2 + (worldIdx % 3); // 7..15
  const objects = [];
  const target = 84 + plateIdx * 8;
  let guard = 0;
  while (objects.length < target && guard++ < 4000) {
    const kind = pick(r, world.kinds);
    const band = BAND[kind] || [0.4, 0.9];
    const x = 0.045 + r() * 0.91;
    const y = band[0] + r() * (band[1] - band[0]);
    const s = (kind === 'house' || kind === 'chalet' || kind === 'rocket' || kind === 'stall' || kind === 'tent') ? 30 + r() * 16
      : (kind === 'cloud' || kind === 'planet') ? 26 + r() * 14 : 17 + r() * 16;
    if (objects.some(o => Math.abs(o.x - x) * PANEL.w < (o.s + s) * 0.92 && Math.abs(o.y - y) * PANEL.h < (o.s + s) * 0.92)) continue;
    objects.push({ kind, x, y, s, c: pick(r, PALETTE), f: r() < 0.5 ? 1 : -1, p: r() < 0.55 });
  }
  objects.sort((a, b) => a.y - b.y);
  // choose diffs: spaced apart, mixed kinds
  const diffs = [];
  const order = objects.map((o, i) => i).sort(() => r() - 0.5);
  for (const i of order) {
    if (diffs.length >= diffCount) break;
    const o = objects[i];
    if (o.x < 0.07 || o.x > 0.93 || o.y < 0.08 || o.y > 0.93) continue;
    if (diffs.some(d => Math.hypot((d.x - o.x) * PANEL.w, (d.y - o.y) * PANEL.h) < 92)) continue;
    const kind = SLIP_KINDS[diffs.length % SLIP_KINDS.length];
    const d = { obj: i, kind, x: o.x, y: o.y, r: Math.max(30, o.s * 1.25), name: SLIP_TEXT[kind](NOUN[o.kind] || o.kind) };
    if (kind === 'repainted') { do { d.c2 = pick(r, PALETTE); } while (d.c2 === o.c); }
    if (kind === 'resized') d.scale = r() < 0.5 ? 1.5 : 0.6;
    if (kind === 'shifted') { d.dx = (r() < 0.5 ? -1 : 1) * 0.055; d.x = o.x + d.dx / 2; }
    if (kind === 'appeared') {
      d.newObj = { kind: o.kind, x: clamp(o.x + (r() < 0.5 ? -0.14 : 0.14), 0.06, 0.94), y: clamp(o.y + (r() - 0.5) * 0.08, 0.08, 0.92), s: o.s, c: pick(r, PALETTE), f: o.f, p: !o.p };
      d.x = d.newObj.x; d.y = d.newObj.y;
      if (diffs.some(e => Math.hypot((e.x - d.x) * PANEL.w, (e.y - d.y) * PANEL.h) < 80)) continue;
    }
    diffs.push(d);
  }
  return { worldIdx, plateIdx, world, objects, diffs, seed };
}
function hills(r, baseY, amp, w, h) {
  const pts = []; const n = 7;
  for (let i = 0; i <= n; i++) pts.push([i / n * w, baseY + Math.sin(i * 1.7 + r() * 2) * amp + (r() - 0.5) * amp]);
  return pts;
}
function drawScene(g, plate, side, t) {
  const { world } = plate, w = PANEL.w, h = PANEL.h;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, world.sky[0]); grad.addColorStop(1, world.sky[1]);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  // celestial body + halo
  const sx = w * 0.8, sy = h * world.sunY;
  const halo = g.createRadialGradient(sx, sy, 4, sx, sy, 90);
  halo.addColorStop(0, 'rgba(255,243,196,.85)'); halo.addColorStop(1, 'rgba(255,243,196,0)');
  g.fillStyle = halo; circ(g, sx, sy, 90); g.fill();
  g.fillStyle = world.sun; circ(g, sx, sy, world.moon ? 24 : 30); g.fill();
  if (world.moon) { g.fillStyle = world.sky[0]; circ(g, sx + 13, sy - 7, 21); g.fill(); }
  const r = rng(plate.seed * 3 + 7);
  for (const [baseY, amp, col] of [[0.52, 26, world.far], [0.63, 20, world.mid]]) {
    const pts = hills(r, h * baseY, amp, w, h);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.lineTo(w, h); g.closePath(); g.fill();
    if (world.snow) { g.fillStyle = 'rgba(255,255,255,.85)'; pts.forEach(([x, y]) => { tri(g, x - 22, y + 16, x + 22, y + 16, x, y - 4); g.fill(); }); }
  }
  if (world.falls) {
    g.fillStyle = 'rgba(220,245,255,.9)';
    for (const fx of [0.3, 0.68]) { rr(g, w * fx - 13, h * 0.42, 26, h * 0.34, 10); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (const fx of [0.3, 0.68]) { g.beginPath(); g.ellipse(w * fx, h * 0.78, 42, 10, 0, 0, Math.PI * 2); g.fill(); }
  }
  // ground / water
  const gy = h * 0.74;
  const gg = g.createLinearGradient(0, gy, 0, h);
  gg.addColorStop(0, world.ground); gg.addColorStop(1, world.ground2);
  g.fillStyle = gg; g.fillRect(0, gy, w, h - gy);
  if (world.water) {
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const wx = ((i * 67 + Math.sin(t * 1.4 + i) * 7) % w + w) % w, wy = gy + 12 + (i * 29) % (h - gy - 22);
      g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 13, wy - 4, wx + 26, wy); g.stroke();
    }
  } else {
    g.fillStyle = 'rgba(255,255,255,.16)';
    const r2 = rng(plate.seed + 99);
    for (let i = 0; i < 60; i++) { circ(g, r2() * w, gy + r2() * (h - gy), 2 + r2() * 3); g.fill(); }
  }
  // objects (twin side applies the slips)
  const diffByObj = new Map(plate.diffs.map(d => [d.obj, d]));
  for (let i = 0; i < plate.objects.length; i++) {
    const o = plate.objects[i];
    let { x, y, s, c, f, p } = o;
    if (side === 1 && diffByObj.has(i)) {
      const d = diffByObj.get(i);
      if (d.kind === 'vanished') continue;
      if (d.kind === 'repainted') c = d.c2;
      if (d.kind === 'resized') s = o.s * d.scale;
      if (d.kind === 'shifted') x = o.x + d.dx;
      if (d.kind === 'mirrored') f = -o.f;
      if (d.kind === 'pattern') p = !o.p;
    }
    g.save(); g.translate(x * w, y * h);
    g.fillStyle = 'rgba(20,30,40,.18)'; g.beginPath(); g.ellipse(0, s * 0.92, s * 0.85, s * 0.18, 0, 0, Math.PI * 2); g.fill();
    drawObj(g, o.kind, s, c, f, p, t);
    g.restore();
  }
  if (side === 1) for (const d of plate.diffs) if (d.kind === 'appeared') {
    const o = d.newObj;
    g.save(); g.translate(o.x * w, o.y * h);
    g.fillStyle = 'rgba(20,30,40,.18)'; g.beginPath(); g.ellipse(0, o.s * 0.92, o.s * 0.85, o.s * 0.18, 0, 0, Math.PI * 2); g.fill();
    drawObj(g, o.kind, o.s, o.c, o.f, o.p, t);
    g.restore();
  }
  // frame vignette
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
}

// ---------- game state ----------
const TOTAL_PLATES = 32, TOTAL_SLIPS = WORLDS.reduce((a, _, wi) => a + [0, 1, 2, 3].reduce((b, pi) => b + 7 + pi * 2 + (wi % 3), 0), 0);
const G = {
  screen: 'title', worldIdx: 0, plateIdx: 0, plate: null,
  found: new Set(), score: 0, combo: 0, bestCombo: 0, mistakes: 0,
  hints: 3, hintRing: null, timeLeft: 240, tide: 1, mode: 'campaign',
  mouse: { x: 940, y: 360 }, cursor: { x: 0.5, y: 0.5 }, blink: false,
  loupe: false, msg: '', msgT: 0, shake: 0, stars: {}, endlessLevel: 1,
  ledger: [], started: false, frozen: null,
};
function loadPlate(wi, pi, seedOverride) {
  G.worldIdx = wi; G.plateIdx = pi;
  G.plate = makePlate(wi, pi, seedOverride);
  G.found = new Set(); G.hints = 3; G.hintRing = null; G.mistakes = 0;
  G.combo = 0; G.timeLeft = 150 + G.plate.diffs.length * 14; G.tide = 1;
  G.ledger = []; G.msg = ''; G.started = true;
}
loadPlate(0, 0);
let audio = null;
function blip(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = freq;
    gn.gain.setValueAtTime(gain, audio.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(gn).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent */ }
}
function remaining() { return G.plate.diffs.length - G.found.size; }
function clickAt(px, py) {
  if (G.screen !== 'play') return;
  let nx = null, ny = null;
  if (px >= PANEL.lx && px < PANEL.lx + PANEL.w) { nx = (px - PANEL.lx) / PANEL.w; }
  if (px >= PANEL.rx && px < PANEL.rx + PANEL.w) { nx = (px - PANEL.rx) / PANEL.w; }
  if (nx === null || py < PANEL.y || py > PANEL.y + PANEL.h) return;
  ny = (py - PANEL.y) / PANEL.h;
  let best = -1, bestD = 1e9;
  G.plate.diffs.forEach((d, i) => {
    if (G.found.has(i)) return;
    const dist = Math.hypot((d.x - nx) * PANEL.w, (d.y - ny) * PANEL.h);
    if (dist < d.r + 12 && dist < bestD) { bestD = dist; best = i; }
  });
  if (best >= 0) {
    G.found.add(best); G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
    const gain = 100 + (G.combo - 1) * 25;
    G.score += gain;
    G.ledger.unshift(G.plate.diffs[best].name);
    G.msg = `Found: ${G.plate.diffs[best].name}  (+${gain})`; G.msgT = 2.6;
    blip(660 + G.combo * 60, 0.12, 'triangle', 0.06);
    if (remaining() === 0) winPlate();
  } else {
    G.mistakes++; G.combo = 0; G.timeLeft = Math.max(0, G.timeLeft - 5); G.shake = 0.3;
    G.msg = 'Nothing changed there — the tide takes 5 seconds.'; G.msgT = 2;
    blip(180, 0.14, 'sawtooth', 0.035);
  }
}
function winPlate() {
  G.screen = 'win';
  const timeBonus = Math.round(G.timeLeft) * 2;
  G.score += timeBonus;
  const stars = G.mistakes === 0 && G.hints === 3 ? 3 : (G.mistakes <= 3 ? 2 : 1);
  const key = G.worldIdx * 4 + G.plateIdx;
  if (G.mode === 'campaign') G.stars[key] = Math.max(G.stars[key] || 0, stars);
  G.winInfo = { stars, timeBonus };
  blip(880, 0.2, 'triangle', 0.07); setTimeout(() => blip(1174, 0.25, 'triangle', 0.07), 140);
}
function useHint() {
  if (G.screen !== 'play' || G.hints <= 0) return;
  const left = G.plate.diffs.map((d, i) => i).filter(i => !G.found.has(i));
  if (!left.length) return;
  const d = G.plate.diffs[left[Math.floor(Math.random() * left.length)]];
  G.hints--; G.score = Math.max(0, G.score - 50);
  G.hintRing = { x: d.x, y: d.y, t: 2.4 };
  G.msg = 'The lantern narrows it down… (-50)'; G.msgT = 2;
  blip(520, 0.15, 'sine', 0.05);
}
function nextPlate() {
  if (G.mode === 'endless') {
    G.endlessLevel++;
    loadPlate(Math.floor(Math.random() * 8), Math.min(3, Math.floor(G.endlessLevel / 2)), (Math.random() * 1e9) | 0);
  } else if (G.mode === 'daily') {
    G.mode = 'campaign'; loadPlate(0, 0);
  } else {
    let wi = G.worldIdx, pi = G.plateIdx + 1;
    if (pi > 3) { pi = 0; wi = (wi + 1) % 8; }
    loadPlate(wi, pi);
  }
  G.screen = 'play';
}
function dailyPlate() {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  G.mode = 'daily';
  loadPlate(seed % 8, seed % 4, seed * 31 + 7);
  G.screen = 'play';
}
function endless() {
  G.mode = 'endless'; G.endlessLevel = 1;
  loadPlate(Math.floor(Math.random() * 8), 0, (Math.random() * 1e9) | 0);
  G.screen = 'play';
}

// ---------- rendering ----------
function text(g, str, x, y, size, color, align = 'left', weight = 'bold') {
  g.font = `${weight} ${size}px Georgia, serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(str, x, y);
}
function panel(g, x, y, w, h, fill) {
  g.fillStyle = fill; rr(g, x, y, w, h, 12); g.fill();
  g.strokeStyle = 'rgba(255,217,160,.35)'; g.lineWidth = 1.5; rr(g, x, y, w, h, 12); g.stroke();
}
function drawMarkers(g, ox, t) {
  G.plate.diffs.forEach((d, i) => {
    if (!G.found.has(i)) return;
    const x = ox + d.x * PANEL.w, y = PANEL.y + d.y * PANEL.h;
    g.strokeStyle = '#ffdf6b'; g.lineWidth = 4;
    circ(g, x, y, d.r * 0.82 + Math.sin(t * 3 + i) * 2); g.stroke();
    g.strokeStyle = 'rgba(228,87,46,.95)'; g.lineWidth = 2;
    circ(g, x, y, d.r * 0.82 + 5 + Math.sin(t * 3 + i) * 2); g.stroke();
    g.fillStyle = '#e4572e'; circ(g, x + d.r * 0.62, y - d.r * 0.62, 11); g.fill();
    text(g, String(i + 1), x + d.r * 0.62, y - d.r * 0.62 + 1, 13, '#fff', 'center');
  });
  if (G.hintRing && G.hintRing.t > 0) {
    const x = ox + G.hintRing.x * PANEL.w, y = PANEL.y + G.hintRing.y * PANEL.h;
    g.strokeStyle = `rgba(127,216,255,${clamp(G.hintRing.t, 0, 1)})`; g.lineWidth = 3;
    g.setLineDash([9, 7]); circ(g, x, y, 64 - (2.4 - G.hintRing.t) * 14); g.stroke(); g.setLineDash([]);
  }
}
function drawHeader(g) {
  const grad = g.createLinearGradient(0, 0, 0, 84);
  grad.addColorStop(0, '#123a52'); grad.addColorStop(1, '#0b2233');
  g.fillStyle = grad; g.fillRect(0, 0, W, 84);
  text(g, 'TWIN TIDES', 26, 30, 34, '#ffd9a0');
  text(g, 'the harbour that changed overnight', 28, 60, 15, '#9fc6d8', 'left', 'italic');
  const plateName = G.mode === 'daily' ? 'Daily Plate' : G.mode === 'endless' ? `Endless Tide · level ${G.endlessLevel}`
    : `${G.plate.world.name} — ${G.plate.world.plates[G.plateIdx]}`;
  text(g, plateName, 568, 28, 23, '#ffffff', 'center');
  text(g, G.mode === 'campaign' ? `Plate ${G.worldIdx * 4 + G.plateIdx + 1} of ${TOTAL_PLATES} · ${TOTAL_SLIPS} slips in the atlas` : 'seeded plate · same for everyone today', 568, 58, 14, '#9fc6d8', 'center', 'normal');
  // remaining counter, big and unmissable
  panel(g, 1010, 12, 246, 60, '#e4572e');
  text(g, `${remaining()}`, 1052, 43, 40, '#ffffff', 'center');
  text(g, remaining() === 1 ? 'slip remains' : 'slips remain', 1158, 43, 20, '#ffe9d6', 'center');
  const mm = String(Math.floor(Math.max(0, G.timeLeft) / 60)), ss = String(Math.floor(Math.max(0, G.timeLeft) % 60)).padStart(2, '0');
  text(g, `Tide ${mm}:${ss}`, 912, 28, 20, G.timeLeft < 30 ? '#ff8a7a' : '#ffd9a0', 'center');
  text(g, `Score ${G.score} · Combo x${G.combo}`, 912, 58, 14, '#9fc6d8', 'center', 'normal');
}
function drawBottom(g) {
  panel(g, 24, 656, 760, 128, 'rgba(13,44,64,.92)');
  text(g, 'THE LEDGER — what the night moved', 44, 678, 15, '#ffd9a0');
  if (!G.ledger.length) text(g, 'Click a difference in either picture. Each slip you find is named here.', 44, 706, 16, '#cfe6f2', 'left', 'italic');
  G.ledger.slice(0, 3).forEach((line, i) => {
    text(g, `✓  ${line}`, 44, 704 + i * 26, 17, i === 0 ? '#ffdf6b' : '#cfe6f2');
  });
  panel(g, 800, 656, 456, 128, 'rgba(13,44,64,.92)');
  text(g, `Hints ${'●'.repeat(G.hints)}${'○'.repeat(3 - G.hints)}   Mistakes ${G.mistakes}`, 820, 678, 16, '#ffd9a0');
  const rows = [
    'Click either picture · arrows + Enter also work',
    'Hold SPACE blink-compare · L loupe · H hint',
    'M atlas · D daily plate · E endless tide · R restart',
  ];
  rows.forEach((r, i) => text(g, r, 820, 706 + i * 25, 15, '#cfe6f2', 'left', 'normal'));
  if (G.msgT > 0 && G.msg) {
    g.fillStyle = 'rgba(11,34,51,.88)'; rr(g, 290, 600, 700, 40, 20); g.fill();
    text(g, G.msg, 640, 621, 18, '#ffdf6b', 'center');
  }
}
function drawTitle(g, t) {
  g.fillStyle = 'rgba(8,26,40,.34)'; g.fillRect(0, 84, W, 556);
  panel(g, 350, 196, 580, 268, 'rgba(11,34,51,.94)');
  text(g, 'TWIN TIDES', 640, 248, 56, '#ffd9a0', 'center');
  text(g, 'Two harbours at dawn, one tide apart.', 640, 296, 22, '#ffffff', 'center', 'italic');
  text(g, 'The night moved things. Every slip has a name —', 640, 326, 18, '#cfe6f2', 'center', 'normal');
  text(g, 'find it, and the ledger tells you what changed.', 640, 352, 18, '#cfe6f2', 'center', 'normal');
  text(g, `${TOTAL_PLATES} plates · 8 worlds · ${TOTAL_SLIPS} named slips · 7 kinds of trick`, 640, 386, 16, '#9fc6d8', 'center');
  panel(g, 480, 404, 320, 42, '#e4572e');
  text(g, '▶  Press ENTER or click to play', 640, 426, 18, '#ffffff', 'center');
}
function drawAtlas(g) {
  g.fillStyle = '#081a28'; g.fillRect(0, 84, W, 716);
  text(g, 'THE ATLAS — 8 worlds, 32 plates, ' + TOTAL_SLIPS + ' slips', 640, 122, 30, '#ffd9a0', 'center');
  WORLDS.forEach((world, wi) => {
    const x = 44 + (wi % 4) * 308, y = 152 + Math.floor(wi / 4) * 252;
    panel(g, x, y, 288, 232, 'rgba(18,58,82,.95)');
    const grad = g.createLinearGradient(x, y, x, y + 92);
    grad.addColorStop(0, world.sky[0]); grad.addColorStop(1, world.sky[1]);
    g.fillStyle = grad; rr(g, x + 12, y + 12, 264, 84, 8); g.fill();
    g.fillStyle = world.ground; rr(g, x + 12, y + 66, 264, 30, 8); g.fill();
    const mini = makePlate(wi, 0);
    mini.objects.filter((_, i) => i % 4 === 0).forEach(o => {
      g.save(); g.translate(x + 12 + o.x * 264, y + 12 + o.y * 84);
      drawObj(g, o.kind, o.s * 0.42, o.c, o.f, o.p, 1); g.restore();
    });
    text(g, `${wi + 1}. ${world.name}`, x + 16, y + 118, 19, '#ffffff');
    world.plates.forEach((pn, pi) => {
      const st = G.stars[wi * 4 + pi] || 0;
      const diffs = 7 + pi * 2 + (wi % 3);
      text(g, `${'★'.repeat(st)}${'☆'.repeat(3 - st)}  ${pn} (${diffs})`, x + 16, y + 146 + pi * 21, 14, st ? '#ffdf6b' : '#cfe6f2', 'left', 'normal');
    });
  });
  text(g, 'Press 1–8 to sail to a world · D daily plate · E endless tide · ESC back', 640, 762, 17, '#9fc6d8', 'center');
}
function drawWin(g) {
  g.fillStyle = 'rgba(8,26,40,.62)'; g.fillRect(0, 84, W, 556);
  panel(g, 340, 190, 600, 300, 'rgba(11,34,51,.96)');
  text(g, 'THE TIDE IS SETTLED', 640, 248, 40, '#ffd9a0', 'center');
  const st = G.winInfo ? G.winInfo.stars : 1;
  text(g, '★'.repeat(st) + '☆'.repeat(3 - st), 640, 300, 44, '#ffdf6b', 'center');
  text(g, `All ${G.plate.diffs.length} slips named · time bonus +${G.winInfo ? G.winInfo.timeBonus : 0}`, 640, 348, 19, '#ffffff', 'center', 'normal');
  text(g, `Score ${G.score} · best combo x${G.bestCombo} · mistakes ${G.mistakes}`, 640, 380, 17, '#cfe6f2', 'center', 'normal');
  panel(g, 460, 408, 360, 46, '#e4572e');
  text(g, 'ENTER — next plate', 640, 432, 20, '#ffffff', 'center');
}
function drawHelp(g) {
  g.fillStyle = 'rgba(8,26,40,.93)'; g.fillRect(0, 84, W, 700);
  panel(g, 240, 140, 800, 500, 'rgba(11,34,51,.97)');
  text(g, 'HOW TO READ THE TIDE', 640, 190, 34, '#ffd9a0', 'center');
  const lines = [
    'Two pictures, one tide apart. Click anything that changed —',
    'in either picture. Rings mark both twins; the counter falls.',
    '',
    'The night plays 7 tricks: things vanish, appear, get repainted,',
    'change size, drift sideways, face the other way, lose stripes.',
    '',
    'Wrong clicks cost 5 seconds of tide. Combos pay +25 a slip.',
    'Hold SPACE to blink-compare: changes flash. L raises the loupe.',
    'H spends a lantern hint. Arrows + Enter play by keyboard.',
    '',
    'M atlas (32 plates) · D daily plate · E endless tide',
  ];
  lines.forEach((l, i) => text(g, l, 640, 240 + i * 32, 19, '#e8f4fa', 'center', 'normal'));
  text(g, 'ESC — back to the harbour', 640, 606, 17, '#9fc6d8', 'center');
}
function frame(now) {
  const t = G.frozen != null ? G.frozen : now / 1000;
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
  if (G.screen === 'play' && G.frozen == null) {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; G.msg = 'The tide came in. Press R to try this plate again.'; G.msgT = 3; G.screen = 'title'; }
  }
  if (G.msgT > 0) G.msgT -= dt;
  if (G.hintRing) G.hintRing.t -= dt;
  if (G.shake > 0) G.shake -= dt;
  const shakeX = G.shake > 0 ? Math.sin(now / 18) * 5 * G.shake : 0;
  ctx.fillStyle = '#0b2233'; ctx.fillRect(0, 0, W, H);
  drawScene(offL.getContext('2d'), G.plate, 0, t);
  drawScene(offR.getContext('2d'), G.plate, G.blink && Math.floor(t * 3) % 2 === 0 ? 0 : 1, t);
  ctx.save(); ctx.translate(shakeX, 0);
  for (const [ox, label] of [[PANEL.lx, 'BEFORE THE TIDE'], [PANEL.rx, 'AFTER THE TIDE']]) {
    ctx.fillStyle = '#f6ead8'; rr(ctx, ox - 6, PANEL.y - 6, PANEL.w + 12, PANEL.h + 12, 10); ctx.fill();
    ctx.drawImage(ox === PANEL.lx ? offL : offR, ox, PANEL.y);
    ctx.fillStyle = 'rgba(11,34,51,.82)'; rr(ctx, ox + 14, PANEL.y + 12, 196, 30, 15); ctx.fill();
    text(ctx, label, ox + 112, PANEL.y + 28, 15, '#ffd9a0', 'center');
  }
  drawMarkers(ctx, PANEL.lx, t); drawMarkers(ctx, PANEL.rx, t);
  // keyboard cursor on the right twin
  if (G.screen === 'play') {
    const cx = PANEL.rx + G.cursor.x * PANEL.w, cy = PANEL.y + G.cursor.y * PANEL.h;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    circ(ctx, cx, cy, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 8, cy); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 8); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 24); ctx.stroke();
  }
  // loupe: magnified disc of the right twin under the mouse
  if (G.loupe && G.screen === 'play') {
    const mx = clamp(G.mouse.x, PANEL.rx + 40, PANEL.rx + PANEL.w - 40);
    const my = clamp(G.mouse.y, PANEL.y + 40, PANEL.y + PANEL.h - 40);
    ctx.save(); circ(ctx, mx, my, 104); ctx.clip();
    ctx.drawImage(offR, mx - PANEL.rx - 42, my - PANEL.y - 42, 84, 84, mx - 104, my - 104, 208, 208);
    ctx.restore();
    ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 7; circ(ctx, mx, my, 104); ctx.stroke();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(mx + 74, my + 74); ctx.lineTo(mx + 128, my + 128); ctx.stroke();
    text(ctx, '2.5x', mx, my - 122, 17, '#ffd9a0', 'center');
  }
  ctx.restore();
  drawHeader(ctx);
  drawBottom(ctx);
  if (G.screen === 'title') drawTitle(ctx, t);
  if (G.screen === 'atlas') drawAtlas(ctx);
  if (G.screen === 'help') drawHelp(ctx);
  if (G.screen === 'win') drawWin(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input ----------
function canvasPos(e) {
  const rect = cv.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
}
cv.addEventListener('mousemove', e => { G.mouse = canvasPos(e); });
cv.addEventListener('click', e => {
  const p = canvasPos(e); G.mouse = p;
  if (G.screen === 'title') { G.screen = 'play'; return; }
  if (G.screen === 'win') { nextPlate(); return; }
  clickAt(p.x, p.y);
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.key === ' ') { G.blink = true; e.preventDefault(); return; }
  if (e.key === 'ArrowLeft') G.cursor.x = clamp(G.cursor.x - 0.04, 0.02, 0.98);
  else if (e.key === 'ArrowRight') G.cursor.x = clamp(G.cursor.x + 0.04, 0.02, 0.98);
  else if (e.key === 'ArrowUp') G.cursor.y = clamp(G.cursor.y - 0.04, 0.02, 0.98);
  else if (e.key === 'ArrowDown') G.cursor.y = clamp(G.cursor.y + 0.04, 0.02, 0.98);
  else if (e.key === 'Enter') {
    if (G.screen === 'title') G.screen = 'play';
    else if (G.screen === 'win') nextPlate();
    else if (G.screen === 'play') clickAt(PANEL.rx + G.cursor.x * PANEL.w, PANEL.y + G.cursor.y * PANEL.h);
  }
  else if (k === 'h') useHint();
  else if (k === 'l') { G.loupe = !G.loupe; G.msg = G.loupe ? 'Loupe raised — move the mouse over the right picture.' : 'Loupe lowered.'; G.msgT = 1.6; }
  else if (k === 'm') G.screen = G.screen === 'atlas' ? 'play' : 'atlas';
  else if (k === '?') G.screen = G.screen === 'help' ? 'play' : 'help';
  else if (k === 'd') dailyPlate();
  else if (k === 'e') endless();
  else if (k === 'r') { loadPlate(G.worldIdx, G.plateIdx); G.screen = 'play'; }
  else if (e.key === 'Escape') G.screen = 'play';
  else if (/^[1-8]$/.test(k) && G.screen === 'atlas') { G.mode = 'campaign'; loadPlate(Number(k) - 1, 0); G.screen = 'play'; }
});
window.addEventListener('keyup', e => { if (e.key === ' ') G.blink = false; });

// ---------- screenshot presets + test hook ----------
function preFind(n) {
  for (let i = 0; i < Math.min(n, G.plate.diffs.length); i++) {
    G.found.add(i); G.ledger.unshift(G.plate.diffs[i].name);
  }
  G.score = n * 125; G.combo = n;
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'title') { loadPlate(0, 1); preFind(4); G.frozen = 3.2; G.screen = 'title'; }
if (shot === 'loupe') {
  loadPlate(1, 2); preFind(5); G.frozen = 5.1; G.screen = 'play'; G.loupe = true;
  const d = G.plate.diffs[6] || G.plate.diffs[0];
  G.mouse = { x: PANEL.rx + d.x * PANEL.w, y: PANEL.y + d.y * PANEL.h };
  G.cursor = { x: d.x, y: d.y }; G.msg = 'Hold SPACE to blink-compare — the changed lantern flashes.'; G.msgT = 99;
}
if (shot === 'atlas') { G.stars = { 0: 3, 1: 2, 4: 3, 8: 1 }; G.frozen = 2.4; G.screen = 'atlas'; }
if (shot === 'night') {
  loadPlate(7, 3); preFind(6); G.frozen = 7.7; G.screen = 'play';
  G.hintRing = { x: G.plate.diffs[8].x, y: G.plate.diffs[8].y, t: 2.0 };
  G.msg = 'Starport Dusk, hardest plate: 14 slips, one lantern hint left.'; G.msgT = 99; G.hints = 1;
}
window.__tides = () => ({
  screen: G.screen, world: G.plate.world.name, plate: G.plateIdx,
  diffs: G.plate.diffs.length, found: G.found.size, remaining: remaining(),
  objects: G.plate.objects.length, score: G.score, combo: G.combo,
  hints: G.hints, mistakes: G.mistakes, loupe: G.loupe, mode: G.mode,
  totalPlates: TOTAL_PLATES, totalSlips: TOTAL_SLIPS,
  firstDiff: G.plate.diffs[0] ? { x: G.plate.diffs[0].x, y: G.plate.diffs[0].y, kind: G.plate.diffs[0].kind, name: G.plate.diffs[0].name } : null,
});
