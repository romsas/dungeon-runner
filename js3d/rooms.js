'use strict';
/* ============================================================
   js3d/rooms.js — Grindys, 3D arka-portalas, šablonai, kolizijos ir BFS navigacija
   ============================================================ */

function makeFloorTexture(shades) {
  const palette = shades || ['#252836', '#2b2e3d', '#1f2230', '#2e3140'];
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  g.fillStyle = '#0d0f17';
  g.fillRect(0, 0, sz, sz);
  const s = 128;
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * (s / 2);
    for (let col = -1; col < 5; col++) {
      const x = col * s + off;
      const y = row * s;
      const base = palette[(Math.abs(col * 3 + row * 5)) % palette.length];
      g.fillStyle = base;
      g.fillRect(x + 4, y + 4, s - 8, s - 8);
      // Top & left bevel highlight
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.fillRect(x + 4, y + 4, s - 8, 5);
      g.fillRect(x + 4, y + 4, 5, s - 8);
      // Bottom & right bevel shadow
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(x + 4, y + s - 9, s - 8, 5);
      g.fillRect(x + s - 9, y + 4, 5, s - 8);
      // Subtle stone speckles
      for (let k = 0; k < 14; k++) {
        g.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
        g.fillRect(x + 10 + ((k * 37 + row * 19) % (s - 24)), y + 10 + ((k * 53 + col * 23) % (s - 24)), 5, 4);
      }
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.32)';
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    let x = rnd(0, sz), y = rnd(0, sz);
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 3; j++) { x += rnd(-45, 45); y += rnd(-45, 45); g.lineTo(x, y); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeStoneBumpTexture() {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  g.fillStyle = '#202020';
  g.fillRect(0, 0, sz, sz);
  const s = 64;
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * (s / 2);
    for (let col = -1; col < 5; col++) {
      g.fillStyle = '#d8d8d8';
      g.fillRect(col * s + off + 3, row * s + 3, s - 6, s - 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ROOM_W / 2.6, ROOM_H / 2.6);
  return tex;
}

function makeWallTexture() {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  g.fillStyle = '#5a5a5a';
  g.fillRect(0, 0, sz, sz);
  const bw = 128, bh = 64;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 5; col++) {
      const x = col * bw + off, y = row * bh;
      const shade = 205 + ((Math.abs(col * 7 + row * 11)) % 35);
      g.fillStyle = `rgb(${shade},${shade},${shade})`;
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(x + 3, y + 3, bw - 6, 4);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(x + 3, y + bh - 7, bw - 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.0);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeWaterTexture() {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  // Ryškesnis kontrastas su aiškiomis šviesos bangomis (vandeniui, ledui ir lavai!)
  g.fillStyle = '#4a88b8';
  g.fillRect(0, 0, sz, sz);
  // Šviesios bangų gyslos (caustics)
  g.strokeStyle = 'rgba(255,255,255,0.42)';
  g.lineWidth = 4;
  for (let i = 0; i < 16; i++) {
    const y0 = (i * 18) % sz;
    g.beginPath();
    for (let x = 0; x <= sz; x += 16) {
      const y = y0 + Math.sin((x / sz) * Math.PI * 4 + i * 1.1) * 8;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const x = (i * 47) % sz;
    const y = (i * 83) % sz;
    const r = 14 + (i % 4) * 9;
    const grad = g.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.45, 'rgba(200,245,255,0.32)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  return tex;
}

function attachContactShadow(parentGroup, scale) {
  if (!parentGroup || !SHARED.contactShadowGeo || !SHARED.contactShadowMat) return null;
  const sh = new THREE.Mesh(SHARED.contactShadowGeo, SHARED.contactShadowMat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.024;
  sh.scale.setScalar(scale || 1.0);
  parentGroup.add(sh);
  return sh;
}

function getBiomeBannerKey(biome) {
  const id = (biome && biome.id) ? biome.id : 'ruins';
  if (id === 'fire' || id === 'crypt') return 'banner_red';
  if (id === 'garden' || id === 'swamp') return 'banner_green';
  if (id === 'desert' || id === 'astral') return 'banner_yellow';
  return 'banner_blue';
}

function rebuildArenaDecorations() {
  if (!G.scene || typeof cloneDungeonProp !== 'function') return;
  if (G.arenaDecorGroup) {
    G.scene.remove(G.arenaDecorGroup);
    G.arenaDecorGroup = null;
  }
  const grp = new THREE.Group();
  const hw = ROOM_W / 2;
  const hh = ROOM_H / 2;
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  const bannerKey = getBiomeBannerKey(biome);
  const wTint = (biome && biome.wallColor) ? biome.wallColor : null;

  // 0) Modulinės tikros 3D KayKit išorinės sienos (be jokio guminio tampymo, nudažytos biomo akmens spalva!)
  const hasWallSeg = !!(typeof ASSETS !== 'undefined' && ASSETS.models && ASSETS.models.kk_wall_seg);
  if (hasWallSeg) {
    if (G.outerFallbackWalls) {
      for (const fw of G.outerFallbackWalls) fw.visible = false;
    }
    // Kairė ir dešinė sienos: 10 modulių po 2m (z = -9 .. +9)
    for (let i = 0; i < 10; i++) {
      const wz = -9 + i * 2;
      const propKey = (i % 3 === 1 && ASSETS.models.kk_wall_arched) ? 'wall_arched' : 'wall_seg';
      const wl = cloneDungeonProp(propKey, wTint, 0.36);
      if (wl) {
        wl.position.set(-hw - 0.28, 0, wz);
        wl.rotation.y = Math.PI / 2;
        wl.scale.set(0.50, 0.44, 0.55);
        grp.add(wl);
      }
      const wr = cloneDungeonProp(propKey, wTint, 0.36);
      if (wr) {
        wr.position.set(hw + 0.28, 0, wz);
        wr.rotation.y = -Math.PI / 2;
        wr.scale.set(0.50, 0.44, 0.55);
        grp.add(wr);
      }
    }
    // Apatinė siena: 7 moduliai po 2m (x = -6 .. +6)
    for (let i = 0; i < 7; i++) {
      const wx = -6 + i * 2;
      const wb = cloneDungeonProp('wall_seg', wTint, 0.36);
      if (wb) {
        wb.position.set(wx, 0, hh + 0.28);
        wb.scale.set(0.50, 0.44, 0.55);
        grp.add(wb);
      }
    }
    // Viršutinė siena: 6 moduliai po 2m (paliekam centrą portalui x ∈ [-1.3, 1.3])
    for (const wx of [-6, -4, -2.15, 2.15, 4, 6]) {
      const wt = cloneDungeonProp('wall_seg', wTint, 0.36);
      if (wt) {
        wt.position.set(wx, 0, -hh - 0.28);
        wt.scale.set(0.48, 0.44, 0.55);
        grp.add(wt);
      }
    }
  }

  // 1) 4 kampiniai dekoruoti akmeniniai bokšteliai (pillar_dec)
  const corners = [
    [-hw - 0.34, -hh - 0.34],
    [ hw + 0.34, -hh - 0.34],
    [-hw - 0.34,  hh + 0.34],
    [ hw + 0.34,  hh + 0.34],
  ];
  for (const [cx, cz] of corners) {
    const p = cloneDungeonProp('pillar_dec', wTint, 0.34) || cloneDungeonProp('pillar', wTint, 0.34);
    if (p) {
      p.position.set(cx, 0, cz);
      p.scale.set(0.62, 0.72, 0.62);
      grp.add(p);
    }
  }

  // 2) Vidurinės sienų atramos (buttress kolonos) šonuose
  const sideButtresses = [
    [-hw - 0.34, -3.2], [ hw + 0.34, -3.2],
    [-hw - 0.34,  3.2], [ hw + 0.34,  3.2],
  ];
  for (const [bx, bz] of sideButtresses) {
    const p = cloneDungeonProp('pillar', wTint, 0.34);
    if (p) {
      p.position.set(bx, 0, bz);
      p.scale.set(0.50, 0.56, 0.50);
      grp.add(p);
    }
  }

  // 3) Biomo spalvų viduramžių vėliavos ant viršutinės ir šoninių sienų
  const bannerSpecs = [
    { x: -3.2, y: 0.35, z: -hh + 0.08, ry: 0 },
    { x:  3.2, y: 0.35, z: -hh + 0.08, ry: 0 },
    { x: -hw + 0.08, y: 0.35, z: -0.2, ry: Math.PI / 2 },
    { x:  hw - 0.08, y: 0.35, z: -0.2, ry: -Math.PI / 2 },
  ];
  for (const bs of bannerSpecs) {
    const b = cloneDungeonProp(bannerKey);
    if (b) {
      b.position.set(bs.x, bs.y, bs.z);
      b.rotation.y = bs.ry;
      b.scale.setScalar(0.58);
      grp.add(b);
    }
  }

  // 4) Atmosferiniai rekvizitai palei išorinius sienų pakraščius (0 kolizijų!)
  if (G.gfxUltra !== false) {
    const outerProps = [
      { key: 'barrels', x: -hw - 1.15, z: -hh + 3.2, ry: 0.4, s: 0.68 },
      { key: 'crates',  x:  hw + 1.15, z: -hh + 3.8, ry: -0.5, s: 0.64 },
      { key: 'rubble',  x: -hw - 1.05, z:  hh - 4.2, ry: 1.1, s: 0.72 },
      { key: 'barrels', x:  hw + 1.12, z:  hh - 4.8, ry: 2.0, s: 0.65 },
      { key: 'candles', x: -2.05,      z: -hh + 0.35, ry: 0.2, s: 0.75 },
      { key: 'candles', x:  2.05,      z: -hh + 0.35, ry: -0.4, s: 0.75 },
    ];
    for (const op of outerProps) {
      const m = cloneDungeonProp(op.key);
      if (m) {
        m.position.set(op.x, 0, op.z);
        m.rotation.y = op.ry;
        m.scale.setScalar(op.s);
        grp.add(m);
      }
    }
  }

  G.scene.add(grp);
  G.arenaDecorGroup = grp;
}

function initFloorMosaic() {
  if (!G.scene || G.floorMosaicMesh || typeof makeArenaMosaicTexture !== 'function') return;
  const mat = new THREE.MeshBasicMaterial({
    map: makeArenaMosaicTexture(),
    color: 0xc9a86a,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W * 0.88, ROOM_H * 0.88), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.018;
  G.scene.add(m);
  G.floorMosaicMesh = m;
}

function rebuildAbyssBackdrop(biome) {
  if (!G.scene) return;
  if (G.abyssBackdropGroup) {
    G.scene.remove(G.abyssBackdropGroup);
    const geos = G.abyssBackdropGroup.userData && G.abyssBackdropGroup.userData._ownGeos;
    if (geos) for (const geo of geos) geo.dispose();
    const mats = G.abyssBackdropGroup.userData && G.abyssBackdropGroup.userData._ownMats;
    if (mats) for (const mat of mats) mat.dispose();
    G.abyssBackdropGroup = null;
    G.abyssAnim = null;
  }

  const grp = new THREE.Group();
  const ownGeos = [];
  const ownMats = [];
  const b = biome || (typeof getCurrentBiome === 'function' ? getCurrentBiome() : null);
  const glowHex = (b && b.abyssGlow) ? b.abyssGlow : 0x162238;
  const wallHex = (b && b.wallColor) ? b.wallColor : 0x39435c;
  const accentHex = (b && b.accent) ? b.accent : '#c9a86a';

  // Giluminė bedugnės spalva apačioje
  const abyssPlaneGeo = new THREE.PlaneGeometry(54, 60);
  const abyssPlaneMat = new THREE.MeshBasicMaterial({ color: glowHex });
  ownGeos.push(abyssPlaneGeo);
  ownMats.push(abyssPlaneMat);
  const abyssPlane = new THREE.Mesh(abyssPlaneGeo, abyssPlaneMat);
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.y = -8.2;
  grp.add(abyssPlane);

  // Plūduriuojančios uolos ir uolų smailės už arenos sienų
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const spireGeo = new THREE.ConeGeometry(0.75, 2.4, 6);
  const crystalGeo = new THREE.OctahedronGeometry(0.34, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wallHex).multiplyScalar(0.72),
    roughness: 0.90,
    metalness: 0.08,
  });
  const crystalMat = new THREE.MeshBasicMaterial({ color: accentHex });
  ownGeos.push(rockGeo, spireGeo, crystalGeo);
  ownMats.push(rockMat, crystalMat);

  const slots = [
    [-10.4, -3.4, -11.5, 1.35, true],
    [ 10.6, -2.8, -10.2, 1.25, false],
    [-12.0, -4.4,  -4.8, 1.60, false],
    [ 12.2, -3.8,  -3.6, 1.50, true],
    [-10.8, -2.2,   2.2, 1.15, true],
    [ 10.9, -4.2,   3.4, 1.45, false],
    [-12.6, -3.0,   7.8, 1.35, false],
    [ 12.4, -2.4,   8.2, 1.20, true],
    [ -6.8, -4.6, -13.6, 1.55, false],
    [  7.2, -4.2, -13.2, 1.40, false],
  ];
  const floaters = [];
  for (let i = 0; i < slots.length; i++) {
    const [sx, sy, sz, sc, hasCrystal] = slots[i];
    const rock = new THREE.Mesh(i % 2 === 0 ? rockGeo : spireGeo, rockMat);
    rock.position.set(sx, sy, sz);
    rock.scale.set(sc, sc * (i % 2 === 0 ? 0.85 : 1.15), sc);
    rock.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    grp.add(rock);
    if (hasCrystal) {
      const cry = new THREE.Mesh(crystalGeo, crystalMat);
      cry.position.set(0, i % 2 === 0 ? 0.95 : 1.3, 0);
      rock.add(cry);
    }
    floaters.push({ mesh: rock, baseY: sy, speed: 0.7 + (i % 4) * 0.2, phase: i * 1.3, rotSpeed: 0.14 + (i % 3) * 0.06 });
  }

  // Lėtai plaukiantys rūko / miglos sluoksniai aplink bedugnę
  const mists = [];
  if (SHARED.glowTex) {
    const mistGeo = new THREE.PlaneGeometry(9.5, 9.5);
    const mistMat = new THREE.MeshBasicMaterial({
      map: SHARED.glowTex,
      color: glowHex,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    ownGeos.push(mistGeo);
    ownMats.push(mistMat);
    const mistPos = [
      [-9.8, -1.6, -8.5], [9.8, -1.4, -7.2],
      [-10.2, -1.9, 1.5], [10.2, -1.7, 2.8],
      [-4.2, -2.1, -12.6], [4.5, -2.0, -12.2],
    ];
    for (let i = 0; i < mistPos.length; i++) {
      const [mx, my, mz] = mistPos[i];
      const mm = new THREE.Mesh(mistGeo, mistMat);
      mm.rotation.x = -Math.PI / 2;
      mm.position.set(mx, my, mz);
      grp.add(mm);
      mists.push({ mesh: mm, baseX: mx, baseZ: mz, speed: 0.35 + i * 0.08, phase: i * 1.7 });
    }
  }

  grp.userData._ownGeos = ownGeos;
  grp.userData._ownMats = ownMats;
  G.scene.add(grp);
  G.abyssBackdropGroup = grp;
  G.abyssAnim = { floaters, mists };
}

function buildArenaTorches() {
  G.torches = [];
  const positions = [
    [-ROOM_W / 2 + 0.15, -ROOM_H / 2 + 2.8],
    [ ROOM_W / 2 - 0.15, -ROOM_H / 2 + 2.8],
    [-ROOM_W / 2 + 0.15,  ROOM_H / 2 - 3.6],
    [ ROOM_W / 2 - 0.15,  ROOM_H / 2 - 3.6],
  ];
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.7, roughness: 0.4 });
  const bowlGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.28, 7);
  const flameGeo = new THREE.ConeGeometry(0.18, 0.48, 6);
  for (let i = 0; i < positions.length; i++) {
    const [tx, tz] = positions[i];
    const grp = new THREE.Group();
    grp.position.set(tx, 1.65, tz);
    const bowl = new THREE.Mesh(bowlGeo, ironMat);
    grp.add(bowl);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb74d });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.34;
    grp.add(flame);

    // Švelni švytėjimo aureolė (Additive Glow Sprite)
    let glow = null;
    if (SHARED.glowTex) {
      const gMat = new THREE.SpriteMaterial({
        map: SHARED.glowTex, color: 0xffb74d, transparent: true, opacity: 0.72,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      glow = new THREE.Sprite(gMat);
      glow.position.y = 0.44;
      glow.scale.set(2.3, 2.3, 1);
      grp.add(glow);
    }

    const light = new THREE.PointLight(0xffb74d, 1.15, 9.2);
    light.position.y = 0.6;
    grp.add(light);
    let floorPool = null;
    if (SHARED.glowTex && SHARED.torchPoolGeo) {
      const pMat = new THREE.MeshBasicMaterial({
        map: SHARED.glowTex, color: 0xffb74d, transparent: true, opacity: 0.24,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      floorPool = new THREE.Mesh(SHARED.torchPoolGeo, pMat);
      floorPool.rotation.x = -Math.PI / 2;
      floorPool.position.set(tx, 0.022, tz);
      G.scene.add(floorPool);
    }
    G.scene.add(grp);
    G.torches.push({ group: grp, flame, glow, light, floorPool, phase: i * 1.7 });
  }
}

function updateArenaAtmosphere(dt, t) {
  if (SHARED.liquidShaderMat && SHARED.liquidShaderMat.uniforms) {
    SHARED.liquidShaderMat.uniforms.uTime.value = t;
  }
  if (SHARED.waterTex) {
    SHARED.waterTex.offset.x = (t * 0.16) % 1;
    SHARED.waterTex.offset.y = (t * 0.10) % 1;
  }
  // Subtilus švytinčių grindų plyšių (lava/runos/žvaigždės) pulsas
  if (G.floorMesh && G.floorMesh.material && G.floorMesh.material.emissiveMap) {
    const baseE = G.floorMesh.material.userData.baseEmissive || 0.5;
    G.floorMesh.material.emissiveIntensity = baseE * (0.85 + Math.sin(t * 2.2) * 0.18);
  }
  if (G.torches) {
    for (const tr of G.torches) {
      const f = 0.88 + Math.sin(t * 11 + tr.phase) * 0.14 + Math.sin(t * 19 + tr.phase) * 0.06;
      tr.flame.scale.set(0.92 + f * 0.1, f, 0.92 + f * 0.1);
      tr.light.intensity = 0.92 + f * 0.38;
      if (tr.glow) {
        const gs = 2.05 + f * 0.45;
        tr.glow.scale.set(gs, gs, 1);
        tr.glow.material.opacity = (G.gfxUltra !== false ? 0.62 : 0.42) + f * 0.14;
      }
      if (tr.floorPool) {
        tr.floorPool.scale.setScalar(0.92 + f * 0.12);
        tr.floorPool.material.opacity = (G.gfxUltra !== false ? 0.20 : 0.12) + f * 0.07;
      }
    }
  }
  if (G.pillarAnimItems && G.pillarAnimItems.length > 0) {
    for (const pi of G.pillarAnimItems) {
      if (!pi.mesh) continue;
      pi.mesh.position.y = pi.baseY + Math.sin(t * 2.4 + pi.phase) * 0.09;
      if (pi.rotY) pi.mesh.rotation.y += pi.rotY * dt;
      if (pi.rotZ) pi.mesh.rotation.z += pi.rotZ * dt;
    }
  }
  const activeB = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  if (activeB && G.roomContent && G.roomContent.waters && G.roomContent.waters.length > 0 && typeof spawnParticles === 'function') {
    if (Math.random() < dt * (G.gfxUltra !== false ? 2.6 : 1.1)) {
      const wPool = G.roomContent.waters[Math.floor(Math.random() * G.roomContent.waters.length)];
      const wx = wPool.x + rnd(-wPool.w * 0.4, wPool.w * 0.4);
      const wz = wPool.z + rnd(-wPool.d * 0.4, wPool.d * 0.4);
      const pCol = activeB.id === 'fire' ? 0xff7043
        : activeB.id === 'swamp' ? 0x6b9e4b
        : activeB.id === 'void' ? 0x9575cd
        : activeB.id === 'ice' ? 0xdcf5ff : 0x90caf9;
      spawnParticles(wx, 0.20, wz, pCol, 1, activeB.id === 'fire' ? 1.8 : 0.9);
    }
  }
  if (G.stormFlashT > 0) G.stormFlashT = Math.max(0, G.stormFlashT - dt * 3.8);
  if (activeB && activeB.id === 'storm' && Math.random() < dt * 0.14) {
    G.stormFlashT = 0.28;
  }
  if (G.abyssAnim) {
    for (const fl of G.abyssAnim.floaters) {
      fl.mesh.position.y = fl.baseY + Math.sin(t * fl.speed + fl.phase) * 0.28;
      fl.mesh.rotation.y += fl.rotSpeed * dt;
    }
    for (const ms of G.abyssAnim.mists) {
      ms.mesh.position.x = ms.baseX + Math.sin(t * ms.speed + ms.phase) * 0.85;
      ms.mesh.position.z = ms.baseZ + Math.cos(t * ms.speed * 0.8 + ms.phase) * 0.65;
    }
  }
}

/* ---------- 3D akmeninė arka-durys + atsiveriantis portalas viršuje ---------- */
function buildTopPortalArch() {
  const g = new THREE.Group();
  g.position.set(0, 0, -ROOM_H / 2 + 0.12);

  // Kairė ir dešinė kolonos + viršutinė sija (visada matoma kaip durų arka)
  const colGeo = new THREE.BoxGeometry(0.45, 2.2, 0.55);
  const colL = new THREE.Mesh(colGeo, SHARED.portalStoneMat);
  colL.position.set(-1.15, 1.1, 0); colL.castShadow = true;
  g.add(colL);
  const colR = new THREE.Mesh(colGeo, SHARED.portalStoneMat);
  colR.position.set(1.15, 1.1, 0); colR.castShadow = true;
  g.add(colR);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.45, 0.65), SHARED.portalStoneMat);
  lintel.position.set(0, 2.25, 0); lintel.castShadow = true;
  g.add(lintel);

  // Uždara tamsi durų plokštė (matoma kol portalas uždarytas)
  const closedDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.9 })
  );
  closedDoor.position.set(0, 1.0, 0.05);
  g.add(closedDoor);
  g.userData.closedDoor = closedDoor;

  // Besisukantis švytintis 3D portalas (atsiveria išvalius kambarį)
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(0.94, 28), SHARED.portalVortexMat);
  vortex.position.set(0, 1.05, 0.14);
  vortex.visible = false;
  g.add(vortex);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.98, 28), SHARED.portalRingMat);
  ring.position.set(0, 1.05, 0.17);
  ring.visible = false;
  g.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 24),
    new THREE.MeshBasicMaterial({ color: 0xe0f7fa, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
  );
  innerRing.position.set(0, 1.05, 0.20);
  innerRing.visible = false;
  g.add(innerRing);
  g.userData.innerRing = innerRing;

  if (SHARED.glowTex) {
    const pGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: 0x00e5ff, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    pGlow.position.set(0, 1.1, 0.35);
    pGlow.scale.set(3.4, 3.4, 1);
    pGlow.visible = false;
    g.add(pGlow);
    g.userData.portalGlow = pGlow;

    // Šviesos atspindys ant grindų priešais portalą (0 GPU šviesų perkompiliavimo vietoj PointLight 0->2.2!)
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.2),
      new THREE.MeshBasicMaterial({
        map: SHARED.glowTex, color: 0x00e5ff, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, 0.03, 1.15);
    floorGlow.visible = false;
    g.add(floorGlow);
    g.userData.floorGlow = floorGlow;
  }

  G.scene.add(g);
  G.portalGroup = g;
  G.portalVortex = vortex;
  G.portalRing = ring;
  G.portalLight = null;
  G.portalFallbackCols = [colL, colR, lintel];
}

