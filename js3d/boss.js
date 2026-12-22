'use strict';
/* ============================================================
   js3d/boss.js — 5 unikalūs 2 fazių 3D biomo bosai su 0.6s telegraph įspėjimais
                  (sąžiningos, visada išvengiamos atakos)
   ============================================================ */

const BOSS_DEFS = {
  bone_king:      { id: 'bone_king',      title: '👑 BONE KING',      hp: 650,  r: 0.95, speed: 1.80, color: 0xe0d8c8, accent: 0xffd54f, score: 250 },
  magma_golem:    { id: 'magma_golem',    title: '🌋 MAGMA GOLEM',    hp: 900,  r: 1.05, speed: 1.65, color: 0x5d2a22, accent: 0xff6d00, score: 350 },
  ice_titan:      { id: 'ice_titan',      title: '🧊 ICE TITAN',      hp: 1050, r: 1.00, speed: 1.90, color: 0x80deea, accent: 0x00e5ff, score: 400 },
  thorn_queen:    { id: 'thorn_queen',    title: '🌿 THORN QUEEN',    hp: 1250, r: 1.00, speed: 1.75, color: 0x2e7d32, accent: 0xe040fb, score: 450 },
  void_overlord:  { id: 'void_overlord',  title: '🌑 VOID OVERLORD',  hp: 1550, r: 1.05, speed: 2.05, color: 0x5e35b1, accent: 0x7c4dff, score: 600 },
  sand_pharaoh:   { id: 'sand_pharaoh',   title: '🏜️ SAND PHARAOH',   hp: 1750, r: 1.00, speed: 1.85, color: 0xc9a86a, accent: 0xffd54f, score: 700 },
  plague_hydra:   { id: 'plague_hydra',   title: '☠️ PLAGUE HYDRA',   hp: 2000, r: 1.08, speed: 1.70, color: 0x33691e, accent: 0x76ff03, score: 800 },
  storm_warden:   { id: 'storm_warden',   title: '⚡ STORM WARDEN',   hp: 2300, r: 1.02, speed: 2.10, color: 0x37475a, accent: 0x00e5ff, score: 900 },
  blood_lord:     { id: 'blood_lord',     title: '🩸 BLOOD LORD',     hp: 2650, r: 1.02, speed: 2.15, color: 0x4a1018, accent: 0xff1744, score: 1050 },
  astral_emperor: { id: 'astral_emperor', title: '✨ ASTRAL EMPEROR', hp: 3200, r: 1.10, speed: 2.15, color: 0x281e5d, accent: 0xffe082, score: 1500 },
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
  g.userData._clonedMats = [bodyMat, accentMat];
  return g;
}

function spawnBoss3D(bossId, biomeScale) {
  const def = BOSS_DEFS[bossId] || BOSS_DEFS.bone_king;
  const g = new THREE.Group();
  let visual = null;
  let animObj = null;
  if (typeof cloneAnimatedCharacter === 'function') {
    animObj = cloneAnimatedCharacter(def.id);
    if (animObj) visual = animObj.root;
  }
  if (!visual && typeof cloneAssetModel === 'function') visual = cloneAssetModel(def.id);
  if (visual) g.add(visual);
  else g.add(buildProceduralBossMesh(def));

  if (typeof attachContactShadow === 'function') {
    attachContactShadow(g, def.r * 2.5);
  }
  let auraRing = null;
  if (SHARED.bossAuraGeo) {
    const auraMat = new THREE.MeshBasicMaterial({
      color: def.accent, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false,
    });
    auraRing = new THREE.Mesh(SHARED.bossAuraGeo, auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.045, -ROOM_H / 2 + 4.2);
    G.scene.add(auraRing);
  }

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
    auraRing,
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
    attackCd: 0.95,
    summonCd: 2.8,
    teleCd: 4.5,
    telegraphT: 0,
    pendingAttack: null,
    pendingSecondVolley: 0,
    spiralAngle: 0,
    teleDest: null,
    telegraphRing: teleRing,
    teleDestRing: teleDestRing,
    animObj: animObj,
    dead: false,
  };

  g.position.set(boss.x, 0, boss.z);
  g.scale.setScalar(0.01);
  G.scene.add(g);
  G.enemies3D.push(boss);
  G.boss = boss;
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  G.bossBannerT = 2.4;
  G.bossBannerTitle = def.title;
  G.bossBannerSub = (biome && biome.subtitle) ? biome.subtitle : 'DUNGEON GUARDIAN';
  spawnParticles(boss.x, 1.0, boss.z, def.accent, 22, 5);
  spawnFloatingText(boss.x, 2.4, boss.z, def.title, '#ffd54a', 1.3);
  if (typeof SFX !== 'undefined') SFX.bossWarn();
  return boss;
}

