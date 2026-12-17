/* VALUES: the bracket, the guess, the results and the printout.
   Wording: js/content.js.  Crystals: js/scene.js.  Shared helpers: js/kit.js.
   Nothing is stored or sent. The picks live in memory while the page is open. */

(function () {
  "use strict";

  var C = window.ACTIVITY_CONTENT, $ = Kit.$, el = Kit.el, t = Kit.t;

  /* Colours and icons for the 8 values (JA palette; the ink colour passes AA on its fill). */
  var LOOK = {
    secure:     { fill: "#285F74", ink: "#FFFFFF", icon: "img/icons/secure.png" },
    creating:   { fill: "#E3E24F", ink: "#22404D", icon: "img/icons/creating.png" },
    growing:    { fill: "#BBD153", ink: "#22404D", icon: "img/icons/growing.png" },
    difference: { fill: "#46B17B", ink: "#16303B", icon: "img/icons/difference.png" },
    connecting: { fill: "#00C0CA", ink: "#22404D", icon: "img/icons/connecting.png" },
    excitement: { fill: "#8FC440", ink: "#22404D", icon: "img/icons/excitement.png" },
    freedom:    { fill: "#99D9DF", ink: "#22404D", icon: "img/icons/freedom.png" },
    leading:    { fill: "#00763D", ink: "#FFFFFF", icon: "img/icons/leading.png" }
  };
  var VALUE_KEYS = Object.keys(C.values);
  /* A picture for each value. Decoration only (the name and keywords are always in text), and never shown
     on the statement cards, so it can't give away which value a statement belongs to. */
  function art(k) { return "img/art/" + k + ".webp"; }

  /* ---------- The bracket (same shape as the journal) ----------
     Round 1: 8 pairs of neighbouring statements.
     Round 2: winners of neighbouring pairs on the same side.
     Round 3: top left meets top right, bottom left meets bottom right. 14 picks in all. */
  var ROUND1 = [[0, 1], [2, 3], [8, 9], [10, 11], [4, 5], [6, 7], [12, 13], [14, 15]];
  var ROUND2 = [[0, 1], [2, 3], [4, 5], [6, 7]];
  var ROUND3 = [[0, 1], [2, 3]];
  var SIZES = [8, 4, 2], STARTS = [0, 8, 12], TOTAL = 14;

  var state = { picks: [], guess: [], words: {}, busy: false, step: null };

  function roundOf(k) { return k < 8 ? 1 : (k < 12 ? 2 : 3); }
  function matchAt(k, picks) {
    if (k < 8) return ROUND1[k].slice();
    if (k < 12) { var a = ROUND2[k - 8]; return [picks[a[0]], picks[a[1]]]; }
    var b = ROUND3[k - 12];
    return [picks[8 + b[0]], picks[8 + b[1]]];
  }
  /* How far each value has gone: 0 = nothing yet, 1 = won a round-1 matchup, 2 = made the final, 3 = top value. */
  function levels(picks) {
    var lv = {};
    VALUE_KEYS.forEach(function (k) { lv[k] = 0; });
    picks.forEach(function (s, k) {
      var v = C.statements[s].value;
      lv[v] = Math.max(lv[v], roundOf(k));
    });
    return lv;
  }
  function valueOf(s) { return C.statements[s].value; }

  var walk, progress, pending, flight, opened, earned, introIndex = -1;
  var cueShown = false;
  function dragCue() {
    if (cueShown) return;
    cueShown = true;
    Kit.dragCue($("stage"));
  }
  function moveStage(slotId) {
    $(slotId).appendChild($("stage"));
    ValuesScene.view(slotId === "slot-play" || slotId === "slot-round" ? "play" : "wide", false);
    ValuesScene.resize();
  }
  function arrangeHud() {
    var play = ["screen-play","screen-round"].indexOf(Kit.screen()) >= 0;
    $("hud").hidden = !play;
    var home = Kit.home();
    if (!home) return;
    if (play && window.innerWidth >= 700) $("hud").prepend(home);
    else document.querySelector(".logo").after(home);
  }

  function bracket(steps) {
    var svg = Kit.svg("svg", { viewBox: "0 0 420 86", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    [16,8,4,2].forEach(function (count, row) {
      var y = 7 + row * 23, gap = 420/count;
      for (var i = 0; i < count; i++) {
        var x = gap * (i+.5);
        if (row < 3) svg.appendChild(Kit.svg("path", {
          d: "M"+x+" "+y+"v11h"+(gap*(i%2 ? -.5 : .5))+"v12", stroke: "#99d9df", "stroke-width": 3.4, fill: "none"
        }));
        svg.appendChild(Kit.svg("circle", { cx: x, cy: y, r: row === 3 ? 8 : 5.5, fill: row === 3 ? "#e3e24f" : "#c2edf0" }));
      }
    });
    return el("div", "beat-bracket", [svg, el("div", null, steps.map(function (s) { return el("span", null, s); }))]);
  }
  function showThrough(index) {
    var host = $("beats");
    while (host.children.length < index) {
      var beat = C.beats.intro[host.children.length+1];
      var node = beat.show ? el("blockquote", null, beat.show) : beat.steps ? bracket(beat.steps) :
        el("div", "beat-chips", beat.chips.map(function (s) { return el("span", null, s); }));
      host.appendChild(node);
    }
    $("intro-title").classList.toggle("earlier", Kit.motionOK() && index > 0);
    Array.from(host.children).forEach(function (n,i) { n.hidden = Kit.motionOK() && i+1 !== index; });
  }
  function intro() {
    var hint = $("stage").querySelector(".drag-cue");
    if (hint) hint.remove();
    $("intro-title").textContent = C.beats.intro[0].show;
    window.scrollTo(0,0);
    $("intro-title").focus({ preventScroll: true });
    $("beats").replaceChildren();
    $("skip-intro").hidden = false;
    introIndex = 0;
    showThrough(Kit.motionOK() ? 0 : 3);
    ValuesScene.cue("closed");
    if (!Kit.motionOK()) ValuesScene.cue("ready");
    Kit.beats.run(C.beats.intro, {
      caption: $("screen-intro").querySelector(".caption-line"),
      onBeat: function (beat, i) {
        introIndex = i;
        if (Kit.motionOK()) { showThrough(i); ValuesScene.cue(beat.cue); }
      },
      onDone: function () {
        introIndex = 3;
        showThrough(3);
        ValuesScene.cue("ready");
        if (document.activeElement === $("skip-intro")) $("start").focus();
        $("skip-intro").hidden = true;
        dragCue();
      }
    });
  }
  function guess() {
    introIndex = -1;
    Kit.sound.unlock();
    Kit.sound.play("pick", .2);
    ValuesScene.cue("ready");
    ValuesScene.setLevels(levels([]), { animate: false, force: true });
    Kit.show("screen-guess", { focus: "guess-title" });
  }

  function buildGuess() {
    var grid = $("guess-grid");
    grid.textContent = "";
    VALUE_KEYS.forEach(function (k) {
      var v = C.values[k];
      var b = el("button", { class: "guess-card", type: "button", "aria-pressed": "false", "data-v": k }, [
        el("span", { class: "g-art" }, el("img", { src: art(k), alt: "", width: "480", height: "480", loading: "lazy" })),
        el("span", { class: "g-row" }, [
          el("span", { class: "g-icon", style: "background:" + LOOK[k].fill }, el("img", { src: LOOK[k].icon, alt: "" })),
          el("span", { class: "g-text" }, [el("strong", null, v.name), el("span", null, v.words.join(", "))])
        ])
      ]);
      b.addEventListener("click", function () {
        var i = state.guess.indexOf(k);
        if (i >= 0) state.guess.splice(i, 1);
        else { if (state.guess.length >= 2) state.guess.shift(); state.guess.push(k); }
        Kit.sound.play("tap");
        syncGuess();
      });
      grid.appendChild(b);
    });
    syncGuess();
  }
  function syncGuess() {
    document.querySelectorAll(".guess-card").forEach(function (b) {
      b.setAttribute("aria-pressed", String(state.guess.indexOf(b.getAttribute("data-v")) >= 0));
    });
    $("guess-slots").replaceChildren();
    [0,1].forEach(function (i) {
      var k = state.guess[i];
      $("guess-slots").appendChild(el("div", "guess-slot", k ? [picture(k), C.values[k].name] : null));
    });
    $("guess-count").textContent = t("guess.count", { n: state.guess.length });
    $("guess-go").disabled = state.guess.length === 0;
  }

  /* ---------- Play ---------- */
  function startPlay() {
    Kit.show("screen-play", { focus: "play-prompt" });
    moveStage("slot-play");
    renderMatch(true);
    dragCue();
    if (!state.picks.length) Kit.beats.run(C.beats.play);
  }

  function renderMatch(first) {
    var k = state.picks.length;
    var r = roundOf(k), m = k - STARTS[r - 1] + 1, n = SIZES[r - 1];
    var pair = matchAt(k, state.picks);
    $("round-label").textContent = t("play.roundLabel", { r: r });
    $("match-label").textContent = t("play.matchLabel", { m: m, n: n });
    updateHud(k);
    $("play-hint").hidden = !!k;
    $("play-hint").textContent = t(window.matchMedia("(pointer: coarse)").matches ? "play.hintTouch" : "play.hintPointer");

    var duel = $("duel");
    duel.textContent = "";
    duel.setAttribute("role", "group");
    duel.setAttribute("aria-labelledby", "play-prompt");
    pair.forEach(function (s, i) {
      var card = el("button", { class: "pick-card card on-light", type: "button", "data-s": s, "aria-describedby": "round-label match-label" }, [
        el("span", { class: "num", "aria-hidden": "true" }, String(i + 1)),
        el("span", { class: "say" }, C.statements[s].text)
      ]);
      enableSwipe(card, s);
      duel.appendChild(card);
      if (i === 0) duel.appendChild(el("span", { class: "or", "aria-hidden": "true" }, t("play.or")));
    });
    duel.classList.remove("is-in");
    void duel.offsetWidth;
    duel.classList.add("is-in");
    state.busy = false;
    if (k === TOTAL-1) Kit.toast(t("play.milestones.last"));
    if (!first) {
      var firstCard = duel.querySelector(".pick-card");
      if (keyboardUser && firstCard) firstCard.focus();
      if (k !== TOTAL-1) Kit.announce(t("play.roundLabel", { r: r }) + ". " + t("play.matchLabel", { m: m, n: n }) + ".");
    }
  }

  /* Swipe a card sideways to pick it (phones). Tapping does the same thing, so swiping is never required. */
  
  function enableSwipe(card, s) {
    var swiped = false;
    card.addEventListener("click", function (e) { if (!swiped || !e.detail) choose(s, card); });
    var startX = 0, startY = 0, dx = 0, active = false, moved = false;
    card.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      active = true; moved = false; swiped = false; startX = e.clientX; startY = e.clientY; dx = 0;
    });
    card.addEventListener("pointermove", function (e) {
      if (!active) return;
      dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - startY) * 1.4) moved = true;
      if (moved && Kit.motionOK()) card.style.transform = "translateX(" + dx + "px) rotate(" + (dx / 28) + "deg)";
    });
    function end() {
      if (!active) return;
      active = false;
      card.style.transform = "";
      if (moved && Math.abs(dx) > 70) { swiped = true; choose(s, card); window.setTimeout(function () { swiped = false; }, 400); }
    }
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", function () { active = false; card.style.transform = ""; });
  }

  function updateHud(k) {
    $("togo-label").textContent = t("play.left", { n: TOTAL-k });
    progress.set(k, t("play.progressAlt", { k: Math.min(TOTAL,k+1), r: roundOf(k) }));
    $("undo").disabled = !k;
    $("stage-desc").textContent = t("play.stageLabel", { n: k });
  }
  function cancelPick(keepGlow) {
    clearTimeout(pending);
    if (flight) flight.cancel();
    if (!keepGlow) {
      $("stage").querySelectorAll(".landing").forEach(function (node) { node.remove(); });
    }
    flight = null;
    state.busy = false;
    Kit.toast(null);
  }
  function choose(s, card) {
    if (state.busy || Kit.screen() !== "screen-play") return;
    state.busy = true;
    var start = performance.now();
    var k = state.picks.length, v = valueOf(s);
    state.picks.push(s);
    updateHud(k+1);
    Kit.beats.stop();
    Kit.toast(null);
    Kit.sound.play("pick", k/TOTAL);
    Kit.announce(t("play.picked"));
    function target() { return ValuesScene.anchor(v); }
    var landed = false;
    function land() {
      if (landed) return;
      landed = true;
      ValuesScene.setLevels(levels(state.picks), { changed: v, animate: false });
      if (!Kit.motionOK()) return;
      ValuesScene.pulse([v]);
      var glow = el("div", { class: "landing", "data-key": v, "aria-hidden": "true" });
      for (var i = 0; i < 8; i++) glow.appendChild(el("i", { style: "--angle:"+(45*i+15)+"deg" }));
      $("stage").appendChild(glow);
      positionMarkers();
      setTimeout(function () { glow.remove(); }, 1020);
    }
    ValuesScene.aim(v);
    flight = Kit.fly(card, target(), { color: LOOK[v].fill, track: target, ms: 330, done: land });
    if (!flight) land();
    $("duel").classList.remove("is-in");
    $("duel").querySelectorAll("button").forEach(function (c) {
      c.classList.add(c === card ? "won" : "lost");
      c.setAttribute("aria-disabled","true");
    });
    pending = setTimeout(function () {
      if (!landed && flight) flight.cancel();
      land();
      state.busy = false;
      var next = state.picks.length;
      if (next === TOTAL) return showResults();
      if (next === 8 || next === 12) return showRound(roundOf(next));
      renderMatch(false);
    }, Math.max(0, (Kit.motionOK() ? 378 : 45) - (performance.now()-start)));
  }

  function undo() {
    if (!state.picks.length) return;
    cancelPick();
    state.picks.pop();
    Kit.sound.play("back");
    ValuesScene.setLevels(levels(state.picks), { changed: valueOfLast() });
    startPlay();
  }
  function valueOfLast() {
    return state.picks.length ? valueOf(state.picks[state.picks.length-1]) : null;
  }
  function showRound(r) {
    var R = C.rounds[r];
    $("round-title").textContent = R.title;
    $("round-text").textContent = R.text;
    $("round-go").textContent = R.button;
    $("screen-round").dataset.host = "round" + r;
    Kit.sound.play("round");
    Kit.show("screen-round", { focus: "round-title" });
    moveStage("slot-round");
    ValuesScene.pulse(state.picks.slice(STARTS[r-2]).map(valueOf));
    Kit.toast(t("play.milestones.round" + (r-1)));
  }

  /* ---------- Results ---------- */
  function topValues() {
    var a = valueOf(state.picks[12]), b = valueOf(state.picks[13]);
    return a === b ? [a] : [a, b];
  }
  function finalStatements(v) {
    return [state.picks[12], state.picks[13]].filter(function (s) { return valueOf(s) === v; });
  }

  function showResults() {
    var tops = topValues();
    $("results-title").textContent = t(tops.length === 1 ? "results.titleOne" : "results.titleTwo");
    $("same-note").hidden = tops.length !== 1;
    cancelPick(true);
    earned = false;
    buildFinds(tops);
    $("screen-results").querySelectorAll("details").forEach(function (d) { d.open = false; });
    if (state.guess.length) {
      var names = function (arr) { return new Intl.ListFormat(C.lang).format(arr.map(function (k) { return C.values[k].name; })); };
      var hits = state.guess.filter(function (g) { return tops.indexOf(g) >= 0; });
      var line;
      if (hits.length === state.guess.length && hits.length === tops.length) line = t("results.guessMatchAll", { guess: names(state.guess) });
      else if (hits.length) line = t("results.guessMatchSome", { guess: names(state.guess), hit: names(hits) });
      else line = t("results.guessMiss", { guess: names(state.guess), top: names(tops) });
      $("guess-line").textContent = line;
    } else $("guess-line").textContent = t("results.walk.noGuess");

    // Close behind: the values that lost in the final round
    var finals = matchAt(12, state.picks).concat(matchAt(13, state.picks));
    var close = [];
    finals.forEach(function (s) { var v = valueOf(s); if (tops.indexOf(v) < 0 && close.indexOf(v) < 0) close.push(v); });
    $("close-panel").hidden = !close.length;
    var cl = $("close-list");
    cl.textContent = "";
    close.forEach(function (v) { cl.appendChild(valueTag(v)); });

    buildChart($("chart"), levels(state.picks));
    updateCarry();
    buildSteps();
    buildBracketList();
    buildAllValues();
    $("cec-link").href = t("results.cecUrl");

    $("screen-results").dataset.step = 1;
    Kit.show("screen-results", { focus: "results-title" });
    moveStage("slot-results");
    ValuesScene.setLevels(levels(state.picks), { animate: false, force: true });
    ValuesScene.celebrate(tops);
    ValuesScene.seal(tops);
    walk.go(1);
    buildPrint();
    // For the "My career snapshot" page: the names of the top values ride along in the link. Nothing is stored.
    Kit.carry.set("v", { top: tops.map(function (v) { return C.values[v].name; }) });
    Kit.home();
    Kit.snapshotPanel($("snap-panel"), "v");
    Kit.complete({ activity: C.meta.id });
  }

  function valueTag(v) {
    return el("span", { class: "vtag", style: "--vc:" + LOOK[v].fill + ";--vi:" + LOOK[v].ink }, [
      el("img", { src: LOOK[v].icon, alt: "" }), C.values[v].name
    ]);
  }

  function positionMarkers() {
    var host = $("stage");
    host.querySelectorAll(".landing").forEach(function (glow) {
      var box = host.getBoundingClientRect(), p = ValuesScene.anchor(glow.dataset.key);
      glow.style.left = (p.x-box.left)+"px";
      glow.style.top = (p.y-box.top)+"px";
    });
    placeSpots();
  }
  function placeSpots() {
    if (Kit.screen() !== "screen-results" || $("screen-results").dataset.step !== "1") return;
    var base = $("spots").getBoundingClientRect();
    Array.from($("spots").children).forEach(function (button) {
      var p = ValuesScene.anchor(button.dataset.key);
      if (!p) return;
      button.style.left = (p.x-base.left) + "px";
      button.style.top = (p.y-base.top) + "px";
    });
  }
  function updateFinds() {
    var n = opened.size, total = topValues().length;
    $("screen-results").classList.toggle("has-open", n > 0);
    $("screen-results").classList.toggle("single-result", total === 1);
    $("open-hint").hidden = n > 0;
    $("opened").textContent = t("results.walk.opened", { n: n, m: total });
    $("open-all").hidden = n === total || total === 1;
  }
  function openFind(v, quiet) {
    if (opened.has(v)) return;
    opened.add(v);
    ValuesScene.unseal(v);
    $("spot-"+v).remove();
    var card = topCard(v);
    $("find-"+v).replaceWith(card);
    updateFinds();
    placeSpots();
    if (quiet) return;
    Kit.sound.play("reveal");
    card.querySelector("h2").focus();
    if (opened.size === topValues().length) Kit.confetti({ region: $("top-cards").parentNode });
  }
  function openRest(quiet) {
    var remaining = topValues().filter(function (v) { return !opened.has(v); });
    remaining.forEach(function (v, i) { openFind(v, quiet || i < remaining.length-1); });
  }
  function buildFinds(tops) {
    opened = new Set();
    $("top-cards").replaceChildren();
    $("spots").replaceChildren();
    $("word-cards").replaceChildren();
    tops.forEach(function (v, i) {
      var teaser = tops.length === 1 ? t("results.walk.sealedOne") : C.results.walk.sealed[i];
      function reveal() { openFind(v); }
      var card = Kit.sealedFind(teaser, t("results.walk.open"), reveal);
      card.id = "find-"+v;
      $("top-cards").appendChild(card);
      $("spots").appendChild(el("button", { type: "button", class: "gem-spot", id: "spot-"+v,
        "data-key": v, "aria-label": t("results.walk.open")+" "+teaser, onclick: reveal }));
      $("word-cards").appendChild(wordCard(v));
    });
    updateFinds();
  }

  function summary() {
    $("card-tops").replaceChildren();
    topValues().forEach(function (v) {
      $("card-tops").appendChild(el("div", "card-value", [picture(v), el("div", null, [
        el("strong", null, C.values[v].name),
        state.words[v] && el("p", null, [t("results.walk.cardWord"), el("b", null, state.words[v])])
      ])]));
    });
    $("card-question").textContent = $("carry-q").textContent;
    $("card-step").textContent = $("own-step").value.trim() || C.results.steps[state.step] || t("results.walk.cardStepNone");
    if (!earned) {
      var glyph = Kit.svg("svg", { viewBox: "0 0 48 48", width: 48, height: 48 }, [
        Kit.svg("circle", { cx: 24, cy: 24, r: 19, fill: "none", stroke: "currentColor", "stroke-width": 2 }),
        Kit.svg("path", { d: "M35 11L28 28L13 37L20 20Z", fill: "currentColor" }),
        Kit.svg("circle", { cx: 24, cy: 24, r: 3, fill: "#fff" })
      ]);
      var badge = Kit.badge(glyph, t("results.walk.badge"), t("results.walk.badgeText"));
      badge.classList.add("earned");
      $("badge").replaceChildren(badge);
      earned = true;
    }
  }
  function changeStep(n) {
    var screen = $("screen-results");
    screen.dataset.step = n;
    screen.setAttribute("aria-labelledby", screen.querySelector(".walk-step:not([hidden]) h1").id);
    if (n !== 1) {
      Kit.beats.stop();
      document.querySelectorAll(".confetti").forEach(function (c) { c.remove(); });
    }
    if (n === 5) summary();
    else if (earned) $("badge").firstChild.classList.remove("earned");
    ValuesScene.resize();
    placeSpots();
  }
  function picture(v) { return el("img", { src: art(v), alt: "", width: "480", height: "480" }); }
  function topCard(v) {
    var V = C.values[v];
    var card = el("article", "card top-card on-light", [
      el("header", null, [picture(v), el("h2", { tabindex: "-1" }, V.name)]),
      el("p", null, [V.meaning, el("span", "draft-flag", t("common.draft"))]),
      el("p", "kicker", t("results.youPicked"))
    ]);
    finalStatements(v).forEach(function (s) { card.appendChild(el("blockquote", null, C.statements[s].text)); });
    return card;
  }
  function wordCard(v) {
    var V = C.values[v], card = el("article", "card word-card on-light", [
      picture(v), el("h2", null, V.name)
    ]);
    var body = el("div");
    var pid = "words-" + v;
    body.appendChild(el("p", { class: "tc-prompt", id: pid }, t("results.wordsPrompt")));
    var chips = el("div", { class: "chips", role: "group", "aria-labelledby": pid });
    V.words.forEach(function (w) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(state.words[v] === w) }, w);
      b.addEventListener("click", function () {
        state.words[v] = state.words[v] === w ? null : w;
        chips.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.textContent === state.words[v])); });
        Kit.sound.play("tap");
        if (state.words[v]) Kit.announce(w + ": " + t("results.wordChosen"));
        updateCarry();
        buildPrint();
      });
      chips.appendChild(b);
    });
    body.appendChild(chips);
    card.appendChild(body);
    return card;
  }

  function updateCarry() {
    var tops = topValues();
    var parts = tops.map(function (v) { return state.words[v] || C.values[v].name; });
    $("carry-q").textContent = parts.length === 1 ? t("results.carryOne", { a: parts[0] }) : t("results.carryTwo", { a: parts[0], b: parts[1] });
  }

  /* The chart is plain HTML, so it reads well with a screen reader and prints cleanly. */
  function buildChart(host, lv) {
    host.textContent = "";
    var list = el("ul", { class: "vchart", "aria-label": t("results.chartAlt") });
    VALUE_KEYS.slice().sort(function (a, b) { return lv[b] - lv[a]; }).forEach(function (k) {
      var segs = el("span", { class: "segs", "aria-hidden": "true" });
      for (var i = 1; i <= 3; i++) segs.appendChild(el("i", { class: i <= lv[k] ? "on" : "" }));
      list.appendChild(el("li", { style: "--vc:" + LOOK[k].fill, class: lv[k] === 3 ? "is-top" : "" }, [
        el("img", { src: LOOK[k].icon, alt: "" }),
        el("span", { class: "vname" }, C.values[k].name),
        segs,
        el("span", { class: "vlevel" }, C.results.chartLevels[lv[k]])
      ]));
    });
    host.appendChild(list);
  }

  function buildSteps() {
    var host = $("steps");
    host.textContent = "";
    C.results.steps.forEach(function (s, i) {
      var input = el("input", { type: "radio", name: "step", value: String(i) });
      if (state.step === i) input.checked = true;
      input.addEventListener("change", function () { state.step = i; Kit.sound.play("tap"); buildPrint(); });
      host.appendChild(el("label", { class: "step-opt" }, [input, el("span", null, s)]));
    });
    $("own-step").value = state.ownStep || "";
  }

  function buildBracketList() {
    var host = $("bracket-list");
    host.textContent = "";
    [1, 2, 3].forEach(function (r) {
      host.appendChild(el("h3", { class: "br-h" }, t("results.bracketRound", { r: r })));
      var ul = el("ul", { class: "br-list" });
      for (var k = STARTS[r - 1]; k < STARTS[r - 1] + SIZES[r - 1]; k++) {
        var pair = matchAt(k, state.picks), won = state.picks[k], lost = pair[0] === won ? pair[1] : pair[0];
        ul.appendChild(el("li", null, [
          el("strong", null, "“" + C.statements[won].text + "”"),
          el("span", { class: "over" }, " " + t("results.bracketOver") + " "),
          el("span", null, "“" + C.statements[lost].text + "”")
        ]));
      }
      host.appendChild(ul);
    });
  }

  function buildAllValues() {
    var host = $("all-values");
    host.textContent = "";
    VALUE_KEYS.forEach(function (k) {
      host.appendChild(el("div", { class: "av" }, [valueTag(k), el("span", null, C.values[k].words.join(", "))]));
    });
  }

  /* ---------- Printout ---------- */
  function buildPrint() {
    if (state.picks.length < TOTAL) return;
    var sheet = $("print-sheet"), tops = topValues(), lv = levels(state.picks);
    sheet.textContent = "";
    sheet.appendChild(el("div", { class: "ps-head" }, [
      el("span", { class: "ps-title" }, t("results.printTitle")),
      el("img", { src: "img/ja-canada-lockup.png", alt: t("common.logoAlt") })
    ]));
    sheet.appendChild(el("div", { class: "ps-meta" }, [
      el("span", null, [t("common.nameLine") + ": ", el("span", { class: "line" })]),
      el("span", null, t("common.dateLine") + ": " + Kit.today())
    ]));
    sheet.appendChild(el("div", { class: "ps-h" }, t(tops.length === 1 ? "results.titleOne" : "results.titleTwo")));
    if (tops.length === 1) sheet.appendChild(el("p", { class: "ps-small" }, t("results.sameValue")));
    var grid = el("div", { class: tops.length === 1 ? "" : "ps-grid" });
    tops.forEach(function (v) {
      var V = C.values[v];
      var box = el("div", { class: "ps-box fill" }, [el("h4", null, V.name), el("p", null, V.meaning)]);
      finalStatements(v).forEach(function (s) { box.appendChild(el("p", { class: "ps-small" }, t("results.youPicked") + ": “" + C.statements[s].text + "”")); });
      var tags = el("p");
      V.words.forEach(function (w) {
        tags.appendChild(el("span", { class: "ps-tag" + (state.words[v] === w ? " on" : "") }, w + (state.words[v] === w ? " (" + t("results.wordChosen") + ")" : "")));
      });
      box.appendChild(tags);
      grid.appendChild(box);
    });
    sheet.appendChild(grid);

    var two = el("div", { class: "ps-grid" });
    var left = el("div");
    left.appendChild(el("div", { class: "ps-h" }, t("results.chartTitle")));
    var ul = el("ul", { class: "ps-list" });
    VALUE_KEYS.slice().sort(function (a, b) { return lv[b] - lv[a]; }).forEach(function (k) {
      ul.appendChild(el("li", null, [el("strong", null, C.values[k].name), ": " + C.results.chartLevels[lv[k]]]));
    });
    left.appendChild(ul);
    two.appendChild(left);
    var right = el("div");
    right.appendChild(el("div", { class: "ps-h" }, t("results.carryTitle")));
    right.appendChild(el("div", { class: "ps-box yellow" }, el("p", null, el("strong", null, $("carry-q").textContent))));
    if (state.guess.length) {
      right.appendChild(el("div", { class: "ps-h" }, t("results.printGuess")));
      right.appendChild(el("p", null, state.guess.map(function (k) { return C.values[k].name; }).join(", ")));
    }
    right.appendChild(el("div", { class: "ps-h" }, t("results.printStep")));
    var stepText = ($("own-step").value || "").trim() || (state.step != null ? C.results.steps[state.step] : "");
    right.appendChild(stepText ? el("p", null, stepText) : el("div", { class: "ps-write" }));
    two.appendChild(right);
    sheet.appendChild(two);

    sheet.appendChild(el("div", { class: "ps-h" }, t("results.talkTitle")));
    sheet.appendChild(el("p", { class: "ps-small" }, t("results.talkText")));
    sheet.appendChild(el("div", { class: "ps-h" }, t("results.allValuesTitle")));
    var all = el("p", { class: "ps-small" });
    VALUE_KEYS.forEach(function (k, i) { all.appendChild(el("span", null, [el("strong", null, C.values[k].name), ": " + C.values[k].words.join(", ") + (i < VALUE_KEYS.length - 1 ? "  |  " : "")])); });
    sheet.appendChild(all);
    sheet.appendChild(el("div", { class: "ps-foot" }, [el("span", null, t("results.snapshot")), el("span", null, t("results.printFooter"))]));
  }

  function restart() {
    state.picks = []; state.guess = []; state.words = {}; state.step = null; state.ownStep = "";
    Kit.resetCompletion();
    syncGuess();
    $("print-sheet").replaceChildren();
    $("screen-intro").classList.remove("is-cover");
    ValuesScene.setLevels(levels([]), { animate: false, force: true });
    Kit.show("screen-intro", { focus: "intro-title" });
    moveStage("slot-intro");
    intro();
  }

  /* ---------- Keyboard ---------- */
  var keyboardUser = false;
  window.addEventListener("keydown", function (e) {
    if (e.key === "Tab" || e.key === "Enter" || e.key === " " || e.key.indexOf("Arrow") === 0) keyboardUser = true;
    if (/^[12]$/.test(e.key)) keyboardUser = true;
    if (Kit.screen() !== "screen-play" || state.busy || e.altKey || e.ctrlKey || e.metaKey) return;
    var cards = $("duel").querySelectorAll(".pick-card");
    if (cards.length !== 2) return;
    if (e.key === "1" || e.key === "ArrowLeft") { e.preventDefault(); cards[0].click(); }
    else if (e.key === "2" || e.key === "ArrowRight") { e.preventDefault(); cards[1].click(); }
  });
  window.addEventListener("pointerdown", function () { keyboardUser = false; });

  /* ---------- Start-up ---------- */
  function init() {
    Kit.init();
    Kit.onScreen = arrangeHud;
    Kit.onCover = intro;
    Kit.onPref(function () {
      if (introIndex < 0) return;
      if (!Kit.motionOK()) { showThrough(3); ValuesScene.cue("ready"); }
      else showThrough(introIndex);
    });
    progress = Kit.progress($("play-bar"), SIZES, t("meta.name"));
    var panels = document.querySelectorAll(".walk-step");
    panels.forEach(function (panel,i) { if (i) panel.querySelector("h1").id = "walk-title-"+(i+1); });
    walk = Kit.walk($("walk-nav"), {
      panels: panels, titles: C.results.walk.steps, skip: t("results.walk.skip"), onChange: changeStep
    });
    var colours = {};
    VALUE_KEYS.forEach(function (k) { colours[k] = LOOK[k].fill; });
    moveStage("slot-intro");
    ValuesScene.onFrame = positionMarkers;
    ValuesScene.init($("stage"), colours).then(placeSpots);
    ValuesScene.cue("closed");
    buildGuess();
    window.addEventListener("resize", function () { arrangeHud(); placeSpots(); });
    $("listen").addEventListener("click", intro);
    $("skip-intro").addEventListener("click", Kit.beats.skip);
    $("start").addEventListener("click", guess);
    $("open-all").addEventListener("click", function () { openRest(false); });
    $("guess-go").addEventListener("click", function () { Kit.sound.play("pick", 0.3); startPlay(); });
    $("guess-skip").addEventListener("click", function () { state.guess = []; syncGuess(); startPlay(); });
    $("undo").addEventListener("click", undo);
    $("round-undo").addEventListener("click", undo);
    $("round-go").addEventListener("click", function () { Kit.toast(null); Kit.sound.play("tap"); startPlay(); });
    $("print").addEventListener("click", function () { buildPrint(); Kit.print(); });
    $("restart").addEventListener("click", restart);
    $("own-step").addEventListener("input", function () { state.ownStep = $("own-step").value; });
    Kit.onBeforePrint(buildPrint);

    Kit.show("screen-intro", { focus: "intro-title" });

    /* Test hook: with ?qa=1, QA.fill([0,1,0,...]) plays the bracket (0 = first card, 1 = second). */
    if (Kit.flag("qa")) {
      window.QA = {
        state: state, levels: function () { return levels(state.picks); },
        step: function (n) {
          if (Kit.screen() !== "screen-results") window.QA.fill();
          openRest(true);
          walk.go(n);
        },
        fill: function (seq) {
          introIndex = -1;
          ValuesScene.cue("ready");
          state.picks = [];
          for (var k = 0; k < TOTAL; k++) state.picks.push(matchAt(k, state.picks)[(seq && seq[k]) || 0]);
          showResults();
        }
      };
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
