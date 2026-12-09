/* ================= WHITELIST CHECKER ================= */
/* One row per requirement (OpenVault-style). Each met requirement earns 1 free
   mint — total = number of requirements met, max 4 (one per requirement, 4
   requirements total). Bitcoin OG (free): verified bc1q (>= 5 mainnet txs before
   snapshot) or bc1p (Ordinals/Runes/BRC-20/RGB activity). NO minimum BTC balance.
   RGBStone holder + UNSEEN holder also earn a free mint. X Campaign: Liked +
   Retweeted the official X campaign post + submitted a valid bc1q/bc1p address.
   Public has no free allocation (mints from leftover free supply at mint time;
   price set there, not shown here). Whitelist lives in whitelist.json, filled
   from the snapshot. Format:
   {"lists":{"rgb":[...],"unsen":[...],"stage1":[...],"stage2":[...]}} */
const wlInput = document.getElementById('wlAddress');
const wlBtn = document.getElementById('wlCheck');
const wlResult = document.getElementById('wlResult');
const wlBreak = document.getElementById('wlBreak');
let WL = { lists: {} };
let wlLoaded = false;

function wlShow(kind, title, body) {
  wlBreak.className = 'wl-break';
  wlBreak.innerHTML = '';
  wlResult.className = 'wl-result show ' + kind;
  wlResult.innerHTML = '<b>' + title + '</b><p>' + body + '</p>';
}
function wlClassify(addr) {
  const a = addr.trim().toLowerCase();
  if (!a) return { type: 'empty' };
  if (/^bc1p[0-9a-z]{58}$/.test(a)) return { type: 'taproot', addr: a };
  if (/^bc1q[0-9a-z]{38}$/.test(a)) return { type: 'segwit', addr: a };
  if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(a)) return { type: 'legacy', addr: a };
  return { type: 'invalid' };
}
/* Live OG check (mempool.space / blockstream.info, tx_count only — balance is never read).
   STRICT (Yazz 2026-12-08): a tx count alone must never grant eligibility.
   bc1q needs >= 5 mainnet txs (verified live). bc1p needs Ordinals / Runes /
   BRC-20 / RGB activity, which a tx count CANNOT prove — so the live check
   never grants bc1p OG; bc1p comes only from the snapshot list (verified with
   a dedicated indexer). Returns { ok, txCount, need, live } or null when the
   live check could not run (then list-only applies). */
