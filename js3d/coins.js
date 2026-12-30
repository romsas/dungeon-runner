'use strict';
/* ============================================================
   js3d/coins.js — Auksinės monetos (magnetas) ir Start Meniu Meta-parduotuvė
   ============================================================ */

const META_SHOP = [
  { key: 'hp',     icon: '❤️', name: 'Base HP',     desc: '+1% Max HP',      baseCost: 20, step: 15, maxLv: 25 },
  { key: 'dmg',    icon: '⚔️', name: 'Base DMG',    desc: '+1% Damage',      baseCost: 25, step: 20, maxLv: 25 },
  { key: 'magnet', icon: '🧲', name: 'Gold Magnet', desc: '+1% Pull Range',  baseCost: 15, step: 15, maxLv: 25 },
  { key: 'crit',   icon: '💥', name: 'Base Crit',   desc: '+1% Crit Chance', baseCost: 30, step: 25, maxLv: 25 },
];

const META_TALENTS = [
  { key: 'reroll',    icon: '🎲', name: 'Card Reroll',   desc: '+1 Reroll / Run',    baseCost: 60,  step: 60, maxLv: 3 },
  { key: 'revive',    icon: '🪽', name: 'Second Chance', desc: 'Revive 1x (50% HP)', baseCost: 220, step: 0,  maxLv: 1 },
  { key: 'startCard', icon: '🃏', name: 'Head Start',    desc: 'Free Card at Start', baseCost: 180, step: 0,  maxLv: 1 },
  { key: 'greed',     icon: '👑', name: 'Golden Touch',  desc: '+10% Run Gold',      baseCost: 50,  step: 40, maxLv: 5 },
];

const WEAPONS = [
  { id: 'crossbow',    icon: '🏹', name: 'Crossbow',    desc: 'Balanced & fast',          cost: 0,   charKey: 'player_archer',      dmgMul: 1.0,  cdMul: 1.0,  speedMul: 1.0,  critBonus: 0,    pierceBonus: 0, homing: false, boomerang: false },
  { id: 'heavy_bow',   icon: '🎯', name: 'Heavy Bow',   desc: '+45% DMG, +15% Crit, +1P', cost: 120, charKey: 'player_heavy_bow',   dmgMul: 1.45, cdMul: 1.32, speedMul: 1.18, critBonus: 0.15, pierceBonus: 1, homing: false, boomerang: false },
  { id: 'magic_staff', icon: '🔮', name: 'Magic Staff', desc: 'Auto-Homing arcane orbs',  cost: 200, charKey: 'player_magic_staff', dmgMul: 0.92, cdMul: 1.05, speedMul: 0.78, critBonus: 0.05, pierceBonus: 0, homing: true,  boomerang: false },
  { id: 'boomerang',   icon: '🪃', name: 'Boomerang',   desc: 'Pierces & returns to you', cost: 260, charKey: 'player_boomerang',   dmgMul: 0.88, cdMul: 1.12, speedMul: 0.92, critBonus: 0.05, pierceBonus: 8, homing: false, boomerang: true  },
];

const WEAPON_MAX_LV = 5;
const WEAPON_UPGRADE_COSTS = [0, 80, 160, 280, 450];

function getWeaponLevel(id) {
  return clamp((G.save && G.save.weaponLevels && G.save.weaponLevels[id]) || 1, 1, WEAPON_MAX_LV);
}

function getWeaponUpgradeCost(id) {
  const lv = getWeaponLevel(id);
  return lv >= WEAPON_MAX_LV ? null : WEAPON_UPGRADE_COSTS[lv];
}

function getWeaponLevelBonus(id) {
  const lv = getWeaponLevel(id);
  return {
    lv,
    dmgMul: 1 + (lv - 1) * 0.10,
    cdMul: Math.pow(0.96, lv - 1),
    critBonus: (lv - 1) * 0.02,
  };
}

