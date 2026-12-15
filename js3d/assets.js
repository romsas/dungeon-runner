'use strict';
/* ============================================================
   js3d/assets.js — Blender & KayKit CC0 .glb modelių įkėlimas
                    su THREE.SkeletonUtils + AnimationMixer palaikymu
   ============================================================ */

const ASSETS = {
  models: {},
  clips: {},
  loaded: false,
};

// KayKit CC0 modeliai (su tikromis skeletinėmis animacijomis!)
const KAYKIT_FILES = [
  'hero_rogue',
  'skel_warrior',
  'skel_mage',
  'skel_rogue',
  'skel_minion',
  'pillar',
  'wall_seg',
  'portal_arch',
  'torch',
];

// Priskyrimas: kurie žaidimo veikėjai naudoja KayKit animuotus modelius + elementines spalvas
const KAYKIT_CHAR_MAP = {
  player_archer:  { model: 'hero_rogue',   scale: 0.62, tint: null,     emissive: null },
  skeleton:       { model: 'skel_minion',  scale: 0.56, tint: null,     emissive: null },
  ember_mage:     { model: 'skel_mage',    scale: 0.58, tint: 0xff8a65, emissive: 0xff5722 },
  cryo_archer:    { model: 'skel_rogue',   scale: 0.58, tint: 0x80deea, emissive: 0x00b0ff },
  shadow_dasher:  { model: 'skel_rogue',   scale: 0.62, tint: 0x7e57c2, emissive: 0xd500f9 },
  void_assassin:  { model: 'skel_rogue',   scale: 0.60, tint: 0x9575cd, emissive: 0x7c4dff },
  void_weaver:    { model: 'skel_mage',    scale: 0.60, tint: 0xb388ff, emissive: 0xaa00ff },
  bone_king:      { model: 'skel_warrior', scale: 1.05, tint: 0xfff8e1, emissive: 0xffd54f },
  sand_pharaoh:   { model: 'skel_mage',    scale: 1.06, tint: 0xffe082, emissive: 0xffb300 },
  blood_lord:     { model: 'skel_warrior', scale: 1.08, tint: 0xef5350, emissive: 0xd50000 },
  astral_emperor: { model: 'skel_mage',    scale: 1.12, tint: 0xe1bee7, emissive: 0xffd54f },
};

const ASSET_NAMES = [
  'wall_pillar',
  'spider',
  'imp',
  'fire_elemental',
  'lava_brute',
  'ice_golem',
  'frost_wisp',
  'spore_spitter',
  'thorn_stalker',
  'void_eye',
  'magma_bomber',
  'blizzard_orb',
  'vine_lancer',
  'magma_golem',
  'ice_titan',
  'thorn_queen',
  'void_overlord',
  'plague_hydra',
  'storm_warden',
];

function loadAllAssets() {
  if (typeof THREE.GLTFLoader !== 'function') return;
  const loader = new THREE.GLTFLoader();

  // 1. Pirmiausia kraunam KayKit CC0 modelius (herojus, skeletai, požemio detalės)
  for (const kName of KAYKIT_FILES) {
    loader.load(
      `assets/kaykit/${kName}.glb`,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        ASSETS.models['kk_' + kName] = root;
        ASSETS.clips['kk_' + kName] = gltf.animations || [];
        if (kName === 'portal_arch' && typeof upgradePortalArchWithKayKit === 'function') {
          upgradePortalArchWithKayKit();
        }
        if (kName === 'torch' && typeof upgradeTorchesWithKayKit === 'function') {
          upgradeTorchesWithKayKit();
        }
      },
      undefined,
      () => {}
    );
  }

  // 2. Kraunam likusius būtybių .glb modelius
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
      () => {}
    );
  }
  ASSETS.loaded = true;
}

function cloneDungeonProp(propName) {
  const src = ASSETS.models['kk_' + propName];
  if (!src) return null;
  return src.clone(true);
}

function cloneAnimatedCharacter(entityKey) {
  const cfg = KAYKIT_CHAR_MAP[entityKey];
  if (!cfg) return null;
  const key = 'kk_' + cfg.model;
  const src = ASSETS.models[key];
  if (!src) return null;

  const clone = (typeof THREE.SkeletonUtils !== 'undefined' && THREE.SkeletonUtils.clone)
    ? THREE.SkeletonUtils.clone(src)
    : src.clone(true);

  clone.scale.setScalar(cfg.scale);

  if (cfg.tint || cfg.emissive) {
    clone.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        if (cfg.tint && o.material.color) {
          o.material.color.lerp(new THREE.Color(cfg.tint), 0.45);
        }
        if (cfg.emissive && o.material.emissive) {
          o.material.emissive.setHex(cfg.emissive);
          o.material.emissiveIntensity = 0.28;
        }
      }
    });
  }

  const clips = ASSETS.clips[key] || [];
  let mixer = null;
  const actions = {};
  if (clips.length > 0) {
    mixer = new THREE.AnimationMixer(clone);
    const findClip = (names) => {
      for (const n of names) {
        const c = clips.find((cl) => cl.name === n);
        if (c) return c;
      }
      return null;
    };
    const cIdle = findClip(['Idle']);
    const cRun = findClip(['Running_A']);
    const cShoot = findClip(['2H_Ranged_Shoot', '1H_Ranged_Shoot', 'Spellcast_Shoot']);
    const cMelee = findClip(['1H_Melee_Attack_Chop', 'Spellcast_Shoot']);
    if (cIdle) actions.idle = mixer.clipAction(cIdle);
    if (cRun) actions.run = mixer.clipAction(cRun);
    if (cShoot) {
      actions.shoot = mixer.clipAction(cShoot);
      actions.shoot.setLoop(THREE.LoopOnce);
      actions.shoot.clampWhenFinished = false;
    }
    if (cMelee) {
      actions.attack = mixer.clipAction(cMelee);
      actions.attack.setLoop(THREE.LoopOnce);
    }
    if (actions.idle) actions.idle.play();
  }

  return { root: clone, mixer, actions, curAnim: 'idle' };
}

function playCharAnim(animObj, name) {
  if (!animObj || !animObj.actions || !animObj.actions[name]) return;
  if (animObj.curAnim === name && name !== 'shoot' && name !== 'attack') return;
  const prev = animObj.actions[animObj.curAnim];
  const next = animObj.actions[name];
  if (name === 'shoot' || name === 'attack') {
    next.reset();
    next.setEffectiveTimeScale(1.8);
    next.play();
    animObj.curAnim = name;
    return;
  }
  if (prev && prev !== next) prev.fadeOut(0.14);
  next.reset().fadeIn(0.14).play();
  animObj.curAnim = name;
}

function cloneAssetModel(name) {
  const src = ASSETS.models[name];
  if (!src) return null;
  return src.clone(true);
}
