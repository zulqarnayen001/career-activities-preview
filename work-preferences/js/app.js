/* WORK PREFERENCES: the 17 questions, the must-have and "passed on" picks, the results and the printout.
   Wording: js/content.js.  The little workday model: js/scene.js.  Shared helpers: js/kit.js.
   Nothing is stored or sent. The answers live in memory while the page is open. */

(function () {
  "use strict";

  var C = window.ACTIVITY_CONTENT, $ = Kit.$, el = Kit.el, t = Kit.t;
  var Q = C.questions, TOTAL = Q.length;

  /* JA icons for each option, in the same order as the questions in content.js. Decoration only (the words carry the meaning). */
  var ICONS = [
    ["home", "summit", "mix"],
    ["building", "pin", "remote"],
    ["local", "airplane"],
    ["hourglass", "bolt"],
    ["shop", "globe"],
    ["solo", "team", "mix"],
    ["loop", "sparks"],
    ["coworkers", "public", "mix"],
    ["calendar", "clock"],
    ["coaching", "bulb"],
    ["hand", "gear"],
    ["speech", "chip"],
    ["workready", "diploma"],
    ["rocket", "orgchart"],
    ["graph", "navigate"],
    ["growth", "search"],
    ["star", "balloon"]
  ];
  function icon(q, o) { return "img/icons/" + ICONS[q][o] + ".png"; }
  /* A picture for each option (img/art/q01-0.webp = question 1, first option). Decoration only: the words carry the meaning.
     If a picture is missing, the JA icon shows instead. */
  function art(q, o) { return "img/art/q" + (q < 9 ? "0" : "") + (q + 1) + "-" + o + ".webp"; }
  function artImg(q, o, cls) {
    var img = el("img", { src: art(q, o), alt: "", width: "400", height: "400", decoding: "async" });
    var wrap = el("span", { class: cls, "aria-hidden": "true" }, img);
    img.addEventListener("error", function () { wrap.classList.add("no-art"); img.setAttribute("src", icon(q, o)); }, { once: true });
    return wrap;
  }
  var NP_ICON = "img/icons/balance.png", NS_ICON = "img/icons/question.png";
  var MAX = 3;

  /* answers[q] is 0, 1 or 2 (the option picked), "np" (no preference), "ns" (not sure yet) or null.
     must / consider / notme hold option ids like "5-1" (question 5, option 1). */
  var state = { answers: [], cursor: 0, must: [], consider: [], notme: [], step: null, ownStep: "", busy: false, heardQuick: false };
  function reset() {
    state.answers = Q.map(function () { return null; });
    state.cursor = 0; state.must = []; state.consider = []; state.notme = []; state.step = null; state.ownStep = "";
  }
  reset();

  function id(q, o) { return q + "-" + o; }
  function parse(oid) { var p = oid.split("-"); return { q: +p[0], o: +p[1] }; }
  function optText(oid) { var p = parse(oid), o = Q[p.q].options[p.o]; return o.list || o.text; }
  function picked(q) { return typeof state.answers[q] === "number"; }
  /* The options the student chose, and the ones they passed on (only from questions where they picked something). */
  function chosen() { var out = []; Q.forEach(function (_, q) { if (picked(q)) out.push(id(q, state.answers[q])); }); return out; }
  function passed() {
    var out = [];
    Q.forEach(function (qq, q) { if (picked(q)) qq.options.forEach(function (_, o) { if (o !== state.answers[q]) out.push(id(q, o)); }); });
    return out;
  }
  /* If an answer changes, drop any tags that no longer fit. */
  function prune() {
    var c = chosen(), p = passed();
    state.must = state.must.filter(function (x) { return c.indexOf(x) >= 0; });
    state.consider = state.consider.filter(function (x) { return p.indexOf(x) >= 0; });
    state.notme = state.notme.filter(function (x) { return p.indexOf(x) >= 0; });
  }
  function answeredCount() { return state.answers.filter(function (a) { return a != null; }).length; }


  var W = C.results.walk, progress, walk, pending, quickPart, beatIndex;
  var opened = new Set(), flights = new Set(), arriving = new Set();
  var sizes = C.groups.map(function (_, g) { return Q.filter(function (q) { return q.group === g; }).length; });
  var SAMPLE = [0, 2, 0, null, 0, 1, 1, null, 0, 1, null, 0, 1, null, 0, 0, null];

  function moveStage(slot, view) {
    clearPreview();
    $("stage").querySelectorAll(".mini-flag,.flag-effect").forEach(function (node) { node.remove(); });
    $(slot).prepend($("stage"));
    WorkScene.view(view || "wide", true);
    WorkScene.resize();
    positionMarkers();
  }
  function arrangeHud() {
    var visible = ["screen-play", "screen-group", "screen-quick"].includes(Kit.screen());
    $("hud").hidden = !visible;
    var home = Kit.home();
    if (!home) return;
    if (visible && innerWidth >= 700) $("hud").prepend(home);
    else document.querySelector(".logo").after(home);
  }
  function updateHud(n) {
    var q = Math.min(n, TOTAL - 1);
    progress.set(n, t("play.progressAlt", { n: q+1, p: Q[q].group+1 }));
    $("togo-label").textContent = TOTAL-n === 1 ? C.play.lastOne : t("play.toGo", { n: TOTAL-n });
    $("stage-desc").textContent = t("play.stageLabel", { n: answeredCount() });
  }

  function displayBeat() {
    if (beatIndex == null) return;
    var all = !Kit.motionOK(), i = all ? 3 : beatIndex;
    $("intro-title").classList.toggle("earlier", !all && i > 0);
    Array.from($("beats").children).forEach(function (node, j) {
      node.hidden = j >= i;
      node.classList.toggle("earlier", !all && j+1 < i);
    });
    WorkScene.cue(C.beats.intro[i].cue);
  }
  function intro() {
    var beats = C.beats.intro;
    window.scrollTo(0,0);
    $("intro-title").textContent = beats[0].show;
    $("intro-title").focus({ preventScroll:true });
    $("beats").replaceChildren(el("blockquote", null, beats[1].show));
    [beats[2].steps, beats[3].chips].forEach(function (labels, i) {
      $("beats").append(el("div", i ? "beat-chips" : "beat-steps", labels.map(function (s, j) {
        return el("span", null, [!i && el("b", {"aria-hidden":"true"}, j+1), s]);
      })));
    });
    $("skip-intro").hidden = false;
    beatIndex = 0;
    WorkScene.set(SAMPLE, {animate:false});
    displayBeat();
    Kit.beats.run(beats, {
      caption: $("screen-intro").querySelector(".caption-line"),
      onBeat: function (_, i) { beatIndex = i; displayBeat(); },
      onDone: function () {
        beatIndex = 3;
        displayBeat();
        if (document.activeElement === $("skip-intro")) $("start").focus();
        $("skip-intro").hidden = true;
      }
    });
  }
  function begin() {
    beatIndex = null;
    Kit.sound.unlock();
    Kit.sound.play("pick", .2);
    WorkScene.cue("play");
    WorkScene.set(state.answers, {animate:false});
    showGroup(0);
  }
  function showGroup(g) {
    var part = C.groups[g];
    $("group-title").textContent = part.cardTitle;
    $("group-text").textContent = part.cardText;
    $("group-go").textContent = part.button;
    $("group-back").hidden = !g;
    if (g) Kit.sound.play("round");
    Kit.show("screen-group");
    updateHud(state.cursor);
    moveStage("slot-group");
    WorkScene.face(state.cursor, 650);
    // The title and sentence already give the whole clip.
    Kit.beats.run(C.beats.groups[g]);
  }

  function question() {
    var q = state.cursor, qq = Q[q], current = state.answers[q];
    $("play-topic").textContent = t("play.qLabel", {n:q+1}) + ". " + qq.topic + ". ";
    $("play-hint").hidden = !!q;
    $("play-hint").textContent = matchMedia("(pointer: coarse)").matches ? C.play.hintTouch : C.play.hint3;
    $("back").hidden = q === 0;
    updateHud(q);
    function choice(value, cls, content) {
      var active = value === current;
      if (active) content.push(el("span","o-current",C.play.yourAnswer));
      var b = el("button", {type:"button",class:cls,"data-o":value,"aria-pressed":String(active)}, content);
      b.addEventListener("click", function () { answer(value, b); });
      return b;
    }
    $("options").className = "options n" + qq.options.length;
    $("options").replaceChildren(...qq.options.map(function (o,i) {
      return choice(i, "opt-card card", [
        el("span", {class:"num","aria-hidden":"true"}, i+1),
        artImg(q,i,"o-art"), el("span","o-main",o.text),
        Kit.flag("review") && el("span","o-example",[o.example,el("span","draft-flag",C.common.draft)])
      ]);
    }));
    $("alt-row").replaceChildren(choice("np","btn btn-ghost alt-btn",[C.play.noPref]),
      choice("ns","btn btn-ghost alt-btn",[C.play.notSure]));
    if (Kit.screen() !== "screen-play") {
      Kit.show("screen-play");
      moveStage("slot-play","close");
    } else {
      if (document.activeElement === $("play-prompt")) Kit.announce($("play-topic").textContent);
      $("play-prompt").focus({preventScroll:true});
    }
    WorkScene.face(q);
    if (q === TOTAL-1) Kit.toast(C.play.milestones.last);
  }
  function fly(from, target, done) {
    var f = Kit.fly(from, target(), {track:target, ms:330, done:function () {
      if (flights.delete(f) && done) done();
    }});
    if (f) flights.add(f);
    else if (done) done();
  }
  function cancelFlights() {
    flights.forEach(function (f) { f.cancel(); });
    flights.clear();
    arriving.clear();
  }
  function pulse(q, neutral) {
    if (!Kit.motionOK()) return;
    var glow = el("div", {class:"landing"+(neutral ? " neutral" : ""), "data-q":q, "aria-hidden":"true"});
    if (neutral) glow.append(neutral === "ns" ? el("span",null,"?") : el("img",{alt:"",src:NP_ICON}));
    else for (var i=0; i<12; i++) glow.append(el("i",{style:"--angle:"+(30*i+15)+"deg"}));
    $("stage").append(glow);
    positionMarkers();
    setTimeout(function () { glow.remove(); }, 990);
  }
  function answer(val, btn) {
    if (state.busy || Kit.screen() !== "screen-play") return;
    state.busy = true;
    var start = performance.now(), q = state.cursor, pick = typeof val === "number", landed = false;
    state.answers[q] = val;
    prune();
    updateHud(q+1);
    Kit.toast(null);
    Kit.sound.play(pick ? "pick" : "tap", q/TOTAL);
    Kit.announce(C.play.picked);
    function land() {
      if (landed) return;
      landed = true;
      WorkScene.set(state.answers, {changed:q, animate:pick});
      pulse(q,pick ? null : val);
    }
    if (pick) {
      WorkScene.prepare(q,val);
      fly(btn,function () { return WorkScene.anchor(q); },land);
    } else land();
    $("options").querySelectorAll("button").forEach(function (b) {
      b.classList.add(b === btn ? "won" : "lost");
      b.setAttribute("aria-disabled","true");
    });
    if (!pick) btn.setAttribute("aria-pressed","true");
    pending = setTimeout(function () {
      cancelFlights();
      land();
      state.busy = false;
      state.cursor = q+1;
      if (state.cursor < TOTAL && Q[state.cursor].group === Q[q].group) return question();
      quick(Q[q].group);
      if (state.cursor < TOTAL) Kit.toast(C.play.milestones["part"+(Q[q].group+1)]);
    }, Math.max(0, (Kit.motionOK() ? (pick ? 375 : 220) : 60) - (performance.now()-start)));
  }
  function back() {
    if (state.busy || !state.cursor) return;
    Kit.toast(null);
    cancelFlights();
    WorkScene.mark([]);
    Kit.sound.play("back");
    state.cursor--;
    question();
  }

  function optIcon(oid) { var p = parse(oid); return artImg(p.q,p.o,"p-art"); }
  function tile(x, handler) {
    var b = el("button",{type:"button",class:"tile card","data-id":x},[optIcon(x),el("span","label",optText(x))]);
    if (optText(x).length > 64) b.classList.add("long");
    b.addEventListener("click",function () { handler(x,b); });
    return b;
  }
  function belongs(x) { return Q[parse(x).q].group === quickPart; }
  function quick(g) {
    quickPart = g;
    var ids = passed().filter(belongs);
    if (!ids.length) return nextPart();
    $("quick-list").replaceChildren(...ids.map(function (x) {
      var b = tile(x,cycle);
      b.append(el("span","tag"));
      showTag(x,b);
      return b;
    }));
    $("quick-go").textContent = g === sizes.length-1 ? C.quick.nextLast : C.quick.next;
    var screen = $("screen-quick");
    if (state.heardQuick) screen.removeAttribute("data-host");
    else screen.dataset.host = "quick";
    state.heardQuick = true;
    Kit.show("screen-quick");
    updateHud(state.cursor);
    moveStage("slot-quick");
    countTags();
  }
  function nextPart() {
    Kit.toast(null);
    if (quickPart+1 < sizes.length) showGroup(quickPart+1);
    else if (chosen().length) showMust();
    else showResults();
  }
  function countTags() {
    $("quick-count").textContent = t("quick.count", {
      a:state.consider.filter(belongs).length, b:state.notme.filter(belongs).length
    });
  }
  function showTag(x,b) {
    var kind = state.consider.includes(x) ? "consider" : state.notme.includes(x) ? "notForMe" : "none";
    b.dataset.kind = kind;
    b.querySelector(".tag").replaceChildren(el("b",{"aria-hidden":"true"},kind === "consider" ? "+" : kind === "notForMe" ? "×" : ""),C.quick[kind]);
    b.setAttribute("aria-label",optText(x)+", "+C.quick[kind]);
  }
  function cycle(x,b) {
    if (state.consider.includes(x)) {
      state.consider.splice(state.consider.indexOf(x),1);
      state.notme.push(x);
    } else if (state.notme.includes(x)) state.notme.splice(state.notme.indexOf(x),1);
    else state.consider.push(x);
    showTag(x,b);
    if (Kit.motionOK()) {
      b.classList.remove("tick");
      void b.offsetWidth;
      b.classList.add("tick");
    }
    countTags();
    Kit.announce(b.getAttribute("aria-label")+". "+$("quick-count").textContent);
    Kit.sound.play("sort",.3);
  }

  function mustIndices() { return state.must.map(function (x) { return parse(x).q; }); }
  function clearPreview() {
    var ring = $("stage").querySelector(".preview");
    if (ring) ring.remove();
    WorkScene.highlight(null);
  }
  function preview(b) {
    clearPreview();
    if (!b || Kit.screen() !== "screen-must") return;
    var q = parse(b.dataset.id).q;
    $("stage").append(el("div",{class:"preview","data-q":q,"aria-hidden":"true"}));
    WorkScene.highlight(q);
    positionMarkers();
  }
  function showMust() {
    $("must-list").replaceChildren(...chosen().map(function (x) {
      var b = tile(x,toggleMust);
      b.classList.add("must-tile");
      b.onfocus = function () { preview(b); };
      b.onblur = clearPreview;
      b.onpointerenter = function (e) { if (e.pointerType !== "touch") preview(b); };
      b.onpointerleave = function () { preview($("must-list").querySelector(":focus-visible")); };
      return b;
    }));
    Kit.show("screen-must");
    moveStage("slot-must");
    syncMust();
  }
  function toggleMust(x,from) {
    var i = state.must.indexOf(x);
    if (i !== -1) {
      cancelFlights();
      state.must.splice(i,1);
    } else if (state.must.length === MAX) {
      $("must-count").textContent = C.must.full;
      Kit.sound.play("back");
      return;
    } else {
      var slot = $("must-slots").children[state.must.length];
      state.must.push(x);
      arriving.add(x);
      fly(from,function () {
        var r = slot.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2};
      },function () {
        arriving.delete(x);
        slot.classList.remove("arriving");
        syncFlags();
        pulse(parse(x).q);
      });
    }
    Kit.sound.play("sort",state.must.length/4);
    syncMust();
  }
  function syncFlags() {
    var flags = mustIndices().filter(function (_,i) { return !arriving.has(state.must[i]); });
    var stage = $("stage");
    WorkScene.mark(flags);
    stage.querySelectorAll(".mini-flag").forEach(function (node) {
      if (!flags.includes(+node.dataset.q)) node.remove();
    });
    flags.forEach(function (q,i) {
      var pin = stage.querySelector('.mini-flag[data-q="' + q + '"]');
      if (!pin) {
        pin = el("span",{class:"mini-flag","data-q":q},flagGlyph());
        stage.append(pin);
      }
      pin.dataset.index = i;
    });
    positionMarkers();
  }
  function syncMust() {
    $("must-count").textContent = t("must.count",{n:state.must.length});
    $("must-list").classList.toggle("full",state.must.length === MAX);
    Array.from($("must-list").children).forEach(function (b) {
      b.setAttribute("aria-pressed",String(state.must.includes(b.dataset.id)));
    });
    Array.from($("must-slots").children).forEach(function (b,i) {
      var x = state.must[i], label = t("must.slot",{n:i+1});
      b.disabled = !x;
      b.classList.toggle("arriving",arriving.has(x));
      b.title = x ? optText(x) : label;
      b.setAttribute("aria-label", x ? label+", "+optText(x) : label);
      b.replaceChildren(label);
      if (x) b.replaceChildren(optIcon(x),el("span","slot-label",[el("small",null,label),optText(x).length > 64 ? optText(x).split(" (")[0] : optText(x)]),el("b",{"aria-hidden":"true"},"×"));
    });
    syncFlags();
  }

  /* ---------- Results ---------- */
  function answerText(q) {
    var a = state.answers[q];
    if (a === "np") return t("play.noPref");
    if (a === "ns" || a == null) return t("play.notSure");
    return Q[q].options[a].list || Q[q].options[a].text;
  }
  function answerIcon(q) {
    var a = state.answers[q];
    return a === "np" ? NP_ICON : (typeof a === "number" ? icon(q, a) : NS_ICON);
  }
  function itemList(ids, cls) {
    var ul = el("ul", { class: "item-list " + (cls || "") });
    ids.forEach(function (x) { ul.appendChild(el("li", null, [optIcon(x), el("span", null, optText(x))])); });
    return ul;
  }
  function bothOptions(q) { return Q[q].options.filter(function (o, i) { return !(Q[q].options.length === 3 && i === 2); }).map(function (o) { return "“" + o.text + "”"; }).join(t("results.joinOr")); }


  function positionMarkers() {
    var stage = $("stage");
    stage.querySelectorAll(".landing,.preview").forEach(function (node) {
      var p = WorkScene.anchor(+node.dataset.q), rect = stage.getBoundingClientRect();
      node.style.left = (p.x-rect.left)+"px";
      node.style.top = (p.y-rect.top)+"px";
    });
    var small = Kit.screen() === "screen-must";
    if (!small && (Kit.screen() !== "screen-results" || $("screen-results").dataset.step !== "1")) return;
    var bounds = stage.getBoundingClientRect(), origin = small ? bounds : $("spots").getBoundingClientRect();
    var pins = small ? stage.querySelectorAll(".mini-flag") : $("spots").children;
    var gap = small ? (innerWidth < 700 ? 17 : 22) : 48, pad = gap/2, placed = [];
    Array.from(pins).forEach(function (btn) {
      var p = WorkScene.anchor("must",+btn.dataset.index);
      // If two poles line up, offset the second target and draw a stem back to its flag.
      function fit(x,y) {
        return {x:Math.max(bounds.left+pad,Math.min(bounds.right-pad,x)),
          y:Math.max(bounds.top+pad,Math.min(bounds.bottom-pad,y))};
      }
      var at = fit(p.x,p.y);
      for (var j=0; j<32 && placed.some(function (a) {
        return Math.abs(a.x-at.x)<gap && Math.abs(a.y-at.y)<gap;
      }); j++) {
        var radius = (gap+2)*(1+Math.floor(j/8)), angle = j*Math.PI/4;
        at = fit(p.x+radius*Math.cos(angle),p.y+radius*Math.sin(angle));
      }
      placed.push(at);
      var dx = p.x-at.x, dy = p.y-at.y;
      var effect = small ? btn : $("effect-"+btn.dataset.index);
      if (effect) {
        effect.style.setProperty("--length",Math.hypot(dx,dy)+"px");
        effect.style.setProperty("--angle",Math.atan2(dy,dx)+"rad");
        if (!small) {
          effect.style.left = (at.x-bounds.left)+"px";
          effect.style.top = (at.y-bounds.top)+"px";
        }
      }
      btn.style.left = (at.x-origin.left)+"px";
      btn.style.top = (at.y-origin.top)+"px";
    });
  }
  function syncFinds() {
    var n = opened.size, m = state.must.length;
    $("screen-results").classList.toggle("has-open",n>0);
    $("must-empty").hidden = !!m;
    $("open-hint").hidden = n>0 || !m;
    $("open-all").hidden = n===m || m===1;
    $("opened").textContent = m ? t("results.walk.opened",{n:n,m:m}) : "";
    WorkScene.resize();
    positionMarkers();
  }
  function openFind(i, quiet) {
    if (opened.has(i)) return;
    var x = state.must[i], q = parse(x).q;
    opened.add(i);
    WorkScene.unseal(q);
    $("spot-"+i).remove();
    $("effect-"+i).remove();
    var heading = el("h2",{tabindex:"-1"},optText(x));
    $("find-"+i).replaceWith(el("article","card top-card",[optIcon(x),heading]));
    syncFinds();
    if (quiet) return;
    heading.focus({preventScroll:true});
    pulse(q);
    Kit.sound.play("reveal");
    if (opened.size === state.must.length) Kit.confetti({region:$("screen-results")});
  }
  function buildFinds() {
    opened.clear();
    $("spots").replaceChildren();
    $("top-cards").replaceChildren();
    state.must.forEach(function (x,i) {
      function open() { openFind(i); }
      var card = Kit.sealedFind(W.sealed[i],W.open,open);
      card.id = "find-"+i;
      $("top-cards").append(card);
      $("stage").append(el("span",{class:"flag-effect",id:"effect-"+i,"data-index":i}));
      $("spots").append(el("button",{class:"flag-spot",id:"spot-"+i,type:"button","data-index":i,
        "aria-label":W.open+" "+W.sealed[i],onclick:open},flagGlyph()));
    });
    syncFinds();
  }
  function flagGlyph() {
    return Kit.svg("svg",{viewBox:"0 0 48 48","aria-hidden":"true",fill:"none",stroke:"currentColor",
      "stroke-width":3,"stroke-linejoin":"round","stroke-linecap":"round"},[
      Kit.svg("path",{d:"M10 40h19M15 40V7L39 16 15 26",fill:"currentColor"})
    ]);
  }
  function summary() {
    $("card-lists").replaceChildren();
    [["must",W.cardMust],["consider",W.cardConsider],["notme",W.cardNot]].forEach(function (pair) {
      var ids = state[pair[0]];
      $("card-lists").append(el("section",pair[0],[el("h2",null,pair[1]),
        ids.length ? itemList(ids) : el("p",null,W.cardNone)]));
    });
    $("my-step").textContent = state.ownStep.trim() || C.results.steps[state.step] || "";
    if ($("my-step").textContent) $("my-step").prepend(el("strong",null,C.results.printStep+": "));
    if (!$("badge").firstChild) {
      var badge = Kit.badge(flagGlyph(),W.badge,W.badgeText);
      badge.classList.add("earned");
      $("badge").append(badge);
    }
  }
  function changeStep(n) {
    var screen = $("screen-results");
    screen.dataset.step = n;
    screen.setAttribute("aria-labelledby",screen.querySelector(".walk-step:not([hidden]) h1").id);
    if (n !== 1) {
      Kit.beats.stop();
      screen.querySelectorAll(".confetti").forEach(function (node) { node.remove(); });
    }
    if (n === 5) summary();
    else if ($("badge").firstChild) $("badge").firstChild.classList.remove("earned");
    $("walk-nav").querySelector(".walk-print").hidden = n === 5;
    WorkScene.resize();
    positionMarkers();
  }
  function showResults() {
    cancelFlights();
    prune();
    var hasMust = !!state.must.length;
    $("badge").replaceChildren();
    $("screen-results").querySelectorAll("details").forEach(function (d) { d.open = false; });
    $("results-lead").textContent = hasMust ? C.results.lead : C.results.leadOpen;
    $("sort-cards").replaceChildren();
    [["consider","considerTitle","considerEmpty"],["notme","notTitle","notEmpty"]].forEach(function (k) {
      $("sort-cards").append(el("section","panel "+k,[el("h2","section-title",C.results[k[1]]),
        state[k[0]].length ? itemList(state[k[0]]) : el("p","muted",C.results[k[2]])]));
    });

    // Open either way, and still figuring out
    var np = [], ns = [];
    state.answers.forEach(function (a, q) { if (a === "np") np.push(q); else if (a === "ns" || a == null) ns.push(q); });
    fillTopicBox($("open-box"), np, "results.openText", "results.openEmpty");
    $("unsure-box").parentElement.hidden = !np.length && !ns.length;
    fillTopicBox($("unsure-box"), ns, "results.unsureText", "results.unsureEmpty");

    // Booth checklist and the question to carry
    var list = $("checklist");
    list.textContent = "";
    $("check-text").textContent = t(state.must.length ? "results.checkText" : "results.checkFallbackText");
    (state.must.length ? state.must.map(optText) : C.results.checkFallback).forEach(function (s) {
      list.appendChild(el("li", null, [el("label","step-opt",[el("input",{type:"checkbox"}),el("span",null,s)])]));
    });
    $("carry-q").textContent = t(state.must.length ? "results.carryMust" : "results.carryOpen");
    $("cec-link").href = t("results.cecUrl");

    buildSteps();
    buildAllAnswers($("all-answers"));

    $("scene-caption").textContent = WorkScene.mode() === "3d" ? C.results.sceneCaption : C.results.sceneCaption2d;
    Kit.show("screen-results",{focus:"results-title"});
    moveStage("slot-results");
    WorkScene.set(state.answers,{animate:false});
    WorkScene.mark(mustIndices());
    WorkScene.seal(mustIndices());
    buildFinds();
    walk.go(1);
    WorkScene.celebrate();
    Kit.sound.play("reveal");
    Kit.beats.run(hasMust ? C.beats.results : C.beats.resultsOpen, {
      caption:$("screen-results").querySelector(".caption-line")
    });
    buildPrint();
    Kit.carry.set("w",{must:state.must.map(optText),consider:state.consider.map(optText),no:state.notme.map(optText)});
    Kit.home();
    Kit.snapshotPanel($("snap-panel"),"w");
    Kit.complete({activity:C.meta.id});
  }

  function fillTopicBox(host, qs, textKey, emptyKey) {
    host.textContent = "";
    if (!qs.length) { host.appendChild(el("p", { class: "muted" }, t(emptyKey))); return; }
    host.appendChild(el("p", { class: "muted" }, t(textKey)));
    var ul = el("ul", { class: "topic-list" });
    qs.forEach(function (q) { ul.appendChild(el("li", null, [el("strong", null, Q[q].topic + ": "), bothOptions(q)])); });
    host.appendChild(ul);
  }

  function buildSteps() {
    var host = $("steps");
    host.textContent = "";
    C.results.steps.forEach(function (s, i) {
      var input = el("input", { type: "radio", name: "step", value: String(i) });
      if (state.step === i) input.checked = true;
      input.addEventListener("change", function () { state.step = i; state.ownStep = $("own-step").value = ""; Kit.sound.play("tap"); buildPrint(); });
      host.appendChild(el("label", { class: "step-opt" }, [input, el("span", null, s)]));
    });
    $("own-step").value = state.ownStep || "";
  }

  /* Every answer, under the journal's three headings. Used in the fold on screen and on the printout. */
  function buildAllAnswers(host) {
    host.textContent = "";
    var grid = el("div", { class: "all-grid" });
    C.groups.forEach(function (g, gi) {
      var col = el("div", { class: "all-col", style: "--zc:" + WorkScene.zoneColours[gi] });
      col.appendChild(el("h3", null, g.name));
      var ul = el("ul", { class: "all-list" });
      Q.forEach(function (qq, q) {
        if (qq.group !== gi) return;
        var a = state.answers[q], kind = typeof a === "number" ? "" : (a === "np" ? " np" : " ns");
        ul.appendChild(el("li", { class: kind }, [
          el("img", { src: answerIcon(q), alt: "" }),
          el("span", null, [el("span", { class: "a-topic" }, qq.topic), el("span", { class: "a-text" }, answerText(q))])
        ]));
      });
      col.appendChild(ul);
      grid.appendChild(col);
    });
    host.appendChild(grid);
  }

  /* ---------- Printout ---------- */
  function buildPrint() {
    var sheet = $("print-sheet");
    if (Kit.screen() !== "screen-results") return;
    sheet.textContent = "";
    sheet.appendChild(el("div", { class: "ps-head" }, [
      el("span", { class: "ps-title" }, t("results.printTitle")),
      el("img", { src: "img/ja-canada-lockup.png", alt: t("common.logoAlt") })
    ]));
    sheet.appendChild(el("div", { class: "ps-meta" }, [
      el("span", null, [t("common.nameLine") + ": ", el("span", { class: "line" })]),
      el("span", null, t("common.dateLine") + ": " + Kit.today())
    ]));

    var three = el("div", { class: "ps-grid-3" });
    var longest = state.consider.length > state.notme.length ? "consider" : "notme";
    var split = state[longest].length >= 7 && Math.abs(state.consider.length - state.notme.length) >= 4;
    [["must", "mustTitle", "yellow"], ["consider", "considerTitle", "fill"], ["notme", "notTitle", ""]].forEach(function (k) {
      var box = el("div", { class: "ps-box " + k[2] }, el("h4", null, t("results." + k[1])));
      if (split && longest === k[0]) box.classList.add("ps-wide");
      if (state[k[0]].length) {
        var ul = el("ul", { class: "ps-list" });
        state[k[0]].forEach(function (x) { ul.appendChild(el("li", null, optText(x))); });
        box.appendChild(ul);
      } else { for (var i = 0; i < 3; i++) box.appendChild(el("div", { class: "ps-write" })); }
      three.appendChild(box);
    });
    sheet.appendChild(three);

    var np = [], ns = [];
    state.answers.forEach(function (a, q) { if (a === "np") np.push(q); else if (a === "ns" || a == null) ns.push(q); });
    var two = el("div", { class: "ps-grid" });
    var left = el("div");
    left.appendChild(el("div", { class: "ps-h" }, t("results.checkTitle")));
    var cl = el("ul", { class: "ps-list ps-check" });
    (state.must.length ? state.must.map(optText) : C.results.checkFallback).forEach(function (s) { cl.appendChild(el("li", null, s)); });
    left.appendChild(cl);
    left.appendChild(el("div", { class: "ps-box yellow", style: "margin-top:6px" }, el("p", null, el("strong", null, $("carry-q").textContent))));
    two.appendChild(left);
    var right = el("div");
    right.appendChild(el("div", { class: "ps-h" }, t("results.printStep")));
    var stepText = ($("own-step").value || "").trim() || (state.step != null ? C.results.steps[state.step] : "");
    right.appendChild(stepText ? el("p", null, stepText) : el("div", { class: "ps-write" }));
    right.appendChild(el("div", { class: "ps-h" }, t("results.talkTitle")));
    right.appendChild(el("p", { class: "ps-small" }, t("results.talkText")));
    two.appendChild(right);
    sheet.appendChild(two);

    sheet.classList.toggle("dense", !!ns.length && !!np.length);
    if (ns.length) {
      sheet.appendChild(el("div", { class: "ps-h" }, t("results.unsureTitle")));
      sheet.appendChild(el("p", { class: "ps-small" }, t("results.unsureText") + " " + ns.map(function (q) { return Q[q].topic + " (" + bothOptions(q) + ")"; }).join("; ") + "."));
    }
    if (np.length) {
      sheet.appendChild(el("div", { class: "ps-h" }, t("results.openTitle")));
      sheet.appendChild(el("p", { class: "ps-small" }, t("results.openText") + " " + np.map(function (q) { return Q[q].topic; }).join("; ") + "."));
    }

    sheet.appendChild(el("div", { class: "ps-h" }, t("results.printAll")));
    var all = el("div", { class: "ps-all" });
    buildAllAnswers(all);
    sheet.appendChild(all);
    sheet.appendChild(el("p", { class: "ps-small", style: "margin-top:8px" }, t("results.closing")));
    sheet.appendChild(el("div", { class: "ps-foot" }, [el("span", null, t("results.snapshot")), el("span", null, t("results.printFooter"))]));
  }


  function editPicks() {
    Kit.resetCompletion();
    Kit.carry.set("w",null);
    Kit.home();
    WorkScene.seal([]);
    $("print-sheet").replaceChildren();
  }
  function restart() {
    state.heardQuick = false;
    editPicks();
    reset();
    WorkScene.mark([]);
    $("screen-intro").classList.remove("is-cover");
    Kit.show("screen-intro");
    moveStage("slot-intro");
    intro();
  }
  window.addEventListener("keydown", function (e) {
    if (Kit.screen() !== "screen-play" || state.busy || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!/^[123]$/.test(e.key)) return;
    var card = $("options").children[Number(e.key)-1];
    if (card) { e.preventDefault(); card.click(); }
  });

  function init() {
    Kit.init();
    Kit.onScreen = arrangeHud;
    Kit.onCover = intro;
    Kit.onPref(function () {
      displayBeat();
      if (!Kit.motionOK()) {
        cancelFlights();
        if (Kit.screen() === "screen-must") syncMust();
      }
    });
    progress = Kit.progress($("play-bar"),sizes,C.meta.name);
    var panels = document.querySelectorAll(".walk-step");
    panels.forEach(function (panel,i) { if (i) panel.querySelector("h1").id = "walk-title-"+(i+1); });
    walk = Kit.walk($("walk-nav"),{panels:panels,titles:W.steps,skip:W.skip,onChange:changeStep});
    $("slot-intro").append($("stage"));
    WorkScene.onFrame = positionMarkers;
    WorkScene.init($("stage"), {
      zones: C.groups.map(function (g) { return g.zone; }),
      questions: Q.map(function (qq,q) { return {group:qq.group,icons:qq.options.map(function (_,o) { return icon(q,o); })}; }),
      npIcon:NP_ICON, nsIcon:NS_ICON
    }).then(function (mode) {
      if (mode === "3d") Kit.dragCue($("stage"));
      positionMarkers();
    });
    window.addEventListener("resize",function () { arrangeHud(); positionMarkers(); });
    function click(id, fn) { $(id).addEventListener("click",fn); }
    click("listen",intro);
    click("skip-intro",Kit.beats.skip);
    click("start",begin);
    click("group-go",function () { Kit.toast(null); Kit.sound.play("tap"); question(); });
    ["back","group-back","quick-back","must-back"].forEach(function (id) { click(id,back); });
    click("quick-go",nextPart);
    click("quick-skip",nextPart);
    for (let i=0; i<MAX; i++) {
      var slot = el("button",{type:"button",class:"must-slot",disabled:true,onclick:function () {
        toggleMust(state.must[i]);
        var target = $("must-slots").children[Math.min(i,state.must.length-1)];
        (target || $("must-list").firstChild).focus();
      }});
      $("must-slots").append(slot);
    }
    click("must-go",showResults);
    click("open-all",function () {
      var rest = state.must.map(function (_,i) { return i; }).filter(function (i) { return !opened.has(i); });
      rest.forEach(function (i,j) { openFind(i,j < rest.length-1); });
    });
    click("change",function () {
      editPicks();
      if (chosen().length) showMust();
      else back();
    });
    click("print",Kit.print);
    click("restart",restart);
    $("own-step").addEventListener("input",function () {
      state.ownStep = $("own-step").value;
      if (state.ownStep.trim()) {
        state.step = null;
        $("steps").querySelectorAll("input").forEach(function (radio) { radio.checked = false; });
      }
      buildPrint();
    });
    Kit.onBeforePrint(buildPrint);
    Kit.show("screen-intro");
    if (Kit.flag("qa")) installQA();
  }

  function installQA() {
    function setAll(seq, end) {
      clearTimeout(pending);
      cancelFlights();
      Kit.toast(null);
      state.busy = false;
      beatIndex = null;
      reset();
      state.cursor = end || TOTAL;
      Q.slice(0,state.cursor).forEach(function (qq,q) {
        var v = Array.isArray(seq) ? seq[q] : seq;
        if (v == null) v = 0;
        state.answers[q] = typeof v === "number" ? Math.min(v,qq.options.length-1) : v;
      });
      WorkScene.cue("play");
      WorkScene.mark([]);
      WorkScene.set(state.answers,{animate:false});
    }
    window.QA = {
      state:state,
      answers:function (seq) { setAll(seq); if (chosen().length) showMust(); else showResults(); },
      must:function (seq) { window.QA.answers(seq); },
      quick:function (part,seq) {
        var n = Math.max(1,Math.min(sizes.length,part || 1));
        setAll(seq,sizes.slice(0,n).reduce(function (a,b) { return a+b; },0));
        quick(n-1);
      },
      sort:function (seq) {
        setAll(seq);
        state.must = chosen().slice(0,MAX);
        if (!passed().length) return showResults();
        var g = Q[parse(passed()[0]).q].group;
        state.cursor = sizes.slice(0,g+1).reduce(function (a,b) { return a+b; },0);
        quick(g);
      },
      fill:function (seq,tags) {
        setAll(seq);
        if (tags !== false) {
          state.must = chosen().slice(0,MAX);
          state.consider = passed().slice(0,2);
          state.notme = passed().slice(3,6);
        }
        showResults();
      },
      step:function (n) {
        if (Kit.screen() !== "screen-results") window.QA.fill();
        walk.go(n);
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",init);
  else init();
})();
