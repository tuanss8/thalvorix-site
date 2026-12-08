// Crystal Cave — cinematic living background for THALVORIX GEODE.
// Slow drifting crystal glow + rising ember/dust particles + faint fog.
// Lightweight: one fixed canvas, ~70 particles, pauses when the tab is hidden,
// and renders a single static frame when the user prefers reduced motion.
(function () {
  var canvas = document.getElementById('caveBg');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, raf = null, t = 0;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Large soft crystal glow spots, drifting and breathing very slowly.
  var glows = [
    { x: 0.22, y: 0.28, r: 0.42, hue: '255,183,77',  a: 0.10, ph: 0 }, // warm gold
    { x: 0.78, y: 0.68, r: 0.48, hue: '140,160,255', a: 0.08, ph: 2 }, // cool crystal blue
    { x: 0.60, y: 0.12, r: 0.34, hue: '255,120,60',  a: 0.06, ph: 4 }  // ember orange
  ];
  // Very faint wide fog blobs drifting sideways.
  var fogs = [
    { x: 0.30, y: 0.75, r: 0.55, a: 0.05, vx: 0.00010 },
    { x: 0.70, y: 0.25, r: 0.60, a: 0.04, vx: -0.00008 }
  ];
  // Ember + dust particles rising slowly, twinkling gently.
  var N = 70, parts = [];
  function reset(p, init) {
    p.x = Math.random() * W;
    p.y = init ? Math.random() * H : H + 10;
    p.r = 0.6 + Math.random() * 2.2;
    p.vy = -(0.08 + Math.random() * 0.35);  // slow rise
    p.vx = (Math.random() - 0.5) * 0.12;    // slight sideways drift
    p.a = 0.15 + Math.random() * 0.55;      // base alpha
    p.tw = Math.random() * Math.PI * 2;     // twinkle phase
    p.ts = 0.004 + Math.random() * 0.012;   // twinkle speed
    p.warm = Math.random() < 0.55;          // warm ember vs cool dust
    return p;
  }
  for (var i = 0; i < N; i++) parts.push(reset({}, true));

  function draw() {
    t += 1;
    ctx.clearRect(0, 0, W, H);
    var i, g, f, p, gx, gy, gr, grad, fx, fy, fr, alpha, col;

    // Glow spots.
    for (i = 0; i < glows.length; i++) {
      g = glows[i];
      gx = (g.x + Math.sin(t * 0.0006 + g.ph) * 0.03) * W;
      gy = (g.y + Math.cos(t * 0.0005 + g.ph) * 0.02) * H;
      gr = g.r * Math.max(W, H) * (1 + Math.sin(t * 0.001 + g.ph) * 0.05);
      grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, 'rgba(' + g.hue + ',' + g.a + ')');
      grad.addColorStop(1, 'rgba(' + g.hue + ',0)');
      ctx.fillStyle = grad;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // Fog blobs.
    for (i = 0; i < fogs.length; i++) {
      f = fogs[i];
      f.x += f.vx;
      if (f.x > 1.3) f.x = -0.3;
      if (f.x < -0.3) f.x = 1.3;
      fx = f.x * W; fy = f.y * H; fr = f.r * Math.max(W, H);
      grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      grad.addColorStop(0, 'rgba(200,210,255,' + f.a + ')');
      grad.addColorStop(1, 'rgba(200,210,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    }
    // Particles.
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
      if (p.r > 1.8) {
        grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        grad.addColorStop(0, 'rgba(' + col + ',' + (alpha * 0.35).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    raf = requestAnimationFrame(draw);
  }
  function start() { if (!raf) raf = requestAnimationFrame(draw); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if (reduced) { draw(); stop(); } else { start(); } // one static frame if reduced motion
})();
