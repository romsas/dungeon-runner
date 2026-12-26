'use strict';
/* ============================================================
   js3d/enemies.js — 10 skirtingų 3D monstrų rūšių, 1–3 bangos (waves),
                     ⊗ spawn žymekliai, 0.6s spawn animacija ir BFS navigacija
   ============================================================ */

const ENEMY_DEFS = {
  skeleton:       { type: 'skeleton',       r: 0.45, hp: 35, speed: 1.70, dmg: 12, score: 15, ai: 'chase' },
  spider:         { type: 'spider',         r: 0.38, hp: 24, speed: 2.30, dmg: 8,  score: 20, ai: 'shooter' },
  imp:            { type: 'imp',            r: 0.30, hp: 15, speed: 3.10, dmg: 7,  score: 12, ai: 'fly_chase' },
  fire_elemental: { type: 'fire_elemental', r: 0.40, hp: 32, speed: 2.00, dmg: 10, score: 25, ai: 'fan_shooter' },
  lava_brute:     { type: 'lava_brute',     r: 0.56, hp: 68, speed: 1.25, dmg: 16, score: 30, ai: 'chase' },
  ice_golem:      { type: 'ice_golem',      r: 0.48, hp: 46, speed: 1.50, dmg: 11, score: 25, ai: 'fast_shooter' },
  frost_wisp:     { type: 'frost_wisp',     r: 0.32, hp: 20, speed: 3.30, dmg: 8,  score: 18, ai: 'fly_chase' },
  spore_spitter:  { type: 'spore_spitter',  r: 0.44, hp: 46, speed: 1.50, dmg: 11, score: 28, ai: 'cross_shooter' },
  thorn_stalker:  { type: 'thorn_stalker',  r: 0.42, hp: 42, speed: 2.60, dmg: 14, score: 26, ai: 'dash_chase' },
  void_eye:       { type: 'void_eye',       r: 0.40, hp: 42, speed: 2.10, dmg: 11, score: 32, ai: 'blink_shooter' },
  // 6 nauji šaudantys monstrai su unikaliomis atakomis
  ember_mage:     { type: 'ember_mage',     r: 0.42, hp: 36, speed: 1.65, dmg: 10, score: 28, ai: 'homing_slow' },
  magma_bomber:   { type: 'magma_bomber',   r: 0.46, hp: 44, speed: 1.45, dmg: 12, score: 30, ai: 'split_bomb' },
  cryo_archer:    { type: 'cryo_archer',    r: 0.40, hp: 36, speed: 1.85, dmg: 10, score: 28, ai: 'bounce_shot' },
  blizzard_orb:   { type: 'blizzard_orb',   r: 0.38, hp: 34, speed: 2.00, dmg: 10, score: 28, ai: 'spiral_shooter' },
  vine_lancer:    { type: 'vine_lancer',    r: 0.42, hp: 40, speed: 2.05, dmg: 10, score: 30, ai: 'burst_shooter' },
  void_weaver:    { type: 'void_weaver',    r: 0.42, hp: 46, speed: 2.15, dmg: 11, score: 35, ai: 'homing_blink' },
  // 2 sunkūs melee monstrai su DASH ir TELEPORT
  shadow_dasher:  { type: 'shadow_dasher',  r: 0.44, hp: 58, speed: 2.40, dmg: 16, score: 34, ai: 'dash_chase' },
  void_assassin:  { type: 'void_assassin',  r: 0.42, hp: 54, speed: 2.55, dmg: 17, score: 38, ai: 'tele_chase' },
  // 6 nauji monstrai su unikaliomis atakomis (v1.46)
  sand_crab:      { type: 'sand_crab',      r: 0.44, hp: 46, speed: 2.10, dmg: 12, score: 30, ai: 'burrow_ambush' },
  laser_sentinel: { type: 'laser_sentinel', r: 0.42, hp: 40, speed: 1.50, dmg: 14, score: 34, ai: 'sniper_beam' },
  mortar_golem:   { type: 'mortar_golem',   r: 0.52, hp: 62, speed: 1.30, dmg: 14, score: 34, ai: 'lob_mortar' },
  bone_shielder:  { type: 'bone_shielder',  r: 0.46, hp: 56, speed: 1.45, dmg: 14, score: 28, ai: 'shield_advance' },
  plague_bat:     { type: 'plague_bat',     r: 0.34, hp: 28, speed: 2.85, dmg: 9,  score: 24, ai: 'fly_strafe' },
  frost_witch:    { type: 'frost_witch',    r: 0.42, hp: 40, speed: 1.75, dmg: 11, score: 32, ai: 'ring_caster' },
};

