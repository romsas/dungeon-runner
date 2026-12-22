'use strict';
/* ============================================================
   js3d/player.js — Žaidėjo 3D rig'as, jungštikas ir Stop-to-Shoot valdymas
   ============================================================ */

function buildPlayer3D() {
  const player3D = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.7 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x3f51b5, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.7 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.4, metalness: 0.2 });
  const stringMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.3 });

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, 0.52, 0);
    player3D.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.35, 8), pantsMat);
    thigh.position.set(0, -0.17, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.35, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.35, 8), pantsMat);
    shin.position.set(0, -0.17, 0);
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.2), bootsMat);
    boot.position.set(0, -0.35, 0.04);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, thigh, knee, shin, boot };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  const torso = new THREE.Group();
  torso.position.set(0, 0.75, 0);
  player3D.add(torso);

  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.5, 12), tunicMat);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.035, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.6 })
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.2;
  torso.add(belt);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), tunicMat);
  shoulders.scale.set(1.3, 0.6, 1);
  shoulders.position.y = 0.2;
  shoulders.castShadow = true;
  torso.add(shoulders);

  const head = new THREE.Group();
  head.position.set(0, 0.5, 0);
  torso.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skinMat);
  headMesh.scale.set(1, 1.1, 0.95);
  headMesh.castShadow = true;
  head.add(headMesh);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 0.03;
  hair.castShadow = true;
  head.add(hair);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2196f3, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.1 });
  for (const sx of [-1, 1]) {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeWhiteMat);
    eyeWhite.position.set(sx * 0.07, 0, 0.15);
    head.add(eyeWhite);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), irisMat);
    iris.position.set(sx * 0.07, 0, 0.17);
    head.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), pupilMat);
    pupil.position.set(sx * 0.07, 0, 0.185);
    head.add(pupil);
  }

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.05, 0.18);
  head.add(nose);

  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.04, 0.015, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.5 })
  );
  mouth.rotation.x = Math.PI / 2;
  mouth.position.set(0, -0.13, 0.16);
  head.add(mouth);

  /* ---------- Dešinė ranka + lankas (peties pivot) ---------- */
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.26, 0.94, 0.02);
  player3D.add(rightArmGroup);

  const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 8), tunicMat);
  upperArmR.rotation.x = Math.PI / 2;
  upperArmR.position.set(0, 0, 0.15);
  upperArmR.castShadow = true;
  rightArmGroup.add(upperArmR);

  const forearmR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 8), skinMat);
  forearmR.rotation.x = Math.PI / 2;
  forearmR.position.set(0, -0.02, 0.42);
  forearmR.castShadow = true;
  rightArmGroup.add(forearmR);

  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
  handR.position.set(0, -0.02, 0.56);
  handR.castShadow = true;
  rightArmGroup.add(handR);

  const bowGroup = new THREE.Group();
  bowGroup.position.copy(handR.position);
  rightArmGroup.add(bowGroup);

  const bowCurve = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 32, Math.PI), bowMat);
  bowCurve.rotation.x = Math.PI / 2;
  bowCurve.castShadow = true;
  const bowPivot = new THREE.Group();
  bowPivot.rotation.z = Math.PI / 2;
  bowPivot.add(bowCurve);
  bowGroup.add(bowPivot);

  const tipTop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), bowMat);
  tipTop.position.set(0, 0.38, 0);
  bowGroup.add(tipTop);
  const tipBottom = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), bowMat);
  tipBottom.position.set(0, -0.38, 0);
  bowGroup.add(tipBottom);

  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.76, 6), stringMat);
  bowGroup.add(string);

  const arrowGroup = new THREE.Group();
  bowGroup.add(arrowGroup);

  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), SHARED.arrowShaftMat);
  arrowShaft.rotation.x = Math.PI / 2;
  arrowShaft.position.set(0, 0, 0.15);
  arrowGroup.add(arrowShaft);

  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), SHARED.arrowTipMat);
  arrowHead.rotation.x = Math.PI / 2;
  arrowHead.position.set(0, 0, 0.46);
  arrowGroup.add(arrowHead);

  for (const rot of [0, Math.PI / 2]) {
    const fletch = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.12), SHARED.fletchMat);
    fletch.rotation.z = rot;
    fletch.position.z = -0.1;
    arrowGroup.add(fletch);
  }

  /* ---------- Kairė ranka (peties + alkūnės pivot) ---------- */
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.26, 0.94, 0.02);
  player3D.add(leftArmGroup);

  const upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 8), tunicMat);
  upperArmL.rotation.x = Math.PI / 2.2;
  upperArmL.rotation.z = -Math.PI / 8;
  upperArmL.position.set(0.08, -0.03, 0.12);
  upperArmL.castShadow = true;
  leftArmGroup.add(upperArmL);

  const leftElbowGroup = new THREE.Group();
  leftElbowGroup.position.set(0.16, -0.06, 0.24);
  leftArmGroup.add(leftElbowGroup);

  const forearmL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 8), skinMat);
  forearmL.rotation.x = Math.PI / 2;
  forearmL.rotation.z = -Math.PI / 5;
  forearmL.position.set(0.15, 0.01, 0.15);
  forearmL.castShadow = true;
  leftElbowGroup.add(forearmL);

  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
  handL.position.set(0.30, 0.02, 0.30);
  handL.castShadow = true;
  leftElbowGroup.add(handL);

  const glowLight = new THREE.PointLight(0x40c4ff, 0.65, 3.6);
  glowLight.position.set(0, 0.5, 0);
  player3D.add(glowLight);

  // Minkštas kontaktinis šešėlis po Herojumi
  if (typeof attachContactShadow === 'function') {
    const sh = attachContactShadow(player3D, 0.96);
    if (sh) {
      sh.position.y = -0.205;
      sh.userData.keepOnHeroSwap = true;
    }
  }
  // Energijos skydo burbulas ir grindų žiedas (matomas tik kai Shield > 0)
  if (SHARED.shieldBubbleGeo && SHARED.shieldBubbleMat) {
    const sb = new THREE.Mesh(SHARED.shieldBubbleGeo, SHARED.shieldBubbleMat);
    sb.position.y = 0.68;
    sb.visible = false;
    sb.userData.keepOnHeroSwap = true;
    player3D.add(sb);
    player3D.userData.shieldBubble = sb;
  }
  if (SHARED.shieldRingGeo && SHARED.shieldRingMat) {
    const sr = new THREE.Mesh(SHARED.shieldRingGeo, SHARED.shieldRingMat);
    sr.rotation.x = -Math.PI / 2;
    sr.position.y = -0.19;
    sr.visible = false;
    sr.userData.keepOnHeroSwap = true;
    player3D.add(sr);
    player3D.userData.shieldRing = sr;
  }

  player3D.userData.anim = {
    walkPhase: 0,
    lastShoot: -10,
    baseY: 0.23,
    isMoving: false,
    legL: legL.hip, legR: legR.hip,
    kneeL: legL.knee, kneeR: legR.knee,
    torso, head,
    rightArmGroup, leftArmGroup, leftElbowGroup,
    bowGroup, bowPivot, string, arrowGroup,
    base: {
      leftElbowZ: leftElbowGroup.position.z,
      rightArmZ: rightArmGroup.position.z,
    },
  };

  player3D.position.set(0, 0.23, ROOM_H / 2 - 3);
  return player3D;
}

