// MINIPLANT — procedural 2D texture atelier.
// All maps, decals, particles and monitor screens are painted on canvas at runtime,
// so the project has no binary texture dependencies and works fully offline.

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------
export function mulberry32(seed = 1) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function label(ctx, str, x, y, opts = {}) {
  const {
    size = 14, weight = 500, color = '#ffffff', align = 'left', baseline = 'middle',
    family = "'JetBrains Mono', 'Consolas', monospace", spacing = 0, alpha = 1, maxWidth = 0,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.font = weight + ' ' + size + "px " + family;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  if (maxWidth) {
    const w = ctx.measureText(str).width;
    if (w > maxWidth) {
      const k = maxWidth / w;
      ctx.font = weight + ' ' + (size * k) + 'px ' + family;
      if ('letterSpacing' in ctx) ctx.letterSpacing = (spacing * k) + 'px';
    }
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function makeTexture(w, h, draw, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 8;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function speckle(ctx, w, h, count, colors, rng, maxR = 1.6) {
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.globalAlpha = 0.04 + rng() * 0.12;
    const r = 0.3 + rng() * maxR;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function scratches(ctx, w, h, count, rng, alpha = 0.08) {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = rng() * w, y = rng() * h, len = 12 + rng() * 70, a = -0.4 + rng() * 0.8;
    ctx.strokeStyle = rng() > 0.5 ? '#ffffff' : '#000000';
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.6);
    ctx.lineWidth = 0.5 + rng() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Material maps
// ---------------------------------------------------------------------------
export function makeBrushedTexture(base = '#8d9493', seed = 3) {
  return makeTexture(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i += 1) {
      const y = rng() * h;
      ctx.strokeStyle = rng() > 0.48 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
      ctx.lineWidth = 0.5 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (rng() - 0.5) * 2);
      ctx.stroke();
    }
    speckle(ctx, w, h, 240, ['#ffffff', '#000000'], rng, 1.2);
    scratches(ctx, w, h, 22, rng, 0.06);
  }, { repeat: [1, 1] });
}

export function makeFloorTexture() {
  return makeTexture(1024, 1024, (ctx, w, h) => {
    const rng = mulberry32(47);
    ctx.fillStyle = '#121514'; ctx.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let iy = 0; iy < n; iy += 1) {
      for (let ix = 0; ix < n; ix += 1) {
        const x = ix * s + 5, y = iy * s + 5, pw = s - 10, ph = s - 10;
        const tone = 108 + Math.floor(rng() * 17) + ((ix + iy) % 2) * 5;
        const grad = ctx.createLinearGradient(x, y, x + pw, y + ph);
        grad.addColorStop(0, 'rgb(' + (tone + 8) + ',' + (tone + 12) + ',' + (tone + 5) + ')');
        grad.addColorStop(0.55, 'rgb(' + tone + ',' + (tone + 4) + ',' + (tone - 2) + ')');
        grad.addColorStop(1, 'rgb(' + (tone - 12) + ',' + (tone - 9) + ',' + (tone - 14) + ')');
        ctx.fillStyle = grad;
        rr(ctx, x, y, pw, ph, 9); ctx.fill();
        // muted inner frame
        ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
        rr(ctx, x + 9, y + 9, pw - 18, ph - 18, 6); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
        rr(ctx, x + 2, y + 2, pw - 4, ph - 4, 8); ctx.stroke();
        // grip dots in the corners
        for (const [dx, dy] of [[25, 25], [pw - 25, 25], [25, ph - 25], [pw - 25, ph - 25]]) {
          ctx.fillStyle = 'rgba(12,14,12,0.55)';
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 7, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        // anti-slip dashes
        for (let k = 0; k < 5; k += 1) {
          const dx0 = x + 44 + (k % 2) * 24 + Math.floor(k / 2) * 46;
          ctx.fillStyle = 'rgba(0,0,0,0.13)';
          rr(ctx, dx0, y + ph / 2 - 5, 8, 10, 3); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          rr(ctx, dx0, y + ph / 2 - 6, 8, 3, 2); ctx.fill();
        }
        // wear
        ctx.save();
        ctx.beginPath(); rr(ctx, x, y, pw, ph, 9); ctx.clip();
        speckle(ctx, w, h, 70, ['#000000', '#ffffff', '#ffb98a'], rng, 2.2);
        scratches(ctx, x + pw, y + ph, 4, rng, 0.07);
        ctx.restore();
      }
    }
    // central seam highlights
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
    for (let i = 1; i < n; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, { repeat: [4, 2.55] });
}

export function makeWallTexture() {
  return makeTexture(512, 512, (ctx, w, h) => {
    const rng = mulberry32(12);
    ctx.fillStyle = '#222725'; ctx.fillRect(0, 0, w, h);
    const cols = 2, rows = 2, s = w / 2;
    for (let iy = 0; iy < rows; iy += 1) {
      for (let ix = 0; ix < cols; ix += 1) {
        const x = ix * s + 7, y = iy * s + 7, pw = s - 14, ph = s - 14;
        const tone = 168 + Math.floor(rng() * 12);
        const gr = ctx.createLinearGradient(x, y, x + pw, y + ph);
        gr.addColorStop(0, 'rgb(' + (tone + 12) + ',' + (tone + 10) + ',' + (tone + 2) + ')');
        gr.addColorStop(1, 'rgb(' + (tone - 8) + ',' + (tone - 6) + ',' + (tone - 12) + ')');
        ctx.fillStyle = gr;
        rr(ctx, x, y, pw, ph, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
        rr(ctx, x + 2, y + 2, pw - 4, ph - 4, 12); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
        rr(ctx, x + 8, y + 8, pw - 16, ph - 16, 9); ctx.stroke();
        for (const [dx, dy] of [[24, 24], [pw - 24, 24], [24, ph - 24], [pw - 24, ph - 24]]) {
          ctx.fillStyle = 'rgba(40,42,38,0.6)';
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.beginPath(); ctx.arc(x + dx - 1, y + dy - 1, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save(); ctx.beginPath(); rr(ctx, x, y, pw, ph, 14); ctx.clip();
        speckle(ctx, w, h, 90, ['#000000', '#ffffff', '#8f6c50'], rng, 2);
        scratches(ctx, w, h, 5, rng, 0.06);
        ctx.restore();
      }
    }
  }, { repeat: [1, 1] }); // UVs are in metres / tile, see worldUV()
}

export function makeHullTexture() {
  return makeTexture(512, 512, (ctx, w, h) => {
    const rng = mulberry32(91);
    ctx.fillStyle = '#181a19'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a79f91'; ctx.fillRect(4, 4, w - 8, h - 8);
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = gr; ctx.fillRect(4, 4, w - 8, h - 8);
    // vertical ribs + rivets
    for (let x = 86; x < w; x += 128) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, 4, 3, h - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 3, 4, 3, h - 8);
      for (let y = 42; y < h; y += 72) {
        ctx.fillStyle = 'rgba(30,28,24,0.65)';
        ctx.beginPath(); ctx.arc(x - 17, y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.beginPath(); ctx.arc(x - 18, y - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    // hazard strip at the bottom
    ctx.save(); ctx.beginPath(); ctx.rect(4, h - 68, w - 8, 30); ctx.clip();
    ctx.fillStyle = '#e8a63a'; ctx.fillRect(0, h - 68, w, 30);
    ctx.fillStyle = '#1b1916';
    for (let x = -40; x < w + 40; x += 46) {
      ctx.beginPath(); ctx.moveTo(x, h - 38); ctx.lineTo(x + 22, h - 68); ctx.lineTo(x + 45, h - 68); ctx.lineTo(x + 23, h - 38); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    speckle(ctx, w, h, 420, ['#000000', '#ffffff', '#7d4b34'], rng, 2.4);
    scratches(ctx, w, h, 36, rng, 0.10);
  }, { repeat: [2, 1] });
}

export function makeHazardTexture() {
  return makeTexture(256, 64, (ctx, w, h) => {
    const rng = mulberry32(21);
    ctx.fillStyle = '#f2ae3d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1915';
    for (let x = -h; x < w + h; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 28, 0); ctx.lineTo(x + 56, 0); ctx.lineTo(x + 28, h); ctx.closePath(); ctx.fill();
    }
    speckle(ctx, w, h, 130, ['#000000', '#ffffff', '#6e3e24'], rng, 1.8);
    scratches(ctx, w, h, 8, rng, 0.12);
  }, { repeat: [4, 1] });
}

export function makeGrateTexture() {
  return makeTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#141615'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7b8582'; ctx.lineWidth = 8;
    for (let i = 0; i <= 8; i += 1) {
      const p = i * 32;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i += 1) {
      const p = i * 32;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
    }
    ctx.fillStyle = '#050606';
    for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) ctx.fillRect(x - 9, y - 9, 18, 18);
  }, { repeat: [2, 2] });
}

export function makeCarbonTexture() {
  return makeTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#141716'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        const on = ((x / 8 + y / 8) % 2 === 0);
        ctx.fillStyle = on ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y, 7, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        ctx.fillRect(x + 1, y + 1, 4, 1);
      }
    }
  }, { repeat: [4, 4] });
}

export function makeWaterNormalTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * Math.PI * 2, v = (y / size) * Math.PI * 2;
      const hgt = Math.sin(u * 3 + Math.sin(v * 2) * 1.2) * 0.55 + Math.sin(v * 5 + u * 2) * 0.3 + Math.sin((u + v) * 7) * 0.15;
      const hx = Math.cos(u * 3 + Math.sin(v * 2) * 1.2) * 0.55 * 3 / size * 16 + Math.cos((u + v) * 7) * 0.15 * 7 / size * 16;
      const hy = Math.cos(v * 5 + u * 2) * 0.3 * 5 / size * 16 + Math.cos((u + v) * 7) * 0.15 * 7 / size * 16;
      const nx = -hx, ny = -hy, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * size + x) * 4;
      data[i] = Math.round((nx / len * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((nz / len * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
      void hgt;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Particles / sprites
// ---------------------------------------------------------------------------
export function makeEnvironmentTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0.0, '#35292a');
  sky.addColorStop(0.3, '#8a5b4b');
  sky.addColorStop(0.48, '#ffc08f');
  sky.addColorStop(0.53, '#7a4b3d');
  sky.addColorStop(0.72, '#2c1c18');
  sky.addColorStop(1.0, '#100c0b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
  const blob = (x, y, r, color, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace('ALPHA', alpha));
    g.addColorStop(1, color.replace('ALPHA', '0'));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
  };
  blob(210, 228, 170, 'rgba(255,236,205,ALPHA)', '1');
  blob(820, 200, 110, 'rgba(255,150,190,ALPHA)', '0.5');
  blob(520, 190, 130, 'rgba(140,235,255,ALPHA)', '0.4');
  blob(660, 250, 180, 'rgba(255,170,90,ALPHA)', '0.5');
  blob(80, 300, 200, 'rgba(70,50,40,ALPHA)', '0.7');
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeGlowTexture() {
  return makeTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function makeMistTexture(seed = 5) {
  return makeTexture(256, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 22; i += 1) {
      const x = w * (0.28 + rng() * 0.44), y = h * (0.3 + rng() * 0.4);
      const r = 26 + rng() * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.10 + rng() * 0.12) + ')');
      g.addColorStop(0.5, 'rgba(255,255,255,' + (0.04 + rng() * 0.05) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
  });
}

export function makeDustTexture() {
  return makeTexture(32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function makeBlobShadowTexture() {
  return makeTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------------------------
// Decals / signs
// ---------------------------------------------------------------------------
export function makeDecalTexture(opts = {}) {
  const {
    w = 640, h = 200, title = 'ARES-04', sub = '', footnote = '', accent = '#ff7a3a',
    bg = '#efe6d6', fg = '#1a1714', muted = '#6c6458', border = true, hazard = false,
    align = 'left', titleSize = 62, style = 'plate', icon = '',
  } = opts;
  return makeTexture(w, h, (ctx) => {
    const rng = mulberry32(title.length * 37 + w);
    if (style === 'sticker') {
      ctx.clearRect(0, 0, w, h);
      rr(ctx, 4, 4, w - 8, h - 8, 18); ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 6; rr(ctx, 4, 4, w - 8, h - 8, 18); ctx.stroke();
    } else {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const gr = ctx.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      if (border) { ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8); }
      ctx.fillStyle = accent; ctx.fillRect(0, 0, 14, h);
      if (hazard) {
        ctx.save(); ctx.beginPath(); ctx.rect(14, h - 26, w - 14, 20); ctx.clip();
        ctx.fillStyle = '#f2ae3d'; ctx.fillRect(0, h - 26, w, 20);
        ctx.fillStyle = '#1b1916';
        for (let x = -20; x < w + 30; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, h - 6); ctx.lineTo(x + 14, h - 26); ctx.lineTo(x + 34, h - 26); ctx.lineTo(x + 20, h - 6); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      speckle(ctx, w, h, 90, ['#000000', '#ffffff', '#b58052'], rng, 1.4);
      scratches(ctx, w, h, 8, rng, 0.08);
    }
    const padX = Math.min(style === 'sticker' ? 36 : 40, w * 0.12);
    const fit = w - padX * 2;
    const tx = align === 'center' ? w / 2 : padX;
    const al = align === 'center' ? 'center' : 'left';
    let y = sub ? h * 0.38 : h * 0.5;
    if (icon) {
      ctx.fillStyle = accent;
      if (align === 'center') { ctx.beginPath(); ctx.arc(w / 2, h * 0.24, 9, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(padX + 18, 30, 9, 0, Math.PI * 2); ctx.fill(); }
    }
    if (sub) {
      label(ctx, sub.toUpperCase(), tx, h * 0.2, { size: Math.max(14, h * 0.095), color: muted, weight: 600, align: al, spacing: 2.5, maxWidth: fit });
    }
    label(ctx, title, tx, y + (hazard ? -10 : 0), { size: Math.min(titleSize, h * 0.66), color: fg, weight: 800, align: al, family: "'Unbounded', 'Manrope', sans-serif", spacing: 0.5, maxWidth: fit });
    if (footnote) {
      label(ctx, footnote.toUpperCase(), tx, h * (hazard ? 0.68 : 0.8), { size: Math.max(13, h * 0.085), color: muted, weight: 500, align: al, spacing: 1.6, maxWidth: fit });
    }
  });
}

export function makeHazardLabel(text = 'ОСТОРОЖНО · ВЫСОКОЕ НАПРЯЖЕНИЕ') {
  return makeTexture(768, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f2ae3d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b1916';
    for (let x = -40; x < w + 40; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 6, 22); ctx.lineTo(x - 18, 22); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, h - 22); ctx.lineTo(x + 24, h - 22); ctx.lineTo(x + 6, h); ctx.lineTo(x - 18, h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#f2ae3d'; ctx.fillRect(24, 22, w - 48, h - 44);
    label(ctx, text, w / 2, h / 2 + 1, { size: 30, weight: 800, color: '#1b1916', align: 'center', spacing: 2, family: "'Unbounded', 'Manrope', sans-serif" });
  });
}

// ---------------------------------------------------------------------------
// Live monitors
// ---------------------------------------------------------------------------
const SCREEN_DEFAULTS = {
  env: { temp: 22.6, humidity: 68.4, co2: 842, ph: 6.12, ec: 1.82, water: 74.6, ppfd: 612, o2: 20.82 },
  lightMode: 'veg', clock: '14:32', sol: 47,
};

export function createScreen(variant = 'dashboard', opts = {}) {
  const W = opts.w || 768, H = opts.h || 432;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  let data = { ...SCREEN_DEFAULTS, ...(opts.data || {}) };
  let lastDraw = 0;
  const accentMap = { veg: '#ff8bc9', bloom: '#ffb45e', night: '#78dcff' };

  function frame(accent) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#07110f'); g.addColorStop(0.55, '#0a1918'); g.addColorStop(1, '#0e1a16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 10, W * 0.82, H * 0.12, W * 0.7);
    glow.addColorStop(0, accent + '2e'); glow.addColorStop(0.5, accent + '0c'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // grid
    ctx.strokeStyle = 'rgba(169,242,200,0.055)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    // top bar
    ctx.fillStyle = 'rgba(6,14,13,0.85)'; ctx.fillRect(0, 0, W, 58);
    ctx.strokeStyle = 'rgba(169,242,200,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(W, 58); ctx.stroke();
    ctx.fillStyle = accent; rr(ctx, 22, 16, 28, 28, 7); ctx.fill();
    label(ctx, 'MP', 36, 31, { size: 13, weight: 800, color: '#07110f', align: 'center', family: "'Unbounded', sans-serif" });
    label(ctx, 'MINIPLANT / ARES-04', 64, 23, { size: 15, weight: 700, color: '#f0eadf', spacing: 1.4, family: "'Unbounded', sans-serif" });
    label(ctx, 'ОРАНЖЕРЕЯ «АРЕС-04» · TELEMETRY BUS', 64, 42, { size: 11, color: 'rgba(240,234,223,0.5)', spacing: 1.6 });
    ctx.fillStyle = 'rgba(169,242,200,0.12)'; rr(ctx, W - 196, 15, 174, 28, 14); ctx.fill();
    ctx.fillStyle = '#a9f2c8'; ctx.beginPath(); ctx.arc(W - 178, 29, 4, 0, Math.PI * 2); ctx.fill();
    label(ctx, 'LIVE · SOL ' + data.sol + ' · ' + data.clock, W - 30, 30, { size: 12, weight: 600, color: '#a9f2c8', align: 'right', spacing: 0.8 });
    // footer
    ctx.strokeStyle = 'rgba(169,242,200,0.13)'; ctx.beginPath(); ctx.moveTo(22, H - 32); ctx.lineTo(W - 22, H - 32); ctx.stroke();
    label(ctx, 'ATMOSPHERE LOOP: NOMINAL   //   PRESSURE 101.2 kPa   //   O2 ' + Number(data.env.o2).toFixed(2) + '%', 24, H - 16, { size: 11, color: 'rgba(240,234,223,0.45)', spacing: 0.7 });
    label(ctx, 'CH-04', W - 24, H - 16, { size: 11, color: 'rgba(240,234,223,0.45)', align: 'right', spacing: 1.4 });
  }

  function drawDashboard(accent) {
    const e = data.env;
    frame(accent);
    label(ctx, 'HYDROPONIC CORE', 26, 86, { size: 21, weight: 800, color: '#f4eee3', family: "'Unbounded', sans-serif", spacing: 0.5 });
    label(ctx, 'СВОДКА КОНТУРОВ / REAL-TIME', 26, 109, { size: 11, color: 'rgba(244,238,227,0.48)', spacing: 1.6 });

    // Left ring: water reserve
    const cx = 116, cy = 222, r = 58;
    ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(169,242,200,0.12)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    const wf = Math.max(0, Math.min(1, e.water / 100));
    ctx.strokeStyle = '#a9f2c8'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * wf); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r - 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * wf); ctx.stroke();
    label(ctx, Math.round(e.water) + '%', cx, cy - 2, { size: 30, weight: 800, color: '#f4eee3', align: 'center', family: "'Unbounded', sans-serif" });
    label(ctx, 'H2O RESERVE', cx, cy + 24, { size: 10, color: 'rgba(244,238,227,0.55)', align: 'center', spacing: 1.4 });
    label(ctx, 'ЗАПАС ВОДЫ', cx, cy + 92, { size: 12, color: 'rgba(244,238,227,0.72)', align: 'center', spacing: 1.4 });

    // Middle: mini stats
    const stats = [
      ['TEMP', e.temp.toFixed(1) + '°', '#ffb45e'], ['RH', e.humidity.toFixed(0) + '%', '#8fe7ff'],
      ['pH', e.ph.toFixed(2), '#a9f2c8'], ['EC', e.ec.toFixed(2) + ' mS', '#ffcf7a'],
    ];
    stats.forEach((s, i) => {
      const x = 218 + (i % 2) * 132, y = 128 + Math.floor(i / 2) * 82;
      ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(ctx, x, y, 122, 70, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(169,242,200,0.12)'; ctx.lineWidth = 1; rr(ctx, x, y, 122, 70, 10); ctx.stroke();
      label(ctx, s[0], x + 13, y + 20, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.4 });
      label(ctx, s[1], x + 13, y + 47, { size: 24, weight: 700, color: s[2], family: "'Unbounded', sans-serif" });
      ctx.fillStyle = s[2]; ctx.fillRect(x + 96, y + 15, 4, 4);
    });

    // mini bars: zone biomass
    const zones = [['DWC', 0.82, '#a9f2c8'], ['NFT', 0.67, accent], ['AERO', 0.74, '#ffb45e'], ['RACK', 0.9, '#9fe870']];
    zones.forEach((z, i) => {
      const y = 314 + i * 15;
      label(ctx, z[0], 218, y + 2, { size: 10, color: 'rgba(244,238,227,0.58)', spacing: 1.2 });
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; rr(ctx, 262, y - 2, 190, 6, 3); ctx.fill();
      ctx.fillStyle = z[2]; rr(ctx, 262, y - 2, 190 * z[1], 6, 3); ctx.fill();
    });

    // Right column: readings feed
    const rx = 508;
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(ctx, rx, 82, 236, 132, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.13)'; rr(ctx, rx, 82, 236, 132, 12); ctx.stroke();
    label(ctx, 'PPFD', rx + 16, 102, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.4 });
    label(ctx, Math.round(e.ppfd) + ' µmol', rx + 16, 139, { size: 32, weight: 800, color: accent, family: "'Unbounded', sans-serif" });
    label(ctx, 'СПЕКТР: ' + data.lightMode.toUpperCase(), rx + 16, 169, { size: 11, color: '#f4eee3', spacing: 1.5 });
    ctx.fillStyle = accent; rr(ctx, rx + 16, 185, 86, 6, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, rx + 108, 185, 50, 6, 3); ctx.fill();
    ctx.fillStyle = '#ffb45e'; rr(ctx, rx + 164, 185, 56, 6, 3); ctx.fill();

    // sparkline
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(ctx, rx, 228, 236, 154, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.13)'; rr(ctx, rx, 228, 236, 154, 12); ctx.stroke();
    label(ctx, 'CO₂ / O₂ BALANCE', rx + 16, 248, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.4 });
    label(ctx, Math.round(e.co2) + ' ppm', rx + 16, 274, { size: 22, weight: 700, color: '#f4eee3', family: "'Unbounded', sans-serif" });
    const pts = [];
    for (let i = 0; i < 26; i += 1) {
      pts.push([rx + 16 + i * 8, 358 - 30 * Math.sin(i * 0.48 + 0.5) - 8 * Math.sin(i * 1.1)]);
    }
    ctx.strokeStyle = accent; ctx.lineWidth = 2.2; ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
    ctx.lineTo(pts[pts.length - 1][0], 368); ctx.lineTo(pts[0][0], 368); ctx.closePath();
    ctx.fillStyle = accent + '1c'; ctx.fill();
    ctx.fillStyle = '#f4eee3'; ctx.beginPath(); ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 3.4, 0, Math.PI * 2); ctx.fill();
  }

  function drawClimate(accent) {
    const e = data.env;
    frame(accent);
    label(ctx, 'CLIMATE LOOP', 26, 86, { size: 21, weight: 800, color: '#f4eee3', family: "'Unbounded', sans-serif" });
    label(ctx, 'ТЕМПЕРАТУРА · ВЛАЖНОСТЬ · ГАЗЫ', 26, 109, { size: 11, color: 'rgba(244,238,227,0.48)', spacing: 1.6 });
    // big values
    label(ctx, e.temp.toFixed(1), 26, 164, { size: 54, weight: 800, color: '#ffb45e', family: "'Unbounded', sans-serif" });
    label(ctx, '°C', 168, 148, { size: 20, weight: 700, color: 'rgba(255,180,94,0.8)', family: "'Unbounded', sans-serif" });
    label(ctx, 'ТЕМПЕРАТУРА', 28, 190, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.6 });
    label(ctx, e.humidity.toFixed(0), 252, 164, { size: 54, weight: 800, color: '#8fe7ff', family: "'Unbounded', sans-serif" });
    label(ctx, '%', 348, 148, { size: 20, weight: 700, color: 'rgba(143,231,255,0.8)', family: "'Unbounded', sans-serif" });
    label(ctx, 'ВЛАЖНОСТЬ RH', 254, 190, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.6 });
    label(ctx, e.co2.toFixed(0), 464, 164, { size: 54, weight: 800, color: '#a9f2c8', family: "'Unbounded', sans-serif" });
    label(ctx, 'ppm', 610, 148, { size: 16, weight: 700, color: 'rgba(169,242,200,0.8)' });
    label(ctx, 'CO₂', 466, 190, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.6 });
    // chart panel
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(ctx, 24, 214, 720, 168, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.13)'; rr(ctx, 24, 214, 720, 168, 12); ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      const y = 240 + i * 30;
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(724, y); ctx.stroke();
      label(ctx, String(26 - i * 4), 36, y, { size: 9, color: 'rgba(244,238,227,0.35)' });
    }
    const line = (fn, color, width) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i <= 56; i += 1) {
        const x = 52 + i * 12;
        const y = fn(i, x);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    line((i) => 310 - 52 * (0.5 + 0.5 * Math.sin(i * 0.22 + 0.4)) - 7 * Math.sin(i * 0.8), '#ffb45e', 2.6);
    line((i) => 352 - 46 * (0.5 + 0.5 * Math.sin(i * 0.19 + 2.1)) - 6 * Math.sin(i * 1.2), '#8fe7ff', 2.6);
    ctx.fillStyle = '#ffb45e'; rr(ctx, 560, 224, 10, 4, 2); ctx.fill(); label(ctx, 'TEMP', 576, 227, { size: 9, color: 'rgba(244,238,227,0.65)', spacing: 1 });
    ctx.fillStyle = '#8fe7ff'; rr(ctx, 636, 224, 10, 4, 2); ctx.fill(); label(ctx, 'RH', 652, 227, { size: 9, color: 'rgba(244,238,227,0.65)', spacing: 1 });
    label(ctx, '− 6 ч', 52, 368, { size: 9, color: 'rgba(244,238,227,0.35)' });
    label(ctx, 'СЕЙЧАС', 700, 368, { size: 9, color: 'rgba(244,238,227,0.55)', align: 'right', spacing: 1 });
  }

  function drawSpectrum(accent) {
    frame(accent);
    label(ctx, 'SPECTRAL LAB', 26, 86, { size: 21, weight: 800, color: '#f4eee3', family: "'Unbounded', sans-serif" });
    label(ctx, 'ФОТОСИНТЕТИЧЕСКИ АКТИВНОЕ ИЗЛУЧЕНИЕ', 26, 109, { size: 11, color: 'rgba(244,238,227,0.48)', spacing: 1.6 });
    label(ctx, Math.round(data.env.ppfd), 26, 168, { size: 56, weight: 800, color: accent, family: "'Unbounded', sans-serif" });
    label(ctx, 'µmol/m²·s', 200, 155, { size: 17, weight: 600, color: 'rgba(244,238,227,0.72)' });
    label(ctx, 'PPFD · ВЕРХНЯЯ ТОЧКА КРОНЫ', 28, 196, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.6 });
    // mode card
    ctx.fillStyle = 'rgba(255,255,255,0.035)'; rr(ctx, 520, 128, 224, 78, 12); ctx.fill();
    ctx.strokeStyle = accent + '66'; rr(ctx, 520, 128, 224, 78, 12); ctx.stroke();
    label(ctx, 'АКТИВНЫЙ СПЕКТР', 536, 149, { size: 10, color: 'rgba(244,238,227,0.5)', spacing: 1.4 });
    label(ctx, ({ veg: 'ВЕГЕТАЦИЯ', bloom: 'ЦВЕТЕНИЕ', night: 'ДЕЖУРНЫЙ' })[data.lightMode] || 'ВЕГЕТАЦИЯ', 536, 178, { size: 22, weight: 800, color: accent, family: "'Unbounded', sans-serif" });
    // spectrum graph
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; rr(ctx, 24, 226, 720, 150, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(169,242,200,0.13)'; rr(ctx, 24, 226, 720, 150, 12); ctx.stroke();
    const baseY = 352, left = 52, right = 714;
    const bars = 52;
    for (let i = 0; i < bars; i += 1) {
      const u = i / (bars - 1);
      const nm = 380 + u * 340;
      let v = 0.18 + 0.3 * Math.exp(-Math.pow((nm - 450) / 26, 2)) + 0.42 * Math.exp(-Math.pow((nm - 660) / 24, 2));
      if (data.lightMode === 'bloom') v = 0.2 + 0.42 * Math.exp(-Math.pow((nm - 620) / 38, 2)) + 0.34 * Math.exp(-Math.pow((nm - 540) / 42, 2));
      if (data.lightMode === 'night') v = 0.2 + 0.58 * Math.exp(-Math.pow((nm - 450) / 20, 2));
      const hgt = Math.max(6, v * 86);
      const hue = 380 + u * 310;
      const col = hue < 480 ? '#8b7dff' : hue < 560 ? accent : hue < 620 ? '#ffcf7a' : '#ff6a8e';
      const x = left + i * ((right - left) / bars);
      ctx.fillStyle = col; ctx.globalAlpha = 0.8;
      rr(ctx, x, baseY - hgt, (right - left) / bars - 4, hgt, 3); ctx.fill();
      ctx.globalAlpha = 1;
    }
    [['400', 52], ['500', 145], ['600', 238], ['700', 330], ['нм', 330]].forEach(([t, x], i) => {
      label(ctx, t, x + 38, 368, { size: 10, color: 'rgba(244,238,227,0.42)' });
      void i;
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(52, 240); ctx.lineTo(714, 240); ctx.stroke();
  }

  function draw(next = {}) {
    data = { ...data, ...next, env: { ...data.env, ...(next.env || {}) } };
    const accent = accentMap[data.lightMode] || accentMap.veg;
    if (variant === 'climate') drawClimate(accent);
    else if (variant === 'spectrum') drawSpectrum(accent);
    else drawDashboard(accent);
    texture.needsUpdate = true;
    lastDraw = performance.now();
  }

  draw();
  return { canvas, ctx, texture, draw, variant, get lastDraw() { return lastDraw; } };
}
