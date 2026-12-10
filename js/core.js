/* Rokok Penjualan — inti: server, penyimpanan, sinkron, format, popup. */
'use strict';
const SB_URL = 'https://herltzublcqpbgyxbbyp.supabase.co';
const SB_KEY = 'sb_publishable_FMSC0iqDRLsRXtvTtZX0Ow_piPi5bli'; // kunci publik; tabel tertutup, akses hanya lewat fungsi rk_*
const LSP = 'rk.';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lsGet = (k, d) => { try { const v = localStorage.getItem(LSP + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(LSP + k, JSON.stringify(v)); } catch { } };
const uid = p => (p || 'd') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
const r2 = v => Math.round(num(v) * 100) / 100;
/* format angka gaya Kite: pemisah ribuan "," dan desimal "." */
const fmt = (v, dec) => { const n = Math.round(num(v) * 100) / 100 + 0; const d = dec ?? (Math.abs(n % 1) > 0.0001 ? 2 : 0); return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const fmtD = s => s || '';
const U = s => String(s ?? '').toUpperCase();
const sum = (a, f) => a.reduce((t, x) => t + num(f ? f(x) : x), 0);
const ym = d => String(d || '').slice(0, 7);
/* geser tanggal YYYY-MM-DD n hari (UTC murni, aman dari zona waktu) */
const addDays = (d, n) => { const [y, m, dd] = String(d || '').slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd + num(n))).toISOString().slice(0, 10); };

function terbilang(n) {
  n = Math.floor(Math.abs(num(n)));
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const f = x => x < 12 ? s[x] : x < 20 ? f(x - 10) + ' belas' : x < 100 ? f(Math.floor(x / 10)) + ' puluh ' + f(x % 10)
    : x < 200 ? 'seratus ' + f(x - 100) : x < 1000 ? f(Math.floor(x / 100)) + ' ratus ' + f(x % 100)
    : x < 2000 ? 'seribu ' + f(x - 1000) : x < 1e6 ? f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000)
    : x < 1e9 ? f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6) : x < 1e12 ? f(Math.floor(x / 1e9)) + ' milyar ' + f(x % 1e9)
    : f(Math.floor(x / 1e12)) + ' trilyun ' + f(x % 1e12);
  return n === 0 ? 'nol' : f(n).replace(/\s+/g, ' ').trim();
}

/* ---------- server ---------- */
async function rpc(fn, args) {
  const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
  let j = null;
  try { j = await r.json(); } catch { }
  if (!r.ok) throw new Error((j && j.message) || ('HTTP ' + r.status));
  return j;
}

/* ---------- penyimpanan lokal ---------- */
const IDB = {
  db: null,
  open() { return this.db || (this.db = new Promise((ok, no) => { try { const q = indexedDB.open('rokok-penjualan', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } catch (e) { no(e); } })); },
  async get(k) { try { const db = await this.open(); return await new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); }); } catch { return undefined; } },
  async set(k, v) { try { const db = await this.open(); await new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = ok; }); } catch { } },
  async clear() { try { const db = await this.open(); await new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = ok; t.onerror = ok; }); } catch { } },
};

const S = { token: lsGet('token', ''), user: lsGet('user', null), docs: new Map(), seq: 0, ver: 0, tutup: '', aktif: [], wh: lsGet('wh', ''), timer: null, syncing: false };
const D = {
  all(kind) { const r = []; for (const d of S.docs.values()) if (d.kind === kind && !d.del) r.push(d); return r; },
  get(id) { const d = S.docs.get(id); return d && !d.del ? d : null; },
  byKode(kind, kode) { if (!kode) return null; const k = U(kode); for (const d of S.docs.values()) if (d.kind === kind && !d.del && U(d.data.kode) === k) return d; return null; },
  nama(kind, kode) { const d = this.byKode(kind, kode); return d ? d.data.nama : ''; },
  byNo(no) { if (!no) return null; for (const d of S.docs.values()) if (!d.del && d.data.nofaktur === no) return d; return null; },
};
const P = () => (D.get('param') || { data: {} }).data; // parameter perusahaan

