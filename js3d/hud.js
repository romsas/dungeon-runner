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

function drawRoundBtn(x, y, w, h, fill, stroke, label, fontSize, textColor) {
  hx.fillStyle = fill;
  hx.beginPath(); hx.roundRect(x, y, w, h, 12); hx.fill();
  if (stroke) {
    hx.strokeStyle = stroke; hx.lineWidth = 2;
    hx.beginPath(); hx.roundRect(x, y, w, h, 12); hx.stroke();
  }
  hx.fillStyle = textColor || '#fff';
  hx.font = `bold ${fontSize || 15}px sans-serif`;
  hx.textAlign = 'center';
  hx.fillText(label, x + w / 2, y + h / 2 + (fontSize || 15) * 0.36);
}

function drawHUD() {
  hx.clearRect(0, 0, G.W, G.H);
  hx.textBaseline = 'alphabetic';
  G.uiButtons = [];

  if (G.mode === 'PLAY') {
    drawFX2D();
    drawPlayHUD();
    if (typeof drawBossHUD === 'function') drawBossHUD();
  } else if (G.mode === 'MENU') {
    drawMenuOverlay();
  } else if (G.mode === 'CARDS') {
    drawFX2D();
    if (typeof drawCardsOverlay === 'function') drawCardsOverlay();
  } else if (G.mode === 'CAMPFIRE') {
    drawFX2D();
    if (typeof drawCampfireOverlay === 'function') drawCampfireOverlay();
  } else if (G.mode === 'LEADERBOARD') {
    if (typeof drawLeaderboardOverlay === 'function') drawLeaderboardOverlay();
  } else if (G.mode === 'GAMEOVER') {
    drawEndOverlay(false);
  } else if (G.mode === 'VICTORY') {
    drawEndOverlay(true);
  }
}