function makeEnemy3D(def) {
  const g = new THREE.Group();
  const mat = SHARED.enemyMats[def.type] || SHARED.enemyMats.skeleton;
  const parts = { legs: [], arms: [], body: null, eyes: [] };

  // 1. Jei yra KayKit CC0 animuotas modelis — naudojam jį su AnimationMixer!
  if (typeof cloneAnimatedCharacter === 'function') {
    const kk = cloneAnimatedCharacter(def.type);
    if (kk) {
      g.add(kk.root);
      parts.body = kk.root;
      return {
        group: g, parts, def, x: 0, z: 0,
        hp: def.hp, maxHp: def.hp,
        hitT: 0, animPhase: rnd(0, 10), shootT: rnd(0.35, 0.75),
        spawnT: 0, dead: false, isBoss: false,
        animObj: kk,
      };
    }
  }

  // 2. Jei užkrautas Blender .glb modelis — naudojam jį
  if (typeof cloneAssetModel === 'function') {
    const glb = cloneAssetModel(def.type);
    if (glb) {
      g.add(glb);
      parts.body = glb;
      return {
        group: g, parts, def, x: 0, z: 0,
        hp: def.hp, maxHp: def.hp,
        hitT: 0, animPhase: rnd(0, 10), shootT: rnd(0.35, 0.75),
        spawnT: 0, dead: false, isBoss: false,
      };
    }
  }

  if (def.type === 'skeleton') {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(def.r, 12, 12), mat);
    skull.position.y = 0.75; skull.castShadow = true;
    g.add(skull); parts.body = skull;
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.6, 10, 10), mat);
    jaw.position.set(0, 0.55, 0.1); jaw.scale.set(1, 0.7, 1); g.add(jaw);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), SHARED.redEyeMat);
      eye.position.set(sx * 0.16, 0.78, 0.38); g.add(eye);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 8), mat);
      leg.position.set(sx * 0.15, 0.25, 0); leg.castShadow = true; g.add(leg); parts.legs.push(leg);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 8), mat);
      arm.position.set(sx * 0.4, 0.6, 0); g.add(arm); parts.arms.push(arm);
    }
  } else if (def.type === 'spider') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(def.r, 12, 12), mat);
    belly.position.y = 0.4; belly.scale.set(1.1, 0.8, 1.2); belly.castShadow = true;
    g.add(belly); parts.body = belly;
    const head = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.6, 10, 10), mat);
    head.position.set(0, 0.45, 0.4); g.add(head);
    for (const [ax, ay] of [[-0.15, 0.55], [0.15, 0.55], [-0.25, 0.45], [0.25, 0.45]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), SHARED.spiderEyeMat);
      eye.position.set(ax, ay, 0.62); g.add(eye);
    }
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1, idx = i % 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), SHARED.darkMat);
      leg.position.set(side * 0.35, 0.3, (idx - 1.5) * 0.2); leg.rotation.z = side * 0.8;
      g.add(leg); parts.legs.push(leg);
    }
  } else if (def.type === 'imp') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(def.r, 12, 12), mat);
    body.position.y = 0.45; body.castShadow = true; g.add(body); parts.body = body;
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), SHARED.impHornMat);
      horn.position.set(sx * 0.15, 0.75, 0); horn.rotation.z = sx * -0.3; g.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), SHARED.impEyeMat);
      eye.position.set(sx * 0.12, 0.5, 0.25); g.add(eye);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 8), mat);
      leg.position.set(sx * 0.12, 0.15, 0); g.add(leg); parts.legs.push(leg);
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), SHARED.impWingMat);
      wing.position.set(sx * 0.35, 0.55, -0.1); wing.rotation.y = sx * 0.5; g.add(wing); parts.arms.push(wing);
    }
  } else if (def.type === 'fire_elemental') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(def.r, 1), mat);
    core.position.y = 0.75; core.castShadow = true; g.add(core); parts.body = core;
    for (const sx of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), SHARED.impEyeMat);
      orb.position.set(sx * 0.48, 0.75, 0); g.add(orb); parts.arms.push(orb);
    }
  } else if (def.type === 'lava_brute') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.65), mat);
    torso.position.y = 0.78; torso.castShadow = true; g.add(torso); parts.body = torso;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), mat);
    head.position.set(0, 1.32, 0.06); g.add(head);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), SHARED.impEyeMat);
      eye.position.set(sx * 0.12, 1.34, 0.27); g.add(eye);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.28), mat);
      leg.position.set(sx * 0.24, 0.21, 0); g.add(leg); parts.legs.push(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.24), mat);
      arm.position.set(sx * 0.56, 0.72, 0.1); g.add(arm); parts.arms.push(arm);
    }
  } else if (def.type === 'ice_golem') {
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(def.r, 0), mat);
    body.position.y = 0.72; body.castShadow = true; g.add(body); parts.body = body;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 5), mat);
    spike.position.set(0, 1.25, 0); g.add(spike);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 6), mat);
      leg.position.set(sx * 0.2, 0.21, 0); g.add(leg); parts.legs.push(leg);
    }
  } else if (def.type === 'frost_wisp') {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(def.r, 12, 12), mat);
    orb.position.y = 0.8; g.add(orb); parts.body = orb;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 16), mat);
    ring.position.y = 0.8; ring.rotation.x = Math.PI / 2; g.add(ring); parts.arms.push(ring);
  } else if (def.type === 'spore_spitter') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8), SHARED.enemyMats.skeleton);
    stem.position.y = 0.28; g.add(stem);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.48, 10), mat);
    cap.position.y = 0.72; cap.castShadow = true; g.add(cap); parts.body = cap;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), SHARED.spiderEyeMat);
      eye.position.set(sx * 0.13, 0.42, 0.2); g.add(eye);
    }
  } else if (def.type === 'thorn_stalker') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 7), mat);
    body.position.y = 0.62; body.castShadow = true; g.add(body); parts.body = body;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), SHARED.redEyeMat);
      eye.position.set(sx * 0.12, 0.75, 0.24); g.add(eye);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 6), mat);
      leg.position.set(sx * 0.16, 0.2, 0); g.add(leg); parts.legs.push(leg);
    }
  } else {
    // void_eye
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(def.r, 14, 14), mat);
    eyeBall.position.y = 0.85; eyeBall.castShadow = true; g.add(eyeBall); parts.body = eyeBall;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), SHARED.impEyeMat);
    pupil.position.set(0, 0.85, def.r * 0.82); g.add(pupil);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 18), mat);
    halo.position.y = 0.85; g.add(halo); parts.arms.push(halo);
  }

  return {
    group: g, parts, def, x: 0, z: 0,
    hp: def.hp, maxHp: def.hp,
    hitT: 0, animPhase: rnd(0, 10), shootT: rnd(0.35, 0.75),
    spawnT: 0, dead: false, isBoss: false,
  };
}