async function persist() { await IDB.set('docs', { seq: S.seq, docs: Array.from(S.docs.values()), tutup: S.tutup }); }
async function loadLocal() {
  const c = await IDB.get('docs');
  if (c && c.docs) { S.docs = new Map(c.docs.map(d => [d.id, d])); S.seq = c.seq || 0; S.tutup = c.tutup || ''; }
}
async function sync() {
  if (!S.token || S.syncing) return;
  S.syncing = true;
  try {
    let more = true, changed = false;
    while (more) {
      const r = await rpc('rk_sync', { p_token: S.token, p_since: S.seq });
      if (r.err === 'auth') { logoutLocal(); return; }
      for (const d of r.docs || []) { S.docs.set(d.id, d); changed = true; }
      if ((r.tutup || '') !== S.tutup) { S.tutup = r.tutup || ''; changed = true; }
      S.seq = r.seq || S.seq; more = !!r.more;
    }
    if (changed) { S.ver++; await persist(); window.dispatchEvent(new Event('rk-data')); }
  } catch (e) { console.warn('sync', e.message); }
  finally { S.syncing = false; }
}
async function put(docs) {
  docs = [].concat(docs).map(d => ({ id: d.id, kind: d.kind, data: d.data, del: !!d.del }));
  const r = await rpc('rk_put', { p_token: S.token, p_docs: docs });
  if (r.err) {
    const m = { auth: 'sesi berakhir, silakan login ulang', locked: 'data sudah divalidasi, tidak dapat diubah', role: 'hanya level ROOT yang boleh mengubah data ini', tutup: 'tanggal transaksi sudah tutup buku (' + S.tutup + ')' };
    throw new Error(m[r.err] || r.err);
  }
  const seqs = new Map((r.docs || []).map(x => [x.id, x.seq]));
  for (const d of docs) { const o = S.docs.get(d.id); S.docs.set(d.id, { ...(o || {}), ...d, by: S.user.login, at: new Date().toISOString(), seq: seqs.get(d.id) || 0 }); }
  S.ver++; persist(); window.dispatchEvent(new Event('rk-data'));
  return r;
}
async function nextNo(prefix, tgl) {
  const d = tgl || today(); const key = prefix + '/' + d.slice(2, 4) + '/' + d.slice(5, 7);
  const r = await rpc('rk_no', { p_token: S.token, p_key: key });
  if (r.err) throw new Error(r.err);
  return key + '/' + String(r.n).padStart(4, '0');
}
function logoutLocal() { S.token = ''; S.user = null; lsSet('token', ''); lsSet('user', null); IDB.clear(); location.reload(); }

