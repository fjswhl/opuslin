import * as THREE from 'three';

/**
 * Generates a 1024x1024 quarter-sawn Sitka spruce soundboard texture with
 * authentic book-matched planking, ~14 deg Steinway diagonal grain, subtle
 * under-rib acoustic shadows, warm resinous amber varnish, and perimeter cavity AO.
 */
export function createSpruceTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, size * 0.9, size);
  base.addColorStop(0, '#ae773c');
  base.addColorStop(0.4, '#c48d4c');
  base.addColorStop(0.75, '#af783a');
  base.addColorStop(1, '#8c5a26');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.rotate(-0.24);
  ctx.translate(-size * 0.8, -size * 0.8);

  let seed = 0x51a7c23;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const span = size * 1.65;
  // Subtle book-matched Sitka spruce plank tonal variation
  for (let x = 0; x < span; x += 82) {
    const tint = (rand() - 0.5) * 0.055;
    ctx.fillStyle =
      tint > 0
        ? `rgba(255, 232, 185, ${tint.toFixed(3)})`
        : `rgba(74, 40, 12, ${(-tint).toFixed(3)})`;
    ctx.fillRect(x, 0, 82, span);
    ctx.fillStyle = 'rgba(64, 34, 10, 0.11)';
    ctx.fillRect(x, 0, 1.2, span);
  }

  // Tight quarter-sawn annual growth rings
  for (let x = 0; x < span; x += 1.55) {
    const r = rand();
    const wave = Math.sin(x * 0.022) * 0.025;
    if (r > 0.42) {
      const a = 0.045 + r * 0.105 + Math.max(0, wave);
      ctx.fillStyle = `rgba(82, 44, 12, ${a.toFixed(3)})`;
      ctx.fillRect(x, 0, 0.75 + rand() * 1.05, span);
    } else {
      const a = 0.028 + (1 - r) * 0.06;
      ctx.fillStyle = `rgba(255, 232, 184, ${a.toFixed(3)})`;
      ctx.fillRect(x, 0, 0.85 + rand() * 0.85, span);
    }
  }

  // Delicate cross-grain medullary silk + whisper-subtle acoustic rib pressure sheen
  for (let y = 0; y < span; y += 72) {
    const ribGrad = ctx.createLinearGradient(0, y - 14, 0, y + 14);
    ribGrad.addColorStop(0, 'rgba(60, 32, 10, 0)');
    ribGrad.addColorStop(0.5, 'rgba(255, 234, 194, 0.045)');
    ribGrad.addColorStop(1, 'rgba(60, 32, 10, 0)');
    ctx.fillStyle = ribGrad;
    ctx.fillRect(0, y - 14, span, 28);
  }
  for (let y = 0; y < span; y += 6.5) {
    ctx.fillStyle = `rgba(255, 236, 196, ${(0.012 + rand() * 0.022).toFixed(3)})`;
    ctx.fillRect(0, y, span, 1.6);
  }
  ctx.restore();

  // Deep organic contact vignette around rim perimeter for genuine recessed cabinet depth
  const vig = ctx.createRadialGradient(
    size * 0.48,
    size * 0.46,
    size * 0.14,
    size * 0.5,
    size * 0.5,
    size * 0.62,
  );
  vig.addColorStop(0, 'rgba(255, 232, 184, 0.06)');
  vig.addColorStop(0.66, 'rgba(54, 28, 8, 0.12)');
  vig.addColorStop(1, 'rgba(20, 9, 3, 0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates unified Steinway satin champagne-gold sand-cast bronze color &
 * micro-grain roughness/bump maps shared across both the harp plate and cupola struts.
 */
export function createCastIronMaps(): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(size, size);

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = size;
  rghCanvas.height = size;
  const rCtx = rghCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  let seed = 0x284a91f;
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const fine = ((seed >>> 24) & 0xff) / 255;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const spark = ((seed >>> 24) & 0xff) / 255;

    // Warm authentic Steinway satin champagne bronze-gold with subtle metallic powder flake
    const flake = spark > 0.89 ? 18 : 0;
    const delta = (fine - 0.5) * 14 + flake;
    const p = i * 4;
    cImg.data[p] = Math.max(0, Math.min(255, Math.round(212 + delta)));
    cImg.data[p + 1] = Math.max(0, Math.min(255, Math.round(174 + delta * 0.85)));
    cImg.data[p + 2] = Math.max(0, Math.min(255, Math.round(98 + delta * 0.52)));
    cImg.data[p + 3] = 255;

    const rv = Math.round(74 + fine * 34 - (spark > 0.89 ? 18 : 0));
    rImg.data[p] = rv;
    rImg.data[p + 1] = rv;
    rImg.data[p + 2] = rv;
    rImg.data[p + 3] = 255;
  }
  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(4, 4);
  colorMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);
  roughnessMap.anisotropy = 4;

  return { colorMap, roughnessMap };
}