const BOSS_PROJ_STYLE = {
  bone_king: 'bone',
  magma_golem: 'fire',
  ice_titan: 'ice',
  thorn_queen: 'spore',
  void_overlord: 'void',
  sand_pharaoh: 'bone',
  plague_hydra: 'venom',
  storm_warden: 'ice',
  blood_lord: 'fire',
  astral_emperor: 'void',
};

function spawnMeteorRain(count, isVoid, dmg) {
  // 1 meteoritas taikosi į žaidėjo vietą (kad verstų pajudėti), kiti — aplinkui
  const mx0 = clamp(G.playerPos.x + rnd(-0.6, 0.6), -ROOM_W / 2 + 1.5, ROOM_W / 2 - 1.5);
  const mz0 = clamp(G.playerPos.z + rnd(-0.6, 0.6), -ROOM_H / 2 + 1.8, ROOM_H / 2 - 1.8);
  spawnMeteor(mx0, mz0, 0.88, isVoid, dmg);
  for (let i = 1; i < count; i++) {
    const mx = rnd(-ROOM_W / 2 + 1.6, ROOM_W / 2 - 1.6);
    const mz = rnd(-ROOM_H / 2 + 2.0, ROOM_H / 2 - 2.0);
    spawnMeteor(mx, mz, 0.85 + i * 0.12, isVoid, dmg);
  }
}

const BOSS_FX = { pools: [], lobBubbles: [], tornadoes: [], lasers: [], mines: [], orbits: [], dashLines: [] };

function _disposeMeshGeoMat(m) {
  if (!m) return;
  G.scene.remove(m);
  if (m.geometry) m.geometry.dispose();
  if (m.material) m.material.dispose();
}

function clearBossFX() {
  for (const p of BOSS_FX.pools) _disposeMeshGeoMat(p.mesh);
  for (const b of BOSS_FX.lobBubbles) {
    _disposeMeshGeoMat(b.mesh);
    _disposeMeshGeoMat(b.ring);
  }
  for (const tr of BOSS_FX.tornadoes) _disposeMeshGeoMat(tr.mesh);
  for (const l of BOSS_FX.lasers) _disposeMeshGeoMat(l.mesh);
  for (const m of BOSS_FX.mines) _disposeMeshGeoMat(m.mesh);
  for (const o of BOSS_FX.orbits) _disposeMeshGeoMat(o.mesh);
  for (const dl of BOSS_FX.dashLines) _disposeMeshGeoMat(dl.mesh);
  BOSS_FX.pools.length = 0;
  BOSS_FX.lobBubbles.length = 0;
  BOSS_FX.tornadoes.length = 0;
  BOSS_FX.lasers.length = 0;
  BOSS_FX.mines.length = 0;
  BOSS_FX.orbits.length = 0;
  BOSS_FX.dashLines.length = 0;
}

function spawnDashTelegraphLine(x, z, ang, len, duration) {
  const geo = new THREE.PlaneGeometry(0.45, len);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, len / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xff1744, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.06, z);
  mesh.rotation.y = -ang + Math.PI / 2;
  G.scene.add(mesh);
  BOSS_FX.dashLines.push({ life: duration, maxLife: duration, mesh });
}

function spawnAcidPool(x, z, radius, duration) {
  const geo = new THREE.CircleGeometry(radius, 22);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x76ff03, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.055, z);
  G.scene.add(mesh);
  BOSS_FX.pools.push({ x, z, r: radius, life: duration, maxLife: duration, tickT: 0.25, mesh });
}

function spawnLobbedAcidBubble(sx, sz, tx, tz, radius, poolDuration) {
  const geo = new THREE.SphereGeometry(0.32, 10, 10);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x76ff03, emissive: 0x64dd17, emissiveIntensity: 0.9, roughness: 0.2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(sx, 1.2, sz);
  G.scene.add(mesh);

  const ringGeo = new THREE.RingGeometry(radius * 0.78, radius * 0.96, 20);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x76ff03, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(tx, 0.05, tz);
  G.scene.add(ring);

  BOSS_FX.lobBubbles.push({
    sx, sz, tx, tz, r: radius, poolDuration,
    t: 0, flight: 0.85, mesh, ring,
  });
}

