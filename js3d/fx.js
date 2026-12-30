'use strict';
/* ============================================================
   js3d/fx.js — 3D dalelės, kylantys žalos skaičiai, raudoni ⊗ spawn žymekliai, taikinio žiedas
   ============================================================ */

const FX = {
  particles: [],
  texts: [],
  spawnMarkers: [],
  meteors: [],
  bolts: [],
  shockwaves: [],
  flashes: [],
  decals: [],
  deathAnims: [],
  ambient: [],
  ambientBiomeId: null,
};

function spawnMuzzleFlash(x, z, colorHex) {
  if (!SHARED.glowTex || !G.scene) return;
  const mat = new THREE.SpriteMaterial({
    map: SHARED.glowTex, color: colorHex || 0x80d8ff, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, 0.78, z);
  sp.scale.set(0.95, 0.95, 1);
  G.scene.add(sp);
  FX.flashes.push({ sprite: sp, life: 0.09, maxLife: 0.09 });
}

function rebuildAmbientParticles() {
  if (!G.scene || !SHARED.glowTex) return;
  for (const a of FX.ambient) {
    G.scene.remove(a.sprite);
    if (a.sprite.material) a.sprite.material.dispose();
  }
  FX.ambient = [];
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  const id = (biome && biome.id) ? biome.id : 'ruins';
  FX.ambientBiomeId = id;

  const count = G.gfxUltra !== false ? 24 : 10;
  const colMap = {
    ruins:  0xffe082,
    fire:   0xff6d00,
    ice:    0xb3e5fc,
    garden: 0xb2ff59,
    void:   0xb388ff,
    desert: 0xffd54f,
    swamp:  0x76ff03,
    storm:  0x40c4ff,
    crypt:  0xff5252,
    astral: 0xffe082,
  };
  const col = colMap[id] || 0xffe082;
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: col, transparent: true, opacity: rnd(0.35, 0.78),
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const sz = id === 'ice' ? rnd(0.22, 0.42) : id === 'fire' ? rnd(0.20, 0.38) : rnd(0.24, 0.48);
    sp.scale.set(sz, sz, 1);
    sp.position.set(rnd(-ROOM_W / 2, ROOM_W / 2), rnd(0.4, 4.2), rnd(-ROOM_H / 2, ROOM_H / 2));
    G.scene.add(sp);
    FX.ambient.push({
      sprite: sp,
      baseOp: mat.opacity,
      phase: rnd(0, Math.PI * 2),
      vx: id === 'desert' ? rnd(0.9, 1.8) : rnd(-0.35, 0.35),
      vy: (id === 'ice' || id === 'crypt') ? -rnd(0.55, 1.15) : (id === 'fire' || id === 'void' || id === 'astral') ? rnd(0.45, 1.05) : rnd(-0.15, 0.25),
      vz: rnd(-0.25, 0.25),
    });
  }
}

function updateAmbientParticles(dt, t) {
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  const id = (biome && biome.id) ? biome.id : 'ruins';
  if (FX.ambient.length === 0 || FX.ambientBiomeId !== id) {
    rebuildAmbientParticles();
  }
  const hw = ROOM_W / 2 + 0.6, hh = ROOM_H / 2 + 0.6;
  for (const a of FX.ambient) {
    const p = a.sprite.position;
    p.x += (a.vx + Math.sin(t * 1.4 + a.phase) * 0.25) * dt;
    p.y += a.vy * dt;
    p.z += (a.vz + Math.cos(t * 1.2 + a.phase) * 0.20) * dt;
    if (p.y > 4.6) { p.y = 0.25; p.x = rnd(-hw, hw); p.z = rnd(-hh, hh); }
    if (p.y < 0.2) { p.y = 4.4; p.x = rnd(-hw, hw); p.z = rnd(-hh, hh); }
    if (p.x > hw) p.x = -hw;
    if (p.x < -hw) p.x = hw;
    if (p.z > hh) p.z = -hh;
    if (p.z < -hh) p.z = hh;
    a.sprite.material.opacity = a.baseOp * (0.65 + Math.sin(t * 3.2 + a.phase) * 0.35);
  }
}

