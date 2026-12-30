'use strict';
/* ============================================================
   js3d/main.js — Scenos inicializavimas, kambarių/kortelių/Campfire eiga ir ciklas
   ============================================================ */

function getTargetDPR() {
  const raw = window.devicePixelRatio || 1;
  const android = (typeof IS_ANDROID !== 'undefined' && IS_ANDROID);
  if (G.gfxUltra === false) return Math.min(raw, android ? 1.15 : 1.25);
  return Math.min(raw, android ? 1.5 : 2);
}

function resize() {
  G.DPR = getTargetDPR();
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
  G.renderer.setPixelRatio(G.DPR);
  G.renderer.setSize(G.W, G.H);
  G.camera.aspect = G.W / G.H;
  G.camera.updateProjectionMatrix();
  G.camBase = computeCameraBase();
}

function applyGraphicsQuality() {
  resize();
  onResize3D();
  const ultra = (G.gfxUltra !== false);
  if (G.renderer) {
    G.renderer.shadowMap.enabled = ultra;
    G.renderer.shadowMap.needsUpdate = true;
  }
  if (G.dirLight) G.dirLight.castShadow = ultra;
  if (SHARED && SHARED.liquidShaderMat && SHARED.liquidShaderMat.uniforms && SHARED.liquidShaderMat.uniforms.uQuality) {
    SHARED.liquidShaderMat.uniforms.uQuality.value = ultra ? 1.0 : 0.0;
  }
  if (G.floorMesh && G.floorMesh.material) G.floorMesh.material.needsUpdate = true;
}

window.addEventListener('resize', () => { resize(); onResize3D(); });
resize();

function clearMenuBossPreview() {
  if (!G.menuPreviewBoss) return;
  const p = G.menuPreviewBoss;
  if (p.root) {
    G.scene.remove(p.root);
    const mats = p.root.userData && p.root.userData._clonedMats;
    if (mats) for (const m of mats) if (m && typeof m.dispose === 'function') m.dispose();
  }
  if (p.aura) {
    G.scene.remove(p.aura);
    if (p.aura.material) p.aura.material.dispose();
  }
  G.menuPreviewBoss = null;
  G.menuPreviewBossId = null;
}

function syncMenuBossPreview(biome) {
  if (!G.scene || typeof cloneAnimatedCharacter !== 'function') return;
  const b = biome || getCurrentBiome();
  if (!b || !b.boss) return;
  if (G.menuPreviewBoss && G.menuPreviewBossId === b.boss) return;
  clearMenuBossPreview();
  const ch = cloneAnimatedCharacter(b.boss);
  if (!ch) return;
  ch.root.position.set(0, 0, -2.5);
  G.scene.add(ch.root);
  let aura = null;
  if (SHARED.bossAuraGeo) {
    const auraMat = new THREE.MeshBasicMaterial({
      color: b.accent || '#ffd54a', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
    });
    aura = new THREE.Mesh(SHARED.bossAuraGeo, auraMat);
    aura.rotation.x = -Math.PI / 2;
    aura.position.set(0, 0.045, -2.5);
    G.scene.add(aura);
  }
  G.menuPreviewBoss = { root: ch.root, mixer: ch.mixer, aura };
  G.menuPreviewBossId = b.boss;
}

function startNewRun(biomeIndex, isEndless, bossRush) {
  G.mode = 'PLAY';
  clearMenuBossPreview();
  resetRun(biomeIndex, isEndless);
  G.isBossRush = !!(bossRush && typeof BOSS_RUSH_SEQUENCE !== 'undefined');
  if (G.isBossRush) {
    const cfg = (typeof getBossRushTierConfig === 'function')
      ? getBossRushTierConfig(typeof bossRush === 'number' ? bossRush : 1)
      : { tier: 1, name: 'BOSS RUSH I', sequence: BOSS_RUSH_SEQUENCE, rewardGold: 150, saveKey: 'bestBossRush', scaleBase: 1.0, scaleStep: 0.10 };
    const sequence = cfg.sequence.slice();
    G.bossRush = {
      tier: cfg.tier,
      name: cfg.name,
      saveKey: cfg.saveKey,
      rewardGold: cfg.rewardGold,
      scaleBase: cfg.scaleBase,
      scaleStep: cfg.scaleStep,
      sequence: sequence,
      index: 0,
      total: sequence.length,
      defeated: 0,
      elapsedSec: 0,
      victoryBonusPaid: false,
    };
    G.biomeIdx = sequence[0];
    applyBiomeTheme(getCurrentBiome());
    enterRoom(1);
    return;
  }
  const biome = getCurrentBiome();
  applyBiomeTheme(biome);
  const hasStartCard = !!(G.save.meta && G.save.meta.startCard > 0 && typeof rollOfferCards === 'function');
  G.isStartCardPick = hasStartCard;
  enterRoom(1);
  if (hasStartCard) {
    rollOfferCards();
    G.mode = 'CARDS';
    G.uiLockUntil = performance.now() + 350;
    G.uiTouchArmed = false;
  }
}

