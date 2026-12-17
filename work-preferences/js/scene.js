/* Work Preferences. The open front faces +Z. Measurements are in model metres. */
(function () {
  "use strict";

  var ZONE_CSS = ["#28708B", "#2E8B62", "#7F9336"];
  var S = { mode: "none", stage: null, answers: [], slots: [], flags: [], view: "wide",
    cue: "cover", sealed: new Set(), points: [], yaw: -.38, drag: { rotation: { y:0 } },
    close: 0, push: 0, reveal: 1, pitch: .42, lights: 0, jobs: {}, cursor: 0 };

  /* ---------- 2D icon board ---------- */
  function board(host, answers, opts) {
    opts = opts || {};
    if (!host || !S.data) return;
    host.textContent = "";
    var wrap = Kit.el("div", { class: "board" + (opts.small ? " small" : "") });
    S.data.zones.forEach(function (name, zi) {
      var cells = Kit.el("span", { class: "board-cells" });
      S.data.questions.forEach(function (q, qi) {
        if (q.group !== zi) return;
        var a = answers[qi], cell = Kit.el("span", { class: "cell" });
        if (typeof a === "number") { cell.classList.add("filled"); cell.appendChild(Kit.el("img", { src: q.icons[a], alt: "" })); }
        else if (a === "np") { cell.classList.add("np"); cell.appendChild(Kit.el("img", { src: S.data.npIcon, alt: "" })); }
        else if (a === "ns") { cell.classList.add("ns"); cell.appendChild(Kit.el("img", { src: S.data.nsIcon, alt: "" })); }
        cell.classList.toggle("flagged",S.flags.includes(qi));
        cell.classList.toggle("sealed",S.sealed.has(qi));
        if (opts.changed === qi) cell.classList.add("just");
        cells.appendChild(cell);
      });
      wrap.appendChild(Kit.el("div", { class: "board-row", style: "--zc:" + ZONE_CSS[zi] }, [Kit.el("span", { class: "board-label" }, name), cells]));
    });
    host.appendChild(wrap);
  }

  var T, PI = Math.PI, HALF = PI / 2;
  var ink = 0x22404D, blue = 0x285F74, sea = 0x28708B, teal = 0x008B9C, pool = 0x00A0AF,
      aqua = 0x00C0CA, glass = 0x99D9DF, ice = 0xC2EDF0, jade = 0x46B17B, lime = 0x8FC440,
      leaf = 0xBBD153, grass = 0x009424, pine = 0x00763D, sun = 0xE3E24F, cream = 0xF3F2B3,
      white = 0xEEF3F4, milk = 0xfff8e6, oak = 0xe7ad6a, cedar = 0xa55c36, sand = 0xf6d39d;
  var up = 3.14, ground = .14, back = -3.52;

  /* Bake each room or moving part into one indexed mesh. The bevel has one diagonal
     per edge and a clipped corner. The normals round over the cut in the light. */
  var batch, frame, shapes = {};
  function bevel() {
    var positions = [], normals = [], faces = [];
    function face(ids) {
      var p = ids.map(function (id) { return new T.Vector3().fromArray(positions, 3 * id); });
      var a = p[1].sub(p[0]), b = p[2].sub(p[0]);
      if (a.cross(b).dot(p[0]) < 0) ids.reverse();
      for (var i = 2; i < ids.length; i++) faces.push(ids[0], ids[i - 1], ids[i]);
    }
    for (var v = 0; v < 8; v++) {
      for (var i = 0; i < 3; i++) {
        for (var j = 0; j < 3; j++) {
          var sign = (v & (1 << j)) ? 1 : -1;
          positions.push(sign * (i === j ? .5 : .25));
          normals.push(sign * (i === j ? .95 : .22));
        }
      }
      face([3 * v, 3 * v + 1, 3 * v + 2]);
    }
    for (i = 0; i < 3; i++) {
      var u = (i + 1) % 3, w = (i + 2) % 3;
      for (v = 0; v < 8; v++) {
        if (v & (1 << i)) continue;
        var k = 3 * v, l = k + 3 * (1 << i);
        face([k + u, l + u, l + w, k + w]);
      }
      for (j = 0; j < 2; j++) {
        var base = 3 * (j << i) + i, du = 3 << u, dw = 3 << w;
        face([base, base + du, base + du + dw, base + dw]);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setIndex(faces);
    return g;
  }

  function local(x, y, z, scale, yaw, draw) {
    var old = frame;
    frame = old.clone().multiply(new T.Matrix4().makeRotationY(yaw).scale(
      new T.Vector3(scale, scale, scale)).setPosition(x, y, z));
    draw();
    frame = old;
  }
  function stamp(g, c, x, y, z, w, h, d, r, rx, ry, rz) {
    var m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0));
    if (!r) m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z).premultiply(frame);
    var normal = m.clone().invert().transpose(), p = new T.Vector3(), n = new T.Vector3();
    var col = new T.Color(c), start = batch.pos.length / 3;
    if (batch.ghost) col.lerp(new T.Color(ice), .76);
    var a = g.attributes;
    function edge(t, size) { return Math.sign(t) * (size / 2 - (Math.abs(t) < .4 ? r : 0)); }
    for (var i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i);
      var shade = .778 + .444 * p.y;
      if (batch.interior && p.x < 0) shade *= .81;
      if (r) p.set(edge(p.x, w), edge(p.y, h), edge(p.z, d));
      p.applyMatrix4(m);
      n.fromBufferAttribute(a.normal, i).transformDirection(normal);
      batch.pos.push(p.x, p.y, p.z);
      batch.norm.push(n.x, n.y, n.z);
      if (batch.pane) batch.windows.push(batch.rgb.length);
      batch.rgb.push(col.r * shade, col.g * shade, col.b * shade);
    }
    var idx = g.index.array;
    for (i = 0; i < idx.length; i++) batch.idx.push(start + idx[i]);
  }
  function box(c, x, y, z, w, h, d, r, rx, ry, rz) {
    stamp(r ? shapes.soft : shapes.box, c, x, y, z, w, h, d,
      Math.min(r || 0, w * .48, h * .48, d * .48), rx, ry, rz);
  }
  function pane(x, y, z, w, h, d, c) {
    batch.pane = true;
    box(c || aqua, x, y, z, w, h, d);
    batch.pane = false;
  }
  function oval(c, x, y, z, w, h, d, angle, fine) {
    stamp(fine ? shapes.head : shapes.ball, c, x, y, z, w, h, d, 0, 0, 0, angle);
  }
  function drum(c, x, y, z, radius, height, taper, rx, rz, sides) {
    if (taper == null) taper = 1;
    sides = sides || 10;
    var key = sides + ":" + taper;
    if (!shapes[key]) shapes[key] = new T.CylinderGeometry(.5 * taper, .5, 1, sides);
    stamp(shapes[key], c, x, y, z, 2 * radius, height, 2 * radius, 0, rx, 0, rz);
  }
  function disc(c, x, y, z, r, depth, sides) {
    drum(c, x, y, z, r, depth, 1, HALF, 0, sides || 16);
  }
  function rod(c, x, y, z, X, Y, Z, r) {
    var dx = X - x, dy = Y - y, dz = Z - z;
    drum(c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, Math.hypot(dx, dy, dz),
      1, Math.atan2(dz, dy), -Math.atan2(dx, Math.hypot(dy, dz)), 6);
  }
  function curve(c, path, r) {
    var g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(function (p) {
      return new T.Vector3(p[0], p[1], p[2]);
    })), 8, r, 5, false);
    stamp(g, c, 0, 0, 0, 1, 1, 1);
    g.dispose();
  }
  function triangle(c, x, y, z, w, h, angle) {
    stamp(shapes.tri, c, x, y, z, w, h, .045, 0, 0, 0, angle || 0);
  }
  function shade(x, y, z, w, d) {
    var m = new T.Matrix4().makeRotationX(-HALF).scale(new T.Vector3(w, d, 1));
    batch.shadows.push(m.setPosition(x, y + .012, z).premultiply(frame));
  }
  function bake(draw, ghost) {
    frame = new T.Matrix4();
    batch = { pos: [], norm: [], rgb: [], idx: [], windows: [], shadows: [], ghost: ghost };
    draw();
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(batch.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(batch.norm, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(batch.rgb, 3));
    g.setIndex(batch.idx);
    g.computeBoundingBox();
    var mesh = new T.Mesh(g, S.paint);
    mesh.userData.windows = batch.windows;
    mesh.userData.day = batch.windows.map(function (j) { return batch.rgb.slice(j, j + 3); });
    mesh.userData.shadows = batch.shadows;
    batch = null;
    return mesh;
  }

  /* Small fittings shared by the shop and the studio. */
  function plant(x, y, z, s) {
    local(x, y, z, s, 0, function () {
      shade(0, 0, 0, .95, .75);
      drum(milk, 0, .2, 0, .22, .4, 1.26);
      drum(cedar, 0, .41, 0, .235, .025);
      oval(pine, -.12, .68, .04, .24, .66, .2, .55);
      oval(jade, .09, .8, -.04, .25, .86, .24, -.2);
      oval(lime, .2, .62, .08, .2, .57, .18, -.84);
    });
  }
  function tree(x, z, s) {
    local(x, 0, z, s, 0, function () {
      shade(0, 0, 0, 2.6, 1.8);
      drum(cedar, 0, .81, 0, .16, 1.62, .64);
      rod(cedar, 0, .82, 0, -.45, 1.38, 0, .08);
      oval(pine, 0, 1.74, -.07, 1.64, 1.65, 1.42, 0, true);
      oval(jade, .32, 1.85, .17, 1.21, 1.48, 1.21, -.28, true);
      oval(lime, -.37, 2.01, .12, 1.13, 1.36, 1.13, .3, true);
      oval(leaf, -.06, 2.4, -.18, 1.06, 1.08, 1.05);
    });
  }
  function desk(x, z, w, d, c) {
    shade(x, 0, z, w * 1.45, d * 1.95);
    [-1, 1].forEach(function (i) {
      var X = x + i * (w / 2 - .15);
      box(ink, X, .42, z, .095, .8, d * .78, .04);
      box(blue, X, .06, z, .19, .09, d);
    });
    box(cedar, x, .8, z, w - .06, .12, d - .05, .04);
    box(c || sand, x, .89, z, w, .13, d, .06);
  }
  function chair(x, z, c, yaw) {
    local(x, 0, z, 1, yaw, function () {
      shade(0, 0, 0, 1.2, 1.2);
      drum(ink, 0, .29, 0, .074, .48);
      box(ink, 0, .08, 0, .61, .07, .1);
      box(ink, 0, .08, 0, .1, .07, .61);
      box(c, 0, .53, 0, .68, .16, .62, .075);
      box(c, 0, .87, -.28, .68, .72, .16, .078, -.1);
    });
  }
  function monitor(x, y, z, s, call) {
    local(x, y, z, s, 0, function () {
      box(ink, 0, .04, 0, .48, .08, .29);
      box(blue, 0, .21, 0, .13, .38, .1);
      box(ink, 0, .58, 0, 1.17, .8, .15, .07);
      box(call ? aqua : sea, 0, .58, .082, 1.025, .65, .023);
      if (call) {
        disc(sand, 0, .66, .11, .16, .03);
        oval(white, 0, .39, .108, .54, .25, .07);
        oval(ink, 0, .78, .12, .35, .16, .08, -.24);
      } else {
        [.18, .35, .25, .48].forEach(function (h, i) {
          box(i === 3 ? sun : ice, i * .21 - .32, .34 + h / 2, .11, .135, h, .03);
        });
      }
    });
  }
  function lamp(x, y, z) {
    drum(ink, x, y + .045, z, .185, .09);
    curve(ink, [[x,y,z], [x-.07,y+.85,z], [x+.14,y+1.09,z], [x+.42,y+.99,z]], .04);
    drum(sun, x + .43, y + .9, z, .25, .28, .48, 0, .28);
    oval(cream, x + .48, y + .77, z, .26, .15, .26);
  }
  function books(x, y, z) {
    [teal, sun, ink, white, jade].forEach(function (c, i) {
      var h = .34 + .08 * (i % 3);
      box(c, x + i * .14, y + h / 2, z, .123, h, .32);
    });
  }

  /* People face forward in their local frame. The raised hand points across the table. */
  function person(x, z, s, turn, shirt, style, wave) {
    var skin = [0xcb8056, 0xf8bc86, 0x975030, 0xffcf98][style];
    var hair = [0x3a2830, cedar, 0x281d26, ink][style];
    local(x, 0, z, s, turn, function () {
      shade(0, 0, 0, 1.28, 1.061);
      [-1,1].forEach(function (i) {
        box(ink, i * .146, .34, 0, .218, .62, .252, .07);
        box(milk, i * .146, .082, .045, .24, .156, .38, .07);
        var y = wave && i === -1 ? 1.33 : .71;
        rod(shirt, i * .239, 1.02, 0, i * .384, y, .128, .11);
        oval(skin, i * .397, y, .193, .196, .21, .19);
      });
      box(shirt, 0, .83, 0, .598, .629, .424, .192);
      drum(skin, 0, 1.15, 0, .134, .19);
      oval(skin, 0, 1.429, .024, .721, .743, .679, 0, true);
      oval(hair, 0, 1.59, -.064, .79, .56, .735, 0, true);
      if (style === 2) {
        oval(hair, -.185, 1.858, -.154, .45, .423, .45);
        oval(hair, .18, 1.665, .131, .536, .38, .41, -.36);
      } else if (style === 3) {
        drum(aqua, 0, 1.78, -.025, .39, .23, .74);
        oval(teal, 0, 1.692, .263, .79, .083, .51);
      } else {
        oval(hair, -.127, 1.65, .171, .612, .299, .362, .297);
        if (style === 1) oval(hair, 0, 1.322, -.194, .86, .785, .411);
      }
      [-1,1].forEach(function (i) {
        oval(ink, i * .134, 1.411, .342, .067, .089, .047);
      });
      if (shirt === teal) box(white, .136, .925, .221, .141, .172, .028);
    });
  }

  function vehicle(van) {
    var colour = van ? white : sun;
    shade(0, 0, 0, 3.7, 1.92);
    box(ink, 0, .31, 0, 2.48, .28, 1.04, .122);
    box(colour, 0, .54, 0, 2.62, .51, 1.143, .16);
    box(blue, -.14, .923, 0, 1.885, .67, 1.036, .19);
    box(colour, -.14, 1.24, 0, 1.68, .135, 1.02, .067);
    box(ink, 1.281, .576, 0, .086, .178, .903, .042);
    [-1,1].forEach(function (i) {
      box(milk, 1.273, .627, i * .369, .107, .174, .247, .05);
      box(ice, .392, .951, i * .524, .068, .389, .037, 0, 0, 0, -.428);
      box(ink, -.282, .658, i * .577, .152, .049, .032);
    });
    [-1,1].forEach(function (i) {
      box(colour, -.14, .96, i * .52, .102, .51, .045);
      [-.808,.808].forEach(function (x) {
        disc(ink, x, .274, i * .536, .274, .187, 12);
        disc(white, x, .274, i * .64, .135, .034, 8);
      });
    });
    if (!van) return;
    box(white, -.623, 1.047, 0, 1.39, .876, 1.15, .114);
    box(teal, -.622, .73, 0, 1.391, .239, 1.17);
    for (var k = -3; k <= 3; k++) box(ink, k * .33 - .21, 1.56, 0, .064, .064, .693);
    [-1,1].forEach(function (i) { box(sun, -.19, 1.605, i * .339, 2.49, .109, .106); });
  }
  function plot() {
    box(ice, 0, -.237, 0, 15.24, .426, 9.86, .211);
    box(jade, 0, -.052, 0, 15.18, .104, 9.73, .051);
    box(lime, 0, -.015, -.87, 15.07, .034, 7.89, .016);
    box(ink, 0, -.008, 3.935, 15.24, .079, 1.957, .039);
    box(blue, 0, .029, 3.965, 15.22, .021, 1.75);
    for (var j = -7; j <= 7; j++) {
      box(cream, j, .044, 4.326, .49, .012, .061);
      box(white, j, .055, 2.982, .97, .112, .262, .033);
    }
    for (j = 0; j < 5; j++) box(ice, 2.69, .044, 3.257 + j * .348, 1.1, .014, .183);
    local(-.56, .047, 3.821, .77, .02, function () { vehicle(false); });
    // Flush brass thresholds at the open bays.
    [-2.817,0,2.817].forEach(function (x) {
      box(cedar, x, .159, .813, 2.725, .041, .066);
    });
    box(white, 0, .056, -.48, 8.94, .166, 6.72, .081);
    box(ice, 0, .128, 1.824, 8.86, .027, 2.03);
    for (j = -3; j < 4; j++) box(glass, j * 1.17, .141, 1.824, .024, .007, 2.03);
    batch.interior = true;
    box(sand, 0, .126, -1.37, 8.74, .028, 4.43);
    batch.interior = false;
    for (j = 0; j < 6; j++) box(oak, 0, .14, -3.23 + j * .741, 8.7, .004, .022);
    box(leaf, 5.994, .021, -.905, 2.68, .044, 3.37, .021);
    [[-6.62,-3.54,1.18],[-5.21,-3.76,.89],[-7.03,-1.93,.69],[7.036,-4.1,.6]].forEach(function (p) {
      local(p[0], 0, p[1], p[2], 0, function () {
        shade(0, 0, 0, 1.99, 1.53);
        drum(cedar, 0, .435, 0, .14, .87);
        [pine, grass, jade].forEach(function (c, i) {
          drum(c, 0, 1.31 + i * .579, 0, .79 - i * .112, 1.467, .038, 0, 0, 9);
        });
      });
    });
    [-1,1].forEach(function (i) {
      for (var n = 0; n < 4; n++) {
        oval([jade, pine, lime, grass][n], i * (7.12 - .16 * (n % 2)), .217, 2.45 - n * .635, .802, .733 + n * .113, .944);
      }
      for (n = 0; n < 3; n++) {
        oval(n === 1 ? milk : sun, i * (6.82 + .139 * n), .541, 2.65 - .31 * n, .2, .19, .2);
      }
    });
    // A curved street light at the crossing.
    drum(ink, 4.368, .385, 2.663, .162, .51, .75);
    curve(blue, [[4.368,.47,2.663],[4.368,2.27,2.663],[4.271,2.636,2.839],[4.06,2.69,3.18]], .052);
    box(ink, 4.05, 2.68, 3.24, .41, .169, .624, .075);
    box(cream, 4.05, 2.591, 3.24, .326, .06, .527);
  }

  function building() {
    // The back is finished too. It comes into view on the results turn.
    box(teal, 0, 3.185, -3.721, 8.824, 6.09, .394, .13);
    // Window frames continue around the outside of the cut wall.
    [ground, up].forEach(function (y) {
      box(blue, -4.433, y + 1.54, -1.51, .101, 2.19, 3.39, .049);
      for (var i = 0; i < 3; i++) {
        pane(-4.486, y + 1.54, -2.572 + i * 1.065, .059, 1.924, .926, sea);
      }
      box(white, -4.508, y + .511, -1.517, .205, .169, 3.47, .072);
      box(white, 0, y + 2.411, -3.993, 7.922, .101, .149);
      box(blue, 0, y + 2.022, -3.982, 7.817, .081, .101);
    });
    box(ice, -4.232, 3.18, -1.53, .36, 6.08, 4.524, .145);
    [ground, up].forEach(function (y, level) {
      batch.interior = true;
      box(level ? white : glass, .047, y + 1.453, back, 8.353, 2.862, .073);
      batch.interior = false;
      box(blue, 0, y + .181, back + .062, 8.371, .295, .127);
      box(sea, -4.03, y + 1.54, -1.51, .115, 2.19, 3.39, .053);
      for (var i = 0; i < 3; i++) {
        pane(-4.017, y + 1.54, -2.572 + i * 1.065, .137, 1.928, .936, i % 2 ? aqua : glass);
        pane((i - 1) * 2.714, y + 1.5, -3.938, 2.357, 1.613, .063, blue);
        box(ice, (i - 1) * 2.714, y + .62, -3.998, 2.426, .153, .217);
        box(teal, (i - 1) * 2.714, y + 1.494, -3.974, .101, 1.614, .082);
      }
      box(milk, -3.959, y + .49, -1.51, .37, .146, 3.45, .065);
      box(teal, -4.222, y + 1.431, .642, .398, 2.927, .299, .091);
      box(aqua, -4.213, y + 1.451, .797, .171, 2.75, .037);
      box(blue, 4.224, y + 1.45, -3.42, .319, 2.95, .34, .103);
    });
    // The ends of the joists and a row of pendants below the deck.
    [-2.835, 0, 2.835].forEach(function (x) {
      box(blue, x, 2.728, -1.729, .171, .171, 3.091, .047);
      drum(ink, x, 2.557, -1.814, .031, .349, 1, 0, 0, 6);
      drum(teal, x, 2.367, -1.814, .296, .255, .401);
      oval(cream, x, 2.236, -1.814, .35, .157, .35);
    });
    for (var n = 0; n < 6; n++) {
      shade(-3.386 + 1.32 * n, up, -2.947, 2.86, 1.04);
      shade(-3.386 + 1.32 * n, ground, -2.849, 2.84, 1.619);
    }
    shade(-2.929, up, -.998, 2.799, 1.766);
    shade(-4.213, ground, .496, 1.632, 1.563);
    shade(3.963, ground, -.269, 1.67, 1.841);
    box(blue, 0, 2.897, -1.927, 8.985, .379, 3.953, .144);
    box(milk, 0, 3.051, -1.916, 9.014, .175, 3.99, .084);
    box(oak, 0, up - .024, -1.828, 8.52, .048, 3.637);
    box(aqua, 0, 2.98, .067, 8.816, .107, .061);
    for (var t = 0; t < 7; t++) {
      triangle([aqua, ice, sun][t % 3], -4.121 + .213 * t, 2.851, .069, .204, .18, t % 2 ? PI : 0);
    }
    box(cream, 0, 2.697, -.18, 8.172, .054, .166);
    box(teal, -.016, 6.19, -3.568, 9.04, .423, .932, .143);
    box(aqua, -4.224, 6.203, -1.536, .635, .407, 4.89, .153);
    box(milk, 0, 6.396, -3.548, 9.089, .125, 1.029, .061);
    for (var u = 0; u < 5; u++) {
      triangle([glass,aqua,sun,ice,leaf][u], 2.718 + u * .333, 6.203, -3.082, .32, .29, u % 2 ? PI : 0);
    }
    box(milk, -4.216, 6.395, -1.347, .712, .126, 4.62, .061);
    // Ribbed return and windows under the mezzanine.
    for (var j = 0; j < 4; j++) {
      box(blue, (j - 1.5) * 1.957, 1.717, -3.41, 1.862, 1.74, .175, .087);
      pane((j - 1.5) * 1.957, 1.72, -3.302, 1.61, 1.51, .049, j % 2 ? aqua : ice);
      box(ice, (j - 1.5) * 1.957 - .329, 1.724, -3.262, .055, 1.451, .016);
      box(white, (j - 1.5) * 1.957, 2.178, -3.26, 1.622, .073, .067);
    }
    box(milk, .032, .777, -3.269, 8.04, .153, .473, .066);
    for (j = 0; j < 6; j++) box(cedar, 3.702 + j * .121, 1.52, -.133, .075, 2.744, .129);
    local(0, ground, 0, 1, 0, function () {
      plant(-3.599, 0, -2.424, 1.51);
      plant(3.589, 0, -2.75, 1.36);
      books(-1.693, .723, -3.15);
    });
    local(0, up, 0, 1, 0, function () {
      box(teal, 0, .023, -1.509, 4.314, .042, 2.657, .02);
      box(pool, 0, .043, -1.51, 4.11, .018, 2.447);
      plant(-3.516, 0, -2.59, 1.23);
      plant(3.764, 0, -2.823, 1.17);
      box(blue, -2.981, .413, -.918, 1.513, .826, .82, .102);
      box(sand, -2.981, .846, -.918, 1.574, .131, .882, .062);
      books(-3.554, .219, -.451);
      box(ice, -2.492, .419, -.497, .387, .536, .064);
      box(ink, -2.493, .521, -.447, .167, .051, .042);
    });
  }

  /* The five environment choices. */
  function station(a) {
    if (a === 1) {
      local(-.768, 0, 1.099, .842, 0, function () { tree(0,0,1); });
      person(.254, 1.62, 1.105, -.19, sun, 3);
      rod(cedar, .744, .12, 1.993, 1.107, 1.928, 1.995, .054);
      box(blue, .753, .225, 1.989, .437, .416, .116, .056, 0, 0, -.202);
      box(sun, 1.105, 1.891, 1.993, .432, .123, .134, .055, 0, 0, -.2);
      drum(teal, -.612, .31, 2.181, .281, .612, 1.32);
      drum(ink, -.612, .611, 2.181, .302, .042);
    } else if (a === 0) {
      box(leaf, 0, .017, -.887, 2.548, .033, 2.417, .016);
      desk(0, -.302, 2.36, .882);
      person(.078, -.959, 1.158, .23, sun, 0);
      monitor(-.62, .966, -.242, .819);
      lamp(.767, .962, -.382);
      box(milk, .188, .984, -.063, .55, .051, .318, 0, 0, -.19);
    } else if (a === 2) {
      [-1,1].forEach(function (i) { box(blue, i * 1.31, 1.304, .348, .161, 2.61, .207, .06); });
      for (var n = 0; n < 3; n++) box(n === 2 ? sun : pool, 0, 2.573 - .158 * n, .355, 2.822, .151, .333, .061);
      person(-.371, .457, 1.02, .396, sun, 3);
      desk(0, 1.122, 2.271, .881);
      box(ice, -.432, .975, 1.166, .95, .022, .65, 0, 0, -.1);
      plant(.615, .959, 1.194, .671);
    } else {
      desk(0, .458, 1.836, .836, milk);
      plant(-.585, .962, .458, .636);
      person(.227, -.097, .998, .24, aqua, 0);
    }
  }
  function workplace(a) {
    if (a === 1) {
      local(0, 0, .117, 1.025, -.16, function () { vehicle(true); });
      drum(sun, .997, .331, .954, .254, .657, .18);
      drum(white, .997, .342, .954, .172, .119, .75);
      return;
    }
    desk(0, -.421, 2.173, .94, a === 2 ? oak : milk);
    if (a === 0) {
      monitor(-.524, .969, -.501, .866);
      monitor(.524, .969, -.501, .866);
      chair(.044, .437, sea, 2.64);
      box(ink, -.26, .991, -.134, .758, .048, .19);
    } else if (a === 2) {
      box(jade, 0, .019, .061, 2.357, .038, 1.785, .017);
      monitor(.134, .97, -.6, 1.105, true);
      lamp(-.935, .968, -.504);
      chair(-.534, .366, sun, 2.234);
      // The cat curls its tail round the desk leg.
      oval(oak, .706, .377, .316, .492, .681, .512);
      oval(sand, .705, .749, .353, .617, .519, .537, 0, true);
      [-1,1].forEach(function (i) {
        drum(oak, .701 + i * .184, .994, .311, .148, .261, 0, 0, 0, 5);
        oval(ink, .701 + i * .11, .789, .599, .057, .079, .049);
      });
      curve(oak, [[.662,.134,.355],[1.087,.132,.426],[1.146,.37,.399]], .067);
    } else {
      monitor(.31, .973, -.53, .919);
      books(-.956, .972, -.355);
      chair(-.28, .416, teal, 2.466);
    }
  }
  function trip(a) {
    shade(0, .01, 0, 3.119, 2.577);
    if (a === 0) {
      for (var j = 0; j < 3; j++) box(milk, .11, .044, 1.15 + j * .361, .823, .089, .297, .039);
      box(milk, 0, .716, 0, 2.011, 1.44, 1.748, .123);
      box(cedar, .579, 1.96, -.39, .339, .823, .378, .059);
      box(ice, 0, 1.413, 0, 1.548, 1.548, 1.599, .075, 0, 0, PI / 4);
      [-1,1].forEach(function (i) {
        box(teal, i * .548, 1.941, 0, 1.764, .234, 2.038, .101, 0, 0, -i * PI / 4);
        pane(i * .666, .868, .895, .381, .562, .079, sea);
      });
      box(oak, 0, .497, .909, .596, .992, .105, .05);
      disc(blue, 0, 1.724, .812, .225, .063);
      disc(sun, .161, .49, .981, .054, .045, 8);
    } else if (a === 1) {
      box(blue, .157, .06, .103, 1.208, .124, 3.626, .059);
      for (var k = 0; k < 4; k++) box(milk, .157, .131, .188 + k * .458, .123, .015, .29);
      drum(white, -.626, 1.044, -.766, .314, 2.071, .799);
      drum(blue, -.626, 2.151, -.766, .445, .513, 1.385);
      drum(aqua, -.626, 2.214, -.766, .515, .285, 1.15);
      drum(milk, -.626, 2.491, -.766, .658, .156);
      rod(ink, -.626, 2.5, -.766, -.626, 3.121, -.766, .045);
      local(.07, 1.579, .742, 1.067, -.383, function () {
        oval(milk, 0, 0, 0, .477, .531, 2.593, 0, true);
        box(aqua, 0, -.022, .131, 2.356, .122, .581, .056);
        box(sun, 0, .285, -.95, .111, .652, .469, .052, -.391);
        box(teal, 0, .093, -.923, 1.061, .088, .359, .041);
        oval(blue, 0, .121, .879, .362, .254, .391);
      });
    } else {
      box(sand, 0, .039, .722, .953, .079, 2.372);
      drum(cedar, 0, 1.152, 0, .083, 2.304);
      [-1,1].forEach(function (i) {
        box(i < 0 ? aqua : sun, i * .249, 1.465 + i * .271, 0, 1.438, .423, .146, .063);
        triangle(i < 0 ? aqua : sun, i * .977, 1.465 + i * .271, .064, .663, .582, -i * HALF);
      });
      plant(-.65, 0, .231, .845);
    }
  }
  function pace(a) {
    var fast = a === 1;
    disc(fast ? sun : blue, 0, 0, 0, .869, .178, 28);
    disc(fast ? ink : milk, 0, 0, .1, .712, .087, 28);
    for (var j = 0; j < 12; j++) {
      var t = j * PI / 6;
      box(fast ? white : teal, .612 * Math.sin(t), .612 * Math.cos(t), .154, .062, .121, .037, 0, 0, 0, -t);
    }
    rod(fast ? sun : ink, 0, 0, .183, fast ? .461 : -.273, fast ? .285 : .228, .183, .066);
    rod(fast ? white : teal, 0, 0, .184, .083, .511, .184, .046);
    disc(fast ? aqua : oak, 0, 0, .204, .103, .063, 9);
    if (fast) {
      for (j = -1; j <= 1; j++) box(teal, -.991, j * .226, .07, j ? .461 : .753, .111, .111, .05);
      box(ink, 0, .929, 0, .38, .157, .151, .067);
    } else if (a === 0) {
      rod(cedar, 0, -.687, 0, .159, -1.131, .073, .049);
      disc(sun, .183, -1.142, .077, .193, .109);
    }
  }
  function employer(a) {
    var floors = a === 1 ? 7 : a === 0 ? 1 : 3, h = floors * .827 + 1.01;
    shade(0, .015, 0, 3.711, 2.818);
    box(a === 0 ? sand : sea, 0, h / 2, 0, 2.325, h, 1.924, .158);
    box(white, 0, h, 0, 2.486, .217, 2.083, .093);
    for (var j = 0; j < floors; j++) {
      for (var i = -1; i <= 1; i++) {
        pane(.686 * i, h - .525 - j * .823, .97, .491, .506, .046, (j + i) % 3 ? aqua : ice);
      }
      pane(1.162, h - .525 - j * .823, 0, .038, .51, 1.474, glass);
    }
    box(ink, 0, .527, 1, .733, 1.054, .104);
    if (a === 0) {
      awning(0, 1.442, 1.272, 2.396, jade);
      plant(.852, 0, 1.279, .858);
      box(teal, 0, h + .318, 0, 2.259, .461, 1.771, .129);
      box(cedar, -.696, h + .541, -.196, .339, .83, .392, .061);
      box(milk, -.696, h + .93, -.196, .404, .12, .463, .054);
    } else {
      for (var k = 0; k < floors; k++) pane(0, h - .525 - k * .823, -.968, 1.86, .508, .046, glass);
      box(teal, .393, h + .242, -.21, 1.111, .416, .941, .101);
      if (a === 1) drum(white, .468, h + .748, -.19, .054, .948);
    }
  }


  /* Work style. The upstairs project table and the ground-floor entrance
     have separate casts so a solo worker can still meet the public. */
  function team(a) {
    if (a === 0) {
      desk(0, .196, 1.757, .811);
      person(.131, -.467, 1.009, .221, sun, 0);
      monitor(-.496, .972, .227, .619);
      lamp(.557, .966, .146);
    } else if (a === 1) {
      desk(0, .216, 2.256, .947, milk);
      person(-1.011, -.432, .897, .756, jade, 1);
      person(-.152, -.611, .976, .161, sun, 0);
      person(.839, -.408, .856, -.624, teal, 2, true);
      box(aqua, -.27, .986, .264, .87, .04, .486, 0, 0, .24);
      drum(sun, .682, 1.104, .23, .112, .273);
    } else if (a === 2) {
      [-1,1].forEach(function (i) {
        desk(i * .674, .25, 1.127, .761);
        person(i * .664, -.345, i < 0 ? 1 : .885, -.59 * i, i < 0 ? sun : teal, i < 0 ? 0 : 1);
      });
      box(blue, 0, 1.217, .267, .092, .513, .7);
      monitor(-.919, .977, .217, .529);
      books(.288, .963, .183);
    } else {
      desk(0, .142, 2.338, .944, milk);
      chair(-.621, -.531, aqua, .34);
      chair(.621, -.531, lime, -.34);
      plant(.087, .962, .142, .693);
    }
  }
  function planner(a) {
    box(blue, 0, 0, 0, 2.562, 1.519, .161, .079);
    box(a === 1 ? oak : ice, 0, -.046, .079, 2.409, 1.253, .067);
    for (var j = 0; j < 3; j++) {
      for (var i = 0; i < 5; i++) {
        var t = j * 5 + i, mix = a === 1;
        if (mix && (t === 3 || t === 6 || t === 14)) continue;
        box(mix ? [sun, white, aqua, leaf][t % 4] : a === 0 ? teal : (i === 2 ? white : jade),
          (i - 2) * .455, .332 - j * .381, .138, .377, mix ? .313 : .218, .053, 0, 0, 0, mix ? .241 * Math.cos(t * 3) : 0);
      }
    }
    [-1,1].forEach(function (i) { box(teal, i * .791, .729, .013, .143, .312, .199, .062); });
  }
  function visitors(a) {
    if (a === 0 || a === 2) {
      person(-.603, -.172, .897, .731, teal, 3);
      if (a === 0) person(.478, -.009, 1.013, -.762, teal, 2, true);
      box(blue, -.184, .833, .202, .467, .341, .057, 0, .21, 0, -.23);
    }
    if (a === 1 || a === 2) {
      person(.574, .173, .884, -.744, jade, 1);
      box(oak, .909, .497, .441, .403, .434, .258, .052);
      if (a === 1) {
        person(-.849, -.194, 1.038, .58, sun, 0);
        person(-.139, .346, .663, .364, aqua, 3);
      }
    }
    if (a === "np") {
      box(oak, 0, .479, 0, 1.878, .138, .57, .067);
      [-1,1].forEach(function (i) { box(blue, .703 * i, .243, 0, .151, .486, .463); });
      plant(-.941, 0, -.355, 1.164);
    }
  }
  function schedule(a) {
    box(teal, 0, 0, 0, 2.321, 1.68, .228, .111);
    box(a === 1 ? ink : aqua, 0, 0, .116, 2.094, 1.454, .041);
    box(milk, 0, -.81, .081, 2.397, .169, .409, .079);
    if (a === 0) {
      disc(sun, 0, .031, .173, .462, .06, 22);
      for (var i = 0; i < 8; i++) {
        var t = i * PI / 4;
        box(cream, .608 * Math.sin(t), .612 * Math.cos(t), .189, .069, .164, .052, 0, 0, 0, -t);
      }
    } else if (a === 1) {
      box(aqua, -.525, 0, .157, 1.036, 1.444, .027);
      disc(sun, -.518, -.187, .196, .367, .047);
      disc(cream, .47, .159, .174, .411, .055, 20);
      disc(ink, .611, .289, .211, .354, .044, 20);
      box(white, 0, 0, .191, .086, 1.463, .093);
      disc(milk, .78, -.358, .188, .074, .042, 6);
    } else {
      oval(white, -.299, .157, .153, 1.09, .489, .131);
      oval(ice, .282, -.198, .163, .868, .358, .14);
    }
  }
  function guidance(a) {
    if (a === 0) {
      person(0, 0, 1.107, -.401, jade, 2, true);
      box(white, .204, .897, .304, .394, .491, .07, 0, 0, 0, -.243);
    } else {
      box(cedar, 0, .807, 0, .134, 1.612, .115);
      box(blue, 0, .074, 0, .895, .148, .548, .061);
      box(a === 1 ? sea : glass, 0, 1.306, 0, 1.29, 1.465, .166, .078);
      if (a === 1) {
        disc(sun, 0, 1.538, .108, .347, .087);
        box(sun, 0, 1.231, .112, .298, .231, .075);
        box(milk, 0, .997, .112, .288, .15, .074);
        [-1,1].forEach(function (i) { box(cream, i * .469, 1.621, .119, .14, .071, .056); });
      } else books(-.326, 1.163, .159);
    }
  }
  function service(a) {
    shade(0, 0, 0, 3.064, 1.695);
    if (a === 1) {
      desk(0, .019, 2.228, .927, blue);
      [-1,1].forEach(function (i) { monitor(i * .547, .969, -.144, .864); });
      for (var j = 0; j < 7; j++) box(j % 2 ? sun : aqua, -.756 + .244 * j, .985, .313, .117, .07, .109);
      return;
    }
    box(a === 0 ? teal : glass, 0, .527, 0, 2.042, 1.054, .889, .128);
    box(milk, 0, 1.042, 0, 2.198, .146, 1.057, .071);
    if (a === 0) {
      triangle(sun, 0, .542, .479, .707, .707);
      drum(ink, .5, 1.19, .155, .234, .123);
      oval(sun, .5, 1.265, .155, .415, .365, .415);
      drum(ink, .5, 1.474, .155, .06, .078);
      plant(-.733, 1.128, 0, .653);
    } else books(-.382, 1.118, .025);
  }
  function focus(a) {
    if (a === 0) {
      person(-.462, 0, 1.092, .651, sea, 1, true);
      person(.46, .211, .752, -.476, leaf, 0);
      oval(milk, .531, 2.011, .193, .978, .534, .203);
      for (var i = -1; i <= 1; i++) disc(teal, .531 + .177 * i, 2.015, .291, .059, .041, 7);
    } else if (a === 1) {
      shade(0, 0, 0, 2.773, 1.812);
      box(ink, 0, .431, 0, 1.672, .862, 1.076, .127);
      for (var j = 0; j < 3; j++) {
        box(aqua, -.225, .19 + j * .244, .552, .919, .092, .044);
        disc(sun, .488, .19 + j * .244, .555, .074, .053, 7);
      }
      rod(sun, -.467, .876, 0, -.14, 1.99, .114, .174);
      rod(sun, -.14, 1.99, .114, .626, 1.562, .095, .139);
      disc(blue, -.14, 1.99, .114, .251, .419);
      disc(ice, -.14, 1.99, .346, .112, .053);
      [-1,1].forEach(function (i) { box(ink, .608 + i * .159, 1.361, .093, .107, .37, .169, .046, 0, 0, .23 * i); });
    } else {
      desk(0, -.178, 1.675, .785);
      monitor(.222, .97, -.23, .821, true);
      chair(-.534, .421, lime, -2.396);
    }
  }

  /* Career path. */
  function start(a) {
    if (a === 0) {
      box(cedar, 0, .318, 0, 1.231, .636, .694, .084);
      box(ink, 0, .449, .364, 1.201, .102, .043);
      box(white, 0, .424, .399, .218, .233, .061);
      oval(sun, 0, .792, 0, 1.098, 1.074, 1.031, 0, true);
      drum(sun, 0, .811, .066, .662, .136, 1, 0, 0, 16);
      box(cream, 0, 1.126, 0, .134, .446, .622, .065);
    } else {
      [teal, sun, sea].forEach(function (c, i) {
        box(c, 0, .123 + i * .216, 0, 1.164, .218, .764, .061, 0, .119 * i);
        box(milk, .021, .123 + i * .216, .326, 1.003, .118, .111, 0, 0, .119 * i);
      });
      if (a === 1) {
        drum(ink, 0, .809, 0, .407, .39);
        box(ink, 0, 1.036, 0, 1.141, .126, 1.141, .059, 0, .707);
        rod(sun, .577, 1.076, .151, .577, .719, .151, .044);
        drum(sun, .577, .681, .151, .103, .163, .53);
      } else plant(.086, .674, 0, .632);
    }
  }
  function awning(x, y, z, w, c) {
    for (var j = -3; j <= 3; j++) {
      box(j % 2 ? c : milk, x + j * w / 7, y, z, w / 7, .164, .971, .056, .341);
      box(j % 2 ? c : milk, x + j * w / 7, y - .253, z + .416, w / 7, .258, .183, .082);
    }
  }
  function boss(a) {
    if (a === 0) {
      box(teal, 0, .415, 0, 1.336, .829, .707, .079);
      box(oak, 0, .855, 0, 1.429, .139, .791, .067);
      [-1,1].forEach(function (i) { box(cedar, i * .59, 1.361, -.143, .092, 1.406, .106); });
      awning(0, 2.045, -.011, 1.548, sun);
      plant(-.24, .935, .039, .621);
    } else {
      box(blue, 0, .312, 0, 1.235, .623, .589, .086);
      box(a === 1 ? teal : glass, 0, 1.28, -.116, 1.362, 1.767, .248, .101);
      if (a === 1) {
        [-1,1].forEach(function (i) {
          rod(sun, i * .421, 2.099, .02, 0, 1.41, .043, .072);
        });
        box(milk, 0, .988, .101, .972, .913, .094, .045);
        disc(sea, 0, 1.113, .163, .191, .049);
        oval(sea, 0, .799, .16, .629, .271, .083);
      } else {
        for (var j = 0; j < 3; j++) box(white, 0, .832 + j * .448, .03, 1.204, .36, .107, .052);
      }
    }
  }
  function route(a) {
    for (var j = 0; j < 7; j++) {
      var z = 1.52 - .434 * j;
      if (a === 0) {
        var h = .228 * (j + 1);
        box(j === 6 ? sun : white, 0, h / 2, z, 1.412, h, .441, .06);
        box(teal, 0, h - .101, z + .218, 1.276, .092, .019);
        if (j % 3 === 0) rod(blue, .627, h, z, .627, h + .719, z, .046);
      } else {
        drum(j === 6 ? sun : milk, a === 1 ? .675 * Math.sin(j * .997) : 0, .071, z, .334, .14, 1, 0, 0, 9);
      }
    }
    if (a === 0) rod(blue, .627, .941, 1.52, .627, 2.32, -1.084, .064);
    if (a === 1) {
      drum(cedar, -.261, .678, -1.108, .052, 1.268);
      triangle(sun, .017, 1.118, -1.108, .63, .712, -HALF);
    }
  }
  function staying(a) {
    if (a === 0) {
      tree(0, 0, 1.114);
      for (var i = -1; i <= 1; i++) rod(cedar, 0, .541, 0, i * .565, .061, i ? .206 : .564, .092);
    } else if (a === 1) {
      shade(0, 0, 0, 2.425, 1.168);
      box(ink, 0, 1.36, 0, .683, .548, .136, .064);
      box(sun, 0, .682, 0, 1.452, 1.13, .773, .179);
      [-1,1].forEach(function (i) {
        box(cedar, i * .418, .687, 0, .144, 1.152, .799, .067);
        disc(ink, i * .452, .151, .161, .151, .296, 9);
      });
      box(milk, .155, .893, .423, .347, .244, .064, 0, 0, 0, -.34);
    } else {
      plant(0, .008, 0, 1.195);
      drum(teal, 0, .16, 0, .478, .319);
    }
  }
  function landmark(a) {
    if (a === 0) {
      drum(blue, 0, .349, 0, .471, .698, .67);
      drum(sun, 0, .965, 0, .38, .619, 1, 0, 0, 16);
      drum(teal, 0, 1.401, 0, .574, .373, .136);
      drum(milk, 0, 1.63, 0, .054, .196);
      [-1,1].forEach(function (i) {
        box(sun, i * .756, 1.028, 0, .392, .075, .096, 0, 0, 0, i * .316);
        box(cream, i * .67, .844, 0, .247, .057, .093);
      });
    } else if (a === 1) {
      box(blue, 0, .126, 0, 1.09, .252, .705, .085);
      oval(cream, 0, .508, 0, .78, .78, .689, 0, true);
      oval(jade, .236, .992, 0, .615, .278, .184, .544);
      oval(lime, -.205, .986, 0, .534, .265, .182, -.51);
    } else {
      drum(teal, 0, .172, 0, .443, .342);
      oval(ice, 0, .422, 0, .713, .683, .713);
    }
  }

  // Floor anchors, model builders and the camera angle for each question.
  var rooms = [
    [0,ground,0,station,-.22], [-2.708,ground,-.443,workplace,-.336], [-5.836,0,.946,trip,.106],
    [-2.59,5.046,-3.296,pace,-.159], [5.931,0,-3.33,employer,-.583],
    [-.437,up+.055,-1.153,team,-.308], [-.083,5.264,-3.361,planner,-.118],
    [-2.966,ground,1.945,visitors,.069], [2.783,5.139,-3.361,schedule,-.186],
    [1.527,up+.053,-.984,guidance,-.355], [2.816,ground,1.866,service,-.28],
    [2.405,ground,-.705,focus,-.087], [-2.981,up+.919,-.909,start,-.539],
    [3.153,up,-.829,boss,-.217], [6.04,.052,-.692,route,-.467],
    [5.378,0,2.009,staying,-.425], [-3.146,6.459,-3.544,landmark,-.307]
  ];

  function gradient() {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    var ctx = canvas.getContext("2d"), g = ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0, "#fff");
    g.addColorStop(.49, "rgba(255,255,255,.53)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,64,64);
    return new T.CanvasTexture(canvas);
  }
  function effects() {
    var soft = gradient();
    S.contacts = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
      color: ink, transparent: true, opacity: .689, depthWrite: false, map: soft
    }), 96);
    S.contacts.frustumCulled = false;
    S.world.add(S.contacts);
    S.spot = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false,
      depthTest: false, blending: T.AdditiveBlending, color: cream, opacity: 0 }));
    S.spot.visible = false;
    S.spot.renderOrder = 2;
    S.world.add(S.spot);
    S.halo = new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, color: 0xffdf76, opacity: 0 });
    [[-2.921,1.981,-3.132],[.97,1.956,-3.141],[4.04,2.516,3.261]].forEach(function (p) {
      var sprite = new T.Sprite(S.halo);
      sprite.position.set(p[0],p[1],p[2]);
      sprite.scale.setScalar(1.84);
      S.world.add(sprite);
    });
    S.spark = new T.InstancedMesh(shapes.tri, new T.MeshBasicMaterial({ depthTest: false,
      transparent: true, depthWrite: false }), 10);
    S.spark.frustumCulled = false;
    S.spark.visible = false;
    S.spark.renderOrder = 4;
    S.world.add(S.spark);

  }
  function lighting(k) {
    S.lights = k;
    S.halo.opacity = k * .65;
    var warm = new T.Color(0xffed86);
    S.world.children.forEach(function (m) {
      var ud = m.userData;
      if (!ud.windows || !ud.windows.length) return;
      var c = m.geometry.attributes.color;
      ud.windows.forEach(function (j, i) {
        var p = ud.day[i];
        c.setXYZ(j / 3, p[0]*(1-k)+warm.r*k*1.55, p[1]*(1-k)+warm.g*k*1.2, p[2]*(1-k)+warm.b*k);
      });
      c.needsUpdate = true;
    });
  }
  function burst(q, t) {
    var m = S.slots[q].mesh, spark = S.spark;
    spark.visible = !!m && t > 0 && t < 1;
    if (!spark.visible) return;
    var centre = m.geometry.boundingBox.getCenter(new T.Vector3()).add(m.position);
    var group = S.data.questions[q].group, temp = new T.Object3D();
    for (var j = 0; j < 10; j++) {
      var a = j * PI / 5, radius = (.479 + 1.34 * Kit.ease.out(t)) * (j % 2 ? .783 : 1);
      temp.position.copy(centre);
      temp.position.x += radius * Math.cos(a);
      temp.position.y += radius * Math.sin(a) + .647 * t;
      temp.position.z += .413;
      temp.rotation.set(0, -S.world.rotation.y, a + t * 2);
      temp.scale.setScalar(.389 * Math.sin(PI * t));
      temp.updateMatrix();
      spark.setMatrixAt(j, temp.matrix);
      spark.setColorAt(j, new T.Color(j % 2 ? ZONE_CSS[group] : [aqua, jade, sun][group]));
    }
    spark.instanceMatrix.needsUpdate = spark.instanceColor.needsUpdate = true;
  }

  // Stage.tween counts active animations. Release each handle exactly once.
  function stop(key) {
    if (!S.jobs[key]) return;
    S.jobs[key].handle.cancel();
    delete S.jobs[key];
  }
  function run(key, ms, update) {
    stop(key);
    if (!ms || !Kit.motionOK()) { update(1); S.stage.render(); return; }
    update(0);
    var job = S.jobs[key] = { update: update };
    job.handle = S.stage.tween({ ms: ms, ease: "linear", update: update,
      done: function () { delete S.jobs[key]; } });
  }
  function finish(key) {
    var job = S.jobs[key];
    if (job) { stop(key); job.update(1); }
  }
  function remove(m) {
    if (!m) return;
    S.world.remove(m);
    m.geometry.dispose();
  }
  function unit(t) { return Math.max(0, Math.min(1, t)); }
  function transform(m, k) {
    m.visible = k > .001;
    m.scale.setScalar(Math.max(.001, k));
    m.position.y = m.userData.y - (1 - k) * .171;
  }
  function install(q, a) {
    var room = rooms[q], tentative = a === "ns";
    var m = bake(function () {
      room[3](tentative ? "np" : a);
      if (tentative) {
        var top = -Infinity, front = -Infinity;
        for (var i = 1; i < batch.pos.length; i += 3) {
          top = Math.max(top, batch.pos[i]);
          front = Math.max(front, batch.pos[i + 1]);
        }
        batch.ghost = false;
        disc(teal, 0, top - .224, front + .028, .243, .09);
        disc(cream, 0, top - .224, front + .091, .137, .053);
      }
    }, tentative);
    m.position.set(room[0],room[1],room[2]);
    m.userData.y = room[1];
    m.name = "q" + (q + 1);
    return m;
  }
  function change(q, a, animate) {
    var slot = S.slots[q];
    if (slot.answer === a && !animate) { finish(q); return; }
    finish(q);
    var old = slot.mesh;
    if (slot.answer !== a) {
      slot.mesh = a == null ? null : (S.prepared && S.prepared.q === q && S.prepared.a === a ? S.prepared.mesh : install(q,a));
      if (slot.mesh) S.world.add(slot.mesh);
      slot.answer = a;
    } else old = null;
    var m = slot.mesh;

    if (!animate || !Kit.motionOK()) { remove(old); return; }
    var duration = old ? 440 : 354;
    function update(t) {
      var elapsed = duration * t, k = unit((elapsed - (duration === 440 ? 123 : 0)) / (duration === 440 ? 317 : 354));
      if (old) {
        transform(old, 1 - Math.pow(unit(elapsed / 173), 2));
        if (elapsed >= 173) { remove(old); old = null; }
      }
      if (m) transform(m, Kit.ease.back(k) + .115 * Math.pow(Math.sin(PI * k),2));
      burst(q, k);
    }
    run(q, duration, update);
  }

  // Poles attach to a sill, the edge of a counter or the side of the road.
  var pins = [
    [-1.271,.99,.311], [-3.773,1.19,.393], [-6.951,1.212,1.34],
    [-3.509,5.043,-3.088], [4.802,0,-2.335], [-1.735,3.995,-.289],
    [-1.359,5.295,-3.118], [-4.103,.593,2.346], [1.648,5.125,-3.079],
    [.871,4.273,-.385], [1.805,.876,2.314], [1.637,1.275,-.22],
    [-3.721,4.278,-.504], [3.769,4.368,-.411], [6.824,.638,.031],
    [6.337,1.013,2.24], [-3.915,6.48,-3.468]
  ];
  function mark(indices) {
    S.flags = (indices || []).slice();
    S.points = [];
    S.sealed.clear();
    board(S.boardHost,S.answers);
    if (S.mode !== "3d") return;
    finish("plant");
    (S.pennants || []).forEach(remove);
    S.pennants = null;
    if (S.flags.length) S.pennants = S.flags.map(function (q) {
      var anchor = pins[q], x = anchor[0], y = anchor[1], z = anchor[2];
      if (q === 0 && S.slots[q].answer === 1) { x = .829; z = 2.31; }
      if (q === 4 && S.slots[q].mesh) y = S.slots[q].mesh.geometry.boundingBox.max.y - .635;
      S.points.push(new T.Vector3(x+.308,y+.851,z+.047));
      // Keep the pole's foot still as the pennant springs up.
      var flag = bake(function () {
        box(ink, 0, .518, 0, .076, 1.117, .076);
        triangle(ink, .304, .851, 0, .868, 1.017, -HALF);
        triangle(0xffff61, .308, .851, .047, .716, .867, -HALF);
      });
      flag.position.set(x,y,z);
      flag.material = S.flagPaint;
      flag.name = "flags";
      S.world.add(flag);
      return flag;
    });
    S.stage.render();
  }
  function set(answers, opts) {
    opts = opts || {};
    S.answers = answers.slice();
    if (S.mode === "3d") {
      finish("opening"); finish("focus");
      var dirty = false;
      S.slots.forEach(function (slot, q) {
        var a = S.answers[q] == null ? null : S.answers[q];
        if (a !== slot.answer) dirty = true;
        change(q, a, opts.animate !== false && opts.changed === q);
      });
      if (S.prepared && S.slots[S.prepared.q].mesh !== S.prepared.mesh) remove(S.prepared.mesh);
      S.prepared = null;
      if (dirty) {
        if (S.pennants) mark([]);
        if (S.lights) { stop("turn"); lighting(0); }
      }
      if (opts.animate && opts.changed != null && Kit.motionOK()) {
        highlight(opts.changed);
        run("focus",780,function (t) {
          S.spot.material.opacity = .8 * (1 - t*t);
          S.spot.scale.setScalar(2.6 + t);
          S.spot.visible = t < 1;
        });
      }
      S.stage.render();
    }
    board(S.boardHost, S.answers, { changed: opts.animate !== false ? opts.changed : null });
  }

  /* Fit the projected corners, including the tower and pennants. A shallow
     perspective keeps the rows parallel without replacing Kit's camera. */
  function frameCamera() {
    var camera = S.stage.camera, world = S.world, co = Math.cos(S.pitch), si = Math.sin(S.pitch);
    world.rotation.y = S.yaw + S.drag.rotation.y;
    var cs = Math.cos(world.rotation.y), sn = Math.sin(world.rotation.y), distance = 59;
    var left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    function include(x,y,z) {
      var depth = z * cs - x * sn;
      var div = distance - depth * co - y * si;
      var u = (x * cs + z * sn) / div, v = (y * co - depth * si) / div;
      left = Math.min(left, u); right = Math.max(right, u);
      bottom = Math.min(bottom, v); top = Math.max(top, v);
    }
    var count = 0, mtx = new T.Matrix4();
    world.children.forEach(function (m) {
      if (!m.userData.shadows) return;
      if (m.visible) {
        m.updateMatrix();
        m.userData.shadows.forEach(function (mat) {
          S.contacts.setMatrixAt(count++, mtx.multiplyMatrices(m.matrix, mat));
        });
      }
      var b = m.geometry.boundingBox, p = m.position;
      var scale = m.userData.y == null || S.jobs.opening ? 1 : m.scale.x;
      for (var i = 0; i < 8; i++) {
        include(p.x + scale * (i & 1 ? b.min.x : b.max.x),
          p.y + scale * (i & 2 ? b.min.y : b.max.y),
          p.z + scale * (i & 4 ? b.min.z : b.max.z));
      }
    });
    S.contacts.count = count;
    S.contacts.instanceMatrix.needsUpdate = true;
    camera.position.set(0, si * distance, co * distance);
    camera.lookAt(0,0,0);
    var fit = 2 * (.95 + .006 * S.close) * S.reveal / Math.max(top - bottom, (right-left) / camera.aspect);
    camera.zoom = fit * Math.tan(camera.fov * PI / 360);
    camera.updateProjectionMatrix();
    var e = camera.projectionMatrix.elements;
    e[8] = (left + right) * .5 * e[0];
    e[9] = (bottom + top) * .5 * e[5];
    // Zoom about the feature, so the card and its landing point stay together.
    if (S.push) {
      var at = S.target, depth = at.z * cs - at.x * sn;
      var divisor = distance - depth * co - at.y * si;
      e[8] += S.push * (at.x * cs + at.z * sn) / divisor * e[0];
      e[9] += S.push * (at.y * co - depth * si) / divisor * e[5];
      e[0] *= 1 + S.push;
      e[5] *= 1 + S.push;
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    world.updateMatrixWorld();
    if (WorkScene.onFrame) WorkScene.onFrame();
  }
  function shortest(x) { return Math.atan2(Math.sin(x), Math.cos(x)); }
  function aim(angle, pitch, ms) {
    var from = S.yaw, delta = shortest(angle - from), startPitch = S.pitch;
    run("turn", ms, function (t) {
      var k = t * t * (3 - 2 * t);
      S.yaw = from + k * delta;
      S.pitch = startPitch + (pitch - startPitch) * k;
    });
  }
  function face(q, ms) {
    if (!rooms[q]) return;
    S.cursor = q;
    if (S.mode !== "3d") return;
    var pitch = [1,3,6,8,11].indexOf(q) >= 0 ? .244 : q === 14 ? .47 : .292;
    aim(rooms[q][4], S.view === "wide" ? .425 : pitch, ms == null ? 408 : ms);
  }
  function view(name, animate) {
    S.view = name;
    if (name === "wide") finish("focus");
    if (S.mode !== "3d") return;
    finish("lights"); finish("push"); finish("arrival");
    var from = S.close, end = name === "close" ? 1 : 0, ms = animate === false ? 0 : 411;
    run("view", ms, function (t) { S.close = from + (end - from) * Kit.ease.out(t); });
    if (end) {
      if (S.pennants) mark([]);
      if (S.lights) lighting(0);
      face(S.cursor, ms);
    }
    else aim(-.38, .42, ms);
  }
  function celebrate() {
    if (S.mode !== "3d") return;
    finish("opening");
    view("wide", true);
    aim(-.32,.22,700);
    run("arrival",760,function (t) { S.reveal = .78 + .22 * Kit.ease.out(t); });
    if (S.pennants) {
      var duration = 520 + (S.pennants.length-1)*210;
      run("plant",duration,function (t) {
        S.pennants.forEach(function (flag,i) {
          var k = unit((t*duration - 210 - i*210)/310);
          flag.scale.setScalar(Math.max(.001,Kit.ease.back(k)));
        });
      });
    }
    run("lights",540,function (t) { lighting(Kit.ease.out(t)); });
  }

  function build(stage) {
    T = stage.THREE;
    shapes.box = new T.BoxGeometry();
    shapes.soft = bevel();
    shapes.ball = new T.SphereGeometry(.5, 7, 5);
    shapes.head = new T.SphereGeometry(.5, 10, 7);
    shapes.tri = new T.CylinderGeometry(.577, .577, 1, 3).rotateX(-HALF);
    S.flagPaint = new T.MeshBasicMaterial({ vertexColors: true });
    S.paint = new T.MeshLambertMaterial({ vertexColors: true });
    var key = new T.DirectionalLight(0xfff1da, 2.43), rim = new T.DirectionalLight(aqua, 1.146);
    key.position.set(-5,9,7);
    rim.position.set(4,5,-7);
    S.world = new T.Group();
    S.world.rotation.y = -.38;
    stage.scene.add(new T.HemisphereLight(0xe2faff, 0x86aabc, 1.71), key, rim, S.world);
    var lot = bake(plot), shell = bake(building);
    lot.name = "plot"; shell.name = "studio";
    S.world.add(lot,shell);
    S.shell = shell;
    var plan = bake(function () {
      var x = -4.346, z = -3.614;
      for (var i = 0; i < 32; i++) {
        var dx = i < 10 ? .87 : i >= 16 && i < 26 ? -.87 : 0;
        var dz = i >= 10 && i < 16 ? .743 : i >= 26 ? -.743 : 0;
        box(i % 4 ? aqua : sun, x + dx / 2, .195, z + dz / 2,
          Math.abs(dx) || .139, .056, Math.abs(dz) || .139);
        x += dx; z += dz;
      }
    });
    plan.name = "floor plan";
    S.world.add(plan);
    S.plan = plan;
    effects();
    S.slots = rooms.map(function () { return { mesh: null, answer: null }; });
    stage.onResize = stage.onFrame = frameCamera;
    Kit.dragRotate(stage, S.drag, { returnToRest:true, limit:1.24 });
    stage.canvas.addEventListener("webglcontextlost", function () {
      S.mode = "2d";
      board(S.boardHost,S.answers);
      if (WorkScene.onFrame) WorkScene.onFrame();
    });
    Kit.onPref(function () {
      if (!Kit.motionOK()) {
        Object.keys(S.jobs).forEach(finish);
        stage.render();
      }
    });
    view(S.view, false);
    var pending = S.flags, sealed = Array.from(S.sealed);
    set(S.answers, { animate: false });
    mark(pending);
    seal(sealed);
    applyCue(true);
  }

  function applyCue(first) {
    var plan = S.cue === "plan";
    S.boardHost.dataset.cue = S.cue;
    if (S.mode !== "3d") return;
    finish("opening");
    var shell = S.shell;
    S.plan.visible = plan;
    if (plan) {
      shell.visible = false;
      S.slots.forEach(function (slot) { if (slot.mesh) transform(slot.mesh,0); });
      aim(-.38,.75,490);
    } else {
      var animate = S.cue === "walls" || first && S.cue === "cover";
      run("opening",animate ? 760 : 0,function (t) {
        shell.visible = true;
        shell.scale.y = Math.max(.001,Kit.ease.out(unit(t*1.65)));
        S.slots.forEach(function (slot) {
          if (slot.mesh) transform(slot.mesh,Kit.ease.back(unit((t-.38)/.62)));
        });
      });
      aim(S.cue === "how" ? .18 : -.38,S.cue === "play" ? .42 : S.cue === "cover" ? .288 : .36,first ? 0 : 560);
    }
  }
  function cue(name) {
    if (name === S.cue) return;
    S.cue = name;
    applyCue(false);
  }
  // Measure the incoming mesh before the card leaves. Reuse it when the card lands.
  function prepare(q,a) {
    if (S.mode !== "3d") return;
    if (S.prepared) remove(S.prepared.mesh);
    S.prepared = {q:q,a:a,mesh:install(q,a)};
    var m = S.prepared.mesh;
    S.target = m.geometry.boundingBox.getCenter(new T.Vector3()).add(m.position);
    run("push",865,function (t) {
      var k = unit(t < .38 ? t/.38 : (1-t)/.62);
      S.push = .09 * k*k*(3-2*k);
    });
  }
  function highlight(q) {
    if (S.mode !== "3d") return;
    finish("focus");
    var m = q != null && S.slots[q].mesh;
    S.spot.visible = !!m;
    if (m) {
      m.geometry.boundingBox.getCenter(S.spot.position).add(m.position);
      S.spot.scale.setScalar(3.5);
      S.spot.material.opacity = .86;
    }
    S.stage.render();
  }
  function anchor(key,i) {
    var q = key === "must" ? S.flags[i] : key;
    var cell = S.boardHost && S.boardHost.querySelectorAll(".cell")[q];
    var rect = (S.mode === "3d" ? S.stage.canvas : cell || S.boardHost).getBoundingClientRect();
    var centre = {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    if (S.mode !== "3d" || !rooms[q]) return centre;
    var v;
    if (key === "must" && S.points[i]) v = S.points[i].clone();
    else {
      var m = S.prepared && S.prepared.q === q ? S.prepared.mesh : S.slots[q].mesh;
      var r = rooms[q];
      v = m ? m.geometry.boundingBox.getCenter(new T.Vector3()) : new T.Vector3(0,.8,0);
      v.add(new T.Vector3(r[0],r[1],r[2]));
    }
    v.applyMatrix4(S.world.matrixWorld).project(S.stage.camera);
    return {x:centre.x+v.x*rect.width/2,y:centre.y-v.y*rect.height/2};
  }
  function seal(indices) {
    S.sealed = new Set(indices);
    board(S.boardHost,S.answers);
    if (S.stage) S.stage.render();
  }
  function unseal(q) {
    S.sealed.delete(q);
    board(S.boardHost,S.answers);
    if (S.stage) S.stage.render();
  }

  window.WorkScene = {
    zoneColours: ZONE_CSS,
    init: function (stageEl, data) {
      if (S.ready) return S.ready;
      S.data = data;
      S.boardHost = stageEl.querySelector(".fallback2d");
      if (!S.answers.length) S.answers = data.questions.map(function () { return null; });
      S.mode = "2d";
      board(S.boardHost, S.answers);
      S.ready = Kit.stage3d(stageEl, { fov: 14, shadows: false }).then(function (stage) {
        if (stage) {
          S.stage = stage;
          S.mode = "3d";
          build(stage);
        }
        return S.mode;
      });
      return S.ready;
    },
    mode: function () { return S.mode; },
    set: set,
    face: face,
    view: view,
    celebrate: celebrate,
    mark: mark,
    prepare: prepare,
    highlight: highlight,
    cue: cue,
    anchor: anchor,
    seal: seal,
    unseal: unseal,
    board: board,
    resize: function () { if (S.stage) S.stage.render(); }
  };
})();
