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

function spawnCoins(x, z, count) {
  if (!SHARED.coinGlowMat && SHARED.glowTex) {
    SHARED.coinGlowMat = new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: 0xffd54f, transparent: true, opacity: 0.45,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
  }
  for (let i = 0; i < count; i++) {
    const grp = new THREE.Group();
    const disc = new THREE.Mesh(SHARED.coinGeo, SHARED.coinMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    grp.add(disc);
    if (SHARED.coinRimGeo) {
      const rim = new THREE.Mesh(SHARED.coinRimGeo, SHARED.coinMat);
      grp.add(rim);
    }
    if (G.gfxUltra !== false && SHARED.coinGlowMat) {
      const sp = new THREE.Sprite(SHARED.coinGlowMat);
      sp.scale.set(0.65, 0.65, 1);
      grp.add(sp);
    }
    grp.position.set(x, 0.45, z);
    G.scene.add(grp);
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.8 + Math.random() * 2.2;
    G.coins3D.push({
      mesh: grp,
      x, y: 0.45, z,
      vx: Math.cos(ang) * spd,
      vy: 3.4 + Math.random() * 1.6,
      vz: Math.sin(ang) * spd,
      val: 1,
      age: 0,
    });
  }
}

function clearCoins() {
  for (const c of G.coins3D) G.scene.remove(c.mesh);
  G.coins3D.length = 0;
}

function updateCoins(dt) {
  const magnetR = (G.stats && G.stats.magnet) ? G.stats.magnet : 2.5;
  for (let i = G.coins3D.length - 1; i >= 0; i--) {
    const c = G.coins3D[i];
    c.age += dt;
    c.mesh.rotation.y += 4.8 * dt;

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

    // Magnetas (kai kambarys išvalytas, pritraukia iš viso kambario!)
    const dx = G.playerPos.x - c.x, dz = G.playerPos.z - c.z;
    const d = Math.hypot(dx, dz);
    const pullR = G.portalOpen ? 30 : magnetR;
    if (c.age > 0.25 && d < pullR) {
      const pullSpd = G.portalOpen ? 12 : 7.5;
      c.x += (dx / (d || 1)) * pullSpd * dt;
      c.z += (dz / (d || 1)) * pullSpd * dt;
    }

    c.mesh.position.set(c.x, c.y + Math.sin(c.age * 5) * 0.05, c.z);

    if (c.age > 0.2 && d < 0.78) {
      G.scene.remove(c.mesh);
      G.coins3D.splice(i, 1);
      G.run.goldEarned += c.val;
      G.save.gold += c.val;
      if (!G.portalOpen && typeof spawnParticles === 'function') {
        spawnParticles(c.x, 0.4, c.z, 0xffe066, 2, 2.0);
      }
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
