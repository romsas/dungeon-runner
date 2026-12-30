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
    keyColor: 0xffe6c0, keyInt: 1.14, hemiSky: 0x8eaaff, hemiGround: 0x1a1410, hemiInt: 0.52,
    fogDensity: 0.015, abyssGlow: 0x162238, subtitle: 'LORD OF RUINS',
    enemies: ['skeleton', 'spider', 'imp', 'bone_shielder'],
    signatureEnemies: ['skeleton', 'spider', 'imp', 'bone_shielder'],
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
    keyColor: 0xffb380, keyInt: 1.24, hemiSky: 0xff8a65, hemiGround: 0x2a0804, hemiInt: 0.56,
    fogDensity: 0.017, abyssGlow: 0x6b1404, subtitle: 'HEART OF MAGMA',
    enemies: ['fire_elemental', 'lava_brute', 'ember_mage', 'magma_bomber', 'mortar_golem', 'shadow_dasher', 'spider'],
    signatureEnemies: ['fire_elemental', 'lava_brute', 'ember_mage', 'magma_bomber', 'mortar_golem'],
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
    keyColor: 0xdcf5ff, keyInt: 1.20, hemiSky: 0xaee6ff, hemiGround: 0x0b2236, hemiInt: 0.62,
    fogDensity: 0.014, abyssGlow: 0x0a3b5c, subtitle: 'FROZEN COLOSSUS',
    enemies: ['ice_golem', 'frost_wisp', 'cryo_archer', 'blizzard_orb', 'frost_witch', 'void_assassin', 'spider'],
    signatureEnemies: ['ice_golem', 'frost_wisp', 'cryo_archer', 'blizzard_orb', 'frost_witch'],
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
    keyColor: 0xe6f7c8, keyInt: 1.15, hemiSky: 0x9ccc65, hemiGround: 0x142416, hemiInt: 0.58,
    fogDensity: 0.016, abyssGlow: 0x14381a, subtitle: 'BRIAR SOVEREIGN',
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
    keyColor: 0xd9c2ff, keyInt: 1.10, hemiSky: 0x9575cd, hemiGround: 0x140824, hemiInt: 0.56,
    fogDensity: 0.018, abyssGlow: 0x2b1254, subtitle: 'HERALD OF ABYSS',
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
    keyColor: 0xfff0c2, keyInt: 1.28, hemiSky: 0xffd580, hemiGround: 0x332210, hemiInt: 0.58,
    fogDensity: 0.015, abyssGlow: 0x452d12, subtitle: 'EMPEROR OF DUNES',
    enemies: ['ember_mage', 'cryo_archer', 'shadow_dasher', 'magma_bomber', 'sand_crab', 'mortar_golem', 'skeleton', 'spider'],
    signatureEnemies: ['sand_crab', 'mortar_golem', 'ember_mage', 'magma_bomber'],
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
    keyColor: 0xd0ff9e, keyInt: 1.12, hemiSky: 0x76ff03, hemiGround: 0x0b1c0c, hemiInt: 0.55,
    fogDensity: 0.018, abyssGlow: 0x1c450d, subtitle: 'VENOM MATRIARCH',
    enemies: ['spore_spitter', 'vine_lancer', 'thorn_stalker', 'plague_bat', 'magma_bomber', 'shadow_dasher', 'spider'],
    signatureEnemies: ['spore_spitter', 'vine_lancer', 'thorn_stalker', 'plague_bat'],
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
    keyColor: 0xc2f0ff, keyInt: 1.22, hemiSky: 0x64b5f6, hemiGround: 0x0a1526, hemiInt: 0.60,
    fogDensity: 0.016, abyssGlow: 0x0e335c, subtitle: 'TEMPEST KEEPER',
    enemies: ['blizzard_orb', 'cryo_archer', 'laser_sentinel', 'void_assassin', 'frost_wisp', 'ice_golem'],
    signatureEnemies: ['blizzard_orb', 'cryo_archer', 'laser_sentinel', 'frost_wisp', 'ice_golem'],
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
    keyColor: 0xffc2c2, keyInt: 1.16, hemiSky: 0xef5350, hemiGround: 0x24060a, hemiInt: 0.54,
    fogDensity: 0.018, abyssGlow: 0x4d0a14, subtitle: 'CRIMSON IMMORTAL',
    enemies: ['shadow_dasher', 'void_assassin', 'bone_shielder', 'plague_bat', 'lava_brute', 'ember_mage', 'magma_bomber', 'skeleton'],
    signatureEnemies: ['shadow_dasher', 'void_assassin', 'bone_shielder', 'plague_bat'],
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
    keyColor: 0xfff3c4, keyInt: 1.24, hemiSky: 0xb388ff, hemiGround: 0x160f30, hemiInt: 0.62,
    fogDensity: 0.015, abyssGlow: 0x2c1b5e, subtitle: 'STARBORN RULER',
    enemies: ['void_eye', 'void_weaver', 'void_assassin', 'laser_sentinel', 'frost_witch', 'shadow_dasher', 'blizzard_orb', 'magma_bomber'],
    signatureEnemies: ['void_eye', 'void_weaver', 'laser_sentinel', 'frost_witch', 'blizzard_orb'],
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
      if (biome.fogDensity) G.scene.fog.density = biome.fogDensity;
    }
  }
  if (G.dirLight) {
    G.dirLight.color.setHex(biome.keyColor || 0xffe6c0);
    G.dirLight.intensity = biome.keyInt || 1.14;
  }
  if (G.hemiLight) {
    G.hemiLight.color.setHex(biome.hemiSky || 0x8eaaff);
    G.hemiLight.groundColor.setHex(biome.hemiGround || 0x181210);
    G.hemiLight.intensity = biome.hemiInt || 0.52;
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
    const foam = mid.clone().lerp(new THREE.Color(0xffffff), 0.38);
    if (biome.id === 'fire') {
      deep.setHex(0x3b0802);
      mid.setHex(0xd84315);
      foam.setHex(0xffb74d);
      u.uMode.value = 1.0; // lava basalt crust
    } else if (biome.id === 'ice') {
      deep.setHex(0x0a324d);
      mid.setHex(0x29b6f6);
      foam.setHex(0xb3e5fc);
      u.uMode.value = 2.0; // crystalline ice
    } else if (biome.id === 'storm') {
      deep.setHex(0x0a324d);
      mid.setHex(0x29b6f6);
      foam.setHex(0xb3e5fc);
      u.uMode.value = 0.0; // storm water caustics
    } else if (biome.id === 'swamp') {
      deep.setHex(0x0a2608);
      mid.setHex(0x2e7d1e);
      foam.setHex(0x9ccc65);
      u.uMode.value = 0.0; // swamp liquid caustics
    } else {
      u.uMode.value = 0.0; // water / void / astral / crypt / garden / desert caustics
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
      if (torch.floorPool && torch.floorPool.material) torch.floorPool.material.color.copy(tc);
    }
  }
  if (G.rimLight && biome.accent) {
    G.rimLight.color.set(biome.accent).lerp(new THREE.Color(0x5c85ff), 0.45);
  }
  if (typeof rebuildArenaDecorations === 'function' && typeof ASSETS !== 'undefined' && ASSETS.ready) {
    rebuildArenaDecorations();
  }
  if (typeof rebuildAbyssBackdrop === 'function') {
    rebuildAbyssBackdrop(biome);
  }
  if (G.floorMosaicMesh && G.floorMosaicMesh.material && biome.accent) {
    G.floorMosaicMesh.material.color.set(biome.accent);
  }
  if (G.mode === 'MENU' && typeof syncMenuBossPreview === 'function') {
    syncMenuBossPreview(biome);
  }

  if (G.floorMesh && G.floorMesh.material) {
    var mat = G.floorMesh.material;
    if (typeof getBiomeFloorTextures === 'function') {
      var pack = getBiomeFloorTextures(biome);
      var maxAniso = (G.renderer && G.renderer.capabilities) ? Math.min(4, G.renderer.capabilities.getMaxAnisotropy()) : 1;
      if (pack.map) pack.map.anisotropy = maxAniso;
      mat.map = pack.map;
      mat.bumpMap = pack.normalMap ? null : pack.bumpMap;
      mat.bumpScale = 0.028;
      mat.normalMap = pack.normalMap || null;
      if (mat.normalScale) mat.normalScale.set(0.65, 0.65);
      mat.roughnessMap = pack.roughnessMap || null;
      mat.emissiveMap = pack.emissiveMap || null;
      mat.emissive = new THREE.Color(pack.emissiveMap ? 0xffffff : 0x000000);
      mat.emissiveIntensity = pack.emissiveIntensity || 0;
      mat.userData.baseEmissive = pack.emissiveIntensity || 0;
      mat.roughness = pack.roughness;
      mat.metalness = Math.min(0.18, pack.metalness);
      var glossy = (biome.id === 'ice' || biome.id === 'astral' || biome.id === 'storm' || biome.id === 'crypt');
      mat.envMapIntensity = glossy ? 0.26 : 0.08;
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