function triggerEntityHitFlash(entity) {
  if (!entity || !entity.group) return;
  entity.hitFlashT = 0.075;
  entity.group.traverse((o) => {
    if (o.isMesh && o.material && o.material.emissive && !o.userData.isRing) {
      if (o.userData._origEmissive === undefined) {
        o.userData._origEmissive = o.material.emissive.getHex();
        o.userData._origEmissiveInt = o.material.emissiveIntensity || 0;
      }
      o.material.emissive.setHex(0xffffff);
      o.material.emissiveIntensity = 0.85;
    }
  });
}

function updateEntityHitFlash(entity, dt) {
  if (!entity || !entity.hitFlashT || entity.hitFlashT <= 0) return;
  entity.hitFlashT -= dt;
  if (entity.hitFlashT <= 0) {
    entity.hitFlashT = 0;
    if (entity.group) {
      entity.group.traverse((o) => {
        if (o.isMesh && o.material && o.material.emissive && o.userData._origEmissive !== undefined) {
          o.material.emissive.setHex(o.userData._origEmissive);
          o.material.emissiveIntensity = o.userData._origEmissiveInt;
        }
      });
    }
  }
}

function _buildLightningRibbonGeo(pts, halfWidth) {
  const n = pts.length;
  const positions = new Float32Array(n * 2 * 3);
  const indices = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const px = (-tz / len) * halfWidth;
    const pz = (tx / len) * halfWidth;
    const c = pts[i];
    const base = i * 6;
    positions[base] = c.x - px; positions[base + 1] = c.y; positions[base + 2] = c.z - pz;
    positions[base + 3] = c.x + px; positions[base + 4] = c.y; positions[base + 5] = c.z + pz;
    if (i < n - 1) {
      const a = i * 2, b = a + 1, c2 = a + 2, d = a + 3;
      indices.push(a, b, c2, b, d, c2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

function spawnLightningArc(x0, z0, x1, z1) {
  const pts = [];
  const segs = 5;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const jx = (i === 0 || i === segs) ? 0 : rnd(-0.35, 0.35);
    const jz = (i === 0 || i === segs) ? 0 : rnd(-0.35, 0.35);
    pts.push(new THREE.Vector3(x0 + (x1 - x0) * f + jx, 0.85 + rnd(-0.10, 0.10), z0 + (z1 - z0) * f + jz));
  }
  const outerGeo = _buildLightningRibbonGeo(pts, 0.13);
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff, transparent: true, opacity: 0.78, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  G.scene.add(outerMesh);

  const coreGeo = _buildLightningRibbonGeo(pts, 0.045);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.96, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  G.scene.add(coreMesh);

  FX.bolts.push({ outerMesh, coreMesh, life: 0.20, maxLife: 0.20 });
}

function spawnGroundDecal(x, z, radius, colorHex, duration) {
  if (!SHARED.scorchTex || !SHARED.decalGeo || !G.scene) return;
  while (FX.decals.length >= 16) {
    const old = FX.decals.shift();
    G.scene.remove(old.mesh);
    if (old.mesh.material) old.mesh.material.dispose();
  }
  const mat = new THREE.MeshBasicMaterial({
    map: SHARED.scorchTex, color: colorHex || 0x1a0c06, transparent: true, opacity: 0.72, depthWrite: false,
  });
  const mesh = new THREE.Mesh(SHARED.decalGeo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rnd(0, Math.PI * 2);
  mesh.position.set(x, 0.026, z);
  mesh.scale.setScalar((radius || 1.4) / 1.1);
  G.scene.add(mesh);
  const dur = duration || 5.0;
  FX.decals.push({ mesh, life: dur, maxLife: dur });
}

function spawnDeathEffect(e) {
  if (!e) return;
  if (e.telegraphRing) { G.scene.remove(e.telegraphRing); e.telegraphRing = null; }
  if (e.teleDestRing) { G.scene.remove(e.teleDestRing); e.teleDestRing = null; }
  if (e.frostRing) { G.scene.remove(e.frostRing); e.frostRing = null; }
  if (e.eliteRing) { G.scene.remove(e.eliteRing); e.eliteRing = null; }
  if (e.auraRing) {
    G.scene.remove(e.auraRing);
    if (e.auraRing.material) e.auraRing.material.dispose();
    e.auraRing = null;
  }
  if (SHARED.glowTex && G.scene) {
    const fMat = new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: e.isBoss ? 0xffd54f : 0xff8a65, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(fMat);
    sp.position.set(e.x, 0.75, e.z);
    sp.scale.setScalar(e.isBoss ? 2.4 : 1.35);
    G.scene.add(sp);
    FX.flashes.push({ sprite: sp, life: 0.16, maxLife: 0.16 });
  }
  FX.deathAnims.push({ entity: e, t: 0, dur: 0.22, startScale: (e.group && e.group.scale.x) || 1 });
}

function spawnShockwaveRing(x, z, maxScale, colorHex) {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex || 0xff6d00, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(SHARED.shockwaveGeo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.08, z);
  G.scene.add(mesh);
  FX.shockwaves.push({ mesh, life: 0.26, maxLife: 0.26, maxScale: maxScale || 3.0 });
}

/* ---------- Krentantys 3D meteoritai iš dangaus (Magma Golem / Void Overlord) ---------- */
function spawnMeteor(x, z, delaySec, isVoid, dmg) {
  const ringMat = isVoid ? SHARED.meteorRingVoidMat : SHARED.meteorRingFireMat;
  const rockMat = isVoid ? SHARED.meteorVoidMat : SHARED.meteorFireMat;
  const ring = new THREE.Mesh(SHARED.meteorRingGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.05, z);
  G.scene.add(ring);

  const rock = new THREE.Mesh(SHARED.meteorGeo, rockMat);
  rock.position.set(x, 16, z);
  rock.visible = false;
  G.scene.add(rock);

  FX.meteors.push({
    x, z,
    t: 0,
    delay: delaySec || 0.85,
    isVoid: !!isVoid,
    dmg: dmg || 22,
    ring,
    rock,
  });
}

const _particlePool = [];

function spawnParticles(x, y, z, colorHex, count, speed) {
  if (FX.particles.length > 90) count = Math.min(count, 3);
  const mat = getParticleMat(colorHex);
  const spd = speed || 4;
  for (let i = 0; i < count; i++) {
    let m = _particlePool.pop();
    if (m) {
      m.material = mat;
      m.scale.setScalar(1);
      m.visible = true;
    } else {
      m = new THREE.Mesh(SHARED.particleGeo, mat);
    }
    m.position.set(x, y, z);
    const ang = Math.random() * Math.PI * 2;
    const v = spd * (0.4 + Math.random() * 0.8);
    G.scene.add(m);
    FX.particles.push({
      mesh: m,
      vx: Math.cos(ang) * v,
      vy: 1.8 + Math.random() * 3.0,
      vz: Math.sin(ang) * v,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
    });
  }
}

function spawnFloatingText(wx, wy, wz, text, color, scale) {
  const s = String(text);
  // Nerodom kylančių žalos skaičių (paliekam tik HP juosteles ir būsenos užrašus kaip PORTAL OPEN!)
  if (/^[-+]?\d+!?$/.test(s)) return;
  FX.texts.push({
    wx, wy, wz,
    text: s,
    color: color || '#ffffff',
    scale: scale || 1,
    life: 0.75,
    maxLife: 0.75,
  });
}

/* ---------- Raudoni apskritimai su X (⊗) kur atsiras monstrai ---------- */
function makeSpawnMarkerGroup(x, z) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(SHARED.spawnRingGeo, SHARED.spawnMat);
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);

  const bar1 = new THREE.Mesh(SHARED.spawnBarGeo, SHARED.spawnMat);
  bar1.rotation.x = -Math.PI / 2;
  bar1.rotation.z = Math.PI / 4;
  g.add(bar1);

  const bar2 = new THREE.Mesh(SHARED.spawnBarGeo, SHARED.spawnMat);
  bar2.rotation.x = -Math.PI / 2;
  bar2.rotation.z = -Math.PI / 4;
  g.add(bar2);

  g.position.set(x, 0.04, z);
  G.scene.add(g);
  return g;
}

function scheduleWaveMarkers(spawnList, delaySec, onReady) {
  const markers = [];
  for (const pt of spawnList) {
    markers.push(makeSpawnMarkerGroup(pt.x, pt.z));
  }
  FX.spawnMarkers.push({
    spawnList,
    markers,
    t: 0,
    delay: delaySec || 1.5,
    onReady,
  });
}

function clearFX() {
  for (const p of FX.particles) {
    G.scene.remove(p.mesh);
    if (_particlePool.length < 120) _particlePool.push(p.mesh);
  }
  FX.particles.length = 0;
  FX.texts.length = 0;
  for (const sm of FX.spawnMarkers) {
    for (const m of sm.markers) G.scene.remove(m);
  }
  FX.spawnMarkers.length = 0;
  for (const mt of FX.meteors) {
    G.scene.remove(mt.ring);
    G.scene.remove(mt.rock);
  }
  FX.meteors.length = 0;
  for (const b of FX.bolts) {
    G.scene.remove(b.outerMesh);
    b.outerMesh.geometry.dispose();
    if (b.outerMesh.material) b.outerMesh.material.dispose();
    G.scene.remove(b.coreMesh);
    b.coreMesh.geometry.dispose();
    if (b.coreMesh.material) b.coreMesh.material.dispose();
  }
  FX.bolts.length = 0;
  for (const sw of FX.shockwaves) { G.scene.remove(sw.mesh); sw.mesh.material.dispose(); }
  FX.shockwaves.length = 0;
  for (const fl of FX.flashes) {
    G.scene.remove(fl.sprite);
    if (fl.sprite.material) fl.sprite.material.dispose();
  }
  FX.flashes.length = 0;
  for (const dc of FX.decals) {
    G.scene.remove(dc.mesh);
    if (dc.mesh.material) dc.mesh.material.dispose();
  }
  FX.decals.length = 0;
  for (const da of FX.deathAnims) {
    if (typeof disposeEnemyMesh === 'function') disposeEnemyMesh(da.entity);
  }
  FX.deathAnims.length = 0;
  if (typeof clearBossFX === 'function') clearBossFX();
}

function initTargetRing() {
  const ring = new THREE.Mesh(SHARED.targetRingGeo, SHARED.targetRingMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.visible = false;
  G.scene.add(ring);
  G.targetRing = ring;
}

function updateFX(dt, t) {
  // Dalelės su fizikiniu atšokimu nuo akmeninių grindų ir sklandžiu tirpimu!
  for (let i = FX.particles.length - 1; i >= 0; i--) {
    const p = FX.particles[i];
    p.life -= dt;
    p.vy -= 11.5 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    if (p.mesh.position.y < 0.075 && p.vy < 0) {
      p.mesh.position.y = 0.075;
      p.vy = -p.vy * 0.46;
      p.vx *= 0.72;
      p.vz *= 0.72;
    }
    p.mesh.rotation.x += 7 * dt;
    p.mesh.rotation.y += 6 * dt;
    const s = clamp(p.life / p.maxLife, 0.01, 1);
    p.mesh.scale.setScalar(s * (1.1 - 0.1 * s));
    if (p.life <= 0) {
      G.scene.remove(p.mesh);
      if (_particlePool.length < 120) _particlePool.push(p.mesh);
      FX.particles.splice(i, 1);
    }
  }

  // 3D švytinčios žaibo juostos (Chain Lightning)
  for (let i = FX.bolts.length - 1; i >= 0; i--) {
    const b = FX.bolts[i];
    b.life -= dt;
    const f = clamp(b.life / b.maxLife, 0, 1);
    b.outerMesh.material.opacity = f * 0.78;
    b.coreMesh.material.opacity = f * 0.96;
    if (b.life <= 0) {
      G.scene.remove(b.outerMesh);
      b.outerMesh.geometry.dispose();
      if (b.outerMesh.material) b.outerMesh.material.dispose();
      G.scene.remove(b.coreMesh);
      b.coreMesh.geometry.dispose();
      if (b.coreMesh.material) b.coreMesh.material.dispose();
      FX.bolts.splice(i, 1);
    }
  }

  // Grindų nudegimo žymės (Decals)
  for (let i = FX.decals.length - 1; i >= 0; i--) {
    const dc = FX.decals[i];
    dc.life -= dt;
    dc.mesh.material.opacity = clamp(dc.life / 1.4, 0, 1) * 0.72;
    if (dc.life <= 0) {
      G.scene.remove(dc.mesh);
      if (dc.mesh.material) dc.mesh.material.dispose();
      FX.decals.splice(i, 1);
    }
  }

  // Monstrų mirties susitraukimo animacija
  for (let i = FX.deathAnims.length - 1; i >= 0; i--) {
    const da = FX.deathAnims[i];
    da.t += dt;
    const u = clamp(da.t / da.dur, 0, 1);
    const e = da.entity;
    if (e && e.group) {
      const sc = Math.max(0.01, da.startScale * (1 - u * u));
      e.group.scale.setScalar(sc);
      e.group.rotation.y += dt * 12;
      e.group.position.y = u * 0.25;
    }
    if (u >= 1) {
      if (typeof disposeEnemyMesh === 'function') disposeEnemyMesh(e);
      FX.deathAnims.splice(i, 1);
    }
  }

  // Sprogimo bangos žiedai (Explosive Arrows)
  for (let i = FX.shockwaves.length - 1; i >= 0; i--) {
    const sw = FX.shockwaves[i];
    sw.life -= dt;
    const u = 1 - clamp(sw.life / sw.maxLife, 0, 1);
    sw.mesh.scale.setScalar(0.6 + u * sw.maxScale);
    sw.mesh.material.opacity = (1 - u) * 0.85;
    if (sw.life <= 0) {
      G.scene.remove(sw.mesh); sw.mesh.material.dispose();
      FX.shockwaves.splice(i, 1);
    }
  }

  // Kylantys tekstai
  for (let i = FX.texts.length - 1; i >= 0; i--) {
    const tx = FX.texts[i];
    tx.life -= dt;
    tx.wy += 1.4 * dt;
    if (tx.life <= 0) FX.texts.splice(i, 1);
  }

  // Raudoni ⊗ spawn žymekliai (tik kai vyksta kova, kad nepraleistų bangos per kortelių pasirinkimą!)
  if (G.mode === 'PLAY') {
    for (let i = FX.spawnMarkers.length - 1; i >= 0; i--) {
      const sm = FX.spawnMarkers[i];
      sm.t += dt;
      const frac = clamp(sm.t / sm.delay, 0, 1);
      const pulse = 0.88 + Math.sin(sm.t * 14) * 0.16;
      for (const m of sm.markers) {
        m.scale.setScalar(pulse * (0.7 + frac * 0.4));
        m.rotation.y = sm.t * 1.6;
      }
      if (sm.t >= sm.delay) {
        for (const m of sm.markers) G.scene.remove(m);
        FX.spawnMarkers.splice(i, 1);
        if (sm.onReady) sm.onReady(sm.spawnList);
      }
    }
  }

  // Krentantys 3D meteoritai
  for (let i = FX.meteors.length - 1; i >= 0; i--) {
    const mt = FX.meteors[i];
    mt.t += dt;
    const frac = clamp(mt.t / mt.delay, 0, 1);
    mt.ring.scale.setScalar(0.55 + frac * 0.45 + Math.sin(mt.t * 20) * 0.06);
    mt.ring.rotation.z = mt.t * 2.5;
    // Paskutines 0.35s meteoritas matomai krenta iš dangaus
    const fallStart = Math.max(0, mt.delay - 0.35);
    if (mt.t >= fallStart) {
      mt.rock.visible = true;
      const fu = clamp((mt.t - fallStart) / 0.35, 0, 1);
      mt.rock.position.y = 14 * (1 - fu * fu) + 0.45;
      mt.rock.rotation.x += 8 * dt;
      mt.rock.rotation.y += 6 * dt;
      if (Math.random() < 0.7) {
        spawnParticles(mt.x, mt.rock.position.y, mt.z, mt.isVoid ? 0xb388ff : 0xff6d00, 1, 1.5);
      }
    }
    if (mt.t >= mt.delay) {
      G.scene.remove(mt.ring);
      G.scene.remove(mt.rock);
      FX.meteors.splice(i, 1);
      spawnParticles(mt.x, 0.5, mt.z, mt.isVoid ? 0x7c4dff : 0xff3d00, 22, 6.2);
      spawnGroundDecal(mt.x, mt.z, 1.8, mt.isVoid ? 0x1a0833 : 0x1a0c06, 5.0);
      G.shake = Math.max(G.shake, 0.25);
      if (typeof SFX !== 'undefined') SFX.hit();
      if (G.mode === 'PLAY' && Math.hypot(G.playerPos.x - mt.x, G.playerPos.z - mt.z) < 1.48) {
        damagePlayer(mt.dmg);
      }
    }
  }

  // Taikinio žiedas po pasirinktu priešu
  if (G.targetRing) {
    if (G.mode === 'PLAY' && G.targetEnemy && !G.targetEnemy.dead) {
      G.targetRing.visible = true;
      G.targetRing.position.x = G.targetEnemy.x;
      G.targetRing.position.z = G.targetEnemy.z;
      const rScale = (G.targetEnemy.def.r / 0.4) * (1 + Math.sin(t * 8) * 0.08);
      G.targetRing.scale.setScalar(rScale);
    } else {
      G.targetRing.visible = false;
    }
  }

  // Šūvio šviesos blyksniai (Muzzle Flash)
  for (let i = FX.flashes.length - 1; i >= 0; i--) {
    const fl = FX.flashes[i];
    fl.life -= dt;
    const u = clamp(fl.life / fl.maxLife, 0, 1);
    fl.sprite.material.opacity = u * 0.92;
    fl.sprite.scale.setScalar(0.55 + (1 - u) * 0.7);
    if (fl.life <= 0) {
      G.scene.remove(fl.sprite);
      fl.sprite.material.dispose();
      FX.flashes.splice(i, 1);
    }
  }

  // Biomo atmosferos dalelės (žarijos, snaigės, jonvabaliai, žvaigždžių dulkės)
  updateAmbientParticles(dt, t);

  if (G.damageFlash > 0) G.damageFlash = Math.max(0, G.damageFlash - dt * 2.8);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 3.5);
}

const _projV = new THREE.Vector3();
function project3DToScreen(wx, wy, wz) {
  _projV.set(wx, wy, wz).project(G.camera);
  return {
    x: (_projV.x * 0.5 + 0.5) * G.W,
    y: (-_projV.y * 0.5 + 0.5) * G.H,
  };
}

function drawFX2D() {
  // Subtili punktyrinė nutaikymo linija (Aim Sightline), kai herojus stovi ir taikosi į priešą
  const isMoving = G.player3D && G.player3D.userData && G.player3D.userData.anim && G.player3D.userData.anim.isMoving;
  if (G.mode === 'PLAY' && !isMoving && G.targetEnemy && !G.targetEnemy.dead) {
    const p1 = project3DToScreen(G.playerPos.x, 0.14, G.playerPos.z);
    const p2 = project3DToScreen(G.targetEnemy.x, 0.14, G.targetEnemy.z);
    hx.save();
    hx.setLineDash([7, 7]);
    hx.lineDashOffset = -(performance.now() * 0.04);
    hx.strokeStyle = 'rgba(128, 216, 255, 0.28)';
    hx.lineWidth = 2;
    hx.beginPath();
    hx.moveTo(p1.x, p1.y);
    hx.lineTo(p2.x, p2.y);
    hx.stroke();
    hx.restore();
  }

  // Sniper Sentinel įspėjimo lazerio linija
  for (const e of G.enemies3D) {
    if (e.dead || !e.aimBeamT || e.aimBeamT <= 0) continue;
    const p1 = project3DToScreen(e.x, 0.72, e.z);
    const p2 = project3DToScreen(e.x + Math.cos(e.aimAng) * 14, 0.72, e.z + Math.sin(e.aimAng) * 14);
    hx.save();
    hx.strokeStyle = e.aimBeamT < 0.25 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 82, 82, 0.75)';
    hx.lineWidth = e.aimBeamT < 0.25 ? 3 : 2;
    hx.beginPath(); hx.moveTo(p1.x, p1.y); hx.lineTo(p2.x, p2.y); hx.stroke();
    hx.restore();
  }

  // Sužeistų monstrų mini HP juostelės virš galvų su baltu/geltonu žalos pėdsaku (Damage Trail)
  for (const e of G.enemies3D) {
    if (e.dead || e.isBoss || e.spawnT < 0.6) continue;
    if (!e.isElite && e.hp >= e.maxHp) continue;
    const frac = clamp(e.hp / e.maxHp, 0, 1);
    if (e.hpTrailPct === undefined || e.hpTrailPct < frac) e.hpTrailPct = frac;
    else e.hpTrailPct = Math.max(frac, e.hpTrailPct - 0.018);
    const p = project3DToScreen(e.x, e.isElite ? 1.55 : 1.35, e.z);
    const bw = e.isElite ? 42 : 34, bh = 5;
    hx.fillStyle = 'rgba(0,0,0,0.65)';
    hx.fillRect(p.x - bw / 2 - 1, p.y - 1, bw + 2, bh + 2);
    if (e.hpTrailPct > frac + 0.01) {
      hx.fillStyle = 'rgba(255, 235, 160, 0.85)';
      hx.fillRect(p.x - bw / 2, p.y, bw * e.hpTrailPct, bh);
    }
    hx.fillStyle = e.isElite ? '#ffd54a' : '#ef5350';
    hx.fillRect(p.x - bw / 2, p.y, bw * frac, bh);
    if (e.isElite) {
      hx.textAlign = 'center';
      hx.font = 'bold 9px sans-serif';
      hx.fillStyle = '#ffe082';
      hx.fillText(e.eliteShields > 0 ? `SHIELD x${e.eliteShields}` : (e.eliteAffix || 'ELITE').toUpperCase(), p.x, p.y - 4);
    }
  }

  // Kylantys tekstai (su lengvu pop-in ir auksiniu kontūru kritiniams/svarbiems pranešimams)
  for (const tx of FX.texts) {
    const p = project3DToScreen(tx.wx, tx.wy, tx.wz);
    const alpha = clamp(tx.life / tx.maxLife, 0, 1);
    const pop = alpha > 0.82 ? 1.18 : 1.0;
    hx.save();
    hx.globalAlpha = alpha;
    hx.font = `bold ${Math.round(16 * tx.scale * pop)}px sans-serif`;
    hx.textAlign = 'center';
    hx.fillStyle = 'rgba(0,0,0,0.75)';
    hx.fillText(tx.text, p.x + 1.5, p.y + 1.5);
    hx.fillStyle = tx.color;
    hx.fillText(tx.text, p.x, p.y);
    hx.restore();
  }

  // Žemo HP raudonas pulsas ekrano kraštuose (< 28% HP) — vinjetė perkelta į 0ms CSS #vignette!
  if (G.mode === 'PLAY' && G.run && G.run.maxHp > 0 && (G.run.hp / G.run.maxHp) < 0.28) {
    const pulse = 0.14 + Math.sin(performance.now() * 0.008) * 0.09;
    const rGrad = hx.createRadialGradient(G.W / 2, G.H / 2, Math.min(G.W, G.H) * 0.28, G.W / 2, G.H / 2, Math.max(G.W, G.H) * 0.68);
    rGrad.addColorStop(0, 'rgba(220,20,20,0)');
    rGrad.addColorStop(1, `rgba(220,20,20,${pulse.toFixed(3)})`);
    hx.fillStyle = rGrad;
    hx.fillRect(0, 0, G.W, G.H);
  }

  // Raudonas ekrano blyksnis gavus žalos
  if (G.damageFlash > 0) {
    hx.fillStyle = `rgba(255, 30, 30, ${G.damageFlash * 0.35})`;
    hx.fillRect(0, 0, G.W, G.H);
  }
}
