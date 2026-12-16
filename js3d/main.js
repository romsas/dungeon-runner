'use strict';
/* ============================================================
   js3d/main.js — Scenos inicializavimas, kambarių/kortelių/Campfire eiga ir ciklas
   ============================================================ */

function resize() {
  G.DPR = Math.min(window.devicePixelRatio || 1, 2);
  G.W = window.innerWidth; G.H = window.innerHeight;
  const probe = document.getElementById('safe-probe');
  const rawSafe = probe ? probe.offsetHeight : 0;
  // iPhone standalone/notch apsauga: jei status bar persidengia, užtikrinam saugų atstumą viršuje
  G.safeTop = rawSafe > 0 ? rawSafe + 4 : 0;
  cv.width = G.W * G.DPR; cv.height = G.H * G.DPR;
  cv.style.width = G.W + 'px'; cv.style.height = G.H + 'px';
  hud.width = G.W * G.DPR; hud.height = G.H * G.DPR;
  hud.style.width = G.W + 'px'; hud.style.height = G.H + 'px';
  hx.setTransform(G.DPR, 0, 0, G.DPR, 0, 0);
}

function computeCameraBase() {
  const aspect = Math.max(0.35, G.W / Math.max(1, G.H));
  const halfFov = (G.camera ? G.camera.fov : 48) * Math.PI / 360;
  const tanV = Math.tan(halfFov);
  const tanH = tanV * aspect;
  // Talpinam visą areną (15.6 pločio × 22.8 ilgio + vietos HUD/jungštikui)
  const distW = (15.6 / 2) / tanH;
  const distH = (22.8 / 2) / tanV;
  const dist = Math.max(distW, distH);
  return { y: dist * 0.94, z: dist * 0.34, lookZ: 0.6 };
}

function onResize3D() {
  if (!G.renderer) return;
  G.renderer.setSize(G.W, G.H);
  if (G.composer) {
    G.composer.setPixelRatio(Math.min(G.DPR, 1.5));
    G.composer.setSize(G.W, G.H);
  }
  if (G.bloomPass && G.bloomPass.resolution) {
    G.bloomPass.resolution.set(Math.round(G.W * 0.5), Math.round(G.H * 0.5));
  }
  G.camera.aspect = G.W / G.H;
  G.camera.updateProjectionMatrix();
  G.camBase = computeCameraBase();
}

window.addEventListener('resize', () => { resize(); onResize3D(); });
resize();

function startNewRun(biomeIndex) {
  resetRun(biomeIndex);
  const biome = getCurrentBiome();
  applyBiomeTheme(biome);
  G.mode = 'PLAY';
  enterRoom(1);
}

function triggerGameOver() {
  // Surenkam visas kambaryje ant grindų iškritusias monetas iš jau nužudytų monstrų prieš išsaugant!
  if (G.coins3D && G.coins3D.length > 0) {
    for (const c of G.coins3D) {
      G.run.goldEarned += (c.val || 1);
      G.save.gold += (c.val || 1);
    }
    if (typeof clearCoins === 'function') clearCoins();
  }
  const biome = getCurrentBiome();
  G.save.best[biome.id] = Math.max(G.save.best[biome.id] || 0, G.run.score);
  persistSave(true);
  G.mode = 'GAMEOVER';
  G.uiLockUntil = performance.now() + 450;
  G.uiTouchArmed = false;
  G.stick.active = false;
  if (typeof SFX !== 'undefined') SFX.gameOver();
}

