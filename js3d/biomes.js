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
    waterColor: 0x0288d1,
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
    signatureEnemies: ['fire_elemental', 'lava_brute', 'ember_mage', 'magma_bomber'],
    guestEnemies: ['shadow_dasher', 'spider'],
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
    waterColor: 0x00e5ff,
    floorShades: ['#26343f', '#202d37', '#1a252e', '#2c3c48'],
    accent: '#81d4fa',
    enemies: ['ice_golem', 'frost_wisp', 'cryo_archer', 'blizzard_orb', 'void_assassin', 'spider'],
    signatureEnemies: ['ice_golem', 'frost_wisp', 'cryo_archer', 'blizzard_orb'],
    guestEnemies: ['void_assassin', 'spider'],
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
    signatureEnemies: ['spore_spitter', 'thorn_stalker', 'vine_lancer'],
    guestEnemies: ['shadow_dasher', 'ember_mage', 'spider'],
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
    signatureEnemies: ['void_eye', 'void_weaver', 'void_assassin'],
    guestEnemies: ['shadow_dasher', 'magma_bomber', 'blizzard_orb', 'lava_brute'],
    boss: 'void_overlord'
  },
  {
    id: 'desert',
    name: 'Cursed Desert',
    icon: '🏜️',
    rooms: 14,
    bg: 0x1f170d,
    fog: 0x1f170d,
    wallColor: 0x8d6e43,
    waterColor: 0xd4a259,
    floorShades: ['#4a3b26', '#423421', '#382b1b', '#52422b'],
    accent: '#ffd54f',
    enemies: ['ember_mage', 'cryo_archer', 'shadow_dasher', 'magma_bomber', 'skeleton', 'spider'],
    signatureEnemies: ['ember_mage', 'shadow_dasher', 'magma_bomber'],
    guestEnemies: ['cryo_archer', 'skeleton', 'spider'],
    boss: 'sand_pharaoh'
  },
  {
    id: 'swamp',
    name: 'Toxic Swamp',
    icon: '☠️',
    rooms: 15,
    bg: 0x0d1a10,
    fog: 0x0d1a10,
    wallColor: 0x334d30,
    waterColor: 0x76ff03,
    floorShades: ['#1f2e1e', '#1a2719', '#142014', '#253624'],
    accent: '#b2ff59',
    enemies: ['spore_spitter', 'vine_lancer', 'thorn_stalker', 'magma_bomber', 'shadow_dasher', 'spider'],
    signatureEnemies: ['spore_spitter', 'vine_lancer', 'thorn_stalker'],
    guestEnemies: ['magma_bomber', 'shadow_dasher', 'spider'],
    boss: 'plague_hydra'
  },
  {
    id: 'storm',
    name: 'Storm Citadel',
    icon: '⚡',
    rooms: 16,
    bg: 0x0b1320,
    fog: 0x0b1320,
    wallColor: 0x37475a,
    waterColor: 0x00e5ff,
    floorShades: ['#1d2836', '#18222e', '#131c26', '#233040'],
    accent: '#40c4ff',
    enemies: ['blizzard_orb', 'cryo_archer', 'void_assassin', 'frost_wisp', 'ice_golem'],
    signatureEnemies: ['blizzard_orb', 'cryo_archer', 'frost_wisp', 'ice_golem'],
    guestEnemies: ['void_assassin', 'void_weaver'],
    boss: 'storm_warden'
  },
  {
    id: 'crypt',
    name: 'Blood Crypt',
    icon: '🩸',
    rooms: 18,
    bg: 0x1a080c,
    fog: 0x1a080c,
    wallColor: 0x4a1c24,
    waterColor: 0xb71c1c,
    floorShades: ['#2b1418', '#241014', '#1d0c10', '#33181d'],
    accent: '#ff5252',
    enemies: ['shadow_dasher', 'void_assassin', 'lava_brute', 'ember_mage', 'magma_bomber', 'skeleton'],
    signatureEnemies: ['shadow_dasher', 'void_assassin', 'lava_brute'],
    guestEnemies: ['ember_mage', 'magma_bomber', 'skeleton'],
    boss: 'blood_lord'
  },
  {
    id: 'astral',
    name: 'Astral Throne',
    icon: '✨',
    rooms: 20,
    bg: 0x09081a,
    fog: 0x09081a,
    wallColor: 0x3f356b,
    waterColor: 0xe040fb,
    floorShades: ['#1c1836', '#17142e', '#120f24', '#231e42'],
    accent: '#ffe082',
    enemies: ['void_eye', 'void_weaver', 'void_assassin', 'shadow_dasher', 'blizzard_orb', 'magma_bomber'],
    signatureEnemies: ['void_eye', 'void_weaver', 'void_assassin', 'blizzard_orb'],
    guestEnemies: ['shadow_dasher', 'magma_bomber'],
    boss: 'astral_emperor'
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
  if (SHARED && SHARED.wallTrimMat && SHARED.wallTrimMat.color) {
    SHARED.wallTrimMat.color.setHex(biome.wallColor).offsetHSL(0, 0.04, 0.10);
  }
  if (SHARED && SHARED.waterMat && SHARED.waterMat.color) {
    SHARED.waterMat.color.setHex(biome.waterColor);
    if (SHARED.waterMat.emissive) {
      SHARED.waterMat.emissive.setHex(biome.waterColor);
      SHARED.waterMat.emissiveIntensity = 0.50;
    }
  }
  if (SHARED && SHARED.liquidShaderMat && SHARED.liquidShaderMat.uniforms) {
    const u = SHARED.liquidShaderMat.uniforms;
    const mid = new THREE.Color(biome.waterColor);
    const deep = mid.clone().multiplyScalar(0.28);
    const foam = mid.clone().lerp(new THREE.Color(0xffffff), biome.id === 'fire' ? 0.65 : 0.72);
    if (biome.id === 'fire') {
      deep.setHex(0x4a0e04);
      foam.setHex(0xffe066);
      u.uMode.value = 1.0; // lava
    } else if (biome.id === 'ice' || biome.id === 'storm') {
      deep.setHex(0x0a3854);
      foam.setHex(0xe0f7fa);
      u.uMode.value = biome.id === 'ice' ? 2.0 : 0.0;
    } else if (biome.id === 'swamp' || biome.id === 'void' || biome.id === 'astral' || biome.id === 'crypt') {
      u.uMode.value = 1.0; // švelniai švytintis HDR skystis
    } else {
      u.uMode.value = 0.0;
    }
    u.uDeepColor.value.copy(deep);
    u.uMidColor.value.copy(mid);
    u.uFoamColor.value.copy(foam);
  }
  if (G.abyssMat && G.abyssMat.color) {
    G.abyssMat.color.setHex(biome.wallColor).multiplyScalar(0.52);
  }
  if (G.torches && biome.accent) {
    const tc = new THREE.Color(biome.accent);
    for (const torch of G.torches) {
      if (torch.light) torch.light.color.copy(tc);
      if (torch.flame && torch.flame.material) torch.flame.material.color.copy(tc);
      if (torch.glow && torch.glow.material) torch.glow.material.color.copy(tc);
    }
  }
  if (G.rimLight && biome.accent) {
    G.rimLight.color.set(biome.accent).lerp(new THREE.Color(0x5c85ff), 0.45);
  }
  if (typeof rebuildArenaDecorations === 'function' && typeof ASSETS !== 'undefined' && ASSETS.ready) {
    rebuildArenaDecorations();
  }

  if (G.floorMesh && G.floorMesh.material) {
    var mat = G.floorMesh.material;
    if (typeof getBiomeFloorTextures === 'function') {
      var pack = getBiomeFloorTextures(biome);
      var maxAniso = (G.renderer && G.renderer.capabilities) ? Math.min(4, G.renderer.capabilities.getMaxAnisotropy()) : 1;
      if (pack.map) pack.map.anisotropy = maxAniso;
      mat.map = pack.map;
      mat.bumpMap = pack.bumpMap;
      mat.bumpScale = 0.028;
      mat.emissiveMap = pack.emissiveMap || null;
      mat.emissive = new THREE.Color(pack.emissiveMap ? 0xffffff : 0x000000);
      mat.emissiveIntensity = pack.emissiveIntensity || 0;
      mat.userData.baseEmissive = pack.emissiveIntensity || 0;
      // Matinis akmuo be veidrodinio atspindžio slankiojimo!
      mat.roughness = Math.max(0.84, pack.roughness);
      mat.metalness = Math.min(0.05, pack.metalness);
      mat.envMapIntensity = 0.0;
    } else {
      if (mat.map && typeof mat.map.dispose === 'function') {
        mat.map.dispose();
        mat.map = null;
      }
      mat.map = makeFloorTexture(biome.floorShades);
    }
    mat.needsUpdate = true;
  }
}