async function wlLiveOG(addr, isBc1q) {
  const bases = ['https://blockstream.info/api', 'https://mempool.space/api'];
  let txCount = null;
  for (const base of bases) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      const resp = await fetch(base + '/address/' + addr, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const data = await resp.json();
      txCount = (data.chain_stats && data.chain_stats.tx_count) || 0;
      break;
    } catch (e) { /* try next base */ }
  }
  if (isBc1q) {
    return { ok: txCount !== null && txCount >= 5, txCount: txCount, need: 5, live: true };
  }
  return { ok: false, txCount: txCount, need: null, live: false };
}
/* One row per requirement. Each met requirement earns 1 free mint (max 4). */
function wlRenderBreak(addr, isBc1q, liveOG) {
  const lists = WL.lists || {};
  const has = key => (lists[key] || []).some(a => (a || '').trim().toLowerCase() === addr);
  const ogLive = liveOG && liveOG.ok;
  const ogDetail = ogLive
    ? 'Verified on-chain: ' + liveOG.txCount + ' mainnet tx(s)'
    : (isBc1q ? 'Verified bc1q address'
              : 'bc1p with Ordinals / Runes / BRC-20 / RGB activity');
  const ogMiss = (liveOG && liveOG.live && !liveOG.ok)
    ? 'Only ' + liveOG.txCount + ' mainnet tx(s) — need \u2265 ' + liveOG.need
    : (!isBc1q
        ? 'bc1p needs Ordinals / Runes / BRC-20 / RGB activity — tx count alone does not qualify; verified at snapshot'
        : 'Not on the Bitcoin OG list');
  const rows = [
    { key: 'rgb', name: 'RGBStone holder',
      detail: 'Holds RGBStone',
      miss: 'Not on the RGBStone holder list' },
    { key: 'unsen', name: 'UNSEEN holder',
      detail: 'Holds UNSEEN',
      miss: 'Not on the UNSEEN holder list' },
    { key: 'stage1', name: 'Bitcoin OG',
      detail: ogDetail,
      miss: ogMiss,
      live: true },
    { key: 'stage2', name: 'X Campaign',
      detail: 'Liked + Retweeted the official X campaign post',
      miss: 'Not on the campaign list' },
  ];
  let earned = 0;
  let html = '';
  rows.forEach(r => {
    const ok = r.live ? (has(r.key) || ogLive) : has(r.key);
    if (ok) earned++;
    html += '<div class="wl-row-item"><div><div class="nm">' + r.name + '</div>' +
      '<div class="dt">' + (ok ? r.detail : r.miss) + '</div></div>' +
      '<div class="st ' + (ok ? 'earn' : 'miss') + '">' + (ok ? '+1 \u2713' : 'Not earned \u2715') + '</div></div>';
  });
  const freeMints = earned;
  const now = new Date();
  const checked = 'Checked ' + now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) +
    ' at ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
  wlResult.className = 'wl-result';
  wlResult.innerHTML = '';
  wlBreak.className = 'wl-break show';
  wlBreak.innerHTML =
    '<div class="wl-break-head"><span class="tick' + (freeMints > 0 ? '' : ' no') + '">' +
      (freeMints > 0 ? '\u2713' : '\u2715') + '</span>' +
      '<b>' + (freeMints > 0 ? "You're eligible, but not guaranteed!" : "You're not eligible.") + '</b>' +
      '<span>' + (freeMints > 0
        ? 'Each requirement met earns 1 free mint.'
        : 'No requirement met yet — see which ones you can still earn below.') + '</span></div>' +
    html +
    '<div class="wl-total"><span>Eligible to mint</span><b>' + freeMints + '</b></div>' +
    '<div class="wl-checked">' + checked + '</div>';
}
async function wlCheck() {
  const c = wlClassify(wlInput.value);
  wlInput.classList.remove('err');
  if (c.type === 'empty') {
    wlShow('bad', 'Paste an address first.', 'Paste your Bitcoin address into the box above, then tap Check eligibility.');
    return;
  }
  if (c.type === 'invalid') {
    wlInput.classList.add('err');
    wlShow('bad', 'Not a valid Bitcoin address.',
      'Check the address and paste it again — it should start with bc1q or bc1p.');
    return;
  }
  if (c.type === 'legacy') {
    wlShow('warn', 'This address type is not eligible.',
      'Only Native SegWit (bc1q...) and Taproot (bc1p...) addresses are eligible. Paste your bc1q or bc1p address instead.');
    return;
  }
  if (!wlLoaded) {
    wlShow('warn', 'Whitelist could not be loaded.',
      'The list did not load — check your connection and refresh, then try again.');
    return;
  }
  const isBc1q = c.type === 'segwit';
  wlBtn.disabled = true;
  wlBtn.textContent = 'Checking on-chain…';
  const liveOG = await wlLiveOG(c.addr, isBc1q);
  wlBtn.disabled = false;
  wlBtn.textContent = 'Check eligibility';
  wlRenderBreak(c.addr, isBc1q, liveOG);
}
wlBtn.addEventListener('click', wlCheck);
wlInput.addEventListener('keydown', e => { if (e.key === 'Enter') wlCheck(); });
wlInput.addEventListener('input', () => wlInput.classList.remove('err'));
fetch('whitelist.json?_=' + Date.now())
  .then(r => { if (!r.ok) throw new Error('no list'); return r.json(); })
  .then(d => { WL = d || { lists: {} }; wlLoaded = true; })
  .catch(() => { wlLoaded = false; })
  .finally(() => {
    // CHECKER PAUSED (Yazz 2026-12-09): keep button disabled until he says re-enable.
    // To re-enable: set wlBtn.disabled = false below.
    wlBtn.disabled = true;
    wlBtn.textContent = 'Check eligibility';
  });
