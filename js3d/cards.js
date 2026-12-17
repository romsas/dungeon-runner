// ============================================================
// js3d/cards.js — Dungeon Runner 3D
// 15 roguelike upgrade cards + card/campfire overlays.
// Depends on globals: G, SFX, rndi, advanceAfterCard.
// ============================================================

const CARD_RARITY_COLORS = {
  common: '#90a4ae',
  rare: '#42a5f5',
  epic: '#ab47bc'
};

const CARDS = [
  // ---------- COMMON (6) ----------
  {
    id: 'rapid', rarity: 'common', icon: '⚡',
    name: 'Rapid Fire', desc: '+20% Attack Speed',
    apply: function () { G.stats.shootCd *= 0.80; }
  },
  {
    id: 'heavy', rarity: 'common', icon: '🏹',
    name: 'Heavy Arrows', desc: '+10% Damage',
    apply: function () { G.stats.dmg *= 1.10; }
  },
  {
    id: 'swift', rarity: 'common', icon: '💨',
    name: 'Swift Boots', desc: '+18% Move Speed',
    apply: function () { G.stats.moveSpeed *= 1.18; }
  },
  {
    id: 'vitality', rarity: 'common', icon: '💚',
    name: 'Vitality', desc: '+30 Max HP & Heal',
    apply: function () {
      G.stats.maxHp += 30;
      G.run.maxHp = G.stats.maxHp;
      G.run.hp = Math.min(G.run.maxHp, G.run.hp + 45);
      G.hpFlashT = 0.35;
      G.hpFlashColor = '#69f0ae';
    }
  },
  {
    id: 'velocity', rarity: 'common', icon: '🎯',
    name: 'Arrow Velocity', desc: '+25% Arrow Speed',
    apply: function () { G.stats.arrowSpeed *= 1.25; }
  },
  {
    id: 'regen', rarity: 'common', icon: '🌿',
    name: 'Regeneration', desc: '+15 HP After Room',
    apply: function () { G.stats.regen += 15; }
  },
  {
    id: 'fire_arrow', rarity: 'common', icon: '🔥', maxCount: 3,
    name: 'Fire Arrows', desc: 'Burn +12% DMG/s (2.5s, stacks)',
    apply: function () { G.stats.fireLv = (G.stats.fireLv || 0) + 1; }
  },
  {
    id: 'poison_arrow', rarity: 'common', icon: '☠️', maxCount: 3,
    name: 'Poison Arrows', desc: 'Poison +8% DMG/s (stacks)',
    apply: function () { G.stats.poisonLv = (G.stats.poisonLv || 0) + 1; }
  },
  {
    id: 'sniper', rarity: 'common', icon: '🎯', maxCount: 3,
    name: 'Sniper Focus', desc: '+15% DMG to Distant Enemies',
    apply: function () { G.stats.sniperLv = (G.stats.sniperLv || 0) + 1; }
  },
  {
    id: 'thorns', rarity: 'common', icon: '🌵', maxCount: 3,
    name: 'Thorns Armor', desc: 'Reflect 20 DMG to Attackers',
    apply: function () { G.stats.thornsLv = (G.stats.thornsLv || 0) + 1; }
  },
  {
    id: 'titan_blood', rarity: 'common', icon: '💪', maxCount: 3,
    name: 'Titan Blood', desc: '+15% Max HP (Tank Scaling)',
    apply: function () {
      G.stats.maxHp = Math.round(G.stats.maxHp * 1.15);
      G.run.maxHp = G.stats.maxHp;
    }
  },
  {
    id: 'treasure', rarity: 'common', icon: '🧲', maxCount: 2,
    name: 'Treasure Hunter', desc: '+25% Magnet & +20% Gold',
    apply: function () {
      G.stats.magnet = (G.stats.magnet || 2.5) * 1.25;
      G.stats.goldMul = (G.stats.goldMul || 1.0) + 0.20;
    }
  },

  // ---------- RARE (7) ----------
  {
    id: 'double', rarity: 'rare', icon: '🔱', maxCount: 2,
    name: 'Front Arrow', desc: '+1 Parallel Arrow (-20% DMG)',
    apply: function () { G.stats.multishot += 1; G.stats.dmg *= 0.80; }
  },
  {
    id: 'burst', rarity: 'rare', icon: '🏹', maxCount: 2,
    name: 'Multishot Burst', desc: '+1 Rapid Shot (-15% DMG)',
    apply: function () { G.stats.burst += 1; G.stats.dmg *= 0.85; G.stats.shootCd *= 1.12; }
  },
  {
    id: 'diagonal', rarity: 'rare', icon: '✦', maxCount: 2,
    name: 'Diagonal Arrows', desc: '+2 Side Arrows (75% DMG)',
    apply: function () { G.stats.diagonal += 1; }
  },
  {
    id: 'bounce', rarity: 'rare', icon: '↩️',
    name: 'Bouncing Arrows', desc: '+1 Wall Bounce',
    apply: function () { G.stats.bounce += 1; }
  },
  {
    id: 'pierce', rarity: 'rare', icon: '⚡',
    name: 'Piercing Arrows', desc: '+1 Enemy Pierce',
    apply: function () { G.stats.pierce += 1; }
  },
  {
    id: 'homing', rarity: 'epic', icon: '🧲', maxCount: 1,
    name: 'Homing Arrows', desc: 'Arrows curve toward enemies',
    apply: function () { G.stats.homing = 1; }
  },
  {
    id: 'crit', rarity: 'rare', icon: '💥',
    name: 'Critical Eye', desc: '+20% Crit (+50% DMG)',
    apply: function () { G.stats.critChance = Math.min(0.85, G.stats.critChance + 0.20); }
  },
  {
    id: 'shield', rarity: 'rare', icon: '🛡️',
    name: 'Iron Shield', desc: '+1 Room Shield',
    apply: function () { G.stats.shieldMax += 1; G.stats.shield += 1; }
  },
  {
    id: 'frost_arrow', rarity: 'rare', icon: '❄️', maxCount: 2,
    name: 'Frost Arrows', desc: 'Slow Foes 32% (2.6s, stacks)',
    apply: function () { G.stats.frostLv = (G.stats.frostLv || 0) + 1; }
  },
  {
    id: 'dodge', rarity: 'rare', icon: '💨', maxCount: 2,
    name: 'Dodge Master', desc: '+12% Chance to Dodge Hits',
    apply: function () { G.stats.dodgeChance = Math.min(0.40, (G.stats.dodgeChance || 0) + 0.12); }
  },
  {
    id: 'adrenaline', rarity: 'rare', icon: '❤️‍🔥', maxCount: 2,
    name: 'Adrenaline', desc: '+18% Fire Rate Below 50% HP',
    apply: function () { G.stats.adrenalineLv = (G.stats.adrenalineLv || 0) + 1; }
  },
  {
    id: 'executioner', rarity: 'rare', icon: '🗡️', maxCount: 2,
    name: 'Executioner', desc: '+22% DMG to Low HP (<35%)',
    apply: function () { G.stats.execLv = (G.stats.execLv || 0) + 1; }
  },

  // ---------- EPIC (3) ----------
  {
    id: 'triple', rarity: 'epic', icon: '🌟', maxCount: 1,
    name: 'Triple Volley', desc: '+2 Parallel Arrows (-28% DMG)',
    apply: function () { G.stats.multishot += 2; G.stats.dmg *= 0.72; }
  },
  {
    id: 'vampiric', rarity: 'epic', icon: '🩸',
    name: 'Vampiric', desc: '+4 HP Per Kill',
    apply: function () { G.stats.vampiric += 4; }
  },
  {
    id: 'ricochet', rarity: 'epic', icon: '👑',
    name: 'Ricochet Master', desc: 'Bounce + Pierce +20% DMG',
    apply: function () {
      G.stats.bounce += 1;
      G.stats.pierce += 1;
      G.stats.dmg *= 1.2;
    }
  },
  {
    id: 'lightning', rarity: 'epic', icon: '⚡', maxCount: 2,
    name: 'Chain Lightning', desc: 'Map-Wide Arc + Spreads Elements',
    apply: function () { G.stats.lightningLv = (G.stats.lightningLv || 0) + 1; }
  },
  {
    id: 'orbs', rarity: 'epic', icon: '🔮', maxCount: 2,
    name: 'Orbiting Orbs', desc: '+2 Protective Orbiting Orbs',
    apply: function () { G.stats.orbsLv = (G.stats.orbsLv || 0) + 1; }
  },
  {
    id: 'explosive', rarity: 'epic', icon: '💥', maxCount: 1,
    name: 'Explosive Arrows', desc: 'Small AoE Splash (30% DMG)',
    apply: function () { G.stats.explosiveLv = 1; }
  },
  {
    id: 'knockback', rarity: 'epic', icon: '🌪️', maxCount: 3,
    name: 'Wind Knockback', desc: 'Push Enemies Back (stacks)',
    apply: function () { G.stats.knockbackLv = (G.stats.knockbackLv || 0) + 1; }
  }
];

