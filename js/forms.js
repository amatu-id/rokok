/* Rokok Penjualan — widget form (gaya KPHP Kite) + mesin halaman master. */
'use strict';

/* ---------- widget ---------- */
function lkDef(f, row) { const k = typeof f.lk === 'function' ? f.lk(row || {}) : f.lk; return LK[k]; }
function inputHTML(f, v, row) {
  const w = f.w ? `width:${f.w}px` : '';
  const t = f.t || 'cap';
  if (t === 'sel') return `<select class="in" data-n="${f.n}">${f.o.map(([a, b]) => `<option value="${esc(a)}"${String(v ?? '') === a ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  if (t === 'date') return `<input type="date" class="in" data-n="${f.n}" value="${esc(v || '')}">`;
  if (t === 'num' || t === 'num0') return `<input type="text" class="in num" data-n="${f.n}" style="${w}" value="${v === '' || v == null ? '' : t === 'num0' ? esc(v) : fmt(v)}" autocomplete="off">`;
  if (t === 'lk') {
    const def = lkDef(f, row);
    return `<input type="text" class="in lk-k up" data-n="${f.n}" style="width:${f.w || 140}px" value="${esc(v || '')}" autocomplete="off">&nbsp;<input type="button" class="in lkb" data-n="${f.n}" value=".."> <input type="text" class="lk-n" data-nn="${f.n}" style="width:${f.w2 || 280}px" value="${esc(v && def ? D.nama(def.kind, v) : '')}" disabled>`;
  }
  if (t === 'menus') return `<div class="menus" data-n="${f.n}">${MENU.map(([g, items]) => `<div class="mg"><b>${esc(g)}</b>${items.map(([tt, k]) => `<label><input type="checkbox" class="in mchk" value="${k}"${(v || []).includes(k) ? ' checked' : ''}> ${esc(tt)}</label>`).join('')}</div>`).join('')}</div>`;
  if (t === 'pass') return `<input type="password" class="in" data-n="${f.n}" style="${w}" autocomplete="new-password">`;
  return `<input type="text" class="in${t === 'all' ? '' : ' up'}" data-n="${f.n}" style="${w}" value="${esc(v ?? '')}" autocomplete="off"${f.max ? ` maxlength="${f.max}"` : ''}>`;
}
function fieldRows(fields, data) {
  return fields.map(f => {
    if (f.ro) return `<tr${f.gap ? ' class="gap"' : ''}><td class="lbl">${esc(f.l)}</td><td>:</td><td><input type="text" class="ro" data-ro="${f.n}" style="width:${f.w || 280}px" value="${esc(f.ro(data || {}))}" disabled></td></tr>`;
    const extra = f.inl ? ` ${esc(f.inl)} ${inputHTML({ n: f.n2, t: f.t, w: f.w }, (data || {})[f.n2], data)} ${esc(f.suf || '')}` : (f.suf ? ' ' + esc(f.suf) : '');
    return `<tr${f.gap ? ' class="gap"' : ''}><td class="lbl">${esc(f.l)}</td><td>:</td><td>${inputHTML(f, (data || {})[f.n], data)}${extra}${f.hint ? ` <i class="hint">${esc(f.hint)}</i>` : ''}</td></tr>`;
  }).join('');
}
function readFields(root, fields) {
  const o = {};
  for (const f of fields) {
    if (f.ro) continue;
    for (const n of [f.n, f.n2].filter(Boolean)) {
      if (f.t === 'menus') { o[n] = $$('.mchk', root).filter(c => c.checked).map(c => c.value); continue; }
      const el = $(`[data-n="${n}"]`, root); if (!el) continue;
      let v = el.value;
      if (f.t === 'num') v = num(v); else if (f.t !== 'all' && f.t !== 'sel' && f.t !== 'date' && f.t !== 'pass') v = U(v).trim(); else v = String(v).trim();
      o[n] = v;
    }
  }
  return o;
}
function setVal(root, n, v, fmtNum) { const el = $(`[data-n="${n}"]`, root); if (el) el.value = fmtNum ? fmt(v) : (v ?? ''); }
function setEnabled(root, on, sel = '.in') { $$(sel, root).forEach(e => { e.disabled = !on; }); }
/* perilaku umum input: huruf besar, format angka, lookup */
function bindInputs(root, getFields, onLk) {
  root.addEventListener('input', e => { const t = e.target; if (t.classList.contains('up')) { const p = t.selectionStart; t.value = t.value.toUpperCase(); try { t.setSelectionRange(p, p); } catch { } } });
  root.addEventListener('focusin', e => { if (e.target.matches('input[type=text]:not([disabled])')) setTimeout(() => { try { e.target.select(); } catch { } }, 0); });
  root.addEventListener('focusout', e => {
    const t = e.target;
    if (t.classList.contains('num') && t.value !== '' && !t.classList.contains('noformat')) t.value = fmt(num(t.value));
    if (t.classList.contains('lk-k')) resolveLk(root, t.dataset.n, getFields, onLk);
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('.lkb'); if (!b || b.disabled) return;
    const n = b.dataset.n, f = getFields().find(x => x.n === n); if (!f) return;
    const def = lkDef(f, readRowFor(root, getFields));
    let rows = D.all(def.kind).map(d => d.data); if (def.f) rows = rows.filter(def.f);
    rows.sort((a, b) => String(a.kode).localeCompare(String(b.kode), 'id', { numeric: true }));
    cariPopup('cari ' + f.l, rows, def.cols, r => { setVal(root, n, r.kode); resolveLk(root, n, getFields, onLk); }, { w: 640 });
  });
}
function readRowFor(root, getFields) { const o = {}; for (const f of getFields()) { const el = $(`[data-n="${f.n}"]`, root); if (el) o[f.n] = el.value; } return o; }
function resolveLk(root, n, getFields, onLk) {
  const f = getFields().find(x => x.n === n); if (!f) return;
  const el = $(`[data-n="${n}"]`, root), nn = $(`[data-nn="${n}"]`, root);
  const def = lkDef(f, readRowFor(root, getFields));
  const v = U(el.value).trim(); el.value = v;
  const d = v ? D.byKode(def.kind, v) : null;
  const ok = d && (!def.f || def.f(d.data));
  if (nn) nn.value = ok ? d.data.nama : (v ? '?? tidak ditemukan' : '');
  if (onLk) onLk(n, ok ? d.data : null);
}

/* tombol footer gaya Kite */
const BTN_LBL = { reload: '!', help: '?', ekspor: 'ekspor excel', tambah: 'tambah', simpan: 'simpan', batal: 'batal', ubah: 'ubah', hapus: 'hapus', cari: 'cari', copy: 'copy menu dari root', truncate: 'hapus semua menu', cetak: 'cetak', posting: 'simpan dan validasi', validasi: 'validasi', jurnal: 'jurnal', arhistory: 'riwayat piutang', aphistory: 'riwayat hutang', proses: 'proses' };
function footHTML(btns, lbl) { return `<div class="kfoot">${btns.map(b => `<input type="button" class="kbtn" data-b="${b}" value="${esc((lbl && lbl[b]) || BTN_LBL[b] || b)}">`).join(' ')}</div>`; }
function btnState(root, on) { for (const [b, v] of Object.entries(on)) { const e = $(`.kbtn[data-b="${b}"]`, root); if (e) e.disabled = !v; } }

const HELP = {
  master: 'Klik "tambah" untuk data baru, isi lalu "simpan". Klik "cari" untuk memilih data yang ada, lalu "ubah" atau "hapus". "ekspor excel" mengunduh semua data. Tanda ".." membuka daftar pilihan.',
  trx: 'Klik "tambah" untuk transaksi baru (nomor bukti dibuat otomatis saat disimpan). Isi kepala transaksi, lalu tambahkan item di baris detail (ketik kode item lalu Enter, atau tombol +/cari). Klik baris untuk mengubah/menghapus item. "simpan dan validasi" mengunci transaksi dan membuat jurnal & mutasi stok. Transaksi tervalidasi hanya bisa dibuka lagi lewat Utility > Batal Validasi.',
  lap: 'Isi filter lalu klik "cetak" untuk menampilkan laporan. Bentuk Excel mengunduh file .xls.',
};

/* ---------- halaman master ---------- */
function masterPage(el, def) {
  const isRoot = S.user.level === 'ROOT';
  const fields = def.fields;
  let mode = 'view', cur = null;
  const btns = ['reload', 'help', ...(def.noAdd ? [] : ['ekspor']), ...(def.kind === 'level' ? ['copy', 'truncate'] : []), ...(def.noAdd ? [] : ['tambah']), 'simpan', 'batal', 'ubah', ...(def.noAdd ? [] : ['hapus']), 'cari'];
  el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab">${fieldRows(fields, {})}</table></div>${footHTML(btns)}`;
  const form = $('.kform', el);
  const rows = () => { let r = D.all(def.kind); if (def.f) r = r.filter(d => def.f(d.data)); return r.sort((a, b) => String(a.data.kode).localeCompare(String(b.data.kode), 'id', { numeric: true })); };
  const fill = d => {
    const x = (d && d.data) || {};
    for (const f of fields) {
      if (f.ro) { const e = $(`[data-ro="${f.n}"]`, form); if (e) e.value = f.ro(x); continue; }
      if (f.t === 'menus') { const all = x.kode === 'ROOT'; $$('.mchk', form).forEach(c => c.checked = all || (x.menus || []).includes(c.value)); continue; }
      if (f.t === 'lk') { setVal(form, f.n, x[f.n] || ''); const nn = $(`[data-nn="${f.n}"]`, form); const ld = lkDef(f, x); if (nn) nn.value = x[f.n] && ld ? D.nama(ld.kind, x[f.n]) : ''; continue; }
      const dv = f.t === 'sel' ? (x[f.n] ?? f.o[0][0]) : x[f.n];
      setVal(form, f.n, f.t === 'num' && dv !== '' && dv != null ? fmt(dv) : dv ?? '');
      if (f.n2) setVal(form, f.n2, x[f.n2] ?? '');
    }
  };
  const state = () => {
    const can = !def.root || isRoot;
    setEnabled(form, mode !== 'view');
    if (mode === 'edit') { const k = fields.find(f => f.key); if (k) $(`[data-n="${k.n}"]`, form).disabled = true; }
    btnState(el, { tambah: mode === 'view' && can, simpan: mode !== 'view', batal: mode !== 'view', ubah: mode === 'view' && !!cur && can, hapus: mode === 'view' && !!cur && can, cari: mode === 'view', ekspor: mode === 'view', copy: mode !== 'view', truncate: mode !== 'view' });
  };
  bindInputs(form, () => fields, (n) => { if (def.kind === 'kel' && n === 'kec') fill({ data: { ...readFields(form, fields) } }); });
  if (def.kind === 'lok') form.addEventListener('change', e => { if (e.target.dataset.n === 'tipe') { setVal(form, 'ref', ''); const nn = $('[data-nn="ref"]', form); if (nn) nn.value = ''; } });
  const act = {
    reload: () => { mode = 'view'; cur = null; fill(null); state(); },
    help: () => kAlert(HELP.master),
    ekspor: () => exportXLS(def.t, def.cols.map(c => c[0]), rows().map(d => def.cols.map(c => typeof c[1] === 'function' ? c[1](d.data) : d.data[c[1]]))),
    tambah: () => { mode = 'add'; cur = null; fill({ data: { ...(def.fix || {}) } }); state(); const k = $('.in:not([disabled])', form); k && k.focus(); },
    batal: () => { mode = 'view'; fill(cur); state(); },
    ubah: () => { if (!cur) return; mode = 'edit'; state(); const k = $('.in:not([disabled])', form); k && k.focus(); },
    cari: () => cariPopup('cari ' + def.t, rows().map(d => ({ ...d.data, _id: d.id })), def.cols, r => { cur = D.get(r._id); mode = 'view'; fill(cur); state(); }),
    copy: () => $$('.mchk', form).forEach(c => c.checked = true),
    truncate: () => $$('.mchk', form).forEach(c => c.checked = false),
    simpan: async () => {
      const x = { ...(cur ? cur.data : {}), ...readFields(form, fields), ...(def.fix || {}) };
      const err = [];
      for (const f of fields) {
        if ((f.key || f.req) && (x[f.n] === '' || x[f.n] == null)) err.push(f.l + ' masih kosong');
        if (f.t === 'lk' && x[f.n]) { const ld = lkDef(f, x); const dd = D.byKode(ld.kind, x[f.n]); if (!dd || (ld.f && !ld.f(dd.data))) err.push(f.l + ' "' + x[f.n] + '" tidak ditemukan'); }
      }
      const k = fields.find(f => f.key);
      if (k && mode === 'add' && x[k.n] && D.byKode(def.kind, x[k.n])) err.push(k.l + ' "' + x[k.n] + '" sudah ada');
      if (err.length) return kAlert(err.join(',\n'));
      const id = cur ? cur.id : def.kind + '-' + U(x.kode).replace(/[^A-Z0-9]+/g, '_') + (D.get(def.kind + '-' + U(x.kode).replace(/[^A-Z0-9]+/g, '_')) ? '-' + uid('') : '');
      try { await put({ id, kind: def.kind, data: x }); cur = D.get(id); mode = 'view'; fill(cur); state(); flash(el, 'data berhasil disimpan'); }
      catch (e) { kAlert(e.message); }
    },
    hapus: async () => {
      if (!cur) return;
      const used = (MASTER_REF[def.kind] || []).some(([kind, fld]) => D.all(kind).some(d => d.data[fld] === cur.data.kode)) || usedInTrx(def.kind, cur.data.kode);
      if (used) return kAlert('data "' + cur.data.kode + '" masih dipakai, tidak dapat dihapus');
      if (def.kind === 'level' && cur.data.kode === 'ROOT') return kAlert('level ROOT tidak dapat dihapus');
      if (!confirm('Yakin akan hapus data\n' + cur.data.kode + ' - ' + cur.data.nama + ' ?')) return;
      try { await put({ id: cur.id, kind: def.kind, data: cur.data, del: true }); cur = null; fill(null); state(); flash(el, 'data berhasil dihapus'); }
      catch (e) { kAlert(e.message); }
    },
  };
  bindFoot(el, act);
  state();
}
function usedInTrx(kind, kode) {
  const fld = { item: ['item'], cust: ['cust'], sup: ['sup'], lok: ['lok', 'lok2'], kary: ['sales'], bank: ['bank'], coa: ['gl', 'glasset', 'glakdep', 'gldep'] }[kind];
  if (!fld) return false;
  for (const d of S.docs.values()) {
    if (d.del || !TRX[d.kind]) continue;
    if (fld.some(f => d.data[f] === kode)) return true;
    if ((d.data.lines || []).some(l => fld.some(f => l[f] === kode))) return true;
  }
  if (kind === 'coa') return D.all('grup').some(g => g.data.inv_gl === kode || g.data.cogs_gl === kode) || D.all('bank').some(b => b.data.gl === kode);
  return false;
}
function bindFoot(el, act) { el.addEventListener('click', e => { const b = e.target.closest('.kbtn'); if (!b || b.disabled || !b.closest('.kfoot')) return; const f = act[b.dataset.b]; if (f) f(); }); }
function flash(el, msg) { const e = $('.error', el); if (!e) return; e.textContent = msg; e.hidden = false; clearTimeout(e._t); e._t = setTimeout(() => e.hidden = true, 2500); }
