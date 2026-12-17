/* The dial records each value's best round. During play the hand follows the last pick. */
(function () {
  "use strict";

  var ORDER = ["secure", "creating", "growing", "difference", "connecting", "excitement", "freedom", "leading"];
  var BRIGHT = { "#285F74": "#328DC0", "#00763D": "#00AD64", "#99D9DF": "#75DDED" };
  var PI = Math.PI, TAU = 2 * PI, STEP = PI / 4, RAD = 2.02;
  var WIDTH = [0, 0.31, 0.45, 0.59];
  var GEM_RADIUS = [0, 0.315, 0.46, 0.605], HEIGHT = [0, 0.33, 0.64, 0.96];
  var tracks = [0.87, 1.18, 1.49];
  var fallback, ready, stage, model, colours = {}, mode = "none";
  var playView = 0, lidState = "ready", sealed = [], breathTimer;
  var flatTurn = { rotation: { y: 0 } };
  var levels = ORDER.map(function () { return 0; }), last = -1, tops = [];
  var T, V, pale = "#EEF3F4", ink = "#22404D", yellow = "#E3E24F", ice = "#C2EDF0";

  function colour(i) {
    var hex = colours[ORDER[i]] || "#00C0CA";
    return BRIGHT[hex.toUpperCase()] || hex;
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function unit(t) { return Math.max(0, Math.min(1, t)); }
  function arc(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function angle(i) { return Math.max(0, i) * STEP; }
  function point(a, r, h) { return new V(Math.sin(a) * r, h, -Math.cos(a) * r); }
  function round() { return Math.max.apply(null, levels); }

  /* The SVG uses the same clockwise order and the same hand positions as the model. */
  function draw2d() {
    if (!fallback) return;
    var folded = playView && window.innerWidth >= 700;
    var bounds = folded ? "-285 -159 570 318" : playView ? "-164 -188 328 352" : "-405 -188 569 352";
    var svg = Kit.svg("svg", { viewBox: bounds, width: "100%", height: "100%", "aria-hidden": "true", focusable: "false" });
    function add(parent, tag, attrs) { return parent.appendChild(Kit.svg(tag, attrs)); }
    function circle(parent, x, y, r, fill, stroke, w) {
      return add(parent, "circle", { cx: x, cy: y, r: r, fill: fill, stroke: stroke, "stroke-width": w });
    }
    function path(parent, d, fill, attrs) { add(parent, "path", Object.assign({ d: d, fill: fill }, attrs)); }
    if (!playView || folded) {
      var leaf = add(svg,"g",{ transform: folded ? "translate(-179 -24) rotate(36) scale(.35 .94)" : "translate(-274 0) scale(.84 1)" });
      var face = add(leaf,"g",{ class: lidState === "open" ? "opening" : "" });
      circle(face,0,0,145,"#008B9C",ice,5);
      circle(face,0,0,134,ink,ice,2);
      circle(face,0,0,115,"#285F74","#99D9DF",2);
      circle(face,46,-41,32,yellow);
      path(face,"M-109 24L-76 -27L-49 -13L-24 -65L19 -7L56 -20L109 24Z", "#00C0CA");
      path(face,"M-24 -65L19 -7L40 24H-5Z M56 -20L109 24H75Z",ink);
      path(face,"M-49 -13L-24 -65L3 -29L-18 -41L-22 -32L-28 -44Z M-92 0L-76 -27L-49 -13L-74 -15Z",pale);
      path(face,"M-109 26H109L78 76L44 101L-30 64Z", "#008B9C");
      path(face,"M-59 35H79M-27 48H58M3 60H43M12 72H36", "none",{ stroke:ice, "stroke-width":4 });
      circle(face,0,0,124,"none",ice,2);
      if (lidState === "closed") face.setAttribute("transform","scale(.9 1)");
    }
    circle(svg, 0, -161, 17, "none", ice, 7).setAttribute("transform",folded ? "rotate(39)" : "rotate(0)");
    circle(svg, 0, 5, 151, "#008B9C", "#00C0CA", 3);
    circle(svg, 0, 0, 143, ink, ice, 6);
    circle(svg, 0, 0, 130, pale, "#99D9DF", 3);
    tracks.forEach(function (r, i) {
      circle(svg, 0, 0, 50 * r, "none", i < round() ? "#00A0AF" : "#99D9DF", i < round() ? 3 : 1.3);
    });
    for (var j = 0; j < 64; j++) {
      path(svg, j % 4 ? "M-1.5 -128H1.5L0 -121Z" : "M-4 -129H4L0 -115Z", ink, { transform: "rotate(" + (360 * j / 64) + ")" });
    }
    levels.forEach(function (lv, i) {
      var g = add(svg, "g", { transform: "rotate(" + i * 45 + ")", "data-v": ORDER[i] });
      path(g, "M0 -12L-12 -24L0 -74L12 -24Z", "#99D9DF");
      path(g, "M0 -12L0 -74L12 -24Z", "#28708B");
      circle(g, 0, -101, 13, ice, "#50798B", 1.6);
      circle(g, 0, -101, 9, "#102735", "#ffffff", 2);
      circle(g, 0, -101, .01, "none").setAttribute("data-anchor", ORDER[i]);
      if (!lv) return;
      var win = tops.indexOf(i) >= 0;
      var stone = add(g, "g", { "data-stone": ORDER[i], transform: "translate(0 -101) scale(" + WIDTH[lv] * 50 + ")", opacity: tops.length && !win ? 0.52 : 1 });

      if (sealed.indexOf(ORDER[i]) >= 0) circle(stone,0,0,1.31,"none",yellow,.15).setAttribute("class","breathing");
      if (lidState === "gems") { stone.classList.add("lit"); stone.style.animationDelay = i * 170 + "ms"; }
      if (win || lv === 3) circle(stone, 0, 0, 1.12, yellow, ink, 0.09);
      path(stone, "M0 -1L.71 -.71L1 0L.71 .71L0 1L-.71 .71L-1 0L-.71 -.71Z", colour(i), { stroke: ink, "stroke-width": 0.09 });
      path(stone, "M-1 0L0 .44L1 0L0 1Z M0 -.44L.71 -.71L1 0Z", ink, { opacity: 0.42 });
      path(stone, "M-1 0L0 -1L-.42 0Z M-.42 0L0 -.44L.42 0L0 .44Z", "#fff", { opacity: 0.47 });
      if (lv === 2) circle(stone,0,0,.22,ice);
      if (lv === 3 || win) path(stone, "M-.53 -1.3L-.4 -.66L.06 -.55L-.4 -.43L-.53 .14L-.66 -.43L-1.1 -.55L-.66 -.66Z", "#fff");
    });
    function hand(i, thin) {
      var g = add(svg, "g", { transform: "rotate(" + Math.max(i, 0) * 45 + ") scale(" + (thin ? ".64" : "1") + " 1)" });
      if (!thin) g.setAttribute("class","flat-hand");
      path(g, "M0 -79L-12 0L0 " + (thin ? 10 : 50) + "L12 0Z", yellow, { stroke: ink, "stroke-width": 3, "stroke-linejoin": "round" });
      path(g, "M0 -71L-10 0H0Z", "#FFF78D");
      if (!thin) path(g, "M-10 0H10L0 46Z", "#28708B");
    }
    if (tops.length === 2) hand(tops[1], true);
    hand(tops.length ? tops[0] : last, false);
    circle(svg, 0, 0, 12, ink, "#F3F2B3", 3);
    circle(svg, 0, 0, 6, "#00C0CA").setAttribute("data-anchor","needle");
    svg.style.transform = "rotate("+flatTurn.rotation.y+"rad)";
    fallback.replaceChildren(svg);
    notify();
  }

  /* Paint the dial and the little enamel mountain scene once, in local coordinates. */
  function texture(size, paint) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var ctx = c.getContext("2d");
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2, size / 2);
    paint(ctx);
    var map = new T.CanvasTexture(c);
    map.anisotropy = 4;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  function polygon(c, fill, xy) {
    c.beginPath();
    for (var i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function radial(c, r, stops) {
    var g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
  }
  function line(c, r, width, color, start, end) {
    c.beginPath();
    c.arc(0, 0, r, start || 0, end || TAU);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function dial(c) {
    c.scale(1 / 2.76, 1 / 2.76);
    radial(c, 2.76, [[0, "#C2EDF0"], [.39, "#FFFDF1"], [.75, "#EEF3F4"], [.9, "#B7E1E6"], [1, "#285F74"]]);
    line(c, 2.64, .257, ink);
    line(c, 2.51, .022, "#00A0AF");
    line(c, 1.59, .016, "#75B4BD");
    line(c, 1.63, .012, "#75B4BD");
    for (var i = 0; i < 16; i++) {
      var minor = i % 2, len = minor ? 1.19 : 1.54, wide = minor ? .135 : .215;
      polygon(c, minor ? "#B2DFDE" : "#75C7CF", [0, -len, -wide, -.47, 0, -.23]);
      polygon(c, minor ? "#85BDC6" : "#28708B", [0, -len, wide, -.47, 0, -.23]);
      if (minor) {
        polygon(c, "#008B9C", [0, -2.29, -.075, -2.08, 0, -2, .075, -2.08]);
        polygon(c, "#99D9DF", [0, -2, -.075, -2.08, 0, -1.79, .075, -2.08]);
      } else {
        c.save();
        c.translate(0, -RAD);
        radial(c, .36, [[0, "#15303BAA"], [.48, "#22404D55"], [1, "#22404D00"]]);
        c.restore();
        if (i % 4 === 0) {
          c.font = "bold 0.23px Arial, sans-serif";
          c.textAlign = "center";
          c.fillStyle = i ? ice : yellow;
          c.fillText("NESW"[i / 4], 0, -2.56);
        } else polygon(c, ice, [-.07, -2.64, 0, -2.72, .07, -2.64, 0, -2.56]);
      }
      c.rotate(STEP / 2);
    }
    tracks.forEach(function (r) {
      line(c, r + .014, .026, "#FFFFFF99");
      line(c, r, .024, "#285F744D");
    });
    radial(c, .62, [[0, ink], [.42, "#22404D88"], [1, "#22404D00"]]);
  }
  function alpineLake(c) {
    c.rotate(1.40);
    var sky = c.createLinearGradient(0, -1, 0, .3);
    sky.addColorStop(0, ink);
    sky.addColorStop(.58, "#28708B");
    sky.addColorStop(1, "#00C0CA");
    c.fillStyle = sky;
    c.fillRect(-1, -1, 2, 2);
    for (var i = 0; i < 11; i++) {
      var x = Math.sin(i * 41) * .72, y = -.42 - .38 * Math.abs(Math.cos(7 * i)), r = i % 3 ? .015 : .032;
      polygon(c, ice, [x, y - r, x + r, y, x, y + r, x - r, y]);
    }
    c.beginPath();
    c.arc(.29, -.27, .22, 0, TAU);
    c.fillStyle = yellow;
    c.fill();
    c.save();
    c.translate(.29,-.27);
    line(c, .253, .006, "#F3F2B388");
    for (i = 0; i < 24; i++) {
      c.rotate(TAU/24);
      polygon(c,"#F3F2B368",[-.009,-.285,.009,-.285,0,i%2 ? -.35 : -.42]);
    }
    c.restore();
    function peak(x, y, w, a, b) {
      var h = .27 - y;
      polygon(c, a, [x - w, .27, x, y, x + w, .27]);
      polygon(c, b, [x, y, x + .16 * w, y + h * .6, x, .27, x + w, .27]);
      polygon(c, pale, [x - w * .46, y + h * .46, x, y, x + w * .35, y + h * .35, x + w * .07, y + h * .22, x - w * .06, y + h * .36, x - w * .13, y + h * .25]);
    }
    peak(-.62, -.2, .65, "#99D9DF", "#008B9C");
    peak(.56, -.17, .52, ice, "#008B9C");
    peak(-.16, -.5, .73, "#00C0CA", "#285F74");
    peak(.18, -.07, .38, "#46B17B", "#00763D");
    var lake = c.createLinearGradient(0,.27,0,1);
    lake.addColorStop(0,"#99D9DF");
    lake.addColorStop(.26,"#00A0AF");
    lake.addColorStop(1,"#285F74");
    c.fillStyle = lake;
    c.fillRect(-1, .27, 2, 1);
    polygon(c,"#008B9C66",[-.63,.28,.26,.28,-.15,.72]);
    for (i = 0; i < 14; i++) {
      c.fillStyle = i % 3 ? ice : "#F3F2B3";
      c.fillRect(.13 * Math.cos(i * 3) - .1, .28 + i * .047, .34 - .017 * i, .012);
    }
    [-1, 1].forEach(function (side) {
      c.scale(-1, 1);
      polygon(c, ink, [-1, .05, -.2, .37, -.74, .41, -.06, .88, -.06, 1, -1, 1]);
      for (var j = 0; j < 8; j++) {
        var x = -.95 + j * .087, h = .09 + .2 * (.5 + .5 * Math.sin(72 * j + side)) + .05 * (7 - j);
        for (var k = 0; k < 3; k++) {
          var y = .36 - k * .22 * h, w = (.25 - k * .035) * h;
          polygon(c, ink, [x - w, y, x, y - .56 * h, x + w, y]);
        }
      }
    });
    line(c, .94, .014, "#F3F2B3");
    line(c, .91, .005, "#C2EDF0");
    for (i = 0; i < 32; i++) {
      c.rotate(TAU/32);
      polygon(c, "#F3F2B3", [-.014,-.94,0,-.89,.014,-.94]);
    }
    radial(c, 1, [[0, "#15303B00"], [.82, "#15303B00"], [1, "#15303BAA"]]);
  }

  function mesh(parent, geo, mat) {
    var obj = new T.Mesh(geo, mat);
    parent.add(obj);
    return obj;
  }
  function group(parent) {
    var obj = new T.Group();
    parent.add(obj);
    return obj;
  }
  function basic(opts) { return new T.MeshBasicMaterial(opts); }
  function plane(parent, size, mat, y) {
    var p = mesh(parent, new T.PlaneGeometry(size, size), mat);
    p.rotation.x = -PI / 2;
    p.position.y = y;
    return p;
  }
  function paint(geo, colourAt) {
    var pos = geo.attributes.position, rgb = [];
    for (var i = 0; i < pos.count; i++) {
      var col = colourAt(i);
      rgb.push(col.r, col.g, col.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    return geo;
  }
  function solid(geo, hex) {
    var col = new T.Color(hex);
    return paint(geo, function () { return col; });
  }
  /* Each row describes a lip, a groove or a band of enamel from the bottom up. */
  function turned(rows, segments) {
    var geo = new T.LatheGeometry(rows.map(function (p) { return new T.Vector2(p[0], p[1]); }), segments);
    return paint(geo, function (i) {
      var col = new T.Color(rows[i % rows.length][2]);
      if (segments >= 80) {
        var a = TAU * Math.floor(i / rows.length) / segments;
        var sheen = Math.pow(Math.abs(Math.cos(a + .66)),28);
        col.multiplyScalar(.85 + .22 * Math.sin(6*a) + .36 * sheen);
        col.lerp(new T.Color(ice),.23 * sheen);
      }
      return col;
    });
  }
  function join(parent, parts, mat) {
    var geo = T.mergeGeometries(parts.map(function (p) {
      p.deleteAttribute("uv");
      return p.index ? p.toNonIndexed() : p;
    }));
    return mesh(parent, geo, mat);
  }
  function disk(parent, radius, y, map, inside) {
    var d = mesh(parent, new T.CircleGeometry(radius, 96), basic({ map: map }));
    d.rotation.x = inside ? PI / 2 : -PI / 2;
    d.position.y = y;
    return d;
  }
  function housing(m, enamel, metal) {
    var body = m.body, parts = [];
    parts.push(turned([
      [0,-.9,ink], [2.69,-.9,ink], [2.87,-.88,"#285F74"], [2.96,-.77,"#00A0AF"],
      [2.99,-.7,"#00C0CA"], [2.99,-.65,"#008B9C"], [2.975,-.585,ink], [2.99,-.55,"#008B9C"], [3,-.48,"#00C0CA"],
      [2.99,-.31,"#00A0AF"], [3,-.19,"#00C0CA"], [2.98,-.115,"#008B9C"],
      [2.94,-.074,"#285F74"], [2.91,-.055,ink], [2.91,.045,"#008B9C"],
      [2.87,.105,"#00C0CA"], [2.78,.104,"#008B9C"], [2.74,.02,ink], [2.74,-.02,ink]
    ], 96));
    var trim = [turned([
      [2.965,-.106,"#28708B"], [2.992,-.072,"#99D9DF"], [2.993,-.027,pale],
      [2.973,.013,ice], [2.93,.024,pale], [2.9,.009,"#99D9DF"]
    ], 96), turned([
      [2.89,.071,"#99D9DF"], [2.88,.121,pale], [2.835,.146,"#FFFEEC"],
      [2.769,.136,ice], [2.738,.108,"#99D9DF"], [2.733,.005,"#285F74"]
    ], 96)];
    // The bow holds a loop of cord with a contrasting binding at the eye.
    trim.push(solid(new T.TorusGeometry(.305,.067,8,32).rotateX(PI / 2).translate(0,-.18,-3.41), ice));
    parts.push(turned([[.12,-.21,ink],[.195,-.18,"#00A0AF"],[.203,.08,"#00C0CA"],[.176,.16,ink],[0,.16,ink]], 20)
      .rotateX(-PI / 2).translate(0,-.24,-3.07));
    var cord = [[-.13,-.25,-3.65],[-.06,-.13,-3.81],[.44,-.2,-4.02],[1.24,-.52,-4.07],[1.93,-.56,-3.7],[2.14,-.57,-3.31],[1.81,-.56,-3.15],[.91,-.47,-3.54],[.18,-.28,-3.8],[0,-.35,-3.66],[-.12,-.32,-3.59]];
    parts.push(solid(new T.TubeGeometry(new T.CatmullRomCurve3(cord.map(function (p) { return new V(p[0],p[1],p[2]); }), true), 56,.078,7,true), "#00C0CA"));
    parts.push(turned([[.12,-.15,ink],[.144,-.13,yellow],[.144,-.08,pale],[.138,.08,yellow],[.149,.11,pale],[.14,.15,yellow]], 14)
      .rotateZ(1.35).translate(.29,-.24,-3.875));
    // Three interlocking knuckles on a single axle.
    [-.58,0,.58].forEach(function (z) {
      parts.push(turned([[0,-.27,ink],[.125,-.27,ink],[.164,-.22,"#00C0CA"],[.164,.22,"#00A0AF"],[.125,.27,ink],[0,.27,ink]],16)
        .rotateX(PI / 2).translate(-2.953,.133,z));
    });
    trim.push(solid(new T.CylinderGeometry(.097,.097,1.84,16).rotateX(PI / 2).translate(-2.953,.133,0), "#F3F2B3"));
    join(body, parts, enamel);
    join(body, trim, metal);

    var mount = m.mount = group(body);
    mount.rotation.y = PI / 2;
    m.hinge = group(mount);
    m.hinge.position.set(0,.133,-2.953);
    var lid = group(m.hinge);
    lid.position.z = 2.953;
    mesh(lid, turned([
      [2.55,.095,ink],[2.59,.025,"#285F74"],[2.64,-.03,"#99D9DF"],[2.71,-.055,pale],
      [2.75,-.052,"#99D9DF"],[2.78,-.017,"#008B9C"],[2.84,-.015,"#00C0CA"],
      [2.902,.035,"#00A0AF"],[2.925,.112,"#008B9C"],[2.903,.18,ice],
      [2.855,.227,"#00C0CA"],[2.72,.27,"#008B9C"],[0,.31,"#00A0AF"]
    ], 88), metal);
    m.lake = disk(lid, 2.60, .078, texture(768, alpineLake), true);
    disk(body, 2.76, 0, texture(1024, dial));
    var socket = turned([[.27,.001,ink],[.254,.036,"#88BACA"],[.225,.068,"#FFFFFF"],
      [.187,.047,"#C2EDF0"],[.174,.023,"#092231"],[0,.012,"#03141D"]], 20);
    m.seats = new T.InstancedMesh(socket, metal, 8);
    m.seats.frustumCulled = false;
    body.add(m.seats);

    var tick = new T.BufferGeometry();
    tick.setAttribute("position", new T.Float32BufferAttribute([-.031,0,0, .031,0,0, 0,0,-.14], 3));
    m.ticks = new T.InstancedMesh(tick, basic(), 96);
    body.add(m.ticks);
    for (var i = 0; i < 96; i++) {
      var a = TAU * i / 96, length = i % 6 ? (i % 3 ? .62 : 1) : 1.62;
      m.ticks.setMatrixAt(i, new T.Matrix4().makeRotationY(PI - a).scale(new V(length,1,length)).setPosition(point(a,2.49,.008)));
    }
    m.rings = tracks.map(function (r) {
      var ring = mesh(body, new T.RingGeometry(r-.019,r+.019,128,1,PI / 2), basic({ color: "#00B7BE" }));
      ring.rotation.x = -PI / 2;
      ring.position.y = .013;
      return ring;
    });
    var ground = texture(128, function (c) {
      radial(c, 1, [[0,"#071F2CDE"],[.62,"#071F2CB5"],[.81,"#071F2C50"],[1,"#071F2C00"]]);
    });
    plane(body, 6.9, basic({ map: ground, transparent: true, depthWrite: false }), -.912).position.x = .09;
    var glass = texture(512, function (c) {
      c.lineCap = "round";
      line(c, .935, .025, "#FFFFFFDD", 3.26, 3.88);
      line(c, .935, .023, "#FFFFFF99", 3.95, 4.05);
      line(c, .955, .012, "#FFFFFFBB", .09, 1.12);
      line(c, .867, .035, "#FFFFFF9C", 3.62, 4.12);
      var grad = c.createLinearGradient(-.85,-.7,.3,.35);
      grad.addColorStop(0,"#FFFFFF00");
      grad.addColorStop(.4,"#FFFFFF59");
      grad.addColorStop(1,"#FFFFFF00");
      c.beginPath();
      c.arc(0,0,.944,2.82,5.38);
      c.quadraticCurveTo(-.36,-.86,-.9,.3);
      c.fillStyle = grad;
      c.fill();
    });
    plane(body, 5.35, basic({ map: glass, transparent: true, depthWrite: false }), .14);
  }

  /* A cut stone has a narrow foot, a wide girdle and a small flat table.
     The two rows of facets alternate between reflected light and the colour below. */
  function jewels(m) {
    var xyz = [], shade = [], white = [];
    function facet(a,b,c,light,shine) {
      [a,b,c].forEach(function (v, j) {
        xyz.push(v.x,v.y,v.z);
        shade.push(light * [1.24,.66,1][j]);
        white.push((shine || 0) * [1,.1,.46][j]);
      });
    }
    for (var i = 0; i < 8; i++) {
      var a = STEP * (i + .5), b = a + STEP;
      var p = point(a,.52,0), q = point(b,.52,0), mid = point(a + STEP / 2,.84,.41);
      var u = point(a,1,.64), v = point(b,1,.64), w = point(a + STEP / 2,.79,.865);
      var t = point(a,.46,1), s = point(b,.46,1);
      facet(p,q,mid,.21);
      facet(p,mid,u,i % 2 ? .36 : 1.32);
      facet(mid,q,v,i % 2 ? 1.05 : .18);
      facet(mid,v,u,.44,.09);
      facet(u,v,w,i % 2 ? 1.55 : .28,.12);
      facet(u,w,t,[.71,1.3,.25,1.8,.55,1.32,.75,1.44][i],i === 5 ? .94 : .025);
      facet(w,v,s,[.36,.84,1.24,.41,1.75,.42,1.12,.44][i],i === 6 ? .59 : .02);
      facet(w,s,t,.88,i % 2 ? .35 : .06);
      facet(t,s,point(0,0,1.025),1.1,i > 4 ? .46 : .06);
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(8 * xyz.length),3));
    geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(8 * xyz.length),3));
    m.gems = mesh(m.body,geo,basic({ vertexColors: true, side: T.DoubleSide }));
    m.gems.frustumCulled = false;
    m.cut = xyz;
    m.stones = ORDER.map(function (_, i) { return point(angle(i), RAD, .023); });
    m.shade = shade;
    m.white = white;
    var shadow = texture(64, function (c) { radial(c,1,[[0,"#15303BC0"],[.4,"#15303B80"],[1,"#15303B00"]]); });
    m.shadow = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI / 2),basic({ map: shadow, transparent: true, depthWrite: false }),8);
    m.body.add(m.shadow);
    // The inner lights share one draw call, even when four stones reach round two.
    var core = texture(64, function (c) {
      radial(c,1,[[0,"#FFFFFF"],[.2,"#FFFFFFED"],[.5,"#FFFFFF68"],[1,"#FFFFFF00"]]);
      polygon(c,"#FFFFFF",[0,-.85,.16,-.16,.85,0,.16,.16,0,.85,-.16,.16,-.85,0,-.16,-.16]);
    });
    m.cores = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI / 2), basic({
      map: core, transparent: true, depthWrite: false, blending: T.AdditiveBlending
    }),8);
    m.cores.frustumCulled = false;
    m.body.add(m.cores);
    var glow = texture(128, function (c) {
      radial(c,1,[[0,"#FFFFFF67"],[.45,"#FFFFFF15"],[.56,"#FFFFFFAA"],[.63,"#FFFFFF44"],[1,"#FFFFFF00"]]);
    });
    var glint = texture(128, function (c) {
      radial(c,1,[[0,"#FFFFFF"],[.24,"#FFFDC988"],[1,"#FFFFFF00"]]);
      polygon(c,"#FFFFFF",[0,-1,.105,-.14,.81,0,.105,.14,0,1,-.105,.14,-.81,0,-.105,-.14]);
    });
    m.lights = [0,1].map(function () {
      function sprite(map) {
        var obj = new T.Sprite(new T.SpriteMaterial({ map: map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        m.body.add(obj);
        return obj;
      }
      return { halo: sprite(glow), star: sprite(glint) };
    });
    var tri = new T.BufferGeometry();
    tri.setAttribute("position", new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,0,-1.72],3));
    m.sparks = new T.InstancedMesh(tri,basic({ side: T.DoubleSide }),24);
    m.body.add(m.sparks);
    m.sparks.frustumCulled = m.shadow.frustumCulled = false;
  }
  function hands(m, metal) {
    function blade(thin) {
      var hub = group(m.body), parts = [];
      function triangle(p,q,r,col) {
        var g = new T.BufferGeometry();
        g.setAttribute("position",new T.Float32BufferAttribute(p.concat(q,r),3));
        parts.push(solid(g,col));
      }
      function end(length, width, front) {
        var tip = [0,0,length], a = [-width,0,0], b = [width,0,0];
        triangle(a,b,tip,ink);
        var peak = [0,.075,0], ridge = [0,.009,length * .91];
        a = [-width * .84,.009,0];
        b = [width * .84,.009,0];
        triangle(a,peak,ridge,front ? "#FFF98A" : "#00C0CA");
        triangle(b,peak,ridge,front ? "#E3D226" : "#28708B");
        if (front) {
          triangle([0,.054,-.48],[-width * .48,.049,-.26],[0,.075,-.03],"#FFFFFF");
        } else {
          triangle([0,.017,length * .83],[-width * .27,.046,length * .46],[width * .27,.046,length * .46],yellow);
        }
      }
      end(-1.665,thin ? .163 : .275,true);
      if (!thin) end(.97,.275,false);
      join(hub,parts,basic({ vertexColors: true, side: T.DoubleSide }));
      var shade = texture(128, function (c) {
        c.shadowColor = "#15303B";
        c.shadowBlur = 5;
        polygon(c,"#15303B",[0,-.91,.16,0,0,thin ? 0 : .57,-.16,0]);
      });
      plane(hub,3.55,basic({ map: shade, transparent: true, opacity: .28, depthWrite: false }),.022).position.set(.045,.022,.055);
      hub.children[0].position.y = thin ? .104 : .196;
      return hub;
    }
    m.hand = blade(false);
    m.second = blade(true);
    mesh(m.body,turned([[.21,.07,ink],[.283,.224,ink],[.275,.278,"#285F74"],[.24,.318,"#F3F2B3"],
      [.205,.331,pale],[.162,.317,"#285F74"],[.15,.36,"#008B9C"],[.107,.41,"#00C0CA"],[.055,.43,ice],[0,.433,"#00A0AF"]],36),metal);
  }

  /* Fit the projected edges of both halves, including the cord. Allow space above
     the case for the lid as it passes through the vertical. */
  function frame() {
    var m = model, camera = stage.camera, aspect = camera.aspect;
    var compact = window.innerWidth < 700 && m.focus > .5;
    var folded = !compact && m.focus > .5;
    m.mount.visible = !compact;
    var wide = unit((aspect-1.28)/.92);
    var tilt = folded ? mix(.57,.50,wide) : mix(.35,mix(.52,.12,wide),m.lift);
    m.open = folded ? mix(4.18,4.05,wide) : mix(2.28,mix(2.33,2.91,wide),m.lift);
    m.hinge.rotation.x = -m.open;
    m.lake.rotation.z = folded ? -.3 : mix(.49,.53*(1-wide),m.lift);
    var yaw = m.drag.rotation.y - tilt - m.turn;
    m.body.rotation.y = yaw;
    var pitch = folded ? 1.055 : mix(.9,mix(1.03,1.18,m.focus),m.lift);
    var sn = Math.sin(pitch), cs = Math.cos(pitch);
    var left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
    var tan = Math.tan(camera.fov * PI / 360) * (folded ? .95 : .94), tx = tan * aspect;
    function include(x,y,z) {
      var u = x * Math.cos(yaw) + z * Math.sin(yaw);
      var f = z * Math.cos(yaw) - x * Math.sin(yaw);
      var v = y * cs - f * sn, depth = f * cs + y * sn;
      left = Math.min(left,u - tx * depth);
      right = Math.max(right,u + tx * depth);
      low = Math.min(low,v - tan * depth);
      high = Math.max(high,v + tan * depth);
    }
    function lidEdge(x,z,a) {
      include(-2.953 + (x + 2.953) * Math.cos(a) - .24,.14 + (x + 2.953) * Math.sin(a),z);
    }
    for (var j = 0; j < 48; j++) {
      var a = TAU * j / 48, x = 3 * Math.cos(a), z = 3 * Math.sin(a);
      include(x,-.83,z);
      include(x,.16,z);
      if (!compact) lidEdge(x,z,m.open);
    }
    include(-.3,-.12,-3.82);
    include(.72,-.16,-4.21);
    include(1.5,-.32,-4.15);
    include(2.29,-.53,-3.67);
    var d = Math.max((right-left)/(2*tx),(high-low)/(2*tan));
    var cx = (right + left) / 2, cy = (high + low) / 2;
    if (folded) {
      cx = 0;
      d = Math.max(d, -left / tx, right / tx);
    }
    camera.position.set(cx,cy * cs + d * sn,-cy * sn + d * cs);
    camera.rotation.x = -pitch;
  }

  function view(name, animate) {
    playView = name === "play" ? 1 : 0;
    if (!model || stage._dead) { draw2d(); return; }
    if (playView && model.intro) {
      stop("intro");
      openLid(1);
    }
    var start = model.focus;
    play("zoom",animate !== false && start !== playView ? 600 : 0,function (t) {
      model.focus = mix(start,playView,Kit.ease.inOut(t));
      frame();
    });
  }

  function stones(m, pulse) {
    var attrs = m.gems.geometry.attributes, matrix = new T.Matrix4();
    m.cores.count = 0;
    var light = 0;
    m.lights.forEach(function (s) { s.star.visible = s.halo.visible = false; });
    var winners = tops.length;
    function sample(arr, level) {
      var i = Math.min(2,Math.floor(level));
      return mix(arr[i],arr[i+1],level-i);
    }
    levels.forEach(function (_, i) {
      var p = m.stones[i], lv = Math.max(0,m.lvs[i]), win = tops.indexOf(i) >= 0;
      var hit = win || (!winners && last === i);
      var pop = (hit ? pulse : 0) + (m.flashes[i] || 0);
      if (sealed.indexOf(ORDER[i]) >= 0) pop += m.breathe;
      var active = unit(lv), r = sample(GEM_RADIUS,lv) * (1 + .1 * pop);
      var h = sample(HEIGHT,lv) * (1 + .14 * pop);
      m.heights[i] = h;
      var bright = sample([0,.83,1.12,1.42],lv) * (1 + pop * .23) * (winners && !win ? .48 : 1);
      var tint = new T.Color(colour(i)).lerp(new T.Color("#83959D"),.48*(1-active)).multiplyScalar(bright);
      var seat = sample([1.02,1.18,1,1],Math.min(lv,3));
      matrix.makeScale(seat,seat,seat).setPosition(p.x,0,p.z);
      m.seats.setMatrixAt(i,matrix);
      m.seats.setColorAt(i,new T.Color().setScalar(sample([1.15,1.65,1,1],Math.min(lv,3))));
      for (var j = 0; j < m.shade.length; j++) {
        var n = i * m.shade.length + j, s = mix(.78,m.shade[j],.56+.44*active);
        var w = m.white[j] * bright * (.3+.7*active);
        attrs.position.setXYZ(n,p.x + r*m.cut[j*3],p.y + h*m.cut[j*3+1],p.z + r*m.cut[j*3+2]);
        attrs.color.setXYZ(n,tint.r*s+w,tint.g*s+w,tint.b*s+w);
      }
      var size = Math.max(.74,r * 3.2);
      matrix.makeScale(size,1,size).setPosition(p.x + h*.15,.018,p.z + h*.09);
      m.shadow.setMatrixAt(i,matrix);
      var inner = unit(1-Math.abs(lv-2));
      if (inner && !winners) {
        var span = r * 1.55 * inner;
        matrix.makeScale(span,1,span);
        matrix.setPosition(p.x,p.y+h*1.04,p.z);
        m.cores.setMatrixAt(m.cores.count++,matrix);
      }
      if (light === 2 || !(win || pop || (!winners && lv > 2))) return;
      var fx = m.lights[light++];
      fx.halo.visible = fx.star.visible = true;
      fx.halo.position.set(p.x,p.y+h*.62,p.z);
      fx.halo.scale.setScalar(r * (3.54 + pop));
      fx.halo.material.color.set(colour(i));
      fx.halo.material.opacity = (win ? (winners === 1 ? 1 : .81) : unit(lv-2)*.61) + .15 * pop;
      fx.star.position.set(p.x-.36*r,p.y+h+.03,p.z-.16*r);
      fx.star.scale.setScalar((win ? .47 : .35) * unit(lv-2) + pop*.56);
    });
    m.cores.visible = m.cores.count > 0;
    m.cores.instanceMatrix.needsUpdate = m.seats.instanceMatrix.needsUpdate = m.seats.instanceColor.needsUpdate = true;
    attrs.position.needsUpdate = attrs.color.needsUpdate = m.shadow.instanceMatrix.needsUpdate = true;
  }

  function burst(m,t) {
    m.sparks.visible = t > 0 && t < 1;
    if (!m.sparks.visible) return;
    var matrix = new T.Matrix4(), scale = new V(), col = new T.Color();
    m.sparks.count = tops.length * 12;
    tops.forEach(function (i,k) {
      for (var j = 0; j < 12; j++) {
        var a = j * TAU / 12 + t * .48;
        var pos = point(a,.34 + (.5 + .16 * (j%2)) * Kit.ease.out(t),.48 + .4 * Math.sin(t*PI + j)).add(m.stones[i]);
        var s = (.146 + .026 * (j%3)) * Math.sin(t*PI) * (tops.length === 1 ? 1.3 : 1);
        matrix.makeRotationY(-a - 2*t).scale(scale.set(s,s,s)).setPosition(pos);
        m.sparks.setMatrixAt(k*12+j,matrix);
        m.sparks.setColorAt(k*12+j,col.set([yellow,"#00A0AF","#FFFFFF"][j%3]));
      }
    });
    m.sparks.instanceColor.needsUpdate = m.sparks.instanceMatrix.needsUpdate = true;
  }
  function marks(m, flash) {
    var col = new T.Color(), blink = new T.Color("#FFF861");
    for (var j = 0; j < 96; j++) {
      var near = last >= 0 && Math.abs(arc(j*TAU/96-angle(last))) < .26;
      col.set(j % 6 ? "#285F74" : "#008B9C");
      if (near) col.lerp(blink,flash);
      m.ticks.setColorAt(j,col);
    }
    m.ticks.instanceColor.needsUpdate = true;
    m.rings.forEach(function (ring,i) {
      var n = Math.round(128 * unit(m.lit - i));
      ring.visible = n > 0;
      // RingGeometry starts at north. Reveal it clockwise from its last triangle.
      ring.geometry.setDrawRange((128-n)*6, n*6);
      ring.material.color.set(n < 128 ? "#00E1DD" : "#00A0AF");
    });
  }

  /* Cancel only live stage tweens, since cancel also decrements the stage's animation count. */
  function stop(name) {
    if (!model[name]) return;
    model[name].cancel();
    model[name] = null;
  }
  function play(name, ms, update) {
    stop(name);
    if (!ms || !Kit.motionOK()) { update(1); stage.render(); return; }
    update(0);
    model[name] = stage.tween({
      ms: ms, ease: "linear", update: update,
      done: function () { model[name] = null; }
    });
  }
  function openLid(t) {
    var m = model;
    m.lift = t;
    frame();
    m.wobble = (1-t) * Math.cos(4.8*PI*t) * .73;
    m.hand.rotation.y = -m.bearing + m.wobble;
  }
  function change(animate, reset) {
    if (!model || stage._dead) { draw2d(); return; }
    stop("aim");
    var m = model, result = tops.length > 0, two = tops.length === 2;
    if (reset || result || last >= 0 || !animate) {
      stop("intro");
      m.lift = 1;
      m.wobble = 0;
    }
    if (reset) m.drag.rotation.y = 0;
    var from = m.bearing, to = angle(result ? tops[0] : last), delta = arc(to-from);
    var start = m.lvs.slice(), lit = m.lit, target = round(), turn = m.turn;
    var fold = m.fold, split = m.split, gap = two ? arc(angle(tops[1])-to) : 0;
    // A repeated pick can move the hand without advancing a stone.
    var sweep = target > lit;
    var ms = result ? 990 : sweep ? 500 : 410;
    play("action",animate ? ms : 0,function (t) {
      var time = ms * t, move = unit(time / 320), pop = unit(time / 410);
      var swing = Kit.ease.back(move);
      m.bearing = from + delta * swing;
      if (last >= 0 && !result && Math.abs(delta) < .01) m.bearing += Math.sin(move*TAU) * .12 * (1-move);
      m.hand.rotation.y = -m.bearing + m.wobble;
      m.fold = mix(fold,two ? 1 : 0,Kit.ease.out(unit(time/330)));
      m.split = mix(split,gap,Kit.ease.inOut(unit(time/440)));
      m.second.visible = m.fold > .001;
      m.second.scale.z = Math.max(.001,m.fold);
      m.second.rotation.y = -m.bearing - m.split;
      m.turn = t === 1 ? 0 : turn * (1-Kit.ease.out(pop)) + (result ? .08 * Math.pow(Math.sin(PI*t),2) : 0);
      frame();
      m.lit = mix(lit,target,unit(time/(sweep ? 500 : 300)));
      marks(m,Math.sin(pop*PI));
      levels.forEach(function (lv,i) {
        m.lvs[i] = mix(start[i],lv,lv > start[i] ? Kit.ease.back(pop) : Kit.ease.out(pop));
      });
      var pulse = result ? unit((time-125)/765) : pop;
      stones(m,pulse < 1 ? Math.sin(PI*pulse) * (result && !two ? 1.48 : 1) : 0);
      burst(m,result ? unit((time-185)/835) : 0);
    });
  }

  function build3d() {
    T = stage.THREE;
    V = T.Vector3;
    var scene = stage.scene;
    scene.add(new T.HemisphereLight(0xD8F9FF,0x285F74,1.45));
    var key = new T.DirectionalLight(0xFFF7DF,2.32);
    key.position.set(-4,8,4);
    var rim = new T.DirectionalLight(0x00C0CA,1.48);
    rim.position.set(4,2,-5);
    scene.add(key,rim);
    var m = model = {
      heights: [], flashes: [], breathe: 0,
      body: group(scene), drag: new T.Group(), lift: 1, wobble: 0, lit: 0, turn: 0,
      bearing: 0, split: 0, fold: 0, lvs: levels.slice(), focus: playView
    };
    var enamel = new T.MeshLambertMaterial({ vertexColors: true });
    var metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: .19, roughness: .29 });
    housing(m,enamel,metal);
    jewels(m);
    hands(m,metal);
    stage.onResize = frame;
    stage.onFrame = notify;
    Kit.dragRotate(stage,m.drag,{ returnToRest: true, onTurn: frame });
    Kit.onPref(function () {
      if (!Kit.motionOK() && !stage._dead) {
        stop("zoom");
        stop("flash");
        stop("breath");
        m.flashes = [];
        m.breathe = 0;
        m.focus = playView;
        change(false);
        if (lidState === "closed") cue("closed");
      }
    });
    stage.canvas.addEventListener("webglcontextlost",function () {
      mode = "2d";
      stop("intro");
      stop("action");
      stop("zoom");
      draw2d();
    });
    change(false);
    if (lidState === "closed" || lidState === "open") cue(lidState);
  }

  function notify() {
    if (window.ValuesScene.onFrame) window.ValuesScene.onFrame();
  }
  function anchor(key) {
    var i = ORDER.indexOf(key);
    if (i < 0 && key !== "needle") return null;
    if (!model || stage._dead) {
      var marker = fallback.querySelector('[data-anchor="'+key+'"]');
      if (!marker) return null;
      var b = marker.getBoundingClientRect();
      return { x: b.left + b.width/2, y: b.top + b.height/2 };
    }
    var p = i < 0 ? new V(0,.37,0) : model.stones[i].clone();
    if (i >= 0) p.y += model.heights[i] * .62;
    model.body.updateMatrixWorld();
    stage.camera.updateMatrixWorld();
    p.applyMatrix4(model.body.matrixWorld).project(stage.camera);
    var box = stage.canvas.getBoundingClientRect();
    return { x: box.left + (1+p.x)*box.width/2, y: box.top + (1-p.y)*box.height/2 };
  }
  function cue(name) {
    if (name === "bracket") return;
    lidState = name;
    if (name === "closed" || name === "open") {
      levels.fill(name === "closed" ? 1 : 0);
      last = -1;
      tops = [];
      if (model && !stage._dead) {
        stop("action");
        stop("intro");
        model.lvs = levels.slice();
        model.lit = 0;
        marks(model,0);
        stones(model,0);
        play("intro",name === "closed" ? 0 : 700, function (t) {
          model.lift = name === "closed" ? 0 : Kit.ease.inOut(t);
          frame();
        });
      } else draw2d();
      return;
    }
    levels.fill(1);
    if (!model || stage._dead) { draw2d(); return; }
    stop("intro");
    model.lift = 1;
    frame();
    play("intro",name === "gems" ? 1720 : 0,function (t) {
      levels.forEach(function (_,i) { model.lvs[i] = Kit.ease.back(unit(9*t-i)); });
      stones(model,0);
    });
  }

  function aim(key) {
    var i = ORDER.indexOf(key);
    if (i < 0 || !Kit.motionOK()) return;
    if (!model || stage._dead) {
      var hand = fallback.querySelector(".flat-hand");
      if (hand) hand.setAttribute("transform","rotate(" + i*45 + ")");
      return;
    }
    var m = model, from = m.bearing, delta = arc(angle(i) - from);
    stop("action");
    play("aim",320,function (t) {
      m.bearing = from + delta * Kit.ease.back(t);
      if (Math.abs(delta) < .01) m.bearing += Math.sin(t*TAU)*.16*(1-t);
      m.hand.rotation.y = -m.bearing;
    });
  }

  function pulse(keys) {
    if (!Array.isArray(keys)) keys = [keys];
    if (!Kit.motionOK()) return;
    if (!model || stage._dead) {
      keys.forEach(function (k) {
        var stone = fallback.querySelector('[data-stone="'+k+'"]');
        if (stone) {
          stone.classList.remove("lit");
          void stone.getBoundingClientRect();
          stone.classList.add("lit");
        }
      });
      return;
    }
    play("flash",490,function (t) {
      var strength = keys.length === 1 ? 3.1 : 1.85;
      model.flashes = ORDER.map(function (k) { return keys.indexOf(k) >= 0 ? Math.sin(PI*Kit.ease.out(t))*strength : 0; });
      stones(model,0);
    });
  }
  function seal(keys) {
    sealed = keys.slice();
    if (!model || stage._dead) { draw2d(); return; }
    stop("breath");
    clearTimeout(breathTimer);
    model.breathe = 0;
    var count = 0;
    function breathe() {
      if (!sealed.length || !Kit.motionOK() || stage._dead) return;
      play("breath",900,function (t) {
        model.breathe = Math.sin(PI*t);
        stones(model,0);
      });
      if (++count < 3) breathTimer = setTimeout(breathe,3100);
    }
    breathTimer = setTimeout(breathe,1400);
  }
  function unseal(key) {
    sealed = sealed.filter(function (k) { return k !== key; });
    if (!model || stage._dead) draw2d();
    pulse([key]);
  }

  window.ValuesScene = {
    aim: aim, cue: cue, anchor: anchor, seal: seal, unseal: unseal, pulse: pulse,
    order: ORDER,
    init: function (stageEl, palette) {
      colours = palette || {};
      if (ready) { change(false); return stage && stage._dead ? Promise.resolve(mode) : ready; }
      fallback = stageEl && stageEl.querySelector(".fallback2d");
      mode = "2d";
      draw2d();
      window.addEventListener("resize",function () { if (mode === "2d") draw2d(); });
      Kit.dragRotate({ canvas: fallback, host: stageEl, render: function () {
        fallback.firstChild.style.transform = "rotate("+flatTurn.rotation.y+"rad)";
        notify();
      } },flatTurn,{ returnToRest: true });
      ready = Kit.stage3d(stageEl,{ fov: 16, shadows: false }).then(function (s) {
        if (!s) return mode;
        stage = s;
        build3d();
        mode = "3d";
        return mode;
      });
      return ready;
    },
    mode: function () { return mode; },
    view: view,
    setLevels: function (values, opts) {
      opts = opts || {};
      lidState = "play";
      sealed = [];
      clearTimeout(breathTimer);
      if (model) {
        stop("flash");
        stop("breath");
        model.flashes = [];
        model.breathe = 0;
      }
      levels = ORDER.map(function (k) { return Math.max(0,Math.min(3,Math.round(values && values[k]) || 0)); });
      tops = [];
      last = ORDER.indexOf(opts.changed);
      var reset = opts.force && !round();
      if (reset) last = -1;
      change(opts.animate !== false, reset);
    },
    celebrate: function (topKeys) {
      tops = (topKeys || []).map(function (key) { return ORDER.indexOf(key); })
        .filter(function (i,k,all) { return i >= 0 && all.indexOf(i) === k; }).slice(0,2);
      last = -1;
      change(true);
    },
    resize: function () { if (stage && !stage._dead) { frame(); stage.render(); } },
    snapshot: function () { return mode === "3d" ? stage.snapshot() : null; }
  };
})();
