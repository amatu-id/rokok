/* Rokok Penjualan — kerangka: login, sidebar menu, tab (maks 7, bisa ditutup), Home, sinkron. */
'use strict';
const APPNAME = () => (P().nama ? titleCase(P().nama) : lsGet('brand', 'Rokok Penjualan'));
const titleCase = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const MAXTAB = 7;
let TABS = [], TAB_ON = null;

function applyBrand() { const n = APPNAME(); lsSet('brand', n); document.title = n + ' ' + (S.user ? S.user.login + '@' : '') + 'amatu-id/rokok'; const h = $('#sb-name'); if (h) h.textContent = n; }
const TEMA = ['merah', 'biru', 'hijau'];
const getTheme = () => { const t = lsGet('tema', 'merah'); return TEMA.includes(t) ? t : 'merah'; };
function setTheme(t) { if (!TEMA.includes(t)) t = 'merah'; TEMA.forEach(x => document.body.classList.toggle('th-' + x, x === t && x !== 'merah')); lsSet('tema', t); }

/* ---------- login ---------- */
function loginView() {
  document.body.className = 'login';
  setTheme(getTheme());
  $('#app').innerHTML = `<div class="login-box"><fieldset><div class="lg-mark">${esc(APPNAME().charAt(0) || 'R')}</div><h3>${esc(APPNAME())}</h3><p class="lg-sub">Masuk untuk melanjutkan</p>
    <form id="loginForm" autocomplete="on"><label class="fld"><span>Login</span><input type="text" id="login" autocomplete="username" title="masukkan username untuk login (case sensitif)"></label>
    <label class="fld"><span>Password</span><input type="password" id="passwd" autocomplete="current-password" title="masukkan password (case sensitif)"></label>
    <label class="fld"><span>Tema</span><select id="theme"><option value="merah">Merah</option><option value="biru">Biru</option><option value="hijau">Hijau</option></select></label>
    <div class="reg" hidden><label class="fld"><span>Nama</span><input type="text" id="rnama" class="up"></label><label class="fld"><span>Kode daftar</span><input type="text" id="rref" autocomplete="off"></label><p class="hint">Akun pertama otomatis level ROOT. Kode daftar awal: tanyakan admin.</p></div>
    <p class="msg"></p></form></fieldset><div class="kfoot"><a href="#" class="tg-reg">buat akun</a> <input type="button" class="kbtn" id="submit_login" value="login"></div><p class="lg-foot">amatu-id.github.io/rokok &middot; &copy; 2026</p></div>`;
  $('#theme').value = getTheme();
  $('#theme').onchange = e => setTheme(e.target.value);
  let reg = false;
  $('.tg-reg').onclick = e => { e.preventDefault(); reg = !reg; $('.reg').hidden = !reg; $('#submit_login').value = reg ? 'daftar' : 'login'; e.target.textContent = reg ? 'sudah punya akun' : 'buat akun'; };
  const go = async () => {
    const l = $('#login').value.trim(), p = $('#passwd').value, msg = $('.msg');
    if (!l || !p) { msg.textContent = 'login dan password wajib diisi'; return; }
    msg.textContent = 'memeriksa ...';
    try {
      const r = reg ? await rpc('rk_register', { p_login: l, p_pass: p, p_ref: $('#rref').value.trim(), p_nama: $('#rnama').value.trim(), p_agent: navigator.userAgent })
        : await rpc('rk_login', { p_login: l, p_pass: p, p_agent: navigator.userAgent });
      if (r.err) { msg.textContent = { wrong: 'login atau password salah', locked: 'terlalu banyak percobaan, coba lagi 15 menit', off: 'user tidak aktif', ref: 'kode daftar salah', name: 'login hanya huruf kecil/angka . _ - (3-32)', pass: 'password minimal 6 karakter', taken: 'login sudah dipakai' }[r.err] || r.err; return; }
      S.token = r.token; S.user = r.user; lsSet('token', r.token); lsSet('user', r.user);
      document.body.style.opacity = 0; setTimeout(() => boot(), 200);
    } catch (e) { msg.textContent = 'gagal terhubung: ' + e.message; }
  };
  $('#submit_login').onclick = go;
  $('#loginForm').addEventListener('keyup', e => { if (e.key === 'Enter') go(); });
  $('#login').focus();
}