function enterRoom(roomNum) {
  G.roomFadeAlpha = 0.85;
  G.run.room = roomNum;
  const biome = getCurrentBiome();
  const isBossRoom = roomNum >= biome.rooms;
  const isCampfireRoom = roomNum === Math.floor(biome.rooms / 2);

  // Grąžinam žaidėją į apatinę starto zoną + atstatom skydą ir regen
  G.playerPos.x = 0;
  G.playerPos.z = ROOM_H / 2 - 3;
  G.playerAngle = Math.PI;
  G.stats.shield = G.stats.shieldMax;
  if (roomNum > 1 && G.stats.regen > 0) {
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + G.stats.regen);
  }

  clearRoomMeshes();
  clearBullets();
  clearCoins();
  clearFX();
  clearCampfireProp();
  setPortalOpen(false);
  G.roomCleared = false;
  G.isCampfireRoom = isCampfireRoom;
  G.campfireUsed = false;

  G.roomContent = generateRoomContent(roomNum, isBossRoom, isCampfireRoom);
  buildRoomMeshes(G.roomContent);
  rebuildNavGrid();

  if (isCampfireRoom) {
    for (const e of G.enemies3D) disposeEnemyMesh(e);
    G.enemies3D = [];
    buildCampfireProp();
    G.roomCleared = true;
    setPortalOpen(true);
    G.mode = 'PLAY';
    if (typeof spawnFloatingText === 'function') {
      spawnFloatingText(0, 1.8, -1.5, '🔥 SANCTUARY CAMPFIRE', '#ffb74d', 1.15);
    }
    return;
  }

  G.mode = 'PLAY';
  startRoomWaves(roomNum, biome);
}

function onEnterPortal() {
  if (!G.portalOpen || G.mode !== 'PLAY') return;
  setPortalOpen(false);
  G.stick.active = false;
  if (G.isCampfireRoom) {
    G.isCampfireRoom = false;
    enterRoom(G.run.room + 1);
    return;
  }
  // Po kiekvieno kambario (išskyrus prieš pat Campfire) duodam pasirinkti kortelę
  const biome = getCurrentBiome();
  const nextR = G.run.room + 1;
  if (nextR !== Math.floor(biome.rooms / 2) && typeof rollOfferCards === 'function') {
    rollOfferCards();
    G.mode = 'CARDS';
    G.uiLockUntil = performance.now() + 450;
    G.uiTouchArmed = false;
  } else {
    enterRoom(nextR);
  }
}

function advanceAfterCard() {
  if (G.devBossPicksLeft > 0) {
    G.devBossPicksLeft--;
    if (G.devBossPicksLeft > 0 && typeof rollOfferCards === 'function') {
      rollOfferCards(G.devBossPicksLeft === 1 ? 'rare' : undefined);
      G.mode = 'CARDS';
      G.uiLockUntil = performance.now() + 260;
      G.uiTouchArmed = false;
      return;
    }
    const targetRoom = G.devBossWarpTarget || getCurrentBiome().rooms;
    G.devBossWarpTarget = 0;
    G.run.hp = G.run.maxHp;
    enterRoom(targetRoom);
    return;
  }
  if (G.isCampfireRoom) {
    G.mode = 'PLAY';
    return;
  }
  enterRoom(G.run.room + 1);
}

function initStudioIBL() {
  if (!G.renderer || !G.scene || typeof THREE.PMREMGenerator !== 'function') return;
  try {
    const pmrem = new THREE.PMREMGenerator(G.renderer);
    pmrem.compileCubemapShader();
    const envScene = new THREE.Scene();
    // Tik švelnus išsklaidytas dangaus-žemės gradientas (JOKIŲ ryškių baltų „veidrodinių“ kvadratų virš grindų!)
    envScene.background = new THREE.Color(0x1e2638);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x2c3854, side: THREE.BackSide })
    );
    envScene.add(dome);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: 0x121016 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -6;
    envScene.add(ground);
    const rt = pmrem.fromScene(envScene, 0.14);
    G.scene.environment = rt.texture;
    G.envRT = rt;
    pmrem.dispose();
  } catch (e) {}
}

