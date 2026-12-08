const STONES = [
  { id:'0001', name:'Basalt / Quartz',         crystal:'Quartz',    glow:'#e8f2ff' },
  { id:'0002', name:'Granite / Quartz',        crystal:'Quartz',    glow:'#e8f2ff' },
  { id:'0003', name:'Obsidian / Quartz',       crystal:'Quartz',    glow:'#e8f2ff' },
  { id:'0004', name:'Meteorite / Quartz',      crystal:'Quartz',    glow:'#e8f2ff' },
  { id:'0005', name:'Basalt / Emerald',        crystal:'Emerald',      glow:'#39ff88' },
  { id:'0006', name:'Granite / Amethyst',      crystal:'Amethyst',      glow:'#b678ff' },
  { id:'0007', name:'Obsidian / Emerald',      crystal:'Emerald',      glow:'#39ff88' },
  { id:'0008', name:'Meteorite / Gold',        crystal:'Gold',      glow:'#ffd76a' },
  { id:'0009', name:'Basalt / Magma Core',     crystal:'Magma Core',      glow:'#ff5a1f' },
  { id:'0010', name:'Obsidian / Void Crystal', crystal:'Void Crystal', glow:'#a06bff' },
];

/* ================= GALLERY ================= */
const gallery = document.getElementById('gallery');

/* seeded particle helpers — same layout every load, different per stone */
function seeded(seed){ let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function emberDots(seed){
  const rnd = seeded(seed); let html = '';
  for (let i = 0; i < 30; i++){
    const down = i >= 20;
    const left = (38 + rnd() * 24).toFixed(1);
    const dx = (rnd() * 120 - 60).toFixed(0);
    const size = (2 + rnd() * 5).toFixed(1);
    const delay = (0.55 + rnd() * 0.5).toFixed(2);
    html += `<i class="${down ? 'down' : ''}" style="left:${left}%;--dx:${dx}px;width:${size}px;height:${size}px;animation-delay:${delay}s"></i>`;
  }
  return html;
}
function smokeWisps(seed){
  const rnd = seeded(seed * 7 + 3); let html = '';
  for (let i = 0; i < 5; i++){
    const left = (rnd() * 75).toFixed(0);
    const size = (120 + rnd() * 40).toFixed(0);
    const delay = (0.2 + rnd() * 0.7).toFixed(2);
    const rot = (rnd() * 24 - 12).toFixed(0);
    html += `<i style="left:${left}%;width:${size}px;height:${(size * 1.2).toFixed(0)}px;animation-delay:${delay}s;--rot:${rot}deg"></i>`;
  }
  return html;
}
function sparkles(seed){
  const rnd = seeded(seed * 13 + 5); let html = '';
  for (let i = 0; i < 5; i++){
    const left = (30 + rnd() * 40).toFixed(0);
    const top = (25 + rnd() * 45).toFixed(0);
    const delay = (0.8 + rnd() * 0.15).toFixed(2);
    html += `<i style="left:${left}%;top:${top}%;animation-delay:${delay}s"></i>`;
  }
  return html;
}

STONES.forEach(stone => {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.id = stone.id;
  card.style.setProperty('--glow', stone.glow);
  card.innerHTML = `
    <div class="mini" title="Tap to reveal / seal">
      <div class="aura"></div>
      <div class="priv-bloom"></div>
      <img class="face priv" src="assets/${stone.id}_private.webp" alt="${stone.name} — private crystal face" loading="lazy">
      <div class="slab slab-l"></div>
      <div class="slab slab-r"></div>
      <img class="face pub half-l" src="assets/${stone.id}_public.webp" alt="" loading="lazy">
      <img class="face pub half-r" src="assets/${stone.id}_public.webp" alt="${stone.name} — public stone face" loading="lazy">
      <svg class="cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <g class="depth" transform="translate(3,4)">
          <path d="M50,4 L49,18 L51,32 L49,46 L50,60 L51,74 L50,90"/>
          <path d="M50,32 L36,40 L28,52"/>
          <path d="M50,46 L64,54 L72,66"/>
          <path d="M50,18 L40,22 L32,26"/>
          <path d="M50,60 L38,68 L30,76"/>
          <path d="M50,74 L62,80 L70,86"/>
        </g>
        <g class="main"><path d="M50,4 L49,18 L51,32 L49,46 L50,60 L51,74 L50,90"/></g>
        <g class="branch">
          <path d="M50,32 L36,40 L28,52"/>
          <path d="M50,46 L64,54 L72,66"/>
          <path d="M50,18 L40,22 L32,26"/>
        </g>
        <g class="sub">
          <path d="M50,60 L38,68 L30,76"/>
          <path d="M50,74 L62,80 L70,86"/>
        </g>
        <path class="core" d="M50,4 L49,18 L51,32 L49,46 L50,60 L51,74 L50,90"/>
      </svg>
      <div class="flash"></div>
      <div class="smoke">${smokeWisps(parseInt(stone.id))}</div>
      <div class="embers">${emberDots(parseInt(stone.id))}</div>
      <div class="sparkles">${sparkles(parseInt(stone.id))}</div>
      <span class="tag">#${stone.id}</span>
      <span class="state">PUBLIC</span>
    </div>
    <div class="body">
      <div class="top-row">
        <h3>${stone.name}</h3>
      </div>
      <div class="crystal">Crystal core: ${stone.crystal}</div>
      <div class="row">
        <span class="hint">Tap stone to reveal</span>
        <button class="view" type="button">Dual view</button>
      </div>
    </div>`;
  const mini = card.querySelector('.mini');
  const state = card.querySelector('.state');
  mini.addEventListener('click', () => {
    card.classList.toggle('revealed');
    state.textContent = card.classList.contains('revealed') ? 'PRIVATE' : 'PUBLIC';
    syncSplit(card);
  });
  card.querySelector('.view').addEventListener('click', e => {
    e.stopPropagation();
    openLb(stone);
  });
  gallery.appendChild(card);
});

const cards = [...gallery.children];

/* Real 3D split (WebGL) — plays on top of the CSS split when available */
function syncSplit(card){
  if (!window.Split3D || !window.Split3D.available) return;
  const stone = STONES.find(s => s.id === card.dataset.id);
  if (!stone) return;
  if (card.classList.contains('revealed')) window.Split3D.play(card, stone);
  else window.Split3D.stop();
}

/* ================= LIGHTBOX ================= */
const lb = document.getElementById('lightbox');
function openLb(stone) {
  document.getElementById('lbPub').src = 'assets/' + stone.id + '_public.webp';
  document.getElementById('lbPriv').src = 'assets/' + stone.id + '_private.webp';
  document.getElementById('lbName').textContent = stone.name;
  document.getElementById('lbMeta').textContent = '#' + stone.id + ' · Crystal core: ' + stone.crystal;
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeLb() {
  lb.classList.remove('open');
  document.body.style.overflow = '';
}
document.getElementById('lbClose').addEventListener('click', closeLb);
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); });
