'use strict';
/* ============================================================
   js3d/rooms.js — Grindys, 3D arka-portalas, šablonai, kolizijos ir BFS navigacija
   ============================================================ */

function makeFloorTexture(shades) {
  const palette = shades || ['#252836', '#2b2e3d', '#1f2230', '#2e3140'];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = palette[1] || '#2b2e3d'; g.fillRect(0, 0, 256, 256);
  const s = 64;
  for (let y = 0; y < 256; y += s) {
    for (let x = 0; x < 256; x += s) {
      g.fillStyle = palette[rndi(0, palette.length - 1)];
      const off = (Math.floor(y / s) % 2) * (s / 2);
      g.fillRect(x + off + 2, y + 2, s - 4, s - 4);
      if (Math.random() < 0.3) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x + off + 2, y + 2, s - 4, s - 4); }
      if (Math.random() < 0.2) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + off + 2, y + 2, s - 4, s - 4); }
    }
  }
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    let x = rnd(0, 256), y = rnd(0, 256);
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 3; j++) { x += rnd(-30, 30); y += rnd(-30, 30); g.lineTo(x, y); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ROOM_W / 2, ROOM_H / 2);
  return tex;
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

  // Besisukantis švytintis portalas (atsiveria išvalius kambarį)
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(0.92, 24), SHARED.portalVortexMat);
  vortex.position.set(0, 1.05, 0.14);
  vortex.visible = false;
  g.add(vortex);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.96, 24), SHARED.portalRingMat);
  ring.position.set(0, 1.05, 0.16);
  ring.visible = false;
  g.add(ring);

  const light = new THREE.PointLight(0x00e5ff, 0, 7);
  light.position.set(0, 1.2, 0.9);
  g.add(light);

  G.scene.add(g);
  G.portalGroup = g;
  G.portalVortex = vortex;
  G.portalRing = ring;
  G.portalLight = light;
}

function setPortalOpen(open) {
  G.portalOpen = open;
  if (!G.portalGroup) return;
  G.portalVortex.visible = open;
  G.portalRing.visible = open;
  G.portalGroup.userData.closedDoor.visible = !open;
  G.portalLight.intensity = open ? 1.8 : 0;
  if (open) {
    spawnParticles(0, 1.1, -ROOM_H / 2 + 0.5, 0x00e5ff, 18, 4.5);
    if (typeof SFX !== 'undefined') SFX.portal();
    spawnFloatingText(0, 2.3, -ROOM_H / 2 + 0.6, 'PORTAL OPEN!', '#80d8ff', 1.15);
  }
}

function updatePortal(dt, t) {
  if (!G.portalOpen || !G.portalGroup) return;
  G.portalRing.rotation.z = t * 2.4;
  G.portalVortex.scale.setScalar(0.95 + Math.sin(t * 5) * 0.06);
  if (Math.random() < dt * 8) {
    spawnParticles(rnd(-0.7, 0.7), rnd(0.4, 1.6), -ROOM_H / 2 + 0.4, 0x80d8ff, 1, 1.2);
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
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i * Math.PI) / 4;
    log.position.y = 0.09;
    g.add(log);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.75, 7),
    new THREE.MeshBasicMaterial({ color: 0xff9100 })
  );
  flame.position.y = 0.45;
  g.add(flame);
  const light = new THREE.PointLight(0xff9100, 1.8, 9);
  light.position.set(0, 1.0, 0);
  g.add(light);
  g.position.set(0, 0, -1.5);
  G.scene.add(g);
  G.campfireGroup = g;
}