/* ---------- popup / dialog gaya Kite ---------- */
function kAlert(msg) { alert(msg); }
function popup(title, html, opt = {}) {
  const w = document.createElement('div');
  w.className = 'kpop-mask';
  w.innerHTML = `<div class="kpop" style="${opt.w ? 'width:' + opt.w + 'px' : ''}"><div class="kpop-h"><b>${esc(title)}</b><span class="kpop-x" title="tutup">✕</span></div><div class="kpop-b">${html}</div>${opt.foot ? `<div class="kpop-f">${opt.foot}</div>` : ''}</div>`;
  document.body.appendChild(w);
  const close = () => { w.remove(); opt.onClose && opt.onClose(); };
  $('.kpop-x', w).onclick = close;
  w.addEventListener('mousedown', e => { if (e.target === w) close(); });
  w.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  w.close = close;
  return w;
}
/* daftar pencarian (siCari): rows = array objek, cols = [[judul, fn|key, kanan?]] */
function cariPopup(title, rows, cols, onPick, opt = {}) {
  const per = 15; let page = 0, q = '', sorted = rows.slice();
  const w = popup(title, `<div class="cari-top">cari : <input type="text" class="cari-q" style="width:260px" placeholder="ketik untuk menyaring"> <span class="cari-n"></span></div>
    <div class="cari-wrap"><table class="grid cari-t"><thead><tr>${cols.map((c, i) => `<th data-i="${i}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <div class="cari-pg"><input type="button" value="&lt;&lt;" class="pg-f"> <input type="button" value="&lt;" class="pg-p"> <span class="pg-i"></span> <input type="button" value="&gt;" class="pg-n"> <input type="button" value="&gt;&gt;" class="pg-l"></div>`, { w: opt.w || 820 });
  const val = (r, c) => typeof c[1] === 'function' ? c[1](r) : r[c[1]];
  const draw = () => {
    const ql = q.toLowerCase();
    const f = ql ? sorted.filter(r => cols.some(c => String(val(r, c) ?? '').toLowerCase().includes(ql))) : sorted;
    const pages = Math.max(1, Math.ceil(f.length / per)); page = Math.min(page, pages - 1);
    $('.cari-n', w).textContent = f.length + ' data';
    $('.pg-i', w).textContent = (page + 1) + ' / ' + pages;
    $('tbody', w).innerHTML = f.slice(page * per, page * per + per).map((r, i) => `<tr data-i="${page * per + i}" class="${i % 2 ? 'even' : 'odd'}">${cols.map(c => { const v = val(r, c); return `<td class="${c[2] ? 'r' : ''}">${esc(c[2] && v !== '' && v != null ? fmt(v) : v ?? '')}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="kosong">tidak ada data</td></tr>`;
    w._f = f;
  };
  $('.cari-q', w).oninput = e => { q = e.target.value; page = 0; draw(); };
  $('.pg-f', w).onclick = () => { page = 0; draw(); };
  $('.pg-p', w).onclick = () => { page = Math.max(0, page - 1); draw(); };
  $('.pg-n', w).onclick = () => { page++; draw(); };
  $('.pg-l', w).onclick = () => { page = 1e9; draw(); };
  let sc = -1, sd = 1;
  $$('th', w).forEach(th => th.onclick = () => { const i = +th.dataset.i; sd = sc === i ? -sd : 1; sc = i; sorted.sort((a, b) => { const x = val(a, cols[i]), y = val(b, cols[i]); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'id', { numeric: true })) * sd; }); draw(); });
  $('tbody', w).onclick = e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; const r = w._f[+tr.dataset.i]; w.close(); onPick(r); };
  draw();
  setTimeout(() => $('.cari-q', w).focus(), 30);
  return w;
}
/* jendela cetak */
function printHTML(title, body, opt = {}) {
  const w = window.open('', '_blank');
  if (!w) { kAlert('popup cetak diblokir browser'); return; }
  const base = opt.bare ? `body{margin:0;background:#e9e9e9}.pg{background:#fff;max-width:${opt.landscape ? '277mm' : '190mm'};margin:56px auto 24px;padding:12mm;box-shadow:0 2px 12px rgba(0,0,0,.25)}
  .tb{position:fixed;top:0;left:0;right:0;background:#333;color:#fff;padding:8px 14px;font:13px Arial,sans-serif;display:flex;gap:10px;align-items:center;z-index:9}.tb button{font:bold 13px Arial;padding:6px 14px;border:0;border-radius:4px;background:#fff;cursor:pointer}
  @page{size:A4 ${opt.landscape ? 'landscape' : 'portrait'};margin:12mm 12mm 14mm${opt.foot ? `;@bottom-left{content:${JSON.stringify(opt.foot[0])};font:7.5pt Times,serif;color:#444}@bottom-center{content:${JSON.stringify(opt.foot[1])};font:7.5pt Times,serif;color:#444}@bottom-right{content:"Halaman " counter(page) " dari " counter(pages);font:7.5pt Times,serif;color:#444}` : ''}}@media print{body{background:#fff}.tb{display:none}.pg{margin:0;padding:0;box-shadow:none;max-width:none}}`
    : `body{font:12px Verdana,Arial,sans-serif;margin:18px;color:#000}h2{margin:0 0 4px;font-size:16px}h3{margin:0 0 10px;font-size:13px;font-weight:normal}
  table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:3px 5px;vertical-align:top}th{background:#ddd}.r{text-align:right}.nb td{border:0;padding:1px 4px}
  .kw{border:2px solid #000;padding:14px}.tb{font-style:italic}@media print{button{display:none}}`;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${base}</style></head><body>
  ${opt.bare ? `<div class="tb"><button onclick="print()">Cetak / Simpan PDF</button><span>Pilih tujuan "Simpan sebagai PDF", kertas A4 ${opt.landscape ? 'lanskap' : 'potret'}, matikan "Header dan footer".</span></div><div class="pg">${body}</div>` : `<button onclick="print()">cetak</button>${body}`}</body></html>`);
  w.document.close();
}
/* ekspor excel (tabel HTML → .xls) */
function exportXLS(name, headers, rows) {
  const h = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr>${headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([h], { type: 'application/vnd.ms-excel' }));
  a.download = name.replace(/[^\w-]+/g, '_') + '.xls';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