function disposeEnemyMesh(e) {
  G.scene.remove(e.group);
  const disposeMats = (mats) => {
    if (!mats) return;
    for (const m of mats) {
      if (m && typeof m.dispose === 'function') m.dispose();
    }
  };
  if (e.animObj && e.animObj.root && e.animObj.root.userData) {
    disposeMats(e.animObj.root.userData._clonedMats);
  }
  if (e.group && e.group.userData) {
    disposeMats(e.group.userData._clonedMats);
  }
  if (e.telegraphRing) G.scene.remove(e.telegraphRing);
  if (e.teleDestRing) G.scene.remove(e.teleDestRing);
  if (e.frostRing) G.scene.remove(e.frostRing);
  if (e.eliteRing) G.scene.remove(e.eliteRing);
  if (e.auraRing) { G.scene.remove(e.auraRing); if (e.auraRing.material) e.auraRing.material.dispose(); }
}

function findSafeSpawnPoint() {
  for (let tries = 0; tries < 35; tries++) {
    const x = rnd(-ROOM_W / 2 + 1.4, ROOM_W / 2 - 1.4);
    const z = rnd(-ROOM_H / 2 + 1.6, ROOM_H / 2 - 1.6);
    const farFromPlayer = Math.hypot(x - G.playerPos.x, z - G.playerPos.z) > 3.2;
    if (farFromPlayer && !pointHitsObstacle(x, z, 0.65)) return { x, z };
  }
  return { x: rnd(-4, 4), z: rnd(-5, 5) };
}

function spawnMinionAt(type, x, z, opts) {
  const o = opts || {};
  const def = ENEMY_DEFS[type] || ENEMY_DEFS.imp;
  const e = makeEnemy3D(def);
  if (typeof attachContactShadow === 'function') {
    attachContactShadow(e.group, Math.max(0.75, def.r * 2.1));
  }
  // 1 biomas (biomeIdx=0) lieka lengvas; nuo 2 biomo pasikartojantys ir nauji monstrai švelniai stiprėja
  const endlessMul = G.isEndless ? (1 + (G.run.room - 1) * 0.08) : 1.0;
  const hpScale = (G.biomeIdx === 0
    ? (1 + (G.run.room - 1) * 0.12)
    : (1 + G.biomeIdx * 0.22 + (G.run.room - 1) * 0.10)) * endlessMul;
  e.x = x; e.z = z;
  e.hp = Math.round(def.hp * hpScale * (o.isMiniSplit ? 0.45 : (o.isElite ? 1.75 : 1.0)));
  e.maxHp = e.hp;
  e.fireRateMul = G.biomeIdx === 0 ? 1.0 : Math.pow(0.88, G.biomeIdx); // ~12% greičiau už kiekvieną biomą
  e.bulletSpdMul = G.biomeIdx === 0 ? 1.0 : (1 + G.biomeIdx * 0.06);
  e.baseScale = (G.biomeIdx === 0 ? 1.0 : (1 + G.biomeIdx * 0.04)) * (o.isMiniSplit ? 0.74 : (o.isElite ? 1.22 : 1.0));
  if (o.isElite) {
    const affixes = ['swift', 'shielded', 'splitter'];
    e.isElite = true;
    e.eliteAffix = affixes[rndi(0, affixes.length - 1)];
    if (e.eliteAffix === 'swift') {
      e.fireRateMul *= 0.70;
      e.speedMul = 1.35;
    } else if (e.eliteAffix === 'shielded') {
      e.eliteShields = 2;
    }
    if (SHARED.eliteRingGeo && SHARED.eliteRingMat) {
      const er = new THREE.Mesh(SHARED.eliteRingGeo, SHARED.eliteRingMat);
      er.rotation.x = -Math.PI / 2;
      er.position.set(x, 0.055, z);
      G.scene.add(er);
      e.eliteRing = er;
    }
  }
  e.speedMul = e.speedMul || 1.0;
  e.faceAng = Math.PI;
  e.burrowCd = rnd(2.6, 3.8);
  e.burrowT = 0;
  e.aimBeamT = 0;
  e.aimAng = 0;
  e.invuln = false;
  e.spiralPhase = rnd(0, Math.PI * 2);
  e.dashCd = rnd(1.8, 3.0);
  e.windupT = 0;
  e.dashT = 0;
  e.dashAng = 0;
  e.teleCd = rnd(2.2, 3.4);
  e.teleWaitT = 0;
  e.teleDest = null;
  if (def.ai === 'tele_chase') {
    const tr = new THREE.Mesh(SHARED.telegraphGeo, SHARED.portalRingMat);
    tr.rotation.x = -Math.PI / 2;
    tr.position.set(x, 0.06, z);
    tr.visible = false;
    G.scene.add(tr);
    e.teleDestRing = tr;
  }
  e.spawnT = 0;
  e.group.position.set(x, 0, z);
  e.group.scale.setScalar(0.01);
  G.enemies3D.push(e);
  G.scene.add(e.group);
  spawnParticles(x, 0.4, z, 0xff5252, 8, 3.5);
  return e;
}

/* ---------- 1–3 bangų (waves) sistema su raudonais ⊗ žymekliais ---------- */
function startRoomWaves(room, biome) {
  for (const e of G.enemies3D) disposeEnemyMesh(e);
  G.enemies3D = [];
  G.boss = null;

  const isBossRoom = G.isBossRush ? true : (G.isEndless ? (room % 5 === 0) : (room >= biome.rooms));
  if (isBossRoom && typeof spawnBoss3D === 'function') {
    G.wave = 1;
    G.waveTotal = 1;
    const pts = [{ x: 0, z: -ROOM_H / 2 + 4.2, isBoss: true }];
    scheduleWaveMarkers(pts, 1.5, () => {
      if (G.mode !== 'PLAY') return;
      const bScale = G.isBossRush
        ? ((G.bossRush.scaleBase || 1.0) + G.bossRush.index * (G.bossRush.scaleStep || 0.10))
        : (1 + G.biomeIdx * 0.35) * (G.isEndless ? (1 + (room - 1) * 0.08) : 1.0);
      spawnBoss3D(biome.boss, bScale);
    });
    return;
  }

  // 1–3 bangos priklausomai nuo kambario numerio
  G.wave = 1;
  G.waveTotal = room <= 2 ? rndi(1, 2) : (room <= 6 ? 2 : rndi(2, 3));
  triggerCurrentWave(room, biome);
}

