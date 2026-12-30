'use strict';
/* ============================================================
   js3d/textures.js — 10 unikalių biomo PBR grindų tekstūrų
                      (albedo + bump + emissive), švytėjimo (Glow)
                      ir kontaktinių šešėlių (AO) generatoriai
   ============================================================ */

const _biomeFloorCache = {};

function _seededRand(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getBiomeFloorTextures(biome) {
  const id = (biome && biome.id) ? biome.id : 'ruins';
  if (_biomeFloorCache[id]) return _biomeFloorCache[id];

  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  const cb = document.createElement('canvas');
  cb.width = sz; cb.height = sz;
  const gb = cb.getContext('2d');

  const cr = document.createElement('canvas');
  cr.width = sz; cr.height = sz;
  const gr = cr.getContext('2d');

  const ce = document.createElement('canvas');
  ce.width = sz; ce.height = sz;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#000000';
  ge.fillRect(0, 0, sz, sz);

  const rand = _seededRand(id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17));
  const palette = (biome && biome.floorShades) || ['#252836', '#2b2e3d', '#1f2230', '#2e3140'];

  // Numatytieji PBR parametrai (roughnessMap valo blizgumą tarp plytelių ir skiedinio)
  let roughness = 0.96;
  let metalness = 0.14;
  let hasEmissive = false;
  let emissiveIntensity = 0.0;
  const tileRoughHex = id === 'ice' ? '#464646'
    : (id === 'storm' || id === 'astral' || id === 'crypt') ? '#666666'
    : (id === 'swamp' || id === 'void') ? '#848484'
    : id === 'fire' ? '#b8b8b8'
    : '#d4d4d4';

  // Tamsus pagrindas (plytelių tarpai)
  g.fillStyle = id === 'fire' ? '#240804'
    : id === 'ice' ? '#0e283b'
    : id === 'desert' ? '#2e2214'
    : id === 'swamp' ? '#0d1f0d'
    : id === 'crypt' ? '#1c060a'
    : '#0c0e16';
  g.fillRect(0, 0, sz, sz);

  gb.fillStyle = '#181818';
  gb.fillRect(0, 0, sz, sz);

  gr.fillStyle = '#f0f0f0';
  gr.fillRect(0, 0, sz, sz);

  // 1) Plytelių tinklelis (skirtingi raštai skirtingiems biomams)
  const s = 128;
  for (let row = 0; row < 4; row++) {
    const off = (id === 'astral' || id === 'storm' || id === 'crypt') ? 0 : (row % 2) * (s / 2);
    for (let col = -1; col < 5; col++) {
      const x = col * s + off;
      const y = row * s;
      const pad = (id === 'fire' || id === 'swamp') ? 6 : 4;
      const base = palette[(Math.abs(col * 3 + row * 5 + Math.floor(rand() * 2))) % palette.length];

      g.fillStyle = base;
      g.fillRect(x + pad, y + pad, s - pad * 2, s - pad * 2);

      gb.fillStyle = '#dcdcdc';
      gb.fillRect(x + pad, y + pad, s - pad * 2, s - pad * 2);

      gr.fillStyle = tileRoughHex;
      gr.fillRect(x + pad, y + pad, s - pad * 2, s - pad * 2);

      // Viršutinė/kairė šviesos briauna (bevel)
      g.fillStyle = id === 'ice' ? 'rgba(210,248,255,0.22)' : 'rgba(255,255,255,0.10)';
      g.fillRect(x + pad, y + pad, s - pad * 2, 5);
      g.fillRect(x + pad, y + pad, 5, s - pad * 2);

      // Apatinė/dešinė šešėlio briauna
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.fillRect(x + pad, y + s - pad - 5, s - pad * 2, 5);
      g.fillRect(x + s - pad - 5, y + pad, 5, s - pad * 2);

      // Smulkios akmens dėmelės / tekstūra
      for (let k = 0; k < 18; k++) {
        const px = x + 10 + rand() * (s - 24);
        const py = y + 10 + rand() * (s - 24);
        g.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.10)';
        g.fillRect(px, py, 4 + rand() * 5, 3 + rand() * 4);
        gr.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)';
        gr.fillRect(px, py, 5 + rand() * 6, 4 + rand() * 5);
      }

      // Specifiniai biomo motyvai ant kiekvienos plytelės
      if (id === 'ruins' && rand() < 0.35) {
        // Samanų dėmė ant senovinio akmens
        const mx = x + 14 + rand() * (s - 34);
        const my = y + 14 + rand() * (s - 34);
        const grd = g.createRadialGradient(mx, my, 2, mx, my, 18);
        grd.addColorStop(0, 'rgba(76,135,68,0.42)');
        grd.addColorStop(1, 'rgba(76,135,68,0)');
        g.fillStyle = grd;
        g.beginPath(); g.arc(mx, my, 18, 0, Math.PI * 2); g.fill();
      } else if (id === 'ice') {
        // Kristaliniai atspindžio brūkšniai ant ledo
        g.strokeStyle = 'rgba(200,248,255,0.22)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + 12, y + 26 + rand() * 40);
        g.lineTo(x + s - 16, y + 12 + rand() * 40);
        g.stroke();
      } else if (id === 'desert') {
        // Smėlio vėjo bangos
        g.strokeStyle = 'rgba(255,224,150,0.14)';
        g.lineWidth = 3;
        for (let w = 0; w < 3; w++) {
          const wy = y + 24 + w * 32;
          g.beginPath();
          g.moveTo(x + 8, wy);
          g.quadraticCurveTo(x + s * 0.5, wy + (w % 2 ? 7 : -7), x + s - 8, wy);
          g.stroke();
        }
      } else if (id === 'garden') {
        // Samanos ir žolės ploteliai
        if (rand() < 0.55) {
          const gx = x + 16 + rand() * (s - 32);
          const gy = y + 16 + rand() * (s - 32);
          const grd = g.createRadialGradient(gx, gy, 3, gx, gy, 24);
          grd.addColorStop(0, 'rgba(102,187,106,0.45)');
          grd.addColorStop(1, 'rgba(46,125,50,0)');
          g.fillStyle = grd;
          g.beginPath(); g.arc(gx, gy, 24, 0, Math.PI * 2); g.fill();
        }
      } else if (id === 'crypt') {
        // Gotikinis rombo įspaudas marmure
        g.strokeStyle = 'rgba(255,82,82,0.13)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + s / 2, y + 16);
        g.lineTo(x + s - 16, y + s / 2);
        g.lineTo(x + s / 2, y + s - 16);
        g.lineTo(x + 16, y + s / 2);
        g.closePath();
        g.stroke();
      } else if (id === 'astral') {
        // Auksinis dangaus geometrijos rėmelis
        g.strokeStyle = 'rgba(255,224,130,0.16)';
        g.lineWidth = 1.5;
        g.strokeRect(x + 14, y + 14, s - 28, s - 28);
        if ((row + col) % 2 === 0) {
          ge.strokeStyle = 'rgba(255,213,79,0.55)';
          ge.lineWidth = 2;
          ge.beginPath();
          ge.arc(x + s / 2, y + s / 2, 18, 0, Math.PI * 2);
          ge.stroke();
        }
      }
    }
  }

  // 2) Biomo specifiniai švytintys plyšiai, runos ir PBR savybės
  if (id === 'fire') {
    roughness = 0.72; metalness = 0.16; hasEmissive = true; emissiveIntensity = 0.85;
    // Švytinčios magmos gyslos tarp bazalto plokščių
    ge.strokeStyle = '#ff5722';
    ge.lineWidth = 5;
    for (let r = 0; r <= 4; r++) {
      ge.beginPath(); ge.moveTo(0, r * s); ge.lineTo(sz, r * s); ge.stroke();
    }
    ge.strokeStyle = '#ffab40';
    ge.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      let cx = rand() * sz, cy = rand() * sz;
      ge.beginPath(); ge.moveTo(cx, cy);
      for (let j = 0; j < 4; j++) { cx += (rand() - 0.5) * 110; cy += (rand() - 0.5) * 110; ge.lineTo(cx, cy); }
      ge.stroke();
    }
  } else if (id === 'ice') {
    roughness = 0.24; metalness = 0.20; hasEmissive = true; emissiveIntensity = 0.28;
    ge.strokeStyle = '#40c4ff';
    ge.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const sx = rand() * sz, sy = rand() * sz;
      ge.beginPath(); ge.moveTo(sx, sy); ge.lineTo(sx + (rand() - 0.5) * 120, sy + (rand() - 0.5) * 120); ge.stroke();
    }
  } else if (id === 'garden') {
    roughness = 0.80; metalness = 0.08; hasEmissive = true; emissiveIntensity = 0.14;
    for (let i = 0; i < 6; i++) {
      const sx = rand() * sz, sy = rand() * sz;
      const grd = ge.createRadialGradient(sx, sy, 1, sx, sy, 10);
      grd.addColorStop(0, 'rgba(178,255,89,0.45)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ge.fillStyle = grd;
      ge.beginPath(); ge.arc(sx, sy, 10, 0, Math.PI * 2); ge.fill();
    }
  } else if (id === 'void') {
    roughness = 0.55; metalness = 0.30; hasEmissive = true; emissiveIntensity = 0.65;
    ge.strokeStyle = '#9c27b0';
    ge.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const cx = (i % 3) * 170 + 85, cy = Math.floor(i / 3) * 256 + 128;
      ge.beginPath(); ge.arc(cx, cy, 24, 0, Math.PI * 2); ge.stroke();
    }
  } else if (id === 'desert') {
    roughness = 0.88; metalness = 0.06;
  } else if (id === 'swamp') {
    roughness = 0.42; metalness = 0.14; hasEmissive = true; emissiveIntensity = 0.62;
    ge.strokeStyle = '#76ff03';
    ge.lineWidth = 4;
    for (let r = 0; r <= 4; r++) {
      ge.beginPath(); ge.moveTo(0, r * s); ge.lineTo(sz, r * s); ge.stroke();
    }
  } else if (id === 'storm') {
    roughness = 0.32; metalness = 0.32; hasEmissive = true; emissiveIntensity = 0.65;
    ge.strokeStyle = '#00e5ff';
    ge.lineWidth = 2.5;
    for (let r = 0; r <= 4; r++) {
      ge.beginPath(); ge.moveTo(0, r * s); ge.lineTo(sz, r * s); ge.stroke();
      ge.beginPath(); ge.moveTo(r * s, 0); ge.lineTo(r * s, sz); ge.stroke();
    }
  } else if (id === 'crypt') {
    roughness = 0.40; metalness = 0.22; hasEmissive = true; emissiveIntensity = 0.55;
    ge.strokeStyle = '#d50000';
    ge.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      let cx = rand() * sz, cy = rand() * sz;
      ge.beginPath(); ge.moveTo(cx, cy);
      for (let j = 0; j < 3; j++) { cx += (rand() - 0.5) * 100; cy += (rand() - 0.5) * 100; ge.lineTo(cx, cy); }
      ge.stroke();
    }
  } else if (id === 'astral') {
    roughness = 0.30; metalness = 0.36; hasEmissive = true; emissiveIntensity = 0.72;
    for (let i = 0; i < 42; i++) {
      const sx = rand() * sz, sy = rand() * sz, r = 1.5 + rand() * 2.5;
      ge.fillStyle = i % 3 === 0 ? '#ffe082' : '#b388ff';
      ge.beginPath(); ge.arc(sx, sy, r, 0, Math.PI * 2); ge.fill();
    }
  }

  // Natūralūs akmens įtrūkimai ant albedo + bump
  g.strokeStyle = 'rgba(0,0,0,0.34)';
  g.lineWidth = 2;
  gb.strokeStyle = '#101010';
  gb.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    let x = rand() * sz, y = rand() * sz;
    g.beginPath(); g.moveTo(x, y);
    gb.beginPath(); gb.moveTo(x, y);
    for (let j = 0; j < 3; j++) {
      x += (rand() - 0.5) * 90;
      y += (rand() - 0.5) * 90;
      g.lineTo(x, y);
      gb.lineTo(x, y);
    }
    g.stroke();
    gb.stroke();
  }

  // Sobel Normal Map iš aukščio žemėlapio (tikras 3D paviršiaus reljefas!)
  const cn = document.createElement('canvas');
  cn.width = sz; cn.height = sz;
  const gn = cn.getContext('2d');
  const srcImg = gb.getImageData(0, 0, sz, sz).data;
  const outImg = gn.createImageData(sz, sz);
  const out = outImg.data;
  const nStrength = 2.2;
  const hAt = (px, py) => srcImg[(((py + sz) % sz) * sz + ((px + sz) % sz)) * 4] / 255;
  for (let py = 0; py < sz; py++) {
    for (let px = 0; px < sz; px++) {
      const tl = hAt(px - 1, py - 1), tc = hAt(px, py - 1), tr = hAt(px + 1, py - 1);
      const ml = hAt(px - 1, py),                           mr = hAt(px + 1, py);
      const bl = hAt(px - 1, py + 1), bc = hAt(px, py + 1), br = hAt(px + 1, py + 1);
      const dX = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dY = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      let nx = -dX * nStrength;
      let ny = -dY * nStrength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const idx = (py * sz + px) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  gn.putImageData(outImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);
  map.encoding = THREE.sRGBEncoding;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);

  const normalMap = new THREE.CanvasTexture(cn);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);

  let emissiveMap = null;
  if (hasEmissive) {
    emissiveMap = new THREE.CanvasTexture(ce);
    emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);
    emissiveMap.encoding = THREE.sRGBEncoding;
  }

  const pack = { map, bumpMap, normalMap, roughnessMap, emissiveMap, roughness, metalness, emissiveIntensity };
  _biomeFloorCache[id] = pack;
  return pack;
}

