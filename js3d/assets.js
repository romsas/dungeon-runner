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
  // 18 monstrų
  skeleton:       { key: 'kk_skel_minion',  scale: 0.56, tint: null,     emissive: null },
  spider:         { key: 'qt_spider',       scale: 0.36, tint: 0x263238, emissive: 0x76ff03 },
  imp:            { key: 'qt_wasp',         scale: 0.36, tint: 0xd50000, emissive: 0xff3d00, rotY: -Math.PI / 2 },
  fire_elemental: { key: 'kk_mage',         scale: 0.58, tint: 0xff6d00, emissive: 0xff3d00, keepWeapons: ['1H_Wand'] },
  lava_brute:     { key: 'kk_barbarian',    scale: 0.65, tint: 0xbf360c, emissive: 0xff5722, keepWeapons: ['1H_Axe', 'Barbarian_Round_Shield'] },
  ember_mage:     { key: 'kk_skel_mage',    scale: 0.58, tint: 0xff8a65, emissive: 0xff5722 },
  magma_bomber:   { key: 'kk_knight',       scale: 0.58, tint: 0x4e342e, emissive: 0xff3d00, keepWeapons: ['1H_Sword', 'Spike_Shield'] },
  ice_golem:      { key: 'kk_barbarian',    scale: 0.65, tint: 0x4fc3f7, emissive: 0x00b0ff, keepWeapons: ['1H_Axe', 'Barbarian_Round_Shield'] },
  frost_wisp:     { key: 'qt_wasp',         scale: 0.36, tint: 0x80deea, emissive: 0x00e5ff, rotY: -Math.PI / 2 },
  cryo_archer:    { key: 'kk_skel_rogue',   scale: 0.58, tint: 0x80deea, emissive: 0x00b0ff },
  blizzard_orb:   { key: 'qt_slime_eye',    scale: 0.42, tint: 0x80d8ff, emissive: 0x00e5ff },
  spore_spitter:  { key: 'qt_frog',         scale: 0.40, tint: 0x76ff03, emissive: 0x64dd17 },
  thorn_stalker:  { key: 'qt_rat',          scale: 0.44, tint: 0x2e7d32, emissive: 0x00e676 },
  vine_lancer:    { key: 'qt_snake',        scale: 0.44, tint: 0x43a047, emissive: 0x69f0ae },
  void_eye:       { key: 'qt_slime_eye',    scale: 0.44, tint: 0x4a148c, emissive: 0xb388ff },
  void_weaver:    { key: 'kk_skel_mage',    scale: 0.60, tint: 0xb388ff, emissive: 0xaa00ff },
  shadow_dasher:  { key: 'kk_skel_rogue',   scale: 0.62, tint: 0x7e57c2, emissive: 0xd500f9 },
  void_assassin:  { key: 'kk_skel_rogue',   scale: 0.60, tint: 0x9575cd, emissive: 0x7c4dff },
  // 10 bosų
  bone_king:      { key: 'kk_skel_warrior', scale: 1.05, tint: 0xfff8e1, emissive: 0xffd54f },
  magma_golem:    { key: 'kk_barbarian',    scale: 1.10, tint: 0xd84315, emissive: 0xff5722, keepWeapons: ['2H_Axe'] },
  ice_titan:      { key: 'kk_barbarian',    scale: 1.10, tint: 0x29b6f6, emissive: 0x00e5ff, keepWeapons: ['2H_Axe'] },
  thorn_queen:    { key: 'kk_mage',         scale: 1.06, tint: 0x2e7d32, emissive: 0xe040fb, keepWeapons: ['2H_Staff', 'Spellbook_open'] },
  void_overlord:  { key: 'kk_mage',         scale: 1.10, tint: 0x311b92, emissive: 0x7c4dff, keepWeapons: ['2H_Staff', 'Spellbook_open'] },
  sand_pharaoh:   { key: 'kk_skel_mage',    scale: 1.06, tint: 0xffe082, emissive: 0xffb300 },
  plague_hydra:   { key: 'qt_snake',        scale: 0.96, tint: 0x33691e, emissive: 0x76ff03 },
  storm_warden:   { key: 'kk_knight',       scale: 1.08, tint: 0x0288d1, emissive: 0x00e5ff, keepWeapons: ['2H_Sword'] },
  blood_lord:     { key: 'kk_skel_warrior', scale: 1.08, tint: 0xef5350, emissive: 0xd50000 },
  astral_emperor: { key: 'kk_skel_mage',    scale: 1.12, tint: 0xe1bee7, emissive: 0xffd54f },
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

  const clonedMats = [];
  clone.traverse((o) => {
    if (o.isMesh && o.material) {
      const cloneMat = (mat) => {
        const m = mat.clone();
        if (cfg.tint && m.color) {
          m.color.lerp(new THREE.Color(cfg.tint), 0.45);
        }
        if (cfg.emissive && m.emissive) {
          m.emissive.setHex(cfg.emissive);
          m.emissiveIntensity = 0.28;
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
