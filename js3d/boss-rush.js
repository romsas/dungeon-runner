'use strict';
/* Boss Rush MVP: 5 bosses, one card choice between fights, local best result. */

const BOSS_RUSH_SEQUENCE = [0, 1, 2, 3, 4];
const BOSS_RUSH_HEAL_PCT = 0.20;

function getBossRushBiome() {
  if (!G.bossRush) return null;
  const biomeIndex = G.bossRush.sequence[G.bossRush.index];
  const biome = BIOMES[biomeIndex];
  return biome ? { index: biomeIndex, biome: biome } : null;
}

function startBossRush() {
  if (typeof startNewRun === 'function') startNewRun(0, false, true);
}

function recordBossRushBest() {
  if (!G.bossRush || !G.save) return;
  const previous = G.save.bestBossRush || { bosses: 0, score: 0 };
  G.save.bestBossRush = {
    bosses: Math.max(previous.bosses || 0, G.bossRush.defeated || 0),
    score: Math.max(previous.score || 0, G.run.score || 0),
  };
}

function finishBossRush() {
  if (!G.bossRush) return;
  G.bossRush.defeated = G.bossRush.total;
  recordBossRushBest();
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

  recordBossRushBest();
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