/* ---------- Minkštas radialinis švytėjimo (Glow) sprite ---------- */
function makeGlowSpriteTexture() {
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.20)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, sz, sz);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/* ---------- Minkštas tamsus kontaktinis šešėlis po veikėjais ---------- */
function makeContactShadowTexture() {
  const sz = 64;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
  grad.addColorStop(0.0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, sz, sz);
  return new THREE.CanvasTexture(c);
}

/* ---------- Vidinio arenos perimetro Ambient Occlusion šešėlių rėmelis ---------- */
function makeFloorAOTexture() {
  const w = 256, h = 384;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);

  const edge = 36;
  // Viršus
  let grd = g.createLinearGradient(0, 0, 0, edge);
  grd.addColorStop(0, 'rgba(0,0,0,0.62)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, edge);
  // Apačia
  grd = g.createLinearGradient(0, h, 0, h - edge);
  grd.addColorStop(0, 'rgba(0,0,0,0.58)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, h - edge, w, edge);
  // Kairė
  grd = g.createLinearGradient(0, 0, edge, 0);
  grd.addColorStop(0, 'rgba(0,0,0,0.62)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, edge, h);
  // Dešinė
  grd = g.createLinearGradient(w, 0, w - edge, 0);
  grd.addColorStop(0, 'rgba(0,0,0,0.62)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(w - edge, 0, edge, h);

  return new THREE.CanvasTexture(c);
}

/* ---------- Šiuolaikinis GLSL Vandens / Lavos / Ledo / Rūgšties Shaderis ---------- */
function createLiquidShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime:      { value: 0 },
      uDeepColor: { value: new THREE.Color(0x062b52) },
      uMidColor:  { value: new THREE.Color(0x0288d1) },
      uFoamColor: { value: new THREE.Color(0xb3e5fc) },
      uMode:      { value: 0.0 }, // 0=vanduo, 1=lava, 2=ledas, 3=nuodai/magija
      uQuality:   { value: 1.0 }, // 1.0=Voronoi Ultra, 0.0=fast Smooth
    },
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vWorldPos;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform vec3 uDeepColor;',
      'uniform vec3 uMidColor;',
      'uniform vec3 uFoamColor;',
      'uniform float uMode;',
      'uniform float uQuality;',
      'varying vec2 vUv;',
      'varying vec3 vWorldPos;',
      '',
      'float hash(vec2 p) {',
      '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
      '}',
      'vec2 hash2(vec2 p) {',
      '  return vec2(hash(p), hash(p + vec2(37.2, 17.5)));',
      '}',
      'vec2 voronoi(vec2 x, float t) {',
      '  vec2 n = floor(x);',
      '  vec2 f = fract(x);',
      '  float md1 = 8.0;',
      '  float md2 = 8.0;',
      '  for (int j = -1; j <= 1; j++) {',
      '    for (int i = -1; i <= 1; i++) {',
      '      vec2 g = vec2(float(i), float(j));',
      '      vec2 o = hash2(n + g);',
      '      o = 0.5 + 0.42 * sin(t + 6.2831 * o);',
      '      vec2 r = g + o - f;',
      '      float d = length(r);',
      '      if (d < md1) { md2 = md1; md1 = d; }',
      '      else if (d < md2) { md2 = d; }',
      '    }',
      '  }',
      '  return vec2(md1, md2 - md1);',
      '}',
      'void main() {',
      '  vec2 wp = vWorldPos.xz * 0.92;',
      '  vec2 edgeDist = min(vUv, 1.0 - vUv);',
      '  float dEdge = min(edgeDist.x, edgeDist.y);',
      '  float aoRim = smoothstep(0.0, 0.06, dEdge);',
      '  vec3 col;',
      '  float alpha = 0.92;',
      '',
      '  if (uQuality < 0.5) {',
      '    // Greitas Smooth režimas be 3x3 Voronoi ciklo (60 FPS Android)',
      '    if (uMode > 0.5 && uMode < 1.5) {',
      '      float w = 0.5 + 0.5 * sin(wp.x * 2.4 + uTime * 0.7) * cos(wp.y * 2.1 - uTime * 0.5);',
      '      float crack = smoothstep(0.76, 0.96, w);',
      '      col = mix(uDeepColor * 0.55, uMidColor * 0.50, w);',
      '      col = mix(col, uFoamColor, crack * 0.72);',
      '      col = mix(uDeepColor * 0.4, col, 0.62 + 0.38 * aoRim);',
      '      alpha = 0.96;',
      '    } else if (uMode > 1.5) {',
      '      float sheen = 0.5 + 0.5 * sin((wp.x + wp.y) * 1.9);',
      '      float line = smoothstep(0.88, 0.98, abs(sin(wp.x * 2.2 - wp.y * 1.6)));',
      '      col = mix(uDeepColor, uMidColor, 0.35 + 0.45 * sheen);',
      '      col += uFoamColor * (line * 0.24 + sheen * 0.10);',
      '      col = mix(uDeepColor * 0.72, col, 0.64 + 0.36 * aoRim);',
      '      alpha = 0.95;',
      '    } else {',
      '      float s1 = 0.5 + 0.5 * sin(wp.x * 2.1 + uTime * 1.15 + sin(wp.y * 1.8 - uTime * 0.85));',
      '      float s2 = 0.5 + 0.5 * cos(wp.y * 2.4 - uTime * 0.95 + wp.x * 1.2);',
      '      float web = smoothstep(0.74, 0.95, s1 * s2) * 0.32;',
      '      col = mix(uDeepColor, uMidColor, 0.28 + 0.52 * s1);',
      '      col = mix(col, uFoamColor, web);',
      '      float shore = smoothstep(0.055, 0.022, dEdge) * smoothstep(0.0, 0.015, dEdge) * 0.26;',
      '      col += uFoamColor * shore;',
      '      col = mix(uDeepColor * 0.52, col, 0.58 + 0.42 * aoRim);',
      '      alpha = 0.90;',
      '    }',
      '  } else if (uMode > 0.5 && uMode < 1.5) {',
      '    // LAVA: tamsios bazalto plokštės su ryškiais išlydytais įtrūkimais',
      '    vec2 v = voronoi(wp * 0.95 + vec2(uTime * 0.06, -uTime * 0.08), uTime * 0.35);',
      '    float crack = smoothstep(0.16, 0.015, v.y);',
      '    float plate = smoothstep(0.1, 0.85, v.x);',
      '    col = mix(uDeepColor * 0.55, uMidColor * 0.45, plate);',
      '    col = mix(col, uFoamColor, crack * (0.78 + 0.16 * sin(uTime * 2.4 + v.x * 5.0)));',
      '    col = mix(uDeepColor * 0.4, col, 0.6 + 0.4 * aoRim);',
      '    alpha = 0.96;',
      '  } else if (uMode > 1.5) {',
      '    // ICE: švarūs kristaliniai lūžiai ir įšalo blyksnis',
      '    vec2 v = voronoi(wp * 1.15, 0.0);',
      '    float line = smoothstep(0.065, 0.008, v.y);',
      '    float sheen = smoothstep(0.3, 0.95, sin((wp.x + wp.y) * 1.4 + v.x * 2.0) * 0.5 + 0.5) * 0.14;',
      '    col = mix(uDeepColor, uMidColor, smoothstep(0.15, 0.9, v.x));',
      '    col += uFoamColor * (line * 0.34 + sheen);',
      '    col = mix(uDeepColor * 0.72, col, 0.62 + 0.38 * aoRim);',
      '    alpha = 0.95;',
      '  } else {',
      '    // WATER / SWAMP / VOID / STORM: švarus Voronoi kaustikų tinklas be dėmių!',
      '    vec2 flow = vec2(uTime * 0.16, -uTime * 0.22);',
      '    vec2 v = voronoi(wp * 1.15 + flow, uTime * 0.9);',
      '    float web = smoothstep(0.14, 0.015, v.y) * 0.28;',
      '    float swell = 0.5 + 0.5 * sin(wp.x * 1.6 + wp.y * 1.1 + uTime * 1.2);',
      '    col = mix(uDeepColor, uMidColor, 0.28 + 0.52 * swell);',
      '    col = mix(col, uFoamColor, web);',
      '    float shore = smoothstep(0.055, 0.022, dEdge) * smoothstep(0.0, 0.015, dEdge) * 0.28;',
      '    col += uFoamColor * shore;',
      '    col = mix(uDeepColor * 0.52, col, 0.58 + 0.42 * aoRim);',
      '    alpha = 0.90;',
      '  }',
      '',
      '  gl_FragColor = vec4(clamp(col, 0.0, 0.94), alpha);',
      '}'
    ].join('\n'),
  });
}

