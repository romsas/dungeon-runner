'use strict';
/* ============================================================
   js3d/rooms.js — Grindys, kambario šablonai, kolizijos ir BFS navigacija
   ============================================================ */

/* ---------- Procedūrinė grindų tekstūra ---------- */
function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2e3d'; g.fillRect(0, 0, 256, 256);
  const s = 64;
  for (let y = 0; y < 256; y += s) {
    for (let x = 0; x < 256; x += s) {
      const shades = ['#252836', '#2b2e3d', '#1f2230', '#2e3140'];
      g.fillStyle = shades[rndi(0, 3)];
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
  return new THREE.CanvasTexture(c);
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

/* ---------- BFS flow-field navigacija (28×40 tinklelis, 0.5 vnt. langelis) ---------- */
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

/* ---------- Kambario šablonai (6–7 sienos, platūs praėjimai >= 2.4 vnt.) ---------- */
function generateRoomContent(room) {
  const walls = [], waters = [];
  const T = 0.6;
  const pool = room === 1 ? [0, 1, 2, 4] : [0, 1, 2, 3, 4, 5];
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  if (tpl === 0) {
    for (const z of [-5.5, -1.0, 3.2]) {
      walls.push({ x: -3.4, z, w: 1.6, d: 0.8 });
      walls.push({ x: 3.4, z, w: 1.6, d: 0.8 });
    }
  } else if (tpl === 1) {
    walls.push({ x: -3.3, z: -5.2, w: 2.4, d: T });
    walls.push({ x: 3.3, z: -5.2, w: 2.4, d: T });
    walls.push({ x: -3.6, z: -0.8, w: T, d: 2.6 });
    walls.push({ x: 3.6, z: -0.8, w: T, d: 2.6 });
    walls.push({ x: -3.3, z: 3.4, w: 2.4, d: T });
    walls.push({ x: 3.3, z: 3.4, w: 2.4, d: T });
  } else if (tpl === 2) {
    walls.push({ x: 0, z: -6.8, w: 1.8, d: 0.9 });
    walls.push({ x: -4.0, z: -4.8, w: 1.8, d: T });
    walls.push({ x: 4.0, z: -4.8, w: 1.8, d: T });
    walls.push({ x: 0, z: -1.4, w: 2.8, d: T });
    walls.push({ x: -4.0, z: 2.4, w: 1.8, d: T });
    walls.push({ x: 4.0, z: 2.4, w: 1.8, d: T });
  } else if (tpl === 3) {
    walls.push({ x: 0, z: -6.2, w: 2.6, d: T });
    walls.push({ x: -4.2, z: -6.0, w: 1.2, d: 1.6 });
    walls.push({ x: 4.2, z: -6.0, w: 1.2, d: 1.6 });
    walls.push({ x: -3.6, z: -2.0, w: 2.2, d: T });
    walls.push({ x: 3.6, z: -2.0, w: 2.2, d: T });
    walls.push({ x: -3.8, z: 2.6, w: 1.2, d: 1.8 });
    walls.push({ x: 3.8, z: 2.6, w: 1.2, d: 1.8 });
    if (room >= 3) waters.push({ x: 0, z: -1.8, w: 2.2, d: 2.2 });
  } else if (tpl === 4) {
    walls.push({ x: -3.4, z: -6.0, w: 2.6, d: T });
    walls.push({ x: 3.4, z: -6.0, w: 2.6, d: T });
    walls.push({ x: 0, z: -3.0, w: 3.2, d: T });
    walls.push({ x: -3.8, z: 0.2, w: T, d: 2.6 });
    walls.push({ x: 3.8, z: 0.2, w: T, d: 2.6 });
    walls.push({ x: -3.2, z: 3.6, w: 2.2, d: T });
    walls.push({ x: 3.2, z: 3.6, w: 2.2, d: T });
  } else {
    waters.push({ x: -3.6, z: -1.5, w: 2.2, d: 2.2 });
    waters.push({ x: 3.6, z: -1.5, w: 2.2, d: 2.2 });
    walls.push({ x: -3.4, z: -5.8, w: 2.2, d: T });
    walls.push({ x: 3.4, z: -5.8, w: 2.2, d: T });
    walls.push({ x: 0, z: -4.2, w: 1.4, d: 1.4 });
    walls.push({ x: 0, z: 1.4, w: 1.4, d: 1.4 });
    walls.push({ x: -3.4, z: 3.6, w: 2.0, d: T });
    walls.push({ x: 3.4, z: 3.6, w: 2.0, d: T });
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
    const m = new THREE.Mesh(new THREE.BoxGeometry(c.w, 1.2, c.d), SHARED.wallMat);
    m.position.set(c.x, 0.6, c.z);
    m.castShadow = true; m.receiveShadow = true;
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

function resolveCircleObstacles(pos, margin) {
  for (const w of G.roomContent.waters) {
    const dx = pos.x - w.x, dz = pos.z - w.z;
    const hw = w.w / 2 + margin, hd = w.d / 2 + margin;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (Math.abs(dx) / hw > Math.abs(dz) / hd) pos.x = w.x + (Math.sign(dx) || 1) * hw;
      else pos.z = w.z + (Math.sign(dz) || 1) * hd;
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