const BONUS_HEAL_CARD = {
  id: 'heal20', rarity: 'common', icon: '❤️‍🩹',
  name: 'Healing Light', desc: 'Bonus: Restore +20% HP',
  apply: function () {
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + Math.round(G.run.maxHp * 0.20));
    G.hpFlashT = 0.35;
    G.hpFlashColor = '#69f0ae';
  }
};

function _cardById(id) {
  for (let i = 0; i < CARDS.length; i++) {
    if (CARDS[i].id === id) return CARDS[i];
  }
  return null;
}

function _cardAllowed(card) {
  if (!card) return false;
  if (card.maxCount) {
    const owned = (G.run && G.run.upgrades) ? G.run.upgrades.filter(function (id) { return id === card.id; }).length : 0;
    if (owned >= card.maxCount) return false;
  }
  return true;
}

// Picks 3 unique cards. If minRarity === 'rare', only rare + epic are rolled.
function rollOfferCards(minRarity) {
  const tiers = (minRarity === 'rare') ? ['rare', 'epic'] : ['common', 'rare', 'epic'];
  const weights = { common: 60, rare: 30, epic: 10 };
  const pickedIds = [];
  let guard = 0;

  while (pickedIds.length < 3 && guard++ < 300) {
    // weighted rarity roll among allowed tiers
    let total = 0;
    for (let i = 0; i < tiers.length; i++) total += weights[tiers[i]];
    let r = Math.random() * total;
    let tier = tiers[tiers.length - 1];
    for (let i = 0; i < tiers.length; i++) {
      r -= weights[tiers[i]];
      if (r <= 0) { tier = tiers[i]; break; }
    }
    // pick a random card of that tier not already chosen
    const pool = [];
    for (let i = 0; i < CARDS.length; i++) {
      if (CARDS[i].rarity === tier && pickedIds.indexOf(CARDS[i].id) === -1 && _cardAllowed(CARDS[i])) {
        pool.push(CARDS[i].id);
      }
    }
    if (!pool.length) continue;
    pickedIds.push(pool[rndi(0, pool.length - 1)]);
  }

  // safety fallback: fill any remaining slots with unpicked cards
  if (pickedIds.length < 3) {
    for (let i = 0; i < CARDS.length && pickedIds.length < 3; i++) {
      if (pickedIds.indexOf(CARDS[i].id) === -1 && _cardAllowed(CARDS[i])) pickedIds.push(CARDS[i].id);
    }
  }

  G.cardsAnimT = 0;
  G.offerCards = pickedIds.map(_cardById).filter(Boolean);
  // 15% tikimybė, kad kaip 4-a papildoma korta atsiras pasigydymas (+20% HP)!
  if (Math.random() < 0.15) {
    G.offerCards.push(BONUS_HEAL_CARD);
  }
  return G.offerCards;
}

