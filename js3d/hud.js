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

function initUIInput() {
  function onStart(e) {
    if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
    // Leidžiam spausti UI mygtuką tik jei paspaudimas PRASIDĖJO po apsaugos pauzės
    G.uiTouchArmed = (performance.now() >= G.uiLockUntil);
  }
  function onTap(e) {
    if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
    if (performance.now() < G.uiLockUntil) return;
    if (e.type === 'touchend' && !G.uiTouchArmed) return;
    G.uiTouchArmed = false;
    const t = e.changedTouches ? e.changedTouches[0] : e;
    if (handleUITap(t.clientX, t.clientY)) {
      if (e.cancelable) e.preventDefault();
    }
  }
  cv.addEventListener('touchstart', onStart, { passive: true });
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
  } else if (G.mode === 'GAMEOVER') {
    drawEndOverlay(false);
  } else if (G.mode === 'VICTORY') {
    drawEndOverlay(true);
  }
}

function drawPlayHUD() {
  const biome = getCurrentBiome();
  // HP juosta
  const bw = Math.min(G.W - 110, 260), bh = 14, bx = (G.W - bw) / 2, by = 18;
  hx.fillStyle = 'rgba(0,0,0,0.5)';
  hx.beginPath(); hx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 8); hx.fill();
  const frac = clamp(G.run.hp / G.run.maxHp, 0, 1);
  hx.fillStyle = frac > 0.3 ? '#66bb6a' : '#ef5350';
  hx.beginPath(); hx.roundRect(bx, by, bw * frac, bh, 6); hx.fill();
  hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
  const shieldTxt = G.stats.shield > 0 ? `  🛡️${G.stats.shield}` : '';
  hx.fillText(`${Math.ceil(G.run.hp)} / ${G.run.maxHp}${shieldTxt}`, G.W / 2, by + bh - 2.5);

  // Viršus kairė: biomas + kambarys + banga
  hx.textAlign = 'left'; hx.font = 'bold 13px sans-serif'; hx.fillStyle = '#cfd8dc';
  const waveTxt = G.waveTotal > 1 ? ` • W${G.wave}/${G.waveTotal}` : '';
  hx.fillText(`${biome.icon} ${biome.name} ${G.run.room}/${biome.rooms}${waveTxt}`, 14, 52);

  // Aktyvių skill'ų ikonėlės po kambario pavadinimu
  if (G.run.upgrades && G.run.upgrades.length && typeof CARDS !== 'undefined') {
    const icons = G.run.upgrades.map((id) => {
      const c = CARDS.find((x) => x.id === id);
      return c ? c.icon : '';
    }).join(' ');
    hx.font = '13px sans-serif'; hx.fillStyle = '#fff';
    hx.fillText(icons, 14, 72);
  }

  // Viršus dešinė: taškai + auksas + Mute mygtukas
  hx.textAlign = 'right'; hx.fillStyle = '#ffd54a'; hx.font = 'bold 14px sans-serif';
  hx.fillText(`★ ${G.run.score}  🪙 ${G.save.gold}`, G.W - 54, 29);

  // Mute mygtukas
  const mx = G.W - 44, my = 10, ms = 32;
  drawRoundBtn(mx, my, ms, ms, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.2)', G.muted ? '🔇' : '🔊', 15);
  addUIButton(mx, my, ms, ms, () => { G.muted = !G.muted; });

  // Dev nemirtingumo (GOD) žymė / jungiklis
  const gx = G.W - 94, gy = 48, gw = 82, gh = 22;
  drawRoundBtn(
    gx, gy, gw, gh,
    G.devGodMode ? 'rgba(0, 200, 83, 0.28)' : 'rgba(255,255,255,0.08)',
    G.devGodMode ? '#69f0ae' : 'rgba(255,255,255,0.2)',
    G.devGodMode ? 'DEV: GOD' : 'DEV: OFF',
    10
  );
  addUIButton(gx, gy, gw, gh, () => { G.devGodMode = !G.devGodMode; });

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
  hx.fillStyle = 'rgba(10, 14, 28, 0.84)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2;
  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 28px sans-serif';
  hx.fillText('🏹 DUNGEON RUNNER 3D', cx, 58);

  hx.fillStyle = '#b0bec5'; hx.font = 'bold 14px sans-serif';
  hx.fillText(`🪙 Gold: ${G.save.gold}   •   Stop-to-Shoot`, cx, 84);

  // Biomų pasirinkimas
  const cardW = Math.min(G.W - 32, 360);
  let y = 106;
  hx.fillStyle = '#90a4ae'; hx.font = 'bold 12px sans-serif';
  hx.fillText('SELECT BIOME (10–15 ROOMS)', cx, y);
  y += 12;

  for (let i = 0; i < BIOMES.length; i++) {
    const b = BIOMES[i];
    const unlocked = i < G.save.unlocked;
    const selected = i === G.biomeIdx;
    const bx = cx - cardW / 2, bh = 44;
    const fill = selected ? 'rgba(63, 81, 181, 0.65)' : (unlocked ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)');
    const border = selected ? '#ffd54a' : (unlocked ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)');
    hx.fillStyle = fill;
    hx.beginPath(); hx.roundRect(bx, y, cardW, bh, 10); hx.fill();
    hx.strokeStyle = border; hx.lineWidth = selected ? 2 : 1;
    hx.beginPath(); hx.roundRect(bx, y, cardW, bh, 10); hx.stroke();

    hx.textAlign = 'left'; hx.font = 'bold 14px sans-serif';
    hx.fillStyle = unlocked ? '#ffffff' : '#546e7a';
    hx.fillText(`${b.icon} ${b.name} (${b.rooms} Rooms)`, bx + 14, y + 27);

    hx.textAlign = 'right'; hx.font = 'bold 12px sans-serif';
    hx.fillStyle = unlocked ? '#ffd54a' : '#546e7a';
    const best = G.save.best[b.id] || 0;
    hx.fillText(unlocked ? (best > 0 ? `★ ${best}` : 'OPEN') : '🔒 LOCKED', bx + cardW - 14, y + 27);

    if (unlocked) {
      addUIButton(bx, y, cardW, bh, () => {
        G.biomeIdx = i;
        applyBiomeTheme(BIOMES[i]);
      });
    }
    y += bh + 8;
  }

  // PLAY mygtukas
  y += 6;
  const playW = Math.min(cardW, 240), playH = 48;
  drawRoundBtn(cx - playW / 2, y, playW, playH, '#43a047', '#a5d6a7', '▶  PLAY', 18);
  addUIButton(cx - playW / 2, y, playW, playH, () => startNewRun(G.biomeIdx));
  y += playH + 20;

  // Aukso parduotuvė (Meta-progresas)
  hx.textAlign = 'center'; hx.fillStyle = '#ffd54a'; hx.font = 'bold 13px sans-serif';
  hx.fillText('🪙 PERMANENT UPGRADES', cx, y);
  y += 12;

  const colW = (cardW - 10) / 2;
  const shopH = 56;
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
    hx.fillText(item.desc, sx + 10, sy + 40);

    hx.textAlign = 'right'; hx.font = 'bold 12px sans-serif';
    hx.fillStyle = lv >= item.maxLv ? '#66bb6a' : (canBuy ? '#ffd54a' : '#78909c');
    hx.fillText(lv >= item.maxLv ? 'MAX' : `${cost}🪙`, sx + colW - 10, sy + 40);

    if (canBuy) {
      addUIButton(sx, sy, colW, shopH, () => buyMetaUpgrade(item.key));
    }
  }
}