function triggerGameOver() {
  const biome = getCurrentBiome();
  if (G.isBossRush && typeof recordBossRushBest === 'function') {
    recordBossRushBest();
  } else if (G.isEndless) {
    const be = G.save.bestEndless || { room: 0, score: 0 };
    G.save.bestEndless = { room: Math.max(be.room || 0, G.run.room), score: Math.max(be.score || 0, G.run.score) };
  } else {
    G.save.best[biome.id] = Math.max(G.save.best[biome.id] || 0, G.run.score);
  }
  persistSave();
  G.mode = 'GAMEOVER';
  G.uiLockUntil = performance.now() + 450;
  G.uiTouchArmed = false;
  G.stick.active = false;
  if (typeof SFX !== 'undefined') SFX.gameOver();
}

function quitRunToMenu() {
  G.stick.active = false;
  for (const e of G.enemies3D) {
    if (typeof disposeEnemyMesh === 'function') disposeEnemyMesh(e);
  }
  G.enemies3D = [];
  G.boss = null;
  if (typeof clearBullets === 'function') clearBullets();
  if (typeof clearCoins === 'function') clearCoins();
  if (typeof clearHealthHearts === 'function') clearHealthHearts();
  if (typeof clearFX === 'function') clearFX();
  if (typeof clearCampfireProp === 'function') clearCampfireProp();
  if (typeof clearTreasureProp === 'function') clearTreasureProp();
  if (typeof clearRoomTraps === 'function') clearRoomTraps();
  if (typeof setPortalOpen === 'function') setPortalOpen(false);
  G.bossBannerT = 0;
  G.synergyBannerT = 0;
  G.portalFlashAlpha = 0;
  G.playerVel = { x: 0, z: 0 };
  G.isBossRush = false;
  G.bossRush = null;
  G.mode = 'MENU';
  syncMenuBossPreview(getCurrentBiome());
}

