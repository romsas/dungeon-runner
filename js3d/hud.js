'use strict';
/* ============================================================
   js3d/hud.js — 2D HUD, Start Meniu + Aukso Parduotuvė, Game Over, Victory ir UI paspaudimai
   ============================================================ */

function addUIButton(x, y, w, h, onClick) {
  G.uiButtons.push({ x, y, w, h, onClick });
}

function handleUITap(px, py) {
  for (let i = G.uiButtons.length - 1; i >= 0; i--) {
    const b = G.uiButtons[i];
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      b.onClick();
      return true;
    }
  }
  return false;
}

let _swipeStartX = null;

function shiftChapter(delta) {
  G.biomeIdx = (G.biomeIdx + delta + BIOMES.length) % BIOMES.length;
  applyBiomeTheme(BIOMES[G.biomeIdx]);
}

function initUIInput() {
  function onStart(e) {
    if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
    G.uiTouchArmed = (performance.now() >= G.uiLockUntil);
    if (G.mode === 'MENU') {
      const t = e.touches ? e.touches[0] : e;
      _swipeStartX = t.clientX;
    } else {
      _swipeStartX = null;
    }
  }
  function onTap(e) {
    if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
    if (performance.now() < G.uiLockUntil) return;
    if (e.type === 'touchend' && !G.uiTouchArmed) return;
    G.uiTouchArmed = false;
    const t = e.changedTouches ? e.changedTouches[0] : e;
    // Horizontalus swipe meniu ekrane perjungia Chapters!
    if (G.mode === 'MENU' && _swipeStartX !== null) {
      const dx = t.clientX - _swipeStartX;
      _swipeStartX = null;
      if (Math.abs(dx) > 45) {
        shiftChapter(dx < 0 ? 1 : -1);
        if (e.cancelable) e.preventDefault();
        return;
      }
    }
    if (handleUITap(t.clientX, t.clientY)) {
      if (e.cancelable) e.preventDefault();
    }
  }
  cv.addEventListener('touchstart', onStart, { passive: true });
  cv.addEventListener('mousedown', onStart);
  cv.addEventListener('touchend', onTap, { passive: false });
  cv.addEventListener('click', onTap);
}

const UI_FONT = "'Fredoka','Outfit',-apple-system,sans-serif";

function drawRoundBtn(x, y, w, h, fill, stroke, label, fontSize, textColor) {
  const r = Math.min(13, h * 0.42);
  // 1) Apatinis 3D tūrio šešėlis (Supercell stilius)
  hx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  hx.beginPath(); hx.roundRect(x, y + 3, w, h, r); hx.fill();

  // 2) Pagrindinis mygtuko kūnas
  hx.fillStyle = fill;
  hx.beginPath(); hx.roundRect(x, y, w, h, r); hx.fill();

  // 3) Viršutinis stiklo / blizgesio atspindys (top gloss)
  hx.save();
  hx.beginPath(); hx.roundRect(x + 2, y + 1.5, Math.max(2, w - 4), h * 0.44, Math.max(3, r - 2));
  hx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  hx.fill();
  hx.restore();

  if (stroke) {
    hx.strokeStyle = stroke; hx.lineWidth = 2;
    hx.beginPath(); hx.roundRect(x, y, w, h, r); hx.stroke();
  }
  const fs = fontSize || 15;
  hx.font = `700 ${fs}px ${UI_FONT}`;
  hx.textAlign = 'center';
  hx.fillStyle = 'rgba(0,0,0,0.55)';
  hx.fillText(label, x + w / 2, y + h / 2 + fs * 0.36 + 1.5);
  hx.fillStyle = textColor || '#fff';
  hx.fillText(label, x + w / 2, y + h / 2 + fs * 0.36);
}

function drawHUD() {
  hx.clearRect(0, 0, G.W, G.H);
  hx.textBaseline = 'alphabetic';
  G.uiButtons = [];

  if (G.mode === 'PLAY') {
    drawFX2D();
    drawPlayHUD();
    if (typeof drawBossHUD === 'function') drawBossHUD();
    drawBossIntroBanner();
    drawSynergyBanner();
  } else if (G.mode === 'PAUSE') {
    drawFX2D();
    drawPauseOverlay();
  } else if (G.mode === 'MENU') {
    drawMenuOverlay();
  } else if (G.mode === 'CARDS') {
    drawFX2D();
    if (typeof drawCardsOverlay === 'function') drawCardsOverlay();
  } else if (G.mode === 'DEVIL') {
    drawFX2D();
    if (typeof drawDevilOverlay === 'function') drawDevilOverlay();
  } else if (G.mode === 'CAMPFIRE') {
    drawFX2D();
    if (typeof drawCampfireOverlay === 'function') drawCampfireOverlay();
  } else if (G.mode === 'LEADERBOARD') {
    if (typeof drawLeaderboardOverlay === 'function') drawLeaderboardOverlay();
  } else if (G.mode === 'ACHIEVEMENTS') {
    drawAchievementsOverlay();
  } else if (G.mode === 'GAMEOVER') {
    drawEndOverlay(false);
  } else if (G.mode === 'VICTORY') {
    drawEndOverlay(true);
  }

  // Subtilus žaibo blyksnis Storm Citadel biome
  if (G.stormFlashT && G.stormFlashT > 0.01) {
    hx.fillStyle = `rgba(180, 235, 255, ${clamp(G.stormFlashT, 0, 0.28).toFixed(3)})`;
    hx.fillRect(0, 0, G.W, G.H);
  }

  // Sklandus žydras warp blyksnis ir perėjimas tarp kambarių įėjus į portalą
  if (G.portalFlashAlpha && G.portalFlashAlpha > 0.01) {
    hx.fillStyle = `rgba(80, 215, 255, ${clamp(G.portalFlashAlpha * 0.45, 0, 0.42).toFixed(3)})`;
    hx.fillRect(0, 0, G.W, G.H);
  }
  if (G.roomFadeAlpha && G.roomFadeAlpha > 0.01) {
    hx.fillStyle = `rgba(8, 12, 24, ${clamp(G.roomFadeAlpha, 0, 1).toFixed(3)})`;
    hx.fillRect(0, 0, G.W, G.H);
  }
}

