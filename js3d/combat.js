'use strict';
/* ============================================================
   js3d/combat.js — Strėlės (multishot, bounce, pierce, crit), priešų kulkos ir žala
   ============================================================ */

function spawnSingleArrow(x, z, ang, dmgMul) {
  const b = new THREE.Group();
  const wId = (G.stats && G.stats.weaponId) || 'crossbow';
  let tipMat = SHARED.arrowTipMat;
  let trailMat = SHARED.fletchMat;
  let glowCol = 0x40c4ff;
  if (G.stats && SHARED.elemArrowMats) {
    if (G.stats.lightningLv > 0) { tipMat = SHARED.elemArrowMats.lightning.tip; trailMat = SHARED.elemArrowMats.lightning.trail; glowCol = 0xffea00; }
    else if (G.stats.fireLv > 0) { tipMat = SHARED.elemArrowMats.fire.tip; trailMat = SHARED.elemArrowMats.fire.trail; glowCol = 0xff6d00; }
    else if (G.stats.frostLv > 0) { tipMat = SHARED.elemArrowMats.frost.tip; trailMat = SHARED.elemArrowMats.frost.trail; glowCol = 0x00e5ff; }
    else if (G.stats.poisonLv > 0) { tipMat = SHARED.elemArrowMats.poison.tip; trailMat = SHARED.elemArrowMats.poison.trail; glowCol = 0x76ff03; }
  }
  if (wId === 'magic_staff' && SHARED.staffProjGeo && SHARED.staffProjMat) {
    b.add(new THREE.Mesh(SHARED.staffProjGeo, SHARED.staffProjMat));
    glowCol = 0xb388ff;
    if (G.gfxUltra !== false && typeof getArrowGlowMat === 'function') {
      const gm = getArrowGlowMat(glowCol);
      if (gm) {
        const sp = new THREE.Sprite(gm);
        sp.scale.set(0.85, 0.85, 1);
        b.add(sp);
      }
    }
  } else if (wId === 'boomerang' && SHARED.boomGeo && SHARED.boomMat) {
    const disc = new THREE.Mesh(SHARED.boomGeo, SHARED.boomMat);
    disc.rotation.x = Math.PI / 2;
    disc.scale.setScalar(1.15);
    b.add(disc);
    glowCol = 0x00e5ff;
    if (G.gfxUltra !== false && typeof getArrowGlowMat === 'function') {
      const gm = getArrowGlowMat(glowCol);
      if (gm) {
        const sp = new THREE.Sprite(gm);
        sp.scale.set(0.75, 0.75, 1);
        b.add(sp);
      }
    }
  } else {
    const kkArrow = (typeof cloneDungeonProp === 'function') ? cloneDungeonProp('arrow') : null;
    if (kkArrow) {
      kkArrow.rotation.x = Math.PI / 2;
      kkArrow.scale.setScalar(wId === 'heavy_bow' ? 1.38 : 1.18);
      b.add(kkArrow);
    } else {
      const shaft = new THREE.Mesh(SHARED.arrowShaftGeo, SHARED.arrowShaftMat);
      shaft.rotation.x = Math.PI / 2;
      b.add(shaft);
      for (const rot of [0, Math.PI / 2]) {
        const fletch = new THREE.Mesh(SHARED.fletchGeo, trailMat);
        fletch.rotation.z = rot;
        fletch.position.z = -0.35;
        b.add(fletch);
      }
    }
    const tip = new THREE.Mesh(SHARED.arrowTipGeo, tipMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.46;
    b.add(tip);
    // Ilga švytinti strėlės uodega (Ribbon Trail) + šviesos aureolė
    const ribbon = new THREE.Mesh(SHARED.fletchGeo, trailMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.scale.set(wId === 'heavy_bow' ? 1.1 : 0.85, wId === 'heavy_bow' ? 2.6 : 2.3, 1);
    ribbon.position.z = -0.82;
    b.add(ribbon);
    if (G.gfxUltra !== false && typeof getArrowGlowMat === 'function') {
      const glowMat = getArrowGlowMat(glowCol);
      if (glowMat) {
        const sp = new THREE.Sprite(glowMat);
        sp.position.z = 0.35;
        sp.scale.set(0.55, 0.55, 1);
        b.add(sp);
      }
    }
  }
  const spd = (G.stats && G.stats.arrowSpeed) ? G.stats.arrowSpeed : 14;
  const boomLv = (G.stats && G.stats.boomRangeLv) || 0;
  b.position.set(x, 0.85, z);
  G.scene.add(b);
  G.bullets3D.push({
    mesh: b,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    life: wId === 'boomerang' ? (3.0 + boomLv * 0.65) : 3.0,
    enemy: false,
    weaponId: wId,
    weaponHoming: !!(G.stats && G.stats.weaponHoming),
    playerBoomerang: !!(G.stats && G.stats.weaponBoomerang),
    boomDist: 8.5 * (1 + 0.30 * boomLv),
    traveled: 0,
    returning: false,
    dmgMul: dmgMul != null ? dmgMul : 1.0,
    bouncesLeft: (G.stats && G.stats.bounce) || 0,
    pierceLeft: (G.stats && G.stats.pierce) || 0,
    chaosStacks: 0,
    hitIds: new Set(),
  });
}

function fireParallelArrows(x, z, ang, count, dmgMul) {
  const perpX = -Math.sin(ang), perpZ = Math.cos(ang);
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 0.26;
    spawnSingleArrow(x + perpX * off, z + perpZ * off, ang, dmgMul);
  }
}

function firePlayerVolley(px, pz, a0) {
  const count = 1 + ((G.stats && G.stats.multishot) || 0);
  const diag = (G.stats && G.stats.diagonal) || 0;
  fireParallelArrows(px, pz, a0, count, 1.0);
  for (let d = 1; d <= diag; d++) {
    const da = 0.34 * d;
    // Įstrižos strėlės daro 75% pagrindinės strėlės žalos (Archero balansas)
    fireParallelArrows(px, pz, a0 + da, count, 0.75);
    fireParallelArrows(px, pz, a0 - da, count, 0.75);
  }
  if (typeof spawnMuzzleFlash === 'function') {
    const mCol = (G.stats && G.stats.lightningLv > 0) ? 0xffea00
      : (G.stats && G.stats.fireLv > 0) ? 0xff6d00
      : (G.stats && G.stats.frostLv > 0) ? 0x00e5ff
      : (G.stats && G.stats.poisonLv > 0) ? 0x76ff03 : 0x80d8ff;
    spawnMuzzleFlash(px + Math.cos(a0) * 0.55, pz + Math.sin(a0) * 0.55, mCol);
  }
  if (typeof SFX !== 'undefined') SFX.shoot();
}

function firePlayerArrow(x, z, ang) {
  const burstExtra = (G.stats && G.stats.burst) || 0;
  firePlayerVolley(x, z, ang);
  // Burst (viena paskui kitą per 0.085 s ta pačia kryptimi per dt laikmačius)
  for (let b = 1; b <= burstExtra; b++) {
    G.pendingVolleys.push({ delay: b * 0.085, ang });
  }
  // Crossbow Double Bolt (Common weapon card)
  const dbLv = (G.stats && G.stats.crossbowDoubleLv) || 0;
  if (dbLv > 0) {
    G.stats.shotCounter = (G.stats.shotCounter || 0) + 1;
    const every = Math.max(2, 5 - dbLv);
    if (G.stats.shotCounter % every === 0) {
      G.pendingVolleys.push({ delay: (burstExtra + 1) * 0.09, ang });
    }
  }
}

const PROJ_TRAIL_COLORS = {
  venom: 0x76ff03,
  fire: 0xff6d00,
  bomb: 0xff5722,
  ice: 0x80deea,
  spore: 0xe040fb,
  void: 0xb388ff,
  bone: 0xffd54f,
  default: 0xf06292,
};

function buildEnemyProjectileMesh(style, isBoss) {
  const s = isBoss ? 1.32 : 1.0;
  const g = new THREE.Group();
  const P = SHARED.proj;

  if (style === 'venom') {
    const drop = new THREE.Mesh(P.venomGeo, P.venomMat);
    drop.scale.set(0.85, 0.85, 1.45);
    g.add(drop);
  } else if (style === 'fire') {
    g.add(new THREE.Mesh(P.fireCoreGeo, P.fireCoreMat));
    g.add(new THREE.Mesh(P.fireAuraGeo, P.fireAuraMat));
  } else if (style === 'bomb') {
    g.add(new THREE.Mesh(P.bombGeo, P.bombMat));
    g.add(new THREE.Mesh(P.fireAuraGeo, P.fireAuraMat));
  } else if (style === 'ice') {
    const shard = new THREE.Mesh(P.iceGeo, P.iceMat);
    shard.rotation.x = Math.PI / 2;
    g.add(shard);
  } else if (style === 'spore') {
    g.add(new THREE.Mesh(P.sporeGeo, P.sporeMat));
  } else if (style === 'void') {
    g.add(new THREE.Mesh(P.voidGeo, P.voidMat));
    const ring = new THREE.Mesh(P.voidRingGeo, P.voidRingMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  } else if (style === 'bone') {
    const shaft = new THREE.Mesh(P.boneGeo, P.boneMat);
    shaft.rotation.z = Math.PI / 2;
    g.add(shaft);
  } else {
    g.add(new THREE.Mesh(
      isBoss ? SHARED.bossBulletGeo : SHARED.enemyBulletGeo,
      isBoss ? SHARED.bossBulletMat : SHARED.enemyBulletMat
    ));
  }
  g.scale.setScalar(s);
  return g;
}

function fireEnemyBullet(x, z, ang, speed, isBoss, style, opts) {
  const o = opts || {};
  const spd = speed || 6;
  const st = style || 'default';
  const b = buildEnemyProjectileMesh(st, isBoss);
  const mx = x + Math.cos(ang) * 0.35;
  const mz = z + Math.sin(ang) * 0.35;
  b.position.set(mx, 0.58, mz);
  G.scene.add(b);
  const trailHex = PROJ_TRAIL_COLORS[st] || PROJ_TRAIL_COLORS.default;
  spawnParticles(mx, 0.58, mz, trailHex, isBoss ? 4 : 3, 2.4);
  // Automatiškai priskiriam šaudantį savininką (kad Thorns grąžintų žalą ir šaudantiems!)
  let shooter = o.owner || null;
  if (!shooter && G.enemies3D && G.enemies3D.length) {
    let bestD = 1.6;
    for (const en of G.enemies3D) {
      if (en.dead) continue;
      const ed = Math.hypot(en.x - x, en.z - z);
      if (ed < bestD) { bestD = ed; shooter = en; }
    }
  }
  G.bullets3D.push({
    mesh: b,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    life: o.life || (isBoss ? 3.5 : 2.6),
    enemy: true,
    dmg: o.dmg || (isBoss ? 18 : 8),
    style: st,
    trailHex,
    trailT: 0,
    age: 0,
    homingTurn: o.homingTurn || 0,
    bouncesLeft: o.bouncesLeft || 0,
    splitAfter: o.splitAfter || 0,
    boomerangDist: o.boomerangDist || 0,
    boomerangOwner: o.owner || null,
    owner: shooter,
    traveled: 0,
    returning: false,
  });
}

function damagePlayer(amount, attacker) {
  if (G.invulnT > 0 || G.mode !== 'PLAY') return;
  // Dodge Master
  if (G.stats && G.stats.dodgeChance > 0 && Math.random() < G.stats.dodgeChance) {
    G.invulnT = 0.45;
    spawnParticles(G.playerPos.x, 0.9, G.playerPos.z, 0x80d8ff, 8, 3.5);
    spawnFloatingText(G.playerPos.x, 1.5, G.playerPos.z, 'DODGE!', '#80d8ff', 1.0);
    return;
  }
  if (G.stats.shield > 0) {
    G.stats.shield--;
    G.invulnT = 0.5;
    spawnParticles(G.playerPos.x, 0.9, G.playerPos.z, 0x40c4ff, 12, 4);
    spawnFloatingText(G.playerPos.x, 1.5, G.playerPos.z, 'SHIELD!', '#40c4ff', 1.0);
    G.hpFlashT = 0.32;
    G.hpFlashColor = '#40c4ff';
    if (typeof SFX !== 'undefined') SFX.hit();
    return;
  }
  const minHp = G.devGodMode ? 1 : 0;
  G.roomTookDamage = true;
  G.run.hp = Math.max(minHp, G.run.hp - amount);
  G.invulnT = 0.45;
  G.damageFlash = 1.0;
  G.shake = 0.35;
  spawnParticles(G.playerPos.x, 0.8, G.playerPos.z, 0xff5252, 10, 4);
  if (typeof SFX !== 'undefined') SFX.hurt();

  // Thorns Armor: grąžina žalą tiek arti esantiems melee, tiek toli esantiems šaudantiems!
  if (G.stats && G.stats.thornsLv > 0) {
    const tDmg = 20 * G.stats.thornsLv;
    const hitSet = new Set();
    for (const e of G.enemies3D) {
      if (e.dead) continue;
      if (Math.hypot(e.x - G.playerPos.x, e.z - G.playerPos.z) < 2.6 + e.def.r) {
        hitSet.add(e);
        applyEnemyDamage(e, tDmg, false, 0x76ff03);
      }
    }
    let rangedTarget = (attacker && !attacker.dead) ? attacker : null;
    if (!rangedTarget && hitSet.size === 0) {
      if (G.boss && !G.boss.dead) {
        rangedTarget = G.boss;
      } else {
        let bestD = 1e9;
        for (const e of G.enemies3D) {
          if (e.dead) continue;
          const ed = Math.hypot(e.x - G.playerPos.x, e.z - G.playerPos.z);
          if (ed < bestD) { bestD = ed; rangedTarget = e; }
        }
      }
    }
    if (rangedTarget && !rangedTarget.dead && !hitSet.has(rangedTarget)) {
      if (typeof spawnLightningArc === 'function') {
        spawnLightningArc(G.playerPos.x, G.playerPos.z, rangedTarget.x, rangedTarget.z);
      }
      applyEnemyDamage(rangedTarget, tDmg, false, 0x76ff03);
    }
  }

  if (!G.devGodMode && G.run.hp <= 0) {
    if (!G.run.reviveUsed && G.save.meta && G.save.meta.revive > 0) {
      G.run.reviveUsed = true;
      G.run.hp = Math.max(1, Math.round(G.run.maxHp * 0.5));
      G.invulnT = 2.2;
      G.hpFlashT = 0.6;
      G.hpFlashColor = '#ffd54a';
      G.shake = 0.5;
      for (let i = G.bullets3D.length - 1; i >= 0; i--) {
        if (G.bullets3D[i].enemy) {
          G.scene.remove(G.bullets3D[i].mesh);
          G.bullets3D.splice(i, 1);
        }
      }
      for (const e of G.enemies3D) {
        if (e.dead || e.isBoss) continue;
        const dx = e.x - G.playerPos.x, dz = e.z - G.playerPos.z;
        const d = Math.hypot(dx, dz) || 1;
        e.x = clamp(e.x + (dx / d) * 3.2, -ROOM_W / 2 + 0.8, ROOM_W / 2 - 0.8);
        e.z = clamp(e.z + (dz / d) * 3.2, -ROOM_H / 2 + 1.0, ROOM_H / 2 - 1.0);
        const isFlyer = e.def && (e.def.ai === 'fly_chase' || e.def.ai === 'blink_shooter' || e.def.ai === 'spiral_shooter' || e.def.ai === 'homing_blink');
        if (typeof resolveCircleObstacles === 'function') resolveCircleObstacles(e, e.def.r, isFlyer);
      }
      if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(G.playerPos.x, G.playerPos.z, 5.5, 0xffd54a);
      spawnParticles(G.playerPos.x, 0.9, G.playerPos.z, 0xffd54a, 24, 5.5);
      if (typeof spawnFloatingText === 'function') spawnFloatingText(G.playerPos.x, 2.0, G.playerPos.z, 'SECOND CHANCE!', '#ffd54a', 1.3);
      if (typeof SFX !== 'undefined' && SFX.victory) SFX.victory();
      return;
    }
    triggerGameOver();
  }
}

function applyEnemyDamage(e, dmg, isCrit, fxColor) {
  if (!e || e.dead || e.invuln) return;
  if (e.eliteShields > 0) {
    e.eliteShields--;
    spawnParticles(e.x, 0.85, e.z, 0x40c4ff, 8, 3.6);
    if (typeof SFX !== 'undefined') SFX.hit();
    return;
  }
  if (isCrit && G.save && G.save.stats) {
    G.save.stats.maxCrit = Math.max(G.save.stats.maxCrit || 0, Math.round(dmg));
  }
  e.hp -= dmg;
  e.hitT = 0.14;
  if (typeof triggerEntityHitFlash === 'function') triggerEntityHitFlash(e);
  if (isCrit) G.shake = Math.max(G.shake, 0.10);
  if (fxColor) spawnParticles(e.x, 0.7, e.z, fxColor, isCrit ? 11 : 4, isCrit ? 4.2 : 3.2);
  if (e.hp <= 0) {
    e.dead = true;
    // Combo sistema (+10% taškų už stacką ir +1 aukso kas 3-ą combo nužudymą!)
    G.run.combo = (G.run.combo || 0) + 1;
    G.run.comboT = 3.2;
    const comboMul = G.run.combo >= 2 ? (1 + Math.min(1.0, (G.run.combo - 1) * 0.10)) : 1.0;
    G.run.score += Math.round(e.def.score * comboMul);
    G.run.kills++;
    if (G.run.combo >= 3 && G.run.combo % 3 === 0) {
      G.run.goldEarned += 1;
      G.save.gold += 1;
    }
    if (G.save && G.save.stats) {
      G.save.stats.kills = (G.save.stats.kills || 0) + 1;
      if (e.isBoss) G.save.stats.bossKills = (G.save.stats.bossKills || 0) + 1;
    }
    spawnParticles(e.x, 0.7, e.z, e.isBoss ? 0xffd54f : 0xff7043, e.isBoss ? 34 : 14, 5.8);
    if (e.isBoss && typeof spawnShockwaveRing === 'function') {
      spawnShockwaveRing(e.x, e.z, 5.2, 0xffd54f);
      G.shake = Math.max(G.shake, 0.42);
    }
    const baseCoins = e.isBoss ? 12 : (e.isElite ? rndi(5, 8) : rndi(1, 3));
    const coinCount = Math.max(1, Math.round(baseCoins * ((G.stats && G.stats.goldMul) || 1.0)));
    spawnCoins(e.x, e.z, coinCount);
    if (e.isElite) {
      if (typeof spawnHealthHeart === 'function') spawnHealthHeart(e.x, e.z);
      if (e.eliteAffix === 'splitter' && typeof spawnMinionAt === 'function') {
        for (const ox of [-0.65, 0.65]) {
          spawnMinionAt(e.def.type, clamp(e.x + ox, -ROOM_W / 2 + 1.0, ROOM_W / 2 - 1.0), e.z, { isMiniSplit: true });
        }
      }
    }
    if (G.stats.vampiric > 0) {
      G.run.hp = Math.min(G.run.maxHp, G.run.hp + G.stats.vampiric);
      G.hpFlashT = 0.28;
      G.hpFlashColor = '#69f0ae';
    }
    if (typeof hasSynergy === 'function' && hasSynergy('soul_leech') && e.poisonDps > 0) {
      G.run.hp = Math.min(G.run.maxHp, G.run.hp + 6);
      G.hpFlashT = 0.32;
      G.hpFlashColor = '#76ff03';
    }
    if (typeof spawnDeathEffect === 'function') spawnDeathEffect(e);
    else disposeEnemyMesh(e);
    if (e.isBoss) {
      G.hitStopT = 0.05;
      if (G.boss === e) G.boss = null;
    }
  }
}

function clearBullets() {
  for (const b of G.bullets3D) G.scene.remove(b.mesh);
  G.bullets3D.length = 0;
  if (G.pendingVolleys) G.pendingVolleys.length = 0;
}

function updateBullets(dt) {
  if (G.pendingVolleys && G.pendingVolleys.length > 0) {
    for (let i = G.pendingVolleys.length - 1; i >= 0; i--) {
      const pv = G.pendingVolleys[i];
      pv.delay -= dt;
      if (pv.delay <= 0) {
        G.pendingVolleys.splice(i, 1);
        if (G.mode === 'PLAY') {
          const aimA = (G.targetEnemy && !G.targetEnemy.dead)
            ? Math.atan2(G.targetEnemy.z - G.playerPos.z, G.targetEnemy.x - G.playerPos.x)
            : pv.ang;
          firePlayerVolley(G.playerPos.x, G.playerPos.z, aimA);
        }
      }
    }
  }
  for (const b of G.bullets3D) {
    const prevX = b.mesh.position.x, prevZ = b.mesh.position.z;
    // Homing Arrows / Magic Staff: sklandus sukimas lanku link artimiausio dar nepataikyto priešo
    if (!b.enemy && ((G.stats && G.stats.homing > 0) || b.weaponHoming)) {
      const curveLv = (G.stats && G.stats.staffCurveLv) || 0;
      let best = null, bestD = 12 + curveLv * 3;
      for (const e of G.enemies3D) {
        if (e.dead || (e.spawnT !== undefined && e.spawnT < 0.25)) continue;
        if (b.hitIds && b.hitIds.has(e)) continue;
        const d = Math.hypot(e.x - prevX, e.z - prevZ);
        if (d < bestD && !segmentHitsWall(prevX, prevZ, e.x, e.z, 0.12)) {
          bestD = d; best = e;
        }
      }
      if (best) {
        const curAng = Math.atan2(b.vz, b.vx);
        const wantAng = Math.atan2(best.z - prevZ, best.x - prevX);
        const diff = Math.atan2(Math.sin(wantAng - curAng), Math.cos(wantAng - curAng));
        const baseTurn = (G.stats.homing > 0 ? (2.6 + G.stats.homing * 1.4) : 3.2);
        const maxTurn = baseTurn * (1 + 0.45 * curveLv) * dt;
        const newAng = curAng + clamp(diff, -maxTurn, maxTurn);
        const spd = Math.hypot(b.vx, b.vz);
        b.vx = Math.cos(newAng) * spd;
        b.vz = Math.sin(newAng) * spd;
        b.trailT = (b.trailT || 0) + dt;
        if (b.trailT >= 0.06) {
          b.trailT = 0;
          spawnParticles(prevX, 0.82, prevZ, b.weaponId === 'magic_staff' ? 0xb388ff : 0x40c4ff, 1, 0.7);
        }
      }
    }
    // Žaidėjo Boomerang: nuskrenda boomDist ir grįžta atgal pro priešus!
    if (!b.enemy && b.playerBoomerang) {
      b.traveled = (b.traveled || 0) + Math.hypot(b.vx * dt, b.vz * dt);
      b.mesh.rotation.y += 16 * dt;
      if (!b.returning && b.traveled >= (b.boomDist || 8.5)) {
        b.returning = true;
        if (b.hitIds) b.hitIds.clear();
      }
      if (b.returning) {
        const dxp = G.playerPos.x - prevX, dzp = G.playerPos.z - prevZ;
        const backAng = Math.atan2(dzp, dxp);
        const spd = Math.hypot(b.vx, b.vz);
        b.vx = Math.cos(backAng) * spd;
        b.vz = Math.sin(backAng) * spd;
        if (Math.hypot(dxp, dzp) < 0.85) {
          G.scene.remove(b.mesh);
          b.dead = true;
          continue;
        }
      }
    }
    // Priešo lėtai sekantis šūvis (homingTurn — labai lėtas, lengvai išvengiamas lankas)
    if (b.enemy && b.homingTurn > 0) {
      const curAng = Math.atan2(b.vz, b.vx);
      const wantAng = Math.atan2(G.playerPos.z - prevZ, G.playerPos.x - prevX);
      const diff = Math.atan2(Math.sin(wantAng - curAng), Math.cos(wantAng - curAng));
      const maxT = b.homingTurn * dt;
      const newAng = curAng + clamp(diff, -maxT, maxT);
      const spd = Math.hypot(b.vx, b.vz);
      b.vx = Math.cos(newAng) * spd;
      b.vz = Math.sin(newAng) * spd;
    }

    // Bumeranginis kaulas (Bone King): nuskrenda boomerangDist ir grįžta pas bosą
    if (b.enemy && b.boomerangDist > 0) {
      const stepD = Math.hypot(b.vx * dt, b.vz * dt);
      b.traveled += stepD;
      if (!b.returning && b.traveled >= b.boomerangDist) {
        b.returning = true;
      }
      if (b.returning && b.boomerangOwner && !b.boomerangOwner.dead) {
        const tx = b.boomerangOwner.x, tz = b.boomerangOwner.z;
        const backAng = Math.atan2(tz - prevZ, tx - prevX);
        const spd = Math.hypot(b.vx, b.vz);
        b.vx = Math.cos(backAng) * spd;
        b.vz = Math.sin(backAng) * spd;
        if (Math.hypot(tx - prevX, tz - prevZ) < 0.9) {
          G.scene.remove(b.mesh);
          b.dead = true;
          continue;
        }
      }
    }

    const nextX = prevX + b.vx * dt, nextZ = prevZ + b.vz * dt;
    b.life -= dt;

    // Sprogstanti bomba (Magma Bomber / Magma Golem): subyra į 6 kibirkštis ratu
    function explodeBombAt(ex, ez) {
      spawnParticles(ex, 0.65, ez, 0xff5722, 14, 4.5);
      for (let k = 0; k < 6; k++) {
        fireEnemyBullet(ex, ez, (k * Math.PI * 2) / 6, 5.2, false, 'fire', { life: 1.4, dmg: 8 });
      }
    }
    if (b.enemy && b.splitAfter > 0 && (b.age || 0) >= b.splitAfter) {
      explodeBombAt(prevX, prevZ);
      G.scene.remove(b.mesh);
      b.dead = true;
      continue;
    }

    // Sienų kolizija (su atšokimu tiek žaidėjo Bouncing Arrows, tiek priešo Cryo Archer / Ice Titan!)
    let hitWall = !b.returning && segmentHitsWall(prevX, prevZ, nextX, nextZ, 0.12);
    let hitOuterX = Math.abs(nextX) > ROOM_W / 2 - 0.1;
    let hitOuterZ = Math.abs(nextZ) > ROOM_H / 2 - 0.1;

    if (b.bouncesLeft > 0 && (hitWall || hitOuterX || hitOuterZ)) {
      b.bouncesLeft--;
      if (!b.enemy) b.chaosStacks = Math.min(4, (b.chaosStacks || 0) + 1);
      if (hitOuterX) b.vx = -b.vx;
      else if (hitOuterZ) b.vz = -b.vz;
      else {
        const hitX = segmentHitsWall(prevX, prevZ, nextX, prevZ, 0.12);
        if (hitX) b.vx = -b.vx; else b.vz = -b.vz;
      }
      spawnParticles(prevX, 0.8, prevZ, b.enemy ? 0x80deea : 0xffeb3b, 5, 2.8);
      b.mesh.position.x = prevX;
      b.mesh.position.z = prevZ;
      continue;
    }

    if (hitWall || hitOuterX || hitOuterZ) {
      if (!b.enemy && b.playerBoomerang && !b.returning) {
        b.returning = true;
        if (b.hitIds) b.hitIds.clear();
        spawnParticles(prevX, 0.8, prevZ, 0x80deea, 4, 2.5);
        b.mesh.position.x = prevX;
        b.mesh.position.z = prevZ;
        continue;
      }
      if (b.enemy && b.splitAfter > 0) explodeBombAt(prevX, prevZ);
      else spawnParticles(prevX, 0.75, prevZ, b.enemy ? (b.trailHex || 0xf06292) : 0xcfd8dc, 3, 2);
      G.scene.remove(b.mesh);
      b.dead = true;
      continue;
    }

    b.mesh.position.x = nextX;
    b.mesh.position.z = nextZ;
    b.age = (b.age || 0) + dt;
    if (b.enemy) {
      if (b.style === 'bone' || b.style === 'fire' || b.style === 'spore') {
        b.mesh.rotation.y += 10 * dt;
        b.mesh.rotation.x += 5 * dt;
      } else if (b.style === 'void') {
        b.mesh.rotation.y += 8 * dt;
        b.mesh.rotation.z += 4 * dt;
      } else {
        b.mesh.rotation.y = Math.atan2(b.vx, b.vz);
      }
      b.trailT = (b.trailT || 0) + dt;
      if (b.trailT >= 0.08) {
        b.trailT = 0;
        spawnParticles(nextX, 0.55, nextZ, b.trailHex || 0xf06292, 1, 0.9);
      }
    } else if (!b.playerBoomerang) {
      b.mesh.rotation.y = Math.atan2(b.vx, b.vz) + Math.PI;
    }

    if (!b.enemy) {
      for (const e of G.enemies3D) {
        if (e.dead || (e.spawnT !== undefined && e.spawnT < 0.25)) continue;
        if (b.hitIds && b.hitIds.has(e)) continue;
        const dx = nextX - e.x, dz = nextZ - e.z;
        if (Math.hypot(dx, dz) < e.def.r + 0.18) {
          const bonusCrit = (typeof hasSynergy === 'function' && hasSynergy('soul_leech') && e.poisonDps > 0) ? 0.15 : 0;
          const isCrit = Math.random() < ((G.stats.critChance || 0) + bonusCrit);
          const critMul = 1.5 + 0.35 * ((G.stats && G.stats.heavyCritLv) || 0);
          let dmg = (G.stats.dmg || 10) * (b.dmgMul != null ? b.dmgMul : 1.0) * (isCrit ? critMul : 1);
          // Bone Shielder priekinio skydo blokas (-50% žalos iš priekio!)
          if (e.def && e.def.ai === 'shield_advance' && e.faceAng !== undefined) {
            const blen = Math.hypot(b.vx, b.vz) || 1;
            const dot = (b.vx / blen) * Math.cos(e.faceAng) + (b.vz / blen) * Math.sin(e.faceAng);
            if (dot < -0.25) {
              dmg *= 0.5;
              spawnParticles(nextX, 0.8, nextZ, 0xcfd8dc, 5, 3.0);
            }
          }
          // Chaos Ricochet synergy (+20% DMG per bounce/pierce)
          if (typeof hasSynergy === 'function' && hasSynergy('chaos_ricochet') && b.chaosStacks > 0) {
            dmg *= 1 + 0.20 * b.chaosStacks;
          }
          // Superconduct synergy bonus on chilled target
          if (typeof hasSynergy === 'function' && hasSynergy('superconduct') && e.frostT > 0) {
            dmg *= 1.15;
          }
          // Sniper Focus (+15% per stack if > 6 units from player)
          if (G.stats.sniperLv > 0 && Math.hypot(e.x - G.playerPos.x, e.z - G.playerPos.z) > 6.0) {
            dmg *= 1 + 0.15 * G.stats.sniperLv;
          }
          // Executioner (+22% per stack if enemy < 35% HP)
          if (G.stats.execLv > 0 && e.hp / e.maxHp < 0.35) {
            dmg *= 1 + 0.22 * G.stats.execLv;
          }
          if (b.hitIds) b.hitIds.add(e);

          // Elementinių efektų pritaikymo funkcija (naudoja ir tiesioginis šūvis, ir Chain Lightning!)
          const applyElementsTo = (target) => {
            if (!target || target.dead) return;
            if (G.stats.fireLv > 0) {
              target.burnT = 2.5;
              target.burnDps = (G.stats.dmg || 10) * 0.12 * G.stats.fireLv;
            }
            if (G.stats.frostLv > 0) {
              target.frostT = 2.6;
              target.frostSlow = G.stats.frostLv >= 2 ? 0.52 : 0.32;
            }
            if (G.stats.poisonLv > 0) {
              target.poisonDps = Math.max(target.poisonDps || 0, (G.stats.dmg || 10) * 0.08 * G.stats.poisonLv);
            }
          };

          applyElementsTo(e);
          applyEnemyDamage(e, dmg, isCrit, isCrit ? 0xffd54f : 0xffffff);
          if (typeof SFX !== 'undefined') (isCrit ? SFX.crit() : SFX.hit());

          // Wind Knockback (Epic, max 3 levels: ant bosų veikia TIK nuo 3 lygio ir labai silpnai!)
          if (G.stats.knockbackLv > 0 && !e.dead) {
            const push = e.isBoss ? (G.stats.knockbackLv >= 3 ? 0.14 : 0) : (0.45 * G.stats.knockbackLv);
            if (push > 0) {
              const blen = Math.hypot(b.vx, b.vz) || 1;
              e.x = clamp(e.x + (b.vx / blen) * push, -ROOM_W / 2 + 0.8, ROOM_W / 2 - 0.8);
              e.z = clamp(e.z + (b.vz / blen) * push, -ROOM_H / 2 + 1.0, ROOM_H / 2 - 1.0);
              const isFlyer = e.def && (e.def.ai === 'fly_chase' || e.def.ai === 'blink_shooter' || e.def.ai === 'spiral_shooter' || e.def.ai === 'homing_blink');
              resolveCircleObstacles(e, e.def.r, isFlyer);
              spawnParticles(e.x, 0.6, e.z, 0xb2ebf2, 4, 2.5);
            }
          }

          // Chain Lightning (Epic: kerta PER VISĄ ŽEMĖLAPĮ artimiausiems 1-2 priešams + PERDUODA elementus!)
          if (G.stats.lightningLv > 0) {
            const hasSuper = typeof hasSynergy === 'function' && hasSynergy('superconduct');
            const candidates = G.enemies3D
              .filter((other) => other !== e && !other.dead && other.spawnT >= 0.25)
              .sort((a, c) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(c.x - e.x, c.z - e.z));
            const maxChains = Math.min(G.stats.lightningLv + (hasSuper ? 1 : 0), candidates.length);
            for (let ci = 0; ci < maxChains; ci++) {
              const other = candidates[ci];
              if (typeof spawnLightningArc === 'function') spawnLightningArc(e.x, e.z, other.x, other.z);
              applyElementsTo(other);
              const chainMul = (hasSuper && (other.frostT > 0 || e.frostT > 0)) ? 0.40 : 0.28;
              applyEnemyDamage(other, dmg * chainMul, false, 0x00e5ff);
            }
          }

          // Explosive Arrows (Epic, small AoE splash 30% DMG + 3D shockwave ring!)
          if (G.stats.explosiveLv > 0) {
            const hasInferno = typeof hasSynergy === 'function' && hasSynergy('inferno_blast');
            spawnParticles(e.x, 0.6, e.z, 0xff6d00, 10, 4.5);
            if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(e.x, e.z, 2.8, 0xff6d00);
            if (typeof spawnGroundDecal === 'function') spawnGroundDecal(e.x, e.z, 1.35, 0x1a0d08, 4.5);
            for (const other of G.enemies3D) {
              if (other === e || other.dead || other.spawnT < 0.25) continue;
              if (Math.hypot(other.x - e.x, other.z - e.z) < 1.6 + other.def.r) {
                if (hasInferno) applyElementsTo(other);
                applyEnemyDamage(other, dmg * (hasInferno ? 0.45 : 0.30), false, 0xff9100);
              }
            }
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft--;
            b.chaosStacks = Math.min(4, (b.chaosStacks || 0) + 1);
          } else {
            b.dead = true;
            G.scene.remove(b.mesh);
            break;
          }
        }
      }
    } else {
      if (Math.hypot(nextX - G.playerPos.x, nextZ - G.playerPos.z) < 0.52) {
        b.dead = true;
        G.scene.remove(b.mesh);
        damagePlayer(b.dmg || 8, b.owner || null);
      }
    }

    if (b.life <= 0) {
      G.scene.remove(b.mesh);
      b.dead = true;
    }
  }

  for (let i = G.bullets3D.length - 1; i >= 0; i--) {
    if (G.bullets3D[i].dead) G.bullets3D.splice(i, 1);
  }
}