function enterRoom(roomNum) {
  clearMenuBossPreview();
  G.roomFadeAlpha = 0.85;
  if (G.isBossRush && typeof getBossRushBiome === 'function') {
    const rushBiome = getBossRushBiome();
    if (rushBiome) {
      G.biomeIdx = rushBiome.index;
      applyBiomeTheme(rushBiome.biome);
    }
  }
  G.run.room = roomNum;
  if (G.isEndless && roomNum > 1 && roomNum % 5 === 1) {
    applyBiomeTheme(getCurrentBiome());
  }
  const biome = getCurrentBiome();
  const isBossRoom = G.isBossRush ? true : (G.isEndless ? (roomNum % 5 === 0) : (roomNum >= biome.rooms));
  const isCampfireRoom = G.isBossRush ? false : (G.isEndless
    ? ((roomNum % 5 === 3) && (Math.floor(roomNum / 5) % 2 === 0))
    : (roomNum === Math.floor(biome.rooms / 2)));
  const isTreasureRoom = G.isBossRush ? false : (G.isEndless
    ? ((roomNum % 5 === 3) && (Math.floor(roomNum / 5) % 2 === 1))
    : (!isBossRoom && !isCampfireRoom && !G.treasureUsedInRun && roomNum >= 2 && roomNum < biome.rooms - 1 && Math.random() < 0.22));

  // Grąžinam žaidėją į apatinę starto zoną + atstatom skydą ir regen
  G.playerPos.x = 0;
  G.playerPos.z = ROOM_H / 2 - 3;
  G.playerVel = { x: 0, z: 0 };
  G.playerAngle = Math.PI;
  G.playerVisualAngle = Math.PI;
  G.stats.shield = G.stats.shieldMax;
  if (roomNum > 1 && G.stats.regen > 0) {
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + G.stats.regen);
  }

  clearRoomMeshes();
  clearBullets();
  clearCoins();
  if (typeof clearHealthHearts === 'function') clearHealthHearts();
  clearFX();
  clearCampfireProp();
  if (typeof clearTreasureProp === 'function') clearTreasureProp();
  setPortalOpen(false);
  G.roomCleared = false;
  G.roomTookDamage = false;
  G.pendingDevilDeal = false;
  G.isCampfireRoom = isCampfireRoom;
  G.campfireUsed = false;
  G.isTreasureRoom = isTreasureRoom;
  G.treasureOpened = false;

  G.roomContent = generateRoomContent(roomNum, isBossRoom, isCampfireRoom || isTreasureRoom);
  buildRoomMeshes(G.roomContent);
  rebuildNavGrid();

  if (isTreasureRoom) {
    for (const e of G.enemies3D) disposeEnemyMesh(e);
    G.enemies3D = [];
    G.treasureUsedInRun = true;
    if (typeof buildTreasureProp === 'function') buildTreasureProp();
    G.roomCleared = true;
    setPortalOpen(true);
    G.mode = 'PLAY';
    if (typeof spawnFloatingText === 'function') {
      spawnFloatingText(0, 1.8, -1.5, 'TREASURE CHAMBER!', '#ffd54a', 1.2);
    }
    return;
  }

  if (isCampfireRoom) {
    for (const e of G.enemies3D) disposeEnemyMesh(e);
    G.enemies3D = [];
    buildCampfireProp();
    G.roomCleared = true;
    setPortalOpen(true);
    G.mode = 'PLAY';
    if (typeof spawnFloatingText === 'function') {
      spawnFloatingText(0, 1.8, -1.5, 'SANCTUARY CAMPFIRE', '#ffb74d', 1.15);
    }
    return;
  }

  if (!isBossRoom && typeof buildRoomTraps === 'function') buildRoomTraps();

  G.mode = 'PLAY';
  if (!G.isStartCardPick) startRoomWaves(roomNum, biome);
}

function proceedPortalToCardsOrNext() {
  // Po kiekvieno kambario (išskyrus prieš pat Campfire/Treasure) duodam pasirinkti kortelę
  const biome = getCurrentBiome();
  const nextR = G.run.room + 1;
  const skipCard = G.isEndless ? (nextR % 5 === 3) : (nextR === Math.floor(biome.rooms / 2));
  if (!skipCard && typeof rollOfferCards === 'function') {
    rollOfferCards();
    G.mode = 'CARDS';
    G.uiLockUntil = performance.now() + 450;
    G.uiTouchArmed = false;
  } else {
    enterRoom(nextR);
  }
}

function advanceAfterDevil() {
  G.devilOffer = null;
  proceedPortalToCardsOrNext();
}

function onEnterPortal() {
  if (!G.portalOpen || G.mode !== 'PLAY') return;
  persistSave();
  setPortalOpen(false);
  G.portalFlashAlpha = 0.72;
  G.stick.active = false;
  if (G.isCampfireRoom) {
    G.isCampfireRoom = false;
    enterRoom(G.run.room + 1);
    return;
  }
  if (G.isTreasureRoom) {
    G.isTreasureRoom = false;
    enterRoom(G.run.room + 1);
    return;
  }
  if (G.pendingDevilDeal && typeof rollDevilOffer === 'function') {
    G.pendingDevilDeal = false;
    rollDevilOffer();
    G.mode = 'DEVIL';
    G.uiLockUntil = performance.now() + 400;
    G.uiTouchArmed = false;
    return;
  }
  proceedPortalToCardsOrNext();
}

