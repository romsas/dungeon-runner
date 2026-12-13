'use strict';
/* ============================================================
   js3d/boss.js — 5 unikalūs 2 fazių 3D biomo bosai su 0.6s telegraph įspėjimais
                  (sąžiningos, visada išvengiamos atakos)
   ============================================================ */

const BOSS_DEFS = {
  bone_king:     { id: 'bone_king',     title: '👑 BONE KING',     hp: 650,  r: 0.95, speed: 1.80, color: 0xe0d8c8, accent: 0xffd54f, score: 250 },
  magma_golem:   { id: 'magma_golem',   title: '🌋 MAGMA GOLEM',   hp: 900,  r: 1.05, speed: 1.65, color: 0x5d2a22, accent: 0xff6d00, score: 350 },
  ice_titan:     { id: 'ice_titan',     title: '🧊 ICE TITAN',     hp: 1050, r: 1.00, speed: 1.90, color: 0x80deea, accent: 0x00e5ff, score: 400 },
  thorn_queen:   { id: 'thorn_queen',   title: '🌿 THORN QUEEN',   hp: 1250, r: 1.00, speed: 1.75, color: 0x2e7d32, accent: 0xe040fb, score: 450 },
  void_overlord: { id: 'void_overlord', title: '🌑 VOID OVERLORD', hp: 1550, r: 1.05, speed: 2.05, color: 0x5e35b1, accent: 0x7c4dff, score: 600 },
};

function buildProceduralBossMesh(def) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accent, emissive: def.accent, emissiveIntensity: 0.65, roughness: 0.3,
  });

  if (def.id === 'bone_king') {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.0, 10), bodyMat);
    torso.position.y = 0.9; torso.castShadow = true; g.add(torso);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), bodyMat);
    skull.position.y = 1.65; skull.castShadow = true; g.add(skull);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.25, 8), accentMat);
    crown.position.y = 2.1; g.add(crown);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), SHARED.redEyeMat);
      eye.position.set(sx * 0.16, 1.7, 0.38); g.add(eye);
    }
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), accentMat);
    staff.position.set(0.7, 1.0, 0.2); g.add(staff);
  } else if (def.id === 'magma_golem') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, 0.95), bodyMat);
    torso.position.y = 1.05; torso.castShadow = true; g.add(torso);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), accentMat);
    core.position.set(0, 1.1, 0.42); g.add(core);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), bodyMat);
    head.position.set(0, 1.9, 0.08); g.add(head);
    for (const sx of [-1, 1]) {
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), bodyMat);
      fist.position.set(sx * 0.92, 0.85, 0.18); g.add(fist);
    }
  } else if (def.id === 'ice_titan') {
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), bodyMat);
    body.position.y = 1.1; body.castShadow = true; g.add(body);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.65, 5), accentMat);
      spike.position.set(Math.cos(a) * 0.45, 2.0, Math.sin(a) * 0.45); g.add(spike);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), accentMat);
    core.position.set(0, 1.1, 0.6); g.add(core);
  } else if (def.id === 'thorn_queen') {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 9), bodyMat);
    skirt.position.y = 0.7; skirt.castShadow = true; g.add(skirt);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), bodyMat);
    head.position.y = 1.6; g.add(head);
    for (const ox of [-0.45, 0, 0.45]) {
      const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), accentMat);
      bud.position.set(ox, 2.05, ox === 0 ? 0.1 : -0.05); g.add(bud);
    }
  } else {
    // void_overlord
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), bodyMat);
    body.position.y = 1.35; body.castShadow = true; g.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), SHARED.impEyeMat);
    eye.position.set(0, 1.35, 0.65); g.add(eye);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 24), accentMat);
    ring1.position.y = 1.35; ring1.rotation.x = Math.PI / 3; g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 24), accentMat);
    ring2.position.y = 1.35; ring2.rotation.y = Math.PI / 3; g.add(ring2);
    g.userData.rings = [ring1, ring2];
  }
  return g;
}