const ISLAND_ALLOWED_AIS = [
  'shooter', 'fly_chase', 'fan_shooter', 'fast_shooter', 'cross_shooter',
  'blink_shooter', 'homing_slow', 'split_bomb', 'bounce_shot', 'spiral_shooter',
  'burst_shooter', 'homing_blink', 'sniper_beam', 'lob_mortar', 'fly_strafe', 'ring_caster',
];

function isIslandAllowedEnemy(type) {
  const def = ENEMY_DEFS[type];
  if (!def) return false;
  // Griežta taisyklė: vandens atskirtose salose tik šaudantys arba skraidantys monstrai!
  return ISLAND_ALLOWED_AIS.indexOf(def.ai) !== -1;
}

function triggerCurrentWave(room, biome) {
  const sig = biome.signatureEnemies && biome.signatureEnemies.length ? biome.signatureEnemies : (biome.enemies || ['skeleton', 'spider', 'imp']);
  const guests = biome.guestEnemies && biome.guestEnemies.length ? biome.guestEnemies : sig;
  const allBiome = biome.enemies && biome.enemies.length ? biome.enemies : sig;
  const islandSig = sig.filter(isIslandAllowedEnemy);
  const islandAll = allBiome.filter(isIslandAllowedEnemy);
  const count = clamp(2 + Math.floor(room * 0.45) + (G.wave - 1), 2, 6);
  const spawnList = [];
  const maxGuests = Math.max(1, Math.round(count * 0.25));
  let guestsPicked = 0;
  let eliteAssigned = false;
  const allowElite = (G.biomeIdx >= 1 || G.isEndless) && Math.random() < 0.22;
  for (let i = 0; i < count; i++) {
    const pt = findSafeSpawnPoint();
    const onIsland = typeof isPointOnIsolatedIsland === 'function' && isPointOnIsolatedIsland(pt.x, pt.z);
    let pool;
    const allowGuest = guestsPicked < maxGuests && guests !== sig;
    if (onIsland) {
      if (islandSig.length && (!allowGuest || Math.random() < 0.80)) pool = islandSig;
      else if (islandAll.length) { pool = islandAll; guestsPicked++; }
      else pool = ['spider', 'imp', 'plague_bat'];
    } else {
      // 80% tikimybė to Chapterio firminiams monstrams, max 25% (1 svečias bangai)
      if (!allowGuest || Math.random() < 0.80) {
        pool = sig;
      } else {
        pool = guests;
        guestsPicked++;
      }
    }
    const type = pool[rndi(0, pool.length - 1)];
    const isElite = allowElite && !eliteAssigned && i === 0;
    if (isElite) eliteAssigned = true;
    spawnList.push({ x: pt.x, z: pt.z, type, isElite });
  }
  scheduleWaveMarkers(spawnList, 1.5, (pts) => {
    if (G.mode !== 'PLAY') return;
    for (const p of pts) {
      spawnMinionAt(p.type, p.x, p.z, { isElite: !!p.isElite });
    }
  });
}

