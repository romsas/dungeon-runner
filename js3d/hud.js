'use strict';
/* ============================================================
   js3d/hud.js — 2D HUD, jungštiko piešimas ir klaidų gaustuvė
   ============================================================ */

function drawHUD() {
  hx.clearRect(0, 0, G.W, G.H);

  // HP juosta
  const bw = Math.min(G.W - 40, 300), bh = 14, bx = (G.W - bw) / 2, by = 18;
  hx.fillStyle = 'rgba(0,0,0,0.45)';
  hx.beginPath(); hx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 8); hx.fill();
  const frac = clamp(G.run.hp / G.run.maxHp, 0, 1);
  hx.fillStyle = frac > 0.3 ? '#66bb6a' : '#ef5350';
  hx.beginPath(); hx.roundRect(bx, by, bw * frac, bh, 6); hx.fill();
  hx.fillStyle = '#fff'; hx.font = 'bold 11px sans-serif'; hx.textAlign = 'center';
  hx.fillText(Math.ceil(G.run.hp) + ' / ' + G.run.maxHp, G.W / 2, by + bh - 2.5);

  // Info
  hx.textAlign = 'left'; hx.font = 'bold 14px sans-serif'; hx.fillStyle = '#b0bec5';
  hx.fillText('🏰 Ruins  •  Room ' + G.run.room + '  (3D)', 14, 50);
  hx.textAlign = 'right'; hx.fillStyle = '#ffd54a'; hx.font = 'bold 15px sans-serif';
  hx.fillText('★ ' + G.run.score, G.W - 14, 26);

  // Virtualus jungštikas
  const c = stickCenter();
  hx.fillStyle = 'rgba(255,255,255,0.04)';
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,0.08)'; hx.lineWidth = 1.5;
  hx.beginPath(); hx.arc(c.x, c.y, STICK_R, 0, Math.PI * 2); hx.stroke();

  const kx = G.stick.active ? G.stick.knobX : c.x;
  const ky = G.stick.active ? G.stick.knobY : c.y;
  const kg = hx.createRadialGradient(kx - 5, ky - 5, 0, kx, ky, KNOB_R);
  kg.addColorStop(0, 'rgba(255,255,255,0.5)');
  kg.addColorStop(1, 'rgba(200,200,220,0.3)');
  hx.fillStyle = kg;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.fill();
  hx.strokeStyle = 'rgba(255,255,255,0.2)'; hx.lineWidth = 1;
  hx.beginPath(); hx.arc(kx, ky, KNOB_R, 0, Math.PI * 2); hx.stroke();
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
