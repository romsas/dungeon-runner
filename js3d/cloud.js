'use strict';
/* ============================================================
   js3d/cloud.js — Cloud Save (Nickname + PIN) ir Leaderboard
                   per 24/7 namu-serveris API (HTTPS + CORS)
   ============================================================ */

const CLOUD_API = 'https://namu-serveris.tailc4b9b0.ts.net/dungeon';

const CLOUD = {
  nick: null,
  pin: null,
  status: '',
  leaderboard: [],
  loadingBoard: false,
  _saveTimer: null,
};

function loadCloudCreds() {
  try {
    const raw = localStorage.getItem('dr3d_cloud');
    if (raw) {
      const c = JSON.parse(raw);
      if (c && c.nick && c.pin) {
        CLOUD.nick = c.nick;
        CLOUD.pin = c.pin;
      }
    }
  } catch (e) {}
}

function saveCloudCreds() {
  try {
    if (CLOUD.nick && CLOUD.pin) {
      localStorage.setItem('dr3d_cloud', JSON.stringify({ nick: CLOUD.nick, pin: CLOUD.pin }));
    } else {
      localStorage.removeItem('dr3d_cloud');
    }
  } catch (e) {}
}

async function cloudLogin(nick, pin, silent) {
  try {
    CLOUD.status = 'Syncing...';
    const res = await fetch(`${CLOUD_API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nick, pin, save: G.save }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      CLOUD.status = '';
      if (!silent) alert(data.error || 'Cloud login failed');
      return false;
    }
    CLOUD.nick = data.nick;
    CLOUD.pin = pin;
    saveCloudCreds();
    // Jei paskyra turi is_dev=1 duomenų bazėje (pvz. romsas), automatiškai įjungiam DEV režimą
    if (data.is_dev) {
      IS_DEV = true;
      G.devGodMode = true;
      try { localStorage.setItem('dr3d_dev', '1'); } catch (e) {}
    } else if (new URLSearchParams(window.location.search).get('dev') !== '1') {
      IS_DEV = false;
      G.devGodMode = false;
      try { localStorage.removeItem('dr3d_dev'); } catch (e) {}
    }
    if (data.save) {
      const ds = data.save;
      const cur = G.save || {};
      G.save = Object.assign(
        {
          unlocked: 1,
          gold: 0,
          best: {},
          meta: {},
          weapon: cur.weapon || 'crossbow',
          weapons: (Array.isArray(cur.weapons) && cur.weapons.length) ? cur.weapons : ['crossbow'],
          bestEndless: cur.bestEndless || { room: 0, score: 0 },
          stats: cur.stats || { kills: 0, bossKills: 0, flawless: 0, synergies: 0 },
          claimedAch: Array.isArray(cur.claimedAch) ? cur.claimedAch : [],
        },
        ds,
        {
          meta: Object.assign(
            { hp: 0, dmg: 0, magnet: 0, crit: 0, reroll: 0, revive: 0, startCard: 0, greed: 0 },
            cur.meta || {},
            ds.meta || {}
          ),
          stats: Object.assign(
            { kills: 0, bossKills: 0, flawless: 0, synergies: 0, maxCrit: 0 },
            cur.stats || {},
            ds.stats || {}
          ),
          bestEndless: Object.assign(
            { room: 0, score: 0 },
            cur.bestEndless || {},
            ds.bestEndless || {}
          ),
          weapon: ds.weapon || cur.weapon || 'crossbow',
          weapons: (Array.isArray(ds.weapons) && ds.weapons.length)
            ? ds.weapons
            : ((Array.isArray(cur.weapons) && cur.weapons.length) ? cur.weapons : ['crossbow']),
          claimedAch: Array.isArray(ds.claimedAch)
            ? ds.claimedAch
            : (Array.isArray(cur.claimedAch) ? cur.claimedAch : []),
        }
      );
      try { localStorage.setItem('dr3d_save', JSON.stringify(G.save)); } catch (e) {}
    }
    CLOUD.status = 'Synced ✓';
    if (!silent) {
      alert(data.created
        ? `Cloud account "${CLOUD.nick}" created & saved!`
        : `Welcome back, ${CLOUD.nick}! Progress synced.`);
    }
    return true;
  } catch (err) {
    CLOUD.status = 'Offline';
    if (!silent) alert('Could not reach Cloud Save server.');
    return false;
  }
}

function cloudPushSave() {
  if (!CLOUD.nick || !CLOUD.pin) return;
  if (CLOUD._saveTimer) clearTimeout(CLOUD._saveTimer);
  CLOUD._saveTimer = setTimeout(async () => {
    try {
      await fetch(`${CLOUD_API}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick: CLOUD.nick, pin: CLOUD.pin, save: G.save }),
      });
      CLOUD.status = 'Synced ✓';
    } catch (e) {
      CLOUD.status = 'Offline';
    }
  }, 400);
}

