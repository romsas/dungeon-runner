'use strict';
/* ============================================================
   js3d/combat.js — Strėlės (multishot, bounce, pierce, crit), priešų kulkos ir žala
   ============================================================ */

function spawnSingleArrow(x, z, ang) {
  const b = new THREE.Group();
  const shaft = new THREE.Mesh(SHARED.arrowShaftGeo, SHARED.arrowShaftMat);
  shaft.rotation.x = Math.PI / 2;
  b.add(shaft);
  const tip = new THREE.Mesh(SHARED.arrowTipGeo, SHARED.arrowTipMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.45;
  b.add(tip);
  for (const rot of [0, Math.PI / 2]) {
    const fletch = new THREE.Mesh(SHARED.fletchGeo, SHARED.fletchMat);
    fletch.rotation.z = rot;
    fletch.position.z = -0.35;
    b.add(fletch);
  }
  const spd = (G.stats && G.stats.arrowSpeed) ? G.stats.arrowSpeed : 14;
  b.position.set(x, 0.85, z);
  G.scene.add(b);
  G.bullets3D.push({
    mesh: b,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    life: 3.0,
    enemy: false,
    bouncesLeft: (G.stats && G.stats.bounce) || 0,
    pierceLeft: (G.stats && G.stats.pierce) || 0,
    hitIds: new Set(),
  });
}

function firePlayerArrow(x, z, ang) {
  const extraFront = (G.stats && G.stats.multishot) || 0;
  const diag = (G.stats && G.stats.diagonal) || 0;

  // Priekinės strėlės (1 + multishot su lengvu poslinkiu šonu)
  const frontCount = 1 + extraFront;
  const perpX = -Math.sin(ang), perpZ = Math.cos(ang);
  for (let i = 0; i < frontCount; i++) {
    const off = (i - (frontCount - 1) / 2) * 0.28;
    const spread = frontCount > 2 ? (i - (frontCount - 1) / 2) * 0.07 : 0;
    spawnSingleArrow(x + perpX * off, z + perpZ * off, ang + spread);
  }
  // Įstrižos strėlės
  for (let d = 1; d <= diag; d++) {
    const a = 0.32 * d;
    spawnSingleArrow(x, z, ang + a);
    spawnSingleArrow(x, z, ang - a);
  }
  if (typeof SFX !== 'undefined') SFX.shoot();
}

function fireEnemyBullet(x, z, ang, speed, isBoss) {
  const spd = speed || 6;
  const b = new THREE.Mesh(
    isBoss ? SHARED.bossBulletGeo : SHARED.enemyBulletGeo,
    isBoss ? SHARED.bossBulletMat : SHARED.enemyBulletMat
  );
  b.position.set(x, 0.55, z);
  G.scene.add(b);
  G.bullets3D.push({
    mesh: b,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    life: isBoss ? 3.2 : 2.0,
    enemy: true,
    dmg: isBoss ? 18 : 8,
  });
}

function damagePlayer(amount) {
  if (G.invulnT > 0 || G.mode !== 'PLAY') return;
  if (G.stats.shield > 0) {
    G.stats.shield--;
    G.invulnT = 0.5;
    spawnParticles(G.playerPos.x, 0.9, G.playerPos.z, 0x40c4ff, 12, 4);
    spawnFloatingText(G.playerPos.x, 1.5, G.playerPos.z, 'SHIELD!', '#40c4ff', 1.0);
    if (typeof SFX !== 'undefined') SFX.hit();
    return;
  }
  const minHp = G.devGodMode ? 1 : 0;
  G.run.hp = Math.max(minHp, G.run.hp - amount);
  G.invulnT = 0.45;
  G.damageFlash = 1.0;
  G.shake = 0.35;
  spawnParticles(G.playerPos.x, 0.8, G.playerPos.z, 0xff5252, 10, 4);
  spawnFloatingText(G.playerPos.x, 1.5, G.playerPos.z, '-' + amount, '#ff5252', 1.05);
  if (typeof SFX !== 'undefined') SFX.hurt();

  if (!G.devGodMode && G.run.hp <= 0) {
    triggerGameOver();
  }
}

function clearBullets() {
  for (const b of G.bullets3D) G.scene.remove(b.mesh);
  G.bullets3D.length = 0;
}

function updateBullets(dt) {
  for (const b of G.bullets3D) {
    const prevX = b.mesh.position.x, prevZ = b.mesh.position.z;
    const nextX = prevX + b.vx * dt, nextZ = prevZ + b.vz * dt;
    b.life -= dt;

    // Sienų kolizija (su atšokimu jei žaidėjas turi Bouncing Arrows)
    let hitWall = segmentHitsWall(prevX, prevZ, nextX, nextZ, 0.12);
    let hitOuterX = Math.abs(nextX) > ROOM_W / 2 - 0.1;
    let hitOuterZ = Math.abs(nextZ) > ROOM_H / 2 - 0.1;

    if (!b.enemy && b.bouncesLeft > 0 && (hitWall || hitOuterX || hitOuterZ)) {
      b.bouncesLeft--;
      if (hitOuterX) b.vx = -b.vx;
      else if (hitOuterZ) b.vz = -b.vz;
      else {
        const hitX = segmentHitsWall(prevX, prevZ, nextX, prevZ, 0.12);
        if (hitX) b.vx = -b.vx; else b.vz = -b.vz;
      }
      spawnParticles(prevX, 0.8, prevZ, 0xffeb3b, 4, 2.5);
      b.mesh.position.x = prevX;
      b.mesh.position.z = prevZ;
      continue;
    }

    if (hitWall || hitOuterX || hitOuterZ) {
      spawnParticles(prevX, 0.75, prevZ, b.enemy ? 0xf06292 : 0xcfd8dc, 3, 2);
      G.scene.remove(b.mesh);
      b.dead = true;
      continue;
    }

    b.mesh.position.x = nextX;
    b.mesh.position.z = nextZ;
    b.mesh.rotation.y = Math.atan2(b.vx, b.vz) + Math.PI;

    if (!b.enemy) {
      for (const e of G.enemies3D) {
        if (e.dead || (e.spawnT !== undefined && e.spawnT < 0.25)) continue;
        if (b.hitIds && b.hitIds.has(e)) continue;
        const dx = nextX - e.x, dz = nextZ - e.z;
        if (Math.hypot(dx, dz) < e.def.r + 0.18) {
          const isCrit = Math.random() < (G.stats.critChance || 0);
          const dmg = (G.stats.dmg || 10) * (isCrit ? 2 : 1);
          const dmgLabel = Math.round(dmg * 10) / 10;
          e.hp -= dmg;
          e.hitT = 0.15;
          if (b.hitIds) b.hitIds.add(e);

          spawnParticles(e.x, 0.7, e.z, isCrit ? 0xffd54f : 0xffffff, isCrit ? 9 : 5, 3.5);
          spawnFloatingText(e.x, 1.35, e.z, isCrit ? `-${dmgLabel}!` : `-${dmgLabel}`, isCrit ? '#ffd54f' : '#ffffff', isCrit ? 1.25 : 0.95);
          if (typeof SFX !== 'undefined') (isCrit ? SFX.crit() : SFX.hit());

          if (e.hp <= 0) {
            e.dead = true;
            G.run.score += e.def.score;
            G.run.kills++;
            spawnParticles(e.x, 0.7, e.z, e.isBoss ? 0xffd54f : 0xff7043, e.isBoss ? 28 : 14, 5.5);
            spawnCoins(e.x, e.z, e.isBoss ? 12 : rndi(1, 3));
            if (G.stats.vampiric > 0) {
              G.run.hp = Math.min(G.run.maxHp, G.run.hp + G.stats.vampiric);
            }
            disposeEnemyMesh(e);
            if (e.isBoss && G.boss === e) G.boss = null;
          }

          if (b.pierceLeft > 0) {
            b.pierceLeft--;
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
        damagePlayer(b.dmg || 8);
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
