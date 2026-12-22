'use strict';
/* ============================================================
   js3d/assets.js — 100% CC0 KayKit + Quaternius animuoti .glb modeliai
                    su THREE.SkeletonUtils + AnimationMixer palaikymu
   ============================================================ */

const ASSETS = {
  models: {},
  clips: {},
  loaded: false,
  total: 0,
  done: 0,
  ready: false,
};

const KAYKIT_FILES = [
  'hero_rogue',
  'barbarian',
  'knight',
  'mage',
  'skel_warrior',
  'skel_mage',
  'skel_rogue',
  'skel_minion',
  'pillar',
  'wall_seg',
  'wall_half',
  'wall_corner',
  'wall_arched',
  'foundation',
  'portal_arch',
  'torch',
  'pillar_dec',
  'banner_blue',
  'banner_red',
  'banner_green',
  'banner_yellow',
  'barrels',
  'crates',
  'rubble',
  'chest_gold',
  'torch_wall',
  'candles',
  'arrow',
  'coin_stack',
];

const QUATERNIUS_FILES = [
  'spider',
  'wasp',
  'snake',
  'frog',
  'rat',
  'slime_eye',
  'crab',
];

const KAYKIT_ALL_WEAPONS = [
  'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable',
  '1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug',
  '1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '1H_Sword', '2H_Sword',
  'Spellbook', 'Spellbook_open', '1H_Wand', '2H_Staff',
];