function upgradePortalArchWithKayKit() {
  if (!G.portalGroup || G.portalGroup.userData.kkArch || typeof cloneDungeonProp !== 'function') return;
  const arch = cloneDungeonProp('portal_arch');
  if (!arch) return;
  if (G.portalFallbackCols) {
    for (const c of G.portalFallbackCols) c.visible = false;
  }
  arch.scale.set(0.88, 0.82, 0.85);
  arch.position.set(0, 0, -0.05);
  arch.traverse((o) => {
    if (o.name === 'wall_doorway_door') {
      G.portalGroup.userData.kkDoor = o;
      o.visible = !G.portalOpen;
    }
  });
  G.portalGroup.add(arch);
  G.portalGroup.userData.kkArch = arch;
}

function upgradeTorchesWithKayKit() {
  if (!G.torches || typeof cloneDungeonProp !== 'function') return;
  for (const tr of G.torches) {
    if (tr.kkAdded) continue;
    const tModel = cloneDungeonProp('torch');
    if (!tModel) continue;
    tModel.scale.setScalar(0.85);
    tModel.position.y = -0.35;
    tr.group.add(tModel);
    tr.kkAdded = true;
  }
}

function setPortalOpen(open) {
  G.portalOpen = open;
  if (!G.portalGroup) return;
  G.portalVortex.visible = open;
  G.portalRing.visible = open;
  if (G.portalGroup.userData.innerRing) G.portalGroup.userData.innerRing.visible = open;
  if (G.portalGroup.userData.portalGlow) G.portalGroup.userData.portalGlow.visible = open;
  if (G.portalGroup.userData.floorGlow) G.portalGroup.userData.floorGlow.visible = open;
  if (G.portalGroup.userData.kkDoor) {
    G.portalGroup.userData.kkDoor.visible = !open;
    G.portalGroup.userData.closedDoor.visible = false;
  } else {
    G.portalGroup.userData.closedDoor.visible = !open;
  }
  if (open) {
    spawnParticles(0, 1.1, -ROOM_H / 2 + 0.5, 0x00e5ff, 12, 4.2);
    if (typeof SFX !== 'undefined') SFX.portal();
    spawnFloatingText(0, 2.3, -ROOM_H / 2 + 0.6, 'PORTAL OPEN!', '#80d8ff', 1.15);
  }
}

