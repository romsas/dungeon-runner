'use strict';
/* Boss Rush v2: 2 tiers (Ch.1-5 / Ch.6-10), speedrun timer, card choice & gold reward. */

const BOSS_RUSH_SEQUENCE = [0, 1, 2, 3, 4];
const BOSS_RUSH_HEAL_PCT = 0.20;

const BOSS_RUSH_TIERS = {
  1: {
    tier: 1,
    name: 'BOSS RUSH I',
    sub: 'Chapters 1–5',
    sequence: [0, 1, 2, 3, 4],
    rewardGold: 150,
    saveKey: 'bestBossRush',
    scaleBase: 1.0,
    scaleStep: 0.10,
    accent: '#ffb74d',
  },
  2: {
    tier: 2,
    name: 'BOSS RUSH II',
    sub: 'Chapters 6–10',
    sequence: [5, 6, 7, 8, 9],
    rewardGold: 300,
    saveKey: 'bestBossRush2',
    scaleBase: 1.75,
    scaleStep: 0.14,
    accent: '#ff7043',
  },
};

function getBossRushTierConfig(tier) {
  return BOSS_RUSH_TIERS[Number(tier) === 2 ? 2 : 1];
}

function formatRushTime(sec) {
  if (!(sec > 0) || !isFinite(sec)) return '-';
  const totalTenths = Math.round(sec * 10);
  const mins = Math.floor(totalTenths / 600);
  const secs = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
}

function getBossRushBiome() {
  if (!G.bossRush) return null;
  const biomeIndex = G.bossRush.sequence[G.bossRush.index];
  const biome = BIOMES[biomeIndex];
  return biome ? { index: biomeIndex, biome: biome } : null;
}

function openBossRushSelect() {
  G.mode = 'BOSSRUSH_SELECT';
  G.uiLockUntil = performance.now() + 200;
  G.uiTouchArmed = false;
}

function startBossRush(tier) {
  const t = Number(tier) === 2 ? 2 : 1;
  if (typeof startNewRun === 'function') startNewRun(0, false, t);
}

function recordBossRushBest(completed) {
  if (!G.bossRush || !G.save) return;
  const rush = G.bossRush;
  const saveKey = rush.saveKey || 'bestBossRush';
  const previous = Object.assign({ bosses: 0, score: 0, bestTime: 0, clears: 0 }, G.save[saveKey] || {});
  const next = {
    bosses: Math.max(previous.bosses || 0, rush.defeated || 0),
    score: Math.max(previous.score || 0, G.run.score || 0),
    bestTime: previous.bestTime || 0,
    clears: previous.clears || 0,
  };
  if (completed) {
    next.clears += 1;
    const elapsed = Math.round((rush.elapsedSec || 0) * 100) / 100;
    if (elapsed > 0 && (!(next.bestTime > 0) || elapsed < next.bestTime)) {
      next.bestTime = elapsed;
    }
  }
  G.save[saveKey] = next;
}

function finishBossRush() {
  if (!G.bossRush) return;
  G.bossRush.defeated = G.bossRush.total;
  if (!G.bossRush.victoryBonusPaid) {
    const bonus = G.bossRush.rewardGold || 0;
    if (bonus > 0) {
      G.save.gold = (G.save.gold || 0) + bonus;
      G.run.goldEarned = (G.run.goldEarned || 0) + bonus;
    }
    G.bossRush.victoryBonusPaid = true;
  }
  recordBossRushBest(true);
  persistSave();
  G.mode = 'VICTORY';
  G.uiLockUntil = performance.now() + 450;
  G.uiTouchArmed = false;
  G.stick.active = false;
  if (typeof SFX !== 'undefined' && SFX.victory) SFX.victory();
}

function handleBossRushClear() {
  const rush = G.bossRush;
  if (!rush) return;
  rush.defeated = Math.max(rush.defeated || 0, rush.index + 1);

  const heal = Math.round(G.run.maxHp * BOSS_RUSH_HEAL_PCT);
  const hpBefore = G.run.hp;
  G.run.hp = Math.min(G.run.maxHp, G.run.hp + heal);
  if (G.run.hp > hpBefore && typeof spawnFloatingText === 'function') {
    spawnFloatingText(G.playerPos.x, 2.0, G.playerPos.z, `+${G.run.hp - hpBefore} HP`, '#69f0ae', 1.2);
    G.hpFlashT = 0.32;
    G.hpFlashColor = '#69f0ae';
  }

  if (rush.defeated >= rush.total) {
    finishBossRush();
    return;
  }

  recordBossRushBest(false);
  persistSave();
  if (typeof rollOfferCards === 'function') {
    rollOfferCards();
    G.mode = 'CARDS';
    G.uiLockUntil = performance.now() + 450;
    G.uiTouchArmed = false;
    G.stick.active = false;
  } else {
    advanceBossRushAfterCard();
  }
}

function advanceBossRushAfterCard() {
  if (!G.isBossRush || !G.bossRush) return;
  G.bossRush.index++;
  if (G.bossRush.index >= G.bossRush.total) {
    finishBossRush();
    return;
  }
  enterRoom(G.bossRush.index + 1);
}
