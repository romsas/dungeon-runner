'use strict';
/* ============================================================
   js3d/state.js — Konstantos, pagalbinės, bendra būsena, save ir GPU resursai
   ============================================================ */

const GAME_VERSION = 'v1.53';
const IS_ANDROID = /Android/i.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
const ROOM_W = 14;
const ROOM_H = 20;
const STICK_R = 99;
const KNOB_R = 32;
let IS_DEV = (function () {
  const q = new URLSearchParams(window.location.search).get('dev');
  if (q === '1') { try { localStorage.setItem('dr3d_dev', '1'); } catch (e) {} return true; }
  if (q === '0') { try { localStorage.removeItem('dr3d_dev'); } catch (e) {} return false; }
  try { return localStorage.getItem('dr3d_dev') === '1'; } catch (e) { return false; }
})();

const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const cv = document.getElementById('game');
const hud = document.getElementById('hud');
const hx = hud.getContext('2d');

function loadSave() {
  const def = {
    unlocked: 1,
    gold: 0,
    best: {},
    meta: { hp: 0, dmg: 0, magnet: 0, crit: 0, reroll: 0, revive: 0, startCard: 0, greed: 0 },
    weapon: 'crossbow',
    weapons: ['crossbow'],
    weaponLevels: { crossbow: 1, heavy_bow: 1, magic_staff: 1, boomerang: 1 },
    bestEndless: { room: 0, score: 0 },
    bestBossRush: { bosses: 0, score: 0, bestTime: 0, clears: 0 },
    bestBossRush2: { bosses: 0, score: 0, bestTime: 0, clears: 0 },
    stats: { kills: 0, bossKills: 0, flawless: 0, synergies: 0, maxCrit: 0 },
    claimedAch: [],
  };
  try {
    const raw = localStorage.getItem('dr3d_save');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, parsed.unlocked || 1),
        gold: parsed.gold || 0,
        best: parsed.best || {},
        meta: Object.assign({ hp: 0, dmg: 0, magnet: 0, crit: 0, reroll: 0, revive: 0, startCard: 0, greed: 0 }, parsed.meta || {}),
        weapon: parsed.weapon || 'crossbow',
        weapons: (Array.isArray(parsed.weapons) && parsed.weapons.length) ? parsed.weapons : ['crossbow'],
        weaponLevels: Object.assign({ crossbow: 1, heavy_bow: 1, magic_staff: 1, boomerang: 1 }, parsed.weaponLevels || {}),
        bestEndless: Object.assign({ room: 0, score: 0 }, parsed.bestEndless || {}),
        bestBossRush: Object.assign({ bosses: 0, score: 0, bestTime: 0, clears: 0 }, parsed.bestBossRush || {}),
        bestBossRush2: Object.assign({ bosses: 0, score: 0, bestTime: 0, clears: 0 }, parsed.bestBossRush2 || {}),
        stats: Object.assign({ kills: 0, bossKills: 0, flawless: 0, synergies: 0, maxCrit: 0 }, parsed.stats || {}),
        claimedAch: Array.isArray(parsed.claimedAch) ? parsed.claimedAch : [],
      };
    }
  } catch (e) {}
  return def;
}