function drawEndOverlay(victory) {
  hx.fillStyle = 'rgba(10, 12, 24, 0.85)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2, cy = G.H / 2 - 40;
  const biome = getCurrentBiome();
  hx.textAlign = 'center';
  hx.fillStyle = victory ? '#ffd54a' : '#ef5350';
  hx.font = 'bold 34px sans-serif';
  hx.fillText(victory ? '🏆 BIOME CLEARED!' : '💀 GAME OVER', cx, cy - 50);

  hx.fillStyle = '#eceff1'; hx.font = 'bold 16px sans-serif';
  hx.fillText(`${biome.icon} ${biome.name}  •  Room ${G.run.room}/${biome.rooms}`, cx, cy - 10);
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 18px sans-serif';
  hx.fillText(`★ Score: ${G.run.score}   •   🪙 +${G.run.goldEarned}`, cx, cy + 24);
  hx.fillStyle = '#90a4ae'; hx.font = '14px sans-serif';
  hx.fillText(`Kills: ${G.run.kills}   •   Best: ★ ${G.save.best[biome.id] || G.run.score}`, cx, cy + 52);

  const bw = 220, bh = 48;
  if (victory && G.biomeIdx + 1 < BIOMES.length) {
    drawRoundBtn(cx - bw / 2, cy + 80, bw, bh, '#43a047', '#a5d6a7', '➡  NEXT BIOME', 17);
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