/**
 * Generates plush matte woven wool micro-texture for Steinway deep burgundy-crimson
 * felt braids and keybed damper felt.
 */
export function createFeltTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 0x62a1d3;
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = ((seed >>> 24) & 0xff) / 255;
    const p = i * 4;
    img.data[p] = Math.round(104 + n * 28);
    img.data[p + 1] = Math.round(14 + n * 10);
    img.data[p + 2] = Math.round(20 + n * 12);
    img.data[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 2);
  return tex;
}

/**
 * Generates warm satin bird's-eye / rock-maple veneer texture for the inner
 * Steinway rim lining and wrestplank pinblock cutouts.
 */
export function createMapleVeneerTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#926137';
  ctx.fillRect(0, 0, size, size);

  let seed = 0x77b41f;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.085) * 7;
    ctx.strokeStyle =
      rand() > 0.48
        ? `rgba(54, 28, 10, ${(0.09 + rand() * 0.14).toFixed(3)})`
        : `rgba(224, 182, 132, ${(0.07 + rand() * 0.1).toFixed(3)})`;
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.35, y + wave, size * 0.7, y - wave, size, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Generates subtle fine-grained satin African ebony wood texture for the 36 sharps.
 */
export function createEbonyKeyTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#16171a';
  ctx.fillRect(0, 0, size, size);

  let seed = 0x4129b;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let x = 0; x < size; x += 2) {
    ctx.fillStyle = `rgba(48, 46, 52, ${(0.04 + rand() * 0.07).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates a subtle warm ivory-bone grain texture for the 52 natural keys.
 */
export function createIvoryKeyTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f6f0e3';
  ctx.fillRect(0, 0, size, size);

  let seed = 0x19e3a;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = `rgba(218, 206, 184, ${(0.04 + rand() * 0.06).toFixed(3)})`;
    ctx.fillRect(x, 0, 1.5, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Renders the delicate, authentic gilded fallboard calligraphy & soundboard
 * gold-leaf medallion for the Steinway Model D-274.
 */
export function createSteinwayCrestTexture(
  primaryText: string,
  secondaryText: string,
  withLyre = false,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const gold = ctx.createLinearGradient(0, 44, 0, h - 44);
  gold.addColorStop(0, '#f8e0a0');
  gold.addColorStop(0.5, '#dfb860');
  gold.addColorStop(1, '#ba8e38');

  if (withLyre) {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 20, 74);
    ctx.bezierCurveTo(w / 2 - 27, 48, w / 2 - 13, 34, w / 2, 34);
    ctx.bezierCurveTo(w / 2 + 13, 34, w / 2 + 27, 48, w / 2 + 20, 74);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 16, 74);
    ctx.lineTo(w / 2 + 16, 74);
    ctx.moveTo(w / 2 - 6, 40);
    ctx.lineTo(w / 2 - 6, 73);
    ctx.moveTo(w / 2, 37);
    ctx.lineTo(w / 2, 73);
    ctx.moveTo(w / 2 + 6, 40);
    ctx.lineTo(w / 2 + 6, 73);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.94;
  ctx.fillStyle = gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 54px Georgia, "Times New Roman", serif';
  ctx.fillText(primaryText, w / 2, withLyre ? h * 0.54 : h * 0.44);

  if (secondaryText) {
    ctx.globalAlpha = 0.76;
    ctx.font = '500 24px Georgia, "Times New Roman", serif';
    ctx.fillText(secondaryText, w / 2, withLyre ? h * 0.77 : h * 0.73);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Creates a soft radial contact-shadow disc texture for grounding the 3 concert
 * brass casters and pedal lyre cleanly on the warm sunlit recital floor.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(32, 20, 10, 0.52)');
  grad.addColorStop(0.45, 'rgba(38, 24, 12, 0.22)');
  grad.addColorStop(1, 'rgba(38, 24, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Synthesizes a true 32-bit Float HDR dark-surround European recital-salon
 * environment dome (processed via PMREMGenerator) modeled after real indoor
 * Steinway & Sons showroom photography:
 *  - Deep warm charcoal-walnut recital walls around the horizon (negative-fill!)
 *    so black polyester piano lacquer stays liquid jet-black from EVERY 360°
 *    orbit angle (never washing out to outdoor-sunlight silver-white chrome!).
 *  - Soft, wide overhead warm-ivory canopy & twin gallery light ribbons (capped
 *    around ~3.2 linear radiance — NEVER harsh 50-EV blinding sunburst blobs!).
 *  - Subtle cool-daylight tall north-window kicker & warm oak stage floor bounce.
 */
export function createConcertSalonEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const w = 512;
  const h = 256;
  const data = new Float32Array(w * h * 4);

  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const angDist = (a: number, b: number) => {
    let d = Math.abs(a - b) % (Math.PI * 2);
    if (d > Math.PI) d = Math.PI * 2 - d;
    return d;
  };

  for (let y = 0; y < h; y++) {
    // v = 0 at bottom (-PI/2 nadir), v = 1 at top (+PI/2 zenith) in Three.js DataTexture
    const v = (y + 0.5) / h;
    const elev = (v - 0.5) * Math.PI; // -PI/2 .. +PI/2

    // Base indoor concert-hall architecture gradient (deep quiet moody walls, warm oak floor)
    const ceilingT = smoothstep(0.18, 1.35, elev);
    const floorT = smoothstep(-0.08, -1.15, elev);
    const baseR = 0.016 + ceilingT * 0.14 + floorT * 0.048;
    const baseG = 0.014 + ceilingT * 0.125 + floorT * 0.036;
    const baseB = 0.013 + ceilingT * 0.105 + floorT * 0.022;

    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const az = (u - 0.5) * Math.PI * 2; // -PI .. +PI (0 = +X, -PI/2 = -Z tail, +PI/2 = +Z front)

      let r = baseR;
      let g = baseG;
      let b = baseB;

      // 1. Primary diffused warm-ivory overhead recital ceiling scrim (elev ~ +62°..+90°)
      const overhead = smoothstep(0.58, 1.48, elev);
      const ovIntensity = Math.pow(overhead, 1.45) * 1.95;
      r += ovIntensity * 1.04;
      g += ovIntensity * 0.96;
      b += ovIntensity * 0.84;

      // 2. Twin soft architectural ceiling softbox banks angled above the harp & tail
      //    (creates authentic twin satin-white light ribbons on the glossy keyslip & curved rim!)
      const dElevBank = (elev - 0.84) / 0.24;
      const dAzL = angDist(az, -Math.PI * 0.64) / 0.32;
      const bankL = Math.exp(-(dElevBank * dElevBank + dAzL * dAzL));
      r += bankL * 2.55;
      g += bankL * 2.4;
      b += bankL * 2.15;

      const dAzR = angDist(az, -Math.PI * 0.36) / 0.32;
      const bankR = Math.exp(-(dElevBank * dElevBank + dAzR * dAzR));
      r += bankR * 2.45;
      g += bankR * 2.3;
      b += bankR * 2.05;

      // 3. Soft warm-amber high gallery accent over the golden harp & soundboard
      const dElevHarp = (elev - 1.08) / 0.32;
      const dAzHarp = angDist(az, -0.35) / 0.68;
      const harpGlow = Math.exp(-(dElevHarp * dElevHarp + dAzHarp * dAzHarp));
      r += harpGlow * 1.45;
      g += harpGlow * 1.28;
      b += harpGlow * 0.98;

      // 4. Subtle cool-daylight tall north recital window high on rear-left (traces S-curve bevel!)
      const dElevWin = (elev - 0.56) / 0.22;
      const dAzWin = angDist(az, Math.PI * 0.82) / 0.24;
      const northWin = Math.exp(-(dElevWin * dElevWin + dAzWin * dAzWin));
      r += northWin * 0.88;
      g += northWin * 0.98;
      b += northWin * 1.15;

      // 5. Gentle warm-chestnut concert-stage bounce below the piano (illuminates brass pedals & struts)
      const stageBounce = Math.exp(-Math.pow((elev + 0.72) / 0.45, 2));
      r += stageBounce * 0.085;
      g += stageBounce * 0.062;
      b += stageBounce * 0.036;

      const idx = (y * w + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const equiTex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  equiTex.mapping = THREE.EquirectangularReflectionMapping;
  equiTex.colorSpace = THREE.LinearSRGBColorSpace;
  equiTex.magFilter = THREE.LinearFilter;
  equiTex.minFilter = THREE.LinearFilter;
  equiTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromEquirectangular(equiTex);
  equiTex.dispose();
  pmrem.dispose();
  return target.texture;
}