function spawnSandTornado(x, z, duration) {
  const geo = new THREE.ConeGeometry(0.85, 2.4, 12, 1, true);
  geo.rotateX(Math.PI);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd54f, transparent: true, opacity: 0.62, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 1.25, z);
  G.scene.add(mesh);
  const a = Math.atan2(G.playerPos.z - z, G.playerPos.x - x) + rnd(-0.4, 0.4);
  BOSS_FX.tornadoes.push({
    x, z, vx: Math.cos(a) * 3.4, vz: Math.sin(a) * 3.4,
    life: duration, mesh,
  });
}

function spawnSweepingLaser(boss, startAng, sweepArc, warnSec, activeSec) {
  const len = 18;
  const geo = new THREE.BoxGeometry(0.18, 0.18, len);
  geo.translate(0, 0, len / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.45 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(boss.x, 0.85, boss.z);
  mesh.rotation.y = -startAng + Math.PI / 2;
  G.scene.add(mesh);
  BOSS_FX.lasers.push({
    boss, ang: startAng, sweepSpeed: sweepArc / activeSec,
    warnT: warnSec, activeT: activeSec, len, mesh,
  });
}

function spawnBloodMine(x, z, delaySec) {
  const geo = new THREE.SphereGeometry(0.28, 10, 10);
  const mat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.32, z);
  G.scene.add(mesh);
  BOSS_FX.mines.push({ x, z, t: 0, delay: delaySec, mesh });
}

function ensureAstralOrbits(boss, count) {
  if (BOSS_FX.orbits.length >= count) return;
  for (let i = BOSS_FX.orbits.length; i < count; i++) {
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe082 });
    const mesh = new THREE.Mesh(geo, mat);
    G.scene.add(mesh);
    BOSS_FX.orbits.push({ boss, phase: (i / count) * Math.PI * 2, mesh });
  }
}