function updatePortal(dt, t) {
  if (!G.portalOpen || !G.portalGroup) return;
  G.portalRing.rotation.z = t * 2.5;
  if (G.portalGroup.userData.innerRing) {
    G.portalGroup.userData.innerRing.rotation.z = -t * 3.8;
    G.portalGroup.userData.innerRing.scale.setScalar(0.92 + Math.sin(t * 6.5) * 0.10);
  }
  if (G.portalGroup.userData.portalGlow) {
    const s = 3.2 + Math.sin(t * 4.5) * 0.45;
    G.portalGroup.userData.portalGlow.scale.set(s, s, 1);
  }
  G.portalVortex.scale.setScalar(0.95 + Math.sin(t * 5) * 0.06);
  if (Math.random() < dt * (G.gfxUltra !== false ? 5 : 2.5)) {
    spawnParticles(rnd(-0.75, 0.75), rnd(0.4, 1.65), -ROOM_H / 2 + 0.42, 0x80d8ff, 1, 1.3);
  }
  // Žaidėjas įeina į portalą viršuje
  if (Math.hypot(G.playerPos.x, G.playerPos.z - (-ROOM_H / 2 + 0.9)) < 1.35) {
    onEnterPortal();
  }
}

/* ---------- Campfire poilsio kambario laužas ---------- */
function buildCampfireProp() {
  clearCampfireProp();
  const g = new THREE.Group();
  const ownGeos = [];
  const ownMats = [];
  // Akmeninis laužavietės žiedas
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x546e7a, roughness: 0.9 });
  const rockGeo = new THREE.DodecahedronGeometry(0.16, 0);
  ownGeos.push(rockGeo);
  ownMats.push(rockMat);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rk = new THREE.Mesh(rockGeo, rockMat);
    rk.position.set(Math.cos(a) * 0.62, 0.10, Math.sin(a) * 0.62);
    rk.scale.set(1.1, 0.72, 1.0);
    rk.rotation.y = a;
    rk.castShadow = true;
    g.add(rk);
  }
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const logGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6);
  ownGeos.push(logGeo);
  ownMats.push(logMat);
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(logGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i * Math.PI) / 4;
    log.position.y = 0.09;
    g.add(log);
  }
  const flameGeo = new THREE.ConeGeometry(0.32, 0.85, 7);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6d00, transparent: true, opacity: 0.88 });
  ownGeos.push(flameGeo);
  ownMats.push(flameMat);
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.y = 0.48;
  g.add(flame);
  const innerGeo = new THREE.ConeGeometry(0.18, 0.56, 6);
  const innerMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
  ownGeos.push(innerGeo);
  ownMats.push(innerMat);
  const innerFlame = new THREE.Mesh(innerGeo, innerMat);
  innerFlame.position.y = 0.36;
  g.add(innerFlame);
  if (SHARED.glowTex) {
    const cfGlowMat = new THREE.SpriteMaterial({
      map: SHARED.glowTex, color: 0xff9100, transparent: true, opacity: 0.82,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    ownMats.push(cfGlowMat);
    const cfGlow = new THREE.Sprite(cfGlowMat);
    cfGlow.position.y = 0.65;
    cfGlow.scale.set(3.8, 3.8, 1);
    g.add(cfGlow);
  }
  if (typeof cloneDungeonProp === 'function') {
    const chest = cloneDungeonProp('chest_gold');
    if (chest) {
      chest.position.set(1.35, 0, -0.35);
      chest.rotation.y = -0.55;
      chest.scale.setScalar(0.55);
      g.add(chest);
    }
  }
  const light = new THREE.PointLight(0xff9100, 2.2, 11);
  light.position.set(0, 1.1, 0);
  g.add(light);
  g.userData._ownGeos = ownGeos;
  g.userData._ownMats = ownMats;
  g.userData.flame = flame;
  g.userData.innerFlame = innerFlame;
  g.position.set(0, 0, -1.5);
  G.scene.add(g);
  G.campfireGroup = g;
}

function clearCampfireProp() {
  if (!G.campfireGroup) return;
  G.scene.remove(G.campfireGroup);
  const geos = G.campfireGroup.userData && G.campfireGroup.userData._ownGeos;
  if (geos) for (const geo of geos) geo.dispose();
  const mats = G.campfireGroup.userData && G.campfireGroup.userData._ownMats;
  if (mats) for (const mat of mats) mat.dispose();
  G.campfireGroup = null;
}

/* ---------- Lobių kambario auksinė skrynia ---------- */
function buildTreasureProp() {
  clearTreasureProp();
  const g = new THREE.Group();
  const ownGeos = [];
  const ownMats = [];
  let addedChest = false;
  if (typeof cloneDungeonProp === 'function') {
    const chest = cloneDungeonProp('chest_gold');
    if (chest) {
      chest.scale.setScalar(0.95);
      g.add(chest);
      addedChest = true;
    }
  }
  if (!addedChest) {
    const boxGeo = new THREE.BoxGeometry(1.15, 0.75, 0.8);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xffb300, metalness: 0.75, roughness: 0.25 });
    ownGeos.push(boxGeo);
    ownMats.push(boxMat);
    const box = new THREE.Mesh(boxGeo, boxMat);
    box.position.y = 0.38;
    box.castShadow = true;
    g.add(box);
  }
  const ringGeo = new THREE.RingGeometry(1.0, 1.25, 28);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  ownGeos.push(ringGeo);
  ownMats.push(ringMat);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);
  const light = new THREE.PointLight(0xffd54a, 2.4, 9.5);
  light.position.set(0, 1.4, 0);
  g.add(light);
  g.userData._ownGeos = ownGeos;
  g.userData._ownMats = ownMats;
  g.userData.ring = ring;
  g.position.set(0, 0, -1.5);
  G.scene.add(g);
  G.treasureGroup = g;
}