/* ---------- Virtualus jungštikas ---------- */
function stickCenter() { return { x: G.W / 2, y: G.H - 130 }; }

function initJoystick() {
  let activeTouchId = null;
  function updateStick() {
    const s = G.stick;
    const dx = s.knobX - s.baseX, dy = s.knobY - s.baseY;
    const d = Math.hypot(dx, dy);
    if (d > STICK_R) {
      s.knobX = s.baseX + (dx / d) * STICK_R;
      s.knobY = s.baseY + (dy / d) * STICK_R;
    }
    s.dx = (s.knobX - s.baseX) / STICK_R;
    s.dy = (s.knobY - s.baseY) / STICK_R;
    s.power = Math.min(1, Math.hypot(s.dx, s.dy));
  }
  function resetStick() {
    G.stick.active = false;
    G.stick.dx = 0; G.stick.dy = 0; G.stick.power = 0;
    activeTouchId = null;
  }
  function onDown(e) {
    if (G.mode !== 'PLAY') return;
    if (e.touches) {
      if (activeTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      if (t.clientY <= 90 + (G.safeTop || 0)) return;
      activeTouchId = t.identifier;
      G.stick.active = true;
      G.stick.baseX = clamp(t.clientX, STICK_R * 0.6, G.W - STICK_R * 0.6);
      G.stick.baseY = clamp(t.clientY, 130 + (G.safeTop || 0), G.H - STICK_R * 0.6);
      G.stick.knobX = G.stick.baseX;
      G.stick.knobY = G.stick.baseY;
      G.stick.dx = 0; G.stick.dy = 0; G.stick.power = 0;
    } else {
      if (e.clientY <= 90 + (G.safeTop || 0)) return;
      G.stick.active = true;
      G.stick.baseX = clamp(e.clientX, STICK_R * 0.6, G.W - STICK_R * 0.6);
      G.stick.baseY = clamp(e.clientY, 130 + (G.safeTop || 0), G.H - STICK_R * 0.6);
      G.stick.knobX = G.stick.baseX;
      G.stick.knobY = G.stick.baseY;
      G.stick.dx = 0; G.stick.dy = 0; G.stick.power = 0;
    }
  }
  function onMove(e) {
    if (!G.stick.active) return;
    if (e.touches) {
      let found = null;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === activeTouchId) { found = e.touches[i]; break; }
      }
      if (!found) return;
      G.stick.knobX = found.clientX;
      G.stick.knobY = found.clientY;
    } else {
      G.stick.knobX = e.clientX;
      G.stick.knobY = e.clientY;
    }
    updateStick();
    if (e.cancelable) e.preventDefault();
  }
  function onUp(e) {
    if (e.changedTouches) {
      let matched = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) { matched = true; break; }
      }
      if (!matched) return;
    }
    resetStick();
  }

  cv.addEventListener('touchstart', onDown, { passive: false });
  cv.addEventListener('touchmove', onMove, { passive: false });
  cv.addEventListener('touchend', onUp);
  cv.addEventListener('touchcancel', onUp);
  cv.addEventListener('mousedown', onDown);
  cv.addEventListener('mousemove', onMove);
  cv.addEventListener('mouseup', onUp);
}