function clearCampfireProp() {
  if (!G.campfireGroup) return;
  G.scene.remove(G.campfireGroup);
  G.campfireGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  G.campfireGroup = null;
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

/* ---------- Kambario šablonai ---------- */
function generateRoomContent(room, isBossRoom, isCampfireRoom) {
  const walls = [], waters = [];
  if (isCampfireRoom) return { walls, waters };
  if (isBossRoom) {
    // Boso arena: 4 kampinės kolonos uždangai + labai plati centrinė erdvė išvengimui
    walls.push({ x: -4.2, z: -4.2, w: 1.3, d: 1.3 });
    walls.push({ x:  4.2, z: -4.2, w: 1.3, d: 1.3 });
    walls.push({ x: -4.2, z:  2.8, w: 1.3, d: 1.3 });
    walls.push({ x:  4.2, z:  2.8, w: 1.3, d: 1.3 });
    return { walls, waters };
  }

  const T = 0.6;
  // Visi 12 šablonų nuo pat 1 kambario (9 iš 12 turi vandens/lavos/ledo kliūčių!)
  const tpl = Math.floor(Math.random() * 12);

  if (tpl === 0) {
    // Stulpai + 2 centriniai vandens tvenkiniai
    waters.push({ x: 0, z: -3.4, w: 2.4, d: 2.0 });
    waters.push({ x: 0, z:  1.4, w: 2.4, d: 2.0 });
    for (const z of [-5.5, -1.0, 3.2]) {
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
  } else if (tpl === 6) {
    // Dvigubi tiltai per vandenį + šoninės uždangos
    waters.push({ x: 0, z: -1.6, w: 2.6, d: 2.6 });
    waters.push({ x: -4.8, z: -1.6, w: 2.2, d: 2.6 });
    waters.push({ x:  4.8, z: -1.6, w: 2.2, d: 2.6 });
    walls.push({ x: -2.6, z: -5.6, w: 2.0, d: T });
    walls.push({ x:  2.6, z: -5.6, w: 2.0, d: T });
    walls.push({ x: -2.6, z:  2.8, w: 2.0, d: T });
    walls.push({ x:  2.6, z:  2.8, w: 2.0, d: T });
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
  } else if (tpl === 8) {
    // Įstrižas kanjonas + 2 vandens tvenkiniai kampuose
    waters.push({ x: -4.2, z:  3.0, w: 2.4, d: 2.2 });
    waters.push({ x:  4.2, z: -5.6, w: 2.4, d: 2.2 });
    walls.push({ x: -3.6, z: -6.2, w: 2.4, d: T });
    walls.push({ x: -1.0, z: -3.6, w: 2.4, d: T });
    walls.push({ x:  2.6, z: -1.2, w: 2.6, d: T });
    walls.push({ x: -2.6, z:  1.2, w: 2.6, d: T });
    walls.push({ x:  3.4, z:  3.4, w: 2.2, d: T });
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
  } else if (tpl === 10) {
    // Platus zigzagas (gryna sienų taktika)
    walls.push({ x: -2.2, z: -6.2, w: 4.0, d: T });
    walls.push({ x:  2.2, z: -3.0, w: 4.0, d: T });
    walls.push({ x: -2.2, z:  0.2, w: 4.0, d: T });
    walls.push({ x:  2.2, z:  3.4, w: 4.0, d: T });
  } else {
    // Kolonos ir platūs šoniniai vandens kanalai
    waters.push({ x: -4.8, z: -2.0, w: 2.0, d: 6.0 });
    waters.push({ x:  4.8, z: -2.0, w: 2.0, d: 6.0 });
    for (const [x, z] of [[-1.8, -5.6], [1.8, -5.6], [0, -2.6], [-2.0, 0.4], [2.0, 0.4], [0, 3.2]]) {
      walls.push({ x, z, w: 1.2, d: 1.2 });
    }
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
}

function buildRoomMeshes(content) {
  for (const c of content.walls) {
    const glb = typeof cloneAssetModel === 'function' ? cloneAssetModel('wall_pillar') : null;
    let m;
    if (glb) {
      m = glb;
      m.scale.set(c.w, 1.2, c.d);
      m.position.set(c.x, 0, c.z);
    } else {
      m = new THREE.Mesh(new THREE.BoxGeometry(c.w, 1.2, c.d), SHARED.wallMat);
      m.position.set(c.x, 0.6, c.z);
      m.castShadow = true; m.receiveShadow = true;
    }
    G.scene.add(m);
    G.wallMeshes.push(m);
  }
  for (const w of content.waters) {
    const wg = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.d), SHARED.waterMat);
    wg.rotation.x = -Math.PI / 2;
    wg.position.set(w.x, 0.02, w.z);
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
