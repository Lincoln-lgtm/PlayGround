import * as THREE from 'three';
import { mulberry32, tileFbm, tileNoise, clamp } from './noise.js';

function makeTexture(canvas, { srgb = true, repeat = [1, 1] } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function rgb(r, g, b, a = 1) {
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

function terrainTextures(renderer) {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const bc = createCanvas(S);
  const bctx = bc.getContext('2d');
  const bimg = bctx.createImageData(S, S);
  const heights = new Float32Array((S + 1) * (S + 1));

  for (let y = 0; y <= S; y++) {
    for (let x = 0; x <= S; x++) {
      const u = (x % S) / S;
      const v = (y % S) / S;
      const n = tileFbm(u, v, 4, 5);
      const d = tileFbm(u + 0.37, v + 0.11, 16, 4);
      const ridge = 1 - Math.abs(tileNoise(u * 12, v * 12, 12) * 2 - 1);
      heights[y * (S + 1) + x] = n * 0.72 + d * 0.28 + Math.pow(ridge, 6) * 0.22;
    }
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u, v, 4, 5);
      const d = tileFbm(u + 0.37, v + 0.11, 16, 4);
      const fine = tileFbm(u + 0.71, v + 0.53, 64, 3);
      const ridge = 1 - Math.abs(tileNoise(u * 12, v * 12, 12) * 2 - 1);
      const crack = Math.pow(ridge, 14);
      const h = heights[y * (S + 1) + x];
      const hx = heights[y * (S + 1) + x + 1] - heights[y * (S + 1) + x];
      const hy = heights[(y + 1) * (S + 1) + x] - heights[y * (S + 1) + x];
      const slope = clamp(0.5 + (hx + hy) * 9, 0, 1);

      // Iron-oxide palette: deep basalt shadows, rust midtones, dusty ochre high spots
      let r = 88 + n * 62 + d * 28;
      let g = 42 + n * 38 + d * 18;
      let b = 29 + n * 26 + d * 12;
      const dust = Math.max(0, d - 0.48) * 2.0;
      r += dust * 34;
      g += dust * 28;
      b += dust * 15;
      // dark basalt patches
      const basalt = Math.max(0, 0.44 - n) * 2.4;
      r = r * (1 - basalt * 0.55) + 34 * basalt * 0.55;
      g = g * (1 - basalt * 0.55) + 26 * basalt * 0.55;
      b = b * (1 - basalt * 0.55) + 25 * basalt * 0.55;
      // cracks
      const cr = crack * (0.65 + d * 0.35);
      r *= 1 - cr * 0.65;
      g *= 1 - cr * 0.65;
      b *= 1 - cr * 0.65;
      // fine speckle
      const sp = (fine - 0.5) * 28;
      const i = (y * S + x) * 4;
      img.data[i] = clamp(r + sp, 0, 255);
      img.data[i + 1] = clamp(g + sp * 0.8, 0, 255);
      img.data[i + 2] = clamp(b + sp * 0.6, 0, 255);
      img.data[i + 3] = 255;
      const bv = clamp(95 + slope * 100 + crack * 35 + (fine - 0.5) * 40, 0, 255);
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv;
      bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return {
    map: makeTexture(c, { repeat: [36, 36] }),
    bump: makeTexture(bc, { srgb: false, repeat: [36, 36] }),
  };
}

function metalTextures(renderer, tone = 'grey') {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(tone === 'dark' ? 99 : tone === 'rust' ? 33 : 17);
  const base = tone === 'dark' ? [43, 47, 52] : tone === 'rust' ? [104, 60, 38] : [128, 125, 118];
  const img = ctx.createImageData(S, S);
  const bc = createCanvas(S);
  const bctx = bc.getContext('2d');
  const bimg = bctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u, v, 8, 5);
      const streak = tileFbm(u * 0.5, v * 6, 16, 3);
      const grain = tileFbm(u, v, 96, 2);
      let toneN = (n - 0.5) * 26 + (grain - 0.5) * 12;
      let r = base[0] + toneN;
      let g = base[1] + toneN;
      let b = base[2] + toneN * 0.9;
      if (tone === 'grey' || tone === 'dark') {
        const rustAmt = clamp((streak - 0.55) * 2.2 + (n - 0.62) * 1.2, 0, 0.75);
        r = r * (1 - rustAmt) + 116 * rustAmt;
        g = g * (1 - rustAmt) + 58 * rustAmt;
        b = b * (1 - rustAmt) + 32 * rustAmt;
      }
      const i = (y * S + x) * 4;
      img.data[i] = clamp(r, 0, 255);
      img.data[i + 1] = clamp(g, 0, 255);
      img.data[i + 2] = clamp(b, 0, 255);
      img.data[i + 3] = 255;
      const bv = clamp(128 + (grain - 0.5) * 70 + (n - 0.5) * 40, 0, 255);
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv;
      bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);

  // Panel seams
  const step = 128;
  for (let p = 0; p <= S; p += step) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(p - 2, 0, 4, S);
    ctx.fillRect(0, p - 2, S, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(p + 2, 0, 1, S);
    ctx.fillRect(0, p + 2, S, 1);
  }
  // Inner panel inset lines
  for (let py = 0; py < S; py += step) {
    for (let px = 0; px < S; px += step) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 14, py + 14, step - 28, step - 28);
      // rivets
      for (let k = 0; k < 4; k++) {
        for (const [rx, ry] of [[18, 18], [step - 18, 18], [18, step - 18], [step - 18, step - 18]]) {
          ctx.beginPath();
          ctx.arc(px + rx, py + ry, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(15,15,15,0.65)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px + rx - 0.8, py + ry - 0.8, 1.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,240,210,0.28)';
          ctx.fill();
        }
      }
    }
  }
  // Scratches & stains
  for (let i = 0; i < 46; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const len = 15 + rnd() * 90;
    const a = rnd() * Math.PI;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(230,220,200,0.10)' : 'rgba(0,0,0,0.20)';
    ctx.lineWidth = 0.6 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 18 + rnd() * 44);
    const rust = tone === 'rust' ? 'rgba(40,18,8,0.30)' : 'rgba(85,38,18,0.28)';
    g.addColorStop(0, rust);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 70, y - 70, 140, 140);
  }
  // Drip streaks
  for (let i = 0; i < 14; i++) {
    const x = rnd() * S;
    const y = rnd() * S * 0.7;
    const h = 30 + rnd() * 100;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(76,34,15,0.34)');
    g.addColorStop(1, 'rgba(76,34,15,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 2 + rnd() * 4, h);
  }
  return {
    map: makeTexture(c),
    bump: makeTexture(bc, { srgb: false }),
  };
}