/* ---------- Žaidėjo judesys, Stop-to-Shoot ir animacijos ---------- */
function updatePlayer(dt, t) {
  if (G.invulnT > 0) G.invulnT = Math.max(0, G.invulnT - dt);
  const anim = G.player3D.userData.anim;
  const isMoving = G.mode === 'PLAY' && G.stick.active && G.stick.power > 0.08;
  anim.isMoving = isMoving;

  if (!G.playerVel) G.playerVel = { x: 0, z: 0 };
  if (G.playerVisualAngle === undefined) G.playerVisualAngle = G.playerAngle;

  let tvx = 0, tvz = 0;
  if (isMoving) {
    const moveAng = Math.atan2(G.stick.dy, G.stick.dx);
    const baseSpd = (G.stats && G.stats.moveSpeed) ? G.stats.moveSpeed : 5.5;
    const normPow = clamp((G.stick.power - 0.08) / 0.92, 0, 1);
    const speed = baseSpd * (0.18 + normPow * 0.82);
    tvx = Math.cos(moveAng) * speed;
    tvz = Math.sin(moveAng) * speed;
    G.playerAngle = moveAng;
    G.stopShootDelay = 0.09;
  }

  // Sklandi eksponentinė akceleracija / stabdymas (jokio staigaus šuolio!)
  const damp = 1 - Math.exp(-(isMoving ? 18 : 22) * dt);
  G.playerVel.x += (tvx - G.playerVel.x) * damp;
  G.playerVel.z += (tvz - G.playerVel.z) * damp;
  if (!isMoving && Math.hypot(G.playerVel.x, G.playerVel.z) < 0.03) {
    G.playerVel.x = 0;
    G.playerVel.z = 0;
  }
  G.playerPos.x += G.playerVel.x * dt;
  G.playerPos.z += G.playerVel.z * dt;

  // Subtilios pėdų dulkės / sniegas / pelenai bėgant
  if (isMoving && Math.hypot(G.playerVel.x, G.playerVel.z) > 1.5 && typeof spawnParticles === 'function') {
    G._stepDustT = (G._stepDustT || 0) - dt;
    if (G._stepDustT <= 0) {
      G._stepDustT = 0.19;
      const b = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : null;
      const dustCol = (b && b.id === 'ice') ? 0xdcf5ff
        : (b && b.id === 'fire') ? 0x6b4a3e
        : (b && b.id === 'desert') ? 0xcab07e
        : (b && b.id === 'swamp') ? 0x5c704c : 0x909aa8;
      spawnParticles(G.playerPos.x + rnd(-0.18, 0.18), 0.12, G.playerPos.z + rnd(-0.18, 0.18), dustCol, 1, 0.9);
    }
  }

  // Šaudymo cooldown tiksi VISADA (net judant) — tai panaikina stutter-step rapid-fire exploitą!
  if (G.mode === 'PLAY' && G.shootT > 0) {
    G.shootT = Math.max(0, G.shootT - dt);
  }

  G.playerPos.x = clamp(G.playerPos.x, -ROOM_W / 2 + 0.6, ROOM_W / 2 - 0.6);
  G.playerPos.z = clamp(G.playerPos.z, -ROOM_H / 2 + 0.6, ROOM_H / 2 - 0.6);
  resolveCircleObstacles(G.playerPos, 0.4);

  // Surandam artimiausią priešą (taikinio žiedui + Stop-to-Shoot)
  let target = null, tDist = 1e9;
  let visibleTarget = null, vDist = 1e9;
  for (const e of G.enemies3D) {
    if (e.dead || (e.spawnT !== undefined && e.spawnT < 0.35)) continue;
    const d = Math.hypot(e.x - G.playerPos.x, e.z - G.playerPos.z);
    if (d < tDist) { tDist = d; target = e; }
    if (d < vDist && !segmentHitsWall(G.playerPos.x, G.playerPos.z, e.x, e.z, 0.12)) {
      vDist = d; visibleTarget = e;
    }
  }
  G.targetEnemy = visibleTarget || target;

  // STOP-TO-SHOOT: taikosi ir šaudo tik kai STOVI ir praėjo trumpa sustojimo pauzė + tikras cooldown
  if (!isMoving && G.mode === 'PLAY') {
    if (G.targetEnemy) {
      G.playerAngle = Math.atan2(G.targetEnemy.z - G.playerPos.z, G.targetEnemy.x - G.playerPos.x);
    }
    if (G.stopShootDelay > 0) G.stopShootDelay = Math.max(0, G.stopShootDelay - dt);
    if (G.shootT <= 0 && (G.stopShootDelay || 0) <= 0 && visibleTarget) {
      let cd = (G.stats && G.stats.shootCd) ? G.stats.shootCd : 0.48;
      // Adrenaline (+18% Attack Speed per stack when below 50% HP)
      if (G.stats && G.stats.adrenalineLv > 0 && G.run.hp / G.run.maxHp < 0.5) {
        cd *= Math.pow(0.82, G.stats.adrenalineLv);
      }
      G.shootT = cd;
      anim.lastShoot = t;
      const ang = Math.atan2(visibleTarget.z - G.playerPos.z, visibleTarget.x - G.playerPos.x);
      firePlayerArrow(G.playerPos.x, G.playerPos.z, ang);
    }
  }

  // Orbiting Orbs (Epic skill: 2 or 4 glowing orbs spinning around player damaging nearby enemies)
  const wantOrbs = (G.mode === 'PLAY' && G.stats && G.stats.orbsLv > 0) ? G.stats.orbsLv * 2 : 0;
  if (!G.playerOrbs) G.playerOrbs = [];
  while (G.playerOrbs.length < wantOrbs) {
    const om = new THREE.Mesh(SHARED.orbGeo, SHARED.orbMat);
    G.scene.add(om);
    G.playerOrbs.push({ mesh: om, cd: 0 });
  }
  while (G.playerOrbs.length > wantOrbs) {
    const old = G.playerOrbs.pop();
    G.scene.remove(old.mesh);
  }
  for (let i = 0; i < G.playerOrbs.length; i++) {
    const orb = G.playerOrbs[i];
    const oa = t * 3.6 + (i / G.playerOrbs.length) * Math.PI * 2;
    const ox = G.playerPos.x + Math.cos(oa) * 1.45;
    const oz = G.playerPos.z + Math.sin(oa) * 1.45;
    orb.mesh.position.set(ox, 0.78, oz);
    if (orb.cd > 0) orb.cd -= dt;
    else {
      for (const e of G.enemies3D) {
        if (e.dead || e.spawnT < 0.35) continue;
        if (Math.hypot(e.x - ox, e.z - oz) < e.def.r + 0.36) {
          orb.cd = 0.35;
          if (typeof applyEnemyDamage === 'function') {
            applyEnemyDamage(e, (G.stats.dmg || 10) * 0.65, false, 0xe040fb);
          }
          break;
        }
      }
    }
  }

  const angDiff = Math.atan2(Math.sin(G.playerAngle - G.playerVisualAngle), Math.cos(G.playerAngle - G.playerVisualAngle));
  G.playerVisualAngle += angDiff * (1 - Math.exp(-16 * dt));
  G.player3D.position.x = G.playerPos.x;
  G.player3D.position.z = G.playerPos.z;
  G.player3D.rotation.y = -G.playerVisualAngle + Math.PI / 2;

  // Energijos skydo (Shield) vizualinė aura aplink Herojų
  const hasShield = G.mode === 'PLAY' && G.stats && G.stats.shield > 0;
  if (G.player3D.userData.shieldBubble) {
    const sb = G.player3D.userData.shieldBubble;
    sb.visible = hasShield;
    if (hasShield) {
      const sp = 0.96 + Math.sin(t * 5.2) * 0.05;
      sb.scale.setScalar(sp);
    }
  }
  if (G.player3D.userData.shieldRing) {
    const sr = G.player3D.userData.shieldRing;
    sr.visible = hasShield;
    if (hasShield) sr.rotation.z = t * 2.2;
  }

  // Herojaus sinergijos žemės aura (matoma atrakinus bet kurią kortų sinergiją!)
  const hasSyn = G.mode === 'PLAY' && G.run && G.run.synergies && G.run.synergies.length > 0;
  if (hasSyn && !G.heroSynergyAura && SHARED.heroSynergyGeo) {
    const sMat = new THREE.MeshBasicMaterial({
      color: 0xffd54a, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false,
    });
    const sa = new THREE.Mesh(SHARED.heroSynergyGeo, sMat);
    sa.rotation.x = -Math.PI / 2;
    sa.position.y = -0.195;
    sa.userData.keepOnHeroSwap = true;
    G.player3D.add(sa);
    G.heroSynergyAura = sa;
  }
  if (G.heroSynergyAura) {
    G.heroSynergyAura.visible = hasSyn;
    if (hasSyn) {
      const lastSyn = G.run.synergies[G.run.synergies.length - 1];
      const sHex = lastSyn === 'inferno_blast' ? 0xff7043
        : lastSyn === 'superconduct' ? 0x40c4ff
        : lastSyn === 'soul_leech' ? 0x76ff03 : 0xffd54a;
      G.heroSynergyAura.material.color.setHex(sHex);
      G.heroSynergyAura.rotation.z = -t * 1.4;
      G.heroSynergyAura.scale.setScalar(1 + Math.sin(t * 3.8) * 0.06);
    }
  }

  // Jei užsikrovė KayKit CC0 .glb modelis su tikromis animacijomis — perjungiam pagal pasirinktą ginklą!
  const wantKey = (typeof getEquippedWeapon === 'function') ? getEquippedWeapon().charKey : 'player_archer';
  if (G.player3D.userData.kkHeroKey !== wantKey && typeof cloneAnimatedCharacter === 'function') {
    const kk = cloneAnimatedCharacter(wantKey) || cloneAnimatedCharacter('player_archer');
    if (kk) {
      if (G.player3D.userData.kkHero && G.player3D.userData.kkHero.root) {
        const oldRoot = G.player3D.userData.kkHero.root;
        G.player3D.remove(oldRoot);
        const oldMats = oldRoot.userData && oldRoot.userData._clonedMats;
        if (oldMats) for (const om of oldMats) if (om && typeof om.dispose === 'function') om.dispose();
      }
      for (const ch of G.player3D.children) {
        if (!ch.isLight && !ch.userData.keepOnHeroSwap) ch.visible = false;
      }
      kk.root.position.y = -anim.baseY;
      G.player3D.add(kk.root);
      G.player3D.userData.kkHero = kk;
      G.player3D.userData.kkHeroKey = wantKey;
      G.player3D.userData.kkLastShoot = -10;
    }
  }
  if (G.player3D.userData.kkHero) {
    G.player3D.position.y = anim.baseY;
    const kk = G.player3D.userData.kkHero;
    if (kk.mixer) kk.mixer.update(dt);
    if (anim.lastShoot !== G.player3D.userData.kkLastShoot) {
      G.player3D.userData.kkLastShoot = anim.lastShoot;
      playCharAnim(kk, 'shoot');
    } else if (isMoving) {
      playCharAnim(kk, 'run');
    } else if (t - anim.lastShoot > 0.28) {
      playCharAnim(kk, 'idle');
    }
    return;
  }

  // ---- 1) Einos / stovėjimo pozos tikslai (tik fallback proceduraliniam rig'ui) ----
  let legSwing = 0, kneeLT = 0.06, kneeRT = 0.06;
  let torsoYawT = 0, torsoRollT = 0, headYawT = 0, headRollT = 0;
  let rArmXT = 0, rArmYT = 0, rArmZT = 0;
  let lArmXT = 0, lArmYT = 0, lArmZT = 0;
  let elbowXT = 0.12, elbowPullT = 0;
  let bowRollT = 0, bobT = 0;

  if (isMoving) {
    anim.walkPhase += dt * 10;
    const p = anim.walkPhase;
    legSwing = Math.sin(p) * 0.65;
    kneeLT = 0.10 + Math.max(0, -legSwing) * 0.75;
    kneeRT = 0.10 + Math.max(0, legSwing) * 0.75;
    torsoYawT = Math.sin(p) * 0.13;
    torsoRollT = Math.sin(p * 2) * 0.05;
    headYawT = -Math.sin(p) * 0.07;
    headRollT = Math.sin(p * 2) * 0.035;
    rArmYT = Math.sin(p + Math.PI) * 0.22;
    rArmXT = Math.sin(p) * 0.16;
    rArmZT = Math.sin(p + Math.PI) * 0.12;
    bowRollT = Math.sin(p + Math.PI) * 0.14;
    lArmXT = Math.sin(p) * 0.22;
    lArmYT = Math.sin(p + Math.PI) * 0.16;
    lArmZT = Math.sin(p) * 0.12;
    elbowXT = 0.12 + Math.max(0, Math.sin(p + Math.PI)) * 0.2;
    bobT = Math.abs(Math.sin(p)) * 0.06;
  } else {
    const br = Math.sin(t * 2);
    const br2 = Math.sin(t * 2 + 0.6);
    rArmXT = br * 0.035; rArmYT = br2 * 0.03; rArmZT = br * 0.03;
    lArmXT = br2 * 0.035; lArmYT = -br * 0.03; lArmZT = -br2 * 0.03;
    elbowXT = 0.12 + br * 0.03;
    bowRollT = br * 0.03;
    torsoYawT = br2 * 0.02; torsoRollT = br * 0.02;
    headYawT = br * 0.02; headRollT = br2 * 0.02;
    bobT = br * 0.02;
  }

  // ---- 2) Šaudymo sluoksnis ----
  const shootAge = t - anim.lastShoot;
  let draw = 0;
  if (shootAge >= 0 && shootAge < 0.35) {
    const raw = shootAge < 0.15 ? shootAge / 0.15 : Math.max(0, 1 - (shootAge - 0.15) / 0.2);
    draw = raw * raw * (3 - 2 * raw);
  }
  lArmYT += draw * 0.50;
  lArmXT -= draw * 0.22;
  lArmZT -= draw * 0.18;
  elbowXT += draw * 0.55;
  elbowPullT = -draw * 0.12;
  rArmXT -= draw * 0.18;
  rArmZT += draw * 0.08;

  // ---- 3) Sklandus lerp ----
  const k = 1 - Math.exp(-dt * 16);
  const kk = 1 - Math.exp(-dt * 24);
  anim.legL.rotation.x += (legSwing - anim.legL.rotation.x) * k;
  anim.legR.rotation.x += (-legSwing - anim.legR.rotation.x) * k;
  anim.kneeL.rotation.x += (kneeLT - anim.kneeL.rotation.x) * k;
  anim.kneeR.rotation.x += (kneeRT - anim.kneeR.rotation.x) * k;
  anim.torso.rotation.y += (torsoYawT - anim.torso.rotation.y) * k;
  anim.torso.rotation.z += (torsoRollT - anim.torso.rotation.z) * k;
  anim.head.rotation.y += (headYawT - anim.head.rotation.y) * k;
  anim.head.rotation.z += (headRollT - anim.head.rotation.z) * k;
  anim.rightArmGroup.rotation.x += (rArmXT - anim.rightArmGroup.rotation.x) * kk;
  anim.rightArmGroup.rotation.y += (rArmYT - anim.rightArmGroup.rotation.y) * kk;
  anim.rightArmGroup.rotation.z += (rArmZT - anim.rightArmGroup.rotation.z) * kk;
  anim.leftArmGroup.rotation.x += (lArmXT - anim.leftArmGroup.rotation.x) * kk;
  anim.leftArmGroup.rotation.y += (lArmYT - anim.leftArmGroup.rotation.y) * kk;
  anim.leftArmGroup.rotation.z += (lArmZT - anim.leftArmGroup.rotation.z) * kk;
  anim.leftElbowGroup.rotation.x += (elbowXT - anim.leftElbowGroup.rotation.x) * kk;

  G.player3D.position.y = anim.baseY + bobT;

  anim.leftElbowGroup.position.z = anim.base.leftElbowZ + elbowPullT;
  anim.rightArmGroup.position.z = anim.base.rightArmZ + draw * 0.03;
  anim.bowGroup.rotation.z += (bowRollT - anim.bowGroup.rotation.z) * kk;
  anim.arrowGroup.position.z += (-draw * 0.16 - anim.arrowGroup.position.z) * kk;
  anim.string.position.z += (-draw * 0.12 - anim.string.position.z) * kk;
  anim.string.rotation.x += (draw * 0.28 - anim.string.rotation.x) * kk;
  anim.string.scale.y += ((1 - draw * 0.06) - anim.string.scale.y) * kk;
  const bSquash = 1 - draw * 0.06;
  anim.bowPivot.scale.x += (bSquash - anim.bowPivot.scale.x) * kk;
  anim.bowPivot.scale.y += (bSquash - anim.bowPivot.scale.y) * kk;
  anim.bowPivot.scale.z += ((1 + draw * 0.12) - anim.bowPivot.scale.z) * kk;
}