function clearTreasureProp() {
  if (G.treasureGroup) {
    G.scene.remove(G.treasureGroup);
    const geos = G.treasureGroup.userData && G.treasureGroup.userData._ownGeos;
    if (geos) for (const geo of geos) geo.dispose();
    const mats = G.treasureGroup.userData && G.treasureGroup.userData._ownMats;
    if (mats) for (const mat of mats) mat.dispose();
    G.treasureGroup = null;
  }
  clearTreasureBeam();
}

function spawnTreasureBeam(x, z) {
  clearTreasureBeam();
  if (!SHARED.beamGeo || !G.scene) return;
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd54a, transparent: true, opacity: 0.42,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mesh = new THREE.Mesh(SHARED.beamGeo, mat);
  mesh.position.set(x, 3.25, z);
  G.scene.add(mesh);
  G.treasureBeam = { mesh, life: 1.2, maxLife: 1.2 };
}

function clearTreasureBeam() {
  if (!G.treasureBeam) return;
  G.scene.remove(G.treasureBeam.mesh);
  if (G.treasureBeam.mesh.material) G.treasureBeam.mesh.material.dispose();
  G.treasureBeam = null;
}

/* ---------- Grindų spyglių spąstai (naudoja SHARED GPU resursus!) ---------- */
function clearRoomTraps() {
  if (!G.roomTraps) { G.roomTraps = []; return; }
  for (const tr of G.roomTraps) {
    if (tr.group) G.scene.remove(tr.group);
  }
  G.roomTraps = [];
}

