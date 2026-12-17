/* Shared helpers for the three career activities (Values, Interests & Skills, Work Preferences).

   PRIVACY: nothing here stores or sends anything. No cookies, no localStorage, no analytics, no network
   requests. Everything a student picks lives in memory and is gone when the page closes.

   What's in here:
   - Kit.t / Kit.applyContent   wording lookup from js/content.js (one file per activity, ready for French)
   - Kit.show                   screen changes with focus and screen-reader announcements
   - Kit.sound                  short interface sounds made in the browser (no audio files), off until chosen
   - Kit.narration              play / pause for the optional intro voiceover
   - Kit.stage3d                loads the local three.js bundle only when the device can run it
   - Kit.tween                  small animation helper that respects reduced motion
   - Kit.print / Kit.complete   print or save as PDF, and the hook for SCORM / LRS completion later
   URL switches for testing: ?no3d=1 (2D version), ?motion=reduce, ?sound=on, ?review=1 (shows DRAFT tags), ?qa=1 */

(function () {
  "use strict";

  var Kit = {};
  var C = window.ACTIVITY_CONTENT || {};
  var docEl = document.documentElement;

  /* ---------- URL switches ---------- */
  var params = {};
  (window.location.search || "").replace(/^\?/, "").split("&").forEach(function (p) {
    if (!p) return;
    var kv = p.split("=");
    params[decodeURIComponent(kv[0])] = kv.length > 1 ? decodeURIComponent(kv[1]) : "1";
  });
  Kit.flag = function (k) { return params[k]; };

  /* ---------- Preferences (in memory only) ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  Kit.prefs = {
    captions: params.sound !== "on",
    sound: params.sound === "on",
    music: params.music !== "off",       // only heard when sound is on
    reduceMotion: params.motion === "reduce" ? true : (params.motion === "full" ? false : !!(mq && mq.matches))
  };
  var prefListeners = [];
  Kit.onPref = function (fn) { prefListeners.push(fn); };
  function prefsChanged() {
    docEl.setAttribute("data-motion", Kit.prefs.reduceMotion ? "reduce" : "full");
    prefListeners.forEach(function (fn) { try { fn(Kit.prefs); } catch (e) { /* keep going */ } });
    syncToggles();
  }
  Kit.setPref = function (k, v) { Kit.prefs[k] = v; prefsChanged(); };
  Kit.motionOK = function () { return !Kit.prefs.reduceMotion; };
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function (e) { if (!params.motion) Kit.setPref("reduceMotion", e.matches); });
  }
  if (params.review) docEl.setAttribute("data-review", "1");

  /* ---------- Wording ---------- */
  Kit.get = function (path) {
    return String(path).split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, C);
  };
  Kit.fill = function (str, vars) {
    return String(str == null ? "" : str).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  };
  Kit.t = function (path, vars) {
    var v = Kit.get(path);
    if (v == null) { if (params.qa) console.warn("Missing wording: " + path); return ""; }
    return vars ? Kit.fill(v, vars) : v;
  };
  /* data-k="path" fills text, data-k-label="path" fills aria-label, data-list="path" fills <li> items */
  Kit.applyContent = function (root) {
    root = root || document;
    root.querySelectorAll("[data-k]").forEach(function (n) {
      var v = Kit.get(n.getAttribute("data-k"));
      if (typeof v === "string") n.textContent = v;
    });
    root.querySelectorAll("[data-k-label]").forEach(function (n) {
      var v = Kit.get(n.getAttribute("data-k-label"));
      if (typeof v === "string") n.setAttribute("aria-label", v);
    });
    root.querySelectorAll("[data-k-alt]").forEach(function (n) {
      var v = Kit.get(n.getAttribute("data-k-alt"));
      if (typeof v === "string") n.setAttribute("alt", v);
    });
    root.querySelectorAll("[data-k-href]").forEach(function (n) {
      var v = Kit.get(n.getAttribute("data-k-href"));
      if (typeof v === "string") n.setAttribute("href", v);
    });
    root.querySelectorAll("[data-list]").forEach(function (n) {
      n.textContent = "";
      (Kit.get(n.getAttribute("data-list")) || []).forEach(function (t) { n.appendChild(Kit.el("li", null, t)); });
    });
    if (C.lang) docEl.setAttribute("lang", C.lang);
    if (C.meta && C.meta.pageTitle) document.title = C.meta.pageTitle;
  };

  /* ---------- DOM helpers ---------- */
  Kit.$ = function (id) { return document.getElementById(id); };
  Kit.el = function (tag, attrs, children) {
    var n = document.createElement(tag);
    if (typeof attrs === "string") { n.className = attrs; }
    else if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k === "html") n.innerHTML = v;            // only ever used with our own static markup
        else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : v);
      });
    }
    if (children != null) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null || c === false) return;
        n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    }
    return n;
  };
  /* Small inline SVG helper (icons and charts are drawn in code, so nothing is fetched). */
  Kit.svg = function (tag, attrs, children) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    if (children != null) (Array.isArray(children) ? children : [children]).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  };

  /* ---------- Screen reader announcements ---------- */
  Kit.announce = function (msg) {
    var a = Kit.$("announcer");
    if (!a) return;
    a.textContent = "";
    window.setTimeout(function () { a.textContent = msg; }, 80);
  };

  /* ---------- Screens ---------- */
  var currentScreen = null;
  Kit.screen = function () { return currentScreen; };
  Kit.show = function (id, opts) {
    opts = opts || {};
    var next = Kit.$(id);
    if (!next) return;
    document.querySelectorAll("main > .screen").forEach(function (s) {
      s.hidden = s !== next;
      s.classList.remove("is-entering");
    });
    currentScreen = id;
    void next.offsetWidth;                       // restart the entrance animation
    next.classList.add("is-entering");
    if (!opts.keepScroll) window.scrollTo(0, 0);
    var target = opts.focus ? (typeof opts.focus === "string" ? Kit.$(opts.focus) : opts.focus) : next.querySelector("h1, h2");
    if (target) {
      if (!target.hasAttribute("tabindex") && !/^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) target.setAttribute("tabindex", "-1");
      try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
    }
    if (opts.announce) Kit.announce(opts.announce);
    screenAudio(next);
    if (Kit.onScreen) Kit.onScreen(id);
  };

  /* ---------- Sound ----------
     Three layers, all off until the student picks "Start with sound" (or turns Sound on):
       effects  a small synth, no audio files
       host     short voice clips in audio/host/, each one reading text that is on the screen (so the screen is the transcript)
       music    one quiet loop, played at the cover, the section cards, the reveals and the start of the results,
                and silent while there is something to read and choose
     Meaning is never carried by sound alone. */
  var actx = null, master = null;
  function ensureAudio() {
    if (actx) { if (actx.state === "suspended") actx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.22;
      master.connect(actx.destination);
      return true;
    } catch (e) { actx = null; return false; }
  }
  /* A soft mallet note: sine + a quiet octave, quick attack, smooth decay. */
  function note(freq, when, dur, vol, type) {
    var t0 = actx.currentTime + (when || 0);
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol == null ? 0.5 : vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.35));
    g.connect(master);
    var o = actx.createOscillator();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    o.connect(g); o.start(t0); o.stop(t0 + (dur || 0.35) + 0.05);
    var o2 = actx.createOscillator(), g2 = actx.createGain();
    o2.type = "triangle"; o2.frequency.setValueAtTime(freq * 2, t0);
    g2.gain.value = 0.18; o2.connect(g2); g2.connect(g);
    o2.start(t0); o2.stop(t0 + (dur || 0.35) + 0.05);
  }
  var SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C major pentatonic
  Kit.sound = {
    unlock: function () { if (Kit.prefs.sound) ensureAudio(); },
    /* name: tap | pick | back | round | reveal | grow | sort | done.  step (0..1) raises the pitch as the student gets further. */
    play: function (name, step) {
      if (!Kit.prefs.sound || !ensureAudio()) return;
      var i = Math.max(0, Math.min(SCALE.length - 1, Math.round((step || 0) * (SCALE.length - 4))));
      try {
        if (name === "tap") note(SCALE[2], 0, 0.12, 0.25);
        else if (name === "pick") { note(SCALE[i], 0, 0.3, 0.5); note(SCALE[i + 2], 0.07, 0.4, 0.4); }
        else if (name === "grow") note(SCALE[i + 1], 0, 0.28, 0.4);
        else if (name === "back") { note(SCALE[3], 0, 0.15, 0.3); note(SCALE[1], 0.08, 0.22, 0.3); }
        else if (name === "sort") { note(SCALE[4], 0, 0.14, 0.35); note(SCALE[6], 0.06, 0.2, 0.3); }
        else if (name === "round") { [0, 2, 4].forEach(function (k, n) { note(SCALE[k + 2], n * 0.09, 0.45, 0.4); }); }
        else if (name === "reveal") { [0, 2, 3, 5, 7].forEach(function (k, n) { note(SCALE[k + 1], n * 0.11, 0.9, 0.42); }); }
        else if (name === "done") { [5, 7, 8].forEach(function (k, n) { note(SCALE[k], n * 0.1, 0.7, 0.38); }); }
      } catch (e) { /* sound is a bonus, never a blocker */ }
    }
  };

  /* ---------- Header buttons: Sound and Motion ---------- */
  function syncToggles() {
    var s = Kit.$("toggle-sound"), m = Kit.$("toggle-motion");
    var mu = Kit.$("toggle-music");
    if (s) { s.setAttribute("aria-pressed", String(!!Kit.prefs.sound)); }
    if (m) { m.setAttribute("aria-pressed", String(!!Kit.prefs.reduceMotion)); }
    if (mu) { mu.setAttribute("aria-pressed", String(!!Kit.prefs.music && !!Kit.prefs.sound)); mu.hidden = !(C.music && C.music.src); mu.disabled = !Kit.prefs.sound; }
    document.querySelectorAll("[data-sound-choice]").forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.getAttribute("data-sound-choice") === "on") === !!Kit.prefs.sound));
    });
  }
  function wireToggles() {
    var s = Kit.$("toggle-sound"), m = Kit.$("toggle-motion");
    if (s) s.addEventListener("click", function () {
      Kit.setPref("sound", !Kit.prefs.sound);
      if (Kit.prefs.sound) { ensureAudio(); Kit.sound.play("tap"); } else { Kit.host.stop(); }
      Kit.music.sync();
      Kit.announce(Kit.t(Kit.prefs.sound ? "common.soundOnMsg" : "common.soundOffMsg"));
    });
    var mu = Kit.$("toggle-music");
    if (mu) mu.addEventListener("click", function () {
      Kit.setPref("music", !Kit.prefs.music);
      Kit.music.sync();
      Kit.announce(Kit.t(Kit.prefs.music ? "common.musicOnMsg" : "common.musicOffMsg"));
    });
    if (m) m.addEventListener("click", function () {
      Kit.setPref("reduceMotion", !Kit.prefs.reduceMotion);
      Kit.announce(Kit.t(Kit.prefs.reduceMotion ? "common.motionOffMsg" : "common.motionOnMsg"));
    });
    document.querySelectorAll("[data-sound-choice]").forEach(function (b) {
      b.addEventListener("click", function () {
        Kit.setPref("sound", b.getAttribute("data-sound-choice") === "on");
        if (Kit.prefs.sound) { ensureAudio(); Kit.sound.play("pick", 0.3); } else { Kit.host.stop(); }
        Kit.music.sync();
      });
    });
  }

  /* ---------- Host voice ----------
     Kit.host.say("intro") plays audio/host/intro.mp3 if sound is on and the clip is listed in content.host.clips.
     Every clip reads text that is on the screen at that moment. One clip at a time; a new screen stops the last one. */
  var hostAudio = null, hostTimer = null, narrBtn = null, narrKey = null;
  function hostDone() {
    if (hostTimer) { window.clearTimeout(hostTimer); hostTimer = null; }
    if (hostAudio) { try { hostAudio.pause(); } catch (e) { /* ignore */ } hostAudio = null; }
    setNarr(false);
    Kit.music.duck(false);
  }
  Kit.host = {
    has: function (key) { var h = C.host; return !!(h && h.clips && h.clips.indexOf(key) >= 0); },
    playing: function () { return !!hostAudio; },
    say: function (key, opts) {
      opts = opts || {};
      hostDone();
      if (!Kit.prefs.sound || !Kit.host.has(key)) return false;
      var a = new Audio();
      a.preload = "auto";
      a.src = (C.host.path || "audio/host/") + key + ".mp3";
      hostAudio = a;
      var end = function () { if (hostAudio === a) hostDone(); };
      if (opts.start) a.addEventListener("playing", opts.start, { once: true });
      if (opts.done) a.addEventListener("ended", function () {
        if (hostAudio === a) { hostDone(); opts.done(); }
      });
      if (opts.fail) {
        var finish = end;
        end = function () { if (hostAudio === a) { finish(); opts.fail(); } };
      }
      a.addEventListener("ended", end);
      a.addEventListener("error", end);
      Kit.music.duck(true);
      if (narrKey === key) setNarr(true);
      hostTimer = window.setTimeout(function () {
        hostTimer = null;
        var pr = a.play();
        if (pr && pr.catch) pr.catch(end);
      }, opts.delay == null ? 350 : opts.delay);
      return true;
    },
    stop: hostDone
  };
  /* The "Listen" button on the intro: plays the intro clip again, or stops it. Pressing it turns sound on. */
  Kit.narration = {
    init: function (btnId, key) {
      narrBtn = Kit.$(btnId); narrKey = key;
      if (!narrBtn) return;
      if (!Kit.host.has(key)) { narrBtn.hidden = true; return; }
      narrBtn.addEventListener("click", function () {
        if (Kit.host.playing()) { hostDone(); return; }
        if (!Kit.prefs.sound) { Kit.setPref("sound", true); ensureAudio(); Kit.music.sync(); }
        Kit.host.say(key, { delay: 0 });
      });
      setNarr(false);
    },
    stop: hostDone
  };
  function setNarr(playing) {
    if (!narrBtn) return;
    narrBtn.setAttribute("aria-pressed", String(playing));
    var lab = narrBtn.querySelector("[data-label]");
    if (lab) lab.textContent = Kit.t(playing ? "common.listenPause" : "common.listen");
  }

  /* ---------- Music ----------
     content.music = { src: "audio/music.mp3" }. Levels: "off", "low", "full". A screen sets its level with
     data-music="low" on its <section>; data-music-for="20" lets it fade out again after that many seconds. */
  var mus = null, musWant = "off", musDuck = false, musFade = null, musTimer = null, musFixedVolume = false;
  var MUS = { off: 0, low: 0.2, full: 0.42 };
  function musTarget() {
    if (!Kit.prefs.sound || !Kit.prefs.music || !(C.music && C.music.src) || document.hidden) return 0;
    return (MUS[musWant] || 0) * (musDuck ? 0.4 : 1);
  }
  function musApply() {
    var target = musTarget();
    if (target > 0 && !mus) {
      mus = new Audio(); mus.loop = true; mus.preload = "auto"; mus.src = C.music.src;
      mus.volume = 0.3; musFixedVolume = mus.volume !== 0.3;      // some phones don't let a page set the volume
      mus.volume = 0;
      mus.addEventListener("error", function () { mus = null; });
    }
    if (!mus) return;
    if (musFade) { window.clearInterval(musFade); musFade = null; }
    if (musFixedVolume) {                                         // no fades there: just play or pause
      if (target > 0) { var p0 = mus.play(); if (p0 && p0.catch) p0.catch(function () {}); } else mus.pause();
      return;
    }
    if (target > 0 && mus.paused) { var p1 = mus.play(); if (p1 && p1.catch) p1.catch(function () {}); }
    var m = mus;
    musFade = window.setInterval(function () {
      var d = target - m.volume;
      if (Math.abs(d) < 0.02) {
        m.volume = target; window.clearInterval(musFade); musFade = null;
        if (target === 0) m.pause();
      } else m.volume = Math.max(0, Math.min(1, m.volume + (d > 0 ? 0.02 : -0.03)));
    }, 40);
  }
  Kit.music = {
    set: function (level, seconds) {
      musWant = MUS[level] == null ? "off" : level;
      if (musTimer) { window.clearTimeout(musTimer); musTimer = null; }
      if (seconds) musTimer = window.setTimeout(function () { musTimer = null; musWant = "off"; musApply(); }, seconds * 1000);
      musApply();
    },
    duck: function (on) { musDuck = !!on; musApply(); },
    sync: musApply
  };
  document.addEventListener("visibilitychange", function () { musApply(); if (document.hidden) hostDone(); });

  /* Called by Kit.show for every screen: stop the last clip, set the music, say this screen's line (data-host). */
  function screenAudio(sec) {
    Kit.beats.stop();
    hostDone();
    if (sec.classList.contains("is-cover")) { Kit.music.set("off"); return; }
    Kit.music.set(sec.getAttribute("data-music") || "off", parseFloat(sec.getAttribute("data-music-for")) || 0);
    var key = sec.getAttribute("data-host");
    if (sec.hasAttribute("data-beats") && key && C.beats && C.beats[key]) {
      Kit.beats.run(C.beats[key], {
        caption: sec.querySelector(".caption-line"),
        duplicate: function () { return sec.hasAttribute("data-caption-duplicate"); }
      });
      return;
    }
    if (key) Kit.host.say(key);
  }

  /* ---------- The cover: "Start with sound" / "Start without sound" ----------
     The first screen opens as a cover (class "is-cover"): title, picture and the two buttons.
     Picking one sets the sound choice and shows the rest of that screen. Nothing plays before that. */
  function wireCover() {
    var sec = document.querySelector("main > .screen.is-cover");
    if (!sec) return;
    sec.querySelectorAll("[data-cover]").forEach(function (b) {
      b.addEventListener("click", function () {
        var on = b.getAttribute("data-cover") === "sound";
        Kit.setPref("sound", on);
        if (on) { ensureAudio(); Kit.sound.play("reveal"); }
        sec.classList.remove("is-cover");
        void sec.offsetWidth;
        sec.classList.remove("is-entering"); void sec.offsetWidth; sec.classList.add("is-entering");
        var h = sec.querySelector("h1");
        if (h) { h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
        window.scrollTo(0, 0);
        Kit.announce(Kit.t(on ? "common.soundOnMsg" : "common.soundOffMsg"));
        screenAudio(sec);
        if (Kit.onCover) Kit.onCover(on);
      });
    });
  }

  /* ---------- Tween ---------- */
  var EASE = {
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    inOut: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    back: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    linear: function (t) { return t; }
  };
  Kit.ease = EASE;
  /* Kit.tween({ms, ease, delay, update(k), done()}) -> {cancel()}.  With reduced motion it jumps to the end. */
  Kit.tween = function (o) {
    var cancelled = false, raf = 0, start = 0;
    var ease = typeof o.ease === "function" ? o.ease : (EASE[o.ease] || EASE.out);
    if (!Kit.motionOK() || !(o.ms > 0)) {
      if (o.update) o.update(1);
      if (o.done) o.done();
      return { cancel: function () {} };
    }
    function frame(now) {
      if (cancelled) return;
      if (!start) start = now + (o.delay || 0);
      var t = Math.max(0, Math.min(1, (now - start) / o.ms));
      if (now >= start && o.update) o.update(ease(t));
      if (t < 1) raf = window.requestAnimationFrame(frame);
      else if (o.done) o.done();
    }
    raf = window.requestAnimationFrame(frame);
    return { cancel: function () { cancelled = true; window.cancelAnimationFrame(raf); } };
  };
  Kit.wait = function (ms) {
    return new Promise(function (res) { window.setTimeout(res, Kit.motionOK() ? ms : Math.min(ms, 60)); });
  };

  /* ---------- 3D stage ----------
     Kit.stage3d(hostEl, build) loads vendor/three.bundle.js (three.js r169, MIT, bundled locally) only when:
       - the page wasn't opened with ?no3d=1, and
       - the device gives us WebGL without a "major performance caveat" (so no slow software rendering).
     If any of that fails, the 2D version already in the page stays, and the activity works the same.
     The scene draws only when something changes (no endless render loop), which keeps school Chromebooks cool. */
  var threeLoading = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threeLoading) return threeLoading;
    threeLoading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "vendor/three.bundle.js";
      s.onload = function () { window.THREE ? res(window.THREE) : rej(new Error("three missing")); };
      s.onerror = function () { rej(new Error("three failed to load")); };
      document.head.appendChild(s);
    });
    return threeLoading;
  }
  Kit.canWebGL = function () {
    if (params.no3d) return false;
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) || c.getContext("webgl", { failIfMajorPerformanceCaveat: true });
      return !!gl;
    } catch (e) { return false; }
  };
  /* Returns a promise for a stage object, or null when 3D isn't available. */
  Kit.stage3d = function (host, opts) {
    opts = opts || {};
    if (!host || !Kit.canWebGL()) return Promise.resolve(null);
    return loadThree().then(function (THREE) {
      var canvas = host.querySelector("canvas") || host.insertBefore(document.createElement("canvas"), host.firstChild);
      canvas.setAttribute("aria-hidden", "true");      // the same information is always in the page as text
      var renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: false });
      } catch (e) { return null; }
      var lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
      var maxDpr = lowMem ? 1.25 : 1.75;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      if (opts.shadows !== false) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(opts.fov || 32, 1, 0.1, 200);
      var stage = {
        THREE: THREE, renderer: renderer, scene: scene, camera: camera, canvas: canvas, host: host,
        lowPower: !!lowMem, _dirty: true, _anims: 0, _raf: 0, _dead: false, onFrame: null
      };
      function size() {
        var w = host.clientWidth || 300, h = host.clientHeight || 200;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (stage.onResize) stage.onResize(w, h);
        stage.render();
      }
      /* Draw on demand. stage.render() asks for one frame; stage.animate(true/false) keeps frames coming during a tween. */
      var last = 0, slowFrames = 0;
      function loop(now) {
        stage._raf = 0;
        if (stage._dead) return;
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        if (stage.onFrame) stage.onFrame(dt, now / 1000);
        renderer.render(scene, camera);
        stage._dirty = false;
        if (stage._anims > 0) {
          /* If the device can't keep up, drop shadows and resolution once instead of stuttering. */
          if (dt > 0.045) { slowFrames++; } else if (slowFrames > 0) { slowFrames--; }
          if (slowFrames > 25 && !stage.lowPower) {
            stage.lowPower = true; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1);
            scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
            size();
          }
          stage._raf = window.requestAnimationFrame(loop);
        } else { last = 0; }
      }
      stage.render = function () { stage._dirty = true; if (!stage._raf && !stage._dead && !document.hidden) stage._raf = window.requestAnimationFrame(loop); };
      stage.animate = function (on) { stage._anims = Math.max(0, stage._anims + (on ? 1 : -1)); stage.render(); };
      /* stage.tween wraps Kit.tween and keeps the scene drawing while it runs. */
      stage.tween = function (o) {
        stage.animate(true);
        var done = o.done;
        o.done = function () { stage.animate(false); if (done) done(); stage.render(); };
        var t = Kit.tween(o);
        return { cancel: function () { t.cancel(); stage.animate(false); } };
      };
      stage.snapshot = function () {
        try { renderer.render(scene, camera); return canvas.toDataURL("image/png"); } catch (e) { return null; }
      };
      stage.dispose = function () {
        stage._dead = true; window.cancelAnimationFrame(stage._raf);
        if (ro) ro.disconnect();
        renderer.dispose();
      };
      var ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(size); ro.observe(host); }
      else window.addEventListener("resize", size);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) stage.render(); });
      canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); host.classList.remove("is-3d"); stage._dead = true; });
      host.classList.add("is-3d");
      size();
      return stage;
    }).catch(function () { return null; });
  };

  /* Drag (or arrow keys on the page's own Turn buttons) to turn a 3D object. Optional and decorative. */
  Kit.dragRotate = function (stage, target, opts) {
    opts = opts || {};
    if (opts.returnToRest) return turnAndReturn(stage, target, opts);
    var down = false, lastX = 0, moved = 0;
    var c = stage.canvas;
    c.style.cursor = "grab";
    c.addEventListener("pointerdown", function (e) { down = true; lastX = e.clientX; moved = 0; c.style.cursor = "grabbing"; });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      if (e.pointerType === "mouse" && !(e.buttons & 1)) { down = false; c.style.cursor = "grab"; return; }
      var dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
      target.rotation.y += dx * 0.01;
      if (opts.onTurn) opts.onTurn();
      stage.render();
    });
    function up() { down = false; c.style.cursor = "grab"; }
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  /* ---------- Confetti (once, when results arrive) ---------- */
  Kit.confetti = function () {
    if (!Kit.motionOK()) return;
    var region = arguments[0] && arguments[0].region;
    var colours = ["#E3E24F", "#00C0CA", "#BBD153", "#C2EDF0", "#8FC440", "#99D9DF"];
    var box = Kit.el("div", { class: "confetti", "aria-hidden": "true" });
    for (var i = 0; i < 46; i++) {
      var p = document.createElement("i");
      p.style.left = (Math.random() * 100) + "%";
      p.style.setProperty("--c", colours[i % colours.length]);
      p.style.setProperty("--d", (1.8 + Math.random() * 1.4) + "s");
      p.style.setProperty("--delay", (Math.random() * 0.5) + "s");
      p.style.setProperty("--dx", ((Math.random() - 0.5) * 240) + "px");
      p.style.setProperty("--rot", (360 + Math.random() * 720) + "deg");
      box.appendChild(p);
    }
    if (region) {
      box.classList.add("short-burst");
      region.appendChild(box);
      window.setTimeout(function () { box.remove(); }, 1750);
      return;
    }
    document.body.appendChild(box);
    window.setTimeout(function () { box.remove(); }, 4200);
  };

  /* ---------- Print / save as PDF ---------- */
  var beforePrint = [];
  Kit.onBeforePrint = function (fn) { beforePrint.push(fn); };
  window.addEventListener("beforeprint", function () { beforePrint.forEach(function (fn) { try { fn(); } catch (e) { /* print anyway */ } }); });
  Kit.print = function () {
    beforePrint.forEach(function (fn) { try { fn(); } catch (e) { /* print anyway */ } });
    window.print();
  };
  Kit.today = function () {
    try { return new Date().toLocaleDateString(C.lang === "fr" ? "fr-CA" : "en-CA", { year: "numeric", month: "long", day: "numeric" }); }
    catch (e) { return ""; }
  };

  /* ---------- Completion hook (for SCORM or an LRS later; not wired up) ----------
     When a student reaches their results, the activity calls Kit.complete({activity, ...}).
     Right now that only fires a browser event on this page. Nothing leaves the device.
     To report completion from a SCORM package later, add a script that listens for it:
         window.addEventListener("ja-activity-complete", function (e) { // e.detail.activity
             // call LMSSetValue("cmi.core.lesson_status", "completed") or send an xAPI "completed" statement here
         });
     Keep the student's answers out of anything that gets sent, unless JA decides otherwise. */
  var completed = false;
  Kit.complete = function (detail) {
    if (completed) return;
    completed = true;
    try { window.dispatchEvent(new CustomEvent("ja-activity-complete", { detail: detail || {} })); } catch (e) { /* older browsers */ }
  };
  Kit.resetCompletion = function () { completed = false; };

  /* ---------- Carrying results from one activity to the next ----------
     Nothing is stored. When a student follows a link from one activity to the next (or to "My career snapshot"),
     a short summary of their results rides along in the part of the address after the # sign.
     Browsers never send that part to a server. The page reads it into memory, then removes it from the address bar.
     Only short pieces of text are accepted, and they are only ever shown as text. */
  var carried = {};
  function cleanCarry(o, depth) {
    if (typeof o === "string") return o.slice(0, 160);
    if (typeof o === "number" || typeof o === "boolean") return o;
    if (!o || typeof o !== "object" || depth > 3) return null;
    if (Array.isArray(o)) return o.slice(0, 24).map(function (x) { return cleanCarry(x, depth + 1); }).filter(function (x) { return x != null; });
    var out = {};
    Object.keys(o).slice(0, 24).forEach(function (k) { var v = cleanCarry(o[k], depth + 1); if (v != null) out[String(k).slice(0, 24)] = v; });
    return out;
  }
  (function readCarry() {
    try {
      var m = /[#&]s=([A-Za-z0-9_\-]+)/.exec(window.location.hash || "");
      if (!m) return;
      var json = decodeURIComponent(escape(window.atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))));
      var o = cleanCarry(JSON.parse(json), 0);
      if (o && !Array.isArray(o) && typeof o === "object") carried = o;
    } catch (e) { carried = {}; }
    try { if (window.history.replaceState) window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e2) { /* fine */ }
  })();
  Kit.carry = {
    data: function () { return carried; },
    set: function (key, value) { if (value == null) delete carried[key]; else carried[key] = value; },
    clear: function () { carried = {}; },
    href: function (url) {
      if (!Object.keys(carried).length) return url;
      var b64 = window.btoa(unescape(encodeURIComponent(JSON.stringify(carried)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return url + "#s=" + b64;
    }
  };

  /* The "Build your career snapshot" panel on each results page.
     Wording and links come from the "snapshot" block in content.js. Leave that block out (or set links to null)
     when an activity is packaged on its own, and the panel hides itself. */
  Kit.snapshotPanel = function (host, selfKey) {
    var S = Kit.get("snapshot");
    if (!host) return;
    if (!S || !S.links) { host.hidden = true; return; }
    host.hidden = false;
    host.textContent = "";
    host.classList.add("panel-light", "snap-panel");
    var hid = "snap-panel-title";
    host.setAttribute("aria-labelledby", hid);
    host.appendChild(Kit.el("h2", { class: "section-title", id: hid }, S.title));
    host.appendChild(Kit.el("p", null, S.text));
    function live(a, base) {            // work out the address at the last moment, so it carries the latest results
      function set() { a.href = Kit.carry.href(base); }
      set();
      ["pointerdown", "focus", "click", "contextmenu"].forEach(function (ev) { a.addEventListener(ev, set); });
      return a;
    }
    var ul = Kit.el("ul", { class: "snap-list" });
    var next = null;
    ["v", "i", "w"].forEach(function (k) {
      var done = k === selfKey || !!carried[k];
      var li = Kit.el("li", { class: done ? "is-done" : "" });
      li.appendChild(Kit.el("span", { class: "snap-mark", "aria-hidden": "true" }, done ? "✓" : ""));
      li.appendChild(Kit.el("span", { class: "snap-name" }, S.names[k]));
      if (done) li.appendChild(Kit.el("span", { class: "snap-state" }, S.done));
      else {
        li.appendChild(live(Kit.el("a", { class: next ? "" : "btn btn-dark btn-sm" }, Kit.fill(next ? S.goLater : S.go, { name: S.names[k] })), S.links[k]));
        if (!next) next = k;
      }
      ul.appendChild(li);
    });
    host.appendChild(ul);
    host.appendChild(Kit.el("p", { class: "snap-open" }, live(Kit.el("a", { class: next ? "" : "btn btn-dark btn-sm" }, S.open), S.links.snapshot)));
  };

  /* ---------- Start-up ---------- */
  Kit.init = function () {
    Kit.applyContent(document);
    initHeader();
    wireToggles();
    wireCover();
    prefsChanged();
    if (params.qa) {
      Kit.errors = [];
      window.addEventListener("error", function (e) { Kit.errors.push(String(e.message)); });
      window.addEventListener("unhandledrejection", function (e) { Kit.errors.push("rejection: " + String(e.reason)); });
    }
  };

  /* Opt in with a .kit-v3 body, a .topbar and a .caption-line on each narrated screen. */
  var currentBeat = null, homeLink;
  function syncCaptions() {
    var toggle = Kit.$("toggle-captions");
    if (toggle) toggle.setAttribute("aria-pressed", String(Kit.prefs.captions));
    if (currentBeat) currentBeat.sync();
  }
  Kit.home = function () {
    if (!C.home) return null;
    if (!homeLink) {
      homeLink = Kit.el("a", "kit-home", C.home.label);
      homeLink.replaceChildren(Kit.el("span", null, C.home.label));
      homeLink.setAttribute("aria-label", C.home.label);
      homeLink.title = C.home.label;
      ["click", "focus", "pointerdown", "contextmenu"].forEach(function (event) {
        homeLink.addEventListener(event, Kit.home);
      });
    }
    homeLink.href = Kit.carry.href(C.home.href);
    return homeLink;
  };
  function icon(path) {
    return Kit.svg("svg", { viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor",
      "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-width": 2, "aria-hidden": "true", focusable: "false" },
      Kit.svg("path", { d: path }));
  }
  function initHeader() {
    var header = document.querySelector(".kit-v3 .topbar");
    if (!header) return;
    var logo = header.querySelector(".logo"), sound = Kit.$("toggle-sound");
    if (C.home && logo) logo.after(Kit.home());
    var manual = false;
    if (sound && Kit.get("common.captions")) {
      var toggle = Kit.$("toggle-captions") || Kit.el("button", { id: "toggle-captions", type: "button", class: "toggle" },
        Kit.el("span", null, Kit.t("common.captions")));
      sound.after(toggle);
      toggle.addEventListener("click", function () {
        manual = true;
        Kit.setPref("captions", !Kit.prefs.captions);
        Kit.announce(Kit.t(Kit.prefs.captions ? "common.captionsOnMsg" : "common.captionsOffMsg"));
      });
    }
    var paths = {
      sound: "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18",
      captions: "M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM10 10C5 6 5 18 10 14M18 10C13 6 13 18 18 14",
      music: "M9 17V6L20 3V14M9 17a3 3 0 1 1-6 0a3 3 0 0 1 6 0M20 14a3 3 0 1 1-6 0a3 3 0 0 1 6 0",
      motion: "M2 8H7M4 12H6M2 16H7M22 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0M13 12H19"
    };
    Object.keys(paths).forEach(function (k) {
      var b = Kit.$("toggle-" + k);
      if (!b) return;
      b.title = b.textContent.trim();
      b.prepend(icon(paths[k]));
    });
    Kit.onPref(function (p) {
      if (!manual) p.captions = !p.sound;
      syncCaptions();
      if (p.reduceMotion) Kit.toast(null);
    });
  }

  /* A run owns one timer or one host clip. Only the current run can advance. */
  Kit.beats = {
    stop: function () { if (currentBeat) currentBeat.stop(); },
    skip: function () { if (currentBeat) currentBeat.skip(); },
    run: function (list, opts) {
      Kit.beats.stop();
      opts = opts || {};
      if (!Array.isArray(list)) list = [list];
      var line = opts.caption, timer, index = -1, shown = false, voiced = false;
      var pageTimer, copy, startTime;
      var duplicate = false, ended = false;
      function readingTime() { return Math.max(2200, Math.min(7000, list[index].say.length * 55)); }
      // Keep one complete text node for assistive technology. Only the visible two lines change.
      function page() {
        clearTimeout(pageTimer);
        if (currentBeat !== run || !copy || !shown || line.hidden) return;
        // Fit the pill to the widest line after the browser balances the text.
        line.style.width = "";
        var range = document.createRange();
        range.selectNodeContents(copy);
        var width = Array.from(range.getClientRects()).reduce(function (max, r) { return Math.max(max,r.width); },0);
        if (width) line.style.width = Math.ceil(width + line.offsetWidth - copy.offsetWidth + 1) + "px";
        if (!voiced) return;
        var height = parseFloat(getComputedStyle(copy).lineHeight);
        var rows = Math.round(copy.offsetHeight / height);
        var clip = voiced && hostAudio && isFinite(hostAudio.duration) ? hostAudio : null;
        var duration = clip ? clip.duration * 1000 : readingTime();
        var elapsed = clip ? clip.currentTime * 1000 : performance.now() - startTime;
        var row = Math.floor(elapsed * rows / duration / 2) * 2;
        copy.style.top = -Math.min(row, Math.max(0, 2 * Math.floor((rows-1)/2))) * height + "px";
        if (row + 2 < rows) pageTimer = setTimeout(page, (row+2) * duration / rows - elapsed + 20);
      }
      function sync() {
        if (line) line.hidden = !Kit.prefs.captions || !shown;
        if (line) {
          if (duplicate) line.hidden = true;
          line.classList.toggle("caption-hold", !voiced);
        }
        if (ended) { if (!voiced) page(); return; }
        if (voiced && (!Kit.prefs.sound || document.hidden)) {
          Kit.host.stop();
          if (line) line.classList.add("caption-hold");
          read();
        }
        page();
      }
      function show() {
        if (shown || currentBeat !== run) return;
        shown = true;
        var beat = list[index];
        if (opts.onBeat) opts.onBeat(beat, index);
        if (line) {
          duplicate = beat.say === beat.show || (opts.duplicate && opts.duplicate(beat));
          line.setAttribute("aria-hidden", String(!!duplicate));
          if (duplicate) line.removeAttribute("aria-live");
          else line.setAttribute("aria-live", "polite");
          startTime = performance.now();
          copy = Kit.el("span", "caption-copy", beat.say);
          line.replaceChildren(Kit.el("span", "caption-window", copy));
          sync();
        }
      }
      function read() {
        voiced = false;
        clearTimeout(timer);
        startTime = performance.now();
        show();
        timer = setTimeout(next, readingTime());
      }
      function next() {
        if (currentBeat !== run) return;
        // A screen change or replay clears the held line through stop().
        if (index === list.length-1 && line && shown && !duplicate) {
          ended = true;
          clearTimeout(pageTimer);
          if (voiced) window.removeEventListener("resize", page);
          if (voiced) timer = setTimeout(function () { finish(false); }, 1500);
          if (opts.onDone) opts.onDone();
          return;
        }
        if (++index >= list.length) return finish(true);
        shown = false;
        clearTimeout(pageTimer);
        if (line) line.hidden = true;
        voiced = Kit.host.say(list[index].clip, { delay: 0, start: show, done: next, fail: read });
        if (!voiced) read();
      }
      function finish(done) {
        if (currentBeat !== run) return;
        currentBeat = null;
        clearTimeout(timer);
        clearTimeout(pageTimer);
        window.removeEventListener("resize", page);
        Kit.host.stop();
        if (line) { line.hidden = true; line.textContent = ""; }
        if (done && !ended && opts.onDone) opts.onDone();
      }
      var run = currentBeat = { stop: function () { finish(false); }, skip: function () { finish(true); }, sync: sync };
      window.addEventListener("resize", page);
      next();
      return run;
    }
  };
  document.addEventListener("visibilitychange", function () { if (currentBeat) currentBeat.sync(); });

  Kit.progress = function (host, groups, label) {
    var total = 0, parts = [];
    host.replaceChildren();
    host.classList.add("kit-progress");
    host.setAttribute("role", "progressbar");
    if (label) host.setAttribute("aria-label", label);
    function add(kind) {
      var item = Kit.el("i", { class: kind, "aria-hidden": "true" });
      host.appendChild(item);
      parts.push({ item: item, at: total });
    }
    groups.forEach(function (size) {
      for (var i = 0; i < size; i++) { total++; add("segment"); }
      add("marker");
    });
    host.setAttribute("aria-valuemax", total);
    host.setAttribute("aria-valuemin", 0);
    function set(n, text) {
      host.setAttribute("aria-valuenow", n);
      host.setAttribute("aria-valuetext", text);
      parts.forEach(function (part) { part.item.classList.toggle("filled", n >= part.at); });
    }
    return { set: set };
  };
  var toast;
  Kit.toast = function (text) {
    if (toast) toast.remove();
    if (!text) return;
    Kit.announce(text);
    if (!Kit.motionOK()) return;
    var note = toast = Kit.el("div", { class: "kit-toast", "aria-hidden": "true" }, text);
    (document.querySelector(".screen:not([hidden]) .hero-stage") || document.body).appendChild(note);
    setTimeout(function () { note.remove(); }, 1400);
  };
  Kit.fly = function (from, point, opts) {
    opts = opts || {};
    if (!point || !Kit.motionOK()) return null;
    var box = from.getBoundingClientRect(), spark = opts.spark;
    var copy = spark ? Kit.el("i") : from.cloneNode(true);
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
    copy.inert = true;
    copy.setAttribute("aria-hidden", "true");
    copy.classList.add("kit-flight");
    var x = box.left + box.width / 2, y = box.top + box.height / 2;
    Object.assign(copy.style, {
      width: (spark ? 20 : box.width) + "px", height: (spark ? 20 : box.height) + "px",
      left: x + "px", top: y + "px", margin: "0", animation: "none", transition: "none",
      boxShadow: "0 0 22px " + (opts.color || "var(--accent)")
    });
    if (spark) copy.style.background = opts.color || "var(--accent)";
    copy.style.transform = "translate(-50%,-50%)";
    document.body.appendChild(copy);
    var flight = Kit.tween({ ms: opts.ms || 370, ease: "inOut", update: function (p) {
      var end = opts.track && opts.track() || point;
      copy.style.transform = "translate(-50%,-50%) translate(" + (end.x-x)*p + "px," +
        ((end.y-y)*p-60*Math.sin(p*Math.PI)) + "px) scale(" + (1-p*(spark ? .62 : .95)) + ")";
    }, done: function () { copy.remove(); if (opts.done) opts.done(); } });
    return { cancel: function () { flight.cancel(); copy.remove(); } };
  };

  function turnAndReturn(stage, target, opts) {
    var canvas = stage.canvas, id, x, rest = target.rotation.y, back, hint;
    var limit = opts.limit || 1.2;
    function turn(y) {
      target.rotation.y = Math.max(rest-limit, Math.min(rest+limit, y));
      if (opts.onTurn) opts.onTurn();
      stage.render();
    }
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y pinch-zoom";
    canvas.addEventListener("pointerdown", function (e) {
      if (!e.isPrimary || e.button !== 0) return;
      if (back) back.cancel();
      if (hint) hint.remove();
      if (stage.host) {
        var cue = stage.host.querySelector(".drag-cue");
        if (cue) cue.remove();
      }
      id = e.pointerId;
      x = e.clientX;
      canvas.setPointerCapture(id);
      canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      turn(target.rotation.y + (e.clientX-x)*.011);
      x = e.clientX;
    });
    function release(e) {
      if (e.pointerId !== id) return;
      id = null;
      canvas.style.cursor = "grab";
      var start = target.rotation.y;
      back = Kit.tween({ ms: 600, update: function (p) { turn(start + p*(rest-start)); } });
    }
    ["pointerup","lostpointercapture","pointercancel"].forEach(function (event) { canvas.addEventListener(event, release); });
    if (opts.cue) hint = Kit.dragCue(stage.host);
  }
  Kit.dragCue = function (host) {
    if (Kit.get("common.dragHint") && host && !host.querySelector(".drag-cue")) {
      var hint;
      hint = Kit.el("span", { class: "drag-cue", "aria-hidden": "true" },
        [icon("M7 12V5a2 2 0 0 1 4 0V11V9a2 2 0 0 1 4 0V11a2 2 0 0 1 4 0V16Q19 22 13 22H11Q8 22 6 18L3 13Q3 10 7 12Z"), Kit.t("common.dragHint")]);
      host.appendChild(hint);
      setTimeout(function () { hint.remove(); }, 3000);
      return hint;
    }
  };

  /* One-based steps. Supply the panels in reading order and put a heading in each. */
  Kit.walk = function (host, opts) {
    var steps = Array.from(opts.panels), count = steps.length, current;
    var nav = Kit.el("div", "walk-nav"), dots = Kit.el("div", "walk-dots");
    function button(cls, label, fn) {
      return Kit.el("button", { class: cls, type: "button", onclick: fn }, label);
    }
    var back = button("btn btn-ghost", Kit.t("common.back"), function () { go(current-1); });
    var next = button("btn", Kit.t("common.next"), function () { go(current+1); });
    var skip = button("linkish walk-skip", opts.skip, function () { go(count); });
    var print = button("linkish walk-print", Kit.t("common.print"), opts.print || Kit.print);
    function label(n) { return Kit.t("common.stepOf", { n: n, m: count }); }
    var buttons = steps.map(function (panel, i) {
      var dot = button("walk-dot", null, function () { go(i+1); });
      dot.title = label(i+1) + ". " + opts.titles[i];
      dot.setAttribute("aria-label", dot.title);
      dots.appendChild(dot);
      return dot;
    });
    nav.append(back, dots, next);
    host.replaceChildren(nav, Kit.el("div", "walk-links", [skip, print]));
    function go(n) {
      if (!steps[n-1]) return;
      current = n;
      steps.forEach(function (panel, i) {
        panel.hidden = i !== n-1;
        buttons[i].setAttribute("aria-current", panel.hidden ? "false" : "step");
      });
      back.disabled = n === 1;
      skip.hidden = next.hidden = n === count;
      if (opts.onChange) opts.onChange(n);
      var h = steps[n-1].querySelector("h1, h2");
      window.scrollTo(0,0);
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
      Kit.announce(label(n) + ". " + h.textContent);
    }
    return { go: go };
  };
  Kit.sealedFind = function (teaser, open, onOpen) {
    var seal = icon("M6 10V7a6 6 0 0 1 12 0V10M4 10H20V22H4ZM12 15V17");
    return Kit.el("button", { class: "sealed-find", type: "button", onclick: onOpen },
      [seal, Kit.el("strong", null, teaser), Kit.el("span", null, open)]);
  };
  Kit.badge = function (glyph, title, text) {
    return Kit.el("div", "kit-badge", [
      Kit.el("span", { class: "medal", "aria-hidden": "true" }, glyph),
      Kit.el("div", null, [Kit.el("strong", null, title), Kit.el("p", null, text)])
    ]);
  };

  window.Kit = Kit;
})();
