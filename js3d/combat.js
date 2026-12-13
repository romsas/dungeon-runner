'use strict';
/* ============================================================
   js3d/combat.js — Strėlės, kulkos (bendri GPU resursai) ir kolizijos
   ============================================================ */

function firePlayerArrow(x, z, ang) {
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

  b.position.set(x, 0.85, z);
  G.scene.add(b);
  G.bullets3D.push({ mesh: b, vx: Math.cos(ang) * 14, vz: Math.sin(ang) * 14, life: 3, enemy: false });
}

function fireEnemyBullet(x, z, ang) {
  const b = new THREE.Mesh(SHARED.enemyBulletGeo, SHARED.enemyBulletMat);
  b.position.set(x, 0.5, z);
  G.scene.add(b);
  G.bullets3D.push({ mesh: b, vx: Math.cos(ang) * 6, vz: Math.sin(ang) * 6, life: 1.5, enemy: true });
}

function clearBullets() {
  for (const b of G.bullets3D) G.scene.remove(b.mesh);
  G.bullets3D.length = 0;
}

function updateBullets(dt) {
  for (const b of G.bullets3D) {
    const prevX = b.mesh.position.x, prevZ = b.mesh.position.z;
    const nextX = prevX + b.vx * dt, nextZ = prevZ + b.vz * dt;
    b.mesh.position.x = nextX;
    b.mesh.position.z = nextZ;
    b.mesh.rotation.y = Math.atan2(b.vx, b.vz) + Math.PI;
    b.life -= dt;

    // Sienų kolizija (su segmentu, kad strėlė nepraskrietų kiaurai)
    if (segmentHitsWall(prevX, prevZ, nextX, nextZ, 0.12)) {
      G.scene.remove(b.mesh);
      b.dead = true;
      continue;
    }

    if (!b.enemy) {
      for (const e of G.enemies3D) {
        if (e.dead) continue;
        const dx = nextX - e.x, dz = nextZ - e.z;
        if (Math.hypot(dx, dz) < e.def.r + 0.15) {
          e.hp -= 10; e.hitT = 0.15;
          b.dead = true;
          G.scene.remove(b.mesh);
          if (e.hp <= 0) {
            e.dead = true; G.run.score += e.def.score;
            disposeEnemyMesh(e);
            for (const b2 of G.bullets3D) {
              if (b2.dead || b2.enemy) continue;
              if (Math.hypot(b2.mesh.position.x - e.x, b2.mesh.position.z - e.z) < 3) {
                G.scene.remove(b2.mesh); b2.dead = true;
              }
            }
          }
          break;
        }
      }
    } else {
      if (Math.hypot(nextX - G.playerPos.x, nextZ - G.playerPos.z) < 0.5) {
        b.dead = true;
        G.scene.remove(b.mesh);
        G.run.hp = Math.max(0, G.run.hp - 8);
      }
    }

    if (b.life <= 0 || Math.abs(nextX) > ROOM_W / 2 || Math.abs(nextZ) > ROOM_H / 2) {
      G.scene.remove(b.mesh); b.dead = true;
    }
  }

  for (let i = G.bullets3D.length - 1; i >= 0; i--) {
    if (G.bullets3D[i].dead) G.bullets3D.splice(i, 1);
  }
}