function spawnBoss3D(bossId, biomeScale) {
  const def = BOSS_DEFS[bossId] || BOSS_DEFS.bone_king;
  const g = new THREE.Group();
  let visual = null;
  if (typeof cloneAssetModel === 'function') visual = cloneAssetModel(def.id);
  if (visual) g.add(visual);
  else g.add(buildProceduralBossMesh(def));

  const scaledHp = Math.round(def.hp * (biomeScale || 1));
  const teleRing = new THREE.Mesh(SHARED.telegraphGeo, SHARED.telegraphMat);
  teleRing.rotation.x = -Math.PI / 2;
  teleRing.position.set(0, 0.06, -ROOM_H / 2 + 4.2);
  teleRing.visible = false;
  G.scene.add(teleRing);

  const teleDestRing = new THREE.Mesh(SHARED.telegraphGeo, SHARED.portalRingMat);
  teleDestRing.rotation.x = -Math.PI / 2;
  teleDestRing.position.set(0, 0.06, 0);
  teleDestRing.visible = false;
  G.scene.add(teleDestRing);

  const boss = {
    group: g,
    def: Object.assign({}, def),
    bossId: def.id,
    isBoss: true,
    phase: 1,
    x: 0,
    z: -ROOM_H / 2 + 4.2,
    hp: scaledHp,
    maxHp: scaledHp,
    hitT: 0,
    spawnT: 0,
    animPhase: 0,
    attackCd: 1.8,
    summonCd: 6.5,
    teleCd: 5.5,
    telegraphT: 0,
    pendingAttack: null,
    pendingSecondVolley: 0,
    spiralAngle: 0,
    teleDest: null,
    telegraphRing: teleRing,
    teleDestRing: teleDestRing,
    dead: false,
  };

  g.position.set(boss.x, 0, boss.z);
  g.scale.setScalar(0.01);
  G.scene.add(g);
  G.enemies3D.push(boss);
  G.boss = boss;
  spawnParticles(boss.x, 1.0, boss.z, def.accent, 22, 5);
  spawnFloatingText(boss.x, 2.4, boss.z, def.title, '#ffd54a', 1.3);
  if (typeof SFX !== 'undefined') SFX.bossWarn();
  return boss;
}

function executeBossAttack(e) {
  const ang = Math.atan2(G.playerPos.z - e.z, G.playerPos.x - e.x);
  const id = e.bossId;
  const p2 = e.phase === 2;

  if (id === 'bone_king') {
    if (!p2) {
      // 7 kulkų vėduoklė su aiškiais tarpais
      for (let i = -3; i <= 3; i++) fireEnemyBullet(e.x, e.z, ang + i * 0.22, 6.5, true);
    } else {
      // 12 kulkų 360° žiedas + antras pasuktas žiedas po 0.36s
      const base = e.spiralAngle;
      e.spiralAngle += 0.26;
      for (let i = 0; i < 12; i++) fireEnemyBullet(e.x, e.z, base + (i * Math.PI * 2) / 12, 6.0, true);
      e.pendingSecondVolley = 0.36;
    }
  } else if (id === 'magma_golem') {
    if (!p2) {
      for (let i = -2; i <= 2; i++) fireEnemyBullet(e.x, e.z, ang + i * 0.23, 6.6, true);
    } else {
      const base = e.spiralAngle;
      e.spiralAngle += 0.31;
      for (let i = 0; i < 10; i++) fireEnemyBullet(e.x, e.z, base + (i * Math.PI * 2) / 10, 6.2, true);
      e.pendingSecondVolley = 0.34;
    }
  } else if (id === 'ice_titan') {
    if (!p2) {
      for (let i = 0; i < 8; i++) fireEnemyBullet(e.x, e.z, (i * Math.PI) / 4, 6.8, true);
      e.pendingSecondVolley = 0.42;
    } else {
      for (let i = -3; i <= 3; i++) fireEnemyBullet(e.x, e.z, ang + i * 0.22, 6.8, true);
      e.pendingSecondVolley = 0.38;
    }
  } else if (id === 'thorn_queen') {
    if (!p2) {
      for (let i = -2; i <= 2; i++) fireEnemyBullet(e.x, e.z, ang + i * 0.21, 6.4, true);
    } else {
      for (let i = 0; i < 10; i++) fireEnemyBullet(e.x, e.z, (i * Math.PI * 2) / 10 + 0.16, 5.9, true);
      e.pendingSecondVolley = 0.38;
    }
  } else {
    // void_overlord
    if (!p2) {
      for (let i = -3; i <= 3; i++) fireEnemyBullet(e.x, e.z, ang + i * 0.22, 6.8, true);
    } else {
      const base = e.spiralAngle;
      e.spiralAngle += 0.22;
      for (let i = 0; i < 14; i++) fireEnemyBullet(e.x, e.z, base + (i * Math.PI * 2) / 14, 6.1, true);
      e.pendingSecondVolley = 0.36;
    }
  }
  spawnParticles(e.x, 1.0, e.z, e.def.accent, 10, 4);
}