function concreteTexture() {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u, v, 6, 5);
      const f = tileFbm(u, v, 64, 3);
      const crack = Math.pow(1 - Math.abs(tileNoise(u * 9 + 0.2, v * 9, 9) * 2 - 1), 18);
      const v0 = 108 + (n - 0.5) * 74 + (f - 0.5) * 24 - crack * 90;
      const i = (y * S + x) * 4;
      img.data[i] = clamp(v0 + 10, 0, 255);
      img.data[i + 1] = clamp(v0 + 2, 0, 255);
      img.data[i + 2] = clamp(v0 - 4, 0, 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const rnd = mulberry32(451);
  for (let i = 0; i < 20; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 20 + rnd() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(40,26,18,0.26)');
    g.addColorStop(1, 'rgba(40,26,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return { map: makeTexture(c) };
}

function floorTexture() {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b3d40';
  ctx.fillRect(0, 0, S, S);
  const rnd = mulberry32(912);
  // 4x4 metal deck plates
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const x = gx * 128;
      const y = gy * 128;
      const shade = 54 + Math.floor(rnd() * 16);
      const grad = ctx.createLinearGradient(x, y, x + 128, y + 128);
      grad.addColorStop(0, rgb(shade + 10, shade + 11, shade + 12));
      grad.addColorStop(0.5, rgb(shade, shade + 1, shade + 2));
      grad.addColorStop(1, rgb(shade - 10, shade - 8, shade - 6));
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, 122, 122);
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, 124, 124);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 6, y + 6, 116, 116);
      // diamond tread dots
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const px = x + 14 + tx * 14 + (ty % 2) * 7;
          const py = y + 14 + ty * 14;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = 'rgba(0,0,0,0.24)';
          ctx.fillRect(-3, -1, 6, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.09)';
          ctx.fillRect(-2, -2, 4, 1.2);
          ctx.restore();
        }
      }
    }
  }
  // grime washes
  for (let i = 0; i < 28; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 18 + rnd() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(92,42,20,0.28)' : 'rgba(8,8,10,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return makeTexture(c);
}

function hazardTexture() {
  const S = 256;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d29a1f';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#171614';
  for (let i = -S; i < S * 2; i += 96) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 48, 0);
    ctx.lineTo(i + 48 + S, S);
    ctx.lineTo(i + S, S);
    ctx.closePath();
    ctx.fill();
  }
  const rnd = mulberry32(313);
  for (let i = 0; i < 40; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    ctx.fillStyle = rnd() > 0.4 ? 'rgba(30,20,12,0.4)' : 'rgba(255,230,170,0.14)';
    ctx.fillRect(x, y, 5 + rnd() * 30, 2 + rnd() * 9);
  }
  return makeTexture(c);
}

