/* ============================================================================
 * app.js — boot playback, CRT glitch FX, view switching, terminal input.
 * Reads copy from window.SITE, commands from window.Terminal, sound from
 * window.audio. This is the only file that touches the DOM.
 * ========================================================================== */
(function () {
  "use strict";

  var SITE = window.SITE;
  var CommandRegistry = window.Terminal;
  var audioEngine = window.audio;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var root = document.getElementById("crt-root");
  var screen = document.getElementById("crt-screen");

  var bootView = document.getElementById("boot-view");
  var bootLog = document.getElementById("boot-log");
  var bootCaret = document.getElementById("boot-caret");
  var bootHint = document.getElementById("boot-hint");

  var terminalView = document.getElementById("terminal-view");
  var output = document.getElementById("output");
  var form = document.getElementById("prompt-form");
  var input = document.getElementById("terminal-input");
  var promptLabel = document.getElementById("prompt-label");

  var soundBtn = document.getElementById("sound-toggle");
  var themeBtn = document.getElementById("theme-toggle");
  var skipBtn = document.getElementById("skip-boot");

  var THEME_IDS = SITE.themes.map(function (th) { return th.id; });

  var phase = "boot"; // "boot" | "terminal"
  var theme = "green";
  var soundOn = false;

  var bootTimers = [];
  var bootCancelled = false;
  var glitchTimer = null;

  var history = [];
  var historyIndex = -1;

  /* ------------------------------------------------------------ utilities */
  function jitter(base) {
    if (base <= 0) return 0;
    return base + Math.random() * base * 0.6;
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      var id = window.setTimeout(resolve, ms);
      bootTimers.push(id);
    });
  }

  function clearBootTimers() {
    bootTimers.forEach(function (id) { window.clearTimeout(id); });
    bootTimers = [];
  }

  /* ---------------------------------------------------------------- HUD */
  function setTheme(id) {
    theme = id;
    root.setAttribute("data-theme", id);
    var label = (SITE.themes.filter(function (th) { return th.id === id; })[0] || {}).label || "GREEN";
    themeBtn.textContent = "THEME: " + label;
  }
  function cycleTheme() {
    var idx = THEME_IDS.indexOf(theme);
    var next = THEME_IDS[(idx + 1) % THEME_IDS.length];
    setTheme(next);
    return next;
  }

  function setSoundOn(v) {
    soundOn = v;
    soundBtn.textContent = "SOUND: " + (v ? "ON" : "OFF");
    soundBtn.setAttribute("aria-pressed", v ? "true" : "false");
  }
  function toggleSound() {
    var next = !soundOn;
    setSoundOn(next);
    audioEngine.setMuted(!next);
    return next;
  }

  /** Brief full-screen horizontal displacement + RGB split for glitch beats. */
  function triggerScreenGlitch() {
    if (reduced) return;
    root.classList.remove("crt-glitch");
    void root.offsetWidth; // restart the animation
    root.classList.add("crt-glitch");
    if (glitchTimer != null) window.clearTimeout(glitchTimer);
    glitchTimer = window.setTimeout(function () {
      root.classList.remove("crt-glitch");
    }, 360);
  }

  /* --------------------------------------------------------- view switch
   * Only one view is ever display:flex + interactive at a time, so a
   * fading-out layer can never intercept a click meant for the other. */
  function showBootView() {
    terminalView.classList.remove("visible");
    terminalView.style.display = "none";
    bootHint.hidden = false;
    skipBtn.hidden = false;
    bootView.style.display = "flex";
    void bootView.offsetWidth;
    bootView.classList.add("visible");
  }

  function showTerminalView() {
    bootView.classList.remove("visible");
    bootView.style.display = "none";
    bootHint.hidden = true;
    skipBtn.hidden = true;
    terminalView.style.display = "flex";
    void terminalView.offsetWidth;
    terminalView.classList.add("visible");
    input.focus();
  }

  /* ------------------------------------------------------------ boot log */
  function appendBootLine(kind, text) {
    var d = document.createElement("div");
    d.className = "boot-line line-" + kind;
    d.textContent = text || "\u00A0";
    bootLog.insertBefore(d, bootCaret);
    bootView.scrollTop = bootView.scrollHeight;
    return d;
  }
  function setBootLine(el, kind, text) {
    el.className = "boot-line line-" + kind;
    el.textContent = text || "\u00A0";
    bootView.scrollTop = bootView.scrollHeight;
  }

  function typeText(el, text, kind) {
    return new Promise(function (resolve) {
      var chars = Array.from(text);
      var acc = "";
      var i = 0;
      function step() {
        if (bootCancelled) return resolve();
        if (i >= chars.length) return resolve();
        acc += chars[i++];
        setBootLine(el, kind, acc);
        bootTimers.push(window.setTimeout(step, 7 + Math.random() * 26));
      }
      step();
    });
  }

  function runBoot() {
    bootCancelled = false;
    clearBootTimers();
    bootLog.innerHTML = "";
    bootLog.appendChild(bootCaret);

    var steps = SITE.bootScript;
    var i = 0;

    function next() {
      if (bootCancelled) return;
      if (i >= steps.length) return finishBoot();
      var step = steps[i++];

      if (step.type === "pause") {
        sleep(step.ms).then(function () { if (!bootCancelled) next(); });
        return;
      }

      sleep(reduced ? 0 : jitter(step.wait || 0)).then(function () {
        if (bootCancelled) return;

        if (step.type === "line") {
          var el = appendBootLine(step.kind, "");
          if (reduced) { setBootLine(el, step.kind, step.text); next(); }
          else typeText(el, step.text, step.kind).then(function () { if (!bootCancelled) next(); });
        } else if (step.type === "burst") {
          appendBootLine(step.kind, step.text);
          next();
        } else if (step.type === "glitch") {
          var gEl = appendBootLine("glitch", step.corrupt);
          triggerScreenGlitch();
          audioEngine.burst();
          sleep(reduced ? 40 : 480).then(function () {
            if (bootCancelled) return;
            setBootLine(gEl, "resolved", step.text);
            next();
          });
        } else {
          next();
        }
      });
    }
    next();
  }

  function finishBoot() {
    sleep(reduced ? 40 : 520).then(function () {
      if (!bootCancelled) enterTerminal(SITE.welcome);
    });
  }

  function skipBoot() {
    if (phase !== "boot") return;
    bootCancelled = true;
    clearBootTimers();
    enterTerminal(SITE.skipped);
  }

  function replayBoot() {
    phase = "boot";
    showBootView();
    runBoot();
  }

  /* -------------------------------------------------------------- output */
  function renderEntry(entry) {
    var d = document.createElement("div");
    if (entry.kind === "command") {
      d.className = "entry command-line";
      var promptSpan = document.createElement("span");
      promptSpan.className = "prompt";
      promptSpan.textContent = SITE.prompt;
      d.appendChild(promptSpan);
      d.appendChild(document.createTextNode(" " + entry.text));
    } else if (entry.kind === "link") {
      d.className = "entry entry-link";
      var a = document.createElement("a");
      a.href = entry.href;
      a.textContent = entry.text;
      if (/^https?:/i.test(entry.href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      d.appendChild(a);
    } else if (entry.kind === "blank") {
      d.className = "entry entry-blank";
      d.textContent = "\u00A0";
    } else if (entry.kind === "divider") {
      d.className = "entry entry-divider";
      d.textContent = entry.text;
    } else {
      d.className = "entry tone-" + (entry.tone || "text");
      d.textContent = entry.text;
    }
    output.appendChild(d);
    output.scrollTop = output.scrollHeight;
    return d;
  }

  function enterTerminal(banner) {
    phase = "terminal";
    output.innerHTML = "";
    banner.forEach(renderEntry);
    showTerminalView();
  }

  var commandCtx = {
    openUrl: function (href) { window.open(href, "_blank", "noopener,noreferrer"); },
    cycleTheme: cycleTheme,
    toggleSound: toggleSound,
  };

  function runCommand(raw) {
    var result = CommandRegistry.execute(raw, commandCtx);

    if (result.replayBoot) {
      renderEntry({ kind: "command", text: raw });
      window.setTimeout(replayBoot, 350);
      return;
    }

    if (result.clear) output.innerHTML = "";
    renderEntry({ kind: "command", text: raw });
    result.entries.forEach(renderEntry);
    audioEngine.tick();
  }

  /* --------------------------------------------------------------- input */
  function completeInput() {
    var val = input.value.replace(/^\s+/, "");
    if (!val) return;
    var matches = CommandRegistry.COMMAND_NAMES.filter(function (c) { return c.indexOf(val) === 0; });
    if (matches.length === 1) {
      input.value = matches[0] + " ";
    } else if (matches.length > 1) {
      var prefix = matches[0];
      matches.forEach(function (m) {
        while (prefix && m.indexOf(prefix) !== 0) prefix = prefix.slice(0, -1);
      });
      if (prefix !== val) input.value = prefix;
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = input.value;
    input.value = "";
    if (!raw.trim()) return;
    history.push(raw);
    historyIndex = history.length;
    runCommand(raw);
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex >= history.length - 1) {
        historyIndex = history.length;
        input.value = "";
      } else {
        historyIndex += 1;
        input.value = history[historyIndex];
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      completeInput();
    }
  });

  // Click anywhere on the screen (but not links/buttons) refocuses the input —
  // only while the terminal is the active, interactive view.
  screen.addEventListener("click", function (e) {
    if (phase !== "terminal") return;
    var target = e.target;
    if (target.closest && target.closest("a, button")) return;
    input.focus();
  });

  // Any key press skips the boot; the SKIP button does the same for touch.
  document.addEventListener("keydown", function (e) {
    if (phase === "boot" && !e.repeat) skipBoot();
  });
  skipBtn.addEventListener("click", function (e) { e.stopPropagation(); skipBoot(); });
  soundBtn.addEventListener("click", function (e) { e.stopPropagation(); toggleSound(); });
  themeBtn.addEventListener("click", function (e) { e.stopPropagation(); cycleTheme(); });

  // Pre-warm Tone.js and resume the audio context on the first gesture so
  // turning the hum on later is instant and never blocked by the browser.
  audioEngine.preload();
  function unlock() { audioEngine.unlock(); }
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });

  /* ----------------------------------------------------------------- init */
  promptLabel.textContent = SITE.prompt;
  setTheme("green");
  setSoundOn(false);
  showBootView();
  runBoot();
})();
