/* INTERESTS & SKILLS: the scenes, the guess, the tie-break, the skills check-in, the results and the printout.
   Wording: js/content.js (and js/content-onet.js for the optional O*NET item set, ?items=onet).
   Towers and wheel: js/scene.js.  Shared helpers: js/kit.js.
   Nothing is stored or sent. The picks live in memory while the page is open. */

(function () {
  "use strict";

  var C = window.ACTIVITY_CONTENT, O = window.ONET_ITEMS, $ = Kit.$, el = Kit.el, t = Kit.t;
  var ONET = (Kit.flag("items") || (C.meta && C.meta.items) || "ja") === "onet" && !!O;
  /* Colours and icons for the 6 interest areas (JA palette; the ink colour passes AA on its fill).
     Neighbours on the wheel get colours that are easy to tell apart. Colour is never the only cue:
     every area also has its icon and its name. */
  var LOOK = {
    R: { fill: "#8FC440", ink: "#22404D", icon: "img/icons/realistic.png" },
    I: { fill: "#28708B", ink: "#FFFFFF", icon: "img/icons/investigative.png" },
    A: { fill: "#E3E24F", ink: "#22404D", icon: "img/icons/artistic.png" },
    S: { fill: "#00C0CA", ink: "#22404D", icon: "img/icons/social.png" },
    E: { fill: "#00763D", ink: "#FFFFFF", icon: "img/icons/enterprising.png" },
    C: { fill: "#99D9DF", ink: "#22404D", icon: "img/icons/conventional.png" }
  };
  var ORDER = C.order;

  /* The screens of things to tap. Default: JA's 6 scenes, one card per interest area in each.
     With ?items=onet: the 6 sections of the O*NET form, 10 activities each, untouched. */
  var SCENES = ONET
    ? O.sections.map(function (s) { return { area: s.a, total: s.total, tiles: s.items.map(function (x) { return { a: s.a, text: x }; }) }; })
    : C.scenes;
  var MAX = ONET ? 10 : C.scenes.length;         // the most one area can score

  var state;
  function freshState() {
    state = { scene: 0, cursor: 0, picks: SCENES.map(function () { return {}; }), guess: [], tieChoice: [], skills: {}, step: null, ownStep: "" };
  }
  freshState();

  /* ---------- Scoring ---------- */
  function scores() {
    var sc = {};
    ORDER.forEach(function (k) { sc[k] = 0; });
    SCENES.forEach(function (s, si) { s.tiles.forEach(function (tile, ti) { if (state.picks[si][ti]) sc[tile.a]++; }); });
    return sc;
  }
  function totalPicked() { var sc = scores(); return ORDER.reduce(function (n, k) { return n + sc[k]; }, 0); }
  /* Works out the top areas (up to 3, and only areas with at least one pick).
     If areas are tied for the last spot, the student chooses: "need" says how many, from "tied". */
  function analyse() {
    var sc = scores();
    var sorted = ORDER.slice().sort(function (a, b) { return sc[b] - sc[a] || ORDER.indexOf(a) - ORDER.indexOf(b); });
    var positive = sorted.filter(function (k) { return sc[k] > 0; });
    if (!positive.length) return { sure: [], tied: ORDER.slice(), need: 3, min: 1, zero: true };
    if (positive.length <= 3) return { sure: positive, tied: [], need: 0 };
    var cut = sc[positive[2]];
    var sure = positive.filter(function (k) { return sc[k] > cut; }), tied = positive.filter(function (k) { return sc[k] === cut; });
    if (sure.length + tied.length <= 3) return { sure: sure.concat(tied), tied: [], need: 0 };
    return { sure: sure, tied: tied, need: 3 - sure.length, min: 3 - sure.length };
  }
  function topAreas() {
    var a = analyse();
    if (!a.need) return a.sure;
    var chosen = state.tieChoice.filter(function (k) { return a.tied.indexOf(k) >= 0; }).slice(0, a.need);
    return a.sure.concat(chosen);
  }
  function names(arr) {
    var n = arr.map(function (k) { return C.areas[k] ? C.areas[k].name : k; });
    return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1];
  }
  function draftFlag() { return el("span", { class: "draft-flag" }, t("common.draft")); }

  var size = SCENES[0].tiles.length, total = SCENES.length * size;
  var progress, walk, pending, busy, earned, resultsReady, opened = new Set();
  var flights = new Set(), selectedPair, selectedArea;
  var skillOrder, tied, skillIndex, noteTimer, beatIndex, runBeats;
  var W = C.results.walk;

  function picture(k) {
    return el("img", { src: "img/art/area-" + k + ".webp", alt: "", width: 480, height: 480 });
  }
  function moveStage(id) {
    if ($("stage").parentNode !== $(id)) $(id).prepend($("stage"));
    InterestScene.resize();
    positionMarkers();
  }
  function arrangeHud() {
    var play = Kit.screen() === "screen-play" || Kit.screen() === "screen-opener";
    $("hud").hidden = !play;
    var home = Kit.home();
    if (home) {
      if (play && window.innerWidth >= 1000) $("hud").prepend(home);
      else document.querySelector(".logo").after(home);
    }
  }
  function diagram() {
    return Kit.svg("svg", { viewBox:"0 0 280 78", "aria-hidden":"true" }, [
      Kit.svg("rect", {x:51,y:1,width:178,height:42,rx:9,fill:"white"}),
      Kit.svg("path", {d:"M72 16H208M96 28H184",stroke:"#285f74","stroke-width":5,"stroke-linecap":"round"}),
      Kit.svg("rect", {x:51,y:50,width:84,height:25,rx:7,fill:"none",stroke:"#99d9df","stroke-width":3}),
      Kit.svg("rect", {x:145,y:50,width:84,height:25,rx:7,fill:"#e3e24f"}),
      Kit.svg("path", {d:"M87 57l11 11m0-11l-11 11",stroke:"white","stroke-width":3}),
      Kit.svg("path", {d:"M179 62l6 6 10-12",stroke:"#22404d",fill:"none","stroke-width":3})
    ]);
  }
  function displayBeat() {
    if (!runBeats) return;
    var intro = Kit.screen() === "screen-intro", host = $(intro ? "beats" : "skill-beats");
    var all = !Kit.motionOK();
    host.replaceChildren();
    if (intro) $("intro-title").classList.toggle("earlier", !all && beatIndex > 0);
    runBeats.forEach(function (beat,i) {
      if ((!all && beatIndex !== i) || (intro && !i)) return;
      if (beat.show) host.append(el("blockquote", null, beat.show));
      else {
        var row = el("div", beat.chips ? "beat-chips" : "beat-steps",
          (beat.chips || beat.steps).map(function (s) { return el("span", null, s); }));
        host.append(beat.cue === "how" ? el("div", "how", [diagram(),row]) : row);
      }
    });
    if (intro) InterestScene.cue(all ? "ready" : runBeats[beatIndex].cue);
  }
  function narrate(list, intro) {
    runBeats = list;
    beatIndex = 0;
    displayBeat();
    Kit.beats.run(list, {
      caption: $(Kit.screen()).querySelector(".caption-line"),
      duplicate: function (b) { return !intro && b.say === C.skills.title; },
      onBeat: function (beat,i) { if (i !== beatIndex) { beatIndex = i; displayBeat(); } },
      onDone: function () {
        if (!intro) return;
        if (beatIndex !== list.length-1) { beatIndex = list.length-1; displayBeat(); }
        if (document.activeElement === $("skip-intro")) $("start").focus();
        $("skip-intro").hidden = true;
      }
    });
  }
  function intro() {
    $("intro-title").textContent = C.beats.intro[0].show;
    $("intro-title").focus({preventScroll:true});
    window.scrollTo(0,0);
    $("skip-intro").hidden = false;
    var list = C.beats.intro;
    if (ONET) {
      list = list.slice(0,3).map(function (beat) { return Object.assign({},beat,{clip:null}); });
      list.push({cue:"ready", say:O.ui.introNote, show:O.ui.introNote});
    }
    narrate(list,true);
  }
  function guess() {
    runBeats = null;
    Kit.sound.unlock();
    Kit.sound.play("pick",0.2);
    InterestScene.cue("ready");
    Kit.show("screen-guess");
  }

  function areaCard(k) {
    var area = C.areas[k];
    return el("button", {class:"guess-card area-card", type:"button", "aria-pressed":"false", "data-a":k}, [
      el("span","g-art",picture(k)),
      el("span","g-text",[el("strong",null,area.plain),el("span",null,area.name)])
    ]);
  }


  function pickerGrid(gridId, keys, chosen, limit, onChange) {
    var grid = $(gridId);
    grid.textContent = "";
    keys.forEach(function (k) {
      var b = areaCard(k);
      b.addEventListener("click", function () {
        var i = chosen.indexOf(k);
        if (i >= 0) chosen.splice(i, 1);
        else { if (chosen.length >= limit) chosen.shift(); chosen.push(k); }
        Kit.sound.play("tap");
        sync();
      });
      grid.appendChild(b);
    });
    function sync() {
      grid.querySelectorAll(".area-card").forEach(function (b) { b.setAttribute("aria-pressed", String(chosen.indexOf(b.getAttribute("data-a")) >= 0)); });
      onChange();
    }
    sync();
  }

  /* ---------- Guess ---------- */
  function buildGuess() {
    pickerGrid("guess-grid", ORDER, state.guess, 2, function () {
      $("guess-count").textContent = t("guess.count", { n: state.guess.length });
      $("guess-slots").replaceChildren();
      [0,1].forEach(function (i) {
        var k = state.guess[i];
        $("guess-slots").append(el("div","guess-slot",k ? [picture(k),C.areas[k].name] : null));
      });
      $("guess-go").disabled = state.guess.length === 0;
    });
  }

  function clearPending() {
    clearTimeout(pending);
    clearTimeout(noteTimer);
    $("built").hidden = true;
    flights.forEach(function (flight) { flight.cancel(); });
    flights.clear();
    busy = false;
    Kit.toast(null);
    $("stage").querySelectorAll(".landing").forEach(function (node) { node.remove(); });
  }
  function updateHud() {
    var done = state.cursor, si = Math.min(SCENES.length-1, Math.floor(done/size));
    var n = done === total ? size : 1 + done%size;
    var group = {n:si+1,total:SCENES.length};
    var label = ONET ? Kit.fill(O.ui.sectionLabel,group) : t("play.sceneLabel",group);
    progress.set(done, ONET ? label + ", " + n + " / " + size : t("play.progressAlt",{s:si+1,n:n}));
    $("play-bar").querySelectorAll(".segment").forEach(function (node,i) {
      node.classList.toggle("passed",i < done && !state.picks[Math.floor(i/size)][i%size]);
    });
    $("togo-label").textContent = total-done === 1 ? t("play.lastOne") : t("play.toGo",{n:total-done});
    $("scene-label").textContent = ONET || Kit.screen()==="screen-opener" ? label : SCENES[state.scene].title;
    $("thumb").hidden = ONET || Kit.screen() !== "screen-play";
    $("undo").disabled = !done;
    $("stage-desc").textContent = t("play.stageLabel",{n:totalPicked()});
  }
  function startPlay() {
    clearPending();
    state.cursor = 0;
    InterestScene.calm();
    InterestScene.setScores(scores(),{animate:false,force:true});
    openScene();
  }
  function openScene() {
    state.scene = Math.floor(state.cursor/size);
    if (ONET) { deal(); return; }
    var s = SCENES[state.scene];
    $("scene-art").src = "img/art/scene-" + (state.scene+1) + ".webp";
    $("scene-title").replaceChildren(s.title,draftFlag());
    $("scene-setup").textContent = s.setup;
    Kit.show("screen-opener");
    updateHud();
    // These clips read the visible title and setup in full.
    Kit.beats.run(C.beats.scenes[state.scene],{caption:null});
    if (state.scene===3 || state.scene===5) Kit.toast(C.play.milestones[state.scene===3 ? "half" : "last"]);
  }
  function enterDeck() {
    var from = $("scene-art").getBoundingClientRect();
    $("built").hidden = true;
    deal();
    if (!Kit.motionOK()) return;
    var to = $("thumb").getBoundingClientRect();
    $("thumb").animate([
      {transform:"translate("+(from.x-to.x)+"px,"+(from.y-to.y)+"px) scale("+(from.width/to.width)+","+(from.height/to.height)+")",borderRadius:"4%",opacity:0.88},
      {transform:"none",borderRadius:"50%"}
    ],{duration:310,easing:"cubic-bezier(.2,.8,.25,1)"});
  }
  function deal() {
    var si = state.scene = Math.floor(state.cursor/size), i = state.cursor%size;
    var first = Kit.screen() !== "screen-play";
    var card = $("decision");
    $("pile").dataset.behind = Math.min(2,size-i-1);
    card.className = "decision card on-light";
    card.style.transform = "";
    $("card-count").textContent = ONET ? (i+1)+" / "+size : t("play.cardOf",{n:i+1});
    $("statement").textContent = SCENES[si].tiles[i].text;
    $("play-hint").hidden = ONET || !!state.cursor;
    if (!ONET) {
      $("thumb").src = "img/art/scene-" + (si+1) + ".webp";
      $("play-hint").textContent = t(matchMedia("(pointer:coarse)").matches ? "play.hintTouch3" : "play.hintPointer3");
    } else {
      $("onet-total").textContent = SCENES[si].total + " " + Object.keys(state.picks[si]).length;
    }
    if (first) {
      Kit.show("screen-play");
      moveStage("slot-play");
    }
    if (!ONET && (first || !i)) InterestScene.setScene(si);
    updateHud();
    void card.offsetWidth;
    card.classList.add("dealt");
    if (!first) {
      if (document.activeElement === $("statement")) Kit.announce($("card-count").textContent+". "+$("statement").textContent);
      $("statement").focus({preventScroll:true});
    }
    busy = false;
  }
  function positionMarkers() {
    var host = $("stage"), box = host.getBoundingClientRect();
    if (!box.width) return;
    function place(node,base) {
      var point = InterestScene.anchor(node.dataset.key);
      node.style.left = (point.x-base.left)+"px";
      node.style.top = (point.y-base.top)+"px";
    }
    host.querySelectorAll(".landing").forEach(function (node) { place(node,box); });
    if (Kit.screen() !== "screen-results" || $("screen-results").dataset.step !== "1") return;
    var base = $("spots").getBoundingClientRect();
    Array.from($("spots").children).forEach(function (node) { place(node,base); });
  }
  function pulse(k) {
    if (!Kit.motionOK()) return;
    var glow = el("div",{class:"landing","data-key":k,"aria-hidden":"true"});
    for (var i=0; i<8; i++) glow.append(el("i",{style:"--angle:"+(45*i+15)+"deg"}));
    $("stage").append(glow);
    positionMarkers();
    setTimeout(function () { glow.remove(); },1010);
  }
  function choose(on) {
    if (busy || Kit.screen() !== "screen-play") return;
    busy = true;
    var start = performance.now(), si = state.scene, i = state.cursor%size;
    var k = SCENES[si].tiles[i].a, card = $("decision");
    if (on) state.picks[si][i] = true;
    state.cursor++;
    state.tieChoice = [];
    $("play-hint").hidden = true;
    updateHud();
    var built = scores(), flight;
    Kit.sound.play(on ? "grow" : "tap",built[k]/MAX);
    Kit.announce(t(on ? "play.enjoyed" : "play.passed"));
    function target() { return InterestScene.anchor(k); }
    function land() {
      if (flight && !flights.delete(flight)) return;
      InterestScene.setScores(built,{changed:k});
      pulse(k);
    }
    card.classList.remove("dealt");
    if (on) {
      // The next card can be played while the previous one is still in the air.
      flight = Kit.fly(card,target(),{track:target,ms:380,done:land});
      if (flight) flights.add(flight);
      else land();
    }
    card.style.setProperty("--release",card.style.transform || "translateX(0)");
    card.style.transform = "";
    card.classList.add(on ? "won" : "lost");
    var boundary = state.cursor===total || (!ONET && state.cursor%size===0);
    var delay = !Kit.motionOK() ? 65 : !on ? 190 : boundary ? 435 : 270;
    pending = setTimeout(function () {
      if (boundary && flight && flights.has(flight)) { flight.cancel(); land(); }
      busy = false;
      if (state.cursor%size) { deal(); return; }
      if (state.cursor === total) finishScenes();
      else openScene();
      if (!ONET) {
        var count = Object.keys(state.picks[si]).length;
        $("built").hidden = false;
        $("built").textContent = count ? t("play.built",{n:count}) : t("play.builtNone");
        clearTimeout(noteTimer);
        noteTimer = setTimeout(function () { $("built").hidden = true; },1800);
      }
    },Math.max(0,delay-(performance.now()-start)));
  }
  function undo() {
    if (!state.cursor) return;
    clearPending();
    if (resultsReady) {
      resultsReady = false;
      Kit.carry.set("i",null);
      Kit.home();
    }
    var prev = state.scene;
    state.cursor--;
    var si = Math.floor(state.cursor/size);
    delete state.picks[si][state.cursor%size];
    state.tieChoice = [];
    Kit.sound.play("back");
    if (Kit.screen() !== "screen-play") InterestScene.calm();
    InterestScene.setScores(scores());
    if (!ONET && prev !== si) InterestScene.setScene(si);
    deal();
  }
  function enableSwipe(card) {
    var x,y,id;
    card.addEventListener("pointerdown",function (e) {
      if (!e.isPrimary || e.button!==0 || busy || ONET) return;
      id = e.pointerId; x = e.clientX; y = e.clientY;
      card.setPointerCapture(id);
    });
    function cancel() { id = null; card.style.transform = ""; }
    card.addEventListener("pointermove",function (e) {
      if (id !== e.pointerId) return;
      var dx = e.clientX-x, dy = Math.abs(e.clientY-y);
      if (dy>12 && dy>Math.abs(dx)) { cancel(); return; }
      if (Math.abs(dx)>10 && Kit.motionOK()) card.style.transform = "translateX("+dx+"px) rotate("+dx/30+"deg)";
    });
    card.addEventListener("pointerup",function (e) {
      if (id !== e.pointerId) return;
      var dx = e.clientX-x;
      if (Math.abs(dx)>Math.max(58,Math.abs(e.clientY-y)*1.5)) choose(dx>0);
      cancel();
    });
    card.addEventListener("lostpointercapture",cancel);
    card.addEventListener("pointercancel",cancel);
  }
  function finishScenes() {
    var a = analyse();
    if (a.need) showTie(a); else showReveal();
  }


  /* ---------- Tie-break ---------- */
  function showTie(a) {
    state.tieChoice = [];
    $("tie-eyebrow").textContent = t(a.zero ? "tie.eyebrowZero" : "tie.eyebrow");
    $("tie-title").textContent = t(a.zero ? "tie.titleZero" : "tie.title");
    $("tie-text").textContent = a.zero ? t("tie.textZero") : (a.need === 1 ? t("tie.textOne") : t("tie.textMany", { n: a.need }));
    $("tie-rule").hidden = !ONET;
    if (ONET) $("tie-rule").textContent = O.tieRule;
    pickerGrid("tie-grid", a.tied, state.tieChoice, a.need, function () {
      $("tie-count").textContent = t("tie.count", { n: state.tieChoice.length, total: a.need });
      $("tie-go").disabled = state.tieChoice.length < a.min;
    });
    Kit.show("screen-tie", { focus: "tie-title" });
  }

  /* ---------- Interests reveal ---------- */
  function guessLine(top) {
    if (!state.guess.length) return "";
    var hits = state.guess.filter(function (g) { return top.indexOf(g) >= 0; });
    if (hits.length === state.guess.length) return t("reveal.guessMatchAll", { guess: names(state.guess) });
    if (hits.length) return t("reveal.guessMatchSome", { guess: names(state.guess), hit: names(hits) });
    return t("reveal.guessMiss", { guess: names(state.guess), top: names(top.slice(0, 2)) });
  }
  function areaIcon(k, cls) { return el("span", { class: cls || "a-icon", style: "background:" + LOOK[k].fill }, el("img", { src: LOOK[k].icon, alt: "" })); }

  function orderSkills() {
    var top = topAreas();
    tied = {};
    top.forEach(function (k) {
      C.areas[k].skills.forEach(function (key) { (tied[key] = tied[key] || []).push(C.areas[k].plain); });
    });
    $("skills-tied").textContent = t("skills.tiedLead",{areas:top.map(function (k) { return C.areas[k].plain; }).join(", ")});
    skillOrder = C.skills.list.filter(function (sk) { return tied[sk.key]; })
      .concat(C.skills.list.filter(function (sk) { return !tied[sk.key]; }));
  }
  function startSkills() {
    clearPending();
    openRest(true);
    orderSkills();
    Kit.show("screen-skills");
    moveStage("slot-skills");
    narrate(C.beats.skills,false);
  }
  function skillIcon(sk) { return el("img",{src:"img/icons/"+sk.icon+".png",alt:""}); }
  function renderTokens() {
    $("tokens").replaceChildren();
    skillOrder.forEach(function (sk,i) {
      var rated = state.skills[sk.key]!=null;
      var label = (rated ? C.skills.change+" " : "")+sk.name+", "+levelLabel(sk.key);
      $("tokens").append(el("button",{type:"button",disabled:!rated,"aria-label":label,title:label,
        "aria-current":i===skillIndex ? "step" : "false", onclick:function () { rateCard(i); }},skillIcon(sk)));
    });
  }
  function rateCard(i) {
    clearPending();
    runBeats = null;
    skillIndex = i;
    var sk = skillOrder[i];
    $("skill-count").textContent = t("skills.cardOf",{n:i+1});
    $("skill-title").replaceChildren(skillIcon(sk),sk.name);
    $("example").replaceChildren(sk.example,draftFlag());
    $("goes-with").textContent = tied[sk.key] ? t("skills.goesWith",{areas:tied[sk.key].join(", ")}) : "";
    $("levels").replaceChildren();
    C.skills.levels.forEach(function (label,lv) {
      $("levels").append(el("button",{class:"btn btn-ghost",type:"button","aria-pressed":String(state.skills[sk.key]===lv),
        onclick:function () { rate(lv); }},label));
    });
    renderTokens();
    if (Kit.screen()!=="screen-rating") {
      Kit.show("screen-rating");
      moveStage("slot-rating");
    } else {
      if (document.activeElement === $("skill-title")) Kit.announce(sk.name+". "+sk.example+" "+$("goes-with").textContent);
      $("skill-title").focus({preventScroll:true});
    }
    $("skill-card").classList.remove("dealt");
    void $("skill-card").offsetWidth;
    $("skill-card").classList.add("dealt");
  }
  function rate(lv) {
    if (busy) return;
    busy = true;
    var sk = skillOrder[skillIndex];
    state.skills[sk.key] = lv;
    Array.from($("levels").children).forEach(function (b,i) { b.setAttribute("aria-pressed",String(i===lv)); });
    renderTokens();
    Kit.sound.play("pick",lv/3);
    pending = setTimeout(function () {
      busy = false;
      var next = skillOrder.findIndex(function (s) { return state.skills[s.key]==null; });
      if (next===-1) showResults(); else rateCard(next);
    },Kit.motionOK() ? 300 : 100);
  }


  function skillName(key) { var f = C.skills.list.filter(function (s) { return s.key === key; })[0]; return f ? f.name : key; }
  function levelLabel(key) { return state.skills[key] == null ? t("skills.notRated") : C.skills.levels[state.skills[key]]; }
  function skillsAt(lv) { return C.skills.list.filter(function (s) { return state.skills[s.key] === lv; }).map(function (s) { return s.name; }); }

  /* ---------- Results ---------- */
  function pairsOf(top) {
    var out = [];
    for (var i = 0; i < top.length; i++) for (var j = i + 1; j < top.length; j++) {
      var a = ORDER.indexOf(top[i]), b = ORDER.indexOf(top[j]), d = Math.abs(a - b);
      d = Math.min(d, ORDER.length - d);
      var key = a < b ? top[i] + top[j] : top[j] + top[i];
      out.push({ a: top[i], b: top[j], d: d, key: key, text: t(d === 1 ? "results.pairNext" : (d === 2 ? "results.pairNear" : "results.pairAcross"), { a: C.areas[top[i]].name, b: C.areas[top[j]].name }) });
    }
    return out;
  }
  function connectNotes(pairs) {
    var notes = [];
    if (pairs.some(function (p) { return p.d === 1; })) notes.push(t("results.nextNote"));
    pairs.filter(function (p) { return p.d === 3; }).forEach(function (p, i) {
      if (i === 0) notes.push(t("results.acrossNote"));
      var ex = C.results.acrossExamples[p.key];
      if (ex) notes.push(ex);
    });
    return notes;
  }
  function choseLine(k, sc) {
    if (!sc[k]) return t("results.youChoseSelf");
    return Kit.fill(ONET ? O.ui.youChose : C.results.youChose, { n: sc[k], max: MAX, name: C.areas[k].name });
  }
  function takeaway(top) {
    var lines = [t(top.length === 1 ? "results.takeAreasOne" : "results.takeAreasMany", {
      areas: (function () {
        var n = top.map(function (k) { return C.areas[k].name + " (" + C.areas[k].plain.toLowerCase() + ")"; });
        return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1];
      })()
    })];
    var strong = skillsAt(2), building = skillsAt(0);
    if (strong.length) lines.push(t("results.takeStrengths", { skills: strong.join(", ") }));
    if (building.length) lines.push(t("results.takeBuilding", { skills: building.join(", ") }));
    lines.push(t("results.takeQuestion"));
    return lines;
  }

  function openFind(k,quiet,focusFirst) {
    if (opened.has(k)) return;
    opened.add(k);
    InterestScene.unseal(k);
    $("spot-"+k).remove();
    var area = C.areas[k], heading = el("h2",{tabindex:"-1"},area.name);
    $("find-"+k).replaceWith(el("article","card top-card on-light",[
      el("header",null,[picture(k),el("div",null,[heading,el("strong",null,area.plain)])]),
      el("p",null,area.line),el("p","score",choseLine(k,scores()))
    ]));
    syncFinds();
    if (!quiet) {
      pulse(k);
      Kit.sound.play("reveal");
      var focus = focusFirst ? $("top-cards").querySelector("h2") : heading;
      focus.focus({preventScroll:opened.size<topAreas().length});
      if (opened.size===topAreas().length) Kit.confetti({region:$("top-cards").parentNode});
    }
  }
  function openRest(quiet) {
    var rest = topAreas().filter(function (k) { return !opened.has(k); });
    rest.forEach(function (k,i) { openFind(k,quiet || i<rest.length-1,true); });
  }
  function syncFinds() {
    var n = opened.size, m = topAreas().length;
    $("opened").textContent = t("results.walk.opened",{n:n,m:m});
    $("open-hint").hidden = n>0;
    $("open-all").hidden = n===m || m===1;
    $("screen-results").classList.toggle("has-open",n>0);
    $("screen-results").classList.toggle("all-open",n===m);
    InterestScene.resize();
    positionMarkers();
  }
  function showReveal() {
    runBeats = null;
    resultsReady = false;
    earned = false;
    $("badge").replaceChildren();
    $("screen-results").querySelectorAll("details").forEach(function (d) { d.open = false; });
    var top = topAreas();
    opened.clear();
    $("spots").replaceChildren();
    $("top-cards").replaceChildren();
    top.forEach(function (k,i) {
      var teaser = top.length===1 ? W.sealedOne : W.sealed[i];
      function open() { openFind(k); }
      var btn = Kit.sealedFind(teaser,W.open,open);
      btn.id = "find-"+k;
      $("top-cards").append(btn);
      $("spots").append(el("button",{type:"button",id:"spot-"+k,class:"gem-spot",
        "data-key":k,"aria-label":W.open+" "+teaser,onclick:open}));
    });
    syncFinds();
    buildSteps();
    enterWalk(1);
    InterestScene.setScores(scores(),{animate:false,force:true});
    InterestScene.seal(top);
    InterestScene.celebrate(top);
    positionMarkers();
    Kit.sound.play("reveal");
    var flat = InterestScene.mode()==="2d";
    if (totalPicked()) {
      var beat = flat ? {say:C.reveal.text2d} : C.beats.reveal;
      if (ONET) beat = {say:beat.say};
      Kit.beats.run(beat,{caption:$("screen-results").querySelector(".caption-line")});
    }
    buildPrint();
  }

  // Each tab owns its panel. Changing the selected area also changes the set of subject tabs.
  function tabs(host,id,label,titles,contents,onChange) {
    var bar = el("div",{class:id,role:"tablist","aria-label":label});
    var panels = contents.map(function (content,i) {
      return el("div",{role:"tabpanel",id:id+"-panel-"+i,"aria-labelledby":id+"-tab-"+i,tabindex:"0"},content);
    });
    function select(i,focus) {
      Array.from(bar.children).forEach(function (b,j) {
        b.tabIndex = j===i ? 0 : -1;
        b.setAttribute("aria-selected",String(j===i));
        panels[j].hidden = j!==i;
      });
      if (focus) {
        bar.children[i].focus();
        if (onChange) onChange(i);
      }
    }
    titles.forEach(function (title,i) {
      var btn = el("button",{role:"tab",type:"button",id:id+"-tab-"+i,"aria-controls":panels[i].id,
        onclick:function () { select(i,true); }},title);
      btn.addEventListener("keydown",function (e) {
        var count = titles.length;
        var dest = {ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[e.key];
        if (dest!=null) { e.preventDefault(); select(dest,true); }
      });
      bar.append(btn);
    });
    host.replaceChildren(bar);
    panels.forEach(function (panel) { host.append(panel); });
    select(0,false);
  }
  function explore(top) {
    var titles = top.map(function (k) { return [picture(k),C.areas[k].name]; });
    var panels = top.map(function (k) {
      var A = C.areas[k], host = el("div","topics");
      function chips(label,items) {
        return [el("h3","kicker",[label,draftFlag()]), el("ul","jobs",items.map(function (j) { return el("li",null,j); }))];
      }
      var booths = [el("h3","kicker",[C.results.boothsLabel,draftFlag()]),
        el("ul","booth-list",A.booths.map(function (b) {
          return el("li",null,[el("strong",null,t("results.boothName",{booth:b[0]})+": "),b[1].join(", ")]);
        }))];
      if (A.sectors.length) booths.push(el("p",null,[C.results.sectorsLead+" ",el("strong",null,A.sectors.join(", "))]));
      booths.push(el("p","challenge",C.results.challenge));
      tabs(host,"topic-"+k,A.name,W.tabs,[chips(C.results.jobsLabel,A.jobs),chips(C.results.subjectsLabel,A.subjects),booths]);
      return [el("h2","section-title",C.results.profileLabel),el("p",null,A.profile),host];
    });
    selectedArea = top[0];
    tabs($("explore"),"areas",W.cardTop,titles,panels,function (i) {
      selectedArea = top[i];
      InterestScene.highlight(selectedArea);
      pulse(selectedArea);
    });
  }
  function groupSkills() {
    $("skill-summary").replaceChildren();
    [2,1,0].forEach(function (lv) {
      var group = el("div","card on-light",el("h2",null,C.skills.levels[lv]));
      C.skills.list.forEach(function (s) {
        if (state.skills[s.key]===lv) group.append(el("p",null,[skillIcon(s),s.name]));
      });
      if (!skillsAt(lv).length) group.append(el("p",null,W.cardNone));
      $("skill-summary").append(group);
    });
    var questions = C.results.ask;
    tabs($("questions"),"ask",C.results.askTitle,questions.map(function (_,i) { return String(i+1); }),questions);
  }
  function summary() {
    $("card-tops").replaceChildren();
    topAreas().forEach(function (k) {
      var area = C.areas[k];
      $("card-tops").append(el("div","card-value",[picture(k),el("div",null,[el("strong",null,area.name),el("p",null,area.plain)])]));
    });
    $("strong").textContent = skillsAt(2).join(", ") || W.cardNone;
    $("building").textContent = skillsAt(0).join(", ") || W.cardNone;
    var plan = state.ownStep.trim() || C.results.steps[state.step];
    $("my-step").hidden = !plan;
    if (plan) $("my-step").replaceChildren(el("strong",null,C.results.printStep+": "),plan);
    if (!earned) {
      var glyph = Kit.svg("svg",{viewBox:"0 0 48 48",fill:"none",stroke:"currentColor","stroke-width":2.5,"stroke-linejoin":"round"},[
        Kit.svg("path",{d:"M5 39h38M9 39V21l8-6 8 6v18m-10 0V28h5v11m5-17V9h13v30M30 15h3m-3 6h3m-3 6h3m-3 6h3"})
      ]);
      var badge = Kit.badge(glyph,W.badge,W.badgeText);
      badge.classList.add("earned");
      $("badge").replaceChildren(badge);
      earned = true;
    }
  }
  function enterWalk(n) {
    Kit.show("screen-results",{focus:n===1 ? "results-title" : "walk-title-"+n});
    moveStage("slot-results");
    walk.go(n);
  }
  function changeStep(n) {
    var screen = $("screen-results");
    var previous = screen.dataset.step;
    screen.dataset.step = n;
    screen.setAttribute("aria-labelledby",screen.querySelector(".walk-step:not([hidden]) h1").id);
    if (n!==2 || previous!=="2") Kit.beats.stop();
    if (n===2) {
      InterestScene.highlight(selectedArea);
      if (!state.heardResults) {
        state.heardResults = true;
        Kit.beats.run(C.beats.results,{caption:screen.querySelector(".caption-line")});
      }
    } else if (previous==="2") InterestScene.highlight(null);
    screen.querySelectorAll(".confetti").forEach(function (c) { c.remove(); });
    // Until skills are rated, the reveal's own Next button is the only way forward.
    var nav = $("walk-nav");
    nav.querySelector(".walk-skip").hidden = !resultsReady || n===6;
    nav.querySelectorAll(".walk-dot").forEach(function (dot,i) { dot.disabled = !resultsReady && i>0; });
    nav.querySelectorAll(".walk-nav > .btn").forEach(function (btn,i) { btn.hidden = n===1 || (i===1 && n===6); });
    nav.querySelector(".walk-print").hidden = n===6;
    if (n===6) summary();
    else if (earned) $("badge").firstChild.classList.remove("earned");
    InterestScene.resize();
    positionMarkers();
  }


  function drawWheel() {
    InterestScene.radar($("radar"),scores(),{
      labels:true, top:topAreas(), max:MAX, pair:selectedPair
    });
    Array.from($("score-list").children).forEach(function (li,i) {
      li.classList.toggle("connected",!!selectedPair && selectedPair.indexOf(ORDER[i])>=0);
    });
  }
  function comparePairs(top) {
    var pairs = pairsOf(top), host = $("pair-view");
    $("connect-panel").hidden = host.hidden = !pairs.length;
    $("bigger").classList.toggle("solo",!pairs.length);
    host.replaceChildren();
    function select(i) {
      selectedPair = pairs.length ? [pairs[i].a,pairs[i].b] : null;
      drawWheel();
    }
    if (pairs.length) {
      var labels = pairs.map(function (pair) {
        return C.areas[pair.a].name+" + "+C.areas[pair.b].name;
      });
      var panels = pairs.map(function (pair) {
        return [el("p","pair-sentence",pair.text)].concat(connectNotes([pair]).map(function (note) {
          return el("p",null,note);
        }));
      });
      tabs(host,"pairs",C.results.connectTitle,labels,panels,select);
    }
    select(0);
  }
  function skillLinks(top) {
    var host = $("skill-links");
    host.replaceChildren();
    top.forEach(function (k) {
      var area = C.areas[k], two = area.skills;
      var line = t("results.skillsLink",{area:area.name,s1:skillName(two[0]),s2:skillName(two[1])});
      var row = el("div",{class:"skill-match",role:"group","aria-labelledby":"area-"+k,"aria-describedby":"link-"+k},[
        el("h2",{id:"area-"+k},[picture(k),area.name,draftFlag()]),
        el("span",{id:"link-"+k,hidden:true},line),
        el("span","sr-only",C.results.youSaid)
      ]);
      two.forEach(function (key) {
        var sk = C.skills.list.find(function (s) { return s.key===key; });
        row.append(el("div","skill-chip",[skillIcon(sk),el("div",null,[
          el("strong",null,sk.name),el("span",null,levelLabel(key))
        ])]));
      });
      host.append(row);
    });
  }
  function showResults() {
    resultsReady = true;
    var top = topAreas(), sc = scores();
    orderSkills();
    explore(top);
    groupSkills();
    $("guess-line").textContent = guessLine(top) || W.noGuess;

    // The wheel, with the same numbers as a list
    var sl = $("score-list");
    sl.textContent = "";
    sl.setAttribute("aria-label", t("results.wheelAlt"));
    ORDER.forEach(function (k) {
      var isTop = top.indexOf(k) >= 0;
      sl.appendChild(el("li", { class: isTop ? "is-top" : "" }, [
        areaIcon(k, "s-icon"),
        el("span", null, t("results.scoreLine", { name: C.areas[k].name, n: sc[k], max: MAX })),
        isTop ? el("span", { class: "s-top" }, [el("span", { "aria-hidden": "true" }, "★"), el("span", { class: "sr-only" }, t("results.topMark"))]) : null
      ]));
    });

    comparePairs(top);
    skillLinks(top);

    // Links
    var ll = $("links");
    ll.textContent = "";
    C.results.links.forEach(function (L) {
      ll.appendChild(el("li", null, [
        el("a", { href: L.url, target: "_blank", rel: "noopener" }, [L.label, el("span", { class: "sr-only" }, " " + t("common.newTab"))]),
        el("span", { class: "ext" }, " " + L.ext)
      ]));
    });
    $("cec-link").href = t("results.cecUrl");
    var tested = $("tested");
    tested.textContent = "";
    tested.appendChild(document.createTextNode(t("results.testedText") + " "));
    tested.appendChild(el("a", { href: t("results.testedUrl"), target: "_blank", rel: "noopener" }, [t("results.testedLabel"), el("span", { class: "sr-only" }, " " + t("common.newTab"))]));
    if (ONET) $("snapshot-text").textContent = O.ui.snapshot;

    // Takeaway
    var tk = $("take-list");
    tk.textContent = "";
    takeaway(top).forEach(function (x) { tk.appendChild(el("li", null, x)); });

    buildSteps();
    buildAllAreas(sc, top);
    buildPicks();

    enterWalk(2);
    Kit.sound.play("done");
    buildPrint();
    // For the "My career snapshot" page: area names and skill names ride along in the link. Nothing is stored.
    Kit.carry.set("i", { top: top.map(function (k) { return C.areas[k].name + " (" + C.areas[k].plain.toLowerCase() + ")"; }), strong: skillsAt(2), building: skillsAt(0) });
    Kit.home();
    Kit.snapshotPanel($("snap-panel"), "i");
    Kit.complete({ activity: C.meta.id });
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

  function areaTag(k) {
    return el("span", { class: "atag", style: "--ac:" + LOOK[k].fill + ";--ai:" + LOOK[k].ink }, [el("img", { src: LOOK[k].icon, alt: "" }), C.areas[k].name]);
  }
  function buildAllAreas(sc, top) {
    var host = $("all-areas");
    host.textContent = "";
    ORDER.forEach(function (k) {
      host.appendChild(el("div", { class: "aa" }, [
        el("p", { class: "aa-head" }, [areaTag(k), el("span", { class: "aa-score" }, t("reveal.score", { n: sc[k], max: MAX }))]),
        el("p", null, C.areas[k].profile)
      ]));
    });
  }
  function buildPicks() {
    var host = $("picks-list");
    host.textContent = "";
    if (ONET) $("picks-summary").textContent = O.ui.picksTitle;
    SCENES.forEach(function (s, si) {
      host.appendChild(el("h3", { class: "pk-h" }, ONET ? Kit.fill(O.ui.sectionName, { n: si + 1 }) : s.title));
      var picked = s.tiles.filter(function (tile, ti) { return state.picks[si][ti]; });
      if (!picked.length) host.appendChild(el("p", { class: "muted" }, t("results.picksNone")));
      if (ONET) {
        if (picked.length) host.append(el("ul","pk-list",picked.map(function (tile) { return el("li",null,tile.text); })));
      } else {
        host.append(el("ul","pk-list",s.tiles.map(function (tile,i) {
          return el("li",null,[tile.text,el("strong",null,state.picks[si][i] ? C.play.enjoy : C.play.notForMe)]);
        })));
      }
    });
  }

  /* ---------- Printout ---------- */
  function creditNode(cls) {
    return el("p", { class: cls }, [O.sponsor + " " + O.credit + " ", el("a", { href: O.licenceUrl, target: "_blank", rel: "noopener license" }, O.licenceLabel), " (" + O.licenceUrl + ")"]);
  }
  function buildPrint() {
    var sheet = $("print-sheet");
    if (Kit.screen() !== "screen-results") return;
    var top = topAreas(), sc = scores();
    sheet.textContent = "";
    sheet.appendChild(el("div", { class: "ps-head" }, [
      el("span", { class: "ps-title" }, t("results.printTitle")),
      el("img", { src: "img/ja-canada-lockup.png", alt: t("common.logoAlt") })
    ]));
    sheet.appendChild(el("div", { class: "ps-meta" }, [
      el("span", null, [t("common.nameLine") + ": ", el("span", { class: "line" })]),
      el("span", null, t("common.dateLine") + ": " + Kit.today())
    ]));

    sheet.appendChild(el("div", { class: "ps-h" }, t("results.printTop")));
    var grid = el("div", { class: top.length >= 3 ? "ps-grid-3" : (top.length === 2 ? "ps-grid" : "") });
    top.forEach(function (k) {
      var A = C.areas[k];
      grid.appendChild(el("div", { class: "ps-box fill" }, [
        el("h4", null, A.name + ": " + A.plain),
        el("p", { class: "ps-small" }, choseLine(k, sc)),
        el("p", { class: "ps-small" }, A.profile),
        el("p", { class: "ps-small" }, [el("strong", null, t("results.jobsLabel") + ": "), A.jobs.join(", ")]),
        el("p", { class: "ps-small" }, [el("strong", null, t("results.boothsLabel") + ": "), (A.booths || []).map(function (b) { return b[0]; }).join(", ")])
      ]));
    });
    sheet.appendChild(grid);

    var two = el("div", { class: "ps-grid" });
    var left = el("div");
    left.appendChild(el("div", { class: "ps-h" }, t("results.wheelTitle")));
    var art = el("div", { class: "ps-wheel" });
    InterestScene.radar(art, sc, { labels: true, top: top, max: MAX, theme: "print" });
    left.appendChild(art);
    if (state.guess.length) left.appendChild(el("p", { class: "ps-small" }, [el("strong", null, t("results.printGuess") + ": "), state.guess.map(function (k) { return C.areas[k].name; }).join(", ")]));
    two.appendChild(left);

    var right = el("div");
    var pairs = pairsOf(top);
    if (pairs.length) {
      right.appendChild(el("div", { class: "ps-h" }, t("results.printConnect")));
      right.appendChild(el("p", { class: "ps-small" }, pairs.map(function (p) { return p.text; }).concat(connectNotes(pairs)).join(" ")));
    }
    right.appendChild(el("div", { class: "ps-h" }, t("results.printSkills")));
    right.appendChild(el("ul", { class: "ps-list ps-cols" }, C.skills.list.map(function (sk) { return el("li", null, [el("strong", null, sk.name), ": " + levelLabel(sk.key)]); })));
    two.appendChild(right);
    sheet.appendChild(two);

    var three = el("div", { class: "ps-grid" });
    var qa = el("div");
    qa.appendChild(el("div", { class: "ps-h" }, t("results.printAsk")));
    qa.appendChild(el("ul", { class: "ps-list ps-small" }, C.results.ask.map(function (q) { return el("li", null, q); })));
    qa.appendChild(el("div", { class: "ps-h" }, t("results.printStep")));
    var stepText = ($("own-step").value || "").trim() || (state.step != null ? C.results.steps[state.step] : "");
    qa.appendChild(stepText ? el("p", null, stepText) : el("div", { class: "ps-write" }));
    three.appendChild(qa);
    var nx = el("div");
    nx.appendChild(el("div", { class: "ps-h" }, t("results.takeTitle")));
    nx.appendChild(el("div", { class: "ps-box yellow" }, el("ul", { class: "ps-list ps-small" }, takeaway(top).map(function (x) { return el("li", null, x); }))));
    three.appendChild(nx);
    sheet.appendChild(three);

    sheet.appendChild(el("p", { class: "ps-small ps-talk" }, [el("strong", null, t("results.talkTitle") + ": "), t("results.talkText")]));
    sheet.appendChild(el("div", { class: "ps-foot" }, [el("span", null, ONET ? O.ui.snapshot : t("results.snapshot")), el("span", null, t("results.printFooter"))]));
    if (ONET) sheet.appendChild(creditNode("ps-credit"));
  }

  function restart() {
    clearPending();
    freshState();
    Kit.resetCompletion();
    Kit.carry.set("i",null);
    InterestScene.calm();
    InterestScene.setScores(scores(),{animate:false,force:true});
    buildGuess();
    $("print-sheet").replaceChildren();
    $("screen-intro").classList.remove("is-cover");
    Kit.show("screen-intro");
    moveStage("slot-intro");
    intro();
  }
  window.addEventListener("keydown",function (e) {
    if (busy || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (Kit.screen()==="screen-play") {
      if (e.key==="1" || (!ONET && e.key==="ArrowLeft")) { e.preventDefault(); choose(false); }
      if (e.key==="2" || (!ONET && e.key==="ArrowRight")) { e.preventDefault(); choose(true); }
    } else if (Kit.screen()==="screen-rating" && /^[123]$/.test(e.key)) {
      e.preventDefault(); rate(Number(e.key)-1);
    }
  });
  function init() {
    Kit.init();
    Kit.onScreen = arrangeHud;
    Kit.onCover = intro;
    Kit.onPref(function () {
      displayBeat();
      if (!Kit.motionOK()) {
        $("thumb").getAnimations().forEach(function (a) { a.cancel(); });
        if (flights.size) {
          flights.forEach(function (flight) { flight.cancel(); });
          flights.clear();
          InterestScene.setScores(scores(),{animate:false});
        }
      }
    });
    if (ONET) {
      document.documentElement.dataset.items = "onet";
      document.querySelector('[data-k="cover.time"]').textContent = O.ui.time;
      $("onet-heading").textContent = O.ui.heading;
      $("onet-heading").hidden = $("onet-total").hidden = $("onet-instruction").hidden = false;
      $("onet-copy").textContent = O.instruction;
      $("onet-counting").textContent = O.ui.counting;
      $("onet-source").hidden = false;
      var agency = O.credit.match(/\(([^)]+)\)/);
      $("onet-byline").textContent = [O.title,agency && agency[1],O.licenceLabel].filter(Boolean).join(" · ");
      document.querySelectorAll("[data-onet-credit]").forEach(function (n) {
        n.hidden = false;
        n.replaceChildren(...creditNode("").childNodes);
      });
    }
    progress = Kit.progress($("play-bar"),SCENES.map(function (s) { return s.tiles.length; }),C.meta.name);
    var panels = document.querySelectorAll(".walk-step");
    panels.forEach(function (p,i) { if (i) p.querySelector("h1").id = "walk-title-"+(i+1); });
    walk = Kit.walk($("walk-nav"),{panels:panels,titles:W.steps,skip:W.skip,onChange:changeStep});
    var labels = {};
    ORDER.forEach(function (k) { labels[k] = C.areas[k].name; });
    moveStage("slot-intro");
    InterestScene.onFrame = positionMarkers;
    InterestScene.init($("stage"),LOOK,labels,MAX).then(function (mode) {
      if (mode==="3d") Kit.dragCue($("stage"));
      positionMarkers();
    });
    buildGuess();
    function click(id,fn) { $(id).addEventListener("click",fn); }
    click("listen",intro);
    click("skip-intro",Kit.beats.skip);
    click("start",guess);
    click("guess-go",startPlay);
    click("guess-skip",function () { state.guess.length = 0; buildGuess(); startPlay(); });
    click("open-scene",enterDeck);
    click("pass",function () { choose(false); });
    click("enjoy",function () { choose(true); });
    enableSwipe($("decision"));
    click("undo",undo);
    click("tie-back",undo);
    click("tie-go",showReveal);
    click("reveal-change",undo);
    click("reveal-go",startSkills);
    click("open-all",function () { openRest(false); });
    click("skills-start",function () {
      var next = skillOrder.findIndex(function (s) { return state.skills[s.key]==null; });
      rateCard(Math.max(0,next));
    });
    click("skills-back",function () { clearPending(); enterWalk(1); });
    click("revise",function () { rateCard(0); });
    click("print",function () { buildPrint(); Kit.print(); });
    click("restart",restart);
    $("own-step").addEventListener("input",function () { state.ownStep = $("own-step").value; buildPrint(); });
    Kit.onBeforePrint(buildPrint);
    window.addEventListener("resize",function () {
      arrangeHud();
      if (Kit.screen()==="screen-results" && resultsReady) drawWheel();
      positionMarkers();
    });
    Kit.show("screen-intro");
    if (Kit.flag("qa")) {
      var demo = {R:5,I:3,A:1,S:4,E:0,C:2};
      var rated = {communication:2,collaboration:1,creativity:2,problem:1,adaptability:0,leadership:1};
      function setPicks(target) {
        clearPending();
        state.heardResults = false;
        runBeats = null;
        state.cursor = total;
        state.scene = SCENES.length-1;
        state.picks = SCENES.map(function () { return {}; });
        state.skills = {};
        state.tieChoice = [];
        ORDER.forEach(function (k) {
          var n = (target && target[k]) || 0;
          SCENES.forEach(function (s,si) { s.tiles.forEach(function (tile,ti) {
            if (tile.a===k && n>0) { state.picks[si][ti] = true; n--; }
          }); });
        });
        InterestScene.calm();
        InterestScene.setScores(scores(),{animate:false,force:true});
      }
      window.QA = {
        state:function () { return state; }, scores:scores, analyse:analyse, top:topAreas, onet:ONET,
        reveal:function (target) { setPicks(target); finishScenes(); },
        fill:function (target,skills,tie) {
          setPicks(target);
          var a = analyse();
          state.tieChoice = tie || a.tied.slice(0,a.need);
          if (!topAreas().length) state.tieChoice = a.tied.slice(0,a.need);
          state.skills = Object.assign({},skills || rated);
          showReveal();
          openRest(true);
          showResults();
        },
        step:function (n) {
          if (Kit.screen()!=="screen-results") window.QA.fill(demo);
          else if (!resultsReady || C.skills.list.some(function (s) { return state.skills[s.key]==null; })) {
            state.skills = Object.assign({},rated,state.skills);
            openRest(true);
            showResults();
          }
          openRest(true);
          walk.go(n);
        },
        scene:function (n) {
          setPicks({});
          state.cursor = (n-1)*size;
          for (var j=0; j<state.cursor; j++) if (j%3!==1) state.picks[Math.floor(j/size)][j%size] = true;
          InterestScene.setScores(scores(),{animate:false,force:true});
          if (!ONET) InterestScene.setScene(n-1);
          deal();
        }
      };
    }
  }
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",init);
  else init();
})();