function rockTexture() {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const bc = createCanvas(S);
  const bctx = bc.getContext('2d');
  const bimg = bctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u, v, 5, 5);
      const strata = tileFbm(u * 1.5, v * 5 + tileFbm(u, v, 4, 2) * 0.3, 10, 4);
      const ridge = 1 - Math.abs(tileNoise(u * 10, v * 10, 10) * 2 - 1);
      const v0 = 54 + n * 64 + strata * 32;
      const warm = Math.max(0, strata - 0.52) * 2.3;
      const i = (y * S + x) * 4;
      img.data[i] = clamp(v0 + warm * 56, 0, 255);
      img.data[i + 1] = clamp(v0 * 0.82 + warm * 24, 0, 255);
      img.data[i + 2] = clamp(v0 * 0.7 + warm * 10, 0, 255);
      img.data[i + 3] = 255;
      const bv = clamp(90 + strata * 110 + Math.pow(ridge, 5) * 60 - n * 20, 0, 255);
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv;
      bimg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  return { map: makeTexture(c), bump: makeTexture(bc, { srgb: false }) };
}

function chitinTexture(hex = '#2a1710', accent = '#5e3a23', seed = 7) {
  const S = 256;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const base = new THREE.Color(hex);
  const acc = new THREE.Color(accent);
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u + seed, v + seed * 0.31, 4, 4);
      const bands = Math.pow(Math.abs(Math.sin(v * Math.PI * 14 + tileFbm(u, v, 4, 2) * 5)), 6);
      const pits = Math.pow(tileNoise(u * 28, v * 28, 28), 3);
      const mix = clamp((n - 0.35) * 1.4, 0, 1) * 0.55 + bands * 0.35;
      const i = (y * S + x) * 4;
      img.data[i] = clamp((base.r * (1 - mix) + acc.r * mix) * 255 * (1 - pits * 0.35), 0, 255);
      img.data[i + 1] = clamp((base.g * (1 - mix) + acc.g * mix) * 255 * (1 - pits * 0.35), 0, 255);
      img.data[i + 2] = clamp((base.b * (1 - mix) + acc.b * mix) * 255 * (1 - pits * 0.35), 0, 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return makeTexture(c);
}