function updateBoss(e, dt, t) {
  // 0.65s sklandi spawn animacija
  if (e.spawnT < 0.65) {
    e.spawnT = Math.min(0.65, e.spawnT + dt);
    const u = e.spawnT / 0.65;
    e.group.scale.setScalar(Math.max(0.01, u));
    e.group.position.set(e.x, (1 - u) * -0.5, e.z);
    return;
  }

  e.animPhase += dt;
  if (e.hitT > 0) e.hitT -= dt;

  // Perėjimas į 2 fazę (< 50% HP)
  if (e.phase === 1 && e.hp <= e.maxHp * 0.5) {
    e.phase = 2;
    G.shake = 0.4;
    spawnParticles(e.x, 1.2, e.z, 0xff1744, 24, 6);
    spawnFloatingText(e.x, 2.5, e.z, 'PHASE 2!', '#ff5252', 1.35);
    if (typeof SFX !== 'undefined') SFX.bossWarn();
  }

  // Antra uždelsta salvė (pasukta faze, kad liktų tarpai prabėgti)
  if (e.pendingSecondVolley > 0) {
    e.pendingSecondVolley -= dt;
    if (e.pendingSecondVolley <= 0) {
      const n = e.bossId === 'void_overlord' ? 14 : (e.bossId === 'bone_king' ? 12 : (e.bossId === 'ice_titan' ? 8 : 10));
      const off = Math.PI / n;
      for (let i = 0; i < n; i++) {
        fireEnemyBullet(e.x, e.z, e.spiralAngle + off + (i * Math.PI * 2) / n, 6.0, true);
      }
    }
  }

  // Telegraph fazė (0.6s vizualus įspėjimas prieš šūvį — žaidėjas visada spėja pasitraukti)
  if (e.telegraphT > 0) {
    e.telegraphT -= dt;
    e.telegraphRing.visible = true;
    e.telegraphRing.position.set(e.x, 0.06, e.z);
    e.telegraphRing.scale.setScalar(1.25 + Math.sin(t * 24) * 0.2);
    if (e.teleDest) {
      e.teleDestRing.visible = true;
      e.teleDestRing.position.set(e.teleDest.x, 0.06, e.teleDest.z);
      e.teleDestRing.scale.setScalar(1.1 + Math.sin(t * 22) * 0.18);
    }
    if (e.telegraphT <= 0) {
      e.telegraphRing.visible = false;
      e.teleDestRing.visible = false;
      if (e.pendingAttack === 'teleport' && e.teleDest) {
        spawnParticles(e.x, 1.0, e.z, 0x7c4dff, 14, 4.5);
        e.x = e.teleDest.x; e.z = e.teleDest.z;
        e.teleDest = null;
        spawnParticles(e.x, 1.0, e.z, 0x7c4dff, 16, 4.5);
      } else {
        executeBossAttack(e);
      }
      e.pendingAttack = null;
      e.attackCd = e.phase === 2 ? 1.05 : 1.45;
    }
  } else {
    // Judėjimas (BFS aplink kolonas)
    const dx = G.playerPos.x - e.x, dz = G.playerPos.z - e.z;
    const d = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);
    const spd = e.def.speed * (e.phase === 2 ? 1.30 : 1.0);

    if (d > 1.8) {
      const clear = !segmentHitsObstacle(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.65);
      const dir = clear ? { x: Math.cos(ang), z: Math.sin(ang) } : getNavDirection(e.x, e.z);
      e.x += dir.x * spd * dt;
      e.z += dir.z * spd * dt;
    }
    if (d < e.def.r + 0.55) damagePlayer(20);

    e.group.rotation.y = -ang + Math.PI / 2;

    // Atakos laikmatis → paleidžiam 0.55s telegraph
    e.attackCd -= dt;
    if (e.attackCd <= 0) {
      e.telegraphT = e.phase === 2 ? 0.55 : 0.52;
      e.pendingAttack = 'shoot';
      if (typeof SFX !== 'undefined') SFX.bossWarn();
    }

    // Padėjėjų iškvietimas (Bone King / Thorn Queen 2 fazėje)
    if (e.phase === 2 && (e.bossId === 'bone_king' || e.bossId === 'thorn_queen')) {
      e.summonCd -= dt;
      if (e.summonCd <= 0 && G.enemies3D.length < 4) {
        e.summonCd = 7.5;
        const mType = e.bossId === 'bone_king' ? 'imp' : 'thorn_stalker';
        const pts = [findSafeSpawnPoint(), findSafeSpawnPoint()].map((p) => ({ x: p.x, z: p.z, type: mType }));
        scheduleWaveMarkers(pts, 1.3, (list) => {
          if (G.mode !== 'PLAY') return;
          for (const p of list) spawnMinionAt(p.type, p.x, p.z);
        });
      }
    }

    // Saugi teleportacija (Void Overlord — visada >= 4.0 vnt. nuo žaidėjo su 0.6s įspėjimu)
    if (e.bossId === 'void_overlord') {
      e.teleCd -= dt;
      if (e.teleCd <= 0 && e.telegraphT <= 0) {
        e.teleCd = e.phase === 2 ? 4.8 : 6.2;
        for (let tries = 0; tries < 20; tries++) {
          const tx = rnd(-ROOM_W / 2 + 2.0, ROOM_W / 2 - 2.0);
          const tz = rnd(-ROOM_H / 2 + 2.5, ROOM_H / 2 - 3.5);
          if (Math.hypot(tx - G.playerPos.x, tz - G.playerPos.z) >= 4.0 && !pointHitsObstacle(tx, tz, 1.1)) {
            e.teleDest = { x: tx, z: tz };
            e.telegraphT = 0.60;
            e.pendingAttack = 'teleport';
            if (typeof SFX !== 'undefined') SFX.bossWarn();
            break;
          }
        }
      }
    }
  }

  // Ribos ir kliūtys
  e.x = clamp(e.x, -ROOM_W / 2 + 1.0, ROOM_W / 2 - 1.0);
  e.z = clamp(e.z, -ROOM_H / 2 + 1.2, ROOM_H / 2 - 1.2);
  resolveCircleObstacles(e, 0.75);
  e.group.position.set(e.x, Math.sin(e.animPhase * 3.5) * 0.08, e.z);
  e.group.scale.setScalar(e.hitT > 0 ? 1 + e.hitT * 0.25 : 1);
}

function drawBossHUD() {
  const b = G.boss;
  if (!b || b.dead) return;
  const bw = Math.min(G.W - 48, 340), bh = 16;
  const bx = (G.W - bw) / 2, by = 66;
  hx.fillStyle = 'rgba(0,0,0,0.65)';
  hx.beginPath(); hx.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 8); hx.fill();
  const frac = clamp(b.hp / b.maxHp, 0, 1);
  hx.fillStyle = b.phase === 2 ? '#ff1744' : '#ff9100';
  hx.beginPath(); hx.roundRect(bx, by, bw * frac, bh, 6); hx.fill();
  hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
  const pTxt = b.phase === 2 ? '  [PHASE 2]' : '';
  hx.fillText(`${b.def.title}${pTxt}  (${Math.ceil(b.hp)}/${b.maxHp})`, G.W / 2, by + bh - 3);
}
