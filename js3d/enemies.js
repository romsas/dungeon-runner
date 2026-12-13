'use strict';
/* ============================================================
   js3d/enemies.js — 3D monstrų modeliai, spawn ir BFS navigacija
   ============================================================ */

const ENEMY_DEFS = [
  { type: 'skeleton', r: 0.45, hp: 35, speed: 1.6, dmg: 12, score: 15, ai: 'chase' },
  { type: 'spider',   r: 0.38, hp: 22, speed: 2.4, dmg: 8,  score: 20, ai: 'shooter' },
  { type: 'imp',      r: 0.30, hp: 12, speed: 3.2, dmg: 6,  score: 10, ai: 'chase' },
];

function makeEnemy3D(def) {
  const g = new THREE.Group();
  const mat = SHARED.enemyMats[def.type];
  const parts = { legs: [], arms: [], body: null, eyes: [] };

  if (def.type === 'skeleton') {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(def.r, 14, 14), mat);
    skull.position.y = 0.75; skull.castShadow = true;
    g.add(skull); parts.body = skull;

    const jaw = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.6, 10, 10), mat);
    jaw.position.set(0, 0.55, 0.1); jaw.scale.set(1, 0.7, 1);
    g.add(jaw);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), SHARED.redEyeMat);
      eye.position.set(sx * 0.16, 0.78, 0.38);
      g.add(eye); parts.eyes.push(eye);
    }
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 8), mat);
      leg.position.set(sx * 0.15, 0.25, 0); leg.castShadow = true;
      g.add(leg); parts.legs.push(leg);
    }
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 8), mat);
      arm.position.set(sx * 0.4, 0.6, 0);
      g.add(arm); parts.arms.push(arm);
    }
  } else if (def.type === 'spider') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(def.r, 14, 14), mat);
    belly.position.y = 0.4; belly.scale.set(1.1, 0.8, 1.2); belly.castShadow = true;
    g.add(belly); parts.body = belly;

    const head = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.6, 10, 10), mat);
    head.position.set(0, 0.45, 0.4);
    g.add(head);

    for (const [ax, ay] of [[-0.15, 0.55], [0.15, 0.55], [-0.25, 0.45], [0.25, 0.45], [-0.1, 0.62], [0.1, 0.62]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), SHARED.spiderEyeMat);
      eye.position.set(ax, ay, 0.62);
      g.add(eye); parts.eyes.push(eye);
    }
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const idx = i % 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), SHARED.darkMat);
      leg.position.set(side * 0.35, 0.3, (idx - 1.5) * 0.2);
      leg.rotation.z = side * 0.8;
      g.add(leg); parts.legs.push(leg);
    }
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(def.r, 14, 14), mat);
    body.position.y = 0.45; body.castShadow = true;
    g.add(body); parts.body = body;

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), SHARED.impHornMat);
      horn.position.set(sx * 0.15, 0.75, 0); horn.rotation.z = sx * -0.3;
      g.add(horn);
    }
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), SHARED.impEyeMat);
      eye.position.set(sx * 0.12, 0.5, 0.25);
      g.add(eye); parts.eyes.push(eye);
    }
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 8), mat);
      leg.position.set(sx * 0.12, 0.15, 0);
      g.add(leg); parts.legs.push(leg);
    }
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), SHARED.impWingMat);
      wing.position.set(sx * 0.35, 0.55, -0.1); wing.rotation.y = sx * 0.5;
      g.add(wing); parts.arms.push(wing);
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, 0.4, 6), mat);
    tail.position.set(0, 0.35, -0.35); tail.rotation.x = Math.PI / 3;
    g.add(tail);
  }

  return {
    group: g, parts, def, x: 0, z: 0,
    hp: def.hp, maxHp: def.hp,
    hitT: 0, animPhase: rnd(0, 10), shootT: rnd(1.5, 3), dead: false,
  };
}

function disposeEnemyMesh(e) {
  G.scene.remove(e.group);
  e.group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
  });
}

function spawnRoomEnemies(room) {
  for (const e of G.enemies3D) disposeEnemyMesh(e);
  G.enemies3D = [];

  const count = 3 + Math.floor(room * 0.8);
  for (let i = 0; i < count; i++) {
    const def = ENEMY_DEFS[i % ENEMY_DEFS.length];
    const e = makeEnemy3D(def);
    for (let tries = 0; tries < 25; tries++) {
      e.x = rnd(-ROOM_W / 2 + 1.5, ROOM_W / 2 - 1.5);
      e.z = rnd(-ROOM_H / 2 + 1.5, ROOM_H / 2 * 0.2);
      if (!pointHitsObstacle(e.x, e.z, 0.6)) break;
    }
    e.hp = def.hp * (1 + (room - 1) * 0.15);
    e.maxHp = e.hp;
    e.group.position.set(e.x, 0, e.z);
    G.enemies3D.push(e);
    G.scene.add(e.group);
  }
}

