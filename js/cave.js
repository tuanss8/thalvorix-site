// Cinematic background engine — HIGH GRAPHICS, one canvas, a different theme per page.
// No hard shapes, no cartoon outlines: everything is soft light (bokeh / glow / fog)
// blended additively like real light, plus a film vignette. Themes: cave (home),
// collection, how, whitelist, xcampaign, faq. Lightweight, pauses when the tab is
// hidden, one static frame for reduced motion. The canvas sits BEHIND all content.
(function () {
  var canvas = document.getElementById('caveBg');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var themeName = canvas.getAttribute('data-theme') || 'cave';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, raf = null, t = 0;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function rand(a, b) { return a + Math.random() * (b - a); }

  // Soft light: radial gradient, bright core fading to transparent (bokeh / glow).
  // Drawn with additive ('lighter') blending so overlapping lights bloom like real light.
  function light(x, y, r, hue, a) {
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(' + hue + ',' + a + ')');
    grad.addColorStop(0.4, 'rgba(' + hue + ',' + (a * 0.5).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(' + hue + ',0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Film vignette: darkens the edges so the centre (content) pops. Cinematic frame.
  function vignette() {
    ctx.globalCompositeOperation = 'source-over';
    var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  var themes = {};

  // CAVE (home) — drifting crystal glow + rising ember bokeh + fog.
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
      p.r = rand(3, 11);
      p.vy = -(0.08 + Math.random() * 0.35);
      p.vx = (Math.random() - 0.5) * 0.12;
      p.a = rand(0.12, 0.45);
      p.tw = Math.random() * Math.PI * 2;
      p.ts = 0.004 + Math.random() * 0.012;
      p.warm = Math.random() < 0.55;
      return p;
    }
    function setup() { parts = []; for (var i = 0; i < 55; i++) parts.push(reset({}, true)); }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      var i, g, f, p, gx, gy, gr, alpha, col;
      for (i = 0; i < glows.length; i++) {
        g = glows[i];
        gx = (g.x + Math.sin(t * 0.0006 + g.ph) * 0.03) * W;
        gy = (g.y + Math.cos(t * 0.0005 + g.ph) * 0.02) * H;
        gr = g.r * Math.max(W, H) * (1 + Math.sin(t * 0.001 + g.ph) * 0.05);
        light(gx, gy, gr, g.hue, g.a);
      }
      for (i = 0; i < fogs.length; i++) {
        f = fogs[i];
        f.x += f.vx;
        if (f.x > 1.3) f.x = -0.3;
        if (f.x < -0.3) f.x = 1.3;
        light(f.x * W, f.y * H, f.r * Math.max(W, H), '200,210,255', f.a);
      }
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.x += p.vx; p.y += p.vy; p.tw += p.ts;
        if (p.y < -14 || p.x < -14 || p.x > W + 14) reset(p, false);
        alpha = p.a * (0.55 + 0.45 * Math.sin(p.tw));
        col = p.warm ? '255,190,90' : '220,230,255';
        light(p.x, p.y, p.r, col, alpha);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // COLLECTION — Crystal Bokeh: out-of-focus crystal lights drifting up, softly glowing.
  // (No hard diamond shapes — pure soft light, photographic depth of field.)
  themes.collection = (function () {
    var COLORS = ['255,255,255', '255,200,110', '182,120,255', '57,255,136', '150,180,255'];
    var orbs = [];
    function setup() {
      orbs = [];
      for (var i = 0; i < 34; i++) {
        orbs.push({
          x: Math.random() * W, y: Math.random() * H,
          r: rand(6, 26), vy: -(0.06 + Math.random() * 0.28), vx: rand(-0.08, 0.08),
          col: COLORS[i % COLORS.length], a: rand(0.10, 0.38),
          tw: rand(0, Math.PI * 2), ts: rand(0.003, 0.010)
        });
      }
    }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      light(W * 0.5, H * 0.4, Math.max(W, H) * 0.38, '255,200,110', 0.05);
      light(W * 0.15, H * 0.75, Math.max(W, H) * 0.30, '150,180,255', 0.05);
      var i, o, alpha;
      for (i = 0; i < orbs.length; i++) {
        o = orbs[i];
        o.x += o.vx; o.y += o.vy; o.tw += o.ts;
        if (o.y < -30) { o.y = H + 30; o.x = Math.random() * W; }
        if (o.x < -30) o.x = W + 30;
        if (o.x > W + 30) o.x = -30;
        alpha = o.a * (0.6 + 0.4 * Math.sin(o.tw));
        light(o.x, o.y, o.r, o.col, alpha);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // HOW IT WORKS — Light Stream: soft horizontal light trails flowing left to right.
  themes.how = (function () {
    var parts = [];
    function setup() {
      parts = [];
      for (var i = 0; i < 46; i++) {
        parts.push({
          x: Math.random() * W, lane: Math.random() * H,
          amp: rand(6, 26), freq: rand(0.001, 0.004), ph: rand(0, Math.PI * 2),
          sp: rand(0.25, 0.9), len: rand(18, 60), r: rand(2.5, 6), a: rand(0.10, 0.30)
        });
      }
    }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      light(W * 0.5, H * 0.5, Math.max(W, H) * 0.42, '255,190,90', 0.05);
      var i, p, y;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.x += p.sp;
        if (p.x - p.len > W + 10) { p.x = -p.len - 10; p.lane = Math.random() * H; }
        y = p.lane + Math.sin(p.x * p.freq + p.ph) * p.amp;
        // soft elongated trail: a stretched radial glow (no hard edge, no stroke)
        ctx.save();
        ctx.translate(p.x, y);
        ctx.scale(p.len / p.r, 1);
        var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r);
        grad.addColorStop(0, 'rgba(255,200,110,' + p.a.toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    return { setup: setup, draw: draw };
  })();

  // WHITELIST — Deep Scan: soft bokeh dust + a slow, wide light sweep (scanner feel).
  themes.whitelist = (function () {
    var dust = [], sweep = 0;
    function setup() {
      dust = [];
      for (var i = 0; i < 44; i++) {
        dust.push({
          x: Math.random() * W, y: Math.random() * H,
          r: rand(2, 8), vy: rand(-0.06, 0.06), vx: rand(-0.06, 0.06),
          a: rand(0.10, 0.32), tw: rand(0, Math.PI * 2), ts: rand(0.003, 0.009)
        });
      }
      sweep = -0.2;
    }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      // slow vertical sweep band (very soft, like a scanner passing over)
      sweep += 0.00045;
      if (sweep > 1.2) sweep = -0.2;
      var sx = sweep * W, bw = Math.max(W * 0.12, 120);
      var grad = ctx.createLinearGradient(sx - bw, 0, sx + bw, 0);
      grad.addColorStop(0, 'rgba(140,180,255,0)');
      grad.addColorStop(0.5, 'rgba(140,180,255,0.07)');
      grad.addColorStop(1, 'rgba(140,180,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - bw, 0, bw * 2, H);
      light(W * 0.5, H * 0.5, Math.max(W, H) * 0.35, '140,170,255', 0.05);
      var i, d, alpha;
      for (i = 0; i < dust.length; i++) {
        d = dust[i];
        d.x += d.vx; d.y += d.vy; d.tw += d.ts;
        if (d.y < -12) d.y = H + 12; if (d.y > H + 12) d.y = -12;
        if (d.x < -12) d.x = W + 12; if (d.x > W + 12) d.x = -12;
        alpha = d.a * (0.6 + 0.4 * Math.sin(d.tw));
        light(d.x, d.y, d.r, '180,205,255', alpha);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // X CAMPAIGN — Broadcast Pulse: soft glow centres breathing like a heartbeat of light.
  themes.xcampaign = (function () {
    var centres = [], motes = [];
    function setup() {
      centres = [
        { x: 0.25, y: 0.35, r: 0.20, ph: 0 }, { x: 0.72, y: 0.60, r: 0.24, ph: 2 }, { x: 0.55, y: 0.18, r: 0.16, ph: 4 }
      ];
      motes = [];
      for (var i = 0; i < 36; i++) {
        var c = centres[i % centres.length];
        motes.push({
          cx: c.x, cy: c.y, ang: rand(0, Math.PI * 2), dist: rand(30, 160),
          vr: rand(0.001, 0.004), r: rand(2, 7), a: rand(0.12, 0.35),
          tw: rand(0, Math.PI * 2), ts: rand(0.003, 0.010)
        });
      }
    }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      var i, c, m, alpha, px, py, pulse;
      for (i = 0; i < centres.length; i++) {
        c = centres[i];
        pulse = 1 + Math.sin(t * 0.008 + c.ph) * 0.18;
        light(c.x * W, c.y * H, c.r * Math.max(W, H) * pulse, '255,200,110', 0.10);
      }
      for (i = 0; i < motes.length; i++) {
        m = motes[i];
        m.ang += m.vr; m.tw += m.ts;
        m.dist += 0.12;
        if (m.dist > 220) { m.dist = rand(20, 50); m.ang = rand(0, Math.PI * 2); }
        px = m.cx * W + Math.cos(m.ang) * m.dist;
        py = m.cy * H + Math.sin(m.ang) * m.dist * 0.7;
        alpha = m.a * (0.6 + 0.4 * Math.sin(m.tw)) * (1 - m.dist / 240);
        if (alpha <= 0) continue;
        light(px, py, m.r, '255,210,130', alpha);
      }
    }
    return { setup: setup, draw: draw };
  })();

  // FAQ — Soft Lanterns: large soft glowing orbs rising slowly, swaying gently.
  themes.faq = (function () {
    var orbs = [];
    function setup() {
      orbs = [];
      for (var i = 0; i < 26; i++) {
        orbs.push({
          x: Math.random() * W, y: Math.random() * H,
          r: rand(10, 30), vy: -(0.10 + Math.random() * 0.25),
          ph: rand(0, Math.PI * 2), bob: rand(0.002, 0.006), amp: rand(8, 26),
          a: rand(0.08, 0.24)
        });
      }
    }
    function draw() {
      ctx.globalCompositeOperation = 'lighter';
      light(W * 0.5, H * 0.3, Math.max(W, H) * 0.35, '255,190,120', 0.05);
      var i, o, x;
      for (i = 0; i < orbs.length; i++) {
        o = orbs[i];
        o.y += o.vy;
        o.ph += o.bob;
        if (o.y < -40) { o.y = H + 40; o.x = Math.random() * W; }
        x = o.x + Math.sin(o.ph) * o.amp;
        light(x, o.y, o.r, '255,190,120', o.a);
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
    vignette();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if (reduced) { loop(); stop(); } else { start(); } // one static frame if reduced motion
})();