// Applies the chosen card and advances the run.
function pickCard(index) {
  const card = (G.offerCards && G.offerCards[index]) || null;
  if (!card) return;
  card.apply();
  if (!G.run.upgrades) G.run.upgrades = [];
  G.run.upgrades.push(card.id);
  if (typeof SFX !== 'undefined' && SFX.card) SFX.card();
  advanceAfterCard();
}

// ---------- overlay helpers ----------
function _uiSize() {
  const w = (G && (G.w || G.W)) || (G && G.canvas && G.canvas.width) || window.innerWidth;
  const h = (G && (G.h || G.H)) || (G && G.canvas && G.canvas.height) || window.innerHeight;
  return { w: w, h: h };
}

function _roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draws the "CHOOSE AN UPGRADE" overlay with 3 tappable cards.
// Responsive: cards stack vertically on narrow (portrait phone) screens.
function drawCardsOverlay() {
  const ctx = G.ctx;
  if (!ctx) return;
  const { w, h } = _uiSize();
  const cards = G.offerCards || [];

  // dark backdrop
  ctx.fillStyle = 'rgba(4, 6, 14, 0.88)';
  ctx.fillRect(0, 0, w, h);

  // title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold ' + Math.round(Math.min(w * 0.06, 30)) + 'px system-ui, sans-serif';
  const leftTxt = G.devBossPicksLeft > 0 ? ` (${G.devBossPicksLeft} LEFT)` : '';
  ctx.fillText('CHOOSE AN UPGRADE' + leftTxt, w / 2, h * 0.09);

  const narrow = w < 560;
  const pad = Math.round(Math.min(w, h) * 0.03);
  const gap = pad;
  const nCards = cards.length || 3;

  for (let i = 0; i < nCards; i++) {
    const card = cards[i];
    if (!card) continue;
    const color = card.id === 'heal20' ? '#66bb6a' : (CARD_RARITY_COLORS[card.rarity] || '#90a4ae');

    let x, y, cw, ch;
    if (narrow) {
      // vertical stack for portrait phones (cleanly fits 3 OR 4 cards!)
      cw = w - pad * 2;
      ch = Math.min((h * 0.76) / nCards - gap, nCards > 3 ? 106 : 130);
      x = pad;
      y = h * 0.15 + i * (ch + gap);
    } else {
      // horizontal row on wider screens
      cw = Math.min((w - pad * 2 - gap * (nCards - 1)) / nCards, 240);
      ch = Math.min(h * 0.55, 320);
      x = (w - (cw * nCards + gap * (nCards - 1))) / 2 + i * (cw + gap);
      y = h * 0.24;
    }

    const animT = (G.cardsAnimT != null) ? G.cardsAnimT : 1;
    const rawU = Math.max(0, Math.min(1, (animT - i * 0.06) / 0.26));
    const inv = 1 - rawU;
    const ease = 1 - inv * inv * inv;
    const baseY = y;
    y += (1 - ease) * 32;

    ctx.save();
    ctx.globalAlpha = ease;

    // card body with subtle gradient + animated shimmer for Epic/Rare
    _roundRect(ctx, x, y, cw, ch, 14);
    const cg = ctx.createLinearGradient(x, y, x, y + ch);
    cg.addColorStop(0, card.rarity === 'epic' ? 'rgba(42, 24, 68, 0.97)' : 'rgba(22, 27, 46, 0.96)');
    cg.addColorStop(1, 'rgba(13, 16, 28, 0.98)');
    ctx.fillStyle = cg;
    ctx.fill();

    if (card.rarity === 'epic' || card.rarity === 'rare') {
      ctx.save();
      _roundRect(ctx, x, y, cw, ch, 14);
      ctx.clip();
      const sweep = ((performance.now() * 0.00055 + i * 0.33) % 1.6) - 0.3;
      const sx = x + sweep * cw;
      const shGrad = ctx.createLinearGradient(sx - 40, y, sx + 40, y + ch);
      shGrad.addColorStop(0, 'rgba(255,255,255,0)');
      shGrad.addColorStop(0.5, card.rarity === 'epic' ? 'rgba(224,160,255,0.22)' : 'rgba(100,200,255,0.14)');
      shGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shGrad;
      ctx.fillRect(x, y, cw, ch);
      ctx.restore();
    }

    _roundRect(ctx, x, y, cw, ch, 14);
    ctx.lineWidth = card.rarity === 'epic' ? 3.5 : 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();

    // rarity badge
    const cFont = "'Fredoka','Outfit',system-ui,sans-serif";
    ctx.font = '700 ' + Math.round(Math.min(cw * 0.07, 13)) + 'px ' + cFont;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(card.rarity.toUpperCase(), x + 14, y + 19);

    // icon
    ctx.textAlign = 'center';
    ctx.font = Math.round(Math.min(cw * 0.22, 44)) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(card.icon, x + cw / 2, y + ch * (narrow ? 0.32 : 0.28));

    // name
    ctx.font = '700 ' + Math.round(Math.min(cw * 0.1, 20)) + 'px ' + cFont;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(card.name, x + cw / 2, y + ch * (narrow ? 0.58 : 0.55));

    // description
    ctx.font = '600 ' + Math.round(Math.min(cw * 0.075, 15)) + 'px ' + cFont;
    ctx.fillStyle = '#c5d0e6';
    ctx.fillText(card.desc, x + cw / 2, y + ch * (narrow ? 0.8 : 0.72));
    ctx.restore();

    // register tap target
    G.uiButtons.push({
      x: x, y: baseY, w: cw, h: ch,
      onClick: (function (idx) { return function () { pickCard(idx); }; })(i)
    });
  }
}