function buildRoomTraps() {
  clearRoomTraps();
  if (!SHARED.trapPlateGeo || !SHARED.trapSpikeGeo) return;
  if (G.biomeIdx < 1 && !G.isEndless) return;
  const count = clamp(2 + Math.floor(G.biomeIdx / 3), 2, 4);
  const placed = [];
  for (let i = 0; i < count; i++) {
    for (let tries = 0; tries < 28; tries++) {
      const x = rnd(-ROOM_W / 2 + 1.8, ROOM_W / 2 - 1.8);
      const z = rnd(-ROOM_H / 2 + 2.8, 2.4);
      if (pointHitsObstacle(x, z, 1.15)) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 2.8)) continue;
      placed.push({ x, z });
      const grp = new THREE.Group();
      grp.position.set(x, 0.03, z);
      const plate = new THREE.Mesh(SHARED.trapPlateGeo, SHARED.trapIdleMat);
      plate.receiveShadow = true;
      grp.add(plate);
      const spikes = new THREE.Group();
      for (const sx of [-0.3, 0.3]) {
        for (const sz of [-0.3, 0.3]) {
          const sp = new THREE.Mesh(SHARED.trapSpikeGeo, SHARED.trapSpikeMat);
          sp.position.set(sx, 0, sz);
          spikes.add(sp);
        }
      }
      spikes.visible = false;
      grp.add(spikes);
      G.scene.add(grp);
      G.roomTraps.push({ group: grp, plate, spikes, x, z, timer: rnd(0, 2.8), hitCd: 0 });
      break;
    }
  }
}

function updateRoomTraps(dt) {
  if (!G.roomTraps || !G.roomTraps.length) return;
  for (const tr of G.roomTraps) {
    tr.timer += dt;
    if (tr.hitCd > 0) tr.hitCd = Math.max(0, tr.hitCd - dt);
    const cyc = tr.timer % 2.8;
    if (cyc < 1.5) {
      tr.plate.material = SHARED.trapIdleMat;
      tr.spikes.visible = false;
    } else if (cyc < 2.0) {
      tr.plate.material = SHARED.trapWarnMat;
      tr.spikes.visible = false;
    } else {
      tr.plate.material = SHARED.trapWarnMat;
      tr.spikes.visible = true;
      tr.spikes.position.y = 0.18;
      if (tr.hitCd <= 0 && Math.hypot(G.playerPos.x - tr.x, G.playerPos.z - tr.z) < 0.78) {
        tr.hitCd = 0.7;
        if (typeof damagePlayer === 'function') damagePlayer(10 + G.biomeIdx * 2, null);
      }
    }
  }
}

/* ---------- Kliūčių kolizijų pagalbinės ---------- */
function pointHitsWall(x, z, margin) {
  for (const w of G.roomContent.walls) {
    if (Math.abs(x - w.x) < w.w / 2 + margin && Math.abs(z - w.z) < w.d / 2 + margin) return true;
  }
  return false;
}

function pointHitsObstacle(x, z, margin) {
  if (pointHitsWall(x, z, margin)) return true;
  for (const w of G.roomContent.waters) {
    if (Math.abs(x - w.x) < w.w / 2 + margin && Math.abs(z - w.z) < w.d / 2 + margin) return true;
  }
  return false;
}

function segmentHitsWall(x0, z0, x1, z1, margin) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(1, Math.ceil(dist / 0.25));
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    if (pointHitsWall(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, margin)) return true;
  }
  return false;
}

function segmentHitsObstacle(x0, z0, x1, z1, margin) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(1, Math.ceil(dist / 0.3));
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    if (pointHitsObstacle(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, margin)) return true;
  }
  return false;
}

/* ---------- BFS flow-field navigacija (28×40 tinklelis) ---------- */
const NAV_CELL = 0.5;
const NAV_W = Math.round(ROOM_W / NAV_CELL);
const NAV_H = Math.round(ROOM_H / NAV_CELL);
const navBlocked = new Uint8Array(NAV_W * NAV_H);
const navDist = new Int16Array(NAV_W * NAV_H);
const navQueue = new Int16Array(NAV_W * NAV_H * 2);
const NAV_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
let navPlayerGX = -999, navPlayerGZ = -999, navDirty = true;

function worldToGrid(x, z) {
  return [
    clamp(Math.floor((x + ROOM_W / 2) / NAV_CELL), 0, NAV_W - 1),
    clamp(Math.floor((z + ROOM_H / 2) / NAV_CELL), 0, NAV_H - 1),
  ];
}

function rebuildNavGrid() {
  for (let gz = 0; gz < NAV_H; gz++) {
    const wz = -ROOM_H / 2 + (gz + 0.5) * NAV_CELL;
    for (let gx = 0; gx < NAV_W; gx++) {
      const wx = -ROOM_W / 2 + (gx + 0.5) * NAV_CELL;
      const border = Math.abs(wx) > ROOM_W / 2 - 0.4 || Math.abs(wz) > ROOM_H / 2 - 0.4;
      navBlocked[gz * NAV_W + gx] = (border || pointHitsObstacle(wx, wz, 0.46)) ? 1 : 0;
    }
  }
  navDirty = true;
}

function updateNavField(px, pz) {
  const [pgx, pgz] = worldToGrid(px, pz);
  if (!navDirty && pgx === navPlayerGX && pgz === navPlayerGZ) return;
  navPlayerGX = pgx; navPlayerGZ = pgz; navDirty = false;
  navDist.fill(-1);
  let head = 0, tail = 0;
  navDist[pgz * NAV_W + pgx] = 0;
  navQueue[tail++] = pgx; navQueue[tail++] = pgz;
  while (head < tail) {
    const cx = navQueue[head++], cz = navQueue[head++];
    const cd = navDist[cz * NAV_W + cx];
    for (let i = 0; i < 8; i++) {
      const dx = NAV_DIRS[i][0], dz = NAV_DIRS[i][1];
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nx >= NAV_W || nz < 0 || nz >= NAV_H) continue;
      const nIdx = nz * NAV_W + nx;
      if (navDist[nIdx] !== -1 || navBlocked[nIdx]) continue;
      if (dx !== 0 && dz !== 0 && (navBlocked[cz * NAV_W + nx] || navBlocked[nz * NAV_W + cx])) continue;
      navDist[nIdx] = cd + 1;
      navQueue[tail++] = nx; navQueue[tail++] = nz;
    }
  }
}