// Visi 18 monstrų + 10 bosų + Herojus priskirti profesionaliems animuotiems CC0 modeliams
// su tiksliais ginklais (be persidengiančių skydų ar kardų rankose)!
const KAYKIT_CHAR_MAP = {
  // Herojus — laiko pasirinktą ginklą (Crossbow / Heavy Bow / Magic Staff / Boomerang)!
  player_archer:      { key: 'kk_hero_rogue',   scale: 0.62, tint: null,     emissive: null,     keepWeapons: ['2H_Crossbow'] },
  player_heavy_bow:   { key: 'kk_hero_rogue',   scale: 0.64, tint: 0xffd54a, emissive: 0xffb300, keepWeapons: ['2H_Crossbow'] },
  player_magic_staff: { key: 'kk_mage',         scale: 0.62, tint: 0x7c4dff, emissive: 0x00e5ff, keepWeapons: ['2H_Staff'] },
  player_boomerang:   { key: 'kk_hero_rogue',   scale: 0.62, tint: 0x4dd0e1, emissive: 0x00bcd4, keepWeapons: ['Throwable', 'Knife'] },
  // 18 monstrų (natūralesnės, žemiškos PBR spalvos — susilieja su grindimis!)
  skeleton:       { key: 'kk_skel_minion',  scale: 0.56, tint: 0xb8b0a0, emissive: null,     emissiveInt: 0 },
  spider:         { key: 'qt_spider',       scale: 0.36, tint: 0x3b332d, emissive: null,     emissiveInt: 0 },
  imp:            { key: 'qt_wasp',         scale: 0.36, tint: 0x7d2822, emissive: 0x5c1810, emissiveInt: 0.06, rotY: -Math.PI / 2 },
  fire_elemental: { key: 'kk_mage',         scale: 0.58, tint: 0xb84a1c, emissive: 0xff5722, emissiveInt: 0.16, keepWeapons: ['1H_Wand'] },
  lava_brute:     { key: 'kk_barbarian',    scale: 0.65, tint: 0x5c2b20, emissive: 0x8f2d14, emissiveInt: 0.06, keepWeapons: ['1H_Axe', 'Barbarian_Round_Shield'] },
  ember_mage:     { key: 'kk_skel_mage',    scale: 0.58, tint: 0x8c3b28, emissive: 0xc84b20, emissiveInt: 0.09 },
  magma_bomber:   { key: 'kk_knight',       scale: 0.58, tint: 0x4a332d, emissive: 0xa63a18, emissiveInt: 0.07, keepWeapons: ['1H_Sword', 'Spike_Shield'] },
  ice_golem:      { key: 'kk_barbarian',    scale: 0.65, tint: 0x5b8299, emissive: 0x2a5c78, emissiveInt: 0.06, keepWeapons: ['1H_Axe', 'Barbarian_Round_Shield'] },
  frost_wisp:     { key: 'qt_wasp',         scale: 0.36, tint: 0x72a8bd, emissive: 0x4fc3f7, emissiveInt: 0.14, rotY: -Math.PI / 2 },
  cryo_archer:    { key: 'kk_skel_rogue',   scale: 0.58, tint: 0x5f859c, emissive: 0x295975, emissiveInt: 0.05 },
  blizzard_orb:   { key: 'qt_slime_eye',    scale: 0.42, tint: 0x6ea9c4, emissive: 0x4fc3f7, emissiveInt: 0.16 },
  spore_spitter:  { key: 'qt_frog',         scale: 0.40, tint: 0x3f5939, emissive: null,     emissiveInt: 0 },
  thorn_stalker:  { key: 'qt_rat',          scale: 0.44, tint: 0x4a3d30, emissive: null,     emissiveInt: 0 },
  vine_lancer:    { key: 'qt_snake',        scale: 0.44, tint: 0x395238, emissive: null,     emissiveInt: 0 },
  void_eye:       { key: 'qt_slime_eye',    scale: 0.44, tint: 0x4a2f6e, emissive: 0x7c4dff, emissiveInt: 0.16 },
  void_weaver:    { key: 'kk_skel_mage',    scale: 0.60, tint: 0x5c4382, emissive: 0x651fff, emissiveInt: 0.11 },
  shadow_dasher:  { key: 'kk_skel_rogue',   scale: 0.62, tint: 0x362b47, emissive: 0x5e35b1, emissiveInt: 0.07 },
  void_assassin:  { key: 'kk_skel_rogue',   scale: 0.60, tint: 0x4a3a6b, emissive: 0x512da8, emissiveInt: 0.08 },
  // 6 nauji monstrai (v1.46)
  sand_crab:      { key: 'qt_crab',         scale: 0.42, tint: 0x9c7c4e, emissive: null,     emissiveInt: 0 },
  laser_sentinel: { key: 'kk_skel_mage',    scale: 0.60, tint: 0x456b7d, emissive: 0x00e5ff, emissiveInt: 0.14 },
  mortar_golem:   { key: 'kk_barbarian',    scale: 0.66, tint: 0x5c3c2e, emissive: 0xd84315, emissiveInt: 0.08, keepWeapons: ['2H_Axe'] },
  bone_shielder:  { key: 'kk_knight',       scale: 0.62, tint: 0x8a8275, emissive: null,     emissiveInt: 0, keepWeapons: ['1H_Sword', 'Rectangle_Shield'] },
  plague_bat:     { key: 'qt_wasp',         scale: 0.38, tint: 0x4e2d34, emissive: 0x689f38, emissiveInt: 0.06, rotY: -Math.PI / 2 },
  frost_witch:    { key: 'kk_mage',         scale: 0.58, tint: 0x4e7994, emissive: 0x4fc3f7, emissiveInt: 0.11, keepWeapons: ['2H_Staff'] },
  // 10 bosų (prislopintas švytėjimas, kad atrodytų masyviai ir natūraliai!)
  bone_king:      { key: 'kk_skel_warrior', scale: 1.05, tint: 0xd9cfb8, emissive: 0xffd54f, emissiveInt: 0.10 },
  magma_golem:    { key: 'kk_barbarian',    scale: 1.10, tint: 0x8f341b, emissive: 0xff5722, emissiveInt: 0.14, keepWeapons: ['2H_Axe'] },
  ice_titan:      { key: 'kk_barbarian',    scale: 1.10, tint: 0x4b87a8, emissive: 0x00b0ff, emissiveInt: 0.12, keepWeapons: ['2H_Axe'] },
  thorn_queen:    { key: 'kk_mage',         scale: 1.06, tint: 0x365938, emissive: 0x8e5ea2, emissiveInt: 0.10, keepWeapons: ['2H_Staff', 'Spellbook_open'] },
  void_overlord:  { key: 'kk_mage',         scale: 1.10, tint: 0x3e2a66, emissive: 0x7c4dff, emissiveInt: 0.14, keepWeapons: ['2H_Staff', 'Spellbook_open'] },
  sand_pharaoh:   { key: 'kk_skel_mage',    scale: 1.06, tint: 0xc9ab6e, emissive: 0xffb300, emissiveInt: 0.10 },
  plague_hydra:   { key: 'qt_snake',        scale: 0.96, tint: 0x3b522c, emissive: 0x689f38, emissiveInt: 0.10 },
  storm_warden:   { key: 'kk_knight',       scale: 1.08, tint: 0x2f6582, emissive: 0x00b8d4, emissiveInt: 0.13, keepWeapons: ['2H_Sword'] },
  blood_lord:     { key: 'kk_skel_warrior', scale: 1.08, tint: 0x8f2d2d, emissive: 0xc62828, emissiveInt: 0.12 },
  astral_emperor: { key: 'kk_skel_mage',    scale: 1.12, tint: 0xb098c9, emissive: 0xffd54f, emissiveInt: 0.14 },
};

