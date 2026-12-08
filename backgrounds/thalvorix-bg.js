(function(){
  "use strict";

  const SCENE_CONFIG = {
    collection: {
      img: "backgrounds/bg_collection.webp",
      colors: ["#c084fc", "#34d399", "#fbbf24", "#e879f9"],
      fogColor: [110, 95, 145],
      fogAlpha: 0.14,
      particleCount: 55,
      mode: "crystals",
      blooms: [
        { x: 0.18, y: 0.68, r: 0.24, c: "rgba(168,85,247,0.22)", spd: 0.9, ph: 0.0 },
        { x: 0.34, y: 0.78, r: 0.20, c: "rgba(52,211,153,0.22)", spd: 1.15, ph: 1.8 },
        { x: 0.73, y: 0.24, r: 0.18, c: "rgba(52,211,153,0.20)", spd: 1.0, ph: 3.1 },
        { x: 0.86, y: 0.82, r: 0.20, c: "rgba(251,191,36,0.22)", spd: 0.85, ph: 4.5 },
        { x: 0.24, y: 0.22, r: 0.19, c: "rgba(192,132,252,0.20)", spd: 1.25, ph: 2.2 },
      ],
      driftSpeed: 0.22,
    },
    how_it_works: {
      img: "backgrounds/bg_how_it_works.webp",
      colors: ["#ffffff", "#e2e8f0", "#fef3c7", "#cbd5e1"],
      fogColor: [155, 175, 195],
      fogAlpha: 0.13,
      particleCount: 65,
      mode: "godrays",
      blooms: [
        { x: 0.20, y: 0.62, r: 0.26, c: "rgba(255,248,230,0.22)", spd: 0.75, ph: 0.4 },
        { x: 0.56, y: 0.16, r: 0.28, c: "rgba(210,230,255,0.16)", spd: 0.6, ph: 2.0 },
      ],
      driftSpeed: 0.18,
    },
    whitelist: {
      img: "backgrounds/bg_whitelist.webp",
      colors: ["#ff9f43", "#ff6b1a", "#ffd166", "#fff1c1"],
      fogColor: [165, 85, 35],
      fogAlpha: 0.12,
      particleCount: 72,
      mode: "embers",
      blooms: [
        { x: 0.15, y: 0.50, r: 0.26, c: "rgba(255,120,30,0.24)", spd: 1.3, ph: 0.2 },
        { x: 0.85, y: 0.52, r: 0.26, c: "rgba(255,140,35,0.24)", spd: 1.15, ph: 2.4 },
        { x: 0.22, y: 0.78, r: 0.22, c: "rgba(255,185,60,0.20)", spd: 1.45, ph: 4.1 },
        { x: 0.78, y: 0.78, r: 0.22, c: "rgba(255,110,25,0.20)", spd: 1.05, ph: 1.3 },
      ],
      driftSpeed: 0.24,
    },
    x_campaign: {
      img: "backgrounds/bg_x_campaign.webp",
      colors: ["#38bdf8", "#34d399", "#fbbf24", "#7dd3fc"],
      fogColor: [60, 130, 155],
      fogAlpha: 0.12,
      particleCount: 80,
      mode: "electric",
      blooms: [
        { x: 0.15, y: 0.56, r: 0.24, c: "rgba(56,189,248,0.24)", spd: 2.1, ph: 0.0 },
        { x: 0.19, y: 0.44, r: 0.18, c: "rgba(251,191,36,0.22)", spd: 2.6, ph: 1.4 },
        { x: 0.84, y: 0.36, r: 0.24, c: "rgba(52,211,153,0.26)", spd: 1.9, ph: 2.7 },
        { x: 0.72, y: 0.78, r: 0.20, c: "rgba(251,191,36,0.22)", spd: 2.4, ph: 3.9 },
        { x: 0.86, y: 0.72, r: 0.20, c: "rgba(56,189,248,0.22)", spd: 2.2, ph: 5.1 },
      ],
      driftSpeed: 0.26,
    },
    faq: {
      img: "backgrounds/bg_faq.webp",
      colors: ["#c084fc", "#67e8f9", "#e0e7ff", "#a78bfa"],
      fogColor: [95, 115, 155],
      fogAlpha: 0.16,
      particleCount: 48,
      mode: "pool",
      blooms: [
        { x: 0.20, y: 0.72, r: 0.22, c: "rgba(192,132,252,0.22)", spd: 0.8, ph: 0.5 },
        { x: 0.84, y: 0.74, r: 0.22, c: "rgba(103,232,249,0.20)", spd: 0.9, ph: 2.6 },
        { x: 0.19, y: 0.20, r: 0.18, c: "rgba(192,132,252,0.18)", spd: 0.7, ph: 4.0 },
        { x: 0.84, y: 0.22, r: 0.18, c: "rgba(147,197,253,0.18)", spd: 0.85, ph: 1.7 },
      ],
      driftSpeed: 0.15,
    },
  };

  function createEngine(options){
    const opts = options || {};
    const container = opts.container || document.body;
    const inlineMap = opts.inlineImages || window.THALVORIX_BG_INLINE || null;
    const basePath = opts.basePath || "";
    let currentKey = opts.scene || "whitelist";
    if (!SCENE_CONFIG[currentKey]) currentKey = "whitelist";

    // Create fixed backdrop stage behind all page content
    const stage = document.createElement("div");
    stage.className = "thalvorix-bg-stage";
    stage.style.cssText = [
      "position:fixed", "inset:0", "z-index:-1", "overflow:hidden",
      "background:#050507", "pointer-events:none"
    ].join(";");

    const imgWrap = document.createElement("div");
    imgWrap.style.cssText = "position:absolute;inset:-6%;will-change:transform;";

    const imgA = document.createElement("img");
    const imgB = document.createElement("img");
    [imgA, imgB].forEach(im => {
      im.alt = "";
      im.decoding = "async";
      im.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.1s ease;filter:brightness(0.86) contrast(1.06);";
    });
    imgWrap.appendChild(imgA);
    imgWrap.appendChild(imgB);

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:screen;";

    const vignette = document.createElement("div");
    vignette.style.cssText = "position:absolute;inset:0;background:radial-gradient(ellipse 68% 66% at 50% 48%, rgba(5,5,8,0.52) 0%, rgba(5,5,8,0.28) 52%, rgba(5,5,8,0.72) 100%);";

    stage.appendChild(imgWrap);
    stage.appendChild(canvas);
    stage.appendChild(vignette);

    if (container === document.body) {
      document.body.insertBefore(stage, document.body.firstChild);
    } else {
      stage.style.position = "absolute";
      container.insertBefore(stage, container.firstChild);
    }

    const ctx = canvas.getContext("2d");
    let W = 1280, H = 720, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let particles = [];
    let fogs = [];
    let ripples = [];
    let mouseX = 0, mouseY = 0, smoothX = 0, smoothY = 0;
    let activeImg = imgA, standbyImg = imgB;

    function resolveSrc(key){
      if (inlineMap && inlineMap[key]) return inlineMap[key];
      return basePath + SCENE_CONFIG[key].img;
    }

    function resize(){
      const rect = stage.getBoundingClientRect();
      W = Math.max(320, Math.floor(rect.width));
      H = Math.max(320, Math.floor(rect.height));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedScene(key){
      const cfg = SCENE_CONFIG[key];
      particles = [];
      for (let i = 0; i < cfg.particleCount; i++){
        const color = cfg.colors[i % cfg.colors.length];
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.1 + Math.random() * (cfg.mode === "embers" || cfg.mode === "electric" ? 2.6 : 2.1),
          vx: (Math.random() - 0.5) * (cfg.mode === "electric" ? 24 : 12),
          vy: -(6 + Math.random() * (cfg.mode === "embers" ? 32 : cfg.mode === "electric" ? 28 : 16)),
          ph: Math.random() * Math.PI * 2,
          twinkle: 1.2 + Math.random() * 2.5,
          color,
        });
      }
      fogs = [];
      for (let i = 0; i < 7; i++){
        fogs.push({
          x: Math.random() * W,
          y: H * (0.25 + Math.random() * 0.65),
          rx: W * (0.22 + Math.random() * 0.24),
          ry: H * (0.14 + Math.random() * 0.16),
          vx: (i % 2 === 0 ? 1 : -1) * (5 + Math.random() * 10),
          ph: Math.random() * Math.PI * 2,
        });
      }
      ripples = [];
      for (let i = 0; i < 9; i++){
        ripples.push({
          x: W * (0.12 + Math.random() * 0.76),
          y: H * (0.80 + Math.random() * 0.18),
          w: 70 + Math.random() * 160,
          spd: 0.7 + Math.random() * 0.9,
          ph: Math.random() * Math.PI * 2,
          c: i % 2 === 0 ? "rgba(192,132,252,0.16)" : "rgba(103,232,249,0.16)",
        });
      }
    }

    function setScene(key){
      if (!SCENE_CONFIG[key]) return;
      currentKey = key;
      const src = resolveSrc(key);
      standbyImg.src = src;
      standbyImg.onload = () => {
        standbyImg.style.opacity = "1";
        activeImg.style.opacity = "0";
        const tmp = activeImg; activeImg = standbyImg; standbyImg = tmp;
      };
      if (standbyImg.complete && standbyImg.naturalWidth) {
        standbyImg.style.opacity = "1";
        activeImg.style.opacity = "0";
        const tmp = activeImg; activeImg = standbyImg; standbyImg = tmp;
      }
      seedScene(key);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", e => {
      mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });

    resize();
    setScene(currentKey);

    let lastTs = performance.now();
    function frame(ts){
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const t = ts / 1000;
      const cfg = SCENE_CONFIG[currentKey];

      // 1. Slow cinematic camera drift + smooth mouse parallax
      smoothX += (mouseX - smoothX) * 0.04;
      smoothY += (mouseY - smoothY) * 0.04;
      const driftX = Math.sin(t * cfg.driftSpeed) * 1.4 - smoothX * 1.6;
      const driftY = Math.cos(t * cfg.driftSpeed * 0.75) * 1.0 - smoothY * 1.2;
      const zoom = 1.055 + 0.032 * (0.5 + 0.5 * Math.sin(t * cfg.driftSpeed * 0.65));
      imgWrap.style.transform = `translate3d(${driftX.toFixed(2)}%, ${driftY.toFixed(2)}%, 0) scale(${zoom.toFixed(4)})`;

      // 2. Clear atmospheric canvas
      ctx.clearRect(0, 0, W, H);

      // 3. Rhythmic glowing crystal/magma/rift blooms
      for (const b of cfg.blooms){
        const pulse = 0.55 + 0.45 * Math.sin(t * b.spd + b.ph);
        const flicker = cfg.mode === "electric" ? (0.82 + 0.18 * Math.sin(t * 14 + b.ph * 3)) : 1;
        const bx = (b.x + driftX * 0.008) * W;
        const by = (b.y + driftY * 0.008) * H;
        const br = b.r * Math.max(W, H) * (0.92 + 0.14 * pulse);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, b.c);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = pulse * flicker;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Scene-specific cinematic layers
      if (cfg.mode === "godrays"){
        // Volumetric light shafts streaming diagonally from upper cavern opening
        ctx.save();
        for (let i = 0; i < 4; i++){
          const sway = Math.sin(t * 0.35 + i * 1.4) * 34;
          const xTop = W * (0.48 + i * 0.055) + sway * 0.35;
          const xBot = W * (0.20 + i * 0.12) + sway;
          const rw = W * (0.045 + (i % 2) * 0.035);
          const alpha = 0.06 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.6 + i * 2.1));
          const grad = ctx.createLinearGradient(xTop, 0, xBot, H * 0.92);
          grad.addColorStop(0, `rgba(220,238,255,${(alpha * 1.5).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(210,225,245,${alpha.toFixed(3)})`);
          grad.addColorStop(1, "rgba(210,225,245,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(xTop - rw * 0.4, 0);
          ctx.lineTo(xTop + rw * 0.4, 0);
          ctx.lineTo(xBot + rw * 1.5, H);
          ctx.lineTo(xBot - rw * 1.5, H);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (cfg.mode === "pool"){
        // Gentle subterranean water caustics & shimmering reflections at bottom
        ctx.save();
        for (const rp of ripples){
          const shift = Math.sin(t * rp.spd + rp.ph) * 28;
          const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * rp.spd * 1.3 + rp.ph));
          ctx.globalAlpha = alpha;
          const rg = ctx.createRadialGradient(rp.x + shift, rp.y, 2, rp.x + shift, rp.y, rp.w);
          rg.addColorStop(0, rp.c);
          rg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(rp.x + shift, rp.y, rp.w, 6 + 3 * Math.sin(t + rp.ph), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (cfg.mode === "electric"){
        // Subtle electric arc flashes along left & right energy rifts
        ctx.save();
        for (let side = 0; side < 2; side++){
          const pulse = Math.pow(Math.max(0, Math.sin(t * 2.3 + side * 3.14)), 6);
          if (pulse > 0.08){
            ctx.strokeStyle = side === 0 ? "rgba(125,211,252,0.55)" : "rgba(52,211,153,0.55)";
            ctx.lineWidth = 1.6;
            ctx.shadowColor = side === 0 ? "#38bdf8" : "#34d399";
            ctx.shadowBlur = 14;
            ctx.globalAlpha = pulse * 0.75;
            ctx.beginPath();
            let px = W * (side === 0 ? 0.14 : 0.85);
            let py = H * (side === 0 ? 0.38 : 0.28);
            ctx.moveTo(px, py);
            for (let s = 0; s < 6; s++){
              px += (side === 0 ? 1 : -1) * (10 + Math.sin(t * 19 + s * 4) * 14);
              py += H * 0.065;
              ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 5. Drifting volumetric cave mist / fog
      const [fr, fg, fb] = cfg.fogColor;
      for (const f of fogs){
        f.x += f.vx * dt;
        if (f.x - f.rx > W) f.x = -f.rx;
        if (f.x + f.rx < 0) f.x = W + f.rx;
        const fy = f.y + Math.sin(t * 0.35 + f.ph) * 16;
        const a = cfg.fogAlpha * (0.7 + 0.3 * Math.sin(t * 0.45 + f.ph));
        const g = ctx.createRadialGradient(f.x, fy, 0, f.x, fy, f.rx);
        g.addColorStop(0, `rgba(${fr},${fg},${fb},${a.toFixed(3)})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(f.x, fy, f.rx, f.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Floating glowing dust / embers / crystal sparks
      for (const pt of particles){
        pt.x += (pt.vx + Math.sin(t * 0.9 + pt.ph) * 10) * dt;
        pt.y += pt.vy * dt;
        if (pt.y < -12) { pt.y = H + 12; pt.x = Math.random() * W; }
        if (pt.x < -12) pt.x = W + 12;
        if (pt.x > W + 12) pt.x = -12;

        const alpha = 0.25 + 0.72 * (0.5 + 0.5 * Math.sin(t * pt.twinkle + pt.ph));
        const glowR = pt.r * 3.4;
        const pg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowR);
        pg.addColorStop(0, "#ffffff");
        pg.addColorStop(0.38, pt.color);
        pg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
    return { setScene, stage };
  }

  window.ThalvorixBG = { create: createEngine, scenes: Object.keys(SCENE_CONFIG) };

  // Auto-init if loaded via <script src="backgrounds/thalvorix-bg.js" data-scene="whitelist"></script>
  const curScript = document.currentScript;
  if (curScript && curScript.dataset && curScript.dataset.scene) {
    const start = () => createEngine({
      scene: curScript.dataset.scene,
      basePath: curScript.dataset.basePath || "",
    });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
