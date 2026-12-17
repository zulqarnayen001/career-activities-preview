/* MY CAREER SNAPSHOT: shows the results carried over from the three activities, next to the journal's
   "Top 3 Careers" table. Wording: js/content.js. Shared helpers: js/kit.js.
   Nothing is stored or sent. The results arrive in the page address (after the #) and live in memory only. */

(function () {
  "use strict";
  var C = window.ACTIVITY_CONTENT, $ = Kit.$, el = Kit.el, t = Kit.t;
  var data = Kit.carry.data();           // { v: {top:[]}, i: {top:[], strong:[], building:[]}, w: {must:[], consider:[], no:[]} }
  var LOOK = { v: ["#285F74", "#FFFFFF"], i: ["#00C0CA", "#16303B"], s: ["#BBD153", "#22404D"], w: ["#E3E24F", "#22404D"] };
  var careers = [{ name: "", fit: {} }, { name: "", fit: {} }, { name: "", fit: {} }];

  function list(x) { return Array.isArray(x) ? x.filter(function (s) { return typeof s === "string" && s; }) : []; }
  var mine = {
    v: list(data.v && data.v.top),
    i: list(data.i && data.i.top),
    s: list(data.i && data.i.strong).concat(list(data.i && data.i.building)),
    w: list(data.w && data.w.must)
  };

  function tags(items, soft) {
    var ul = el("ul", { class: "tags" + (soft ? " soft" : "") });
    items.forEach(function (s) { ul.appendChild(el("li", null, s)); });
    return ul;
  }
  function part(key, done, bodyNodes, linkKey) {
    var P = C.parts[key];
    var card = el("article", { class: "card part on-light", style: "--pc:" + LOOK[key][0] + ";--pi:" + LOOK[key][1] });
    card.appendChild(el("header", null, [P.kicker ? el("p", { class: "p-kicker" }, P.kicker) : null, el("h2", null, P.title), el("p", null, P.sub)]));
    var body = el("div", { class: "p-body" });
    var L = C.parts[linkKey || key];
    if (!done) body.appendChild(el("p", { class: "p-empty" }, L.empty));
    bodyNodes.forEach(function (n) { if (n) body.appendChild(n); });
    var a = el("a", { href: Kit.carry.href(L.href), class: done ? "" : "btn btn-dark btn-sm" }, done ? L.redo : L.go);
    body.appendChild(el("p", { class: "p-foot" }, a));
    card.appendChild(body);
    return card;
  }

  function buildParts() {
    var host = $("parts");
    host.textContent = "";
    host.appendChild(part("v", mine.v.length > 0, [mine.v.length ? tags(mine.v) : null]));
    host.appendChild(part("i", mine.i.length > 0, [mine.i.length ? tags(mine.i) : null]));
    var strong = list(data.i && data.i.strong), building = list(data.i && data.i.building);
    host.appendChild(part("s", strong.length + building.length > 0, [
      strong.length ? el("p", { class: "p-sub" }, C.parts.s.strong) : null, strong.length ? tags(strong) : null,
      building.length ? el("p", { class: "p-sub" }, C.parts.s.building) : null, building.length ? tags(building, true) : null
    ], "i"));
    var consider = list(data.w && data.w.consider), no = list(data.w && data.w.no);
    host.appendChild(part("w", mine.w.length + consider.length + no.length > 0, [
      mine.w.length ? tags(mine.w) : null,
      consider.length ? el("p", { class: "p-sub" }, C.parts.w.consider) : null, consider.length ? tags(consider, true) : null,
      no.length ? el("p", { class: "p-sub" }, C.parts.w.no) : null, no.length ? tags(no, true) : null
    ]));
  }

  /* The three finishing markers. An activity counts as done when its results arrived in the link. Nothing is stored. */
  var GLYPHS = {
    v: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z",
    i: "M4 20V10l4-3 4 3v10M12 20V6l4-2 4 2v14M2 20h20",
    w: "M4 8h16v11H4zM9 8V5h6v3M4 13h16"
  };
  function buildBadges() {
    var host = $("badges"), B = C.badges, n = 0;
    if (!host || !B) return;
    host.textContent = "";
    ["v", "i", "w"].forEach(function (k) {
      var done = !!(data[k] && typeof data[k] === "object");
      if (done) n += 1;
      var medal = el("span", { class: "medal", "aria-hidden": "true" },
        Kit.svg("svg", { viewBox: "0 0 24 24", width: 26, height: 26, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", focusable: "false" },
          Kit.svg("path", { d: GLYPHS[k] })));
      host.appendChild(el("li", { class: done ? "is-done" : "" }, [
        medal,
        el("span", { class: "b-text" }, [el("strong", null, B[k]), el("span", { class: "b-state" }, done ? "✓ " + B.done : B.notYet)])
      ]));
    });
    $("badge-count").textContent = Kit.fill(B.count, { n: n });
  }

  function buildCareers() {
    var host = $("careers");
    host.textContent = "";
    var total = mine.v.length + mine.i.length + mine.s.length + mine.w.length;
    careers.forEach(function (c, n) {
      var id = "career-" + n;
      var box = el("div", { class: "career" });
      box.appendChild(el("label", { for: id }, t("careers.careerLabel", { n: n + 1 })));
      var input = el("input", { type: "text", id: id, maxlength: "60", placeholder: t("careers.placeholder"), autocomplete: "off" });
      input.addEventListener("input", function () { c.name = input.value; });
      box.appendChild(input);
      var fit = el("p", { class: "fit", "aria-live": "polite" });
      ["v", "i", "s", "w"].forEach(function (k) {
        var fs = el("fieldset");
        fs.appendChild(el("legend", null, C.careers.rows[k]));
        if (!mine[k].length) fs.appendChild(el("p", { class: "none" }, t("careers.nothingYet")));
        else {
          var chips = el("div", { class: "chips" });
          mine[k].forEach(function (s) {
            var key = k + ":" + s;
            var b = el("button", { class: "chip", type: "button", "aria-pressed": "false" }, s);
            b.addEventListener("click", function () {
              c.fit[key] = !c.fit[key];
              b.setAttribute("aria-pressed", String(!!c.fit[key]));
              var count = Object.keys(c.fit).filter(function (x) { return c.fit[x]; }).length;
              fit.textContent = count ? t("careers.fitCount", { n: count, total: total }) : "";
            });
            chips.appendChild(b);
          });
          fs.appendChild(chips);
        }
        box.appendChild(fs);
      });
      box.appendChild(fit);
      host.appendChild(box);
    });
  }

  function buildPrint() {
    var sheet = $("print-sheet");
    sheet.textContent = "";
    sheet.appendChild(el("div", { class: "ps-head" }, [
      el("span", { class: "ps-title" }, t("closing.printTitle")),
      el("img", { src: "img/ja-canada-lockup.png", alt: t("common.logoAlt") })
    ]));
    sheet.appendChild(el("div", { class: "ps-meta" }, [
      el("span", null, [t("common.nameLine") + ": ", el("span", { class: "line" })]),
      el("span", null, t("common.dateLine") + ": " + Kit.today())
    ]));
    var grid = el("div", { class: "ps-grid" });
    function box(title, items, extra) {
      var b = el("div", { class: "ps-box fill" }, el("h4", null, title));
      if (items.length) b.appendChild(el("p", null, items.join(", ")));
      else b.appendChild(el("div", { class: "ps-write" }));
      (extra || []).forEach(function (e) { if (e[1].length) b.appendChild(el("p", { class: "ps-small" }, [el("strong", null, e[0] + ": "), e[1].join(", ")])); });
      return b;
    }
    grid.appendChild(box(C.parts.v.title, mine.v));
    grid.appendChild(box(C.parts.i.title, mine.i));
    grid.appendChild(box(C.parts.s.title, list(data.i && data.i.strong), [[C.parts.s.building, list(data.i && data.i.building)]]));
    grid.appendChild(box(C.parts.w.title, mine.w, [[C.parts.w.consider, list(data.w && data.w.consider)], [C.parts.w.no, list(data.w && data.w.no)]]));
    sheet.appendChild(grid);

    sheet.appendChild(el("div", { class: "ps-h" }, t("careers.title")));
    var cg = el("div", { class: "ps-grid-3" });
    careers.forEach(function (c, n) {
      var b = el("div", { class: "ps-box ps-career" });
      b.appendChild(el("h4", null, t("careers.careerLabel", { n: n + 1 }) + ": " + (c.name.trim() || "______________")));
      ["v", "i", "s", "w"].forEach(function (k) {
        var hits = mine[k].filter(function (s) { return c.fit[k + ":" + s]; });
        b.appendChild(el("p", { class: "ps-small" }, [el("strong", null, C.careers.rows[k] + ": "), hits.join(", ")]));
        if (!hits.length) b.appendChild(el("div", { class: "ps-write" }));
      });
      cg.appendChild(b);
    });
    sheet.appendChild(cg);

    sheet.appendChild(el("div", { class: "ps-h" }, t("connections.title")));
    [["q1", "connections.q1"], ["q2", "connections.q2"]].forEach(function (q) {
      sheet.appendChild(el("p", { class: "ps-small" }, el("strong", null, t(q[1]))));
      var ans = ($(q[0]).value || "").trim();
      sheet.appendChild(ans ? el("p", null, ans) : el("div", { class: "ps-write" }));
    });
    sheet.appendChild(el("div", { class: "ps-foot" }, [el("span", null, t("closing.snapshot")), el("span", null, t("closing.printFooter"))]));
  }

  function init() {
    Kit.init();
    buildBadges();
    buildParts();
    buildCareers();
    $("cec-link").href = t("careers.cecUrl");
    $("back-all").href = Kit.carry.href("../index.html");
    $("print").addEventListener("click", function () { buildPrint(); Kit.print(); });
    Kit.onBeforePrint(buildPrint);
    Kit.show("screen-snapshot", { focus: "snap-title" });
    if (Kit.flag("qa")) window.QA = { data: data, mine: mine, careers: careers };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