function updateEnemies(dt, t) {
  if (G.enemies3D.length > 0) updateNavField(G.playerPos.x, G.playerPos.z);

  for (let ei = 0; ei < G.enemies3D.length; ei++) {
    const e = G.enemies3D[ei];
    if (e.dead) continue;

    // Elementiniai DoT (Fire Burn, Poison) + Frost sulėtinimas + matomas ledo žiedas ant sulėtintų priešų!
    if (typeof updateEntityHitFlash === 'function') updateEntityHitFlash(e, dt);
    let dtEff = dt;
    if (e.frostT > 0) {
      e.frostT -= dt;
      dtEff = dt * (1 - (e.frostSlow || 0.32));
      if (!e.frostRing && SHARED.frostRingGeo && SHARED.frostRingMat) {
        e.frostRing = new THREE.Mesh(SHARED.frostRingGeo, SHARED.frostRingMat);
        e.frostRing.rotation.x = -Math.PI / 2;
        e.frostRing.scale.setScalar(e.def.r);
        G.scene.add(e.frostRing);
      }
      if (e.frostRing) {
        e.frostRing.visible = true;
        e.frostRing.position.set(e.x, 0.07, e.z);
        e.frostRing.rotation.z = t * 2.5;
      }
      if (Math.random() < dt * 8) spawnParticles(e.x, 0.7, e.z, 0x80deea, 1, 1.3);
    } else if (e.frostRing && e.frostRing.visible) {
      e.frostRing.visible = false;
    }
    if (e.burnT > 0 && e.burnDps > 0) {
      e.burnT -= dt;
      e.burnTick = (e.burnTick || 0) + dt;
      if (e.burnTick >= 0.4) {
        e.burnTick = 0;
        if (typeof applyEnemyDamage === 'function') applyEnemyDamage(e, e.burnDps * 0.4, false, 0xff6d00);
        if (e.dead) continue;
      }
    }
    if (e.poisonDps > 0) {
      e.poisonTick = (e.poisonTick || 0) + dt;
      if (e.poisonTick >= 0.5) {
        e.poisonTick = 0;
        if (typeof applyEnemyDamage === 'function') applyEnemyDamage(e, e.poisonDps * 0.5, false, 0x76ff03);
        if (e.dead) continue;
      }
    }

    // Boso atnaujinimas deleguojamas boss.js
    if (e.isBoss && typeof updateBoss === 'function') {
      updateBoss(e, dtEff, t);
      continue;
    }

    // 0.6s sklandi spawn (atsiradimo) animacija — tuo metu monstras dar nešaudo
    if (e.spawnT < 0.6) {
      e.spawnT = Math.min(0.6, e.spawnT + dt);
      const u = e.spawnT / 0.6;
      // lengvas "pop" (overshoot ease-out)
      const s = u < 0.75 ? (u / 0.75) * 1.12 : 1.12 - ((u - 0.75) / 0.25) * 0.12;
      e.group.scale.setScalar(Math.max(0.01, s));
      e.group.position.set(e.x, (1 - u) * -0.35, e.z);
      continue;
    }

    updateSingleEnemy(e, ei, dtEff, t);
  }

  G.enemies3D = G.enemies3D.filter((e) => !e.dead);

  // Bangos / kambario užbaigimas (tik kai nėra aktyvių ⊗ spawn žymeklių)
  if (G.mode === 'PLAY' && G.enemies3D.length === 0 && FX.spawnMarkers.length === 0 && !G.roomCleared) {
    if (G.wave < G.waveTotal) {
      G.wave++;
      spawnFloatingText(G.playerPos.x, 1.8, G.playerPos.z, `WAVE ${G.wave}/${G.waveTotal}`, '#ff8a65', 1.15);
      triggerCurrentWave(G.run.room, getCurrentBiome());
    } else {
      G.roomCleared = true;
      G.run.score += 50;
      if (G.isBossRush && typeof handleBossRushClear === 'function') {
        handleBossRushClear();
        return;
      }
      const biome = getCurrentBiome();
      if (!G.roomTookDamage && !G.isCampfireRoom && !G.isTreasureRoom) {
        G.run.flawlessCount = (G.run.flawlessCount || 0) + 1;
        if (G.save && G.save.stats) {
          G.save.stats.flawless = (G.save.stats.flawless || 0) + 1;
        }
        const bonus = 5 + G.biomeIdx * 2;
        G.run.goldEarned += bonus;
        G.save.gold += bonus;
        if (typeof spawnFloatingText === 'function') {
          spawnFloatingText(G.playerPos.x, 2.0, G.playerPos.z, `FLAWLESS! +${bonus} GOLD`, '#ffd54a', 1.25);
        }
        const canDevil = G.isEndless ? (G.run.room >= 2 && G.run.room % 5 !== 0) : (G.run.room >= 2 && G.run.room < biome.rooms);
        if (canDevil && Math.random() < 0.45) {
          G.pendingDevilDeal = true;
        }
      }
      if (G.isEndless) {
        const be = G.save.bestEndless || { room: 0, score: 0 };
        G.save.bestEndless = { room: Math.max(be.room || 0, G.run.room), score: Math.max(be.score || 0, G.run.score) };
        persistSave();
        if (G.run.room % 5 === 0) {
          G.biomeIdx = (G.biomeIdx + 1) % BIOMES.length;
          if (typeof spawnFloatingText === 'function') {
            spawnFloatingText(0, 2.3, 0, 'NEXT REALM UNLOCKED!', '#80d8ff', 1.3);
          }
        }
        setPortalOpen(true);
      } else {
        persistSave();
        if (G.run.room >= biome.rooms) {
          // Biomas nugalėtas!
          if (G.biomeIdx + 1 >= G.save.unlocked && G.biomeIdx + 1 < BIOMES.length) {
            G.save.unlocked = G.biomeIdx + 2;
          }
          const bestKey = biome.id;
          G.save.best[bestKey] = Math.max(G.save.best[bestKey] || 0, G.run.score);
          persistSave();
          G.mode = 'VICTORY';
          G.uiLockUntil = performance.now() + 450;
          G.uiTouchArmed = false;
          G.stick.active = false;
          if (typeof SFX !== 'undefined') SFX.victory();
        } else {
          setPortalOpen(true);
        }
      }
    }
  }
}

