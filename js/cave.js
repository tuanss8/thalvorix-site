// Crystal Cave background engine — one canvas, a different cinematic theme per page.
// Themes: cave (home), collection, how, whitelist, xcampaign, faq.
// Lightweight, pauses when the tab is hidden, one static frame for reduced motion.
(function () {
  var canvas = document.getElementById('caveBg');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var themeName = canvas.getAttribute('data-theme') || 'cave';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, raf = null, t = 0;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function rand(a, b) { return a + Math.random() * (b - a); }

  // Soft radial glow spot (reused by every theme).
  function glowSpot(x, y, r, hue, a) {
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(' + hue + ',' + a + ')');
    grad.addColorStop(1, 'rgba(' + hue + ',0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  var themes = {};

  // CAVE (home) — drifting crystal glow + rising embers + fog.
  themes.cave = (function () {
    var glows = [
      { x: 0.22, y: 0.28, r: 0.42, hue: '255,183,77',  a: 0.10, ph: 0 },
      { x: 0.78, y: 0.68, r: 0.48, hue: '140,160,255', a: 0.08, ph: 2 },
      { x: 0.60, y: 0.12, r: 0.34, hue: '255,120,60',  a: 0.06, ph: 4 }
    ];
    var fogs = [
      { x: 0.30, y: 0.75, r: 0.55, a: 0.05, vx: 0.00010 },
      { x: 0.70, y: 0.25, r: 0.60, a: 0.04, vx: -0.00008 }
    ];
    var parts = [];
    function reset(p, init) {
      p.x = Math.random() * W;
      p.y = init ? Math.random() * H : H + 10;
      p.r = 0.6 + Math.random() * 2.2;
      p.vy = -(0.08 + Math.random() * 0.35);
      p.vx = (Math.random() - 0.5) * 0.12;
      p.a = 0.15 + Math.random() * 0.55;
      p.tw = Math.random() * Math.PI * 2;
      p.ts = 0.004 + Math.random() * 0.012;
      p.warm = Math.random() < 0.55;
      return p;
    }
    function setup() { parts = []; for (var i = 0; i < 70; i++) parts.push(reset({}, true)); }
    function draw() {
      var i, g, f, p, gx, gy, gr, alpha, col;
      for (i = 0; i < glows.length; i++) {
        g = glows[i];
        gx = (g.x + Math.sin(t * 0.0006 + g.ph) * 0.03) * W;
        gy = (g.y + Math.cos(t * 0.0005 + g.ph) * 0.02) * H;
        gr = g.r * Math.max(W, H) * (1 + Math.sin(t * 0.001 + g.ph) * 0.05);
        glowSpot(gx, gy, gr, g.hue, g.a);
      }
      for (i = 0; i < fogs.length; i++) {
        f = fogs[i];
        f.x += f.vx;
        if (f.x > 1.3) f.x = -0.3;
        if (f.x < -0.3) f.x = 1.3;
        glowSpot(f.x * W, f.y * H, f.r * Math.max(W, H), '200,210,255', f.a);
      }
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.x += p.vx; p.y += p.vy; p.tw += p.ts;
        if (p.y < -12 || p.x < -12 || p.x > W + 12) reset(p, false);
        alpha = p.a * (0.55 + 0.45 * Math.sin(p.tw));
        col = p.warm ? '255,190,90' : '220,230,255';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + col + ',' + alpha.toFixed(3) + ')';
        ctx.fill();
        if (p.r > 1.8) glowSpot(p.x, p.y, p.r * 4, col, alpha * 0.35);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // COLLECTION — Crystal Drift: glowing crystal shards floating up, glinting.
  themes.collection = (function () {
    var COLORS = ['255,255,255', '255,200,110', '182,120,255', '57,255,136', '150,180,255'];
    var shards = [];
    function setup() {
      shards = [];
      for (var i = 0; i < 36; i++) {
        shards.push({
          x: Math.random() * W, y: Math.random() * H,
          s: rand(4, 14), rot: rand(0, Math.PI * 2), vr: rand(-0.002, 0.002),
          vy: -(0.05 + Math.random() * 0.25), vx: rand(-0.08, 0.08),
          col: COLORS[i % COLORS.length], a: rand(0.15, 0.5),
          glint: rand(0, Math.PI * 2), gs: rand(0.004, 0.012)
        });
      }
    }
    function draw() {
      glowSpot(W * 0.5, H * 0.4, Math.max(W, H) * 0.35, '255,200,110', 0.05);
      var i, s, alpha;
      for (i = 0; i < shards.length; i++) {
        s = shards[i];
        s.x += s.vx; s.y += s.vy; s.rot += s.vr; s.glint += s.gs;
        if (s.y < -20) { s.y = H + 20; s.x = Math.random() * W; }
        if (s.x < -20) s.x = W + 20;
        if (s.x > W + 20) s.x = -20;
        alpha = s.a * (0.6 + 0.4 * Math.sin(s.glint));
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(0, -s.s); ctx.lineTo(s.s * 0.6, 0); ctx.lineTo(0, s.s); ctx.lineTo(-s.s * 0.6, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + s.col + ',' + (alpha * 0.5).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(' + s.col + ',' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
    }
    return { setup: setup, draw: draw };
  })();

  // HOW IT WORKS — Flow of Light: warm particles streaming left to right in wavy lanes.
  themes.how = (function () {
    var parts = [];
    function setup() {
      parts = [];
      for (var i = 0; i < 80; i++) {
        parts.push({
          x: Math.random() * W, lane: Math.random() * H,
          amp: rand(6, 26), freq: rand(0.001, 0.004), ph: rand(0, Math.PI * 2),
          sp: rand(0.2, 0.9), r: rand(0.8, 2.4), a: rand(0.2, 0.6)
        });
      }
    }
    function draw() {
      glowSpot(W * 0.5, H * 0.5, Math.max(W, H) * 0.4, '255,190,90', 0.05);
      var i, p, y;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.x += p.sp;
        if (p.x > W + 10) { p.x = -10; p.lane = Math.random() * H; }
        y = p.lane + Math.sin(p.x * p.freq + p.ph) * p.amp;
        ctx.beginPath();
        ctx.arc(p.x, y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,200,110,' + p.a.toFixed(3) + ')';
        ctx.fill();
      }
    }
    return { setup: setup, draw: draw };
  })();

  // WHITELIST — Network Pulse: constellation nodes, faint links, gold pulses travelling.
  themes.whitelist = (function () {
    var nodes = [], links = [], pulses = [];
    function build() {
      nodes = [];
      var n = 22, i, a, b, dx, dy;
      for (i = 0; i < n; i++) {
        nodes.push({ x: rand(W * 0.05, W * 0.95), y: rand(H * 0.08, H * 0.92), r: rand(1.2, 2.4), tw: rand(0, Math.PI * 2), ts: rand(0.004, 0.01) });
      }
      links = [];
      var maxD = Math.max(W, H) * 0.28;
      for (a = 0; a < n; a++) for (b = a + 1; b < n; b++) {
        dx = nodes[a].x - nodes[b].x; dy = nodes[a].y - nodes[b].y;
        if (dx * dx + dy * dy < maxD * maxD) links.push([a, b]);
      }
      pulses = [];
      for (i = 0; i < 6 && links.length; i++) {
        pulses.push({ l: links[Math.floor(Math.random() * links.length)], t: Math.random(), sp: rand(0.004, 0.010) });
      }
    }
    function setup() { build(); }
    function draw() {
      var i, a, b, p, x, y, alpha;
      ctx.lineWidth = 1;
      for (i = 0; i < links.length; i++) {
        a = nodes[links[i][0]]; b = nodes[links[i][1]];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(140,170,255,0.10)'; ctx.stroke();
      }
      for (i = 0; i < nodes.length; i++) {
        var nd = nodes[i];
        nd.tw += nd.ts;
        alpha = 0.35 + 0.35 * Math.sin(nd.tw);
        ctx.beginPath(); ctx.arc(nd.x, nd.y, nd.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(170,200,255,' + alpha.toFixed(3) + ')'; ctx.fill();
      }
      for (i = 0; i < pulses.length; i++) {
        p = pulses[i];
        p.t += p.sp;
        if (p.t >= 1) {
          p.l = links.length ? links[Math.floor(Math.random() * links.length)] : [0, 0];
          p.t = 0;
        }
        a = nodes[p.l[0]]; b = nodes[p.l[1]];
        if (!a || !b) continue;
        x = a.x + (b.x - a.x) * p.t; y = a.y + (b.y - a.y) * p.t;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,200,110,0.9)'; ctx.fill();
        glowSpot(x, y, 12, '255,200,110', 0.35);
      }
    }
    return { setup: setup, draw: draw, onResize: build };
  })();

  // X CAMPAIGN — Signal Rings: expanding broadcast ripples from a few centres.
  themes.xcampaign = (function () {
    var centers = [], rings = [];
    function setup() {
      centers = [{ x: 0.25, y: 0.35 }, { x: 0.72, y: 0.60 }, { x: 0.55, y: 0.18 }];
      rings = [];
      for (var i = 0; i < centers.length; i++) {
        rings.push({ c: i, r: rand(0, 120), max: rand(220, 380), sp: rand(0.5, 1.0) });
        rings.push({ c: i, r: rand(120, 240), max: rand(220, 380), sp: rand(0.5, 1.0) });
      }
    }
    function draw() {
      var i, rg, cx, cy, alpha;
      for (i = 0; i < rings.length; i++) {
        rg = rings[i];
        rg.r += rg.sp;
        if (rg.r > rg.max) { rg.r = 0; rg.max = rand(220, 380); }
        cx = centers[rg.c].x * W; cy = centers[rg.c].y * H;
        alpha = 0.28 * (1 - rg.r / rg.max);
        ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,200,110,' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (i = 0; i < centers.length; i++) {
        glowSpot(centers[i].x * W, centers[i].y * H, 26, '255,200,110', 0.25);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // FAQ — Lantern Rise: soft glowing orbs rising slowly, swaying gently.
  themes.faq = (function () {
    var orbs = [];
    function setup() {
      orbs = [];
      for (var i = 0; i < 28; i++) {
        orbs.push({
          x: Math.random() * W, y: Math.random() * H,
          r: rand(3, 9), vy: -(0.10 + Math.random() * 0.25),
          ph: rand(0, Math.PI * 2), bob: rand(0.002, 0.006), amp: rand(8, 26),
          a: rand(0.15, 0.4)
        });
      }
    }
    function draw() {
      glowSpot(W * 0.5, H * 0.3, Math.max(W, H) * 0.35, '255,190,120', 0.05);
      var i, o, x;
      for (i = 0; i < orbs.length; i++) {
        o = orbs[i];
        o.y += o.vy;
        o.ph += o.bob;
        if (o.y < -20) { o.y = H + 20; o.x = Math.random() * W; }
        x = o.x + Math.sin(o.ph) * o.amp;
        glowSpot(x, o.y, o.r * 4, '255,190,120', o.a);
        ctx.beginPath(); ctx.arc(x, o.y, o.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,220,160,' + (o.a + 0.25).toFixed(3) + ')'; ctx.fill();
      }
    }
    return { setup: setup, draw: draw };
  })();

  // ---- engine ----
  var theme = themes[themeName] || themes.cave;

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (theme.onResize) theme.onResize();
  }
  resize();
  theme.setup();
  window.addEventListener('resize', resize);

  function loop() {
    t += 1;
    ctx.clearRect(0, 0, W, H);
    theme.draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if (reduced) { loop(); stop(); } else { start(); } // one static frame if reduced motion
})();
