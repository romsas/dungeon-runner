// ============================================================
// js3d/sound.js — Dungeon Runner 3D
// Zero-dependency Web Audio synthesizer. iOS Safari safe:
// AudioContext is lazily created/resumed on first user gesture.
// ============================================================

const SFX = (function () {
  let ctx = null;
  let master = null;
  let noiseBuf = null;

  function ensureCtx() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) { /* ignore */ }
      }
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
    } catch (e) {
      ctx = null;
      master = null;
      noiseBuf = null;
    }
    return ctx;
  }

  // Returns a live context only if audio is allowed right now.
  function ready() {
    if (typeof G !== 'undefined' && G && G.muted) return null;
    return ensureCtx();
  }

  // Core tone helper.
  // o = { freq, dur, type, vol, delay, slideTo, attack }
  function tone(o) {
    const c = ready();
    if (!c) return;
    try {
      const t0 = c.currentTime + (o.delay || 0);
      const dur = o.dur || 0.15;
      const osc = c.createOscillator();
      const g = c.createGain();

      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(1, o.slideTo), t0 + dur
        );
      }

      const vol = (o.vol != null) ? o.vol : 0.3;
      const atk = (o.attack != null) ? o.attack : 0.005;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* never let audio break gameplay */ }
  }

  // Short filtered noise burst (reuses shared 1s white-noise buffer).
  function noise(o) {
    const c = ready();
    if (!c || !noiseBuf) return;
    try {
      const t0 = c.currentTime + (o.delay || 0);
      const dur = o.dur || 0.1;
      const src = c.createBufferSource();
      src.buffer = noiseBuf;
      if (dur > 1.0) src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = o.filterType || 'bandpass';
      filter.frequency.value = o.freq || 1200;
      filter.Q.value = o.q || 1;
      const g = c.createGain();
      g.gain.setValueAtTime(o.vol != null ? o.vol : 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  // Dynamic procedural dungeon BGM (biome pitch shift + dramatic faster boss theme)
  let bgmTimer = null;
  let bgmTick = 0;
  let bgmStep = 0;
  const BGM_NOTES = [110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0, 110.0];
  const BOSS_NOTES = [110.0, 116.54, 130.81, 116.54, 98.0, 110.0, 146.83, 130.81];
  function startAmbientBgm() {
    if (bgmTimer) return;
    bgmTimer = setInterval(function () {
      if (typeof G === 'undefined' || !G || G.muted || G.musicMuted || G.mode !== 'PLAY') return;
      bgmTick++;
      const inBoss = !!(G.boss && !G.boss.dead);
      if (inBoss) {
        const f = BOSS_NOTES[bgmStep % BOSS_NOTES.length];
        bgmStep++;
        tone({ freq: f, dur: 0.21, type: 'sawtooth', vol: 0.022, attack: 0.015 });
        tone({ freq: f * 0.5, dur: 0.22, type: 'triangle', vol: 0.042, attack: 0.02 });
        if (bgmStep % 2 === 0) {
          tone({ freq: f * 2, dur: 0.14, type: 'triangle', vol: 0.018, delay: 0.11, attack: 0.01 });
        }
      } else {
        if (bgmTick % 2 !== 0) return;
        const mul = 1 + ((G.biomeIdx || 0) % 4) * 0.06;
        const f = BGM_NOTES[bgmStep % BGM_NOTES.length] * mul;
        bgmStep++;
        tone({ freq: f, dur: 0.42, type: 'triangle', vol: 0.045, attack: 0.04 });
        if (bgmStep % 4 === 0) {
          tone({ freq: f * 2, dur: 0.28, type: 'sine', vol: 0.025, delay: 0.14, attack: 0.03 });
        }
      }
    }, 240);
  }

  return {
    // Call from a user gesture (touchstart/click) to unlock audio on iOS.
    unlock: function () { ensureCtx(); startAmbientBgm(); },

    shoot: function () {
      // crisp bow twang + airy whoosh
      tone({ freq: 880, slideTo: 240, dur: 0.12, type: 'sawtooth', vol: 0.18 });
      tone({ freq: 1760, slideTo: 660, dur: 0.07, type: 'triangle', vol: 0.1 });
      noise({ freq: 2400, dur: 0.09, vol: 0.08, q: 0.8 });
    },

    hit: function () {
      tone({ freq: 220, slideTo: 90, dur: 0.08, type: 'square', vol: 0.16 });
      noise({ freq: 900, dur: 0.05, vol: 0.1 });
    },

    crit: function () {
      // sharp high chime + low punch
      tone({ freq: 1568, dur: 0.14, type: 'sine', vol: 0.22 });
      tone({ freq: 2093, dur: 0.1, type: 'sine', vol: 0.14, delay: 0.03 });
      tone({ freq: 130, slideTo: 60, dur: 0.12, type: 'square', vol: 0.2 });
    },

    coin: (function () {
      let lastCoinMs = 0;
      return function () {
        const now = performance.now();
        if (now - lastCoinMs < 65) return;
        lastCoinMs = now;
        // bright two-tone gold chime (B5 -> E6)
        tone({ freq: 987.77, dur: 0.07, type: 'square', vol: 0.12 });
        tone({ freq: 1318.51, dur: 0.14, type: 'square', vol: 0.12, delay: 0.07 });
      };
    })(),

    card: function () {
      // uplifting arpeggio chord (C5 E5 G5 C6)
      const notes = [523.25, 659.25, 783.99, 1046.5];
      for (let i = 0; i < notes.length; i++) {
        tone({ freq: notes[i], dur: 0.22, type: 'triangle', vol: 0.16, delay: i * 0.07 });
      }
      tone({ freq: 1046.5, dur: 0.4, type: 'sine', vol: 0.1, delay: 0.28 });
    },

    portal: function () {
      // shimmering rising sci-fi sweep
      tone({ freq: 300, slideTo: 1400, dur: 0.6, type: 'sine', vol: 0.16, attack: 0.05 });
      tone({ freq: 306, slideTo: 1420, dur: 0.6, type: 'sine', vol: 0.1, attack: 0.05 });
      tone({ freq: 600, slideTo: 2100, dur: 0.5, type: 'triangle', vol: 0.06, delay: 0.1 });
      noise({ freq: 3000, dur: 0.5, vol: 0.04, q: 2 });
    },

    hurt: function () {
      tone({ freq: 160, slideTo: 55, dur: 0.25, type: 'sawtooth', vol: 0.24 });
      noise({ freq: 400, dur: 0.12, vol: 0.12, filterType: 'lowpass' });
    },

    bossWarn: function () {
      // low double warning pulse
      tone({ freq: 92, dur: 0.18, type: 'square', vol: 0.22 });
      tone({ freq: 92, dur: 0.18, type: 'square', vol: 0.22, delay: 0.26 });
      tone({ freq: 46, dur: 0.4, type: 'sine', vol: 0.18 });
    },

    victory: function () {
      // triumphant 4-note fanfare (C5 E5 G5 C6)
      const seq = [
        { f: 523.25, d: 0.14 },
        { f: 659.25, d: 0.14 },
        { f: 783.99, d: 0.14 },
        { f: 1046.5, d: 0.5 }
      ];
      let t = 0;
      for (let i = 0; i < seq.length; i++) {
        tone({ freq: seq[i].f, dur: seq[i].d, type: 'triangle', vol: 0.2, delay: t });
        tone({ freq: seq[i].f / 2, dur: seq[i].d, type: 'sine', vol: 0.1, delay: t });
        t += 0.16;
      }
    },

    gameOver: function () {
      // descending 3-note tone (G4 -> Eb4 -> Bb3)
      tone({ freq: 392.0, dur: 0.28, type: 'triangle', vol: 0.2 });
      tone({ freq: 311.13, dur: 0.28, type: 'triangle', vol: 0.2, delay: 0.3 });
      tone({ freq: 233.08, dur: 0.6, type: 'triangle', vol: 0.22, delay: 0.6 });
    }
  };
})();