function _registerLoadedGLB(key, gltf, onAfter) {
  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  ASSETS.models[key] = root;
  ASSETS.clips[key] = gltf.animations || [];
  if (onAfter) onAfter();
}

function loadAllAssets() {
  if (typeof THREE.GLTFLoader !== 'function') {
    ASSETS.ready = true;
    return;
  }
  const loader = new THREE.GLTFLoader();
  ASSETS.total = KAYKIT_FILES.length + QUATERNIUS_FILES.length;
  ASSETS.done = 0;
  ASSETS.ready = false;

  const markDone = () => {
    ASSETS.done++;
    if (ASSETS.done >= ASSETS.total) {
      ASSETS.ready = true;
      if (typeof rebuildArenaDecorations === 'function') rebuildArenaDecorations();
      if (typeof G !== 'undefined' && G.mode === 'MENU' && typeof syncMenuBossPreview === 'function') {
        syncMenuBossPreview(getCurrentBiome());
      }
    }
  };
  // Saugiklis: jei tinklas lėtas, po 8 sek. vis tiek leidžiam žaisti
  setTimeout(() => { ASSETS.ready = true; }, 8000);

  for (const kName of KAYKIT_FILES) {
    loader.load(
      `assets/kaykit/${kName}.glb`,
      (gltf) => {
        _registerLoadedGLB('kk_' + kName, gltf, () => {
          if (kName === 'portal_arch' && typeof upgradePortalArchWithKayKit === 'function') {
            upgradePortalArchWithKayKit();
          }
          if (kName === 'torch' || kName === 'torch_wall') {
            if (typeof upgradeTorchesWithKayKit === 'function') upgradeTorchesWithKayKit();
          }
          if (kName === 'pillar_dec' && typeof rebuildArenaDecorations === 'function') {
            rebuildArenaDecorations();
          }
        });
        markDone();
      },
      undefined,
      () => { markDone(); }
    );
  }

  for (const qName of QUATERNIUS_FILES) {
    loader.load(
      `assets/quaternius/${qName}.glb`,
      (gltf) => {
        _registerLoadedGLB('qt_' + qName, gltf);
        markDone();
      },
      undefined,
      () => { markDone(); }
    );
  }

  ASSETS.loaded = true;
}

const _tintedPropMatCache = {};

function cloneDungeonProp(propName, tintHex, tintStrength) {
  const src = ASSETS.models['kk_' + propName];
  if (!src) return null;
  const cl = src.clone(true);
  const k = tintStrength != null ? tintStrength : 0.42;
  const cacheSuffix = '_' + propName + '_' + (tintHex != null ? tintHex : 'raw') + '_' + Math.round(k * 100);
  cl.traverse((o) => {
    if (o.isMesh && o.material) {
      const mKey = o.material.uuid + cacheSuffix;
      if (!_tintedPropMatCache[mKey]) {
        const m = o.material.clone();
        if (tintHex != null && m.color) {
          m.color.lerp(new THREE.Color(tintHex), k);
        }
        if (propName !== 'chest_gold' && propName !== 'coin_stack') {
          m.envMapIntensity = 0.15;
          if (m.roughness !== undefined) m.roughness = Math.max(0.82, m.roughness);
        }
        _tintedPropMatCache[mKey] = m;
      }
      o.material = _tintedPropMatCache[mKey];
    }
  });
  return cl;
}

