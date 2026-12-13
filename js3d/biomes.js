// ============================================================
// js3d/biomes.js — Dungeon Runner 3D
// Biome definitions + theme application. No ES modules.
// Depends on globals: G, SHARED, hx, rnd, rndi, clamp (state.js)
// ============================================================

const BIOMES = [
  {
    id: 'ruins',
    name: 'Ruins',
    icon: '🏰',
    rooms: 10,
    bg: 0x0e1226,
    fog: 0x0e1226,
    wallColor: 0x39435c,
    waterColor: 0x1e88e5,
    floorShades: ['#252836', '#2b2e3d', '#1f2230', '#2e3140'],
    accent: '#c9a86a',
    enemies: ['skeleton', 'spider', 'imp'],
    boss: 'bone_king'
  },
  {
    id: 'fire',
    name: 'Fire Depths',
    icon: '🌋',
    rooms: 12,
    bg: 0x1a0b09,
    fog: 0x1a0b09,
    wallColor: 0x5d2a22,
    waterColor: 0xff5722,
    floorShades: ['#3a2320', '#331e1b', '#2a1815', '#422723'],
    accent: '#ff7043',
    enemies: ['imp', 'fire_elemental', 'lava_brute'],
    boss: 'magma_golem'
  },
  {
    id: 'ice',
    name: 'Ice Caverns',
    icon: '🧊',
    rooms: 12,
    bg: 0x0a1622,
    fog: 0x0a1622,
    wallColor: 0x3a5a70,
    waterColor: 0x4fc3f7,
    floorShades: ['#26343f', '#202d37', '#1a252e', '#2c3c48'],
    accent: '#81d4fa',
    enemies: ['ice_golem', 'frost_wisp', 'spider'],
    boss: 'ice_titan'
  },
  {
    id: 'garden',
    name: 'Mad Garden',
    icon: '🌿',
    rooms: 14,
    bg: 0x0b170d,
    fog: 0x0b170d,
    wallColor: 0x2e4a32,
    waterColor: 0x43a047,
    floorShades: ['#243326', '#1e2c20', '#18241a', '#2a3b2c'],
    accent: '#9ccc65',
    enemies: ['spore_spitter', 'thorn_stalker', 'spider'],
    boss: 'thorn_queen'
  },
  {
    id: 'void',
    name: 'The Void',
    icon: '🌑',
    rooms: 15,
    bg: 0x100a1c,
    fog: 0x100a1c,
    wallColor: 0x453263,
    waterColor: 0x7c4dff,
    floorShades: ['#2a2338', '#241e31', '#1d1829', '#322944'],
    accent: '#b39ddb',
    enemies: ['void_eye', 'lava_brute', 'frost_wisp', 'skeleton'],
    boss: 'void_overlord'
  }
];

// Returns the active biome object for the current run.
function getCurrentBiome() {
  return BIOMES[G.biomeIdx] || BIOMES[0];
}

// Builds a tileable stone-floor CanvasTexture from an array of shade colors.
// (Guarded so an existing makeFloorTexture elsewhere is never clobbered.)
if (typeof makeFloorTexture !== 'function') {
  var makeFloorTexture = function (shades) {
    var size = 256;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');

    var tiles = 4;
    var ts = size / tiles;
    var list = (shades && shades.length) ? shades : ['#2b2e3d'];

    for (var ty = 0; ty < tiles; ty++) {
      for (var tx = 0; tx < tiles; tx++) {
        ctx.fillStyle = list[rndi(0, list.length - 1)];
        ctx.fillRect(tx * ts, ty * ts, ts, ts);

        // subtle per-tile speckle noise for texture
        for (var i = 0; i < 26; i++) {
          var a = rnd() * 0.08;
          ctx.fillStyle = (rnd() > 0.5)
            ? 'rgba(255,255,255,' + a.toFixed(3) + ')'
            : 'rgba(0,0,0,' + (a * 1.4).toFixed(3) + ')';
          ctx.fillRect(
            tx * ts + rnd() * ts,
            ty * ts + rnd() * ts,
            1 + rnd() * 3,
            1 + rnd() * 3
          );
        }
      }
    }

    // grout lines between tiles
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    for (var g = 0; g <= tiles; g++) {
      ctx.beginPath();
      ctx.moveTo(g * ts, 0);
      ctx.lineTo(g * ts, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g * ts);
      ctx.lineTo(size, g * ts);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  };
}

// Applies a biome's colors to the scene, shared materials, and floor texture.
function applyBiomeTheme(biome) {
  biome = biome || getCurrentBiome();
  if (!biome) return;

  if (G.scene) {
    G.scene.background = new THREE.Color(biome.bg);
    if (G.scene.fog) {
      G.scene.fog.color.setHex(biome.fog);
    }
  }

  if (SHARED && SHARED.wallMat && SHARED.wallMat.color) {
    SHARED.wallMat.color.setHex(biome.wallColor);
  }
  if (SHARED && SHARED.waterMat && SHARED.waterMat.color) {
    SHARED.waterMat.color.setHex(biome.waterColor);
  }

  if (G.floorMesh && G.floorMesh.material) {
    var mat = G.floorMesh.material;
    // dispose previous map texture cleanly before replacing
    if (mat.map && typeof mat.map.dispose === 'function') {
      mat.map.dispose();
      mat.map = null;
    }
    mat.map = makeFloorTexture(biome.floorShades);
    mat.needsUpdate = true;
  }
}
