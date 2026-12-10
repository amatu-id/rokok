/* Rokok Penjualan — Setting & Utility: parameter, user, password, sesi, batal validasi, upload/posting memorial, hapus, backup, tutup buku, kwitansi. */
'use strict';
const isRoot = () => S.user && S.user.level === 'ROOT';
const needRoot = el => { if (isRoot()) return false; el.innerHTML = `<div class="kform"><p>Menu ini hanya untuk user level <b>ROOT</b>.</p></div>${footHTML(['reload'])}`; return true; };

const UTIL = {
  /* ---- Parameter ---- */
  param(el) {
    const fields = [{ n: 'nama', l: 'Nama Perusahaan', w: 420, req: 1 }, { n: 'alamat', l: 'Alamat', w: 560 }, { n: 'kota', l: 'Kota', w: 210 }, { n: 'telp', l: 'Telp', w: 210 }, { n: 'npwp', l: 'NPWP', t: 'all', w: 210 }, { n: 'ppn', l: 'Tarif PPN (%)', t: 'num', w: 70 },
      { n: 'ttd1_nama', l: 'Laporan dibuat oleh', t: 'all', w: 210, gap: 1, inl: 'jabatan', n2: 'ttd1_jab' }, { n: 'ttd2_nama', l: 'Laporan diperiksa oleh', t: 'all', w: 210, inl: 'jabatan', n2: 'ttd2_jab' }, { n: 'ttd3_nama', l: 'Laporan disetujui oleh', t: 'all', w: 210, inl: 'jabatan', n2: 'ttd3_jab', hint: 'nama & jabatan penanda tangan Neraca' },
      ...Object.keys(GL_DEF).map((k, i) => ({ n: k, l: GL_LABEL[k], t: 'lk', lk: 'coa', w: 90, w2: 280, gap: i === 0 })), { n: '_ref', l: 'Kode Daftar Akun', t: 'all', w: 140, gap: 1, hint: 'kode yang dipakai orang lain untuk membuat akun di halaman login (hanya ROOT)' }];
    let edit = false;
    el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab">${fieldRows(fields, P())}</table></div>${footHTML(['reload', 'help', 'simpan', 'batal', 'ubah'])}`;
    const form = $('.kform', el);
    bindInputs(form, () => fields);
    const st = () => { setEnabled(form, edit); btnState(el, { simpan: edit, batal: edit, ubah: !edit && isRoot() }); };
    if (isRoot()) rpc('rk_ref', { p_token: S.token, p_ref: '' }).then(r => setVal(form, '_ref', r.ref || '')).catch(() => { });
    bindFoot(el, {
      reload: () => UTIL.param(el), help: () => kAlert('Parameter perusahaan dan akun default untuk jurnal otomatis. Hanya level ROOT yang bisa mengubah.'),
      ubah: () => { edit = true; st(); }, batal: () => UTIL.param(el),
      simpan: async () => {
        const x = readFields(form, fields); const ref = x._ref; delete x._ref;
        for (const k of Object.keys(GL_DEF)) if (x[k] && !D.byKode('coa', x[k])) return kAlert(GL_LABEL[k] + ': akun ' + x[k] + ' tidak ditemukan');
        try { await put({ id: 'param', kind: 'param', data: { ...P(), ...x } }); if (ref) await rpc('rk_ref', { p_token: S.token, p_ref: ref }); edit = false; st(); flash(el, 'parameter tersimpan'); applyBrand(); }
        catch (e) { kAlert(e.message); }
      },
    });
    st();
  },
  /* ---- User Login ---- */
  async user(el) {
    if (needRoot(el)) return;
    const fields = [{ n: 'login', l: 'Login', t: 'all', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 280 }, { n: 'wareh', l: 'warehouse', t: 'lk', lk: 'wareh', w: 70, w2: 280 }, { n: 'divisi', l: 'devisi', w: 210 },
      { n: 'level', l: 'Level', t: 'lk', lk: 'level', w: 70, w2: 280, req: 1 }, { n: 'aktif', l: 'Aktif', t: 'sel', o: [['Y', '- Yes -'], ['N', '- No -']] }, { n: 'pass', l: 'Password', t: 'pass', w: 140 }, { n: 'pass2', l: 'Retype Password', t: 'pass', w: 140 }];
    let mode = 'view', cur = null, users = [];
    el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab">${fieldRows(fields, {})}</table><p class="hint">Password minimal 6 karakter. Saat ubah, kosongkan password bila tidak diganti.</p></div>${footHTML(['reload', 'help', 'tambah', 'simpan', 'batal', 'ubah', 'hapus', 'cari'])}`;
    const form = $('.kform', el);
    bindInputs(form, () => fields);
    const load = async () => { const r = await rpc('rk_users_list', { p_token: S.token }); users = r.users || []; };
    const fill = u => { for (const f of fields) { if (f.t === 'lk') { setVal(form, f.n, u ? u[f.n] : ''); $(`[data-nn="${f.n}"]`, form).value = u && u[f.n] ? D.nama(lkDef(f).kind, u[f.n]) : ''; } else if (f.n === 'aktif') setVal(form, 'aktif', u && u.aktif === false ? 'N' : 'Y'); else setVal(form, f.n, u && !f.t?.startsWith('pass') ? u[f.n] ?? '' : ''); } };
    const st = () => { setEnabled(form, mode !== 'view'); if (mode === 'edit') $('[data-n="login"]', form).disabled = true; btnState(el, { tambah: mode === 'view', simpan: mode !== 'view', batal: mode !== 'view', ubah: mode === 'view' && !!cur, hapus: mode === 'view' && !!cur, cari: mode === 'view' }); };
    await load();
    bindFoot(el, {
      reload: () => UTIL.user(el), help: () => kAlert('Kelola user login. Level menentukan menu yang tampil (atur di Utility > User Level). Level ROOT melihat semua menu.'),
      tambah: () => { mode = 'add'; cur = null; fill(null); setVal(form, 'level', 'ADMIN'); st(); },
      batal: () => { mode = 'view'; fill(cur); st(); }, ubah: () => { mode = 'edit'; st(); },
      cari: () => cariPopup('cari user', users, [['Login', 'login'], ['Nama', 'nama'], ['Ware', r => D.nama('wareh', r.wareh)], ['Divisi', 'divisi'], ['Lv', 'level'], ['LstTm', r => String(r.last_time || '').slice(0, 16).replace('T', ' ')], ['UsAgen', r => String(r.last_ag || '').slice(0, 25)], ['Akt', r => r.aktif ? 'Y' : 'N'], ['isLg', r => r.online ? 'Y' : 'N']], r => { cur = r; mode = 'view'; fill(r); st(); }, { w: 980 }),
      simpan: async () => {
        const x = readFields(form, fields);
        if (!x.login) return kAlert('login masih kosong');
        if (!D.byKode('level', x.level)) return kAlert('level tidak ditemukan');
        if (x.pass !== x.pass2) return kAlert('password dan retype password tidak sama');
        if (mode === 'add' && x.pass.length < 6) return kAlert('password minimal 6 karakter');
        const r = await rpc('rk_user_save', { p_token: S.token, p_login: x.login, p_nama: x.nama, p_wareh: x.wareh, p_divisi: x.divisi, p_level: x.level, p_aktif: x.aktif !== 'N', p_pass: x.pass, p_new: mode === 'add' });
        if (r.err) return kAlert({ taken: 'login sudah dipakai', name: 'login hanya huruf kecil/angka . _ - (3-32 karakter)', pass: 'password minimal 6 karakter', self: 'tidak bisa menurunkan level / menonaktifkan diri sendiri', role: 'hanya ROOT' }[r.err] || r.err);
        await load(); cur = users.find(u => u.login === x.login.toLowerCase()); mode = 'view'; fill(cur); st(); flash(el, 'user tersimpan');
      },
      hapus: async () => { if (!cur || !confirm('Yakin hapus user ' + cur.login + ' ?')) return; const r = await rpc('rk_user_del', { p_token: S.token, p_login: cur.login }); if (r.err) return kAlert(r.err === 'self' ? 'tidak bisa menghapus diri sendiri' : r.err); await load(); cur = null; fill(null); st(); },
    });
    st();
  },
  /* ---- Ubah Password ---- */
  passwd(el) {
    el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab"><tr><td class="lbl">Login</td><td>:</td><td><input type="text" disabled style="width:140px" value="${esc(S.user.login)}"></td></tr><tr><td class="lbl">Nama</td><td>:</td><td><input type="text" disabled style="width:280px" value="${esc(S.user.nama)}"></td></tr>
      <tr><td class="lbl">Password Lama</td><td>:</td><td><input type="password" class="in p0" autocomplete="current-password"></td></tr><tr><td class="lbl">Password</td><td>:</td><td><input type="password" class="in p1" autocomplete="new-password"></td></tr><tr><td class="lbl">Retype Password</td><td>:</td><td><input type="password" class="in p2" autocomplete="new-password"></td></tr></table></div>${footHTML(['reload', 'help', 'simpan', 'batal', 'ubah'])}`;
    const form = $('.kform', el); let edit = false;
    const st = () => { setEnabled(form, edit); btnState(el, { simpan: edit, batal: edit, ubah: !edit }); };
    bindFoot(el, {
      reload: () => UTIL.passwd(el), help: () => kAlert('Klik ubah, isi password lama dan password baru (minimal 6 karakter), lalu simpan. Sesi lain milik Anda akan dikeluarkan.'),
      ubah: () => { edit = true; st(); $('.p0', form).focus(); }, batal: () => UTIL.passwd(el),
      simpan: async () => { const a = $('.p0', form).value, b = $('.p1', form).value, c = $('.p2', form).value; if (b !== c) return kAlert('password dan retype password tidak sama'); const r = await rpc('rk_passwd', { p_token: S.token, p_old: a, p_new: b }); if (r.err) return kAlert({ wrong: 'password lama salah', pass: 'password minimal 6 karakter' }[r.err] || r.err); kAlert('password berhasil diubah'); UTIL.passwd(el); },
    });
    st();
  },
  /* ---- Session Control ---- */
  async sess(el) {
    el.innerHTML = `<div class="kform"><p>Daftar perangkat yang sedang login. Ubah <b>Auth</b> menjadi <b>No</b> untuk mencabut akses perangkat tersebut.</p><div class="gridwrap"><table class="grid"><thead><tr><th>IdComp</th><th>Login</th><th>User_Agent</th><th>Masuk</th><th>Terakhir</th><th>Auth</th></tr></thead><tbody></tbody></table></div></div>${footHTML(['reload', 'help'])}`;
    const r = await rpc('rk_sess_list', { p_token: S.token });
    $('tbody', el).innerHTML = (r.rows || []).map((s, i) => `<tr class="${i % 2 ? 'even' : 'odd'}"><td>${esc(s.id)}</td><td>${esc(s.login)}</td><td>${esc(String(s.agent).slice(0, 80))}</td><td>${esc(String(s.created).slice(0, 16).replace('T', ' '))}</td><td>${esc(String(s.seen).slice(0, 16).replace('T', ' '))}</td><td>${s.me ? 'Yes (sesi ini)' : `<select class="sauth" data-id="${esc(s.id)}"><option value="Y">- Yes -</option><option value="N">- No -</option></select>`}</td></tr>`).join('');
    $('tbody', el).addEventListener('change', async e => { const t = e.target; if (!t.classList.contains('sauth') || t.value !== 'N') return; if (!confirm('Cabut akses sesi ' + t.dataset.id + ' ?')) { t.value = 'Y'; return; } await rpc('rk_sess_kill', { p_token: S.token, p_id: t.dataset.id }); UTIL.sess(el); });
    bindFoot(el, { reload: () => UTIL.sess(el), help: () => kAlert('ROOT melihat semua sesi; user lain hanya sesinya sendiri.') });
  },
  /* ---- Batal Validasi ---- */
  batal(el) {
    if (needRoot(el)) return;
    const kinds = TRX_KINDS.filter(k => k !== 'kw');
    el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab"><tr><td class="lbl">Tipe</td><td>:</td><td><select class="in btipe"><option value="">------ Pilih tipe transaksi ------</option>${kinds.map(k => `<option value="${k}">${esc(TRX[k].t)}</option>`).join('')}</select></td></tr>
      <tr><td class="lbl">No Bukti</td><td>:</td><td><input type="text" class="in up bno" style="width:180px"> <input type="button" class="in bcari" value=".."> <span class="binfo"></span></td></tr></table><p class="hint">Membuka kembali transaksi yang sudah divalidasi (status jadi BELUM) agar bisa diubah. Jurnal & mutasi stoknya dihapus sampai divalidasi lagi.</p></div>${footHTML(['reload', 'help', 'tambah', 'simpan'], { simpan: 'proses' })}`;
    const form = $('.kform', el);
    const info = () => { const d = D.byNo(U($('.bno', form).value.trim())); $('.binfo', form).textContent = d ? TRX[d.kind].t + ' · ' + d.data.tgl + ' · ' + d.data.validasi : ''; };
    $('.bno', form).addEventListener('change', info);
    $('.bcari', form).onclick = () => { const k = $('.btipe', form).value; if (!k) return kAlert('pilih tipe transaksi'); cariPopup('cari transaksi tervalidasi', D.all(k).filter(isVal).map(d => d.data), [['No Bukti', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket']], r => { $('.bno', form).value = r.nofaktur; info(); }); };
    bindFoot(el, {
      reload: () => UTIL.batal(el), tambah: () => UTIL.batal(el), help: () => kAlert('Pilih tipe, cari no bukti, lalu klik proses.'),
      simpan: async () => {
        const d = D.byNo(U($('.bno', form).value.trim())); if (!d) return kAlert('no bukti tidak ditemukan'); if (!isVal(d)) return kAlert('transaksi belum divalidasi');
        const dep = []; const no = d.data.nofaktur;
        for (const x of S.docs.values()) if (!x.del && x.id !== d.id && TRX[x.kind] && (x.data.lines || []).some(l => l.gr === no || l.ref === no || l.pu === d.id)) dep.push(x.data.nofaktur);
        if (!confirm((dep.length ? 'PERHATIAN: dipakai oleh ' + dep.join(', ') + '\n\n' : '') + 'Batalkan validasi ' + no + ' ?')) return;
        try { await put({ id: d.id, kind: d.kind, data: { ...d.data, validasi: 'BELUM', batal_by: S.user.login, batal_at: new Date().toISOString() } }); kAlert('validasi ' + no + ' berhasil dibatalkan'); UTIL.batal(el); } catch (e) { kAlert(e.message); }
      },
    });
  },
  /* ---- Upload Memorial ---- */
  upload(el) {
    let rows = [];
    el.innerHTML = `<div class="kform"><table class="ftab"><tr><td class="lbl">Upload file</td><td>:</td><td><input type="file" class="upf" accept=".csv,.txt"> <a href="#" class="tpl">*) get template</a></td></tr></table><hr><div class="gridwrap"><table class="grid"><thead><tr><th>Tanggal</th><th>No Ref</th><th>Keterangan</th><th>Kode GL</th><th>Nama GL</th><th>Ket Detail</th><th class="r">Debet</th><th class="r">Kredit</th></tr></thead><tbody></tbody></table></div><hr><div class="sumbar"></div></div>${footHTML(['upload', 'batal', 'simpan'], { upload: 'upload', batal: 'batal / reload' })}`;
    $('.tpl', el).onclick = e => { e.preventDefault(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['tanggal;no_ref;keterangan;kode_gl;ket_detail;debet;kredit\n' + today() + ';MJ1;BIAYA LISTRIK BULAN INI;6.1.02;LISTRIK KANTOR;250000;0\n' + today() + ';MJ1;BIAYA LISTRIK BULAN INI;2.1.05;LISTRIK KANTOR;0;250000\n'], { type: 'text/csv' })); a.download = 'template_memorial.csv'; a.click(); };
    const draw = () => { $('tbody', el).innerHTML = rows.map((r, i) => `<tr class="${i % 2 ? 'even' : 'odd'}${D.byKode('coa', r.gl) ? '' : ' err'}"><td>${esc(r.tgl)}</td><td>${esc(r.ref)}</td><td>${esc(r.ket)}</td><td>${esc(r.gl)}</td><td>${esc(D.nama('coa', r.gl) || '?? tidak ada')}</td><td>${esc(r.ketd)}</td><td class="r">${fmt(r.d)}</td><td class="r">${fmt(r.k)}</td></tr>`).join(''); $('.sumbar', el).innerHTML = `<span>BARIS : <b>${rows.length}</b></span><span>DEBET : <b>${fmt(sum(rows, r => r.d))}</b></span><span class="big">KREDIT : <b>${fmt(sum(rows, r => r.k))}</b></span>`; };
    const parse = txt => { const ls = txt.split(/\r?\n/).filter(l => l.trim()); const sep = (ls[0] || '').includes(';') ? ';' : ','; return ls.slice(1).map(l => l.split(sep).map(s => s.trim().replace(/^"|"$/g, ''))).filter(c => c.length >= 7).map(c => ({ tgl: c[0], ref: U(c[1]), ket: U(c[2]), gl: U(c[3]), ketd: U(c[4]), d: num(c[5]), k: num(c[6]) })); };
    bindFoot(el, {
      upload: () => { const f = $('.upf', el).files[0]; if (!f) return kAlert('pilih file csv'); f.text().then(t => { rows = parse(t); draw(); if (!rows.length) kAlert('tidak ada baris terbaca; gunakan template'); }); },
      batal: () => UTIL.upload(el),
      simpan: async () => {
        if (!rows.length) return kAlert('belum ada data'); if (rows.some(r => !D.byKode('coa', r.gl))) return kAlert('ada kode GL yang tidak ditemukan (baris merah)');
        const g = new Map(); for (const r of rows) { const k = r.tgl + '|' + r.ref; if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
        for (const [k, rs] of g) if (Math.abs(sum(rs, r => r.d) - sum(rs, r => r.k)) > 0.5) return kAlert('jurnal ' + k + ' tidak seimbang');
        let n = 0;
        try { for (const rs of g.values()) { const tgl = rs[0].tgl; const no = await nextNo('MJ', tgl); await put({ id: 'mj-' + uid(''), kind: 'mj', data: { tgl, nofaktur: no, ket: rs[0].ket || 'UPLOAD MEMORIAL', validasi: 'BELUM', wh: curWh(), upload: 1, lines: rs.map(r => ({ gl: r.gl, ref: r.ref, div: '', ket: r.ketd, debet: r.d, kredit: r.k })) } }); n++; } }
        catch (e) { return kAlert(e.message); }
        kAlert(n + ' memorial tersimpan (status BELUM). Validasi lewat Utility > Posting Memorial.'); UTIL.upload(el);
      },
    });
  },
  /* ---- Posting Memorial ---- */
  postgj(el) {
    repPage(el, { btn: 'cetak', lbl: { cetak: 'posting' }, fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.from('dati tanggal'), RF.to()],
      help: 'Memvalidasi semua Memorial berstatus BELUM yang seimbang dalam rentang tanggal.',
      run: f => {
        const list = D.all('mj').filter(d => !isVal(d) && inRange(d.data.tgl, f) && (d.data.lines || []).length && Math.abs(sum(d.data.lines, l => l.debet) - sum(d.data.lines, l => l.kredit)) < 0.5 && (!S.tutup || d.data.tgl > S.tutup));
        if (!list.length) { kAlert('tidak ada memorial BELUM yang seimbang pada rentang ini'); return null; }
        if (!confirm('Posting ' + list.length + ' memorial ?')) return null;
        put(list.map(d => ({ ...d, data: { ...d.data, validasi: 'SUDAH', val_by: S.user.login, val_at: new Date().toISOString() } }))).then(() => kAlert(list.length + ' memorial berhasil diposting')).catch(e => kAlert(e.message));
        return null;
      } });
  },
  /* ---- Hapus Data ---- */
  hapus(el) {
    if (needRoot(el)) return;
    el.innerHTML = `<div class="kform"><table class="ftab"><tr><td class="lbl">Filter</td><td>:</td><td><select class="in"><option value="S">- Semua selain master -</option></select></td></tr></table><p class="hint">Menghapus SEMUA transaksi (pembelian, penjualan, persediaan, kas bank, produksi, aset, memorial) beserta nomor urut dan tutup buku. Master tidak dihapus. Unduh Backup Data dulu.</p></div>${footHTML(['reload', 'help', 'proses'])}`;
    bindFoot(el, {
      reload: () => UTIL.hapus(el), help: () => kAlert('Untuk mengosongkan data uji coba sebelum dipakai sungguhan.'),
      proses: async () => {
        if (!confirm('Yakin hapus SEMUA transaksi ? Data master tetap.')) return;
        if (prompt('Ketik HAPUS untuk konfirmasi') !== 'HAPUS') return;
        const r = await rpc('rk_hapus_data', { p_token: S.token, p_kinds: TRX_KINDS }); if (r.err) return kAlert(r.err);
        await sync(); kAlert(r.n + ' transaksi dihapus');
      },
    });
  },
  /* ---- Backup Data ---- */
  backup(el) {
    repPage(el, { btn: 'proses', defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal')], help: 'Mengunduh seluruh data (master + transaksi s/d tanggal) sebagai file JSON.',
      run: f => {
        const docs = [...S.docs.values()].filter(d => !d.del && (!TRX[d.kind] || !d.data.tgl || d.data.tgl <= f.to)).map(d => ({ id: d.id, kind: d.kind, data: d.data, by: d.by, at: d.at }));
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'rokok', at: new Date().toISOString(), per: f.to, docs }, null, 1)], { type: 'application/json' }));
        a.download = 'backup-rokok-' + f.to + '.json'; a.click(); kAlert(docs.length + ' data diunduh'); return null;
      } });
  },
  /* ---- Tutup Buku ---- */
  tutup(el) {
    if (needRoot(el)) return;
    repPage(el, { btn: 'proses', defaults: () => ({ to: S.tutup || prevDay(startMonth()) }), fields: () => [RF.to('per tanggal')],
      note: 'Tutup buku saat ini: ' + (S.tutup || 'belum ada') + '. Transaksi dengan tanggal <= tanggal tutup buku tidak bisa ditambah/diubah/divalidasi. Kosongkan tanggal untuk membuka kembali.',
      help: 'Kunci periode akuntansi. Laba rugi tahun lalu otomatis menjadi Laba Ditahan di Neraca.',
      run: f => { if (!confirm(f.to ? 'Tutup buku per ' + f.to + ' ?' : 'Buka kembali tutup buku ?')) return null; rpc('rk_tutup', { p_token: S.token, p_tgl: f.to }).then(async r => { if (r.err) return kAlert(r.err); await sync(); kAlert(f.to ? 'tutup buku per ' + f.to : 'tutup buku dibuka'); openTab(TAB_ON.k, true); }); return null; } });
  },
};

