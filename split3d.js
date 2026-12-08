// split3d.js — REAL 3D geode split (WebGL / Three.js), fully procedural.
// No photos are used as textures. Boulder = displaced icosahedron (flat shaded),
// cracks = glowing emissive map, interior = geode cavity with many prism crystals.
(function () {
  var hasWebGL = false;
  try {
    var c = document.createElement('canvas');
    hasWebGL = !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { hasWebGL = false; }
  if (typeof THREE === 'undefined') hasWebGL = false;

  var canvas = document.createElement('canvas');
  canvas.className = 'split3d-canvas';
  var renderer = null, raf = 0, scene = null, S = null, currentCard = null, currentStone = null;
  var stopToken = 0, animStarted = false;
  var sceneCache = {};

  function seededRand(seed) {
    var s = seed * 9301 + 49297;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function noise3(x, y, z, s) {
    return Math.sin(x * 3.1 + s) * Math.sin(y * 2.7 + s * 1.7) * Math.sin(z * 3.3 + s * 2.3)
      + 0.5 * Math.sin(x * 7.3 + s * 3.1) * Math.sin(y * 6.1 + s) * Math.sin(z * 6.7 + s * 1.3)
      + 0.25 * Math.sin(x * 13.7 + s * 2.1) * Math.sin(y * 11.3 + s * 3.7) * Math.sin(z * 12.1 + s * 0.9);
  }
  function easeOut(t) { if (t <= 0) return 0; if (t >= 1) return 1; return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) {
    if (t <= 0) return 0; if (t >= 1) return 1;
    var k = 1.70158;
    return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- textures ----------
  function makeRockTexture(seed) {
    var c = document.createElement('canvas'); c.width = c.height = 512;
    var g = c.getContext('2d');
    g.fillStyle = '#14110e'; g.fillRect(0, 0, 512, 512);
    var rnd = seededRand(seed);
    for (var i = 0; i < 2500; i++) {
      var x = rnd() * 512, y = rnd() * 512, r = 0.6 + rnd() * 2.6;
      var v = (rnd() * 70) | 0;
      g.fillStyle = 'rgba(' + (18 + v) + ',' + (14 + v * 0.7 | 0) + ',' + (10 + v * 0.5 | 0) + ',0.45)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (var j = 0; j < 14; j++) {
      var bx = rnd() * 512, by = rnd() * 512, br = 40 + rnd() * 90;
      var gr = g.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, 'rgba(40,34,28,0.35)');
      gr.addColorStop(1, 'rgba(40,34,28,0)');
      g.fillStyle = gr; g.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Crack texture: ZIGZAG lightning (one dominant jagged fracture line down
  // the front centre, u=0.75 -> x=384, the split seam) — like the all-10
  // reference video. Sharp angular turns, NOT a straight line, NOT a Y tree.
  // Magma only keeps the branching lava network (its reference is branching).
  function makeCrackTexture(glow, seed, isMagma) {
    var c = document.createElement('canvas'); c.width = c.height = 512;
    var g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    var rnd = seededRand(seed + 99);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (isMagma) {
      // branching lava network (Magma reference)
      function branch(x1, y1, ang, len, w, depth) {
        if (depth < 0 || len < 5) return;
        var x2 = x1 + Math.cos(ang) * len;
        var y2 = y1 + Math.sin(ang) * len;
        g.lineWidth = w;
        g.beginPath(); g.moveTo(x1, y1);
        var segs = 7;
        for (var i = 1; i <= segs; i++) {
          var t = i / segs;
          var nx = x1 + (x2 - x1) * t + (rnd() - 0.5) * len * 0.22;
          var ny = y1 + (y2 - y1) * t + (rnd() - 0.5) * len * 0.22;
          g.lineTo(nx, ny);
        }
        g.stroke();
        var spread = 0.22 + rnd() * 0.22;
        branch(x2, y2, ang + spread, len * (0.58 + rnd() * 0.15), w * 0.72, depth - 1);
        branch(x2, y2, ang - (spread * 0.9), len * (0.5 + rnd() * 0.18), w * 0.68, depth - 1);
        if (rnd() < 0.4) branch(x2, y2, ang + (rnd() - 0.5) * 1.0, len * 0.35, w * 0.5, depth - 2);
      }
      g.globalAlpha = 0.45;
      g.strokeStyle = glow; g.shadowColor = glow; g.shadowBlur = 52;
      rnd = seededRand(seed + 99);
      branch(256, 34, Math.PI / 2, 160, 46, 4);
      g.globalAlpha = 1.0;
      g.shadowBlur = 46;
      rnd = seededRand(seed + 99);
      branch(256, 34, Math.PI / 2, 160, 28, 4);
      g.shadowBlur = 0; g.strokeStyle = '#fff';
      rnd = seededRand(seed + 99);
      branch(256, 34, Math.PI / 2, 160, 10, 4);
      g.globalAlpha = 1.0;
    } else {
      // single dominant zigzag down the front centre (stays near x=384 so it
      // sits on the split seam and reads on the front face)
      var pts = [];
      var cx = 384 + (rnd() - 0.5) * 24;
      var cy = 14;
      pts.push([cx, cy]);
      while (cy < 498) {
        cy += 36 + rnd() * 28;
        cx += (rnd() < 0.5 ? -1 : 1) * (24 + rnd() * 40);
        cx = Math.max(312, Math.min(456, cx));
        pts.push([cx, Math.min(498, cy)]);
      }
      function zig(width, style, blur, alpha) {
        g.globalAlpha = alpha;
        g.strokeStyle = style;
        g.lineWidth = width;
        g.shadowColor = glow;
        g.shadowBlur = blur;
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.stroke();
      }
      zig(16, glow, 18, 0.5);    // outer halo (soft, stays tight)
      zig(8, glow, 10, 1.0);     // glow pass (crisp, like the reference bolt)
      zig(3, '#ffffff', 0, 1.0);  // white-hot core (thin)
      // one short side twig near the middle (natural fracture, stays subtle)
      var mid = pts[Math.floor(pts.length / 2)];
      var tx = mid[0] + (rnd() < 0.5 ? -1 : 1) * (46 + rnd() * 30);
      var ty = mid[1] + (rnd() - 0.5) * 40;
      g.globalAlpha = 0.9;
      g.strokeStyle = glow; g.lineWidth = 5; g.shadowColor = glow; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(mid[0], mid[1]);
      g.lineTo((mid[0] + tx) / 2 + (rnd() - 0.5) * 22, (mid[1] + ty) / 2);
      g.lineTo(tx, ty); g.stroke();
      g.globalAlpha = 1.0;
    }
    var tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeDotTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.85)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makeSmokeTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(210,200,190,.55)');
    gr.addColorStop(0.55, 'rgba(180,170,160,.28)');
    gr.addColorStop(1, 'rgba(180,170,160,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // ---------- rock geometry ----------
  function buildRockHalves(seed) {
    // detail 3 (1280 faces) + smooth radial normals: the boulder keeps its
    // irregular noise-displaced silhouette but no flat polygon facets show.
    // (NOT an egg: displacement amplitude/shape unchanged, only shading smooth.)
    var ico = new THREE.IcosahedronGeometry(1.22, 3);
    var pos = ico.attributes.position;
    var nor = ico.attributes.normal;
    var v = new THREE.Vector3(), nrm = new THREE.Vector3();
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      nrm.fromBufferAttribute(nor, i);
      // gentle, low-frequency displacement: a smooth irregular boulder,
      // NOT a spiky star (high amplitude/frequency made sharp points),
      // NOT a smooth egg (too little displacement makes a featureless ball).
      var n = noise3(v.x * 1.35, v.y * 1.35, v.z * 1.35, seed);
      v.addScaledVector(nrm, 0.18 * n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    var non = ico.index ? ico.toNonIndexed() : ico;
    var p = non.attributes.position;
    var leftPos = [], leftNor = [], leftUv = [];
    var rightPos = [], rightNor = [], rightUv = [];
    var tris = p.count / 3;
    for (var t = 0; t < tris; t++) {
      var i0 = t * 3;
      var cx = (p.getX(i0) + p.getX(i0 + 1) + p.getX(i0 + 2)) / 3;
      var cy = (p.getY(i0) + p.getY(i0 + 1) + p.getY(i0 + 2)) / 3;
      var cz = (p.getZ(i0) + p.getZ(i0 + 1) + p.getZ(i0 + 2)) / 3;
      var thr = noise3(cy * 2.4, cz * 2.4, 0, seed + 77) * 0.2;
      var isLeft = (cx + thr < 0);
      var PA = isLeft ? leftPos : rightPos;
      var NA = isLeft ? leftNor : rightNor;
      var UA = isLeft ? leftUv : rightUv;
      for (var k = 0; k < 3; k++) {
        var vx = p.getX(i0 + k), vy = p.getY(i0 + k), vz = p.getZ(i0 + k);
        PA.push(vx, vy, vz);
        // smooth-shaded normal = radial direction of the displaced vertex.
        var len = Math.sqrt(vx*vx + vy*vy + vz*vz) || 1;
        NA.push(vx/len, vy/len, vz/len);
        var rr = len;
        var u = (Math.atan2(vz, vx) / (Math.PI*2)) + 0.5;
        var v = (Math.asin(Math.max(-1,Math.min(1,vy/rr)))/Math.PI) + 0.5;
        UA.push(u, v);
      }
    }
    function makeGeo(PA, NA, UA) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(PA, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(NA, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(UA, 2));
      return g;
    }
    return { left: makeGeo(leftPos, leftNor, leftUv), right: makeGeo(rightPos, rightNor, rightUv) };
  }

  function makeCap(side, seed, glow) {
    var rnd = seededRand(seed * 7 + 9);
    var geo = new THREE.CircleGeometry(1.16, 22);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var n = noise3(x * 2.6, y * 2.6, seed + 13, seed + 13);
      var f = 1 + 0.12 * n;
      pos.setXYZ(i, x * f + (rnd() - 0.5) * 0.06, y * f + (rnd() - 0.5) * 0.06, n * 0.1);
    }
    geo.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({
      color: 0x1a0f0a, roughness: 1.0, metalness: 0.0,
      emissive: glow, emissiveIntensity: 0.12, flatShading: true
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    mesh.position.x = side < 0 ? -0.02 : 0.02;
    return { mesh: mesh, mat: mat };
  }

  function makeBowl(seed, glow) {
    var geo = new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    geo.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({
      color: 0x0a0604, roughness: 0.9, metalness: 0.05,
      emissive: glow, emissiveIntensity: 0.55, flatShading: true,
      side: THREE.DoubleSide
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(1.05, 1.05, 0.85);
    mesh.position.z = -0.15;
    return mesh;
  }

  function makeCrystals(seed, glow) {
    // Dense geode wall: tall showpiece spikes + a filler layer of short
    // crystals lining the bowl, so the cavity reads as a solid crystal
    // wall (like the reference video), not a few sparse spikes.
    var group = new THREE.Group();
    var rnd = seededRand(seed * 5 + 3);
    var mat = new THREE.MeshBasicMaterial({ color: glow });
    var up = new THREE.Vector3(0, 1, 0);
    function addCrystal(size, height, R, biasZ) {
      var segs = 5 + (rnd() * 3 | 0);
      var geo = new THREE.ConeGeometry(size, height, segs);
      geo.computeVertexNormals();
      var mesh = new THREE.Mesh(geo, mat);
      var theta = rnd() * Math.PI * 2;
      var phi = Math.acos(biasZ + rnd() * (1 - biasZ));
      var x = R * Math.sin(phi) * Math.cos(theta);
      var y = R * Math.sin(phi) * Math.sin(theta);
      var z = R * Math.cos(phi);
      mesh.position.set(x, y, z);
      var dir = new THREE.Vector3(x, y, z).normalize();
      mesh.quaternion.setFromUnitVectors(up, dir);
      mesh.rotateZ((rnd() - 0.5) * 0.6);
      mesh.scale.setScalar(0.85 + rnd() * 0.4);
      group.add(mesh);
    }
    // tall spikes (biased toward +Z / camera so they protrude out of bowl)
    // chunky prisms (not thin needles) so they overlap into a solid wall
    var tall = 34 + (seed % 9);
    for (var i = 0; i < tall; i++) {
      var size = 0.16 + rnd() * 0.18;
      var height = Math.min(1.3, size * (1.6 + rnd() * 1.8));
      addCrystal(size, height, 0.60 + rnd() * 0.28, 0.35);
    }
    // dense filler wall: short chunky crystals lining the bowl between spikes
    var fill = 80 + (seed % 11);
    for (var j = 0; j < fill; j++) {
      var fsize = 0.09 + rnd() * 0.09;
      var fheight = 0.4 + rnd() * 0.5;
      addCrystal(fsize, fheight, 0.55 + rnd() * 0.3, 0.2);
    }
    return group;
  }

  function makeCore(glow) {
    var mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 16, 12),
      new THREE.MeshBasicMaterial({ color: glow })
    );
    mesh.position.set(0, 0, 0.18);
    return mesh;
  }

  function resetState(So) {
    if (!So) return;
    So.t = 0;
    So.leftGroup.position.set(0, 0, 0);
    So.rightGroup.position.set(0, 0, 0);
    So.leftGroup.rotation.set(0, 0, 0);
    So.rightGroup.rotation.set(0, 0, 0);
    So.rockGroup.position.set(0, 0, 0);
    So.interiorGroup.scale.setScalar(0.05);
    So.crystalLight.intensity = 0;
    So.core.scale.setScalar(1);
    So.flash.material.opacity = 0;
    So.flash.scale.setScalar(0.8);
    So.eMat.opacity = 0;
    for (var i = 0; i < So.eLife.length; i++) { So.eLife[i] = -1; So.ePos[i * 3 + 1] = -999; }
    So.embers.geometry.attributes.position.needsUpdate = true;
    So.smokes.forEach(function (sm) { sm.material.opacity = 0; });
    So.rockMat.emissiveIntensity = 0;
    So.capMatL.emissiveIntensity = 0;
    So.capMatR.emissiveIntensity = 0;
    So.camera.position.set(0, 0.2, 4.6);
    So.camera.lookAt(0, -0.05, 0);
  }

  function buildScene(stone) {
    var seed = parseInt(stone.id, 10) || 1;
    var glow = new THREE.Color(stone.glow);

    scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(0, 0.2, 4.6);
    camera.lookAt(0, -0.05, 0);

    scene.add(new THREE.AmbientLight(0x303040, 0.6));
    var key = new THREE.DirectionalLight(0xfff2dd, 0.9); key.position.set(2, 3, 4); scene.add(key);
    var rim = new THREE.DirectionalLight(glow, 0.7); rim.position.set(-2, 1, -3); scene.add(rim);
    var crystalLight = new THREE.PointLight(glow, 0, 9); crystalLight.position.set(0, 0, 0.6); scene.add(crystalLight);

    var rockTex = makeRockTexture(seed);
    var crackTex = makeCrackTexture(stone.glow, seed, stone.id === '0009');
    var rockMat = new THREE.MeshStandardMaterial({
      map: rockTex, emissiveMap: crackTex, emissive: glow,
      emissiveIntensity: 0, roughness: 0.96, metalness: 0.06, flatShading: false
    });

    var halves = buildRockHalves(seed);
    var leftMesh = new THREE.Mesh(halves.left, rockMat);
    var rightMesh = new THREE.Mesh(halves.right, rockMat);
    var leftCap = makeCap(-1, seed, glow);
    var rightCap = makeCap(1, seed, glow);

    var leftGroup = new THREE.Group(); leftGroup.add(leftMesh); leftGroup.add(leftCap.mesh);
    var rightGroup = new THREE.Group(); rightGroup.add(rightMesh); rightGroup.add(rightCap.mesh);
    var rockGroup = new THREE.Group(); rockGroup.add(leftGroup); rockGroup.add(rightGroup);
    scene.add(rockGroup);

    var bowl = makeBowl(seed, glow);
    var crystals = makeCrystals(seed, glow);
    var core = makeCore(glow);
    var interiorGroup = new THREE.Group();
    interiorGroup.add(bowl); interiorGroup.add(crystals); interiorGroup.add(core);
    interiorGroup.scale.setScalar(0.05);
    scene.add(interiorGroup);

    var EMBERS = 150;
    var ePos = new Float32Array(EMBERS * 3);
    var eVel = [], eLife = [];
    for (var i = 0; i < EMBERS; i++) {
      ePos[i * 3] = 0; ePos[i * 3 + 1] = -999; ePos[i * 3 + 2] = 0;
      eVel.push(new THREE.Vector3()); eLife.push(-1);
    }
    var eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    var eMat = new THREE.PointsMaterial({
      size: 0.11, map: makeDotTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, color: glow, sizeAttenuation: true
    });
    var embers = new THREE.Points(eGeo, eMat);
    scene.add(embers);

    var smokeTex = makeSmokeTexture();
    var smokes = [];
    var rnd = seededRand(seed * 13 + 7);
    for (var j = 0; j < 8; j++) {
      var sm = new THREE.Sprite(new THREE.SpriteMaterial({
        map: smokeTex, transparent: true, opacity: 0, depthWrite: false
      }));
      var sx = (rnd() - 0.5) * 1.5;
      var sz = (rnd() - 0.5) * 0.7;
      sm.position.set(sx, -0.4, sz);
      sm.scale.setScalar(0.55 + rnd() * 0.55);
      sm.userData = { offset: rnd() * 2.5, dur: 3.2 + rnd() * 2.2, x0: sx, z0: sz };
      scene.add(sm); smokes.push(sm);
    }

    var flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeDotTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, color: glow
    }));
    flash.position.set(0, 0, 1.2); flash.scale.setScalar(0.8);
    scene.add(flash);

    S = {
      camera: camera, rockGroup: rockGroup, leftGroup: leftGroup, rightGroup: rightGroup,
      interiorGroup: interiorGroup, crystalLight: crystalLight, core: core,
      embers: embers, ePos: ePos, eVel: eVel, eLife: eLife, eMat: eMat,
      smokes: smokes, flash: flash, rnd: rnd, glow: glow,
      rockMat: rockMat, capMatL: leftCap.mat, capMatR: rightCap.mat,
      spawnSeed: seed, t: 0
    };

    S.spawnEmber = function () {
      for (var i = 0; i < eLife.length; i++) {
        if (eLife[i] < 0) {
          var a = S.rnd() * Math.PI * 2;
          var elev = (S.rnd() - 0.3) * Math.PI * 0.9;
          var speed = 0.9 + S.rnd() * 1.7;
          eVel[i].set(
            Math.cos(a) * Math.cos(elev) * speed,
            Math.sin(elev) * speed * 0.9 + 0.5,
            Math.sin(a) * Math.cos(elev) * speed * 0.7
          );
          ePos[i * 3] = (S.rnd() - 0.5) * 0.35;
          ePos[i * 3 + 1] = -0.25 + S.rnd() * 0.25;
          ePos[i * 3 + 2] = (S.rnd() - 0.5) * 0.35;
          eLife[i] = 0;
          break;
        }
      }
    };

    sceneCache[stone.id] = { scene: scene, S: S };
  }

  function ensureScene(stone) {
    if (sceneCache[stone.id]) {
      scene = sceneCache[stone.id].scene;
      S = sceneCache[stone.id].S;
      resetState(S);
      return;
    }
    buildScene(stone);
  }

  // Animation clock: accumulated frame-delta time (not absolute performance.now),
  // so the clock can never jump or run fast on reset/replay.
  // Timeline (seconds): 0.0-1.3 crack phase (rock whole, cracks ignite + hold),
  // 1.3-2.2 burst (halves tumble apart, flash, embers), 1.4-2.15 crystal grows in.
  var lastNow = 0;
  function tick(now) {
    if (!scene || !S) return;
    if (!animStarted) {
      animStarted = true;
      S.t = 0;
      lastNow = (typeof now === 'number') ? now : performance.now();
    }
    var curNow = (typeof now === 'number') ? now : performance.now();
    var dt = Math.min(0.05, Math.max(0, (curNow - lastNow) / 1000));
    lastNow = curNow;
    S.t += dt;
    var t = S.t;

    var crackI;
    if (t < 0.6) crackI = easeOut(t / 0.6) * 3.0;
    else if (t < 1.3) crackI = 3.0;
    else if (t < 2.0) crackI = 3.0 - (t - 1.3) * 3.2;
    else crackI = 0.4 + 0.18 * Math.sin(t * 1.9);
    S.rockMat.emissiveIntensity = crackI;
    S.capMatL.emissiveIntensity = crackI * 0.5;
    S.capMatR.emissiveIntensity = crackI * 0.5;

    if (t < 1.3) {
      var sh = 0.03 * (0.4 + 0.6 * (t / 1.3));
      S.rockGroup.position.set(
        (Math.random() - 0.5) * sh,
        (Math.random() - 0.5) * sh,
        (Math.random() - 0.5) * sh * 0.5
      );
    } else {
      S.rockGroup.position.set(0, 0, 0);
    }

    var bt = clamp((t - 1.3) / 0.9, 0, 1);
    var be = easeOutBack(bt);
    S.leftGroup.position.x = -1.3 * be;
    S.rightGroup.position.x = 1.3 * be;
    S.leftGroup.rotation.set(0.18 * be, 0.95 * be, -0.3 * be);
    S.rightGroup.rotation.set(-0.18 * be, -0.95 * be, 0.3 * be);
    if (t > 2.2) {
      var wob = Math.sin(t * 1.25) * 0.025;
      S.leftGroup.rotation.z += wob;
      S.rightGroup.rotation.z -= wob;
    }

    var ft = clamp((t - 1.3) / 0.35, 0, 1);
    var fop = (t < 1.3) ? 0 : (ft < 0.15 ? (ft / 0.15) * 0.95 : 0.95 * (1 - (ft - 0.15) / 0.85));
    S.flash.material.opacity = Math.max(0, fop);
    S.flash.scale.setScalar(0.8 + ft * 3.4);

    var ct = clamp((t - 1.4) / 0.75, 0, 1);
    var ce = easeOut(ct);
    var intScale = 0.05 + 0.95 * ce;
    S.interiorGroup.scale.setScalar(intScale);
    S.crystalLight.intensity = (t < 1.3) ? 0 : (2.2 * ce + 0.35 * Math.sin(t * 2.1) * ce + (ft < 0.3 ? 1.2 * (1 - ft / 0.3) : 0));
    var coreScale = 1 + 0.22 * Math.sin(t * 3.0) * ce;
    S.core.scale.setScalar(coreScale);

    if (t > 1.3 && t < 2.2) {
      for (var s = 0; s < 7; s++) S.spawnEmber();
    }
    if (t > 1.4) {
      if (S.rnd() < 0.4) S.spawnEmber();
    }
    for (var i = 0; i < S.eLife.length; i++) {
      if (S.eLife[i] < 0) continue;
      S.eLife[i] += dt;
      var v = S.eVel[i];
      v.y -= 0.75 * dt;
      v.x *= (1 - 0.15 * dt);
      v.z *= (1 - 0.15 * dt);
      S.ePos[i * 3] += v.x * dt;
      S.ePos[i * 3 + 1] += v.y * dt;
      S.ePos[i * 3 + 2] += v.z * dt;
      var yy = S.ePos[i * 3 + 1];
      var rr = Math.sqrt(S.ePos[i * 3] * S.ePos[i * 3] + S.ePos[i * 3 + 2] * S.ePos[i * 3 + 2]);
      if (S.eLife[i] > 2.4 || yy < -1.5 || rr > 2.8) {
        S.eLife[i] = -1;
        S.ePos[i * 3 + 1] = -999;
      }
    }
    S.embers.geometry.attributes.position.needsUpdate = true;
    var eOp = 0;
    if (t > 1.3) eOp = t < 1.45 ? (t - 1.3) / 0.15 : (t > 7 ? Math.max(0, 1 - (t - 7) / 2) : 1);
    S.eMat.opacity = eOp;

    S.smokes.forEach(function (sm) {
      var phase = (t + sm.userData.offset) % sm.userData.dur;
      var st = phase / sm.userData.dur;
      if (st < 0.08 || st > 0.95) { sm.material.opacity = 0; return; }
      sm.position.x = sm.userData.x0 + Math.sin(phase * 1.6) * 0.12;
      sm.position.y = -0.3 + st * 2.1;
      sm.position.z = sm.userData.z0;
      sm.scale.setScalar(0.5 + st * 1.5);
      sm.material.opacity = 0.42 * Math.sin(st * Math.PI);
    });

    S.camera.position.x = 0.16 * Math.sin(t * 0.35) + 0.06 * Math.sin(t * 0.9);
    S.camera.position.y = 0.2 + 0.1 * Math.sin(t * 0.27);
    S.camera.position.z = 4.6 + 0.12 * Math.sin(t * 0.2);
    S.camera.lookAt(0, -0.05, 0);

    renderer.render(scene, S.camera);
    raf = requestAnimationFrame(tick);
  }

  function ensureRenderer() {
    if (renderer) return true;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x070709, 1);
    return true;
  }

  function stop(silent) {
    if (!currentCard && !renderer) return;
    currentCard = null;
    canvas.classList.remove('on');
    cancelAnimationFrame(raf); raf = 0;
    var token = ++stopToken;
    var doDispose = function () {
      if (token !== stopToken) return;
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      scene = null; S = null;
    };
    if (silent) doDispose(); else setTimeout(doDispose, 380);
  }

  function play(card, stone) {
    if (!hasWebGL) return false;
    if (!ensureRenderer()) return false;
    if (currentCard === card && renderer) {
      resetState(S);
      animStarted = false;
      cancelAnimationFrame(raf); raf = 0;
      canvas.classList.add('on');
      raf = requestAnimationFrame(tick);
      return true;
    }
    stop(true);
    currentCard = card; currentStone = stone;
    var mini = card.querySelector('.mini');
    mini.appendChild(canvas);
    var w = mini.clientWidth || 300, h = mini.clientHeight || 300;
    renderer.setSize(w, h, false);
    ensureScene(stone);
    resetState(S);
    animStarted = false;
    canvas.classList.add('on');
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
    return true;
  }

  // warm up renderer + shaders during page load so first click is instant
  if (hasWebGL) {
    if (ensureRenderer()) {
      var warmStone = { id: '0005', glow: '#39ff88' };
      ensureScene(warmStone);
      resetState(S);
      try { renderer.render(scene, S.camera); } catch (e) {}
    }
  }

  window.Split3D = { play: play, stop: stop, available: hasWebGL };
  window.__S3D = { get scene() { return scene; }, get S() { return S; }, get renderer() { return renderer; } };
})();