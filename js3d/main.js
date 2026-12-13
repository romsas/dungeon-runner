'use strict';
/* ============================================================
   js3d/main.js — Scenos inicializavimas, kambarių kaita ir ciklas
   ============================================================ */

function resize() {
  G.DPR = Math.min(window.devicePixelRatio || 1, 2);
  G.W = window.innerWidth; G.H = window.innerHeight;
  cv.width = G.W * G.DPR; cv.height = G.H * G.DPR;
  cv.style.width = G.W + 'px'; cv.style.height = G.H + 'px';
  hud.width = G.W * G.DPR; hud.height = G.H * G.DPR;
  hud.style.width = G.W + 'px'; hud.style.height = G.H + 'px';
  hx.setTransform(G.DPR, 0, 0, G.DPR, 0, 0);
}

function onResize3D() {
  if (!G.renderer) return;
  G.renderer.setSize(G.W, G.H);
  G.camera.aspect = G.W / G.H;
  G.camera.updateProjectionMatrix();
}

window.addEventListener('resize', () => { resize(); onResize3D(); });
resize();

function nextRoom() {
  clearRoomMeshes();
  clearBullets();
  G.roomContent = generateRoomContent(G.run.room);
  buildRoomMeshes(G.roomContent);
  rebuildNavGrid();
  spawnRoomEnemies(G.run.room);
  G.roomCleared = false;
}

function init3D() {
  initSharedResources();

  G.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
  G.renderer.setPixelRatio(G.DPR);
  G.renderer.setSize(G.W, G.H);
  G.renderer.shadowMap.enabled = true;
  G.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  G.scene = new THREE.Scene();
  G.scene.background = new THREE.Color(0x0e1226);
  G.scene.fog = new THREE.Fog(0x0e1226, 18, 32);

  G.camera = new THREE.PerspectiveCamera(50, G.W / G.H, 0.1, 100);
  G.camera.position.set(0, 16, 9);
  G.camera.lookAt(0, 0, 1);

  G.scene.add(new THREE.AmbientLight(0x404866, 0.7));

  const dir = new THREE.DirectionalLight(0xfff4e0, 1.1);
  dir.position.set(6, 14, 6);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -12; dir.shadow.camera.right = 12;
  dir.shadow.camera.top = 14; dir.shadow.camera.bottom = -14;
  G.scene.add(dir);

  const fill = new THREE.DirectionalLight(0x4466aa, 0.3);
  fill.position.set(-4, 6, -6);
  G.scene.add(fill);

  // Grindys
  const floorTex = makeFloorTexture();
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(ROOM_W / 2, ROOM_H / 2);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9, metalness: 0.1 });
  G.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), floorMat);
  G.floorMesh.rotation.x = -Math.PI / 2;
  G.floorMesh.receiveShadow = true;
  G.scene.add(G.floorMesh);

  // Išorinės kambario sienos
  const wallH = 1.6, wallT = 0.5;
  const outerWalls = [
    { w: ROOM_W + wallT * 2, h: wallH, d: wallT, x: 0, z: -ROOM_H / 2 - wallT / 2 },
    { w: ROOM_W + wallT * 2, h: wallH, d: wallT, x: 0, z: ROOM_H / 2 + wallT / 2 },
    { w: wallT, h: wallH, d: ROOM_H, x: -ROOM_W / 2 - wallT / 2, z: 0 },
    { w: wallT, h: wallH, d: ROOM_H, x: ROOM_W / 2 + wallT / 2, z: 0 },
  ];
  for (const w of outerWalls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), SHARED.wallMat);
    m.position.set(w.x, wallH / 2, w.z);
    m.castShadow = true; m.receiveShadow = true;
    G.scene.add(m);
  }

  G.player3D = buildPlayer3D();
  G.scene.add(G.player3D);
  initJoystick();
}

function update(dt) {
  const t = performance.now() * 0.001;
  updatePlayer(dt, t);
  updateEnemies(dt);
  updateBullets(dt);

  // Kamera švelniai seka žaidėją
  G.camera.position.x = G.playerPos.x * 0.3;
  G.camera.position.z = 9 + G.playerPos.z * 0.2;
  G.camera.lookAt(G.playerPos.x * 0.5, 0, G.playerPos.z * 0.5);
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  try {
    if (!G.gameStarted) {
      G.gameStarted = true;
      nextRoom();
    }
    update(dt);
    G.renderer.render(G.scene, G.camera);
    drawHUD();
  } catch (err) {
    showError(err.message || err);
  }
  requestAnimationFrame(loop);
}

init3D();
requestAnimationFrame(loop);