function initPostProcessing() {
  if (!G.renderer || !G.scene || !G.camera) return;
  if (typeof THREE.EffectComposer !== 'function' || typeof THREE.RenderPass !== 'function' || typeof THREE.UnrealBloomPass !== 'function') return;
  try {
    const composer = new THREE.EffectComposer(G.renderer);
    composer.setPixelRatio(Math.min(G.DPR, 1.5));
    composer.setSize(G.W, G.H);

    const renderPass = new THREE.RenderPass(G.scene, G.camera);
    composer.addPass(renderPass);

    const bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(Math.round(G.W * 0.5), Math.round(G.H * 0.5)),
      0.38,  // strength: švelnus šiuolaikinis HDR švytėjimas be perdegimo
      0.55,  // radius
      0.76   // threshold: švyti tik ugnis, magija, žaibai, portalas ir brangakmeniai
    );
    composer.addPass(bloomPass);

    if (typeof THREE.ShaderPass === 'function' && THREE.GammaCorrectionShader) {
      const gammaPass = new THREE.ShaderPass(THREE.GammaCorrectionShader);
      composer.addPass(gammaPass);
    }

    G.composer = composer;
    G.bloomPass = bloomPass;
  } catch (e) {
    G.composer = null;
  }
}

function init3D() {
  initSharedResources();

  G.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  G.renderer.setPixelRatio(G.DPR);
  G.renderer.setSize(G.W, G.H);
  G.renderer.shadowMap.enabled = true;
  G.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  G.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  G.renderer.toneMappingExposure = 0.92;
  G.renderer.outputEncoding = THREE.sRGBEncoding;

  G.scene = new THREE.Scene();
  G.scene.background = new THREE.Color(0x090c18);
  G.scene.fog = new THREE.FogExp2(0x090c18, 0.016);

  G.camera = new THREE.PerspectiveCamera(48, G.W / G.H, 0.1, 150);
  G.camBase = computeCameraBase();
  G.camera.position.set(0, G.camBase.y, G.camBase.z);
  G.camera.lookAt(0, 0, G.camBase.lookZ);

  G.hemiLight = new THREE.HemisphereLight(0x8eaaff, 0x181210, 0.52);
  G.scene.add(G.hemiLight);

  G.ambientLight = new THREE.AmbientLight(0x28304a, 0.22);
  G.scene.add(G.ambientLight);

  G.dirLight = new THREE.DirectionalLight(0xffe6c0, 1.14);
  G.dirLight.position.set(7.5, 16.5, 7.5);
  G.dirLight.castShadow = true;
  G.dirLight.shadow.mapSize.set(1536, 1536);
  G.dirLight.shadow.bias = -0.0005;
  G.dirLight.shadow.camera.left = -12; G.dirLight.shadow.camera.right = 12;
  G.dirLight.shadow.camera.top = 14; G.dirLight.shadow.camera.bottom = -14;
  G.scene.add(G.dirLight);

  const fill = new THREE.DirectionalLight(0x5c85ff, 0.68);
  fill.position.set(-7, 9, -8);
  G.scene.add(fill);
  G.rimLight = fill;

  // Grindys su 512px akmens plytelėmis ir 3D bump reljefu
  const floorTex = makeFloorTexture();
  const floorBump = makeStoneBumpTexture();
  SHARED.wallTex = makeWallTexture();
  SHARED.wallMat.map = SHARED.wallTex;
  SHARED.wallMat.bumpMap = floorBump;
  SHARED.wallMat.bumpScale = 0.05;
  SHARED.wallMat.needsUpdate = true;

  SHARED.waterTex = makeWaterTexture();
  SHARED.waterMat.map = SHARED.waterTex;
  SHARED.waterMat.emissiveMap = SHARED.waterTex;
  SHARED.waterMat.needsUpdate = true;

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex, bumpMap: floorBump, bumpScale: 0.028,
    roughness: 0.90, metalness: 0.04, envMapIntensity: 0.0,
  });
  G.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), floorMat);
  G.floorMesh.rotation.x = -Math.PI / 2;
  G.floorMesh.receiveShadow = true;
  G.scene.add(G.floorMesh);

  // Vidinis arenos perimetro Ambient Occlusion šešėlis (sienos „įauga“ į grindis!)
  if (typeof makeFloorAOTexture === 'function') {
    const aoMat = new THREE.MeshBasicMaterial({
      map: makeFloorAOTexture(), transparent: true, opacity: 0.92, depthWrite: false,
    });
    const aoMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), aoMat);
    aoMesh.rotation.x = -Math.PI / 2;
    aoMesh.position.y = 0.015;
    G.scene.add(aoMesh);
    G.floorAOMesh = aoMesh;
  }

  // Gylio bedugnės pamatas po arena (Abyss Citadel Skirt — kad arena stovėtų virš gilios prarajos!)
  const abyssH = 8.5;
  const abyssMat = new THREE.MeshStandardMaterial({
    map: SHARED.wallTex, bumpMap: floorBump, bumpScale: 0.06,
    color: 0x1b2133, roughness: 0.90, metalness: 0.08,
  });
  G.abyssMat = abyssMat;
  const abyssMesh = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 1.35, abyssH, ROOM_H + 1.35), abyssMat);
  abyssMesh.position.set(0, -abyssH / 2 - 0.02, 0);
  abyssMesh.receiveShadow = true;
  G.scene.add(abyssMesh);

  // Atsarginės išorinės sienos (automatiškai pakeičiamos tikrais 3D KayKit akmens moduliais kai užsikrauna!)
  G.outerFallbackWalls = [];
  const wallH = 1.6, wallT = 0.55;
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
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.08, 0.14, w.d + 0.08), SHARED.wallTrimMat);
    cap.position.set(w.x, wallH + 0.07, w.z);
    cap.receiveShadow = true;
    G.scene.add(cap);
    G.outerFallbackWalls.push(m, cap);
  }

  buildArenaTorches();

  buildTopPortalArch();
  initTargetRing();

  G.player3D = buildPlayer3D();
  G.scene.add(G.player3D);
  initJoystick();
  initUIInput();

  initStudioIBL();
  if (typeof applyBiomeTheme === 'function') applyBiomeTheme(getCurrentBiome());
  if (typeof loadAllAssets === 'function') loadAllAssets();
}