function getNavDirection(ex, ez) {
  const [gx, gz] = worldToGrid(ex, ez);
  let bestD = 1e9, bestGX = gx, bestGZ = gz;
  for (let i = 0; i < 8; i++) {
    const dx = NAV_DIRS[i][0], dz = NAV_DIRS[i][1];
    const nx = gx + dx, nz = gz + dz;
    if (nx < 0 || nx >= NAV_W || nz < 0 || nz >= NAV_H) continue;
    const d = navDist[nz * NAV_W + nx];
    if (d < 0) continue;
    if (dx !== 0 && dz !== 0 && (navBlocked[gz * NAV_W + nx] || navBlocked[nz * NAV_W + gx])) continue;
    if (d < bestD) { bestD = d; bestGX = nx; bestGZ = nz; }
  }
  if (bestD < 1e9 && (bestGX !== gx || bestGZ !== gz)) {
    const tx = -ROOM_W / 2 + (bestGX + 0.5) * NAV_CELL;
    const tz = -ROOM_H / 2 + (bestGZ + 0.5) * NAV_CELL;
    const vx = tx - ex, vz = tz - ez;
    const len = Math.hypot(vx, vz) || 1;
    return { x: vx / len, z: vz / len };
  }
  const vx = G.playerPos.x - ex, vz = G.playerPos.z - ez;
  const len = Math.hypot(vx, vz) || 1;
  return { x: vx / len, z: vz / len };
}

function isPointOnIsolatedIsland(x, z) {
  updateNavField(G.playerPos.x, G.playerPos.z);
  const [gx, gz] = worldToGrid(x, z);
  return navDist[gz * NAV_W + gx] < 0;
}

/* ---------- Kambario šablonai ---------- */
function generateRoomContent(room, isBossRoom, isCampfireRoom) {
  const walls = [], waters = [];
  if (isCampfireRoom) return { walls, waters };
  if (isBossRoom) {
    // Boso arena: 4 kampinės kolonos uždangai (apatinės iki arenos apačios) + plati centrinė erdvė
    walls.push({ x: -4.2, z: -4.2, w: 1.3, d: 1.3 });
    walls.push({ x:  4.2, z: -4.2, w: 1.3, d: 1.3 });
    walls.push({ x: -4.2, z:  5.4, w: 1.3, d: 1.3 });
    walls.push({ x:  4.2, z:  5.4, w: 1.3, d: 1.3 });
    return { walls, waters };
  }

  const T = 0.6;
  // 15 šablonų (įskaitant 3 atskirtas vandens salų arenas be sienų!)
  const tpl = Math.floor(Math.random() * 15);

  if (tpl === 0) {
    // Stulpai + 2 centriniai vandens tvenkiniai
    waters.push({ x: 0, z: -3.4, w: 2.4, d: 2.0 });
    waters.push({ x: 0, z:  1.4, w: 2.4, d: 2.0 });
    for (const z of [-5.5, -1.0, 3.2, 6.6]) {
      walls.push({ x: -3.6, z, w: 1.6, d: 0.8 });
      walls.push({ x:  3.6, z, w: 1.6, d: 0.8 });
    }
  } else if (tpl === 1) {
    // Taktinis kryžius + vandens ežeras centre
    waters.push({ x: 0, z: -0.8, w: 2.6, d: 2.4 });
    walls.push({ x: -3.3, z: -5.2, w: 2.4, d: T });
    walls.push({ x:  3.3, z: -5.2, w: 2.4, d: T });
    walls.push({ x: -3.8, z: -0.8, w: T, d: 2.6 });
    walls.push({ x:  3.8, z: -0.8, w: T, d: 2.6 });
    walls.push({ x: -3.3, z:  3.4, w: 2.4, d: T });
    walls.push({ x:  3.3, z:  3.4, w: 2.4, d: T });
    walls.push({ x: -3.8, z:  6.2, w: 2.0, d: T });
    walls.push({ x:  3.8, z:  6.2, w: 2.0, d: T });
  } else if (tpl === 2) {
    // Deimantas + 2 šoninės vandens zonos
    waters.push({ x: -4.4, z: -1.4, w: 2.0, d: 2.8 });
    waters.push({ x:  4.4, z: -1.4, w: 2.0, d: 2.8 });
    walls.push({ x: 0, z: -6.8, w: 1.8, d: 0.9 });
    walls.push({ x: -4.0, z: -4.8, w: 1.8, d: T });
    walls.push({ x:  4.0, z: -4.8, w: 1.8, d: T });
    walls.push({ x: 0, z: -1.4, w: 2.8, d: T });
    walls.push({ x: -4.0, z:  2.4, w: 1.8, d: T });
    walls.push({ x:  4.0, z:  2.4, w: 1.8, d: T });
    walls.push({ x: -4.0, z:  6.4, w: 1.8, d: T });
    walls.push({ x:  4.0, z:  6.4, w: 1.8, d: T });
  } else if (tpl === 3) {
    // Dvigubi koridoriai + vandens salelė centre ir šonuose
    waters.push({ x: 0, z: -1.8, w: 2.4, d: 2.4 });
    waters.push({ x: -4.8, z: 0.4, w: 1.8, d: 2.2 });
    waters.push({ x:  4.8, z: 0.4, w: 1.8, d: 2.2 });
    walls.push({ x: 0, z: -6.2, w: 2.6, d: T });
    walls.push({ x: -4.2, z: -6.0, w: 1.2, d: 1.6 });
    walls.push({ x:  4.2, z: -6.0, w: 1.2, d: 1.6 });
    walls.push({ x: -3.6, z: -2.0, w: 2.2, d: T });
    walls.push({ x:  3.6, z: -2.0, w: 2.2, d: T });
    walls.push({ x: -3.8, z:  2.8, w: 1.2, d: 1.8 });
    walls.push({ x:  3.8, z:  2.8, w: 1.2, d: 1.8 });
    walls.push({ x: -4.2, z:  6.6, w: 1.2, d: 1.4 });
    walls.push({ x:  4.2, z:  6.6, w: 1.2, d: 1.4 });
  } else if (tpl === 4) {
    // Atviras labirintas + 2 vandens baseinai
    waters.push({ x: -4.2, z: -3.0, w: 2.0, d: 2.2 });
    waters.push({ x:  4.2, z: -3.0, w: 2.0, d: 2.2 });
    walls.push({ x: -3.4, z: -6.0, w: 2.6, d: T });
    walls.push({ x:  3.4, z: -6.0, w: 2.6, d: T });
    walls.push({ x: 0, z: -3.0, w: 3.0, d: T });
    walls.push({ x: -3.8, z:  0.4, w: T, d: 2.4 });
    walls.push({ x:  3.8, z:  0.4, w: T, d: 2.4 });
    walls.push({ x: -3.2, z:  3.6, w: 2.2, d: T });
    walls.push({ x:  3.2, z:  3.6, w: 2.2, d: T });
    walls.push({ x: -3.8, z:  6.6, w: 2.0, d: T });
    walls.push({ x:  3.8, z:  6.6, w: 2.0, d: T });
  } else if (tpl === 5) {
    // Didelės vandens salos + tiltas centre
    waters.push({ x: -3.6, z: -1.5, w: 2.6, d: 3.2 });
    waters.push({ x:  3.6, z: -1.5, w: 2.6, d: 3.2 });
    walls.push({ x: -3.4, z: -5.8, w: 2.2, d: T });
    walls.push({ x:  3.4, z: -5.8, w: 2.2, d: T });
    walls.push({ x: 0, z: -4.2, w: 1.4, d: 1.4 });
    walls.push({ x: 0, z:  1.4, w: 1.4, d: 1.4 });
    walls.push({ x: -3.4, z:  3.6, w: 2.0, d: T });
    walls.push({ x:  3.4, z:  3.6, w: 2.0, d: T });
    walls.push({ x: -4.0, z:  6.6, w: 2.0, d: T });
    walls.push({ x:  4.0, z:  6.6, w: 2.0, d: T });
  } else if (tpl === 6) {
    // Dvigubi tiltai per vandenį + šoninės uždangos
    waters.push({ x: 0, z: -1.6, w: 2.6, d: 2.6 });
    waters.push({ x: -4.8, z: -1.6, w: 2.2, d: 2.6 });
    waters.push({ x:  4.8, z: -1.6, w: 2.2, d: 2.6 });
    walls.push({ x: -2.6, z: -5.6, w: 2.0, d: T });
    walls.push({ x:  2.6, z: -5.6, w: 2.0, d: T });
    walls.push({ x: -2.6, z:  2.8, w: 2.0, d: T });
    walls.push({ x:  2.6, z:  2.8, w: 2.0, d: T });
    walls.push({ x: -3.8, z:  6.2, w: 2.0, d: T });
    walls.push({ x:  3.8, z:  6.2, w: 2.0, d: T });
  } else if (tpl === 7) {
    // Tvirtovės kiemas (be vandens — gryna sienų taktika)
    walls.push({ x: -2.4, z: -3.6, w: 1.8, d: T });
    walls.push({ x:  2.4, z: -3.6, w: 1.8, d: T });
    walls.push({ x: -2.4, z:  1.4, w: 1.8, d: T });
    walls.push({ x:  2.4, z:  1.4, w: 1.8, d: T });
    walls.push({ x: -4.4, z: -6.4, w: 1.2, d: 1.2 });
    walls.push({ x:  4.4, z: -6.4, w: 1.2, d: 1.2 });
    walls.push({ x: -4.4, z:  3.6, w: 1.2, d: 1.2 });
    walls.push({ x:  4.4, z:  3.6, w: 1.2, d: 1.2 });
    walls.push({ x: -4.4, z:  6.8, w: 1.2, d: 1.2 });
    walls.push({ x:  4.4, z:  6.8, w: 1.2, d: 1.2 });
  } else if (tpl === 8) {
    // Įstrižas kanjonas + 2 vandens tvenkiniai kampuose
    waters.push({ x: -4.2, z:  3.0, w: 2.4, d: 2.2 });
    waters.push({ x:  4.2, z: -5.6, w: 2.4, d: 2.2 });
    walls.push({ x: -3.6, z: -6.2, w: 2.4, d: T });
    walls.push({ x: -1.0, z: -3.6, w: 2.4, d: T });
    walls.push({ x:  2.6, z: -1.2, w: 2.6, d: T });
    walls.push({ x: -2.6, z:  1.2, w: 2.6, d: T });
    walls.push({ x:  3.4, z:  3.4, w: 2.2, d: T });
    walls.push({ x: -3.8, z:  6.4, w: 2.2, d: T });
    walls.push({ x:  3.8, z:  6.8, w: 2.0, d: T });
  } else if (tpl === 9) {
    // Keturi kampiniai ežerai + centriniai stulpai
    waters.push({ x: -4.0, z: -5.2, w: 2.4, d: 2.4 });
    waters.push({ x:  4.0, z: -5.2, w: 2.4, d: 2.4 });
    waters.push({ x: -4.0, z:  1.8, w: 2.4, d: 2.4 });
    waters.push({ x:  4.0, z:  1.8, w: 2.4, d: 2.4 });
    walls.push({ x: 0, z: -5.2, w: 1.4, d: 1.4 });
    walls.push({ x: -1.8, z: -1.6, w: 1.2, d: 1.2 });
    walls.push({ x:  1.8, z: -1.6, w: 1.2, d: 1.2 });
    walls.push({ x: 0, z:  2.2, w: 1.8, d: T });
    walls.push({ x: -4.0, z:  6.6, w: 1.2, d: 1.2 });
    walls.push({ x:  4.0, z:  6.6, w: 1.2, d: 1.2 });
  } else if (tpl === 10) {
    // Platus zigzagas (gryna sienų taktika)
    walls.push({ x: -2.2, z: -6.2, w: 4.0, d: T });
    walls.push({ x:  2.2, z: -3.0, w: 4.0, d: T });
    walls.push({ x: -2.2, z:  0.2, w: 4.0, d: T });
    walls.push({ x:  2.2, z:  3.4, w: 4.0, d: T });
    walls.push({ x: -4.0, z:  6.6, w: 2.4, d: T });
    walls.push({ x:  4.0, z:  6.6, w: 2.4, d: T });
  } else if (tpl === 11) {
    // Kolonos ir platūs šoniniai vandens kanalai
    waters.push({ x: -4.8, z: -2.0, w: 2.0, d: 6.0 });
    waters.push({ x:  4.8, z: -2.0, w: 2.0, d: 6.0 });
    for (const [x, z] of [[-1.8, -5.6], [1.8, -5.6], [0, -2.6], [-2.0, 0.4], [2.0, 0.4], [0, 3.2], [-3.2, 6.6], [3.2, 6.6]]) {
      walls.push({ x, z, w: 1.2, d: 1.2 });
    }
  } else if (tpl === 12) {
    // 3 juostų atskirtas žemėlapis BE SIENŲ: žemė | vanduo | vidurio zona žaidėjui | vanduo | žemė
    waters.push({ x: -3.4, z: 0, w: 1.5, d: ROOM_H - 0.3 });
    waters.push({ x:  3.4, z: 0, w: 1.5, d: ROOM_H - 0.3 });
  } else if (tpl === 13) {
    // Plačios šoninės salos (be sienų) + kiek siauresni vandens kanalai
    waters.push({ x: -3.8, z: 0, w: 1.3, d: ROOM_H - 0.3 });
    waters.push({ x:  3.8, z: 0, w: 1.3, d: ROOM_H - 0.3 });
  } else {
    // Asimetriškas žemėlapis BE SIENŲ: plati žaidėjo zona kairėje/centre + vanduo + dešinė šaudytojų sala
    waters.push({ x: 3.0, z: 0, w: 1.6, d: ROOM_H - 0.3 });
  }

  return { walls, waters };
}