// Draws the warm sanctuary campfire overlay with 2 choice buttons.
function drawCampfireOverlay() {
  const ctx = G.ctx;
  if (!ctx) return;
  const { w, h } = _uiSize();

  // light warm backdrop so the burning 3D campfire stays visible
  ctx.fillStyle = 'rgba(10, 6, 4, 0.56)';
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, Math.max(w, h) * 0.45);
  glow.addColorStop(0, 'rgba(255, 140, 50, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + Math.round(Math.min(w * 0.065, 32)) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#ffb74d';
  ctx.fillText('🔥 SANCTUARY CAMPFIRE', w / 2, h * 0.16);

  ctx.font = Math.round(Math.min(w * 0.04, 17)) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#e7d4b8';
  ctx.fillText('Choose your blessing, then head to the portal.', w / 2, h * 0.22);

  const pad = Math.round(Math.min(w, h) * 0.05);
  const bw = Math.min(w - pad * 2, 420);
  const bh = Math.min(h * 0.13, 80);
  const gap = Math.round(Math.min(h * 0.04, 24));
  const bx = (w - bw) / 2;
  const by1 = h * 0.58;
  const by2 = by1 + bh + gap;

  const choices = [
    {
      y: by1,
      label: '❤️ REST & HEAL (+40% HP)',
      border: '#ef5350',
      fill: 'rgba(60, 20, 22, 0.95)',
      onClick: function () {
        G.run.hp = Math.min(G.run.maxHp, G.run.hp + Math.round(G.run.maxHp * 0.4));
        G.hpFlashT = 0.35;
        G.hpFlashColor = '#69f0ae';
        if (typeof SFX !== 'undefined' && SFX.card) SFX.card();
        advanceAfterCard();
      }
    },
    {
      y: by2,
      label: '🎲 RARE BLESSING (Free Rare Card)',
      border: '#42a5f5',
      fill: 'rgba(18, 32, 58, 0.95)',
      onClick: function () {
        rollOfferCards('rare');
        G.mode = 'CARDS';
        G.uiLockUntil = performance.now() + 450;
        G.uiTouchArmed = false;
      }
    }
  ];

  for (let i = 0; i < choices.length; i++) {
    const c = choices[i];
    _roundRect(ctx, bx, c.y, bw, bh, 16);
    ctx.fillStyle = c.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.border;
    ctx.stroke();

    ctx.font = 'bold ' + Math.round(Math.min(bw * 0.05, 18)) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(c.label, bx + bw / 2, c.y + bh / 2);

    G.uiButtons.push({
      x: bx, y: c.y, w: bw, h: bh,
      onClick: c.onClick
    });
  }
}