function update(dt) {
  const t = performance.now() * 0.001;
  if (G.mode === 'PLAY') {
    updatePlayer(dt, t);
    updateEnemies(dt, t);
    updateBullets(dt);
    updateCoins(dt);
    updatePortal(dt, t);
    if (G.isCampfireRoom && G.campfireGroup) {
      if (Math.random() < dt * 7) {
        spawnParticles(rnd(-0.25, 0.25), 0.6, -1.5 + rnd(-0.25, 0.25), 0xff9100, 1, 1.5);
      }
      if (!G.campfireUsed && Math.hypot(G.playerPos.x, G.playerPos.z - (-1.5)) < 1.85) {
        G.campfireUsed = true;
        G.stick.active = false;
        G.mode = 'CAMPFIRE';
        G.uiLockUntil = performance.now() + 350;
        G.uiTouchArmed = false;
      }
    }
  } else {
    updatePlayer(dt, t);
  }
  updateFX(dt, t);
  if (typeof updateArenaAtmosphere === 'function') updateArenaAtmosphere(dt, t);

  // Stabili kamera be „plaukiojančio veidrodžio“ poslinkio vaikštant (juda tik nuo kovos smūgių shake!)
  const sx = G.shake > 0 ? rnd(-G.shake, G.shake) * 0.45 : 0;
  const sz = G.shake > 0 ? rnd(-G.shake, G.shake) * 0.45 : 0;
  const cb = G.camBase || computeCameraBase();
  G.camera.position.set(sx, cb.y, cb.z + sz);
  G.camera.lookAt(0, 0, cb.lookZ);
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  try {
    update(dt);
    if (G.roomFadeAlpha > 0) G.roomFadeAlpha = Math.max(0, G.roomFadeAlpha - dt * 2.8);
    // Pilnas Retina DPR + iPhone aparatinis 4x MSAA (be post-processing mirgėjimo!)
    G.renderer.render(G.scene, G.camera);
    drawHUD();
  } catch (err) {
    showError(err.message || err);
  }
  requestAnimationFrame(loop);
}

init3D();
requestAnimationFrame(loop);