function upgradeWeapon(id) {
  if (!Array.isArray(G.save.weapons) || G.save.weapons.indexOf(id) === -1) return false;
  const lv = getWeaponLevel(id);
  if (lv >= WEAPON_MAX_LV) return false;
  const cost = getWeaponUpgradeCost(id);
  if (cost === null || G.save.gold < cost) return false;
  G.save.gold -= cost;
  if (!G.save.weaponLevels || typeof G.save.weaponLevels !== 'object') {
    G.save.weaponLevels = { crossbow: 1, heavy_bow: 1, magic_staff: 1, boomerang: 1 };
  }
  G.save.weaponLevels[id] = lv + 1;
  persistSave();
  if (typeof SFX !== 'undefined' && SFX.victory) SFX.victory();
  return true;
}

function getEquippedWeapon() {
  const id = (G.save && G.save.weapon) || 'crossbow';
  return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}

function buyOrEquipWeapon(id) {
  const w = WEAPONS.find((x) => x.id === id);
  if (!w) return false;
  if (!Array.isArray(G.save.weapons)) G.save.weapons = ['crossbow'];
  if (G.save.weapons.indexOf(id) !== -1) {
    G.save.weapon = id;
    persistSave();
    if (typeof SFX !== 'undefined') SFX.card();
    return true;
  }
  if (G.save.gold < w.cost) return false;
  G.save.gold -= w.cost;
  G.save.weapons.push(id);
  if (!G.save.weaponLevels || typeof G.save.weaponLevels !== 'object') {
    G.save.weaponLevels = { crossbow: 1, heavy_bow: 1, magic_staff: 1, boomerang: 1 };
  }
  if (!G.save.weaponLevels[id]) G.save.weaponLevels[id] = 1;
  G.save.weapon = id;
  persistSave();
  if (typeof SFX !== 'undefined') SFX.victory();
  return true;
}

const ACHIEVEMENTS = [
  { id: 'first_blood', icon: '⚔️', name: 'First Blood',       desc: 'Kill 25 enemies',          target: 25,  reward: 40,  val: () => (G.save.stats && G.save.stats.kills) || 0 },
  { id: 'slayer_200',  icon: '💀', name: 'Monster Hunter',    desc: 'Kill 200 enemies',         target: 200, reward: 120, val: () => (G.save.stats && G.save.stats.kills) || 0 },
  { id: 'boss_bane',   icon: '👑', name: 'Boss Slayer',       desc: 'Defeat 3 bosses',          target: 3,   reward: 100, val: () => (G.save.stats && G.save.stats.bossKills) || 0 },
  { id: 'flawless_5',  icon: '✨', name: 'Untouchable',       desc: 'Clear 5 flawless rooms',   target: 5,   reward: 80,  val: () => (G.save.stats && G.save.stats.flawless) || 0 },
  { id: 'synergy_1',   icon: '🧪', name: 'Alchemist',         desc: 'Unlock any card synergy',  target: 1,   reward: 75,  val: () => (G.save.stats && G.save.stats.synergies) || 0 },
  { id: 'arsenal_2',   icon: '🏹', name: 'Arsenal',           desc: 'Own 2 different weapons',  target: 2,   reward: 90,  val: () => (G.save.weapons && G.save.weapons.length) || 1 },
  { id: 'endless_5',   icon: '♾️', name: 'Endless Survivor',  desc: 'Reach Endless Room 5',     target: 5,   reward: 120, val: () => (G.save.bestEndless && G.save.bestEndless.room) || 0 },
  { id: 'endless_15',  icon: '🌟', name: 'Eternal Legend',    desc: 'Reach Endless Room 15',    target: 15,  reward: 250, val: () => (G.save.bestEndless && G.save.bestEndless.room) || 0 },
  { id: 'boss_rush_1', icon: '⚔️', name: 'Rush Champion',     desc: 'Clear Boss Rush I',        target: 1,   reward: 150, val: () => (G.save.bestBossRush && G.save.bestBossRush.clears) || 0 },
  { id: 'boss_rush_2', icon: '🔥', name: 'Rush Legend',       desc: 'Clear Boss Rush II',       target: 1,   reward: 300, val: () => (G.save.bestBossRush2 && G.save.bestBossRush2.clears) || 0 },
];

function countClaimableAchievements() {
  const claimed = Array.isArray(G.save.claimedAch) ? G.save.claimedAch : [];
  let n = 0;
  for (const a of ACHIEVEMENTS) {
    if (claimed.indexOf(a.id) === -1 && a.val() >= a.target) n++;
  }
  return n;
}