function clearRoomMeshes() {
  for (const m of G.wallMeshes) {
    G.scene.remove(m);
    if (m.geometry) m.geometry.dispose();
  }
  G.wallMeshes = [];
  for (const w of G.waterMeshes) {
    G.scene.remove(w);
    if (w.geometry) w.geometry.dispose();
  }
  G.waterMeshes = [];
  G.pillarAnimItems = [];
  clearRoomTraps();
}

function attachBiomePillarOrnament(parent, biomeId) {
  const O = SHARED.pillarOrn;
  if (!O || !parent) return;
  // Unikali 3D kolonos viršūnė / siluetas kiekvienam Chapter (nenaudoja papildomų draw GPU nutekėjimų!)
  const grp = new THREE.Group();
  grp.position.y = 3.25; // kolonos mastelis y=0.46, tad pasaulyje tai ~1.50
  if (biomeId === 'fire') {
    const cry = new THREE.Mesh(O.crystalGeo, O.magmaMat);
    cry.position.y = 0.34;
    cry.scale.set(1.25, 1.35, 1.25);
    grp.add(cry);
  } else if (biomeId === 'ice') {
    for (let i = 0; i < 3; i++) {
      const sh = new THREE.Mesh(O.crystalGeo, O.iceMat);
      const a = (i / 3) * Math.PI * 2;
      sh.position.set(Math.cos(a) * 0.24, 0.26, Math.sin(a) * 0.24);
      sh.rotation.set(Math.sin(a) * 0.38, a, -Math.cos(a) * 0.38);
      sh.scale.set(0.9, 1.2 + (i % 2) * 0.35, 0.9);
      grp.add(sh);
    }
  } else if (biomeId === 'garden') {
    for (let i = 0; i < 3; i++) {
      const lf = new THREE.Mesh(O.tuftGeo, O.foliageMat);
      const a = (i / 3) * Math.PI * 2;
      lf.position.set(Math.cos(a) * 0.28, 0.14 + (i % 2) * 0.14, Math.sin(a) * 0.28);
      lf.scale.set(1.15, 0.82, 1.15);
      grp.add(lf);
    }
  } else if (biomeId === 'void') {
    const ring = new THREE.Mesh(O.ringGeo, O.voidRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.55;
    ring.scale.setScalar(1.35);
    grp.add(ring);
    const orb = new THREE.Mesh(O.orbGeo, O.voidRingMat);
    orb.position.y = 0.55;
    orb.scale.setScalar(1.1);
    grp.add(orb);
    G.pillarAnimItems.push({ mesh: ring, baseY: 0.55, phase: rnd(0, 6.28), rotZ: 1.4 });
    G.pillarAnimItems.push({ mesh: orb, baseY: 0.55, phase: rnd(0, 6.28), rotY: 2.2 });
  } else if (biomeId === 'desert') {
    const st = new THREE.Mesh(O.stepGeo, O.sandMat);
    st.position.y = 0.08;
    st.scale.setScalar(1.35);
    grp.add(st);
    const pyr = new THREE.Mesh(O.pyramidGeo, O.goldTrimMat);
    pyr.position.y = 0.44;
    pyr.rotation.y = Math.PI / 4;
    pyr.scale.setScalar(1.25);
    grp.add(pyr);
  } else if (biomeId === 'swamp') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const stem = new THREE.Mesh(O.mushStemGeo, O.mushStemMat);
      stem.position.set(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28);
      grp.add(stem);
      const cap = new THREE.Mesh(O.mushCapGeo, O.mushCapMat);
      cap.position.set(Math.cos(a) * 0.28, 0.29, Math.sin(a) * 0.28);
      cap.scale.setScalar(0.95 + (i % 2) * 0.28);
      grp.add(cap);
    }
  } else if (biomeId === 'storm') {
    const rod = new THREE.Mesh(O.rodGeo, O.ironMat);
    rod.position.y = 0.48;
    rod.scale.set(1.2, 1.35, 1.2);
    grp.add(rod);
    const orb = new THREE.Mesh(O.orbGeo, O.stormOrbMat);
    orb.position.y = 1.06;
    orb.scale.setScalar(1.15);
    grp.add(orb);
    G.pillarAnimItems.push({ mesh: orb, baseY: 1.06, phase: rnd(0, 6.28), rotY: 2.8 });
  } else if (biomeId === 'crypt') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sp = new THREE.Mesh(O.spikeGeo, O.ironMat);
      sp.position.set(Math.cos(a) * 0.45, 0.26, Math.sin(a) * 0.45);
      grp.add(sp);
    }
    const core = new THREE.Mesh(O.crystalGeo, O.bloodMat);
    core.position.y = 0.24;
    core.scale.set(0.85, 0.72, 0.85);
    grp.add(core);
  } else if (biomeId === 'astral') {
    const halo = new THREE.Mesh(O.ringGeo, O.astralMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.65;
    halo.scale.setScalar(1.3);
    grp.add(halo);
    const star = new THREE.Mesh(O.orbGeo, O.astralMat);
    star.position.y = 0.65;
    star.scale.setScalar(1.25);
    grp.add(star);
    G.pillarAnimItems.push({ mesh: halo, baseY: 0.65, phase: rnd(0, 6.28), rotZ: 1.1 });
    G.pillarAnimItems.push({ mesh: star, baseY: 0.65, phase: rnd(0, 6.28), rotY: -2.0 });
  } else {
    // ruins: subtilus samaninės uolienos vainikas
    const moss = new THREE.Mesh(O.tuftGeo, O.foliageMat);
    moss.position.set(0.28, 0.08, 0.22);
    moss.scale.set(0.85, 0.45, 0.85);
    grp.add(moss);
  }
  parent.add(grp);
}

