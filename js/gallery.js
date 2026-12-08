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
  card.style.setProperty('--glow', stone.glow);
  card.innerHTML = `
    <div class="mini" title="Tap to view">
      <img class="face pub" src="assets/${stone.id}_public.webp" alt="${stone.name} — public stone face" loading="lazy">
    </div>
    <div class="body">
      <div class="top-row">
        <h3>${stone.name}</h3>
      </div>
      <div class="crystal">Crystal core: ${stone.crystal}</div>
      <div class="row">
        <span class="hint">Hidden crystal core — revealed only to the holder</span>
        <button class="view" type="button">View</button>
      </div>
    </div>`;
  const mini = card.querySelector('.mini');
  mini.addEventListener('click', () => openLb(stone));
  card.querySelector('.view').addEventListener('click', e => {
    e.stopPropagation();
    openLb(stone);
  });
  gallery.appendChild(card);
});

/* ================= LIGHTBOX ================= */
const lb = document.getElementById('lightbox');
function openLb(stone) {
  document.getElementById('lbPub').src = 'assets/' + stone.id + '_public.webp';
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