function drawPlayHUD() {
  const biome = getCurrentBiome();
  const top = G.safeTop || 0;
  // Eilutė 1: [⏸]  [===== HP JUOSTA =====]  [🔊]
  const hsBtn = 30;
  drawRoundBtn(12, 10 + top, 32, hsBtn, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', '⏸', 14);
  addUIButton(12, 10 + top, 32, hsBtn, () => {
    G.stick.active = false;
    G.mode = 'PAUSE';
    G.uiLockUntil = performance.now() + 200;
    G.uiTouchArmed = false;
  });

  const bx = 54, bw = Math.max(120, G.W - 108), bh = 15, by = 18 + top;
  const frac = clamp(G.run.hp / G.run.maxHp, 0, 1);
  if (G.hpTrailPct === undefined || G.hpTrailPct < frac) G.hpTrailPct = frac;
  else G.hpTrailPct = Math.max(frac, G.hpTrailPct - 0.012);

  // Hades/Archero stiliaus rėmelis + vėluojanti žalos juostelė
  hx.fillStyle = 'rgba(8, 10, 20, 0.72)';
  hx.beginPath(); hx.roundRect(bx - 2.5, by - 2.5, bw + 5, bh + 5, 9); hx.fill();
  hx.strokeStyle = 'rgba(255, 224, 130, 0.35)';
  hx.lineWidth = 1.5;
  hx.beginPath(); hx.roundRect(bx - 2.5, by - 2.5, bw + 5, bh + 5, 9); hx.stroke();

  if (G.hpTrailPct > frac + 0.005) {
    hx.fillStyle = 'rgba(255, 235, 160, 0.85)';
    hx.beginPath(); hx.roundRect(bx, by, bw * G.hpTrailPct, bh, 6); hx.fill();
  }
  const hpGrad = hx.createLinearGradient(bx, by, bx, by + bh);
  if (frac > 0.3) {
    hpGrad.addColorStop(0, '#81c784'); hpGrad.addColorStop(1, '#388e3c');
  } else {
    hpGrad.addColorStop(0, '#ff6b6b'); hpGrad.addColorStop(1, '#c62828');
  }
  hx.fillStyle = hpGrad;
  hx.beginPath(); hx.roundRect(bx, by, bw * frac, bh, 6); hx.fill();
  // Subtilus viršutinis blizgesys
  if (frac > 0.03) {
    hx.fillStyle = 'rgba(255,255,255,0.22)';
    hx.beginPath(); hx.roundRect(bx + 2, by + 1.5, Math.max(4, bw * frac - 4), bh * 0.36, 4); hx.fill();
  }
  if (G.hpFlashT > 0) {
    hx.save();
    hx.globalAlpha = clamp(G.hpFlashT / 0.32, 0, 1) * 0.65;
    hx.fillStyle = G.hpFlashColor || '#69f0ae';
    hx.beginPath(); hx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 7); hx.fill();
    hx.restore();
  }
  if (G.stats.shield > 0) {
    hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
    hx.fillText(`🛡️${G.stats.shield}`, G.W / 2, by + bh - 2.5);
  }

  const mx = G.W - 44, my = 10 + top;
  drawRoundBtn(mx, my, 32, hsBtn, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', G.muted ? '🔇' : '🔊', 14);
  addUIButton(mx, my, 32, hsBtn, () => { G.muted = !G.muted; });

  // Eilutė 2: kairėje Chapter + kambarys, dešinėje taškai + auksas (niekas nepersidengia!)
  hx.textAlign = 'left'; hx.font = `700 12.5px ${UI_FONT}`;
  hx.fillStyle = 'rgba(0,0,0,0.6)';
  const waveTxt = (!G.isBossRush && G.waveTotal > 1) ? ` • W${G.wave}/${G.waveTotal}` : '';
  const chTxt = G.isBossRush
    ? `⚔ BOSS RUSH • Boss ${G.bossRush.index + 1}/${G.bossRush.total}`
    : (G.isEndless
      ? `♾️ ENDLESS • ${biome.icon} R${G.run.room}${waveTxt}`
      : `Ch.${G.biomeIdx + 1} ${biome.icon} ${biome.name} ${G.run.room}/${biome.rooms}${waveTxt}`);
  hx.fillText(chTxt, 15, 55.5 + top);
  hx.fillStyle = '#e0e8f0';
  hx.fillText(chTxt, 14, 54 + top);

  const scTxt = `★ ${G.run.score}  🪙 ${G.save.gold}`;
  hx.textAlign = 'right'; hx.font = `700 13.5px ${UI_FONT}`;
  hx.fillStyle = 'rgba(0,0,0,0.6)';
  hx.fillText(scTxt, G.W - 13, 55.5 + top);
  hx.fillStyle = '#ffd54a';
  hx.fillText(scTxt, G.W - 14, 54 + top);

  // Eilutė 3: kairėje aktyvių skill'ų ikonėlės (ribojam iki 9 + '+N', kad neužliptų ant FPS/DEV!)
  if (G.run.upgrades && G.run.upgrades.length && typeof CARDS !== 'undefined') {
    const maxIcons = 9;
    const allIcons = G.run.upgrades.map((id) => {
      const c = CARDS.find((x) => x.id === id);
      if (c) return c.icon;
      if (typeof DEVIL_DEALS !== 'undefined') {
        const d = DEVIL_DEALS.find((x) => x.id === id);
        if (d) return d.icon;
      }
      return '';
    }).filter(Boolean);
    const extra = Math.max(0, allIcons.length - maxIcons);
    const icons = allIcons.slice(0, maxIcons).join(' ') + (extra > 0 ? ` +${extra}` : '');
    hx.textAlign = 'left'; hx.font = '13px sans-serif'; hx.fillStyle = '#fff';
    hx.fillText(icons, 14, 76 + top);
  }

  // Dev nemirtingumo (GOD) + šuolio į Bosą mygtukai — rodomi tik DEV paskyrai / ?dev=1
  if (IS_DEV) {
    const devY = 64 + top, gw = 76, gh = 22;
    const gx = G.W - 172;
    drawRoundBtn(
      gx, devY, gw, gh,
      G.devGodMode ? 'rgba(0, 200, 83, 0.28)' : 'rgba(255,255,255,0.08)',
      G.devGodMode ? '#69f0ae' : 'rgba(255,255,255,0.2)',
      G.devGodMode ? 'DEV: GOD' : 'DEV: OFF',
      10
    );
    addUIButton(gx, devY, gw, gh, () => { G.devGodMode = !G.devGodMode; });

    // DEV: BOSS — leidžia pačiam išsirinkti tiek skill'ų kiek galima gauti tame Chapter, o tada šoka į Boso kambarį!
    const bxBoss = G.W - 90;
    drawRoundBtn(
      bxBoss, devY, 78, gh,
      'rgba(255, 82, 82, 0.28)', '#ff8a80', 'DEV: BOSS', 10
    );
    addUIButton(bxBoss, devY, 78, gh, () => {
      const b = getCurrentBiome();
      const maxCards = Math.max(1, b.rooms - 2);
      const owned = (G.run.upgrades && G.run.upgrades.length) ? G.run.upgrades.length : 0;
      const toPick = Math.max(0, maxCards - owned);
      G.stick.active = false;
      G.devBossWarpTarget = b.rooms;
      if (toPick > 0 && typeof rollOfferCards === 'function') {
        G.devBossPicksLeft = toPick;
        rollOfferCards();
        G.mode = 'CARDS';
        G.uiLockUntil = performance.now() + 300;
        G.uiTouchArmed = false;
      } else {
        G.devBossPicksLeft = 0;
        G.run.hp = G.run.maxHp;
        enterRoom(b.rooms);
      }
    });
  }

  // Kompaktiškas realaus laiko FPS indikatorius dešinėje
  const fpsVal = G.fps || 60;
  const fpsCol = fpsVal >= 50 ? '#69f0ae' : (fpsVal >= 30 ? '#ffd54a' : '#ff5252');
  const fpsY = (IS_DEV ? 90 : 62) + top;
  const fpsX = G.W - 70;
  hx.fillStyle = 'rgba(0,0,0,0.48)';
  hx.beginPath(); hx.roundRect(fpsX, fpsY, 58, 18, 6); hx.fill();
  hx.strokeStyle = fpsCol;
  hx.lineWidth = 1;
  hx.beginPath(); hx.roundRect(fpsX, fpsY, 58, 18, 6); hx.stroke();
  hx.textAlign = 'center';
  hx.fillStyle = fpsCol;
  hx.font = `700 10px ${UI_FONT}`;
  hx.fillText(`${fpsVal} FPS`, fpsX + 29, fpsY + 12.5);

  // Combo skaitiklis (be lėtų Canvas2D emoji!)
  if (G.run && G.run.combo >= 2) {
    const cyB = fpsY + 24;
    hx.fillStyle = 'rgba(255, 111, 0, 0.25)';
    hx.beginPath(); hx.roundRect(fpsX - 24, cyB, 82, 20, 6); hx.fill();
    hx.strokeStyle = '#ffd54a';
    hx.lineWidth = 1.2;
    hx.beginPath(); hx.roundRect(fpsX - 24, cyB, 82, 20, 6); hx.stroke();
    hx.textAlign = 'center';
    hx.fillStyle = '#ffe082';
    hx.font = `700 10.5px ${UI_FONT}`;
    hx.fillText(`x${G.run.combo} COMBO`, fpsX + 17, cyB + 13.5);
  }

  // Šiuolaikinis švytintis virtualus jungštikas (Joystick)
  const c = G.stick.active ? { x: G.stick.baseX, y: G.stick.baseY } : stickCenter();
  const baseGrad = hx.createRadialGradient(c.x, c.y, STICK_R * 0.25, c.x, c.y, STICK_R);
  baseGrad.addColorStop(0, 'rgba(15, 22, 42, 0.08)');
  baseGrad.addColorStop(1, 'rgba(64, 196, 255, 0.09)');
  hx.fillStyle = baseGrad;
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = G.stick.active ? 'rgba(128, 216, 255, 0.28)' : 'rgba(255,255,255,0.11)';
  hx.lineWidth = 2;
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.stroke();

  if (G.stick.active && G.stick.power > 0.08) {
    const sAng = Math.atan2(G.stick.dy, G.stick.dx);
    hx.strokeStyle = 'rgba(0, 229, 255, 0.78)';
    hx.lineWidth = 3.5;
    hx.beginPath();
    hx.arc(c.x, c.y, STICK_R, sAng - 0.48, sAng + 0.48);
    hx.stroke();
  }

  const kx = G.stick.active ? G.stick.knobX : c.x;
  const ky = G.stick.active ? G.stick.knobY : c.y;
  const kg = hx.createRadialGradient(kx - 7, ky - 7, 2, kx, ky, KNOB_R);
  kg.addColorStop(0, G.stick.active ? 'rgba(224, 247, 250, 0.85)' : 'rgba(255,255,255,0.52)');
  kg.addColorStop(0.65, G.stick.active ? 'rgba(64, 196, 255, 0.58)' : 'rgba(180,195,220,0.34)');
  kg.addColorStop(1, 'rgba(30, 50, 90, 0.38)');
  hx.fillStyle = kg;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = G.stick.active ? 'rgba(128, 216, 255, 0.75)' : 'rgba(255,255,255,0.26)';
  hx.lineWidth = 1.8;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.stroke();
}

function drawMenuOverlay() {
  // Permatoma kinematografinė vinjetė, kad fone gyvai švytėtų 3D fakelai, vėliavos ir dalelės!
  const bgGrad = hx.createLinearGradient(0, 0, 0, G.H);
  bgGrad.addColorStop(0, 'rgba(8, 11, 24, 0.84)');
  bgGrad.addColorStop(0.45, 'rgba(10, 14, 28, 0.62)');
  bgGrad.addColorStop(1, 'rgba(8, 11, 24, 0.88)');
  hx.fillStyle = bgGrad;
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2;
  const top = G.safeTop || 0;
  hx.textAlign = 'center';
  hx.font = `700 27px ${UI_FONT}`;
  hx.lineWidth = 5;
  hx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  hx.strokeText('🏹 DUNGEON RUNNER 3D', cx, 72 + top);
  const titleGrad = hx.createLinearGradient(cx, 48 + top, cx, 76 + top);
  titleGrad.addColorStop(0, '#fff3b0');
  titleGrad.addColorStop(0.55, '#ffd54a');
  titleGrad.addColorStop(1, '#ff9800');
  hx.fillStyle = titleGrad;
  hx.fillText('🏹 DUNGEON RUNNER 3D', cx, 72 + top);

  // Slaptas 5 paspaudimų ant pavadinimo jungiklis DEV režimui (veikia ir Home Screen appse!)
  addUIButton(cx - 150, 46 + top, 300, 38, () => {
    const now = performance.now();
    G._devTapT = G._devTapT || 0;
    G._devTaps = (now - G._devTapT < 1500) ? ((G._devTaps || 0) + 1) : 1;
    G._devTapT = now;
    if (G._devTaps >= 5) {
      G._devTaps = 0;
      IS_DEV = !IS_DEV;
      G.devGodMode = IS_DEV;
      try {
        if (IS_DEV) localStorage.setItem('dr3d_dev', '1');
        else localStorage.removeItem('dr3d_dev');
      } catch (e) {}
      if (typeof SFX !== 'undefined') SFX.card();
    }
  });

  hx.fillStyle = '#b0bec5'; hx.font = 'bold 13px sans-serif';
  hx.fillText(`🪙 Gold: ${G.save.gold}   •   Stop-to-Shoot`, cx, 96 + top);

  // Cloud Save (kairė) ir Leaderboard (dešinė) mygtukai viršuje
  const cLabel = (typeof CLOUD !== 'undefined' && CLOUD.nick) ? `☁️ ${CLOUD.nick}` : '☁️ Cloud Save';
  drawRoundBtn(12, 10 + top, 118, 28,
    (typeof CLOUD !== 'undefined' && CLOUD.nick) ? 'rgba(0, 176, 255, 0.25)' : 'rgba(255,255,255,0.1)',
    (typeof CLOUD !== 'undefined' && CLOUD.nick) ? '#40c4ff' : 'rgba(255,255,255,0.22)',
    cLabel, 11);
  addUIButton(12, 10 + top, 118, 28, () => { if (typeof promptCloudAccount === 'function') promptCloudAccount(); });

  const lbX = IS_DEV ? G.W - 170 : G.W - 82;
  drawRoundBtn(lbX, 10 + top, 70, 28, 'rgba(255, 213, 74, 0.16)', '#ffd54a', '🏆 Top', 11.5, '#ffd54a');
  addUIButton(lbX, 10 + top, 70, 28, () => { if (typeof openLeaderboard === 'function') openLeaderboard(); });

  const achX = lbX - 48;
  const achReady = (typeof countClaimableAchievements === 'function') ? countClaimableAchievements() : 0;
  drawRoundBtn(achX, 10 + top, 42, 28, achReady > 0 ? 'rgba(255, 193, 7, 0.28)' : 'rgba(255,255,255,0.1)', achReady > 0 ? '#ffd54a' : 'rgba(255,255,255,0.22)', '🎖️', 13);
  if (achReady > 0) {
    hx.fillStyle = '#ff5252';
    hx.beginPath(); hx.arc(achX + 38, 13 + top, 6.5, 0, Math.PI * 2); hx.fill();
    hx.fillStyle = '#fff'; hx.font = 'bold 8.5px sans-serif'; hx.textAlign = 'center';
    hx.fillText(String(achReady), achX + 38, 16 + top);
  }
  addUIButton(achX, 10 + top, 42, 28, () => {
    G.mode = 'ACHIEVEMENTS';
    G.uiLockUntil = performance.now() + 200;
    G.uiTouchArmed = false;
  });

  // DEV GOD jungiklis meniu viršuje dešinėje — rodomas tik su ?dev=1
  if (IS_DEV) {
    const gx = G.W - 94, gy = 10 + top, gw = 82, gh = 28;
    drawRoundBtn(
      gx, gy, gw, gh,
      G.devGodMode ? 'rgba(0, 200, 83, 0.28)' : 'rgba(255,255,255,0.08)',
      G.devGodMode ? '#69f0ae' : 'rgba(255,255,255,0.2)',
      G.devGodMode ? 'DEV: GOD' : 'DEV: OFF',
      10
    );
    addUIButton(gx, gy, gw, gh, () => { G.devGodMode = !G.devGodMode; });
  }

  // Swipe'inama 10 Chapters karuselė
  const cardW = Math.min(G.W - 32, 360);
  const b = BIOMES[G.biomeIdx] || BIOMES[0];
  const unlocked = G.devGodMode || (G.biomeIdx < G.save.unlocked);
  const bossDef = (typeof BOSS_DEFS !== 'undefined' && BOSS_DEFS[b.boss]) ? BOSS_DEFS[b.boss] : null;
  let y = 120 + top;

  hx.fillStyle = '#90a4ae'; hx.font = 'bold 12px sans-serif';
  hx.fillText(`SELECT CHAPTER (${G.biomeIdx + 1} / ${BIOMES.length})  •  ◄ SWIPE ►`, cx, y);
  y += 14;

  const chH = 158;
  const bx = cx - cardW / 2;
  hx.fillStyle = 'rgba(0,0,0,0.45)';
  hx.beginPath(); hx.roundRect(bx, y + 4, cardW, chH, 18); hx.fill();
  const cardGrad = hx.createLinearGradient(bx, y, bx, y + chH);
  if (unlocked) {
    cardGrad.addColorStop(0, 'rgba(42, 54, 98, 0.88)');
    cardGrad.addColorStop(1, 'rgba(20, 26, 52, 0.94)');
  } else {
    cardGrad.addColorStop(0, 'rgba(30, 34, 48, 0.75)');
    cardGrad.addColorStop(1, 'rgba(16, 18, 28, 0.85)');
  }
  hx.fillStyle = cardGrad;
  hx.beginPath(); hx.roundRect(bx, y, cardW, chH, 18); hx.fill();
  hx.strokeStyle = unlocked ? (b.accent || '#ffd54a') : 'rgba(255,255,255,0.14)';
  hx.lineWidth = 2.5;
  hx.beginPath(); hx.roundRect(bx, y, cardW, chH, 18); hx.stroke();

  // < ir > rodyklės
  const arrW = 40, arrH = 52, arrY = y + (chH - arrH) / 2;
  drawRoundBtn(bx + 8, arrY, arrW, arrH, 'rgba(0,0,0,0.4)', 'rgba(255,255,255,0.2)', '◀', 18);
  addUIButton(bx + 8, arrY, arrW, arrH, () => shiftChapter(-1));
  drawRoundBtn(bx + cardW - arrW - 8, arrY, arrW, arrH, 'rgba(0,0,0,0.4)', 'rgba(255,255,255,0.2)', '▶', 18);
  addUIButton(bx + cardW - arrW - 8, arrY, arrW, arrH, () => shiftChapter(1));

  // Chapter kortelės turinys
  hx.textAlign = 'center';
  hx.fillStyle = b.accent || '#ffd54a'; hx.font = `700 12.5px ${UI_FONT}`;
  hx.fillText(`CHAPTER ${G.biomeIdx + 1}`, cx, y + 26);

  hx.font = '36px sans-serif';
  hx.fillText(b.icon, cx, y + 66);

  hx.fillStyle = unlocked ? '#ffffff' : '#78909c';
  hx.font = `700 22px ${UI_FONT}`;
  hx.fillText(b.name, cx, y + 97);

  hx.fillStyle = '#c5d1db'; hx.font = `600 13px ${UI_FONT}`;
  hx.fillText(`${b.rooms} Rooms  •  ${bossDef ? bossDef.title : 'Boss'}`, cx, y + 120);

  const best = G.save.best[b.id] || 0;
  hx.fillStyle = unlocked ? '#ffd54a' : '#ef5350'; hx.font = `700 12.5px ${UI_FONT}`;
  hx.fillText(unlocked ? (best > 0 ? `★ Best: ${best}` : (G.devGodMode && G.biomeIdx >= G.save.unlocked ? '🔓 DEV UNLOCKED' : 'OPEN')) : '🔒 LOCKED', cx, y + 142);

  y += chH + 12;

  // 10 taškų indikatorius
  const dotGap = 16;
  const startDotX = cx - ((BIOMES.length - 1) * dotGap) / 2;
  for (let i = 0; i < BIOMES.length; i++) {
    const active = i === G.biomeIdx;
    const isUnl = G.devGodMode || i < G.save.unlocked;
    hx.fillStyle = active ? (b.accent || '#ffd54a') : (isUnl ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)');
    hx.beginPath(); hx.arc(startDotX + i * dotGap, y, active ? 5 : 3.5, 0, Math.PI * 2); hx.fill();
  }
  y += 18;

  // PLAY + ENDLESS + BOSS RUSH mygtukai
  const assetsReady = (typeof ASSETS === 'undefined') || ASSETS.ready;
  const playH = 48;
  if (!assetsReady) {
    const playW = Math.min(cardW, 250);
    drawRoundBtn(cx - playW / 2, y, playW, playH, '#283593', '#7986cb', `⏳ LOADING 3D (${ASSETS.done}/${ASSETS.total})`, 14);
  } else {
    const gapP = 8;
    const wMode = (cardW - gapP * 2) / 3;
    const sxP = cx - (wMode * 3 + gapP * 2) / 2;
    drawRoundBtn(
      sxP, y, wMode, playH,
      unlocked ? '#43a047' : '#37474f',
      unlocked ? '#a5d6a7' : '#546e7a',
      unlocked ? `▶ CH.${G.biomeIdx + 1}` : '🔒 LOCKED',
      13
    );
    if (unlocked) addUIButton(sxP, y, wMode, playH, () => startNewRun(G.biomeIdx, false));

    const bestEnd = (G.save.bestEndless && G.save.bestEndless.room) || 0;
    drawRoundBtn(
      sxP + wMode + gapP, y, wMode, playH,
      'rgba(103, 58, 183, 0.85)', '#b388ff',
      bestEnd > 0 ? `♾ R${bestEnd}` : '♾ ENDLESS',
      11.5
    );
    addUIButton(sxP + wMode + gapP, y, wMode, playH, () => startNewRun(G.biomeIdx, true));

    drawRoundBtn(
      sxP + (wMode + gapP) * 2, y, wMode, playH,
      'rgba(230, 81, 0, 0.82)', '#ffb74d',
      '⚔ BOSS RUSH',
      11
    );
    addUIButton(sxP + (wMode + gapP) * 2, y, wMode, playH, () => startBossRush());
  }
  y += playH + 22;

  // Aukso parduotuvė (Meta-progresas: STATS / TALENTS / WEAPONS)
  const tabGap = 6;
  const tabW = (cardW - tabGap * 2) / 3;
  const tabH = 26;
  const curTab = G.shopTab || 'stats';
  const tabs = [
    { key: 'stats',   label: '⚔️ STATS',   bg: 'rgba(255, 213, 74, 0.24)', col: '#ffd54a' },
    { key: 'talents', label: '✨ TALENTS', bg: 'rgba(179, 136, 255, 0.26)', col: '#e1bee7' },
    { key: 'weapons', label: '🏹 WEAPONS', bg: 'rgba(0, 229, 255, 0.22)', col: '#80deea' },
  ];
  for (let ti = 0; ti < tabs.length; ti++) {
    const tb = tabs[ti];
    const active = curTab === tb.key;
    const tx = cx - cardW / 2 + ti * (tabW + tabGap);
    drawRoundBtn(tx, y, tabW, tabH, active ? tb.bg : 'rgba(255,255,255,0.06)', active ? tb.col : 'rgba(255,255,255,0.16)', tb.label, 10.5, active ? tb.col : '#b0bec5');
    addUIButton(tx, y, tabW, tabH, () => { G.shopTab = tb.key; });
  }
  y += tabH + 8;

  const colW = (cardW - 10) / 2;
  const shopH = 56;
  if (curTab === 'weapons' && typeof WEAPONS !== 'undefined') {
    const ownedList = Array.isArray(G.save.weapons) ? G.save.weapons : ['crossbow'];
    const eqId = G.save.weapon || 'crossbow';
    for (let i = 0; i < WEAPONS.length; i++) {
      const w = WEAPONS[i];
      const owned = ownedList.indexOf(w.id) !== -1;
      const equipped = eqId === w.id;
      const canBuy = !owned && G.save.gold >= w.cost;
      const sx = cx - cardW / 2 + (i % 2) * (colW + 10);
      const sy = y + Math.floor(i / 2) * (shopH + 8);

      hx.fillStyle = equipped ? 'rgba(0, 229, 255, 0.18)' : (owned ? 'rgba(255,255,255,0.09)' : (canBuy ? 'rgba(255, 213, 74, 0.14)' : 'rgba(255,255,255,0.04)'));
      hx.beginPath(); hx.roundRect(sx, sy, colW, shopH, 10); hx.fill();
      hx.strokeStyle = equipped ? '#40c4ff' : (canBuy ? '#ffd54a' : 'rgba(255,255,255,0.14)'); hx.lineWidth = equipped ? 2 : 1.5;
      hx.beginPath(); hx.roundRect(sx, sy, colW, shopH, 10); hx.stroke();

      hx.textAlign = 'left'; hx.fillStyle = '#fff'; hx.font = 'bold 12px sans-serif';
      hx.fillText(`${w.icon} ${w.name}`, sx + 10, sy + 21);
      hx.fillStyle = '#90a4ae'; hx.font = '10px sans-serif';
      hx.fillText(w.desc, sx + 10, sy + 41);

      hx.textAlign = 'right'; hx.font = 'bold 10.5px sans-serif';
      hx.fillStyle = equipped ? '#40c4ff' : (owned ? '#a5d6a7' : (canBuy ? '#ffd54a' : '#78909c'));
      hx.fillText(equipped ? 'ON' : (owned ? 'EQUIP' : `${w.cost}🪙`), sx + colW - 8, sy + 21);

      if (owned || canBuy) {
        addUIButton(sx, sy, colW, shopH, () => buyOrEquipWeapon(w.id));
      }
    }
  } else {
    const shopList = (curTab === 'talents' && typeof META_TALENTS !== 'undefined') ? META_TALENTS : META_SHOP;
    for (let i = 0; i < shopList.length; i++) {
      const item = shopList[i];
      const lv = G.save.meta[item.key] || 0;
      const cost = getMetaCost(item);
      const canBuy = lv < item.maxLv && G.save.gold >= cost;
      const sx = cx - cardW / 2 + (i % 2) * (colW + 10);
      const sy = y + Math.floor(i / 2) * (shopH + 8);

      hx.fillStyle = canBuy ? 'rgba(255, 213, 74, 0.14)' : 'rgba(255,255,255,0.05)';
      hx.beginPath(); hx.roundRect(sx, sy, colW, shopH, 10); hx.fill();
      hx.strokeStyle = canBuy ? '#ffd54a' : 'rgba(255,255,255,0.12)'; hx.lineWidth = 1.5;
      hx.beginPath(); hx.roundRect(sx, sy, colW, shopH, 10); hx.stroke();

      hx.textAlign = 'left'; hx.fillStyle = '#fff'; hx.font = 'bold 12px sans-serif';
      hx.fillText(`${item.icon} ${item.name} Lv.${lv}`, sx + 10, sy + 22);
      hx.fillStyle = '#90a4ae'; hx.font = '11px sans-serif';
      hx.fillText(item.desc, sx + 10, sy + 42);

      hx.textAlign = 'right'; hx.font = 'bold 12px sans-serif';
      hx.fillStyle = lv >= item.maxLv ? '#66bb6a' : (canBuy ? '#ffd54a' : '#78909c');
      hx.fillText(lv >= item.maxLv ? 'MAX' : `${cost} 🪙`, sx + colW - 10, sy + 42);

      if (canBuy) {
        addUIButton(sx, sy, colW, shopH, () => buyMetaUpgrade(item.key));
      }
    }
  }

  // Grafikos kokybės mygtukas (✨ Ultra / ⚡ Smooth) + žaidimo versija po Permanent Upgrades
  const footY = Math.min(G.H - 42, y + 2 * (shopH + 8) + 6);
  const gfxW = 128, gfxH = 26;
  drawRoundBtn(
    cx - gfxW / 2, footY, gfxW, gfxH,
    G.gfxUltra !== false ? 'rgba(124, 77, 255, 0.28)' : 'rgba(255,255,255,0.08)',
    G.gfxUltra !== false ? '#b388ff' : 'rgba(255,255,255,0.22)',
    G.gfxUltra !== false ? '✨ GFX: ULTRA' : '⚡ GFX: SMOOTH',
    11
  );
  addUIButton(cx - gfxW / 2, footY, gfxW, gfxH, () => {
    G.gfxUltra = !G.gfxUltra;
    try { localStorage.setItem('dr3d_gfx', G.gfxUltra ? 'ultra' : 'smooth'); } catch (e) {}
    if (typeof rebuildArenaDecorations === 'function') rebuildArenaDecorations();
    if (typeof rebuildAmbientParticles === 'function') rebuildAmbientParticles();
  });

  const verY = Math.min(G.H - 12, footY + gfxH + 15);
  hx.textAlign = 'center';
  hx.fillStyle = 'rgba(176, 190, 197, 0.72)';
  hx.font = 'bold 11px sans-serif';
  hx.fillText(`Dungeon Runner 3D • ${typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : 'v1.29'}`, cx, verY);
}

function drawBossIntroBanner() {
  if (!G.bossBannerT || G.bossBannerT <= 0) return;
  const t = G.bossBannerT;
  const inU = clamp((2.4 - t) / 0.3, 0, 1);
  const outU = clamp(t / 0.45, 0, 1);
  const alpha = Math.min(inU, outU);
  const slide = (1 - inU) * -36;
  const bh = 72, by = G.H * 0.24 + slide;

  hx.save();
  hx.globalAlpha = alpha;
  const bg = hx.createLinearGradient(0, by, G.W, by);
  bg.addColorStop(0, 'rgba(10, 12, 24, 0)');
  bg.addColorStop(0.2, 'rgba(10, 12, 24, 0.88)');
  bg.addColorStop(0.8, 'rgba(10, 12, 24, 0.88)');
  bg.addColorStop(1, 'rgba(10, 12, 24, 0)');
  hx.fillStyle = bg;
  hx.fillRect(0, by, G.W, bh);

  hx.strokeStyle = 'rgba(255, 213, 74, 0.75)';
  hx.lineWidth = 2;
  hx.beginPath();
  hx.moveTo(G.W * 0.12, by); hx.lineTo(G.W * 0.88, by);
  hx.moveTo(G.W * 0.12, by + bh); hx.lineTo(G.W * 0.88, by + bh);
  hx.stroke();

  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a';
  hx.font = `700 22px ${UI_FONT}`;
  hx.fillText(G.bossBannerTitle || 'BOSS', G.W / 2, by + 34);
  hx.fillStyle = '#cfd8dc';
  hx.font = `700 11.5px ${UI_FONT}`;
  hx.fillText(G.bossBannerSub || 'DUNGEON GUARDIAN', G.W / 2, by + 55);
  hx.restore();
}

function drawSynergyBanner() {
  if (!G.synergyBannerT || G.synergyBannerT <= 0) return;
  const t = G.synergyBannerT;
  const inU = clamp((2.8 - t) / 0.3, 0, 1);
  const outU = clamp(t / 0.5, 0, 1);
  const alpha = Math.min(inU, outU);
  const slide = (1 - inU) * -32;
  const bh = 70, by = G.H * 0.22 + slide;

  hx.save();
  hx.globalAlpha = alpha;
  const bg = hx.createLinearGradient(0, by, G.W, by);
  bg.addColorStop(0, 'rgba(30, 10, 56, 0)');
  bg.addColorStop(0.2, 'rgba(46, 18, 82, 0.92)');
  bg.addColorStop(0.8, 'rgba(46, 18, 82, 0.92)');
  bg.addColorStop(1, 'rgba(30, 10, 56, 0)');
  hx.fillStyle = bg;
  hx.fillRect(0, by, G.W, bh);

  hx.strokeStyle = 'rgba(255, 213, 74, 0.9)';
  hx.lineWidth = 2;
  hx.beginPath();
  hx.moveTo(G.W * 0.1, by); hx.lineTo(G.W * 0.9, by);
  hx.moveTo(G.W * 0.1, by + bh); hx.lineTo(G.W * 0.9, by + bh);
  hx.stroke();

  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a';
  hx.font = `700 20px ${UI_FONT}`;
  hx.fillText(G.synergyBannerTitle || 'SYNERGY UNLOCKED', G.W / 2, by + 32);
  hx.fillStyle = '#e1bee7';
  hx.font = `700 11.5px ${UI_FONT}`;
  hx.fillText(G.synergyBannerSub || '', G.W / 2, by + 53);
  hx.restore();
}

function drawPauseOverlay() {
  hx.fillStyle = 'rgba(8, 11, 24, 0.84)';
  hx.fillRect(0, 0, G.W, G.H);

  const top = G.safeTop || 0;
  const cx = G.W / 2;
  const biome = getCurrentBiome();
  const pw = Math.min(G.W - 28, 350);
  const px = cx - pw / 2;
  let y = Math.max(66 + top, G.H * 0.13);

  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a';
  hx.font = `700 29px ${UI_FONT}`;
  hx.fillText('⏸ PAUSED', cx, y);
  y += 24;

  hx.fillStyle = '#b0bec5';
  hx.font = `600 13px ${UI_FONT}`;
  hx.fillText(
    G.isEndless ? `♾️ ENDLESS  •  ${biome.icon} ${biome.name}  •  Room ${G.run.room}` : `Ch.${G.biomeIdx + 1} ${biome.icon} ${biome.name}  •  Room ${G.run.room}/${biome.rooms}`,
    cx, y
  );
  y += 18;

  if (G.run.flawlessCount > 0) {
    hx.fillStyle = '#ffe082';
    hx.font = `700 11.5px ${UI_FONT}`;
    hx.fillText(`✨ Flawless Rooms: ${G.run.flawlessCount}`, cx, y);
    y += 16;
  }

  // Group collected upgrades (CARDS + DEVIL_DEALS)
  const counts = {};
  const order = [];
  const rawUpg = (G.run && G.run.upgrades) ? G.run.upgrades : [];
  for (const id of rawUpg) {
    if (!counts[id]) { counts[id] = 0; order.push(id); }
    counts[id]++;
  }
  const activeSyns = (G.run && G.run.synergies) ? G.run.synergies : [];
  const allDefs = (typeof CARDS !== 'undefined' ? CARDS : []).concat(typeof DEVIL_DEALS !== 'undefined' ? DEVIL_DEALS : []);
  const findCardDef = (id) => {
    if (id === 'heal20' && typeof BONUS_HEAL_CARD !== 'undefined') return BONUS_HEAL_CARD;
    return allDefs.find((c) => c.id === id) || null;
  };

  // Layout card chips first to compute dynamic panel height
  const maxChips = 12;
  const shownIds = order.slice(0, maxChips);
  const extraCount = Math.max(0, order.length - maxChips);
  const chipCols = 2;
  const chipGap = 6;
  const chipW = (pw - 24 - chipGap) / chipCols;
  const chipH = 24;
  const chipRows = Math.ceil((shownIds.length + (extraCount > 0 ? 1 : 0)) / chipCols);

  let panelH = 60; // header + live stats row
  if (activeSyns.length > 0) panelH += 28 * Math.ceil(activeSyns.length / 2) + 6;
  panelH += Math.max(24, chipRows * (chipH + 5)) + 16;

  hx.fillStyle = 'rgba(18, 24, 44, 0.90)';
  hx.beginPath(); hx.roundRect(px, y, pw, panelH, 14); hx.fill();
  hx.strokeStyle = 'rgba(255, 213, 74, 0.28)';
  hx.lineWidth = 1.5;
  hx.beginPath(); hx.roundRect(px, y, pw, panelH, 14); hx.stroke();

  let py = y + 20;
  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a';
  hx.font = `700 12px ${UI_FONT}`;
  hx.fillText('MY BUILD', cx, py);
  py += 22;

  const aps = (1 / Math.max(0.08, (G.stats && G.stats.shootCd) || 0.48)).toFixed(1);
  const critPct = Math.round(((G.stats && G.stats.critChance) || 0) * 100);
  const dmgVal = Math.round((G.stats && G.stats.dmg) || 0);
  hx.fillStyle = '#eceff1';
  hx.font = `600 12px ${UI_FONT}`;
  hx.fillText(`⚔️ ${dmgVal}   ⚡ ${aps}/s   💥 ${critPct}%   ❤️ ${Math.round(G.run.hp)}/${G.run.maxHp}`, cx, py);
  py += 16;

  if (activeSyns.length > 0 && typeof SYNERGIES !== 'undefined') {
    const sw = (pw - 24 - 6) / 2;
    for (let i = 0; i < activeSyns.length; i++) {
      const sDef = SYNERGIES.find((s) => s.id === activeSyns[i]);
      if (!sDef) continue;
      const sx = px + 12 + (i % 2) * (sw + 6);
      const sy = py + Math.floor(i / 2) * 28;
      hx.fillStyle = 'rgba(124, 77, 255, 0.28)';
      hx.beginPath(); hx.roundRect(sx, sy, sw, 22, 7); hx.fill();
      hx.strokeStyle = '#ffd54a'; hx.lineWidth = 1;
      hx.beginPath(); hx.roundRect(sx, sy, sw, 22, 7); hx.stroke();
      hx.textAlign = 'center';
      hx.fillStyle = '#ffe082';
      hx.font = `700 10.5px ${UI_FONT}`;
      hx.fillText(`${sDef.icon} ${sDef.name}`, sx + sw / 2, sy + 15);
    }
    py += 28 * Math.ceil(activeSyns.length / 2) + 4;
  }

  if (shownIds.length === 0) {
    hx.textAlign = 'center';
    hx.fillStyle = '#78909c';
    hx.font = `600 12px ${UI_FONT}`;
    hx.fillText('No upgrades yet', cx, py + 12);
  } else {
    for (let i = 0; i < shownIds.length; i++) {
      const id = shownIds[i];
      const def = findCardDef(id);
      const label = def ? `${def.icon} ${def.name}` : id;
      const cntTxt = counts[id] > 1 ? ` ×${counts[id]}` : '';
      const chx = px + 12 + (i % chipCols) * (chipW + chipGap);
      const chy = py + Math.floor(i / chipCols) * (chipH + 5);
      hx.fillStyle = id.indexOf('devil_') === 0 ? 'rgba(198, 40, 40, 0.28)' : 'rgba(255,255,255,0.08)';
      hx.beginPath(); hx.roundRect(chx, chy, chipW, chipH, 6); hx.fill();
      hx.textAlign = 'left';
      hx.fillStyle = id.indexOf('devil_') === 0 ? '#ffab91' : '#cfd8dc';
      hx.font = `600 10.5px ${UI_FONT}`;
      let txt = label + cntTxt;
      if (txt.length > 20) txt = txt.slice(0, 19) + '…';
      hx.fillText(txt, chx + 7, chy + 16);
    }
    if (extraCount > 0) {
      const idx = shownIds.length;
      const chx = px + 12 + (idx % chipCols) * (chipW + chipGap);
      const chy = py + Math.floor(idx / chipCols) * (chipH + 5);
      hx.fillStyle = 'rgba(255,255,255,0.05)';
      hx.beginPath(); hx.roundRect(chx, chy, chipW, chipH, 6); hx.fill();
      hx.textAlign = 'center';
      hx.fillStyle = '#90a4ae';
      hx.font = `700 10.5px ${UI_FONT}`;
      hx.fillText(`+${extraCount} more`, chx + chipW / 2, chy + 16);
    }
  }

  y += panelH + 18;
  const bw = 240, bh = 46;
  drawRoundBtn(cx - bw / 2, y, bw, bh, '#43a047', '#a5d6a7', '▶  RESUME', 16.5);
  addUIButton(cx - bw / 2, y, bw, bh, () => { G.mode = 'PLAY'; });
  y += bh + 10;

  const halfW = 116;
  const sfxLabel = G.muted ? '🔇 SFX: OFF' : '🔊 SFX: ON';
  drawRoundBtn(cx - bw / 2, y, halfW, 42, 'rgba(255,255,255,0.1)', G.muted ? 'rgba(255,255,255,0.2)' : '#69f0ae', sfxLabel, 12.5);
  addUIButton(cx - bw / 2, y, halfW, 42, () => { G.muted = !G.muted; });

  const musLabel = G.musicMuted ? '🎵 MUS: OFF' : '🎵 MUS: ON';
  drawRoundBtn(cx + bw / 2 - halfW, y, halfW, 42, 'rgba(255,255,255,0.1)', G.musicMuted ? 'rgba(255,255,255,0.2)' : '#40c4ff', musLabel, 12.5);
  addUIButton(cx + bw / 2 - halfW, y, halfW, 42, () => {
    G.musicMuted = !G.musicMuted;
    try { localStorage.setItem('dr3d_music_muted', G.musicMuted ? '1' : '0'); } catch (e) {}
  });
  y += 52;

  drawRoundBtn(cx - bw / 2, y, bw, 42, 'rgba(211, 47, 47, 0.25)', '#ef5350', '🏠  QUIT TO MENU', 14.5);
  addUIButton(cx - bw / 2, y, bw, 42, () => {
    if (typeof quitRunToMenu === 'function') quitRunToMenu();
    else G.mode = 'MENU';
  });
}

function drawAchievementsOverlay() {
  hx.fillStyle = 'rgba(8, 11, 24, 0.94)';
  hx.fillRect(0, 0, G.W, G.H);

  const top = G.safeTop || 0;
  const cx = G.W / 2;
  const listW = Math.min(G.W - 24, 380);
  const lx = cx - listW / 2;

  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a';
  hx.font = `700 22px ${UI_FONT}`;
  const isStatsTab = G.achTab === 'stats';
  hx.fillText(isStatsTab ? '📊 LIFETIME STATS' : '🎖️ ACHIEVEMENTS', cx, 40 + top);

  // Skirtukai: ACHIEVEMENTS | STATS
  const tGap = 8, tw = (listW - tGap) / 2, ty = 54 + top;
  drawRoundBtn(lx, ty, tw, 26, !isStatsTab ? 'rgba(255, 213, 74, 0.24)' : 'rgba(255,255,255,0.06)', !isStatsTab ? '#ffd54a' : 'rgba(255,255,255,0.16)', '🎖️ ACHIEVEMENTS', 11, !isStatsTab ? '#ffd54a' : '#b0bec5');
  addUIButton(lx, ty, tw, 26, () => { G.achTab = 'achievements'; });
  drawRoundBtn(lx + tw + tGap, ty, tw, 26, isStatsTab ? 'rgba(0, 229, 255, 0.22)' : 'rgba(255,255,255,0.06)', isStatsTab ? '#40c4ff' : 'rgba(255,255,255,0.16)', '📊 STATS', 11, isStatsTab ? '#80deea' : '#b0bec5');
  addUIButton(lx + tw + tGap, ty, tw, 26, () => { G.achTab = 'stats'; });

  if (isStatsTab) {
    const st = (G.save && G.save.stats) || {};
    const be = (G.save && G.save.bestEndless) || { room: 0, score: 0 };
    const rows = [
      ['💀 Total Kills', String(st.kills || 0)],
      ['👑 Bosses Defeated', String(st.bossKills || 0)],
      ['✨ Flawless Rooms', String(st.flawless || 0)],
      ['🧪 Synergies Unlocked', String(st.synergies || 0)],
      ['💥 Highest Crit Hit', String(st.maxCrit || 0)],
      ['♾️ Best Endless Room', be.room ? `Room ${be.room}` : '-'],
      ['🏹 Weapons Owned', `${(G.save.weapons && G.save.weapons.length) || 1} / ${typeof WEAPONS !== 'undefined' ? WEAPONS.length : 4}`],
      ['🪙 Current Gold', String(G.save.gold || 0)],
    ];
    let sy = 96 + top;
    for (const [label, val] of rows) {
      hx.fillStyle = 'rgba(255,255,255,0.06)';
      hx.beginPath(); hx.roundRect(lx, sy, listW, 44, 10); hx.fill();
      hx.strokeStyle = 'rgba(255,255,255,0.12)'; hx.lineWidth = 1;
      hx.beginPath(); hx.roundRect(lx, sy, listW, 44, 10); hx.stroke();
      hx.textAlign = 'left'; hx.fillStyle = '#cfd8dc'; hx.font = `600 13.5px ${UI_FONT}`;
      hx.fillText(label, lx + 14, sy + 27);
      hx.textAlign = 'right'; hx.fillStyle = '#ffd54a'; hx.font = `700 15px ${UI_FONT}`;
      hx.fillText(val, lx + listW - 14, sy + 27);
      sy += 52;
    }
    const bw = 200, bh = 42;
    drawRoundBtn(cx - bw / 2, Math.min(G.H - 54, sy + 12), bw, bh, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.28)', '←  BACK', 15);
    addUIButton(cx - bw / 2, Math.min(G.H - 54, sy + 12), bw, bh, () => { G.mode = 'MENU'; });
    return;
  }

  const list = (typeof ACHIEVEMENTS !== 'undefined') ? ACHIEVEMENTS : [];
  const claimed = Array.isArray(G.save.claimedAch) ? G.save.claimedAch : [];
  const availH = G.H - (154 + top);
  const gap = 7;
  const rowH = Math.min(54, Math.max(42, Math.floor((availH - gap * Math.max(0, list.length - 1)) / Math.max(1, list.length))));
  let y = 92 + top;

  for (const a of list) {
    const val = Math.min(a.target, a.val());
    const done = val >= a.target;
    const isClaimed = claimed.indexOf(a.id) !== -1;
    const pct = clamp(val / Math.max(1, a.target), 0, 1);

    hx.fillStyle = isClaimed ? 'rgba(67, 160, 71, 0.14)' : (done ? 'rgba(255, 193, 7, 0.16)' : 'rgba(255,255,255,0.05)');
    hx.beginPath(); hx.roundRect(lx, y, listW, rowH, 10); hx.fill();
    hx.strokeStyle = isClaimed ? 'rgba(129, 199, 132, 0.4)' : (done ? '#ffd54a' : 'rgba(255,255,255,0.12)');
    hx.lineWidth = 1.5;
    hx.beginPath(); hx.roundRect(lx, y, listW, rowH, 10); hx.stroke();

    hx.textAlign = 'left';
    hx.fillStyle = '#fff';
    hx.font = `700 12px ${UI_FONT}`;
    hx.fillText(`${a.icon} ${a.name}`, lx + 10, y + 17);
    hx.fillStyle = '#90a4ae';
    hx.font = '10px sans-serif';
    hx.fillText(`${a.desc} (${val}/${a.target})`, lx + 10, y + 31);

    const barW = listW - 110;
    const barY = y + rowH - 8;
    hx.fillStyle = 'rgba(0,0,0,0.4)';
    hx.beginPath(); hx.roundRect(lx + 10, barY, barW, 4, 2); hx.fill();
    hx.fillStyle = isClaimed ? '#66bb6a' : (done ? '#ffd54a' : '#40c4ff');
    hx.beginPath(); hx.roundRect(lx + 10, barY, barW * pct, 4, 2); hx.fill();

    const rx = lx + listW - 88, ry = y + (rowH - 26) / 2;
    if (isClaimed) {
      hx.textAlign = 'center'; hx.fillStyle = '#66bb6a'; hx.font = `700 12px ${UI_FONT}`;
      hx.fillText('✓ DONE', rx + 40, ry + 17);
    } else if (done) {
      drawRoundBtn(rx, ry, 80, 26, '#f9a825', '#fff59d', `+${a.reward} 🪙`, 11.5, '#1a1a1a');
      addUIButton(rx, ry, 80, 26, () => claimAchievement(a.id));
    } else {
      hx.textAlign = 'center'; hx.fillStyle = '#78909c'; hx.font = `700 11px ${UI_FONT}`;
      hx.fillText(`+${a.reward} 🪙`, rx + 40, ry + 17);
    }
    y += rowH + gap;
  }

  const bw = 200, bh = 42;
  drawRoundBtn(cx - bw / 2, Math.min(G.H - 54, y + 8), bw, bh, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.28)', '←  BACK', 15);
  addUIButton(cx - bw / 2, Math.min(G.H - 54, y + 8), bw, bh, () => { G.mode = 'MENU'; });
}

function drawEndOverlay(victory) {
  hx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2, cy = G.H / 2 - 40;
  const biome = getCurrentBiome();
  hx.textAlign = 'center';
  hx.fillStyle = victory ? '#ffd54a' : '#ef5350';
  hx.font = 'bold 34px sans-serif';
  hx.fillText(G.isBossRush ? (victory ? '⚔️ BOSS RUSH CLEARED!' : '💀 BOSS RUSH OVER') : (G.isEndless ? '♾️ ENDLESS OVER' : (victory ? '🏆 CHAPTER CLEARED!' : '💀 GAME OVER')), cx, cy - 50);

  hx.fillStyle = '#eceff1'; hx.font = 'bold 16px sans-serif';
  hx.fillText(
    G.isBossRush ? `Bosses Defeated: ${(G.bossRush && G.bossRush.defeated) || 0}/${(G.bossRush && G.bossRush.total) || 5}` : (G.isEndless ? `Reached Room ${G.run.room}  •  ${biome.icon} ${biome.name}` : `Ch.${G.biomeIdx + 1} ${biome.icon} ${biome.name}  •  Room ${G.run.room}/${biome.rooms}`),
    cx, cy - 10
  );
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 18px sans-serif';
  hx.fillText(`★ Score: ${G.run.score}   •   🪙 +${G.run.goldEarned}`, cx, cy + 24);
  hx.fillStyle = '#90a4ae'; hx.font = '14px sans-serif';
  const bestStr = G.isBossRush
    ? `Best Bosses: ${(G.save.bestBossRush && G.save.bestBossRush.bosses) || 0}`
    : (G.isEndless
      ? `Best Room: ${(G.save.bestEndless && G.save.bestEndless.room) || G.run.room}`
      : `Best: ★ ${G.save.best[biome.id] || G.run.score}`);
  hx.fillText(`Kills: ${G.run.kills}   •   ${bestStr}`, cx, cy + 52);

  const bw = 220, bh = 48;
  if (!G.isEndless && !G.isBossRush && victory && G.biomeIdx + 1 < BIOMES.length) {
    drawRoundBtn(cx - bw / 2, cy + 80, bw, bh, '#43a047', '#a5d6a7', '➡  NEXT CHAPTER', 17);
    addUIButton(cx - bw / 2, cy + 80, bw, bh, () => startNewRun(G.biomeIdx + 1, false));
  } else {
    drawRoundBtn(cx - bw / 2, cy + 80, bw, bh, '#3949ab', '#9fa8da', '🔄  PLAY AGAIN', 17);
    addUIButton(cx - bw / 2, cy + 80, bw, bh, () => {
      if (G.isBossRush && typeof startBossRush === 'function') startBossRush();
      else startNewRun(G.biomeIdx, G.isEndless);
    });
  }

  drawRoundBtn(cx - bw / 2, cy + 140, bw, 44, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.25)', '🏠  MAIN MENU', 15);
  addUIButton(cx - bw / 2, cy + 140, bw, 44, () => {
    if (typeof quitRunToMenu === 'function') quitRunToMenu();
    else G.mode = 'MENU';
  });
}

function showError(msg) {
  G.lastError = msg;
  hx.save();
  hx.fillStyle = 'rgba(180,30,30,0.92)';
  hx.fillRect(0, G.H - 120, G.W, 120);
  hx.fillStyle = '#fff'; hx.font = 'bold 13px monospace'; hx.textAlign = 'left';
  String(msg).split('\n').slice(0, 4).forEach((l, i) => {
    hx.fillText(l.slice(0, 60), 10, G.H - 96 + i * 20);
  });
  hx.restore();
}

window.addEventListener('error', (e) => { showError(e.message + ' @' + e.lineno); });
