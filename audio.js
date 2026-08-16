/* ============================================================================
 * audio.js — Tone.js ambience engine.
 *
 * Tone.js loads lazily from a CDN on first use so the boot sequence paints
 * fast. The machine never starts unmuted: the hum only begins after the
 * operator deliberately turns sound on, which also satisfies the browser's
 * autoplay rules.
 * ========================================================================== */
window.audio = (function () {
  "use strict";

  var TONE_CDN = "https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js";

  var T = null;
  var loadPromise = null;
  var master = null;
  var muted = true;
  var ambienceTimer = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = function () { resolve(); };
      el.onerror = function () { reject(new Error("failed to load " + src)); };
      document.head.appendChild(el);
    });
  }

  function ensureTone() {
    if (T) return Promise.resolve(T);
    if (window.Tone) { T = window.Tone; return Promise.resolve(T); }
    if (!loadPromise) {
      loadPromise = loadScript(TONE_CDN)
        .then(function () { T = window.Tone || null; return T; })
        .catch(function (err) {
          console.warn("[POST_MORTEM.SYS] audio unavailable:", err);
          return null;
        });
    }
    return loadPromise;
  }

  function buildAmbience() {
    if (!T || master) return;
    master = new T.Gain(muted ? 0 : 0.12).toDestination();

    // Two detuned low sines + a sub harmonic = a room-tone hum rather than a
    // musical note. A slow LFO drifts the filter so it never sits still.
    var filter = new T.Filter(180, "lowpass");
    var humA = new T.Oscillator(55, "sine");
    var humB = new T.Oscillator(55.6, "sine");
    var sub = new T.Oscillator(27.5, "sine");
    var fan = new T.Noise("brown");
    var fanGain = new T.Gain(0.06);
    var drift = new T.LFO(0.06, 110, 260);

    drift.connect(filter.frequency);
    humA.connect(filter);
    humB.connect(filter);
    sub.connect(filter);
    fan.connect(fanGain);
    fanGain.connect(filter);
    filter.connect(master);

    humA.start();
    humB.start();
    sub.start();
    fan.start();
    drift.start();

    scheduleAmbience();
  }

  function scheduleAmbience() {
    if (ambienceTimer != null) return;
    ambienceTimer = window.setInterval(function () {
      if (!muted) tick();
    }, 7000);
  }

  /** A short relay tick — the machine settling, not a melody. */
  function tick() {
    if (!T || !master || muted) return;
    var now = T.now();
    var osc = new T.Oscillator(1600, "square");
    var env = new T.Gain(0.0001);
    osc.connect(env);
    env.connect(master);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.04, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** A filtered noise burst used on the boot glitch moments. */
  function burst() {
    if (!T || !master || muted) return;
    var now = T.now();
    var noise = new T.Noise("white");
    var highpass = new T.Filter(500, "highpass");
    var env = new T.Gain(0.0001);
    noise.connect(highpass);
    highpass.connect(env);
    env.connect(master);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.12, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    noise.start(now);
    noise.stop(now + 0.16);
  }

  function start() {
    return ensureTone().then(function (lib) {
      if (!lib) return;
      T = lib;
      if (!master) {
        return Promise.resolve(lib.start()).catch(function () {}).then(buildAmbience);
      }
      scheduleAmbience();
    });
  }

  return {
    /** Kick off the CDN load early so the first gesture can resume in time. */
    preload: function () { ensureTone(); },

    /** Resume the audio context; must be called from a user gesture. */
    unlock: function () {
      if (!T) return;
      try { T.start(); } catch (e) { /* resumed on a later gesture */ }
    },

    /** Begin the hum. Safe to call repeatedly; only the first call does work. */
    start: start,

    /** Mute or unmute. Unmuting starts the engine if it hasn't run yet. */
    setMuted: function (next) {
      muted = next;
      if (master) {
        master.gain.rampTo(next ? 0 : 0.12, 0.08);
      } else if (!next) {
        start();
      }
    },

    isMuted: function () { return muted; },

    /** Relay tick, played whenever a terminal command runs. */
    tick: tick,

    /** Noise burst, played on the boot glitch moments. */
    burst: burst,

    /** Silence the hum and stop the periodic relay. */
    stop: function () {
      if (ambienceTimer != null) { window.clearInterval(ambienceTimer); ambienceTimer = null; }
      if (master) master.gain.rampTo(0, 0.05);
    },
  };
})();