/* ---------- shell ---------- */
function canMenu(k) {
  if (!S.user) return false; if (S.user.level === 'ROOT') return true;
  const lv = D.byKode('level', S.user.level); return !!(lv && (lv.data.menus || []).includes(k));
}
function shell() {
  document.body.className = ''; setTheme(getTheme()); document.body.style.opacity = 1;
  $('#app').innerHTML = `<div id="sidebar"><fieldset><legend>Amatu</legend><h3 id="sb-name"></h3><div class="who"></div><hr><div id="sb-menu"></div></fieldset><div class="kfoot sbfoot"><input type="button" class="kbtn" id="btn_logout" value="logout"> <input type="button" class="kbtn" id="btn_hide" value="&lt;"></div></div>
    <div id="main"><div id="tabs"><ul id="menutab"></ul><div id="panes"></div></div></div><input type="button" class="kbtn" id="btn_hide2" value="&gt;" hidden>`;
  drawSidebar(); applyBrand();
  $('#btn_logout').onclick = async () => { if (!confirm('Keluar dari program ?')) return; try { await rpc('rk_logout', { p_token: S.token }); } catch { } logoutLocal(); };
  const hide = on => { document.body.classList.toggle('full', on); $('#btn_hide2').hidden = !on; lsSet('full', on); };
  $('#btn_hide').onclick = () => hide(true); $('#btn_hide2').onclick = () => hide(false);
  hide(lsGet('full', false) && innerWidth > 800);
  $('#menutab').addEventListener('click', e => {
    const x = e.target.closest('.tx'); const li = e.target.closest('li'); if (!li) return;
    if (x) { closeTab(li.dataset.k); return; }
    activate(li.dataset.k);
  });
  $('#menutab').addEventListener('auxclick', e => { const li = e.target.closest('li'); if (e.button === 1 && li && li.dataset.k !== 'home') closeTab(li.dataset.k); });
  TABS = []; openTab('home');
  for (const k of lsGet('tabs', [])) if (k !== 'home' && canMenu(k)) openTab(k, false, true);
  const last = lsGet('tabon', 'home'); if (TABS.some(t => t.k === last)) activate(last);
}
function drawSidebar() {
  const open = lsGet('menuopen', '');
  $('.who').innerHTML = `Login : ${esc(S.user.login)}<br>Warehouse : <a href="#" class="wh" title="klik untuk pindah">${esc(D.nama('wareh', curWh()) || curWh() || '-')}</a>`;
  $('#sb-menu').innerHTML = MENU.map(([g, items], gi) => {
    const vis = items.filter(([, k]) => canMenu(k)); if (!vis.length) return '';
    return `<b><a href="#" class="mg-h" data-g="${gi}">${esc(g)}</a></b><ul class="menu_ul" data-g="${gi}"${String(gi) === String(open) ? '' : ' hidden'}>${vis.map(([t, k]) => `<li><a href="#" data-k="${k}">${esc(t)}</a></li>`).join('')}</ul>`;
  }).join('');
  $('#sb-menu').onclick = e => {
    const h = e.target.closest('.mg-h'); if (h) { e.preventDefault(); const g = h.dataset.g; $$('.menu_ul', $('#sb-menu')).forEach(u => u.hidden = u.dataset.g !== g || !u.hidden); lsSet('menuopen', $(`.menu_ul[data-g="${g}"]`).hidden ? '' : g); return; }
    const a = e.target.closest('a[data-k]'); if (a) { e.preventDefault(); openTab(a.dataset.k); if (innerWidth < 800) document.body.classList.add('full'), $('#btn_hide2').hidden = false; }
  };
  $('.wh').onclick = e => { e.preventDefault(); cariPopup('pindah warehouse', D.all('wareh').map(d => d.data), LK.wareh.cols, r => { S.wh = r.kode; lsSet('wh', r.kode); drawSidebar(); for (const t of TABS) if (t.k !== 'home') t.dirty = true; if (TAB_ON) openTab(TAB_ON.k, true); }); };
}
function tabTitle(k) { return k === 'home' ? 'Home' : menuTitle(k); }
function openTab(k, force, quiet) {
  let t = TABS.find(x => x.k === k);
  if (t && !force && !t.dirty) { if (!quiet) activate(k); return; }
  if (!t) {
    if (TABS.length - 1 >= MAXTAB) closeTab(TABS[1].k);
    t = { k, el: document.createElement('div') };
    t.el.className = 'pane'; t.el.dataset.k = k; $('#panes').appendChild(t.el);
    TABS.push(t);
    $('#menutab').insertAdjacentHTML('beforeend', `<li data-k="${esc(k)}"><a class="atabs">${esc(tabTitle(k))}</a>${k === 'home' ? '' : '<a class="tx" title="tutup">✕</a>'}</li>`);
  } else { const n = t.el.cloneNode(false); t.el.replaceWith(n); t.el = n; }
  t.dirty = false;
  renderPane(t);
  saveTabs();
  if (!quiet) activate(k);
}
function renderPane(t) {
  const k = t.k, el = t.el, [p, id] = k.split(':');
  try {
    if (k === 'home') homePane(el);
    else if (!canMenu(k)) el.innerHTML = '<div class="kform"><p>Menu tidak tersedia untuk level Anda.</p></div>';
    else if (p === 'm') masterPage(el, MASTER[id]);
    else if (p === 't' || p === 'f') trxPage(el, id);
    else if (p === 'k') kwPage(el);
    else if (p === 'r') repPage(el, REP[id]);
    else if (p === 'u') UTIL[id](el);
    else if (p === 'fc') flowPage(el, id);
  } catch (e) { console.error(e); el.innerHTML = `<div class="kform"><p class="err">Gagal membuka menu: ${esc(e.message)}</p></div>`; }
}
function activate(k) {
  const t = TABS.find(x => x.k === k); if (!t) return;
  if (t.dirty) { t.dirty = false; const n = t.el.cloneNode(false); t.el.replaceWith(n); t.el = n; renderPane(t); }
  TAB_ON = t;
  $$('#menutab li').forEach(li => li.classList.toggle('on', li.dataset.k === k));
  $$('#panes .pane').forEach(p => p.hidden = p.dataset.k !== k);
  lsSet('tabon', k);
}
function closeTab(k) {
  if (k === 'home') return;
  const i = TABS.findIndex(x => x.k === k); if (i < 0) return;
  TABS[i].el.remove(); TABS.splice(i, 1); $(`#menutab li[data-k="${CSS.escape(k)}"]`).remove();
  if (TAB_ON && TAB_ON.k === k) activate(TABS[Math.min(i, TABS.length - 1)].k);
  saveTabs();
}
const saveTabs = () => lsSet('tabs', TABS.map(t => t.k));

