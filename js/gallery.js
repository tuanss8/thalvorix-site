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

/* ================= GALLERY (Dark Pixel — clean crossfade + scale, no 2D cut) ================= */
const gallery = document.getElementById('gallery');

STONES.forEach(stone => {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.id = stone.id;
  card.dataset.crystal = stone.crystal;
  card.style.setProperty('--glow', stone.glow);
  card.innerHTML = `
    <div class="mini" title="Tap to reveal / seal">
      <img class="face pub" src="assets/${stone.id}_public.webp" alt="${stone.name} — public stone face" loading="lazy">
      <img class="face priv" src="assets/${stone.id}_private.webp" alt="${stone.name} — private crystal face, blurred teaser" loading="lazy">
      <span class="state">PUBLIC</span>
      <span class="reveal-note">Revealed only to the holder</span>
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
  });
  card.querySelector('.view').addEventListener('click', e => {
    e.stopPropagation();
    openLb(stone);
  });
  gallery.appendChild(card);
});

/* ================= CRYSTAL CORE FILTER (no rarity — Name + Crystal Core only) ================= */
const coreFilter = document.getElementById('coreFilter');
if (coreFilter) {
  coreFilter.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    coreFilter.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const core = btn.dataset.core;
    gallery.querySelectorAll('.card').forEach(card => {
      card.classList.toggle('hidden', core !== 'All' && card.dataset.crystal !== core);
    });
  });
}

/* ================= LIGHTBOX ================= */
const lb = document.getElementById('lightbox');
function openLb(stone) {
  document.getElementById('lbPub').src = 'assets/' + stone.id + '_public.webp';
  document.getElementById('lbPriv').src = 'assets/' + stone.id + '_private.webp';
  document.getElementById('lbName').textContent = stone.name;
  document.getElementById('lbMeta').textContent = 'Crystal core: ' + stone.crystal;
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