/* ---- Cetak Kwitansi ---- */
function kwPage(el) {
  const fields = [{ n: 'nofaktur', l: 'Nomor', w: 160, ro: x => x.nofaktur || '' }, { n: 'wareh', l: 'Warehouse', t: 'lk', lk: 'wareh', w: 140, w2: 280 }, { n: 'tipekw', l: 'Referensi', t: 'sel', o: [['', '- BEBAS -'], ['si', 'INVOICE PENJUALAN'], ['bkm', 'PENERIMAAN KAS/BANK'], ['dis', 'DISPOSAL ASSET']] },
    { n: 'ref', l: 'No Referensi', t: 'all', w: 180 }, { n: 'subj', l: 'Terima dari', w: 455, req: 1 }, { n: 'remark', l: 'Keterangan', w: 455, req: 1 }, { n: 'tempat', l: 'Tempat', w: 140 }, { n: 'tgl', l: 'Tgl', t: 'date' },
    { n: 'validasi', l: 'Validasi', w: 140, ro: x => x.validasi || 'BELUM' }, { n: 'dibuat', l: 'Dibuat', w: 140 }, { n: 'nominal', l: 'Nominal', t: 'num', w: 140, req: 1 }, { n: '_tb', l: 'Terbilang', w: 455, ro: x => x.nominal ? terbilang(x.nominal) + ' rupiah' : '' }];
  let mode = 'view', cur = null;
  el.innerHTML = `<div class="kform"><div class="error" hidden></div><table class="ftab">${fieldRows(fields, {})}</table></div>${footHTML(['reload', 'help', 'cetak', 'validasi', 'simpan', 'batal', 'ubah', 'tambah', 'hapus', 'cari'])}`;
  const form = $('.kform', el);
  $('[data-n="ref"]', form).insertAdjacentHTML('afterend', ' <input type="button" class="in kwref" value="..">');
  bindInputs(form, () => fields);
  const fill = x => { x = x || {}; for (const f of fields) { if (f.ro) { $(`[data-ro="${f.n}"]`, form).value = f.ro(x); continue; } if (f.t === 'lk') { setVal(form, f.n, x[f.n] || ''); $(`[data-nn="${f.n}"]`, form).value = x[f.n] ? D.nama('wareh', x[f.n]) : ''; } else setVal(form, f.n, f.t === 'num' && x[f.n] != null ? fmt(x[f.n]) : x[f.n] ?? (f.t === 'sel' ? '' : '')); } };
  const st = () => { const val = cur && cur.data.validasi === 'SUDAH'; setEnabled(form, mode !== 'view'); btnState(el, { tambah: mode === 'view', simpan: mode !== 'view', batal: mode !== 'view', ubah: mode === 'view' && !!cur && !val, hapus: mode === 'view' && !!cur && !val, cari: mode === 'view', cetak: !!cur && mode === 'view', validasi: !!cur && !val && mode === 'view' }); };
  $('.kwref', form).onclick = () => {
    const t = $('[data-n="tipekw"]', form).value; if (!t) return kAlert('pilih jenis referensi');
    const rows = D.all(t).filter(isVal).map(d => ({ no: d.data.nofaktur, tgl: d.data.tgl, nama: t === 'si' ? D.nama('cust', d.data.cust) : t === 'dis' ? D.nama('cust', d.data.cust) : d.data.subj, ket: d.data.ket, nominal: t === 'si' ? invTotals(d).total : t === 'dis' ? num(d.data.harga) : sum(d.data.lines || [], l => l.jml) }));
    cariPopup('cari referensi', rows, [['No', 'no'], ['Tgl', 'tgl'], ['Nama', 'nama'], ['Keterangan', 'ket'], ['Nominal', 'nominal', 1]], r => { setVal(form, 'ref', r.no); setVal(form, 'subj', U(r.nama)); setVal(form, 'remark', U(r.ket)); setVal(form, 'nominal', fmt(r.nominal)); $('[data-ro="_tb"]', form).value = terbilang(r.nominal) + ' rupiah'; });
  };
  form.addEventListener('change', e => { if (e.target.dataset.n === 'nominal') $('[data-ro="_tb"]', form).value = terbilang(num(e.target.value)) + ' rupiah'; });
  bindFoot(el, {
    reload: () => kwPage(el), help: () => kAlert('Buat kwitansi (bebas atau dari invoice/penerimaan), simpan, validasi, lalu cetak. Jumlah cetak tercatat.'),
    tambah: () => { mode = 'add'; cur = null; fill({ tgl: today(), wareh: curWh(), tempat: U(P().kota || ''), dibuat: U(S.user.nama || S.user.login) }); st(); },
    batal: () => { mode = 'view'; fill(cur && cur.data); st(); }, ubah: () => { mode = 'edit'; st(); },
    cari: () => cariPopup('cari kwitansi', D.all('kw').map(d => ({ ...d.data, _id: d.id })), [['Nomor', 'nofaktur'], ['Tanggal', 'tgl'], ['Terima_dari', 'subj'], ['Keterangan', 'remark'], ['Validasi', 'validasi'], ['Dicetak', r => r.cetak || 0, 1], ['Nominal', 'nominal', 1]], r => { cur = D.get(r._id); mode = 'view'; fill(cur.data); st(); }),
    simpan: async () => {
      const x = { ...(cur ? cur.data : { validasi: 'BELUM', cetak: 0 }), ...readFields(form, fields) };
      if (!x.subj || !x.remark || !num(x.nominal)) return kAlert('terima dari, keterangan dan nominal wajib diisi');
      try { if (!x.nofaktur) x.nofaktur = await nextNo('KW', x.tgl || today()); const id = cur ? cur.id : 'kw-' + uid(''); await put({ id, kind: 'kw', data: x }); cur = D.get(id); mode = 'view'; fill(cur.data); st(); flash(el, 'kwitansi tersimpan'); } catch (e) { kAlert(e.message); }
    },
    validasi: async () => { if (!confirm('Validasi kwitansi ' + cur.data.nofaktur + ' ?')) return; try { await put({ id: cur.id, kind: 'kw', data: { ...cur.data, validasi: 'SUDAH' } }); cur = D.get(cur.id); fill(cur.data); st(); } catch (e) { kAlert(e.message); } },
    hapus: async () => { if (!confirm('Hapus kwitansi ' + cur.data.nofaktur + ' ?')) return; try { await put({ id: cur.id, kind: 'kw', data: cur.data, del: true }); cur = null; fill(null); st(); } catch (e) { kAlert(e.message); } },
    cetak: async () => {
      const x = cur.data, p = P();
      printHTML('Kwitansi ' + x.nofaktur, `<div class="kw"><table class="nb"><tr><td style="width:150px"><b>${esc(p.nama || '')}</b><br>${esc(p.alamat || '')}</td><td style="text-align:center"><h2>K W I T A N S I</h2>No. ${esc(x.nofaktur)}</td></tr></table><br>
        <table class="nb"><tr><td style="width:150px">Sudah terima dari</td><td>: <b>${esc(x.subj)}</b></td></tr><tr><td>Uang sejumlah</td><td>: <i>${esc(terbilang(x.nominal))} rupiah</i></td></tr><tr><td>Untuk pembayaran</td><td>: ${esc(x.remark)}${x.ref ? ' (' + esc(x.ref) + ')' : ''}</td></tr></table><br>
        <table class="nb"><tr><td><h2 style="border:2px solid #000;display:inline-block;padding:4px 14px">Rp ${fmt(x.nominal)}</h2></td><td style="text-align:center;width:260px">${esc(x.tempat || '')}, ${esc(x.tgl || '')}<br><br><br><br>( ${esc(x.dibuat || '')} )</td></tr></table></div>${x.validasi === 'SUDAH' ? '' : '<p style="color:red">BELUM DIVALIDASI</p>'}`);
      if (x.validasi === 'SUDAH') try { await put({ id: cur.id, kind: 'kw', data: { ...x, cetak: num(x.cetak) + 1 } }); cur = D.get(cur.id); } catch { }
    },
  });
  st();
}