function drawPlayHUD() {
  const biome = getCurrentBiome();
  const top = G.safeTop || 0;
  // Eilutė 1: [🏠]  [===== HP JUOSTA =====]  [🔊]
  const hsBtn = 30;
  drawRoundBtn(12, 10 + top, 32, hsBtn, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', '🏠', 14);
  addUIButton(12, 10 + top, 32, hsBtn, () => {
    G.stick.active = false;
    G.mode = 'MENU';
    if (typeof clearFX === 'function') clearFX();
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
  if (G.stats.shield > 0) {
    hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
    hx.fillText(`🛡️${G.stats.shield}`, G.W / 2, by + bh - 2.5);
  }

  const mx = G.W - 44, my = 10 + top;
  drawRoundBtn(mx, my, 32, hsBtn, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', G.muted ? '🔇' : '🔊', 14);
  addUIButton(mx, my, 32, hsBtn, () => { G.muted = !G.muted; });

  // Eilutė 2: kairėje Chapter + kambarys, dešinėje taškai + auksas (niekas nepersidengia!)
  hx.textAlign = 'left'; hx.font = 'bold 12px sans-serif'; hx.fillStyle = '#cfd8dc';
  const waveTxt = G.waveTotal > 1 ? ` • W${G.wave}/${G.waveTotal}` : '';
  hx.fillText(`Ch.${G.biomeIdx + 1} ${biome.icon} ${biome.name} ${G.run.room}/${biome.rooms}${waveTxt}`, 14, 54 + top);

  hx.textAlign = 'right'; hx.fillStyle = '#ffd54a'; hx.font = 'bold 13px sans-serif';
  hx.fillText(`★ ${G.run.score}  🪙 ${G.save.gold}`, G.W - 14, 54 + top);

  // Eilutė 3: kairėje aktyvių skill'ų ikonėlės, dešinėje (tik DEV) GOD + BOSS mygtukai
  if (G.run.upgrades && G.run.upgrades.length && typeof CARDS !== 'undefined') {
    const icons = G.run.upgrades.map((id) => {
      const c = CARDS.find((x) => x.id === id);
      return c ? c.icon : '';
    }).join(' ');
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

  // Virtualus jungštikas
  const c = stickCenter();
  hx.fillStyle = 'rgba(255,255,255,0.04)';
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,0.09)'; hx.lineWidth = 1.5;
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.stroke();

  const kx = G.stick.active ? G.stick.knobX : c.x;
  const ky = G.stick.active ? G.stick.knobY : c.y;
  const kg = hx.createRadialGradient(kx - 5, ky - 5, 0, kx, ky, KNOB_R);
  kg.addColorStop(0, 'rgba(255,255,255,0.5)');
  kg.addColorStop(1, 'rgba(200,200,220,0.3)');
  hx.fillStyle = kg;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,0.22)'; hx.lineWidth = 1;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.stroke();
}

function drawMenuOverlay() {
  hx.fillStyle = 'rgba(10, 14, 28, 0.86)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2;
  const top = G.safeTop || 0;
  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 26px sans-serif';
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

  const lbX = IS_DEV ? G.W - 170 : G.W - 84;
  drawRoundBtn(lbX, 10 + top, 72, 28, 'rgba(255, 213, 74, 0.16)', '#ffd54a', '🏆 Top', 12, '#ffd54a');
  addUIButton(lbX, 10 + top, 72, 28, () => { if (typeof openLeaderboard === 'function') openLeaderboard(); });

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
  hx.fillStyle = unlocked ? 'rgba(35, 45, 82, 0.82)' : 'rgba(255,255,255,0.04)';
  hx.beginPath(); hx.roundRect(bx, y, cardW, chH, 16); hx.fill();
  hx.strokeStyle = unlocked ? (b.accent || '#ffd54a') : 'rgba(255,255,255,0.12)';
  hx.lineWidth = 2.5;
  hx.beginPath(); hx.roundRect(bx, y, cardW, chH, 16); hx.stroke();

  // < ir > rodyklės
  const arrW = 40, arrH = 52, arrY = y + (chH - arrH) / 2;
  drawRoundBtn(bx + 8, arrY, arrW, arrH, 'rgba(0,0,0,0.4)', 'rgba(255,255,255,0.2)', '◀', 18);
  addUIButton(bx + 8, arrY, arrW, arrH, () => shiftChapter(-1));
  drawRoundBtn(bx + cardW - arrW - 8, arrY, arrW, arrH, 'rgba(0,0,0,0.4)', 'rgba(255,255,255,0.2)', '▶', 18);
  addUIButton(bx + cardW - arrW - 8, arrY, arrW, arrH, () => shiftChapter(1));

  // Chapter kortelės turinys
  hx.textAlign = 'center';
  hx.fillStyle = b.accent || '#ffd54a'; hx.font = 'bold 12px sans-serif';
  hx.fillText(`CHAPTER ${G.biomeIdx + 1}`, cx, y + 26);

  hx.font = '34px sans-serif';
  hx.fillText(b.icon, cx, y + 66);

  hx.fillStyle = unlocked ? '#ffffff' : '#78909c';
  hx.font = 'bold 20px sans-serif';
  hx.fillText(b.name, cx, y + 96);

  hx.fillStyle = '#b0bec5'; hx.font = 'bold 13px sans-serif';
  hx.fillText(`${b.rooms} Rooms  •  ${bossDef ? bossDef.title : 'Boss'}`, cx, y + 120);

  const best = G.save.best[b.id] || 0;
  hx.fillStyle = unlocked ? '#ffd54a' : '#ef5350'; hx.font = 'bold 12px sans-serif';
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

  // PLAY mygtukas (palaukia kol užsikraus 3D modeliai, kad nebūtų „persivertimo“ kovos viduryje!)
  const assetsReady = (typeof ASSETS === 'undefined') || ASSETS.ready;
  const playW = Math.min(cardW, 250), playH = 48;
  const playLabel = !assetsReady
    ? `⏳ LOADING 3D (${ASSETS.done}/${ASSETS.total})`
    : (unlocked ? `▶  PLAY CHAPTER ${G.biomeIdx + 1}` : '🔒  LOCKED');
  drawRoundBtn(
    cx - playW / 2, y, playW, playH,
    (!assetsReady) ? '#283593' : (unlocked ? '#43a047' : '#37474f'),
    (!assetsReady) ? '#7986cb' : (unlocked ? '#a5d6a7' : '#546e7a'),
    playLabel,
    !assetsReady ? 14 : 16
  );
  if (unlocked && assetsReady) {
    addUIButton(cx - playW / 2, y, playW, playH, () => startNewRun(G.biomeIdx));
  }
  y += playH + 22;

  // Aukso parduotuvė (Meta-progresas)
  hx.textAlign = 'center'; hx.fillStyle = '#ffd54a'; hx.font = 'bold 13px sans-serif';
  hx.fillText('🪙 PERMANENT UPGRADES', cx, y);
  y += 12;

  const colW = (cardW - 10) / 2;
  const shopH = 58;
  for (let i = 0; i < META_SHOP.length; i++) {
    const item = META_SHOP[i];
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

  // Grafikos kokybės mygtukas (✨ Ultra / ⚡ Smooth) + žaidimo versija po Permanent Upgrades
  const footY = Math.min(G.H - 44, y + 2 * (shopH + 8) + 8);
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

function drawEndOverlay(victory) {
  hx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2, cy = G.H / 2 - 40;
  const biome = getCurrentBiome();
  hx.textAlign = 'center';
  hx.fillStyle = victory ? '#ffd54a' : '#ef5350';
  hx.font = 'bold 34px sans-serif';
  hx.fillText(victory ? '🏆 CHAPTER CLEARED!' : '💀 GAME OVER', cx, cy - 50);

  hx.fillStyle = '#eceff1'; hx.font = 'bold 16px sans-serif';
  hx.fillText(`Ch.${G.biomeIdx + 1} ${biome.icon} ${biome.name}  •  Room ${G.run.room}/${biome.rooms}`, cx, cy - 10);
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 18px sans-serif';
  hx.fillText(`★ Score: ${G.run.score}   •   🪙 +${G.run.goldEarned}`, cx, cy + 24);
  hx.fillStyle = '#90a4ae'; hx.font = '14px sans-serif';
  hx.fillText(`Kills: ${G.run.kills}   •   Best: ★ ${G.save.best[biome.id] || G.run.score}`, cx, cy + 52);

  const bw = 220, bh = 48;
  if (victory && G.biomeIdx + 1 < BIOMES.length) {
    drawRoundBtn(cx - bw / 2, cy + 80, bw, bh, '#43a047', '#a5d6a7', '➡  NEXT CHAPTER', 17);
    addUIButton(cx - bw / 2, cy + 80, bw, bh, () => startNewRun(G.biomeIdx + 1));
  } else {
    drawRoundBtn(cx - bw / 2, cy + 80, bw, bh, '#3949ab', '#9fa8da', '🔄  PLAY AGAIN', 17);
    addUIButton(cx - bw / 2, cy + 80, bw, bh, () => startNewRun(G.biomeIdx));
  }

  drawRoundBtn(cx - bw / 2, cy + 140, bw, 44, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.25)', '🏠  MAIN MENU', 15);
  addUIButton(cx - bw / 2, cy + 140, bw, 44, () => { G.mode = 'MENU'; });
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