function updateBossFX(dt, t) {
  // 0a. Plague Hydra: lobbed acid bubbles arcing into the air -> splash into pools
  for (let i = BOSS_FX.lobBubbles.length - 1; i >= 0; i--) {
    const b = BOSS_FX.lobBubbles[i];
    b.t += dt;
    const u = clamp(b.t / b.flight, 0, 1);
    const x = b.sx + (b.tx - b.sx) * u;
    const z = b.sz + (b.tz - b.sz) * u;
    const y = 1.2 * (1 - u) + Math.sin(u * Math.PI) * 5.2 + 0.2;
    b.mesh.position.set(x, y, z);
    b.mesh.scale.setScalar(0.85 + Math.sin(u * Math.PI) * 0.45);
    b.ring.scale.setScalar(0.75 + u * 0.28);
    if (u >= 1) {
      _disposeMeshGeoMat(b.mesh);
      _disposeMeshGeoMat(b.ring);
      BOSS_FX.lobBubbles.splice(i, 1);
      spawnParticles(b.tx, 0.35, b.tz, 0x76ff03, 14, 4.5);
      spawnAcidPool(b.tx, b.tz, b.r, b.poolDuration);
    }
  }

  // 0b. Sand Pharaoh Phase 2: roaming 3D Sand Tornadoes
  for (let i = BOSS_FX.tornadoes.length - 1; i >= 0; i--) {
    const tr = BOSS_FX.tornadoes[i];
    tr.life -= dt;
    tr.x += tr.vx * dt;
    tr.z += tr.vz * dt;
    if (tr.x < -ROOM_W / 2 + 1.2 || tr.x > ROOM_W / 2 - 1.2) tr.vx = -tr.vx;
    if (tr.z < -ROOM_H / 2 + 1.4 || tr.z > ROOM_H / 2 - 1.4) tr.vz = -tr.vz;
    tr.mesh.position.set(tr.x, 1.25, tr.z);
    tr.mesh.rotation.y = t * 11;
    if (Math.random() < dt * 14) spawnParticles(tr.x + rnd(-0.4, 0.4), rnd(0.2, 1.8), tr.z + rnd(-0.4, 0.4), 0xffd54f, 1, 2.0);
    if (G.mode === 'PLAY' && Math.hypot(G.playerPos.x - tr.x, G.playerPos.z - tr.z) < 1.05) {
      damagePlayer(16);
    }
    if (tr.life <= 0) {
      _disposeMeshGeoMat(tr.mesh);
      BOSS_FX.tornadoes.splice(i, 1);
    }
  }

  // 1. Plague Hydra: persistent toxic acid pools
  for (let i = BOSS_FX.pools.length - 1; i >= 0; i--) {
    const p = BOSS_FX.pools[i];
    p.life -= dt;
    p.mesh.scale.setScalar(0.95 + Math.sin(t * 7 + i) * 0.05);
    p.mesh.material.opacity = clamp(p.life / 1.2, 0, 0.58);
    if (G.mode === 'PLAY' && Math.hypot(G.playerPos.x - p.x, G.playerPos.z - p.z) < p.r) {
      p.tickT -= dt;
      if (p.tickT <= 0) {
        p.tickT = 0.55;
        damagePlayer(14);
      }
    }
    if (p.life <= 0) {
      _disposeMeshGeoMat(p.mesh);
      BOSS_FX.pools.splice(i, 1);
    }
  }

  // 2. Storm Warden: sweeping 3D lightning laser beam
  for (let i = BOSS_FX.lasers.length - 1; i >= 0; i--) {
    const l = BOSS_FX.lasers[i];
    if (!l.boss || l.boss.dead) {
      _disposeMeshGeoMat(l.mesh);
      BOSS_FX.lasers.splice(i, 1);
      continue;
    }
    l.mesh.position.set(l.boss.x, 0.85, l.boss.z);
    if (l.warnT > 0) {
      l.warnT -= dt;
      l.mesh.scale.set(0.45, 0.45, 1);
      l.mesh.material.opacity = 0.35 + Math.sin(t * 28) * 0.15;
    } else {
      l.activeT -= dt;
      l.ang += l.sweepSpeed * dt;
      l.mesh.scale.set(2.2, 2.2, 1);
      l.mesh.material.opacity = 0.92;
      l.mesh.rotation.y = -l.ang + Math.PI / 2;
      // Line-segment distance to player
      const dx = Math.cos(l.ang), dz = Math.sin(l.ang);
      const px = G.playerPos.x - l.boss.x, pz = G.playerPos.z - l.boss.z;
      const proj = clamp(px * dx + pz * dz, 0, l.len);
      const dist = Math.hypot(px - dx * proj, pz - dz * proj);
      if (G.mode === 'PLAY' && dist < 0.62) damagePlayer(18);
      if (l.activeT <= 0) {
        _disposeMeshGeoMat(l.mesh);
        BOSS_FX.lasers.splice(i, 1);
      }
    }
  }

  // 3. Blood Lord: delayed exploding blood mines
  for (let i = BOSS_FX.mines.length - 1; i >= 0; i--) {
    const m = BOSS_FX.mines[i];
    m.t += dt;
    m.mesh.scale.setScalar(0.85 + Math.sin(m.t * 24) * 0.22);
    if (m.t >= m.delay) {
      _disposeMeshGeoMat(m.mesh);
      BOSS_FX.mines.splice(i, 1);
      spawnParticles(m.x, 0.5, m.z, 0xff1744, 10, 4.2);
      for (let k = 0; k < 4; k++) {
        fireEnemyBullet(m.x, m.z, (k * Math.PI) / 2 + Math.PI / 4, 6.2, true, 'fire', { life: 2.2, dmg: 16 });
      }
    }
  }

  // 4. Astral Emperor: orbiting golden star shields
  for (let i = BOSS_FX.orbits.length - 1; i >= 0; i--) {
    const o = BOSS_FX.orbits[i];
    if (!o.boss || o.boss.dead) {
      _disposeMeshGeoMat(o.mesh);
      BOSS_FX.orbits.splice(i, 1);
      continue;
    }
    const rad = 2.4 + Math.sin(t * 2.2) * 0.9;
    const a = t * (o.boss.phase === 2 ? 2.6 : 1.8) + o.phase;
    const ox = o.boss.x + Math.cos(a) * rad;
    const oz = o.boss.z + Math.sin(a) * rad;
    o.mesh.position.set(ox, 0.85, oz);
    o.mesh.rotation.y = t * 4;
    if (G.mode === 'PLAY' && Math.hypot(G.playerPos.x - ox, G.playerPos.z - oz) < 0.65) {
      damagePlayer(16);
    }
  }
  // 5. Blood Lord: red ground dash telegraph lines
  for (let i = BOSS_FX.dashLines.length - 1; i >= 0; i--) {
    const dl = BOSS_FX.dashLines[i];
    dl.life -= dt;
    dl.mesh.material.opacity = 0.35 + Math.sin(t * 32) * 0.22;
    if (dl.life <= 0) {
      _disposeMeshGeoMat(dl.mesh);
      BOSS_FX.dashLines.splice(i, 1);
    }
  }
}