function claimAchievement(id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return false;
  if (!Array.isArray(G.save.claimedAch)) G.save.claimedAch = [];
  if (G.save.claimedAch.indexOf(id) !== -1) return false;
  if (a.val() < a.target) return false;
  G.save.claimedAch.push(id);
  G.save.gold += a.reward;
  persistSave();
  if (typeof SFX !== 'undefined') SFX.victory();
  return true;
}

function getMetaCost(item) {
  const lv = G.save.meta[item.key] || 0;
  return item.baseCost + lv * item.step;
}

function buyMetaUpgrade(key) {
  const item = META_SHOP.concat(META_TALENTS).find((i) => i.key === key);
  if (!item) return false;
  const lv = G.save.meta[key] || 0;
  if (lv >= item.maxLv) return false;
  const cost = getMetaCost(item);
  if (G.save.gold < cost) return false;
  G.save.gold -= cost;
  G.save.meta[key] = lv + 1;
  persistSave();
  if (typeof SFX !== 'undefined') SFX.coin();
  return true;
}

const _coinMeshPool = [];

function _releaseCoinMesh(mesh) {
  if (!mesh) return;
  if (_coinMeshPool.length < 40) {
    mesh.visible = false;
    mesh.scale.setScalar(1);
    _coinMeshPool.push(mesh);
  } else {
    G.scene.remove(mesh);
  }
}

function spawnCoins(x, z, count) {
  if (!count || count <= 0) return;
  // Suspaudžiam didelius monetų kritimus į mažiau 3D mesh'ų (tiksli aukso suma išsaugoma!)
  const maxDrop = (G.coins3D.length >= 14) ? 2 : 6;
  const n = Math.min(count, maxDrop);
  const baseVal = Math.floor(count / n);
  let rem = count - baseVal * n;
  for (let i = 0; i < n; i++) {
    let mesh = _coinMeshPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(SHARED.coinGeo, SHARED.coinMat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      G.scene.add(mesh);
    } else {
      mesh.visible = true;
      mesh.scale.setScalar(1);
    }
    mesh.rotation.set(Math.PI / 2, 0, 0);
    mesh.position.set(x, 0.45, z);
    const val = baseVal + (rem > 0 ? (rem--, 1) : 0);
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.8 + Math.random() * 2.2;
    G.coins3D.push({
      mesh,
      x, y: 0.45, z,
      vx: Math.cos(ang) * spd,
      vy: 3.4 + Math.random() * 1.6,
      vz: Math.sin(ang) * spd,
      val,
      age: 0,
      sweepInit: false,
      sweepDelay: 0,
      sweeping: false,
      sweepSpd: 0,
    });
  }
}

function clearCoins() {
  for (const c of G.coins3D) _releaseCoinMesh(c.mesh);
  G.coins3D.length = 0;
  G._coinSweepCount = 0;
}