function cloneAnimatedCharacter(entityKey) {
  const cfg = KAYKIT_CHAR_MAP[entityKey];
  if (!cfg) return null;
  const key = cfg.key;
  const src = ASSETS.models[key];
  if (!src) return null;

  const clone = (typeof THREE.SkeletonUtils !== 'undefined' && THREE.SkeletonUtils.clone)
    ? THREE.SkeletonUtils.clone(src)
    : src.clone(true);

  clone.scale.setScalar(cfg.scale);
  if (cfg.rotY) clone.rotation.y = cfg.rotY;

  // Paslepiam nenaudojamus ginklų/skydų mazgus, kad kiekvienas veikėjas laikytų tik savo ginklą!
  if (cfg.keepWeapons) {
    clone.traverse((o) => {
      if (o.name && KAYKIT_ALL_WEAPONS.indexOf(o.name) !== -1) {
        o.visible = cfg.keepWeapons.indexOf(o.name) !== -1;
      }
    });
  }

  const isHero = entityKey.indexOf('player_') === 0;
  const activeBiome = (!isHero && typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  const floorHex = (activeBiome && activeBiome.floorShades && activeBiome.floorShades[0]) ? activeBiome.floorShades[0] : null;
  const floorCol = floorHex ? new THREE.Color(floorHex) : null;
  const clonedMats = [];
  clone.traverse((o) => {
    if (o.isMesh && o.material) {
      const cloneMat = (mat) => {
        const m = mat.clone();
        if (cfg.tint && m.color) {
          m.color.lerp(new THREE.Color(cfg.tint), isHero ? 0.45 : 0.62);
        }
        if (floorCol && m.color) {
          // Lengvas 22% grindų spalvos įmaišymas — monstrai natūraliai „įauga“ į biomo aplinką!
          m.color.lerp(floorCol, 0.22);
        }
        if (m.emissive) {
          if (cfg.emissive && cfg.emissiveInt !== 0) {
            m.emissive.setHex(cfg.emissive);
            m.emissiveIntensity = cfg.emissiveInt != null ? cfg.emissiveInt : 0.08;
          } else if (!isHero) {
            m.emissive.setHex(0x000000);
            m.emissiveIntensity = 0;
          }
        }
        if (!isHero && m.roughness !== undefined) {
          m.roughness = Math.max(0.58, m.roughness);
        }
        clonedMats.push(m);
        return m;
      };
      o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
    }
  });
  clone.userData._clonedMats = clonedMats;

  const clips = ASSETS.clips[key] || [];
  let mixer = null;
  const actions = {};
  if (clips.length > 0) {
    mixer = new THREE.AnimationMixer(clone);
    const findClip = (patterns) => {
      for (const pat of patterns) {
        const exact = clips.find((cl) => cl.name === pat);
        if (exact) return exact;
      }
      for (const pat of patterns) {
        const low = pat.toLowerCase();
        const partial = clips.find((cl) => cl.name.toLowerCase().includes(low));
        if (partial) return partial;
      }
      return null;
    };
    const cIdle = findClip(['Idle', 'idle']);
    const cRun = findClip(['Running_A', 'Flying', 'Run', 'Walk', 'Jump']);
    const cShoot = findClip(['2H_Ranged_Shoot', '1H_Ranged_Shoot', 'Spellcast_Shoot', 'Attack', 'Bite']);
    const cMelee = findClip(['1H_Melee_Attack_Chop', 'Attack', 'Bite', 'Spellcast_Shoot']);
    if (cIdle) actions.idle = mixer.clipAction(cIdle);
    if (cRun) actions.run = mixer.clipAction(cRun);
    else if (cIdle) actions.run = actions.idle;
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
    else if (actions.run) actions.run.play();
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