function fireSandWall(e, baseAng) {
  const gapIdx = rndi(1, 7);
  const total = 10;
  for (let i = 0; i < total; i++) {
    if (i === gapIdx || i === gapIdx + 1) continue;
    const a = baseAng - 0.9 + (i / (total - 1)) * 1.8;
    fireEnemyBullet(e.x, e.z, a, 5.6, true, 'bone', { life: 3.4, dmg: 17 });
  }
}

function executeBossAttack(e) {
  const ang = Math.atan2(G.playerPos.z - e.z, G.playerPos.x - e.x);
  const id = e.bossId;
  const p2 = e.phase === 2;
  const st = BOSS_PROJ_STYLE[id] || 'default';
  e.shootAnimT = 0.32;

  if (id === 'bone_king') {
    // Firminė ataka: BUMERANGINIAI KAULAI (nuskrenda 6.8 vnt. ir grįžta pas bosą!)
    const n = p2 ? 5 : 3;
    const half = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const off = (i - half) * 0.34;
      fireEnemyBullet(e.x, e.z, ang + off, 6.8, true, 'bone', {
        boomerangDist: 6.8, owner: e, life: 4.5, dmg: 18,
      });
    }
  } else if (id === 'magma_golem') {
    // Firminė ataka: KRENTANTYS 3D METEORITAI + 2 fazėje sprogstančios bombos!
    spawnMeteorRain(p2 ? 5 : 3, false, 22);
    if (p2) {
      fireEnemyBullet(e.x, e.z, ang - 0.3, 4.6, true, 'bomb', { splitAfter: 1.05, life: 2.4 });
      fireEnemyBullet(e.x, e.z, ang + 0.3, 4.6, true, 'bomb', { splitAfter: 1.05, life: 2.4 });
    }
  } else if (id === 'ice_titan') {
    // Firminė ataka: ATŠOKANČIOS LEDO IETYS (bouncesLeft: 1) + 2 fazėje kryžius
    const n = p2 ? 7 : 5;
    const half = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      fireEnemyBullet(e.x, e.z, ang + (i - half) * 0.28, 6.9, true, 'ice', {
        bouncesLeft: 1, life: 3.6, dmg: 16,
      });
    }
    if (p2) e.pendingSecondVolley = 0.42;
  } else if (id === 'thorn_queen') {
    // Firminė ataka: LĖTAI SEKANČIOS NUODŲ SFEROS + 2 fazėje 4 šūvių burst serija!
    for (const off of [-0.42, 0, 0.42]) {
      fireEnemyBullet(e.x, e.z, ang + off, 4.8, true, 'spore', {
        homingTurn: 1.05, life: 3.4, dmg: 16,
      });
    }
    if (p2) {
      e.pendingThornBursts = 3;
      e.pendingThornCd = 0.14;
    }
  } else if (id === 'sand_pharaoh') {
    // Ch.6 UNIKALI MECHANIKA: SMĖLIO SŪKURYS (traukia žaidėją + smėlio banga su saugiu tarpu;
    // 2 fazėje — DVIGUBA smėlio banga su kintančiu tarpu + 3D klajojantys SMĖLIO TORNADAI!)
    e.vortexT = p2 ? 2.2 : 1.5;
    fireSandWall(e, ang);
    if (p2) {
      if (BOSS_FX.tornadoes.length < 2) spawnSandTornado(e.x, e.z, 4.8);
      e.pendingSandWallT = 0.52;
    }
  } else if (id === 'plague_hydra') {
    // Ch.7 UNIKALI MECHANIKA: IŠŠAUNA RŪGŠTIES BURBULUS Į VIRŠŲ -> NUKRITĘ TAMPA BALOMIS (6 sek.!)
    const poolCount = p2 ? 4 : 3;
    spawnLobbedAcidBubble(
      e.x, e.z,
      clamp(G.playerPos.x + rnd(-0.6, 0.6), -ROOM_W / 2 + 1.8, ROOM_W / 2 - 1.8),
      clamp(G.playerPos.z + rnd(-0.6, 0.6), -ROOM_H / 2 + 2.0, ROOM_H / 2 - 2.0),
      1.45, 6.0
    );
    for (let i = 1; i < poolCount; i++) {
      spawnLobbedAcidBubble(
        e.x, e.z,
        rnd(-ROOM_W / 2 + 2.0, ROOM_W / 2 - 2.0),
        rnd(-ROOM_H / 2 + 2.4, ROOM_H / 2 - 2.4),
        1.35, 5.8
      );
    }
    for (const off of [-0.35, 0, 0.35]) {
      fireEnemyBullet(e.x, e.z, ang + off, 5.8, true, 'venom', { life: 2.8, dmg: 16 });
    }
  } else if (id === 'storm_warden') {
    // Ch.8 UNIKALI MECHANIKA: BESISUKANTIS 3D ŽAIBO LAZERIO SPINDULYS!
    const dirSign = Math.random() < 0.5 ? 1 : -1;
    const startA = ang - dirSign * 0.65;
    spawnSweepingLaser(e, startA, dirSign * 1.35, 0.72, 1.15);
    if (p2) spawnSweepingLaser(e, startA + Math.PI, dirSign * 1.35, 0.72, 1.15);
  } else if (id === 'blood_lord') {
    // Ch.9 UNIKALI MECHANIKA: 3 ŽINGSNIŲ GRANDININIS DASH + SPROGSTANČIOS KRAUJO MINOS!
    e.chainDashesLeft = p2 ? 3 : 2;
    e.dashTimer = 0.01;
  } else if (id === 'astral_emperor') {
    // Ch.10 UNIKALI MECHANIKA: ORBITUOJANTYS ŽVAIGŽDŽIŲ SKYDAS + BESIPLEČIANČIOS ŽIEDŲ SIENOS SU TARPU!
    ensureAstralOrbits(e, p2 ? 5 : 3);
    const n = p2 ? 16 : 12;
    const safeGap = Math.floor(Math.random() * n);
    for (let i = 0; i < n; i++) {
      if (i === safeGap || i === (safeGap + 1) % n) continue;
      const a = (i / n) * Math.PI * 2;
      fireEnemyBullet(e.x, e.z, a, 5.2, true, 'void', { life: 3.6, dmg: 19 });
    }
  } else {
    // Ch.5 Void Overlord: lanko plazmos sferos + teleportacija
    for (const off of [-0.5, 0.5]) {
      fireEnemyBullet(e.x, e.z, ang + off, 5.0, true, 'void', {
        homingTurn: 1.05, life: 3.5, dmg: 18,
      });
    }
    fireEnemyBullet(e.x, e.z, ang, 6.6, true, 'void', { bouncesLeft: 1, life: 3.2 });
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
  if (e.animObj && e.animObj.mixer) {
    e.animObj.mixer.update(dt);
    playCharAnim(e.animObj, 'run');
  }

  // Perėjimas į 2 fazę (< 50% HP) — drama su smūgio banga ir ENRAGED!
  if (e.phase === 1 && e.hp <= e.maxHp * 0.5) {
    e.phase = 2;
    G.shake = 0.52;
    if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(e.x, e.z, 5.5, 0xff5252);
    spawnParticles(e.x, 1.2, e.z, 0xff1744, 28, 6.4);
    spawnFloatingText(e.x, 2.5, e.z, 'ENRAGED!', '#ff5252', 1.4);
    if (typeof SFX !== 'undefined') SFX.bossWarn();
  }

  // Antra uždelsta salvė (Ice Titan besisukantis kryžius)
  if (e.pendingSecondVolley > 0) {
    e.pendingSecondVolley -= dt;
    if (e.pendingSecondVolley <= 0) {
      e.spiralAngle += 0.4;
      for (let i = 0; i < 4; i++) {
        fireEnemyBullet(e.x, e.z, e.spiralAngle + (i * Math.PI) / 2, 6.5, true, 'ice', { bouncesLeft: 1, life: 3.2 });
      }
    }
  }
  // Thorn Queen 2 fazės uždelsti burst šūviai (be setTimeout)
  if (e.pendingThornBursts > 0) {
    e.pendingThornCd -= dt;
    if (e.pendingThornCd <= 0) {
      e.pendingThornBursts--;
      e.pendingThornCd = 0.14;
      const aNow = Math.atan2(G.playerPos.z - e.z, G.playerPos.x - e.x);
      fireEnemyBullet(e.x, e.z, aNow, 6.8, true, 'venom', { life: 2.6, dmg: 15 });
    }
  }
  // Sand Pharaoh 2 fazės antroji smėlio banga (be setTimeout)
  if (e.pendingSandWallT > 0) {
    e.pendingSandWallT -= dt;
    if (e.pendingSandWallT <= 0) {
      const a2 = Math.atan2(G.playerPos.z - e.z, G.playerPos.x - e.x);
      fireSandWall(e, a2);
    }
  }

  // Judėjimas (BFS aplink kolonas)
  const dx = G.playerPos.x - e.x, dz = G.playerPos.z - e.z;
  const d = Math.hypot(dx, dz);
  const ang = Math.atan2(dz, dx);
  const spd = e.def.speed * (e.phase === 2 ? 1.30 : 1.0);

  if (d > e.def.r + 0.35) {
    const clear = !segmentHitsObstacle(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.65);
    const dir = clear ? { x: Math.cos(ang), z: Math.sin(ang) } : getNavDirection(e.x, e.z);
    e.x += dir.x * spd * dt;
    e.z += dir.z * spd * dt;
  }
  if (d < e.def.r + 0.72) damagePlayer(20);

  e.group.rotation.y = -ang + Math.PI / 2;

  // Ataka be išankstinio pranešimo / žiedo (staigmena žaidėjui)
  e.attackCd -= dt;
  if (e.attackCd <= 0) {
    executeBossAttack(e);
    e.attackCd = e.phase === 2 ? 1.25 : 1.75;
  }

  // Padėjėjų iškvietimas boso kovoje (greitesnis spawn + limitas pagal Chapter: Ch1-2 max 2, Ch3-4 max 4, Ch5+ max 6)
  const ch = G.biomeIdx + 1;
  const maxMinions = ch >= 5 ? 6 : (ch >= 3 ? 4 : 2);
  const aliveMinions = G.enemies3D.filter((m) => !m.dead && !m.isBoss).length;
  e.summonCd -= dt;
  if (e.summonCd <= 0 && aliveMinions < maxMinions && FX.spawnMarkers.length === 0) {
    e.summonCd = e.phase === 2 ? 3.8 : 5.0;
    const toSpawn = Math.min(2, maxMinions - aliveMinions);
    const biome = getCurrentBiome();
    const sig = (biome && biome.signatureEnemies && biome.signatureEnemies.length)
      ? biome.signatureEnemies
      : (biome && biome.enemies ? biome.enemies : ['imp']);
    const pts = [];
    for (let i = 0; i < toSpawn; i++) {
      const p = findSafeSpawnPoint();
      pts.push({ x: p.x, z: p.z, type: sig[rndi(0, sig.length - 1)] });
    }
    scheduleWaveMarkers(pts, 0.95, (list) => {
      if (G.mode !== 'PLAY' || !G.boss || G.boss.dead) return;
      for (const p of list) spawnMinionAt(p.type, p.x, p.z);
    });
  }

  updateBossFX(dt, t);

  // Sand Pharaoh: Sand Vortex gentle gravity pull
  if (e.vortexT > 0) {
    e.vortexT -= dt;
    const pdx = e.x - G.playerPos.x, pdz = e.z - G.playerPos.z;
    const pd = Math.hypot(pdx, pdz) || 1;
    if (pd > 1.8) {
      G.playerPos.x += (pdx / pd) * 2.4 * dt;
      G.playerPos.z += (pdz / pd) * 2.4 * dt;
      resolveCircleObstacles(G.playerPos, 0.42);
    }
    if (Math.random() < dt * 18) spawnParticles(G.playerPos.x, 0.4, G.playerPos.z, 0xffd54f, 1, 2.2);
  }

  // Blood Lord: Triple Chain Dash with 0.45s red aim line telegraph + Blood Mines
  if (e.chainDashesLeft > 0 || e.dashActiveT > 0 || e.dashWindupT > 0) {
    if (e.dashActiveT > 0) {
      e.dashActiveT -= dt;
      e.x += Math.cos(e.dashAng) * 10.0 * dt;
      e.z += Math.sin(e.dashAng) * 10.0 * dt;
      e.mineDropT = (e.mineDropT || 0) - dt;
      if (e.mineDropT <= 0) {
        e.mineDropT = 0.15;
        spawnBloodMine(e.x, e.z, 0.90);
      }
      if (e.dashActiveT <= 0 && e.chainDashesLeft > 0) {
        e.dashTimer = 0.08;
      }
    } else if (e.dashWindupT > 0) {
      e.dashWindupT -= dt;
      e.group.rotation.y = -e.dashAng + Math.PI / 2;
      if (e.dashWindupT <= 0) {
        e.dashActiveT = 0.34;
      }
    } else {
      e.dashTimer -= dt;
      if (e.dashTimer <= 0 && e.chainDashesLeft > 0) {
        e.chainDashesLeft--;
        e.dashAng = Math.atan2(G.playerPos.z - e.z, G.playerPos.x - e.x);
        e.dashWindupT = 0.45;
        spawnDashTelegraphLine(e.x, e.z, e.dashAng, 4.2, 0.45);
      }
    }
  }

  // Teleportacija su pažymėta nusileidimo vieta (TIK Void Overlord — kad nesikartotų!)
  if (e.bossId === 'void_overlord') {
    if (e.teleDest) {
      e.telegraphT -= dt;
      e.teleDestRing.visible = true;
      e.teleDestRing.position.set(e.teleDest.x, 0.06, e.teleDest.z);
      e.teleDestRing.scale.setScalar(1.15 + Math.sin(t * 22) * 0.2);
      if (e.telegraphT <= 0) {
        e.teleDestRing.visible = false;
        spawnParticles(e.x, 1.0, e.z, 0x7c4dff, 14, 4.5);
        e.x = e.teleDest.x; e.z = e.teleDest.z;
        e.teleDest = null;
        spawnParticles(e.x, 1.0, e.z, 0x7c4dff, 20, 5.5);
        if (Math.hypot(G.playerPos.x - e.x, G.playerPos.z - e.z) < 1.35) {
          damagePlayer(20);
        }
      }
    } else {
      e.teleCd -= dt;
      if (e.teleCd <= 0) {
        e.teleCd = e.phase === 2 ? 4.5 : 6.0;
        const tx = clamp(G.playerPos.x + rnd(-0.6, 0.6), -ROOM_W / 2 + 1.4, ROOM_W / 2 - 1.4);
        const tz = clamp(G.playerPos.z + rnd(-0.6, 0.6), -ROOM_H / 2 + 1.6, ROOM_H / 2 - 1.6);
        if (!pointHitsObstacle(tx, tz, 0.9)) {
          e.teleDest = { x: tx, z: tz };
          e.telegraphT = 0.70;
        }
      }
    }
  }

  // Ribos ir kliūtys
  e.x = clamp(e.x, -ROOM_W / 2 + 1.0, ROOM_W / 2 - 1.0);
  e.z = clamp(e.z, -ROOM_H / 2 + 1.2, ROOM_H / 2 - 1.2);
  resolveCircleObstacles(e, 0.75);
  e.group.position.set(e.x, Math.sin(e.animPhase * 3.5) * 0.08, e.z);
  if (e.auraRing) {
    e.auraRing.position.set(e.x, 0.045, e.z);
    e.auraRing.rotation.z = t * (e.phase === 2 ? 2.6 : 1.1);
    const pulse = 1 + Math.sin(t * (e.phase === 2 ? 7 : 3.5)) * 0.08;
    e.auraRing.scale.setScalar(pulse);
    e.auraRing.material.color.setHex(e.phase === 2 ? 0xff1744 : e.def.accent);
    e.auraRing.material.opacity = e.phase === 2 ? 0.80 : 0.52;
  }
  if (e.shootAnimT > 0) {
    e.shootAnimT = Math.max(0, e.shootAnimT - dt);
    const sp = Math.sin((e.shootAnimT / 0.32) * Math.PI);
    e.group.scale.set(1 + sp * 0.14, 1 - sp * 0.08, 1 + sp * 0.22);
    e.group.rotation.x = sp * 0.18;
  } else {
    e.group.rotation.x *= 0.8;
    e.group.scale.setScalar(e.hitT > 0 ? 1 + e.hitT * 0.25 : 1);
  }
}

