/* Rokok Penjualan — mesin halaman transaksi (header + detail, simpan dan validasi, jurnal, cetak). */
'use strict';

Object.assign(LK, {
  lokWH: { kind: 'lok', f: r => r.tipe === '1', cols: LK.lok.cols },
  lokKS: { kind: 'lok', f: r => r.tipe === '2', cols: LK.lok.cols },
  lokKT: { kind: 'lok', f: r => r.tipe === '3', cols: LK.lok.cols },
  lokK: { kind: 'lok', f: r => r.tipe === '2' || r.tipe === '3', cols: LK.lok.cols },
  lokWK: { kind: 'lok', f: r => r.tipe === '1' || r.tipe === '2', cols: LK.lok.cols },
  itemUse: { kind: 'item', f: r => { const g = D.byKode('grup', r.grup); return g && g.data.show_usage === '1'; }, cols: LK.item.cols },
  itemJadi: { kind: 'item', f: r => { const g = D.byKode('grup', r.grup); return g && g.data.class === '2'; }, cols: LK.item.cols },
});

const F = { // potongan field yang sering dipakai
  no: l => ({ n: 'nofaktur', l: l || 'No Bukti', w: 210, ro: x => x.nofaktur || 'XXXX/XX/XX/XXXX' }),
  tgl: { n: 'tgl', l: 'Tanggal', t: 'date' },
  val: { n: 'validasi', l: 'Validasi', w: 140, ro: x => x.validasi || 'BELUM' },
  ket: w => ({ n: 'ket', l: 'Keterangan', w: w || 455 }),
};
const SUMQ = x => sum(x.lines || [], l => l.qty);

