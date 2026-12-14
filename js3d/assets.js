'use strict';
/* ============================================================
   js3d/assets.js — Blender .glb modelių įkėlimas per Three.js GLTFLoader
                    (su automatiniu fallback į procedūrinius 3D modelius)
   ============================================================ */

const ASSETS = {
  models: {},
  loaded: false,
};

const ASSET_NAMES = [
  'player_archer',
  'wall_pillar',
  'skeleton',
  'spider',
  'imp',
  'fire_elemental',
  'lava_brute',
  'ice_golem',
  'frost_wisp',
  'spore_spitter',
  'thorn_stalker',
  'void_eye',
  'ember_mage',
  'magma_bomber',
  'cryo_archer',
  'blizzard_orb',
  'vine_lancer',
  'void_weaver',
  'shadow_dasher',
  'void_assassin',
  'bone_king',
  'magma_golem',
  'ice_titan',
  'thorn_queen',
  'void_overlord',
  'sand_pharaoh',
  'plague_hydra',
  'storm_warden',
  'blood_lord',
  'astral_emperor',
];

function loadAllAssets() {
  if (typeof THREE.GLTFLoader !== 'function') return;
  const loader = new THREE.GLTFLoader();
  for (const name of ASSET_NAMES) {
    loader.load(
      `assets/${name}.glb`,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        ASSETS.models[name] = root;
      },
      undefined,
      () => {
        // Failo nėra arba nepavyko užkrauti — tyliai naudojam procedūrinį 3D modelį
      }
    );
  }
  ASSETS.loaded = true;
}

function cloneAssetModel(name) {
  const src = ASSETS.models[name];
  if (!src) return null;
  return src.clone(true);
}