function updateEnemies(dt) {
  updateNavField(G.playerPos.x, G.playerPos.z);

  for (let ei = 0; ei < G.enemies3D.length; ei++) {
    const e = G.enemies3D[ei];
    if (e.dead) continue;
    e.animPhase += dt;
    if (e.hitT > 0) e.hitT -= dt;

    const dx = G.playerPos.x - e.x, dz = G.playerPos.z - e.z;
    const d = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);
    const clearPath = !segmentHitsObstacle(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.42);
    const hasLOS = !segmentHitsWall(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.12);
    let moveX = 0, moveZ = 0;

    if (e.def.ai === 'chase') {
      if (d > 0.9) {
        if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
        else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      }
      const legSwingE = Math.sin(e.animPhase * 12) * 0.5;
      e.parts.legs[0].rotation.x = legSwingE;
      e.parts.legs[1].rotation.x = -legSwingE;
      if (e.parts.arms.length === 2 && e.def.type === 'skeleton') {
        e.parts.arms[0].rotation.x = -legSwingE * 0.6;
        e.parts.arms[1].rotation.x = legSwingE * 0.6;
      }
      e.group.position.y = Math.abs(Math.sin(e.animPhase * 12)) * 0.08;
    } else {
      const want = 5;
      if (!hasLOS) {
        const dir = getNavDirection(e.x, e.z);
        moveX = dir.x; moveZ = dir.z;
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      } else if (d < want - 1) {
        moveX = -Math.cos(ang); moveZ = -Math.sin(ang);
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      } else if (d > want + 1) {
        if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
        else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      }
      for (let i = 0; i < e.parts.legs.length; i++) {
        const side = i < 4 ? -1 : 1;
        const wig = Math.sin(e.animPhase * 10 + i * 1.5) * 0.3;
        e.parts.legs[i].rotation.z = side * 0.8 + wig * side;
        e.parts.legs[i].rotation.x = wig * 0.4;
      }
      e.shootT -= dt;
      if (e.shootT <= 0 && d < 9 && hasLOS) {
        e.shootT = rnd(1.8, 3);
        fireEnemyBullet(e.x, e.z, ang);
      }
    }

    const faceAng = (Math.hypot(moveX, moveZ) > 0.1 && !hasLOS) ? Math.atan2(moveZ, moveX) : ang;
    e.group.rotation.y = -faceAng + Math.PI / 2;

    if (e.def.type === 'imp') {
      const flap = Math.sin(e.animPhase * 20) * 0.6;
      e.parts.arms[0].rotation.y = 0.5 + flap;
      e.parts.arms[1].rotation.y = -0.5 - flap;
      e.group.position.y = 0.15 + Math.sin(e.animPhase * 4) * 0.08;
    }

    // Lengvas atstūmimas tarp monstrų
    for (let ej = 0; ej < G.enemies3D.length; ej++) {
      if (ej === ei || G.enemies3D[ej].dead) continue;
      const o = G.enemies3D[ej];
      const sx = e.x - o.x, sz = e.z - o.z;
      const sd = Math.hypot(sx, sz);
      if (sd > 0.001 && sd < 0.95) {
        const push = (0.95 - sd) * 2.5 * dt;
        e.x += (sx / sd) * push;
        e.z += (sz / sd) * push;
      }
    }

    e.x = clamp(e.x, -ROOM_W / 2 + 0.5, ROOM_W / 2 - 0.5);
    e.z = clamp(e.z, -ROOM_H / 2 + 0.5, ROOM_H / 2 - 0.5);
    resolveCircleObstacles(e, 0.4);
    e.group.position.x = e.x;
    e.group.position.z = e.z;
    e.group.scale.setScalar(e.hitT > 0 ? 1 + e.hitT * 0.5 : 1);
  }

  G.enemies3D = G.enemies3D.filter((e) => !e.dead);

  if (G.enemies3D.length === 0 && !G.roomCleared) {
    G.roomCleared = true;
    G.run.score += 50;
    G.run.room++;
    setTimeout(() => { try { nextRoom(); } catch (err) { showError(err.message || err); } }, 800);
  }
}
