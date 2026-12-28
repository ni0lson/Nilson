import * as THREE from 'three';

/**
 * Rich lush meadow grass texture with subtle clover patches & blade strokes.
 */
export function createMeadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5f8f3e';
  ctx.fillRect(0, 0, size, size);

  // Soft tonal variation patches
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 16 + Math.random() * 52;
    ctx.fillStyle = i % 2 === 0 ? '#6ea147' : '#4e7c33';
    ctx.globalAlpha = 0.14 + Math.random() * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fine grass blade strokes
  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 3 + Math.random() * 5;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(134, 189, 78, 0.35)' : 'rgba(54, 92, 34, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 2.5, y - len);
    ctx.stroke();
  }

  // Tiny wildflower specks
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = i % 3 === 0 ? '#fef9c3' : i % 3 === 1 ? '#fde68a' : '#f8fafc';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich tilled soil furrow texture (dry vs wet variants for immediate visual clarity!).
 */
export function createSoilTexture(
  wet: boolean,
  tilled: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wet ? '#3d2514' : tilled ? '#6e4726' : '#7b5a3a';
  ctx.fillRect(0, 0, size, size);

  if (tilled) {
    // Deep plowed furrows
    const furrows = 6;
    const step = size / furrows;
    for (let i = 0; i < furrows; i++) {
      const y = i * step;
      const g = ctx.createLinearGradient(0, y, 0, y + step);
      g.addColorStop(0.0, wet ? 'rgba(18, 9, 4, 0.7)' : 'rgba(48, 28, 12, 0.5)');
      g.addColorStop(0.45, wet ? 'rgba(72, 42, 20, 0.25)' : 'rgba(146, 98, 56, 0.3)');
      g.addColorStop(0.85, wet ? 'rgba(18, 9, 4, 0.55)' : 'rgba(54, 31, 14, 0.4)');
      g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, size, step);
    }
  }

  // Organic pebbles & clods
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle =
      i % 2 === 0
        ? wet
          ? 'rgba(12, 6, 2, 0.35)'
          : 'rgba(65, 38, 18, 0.3)'
        : wet
          ? 'rgba(98, 66, 38, 0.22)'
          : 'rgba(168, 126, 84, 0.28)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Red wooden barn siding plank texture with subtle grain & vertical battens.
 */
export function createBarnWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#a82b24';
  ctx.fillRect(0, 0, size, size);

  const planks = 8;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 220, 200, 0.05)' : 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(x, 0, pw, size);
    ctx.fillStyle = 'rgba(42, 8, 6, 0.52)';
    ctx.fillRect(x, 0, 2.5, size);
  }

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 1.5, 10 + Math.random() * 14);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Natural timber plank texture for raised beds, fences, bridges, and windmill.
 */
export function createTimberTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9c6e44';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(58, 34, 16, 0.22)' : 'rgba(218, 178, 132, 0.16)';
    ctx.fillRect(x, y, 18 + Math.random() * 26, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm cobblestone & dirt courtyard path texture.
 */
export function createPathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b99c72';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 8 + Math.random() * 14;
    const ry = 6 + Math.random() * 11;
    ctx.fillStyle = i % 3 === 0 ? '#a89f91' : i % 3 === 1 ? '#c4b8a6' : '#9c9284';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(70, 50, 30, 0.14)' : 'rgba(255, 250, 240, 0.16)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial contact shadow decal.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural sky dome gradient texture for Morning / Golden Hour / Night.
 */
export function createSkyTexture(
  topColor: string,
  midColor: string,
  horizonColor: string,
  stars: boolean
): THREE.CanvasTexture {
  const width = 64;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0.0, topColor);
  grad.addColorStop(0.36, midColor);
  grad.addColorStop(0.54, horizonColor);
  grad.addColorStop(1.0, horizonColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (stars) {
    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.65})`;
      const s = Math.random() > 0.85 ? 2 : 1.2;
      ctx.fillRect(Math.random() * width, Math.random() * height * 0.44, s, s);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