/* definisi transaksi; det: item|pi|pc|bank|mj|dep|dis|null */
const TDEF = {
  gr: { hdrL: [F.no(), F.tgl, { n: 'lok', l: 'Lokasi terima', t: 'lk', lk: 'lokWH', w: 140, w2: 315, req: 1 }, { n: 'sup', l: 'Supplier', t: 'lk', lk: 'sup', w: 140, w2: 315, req: 1 }, F.ket(490)],
    hdrR: [F.val, { n: 'no_extrn', l: 'No Ekternal', w: 210 }], det: 'item', dlbl: 'ITEM DITERIMA :',
    sums: x => [['QTY TERIMA', fmt(SUMQ(x))]], btns: ['reload', 'help', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['No_Bukti', 'nofaktur'], ['Tgl', 'tgl'], ['Supplier', r => D.nama('sup', r.sup)], ['Keterangan', 'ket'], ['No_Ekternal', 'no_extrn'], ['Validasi', 'validasi'], ['Total_Qty', r => SUMQ(r), 1]],
    def: () => ({ ket: 'PENERIMAAN BARANG, ' + today() }) },
  pi: { hdrL: [F.no(), F.tgl, { n: 'cab', l: 'Cabang', t: 'lk', lk: 'wareh', w: 140, w2: 280 }, { n: 'sup', l: 'Supplier', t: 'lk', lk: 'sup', w: 140, w2: 280, req: 1 }, F.ket()],
    hdrR: [{ n: 'ppn', l: 'PPN', t: 'sel', o: [['N', '-- NON PPN --'], ['E', '-- EXCLUDE --'], ['Y', '-- INCLUDE --']] }, F.val, { n: 'no_extrn', l: 'No Eksternal', w: 322 },
      { n: '_ppn', l: 'PPN / Total', w: 230, ro: x => { const t = invTotals({ data: x }); return fmt(t.ppn) + ' / ' + fmt(t.total); } },
      { n: 'tunai', l: 'Tunai', t: 'num', w: 105 }, { n: '_sisa', l: 'Tempo', w: 105, ro: x => fmt(invTotals({ data: x }).sisa) }, { n: 'top', l: 'top', t: 'num', w: 35, suf: 'hari' }],
    det: 'pi', price: 1, disc: 1, total: 1,
    sums: x => { const t = invTotals({ data: x }); return [['QTY', fmt(t.qty)], ['DPP', fmt(t.dpp)], ['DISK', fmt(t.disc)], ['PPN', fmt(t.ppn)], ['TOTAL HUTANG', fmt(t.sisa), 1]]; },
    btns: ['reload', 'help', 'aphistory', 'jurnal', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Supplier', r => D.nama('sup', r.sup)], ['Keterangan', 'ket'], ['No_Eksternal', 'no_extrn'], ['PPN', 'ppn'], ['Validasi', 'validasi'], ['Total', r => invTotals({ data: r }).total, 1]],
    def: () => ({ ppn: 'N', top: 0, tunai: 0, ket: 'PEMBELIAN, ' + today() }) },
  si: { hdrL: [F.no('No Bukti / Tgl'), F.tgl, { n: 'lok', l: 'Lokasi keluar', t: 'lk', lk: 'lokWK', w: 140, w2: 280, req: 1 }, { n: 'sales', l: 'Salesman', t: 'lk', lk: 'sales', w: 140, w2: 280, req: 1 }, { n: 'cust', l: 'Customer', t: 'lk', lk: 'cust', w: 140, w2: 280, req: 1 }, F.ket()],
    hdrR: [{ n: 'ppn', l: 'PPN', t: 'sel', o: [['N', '-TIDAK-'], ['Y', '-INCLUDE-']] }, F.val, { n: 'tunai', l: 'Tunai', t: 'num', w: 105 }, { n: '_sisa', l: 'Tempo / Kembali', w: 105, ro: x => { const t = invTotals({ data: x }); return t.kembali ? '-' + fmt(t.kembali) : fmt(t.sisa); } }, { n: 'top', l: 'termin', t: 'num', w: 35, suf: 'hari' }],
    det: 'item', scan: 1, price: 1, disc: 1, total: 1, intq: 1,
    sums: x => { const t = invTotals({ data: x }); return [['QTY', fmt(t.qty)], ['DPP', fmt(t.dpp)], ['DISK', fmt(t.disc)], ['PPN', fmt(t.ppn)], ['TOTAL PIUTANG', fmt(t.total), 1]]; },
    btns: ['reload', 'help', 'arhistory', 'jurnal', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Customer', r => D.nama('cust', r.cust)], ['Keterangan', 'ket'], ['Salesman', r => D.nama('kary', r.sales)], ['PPN', 'ppn'], ['Validasi', 'validasi'], ['Total', r => invTotals({ data: r }).total, 1]],
    def: () => ({ ppn: 'N', top: 0, tunai: 0, ket: 'PENJUALAN, ' + today() }) },
  pu: { hdrL: [F.no('No Bukti / Tgl'), F.tgl, { n: 'lok', l: 'Warehouse', t: 'lk', lk: 'lokWH', w: 140, w2: 350, req: 1 }, F.ket(525)], hdrR: [F.val], det: 'item', itemLk: 'itemUse',
    sums: x => [['TOTAL QTY', fmt(SUMQ(x))]], btns: ['reload', 'help', 'jurnal', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['Total_Qty', r => SUMQ(r), 1]], def: () => ({ ket: 'PEMAKAIAN BARANG, ' + today() }) },
  pc: { hdrL: [F.no('No Bukti / Tgl'), F.tgl, { n: 'lok', l: 'Lokasi masuk', t: 'lk', lk: 'lokWH', w: 105, w2: 280, req: 1 }, F.ket(420)],
    hdrR: [{ n: 'item', l: 'Hasil Produksi', t: 'lk', lk: 'itemJadi', w: 105, w2: 210, req: 1 }, { n: 'qty', l: 'Qty Produksi', t: 'num', w: 70, req: 1 }, { n: '_sat', l: 'satuan', w: 224, ro: x => { const it = D.byKode('item', x.item); return it ? D.nama('sat', it.data.sat) : ''; } }, { n: 'biaya', l: 'Biaya Produksi', t: 'num', w: 140 }, F.val],
    det: 'pc', sums: x => [['TOTAL QTY', fmt(SUMQ(x))]], btns: ['reload', 'help', 'jurnal', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Hasil', r => D.nama('item', r.item)], ['Validasi', 'validasi'], ['Total_Qty', r => SUMQ(r), 1]], def: () => ({ ket: 'SELESAI PRODUKSI, ' + today(), biaya: 0 }) },
  adj: { hdrL: [F.no('No Bukti / Tgl'), F.tgl, { n: 'lok', l: 'Warehouse', t: 'lk', lk: 'lok', w: 140, w2: 385, req: 1 }, { n: 'ket', l: 'Keterangan', w: 560 }], hdrR: [F.val, { n: 'gl', l: 'Gl Adj', t: 'lk', lk: 'coa', w: 70, w2: 140, req: 1 }],
    det: 'item', price: 1, total: 1, neg: 1, plbl: 'HPP',
    sums: x => [['QTY', fmt(SUMQ(x))], ['TOTAL HPP', fmt(sum(x.lines || [], l => num(l.qty) * num(l.hrg))), 1]], btns: ['reload', 'help', 'jurnal', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Qty_Total', r => SUMQ(r), 1], ['HPP_Total', r => sum(r.lines || [], l => num(l.qty) * num(l.hrg)), 1], ['Validasi', 'validasi']],
    def: () => ({ ket: 'PENYESUAIAN STOK, ' + today(), gl: gl('gl_adj') }) },
  bkm: { hdrL: [F.tgl, F.no(), F.val, { n: 'bank', l: 'Kode Bank', t: 'lk', lk: 'bank', w: 105, w2: 280, req: 1 }, { n: 'subj', l: 'Pelanggan', t: 'subj', w: 420 }, { n: 'ket', l: 'Keterangan', w: 420 }], hdrR: [],
    det: 'bank', tipe: BKM_TIPE, jlbl: 'DITERIMA', sums: x => [['TOTAL PENERIMAAN', fmt(sum(x.lines || [], l => l.jml)), 1]], editBtn: 1,
    btns: ['reload', 'help', 'jurnal', 'cetak', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Kas', r => D.nama('bank', r.bank)], ['Pelanggan', 'subj'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['Total', r => sum(r.lines || [], l => l.jml), 1]], def: () => ({ ket: 'PENERIMAAN, ' + today(), bank: (D.all('bank')[0] || { data: {} }).data.kode || '' }) },
  bkk: { hdrL: [F.tgl, F.no(), F.val, { n: 'bank', l: 'Kode Bank', t: 'lk', lk: 'bank', w: 105, w2: 280, req: 1 }, { n: 'subj', l: 'Penerima', t: 'subj', w: 420 }, { n: 'ket', l: 'Keterangan', w: 420 }], hdrR: [],
    det: 'bank', tipe: BKK_TIPE, jlbl: 'DIBAYAR', sums: x => [['TOTAL PENGELUARAN', fmt(sum(x.lines || [], l => l.jml)), 1]], editBtn: 1,
    btns: ['reload', 'help', 'jurnal', 'cetak', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Kas', r => D.nama('bank', r.bank)], ['Penerima', 'subj'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['Total', r => sum(r.lines || [], l => l.jml), 1]], def: () => ({ ket: 'PENGELUARAN, ' + today(), bank: (D.all('bank')[0] || { data: {} }).data.kode || '' }) },
  mj: { hdrL: [F.tgl, F.no(), F.val, { n: 'ket', l: 'Keterangan', w: 371 }, { n: '_t', l: 'Total D/K', w: 300, ro: x => fmt(sum(x.lines || [], l => l.debet)) + ' / ' + fmt(sum(x.lines || [], l => l.kredit)) }], hdrR: [],
    det: 'mj', editBtn: 1, sums: x => [['DEBET', fmt(sum(x.lines || [], l => l.debet))], ['KREDIT', fmt(sum(x.lines || [], l => l.kredit)), 1]],
    btns: ['reload', 'help', 'jurnal', 'cetak', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
    cols: [['Kode', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['_Debet', r => sum(r.lines || [], l => l.debet), 1], ['_Kredit', r => sum(r.lines || [], l => l.kredit), 1]], def: () => ({ ket: 'MEMORIAL, ' + today() }) },
  dep: { hdrL: [F.tgl, { n: 'ket', l: 'Keterangan', w: 392 }], hdrR: [F.no(), F.val, { n: 'tipe', l: 'Asset', t: 'sel', o: [['1', '------ Semua Asset ------'], ['A', '------ Aktiva Tetap ------'], ['B', '------ By Dibayar Dimuka ------']] }],
    det: 'dep', editBtn: 1, sums: x => [['TOTAL DEPRESIASI', fmt(sum(x.lines || [], l => l.nilai)), 1]], lbl: { proses: 'proses' },
    btns: ['reload', 'help', 'jurnal', 'cetak', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
    cols: [['NoBukti', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['TotalBiaya', r => sum(r.lines || [], l => l.nilai), 1]], def: () => ({ ket: 'DEPRESIASI ' + today().slice(0, 7), tipe: '1' }) },
  dis: { hdrL: [F.tgl, F.no(), F.val, { n: 'cust', l: 'Customer', t: 'lk', lk: 'cust', w: 70, w2: 245 }, { n: 'ket', l: 'Keterangan', w: 392 }, { n: '_harga', l: 'Total Harga', w: 140, ro: x => fmt(sum(x.lines || [], l => l.jual)) },
    { n: 'cash', l: 'Diterima Tunai', t: 'num', w: 140 }, { n: 'bank', l: 'via', t: 'lk', lk: 'bank', w: 70, w2: 180 }, { n: '_top', l: 'Diterima Tempo', w: 140, ro: x => fmt(sum(x.lines || [], l => l.jual) - num(x.cash)) }],
    hdrR: [{ n: 'gl_gain', l: 'GL Pendapatan', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 }, { n: 'gl_loss', l: 'GL Biaya Kerugian', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 }],
    det: 'dis', editBtn: 1, sums: x => [['TOTAL HARGA JUAL', fmt(sum(x.lines || [], l => l.jual)), 1]],
    btns: ['reload', 'help', 'jurnal', 'cetak', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
    cols: [['NoBukti', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['Validasi', 'validasi'], ['TotalHrg', r => sum(r.lines || [], l => l.jual), 1]], def: () => ({ ket: 'DISPOSAL ASSET', cash: 0, gl_gain: '7.1.03', gl_loss: '7.2.02' }) },
};
const KONSI = (from, to, ket) => ({
  hdrL: [F.no('No bukti'), F.tgl, { n: 'lok', l: 'dari Lokasi', t: 'lk', lk: from, w: 140, w2: 315, req: 1 }, { n: 'lok2', l: 'ke Lokasi', t: 'lk', lk: to, w: 140, w2: 315, req: 1 }, F.ket(490)],
  hdrR: [F.val, { n: 'no_extrn', l: 'No Ekternal', w: 210 }], det: 'item', dlbl: 'ITEM DITERIMA :', intq: 1,
  sums: x => [['Total Qty', fmt(SUMQ(x))]], btns: ['reload', 'help', 'cetak', 'posting', 'tambah', 'hapus', 'cari'],
  cols: [['No_Bukti', 'nofaktur'], ['Tgl', 'tgl'], ['Dari', r => D.nama('lok', r.lok)], ['Ke', r => D.nama('lok', r.lok2)], ['Keterangan', 'ket'], ['No_Ekternal', 'no_extrn'], ['Validasi', 'validasi'], ['Total_Qty', r => SUMQ(r), 1]],
  def: () => ({ ket: ket + ', ' + today() }),
});
TDEF.ks = KONSI('lokWH', 'lokKS', 'KONSINYASI SALES');
TDEF.kt = KONSI('lokWK', 'lokKT', 'KONSINYASI TOKO');
TDEF.kr = KONSI('lokK', 'lokWH', 'PENGEMBALIAN KONSINYASI');
const FA_FIELDS = tipe => ({
  hdrL: [{ n: 'tgl', l: 'Tanggal Beli', t: 'date' }, ...(tipe === 'A' ? [{ n: 'sup', l: 'Supplier', t: 'lk', lk: 'sup', w: 70, w2: 245 }] : []),
    { n: 'grp', l: tipe === 'A' ? 'Tipe Asset' : 'Tipe', t: 'lk', lk: tipe === 'A' ? 'fagrpA' : 'fagrpB', w: 70, w2: 245, req: 1 }, { n: 'kode', l: tipe === 'A' ? 'Kode Asset' : 'Kode', w: 210, req: 1 }, { n: 'nama', l: tipe === 'A' ? 'Nama Asset' : 'Nama', w: 392, req: 1 },
    { n: 'ket', l: 'Keteragan', w: 392 }, { n: 'no_rangka', l: 'No Rangka', w: 210 }, { n: 'no_mesin', l: 'No Mesin', w: 210 }, { n: 'no_polisi', l: 'No Polisi', w: 140 }, { n: 'alamat', l: 'Alamat', w: 392 }, { n: 'no_sertifikat', l: 'No Sertifikat', w: 392 },
    ...(tipe === 'A' ? [{ n: 'harga', l: 'Harga Beli', t: 'num', w: 140, req: 1 }, { n: 'cash', l: 'Dibayar Tunai', t: 'num', w: 140 }, { n: 'bank', l: 'via', t: 'lk', lk: 'bank', w: 70, w2: 180 }, { n: '_top', l: 'Dibayar Tempo', w: 140, ro: x => fmt(num(x.harga) - num(x.cash)) }]
      : [{ n: 'harga', l: 'Biaya di depan', t: 'num', w: 140, req: 1 }, { n: 'bank', l: 'via', t: 'lk', lk: 'bank', w: 70, w2: 180, req: 1 }])],
  hdrR: [{ n: 'glasset', l: 'GL Asset', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 }, { n: 'glakdep', l: tipe === 'A' ? 'GL Akum. Depr.' : 'GL Akum.', t: 'lk', lk: 'coa', w: 70, w2: 245 }, { n: 'gldep', l: tipe === 'A' ? 'GL Depr.' : 'GL Amort.', t: 'lk', lk: 'coa', w: 70, w2: 245 },
    { n: 'nakhir', l: 'Nilai Akhir', t: 'num', w: 140 }, { n: 'bulan', l: tipe === 'A' ? 'Depresiasi' : 'Amortisasi', t: 'num', w: 35, suf: 'bulan' }, { n: '_dm', l: 'per bulan', w: 140, ro: x => fmt(depMonth(x)) }, F.no('No Jurnal'), F.val],
  det: null, editBtn: 1, btns: ['reload', 'help', 'jurnal', 'validasi', 'ubah', 'simpan', 'tambah', 'hapus', 'cari'],
  cols: [['Kode', 'kode'], ['Tipe', r => String(D.nama('fagrp', r.grp)).slice(0, 10)], ['TglBeli', 'tgl'], ['Nama', 'nama'], ['Validasi', 'validasi'], ['HargaBeli', 'harga', 1]],
  def: () => ({ cash: 0, nakhir: 0 }), fa: tipe,
});
TDEF.fa = FA_FIELDS('A'); TDEF.bd = FA_FIELDS('B');
const depMonth = x => num(x.bulan) > 0 ? r2((num(x.harga) - num(x.nakhir)) / num(x.bulan)) : 0;

function trxPage(el, kind) {
  const T = TDEF[kind], tr = TRX[kind];
  let cur = null, editing = false, eIdx = -1, saveT = null;
  const hdrFields = [...T.hdrL, ...T.hdrR];
  const inFields = hdrFields.filter(f => !f.ro);
  const det = T.det;
  el.innerHTML = `<div class="kform trx"><div class="error" hidden></div>
    <table class="hdr"><tr><td class="hl"><table class="ftab">${fieldRows(T.hdrL.map(f => f.t === 'subj' ? { ...f, t: 'all' } : f), {})}</table></td>${T.hdrR.length ? `<td class="hr"><table class="ftab">${fieldRows(T.hdrR, {})}</table></td>` : ''}</tr></table>
    ${det ? `<hr>${detEntryHTML(T, kind)}<div class="gridwrap"><table class="grid dgrid"><thead></thead><tbody></tbody></table></div>` : ''}
    <hr><div class="sumbar"></div></div>${footHTML(T.btns, T.lbl)}`;
  const form = $('.kform', el);
  // tombol cari subjek (pelanggan/penerima) di kas bank
  const subjIn = $('[data-n="subj"]', form);
  if (subjIn) { subjIn.classList.add('up'); subjIn.insertAdjacentHTML('afterend', ' <input type="button" class="in subjb" value="..">'); }

  const data = () => cur ? cur.data : {};
  const canEdit = () => !!cur && data().validasi !== 'SUDAH' && (!T.editBtn || editing);
  const readHdr = () => { const x = readFields(form, inFields.filter(f => f.t !== 'subj')); if (subjIn) x.subj = U(subjIn.value).trim(); return x; };
  const fillHdr = () => {
    const x = data();
    for (const f of hdrFields) {
      if (f.ro) { const e = $(`[data-ro="${f.n}"]`, form); if (e) e.value = cur ? f.ro(x) : ''; continue; }
      if (f.t === 'lk') { setVal(form, f.n, x[f.n] || ''); const nn = $(`[data-nn="${f.n}"]`, form); const ld = lkDef(f, x); if (nn) nn.value = x[f.n] && ld ? D.nama(ld.kind, x[f.n]) : ''; continue; }
      if (f.t === 'sel') { setVal(form, f.n, x[f.n] ?? f.o[0][0]); continue; }
      if (f.t === 'num') { setVal(form, f.n, x[f.n] === '' || x[f.n] == null ? '' : fmt(x[f.n])); continue; }
      setVal(form, f.n, x[f.n] ?? '');
    }
  };
  const refreshRo = () => { const x = data(); for (const f of hdrFields) if (f.ro) { const e = $(`[data-ro="${f.n}"]`, form); if (e) e.value = cur ? f.ro(x) : ''; } };
  const drawSums = () => { $('.sumbar', form).innerHTML = cur && T.sums ? T.sums(data()).map(([a, b, big]) => `<span class="${big ? 'big' : ''}">${esc(a)} : <b>${esc(b)}</b></span>`).join('') : ''; };
  const state = () => {
    const ce = canEdit();
    setEnabled(form, ce);
    if (subjIn) subjIn.disabled = !ce;
    if (det) setEnabled(form, ce, '.din');
    const val = data().validasi === 'SUDAH';
    btnState(el, { tambah: true, hapus: !!cur && !val, cari: true, posting: !!cur && !val, validasi: !!cur && !val && (!T.editBtn || !editing || true), simpan: !!cur && !val && (!T.editBtn || editing), ubah: !!cur && !val && T.editBtn && !editing, jurnal: !!cur && kind !== 'gr', cetak: !!cur, arhistory: !!cur, aphistory: !!cur, proses: !!cur && !val && editing });
    $$('.dg-act', form).forEach(b => b.disabled = !ce);
  };
  const render = () => { fillHdr(); drawGrid(); drawSums(); state(); clearEntry(); };

  // ---------- simpan ----------
  async function save(silent) {
    if (!cur) return;
    Object.assign(cur.data, readHdr());
    if (T.fa) cur.data.dep_month = depMonth(cur.data), cur.data.top = r2(T.fa === 'A' ? num(cur.data.harga) - num(cur.data.cash) : 0), T.fa === 'B' && (cur.data.cash = cur.data.harga);
    if (kind === 'dis') { cur.data.harga = sum(cur.data.lines || [], l => l.jual); cur.data.top = r2(cur.data.harga - num(cur.data.cash)); }
    if (!cur.data.tgl) cur.data.tgl = today();
    try {
      if (!cur.data.nofaktur) {
        let pre = tr.pre;
        if (kind === 'bkm' || kind === 'bkk') { const b = D.byKode('bank', cur.data.bank); pre = ((b && b.data.kdakt) || 'BK') + (kind === 'bkm' ? 'M' : 'K'); }
        cur.data.nofaktur = await nextNo(pre, cur.data.tgl);
      }
      await put({ id: cur.id, kind, data: cur.data });
      cur = { ...D.get(cur.id), data: { ...D.get(cur.id).data } };
      refreshRo();
      if (!silent) flash(el, 'data tersimpan (' + cur.data.nofaktur + ')');
      return true;
    } catch (e) { kAlert(e.message); return false; }
  }
  const autosave = () => { if (!cur || !cur.data.nofaktur || T.editBtn) return; clearTimeout(saveT); saveT = setTimeout(() => save(true), 700); };
  form.addEventListener('change', e => {
    if (!cur || !e.target.matches('.in')) return;
    Object.assign(cur.data, readHdr());
    if (kind === 'si' && e.target.dataset.n === 'ppn') { /* total berubah */ }
    refreshRo(); drawSums(); autosave();
  });
  bindInputs(form, () => [...hdrFields, ...detFields()], (n, row) => {
    if (!cur) return;
    if (n === 'cust' && kind === 'si' && row) { setVal(form, 'top', fmt(row.top || 0)); }
    if (n === 'grp' && row && T.fa) { for (const [a, b] of [['glasset', 'glasset'], ['glakdep', 'glakdep'], ['gldep', 'gldep']]) { setVal(form, a, row[b] || ''); const nn = $(`[data-nn="${a}"]`, form); if (nn) nn.value = D.nama('coa', row[b]); } setVal(form, 'bulan', row.bulan || 0); }
    if (n === 'item' && kind === 'pc') { /* satuan */ }
    if (inFields.some(f => f.n === n)) { Object.assign(cur.data, readHdr()); refreshRo(); drawSums(); autosave(); }
    if (n === 'egl' || n === 'eref') onEntryLk(n, row);
  });

  // ---------- subjek kas bank ----------
  form.addEventListener('click', e => {
    if (!e.target.classList.contains('subjb') || e.target.disabled) return;
    const kinds = kind === 'bkm' ? ['cust', 'kary', 'sup'] : ['sup', 'kary', 'cust'];
    const rows = kinds.flatMap(k => D.all(k).map(d => ({ ...d.data, _k: { cust: 'CUSTOMER', sup: 'SUPPLIER', kary: 'KARYAWAN' }[k], _kind: k })));
    cariPopup('cari ' + (kind === 'bkm' ? 'Pelanggan' : 'Penerima'), rows, [['Kode', 'kode'], ['Nama', 'nama'], ['Jenis', '_k'], ['Alamat', r => String(r.alamat || '').slice(0, 25)]], r => {
      subjIn.value = r.nama; cur.data.subj = r.nama; cur.data.subj_kode = r.kode; cur.data.subj_kind = r._kind;
    }, { w: 700 });
  });

  // ---------- detail ----------
  function detFields() {
    if (det === 'bank') return [{ n: 'egl', t: 'lk', lk: (kind === 'bkm' ? 'coain' : 'coaout') }, { n: 'eref', t: 'lk', lk: 'cust' }];
    if (det === 'mj') return [{ n: 'egl', t: 'lk', lk: 'coamemo' }];
    return [];
  }
  const ent = sel => $(sel, form);
  function clearEntry() {
    eIdx = -1; if (!det) return;
    $$('.dent input[type=text]', form).forEach(i => i.value = '');
    const s = ent('.e-tipe'); if (s) s.selectedIndex = 0;
  }
  function drawGrid() {
    if (!det) return;
    const x = data(), lines = x.lines || [];
    const th = detCols(T, kind);
    $('.dgrid thead', form).innerHTML = `<tr>${th.map(c => `<th class="${c[2] ? 'r' : ''}">${esc(c[0])}</th>`).join('')}<th></th></tr>`;
    $('.dgrid tbody', form).innerHTML = lines.map((l, i) => `<tr class="${i % 2 ? 'even' : 'odd'}${i === eIdx ? ' sel' : ''}" data-i="${i}">${th.map(c => { const v = c[1](l, x, i); return `<td class="${c[2] ? 'r' : ''}">${esc(c[2] && typeof v === 'number' ? fmt(v) : v ?? '')}</td>`; }).join('')}<td class="act"><input type="button" class="dg-act" data-a="ubah" data-i="${i}" value="ubah"> <input type="button" class="dg-act" data-a="hapus" data-i="${i}" value="hapus"></td></tr>`).join('') || `<tr><td colspan="${th.length + 1}" class="kosong">&nbsp;</td></tr>`;
    $$('.dg-act', form).forEach(b => b.disabled = !canEdit());
  }
  form.addEventListener('click', e => {
    const tr = e.target.closest('.dgrid tbody tr[data-i]');
    if (tr && !e.target.closest('.dg-act')) { if (canEdit()) loadEntry(+tr.dataset.i); return; }
    const b = e.target.closest('.dg-act'); if (!b || b.disabled) return;
    const i = +b.dataset.i;
    if (b.dataset.a === 'hapus') { cur.data.lines.splice(i, 1); afterLines(); return; }
    loadEntry(i);
  });
  async function afterLines() {
    eIdx = -1; drawGrid(); drawSums(); refreshRo(); clearEntry();
    if (!T.editBtn) await save(true);
    state();
    const k = ent('.e-kode'); if (k && !k.disabled) k.focus();
  }
  function loadEntry(i) {
    const l = cur.data.lines[i]; eIdx = i; drawGrid();
    if (det === 'item' || det === 'pi') {
      const it = D.byKode('item', l.item);
      ent('.e-kode') && (ent('.e-kode').value = l.item); ent('.e-nama').value = it ? it.data.nama : l.item;
      ent('.e-sat').value = it ? D.nama('sat', it.data.sat) : '';
      if (ent('.e-hrg')) ent('.e-hrg').value = fmt(l.hrg); if (ent('.e-disc')) ent('.e-disc').value = fmt(l.disc || 0);
      ent('.e-qty').value = fmt(l.qty); calcEntry(); ent('.e-qty').focus();
    } else if (det === 'bank') {
      ent('.e-tipe').value = l.tipe; setVal(form, 'egl', l.gl || ''); ent('[data-nn="egl"]').value = D.nama('coa', l.gl);
      setVal(form, 'eref', l.ref || ''); ent('[data-nn="eref"]').value = l.refnama || ''; ent('.e-ket').value = l.ket || ''; ent('.e-jml').value = fmt(l.jml); ent('.e-sisa').value = l.sisa != null ? fmt(l.sisa) : '';
      ent('.e-jml').focus();
    } else if (det === 'mj') {
      setVal(form, 'egl', l.gl); ent('[data-nn="egl"]').value = D.nama('coa', l.gl); ent('.e-ref').value = l.ref || ''; ent('.e-div').value = l.div || ''; ent('.e-ket').value = l.ket || '';
      ent('.e-deb').value = fmt(l.debet); ent('.e-kre').value = fmt(l.kredit); showSaldo(l.gl);
    } else if (det === 'dis') {
      ent('.e-asset').value = l.kode; ent('.e-anama').value = l.nama; ent('.e-nb').value = fmt(l.nb); ent('.e-jual').value = fmt(l.jual); ent('.e-jual').focus();
    } else if (det === 'dep') { ent('.e-dnilai').value = fmt(l.nilai); ent('.e-dnilai').focus(); }
  }
  function calcEntry() {
    if (!ent('.e-tot')) return;
    ent('.e-tot').value = fmt(num(ent('.e-qty').value) * num(ent('.e-hrg') ? ent('.e-hrg').value : 0) * (1 - num(ent('.e-disc') ? ent('.e-disc').value : 0) / 100));
  }
  form.addEventListener('input', e => { if (e.target.matches('.e-qty,.e-hrg,.e-disc')) calcEntry(); });
  const itemLk = () => LK[T.itemLk || 'item'];
  function pickItem(kode) {
    const it = D.byKode('item', kode); const def = itemLk();
    if (!it || (def.f && !def.f(it.data))) { kAlert('kode item ' + kode + ' tidak ditemukan' + (T.itemLk === 'itemUse' ? ' / tidak boleh dipakai' : '')); return false; }
    if (T.scan) { // invoice penjualan: langsung tambah qty 1
      const ex = (cur.data.lines || []).findIndex(l => l.item === it.data.kode);
      if (ex >= 0) cur.data.lines[ex].qty = num(cur.data.lines[ex].qty) + 1;
      else (cur.data.lines = cur.data.lines || []).push({ item: it.data.kode, hrg: num(it.data.hrg_jual), disc: 0, qty: 1 });
      const st = stockOf(it.data.kode, cur.data.lok);
      const need = sum(cur.data.lines.filter(l => l.item === it.data.kode), l => l.qty);
      if (cur.data.lok && st < need) kAlert('kode item ' + it.data.kode + ' stok tidak memenuhi (stok ' + fmt(st) + ')');
      afterLines(); return true;
    }
    ent('.e-kode').value = it.data.kode; ent('.e-nama').value = it.data.nama; ent('.e-sat').value = D.nama('sat', it.data.sat);
    if (ent('.e-hrg')) ent('.e-hrg').value = fmt(kind === 'adj' ? r2(ledger().avg.get(it.data.kode) || 0) : num(it.data.hrg_jual));
    if (ent('.e-disc')) ent('.e-disc').value = '0';
    ent('.e-qty').value = '1'; calcEntry(); ent('.e-qty').focus();
    return true;
  }
  form.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t.matches('.e-kode') && t.value.trim()) { e.preventDefault(); const ok = pickItem(U(t.value.trim())); if (ok && T.scan) t.value = ''; return; }
    if (t.matches('.dent input[type=text]')) { e.preventDefault(); const b = ent('.e-save'); b && !b.disabled && b.click(); }
  });
  form.addEventListener('click', async e => {
    const t = e.target;
    if (t.matches('.e-cari') && !t.disabled) {
      if (det === 'pi') return cariGR();
      if (det === 'pc') return cariUsage();
      if (det === 'dis') return cariAsset();
      const def = itemLk(); let rows = D.all('item').map(d => d.data); if (def.f) rows = rows.filter(def.f);
      const lok = cur.data.lok;
      cariPopup('cari item', rows, [...def.cols, ...(lok ? [['Stok', r => stockOf(r.kode, lok), 1]] : [])], r => { if (pickItem(r.kode) && T.scan) ent('.e-kode').value = ''; });
    }
    if (t.matches('.e-save') && !t.disabled) entrySave();
    if (t.matches('.e-semua') && !t.disabled) bayarSemua();
    if (t.matches('.e-proses') && !t.disabled) prosesDep();
  });
  function entrySave() {
    const L2 = cur.data.lines = cur.data.lines || [];
    if (det === 'item' || det === 'pi') {
      const kode = U((ent('.e-kode') || { value: '' }).value.trim()) || (eIdx >= 0 ? L2[eIdx].item : '');
      if (!kode) return;
      const qty = num(ent('.e-qty').value);
      if (T.neg ? qty === 0 : qty <= 0) return kAlert(T.neg ? 'qty tidak boleh 0' : 'qty harus > 0');
      if (T.intq && Math.floor(qty) !== qty) return kAlert('qty tidak boleh pecahan');
      const it = D.byKode('item', kode); if (!it) return kAlert('kode item ' + kode + ' tidak ditemukan');
      const ln = { ...(eIdx >= 0 ? L2[eIdx] : {}), item: kode, qty };
      if (ent('.e-hrg')) ln.hrg = num(ent('.e-hrg').value);
      if (ent('.e-disc')) ln.disc = num(ent('.e-disc').value);
      if (kind === 'si') {
        const g = D.byKode('grup', it.data.grup), mh = num(it.data.hrg_jual);
        if (g && g.data.tipe_hrg === '1' && ln.hrg !== mh) return kAlert('harga ' + kode + ' harus sesuai master (' + fmt(mh) + ')');
        if (g && g.data.tipe_hrg === '2' && ln.hrg < mh) return kAlert('harga ' + kode + ' hanya bisa naik dari master (' + fmt(mh) + ')');
        if (g && num(ln.disc) > num(g.data.max_disc)) return kAlert('diskon maksimal kelompok ' + g.data.nama + ' = ' + fmt(g.data.max_disc) + '%');
      }
      if (det === 'pi' && ln.gr) { const rest = grRemain(ln.gr, kode, cur.id); if (qty > rest + 0.0001) return kAlert('qty melebihi sisa penerimaan ' + ln.gr + ' (' + fmt(rest) + ')'); }
      if (eIdx >= 0) L2[eIdx] = ln; else { const ex = L2.findIndex(l => l.item === kode && !l.gr); if (ex >= 0 && det === 'item' && !T.price) L2[ex].qty = num(L2[ex].qty) + qty; else L2.push(ln); }
      if (['ks', 'kt', 'kr', 'pu'].includes(kind) && qty > 0) { const st = stockOf(kode, cur.data.lok); const need = sum(L2.filter(l => l.item === kode), l => l.qty); if (st < need) kAlert('kode item ' + kode + ' stok tidak memenuhi (stok ' + fmt(st) + ')'); }
      afterLines();
    } else if (det === 'bank') {
      const tipe = ent('.e-tipe').value; if (!tipe) return kAlert('pilih tipe ' + (kind === 'bkm' ? 'penerimaan' : 'pengeluaran'));
      const jml = num(ent('.e-jml').value); if (jml <= 0) return kAlert('nilai harus > 0');
      const ref = U($('[data-n="eref"]', form).value.trim()), g = U($('[data-n="egl"]', form).value.trim());
      if ((tipe === 'IN' || tipe === 'OUT') && !D.byKode('coa', g)) return kAlert('buku besar belum diisi');
      if ((tipe === 'AR' || tipe === 'AP') && !ref) return kAlert('no referensi (invoice) belum diisi');
      if ((tipe === 'KB' || tipe === 'TT') && !ref) return kAlert('no referensi (' + (tipe === 'KB' ? 'karyawan' : 'customer') + ') belum diisi');
      const os = openItem(tipe, ref, cur.id, eIdx);
      if ((tipe === 'AR' || tipe === 'AP') && os && jml > os.sisa + 0.5) return kAlert('nilai melebihi sisa ' + fmt(os.sisa));
      const ln = { tipe, gl: (tipe === 'IN' || tipe === 'OUT') ? g : tipe === 'AP' && os ? os.gl : '', ref, refnama: $('[data-nn="eref"]', form).value, ket: U(ent('.e-ket').value.trim()), jml, sisa: os ? os.sisa : null };
      if (eIdx >= 0) L2[eIdx] = ln; else L2.push(ln);
      afterLines();
    } else if (det === 'mj') {
      const g = U($('[data-n="egl"]', form).value.trim()); if (!D.byKode('coa', g)) return kAlert('buku besar belum diisi');
      const d1 = num(ent('.e-deb').value), k1 = num(ent('.e-kre').value);
      if (!d1 && !k1) return kAlert('debet / kredit belum diisi'); if (d1 && k1) return kAlert('isi debet atau kredit saja');
      const ln = { gl: g, ref: U(ent('.e-ref').value.trim()), div: U(ent('.e-div').value.trim()), ket: U(ent('.e-ket').value.trim()), debet: d1, kredit: k1 };
      if (eIdx >= 0) L2[eIdx] = ln; else L2.push(ln);
      afterLines();
    } else if (det === 'dis') {
      if (eIdx < 0) return kAlert('pilih asset dengan tombol cari');
      L2[eIdx].jual = num(ent('.e-jual').value); afterLines();
    } else if (det === 'dep') {
      if (eIdx < 0) return; L2[eIdx].nilai = num(ent('.e-dnilai').value); afterLines();
    }
  }
  // ----- kas bank -----
  function openItem(tipe, ref, selfId, selfIdx) {
    const R = ledger(); const m = tipe === 'AR' ? R.ar : tipe === 'AP' ? R.ap : null;
    if (!m || !m.has(ref)) return null;
    const a = m.get(ref);
    let pend = 0; // pembayaran draft lain (belum tervalidasi) termasuk baris lain dokumen ini
    for (const d of S.docs.values()) if (!d.del && (d.kind === 'bkm' || d.kind === 'bkk') && !isVal(d)) (d.id === selfId ? cur.data.lines : d.data.lines || []).forEach((l, i) => { if (l.tipe === tipe && l.ref === ref && !(d.id === selfId && i === selfIdx)) pend += num(l.jml); });
    return { ...a, sisa: r2(a.total - a.bayar - pend) };
  }
  function onEntryLk(n, row) {
    if (n === 'eref' && row && det === 'bank') { const t = ent('.e-tipe').value; const os = openItem(t, row.kode || row.no, cur.id, eIdx); ent('.e-sisa').value = os ? fmt(os.sisa) : ''; if (os) ent('.e-jml').value = fmt(os.sisa); }
    if (n === 'egl' && det === 'mj' && row) showSaldo(row.kode);
  }
  function showSaldo(g) { const s = glSum('', '', j => j.gl === g).get(g) || { d: 0, k: 0 }; const b = s.d - s.k; ent('.e-sdeb').value = b > 0 ? fmt(b) : '0'; ent('.e-skre').value = b < 0 ? fmt(-b) : '0'; }
  if (det === 'bank') {
    form.addEventListener('change', e => {
      if (!e.target.matches('.e-tipe')) return;
      const t = e.target.value, glIn = $('[data-n="egl"]', form), glN = $('[data-nn="egl"]', form);
      const auto = { AR: gl('gl_piutang'), AP: gl('gl_hutang'), KB: gl('gl_kasbon'), TT: gl('gl_titipan') }[t];
      glIn.value = auto || ''; glN.value = auto ? D.nama('coa', auto) : ''; glIn.disabled = !!auto || !canEdit(); $('.lkb[data-n="egl"]', form).disabled = !!auto || !canEdit();
      $('[data-n="eref"]', form).value = ''; $('[data-nn="eref"]', form).value = ''; ent('.e-sisa').value = '';
    });
    // no referensi diketik manual → cari sesuai tipe
    form.addEventListener('focusout', e => {
      if (!e.target.matches('[data-n="eref"]')) return;
      const v = U(e.target.value.trim()), t = ent('.e-tipe').value, nn = $('[data-nn="eref"]', form);
      if (!v) { nn.value = ''; return; }
      let r = null;
      if (t === 'AR' || t === 'AP') { const a = (t === 'AR' ? ledger().ar : ledger().ap).get(v); if (a) r = { no: v, nama: a.nama }; }
      else if (t === 'KB' || t === 'TT') { const d = D.byKode(t === 'KB' ? 'kary' : 'cust', v); if (d) r = d.data; }
      else return;
      e.target.value = v;
      if (r) { nn.value = r.nama; onEntryLk('eref', r); } else { nn.value = '(tidak ditemukan)'; ent('.e-sisa').value = ''; }
    });
    // lookup referensi tergantung tipe
    form.addEventListener('click', e => {
      const b = e.target.closest('.e-refb'); if (!b || b.disabled) return;
      const t = ent('.e-tipe').value; const R = ledger();
      const pick = r => { $('[data-n="eref"]', form).value = r.kode || r.no; $('[data-nn="eref"]', form).value = r.nama; onEntryLk('eref', r); };
      if (t === 'AR' || t === 'AP') {
        const sk = cur.data.subj_kode;
        let rows = [...(t === 'AR' ? R.ar : R.ap).values()].map(a => openItem(t, a.no, cur.id, eIdx)).filter(a => a && a.sisa > 0.5);
        if (sk && rows.some(a => a.subj === sk)) rows = rows.filter(a => a.subj === sk);
        cariPopup('cari invoice ' + (t === 'AR' ? 'piutang' : 'hutang'), rows, [['No Bukti', 'no'], ['Tgl', 'tgl'], [t === 'AR' ? 'Customer' : 'Supplier', 'nama'], ['Keterangan', 'ket'], ['Total', 'total', 1], ['Sisa', 'sisa', 1]], pick, { w: 860 });
      } else if (t === 'KB') cariPopup('cari karyawan', D.all('kary').map(d => d.data), [['Kode', 'kode'], ['Nama', 'nama'], ['Kasbon', r => (R.kasbon.get(r.kode) || { n: 0 }).n, 1]], pick);
      else if (t === 'TT') cariPopup('cari customer', D.all('cust').map(d => d.data), [['Kode', 'kode'], ['Nama', 'nama'], ['Titipan', r => (R.titip.get(r.kode) || { n: 0 }).n, 1]], pick);
      else kAlert('no referensi hanya untuk pelunasan / kasbon / titipan; untuk tipe ini boleh diketik bebas');
    });
  }
  function bayarSemua() {
    const t = kind === 'bkm' ? 'AR' : 'AP'; const sk = cur.data.subj_kode;
    if (!sk) return kAlert('pilih ' + (kind === 'bkm' ? 'pelanggan' : 'penerima') + ' dulu (tombol .. di sebelah nama)');
    const m = kind === 'bkm' ? ledger().ar : ledger().ap; let n = 0;
    for (const a of m.values()) { if (a.subj !== sk) continue; const os = openItem(t, a.no, cur.id, -1); if (!os || os.sisa <= 0.5) continue; cur.data.lines = cur.data.lines || []; if (cur.data.lines.some(l => l.tipe === t && l.ref === a.no)) continue; cur.data.lines.push({ tipe: t, gl: t === 'AR' ? gl('gl_piutang') : a.gl || gl('gl_hutang'), ref: a.no, refnama: a.nama, ket: 'PELUNASAN ' + a.no, jml: os.sisa, sisa: os.sisa }); n++; }
    if (!n) kAlert('tidak ada invoice terbuka untuk ' + (cur.data.subj || sk)); afterLines();
  }
  // ----- invoice pembelian dari penerimaan barang -----
  function grRemain(grNo, item, selfId) {
    const g = D.byNo(grNo); if (!g) return 0;
    let q = sum((g.data.lines || []).filter(l => l.item === item), l => l.qty);
    for (const d of D.all('pi')) for (const l of (d.id === selfId ? cur.data.lines : d.data.lines) || []) if (l.gr === grNo && l.item === item && d.id !== selfId) q -= num(l.qty);
    if (selfId === cur.id) for (const l of cur.data.lines || []) if (l.gr === grNo && l.item === item && (eIdx < 0 || cur.data.lines[eIdx] !== l)) q -= num(l.qty);
    return q;
  }
  function cariGR() {
    const sup = cur.data.sup = U($('[data-n="sup"]', form).value.trim());
    if (!sup) return kAlert('supplier belum diisi');
    const rows = D.all('gr').filter(d => isVal(d) && d.data.sup === sup).map(d => ({ ...d.data, sisa: sum(d.data.lines || [], l => Math.max(0, grRemain(d.data.nofaktur, l.item, cur.id))) })).filter(r => r.sisa > 0);
    cariPopup('cari penerimaan barang', rows, [['No_Bukti', 'nofaktur'], ['Tgl', 'tgl'], ['Keterangan', 'ket'], ['No_Ekternal', 'no_extrn'], ['Sisa_Qty', 'sisa', 1]], r => {
      for (const l of r.lines || []) { const rest = grRemain(r.nofaktur, l.item, cur.id); if (rest <= 0) continue; const last = lastBuy(l.item); (cur.data.lines = cur.data.lines || []).push({ item: l.item, qty: rest, hrg: last, disc: 0, gr: r.nofaktur }); }
      if (!cur.data.no_extrn && r.no_extrn) { cur.data.no_extrn = r.no_extrn; setVal(form, 'no_extrn', r.no_extrn); }
      afterLines();
    });
  }
  function lastBuy(item) { let best = null; for (const d of D.all('pi')) for (const l of d.data.lines || []) if (l.item === item && (!best || d.data.tgl > best.t)) best = { t: d.data.tgl, h: num(l.hrg) }; return best ? best.h : 0; }
  // ----- selesai produksi dari pemakaian -----
  function cariUsage() {
    const used = new Set(); for (const d of D.all('pc')) if (d.id !== cur.id) for (const l of d.data.lines || []) used.add(l.pu + '|' + l.li);
    for (const l of cur.data.lines || []) used.add(l.pu + '|' + l.li);
    const rows = []; for (const d of D.all('pu')) if (isVal(d)) (d.data.lines || []).forEach((l, i) => { if (!used.has(d.id + '|' + i)) rows.push({ pu: d.id, li: i, item: l.item, nama: D.nama('item', l.item), ket: d.data.ket, no: d.data.nofaktur, tgl: d.data.tgl, qty: num(l.qty), nilai: num((ledger().cost.get(d.id) || [])[i]) }); });
    cariPopup('cari pemakaian barang', rows, [['Kode_Item', 'item'], ['Nama_Item', 'nama'], ['Keterangan', 'ket'], ['No_Bukti', 'no'], ['Tgl', 'tgl'], ['Qty', 'qty', 1]], r => { (cur.data.lines = cur.data.lines || []).push({ pu: r.pu, li: r.li, item: r.item, qty: r.qty, no: r.no, tgl: r.tgl }); afterLines(); }, { w: 900 });
  }
  // ----- disposal -----
  function cariAsset() {
    const R = ledger(), inDoc = new Set((cur.data.lines || []).map(l => l.asset));
    const busy = new Set(); for (const d of D.all('dis')) if (d.id !== cur.id) for (const l of d.data.lines || []) busy.add(l.asset);
    const rows = [...R.fa.values()].filter(a => a.kind === 'fa' && !a.dis && !inDoc.has(a.id) && !busy.has(a.id)).map(a => ({ ...a, nb: r2(a.harga - a.akum) }));
    cariPopup('cari asset', rows, [['Kode', 'kode'], ['Nama', 'nama'], ['TglBeli', 'tgl'], ['Harga', 'harga', 1], ['Akum', 'akum', 1], ['NilaiBuku', 'nb', 1]], r => { (cur.data.lines = cur.data.lines || []).push({ asset: r.id, kode: r.kode, nama: r.nama, nb: r.nb, jual: r.nb }); afterLines(); loadEntry(cur.data.lines.length - 1); });
  }
  // ----- depresiasi -----
  function prosesDep() {
    Object.assign(cur.data, readHdr());
    const R = ledger(), per = ym(cur.data.tgl), tp = cur.data.tipe || '1', lines = [];
    const done = new Set(); for (const d of D.all('dep')) if (d.id !== cur.id && ym(d.data.tgl) === per) for (const l of d.data.lines || []) done.add(l.asset);
    for (const a of R.fa.values()) {
      if (a.dis || done.has(a.id) || a.tgl > cur.data.tgl || !a.perbln || !a.gldep || !a.glakdep) continue;
      if (tp !== '1' && (a.kind === 'fa' ? 'A' : 'B') !== tp) continue;
      const rest = r2(a.harga - a.nakhir - a.akum); if (rest <= 0) continue;
      lines.push({ asset: a.id, kode: a.kode, nama: a.nama, harga: a.harga, akum: a.akum, nilai: Math.min(a.perbln, rest) });
    }
    cur.data.lines = lines; if (!lines.length) kAlert('tidak ada asset yang perlu didepresiasi untuk periode ' + per);
    eIdx = -1; drawGrid(); drawSums(); state();
  }

  // ---------- tombol ----------
  const checks = () => {
    const x = data(), e = [];
    for (const f of inFields) if (f.req && (x[f.n] === '' || x[f.n] == null || (f.t === 'num' && !num(x[f.n])))) e.push(f.l + ' belum diisi');
    for (const f of inFields) if (f.t === 'lk' && x[f.n]) { const ld = lkDef(f, x); const dd = D.byKode(ld.kind, x[f.n]); if (!dd || (ld.f && !ld.f(dd.data))) e.push(f.l + ' "' + x[f.n] + '" tidak valid'); }
    if (det && det !== 'dep' && !(x.lines || []).length) e.push('Data masih kosong');
    if (det === 'dep' && !(x.lines || []).length) e.push('Belum ada asset (klik proses)');
    if (!x.ket && inFields.some(f => f.n === 'ket') && kind !== 'fa' && kind !== 'bd') e.push('Keterangan belum diisi');
    if (kind === 'si' && x.top === '') e.push('Termin pembayaran belum diisi');
    if (kind === 'pi' || kind === 'si') (x.lines || []).forEach(l => { if (!(num(l.hrg) > 0)) e.push('harga ' + l.item + ' belum diisi'); });
    if (['ks', 'kt', 'kr'].includes(kind)) { if (!x.lok || !x.lok2) e.push('lokasi asal/tujuan belum diisi'); if (x.lok === x.lok2) e.push('lokasi asal dan tujuan sama'); }
    if (kind === 'mj') { const dd = sum(x.lines || [], l => l.debet), kk = sum(x.lines || [], l => l.kredit); if (Math.abs(dd - kk) > 0.5) e.push('Total debet (' + fmt(dd) + ') dan kredit (' + fmt(kk) + ') tidak seimbang'); }
    if ((kind === 'bkm' || kind === 'bkk') && !x.bank) e.push('Kode Bank belum diisi');
    if (kind === 'fa' && num(x.cash) > 0 && !x.bank) e.push('bank pembayaran tunai belum diisi');
    if (kind === 'fa' && num(x.cash) > num(x.harga)) e.push('dibayar tunai melebihi harga');
    if (kind === 'dis' && num(x.cash) > 0 && !x.bank) e.push('bank penerimaan tunai belum diisi');
    if (T.fa && D.all(kind).some(d => d.id !== cur.id && d.data.kode === x.kode)) e.push('Kode "' + x.kode + '" sudah dipakai');
    if (S.tutup && x.tgl && x.tgl <= S.tutup) e.push('tanggal sudah tutup buku (' + S.tutup + ')');
    return e;
  };
  function stockWarn() {
    const x = data(), w = [];
    if (!['si', 'ks', 'kt', 'kr', 'pu'].includes(kind) && !(kind === 'adj')) return w;
    const need = new Map(); for (const l of x.lines || []) if (num(l.qty) > 0) need.set(l.item, (need.get(l.item) || 0) + num(l.qty));
    for (const [it, q] of need) { const st = stockOf(it, x.lok, cur.id); if (st < q) w.push(it + ' perlu ' + fmt(q) + ', stok ' + fmt(st)); }
    return w;
  }
  const act = {
    reload: () => { cur = null; editing = false; render(); },
    help: () => kAlert(HELP.trx),
    tambah: () => { cur = { id: kind + '-' + uid(''), kind, data: { tgl: today(), validasi: 'BELUM', wh: curWh(), lines: [], ...(T.def ? T.def() : {}) }, _new: 1 }; editing = true; render(); const f = $('.in:not([disabled])', form); f && f.focus(); },
    cari: () => {
      const rows = D.all(kind).filter(d => !d.data.wh || d.data.wh === curWh()).sort((a, b) => (b.data.tgl || '').localeCompare(a.data.tgl || '') || (b.data.nofaktur || '').localeCompare(a.data.nofaktur || '')).map(d => ({ ...d.data, _id: d.id }));
      cariPopup('cari ' + tr.t, rows, T.cols, r => { const d = D.get(r._id); cur = { ...d, data: JSON.parse(JSON.stringify(d.data)) }; editing = !T.editBtn; render(); }, { w: 940 });
    },
    ubah: () => { if (!cur) return; editing = true; state(); },
    simpan: async () => { if (!cur) return; Object.assign(cur.data, readHdr()); if (await save()) { editing = false; state(); } },
    hapus: async () => {
      if (!cur) return;
      if (data().validasi === 'SUDAH') return kAlert('data sudah divalidasi\ntidak dapat dihapus');
      if (!confirm('Yakin akan hapus no bukti \n' + (data().nofaktur || '(baru)') + ' ?')) return;
      if (D.get(cur.id)) { try { await put({ id: cur.id, kind, data: cur.data, del: true }); } catch (e) { return kAlert(e.message); } }
      kAlert('data berhasil di hapus'); cur = null; render();
    },
    posting: () => validate(), validasi: () => validate(),
    jurnal: () => showJournal(cur),
    cetak: () => printDoc(kind, cur),
    arhistory: () => showHistory('AR', cur), aphistory: () => showHistory('AP', cur),
    proses: () => prosesDep(),
  };
  async function validate() {
    if (!cur) return;
    Object.assign(cur.data, readHdr());
    if (data().validasi === 'SUDAH') return kAlert('data sudah divalidasi, tidak bisa divalidasi ulang');
    const e = checks(); if (e.length) return kAlert(e.join('\n'));
    const w = stockWarn();
    if (!confirm((w.length ? 'PERINGATAN stok tidak memenuhi:\n' + w.join('\n') + '\n\n' : '') + 'Yakin akan melakukan simpan dan validasi ?')) return;
    if (!cur.data.nofaktur && !(await save(true))) return;
    const before = cur.data.validasi; cur.data.validasi = 'SUDAH'; cur.data.val_by = S.user.login; cur.data.val_at = new Date().toISOString();
    if (await save(true)) { editing = false; render(); kAlert('Transaksi No : ' + cur.data.nofaktur + ' berhasil di simpan dan validasi'); }
    else cur.data.validasi = before;
  }
  bindFoot(el, act);
  el._onData = () => { if (cur && D.get(cur.id) && !canEdit()) { const d = D.get(cur.id); cur = { ...d, data: JSON.parse(JSON.stringify(d.data)) }; render(); } };
  render();
}

function detEntryHTML(T, kind) {
  const d = T.det;
  if (d === 'item' || d === 'pi') return `<div class="dent">${T.dlbl ? `<b>${esc(T.dlbl)}</b> ` : ''}${d === 'pi' ? `<input type="button" class="din e-cari" value="CARI PENERIMAAN BARANG"> <input type="text" class="e-kode-ro" disabled style="width:105px" placeholder="Kode Item"> ` : `<input type="text" class="din e-kode up" style="width:112px" placeholder="Kode Item" autocomplete="off"> <input type="button" class="din e-cari" value="${T.scan ? '+' : '-- CARI KODE ITEM --'}"> `}<input type="text" class="e-nama" disabled style="width:${d === 'pi' ? 420 : 399}px" placeholder="Nama Item">${T.price ? ` <input type="text" class="din num e-hrg" style="width:84px" placeholder="${T.plbl || 'Harga Satuan'}">` : ''}${T.disc ? ` <input type="text" class="din num e-disc" style="width:56px" placeholder="Diskon">%` : ''} <input type="text" class="din num e-qty" style="width:${T.price ? 56 : 105}px" placeholder="Qty"> <input type="text" class="e-sat" disabled style="width:${T.price ? 56 : 140}px" placeholder="Satuan">${T.total ? ` <input type="text" class="e-tot" disabled style="width:105px" placeholder="Total">` : ''} <input type="button" class="din e-save" value="simpan"></div>`;
  if (d === 'pc') return `<div class="dent"><input type="button" class="din e-cari" value="+ CARI PEMAKAIAN BARANG"> <i class="hint">bahan dari Pemakaian Barang yang sudah divalidasi dan belum diselesaikan</i></div>`;
  if (d === 'bank') return `<div class="dent bankent"><b>DETAIL ${kind === 'bkm' ? 'PENERIMAAN' : 'PENGELUARAN'}</b><table class="ftab">
    <tr><td class="lbl">Tipe / Divisi</td><td><select class="din e-tipe"><option value="">------ Pilih tipe ${kind === 'bkm' ? 'penerimaan' : 'pengeluaran'} ------</option>${T.tipe.map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select></td></tr>
    <tr><td class="lbl">Buku besar</td><td><input type="text" class="din lk-k up" data-n="egl" style="width:105px"> <input type="button" class="din lkb" data-n="egl" value=".."> <input type="text" class="lk-n" data-nn="egl" style="width:266px" disabled></td></tr>
    <tr><td class="lbl">No Referensi</td><td><input type="text" class="din up" data-n="eref" style="width:140px"> <input type="button" class="din e-refb" value=".."> <input type="text" class="lk-n" data-nn="eref" style="width:371px" disabled></td></tr>
    <tr><td class="lbl">Keterangan</td><td><input type="text" class="din up e-ket" style="width:406px"></td></tr>
    <tr><td class="lbl">${T.jlbl}</td><td><input type="text" class="din num e-jml" style="width:105px"> Sisa <input type="text" class="e-sisa" disabled style="width:91px"> <input type="button" class="din e-save" value="simpan"> <input type="button" class="din e-semua" value="bayar semua"></td></tr></table></div>`;
  if (d === 'mj') return `<div class="dent"><table class="ftab">
    <tr><td class="lbl">Buku besar</td><td><input type="text" class="din lk-k up" data-n="egl" style="width:140px"> <input type="button" class="din lkb" data-n="egl" value=".."> <input type="text" class="lk-n" data-nn="egl" style="width:280px" disabled></td>
    <td class="lbl">No Referensi</td><td><input type="text" class="din up e-ref" style="width:140px"></td></tr>
    <tr><td class="lbl">Saldo</td><td><input type="text" class="e-sdeb" disabled style="width:105px"> / <input type="text" class="e-skre" disabled style="width:105px"></td><td class="lbl">Divisi</td><td><input type="text" class="din up e-div" style="width:105px"></td></tr>
    <tr><td class="lbl">Keterangan</td><td colspan="3"><input type="text" class="din up e-ket" style="width:455px"></td></tr>
    <tr><td class="lbl">Debet / Kredit</td><td colspan="3"><input type="text" class="din num e-deb" style="width:105px"> / <input type="text" class="din num e-kre" style="width:105px"> <input type="button" class="din e-save" value="simpan"></td></tr></table></div>`;
  if (d === 'dis') return `<div class="dent"><b>DETAIL ASSET YANG DIDISPOSAL</b><table class="ftab"><tr><td class="lbl">Asset Dijual</td><td><input type="text" class="e-asset" disabled style="width:70px"> <input type="button" class="din e-cari" value=".."> <input type="text" class="e-anama" disabled style="width:245px"></td></tr>
    <tr><td class="lbl">Nilai Buku</td><td><input type="text" class="e-nb" disabled style="width:140px"></td></tr><tr><td class="lbl">Harga Jual</td><td><input type="text" class="din num e-jual" style="width:140px"> <input type="button" class="din e-save" value="simpan"></td></tr></table></div>`;
  if (d === 'dep') return `<div class="dent"><input type="button" class="din e-proses" value="proses"> <i class="hint">hitung depresiasi/amortisasi semua asset untuk bulan tanggal transaksi</i> &nbsp; nilai baris terpilih <input type="text" class="din num e-dnilai" style="width:120px"> <input type="button" class="din e-save" value="simpan"></div>`;
  return '';
}
function detCols(T, kind) {
  const it = l => D.byKode('item', l.item), nm = l => { const i = it(l); return i ? i.data.nama : l.item; }, sat = l => { const i = it(l); return i ? D.nama('sat', i.data.sat) : ''; };
  if (T.det === 'item' || T.det === 'pi') return [['Kode', l => l.item], ['Nama', nm], ...(T.price ? [[T.plbl || 'Harga', l => num(l.hrg), 1]] : []), ...(T.disc ? [['Diskon', l => num(l.disc || 0), 1]] : []), ['Qty', l => num(l.qty), 1], ['Satuan', sat], ...(T.total ? [['Total', l => kind === 'adj' ? num(l.qty) * num(l.hrg) : lineNet(l), 1]] : []), ...(T.det === 'pi' ? [['Penerimaan', l => l.gr || '']] : [])];
  if (T.det === 'pc') return [['Kode', l => l.item], ['Nama', nm], ['No Bukti', l => l.no], ['Tgl', l => l.tgl], ['Qty', l => num(l.qty), 1], ['Satuan', sat]];
  if (T.det === 'bank') return [['Tipe', l => (T.tipe.find(t => t[0] === l.tipe) || ['', l.tipe])[1]], ['Buku Besar', l => l.gl ? l.gl + ' ' + D.nama('coa', l.gl) : ''], ['No Referensi', l => l.ref], ['Nama', l => l.refnama || ''], ['Keterangan', l => l.ket], [T.jlbl, l => num(l.jml), 1]];
  if (T.det === 'mj') return [['Buku Besar', l => l.gl], ['Nama', l => D.nama('coa', l.gl)], ['Ref', l => l.ref], ['Divisi', l => l.div], ['Keterangan', l => l.ket], ['Debet', l => num(l.debet), 1], ['Kredit', l => num(l.kredit), 1]];
  if (T.det === 'dep') return [['Kode', l => l.kode], ['Nama Asset', l => l.nama], ['Harga', l => num(l.harga), 1], ['Akum s/d lalu', l => num(l.akum), 1], ['Depresiasi', l => num(l.nilai), 1]];
  if (T.det === 'dis') return [['Kode', l => l.kode], ['Nama Asset', l => l.nama], ['Nilai Buku', l => num(l.nb), 1], ['Harga Jual', l => num(l.jual), 1]];
  return [];
}
function curWh() { return S.wh || (S.user && S.user.wareh) || ((D.all('wareh')[0] || { data: {} }).data.kode) || ''; }

function showJournal(cur) {
  if (!cur) return;
  const jr = docJournal(cur);
  const td = sum(jr, j => j.d), tk = sum(jr, j => j.k);
  popup('Jurnal ' + (cur.data.nofaktur || '') + (isVal(cur) ? '' : ' (pratinjau, belum divalidasi)'), `<table class="grid"><thead><tr><th>Kode</th><th>Nama Akun</th><th>Keterangan</th><th class="r">Debet</th><th class="r">Kredit</th></tr></thead><tbody>${jr.map((j, i) => `<tr class="${i % 2 ? 'even' : 'odd'}"><td>${esc(j.gl)}</td><td>${esc(coaNama(j.gl))}</td><td>${esc(j.ket)}</td><td class="r">${j.d ? fmt(j.d) : ''}</td><td class="r">${j.k ? fmt(j.k) : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="kosong">tidak ada jurnal</td></tr>'}</tbody><tfoot><tr><th colspan="3">TOTAL</th><th class="r">${fmt(td)}</th><th class="r">${fmt(tk)}</th></tr></tfoot></table>`, { w: 820 });
}
function showHistory(t, cur) {
  if (!cur) return;
  const a = (t === 'AR' ? ledger().ar : ledger().ap).get(cur.data.nofaktur);
  const rows = a ? (a.pay || []) : [];
  popup('Riwayat ' + (t === 'AR' ? 'Piutang' : 'Hutang') + ' ' + (cur.data.nofaktur || ''), a ? `<table class="ftab"><tr><td>Total ${t === 'AR' ? 'piutang' : 'hutang'}</td><td class="r"><b>${fmt(a.total)}</b></td></tr><tr><td>Dibayar</td><td class="r">${fmt(a.bayar)}</td></tr><tr><td>Sisa</td><td class="r"><b>${fmt(a.total - a.bayar)}</b></td></tr></table>
    <table class="grid"><thead><tr><th>Tgl</th><th>No Bukti</th><th class="r">Jumlah</th></tr></thead><tbody>${rows.map((p, i) => `<tr class="${i % 2 ? 'even' : 'odd'}"><td>${esc(p.tgl)}</td><td>${esc(p.no)}</td><td class="r">${fmt(p.jml)}</td></tr>`).join('') || '<tr><td colspan="3" class="kosong">belum ada pembayaran</td></tr>'}</tbody></table>`
    : '<p>Tidak ada ' + (t === 'AR' ? 'piutang' : 'hutang') + ' (transaksi belum divalidasi atau dibayar tunai penuh).</p>', { w: 560 });
}

/* cetak dokumen transaksi */
function printDoc(kind, cur) {
  if (!cur) return;
  const x = cur.data, T = TDEF[kind], p = P(), tr = TRX[kind];
  const head = `<h2>${esc(p.nama || 'ROKOK PENJUALAN')}</h2><div>${esc(p.alamat || '')} ${esc(p.kota || '')} ${p.telp ? 'Telp ' + esc(p.telp) : ''}</div><hr>`;
  const info = (T.hdrL.concat(T.hdrR)).filter(f => !['tgl'].includes(f.n)).map(f => {
    let v = f.ro ? f.ro(x) : x[f.n];
    if (f.t === 'lk' && v) v = v + ' - ' + D.nama(lkDef(f, x).kind, v);
    if (f.t === 'sel') v = (f.o.find(o => o[0] === String(v ?? '')) || ['', v])[1];
    if (f.t === 'num') v = fmt(v);
    return v === '' || v == null ? '' : `<tr><td>${esc(f.l)}</td><td>: ${esc(v)}</td></tr>`;
  }).join('');
  let body = '';
  if (T.det) {
    const cols = detCols(T, kind);
    body = `<table><thead><tr><th>No</th>${cols.map(c => `<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${(x.lines || []).map((l, i) => `<tr><td>${i + 1}</td>${cols.map(c => { const v = c[1](l, x, i); return `<td class="${c[2] ? 'r' : ''}">${esc(c[2] && typeof v === 'number' ? fmt(v) : v ?? '')}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    if (T.sums) body += `<table class="nb" style="width:auto;margin:8px 0 0 auto">${T.sums(x).map(([a, b]) => `<tr><td>${esc(a)}</td><td class="r"><b>${esc(b)}</b></td></tr>`).join('')}</table>`;
    if (kind === 'si' || kind === 'bkm' || kind === 'bkk') { const tot = kind === 'si' ? invTotals(cur).total : sum(x.lines || [], l => l.jml); body += `<p class="tb">Terbilang: ${esc(terbilang(tot))} rupiah</p>`; }
  }
  printHTML(tr.t + ' ' + (x.nofaktur || ''), `${head}<h3><b>${esc(U(tr.t))}</b> &nbsp; No: ${esc(x.nofaktur || '-')} &nbsp; Tgl: ${esc(x.tgl || '')}</h3><table class="nb">${info}</table><br>${body}
    <table class="nb" style="margin-top:40px"><tr><td style="text-align:center;width:33%">Dibuat,<br><br><br><br>( ${esc(S.user.nama || S.user.login)} )</td><td style="text-align:center;width:33%">Diperiksa,<br><br><br><br>( ............ )</td><td style="text-align:center">Diterima,<br><br><br><br>( ............ )</td></tr></table>`);
}