function hiveTexture() {
  const S = 512;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const n = tileFbm(u + 0.2, v + 0.6, 5, 5);
      const veinN = 1 - Math.abs(tileNoise(u * 7 + n * 1.3, v * 7 - n * 1.1, 14) * 2 - 1);
      const vein = Math.pow(veinN, 12);
      const cells = Math.pow(Math.abs(Math.sin(u * 38) * Math.sin(v * 38)), 0.5);
      const i = (y * S + x) * 4;
      let r = 52 + n * 48;
      let g = 30 + n * 36 + vein * 120;
      let b = 36 + n * 26 + vein * 28;
      const dark = cells * 0.22;
      img.data[i] = clamp(r * (1 - dark) + vein * 35, 0, 255);
      img.data[i + 1] = clamp(g * (1 - dark), 0, 255);
      img.data[i + 2] = clamp(b * (1 - dark), 0, 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return makeTexture(c);
}

function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const S = 128;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function muzzleTexture() {
  const S = 128;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  ctx.translate(S / 2, S / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, S / 2);
  g.addColorStop(0, 'rgba(255,255,235,1)');
  g.addColorStop(0.22, 'rgba(255,205,105,0.95)');
  g.addColorStop(0.55, 'rgba(255,110,30,0.4)');
  g.addColorStop(1, 'rgba(255,80,0,0)');
  ctx.fillStyle = g;
  for (let i = 0; i < 9; i++) {
    ctx.save();
    ctx.rotate((i / 9) * Math.PI * 2 + (i % 2) * 0.2);
    const len = i % 2 ? 44 : 60;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function sparkTexture() {
  const S = 64;
  const c = createCanvas(S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,220,150,0.9)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeTextTexture(lines, opts = {}) {
  const {
    width = 512,
    height = 128,
    bg = 'rgba(0,0,0,0)',
    color = '#ffb15c',
    font = '700 64px Orbitron, sans-serif',
    border = null,
    sub = null,
    subColor = '#ffd9a6',
    align = 'center',
    padding = 22,
    glow = true,
    lineHeight = 1.05,
  } = opts;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (bg !== 'rgba(0,0,0,0)') {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, width - 12, height - 12);
  }
  const arr = Array.isArray(lines) ? lines : [lines];
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillStyle = color;
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
  }
  const total = arr.length;
  const startY = sub ? height * 0.42 - (total - 1) * 18 : height / 2 - (total - 1) * 16;
  arr.forEach((ln, i) => {
    const x = align === 'center' ? width / 2 : padding;
    ctx.fillText(ln, x, startY + i * 34 * lineHeight);
  });
  if (sub) {
    ctx.shadowBlur = 0;
    ctx.font = `600 22px Rajdhani, sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText(sub, width / 2, height * 0.8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function makeConsoleTexture(kind = 'ares', w = 512, h = 384) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(kind.length * 771 + 13);
  const theme = {
    ares: ['#04171c', '#34e7ff', '#0b5968'],
    mine: ['#1b1202', '#ffb340', '#6b4711'],
    colony: ['#1a0b04', '#ff8a3c', '#5e2d12'],
    wreck: ['#0b1410', '#7dffb2', '#184e35'],
    hazard: ['#1c1602', '#ffe14d', '#6e5b12'],
    offline: ['#0b0d0f', '#6a7378', '#272c30'],
    organic: ['#0d1606', '#b8ff5a', '#2c5217'],
  }[kind] || ['#04171c', '#34e7ff', '#0b5968'];
  ctx.fillStyle = theme[0];
  ctx.fillRect(0, 0, w, h);
  // scanlines
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y, w, 1);
  }
  ctx.strokeStyle = theme[2];
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = theme[1];
  ctx.shadowColor = theme[1];
  ctx.shadowBlur = 12;
  ctx.font = '700 30px "Share Tech Mono", monospace';
  const titles = {
    ares: 'ARES-7 // CENTRAL UPLINK',
    mine: 'RED BASIN // ORE CONTROL',
    colony: 'CINDERFALL // LIFE SUPPORT',
    wreck: 'UES VIGILANT // FLIGHT SYS',
    hazard: 'COBALT-9 // CONTAINMENT',
    offline: 'NO CARRIER',
    organic: 'HOST // SIGNAL LOCKED',
  };
  ctx.fillText(titles[kind] || 'SYSTEM', 28, 54);
  ctx.shadowBlur = 0;
  ctx.font = '400 18px "Share Tech Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('SOL 2189.11.03  //  NODE ' + (100 + Math.floor(rnd() * 800)), 28, 82);
  // graph / data bars
  for (let i = 0; i < 16; i++) {
    const bh = 12 + rnd() * 95;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,80,60,0.75)' : theme[1];
    ctx.globalAlpha = 0.55 + rnd() * 0.4;
    ctx.fillRect(30 + i * 28, 120 + (110 - bh), 18, bh);
  }
  ctx.globalAlpha = 1;
  // text log lines
  ctx.font = '400 18px "Share Tech Mono", monospace';
  ctx.fillStyle = theme[1];
  const msgs = {
    ares: ['> UPLINK ARRAY ........ OFFLINE', '> BIO-LAB CONTAINMENT .. BREACHED', '> EVACUATION .......... FAILED', '> LAST TRANSMISSION ... 47 DAYS AGO', '> RECOVERY BEACON ..... ACTIVE'],
    mine: ['> SHAFT 7 BORE ....... LOST', '> SEISMIC MASS ........ 96 TONNES', '> CREW STATUS ......... NO SIGNAL', '> CORE DRILL .......... HALTED'],
    colony: ['> O2 RECLAIMER ........ CONTAMINATED', '> HABITAT 03 .......... SEALED', '> CITIZENS UNACCOUNTED 2,412', '> QUARANTINE .......... ABSOLUTE'],
    wreck: ['> FLIGHT RECORDER .... DAMAGED', '> IMPACT VECTOR ....... SECTOR 4C', '> ENGINE CORE ......... STABLE', '> CREW ................ 0 LIFE SIGNS'],
    hazard: ['> RAD LEVEL .......... 74.2 mSv/h', '> CONTAINMENT ........ COMPROMISED', '> ORGANIC GROWTH ..... EXPONENTIAL'],
    offline: ['> CONNECTION LOST', '> ...', ''],
    organic: ['> WE ARE BELOW YOU', '> WE HEAR YOUR HEART', '> THE QUEEN IS WAKING'],
  }[kind] || [];
  msgs.forEach((m, i) => ctx.fillText(m, 30, 262 + i * 25));
  // footer
  ctx.fillStyle = theme[2];
  ctx.fillRect(28, h - 52, w - 56, 22);
  ctx.fillStyle = theme[1];
  ctx.fillRect(32, h - 48, (w - 64) * (0.25 + rnd() * 0.6), 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createTextures(renderer) {
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  const terrain = terrainTextures(renderer);
  const metal = metalTextures(renderer, 'grey');
  const darkMetal = metalTextures(renderer, 'dark');
  const rustMetal = metalTextures(renderer, 'rust');
  const concrete = concreteTexture();
  const floor = floorTexture();
  const hazard = hazardTexture();
  const rock = rockTexture();
  const chitin = chitinTexture('#24130c', '#6b452b', 7);
  const chitinDark = chitinTexture('#120d10', '#3e2a30', 31);
  const chitinRed = chitinTexture('#34120c', '#a84a25', 17);
  const hive = hiveTexture();

  const all = [terrain.map, terrain.bump, metal.map, metal.bump, darkMetal.map, darkMetal.bump, rustMetal.map, rustMetal.bump, concrete.map, floor, hazard, rock.map, rock.bump, chitin, chitinDark, chitinRed, hive];
  for (const t of all) t.anisotropy = Math.min(8, maxAniso);
  return {
    terrain,
    metal,
    darkMetal,
    rustMetal,
    concrete,
    floor,
    hazard,
    rock,
    chitin,
    chitinDark,
    chitinRed,
    hive,
    glow: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'),
    glowSoft: glowTexture('rgba(255,255,255,0.65)', 'rgba(255,255,255,0)'),
    muzzle: muzzleTexture(),
    spark: sparkTexture(),
  };
}