function updateSingleEnemy(e, ei, dt, t) {
    e.animPhase += dt;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.burstLeft > 0) {
      e.burstCd -= dt;
      if (e.burstCd <= 0) {
        e.burstLeft--;
        e.burstCd = 0.14;
        fireEnemyBullet(e.x, e.z, e.burstAng, e.burstSpd, false, 'venom');
      }
    }
    if (e.animObj && e.animObj.mixer) {
      e.animObj.mixer.update(dt);
      playCharAnim(e.animObj, 'run');
    }

    const dx = G.playerPos.x - e.x, dz = G.playerPos.z - e.z;
    const d = Math.hypot(dx, dz);
    const ang = Math.atan2(dz, dx);
    const isFlyer = e.def.ai === 'fly_chase' || e.def.ai === 'fly_strafe' || e.def.ai === 'blink_shooter' || e.def.ai === 'spiral_shooter' || e.def.ai === 'homing_blink';
    const spdEff = e.def.speed * (e.speedMul || 1.0);
    const clearPath = isFlyer
      ? !segmentHitsWall(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.46)
      : !segmentHitsObstacle(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.54);
    const hasLOS = !segmentHitsWall(e.x, e.z, G.playerPos.x, G.playerPos.z, 0.12);
    let moveX = 0, moveZ = 0;

    if (e.eliteRing) {
      e.eliteRing.position.set(e.x, 0.055, e.z);
      e.eliteRing.rotation.z = t * 2.2;
      e.eliteRing.scale.setScalar((e.def.r / 0.42) * (1 + Math.sin(t * 5) * 0.06));
    }

    if (e.def.ai === 'chase' || e.def.ai === 'fly_chase' || e.def.ai === 'shield_advance') {
      const stopDist = Math.max(0.42, e.def.r + 0.22);
      if (d > stopDist) {
        if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
        else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
        e.x += moveX * spdEff * dt;
        e.z += moveZ * spdEff * dt;
      }
      if (d < e.def.r + 0.62) damagePlayer(e.def.dmg);
    } else if (e.def.ai === 'burrow_ambush') {
      // Sand Crab: trumpam įsikasa į smėlį (nepažeidžiamas), išnyra arčiau ir šauna 3 kaulų vėduoklę!
      if (e.burrowT > 0) {
        e.burrowT -= dt;
        e.invuln = true;
        moveX = Math.cos(ang); moveZ = Math.sin(ang);
        e.x += moveX * spdEff * 1.9 * dt;
        e.z += moveZ * spdEff * 1.9 * dt;
        e.group.position.y = -0.32;
        if (Math.random() < dt * 8) spawnParticles(e.x, 0.15, e.z, 0xd4a259, 1, 1.4);
        if (e.burrowT <= 0) {
          e.invuln = false;
          e.group.position.y = 0;
          spawnParticles(e.x, 0.45, e.z, 0xd4a259, 10, 3.8);
          for (const off of [-0.28, 0, 0.28]) {
            fireEnemyBullet(e.x, e.z, ang + off, 5.8 * (e.bulletSpdMul || 1), false, 'bone');
          }
          e.burrowCd = rnd(3.2, 4.4) * (e.fireRateMul || 1);
        }
      } else {
        e.invuln = false;
        if (d > 2.6) {
          if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
          else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
          e.x += moveX * spdEff * dt;
          e.z += moveZ * spdEff * dt;
        }
        e.burrowCd = (e.burrowCd || 2.8) - dt;
        if (e.burrowCd <= 0 && d < 8.5 && d > 2.0) {
          e.burrowT = 0.85;
          spawnParticles(e.x, 0.25, e.z, 0xd4a259, 6, 2.5);
        }
      }
      if (!e.invuln && d < e.def.r + 0.62) damagePlayer(e.def.dmg);
    } else if (e.def.ai === 'dash_chase') {
      // Sunkus melee monstras su DASH puolimu (Shadow Dasher / Thorn Stalker)
      if (e.windupT > 0) {
        e.windupT -= dt;
        e.dashAng = ang;
        if (e.windupT <= 0) {
          e.dashT = 0.34;
          spawnParticles(e.x, 0.6, e.z, 0xff1744, 8, 4.0);
        }
      } else if (e.dashT > 0) {
        e.dashT -= dt;
        moveX = Math.cos(e.dashAng); moveZ = Math.sin(e.dashAng);
        e.x += moveX * e.def.speed * 3.8 * dt;
        e.z += moveZ * e.def.speed * 3.8 * dt;
        if (Math.random() < 0.65) spawnParticles(e.x, 0.5, e.z, 0xd50000, 1, 1.4);
      } else {
        const stopDist = Math.max(0.42, e.def.r + 0.22);
        if (d > stopDist) {
          if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
          else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
          e.x += moveX * e.def.speed * dt;
          e.z += moveZ * e.def.speed * dt;
        }
        e.dashCd -= dt;
        if (e.dashCd <= 0 && d < 7.5 && d > 1.8 && clearPath) {
          e.dashCd = rnd(2.4, 3.3) * (e.fireRateMul || 1);
          e.windupT = 0.36;
          e.dashAng = ang;
          spawnParticles(e.x, 0.7, e.z, 0xff5252, 5, 2.2);
        }
      }
      if (d < e.def.r + 0.65) damagePlayer(e.def.dmg);
    } else if (e.def.ai === 'tele_chase') {
      // Sunkus melee monstras su TELEPORT šalia žaidėjo (Void Assassin)
      if (e.teleDest) {
        e.teleWaitT -= dt;
        if (e.teleDestRing) {
          e.teleDestRing.visible = true;
          e.teleDestRing.position.set(e.teleDest.x, 0.06, e.teleDest.z);
          e.teleDestRing.scale.setScalar(0.75 + Math.sin(t * 22) * 0.16);
        }
        if (e.teleWaitT <= 0) {
          if (e.teleDestRing) e.teleDestRing.visible = false;
          spawnParticles(e.x, 0.7, e.z, 0xaa00ff, 10, 4.0);
          e.x = e.teleDest.x; e.z = e.teleDest.z;
          e.teleDest = null;
          spawnParticles(e.x, 0.7, e.z, 0xd500f9, 12, 4.5);
        }
      } else {
        const stopDist = Math.max(0.42, e.def.r + 0.22);
        if (d > stopDist) {
          if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
          else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
          e.x += moveX * e.def.speed * dt;
          e.z += moveZ * e.def.speed * dt;
        }
        e.teleCd -= dt;
        if (e.teleCd <= 0 && d > 2.4) {
          e.teleCd = rnd(3.0, 4.0) * (e.fireRateMul || 1);
          for (let tries = 0; tries < 12; tries++) {
            const ta = rnd(0, Math.PI * 2);
            const tr = rnd(1.8, 2.6);
            const tx = clamp(G.playerPos.x + Math.cos(ta) * tr, -ROOM_W / 2 + 1.0, ROOM_W / 2 - 1.0);
            const tz = clamp(G.playerPos.z + Math.sin(ta) * tr, -ROOM_H / 2 + 1.2, ROOM_H / 2 - 1.2);
            if (!pointHitsObstacle(tx, tz, 0.55)) {
              e.teleDest = { x: tx, z: tz };
              e.teleWaitT = 0.55;
              break;
            }
          }
        }
      }
      if (d < e.def.r + 0.65) damagePlayer(e.def.dmg);
    } else {
      const want = 5.2;
      if (e.def.ai === 'spiral_shooter' || e.def.ai === 'fly_strafe') {
        // Blizzard Orb / Plague Bat: nuolat skraido ratu aplink žaidėją!
        e.orbitDir = e.orbitDir || (Math.random() < 0.5 ? 1 : -1);
        e.orbitFlipT = (e.orbitFlipT || rnd(2.5, 4.5)) - dt;
        if (e.orbitFlipT <= 0) {
          e.orbitFlipT = rnd(2.8, 4.8);
          e.orbitDir = -e.orbitDir;
        }
        const perp = ang + e.orbitDir * (Math.PI / 2);
        const rad = d > 4.8 ? 0.65 : (d < 3.2 ? -0.65 : 0.0);
        const vx = Math.cos(perp) + Math.cos(ang) * rad;
        const vz = Math.sin(perp) + Math.sin(ang) * rad;
        const len = Math.hypot(vx, vz) || 1;
        moveX = vx / len; moveZ = vz / len;
        e.x += moveX * (e.def.speed * 1.25) * dt;
        e.z += moveZ * (e.def.speed * 1.25) * dt;
      } else if (e.def.ai === 'cross_shooter') {
        // Spore Spitter: nuolat juda/keičia poziciją tarp šūvių (sustoja tik šūvio akimirką)
        e.strafeT = (e.strafeT || 0) - dt;
        if (e.strafeT <= 0) {
          e.strafeT = rnd(1.0, 1.8);
          e.strafeDir = Math.random() < 0.5 ? 1 : -1;
        }
        if (!e.shootAnimT || e.shootAnimT <= 0) {
          if (!hasLOS) {
            const dir = getNavDirection(e.x, e.z);
            moveX = dir.x; moveZ = dir.z;
          } else {
            // juda šonu lanku + švelniai koreguoja atstumą link ~4.8 vnt.
            const perp = ang + (e.strafeDir || 1) * (Math.PI / 2);
            const rad = d > 6.0 ? 0.55 : (d < 3.4 ? -0.55 : 0);
            const vx = Math.cos(perp) + Math.cos(ang) * rad;
            const vz = Math.sin(perp) + Math.sin(ang) * rad;
            const len = Math.hypot(vx, vz) || 1;
            moveX = vx / len; moveZ = vz / len;
          }
          e.x += moveX * e.def.speed * dt;
          e.z += moveZ * e.def.speed * dt;
        }
      } else if (!hasLOS) {
        const dir = getNavDirection(e.x, e.z);
        moveX = dir.x; moveZ = dir.z;
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      } else if (d < want - 1) {
        moveX = -Math.cos(ang); moveZ = -Math.sin(ang);
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      } else if (d > want + 1.2) {
        if (clearPath) { moveX = Math.cos(ang); moveZ = Math.sin(ang); }
        else { const dir = getNavDirection(e.x, e.z); moveX = dir.x; moveZ = dir.z; }
        e.x += moveX * e.def.speed * dt;
        e.z += moveZ * e.def.speed * dt;
      }

      if (e.aimBeamT > 0) {
        e.aimBeamT -= dt;
        if (e.aimBeamT <= 0) {
          fireEnemyBullet(e.x, e.z, e.aimAng, 12.2 * (e.bulletSpdMul || 1), false, 'ice', { life: 2.2, dmg: e.def.dmg });
          e.shootT = rnd(2.2, 3.0) * (e.fireRateMul || 1);
          spawnParticles(e.x, 0.8, e.z, 0x00e5ff, 6, 3.2);
        }
      } else {
        e.shootT -= dt;
        const needLOS = e.def.ai !== 'lob_mortar';
        if (e.shootT <= 0 && d < 11.0 && (!needLOS || hasLOS)) {
          e.shootAnimT = 0.28;
          const fr = e.fireRateMul || 1.0;
          const bSpd = e.bulletSpdMul || 1.0;
          if (e.def.ai === 'sniper_beam') {
            e.aimBeamT = 0.85;
            e.aimAng = ang;
          } else if (e.def.ai === 'lob_mortar') {
            e.shootT = rnd(2.7, 3.6) * fr;
            if (typeof spawnMeteor === 'function') {
              const tx = clamp(G.playerPos.x + rnd(-0.6, 0.6), -ROOM_W / 2 + 1.2, ROOM_W / 2 - 1.2);
              const tz = clamp(G.playerPos.z + rnd(-0.6, 0.6), -ROOM_H / 2 + 1.4, ROOM_H / 2 - 1.4);
              spawnMeteor(tx, tz, 1.05, false, e.def.dmg);
            }
          } else if (e.def.ai === 'fly_strafe') {
            e.shootT = rnd(1.8, 2.5) * fr;
            fireEnemyBullet(e.x, e.z, ang - 0.14, 6.2 * bSpd, false, 'venom');
            fireEnemyBullet(e.x, e.z, ang + 0.14, 6.2 * bSpd, false, 'venom');
          } else if (e.def.ai === 'ring_caster') {
            e.shootT = rnd(2.3, 3.1) * fr;
            for (let k = 0; k < 6; k++) {
              fireEnemyBullet(e.x, e.z, ang + (k * Math.PI * 2) / 6, 5.4 * bSpd, false, 'ice', { life: 2.8 });
            }
          } else if (e.def.ai === 'fan_shooter') {
          e.shootT = rnd(2.1, 3.0) * fr;
          for (const off of [-0.26, 0, 0.26]) fireEnemyBullet(e.x, e.z, ang + off, 5.6 * bSpd, false, 'fire');
        } else if (e.def.ai === 'fast_shooter') {
          e.shootT = rnd(1.8, 2.6) * fr;
          fireEnemyBullet(e.x, e.z, ang, 8.0 * bSpd, false, 'ice');
        } else if (e.def.ai === 'cross_shooter') {
          // Spore Spitter: 8 krypčių (+ ir × — tiesiai ir skersai!)
          e.shootT = rnd(2.0, 2.9) * fr;
          for (let k = 0; k < 8; k++) fireEnemyBullet(e.x, e.z, (k * Math.PI) / 4, 5.6 * bSpd, false, 'spore');
        } else if (e.def.ai === 'blink_shooter') {
          e.shootT = rnd(2.0, 2.9) * fr;
          fireEnemyBullet(e.x, e.z, ang - 0.14, 6.2 * bSpd, false, 'void');
          fireEnemyBullet(e.x, e.z, ang + 0.14, 6.2 * bSpd, false, 'void');
        } else if (e.def.ai === 'homing_slow') {
          // Ember Mage: 1 lėtai sekantis ugnies kamuolys (lengvai išvengiamas lanku)
          e.shootT = rnd(2.4, 3.2) * fr;
          fireEnemyBullet(e.x, e.z, ang, 4.7 * bSpd, false, 'fire', { homingTurn: 1.15, life: 3.1 });
        } else if (e.def.ai === 'split_bomb') {
          // Magma Bomber: lėta bomba, kuri po 1.05s sprogsta į 6 kibirkštis
          e.shootT = rnd(2.6, 3.5) * fr;
          fireEnemyBullet(e.x, e.z, ang, 4.4 * bSpd, false, 'bomb', { splitAfter: 1.05, life: 2.2 });
        } else if (e.def.ai === 'bounce_shot') {
          // Cryo Archer: ledo ietis, 1 kartą atšokanti nuo sienos
          e.shootT = rnd(2.0, 2.8) * fr;
          fireEnemyBullet(e.x, e.z, ang, 6.8 * bSpd, false, 'ice', { bouncesLeft: 1, life: 3.0 });
        } else if (e.def.ai === 'spiral_shooter') {
          // Blizzard Orb: greitesnė 5 spindulių ledo spiralė (1 taikosi tiesiai į žaidėją!)
          e.shootT = rnd(1.45, 1.95) * fr;
          for (let k = 0; k < 5; k++) {
            fireEnemyBullet(e.x, e.z, ang + (k * Math.PI * 2) / 5, 6.4 * bSpd, false, 'ice', { life: 2.9 });
          }
        } else if (e.def.ai === 'burst_shooter') {
          // Vine Lancer: 3 nuodų spjūviai iš eilės per 0.14s
          e.shootT = rnd(2.4, 3.2) * fr;
          fireEnemyBullet(e.x, e.z, ang, 6.4 * bSpd, false, 'venom');
          e.burstLeft = 2;
          e.burstCd = 0.14;
          e.burstAng = ang;
          e.burstSpd = 6.4 * bSpd;
        } else if (e.def.ai === 'homing_blink') {
          // Void Weaver: 2 lėtai sekančios sferos iš šonų (±0.45 rad)
          e.shootT = rnd(2.5, 3.4) * fr;
          fireEnemyBullet(e.x, e.z, ang - 0.45, 4.6 * bSpd, false, 'void', { homingTurn: 1.05, life: 3.2 });
          fireEnemyBullet(e.x, e.z, ang + 0.45, 4.6 * bSpd, false, 'void', { homingTurn: 1.05, life: 3.2 });
        } else {
          e.shootT = rnd(1.8, 2.8) * fr;
          fireEnemyBullet(e.x, e.z, ang, 6.0 * bSpd, false, 'venom');
        }
        }
      }
    }

    // Animacijos pagal tipą
    if (e.parts.legs.length === 2) {
      const sw = Math.sin(e.animPhase * 12) * 0.5;
      e.parts.legs[0].rotation.x = sw;
      e.parts.legs[1].rotation.x = -sw;
      if (e.parts.arms.length === 2 && (e.def.type === 'skeleton' || e.def.type === 'lava_brute')) {
        e.parts.arms[0].rotation.x = -sw * 0.6;
        e.parts.arms[1].rotation.x = sw * 0.6;
      }
      e.group.position.y = Math.abs(Math.sin(e.animPhase * 12)) * 0.08;
    } else if (e.parts.legs.length === 8) {
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const wig = Math.sin(e.animPhase * 10 + i * 1.5) * 0.3;
        e.parts.legs[i].rotation.z = side * 0.8 + wig * side;
      }
    }
    if (e.def.type === 'imp' && e.parts.arms.length === 2) {
      const flap = Math.sin(e.animPhase * 20) * 0.6;
      e.parts.arms[0].rotation.y = 0.5 + flap;
      e.parts.arms[1].rotation.y = -0.5 - flap;
      e.group.position.y = 0.16 + Math.sin(e.animPhase * 4) * 0.08;
    } else if (e.def.type === 'fire_elemental' || e.def.type === 'frost_wisp' || e.def.type === 'void_eye') {
      e.group.position.y = 0.18 + Math.sin(e.animPhase * 5) * 0.1;
      if (e.parts.body && !e.animObj) e.parts.body.rotation.y += dt * 1.8;
    }

    const faceAng = (Math.hypot(moveX, moveZ) > 0.1 && !hasLOS) ? Math.atan2(moveZ, moveX) : ang;
    e.faceAng = faceAng;
    e.group.rotation.y = -faceAng + Math.PI / 2;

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
    // Skraidantys (imp, frost_wisp, void_eye) skrenda virš vandens, o žemės monstrai apeina per BFS
    resolveCircleObstacles(e, 0.4, isFlyer);
    e.group.position.x = e.x;
    e.group.position.z = e.z;
    // Išspjovimo (spit/recoil) ir pataikymo animacija (+ subtilus biomo mastelis)
    const bs = e.baseScale || 1.0;
    if (e.shootAnimT > 0) {
      e.shootAnimT = Math.max(0, e.shootAnimT - dt);
      const sp = Math.sin((e.shootAnimT / 0.28) * Math.PI);
      e.group.scale.set(bs * (1 - sp * 0.16), bs * (1 - sp * 0.10), bs * (1 + sp * 0.34));
      e.group.rotation.x = sp * 0.24;
    } else {
      e.group.rotation.x *= 0.8;
      e.group.scale.setScalar(bs * (e.hitT > 0 ? 1 + e.hitT * 0.45 : 1));
    }
}