const G = {
  W: 0,
  H: 0,
  DPR: 1,
  ctx: hx,
  renderer: null,
  scene: null,
  camera: null,
  player3D: null,
  floorMesh: null,
  ambientLight: null,
  dirLight: null,

  mode: 'MENU', // 'MENU' | 'PLAY' | 'CARDS' | 'CAMPFIRE' | 'GAMEOVER' | 'VICTORY'
  save: loadSave(),
  biomeIdx: 0,
  muted: false,
  musicMuted: (function () { try { return localStorage.getItem('dr3d_music_muted') === '1'; } catch (e) { return false; } })(),
  shopTab: 'stats',
  achTab: 'achievements',
  isEndless: false,
  isBossRush: false,
  bossRush: null,
  isTreasureRoom: false,
  treasureGroup: null,
  treasureBeam: null,
  treasureOpened: false,
  isTreasureCardPick: false,
  treasureUsedInRun: false,
  roomTraps: [],
  hearts3D: [],
  pillarAnimItems: [],
  stormFlashT: 0,
  portalFlashAlpha: 0,
  heroSynergyAura: null,
  roomTookDamage: false,
  pendingDevilDeal: false,
  devilOffer: null,
  isStartCardPick: false,
  synergyBannerT: 0,
  synergyBannerTitle: '',
  synergyBannerSub: '',
  fps: 60,
  fpsFrames: 0,
  fpsAccum: 0,
  frameMs: 16.7,
  gfxUltra: (function () {
    try {
      const saved = localStorage.getItem('dr3d_gfx');
      if (saved === 'ultra') return true;
      if (saved === 'smooth') return false;
      return !IS_ANDROID;
    } catch (e) { return !IS_ANDROID; }
  })(),
  devGodMode: IS_DEV,
  hpTrailPct: 1.0,
  arenaDecorGroup: null,
  abyssBackdropGroup: null,
  abyssAnim: null,
  rimLight: null,
  floorAOMesh: null,
  floorMosaicMesh: null,
  menuPreviewBoss: null,
  menuPreviewBossId: null,
  bossBannerT: 0,
  bossBannerTitle: '',
  bossBannerSub: '',
  cardsAnimT: 0,
  hpFlashT: 0,
  hpFlashColor: '#69f0ae',
  hitStopT: 0,

  run: { hp: 100, maxHp: 100, score: 0, room: 1, kills: 0, goldEarned: 0, upgrades: [] },
  stats: {},
  wave: 1,
  waveTotal: 1,
  roomCleared: false,
  portalOpen: false,
  portalGroup: null,
  portalVortex: null,
  portalRing: null,
  portalLight: null,
  campfireGroup: null,
  targetRing: null,
  targetEnemy: null,

  enemies3D: [],
  boss: null,
  bullets3D: [],
  pendingVolleys: [],
  coins3D: [],
  roomContent: { walls: [], waters: [] },
  wallMeshes: [],
  waterMeshes: [],

  playerPos: { x: 0, z: ROOM_H / 2 - 3 },
  playerVel: { x: 0, z: 0 },
  playerAngle: Math.PI,
  playerVisualAngle: Math.PI,
  shootT: 0.15,
  stopShootDelay: 0,
  invulnT: 0,
  damageFlash: 0,
  shake: 0,

  stick: { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0, dx: 0, dy: 0, power: 0 },
  uiButtons: [],
  uiLockUntil: 0,
  uiTouchArmed: false,
  offerCards: [],
  lastError: null,
};

function persistSave() {
  try { localStorage.setItem('dr3d_save', JSON.stringify(G.save)); } catch (e) {}
  if (typeof cloudPushSave === 'function') cloudPushSave();
}