function advanceAfterCard() {
  if (G.isBossRush && typeof advanceBossRushAfterCard === 'function') {
    advanceBossRushAfterCard();
    return;
  }
  if (G.isStartCardPick) {
    G.isStartCardPick = false;
    G.mode = 'PLAY';
    startRoomWaves(G.run.room, getCurrentBiome());
    return;
  }
  if (G.isTreasureCardPick) {
    G.isTreasureCardPick = false;
    G.mode = 'PLAY';
    return;
  }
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

function init3D() {
  initSharedResources();

  const android = (typeof IS_ANDROID !== 'undefined' && IS_ANDROID);
  G.renderer = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: !(android && G.gfxUltra === false),
    alpha: false,
    powerPreference: 'high-performance',
  });
  G.renderer.setPixelRatio(G.DPR);
  G.renderer.setSize(G.W, G.H);
  G.renderer.shadowMap.enabled = (G.gfxUltra !== false);
  G.renderer.shadowMap.type = android ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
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
  G.dirLight.castShadow = (G.gfxUltra !== false);
  G.dirLight.shadow.mapSize.set(1024, 1024);
  G.dirLight.shadow.bias = -0.0005;
  G.dirLight.shadow.camera.left = -12; G.dirLight.shadow.camera.right = 12;
  G.dirLight.shadow.camera.top = 14; G.dirLight.shadow.camera.bottom = -14;
  G.scene.add(G.dirLight);

  const fill = new THREE.DirectionalLight(0x5c85ff, 0.68);
  fill.position.set(-7, 9, -8);
  G.scene.add(fill);
  G.rimLight = fill;

  // Grindys su 512px akmens plytelėmis ir 3D bump reljefu
  const floorTex = (typeof getBiomeFloorTextures === 'function') ? null : makeFloorTexture();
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
  if (typeof initFloorMosaic === 'function') initFloorMosaic();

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
  applyGraphicsQuality();
  if (typeof loadAllAssets === 'function') loadAllAssets();
}