function buildRoomMeshes(content) {
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
  const wTint = (biome && biome.wallColor) ? biome.wallColor : null;
  const bId = (biome && biome.id) ? biome.id : 'ruins';

  for (const c of content.walls) {
    const isSquarePillar = c.w <= 1.5 && c.d <= 1.5;
    if (isSquarePillar && typeof cloneDungeonProp === 'function' && ASSETS.models.kk_pillar_dec) {
      const m = cloneDungeonProp('pillar_dec', wTint, 0.62);
      m.scale.set(c.w * 0.52, 0.46, c.d * 0.52);
      m.position.set(c.x, 0, c.z);
      attachBiomePillarOrnament(m, bId);
      if (typeof attachContactShadow === 'function') attachContactShadow(m, 2.2);
      G.scene.add(m);
      G.wallMeshes.push(m);
    } else if (typeof cloneDungeonProp === 'function' && ASSETS.models.kk_wall_seg) {
      // Modulinė siena iš neištampytų 3D akmens blokų + galinių kolonų!
      const grp = new THREE.Group();
      grp.position.set(c.x, 0, c.z);
      const horiz = c.w >= c.d;
      const len = horiz ? c.w : c.d;
      const thick = horiz ? c.d : c.w;
      const nSeg = Math.max(1, Math.round(len / 1.8));
      const segLen = len / nSeg;
      for (let i = 0; i < nSeg; i++) {
        const seg = cloneDungeonProp('wall_seg', wTint, 0.38);
        const off = -len / 2 + (i + 0.5) * segLen;
        seg.scale.set(segLen / 4.0, 0.34, Math.max(0.58, thick * 0.92));
        if (horiz) {
          seg.position.set(off, 0, 0);
        } else {
          seg.rotation.y = Math.PI / 2;
          seg.position.set(0, 0, off);
        }
        grp.add(seg);
      }
      // Galinės kolonos tvirtam 3D užbaigimui
      if (ASSETS.models.kk_pillar) {
        for (const sgn of [-1, 1]) {
          const cap = cloneDungeonProp('pillar', wTint, 0.34);
          cap.scale.set(0.32, 0.37, 0.32);
          if (horiz) cap.position.set(sgn * (len / 2 - 0.08), 0, 0);
          else cap.position.set(0, 0, sgn * (len / 2 - 0.08));
          grp.add(cap);
        }
      }
      G.scene.add(grp);
      G.wallMeshes.push(grp);
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, 1.2, c.d), SHARED.wallMat);
      m.position.set(c.x, 0.6, c.z);
      m.castShadow = true; m.receiveShadow = true;
      G.scene.add(m);
      G.wallMeshes.push(m);
    }
  }
  for (const w of content.waters) {
    // Įgilintas akmens bortelis + tamsus baseino dugnas (su aiškiu tarpu be Z-fighting mirgėjimo!) + GLSL skystis
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.28, 0.11, w.d + 0.28), SHARED.wallTrimMat);
    rim.position.set(w.x, 0.02, w.z);
    rim.receiveShadow = true;
    G.scene.add(rim);
    G.waterMeshes.push(rim);

    const basin = new THREE.Mesh(new THREE.PlaneGeometry(w.w + 0.02, w.d + 0.02), SHARED.liquidBasinMat || SHARED.wallMat);
    basin.rotation.x = -Math.PI / 2;
    basin.position.set(w.x, 0.092, w.z);
    G.scene.add(basin);
    G.waterMeshes.push(basin);

    const liqMat = (G.gfxUltra !== false && SHARED.liquidShaderMat) ? SHARED.liquidShaderMat : SHARED.waterMat;
    const wg = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.d), liqMat);
    wg.rotation.x = -Math.PI / 2;
    wg.position.set(w.x, 0.114, w.z);
    G.scene.add(wg);
    G.waterMeshes.push(wg);
  }
}

function resolveCircleObstacles(pos, margin, ignoreWater) {
  if (!ignoreWater) {
    for (const w of G.roomContent.waters) {
      const dx = pos.x - w.x, dz = pos.z - w.z;
      const hw = w.w / 2 + margin, hd = w.d / 2 + margin;
      if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
        if (Math.abs(dx) / hw > Math.abs(dz) / hd) pos.x = w.x + (Math.sign(dx) || 1) * hw;
        else pos.z = w.z + (Math.sign(dz) || 1) * hd;
      }
    }
  }
  for (const w of G.roomContent.walls) {
    const dx = pos.x - w.x, dz = pos.z - w.z;
    const hw = w.w / 2 + margin, hd = w.d / 2 + margin;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (Math.abs(dx) / hw > Math.abs(dz) / hd) pos.x = w.x + (Math.sign(dx) || 1) * hw;
      else pos.z = w.z + (Math.sign(dz) || 1) * hd;
    }
  }
}