function promptCloudAccount() {
  if (CLOUD.nick) {
    const logout = confirm(`Logged in as "${CLOUD.nick}".\n\nPress OK to sync now, or Cancel to log out?`);
    if (logout) {
      cloudLogin(CLOUD.nick, CLOUD.pin, false);
    } else {
      CLOUD.nick = null;
      CLOUD.pin = null;
      CLOUD.status = '';
      saveCloudCreds();
      IS_DEV = false;
      G.devGodMode = false;
      try { localStorage.removeItem('dr3d_dev'); } catch (e) {}
    }
    return;
  }
  const nick = prompt('Enter Nickname (2–16 letters/digits):');
  if (!nick || !nick.trim()) return;
  const pin = prompt('Enter 4+ digit PIN (to protect your save & load on other devices):');
  if (!pin || pin.trim().length < 4) {
    alert('PIN must be at least 4 characters.');
    return;
  }
  cloudLogin(nick.trim(), pin.trim(), false);
}

async function openLeaderboard() {
  G.mode = 'LEADERBOARD';
  G.uiLockUntil = performance.now() + 250;
  CLOUD.loadingBoard = true;
  try {
    const res = await fetch(`${CLOUD_API}/leaderboard`);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.leaderboard)) {
      CLOUD.leaderboard = data.leaderboard;
    }
  } catch (e) {}
  CLOUD.loadingBoard = false;
}

function drawLeaderboardOverlay() {
  hx.fillStyle = 'rgba(10, 14, 28, 0.92)';
  hx.fillRect(0, 0, G.W, G.H);

  const cx = G.W / 2;
  const cardW = Math.min(G.W - 32, 380);
  const bx = cx - cardW / 2;

  hx.textAlign = 'center';
  hx.fillStyle = '#ffd54a'; hx.font = 'bold 26px sans-serif';
  hx.fillText('🏆 LEADERBOARD', cx, 62);

  hx.fillStyle = '#90a4ae'; hx.font = '12px sans-serif';
  hx.fillText('Top players (Chapter • Total Best Score)', cx, 86);

  let y = 112;
  if (CLOUD.loadingBoard) {
    hx.fillStyle = '#cfd8dc'; hx.font = 'bold 16px sans-serif';
    hx.fillText('Loading...', cx, y + 40);
  } else if (!CLOUD.leaderboard.length) {
    hx.fillStyle = '#90a4ae'; hx.font = '15px sans-serif';
    hx.fillText('No cloud players yet — log in with ☁️ Cloud!', cx, y + 40);
  } else {
    const list = CLOUD.leaderboard.slice(0, 10);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const isMe = CLOUD.nick && p.nick.toLowerCase() === CLOUD.nick.toLowerCase();
      const rh = 38;
      hx.fillStyle = isMe ? 'rgba(255, 213, 74, 0.18)' : 'rgba(255,255,255,0.06)';
      hx.beginPath(); hx.roundRect(bx, y, cardW, rh, 8); hx.fill();
      if (isMe) {
        hx.strokeStyle = '#ffd54a'; hx.lineWidth = 1.5;
        hx.beginPath(); hx.roundRect(bx, y, cardW, rh, 8); hx.stroke();
      }
      const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      hx.textAlign = 'left'; hx.font = 'bold 14px sans-serif';
      hx.fillStyle = isMe ? '#ffd54a' : '#ffffff';
      hx.fillText(`${medal}  ${p.nick}`, bx + 12, y + 24);

      hx.textAlign = 'right'; hx.font = 'bold 13px sans-serif';
      hx.fillStyle = '#80d8ff';
      hx.fillText(`Ch.${p.max_chapter}  •  ★ ${p.total_score}`, bx + cardW - 12, y + 24);
      y += rh + 6;
    }
  }

  const bw = 200, bh = 46;
  const closeY = Math.min(G.H - 76, Math.max(y + 16, 420));
  drawRoundBtn(cx - bw / 2, closeY, bw, bh, '#3949ab', '#9fa8da', '←  BACK', 16);
  addUIButton(cx - bw / 2, closeY, bw, bh, () => { G.mode = 'MENU'; });
}

// Auto-sync prisijungusiam žaidėjui atidarius žaidimą
loadCloudCreds();
if (CLOUD.nick && CLOUD.pin) {
  setTimeout(() => { cloudLogin(CLOUD.nick, CLOUD.pin, true); }, 300);
}