function update(dt) {
  const t = performance.now() * 0.001;
  if (G.bossBannerT > 0) G.bossBannerT = Math.max(0, G.bossBannerT - dt);
  if (G.synergyBannerT > 0) G.synergyBannerT = Math.max(0, G.synergyBannerT - dt);
  if (G.hpFlashT > 0) G.hpFlashT = Math.max(0, G.hpFlashT - dt);
  if (G.mode === 'CARDS') G.cardsAnimT = (G.cardsAnimT || 0) + dt;
  if (G.mode === 'PAUSE') {
    if (typeof updateArenaAtmosphere === 'function') updateArenaAtmosphere(dt, t);
    return;
  }
  let effDt = dt;
  if (G.hitStopT > 0) {
    G.hitStopT = Math.max(0, G.hitStopT - dt);
    effDt = dt * 0.08;
  }
  if (G.mode !== 'MENU' && G.menuPreviewBoss) {
    clearMenuBossPreview();
  }
  if (G.mode === 'PLAY') {
    if (G.isBossRush && G.bossRush && !G.roomCleared) {
      G.bossRush.elapsedSec = (G.bossRush.elapsedSec || 0) + effDt;
    }
    if (G.run.comboT > 0) {
      G.run.comboT -= effDt;
      if (G.run.comboT <= 0) { G.run.comboT = 0; G.run.combo = 0; }
    }
    updatePlayer(effDt, t);
    updateEnemies(effDt, t);
    updateBullets(effDt);
    updateCoins(effDt);
    if (typeof updateHealthHearts === 'function') updateHealthHearts(effDt);
    updatePortal(effDt, t);
    if (typeof updateRoomTraps === 'function') updateRoomTraps(effDt);
    if (G.treasureBeam) {
      G.treasureBeam.life -= effDt;
      const u = clamp(G.treasureBeam.life / G.treasureBeam.maxLife, 0, 1);
      G.treasureBeam.mesh.material.opacity = u * 0.45;
      G.treasureBeam.mesh.scale.set(1 + (1 - u) * 0.6, 1, 1 + (1 - u) * 0.6);
      if (G.treasureBeam.life <= 0 && typeof clearTreasureBeam === 'function') clearTreasureBeam();
    }
    if (G.isTreasureRoom && G.treasureGroup) {
      if (G.treasureGroup.userData.ring) {
        G.treasureGroup.userData.ring.scale.setScalar(1 + Math.sin(t * 4.2) * 0.08);
      }
      if (Math.random() < effDt * 5) {
        spawnParticles(rnd(-0.4, 0.4), 0.7, -1.5 + rnd(-0.4, 0.4), 0xffd54a, 1, 1.4);
      }
      if (!G.treasureOpened && Math.hypot(G.playerPos.x, G.playerPos.z - (-1.5)) < 1.85) {
        G.treasureOpened = true;
        G.stick.active = false;
        spawnCoins(0, -1.5, 14);
        if (typeof spawnTreasureBeam === 'function') spawnTreasureBeam(0, -1.5);
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(0, -1.5, 4.0, 0xffd54a);
        if (typeof SFX !== 'undefined') SFX.victory();
        if (typeof rollOfferCards === 'function') {
          G.isTreasureCardPick = true;
          rollOfferCards('rare');
          G.mode = 'CARDS';
          G.uiLockUntil = performance.now() + 400;
          G.uiTouchArmed = false;
        }
      }
    }
    if (G.isCampfireRoom && G.campfireGroup) {
      if (G.campfireGroup.userData.flame) {
        const cf = 0.90 + Math.sin(t * 12) * 0.14 + Math.sin(t * 21) * 0.06;
        G.campfireGroup.userData.flame.scale.set(0.95 + cf * 0.08, cf, 0.95 + cf * 0.08);
      }
      if (G.campfireGroup.userData.innerFlame) {
        const ci = 0.92 + Math.sin(t * 15 + 1.1) * 0.16;
        G.campfireGroup.userData.innerFlame.scale.set(1, ci, 1);
      }
      if (Math.random() < effDt * 7) {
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
    updatePlayer(effDt, t);
    if (G.mode === 'MENU') {
      if (!G.menuPreviewBoss && typeof ASSETS !== 'undefined' && ASSETS.ready) {
        syncMenuBossPreview(getCurrentBiome());
      }
      if (G.menuPreviewBoss) {
        if (G.menuPreviewBoss.mixer) G.menuPreviewBoss.mixer.update(dt);
        if (G.menuPreviewBoss.aura) {
          G.menuPreviewBoss.aura.rotation.z = t * 1.1;
          G.menuPreviewBoss.aura.scale.setScalar(1 + Math.sin(t * 3.2) * 0.07);
        }
      }
    } else if (G.menuPreviewBoss) {
      clearMenuBossPreview();
    }
  }
  updateFX(effDt, t);
  if (typeof updateArenaAtmosphere === 'function') updateArenaAtmosphere(effDt, t);

  // Stabili kamera kovos metu, o meniu ekrane — švelnus kinematografinis svyravimas
  const sx = G.shake > 0 ? rnd(-G.shake, G.shake) * 0.45 : 0;
  const sz = G.shake > 0 ? rnd(-G.shake, G.shake) * 0.45 : 0;
  const cb = G.camBase || computeCameraBase();
  if (G.mode === 'MENU') {
    G.camera.position.set(Math.sin(t * 0.45) * 1.15, cb.y - 0.9 + Math.sin(t * 0.32) * 0.3, cb.z);
    G.camera.lookAt(0, 0.4, -0.6);
  } else {
    const px = G.mode === 'PLAY' ? clamp(G.playerPos.x * 0.08, -0.55, 0.55) : 0;
    const pz = G.mode === 'PLAY' ? clamp(G.playerPos.z * 0.04, -0.35, 0.35) : 0;
    G.camera.position.set(px + sx, cb.y, cb.z + pz + sz);
    G.camera.lookAt(px * 0.45, 0, cb.lookZ + pz * 0.4);
  }
}

let lastTime = performance.now();
function loop(now) {
  const rawDt = Math.max(0.0001, (now - lastTime) / 1000);
  const dt = Math.min(rawDt, 0.05);
  lastTime = now;
  G.fpsFrames = (G.fpsFrames || 0) + 1;
  G.fpsAccum = (G.fpsAccum || 0) + rawDt;
  if (G.fpsAccum >= 0.25) {
    G.fps = Math.round(G.fpsFrames / G.fpsAccum);
    G.frameMs = (G.fpsAccum / G.fpsFrames) * 1000;
    G.fpsFrames = 0;
    G.fpsAccum = 0;
  }
  try {
    update(dt);
    if (G.roomFadeAlpha > 0) G.roomFadeAlpha = Math.max(0, G.roomFadeAlpha - dt * 2.8);
    if (G.portalFlashAlpha > 0) G.portalFlashAlpha = Math.max(0, G.portalFlashAlpha - dt * 2.4);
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