function resetRun(biomeIndex, isEndless) {
  if (typeof biomeIndex === 'number') G.biomeIdx = biomeIndex;
  G.isEndless = !!isEndless;
  G.isBossRush = false;
  G.bossRush = null;
  const m = G.save.meta;
  const w = (typeof getEquippedWeapon === 'function') ? getEquippedWeapon() : null;
  const wb = (w && typeof getWeaponLevelBonus === 'function') ? getWeaponLevelBonus(w.id) : { lv: 1, dmgMul: 1, cdMul: 1, critBonus: 0 };
  const baseHp = Math.round(100 * (1 + m.hp * 0.01));
  G.stats = {
    maxHp: baseHp,
    dmg: 10 * (1 + m.dmg * 0.01) * (w ? w.dmgMul : 1) * wb.dmgMul,
    shootCd: 0.48 * (w ? w.cdMul : 1) * wb.cdMul,
    moveSpeed: 5.5,
    arrowSpeed: 14 * (w ? w.speedMul : 1),
    critChance: m.crit * 0.01 + (w ? (w.critBonus || 0) : 0) + wb.critBonus,
    multishot: 0,
    burst: 0,
    diagonal: 0,
    bounce: 0,
    pierce: w ? (w.pierceBonus || 0) : 0,
    homing: 0,
    weaponId: w ? w.id : 'crossbow',
    weaponHoming: !!(w && w.homing),
    weaponBoomerang: !!(w && w.boomerang),
    boomRangeLv: 0,
    staffCurveLv: 0,
    crossbowDoubleLv: 0,
    heavyCritLv: 0,
    shotCounter: 0,
    shieldMax: 0,
    shield: 0,
    vampiric: 0,
    regen: 0,
    magnet: 2.5 * (1 + m.magnet * 0.01),
    fireLv: 0,
    frostLv: 0,
    poisonLv: 0,
    lightningLv: 0,
    sniperLv: 0,
    execLv: 0,
    dodgeChance: 0,
    thornsLv: 0,
    adrenalineLv: 0,
    goldMul: 1.0 + (m.greed || 0) * 0.10,
    orbsLv: 0,
    explosiveLv: 0,
    knockbackLv: 0,
  };
  G.run = {
    hp: baseHp,
    maxHp: baseHp,
    score: 0,
    room: 1,
    kills: 0,
    goldEarned: 0,
    upgrades: [],
    rerollsLeft: m.reroll || 0,
    reviveUsed: false,
    flawlessCount: 0,
    synergies: [],
    combo: 0,
    comboT: 0,
  };
  G.roomTookDamage = false;
  G.pendingDevilDeal = false;
  G.devilOffer = null;
  G.isStartCardPick = false;
  G.isTreasureRoom = false;
  G.treasureOpened = false;
  G.isTreasureCardPick = false;
  G.treasureUsedInRun = false;
  G.synergyBannerT = 0;
  G.playerPos.x = 0;
  G.playerPos.z = ROOM_H / 2 - 3;
  G.playerVel = { x: 0, z: 0 };
  G.playerAngle = Math.PI;
  G.playerVisualAngle = Math.PI;
  G.shootT = 0.15;
  G.stopShootDelay = 0;
  G.invulnT = 0;
  G.damageFlash = 0;
  G.shake = 0;
  G.boss = null;
  G.pendingVolleys = [];
}