/* ---------- Centrinė arenos runų mozaika ir kelias link portalo ---------- */
function makeArenaMosaicTexture() {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  g.clearRect(0, 0, sz, sz);
  const cx = sz / 2, cy = sz / 2;

  // Šventinis kilimas / takas link viršutinio portalo
  const pathGrad = g.createLinearGradient(cx, 0, cx, cy);
  pathGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
  pathGrad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  pathGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
  g.fillStyle = pathGrad;
  g.fillRect(cx - 40, 12, 80, cy - 12);

  g.strokeStyle = 'rgba(255,255,255,0.48)';
  g.lineWidth = 3;
  g.strokeRect(cx - 38, 12, 76, cy - 68);

  // Centrinis senovinis runų ratas
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, 126, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 108, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.stroke();

  // 8 kryptiniai spinduliai ir rombai
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 62, y1 = cy + Math.sin(a) * 62;
    const x2 = cx + Math.cos(a) * 108, y2 = cy + Math.sin(a) * 108;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();

    const rx = cx + Math.cos(a + Math.PI / 8) * 117;
    const ry = cy + Math.sin(a + Math.PI / 8) * 117;
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.beginPath(); g.arc(rx, ry, 4.5, 0, Math.PI * 2); g.fill();
  }

  // Vidinė 4-kampė žvaigždė
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 54 : 22;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/* ---------- Švelniai gęstantis šviesos šleifas strėlėms ---------- */
function makeTrailGradientTexture() {
  const w = 64, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // y=0 (v=1, strėlės galiukas) ryškiausia, y=h (v=0, uodega) ištirpsta iki 0
  const vGrad = g.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  vGrad.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  vGrad.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  vGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, w, h);

  // Horizontalus minkštas šonų išblukimas (siauras šviesos spindulys)
  g.globalCompositeOperation = 'destination-in';
  const hGrad = g.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  hGrad.addColorStop(0.32, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  hGrad.addColorStop(0.68, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = hGrad;
  g.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/* ---------- Sprogimo / meteorito nudegimo žymė ant grindų (Decal) ---------- */
function makeScorchDecalTexture() {
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const cx = sz / 2, cy = sz / 2;
  const grad = g.createRadialGradient(cx, cy, 4, cx, cy, sz / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.88)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.52)');
  grad.addColorStop(0.74, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, sz, sz);

  // Spinduliniai įtrūkimai
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
    g.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}
