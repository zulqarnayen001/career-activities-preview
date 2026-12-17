/* Interests and Skills. The island uses the same wheel order as the SVG chart. */

(function () {
  "use strict";

  var ORDER = ["R", "I", "A", "S", "E", "C"];
  var BRIGHT = { "#28708B": "#3F8CAA", "#00763D": "#16A05B" };   // the two dark palette colours read better a little lighter on the dark stage

  var S = { mode: "none", scores: {}, max: 6, look: {}, names: {}, stage: null, host: null, svgHost: null,
            wedges: {}, ring: null, tweens: {}, labelKeys: [], labelEls: {}, radarOpts: {} };
  ORDER.forEach(function (k) {
    S.scores[k] = 0;
    S.look[k] = {fill:"#56788A",icon:""};
    S.names[k] = k;
  });

  function hexToInt(h) { return parseInt(String(h).replace("#", ""), 16); }
  function onDark(k) { var c = S.look[k].fill; return BRIGHT[c] || c; }

  /* ---------- 2D: the interest wheel ----------
     opts.labels  show the area names and scores (results, printout, reveal)
     opts.theme   "print" for dark lines on white paper
     opts.top     area keys to mark as the student's top areas */
  function radar(host, scores, opts) {
    if (!host) return;
    opts = opts || {};
    var labels = !!opts.labels, print = opts.theme === "print", top = opts.top || [], max = opts.max || S.max;
    // On a phone there's no room for six names around the wheel, so the points get the area icons instead
    // (the names and numbers are in the list right under it).
    var compact = labels && !print && (window.innerWidth < 560 || (window.innerWidth>=960 && window.innerWidth<1060));
    var W = compact ? 340 : (labels ? 480 : 360), H = compact ? 310 : (labels ? 350 : 300), cx = W / 2, cy = H / 2, R = compact ? 98 : (labels ? 108 : 124);
    var line = print ? "#8AA5AF" : "rgba(194,237,240,.34)", strong = print ? "#285F74" : "rgba(194,237,240,.7)";
    var text = print ? "#22404D" : "#FFFFFF", soft = print ? "#285F74" : "#C2EDF0";
    var svg = Kit.svg("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", height: "100%", "aria-hidden": "true", focusable: "false", preserveAspectRatio: "xMidYMid meet" });
    function pt(i, r) { var a = (-90 + i * 60) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    function poly(r) { return ORDER.map(function (k, i) { var p = pt(i, r); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
    var rings = max <= 6 ? max : 5;
    for (var n = 1; n <= rings; n++) {
      svg.appendChild(Kit.svg("polygon", { points: poly(R * n / rings), fill: n === rings ? (print ? "#F4F8F9" : "rgba(255,255,255,.04)") : "none", stroke: n === rings ? strong : line, "stroke-width": n === rings ? 2 : 1 }));
    }
    ORDER.forEach(function (k, i) { var p = pt(i, R); svg.appendChild(Kit.svg("line", { x1: cx, y1: cy, x2: p[0], y2: p[1], stroke: line, "stroke-width": 1 })); });
    // The student's shape
    var pts = ORDER.map(function (k, i) { return pt(i, R * (0.05 + 0.95 * (scores[k] || 0) / max)); });
    svg.appendChild(Kit.svg("polygon", { points: pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "),
      fill: print ? "rgba(0,160,175,.28)" : "rgba(227,226,79,.34)", stroke: print ? "#22404D" : "#E3E24F", "stroke-width": 3, "stroke-linejoin": "round" }));
    // Use the outer axes for the connection so self-selected areas remain distinct at zero.
    var pair = opts.pair || [];
    if (pair.length===2) {
      var ends = pair.map(function (k) { return pt(ORDER.indexOf(k),compact ? R+30 : R); });
      ["#15303b","#fff"].forEach(function (stroke,i) {
        svg.appendChild(Kit.svg("line",{x1:ends[0][0],y1:ends[0][1],x2:ends[1][0],y2:ends[1][1],
          stroke:stroke,"stroke-width":i ? 4 : 9,"stroke-linecap":"round",class:"pair-line"}));
      });
      if (!compact) ends.forEach(function (xy) {
        svg.appendChild(Kit.svg("circle",{cx:xy[0],cy:xy[1],r:14,fill:"#15303b",stroke:"#fff","stroke-width":3}));
        svg.appendChild(Kit.svg("circle",{cx:xy[0],cy:xy[1],r:6,fill:"#e3e24f"}));
      });
    }
    ORDER.forEach(function (k, i) {
      var p = pts[i], isTop = top.indexOf(k) >= 0, any = (scores[k] || 0) > 0;
      var linked = pair.indexOf(k)>=0;
      if (isTop) svg.appendChild(Kit.svg("circle", { cx: p[0], cy: p[1], r: 13, fill: "none", stroke: print ? "#22404D" : "#E3E24F", "stroke-width": 2 }));
      svg.appendChild(Kit.svg("circle", { cx: p[0], cy: p[1], r: 8, fill: any ? (print ? S.look[k].fill : onDark(k)) : (print ? "#fff" : "#56788A"), stroke: print ? "#22404D" : "#fff", "stroke-width": 2 }));
      if (!labels) return;
      if (compact) {
        var b = pt(i, R + 30);
        if (linked) svg.appendChild(Kit.svg("circle",{cx:b[0],cy:b[1],r:24,fill:"none",stroke:"#fff","stroke-width":3}));
        svg.appendChild(Kit.svg("circle", { cx: b[0], cy: b[1], r: 19, fill: onDark(k), stroke: isTop ? "#E3E24F" : "#fff", "stroke-width": isTop ? 4 : 2 }));
        svg.appendChild(Kit.svg("circle", { cx: b[0], cy: b[1], r: 14, fill: "#fff" }));
        svg.appendChild(Kit.svg("image", { href: S.look[k].icon, x: b[0] - 11, y: b[1] - 11, width: 22, height: 22 }));
        return;
      }
      var o = pt(i, R + 20), anchor = (i === 0 || i === 3) ? "middle" : (i < 3 ? "start" : "end");
      var y = i === 0 ? o[1] - 20 : (i === 3 ? o[1] + 12 : o[1] - 3);
      svg.appendChild(Kit.svg("text", { x: o[0], y: y, "text-anchor": anchor, fill:linked ? "#e3e24f" : text, "font-family": "Montserrat, Segoe UI, Arial, sans-serif", "font-weight": isTop ? 800 : 700, "font-size": 16 }, S.names[k] + (isTop ? " ★" : "")));
      svg.appendChild(Kit.svg("text", { x: o[0], y: y + 18, "text-anchor": anchor, fill: soft, "font-family": "Nunito, Segoe UI, Arial, sans-serif", "font-size": 14 }, Kit.t("reveal.score", { n: scores[k] || 0, max: max })));
    });
    host.textContent = "";
    host.appendChild(svg);
  }
  function drawStage2d() {
    radar(S.svgHost, S.scores, S.radarOpts);
    if (!S.svgHost || S.labelKeys.length) return;
    var wheel = S.svgHost.firstChild;
    ORDER.forEach(function (k,i) {
      var angle=i*Math.PI/3;
      wheel.appendChild(Kit.svg("circle", {
        cx:180+124*Math.sin(angle), cy:150-124*Math.cos(angle),
        r:S.highlight===k ? 16 : 10, fill:S.scores[k] ? onDark(k) : "#22404d",
        stroke:S.highlight===k ? "#e3e24f" : "#c2edf0", "stroke-width":S.highlight===k ? 6 : 2,
        "data-axis":k
      }));
    });
  }

  /* The town is built in six local coordinate systems. The water is at the
     origin and the front of each building faces its outer bank (+Z). */
  var T, PI = Math.PI, SIXTH = PI / 3, EDGE = 7, CORNER = EDGE / Math.sqrt(3);
  var MAST_X = 1.83, MAST_Z = 4.86, HEIGHT = 4.9, REST = 0.085;
  var INK = 0x22404d, BLUE = 0x285f74, SEA = 0x28708b, TEAL = 0x008b9c,
      AQUA = 0x00c0ca, ICE = 0xc2edf0, JADE = 0x46b17b, LIME = 0x8fc440,
      LEAF = 0xbbd153, FIR = 0x00763d, SUN = 0xe3e24f, CREAM = 0xf3f2b3,
      WHITE = 0xfffae9, WOOD = 0xd89354, OAK = 0x99532f, SAND = 0xf1cf96;
  var sides = [-1, 1], UP, shadowMap, haloMap;
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function vec(x, y, z) { return new T.Vector3(x, y, z); }

  /* Build indexed faces directly into one batch per district. Each construction
     step occupies a contiguous range, so a tap only moves the new vertices. */
  function Batch() {
    this.pos = []; this.normal = []; this.rgb = []; this.indices = []; this.uv = [];
    this.lights = []; this.shadow = []; this.steps = [];
    this.frame = new T.Matrix4();
  }
  var b;
  function local(x, y, z, yaw, draw, pitch, roll) {
    var parent = b.frame;
    var rotation = new T.Euler(pitch || 0, yaw, roll || 0, "YXZ");
    b.frame = parent.clone().multiply(new T.Matrix4().makeRotationFromEuler(rotation).setPosition(x, y, z));
    draw();
    b.frame = parent;
  }
  function vertex(p, n, col, shade) {
    p.applyMatrix4(b.frame);
    b.pos.push(p.x, p.y, p.z);
    b.normal.push(n.x, n.y, n.z);
    b.rgb.push(col.r * shade, col.g * shade, col.b * shade);
  }
  function face(points, colour, lower, upper) {
    var start = b.pos.length / 3, col = new T.Color(colour);
    var n = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize().transformDirection(b.frame);
    points.forEach(function (p, i) {
      vertex(p, n, col, (i < 2 ? lower : upper) || 1);
      if (i > 1) b.indices.push(start, start + i - 1, start + i);
    });
  }
  function tile(points, y, col, shade) {
    face(points.map(function (p) { return vec(p[0], y, p[1]); }), col, shade);
  }
  // Rings run clockwise as seen from below. Bevels share a highlight at the lip.
  function solid(rings, colour, shade, cap) {
    var end = rings.length - 1;
    rings.forEach(function (r, j) {
      if (!j) return;
      var prev = rings[j - 1];
      r.forEach(function (v, i) {
        var k = (i + 1) % r.length;
        face([prev[i].clone(), prev[k].clone(), r[k].clone(), v.clone()], colour, j === 1 ? shade : 0.94, j === end && end > 1 ? 1.13 : 1);
      });
    });
    face(rings[end], cap || colour);
    face(rings[0].reverse(), colour, 0.55, 0.55);
  }
  function rect(x, y, z, w, d, cut) {
    var a = w / 2, c = d / 2;
    var outline = cut ? [[-a+cut,c],[a-cut,c],[a,c-cut],[a,-c+cut],[a-cut,-c],[-a+cut,-c],[-a,-c+cut],[-a,c-cut]]
                      : [[-a,c],[a,c],[a,-c],[-a,-c]];
    return outline.map(function (p) { return vec(x+p[0], y, z+p[1]); });
  }
  function box(x, y, z, w, h, d, col, bevel, shade) {
    var low = y - h/2, high = y + h/2;
    var r = Math.min(bevel || 0, w*0.22, h*0.46, d*0.22);
    var rings = [rect(x, low, z, w, d, r)];
    if (r) rings.push(rect(x, high-r, z, w, d, r));
    rings.push(rect(x, high, z, w-r*1.45, d-r*1.45, r*0.55));
    solid(rings, col, shade || 0.62);
  }
  function disc(x, y, z, r, h, col, count, top, cap) {
    function ring(radius, level) {
      var points = [];
      for (var i = 0; i < count; i++) {
        var a = (i+0.5)*2*PI/count;
        points.push(vec(x + radius*Math.sin(a), level, z + radius*Math.cos(a)));
      }
      return points;
    }
    count = count || 8;
    solid([ring(r, y-h/2), ring(top == null ? r : top, y+h/2)], col, 0.58, cap);
  }
  function beam(a, c, radius, col, n, top) {
    var axis = vec(c[0]-a[0], c[1]-a[1], c[2]-a[2]), len = axis.length();
    var q = new T.Quaternion().setFromUnitVectors(UP, axis.normalize()), parent = b.frame;
    b.frame = parent.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(a[0],a[1],a[2]));
    disc(0,len/2,0,radius,len,col,n || 5,top);
    b.frame = parent;
  }
  function curved(geo, x, y, z, w, h, d, colour) {
    var p = geo.attributes.position, normal = geo.attributes.normal, start = b.pos.length/3;
    var col = new T.Color(colour);
    for (var i=0; i<p.count; i++) {
      var v = vec(p.getX(i)*w+x, p.getY(i)*h+y, p.getZ(i)*d+z);
      var n = vec(normal.getX(i)/w, normal.getY(i)/h, normal.getZ(i)/d).normalize().transformDirection(b.frame);
      vertex(v, n, col, 0.84+0.32*p.getY(i));
    }
    for (var j=0; j<(geo.index ? geo.index.count : p.count); j++) b.indices.push(start + (geo.index ? geo.index.getX(j) : j));
    geo.dispose();
  }
  function oval(x,y,z,w,h,d,col) { curved(new T.SphereGeometry(1,7,5),x,y,z,w,h,d,col); }
  function pane(x,y,z,w,h,d) {
    var start = b.pos.length;
    box(x,y,z,w,h,d,SEA);
    b.lights.push([start,b.pos.length]);
  }
  function shadow(x,z,w,d,y) {
    var p = rect(x, y || 0.019, z,w,d);
    p.forEach(function (v) { v.applyMatrix4(b.frame); b.shadow.push(v.x,v.y,v.z); });
  }
  function gradient(halo) {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    var ctx = canvas.getContext("2d"), g = ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"#fff");
    g.addColorStop(halo ? 0.22 : 0.4, halo ? "rgba(255,255,255,.42)" : "rgba(255,255,255,.75)");
    g.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,64,64);
    return new T.CanvasTexture(canvas);
  }
  function geometry(batch) {
    var g = new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(batch.pos,3));
    if (batch.normal.length) g.setAttribute("normal",new T.Float32BufferAttribute(batch.normal,3));
    if (batch.rgb.length) g.setAttribute("color",new T.Float32BufferAttribute(batch.rgb,3));
    if (batch.uv.length) g.setAttribute("uv",new T.Float32BufferAttribute(batch.uv,2));
    g.setIndex(batch.indices);
    g.computeBoundingSphere();
    return g;
  }
  function quad(batch) {
    var i = batch.uv.length/2;
    batch.uv.push(0,0,1,0,1,1,0,1);
    batch.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function step(n, draw) {
    var part = { level: S.max === 10 ? n : [0,1,1,2,2,3,3,4,5,6,6][n],
      start:b.pos.length, pivot:Infinity, amount:n ? 0 : 1 };
    draw();
    part.end = b.pos.length;
    part.count = b.indices.length;
    part.shadows = b.shadow.length/2;
    for (var j=part.start+1; j<part.end; j+=3) part.pivot = Math.min(part.pivot,b.pos[j]);
    b.steps.push(part);
  }

  /* Shoreline. Two opposite seams are cut back to form the river. The
     promenade runs across the two bridges and links all six lots. */
  function bank(side, river) {
    var points = [];
    [[1.58,0.51],[2.25,0.57],[3.36,0.41],[4.75,0.63],[6.1,0.44],[7.02,0.49],[8.08,0.71]].forEach(function (p) {
      var inset = river ? p[1] : 0, z = p[0]*Math.sqrt(3)/2 + inset/2;
      if (z > EDGE-0.01) z = EDGE;
      points.push([side*(z/Math.sqrt(3)-inset/Math.cos(PI/6)),z]);
    });
    return points;
  }
  function bridge() {
    shadow(0,0.03,2.75,1.45,-0.096);
    function arch(x) { return 0.24-0.235*x*x; }
    for (var i=-5; i<=5; i++) {
      var x = i*0.178;
      local(x,arch(x),0,0,function () { box(0,0,0,0.172,0.105,0.77,i%2 ? WOOD : 0xeab16e); },0,-0.47*x);
    }
    sides.forEach(function (s) {
      for (var j=-2; j<=2; j++) {
        var a = j*0.45, y = arch(a)+0.37;
        disc(a,y-0.19,s*0.37,0.042,0.49,OAK,5);
        if (j<2) beam([a,y,s*0.37],[a+0.45,arch(a+0.45)+0.37,s*0.37],0.04,WHITE,5);
      }
    });
  }
  function island(i) {
    var left = bank(-1,i===1 || i===4), right = bank(1,i===2 || i===5);
    var base = [[0,0],[-CORNER,EDGE],[CORNER,EDGE]];
    function layer(levels,col,cap) {
      solid(levels.map(function (pair) {
        return base.map(function (p) { return vec(p[0]*pair[1],pair[0],p[1]*pair[1]); });
      }), col,0.72,cap);
    }
    layer([[-0.96,0.948],[-0.84,0.978],[-0.74,0.98]],ICE);
    layer([[-0.74,0.966],[-0.48,0.985],[-0.26,1]],BLUE);
    layer([[-0.26,1],[-0.105,1]],TEAL,0x00abbd);
    tile([[0,0],[-0.69,1.17],[0.69,1.17]],-0.103,AQUA,0.76);
    disc(0.48,-0.073,1.31,0.152,0.077,JADE,7);
    disc(0.37,-0.043,1.16,0.096,0.047,LIME,7);
    if (i%2) disc(0.48,0.007,1.31,0.059,0.087,WHITE,5,0.084);
    // Faceted rock strata along the outside of the wedge.
    for (var j=0; j<10; j++) {
      var x = CORNER*(j/5-0.9), r = Math.sin(79*j+31*i);
      local(x,-0.485+0.045*r,6.88+0.04*r,r*0.07,function () {
        box(0,0,0,0.84,0.41+0.08*r,0.32, [0x55879a,0x70a6ac,0x40788b,0x86adac][(i+j)%4],0.085);
      });
    }
    left.forEach(function (p,j) {
      if (!j) return;
      var strip = [left[j-1],p,right[j],right[j-1]];
      tile(strip,0, i%2 ? 0x8dca5a : 0xa1d456, 0.91);
      [left,right].forEach(function (edge) {
        var s = edge === left ? -1 : 1, a = edge[j-1], c = edge[j];
        var off = function (v,w) { return [v[0]+s*w*0.866,v[1]-w/2]; };
        if (Math.abs(c[0]) < c[1]*0.57) {
          var sand = [a,c,off(c,0.12),off(a,0.12)], foam = [off(a,0.12),off(c,0.12),off(c,0.22),off(a,0.22)];
          tile(s<0 ? sand.reverse() : sand,-0.034,SAND);
          tile(s<0 ? foam.reverse() : foam,-0.09,0x76e4e1);
          var line = [vec(a[0],-0.105,a[1]),vec(c[0],-0.105,c[1]),vec(c[0],0,c[1]),vec(a[0],0,a[1])];
          face(s<0 ? line.reverse() : line,JADE);
        } else {
          var seam = [a,c,off(c,-0.09),off(a,-0.09)];
          tile(s<0 ? seam : seam.reverse(),0.004,0xcada82);
        }
      });
    });
    var l = left[6][0], r = right[6][0];
    box((l+r)/2,-0.095,6.95,r-l,0.19,0.13,JADE,0.03);
    tile([left[0],right[0],[right[0][0]*0.89,right[0][1]*0.89],[left[0][0]*0.89,left[0][1]*0.89]],-0.06,SAND);
    for (var k=0; k<3; k++) {
      box(-0.32+k*0.22,-0.096,1.03+0.15*Math.sin(k+i),0.12+0.07*k,0.01,0.038,ICE);
    }
    if (i===1 || i===4) {
      local(0,0,0,-PI/6,function () {
        for (var n=0; n<12; n++) {
          var z = 3.6+0.34*n;
          box(Math.sin(n*5)*0.21,-0.096,z,0.05,0.01,n%2 ? 0.29 : 0.16,n%3 ? ICE : TEAL);
        }
        local(0,0,2.86,0,bridge);
        // The water spills over the cut in the rock.
        for (var f=-3; f<=3; f++) {
          var xx=f*0.164;
          box(xx,-0.446,8.08-Math.abs(xx)*0.57,0.176,0.69,0.18,f%2 ? AQUA : 0x74dee4);
          oval(xx,-0.786,8.12-Math.abs(xx)*0.57,0.16,0.12,0.14,ICE);
        }
      });
    }
    if (i===0) {
      local(0,-0.08,0,0.45,function () {
        solid([rect(0,0.023,0,0.91,0.38,0.14),rect(0,0.208,0,1.22,0.54,0.24)],OAK,0.64,WHITE);
        box(0,0.216,0,0.72,0.035,0.33,WOOD);
        shadow(0,0,2.18,1.2,0.003);
        beam([0,0,0],[0,1.37,0],0.025,INK);
        [[-0.55,WHITE],[0.44,SUN]].forEach(function (s) {
          var tri = [vec(0,0.31,0),vec(s[0],0.31,0.03),vec(0,s[0]<0 ? 1.28 : 1.02,0)];
          face(tri.map(function (p) {return p.clone();}),s[1]);
          face(tri.reverse(),s[1]);
        });
        box(0.13,1.33,0,0.26,0.13,0.042,SUN);
      });
    }
  }

  function tree(x,z,s,pine) {
    S.trees[pine ? 0 : 1].push({ group:b.group, x:x, z:z, size:s });
    shadow(x+0.1,z,1.7*s,1.42*s);
  }
  function plantTrees() {
    S.trees.forEach(function (trees,i) {
      b = new Batch();
      disc(0,0.32,0,0.092,0.64,OAK,6,0.063);
      if (i===0) {
        disc(0,0.79,0,0.51,0.86,FIR,8,0.08);
        disc(0,1.12,0,0.416,0.8,0x009445,8,0.052);
        disc(0,1.47,0,0.31,0.78,JADE,8,0.014);
      } else {
        oval(0,0.99,0,0.54,0.68,0.52,LIME);
        oval(-0.26,1.13,0.12,0.39,0.49,0.38,LEAF);
        oval(0.29,0.94,0.1,0.35,0.42,0.36,0x6dbc37);
      }
      trees.mesh = new T.InstancedMesh(geometry(b),new T.MeshLambertMaterial({vertexColors:true}),trees.length);
      trees.mesh.frustumCulled = false;
      S.ring.add(trees.mesh);
    });
  }
  function positionTrees() {
    var m = new T.Matrix4();
    S.trees.forEach(function (trees) {
      trees.forEach(function (tr,i) {
        tr.group.updateMatrix();
        m.makeScale(tr.size,tr.size,tr.size).setPosition(tr.x,0,tr.z).premultiply(tr.group.matrix);
        trees.mesh.setMatrixAt(i,m);
      });
      trees.mesh.instanceMatrix.needsUpdate = true;
    });
  }
  function lamp(x,z) {
    disc(x,0.13,z,0.098,0.26,INK,6,0.068);
    disc(x,0.51,z,0.038,0.68,BLUE,6);
    pane(x,0.92,z,0.17,0.23,0.17);
    disc(x,1.065,z,0.18,0.12,INK,6,0.042);
    b.bulbs.push([x,0.94,z]);
    shadow(x,z,0.48,0.38);
  }
  function lot(i,colour) {
    island(i);
    var left = i===1 || i===4, right = i===2 || i===5;
    // The ring path meets the bridge ramps on either side of the river.
    tile([[-(left?0.84:1.28),2.21],[-(left?1.06:1.59),2.75],
      [right?1.06:1.59,2.75],[right?0.84:1.28,2.21]],0.008,SAND);
    box(-0.22,0.007,3.05,0.62,0.01,0.8,SAND);
    box(0,0.009,6.16,5.26,0.015,0.83,SAND);
    box(1.25,0.009,5.21,0.41,0.015,1.73,SAND);
    box(-0.31,0.039,4.51,3.17,0.085,2.42,BLUE,0.039);
    box(-0.31,0.107,4.51,3.12,0.08,2.36,WHITE,0.035);
    box(-0.31,0.145,4.51,2.9,0.02,2.14,colour);
    box(-0.31,0.156,4.51,2.72,0.02,1.96,0xe4e4c6);
    for (var j=0; j<3; j++) {
      var x = -0.31+(j-1)*0.42, z = j===1?4.13:4.83;
      tile([[x,z-0.46],[x-0.39,z+0.23],[x+0.39,z+0.23]],0.17,colour);
    }
    disc(MAST_X,0.056,MAST_Z,0.48,0.112,BLUE,8,0.44,WHITE);
    disc(MAST_X,0.128,MAST_Z,0.368,0.052,colour,8);
    shadow(MAST_X,MAST_Z,1.51,1.48);
    shadow(-0.2,4.63,5.33,4.54);
    shadow(-0.48,4.35,4.89,4.35);
    shadow(0.34,4.74,4.25,3.92);
    lamp(-0.56,1.99);
    lamp(1.23,5.76);
    tree(-2.95+(left?0.24:0),6.38,i%2 ? 1.02:0.85,true);
    tree(3.06-(right?0.24:0),6.35,0.81+i%3*0.08,false);
    if (!right) tree(2.87,5.56,0.61,true);
    if (!left) tree(-2.51,5.54,0.64,false);
    tree(0.77,3.06,i%2?0.62:0.52,i%3!==1);
    sides.forEach(function (s) {
      for (var k=0; k<3; k++) {
        var tx = s*(2.41+0.17*k), tz = 6.75-0.08*k;
        disc(tx,0.12,tz,0.21,0.23,k%2?FIR:JADE,7,0.156);
        disc(tx,0.26,tz,0.082,0.09,k%2?WHITE:SUN,5);
      }
      for (var n=0; n<4; n++) {
        var px = s*(0.28+0.55*n);
        tile([[px-0.11,6.72],[px+0.075,6.9],[px+0.14,6.67]],0.009,n%2?LEAF:LIME);
      }
    });
  }

  /* Architecture. The main facade sits at Z = 5.53. Windows have a deep
     reveal so their frames stay legible from the back of the island. */
  function windowBay(x,y,z,w,h) {
    box(x,y,z,w+0.084,h+0.09,0.095,INK);
    pane(x,y,z+0.04,w,h,0.06);
    box(x,y-h/2-0.04,z+0.04,w+0.16,0.08,0.17,WHITE);
    box(x,y,z+0.086,0.046,h,0.04,ICE);
  }
  function joists(y) {
    // Leave the timber frame visible until the roof goes on.
    sides.forEach(function (s) {
      box(-0.31,y,4.5+s*0.98,2.84,0.086,0.11,WOOD);
      box(-0.31+s*1.36,y,4.5,0.11,0.086,1.89,WOOD);
    });
    for (var j=-2;j<=2;j++) box(-0.31+j*0.462,y,4.5,0.063,0.078,1.92,SAND);
  }
  function walls(col,h) {
    box(-0.31,0.16+h/2,4.5,2.82,h,2.06,col,0.09);
    box(-0.31,0.28,4.5,2.89,0.21,2.105,BLUE);
    box(-0.31,h+0.134,4.5,2.92,0.11,2.15,INK);
    joists(h+0.223);
  }
  function openings(col,h) {
    local(-0.31,0,3.47,PI,function () {
      [-0.84,0,0.84].forEach(function (x) { windowBay(x,0.2+h/2,0,0.59,h*0.52); });
    });
    sides.forEach(function (s) {
      local(-0.31+s*1.41,0,4.5,s*PI/2,function () {
        windowBay(0,0.22+h/2,0,1.29,h*0.5);
        box(0,h-0.03,0.09,1.57,0.12,0.27,col);
      });
    });
  }
  function door(x,z,col) {
    box(x,0.78,z,0.63,1.24,0.1,INK);
    pane(x,0.91,z+0.06,0.49,0.8,0.08);
    box(x,0.73,z+0.11,0.046,1.1,0.05,col);
    box(x,0.088,z+0.21,0.98,0.16,0.43,WHITE,0.045);
  }
  function gable(x,y,z,w,d,h,col) {
    var pitch = Math.atan2(2*h,w);
    sides.forEach(function (s) {
      var points = [vec(x-w/2,y,z+s*d*0.49),vec(x+w/2,y,z+s*d*0.49),vec(x,y+h,z+s*d*0.49)];
      face(s===1 ? points:points.reverse(),WHITE,0.69);
      local(x+s*w/4,y+h/2,z,0,function () {
        box(0,0,0,Math.hypot(w/2,h)+0.082,0.15,d,col,0.057);
      },0,-s*pitch);
    });
    box(x,y+h+0.044,z,0.135,0.13,d+0.04,col,0.048);
  }
  function bicycle(x,z) {
    local(x,0,z,-0.23,function () {
      sides.forEach(function (s) {
        curved(new T.TorusGeometry(0.247,0.039,5,12),s*0.425,0.4,0,1,1,1,INK);
        beam([s*0.425,0.4,0],[s*0.22,0.77,0],0.038,AQUA);
        beam([-0.04,0.37,0],[s*0.22,0.77,0],0.036,TEAL);
      });
      beam([-0.425,0.4,0],[-0.04,0.37,0],0.036,AQUA);
      beam([-0.22,0.77,0],[0.22,0.77,0],0.038,AQUA);
      box(-0.24,0.841,0,0.24,0.075,0.14,INK);
      beam([0.22,0.77,0],[0.18,0.94,0],0.032,INK);
      box(0.18,0.94,0,0.07,0.056,0.36,INK);
      box(0,0.25,-0.04,0.08,0.5,0.08,BLUE);
      box(0,0.057,-0.04,0.45,0.1,0.18,BLUE);
      shadow(0,0,1.7,0.58);
    });
  }
  function workshop(c) {
    step(1,function () {
      // A recessed bay with the shutter rolled up above the bench.
      box(-0.31,0.96,4.21,2.82,1.6,1.48,WHITE,0.08);
      box(-1.53,0.96,5.21,0.38,1.6,0.64,WHITE);
      box(0.58,0.96,5.21,1.04,1.6,0.64,c);
      box(-0.64,0.93,4.96,1.41,1.52,0.055,INK);
      box(-0.64,0.195,5.25,1.41,0.057,0.58,BLUE);
      box(-0.64,1.54,5.28,1.56,0.44,0.52,BLUE);
      joists(1.775);
    });
    step(2,function () {
      openings(c,1.55);
      windowBay(0.59,0.98,5.53,0.56,0.8);
      for (var j=0;j<4;j++) box(-0.64,1.36+j*0.105,5.556,1.51,0.078,0.08,ICE);
    });
    step(3,function () {
      box(-0.31,1.78,4.5,3.14,0.16,2.36,INK,0.06);
      gable(-0.31,1.9,4.5,3.18,2.43,0.66,c);
    });
    step(4,function () {
      box(0.64,2.4,3.93,0.36,0.96,0.37,BLUE,0.052);
      box(0.64,2.9,3.93,0.46,0.12,0.47,ICE);
      for (var i=0;i<3;i++) local(-1.16,2.338,3.86+i*0.59,0,function () {
        box(0,0,0,1.61,0.05,0.056,LEAF);
      },0,0.393);
    });
    step(5,function () {
      disc(-2.002,0.85,5.89,0.14,1.7,SUN,6,0.105);
      box(-1.64,1.74,5.89,1.39,0.15,0.15,SUN);
      beam([-2,1.09,5.89],[-1.37,1.74,5.89],0.06,WOOD);
      disc(-1.08,1.35,5.89,0.022,0.76,INK,5);
      box(-1.08,0.97,5.89,0.16,0.19,0.16,WOOD);
    });
    step(6,function () {
      box(-0.31,2.09,5.72,0.42,0.42,0.07,BLUE,0.026);
      curved(new T.TorusGeometry(0.124,0.045,4,8),-0.31,2.09,5.77,1,1,1,SUN);
    });
    step(7,function () { bicycle(1.63,6.31); });
    step(8,function () {
      sides.forEach(function (s) { box(-0.55+s*0.45,0.36,5.72,0.1,0.63,0.32,OAK); });
      box(-0.55,0.713,5.72,1.24,0.12,0.47,WOOD,0.035);
      box(-0.9,0.87,5.73,0.38,0.23,0.23,AQUA);
      box(-0.23,0.82,5.76,0.13,0.12,0.32,INK);
    });
  }

  function observatory(c) {
    step(1,function () {
      disc(-0.31,0.85,4.5,1.26,1.39,WHITE,20,1.2);
      disc(-0.31,0.285,4.5,1.31,0.23,c,20);
      disc(-0.31,1.49,4.5,1.31,0.21,c,20);
      disc(-0.31,1.613,4.5,1.15,0.045,ICE,20,1.11,BLUE);
    });
    step(2,function () {
      for (var j=0; j<10; j++) {
        local(-0.31,0,4.5,j*PI/5,function () {
          if (j===0) door(0,1.23,AQUA);
          else windowBay(0,0.925,1.213,0.412,0.59);
        });
      }
    });
    step(3,function () {
      disc(-0.31,1.68,4.5,1.36,0.2,ICE,20,1.29);
      curved(new T.SphereGeometry(1,18,7,0,2*PI,0,PI/2),-0.31,1.74,4.5,1.215,1.18,1.215,INK);
      sides.forEach(function (s) {
        local(-0.31,1.74,4.5,-0.31,function () {
          curved(new T.SphereGeometry(1,12,8,s>0?PI/2:-PI/2,PI,0,PI/2),0.155*s,0,0,1.13,1.23,1.26,c);
        });
      });
    });
    step(4,function () {
      disc(-0.31,1.79,4.5,1.322,0.08,AQUA,24);
      local(-0.31,1.74,4.5,-0.31,function () {
        sides.forEach(function (s) {
          local(s*0.15,0,0,PI/2,function () {
            curved(new T.TorusGeometry(1.242,0.042,4,16,PI),0,0,0,1,1,1,ICE);
          });
        });
      });
    });
    step(5,function () {
      function tube(a,d,r,col) {
        function at(t) { return [-0.31-0.25*t,1.91+0.62*t,4.5+0.73*t]; }
        beam(at(a),at(d),r,col,12);
      }
      tube(0.8,2.13,0.272,WHITE);
      tube(1.35,1.52,0.301,AQUA);
      tube(1.93,2.27,0.363,INK);
      tube(2.26,2.36,0.301,AQUA);
      tube(2.35,2.38,0.21,ICE);
    });
    step(6,function () {
      disc(1.12,1.01,5.93,0.04,2.02,BLUE,6);
      box(1.12,1.89,5.93,0.78,0.052,0.06,WHITE);
      sides.forEach(function (s) { disc(1.12+s*0.36,1.93,5.93,0.114,0.16,SUN,6,0.07); });
      box(1.27,2.12,5.93,0.32,0.2,0.05,WOOD);
    });
    step(7,function () {
      box(-1.63,0.394,6.07,1.41,0.74,0.91,0x7fdce0,0.05);
      gable(-1.63,0.756,6.07,1.49,1,0.42,AQUA);
      for (var k=0;k<4;k++) box(-2.31+k*0.45,0.41,6.54,0.055,0.815,0.052,WHITE);
      shadow(-1.63,6.13,2.19,1.54);
    });
    step(8,function () {
      for (var j=0;j<3;j++) {
        disc(-2.09+0.44*j,0.145,6.68,0.13,0.28,OAK,6,0.18);
        oval(-2.09+0.44*j,0.37,6.68,0.149,0.21,0.143,j%2?FIR:LIME);
      }
    });
  }

  function mural(z,side) {
    local(-0.31,0,z,side,function () {
      var colours = [AQUA, SUN, WHITE, TEAL, LIME, BLUE];
      for (var i=0;i<6;i++) {
        var x = -1.32+0.44*i, h = i%2 ? 1.13 : 1.47;
        face([vec(x,0.39,0),vec(x+0.44,0.39,0),vec(x+0.44,h,0)],colours[i]);
        face([vec(x,0.39,0),vec(x+0.44,h,0),vec(x,1.5,0)],colours[(i+3)%6]);
      }
    });
  }
  function studio(c) {
    step(1,function () { walls(WHITE,1.61); });
    step(2,function () {
      windowBay(-1.04,1,5.53,0.99,0.92);
      door(0.37,5.53,c);
      local(1.1,0,4.5,PI/2,function () {windowBay(0,1,0,1.49,0.9);});
    });
    step(3,function () {
      box(-0.31,1.8,4.5,3.11,0.2,2.31,c,0.085);
      for (var j=0;j<3;j++) {
        local(-1.29+j*0.986,1.91,4.5,0,function () {
          box(0,0.15,0,0.89,0.41,2.09,c,0.06);
          box(0,0.37,0,0.68,0.053,1.78,INK);
          box(0,0.407,0,0.58,0.028,1.69,AQUA);
        },0,0.28);
      }
    });
    step(4,function () {
      for (var j=0;j<3;j++) box(-1.4+j*0.986,2.315,4.5,0.078,0.08,1.72,ICE);
      box(-0.3,1.54,5.66,2.67,0.112,0.37,c);
    });
    step(5,function () {
      mural(3.457,PI);
      local(-1.73,0,4.5,-PI/2,function () {
        box(0,0.98,0,1.89,1.1,0.07,TEAL);
        for (var k=0;k<4;k++) {
          var x=-0.89+0.45*k;
          face([vec(x,0.48,0.049),vec(x+0.45,0.48,0.049),vec(x+0.225,1.5,0.049)],k%2?c:AQUA);
        }
      });
    });
    step(6,function () {
      local(1.71,0,6.13,-0.4,function () {
        sides.forEach(function (s) { beam([s*0.4,0,0],[0,1.45,0],0.044,OAK); });
        beam([0,0,-0.45],[0,1.33,0],0.047,OAK);
        box(0,0.85,0.051,0.71,0.78,0.09,WHITE);
        face([vec(-0.29,0.55,0.1),vec(0.29,0.55,0.1),vec(-0.13,1.14,0.1)],TEAL);
        box(0,0.45,0.087,0.86,0.085,0.22,WOOD);
        beam([0.139,1.041,0.1],[0.139,1.041,0.124],0.114,SUN,9);
      });
    });
    step(7,function () {
      box(-1.43,0.165,6.17,1.93,0.33,1.12,OAK,0.06);
      box(-1.43,0.35,6.17,2.02,0.099,1.16,WOOD,0.035);
      sides.forEach(function (s) {
        box(-1.43+s*0.86,0.99,5.78,0.072,1.95,0.07,INK);
        box(-1.43+s*0.77,0.605,6.44,0.26,0.42,0.33,INK);
      });
    });
    step(8,function () {
      for (var i=-4;i<=4;i++) {
        var y=1.68+i*i*0.018, x=-1.43+0.215*i;
        if(i<4) beam([x,y,5.78],[x+0.215,1.68+(i+1)*(i+1)*0.018,5.78],0.017,INK,4);
        disc(x,y-0.084,5.78,0.086,0.164,i%2?SUN:WHITE,6,0.052);
      }
      disc(-1.32,0.857,6.24,0.024,0.93,INK,5);
      oval(-1.32,1.34,6.24,0.066,0.073,0.098,BLUE);
    });
  }
  function centre(c) {
    step(1,function () {walls(WHITE,1.49);});
    step(2,function () {
      openings(c,1.49);
      door(-0.31,5.53,c);
      sides.forEach(function (s) { windowBay(-0.31+0.89*s,0.96,5.53,0.65,0.7); });
    });
    step(3,function () {
      solid([rect(-0.31,1.65,4.5,3.23,2.42,0.15),rect(-0.31,1.81,4.5,3.23,2.42,0.15),
        rect(-0.31,2.44,4.5,1.45,0.8,0.085)],c,0.75,ICE);
    });
    step(4,function () {
      sides.forEach(function (s) {
        sides.forEach(function (t) {
          beam([-0.31+1.53*s,1.809,4.5+1.14*t],[-0.31+0.68*s,2.45,4.5+0.36*t],0.031,ICE,5);
        });
      });
      disc(-0.31,2.6,4.5,0.37,0.32,BLUE,8);
      disc(-0.31,2.91,4.5,0.53,0.34,c,8,0.09);
    });
    step(5,function () {
      box(-0.31,0.13,5.92,3.45,0.26,0.76,WOOD,0.052);
      [ -1.87,-0.86,0.24,1.25 ].forEach(function (x) {
        box(x,0.89,6.14,0.11,1.43,0.11,WHITE);
      });
      local(-0.31,1.61,5.95,0,function () { box(0,0,0,3.56,0.17,0.94,c,0.06); },0.18);
      box(-0.31,0.069,6.39,1.24,0.13,0.28,SAND);
    });
    step(6,function () {
      for (var i=0; i<4;i++) {
        local(-0.48,0,2.68,i*PI/2,function () {
          box(0,0.171,0.51,0.61,0.121,0.2,WOOD);
          box(0,0.324,0.598,0.61,0.176,0.066,OAK);
          box(0,0.07,0.51,0.41,0.14,0.13,BLUE);
        });
      }
    });
    step(7,function () {
      [1.46,2.46].forEach(function (x) {
        sides.forEach(function (s) { beam([x,0,6.21+s*0.45],[x,1.41,6.21],0.062,TEAL); });
      });
      box(1.96,1.42,6.21,1.24,0.11,0.11,SUN);
      [1.74,2.18].forEach(function (x) { disc(x,0.895,6.21,0.02,1.01,BLUE,4); });
      box(1.96,0.363,6.21,0.53,0.094,0.32,WOOD);
    });
    step(8,function () {
      box(-1.63,0.123,6.6,1.49,0.246,0.48,OAK);
      for (var j=0;j<6;j++) {
        var x=-2.23+j*0.24;
        disc(x,0.33,6.6,0.16,0.21,JADE,6,0.107);
        disc(x,0.474,6.6,0.118,0.146,j%2 ? SUN : WHITE,6,0.079);
      }
    });
  }
  function canopy(x,z,w,y,c,count) {
    for (var j=0;j<count;j++) {
      var col = j%2 ? WHITE:c;
      local(x+w*((j+0.5)/count-0.5),y,z,0,function () {
        box(0,0,0,w/count,0.112,0.91,col);
        box(0,-0.105,0.42,w/count,0.192,0.09,col,0.035);
      },0.28);
    }
  }
  function market(c) {
    step(1,function () {walls(SAND,1.48);});
    step(2,function () {
      openings(c,1.48);
      box(-0.31,0.92,5.555,2.53,1.15,0.08,INK);
      pane(-0.31,1.07,5.6,2.36,0.68,0.06);
      box(-0.31,0.61,5.7,2.62,0.78,0.35,c,0.05);
      for (var j=-1;j<=1;j++) box(-0.31+j*0.817,0.628,5.886,0.701,0.42,0.056,WOOD);
      sides.forEach(function (s) {box(-0.31+1.26*s,0.98,5.86,0.079,1.37,0.084,OAK);});
    });
    step(3,function () { gable(-0.31,1.7,4.5,3.22,2.33,0.85,c); });
    step(4,function () {
      sides.forEach(function (s) {
        local(-0.31+s*0.805,2.23,4.5,0,function () {
          for (var j=-1;j<=1;j++) box(0,0,j*0.62,1.856,0.048,0.232,WHITE);
        },0,-s*0.486);
      });
    });
    step(5,function () { canopy(-0.31,5.86,3.23,1.69,c,9); });
    step(6,function () {
      for (var j=0;j<4;j++) {
        var x=-1.24+j*0.62;
        box(x,0.953,5.94,0.568,0.18,0.42,WOOD);
        for(var k=-1;k<=1;k++) disc(x+0.156*k,1.11,5.98,0.094,0.17,j%2 ? SUN : LIME,6,0.061);
      }
    });
    step(7,function () {
      local(1.79,0,6.17,-0.23,function () {
        box(0,0.524,0,1.22,0.55,0.65,AQUA,0.065);
        sides.forEach(function (s) {
          beam([s*0.43,0.234,0.29],[s*0.43,0.234,0.41],0.227,INK,10);
          beam([s*0.43,0.234,0.41],[s*0.43,0.234,0.44],0.126,WHITE,8);
          box(s*0.49,1.03,-0.186,0.055,1.16,0.055,BLUE);
        });
        canopy(0,0,1.42,1.56,SUN,5);
        box(0,0.82,0,1.33,0.09,0.73,WHITE);
        for (var j=-1;j<=1;j++) {
          disc(j*0.275,1.016,0.087,0.112,0.306,j===0 ? SUN:ICE,6,0.137);
          disc(j*0.275,1.198,0.087,0.137,0.061,WHITE,6);
        }
        shadow(0,0,1.96,1.1);
      });
    });
    step(8,function () {
      disc(-2.05,0.12,6.16,0.58,0.24,BLUE,8,0.56,WOOD);
      box(-2.05,0.57,6.31,0.57,0.7,0.36,OAK,0.06);
      box(-2.05,0.946,6.31,0.66,0.087,0.45,WHITE);
      disc(-2.35,1.18,5.97,0.034,2.36,INK,5);
      box(-1.952,2.098,5.97,0.79,0.45,0.05,SUN);
    });
  }
  function library(c) {
    step(1,function () { walls(WHITE,1.82); });
    step(2,function () {
      openings(c,1.82);
      door(-0.31,5.53,c);
      sides.forEach(function (s) {
        var x=-0.31+0.894*s;
        box(x,1.08,5.546,0.925,1.53,0.098,BLUE);
        pane(x,1.08,5.596,0.807,1.36,0.05);
      });
    });
    step(3,function () {
      box(-0.31,2.015,4.5,3.13,0.19,2.33,c,0.086);
      box(-0.31,2.162,4.5,2.87,0.148,2.04,BLUE,0.064);
      box(-0.31,2.26,4.5,2.66,0.147,1.88,c,0.06);
      for (var i=-2;i<=2;i++) box(-0.31+i*0.48,2.337,4.5,0.05,0.031,1.75,ICE);
      sides.forEach(function (s) {
        box(-0.31+s*1.34,1.086,5.539,0.13,1.71,0.13,c);
        box(-0.31+s*1.34,1.841,5.56,0.21,0.17,0.19,WHITE);
      });
    });
    step(4,function () {
      sides.forEach(function (s) {
        var x=-0.31+0.894*s;
        for (var j=0;j<4;j++) {
          var y=0.452+j*0.31;
          box(x,y,5.66,0.861,0.056,0.15,WOOD);
          for (var k=0;k<5;k++) {
            var h = 0.172+(k+j)%3*0.037;
            box(x-0.296+0.148*k,y+h/2+0.024,5.648,0.105,h,0.059,[ICE,SUN,AQUA,SAND,WHITE][(k+2*j)%5]);
          }
        }
      });
    });
    step(5,function () {
      box(-0.31,2.53,5.05,0.996,1.288,1.05,BLUE,0.07);
      disc(-0.31,3.46,5.05,0.895,0.722,c,4,0.065);
      sides.forEach(function (s) {
        local(-0.31,2.64,5.05,s>0 ? 0 : PI,function () {
          beam([0,0,0.517],[0,0,0.602],0.407,WOOD,16);
          beam([0,0,0.596],[0,0,0.63],0.351,WHITE,16);
          beam([0,0,0.65],[0,0.271,0.65],0.032,INK);
          beam([0,0,0.65],[0.168,-0.09,0.65],0.041,INK);
        });
      });
    });
    step(6,function () {
      for(var i=-3;i<=3;i++) for(var j=0;j<3;j++) {
        box(i*0.431-0.28,0.048,5.91+j*0.393,0.387,0.076,0.35,(i+j)%2?ICE:WHITE);
      }
    });
    step(7,function () {
      [-2.18,1.68].forEach(function (x) {
        box(x,0.224,6.215,0.55,0.445,0.55,BLUE,0.048);
        disc(x,0.64,6.215,0.064,0.55,OAK,6);
        oval(x,1.131,6.215,0.397,0.547,0.397,JADE);
      });
    });
    step(8,function () {
      sides.forEach(function (s) {
        var x=-0.31+s*0.89;
        box(x,0.254,6.43,0.721,0.39,0.28,WOOD);
        box(x,0.454,6.43,0.842,0.085,0.42,OAK);
        box(x,0.55,6.43,0.28,0.14,0.222,c);
        box(x,0.64,6.43,0.32,0.06,0.233,WHITE);
      });
    });
  }

  function person(x,z,yaw,shirt,skin,hair) {
    local(x,0.024,z,yaw,function () {
      shadow(0,0,0.67,0.49,0.001);
      sides.forEach(function (s) {
        box(s*0.071,0.185,s*0.033,0.096,0.345,0.124,INK);
        box(s*0.071,0.054,0.037+s*0.033,0.116,0.082,0.184,WHITE);
        beam([s*0.123,0.539,0],[s*0.211,0.339,0.06],0.058,shirt);
        disc(s*0.211,0.322,0.06,0.056,0.085,skin,5);
      });
      disc(0,0.469,0,0.164,0.332,shirt,7,0.135);
      disc(0,0.738,0,0.138,0.245,skin,8,0.162);
      disc(0,0.852,-0.02,0.184,0.134,hair,8,0.123);
      if (hair===INK) {
        disc(0,0.906,0,0.19,0.123,shirt,8,0.114);
        box(0,0.861,0.151,0.269,0.047,0.2,shirt);
      } else oval(0,0.852,-0.21,0.103,0.11,0.116,hair);
      box(0,0.743,-0.109,0.244,0.187,0.113,hair);
    });
  }
  function detail(i,c) {
    step(9,function () {
      person([0.37,0.31,0.34,0.43,0.61,-0.37][i],i===5?6.34:6.54,-0.71,SUN,i%2?0x975137:0xf9c08b,INK);
    });
    step(10,function () {
      person(i===3?0.48:-0.1,2.42,0.94,c,i%2?0xe5a56a:0x874d34,OAK);
      lamp(-1.23,6.79);
    });
  }
  function glow(wd,colour) {
    var sprite = new T.Sprite(new T.SpriteMaterial({
      map:haloMap, color:colour, blending:T.AdditiveBlending, depthWrite:false, transparent:true
    }));
    sprite.visible = false;
    wd.group.add(sprite);
    return sprite;
  }
  function beacon(wd,c) {
    // Each storey includes its white score mark. The lens fits inside the
    // last storey, so the full height above the socket is exactly n / max.
    var unit = HEIGHT/S.max;
    b = new Batch();
    for(var i=0;i<S.max;i++) {
      if (i) disc(MAST_X,i*unit-0.081,MAST_Z,0.278,0.162,c,8);
      disc(MAST_X,(i+0.5)*unit-0.081,MAST_Z,0.278,unit-0.162,c,8);
      disc(MAST_X,(i+0.046)*unit,MAST_Z,0.298,unit*0.092,WHITE,8);
    }
    wd.shaft = new T.Mesh(geometry(b),new T.MeshLambertMaterial({vertexColors:true,emissive:c,emissiveIntensity:0.32}));
    wd.shaft.position.y = 0.154;
    wd.stride = b.indices.length / (3*S.max-1);
    b = new Batch();
    disc(0,-0.39,0,0.395,0.11,INK,8,0.423);
    disc(0,-0.226,0,0.355,0.228,c,8,0.355,WHITE);
    disc(0,-0.058,0,0.409,0.116,WHITE,8,0.151,c);
    wd.lens = new T.Mesh(geometry(b),new T.MeshBasicMaterial({vertexColors:true}));
    wd.group.add(wd.shaft,wd.lens);
    wd.halo = glow(wd,c);
  }
  function setHeight(wd,points) {
    wd.points = points;
    wd.h = 0.154 + points*HEIGHT/S.max;
    var n = Math.ceil(points);
    wd.shaft.visible = wd.lens.visible = n>0;
    if (n) {
      wd.shaft.scale.y = points/n;
      wd.shaft.geometry.setDrawRange(0,(3*n-1)*wd.stride);
      wd.lens.position.set(MAST_X,wd.h,MAST_Z);
      wd.lens.scale.y = Math.min(1,(wd.h-0.154)/0.45);
      wd.halo.position.set(MAST_X,wd.h-0.07,MAST_Z);
    }
  }
  function burstMesh() {
    b = new Batch();
    for (var i=0; i<9; i++) {
      var a=i*2*PI/9, x=Math.sin(a)*0.88, y=Math.cos(a)*0.58;
      face([vec(x-0.088,y-0.13,0),vec(x+0.156,y-0.04,0),vec(x,y+0.174,0)],WHITE);
    }
    var mesh = new T.Mesh(geometry(b),new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,transparent:true}));
    mesh.visible = false;
    mesh.renderOrder = 4;
    S.stage.scene.add(mesh);
    return mesh;
  }
  function buildDistrict(k,i) {
    var c = hexToInt(S.look[k].fill), group = new T.Group();
    group.rotation.y = -i*SIXTH;
    S.ring.add(group);
    b = new Batch();
    b.group = group;
    b.bulbs = [];
    step(0,function () {lot(i,c);});
    [workshop,observatory,studio,centre,market,library][i](c);
    detail(i,c);
    var mesh = new T.Mesh(geometry(b),new T.MeshLambertMaterial({vertexColors:true}));
    var shade = new Batch();
    shade.pos = b.shadow;
    for (var n=0;n<shade.pos.length;n+=12) quad(shade);
    var pool = new T.Mesh(geometry(shade),S.shadowMaterial);
    group.add(mesh,pool);
    var wd = S.wedges[k] = { group:group, angle:group.rotation.y, mesh:mesh, shadow:pool, parts:b.steps,
      base:mesh.geometry.attributes.position.array.slice(), paint:mesh.geometry.attributes.color.array.slice(),
      lights:b.lights, bulbs:b.bulbs, points:0, focus:0, dim:0, pulse:0, warm:-1 };
    beacon(wd,c);
    var tag = Kit.el("span",{class:"sky-label",hidden:true},S.names[k]);
    tag.style.borderColor = S.look[k].fill;
    S.host.appendChild(tag);
    S.labelEls[k] = tag;
  }

  function lighting(wd) {
    var complete=wd.parts[10].amount, warm=Math.max(Math.min(1,complete)*0.78,wd.focus,S.evening);
    wd.lantern=Math.max(warm,S.snow);
    warm *= 1-S.snow;
    if (warm!==wd.warm) {
      var attr = wd.mesh.geometry.attributes.color;
      wd.lights.forEach(function (range) {
        for (var j=range[0];j<range[1];j+=3) {
          attr.array[j] = wd.paint[j]*(1-warm)+warm*2.55;
          attr.array[j+1] = wd.paint[j+1]*(1-warm)+warm*1.39;
          attr.array[j+2] = wd.paint[j+2]*(1-warm)+warm*0.22;
        }
      });
      attr.needsUpdate = true;
      wd.warm = warm;
    }
    if (wd.snow!==S.snow) {
      var roof=wd.mesh.geometry.attributes, colour=roof.color;
      for (var k=wd.parts[3].start;k<wd.parts[4].end;k+=3) {
        var cover=clamp((roof.normal.array[k+1]-0.23)*2,0,1)*S.snow;
        for (var ch=0; ch<3; ch++) colour.array[k+ch]=wd.paint[k+ch]*(1-cover)+cover*1.32;
      }
      colour.needsUpdate=true;
      wd.snow=S.snow;
    }
    wd.mesh.material.color.setScalar(1-wd.dim*0.48+wd.focus*0.2+wd.pulse*0.38);
    wd.mesh.material.emissive.setHex(0xffdc58);
    wd.mesh.material.emissiveIntensity=(wd.flash||0)*0.52+(wd.focus && S.highlight ? 0.24*wd.focus : 0);
    wd.shaft.material.color.setScalar(1-wd.dim*0.4);
    wd.halo.visible = wd.points>0;
    wd.halo.scale.setScalar(1.47+wd.focus*0.83+wd.pulse*0.91);
    wd.halo.material.opacity = 0.6+wd.focus*0.26+wd.pulse*0.35;
  }
  function construct(wd,score,t,grow) {
    var count = 0, shadowCount = 0, position = wd.mesh.geometry.attributes.position;
    wd.parts.forEach(function (p) {
      var target = p.level<=score ? 1 : 0;
      var amount = t===1 ? target : p.from+(target-p.from)*(grow ? Kit.ease.back(t)+0.12*Math.pow(Math.sin(t*PI),3) : Kit.ease.inOut(t));
      if (amount>0) {
        count = p.count;
        shadowCount = p.shadows;
        if (p.amount!==amount) {
          for (var j=p.start+1;j<p.end;j+=3) position.array[j] = p.pivot+(wd.base[j]-p.pivot)*amount;
          position.needsUpdate = true;
        }
      }
      p.amount = amount;
    });
    wd.mesh.geometry.setDrawRange(0,count);
    wd.shadow.geometry.setDrawRange(0,shadowCount);
  }

  // Keep only active handles. Cancelling a completed stage tween would take
  // a frame away from an unrelated animation in the shared stage helper.
  function stop(id) {
    if (!S.tweens[id]) return;
    S.tweens[id].cancel();
    delete S.tweens[id];
  }
  function run(id,ms,update) {
    stop(id);
    if (!ms || !Kit.motionOK()) { update(1); S.stage.render(); return; }
    S.tweens[id] = S.stage.tween({ ms:ms, ease:"linear", update:update,
      done:function () { delete S.tweens[id]; } });
  }
  function apply3d(k,score,animate,tap) {
    var wd = S.wedges[k], start = wd.points, grow = score>start;
    wd.parts.forEach(function (p) { p.from = p.amount; });
    if (S.sparkKey===k || tap) { S.spark.visible = false; S.sparkKey = tap ? k : null; }
    run(k,animate && score!==start ? (grow?365:196) : 0,function (t) {
      construct(wd,score,t,grow);
      wd.flash = tap && grow && t<1 ? Math.sin(Math.sqrt(t)*PI) : 0;
      setHeight(wd,t===1 ? score : start+(score-start)*Kit.ease.out(t));
      if (S.host.parentNode.id==="slot-play" && window.innerWidth>=960) frameCamera();
      wd.group.position.y = grow && tap ? 0.17*Math.sin(t*PI*2)*(1-t) : 0;
      if (tap && S.sparkKey===k) {
        S.spark.visible = t<1 && grow;
        S.spark.material.color.set(S.look[k].fill);
        S.spark.material.opacity = 1-t*t;
        S.spark.scale.setScalar(0.19+1.37*Kit.ease.out(t));
        S.spark.rotation.copy(S.stage.camera.rotation);
        S.spark.rotateZ(t*0.89);
        S.spark.position.set(MAST_X,wd.h+1.27*t,MAST_Z);
        wd.group.localToWorld(S.spark.position);
      }
      lighting(wd);
    });
  }
  function shortest(a) { return Math.atan2(Math.sin(a),Math.cos(a)); }
  function turn(k,celebrate) {
    var start=S.ring.rotation.y, end=REST-S.wedges[k].angle;
    var delta=shortest(end-start);
    if (celebrate && Math.abs(delta)<PI*0.61) delta += delta>0 ? -2*PI : 2*PI;
    run("rotate",celebrate?2000:430,function (t) {
      S.ring.rotation.y = t===1 ? shortest(end) : start+delta*(0.5-0.5*Math.cos(t*PI));
    });
  }
  function illuminate(keys,quick) {
    if (keys.length && S.mood!=null && S.mood!==5) setScene(5);
    ORDER.forEach(function (k) {
      var wd = S.wedges[k];
      wd.startLight = wd.focus; wd.startDim = wd.dim;
    });
    run("light",quick?360:keys.length?1450:230,function (t) {
      S.route=keys.length ? Math.min(1,3*t) : 0;
      ORDER.forEach(function (k) {
        var wd = S.wedges[k], rank=keys.indexOf(k), on=rank>=0;
        var phase=clamp((t-Math.max(0,rank)*0.24)*2.2,0,1);
        var p = keys.length ? Kit.ease.out(phase) : Kit.ease.out(t);
        wd.focus = wd.startLight+((on?1:0)-wd.startLight)*p;
        wd.dim = wd.startDim+((!on && keys.length ? 1:0)-wd.startDim)*p;
        wd.pulse = on && phase<1 ? Math.pow(Math.sin(phase*PI),2) : 0;
        wd.group.position.y=0.42*wd.pulse;
        lighting(wd);
      });
      positionTrees();
    });
  }

  // Lamps and snow share a single sheet of camera-facing quads. Keep the
  // texture and both attribute buffers for the lifetime of the stage.
  function makeSprites() {
    b=new Batch();
    for (var i=0;i<128;i++) {
      quad(b);
      for (var j=0;j<12;j++) { b.pos.push(0); b.rgb.push(0); }
    }
    var mat=new T.MeshBasicMaterial({vertexColors:true,map:haloMap,blending:T.AdditiveBlending,
      transparent:true,depthWrite:false});
    S.sprites=new T.Mesh(geometry(b),mat);
    S.sprites.frustumCulled=false;
    S.stage.scene.add(S.sprites);
    S.point=vec(0,0,0);
  }
  function onFrame() {
    S.ring.updateMatrixWorld(true);
    var g=S.sprites.geometry, p=g.attributes.position, colour=g.attributes.color;
    var count=0, camera=S.stage.camera.matrixWorld.elements;
    function sprite(group,x,y,z,r,light,cool) {
      var centre=S.point.set(x,y,z);
      if (group) centre.applyMatrix4(group.matrixWorld);
      for (var j=0;j<4;j++) {
        var u=j===0 || j===3 ? -r : r, v=j<2 ? -r : r;
        p.setXYZ(count,centre.x+u,centre.y+v*camera[5],centre.z+v*camera[6]);
        colour.setXYZ(count++,light,light*(cool?1:0.66),light*(cool?1:0.12));
      }
    }
    ORDER.forEach(function (k) {
      var wd=S.wedges[k];
      if (wd.pulse || wd.flash || sealed.has(k) || S.highlight===k) {
        sprite(wd.group,-0.31,wd.points ? 2.1 : 0.5,4.51,2,wd.pulse*2+wd.flash*2+(sealed.has(k)||S.highlight===k ? 0.8 : 0));
      }
      wd.bulbs.forEach(function (pos,i) {
        var brightness=i===0 && S.top ? Math.max(wd.lantern,S.route) : wd.lantern;
        if (brightness>0 && (i<2 || wd.parts[10].amount>0.92)) {
          sprite(wd.group,pos[0],pos[1]+0.07,pos[2],0.85,brightness*1.9);
          sprite(wd.group,pos[0],0.06,pos[2],0.71,brightness*0.65);
        }
      });
      if (k==="A" && wd.parts[8].amount>0.93 && wd.lantern>0) {
        for (var n=-4;n<=4;n++) sprite(wd.group,-1.43+0.215*n,1.64+n*n*0.018,5.81,0.37,wd.lantern*1.6);
      }
      if (wd.warm>0 && wd.parts[2].amount>0.93) {
        sprite(wd.group,-0.33,1.03,5.75,1.15,wd.warm*0.55);
        sprite(wd.group,-0.33,1.03,3.28,1.15,wd.warm*0.55);
      }
    });
    if (S.snow>0) {
      for (var f=0;f<62;f++) {
        var angle=f*2.39996, radius=7.53*Math.sqrt((f+1)/62);
        sprite(null,Math.cos(angle)*radius,0.4+((f*1.75+3.99-S.drift)%4),Math.sin(angle)*radius,0.131+f%3*0.048,2*S.snow,true);
      }
    }
    g.setDrawRange(0,count*1.5);
    S.sprites.visible=count>0;
    p.needsUpdate=colour.needsUpdate=true;
    placeLabels();
    if (InterestScene.onFrame) InterestScene.onFrame();
  }

  // Saturday, school, the evening event, summer, the outage and job day.
  var skies=[
    [0xffe4ae,2.58,0xfff8eb,1.79],
    [0xfff2dd,2.08,0xd7f5ff,1.82],
    [0xffb47d,1.13,0x8ca9ff,1.14],
    [0xfff0ba,2.91,0xe0ffff,1.84],
    [0xb9ceff,1.38,0x8aa4db,1.36],
    [0xfff0d5,2.33,0xe6faff,1.69]
  ];
  function setScene(index) {
    if (!Number.isInteger(index) || !skies[index]) return;
    S.mood=index;
    if (!S.stage) return;
    var light=S.sun, fill=S.fill, sun0=light.color.clone(), sky0=fill.color.clone();
    var vals=skies[index], sun1=new T.Color(vals[0]), sky1=new T.Color(vals[2]);
    var key0=light.intensity, fill0=fill.intensity, snow0=S.snow, eve0=S.evening;
    run("sky",330,function (t) {
      var a=Kit.ease.out(t);
      light.color.copy(sun0).lerp(sun1,a);
      fill.color.copy(sky0).lerp(sky1,a);
      light.intensity=key0+(vals[1]-key0)*a;
      fill.intensity=fill0+(vals[3]-fill0)*a;
      S.snow=snow0+((index===4?1:0)-snow0)*a;
      S.evening=eve0+((index===2?1:0)-eve0)*a;
      ORDER.forEach(function (k) {lighting(S.wedges[k]);});
    });
    run("flakes",index===4?1850:0,function (t) { S.drift=3.86*t; });
  }

  function frameCamera() {
    var cam = S.stage.camera, aspect = cam.aspect, pitch = clamp(0.90-aspect*0.17,0.56,0.77);
    var wide = window.innerWidth>=960, slot = S.host.parentNode.id;
    var intro = slot==="slot-intro", play = wide && slot==="slot-play";
    var reveal = slot==="slot-results" && S.host.closest('[data-step="1"]:not(.has-open)');
    if (intro) pitch=wide ? 0.49 : 0.54;
    // Lower the sight line as the tallest tower grows into the space above the lots.
    var rise=0;
    if (play) {
      var tallest=ORDER.reduce(function (h,k) { return Math.max(h,S.wedges[k].h || 0); },0);
      rise=clamp((tallest-3.55)/1.5,0,1);
      pitch=0.52-0.077*rise;
    }
    if (reveal) pitch=0.60;
    var sin=Math.sin(pitch), cos=Math.cos(pitch), radius=8.15+S.spread;
    var high=Math.max(radius*sin+1.47*cos,(5.26+S.spread)*sin+5.24*cos);
    var low=radius*sin+1.29*cos;
    var half=Math.max(radius/aspect,(high+low)/2)*(1.018+pull);
    if (intro) half=Math.max((radius+0.34)/aspect,wide ? 5.02 : 5.39)*(1+pull);
    if (play) half=Math.max(radius/aspect,5.47+0.18*rise)*(1+pull);
    if (reveal) half=Math.max(radius/aspect,6.07)*(1+pull);
    var dist=half/Math.tan(cam.fov*PI/360);
    // Shift the optical centre in the image plane. Allow for the slight
    // perspective enlargement on the front bank.
    var offset=(high-low)*0.5+0.035;
    if (intro) offset=wide ? 0.36 : 0.27;
    if (play) offset=half-4.87+0.47*rise;
    if (reveal) offset=0.91;
    cam.position.set(0,dist*sin+offset*cos,dist*cos-offset*sin);
    cam.lookAt(0,offset*cos,-offset*sin);
    cam.near=dist-20; cam.far=dist+20;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  function placeLabels() {
    if (!S.labelKeys.length) return;
    var w=S.host.clientWidth,h=S.host.clientHeight;
    if (!w || !h) return;
    var placed=[], tmp=vec(0,0,0);
    var tags=S.labelKeys.map(function (k) {
      var wd=S.wedges[k], el=S.labelEls[k];
      tmp.set(MAST_X,wd.h+0.2,MAST_Z).applyMatrix4(wd.group.matrixWorld).project(S.stage.camera);
      return { el:el, x:(tmp.x+1)*w/2, y:(1-tmp.y)*h/2, w:el.offsetWidth, h:el.offsetHeight };
    });
    function display(p,x,y,s) {
      p.el.style.transformOrigin="0 0";
      p.el.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) scale("+s+")";
    }
    // Try the closest free edge of the tags already placed.
    var fit=tags.every(function (p) {
      var xs=[p.x-p.w/2], ys=[p.y-p.h], best=Infinity;
      placed.forEach(function (q) {
        xs.push(q.left-p.w-4,q.left+q.w+4);
        ys.push(q.top-p.h-4,q.top+q.h+4);
      });
      xs.forEach(function (xx) {
        ys.forEach(function (yy) {
          var x=clamp(xx,2,w-p.w-2), y=clamp(yy,2,h-p.h-2);
          var cost=Math.pow(x+p.w/2-p.x,2)+Math.pow(y+p.h-p.y,2);
          if (cost>=best || placed.some(function (q) {
            return x<q.left+q.w+3 && x+p.w+3>q.left && y<q.top+q.h+3 && y+p.h+3>q.top;
          })) return;
          p.left=x; p.top=y; best=cost;
        });
      });
      placed.push(p);
      return isFinite(best) && w>=p.w+4 && h>=p.h+4;
    });
    if (fit) { tags.forEach(function (p) { display(p,p.left,p.top,1); }); return; }
    // Six names on a very short stage may require smaller labels.
    var columns=Math.min(tags.length,Math.max(1,Math.round(w/136))), rows=Math.ceil(tags.length/columns);
    tags.sort(function (a,b) { return a.y-b.y; });
    for(var r=0;r<rows;r++) {
      tags.slice(r*columns,(r+1)*columns).sort(function (a,b) {return a.x-b.x;}).forEach(function (p,i) {
        var scale=Math.min(1,(w/columns-4)/p.w,(h/rows-4)/p.h);
        display(p,(i+0.5)*w/columns-p.w*scale/2,(r+0.5)*h/rows-p.h*scale/2,scale);
      });
    }
  }
  function showNames(keys) {
    S.labelKeys=(keys||[]).filter(function (k,i,a) {return ORDER.indexOf(k)>=0 && a.indexOf(k)===i;});
    S.radarOpts=S.labelKeys.length ? {labels:true,top:S.labelKeys} : {};
    if (!S.host) return;
    S.host.classList.toggle("has-names",!!S.labelKeys.length);
    ORDER.forEach(function (k) { if (S.labelEls[k]) S.labelEls[k].hidden=S.labelKeys.indexOf(k)<0; });
    drawStage2d();
    if (S.stage) S.stage.render();
  }
  function build3d(stage) {
    T=stage.THREE;
    UP=vec(0,1,0);
    shadowMap=gradient(false);
    haloMap=gradient(true);
    S.shadowMaterial=new T.MeshBasicMaterial({color:0x15303b,map:shadowMap,opacity:0.53,transparent:true,depthWrite:false});
    S.ring=new T.Group();
    S.ring.rotation.y=REST;
    var key=new T.DirectionalLight(0xfff0d5,2.33), rim=new T.DirectionalLight(AQUA,1.12);
    key.position.set(-6,10,4);
    rim.position.set(3,4,-7);
    S.fill=new T.HemisphereLight(0xe6faff,0x7799a8,1.69);
    stage.scene.add(S.ring,key,rim,S.fill);
    S.trees=[[],[]];
    ORDER.forEach(buildDistrict);
    plantTrees();
    S.spark=burstMesh();
    S.sun=key;
    S.snow=S.evening=S.route=S.drift=0;
    makeSprites();
    b=null;
    S.spread=0;
    frameCamera();
    stage.onResize=frameCamera;
    stage.onFrame=onFrame;
    ORDER.forEach(function (k) {apply3d(k,S.scores[k],false,false);});
    showNames(S.labelKeys);
    function assembly(t) {
      S.spread=1.94*Math.pow(1-t,3);
      ORDER.forEach(function (k) {
        var wd=S.wedges[k];
        wd.group.position.x=Math.sin(wd.angle)*S.spread;
        wd.group.position.z=Math.cos(wd.angle)*S.spread;
      });
      positionTrees();
      frameCamera();
    }
    if (S.mood!=null) setScene(S.mood);
    assembly(1);
    Kit.dragRotate(stage,S.ring,{ returnToRest:true, limit:Math.PI });
    stage.canvas.addEventListener("pointerdown",function () { stop("rotate"); });
    Kit.onPref(function () {
      if (Kit.motionOK()) return;
      Object.keys(S.tweens).forEach(stop);
      assembly(1);
      setScene(S.mood==null ? 5 : S.mood);
      ORDER.forEach(function (k) {apply3d(k,S.scores[k],false,false);});
      pull=S.top ? 0.055 : 0;
      frameCamera();
      if (S.facing) turn(S.facing,false);
      illuminate(S.highlight ? [S.highlight] : S.top || []);
    });
    if (S.facing) turn(S.facing,false);
    if (S.top) illuminate(S.top);
    stage.render();
  }

  var sealed=new Set(), pull=0;
  function anchor(k) {
    if (!S.host || ORDER.indexOf(k)<0) return null;
    var box=S.host.getBoundingClientRect();
    if (S.stage && S.host.classList.contains("is-3d")) {
      var wd=S.wedges[k];
      var p=wd.group.localToWorld(vec(-0.31,Math.min(1.85,0.2+wd.points*0.6),4.51)).project(S.stage.camera);
      return {x:box.left+(1+p.x)*box.width/2, y:box.top+(1-p.y)*box.height/2};
    }
    var dot=S.svgHost.querySelector('[data-axis="'+k+'"]');
    if (dot) {
      var bounds=dot.getBoundingClientRect();
      return {x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2};
    }
    return {x:box.left+box.width/2,y:box.top+box.height/2};
  }
  function cue(name) {
    S.host.classList.toggle("districts",name==="districts");
    if (!S.stage) return;
    if (name==="arrive") {
      run("camera",840,function (t) {pull=0.18*(1-Kit.ease.out(t)); frameCamera();});
    }
    run("tour",name==="districts"?2400:0,function (t) {
      ORDER.forEach(function (k,i) {
        var wd=S.wedges[k];
        wd.pulse=t===1 ? 0 : Math.sin(PI*clamp(t*6.8-i,0,1));
        lighting(wd);
      });
    });
  }

  /* ---------- Public ---------- */
  window.InterestScene = {
    order: ORDER,
    anchor:anchor, cue:cue,
    seal:function (keys) { sealed=new Set(keys); if (S.stage) S.stage.render(); },
    unseal:function (k) { sealed.delete(k); if (S.stage) S.stage.render(); },
    highlight:function (k) {
      if (S.highlight===k) return;
      S.highlight=k;
      drawStage2d();
      if (S.stage) {
        illuminate(k ? [k] : S.top || [],true);
        if (k && Kit.motionOK()) turn(k,false);
      }
    },
    init: function (stageEl,look,names,max) {
      if (S.ready) return S.ready;
      S.host=stageEl;
      S.svgHost=stageEl.querySelector(".fallback2d");
      S.look=look; S.names=names; S.max=max || 6;
      ORDER.forEach(function (k) { S.scores[k]=Math.min(S.max,S.scores[k]); });
      S.mode="2d";
      showNames(S.labelKeys);
      S.ready=Kit.stage3d(stageEl,{fov:9,shadows:false}).then(function (stage) {
        if (!stage) return "2d";
        S.stage=stage;
        build3d(stage);
        S.mode="3d";
        return "3d";
      });
      return S.ready;
    },
    mode: function () { return S.mode; },
    setScores: function (scores,opts) {
      opts=opts || {};
      ORDER.forEach(function (k) {
        var v=clamp(Math.round(scores[k]) || 0,0,S.host ? S.max : 10);
        if (v===S.scores[k] && !opts.force) return;
        S.scores[k]=v;
        if (S.stage) apply3d(k,v,opts.animate!==false,opts.changed===k);
      });
      drawStage2d();
      if (S.stage) S.stage.render();
    },
    setScene: setScene,
    showNames: showNames,
    celebrate: function (topKeys) {
      if (!topKeys || !topKeys.length || ORDER.indexOf(topKeys[0])<0) return;
      S.top=topKeys.slice();
      if (S.stage) {
        run("camera",860,function (t) { pull=0.055*Kit.ease.out(t); frameCamera(); });
        illuminate(S.top);
      }
    },
    calm: function () {
      S.top=null; S.facing=null; S.highlight=null;
      sealed.clear();
      stop("camera"); stop("tour"); pull=0;
      if (S.mood!=null) setScene(5);
      if (S.stage) { stop("rotate"); S.ring.rotation.y=REST; frameCamera(); illuminate([]); }
    },
    faceArea: function (k) {
      if (ORDER.indexOf(k)<0) return;
      S.facing=k;
      if (S.stage) turn(k,false);
    },
    resize: function () { if (S.stage) {frameCamera(); S.stage.render();} },
    redraw2d: drawStage2d,
    radar: radar
  };
})();