function updateCoins(dt) {
  const magnetR = (G.stats && G.stats.magnet) ? G.stats.magnet : 2.5;
  const portalOpen = !!G.portalOpen;
  if (portalOpen && G.coins3D.length > 0) {
    // Priskiriam eilišką uždelsimą pagal atstumą — monetos atskrenda srautu viena po kitos!
    let pending = null;
    for (let i = 0; i < G.coins3D.length; i++) {
      if (!G.coins3D[i].sweepInit) {
        if (!pending) pending = [];
        pending.push(G.coins3D[i]);
      }
    }
    if (pending) {
      pending.sort((a, b) =>
        Math.hypot(a.x - G.playerPos.x, a.z - G.playerPos.z) -
        Math.hypot(b.x - G.playerPos.x, b.z - G.playerPos.z)
      );
      let idx = G._coinSweepCount || 0;
      for (let i = 0; i < pending.length; i++) {
        pending[i].sweepInit = true;
        pending[i].sweepDelay = Math.min(0.36, idx * 0.035);
        idx++;
      }
      G._coinSweepCount = idx;
    }
  }

  for (let i = G.coins3D.length - 1; i >= 0; i--) {
    const c = G.coins3D[i];
    c.age += dt;

    if (portalOpen && c.sweepInit) {
      if (c.sweepDelay > 0) {
        c.sweepDelay -= dt;
      } else {
        c.sweeping = true;
      }
    }

    if (c.sweeping) {
      c.vx = 0; c.vy = 0; c.vz = 0;
      const dx = G.playerPos.x - c.x, dz = G.playerPos.z - c.z;
      const d = Math.hypot(dx, dz);
      c.sweepSpd = Math.min(26, (c.sweepSpd || 4.5) + 56 * dt);
      const step = Math.min(d, c.sweepSpd * dt);
      if (d > 0.001) {
        c.x += (dx / d) * step;
        c.z += (dz / d) * step;
      }
      c.y += (0.72 - c.y) * Math.min(1, 10 * dt);
      c.mesh.rotation.z += 11 * dt;
      c.mesh.scale.setScalar(d < 1.8 ? 0.55 + (d / 1.8) * 0.45 : 1.0);
      c.mesh.position.set(c.x, c.y, c.z);

      if (Math.hypot(G.playerPos.x - c.x, G.playerPos.z - c.z) < 0.78) {
        _releaseCoinMesh(c.mesh);
        G.coins3D.splice(i, 1);
        G.run.goldEarned += c.val;
        G.save.gold += c.val;
        if (typeof SFX !== 'undefined') SFX.coin();
        const existingTxt = (typeof FX !== 'undefined' && FX.texts)
          ? FX.texts.find((t) => t.isCoinCombo && t.life > 0.15)
          : null;
        if (existingTxt) {
          existingTxt.coinSum = (existingTxt.coinSum || 1) + c.val;
          existingTxt.text = `+${existingTxt.coinSum} GOLD`;
          existingTxt.wx = G.playerPos.x;
          existingTxt.wz = G.playerPos.z;
          existingTxt.wy = 1.45;
          existingTxt.life = 0.65;
        } else if (typeof FX !== 'undefined' && FX.texts) {
          FX.texts.push({
            wx: G.playerPos.x, wy: 1.45, wz: G.playerPos.z,
            text: `+${c.val} GOLD`, color: '#ffd54f', scale: 0.92,
            life: 0.65, maxLife: 0.65, isCoinCombo: true, coinSum: c.val,
          });
        }
      }
      continue;
    }

    c.mesh.rotation.z += 5.2 * dt;

    if (c.y > 0.25 || c.vy > 0) {
      c.vy -= 11 * dt;
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.y += c.vy * dt;
      if (c.y <= 0.25) {
        c.y = 0.25; c.vy = 0; c.vx *= 0.2; c.vz *= 0.2;
      }
      c.x = clamp(c.x, -ROOM_W / 2 + 0.5, ROOM_W / 2 - 0.5);
      c.z = clamp(c.z, -ROOM_H / 2 + 0.5, ROOM_H / 2 - 0.5);
    }

    // Magnetas aktyvios kovos metu
    const dx = G.playerPos.x - c.x, dz = G.playerPos.z - c.z;
    const d = Math.hypot(dx, dz);
    if (!portalOpen && c.age > 0.25 && d < magnetR) {
      c.vx = 0; c.vz = 0;
      c.sweepSpd = Math.min(18, (c.sweepSpd || 4.0) + 28 * dt);
      const step = Math.min(d, c.sweepSpd * dt);
      if (d > 0.001) {
        c.x += (dx / d) * step;
        c.z += (dz / d) * step;
      }
    }

    c.mesh.position.set(c.x, c.y + Math.sin(c.age * 5) * 0.05, c.z);

    if (c.age > 0.2 && d < 0.78) {
      _releaseCoinMesh(c.mesh);
      G.coins3D.splice(i, 1);
      G.run.goldEarned += c.val;
      G.save.gold += c.val;
      if (typeof SFX !== 'undefined') SFX.coin();
      // Sujungiam greitai surenkamas monetas į 1 bendrą užrašą BE lėtų Canvas2D emoji!
      const existingTxt = (typeof FX !== 'undefined' && FX.texts)
        ? FX.texts.find((t) => t.isCoinCombo && t.life > 0.15)
        : null;
      if (existingTxt) {
        existingTxt.coinSum = (existingTxt.coinSum || 1) + c.val;
        existingTxt.text = `+${existingTxt.coinSum} GOLD`;
        existingTxt.wx = G.playerPos.x;
        existingTxt.wz = G.playerPos.z;
        existingTxt.wy = 1.45;
        existingTxt.life = 0.65;
      } else if (typeof FX !== 'undefined' && FX.texts) {
        FX.texts.push({
          wx: G.playerPos.x, wy: 1.45, wz: G.playerPos.z,
          text: `+${c.val} GOLD`, color: '#ffd54f', scale: 0.92,
          life: 0.65, maxLife: 0.65, isCoinCombo: true, coinSum: c.val,
        });
      }
    }
  }
}

