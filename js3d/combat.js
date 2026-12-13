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

function fireParallelArrows(x, z, ang, count) {
  const perpX = -Math.sin(ang), perpZ = Math.cos(ang);
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 0.26;
    spawnSingleArrow(x + perpX * off, z + perpZ * off, ang);
  }
}

function firePlayerArrow(x, z, ang) {
  const count = 1 + ((G.stats && G.stats.multishot) || 0);
  const diag = (G.stats && G.stats.diagonal) || 0;
  const burstExtra = (G.stats && G.stats.burst) || 0;

  function fireVolley(px, pz, a0) {
    fireParallelArrows(px, pz, a0, count);
    for (let d = 1; d <= diag; d++) {
      const da = 0.34 * d;
      fireParallelArrows(px, pz, a0 + da, count);
      fireParallelArrows(px, pz, a0 - da, count);
    }
    if (typeof SFX !== 'undefined') SFX.shoot();
  }

  fireVolley(x, z, ang);
  // Burst (viena paskui kitą per 0.085 s ta pačia kryptimi)
  for (let b = 1; b <= burstExtra; b++) {
    setTimeout(() => {
      if (G.mode !== 'PLAY') return;
      const aimA = (G.targetEnemy && !G.targetEnemy.dead)
        ? Math.atan2(G.targetEnemy.z - G.playerPos.z, G.targetEnemy.x - G.playerPos.x)
        : ang;
      fireVolley(G.playerPos.x, G.playerPos.z, aimA);
    }, b * 85);
  }
}

const PROJ_TRAIL_COLORS = {
  venom: 0x76ff03,
  fire: 0xff6d00,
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
    drop.scale.set(0.85, 0.85, 1.45); // ištęstas spjūvio lašas
    g.add(drop);
  } else if (style === 'fire') {
    g.add(new THREE.Mesh(P.fireCoreGeo, P.fireCoreMat));
    g.add(new THREE.Mesh(P.fireAuraGeo, P.fireAuraMat));
  } else if (style === 'ice') {
    const shard = new THREE.Mesh(P.iceGeo, P.iceMat);
    shard.rotation.x = Math.PI / 2; // smaigalys į priekį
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

function fireEnemyBullet(x, z, ang, speed, isBoss, style) {
  const spd = speed || 6;
  const st = style || 'default';
  const b = buildEnemyProjectileMesh(st, isBoss);
  // Išspjaunama šiek tiek priešais monstrą (iš burnos/priekio)
  const mx = x + Math.cos(ang) * 0.35;
  const mz = z + Math.sin(ang) * 0.35;
  b.position.set(mx, 0.58, mz);
  G.scene.add(b);
  const trailHex = PROJ_TRAIL_COLORS[st] || PROJ_TRAIL_COLORS.default;
  spawnParticles(mx, 0.58, mz, trailHex, isBoss ? 4 : 3, 2.4);
  G.bullets3D.push({
    mesh: b,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    life: isBoss ? 3.2 : 2.1,
    enemy: true,
    dmg: isBoss ? 18 : 8,
    style: st,
    trailHex,
    trailT: 0,
    age: 0,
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
    // Homing Arrows: sklandus strėlės sukimas lanku link artimiausio dar nepataikyto priešo
    if (!b.enemy && G.stats && G.stats.homing > 0) {
      let best = null, bestD = 12;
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
        const maxTurn = (2.6 + G.stats.homing * 1.4) * dt;
        const newAng = curAng + clamp(diff, -maxTurn, maxTurn);
        const spd = Math.hypot(b.vx, b.vz);
        b.vx = Math.cos(newAng) * spd;
        b.vz = Math.sin(newAng) * spd;
        b.trailT = (b.trailT || 0) + dt;
        if (b.trailT >= 0.06) {
          b.trailT = 0;
          spawnParticles(prevX, 0.82, prevZ, 0x40c4ff, 1, 0.7);
        }
      }
    }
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
    } else {
      b.mesh.rotation.y = Math.atan2(b.vx, b.vz) + Math.PI;
    }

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