/* ---------- Home: Smart Dashboard ---------- */
async function homePane(el) {
  const now = new Date();
  el.innerHTML = `<div class="kform home"><h3>Smart Dashboard <small>(last update ${now.toTimeString().slice(0, 5)})</small></h3><table class="grid dash"><thead><tr><th colspan="3">User Aktif</th></tr></thead><tbody><tr><td colspan="3">memuat ...</td></tr></tbody></table>
    <div class="dash-tiles"></div><p class="hint">Baru memakai aplikasi ini? Buka menu <a href="#" class="go-fc">Flowchart › Alur Terintegrasi</a> untuk melihat urutan penggunaan semua menu.</p></div>${footHTML(['reload'])}`;
  $('.go-fc', el).onclick = e => { e.preventDefault(); openTab('fc:all'); };
  bindFoot(el, { reload: () => homePane(el) });
  const t = today(), m = t.slice(0, 7), R = ledger();
  const draft = TRX_KINDS.reduce((n, k) => n + D.all(k).filter(d => !isVal(d) && d.data.nofaktur).length, 0);
  const jualBln = sum(D.all('si').filter(d => isVal(d) && ym(d.data.tgl) === m), d => invTotals(d).total);
  const piut = sum([...R.ar.values()], a => a.total - a.bayar), hut = sum([...R.ap.values()], a => a.total - a.bayar);
  $('.dash-tiles', el).innerHTML = [['Penjualan bulan ini', fmt(jualBln), 'r:penj1'], ['Sisa piutang', fmt(piut), 'r:piutang'], ['Sisa hutang', fmt(hut), 'r:hutang'], ['Transaksi belum divalidasi', fmt(draft), 'r:jurnal']].map(([a, b, k]) => `<a href="#" class="tile" data-k="${k}"><span>${a}</span><b>${b}</b></a>`).join('');
  $('.dash-tiles', el).onclick = e => { const a = e.target.closest('.tile'); if (a) { e.preventDefault(); if (canMenu(a.dataset.k)) openTab(a.dataset.k); } };
  try {
    const r = await rpc('rk_me', { p_token: S.token });
    if (r.err === 'auth') return logoutLocal();
    S.aktif = r.aktif || [];
    $('.dash tbody', el).innerHTML = S.aktif.map(u => `<tr><td>${esc(u.login)}</td><td>${esc(u.nama)}</td><td>${esc(agentShort(u.agent))}</td></tr>`).join('') || '<tr><td colspan="3">-</td></tr>';
  } catch { $('.dash tbody', el).innerHTML = '<tr><td colspan="3">offline</td></tr>'; }
}
const agentShort = a => { a = String(a || ''); const os = /iPhone|iPad/.test(a) ? 'iOS' : /Android/.test(a) ? 'Android' : /Mac OS/.test(a) ? 'Mac' : /Windows/.test(a) ? 'Windows' : /Linux/.test(a) ? 'Linux' : ''; const br = /Edg\//.test(a) ? 'Edge' : /Chrome\//.test(a) ? 'Chrome' : /Safari\//.test(a) ? 'Safari' : /Firefox\//.test(a) ? 'Firefox' : ''; return [br, os].filter(Boolean).join(' / ') || a.slice(0, 30); };

/* ---------- boot ---------- */
async function boot() {
  if (!S.token) return loginView();
  $('#app').innerHTML = '<div class="boot">memuat data ...</div>';
  await loadLocal();
  try { const r = await rpc('rk_me', { p_token: S.token }); if (r.err === 'auth') return logoutLocal(); S.user = r.user; lsSet('user', r.user); S.aktif = r.aktif || []; } catch { }
  await sync();
  if (S.user.level === 'ROOT' && !D.get('param')) {
    $('#app').innerHTML = '<div class="boot">menyiapkan data awal (bagan akun, satuan, kelompok, gudang) ...</div>';
    const seed = seedDocs().filter(d => !S.docs.has(d.id));
    for (let i = 0; i < seed.length; i += 60) await put(seed.slice(i, i + 60));
    if (!S.user.wareh) { await rpc('rk_user_save', { p_token: S.token, p_login: S.user.login, p_nama: S.user.nama, p_wareh: 'PST', p_divisi: S.user.divisi || '', p_level: 'ROOT', p_aktif: true, p_pass: '', p_new: false }); S.user.wareh = 'PST'; lsSet('user', S.user); }
  }
  shell();
  clearInterval(S.timer); S.timer = setInterval(sync, 20000);
  addEventListener('focus', () => sync());
  addEventListener('rk-data', () => {
    applyBrand();
    for (const t of TABS) { if (t === TAB_ON) { if (t.el.firstElementChild && t.el._onData) t.el._onData(); continue; } if (t.k === 'home') t.dirty = true; }
  });
}
addEventListener('DOMContentLoaded', boot);