// Bendri Three.js geometrijos ir medžiagų resursai (0 GPU nutekėjimų)
const SHARED = { particleMats: {}, arrowGlowMats: {} };
function initSharedResources() {
  SHARED.wallMat = new THREE.MeshStandardMaterial({ color: 0x39435c, roughness: 0.78, metalness: 0.12 });
  SHARED.wallTrimMat = new THREE.MeshStandardMaterial({ color: 0x526080, roughness: 0.65, metalness: 0.22 });
  SHARED.waterMat = new THREE.MeshStandardMaterial({
    color: 0x1e88e5, emissive: 0x0d47a1, emissiveIntensity: 0.45,
    transparent: true, opacity: 0.86, roughness: 0.14, metalness: 0.25,
  });

  // Žaidėjo strėlė (su ryškiu neoniniu galiuku ir energijos uodega)
  SHARED.arrowShaftGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.85, 6);
  SHARED.arrowShaftMat = new THREE.MeshStandardMaterial({ color: 0xa1887f, roughness: 0.45 });
  SHARED.arrowTipGeo = new THREE.ConeGeometry(0.06, 0.22, 6);
  SHARED.arrowTipMat = new THREE.MeshStandardMaterial({
    color: 0xe0f7fa, emissive: 0x00e5ff, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.15,
  });
  if (typeof makeTrailGradientTexture === 'function') {
    SHARED.trailTex = makeTrailGradientTexture();
  }
  if (typeof makeScorchDecalTexture === 'function') {
    SHARED.scorchTex = makeScorchDecalTexture();
    SHARED.decalGeo = new THREE.PlaneGeometry(2.2, 2.2);
  }
  SHARED.fletchGeo = new THREE.PlaneGeometry(0.16, 0.42);
  SHARED.fletchMat = new THREE.MeshBasicMaterial({
    map: SHARED.trailTex || null, color: 0x40c4ff, transparent: true, opacity: 0.85,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  // Elementinių strėlių medžiagos (Fire, Frost, Poison, Lightning)
  SHARED.elemArrowMats = {
    fire: {
      tip: new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xff5722, emissiveIntensity: 1.6, roughness: 0.15 }),
      trail: new THREE.MeshBasicMaterial({ map: SHARED.trailTex || null, color: 0xff7043, transparent: true, opacity: 0.90, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    },
    frost: {
      tip: new THREE.MeshStandardMaterial({ color: 0xe0f7fa, emissive: 0x00e5ff, emissiveIntensity: 1.7, roughness: 0.1 }),
      trail: new THREE.MeshBasicMaterial({ map: SHARED.trailTex || null, color: 0x80deea, transparent: true, opacity: 0.90, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    },
    poison: {
      tip: new THREE.MeshStandardMaterial({ color: 0xccff90, emissive: 0x76ff03, emissiveIntensity: 1.6, roughness: 0.15 }),
      trail: new THREE.MeshBasicMaterial({ map: SHARED.trailTex || null, color: 0x76ff03, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    },
    lightning: {
      tip: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffea00, emissiveIntensity: 1.8, roughness: 0.1 }),
      trail: new THREE.MeshBasicMaterial({ map: SHARED.trailTex || null, color: 0xffd54f, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    },
  };
  SHARED.shockwaveGeo = new THREE.RingGeometry(0.35, 0.58, 22);
  SHARED.shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xff6d00, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
  });

  // Priešų kulkos (skirtingi stiliai pagal monstrą / bosą)
  SHARED.enemyBulletGeo = new THREE.SphereGeometry(0.12, 8, 8);
  SHARED.enemyBulletMat = new THREE.MeshStandardMaterial({
    color: 0xf06292, emissive: 0xf06292, emissiveIntensity: 0.75,
  });
  SHARED.bossBulletGeo = new THREE.SphereGeometry(0.17, 10, 10);
  SHARED.bossBulletMat = new THREE.MeshStandardMaterial({
    color: 0xff5252, emissive: 0xff1744, emissiveIntensity: 0.9,
  });
  SHARED.proj = {
    venomGeo: new THREE.SphereGeometry(0.13, 8, 8),
    venomMat: new THREE.MeshStandardMaterial({ color: 0x76ff03, emissive: 0x64dd17, emissiveIntensity: 0.85, roughness: 0.2 }),
    fireCoreGeo: new THREE.IcosahedronGeometry(0.14, 0),
    fireCoreMat: new THREE.MeshBasicMaterial({ color: 0xffea00 }),
    fireAuraGeo: new THREE.OctahedronGeometry(0.20, 0),
    fireAuraMat: new THREE.MeshBasicMaterial({ color: 0xff3d00, transparent: true, opacity: 0.65 }),
    iceGeo: new THREE.ConeGeometry(0.09, 0.42, 6),
    iceMat: new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x00e5ff, emissiveIntensity: 0.9, roughness: 0.15 }),
    sporeGeo: new THREE.DodecahedronGeometry(0.15, 0),
    sporeMat: new THREE.MeshStandardMaterial({ color: 0xe040fb, emissive: 0x76ff03, emissiveIntensity: 0.75, roughness: 0.4 }),
    voidGeo: new THREE.SphereGeometry(0.13, 8, 8),
    voidMat: new THREE.MeshBasicMaterial({ color: 0x1a0033 }),
    voidRingGeo: new THREE.TorusGeometry(0.19, 0.035, 6, 14),
    voidRingMat: new THREE.MeshBasicMaterial({ color: 0xb388ff }),
    boneGeo: new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6),
    boneMat: new THREE.MeshStandardMaterial({ color: 0xf5f5dc, emissive: 0xffd54f, emissiveIntensity: 0.45 }),
    bombGeo: new THREE.SphereGeometry(0.22, 10, 10),
    bombMat: new THREE.MeshStandardMaterial({ color: 0x261210, emissive: 0xff5722, emissiveIntensity: 0.9, roughness: 0.4 }),
  };
  SHARED.meteorGeo = new THREE.DodecahedronGeometry(0.55, 0);
  SHARED.meteorFireMat = new THREE.MeshStandardMaterial({ color: 0x3e1a12, emissive: 0xff3d00, emissiveIntensity: 1.2, roughness: 0.6 });
  SHARED.meteorVoidMat = new THREE.MeshStandardMaterial({ color: 0x1e0e3a, emissive: 0x7c4dff, emissiveIntensity: 1.3, roughness: 0.4 });
  SHARED.meteorRingGeo = new THREE.RingGeometry(1.15, 1.42, 28);
  SHARED.meteorRingFireMat = new THREE.MeshBasicMaterial({ color: 0xff5722, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  SHARED.meteorRingVoidMat = new THREE.MeshBasicMaterial({ color: 0xb388ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });

  // FX / Spawn / Taikinys / Monetos / Portalas
  SHARED.particleGeo = new THREE.IcosahedronGeometry(0.085, 0);
  SHARED.spawnRingGeo = new THREE.RingGeometry(0.42, 0.56, 24);
  SHARED.spawnBarGeo = new THREE.PlaneGeometry(0.68, 0.11);
  SHARED.spawnMat = new THREE.MeshBasicMaterial({
    color: 0xff2a2a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false,
  });
  SHARED.targetRingGeo = new THREE.RingGeometry(0.5, 0.64, 24);
  SHARED.targetRingMat = new THREE.MeshBasicMaterial({
    color: 0xffeb3b, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
  });
  if (typeof createLiquidShaderMaterial === 'function') {
    SHARED.liquidShaderMat = createLiquidShaderMaterial();
  }
  SHARED.liquidBasinMat = new THREE.MeshStandardMaterial({ color: 0x05080f, roughness: 0.95 });
  if (typeof makeGlowSpriteTexture === 'function') {
    SHARED.glowTex = makeGlowSpriteTexture();
  }
  if (typeof makeContactShadowTexture === 'function') {
    SHARED.contactShadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
    SHARED.contactShadowMat = new THREE.MeshBasicMaterial({
      map: makeContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false,
    });
  }
  SHARED.bossAuraGeo = new THREE.RingGeometry(1.05, 1.32, 32);
  SHARED.shieldBubbleGeo = new THREE.SphereGeometry(0.76, 18, 14);
  SHARED.shieldBubbleMat = new THREE.MeshBasicMaterial({
    color: 0x40c4ff, transparent: true, opacity: 0.24, wireframe: false, depthWrite: false, side: THREE.DoubleSide,
  });
  SHARED.shieldRingGeo = new THREE.RingGeometry(0.68, 0.82, 28);
  SHARED.shieldRingMat = new THREE.MeshBasicMaterial({
    color: 0x80d8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false,
  });
  SHARED.orbGeo = new THREE.SphereGeometry(0.18, 8, 8);
  SHARED.orbMat = new THREE.MeshBasicMaterial({ color: 0xe040fb });
  SHARED.frostRingGeo = new THREE.RingGeometry(0.85, 1.25, 18);
  SHARED.frostRingMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false,
  });
  SHARED.telegraphGeo = new THREE.RingGeometry(0.7, 1.0, 28);
  SHARED.telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff1744, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false,
  });
  SHARED.coinGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.068, 18);
  SHARED.coinMat = new THREE.MeshStandardMaterial({
    color: 0xffe066, emissive: 0xffa000, emissiveIntensity: 0.38, metalness: 0.92, roughness: 0.16,
  });
  SHARED.coinRimGeo = new THREE.TorusGeometry(0.18, 0.032, 6, 18);
  SHARED.portalStoneMat = new THREE.MeshStandardMaterial({ color: 0x455a64, roughness: 0.85 });
  SHARED.portalVortexMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide,
  });
  SHARED.portalRingMat = new THREE.MeshBasicMaterial({
    color: 0x80d8ff, transparent: true, opacity: 0.95, side: THREE.DoubleSide,
  });

  // Priešų medžiagos
  SHARED.darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3 });
  SHARED.redEyeMat = new THREE.MeshStandardMaterial({ color: 0xff3d3d, emissive: 0xff3d3d, emissiveIntensity: 0.8 });
  SHARED.spiderEyeMat = new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0xffd54a, emissiveIntensity: 0.6 });
  SHARED.impHornMat = new THREE.MeshStandardMaterial({ color: 0x8b0000, roughness: 0.5 });
  SHARED.impEyeMat = new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xffeb3b, emissiveIntensity: 1 });
  SHARED.impWingMat = new THREE.MeshStandardMaterial({
    color: 0xc62828, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9,
  });
  SHARED.enemyMats = {
    skeleton: new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.6 }),
    spider: new THREE.MeshStandardMaterial({ color: 0x5e4a78, roughness: 0.6 }),
    imp: new THREE.MeshStandardMaterial({ color: 0xef5350, roughness: 0.6 }),
    fire_elemental: new THREE.MeshStandardMaterial({ color: 0xff6d00, emissive: 0xff3d00, emissiveIntensity: 0.6, roughness: 0.3 }),
    lava_brute: new THREE.MeshStandardMaterial({ color: 0x4e2722, emissive: 0xbf360c, emissiveIntensity: 0.3, roughness: 0.8 }),
    ice_golem: new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x00acc1, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.3 }),
    frost_wisp: new THREE.MeshStandardMaterial({ color: 0xb3e5fc, emissive: 0x4fc3f7, emissiveIntensity: 0.7, transparent: true, opacity: 0.88 }),
    spore_spitter: new THREE.MeshStandardMaterial({ color: 0x7cb342, emissive: 0x33691e, emissiveIntensity: 0.25, roughness: 0.6 }),
    thorn_stalker: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 }),
    void_eye: new THREE.MeshStandardMaterial({ color: 0x7e57c2, emissive: 0x651fff, emissiveIntensity: 0.6, roughness: 0.3 }),
    ember_mage: new THREE.MeshStandardMaterial({ color: 0x8e1b1b, emissive: 0xff5722, emissiveIntensity: 0.35, roughness: 0.6 }),
    magma_bomber: new THREE.MeshStandardMaterial({ color: 0x4e2722, emissive: 0xff6d00, emissiveIntensity: 0.4, roughness: 0.8 }),
    cryo_archer: new THREE.MeshStandardMaterial({ color: 0x4fc3f7, emissive: 0x00b0ff, emissiveIntensity: 0.3, roughness: 0.3 }),
    blizzard_orb: new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x00e5ff, emissiveIntensity: 0.75, roughness: 0.2 }),
    vine_lancer: new THREE.MeshStandardMaterial({ color: 0x33691e, emissive: 0x64dd17, emissiveIntensity: 0.2, roughness: 0.7 }),
    void_weaver: new THREE.MeshStandardMaterial({ color: 0x4527a0, emissive: 0x7c4dff, emissiveIntensity: 0.6, roughness: 0.3 }),
    shadow_dasher: new THREE.MeshStandardMaterial({ color: 0x212121, emissive: 0xd50000, emissiveIntensity: 0.55, roughness: 0.4 }),
    void_assassin: new THREE.MeshStandardMaterial({ color: 0x311b92, emissive: 0xaa00ff, emissiveIntensity: 0.65, roughness: 0.3 }),
  };

  // Floor Spike Traps & Weapon Projectiles (Staff Orb / Boomerang Disc)
  SHARED.trapPlateGeo = new THREE.BoxGeometry(1.15, 0.06, 1.15);
  SHARED.trapSpikeGeo = new THREE.ConeGeometry(0.11, 0.42, 5);
  SHARED.trapIdleMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.7, metalness: 0.4 });
  SHARED.trapWarnMat = new THREE.MeshStandardMaterial({ color: 0x880e4f, emissive: 0xff1744, emissiveIntensity: 0.85, roughness: 0.4 });
  SHARED.trapSpikeMat = new THREE.MeshStandardMaterial({ color: 0xeceff1, metalness: 0.85, roughness: 0.2 });
  SHARED.staffProjGeo = new THREE.SphereGeometry(0.18, 10, 10);
  SHARED.staffProjMat = new THREE.MeshStandardMaterial({ color: 0xe1bee7, emissive: 0xaa00ff, emissiveIntensity: 1.5, roughness: 0.15 });
  // Realistiškesnė išlenkta V formos 3D bumerango geometrija!
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.34, -0.18);
  boomShape.quadraticCurveTo(0.0, 0.34, 0.34, -0.18);
  boomShape.quadraticCurveTo(0.36, -0.27, 0.26, -0.25);
  boomShape.quadraticCurveTo(0.0, 0.12, -0.26, -0.25);
  boomShape.quadraticCurveTo(-0.36, -0.27, -0.34, -0.18);
  const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 10,
  });
  boomGeo.center();
  SHARED.boomGeo = boomGeo;
  SHARED.boomMat = new THREE.MeshStandardMaterial({
    color: 0xd7a86e, emissive: 0x00bcd4, emissiveIntensity: 0.38, metalness: 0.35, roughness: 0.38,
  });

  // Reusable floor torch glow & chapter-unique pillar ornament resources
  SHARED.torchPoolGeo = new THREE.PlaneGeometry(3.8, 3.8);
  SHARED.heroSynergyGeo = new THREE.RingGeometry(0.62, 0.78, 28);
  SHARED.eliteRingGeo = new THREE.RingGeometry(0.56, 0.74, 24);
  SHARED.eliteRingMat = new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
  SHARED.heartGeo = new THREE.OctahedronGeometry(0.26, 1);
  SHARED.heartMat = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xd50000, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.2 });
  SHARED.beamGeo = new THREE.CylinderGeometry(0.55, 0.95, 6.5, 16, 1, true);
  SHARED.pillarOrn = {
    crystalGeo: new THREE.ConeGeometry(0.22, 0.68, 5),
    ringGeo: new THREE.TorusGeometry(0.56, 0.055, 6, 20),
    pyramidGeo: new THREE.ConeGeometry(0.64, 0.56, 4),
    stepGeo: new THREE.BoxGeometry(0.95, 0.16, 0.95),
    tuftGeo: new THREE.DodecahedronGeometry(0.32, 0),
    mushCapGeo: new THREE.ConeGeometry(0.24, 0.18, 7),
    mushStemGeo: new THREE.CylinderGeometry(0.05, 0.06, 0.24, 6),
    rodGeo: new THREE.CylinderGeometry(0.045, 0.075, 0.92, 6),
    orbGeo: new THREE.OctahedronGeometry(0.22, 0),
    spikeGeo: new THREE.ConeGeometry(0.09, 0.52, 5),

    magmaMat: new THREE.MeshStandardMaterial({ color: 0xff6d00, emissive: 0xff3d00, emissiveIntensity: 0.65, roughness: 0.3 }),
    iceMat: new THREE.MeshStandardMaterial({ color: 0xb3e5fc, emissive: 0x0288d1, emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.88 }),
    foliageMat: new THREE.MeshStandardMaterial({ color: 0x355732, roughness: 0.92 }),
    voidRingMat: new THREE.MeshStandardMaterial({ color: 0xb388ff, emissive: 0x651fff, emissiveIntensity: 0.7, roughness: 0.3 }),
    sandMat: new THREE.MeshStandardMaterial({ color: 0xb89660, roughness: 0.88 }),
    goldTrimMat: new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.65, roughness: 0.35 }),
    mushCapMat: new THREE.MeshStandardMaterial({ color: 0x5c7a48, roughness: 0.82 }),
    mushStemMat: new THREE.MeshStandardMaterial({ color: 0xc5bba8, roughness: 0.9 }),
    ironMat: new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.75, roughness: 0.38 }),
    stormOrbMat: new THREE.MeshStandardMaterial({ color: 0x80deea, emissive: 0x00e5ff, emissiveIntensity: 0.85, roughness: 0.2 }),
    bloodMat: new THREE.MeshStandardMaterial({ color: 0xc62828, emissive: 0xff1744, emissiveIntensity: 0.55, roughness: 0.4 }),
    astralMat: new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffb300, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.25 }),
  };
}

function getParticleMat(hex) {
  if (!SHARED.particleMats[hex]) {
    SHARED.particleMats[hex] = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95 });
  }
  return SHARED.particleMats[hex];
}

function getArrowGlowMat(hex) {
  if (!SHARED.glowTex) return null;
  if (!SHARED.arrowGlowMats[hex]) {
    SHARED.arrowGlowMats[hex] = new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: hex, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
  }
  return SHARED.arrowGlowMats[hex];
}