function drawBossHUD() {
  const b = G.boss;
  if (!b || b.dead) return;
  const bw = Math.min(G.W - 48, 340), bh = 16;
  const bx = (G.W - bw) / 2, by = 68 + (G.safeTop || 0);
  const frac = clamp(b.hp / b.maxHp, 0, 1);
  if (b.hpTrailPct === undefined || b.hpTrailPct < frac) b.hpTrailPct = frac;
  else b.hpTrailPct = Math.max(frac, b.hpTrailPct - 0.010);

  hx.fillStyle = 'rgba(0,0,0,0.65)';
  hx.beginPath(); hx.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 8); hx.fill();
  if (b.hpTrailPct > frac + 0.006) {
    hx.fillStyle = 'rgba(255, 235, 160, 0.85)';
    hx.beginPath(); hx.roundRect(bx, by, bw * b.hpTrailPct, bh, 6); hx.fill();
  }
  hx.fillStyle = b.phase === 2 ? '#ff1744' : '#ff9100';
  hx.beginPath(); hx.roundRect(bx, by, bw * frac, bh, 6); hx.fill();

  // 50% Phase 2 žymeklis
  hx.fillStyle = 'rgba(255,255,255,0.85)';
  hx.fillRect(bx + bw * 0.5 - 1, by - 1, 2, bh + 2);

  hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
  const pTxt = b.phase === 2 ? '  [PHASE 2]' : '';
  hx.fillText(`${b.def.title}${pTxt}`, G.W / 2, by + bh - 3);
}