/* ---------- 3D Gyvybės širdelės (iškrenta iš Elitinių monstrų!) ---------- */
function spawnHealthHeart(x, z) {
  if (!SHARED.heartGeo || !SHARED.heartMat || !G.scene) return;
  if (!G.hearts3D) G.hearts3D = [];
  let flyTo = null;
  const isolated = (typeof isPointOnIsolatedIsland === 'function') && isPointOnIsolatedIsland(x, z);
  if (isolated) {
    let tx = 0;
    let tz = clamp(z, -6.5, 6.5);
    if (isPointOnIsolatedIsland(tx, tz)) {
      tx = 0; tz = 0;
      if (isPointOnIsolatedIsland(tx, tz)) {
        tx = G.playerPos.x;
        tz = G.playerPos.z;
      }
    }
    flyTo = { x: tx, z: tz };
  }
  const mesh = new THREE.Mesh(SHARED.heartGeo, SHARED.heartMat);
  mesh.position.set(x, 0.52, z);
  G.scene.add(mesh);
  G.hearts3D.push({ mesh, x, z, startX: x, startZ: z, flyTo, flyT: 0, age: 0 });
}

function clearHealthHearts() {
  if (!G.hearts3D) { G.hearts3D = []; return; }
  for (const h of G.hearts3D) G.scene.remove(h.mesh);
  G.hearts3D.length = 0;
}

function updateHealthHearts(dt) {
  if (!G.hearts3D || !G.hearts3D.length) return;
  for (let i = G.hearts3D.length - 1; i >= 0; i--) {
    const h = G.hearts3D[i];
    h.age += dt;
    h.mesh.rotation.y += 3.2 * dt;
    if (h.flyTo) {
      h.flyT = Math.min(1, h.flyT + dt / 0.65);
      const u = h.flyT * h.flyT * (3 - 2 * h.flyT);
      h.x = h.startX + (h.flyTo.x - h.startX) * u;
      h.z = h.startZ + (h.flyTo.z - h.startZ) * u;
      const arcY = Math.sin(u * Math.PI) * 1.45;
      h.mesh.position.set(h.x, 0.52 + arcY, h.z);
      if (h.flyT >= 1) h.flyTo = null;
    } else if (G.portalOpen && h.age > 0.25) {
      const dx = G.playerPos.x - h.x, dz = G.playerPos.z - h.z;
      const dist = Math.hypot(dx, dz) || 1;
      const step = Math.min(dist, 9.5 * dt);
      h.x += (dx / dist) * step;
      h.z += (dz / dist) * step;
      h.mesh.position.set(h.x, 0.52 + Math.sin(h.age * 4.5) * 0.12, h.z);
    } else {
      h.mesh.position.y = 0.52 + Math.sin(h.age * 4.5) * 0.12;
    }
    const d = Math.hypot(G.playerPos.x - h.x, G.playerPos.z - h.z);
    if (d < 0.95) {
      G.scene.remove(h.mesh);
      G.hearts3D.splice(i, 1);
      const heal = Math.max(10, Math.round(G.run.maxHp * 0.20));
      G.run.hp = Math.min(G.run.maxHp, G.run.hp + heal);
      G.hpFlashT = 0.42;
      G.hpFlashColor = '#69f0ae';
      if (typeof spawnFloatingText === 'function') spawnFloatingText(G.playerPos.x, 1.7, G.playerPos.z, `HEAL +${heal} HP`, '#69f0ae', 1.1);
      if (typeof SFX !== 'undefined' && SFX.card) SFX.card();
    }
  }
}
