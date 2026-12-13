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
    enemies: ['fire_elemental', 'lava_brute', 'ember_mage', 'magma_bomber', 'shadow_dasher', 'spider'],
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
    enemies: ['ice_golem', 'frost_wisp', 'cryo_archer', 'blizzard_orb', 'void_assassin', 'spider'],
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
    enemies: ['spore_spitter', 'thorn_stalker', 'vine_lancer', 'shadow_dasher', 'ember_mage', 'spider'],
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
    enemies: ['void_eye', 'void_weaver', 'void_assassin', 'shadow_dasher', 'magma_bomber', 'blizzard_orb', 'lava_brute'],
    boss: 'void_overlord'
  }
];

// Returns the active biome object for the current run.
function getCurrentBiome() {
  return BIOMES[G.biomeIdx] || BIOMES[0];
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
