/* Rokok Penjualan — menu, definisi master, data awal. Struktur menu mengikuti Kite rotan1/dev8. */
'use strict';

/* menu: [grup, [[judul, kunci halaman]]] */
const MENU = [
  ['Master', [['Master Kabupaten', 'm:kota'], ['Master Kecamatan', 'm:kec'], ['Master Kelurahan', 'm:kel'], ['Master Kelompok', 'm:grup'], ['Master Satuan', 'm:sat'], ['Master Material', 'm:item'], ['Master Supplier', 'm:sup'], ['Master Salesman', 'm:sales'], ['Master Customer', 'm:cust'], ['Master Lokasi', 'm:lok']]],
  ['Pembelian', [['Penerimaan Barang', 't:gr'], ['Invoice Pembelian', 't:pi'], ['Lap Pemb Global', 'r:pemb1'], ['Lap Pemb Detail', 'r:pemb2']]],
  ['Penjualan', [['Invoice Penjualan', 't:si'], ['Lap Penj Global', 'r:penj1'], ['Lap Penj Detail', 'r:penj2']]],
  ['Persedian', [['Konsinyasi Sales', 't:ks'], ['Konsinyasi Toko', 't:kt'], ['Pengembalian', 't:kr'], ['Lap HPP Stok', 'r:hpp'], ['Lap Stok', 'r:stok']]],
  ['Kas dan Bank', [['Penerimaan', 't:bkm'], ['Pengeluaran', 't:bkk'], ['Cetak Kwitansi', 'k:kw'], ['Lap Kas Bank', 'r:lhb'], ['Lap Kasbon', 'r:kasbon'], ['Lap Titipan', 'r:titipan'], ['Lap Hutang', 'r:hutang'], ['Lap Piutang', 'r:piutang']]],
  ['Produksi', [['Pemakaian Barang', 't:pu'], ['Selesai Produksi', 't:pc'], ['Lap Pemakaian', 'r:pakai'], ['Lap Produksi', 'r:prod']]],
  ['Fixed Asset', [['By Dibyr Dimuka', 'f:bd'], ['Pembelian Asset', 'f:fa'], ['Depresiasi', 't:dep'], ['Disposal', 't:dis'], ['Lap By Dibyr Dimuka', 'r:labd'], ['Lap Asset', 'r:lasset'], ['Lap Depresiasi', 'r:ldep'], ['Lap Disposal', 'r:ldis']]],
  ['Akuntansi', [['Memorial', 't:mj'], ['Lap Jurnal', 'r:jurnal'], ['Buku Besar', 'r:bb'], ['Neraca', 'r:neraca'], ['Laba Rugi', 'r:lr'], ['Perhitungan HPP', 'r:hppcalc'], ['Tutup Buku', 'u:tutup']]],
  ['Setting', [['Parameter', 'u:param'], ['Master Cabang', 'm:cabang'], ['Master Warehouse', 'm:wareh'], ['Master Account', 'm:coa'], ['Master Bank', 'm:bank'], ['Master Karyawan', 'm:kary']]],
  ['Utility', [['User Level', 'm:level'], ['User Login', 'u:user'], ['Ubah Password', 'u:passwd'], ['Session Control', 'u:sess'], ['Batal Validasi', 'u:batal'], ['Penyesuaian Stok', 't:adj'], ['Uplaod Memorial', 'u:upload'], ['Posting Memorial', 'u:postgj'], ['Hapus Data', 'u:hapus'], ['Backup Data', 'u:backup']]],
  ['Flowchart', [['Alur Terintegrasi', 'fc:all'], ['Alur Master Data', 'fc:master'], ['Alur Pembelian', 'fc:beli'], ['Alur Penjualan', 'fc:jual'], ['Alur Persediaan & Konsinyasi', 'fc:stok'], ['Alur Kas dan Bank', 'fc:kas'], ['Alur Produksi', 'fc:prod'], ['Alur Fixed Asset', 'fc:fa'], ['Alur Akuntansi', 'fc:akun'], ['Alur Setting & Utility', 'fc:util']]],
];
const MENU_ALL = MENU.flatMap(([g, items]) => items.map(([t, k]) => ({ g, t, k })));
const menuTitle = k => (MENU_ALL.find(m => m.k === k) || {}).t || k;

/* ===== master =====
 field: n nama, l label, w lebar, t tipe (cap|all|num|date|sel|lk), o opsi sel [[val,label]], lk jenis lookup, w2 lebar nama lookup, req wajib, key kunci,
 gap baris kosong sebelum, f filter lookup */
const LK = { // definisi lookup: jenis dokumen, kolom popup, filter
  kota: { kind: 'kota', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  kec: { kind: 'kec', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kota', r => D.nama('kota', r.kota)]] },
  kel: { kind: 'kel', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kecamatan', r => D.nama('kec', r.kec)], ['Kodepos', 'postal']] },
  grup: { kind: 'grup', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  sat: { kind: 'sat', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  item: { kind: 'item', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kelompok', r => D.nama('grup', r.grup)], ['Satuan', r => D.nama('sat', r.sat)], ['Harga', 'hrg_jual', 1]] },
  sup: { kind: 'sup', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', r => String(r.alamat || '').slice(0, 20)]] },
  cust: { kind: 'cust', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', r => String(r.alamat || '').slice(0, 20)], ['NoHp', 'hp']] },
  sales: { kind: 'kary', f: r => r.is_sal === '1', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['HP', 'hp']] },
  kary: { kind: 'kary', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['HP', 'hp']] },
  lok: { kind: 'lok', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Tipe', r => ({ 1: 'WAREHOUSE', 2: 'KONSINYASI SALES', 3: 'KONSINYASI TOKO' })[r.tipe] || '']] },
  cabang: { kind: 'cabang', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kota', 'kota']] },
  wareh: { kind: 'wareh', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Cabang', r => D.nama('cabang', r.cabang)]] },
  coa: { kind: 'coa', f: r => r.detail === 'Y' && r.aktif !== 'N', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  coahdr: { kind: 'coa', f: r => !r.detail, cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  coain: { kind: 'coa', f: r => r.detail === 'Y' && r.aktif !== 'N' && r.penerimaan === 'Y', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  coaout: { kind: 'coa', f: r => r.detail === 'Y' && r.aktif !== 'N' && r.pengeluaran === 'Y', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  coamemo: { kind: 'coa', f: r => r.detail === 'Y' && r.aktif !== 'N' && r.memo !== 'N', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  bank: { kind: 'bank', cols: [['Kode', 'kode'], ['Nama', 'nama'], ['No Rek', 'norek'], ['Tipe', r => r.tipe === 'B' ? 'Bank' : 'Kas']] },
  level: { kind: 'level', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  fagrpA: { kind: 'fagrp', f: r => r.tipe === 'A', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  fagrpB: { kind: 'fagrp', f: r => r.tipe === 'B', cols: [['Kode', 'kode'], ['Nama', 'nama']] },
};
const YN = [['Y', '- Yes -'], ['N', '- No -']];
const TY = [['0', '- Tidak -'], ['1', '- Ya -']];

const MASTER = {
  kota: { t: 'Master Kabupaten', kind: 'kota', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'show_price', l: 'OTR dan BBN', t: 'sel', o: [['Y', '- Tampil -'], ['N', '- Tidak tampil -']] }, { n: 'tipe_bbn', l: 'Tipe BBN', t: 'sel', o: [['1', '- Satu Kali -'], ['2', '- Dua Kali -'], ['3', '- Tiga Kali -'], ['4', '- Empat Kali -']] }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Tampil_di_OTR', 'show_price'], ['Tipe_BBN', 'tipe_bbn']] },
  kec: { t: 'Master Kecamatan', kind: 'kec', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'kota', l: 'Kota', t: 'lk', lk: 'kota', w: 70, w2: 245 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kota', r => D.nama('kota', r.kota)]] },
  kel: { t: 'Master Kelurahan', kind: 'kel', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'kec', l: 'Kecamatan', t: 'lk', lk: 'kec', w: 70, w2: 245 }, { n: '_kota', l: 'Kota', w: 350, ro: r => { const k = D.byKode('kec', r.kec); return k ? D.nama('kota', k.data.kota) : ''; } }, { n: 'postal', l: 'Kodepos', w: 140 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kecamatan', r => D.nama('kec', r.kec)], ['Kota', r => { const k = D.byKode('kec', r.kec); return k ? D.nama('kota', k.data.kota) : ''; }], ['Kodepos', 'postal']] },
  grup: { t: 'Master Kelompok', kind: 'grup', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'class', l: 'Kelompok', t: 'sel', o: [['1', '1 - BAHAN BAKU -'], ['2', '2 - BARANG JADI -']] },
    { n: 'tipe_hrg', l: 'Harga Jual', t: 'sel', o: [['1', '1 - HARUS SESUAI MASTER -'], ['2', '2 - BISA NAIK SAJA -'], ['3', '3 - BISA DIGANTI BEBAS -']] }, { n: 'max_disc', l: 'Maks Diskon (%)', t: 'num', w: 140 },
    { n: 'show_usage', l: 'Pemakaian', t: 'sel', o: [['0', '1 - TIDAK BOLEH -'], ['1', '0 - BOLEH -']] }, { n: 'inv_gl', l: 'Persediaan', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 }, { n: 'cogs_gl', l: 'HPP', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Kelompok', r => r.class === '1' ? 'BAHAN BAKU' : 'BARANG JADI'], ['Hrg_Jual', r => ({ 1: 'HARUS SESUAI MASTER', 2: 'BISA NAIK SAJA' })[r.tipe_hrg] || 'BISA DIGANTI BEBAS'], ['MaksDiskon', 'max_disc', 1], ['Pemakaian', r => r.show_usage === '1' ? 'Boleh' : 'Tidak Boleh'], ['GL_Inv', 'inv_gl'], ['GL_HPP', 'cogs_gl']] },
  sat: { t: 'Master Satuan', kind: 'sat', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }], cols: [['Kode', 'kode'], ['Nama', 'nama']] },
  item: { t: 'Master Material', kind: 'item', fields: [{ n: 'kode', l: 'Kode', w: 350, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'sat', l: 'Satuan', t: 'lk', lk: 'sat', w: 70, w2: 245, req: 1 }, { n: 'grup', l: 'Kelompok', t: 'lk', lk: 'grup', w: 70, w2: 245, req: 1 }, { n: 'hrg_jual', l: 'Harga Jual', t: 'num', w: 140 }, { n: 'hrg_pokok', l: 'HPP Standar', t: 'num', w: 140, hint: 'opsional: dipakai bila barang keluar sebelum ada pembelian' }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Satuan', r => D.nama('sat', r.sat)], ['Kelompok', r => D.nama('grup', r.grup)], ['HET', 'hrg_jual', 1]] },
  sup: { t: 'Master Supplier', kind: 'sup', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'alamat', l: 'Alamat', w: 700, gap: 1 }, { n: 'ket', l: 'Keterangan', w: 700 }, { n: 'telp', l: 'telp', w: 140, gap: 1 }, { n: 'hp', l: 'hp', w: 140 }, { n: 'npwp', l: 'npwp', t: 'all', w: 140 }, { n: 'top', l: 'TOP', t: 'num', w: 35 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', r => String(r.alamat || '').slice(0, 20)], ['NoHp', 'hp'], ['NPWP', 'npwp']] },
  sales: { t: 'Master Salesman', kind: 'kary', fix: { is_sal: '1' }, f: r => r.is_sal === '1', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 525, req: 1 }, { n: 'wareh', l: 'Warehouse', t: 'lk', lk: 'wareh', w: 140, w2: 350 }, { n: 'alamat', l: 'Alamat', w: 525 }, { n: 'hp', l: 'HP', w: 140 }, { n: 'tgl_masuk', l: 'Tgl Masuk', t: 'date' }, { n: 'tgl_keluar', l: 'Tgl Keluar', t: 'date' }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', 'alamat'], ['HP', 'hp'], ['Cabang', r => D.nama('wareh', r.wareh)]] },
  cust: { t: 'Master Customer', kind: 'cust', fields: [{ n: 'kode', l: 'Kode', w: 210, key: 1 }, { n: 'nama', l: 'Nama', w: 700, req: 1 }, { n: 'alamat', l: 'Alamat', w: 700, gap: 1 },
    { n: 'kota', l: 'Kota', t: 'lk', lk: 'kota', w: 140, w2: 525 }, { n: 'kec', l: 'Kecamatan', t: 'lk', lk: 'kec', w: 140, w2: 525 }, { n: 'kel', l: 'Kelurahan', t: 'lk', lk: 'kel', w: 140, w2: 525 }, { n: 'postal', l: 'Kode POS', t: 'num0', w: 210 },
    { n: 'telp', l: 'telp', w: 210, gap: 1 }, { n: 'hp', l: 'hp', w: 210 }, { n: 'ktp', l: 'No KTP', w: 210, gap: 1 }, { n: 'npwp', l: 'npwp', t: 'all', w: 210 }, { n: 'top', l: 'TOP (hari)', t: 'num', w: 70 }, { n: 'ket', l: 'Keterangan', w: 700, gap: 1 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', r => String(r.alamat || '').slice(0, 20)], ['NoHp', 'hp'], ['NPWP', 'npwp']] },
  lok: { t: 'Master Lokasi', kind: 'lok', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'tipe', l: 'Tipe Lokasi', t: 'sel', req: 1, o: [['', '- PILIH TIPE -'], ['1', '1 - WAREHOUSE -'], ['2', '2 - KONSINYASI SALES -'], ['3', '3 - KONSINYASI TOKO -']] },
    { n: 'ref', l: 'Referensi', t: 'lk', lk: r => ({ 1: 'wareh', 2: 'sales', 3: 'cust' })[r.tipe] || 'wareh', w: 70, w2: 245 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Tipe', r => ({ 1: 'WAREHOUSE', 2: 'KONSINYASI SALES', 3: 'KONSINYASI TOKO' })[r.tipe] || ''], ['Referensi', 'ref']] },
  cabang: { t: 'Master Cabang', kind: 'cabang', noAdd: 1, fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'alamat', l: 'Alamat', w: 700 }, { n: 'kota', l: 'Kota', w: 140 }, { n: 'telp', l: 'telp', w: 140 }, { n: 'npwp', l: 'npwp', t: 'all', w: 140 }, { n: 'pkp', l: 'pkp', t: 'all', w: 140 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', r => String(r.alamat || '').slice(0, 20)], ['Telp', 'telp'], ['Kota', 'kota']] },
  wareh: { t: 'Master Warehouse', kind: 'wareh', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'cabang', l: 'Cabang', t: 'lk', lk: 'cabang', w: 70, w2: 245, req: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 },
    { n: 'adh', l: 'ADH', w: 210 }, { n: 'sa', l: 'SA', w: 210 }, { n: 'fd', l: 'FD', w: 210 }, { n: 'kasir1', l: 'Kasir 1', w: 210 }, { n: 'kasir2', l: 'Kasir 2', w: 210 }, { n: 'bh', l: 'BH', w: 210 }, { n: 'wh', l: 'WH', w: 210 }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Cabang', r => D.nama('cabang', r.cabang)]] },
  coa: { t: 'Master Account', kind: 'coa', root: 1, fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 560, req: 1 }, { n: 'ket', l: 'Keterangan', w: 560 },
    { n: 'detail', l: 'Status COA', t: 'sel', o: [['Y', '- COA -'], ['G', '- Garis -'], ['S', '- Jumlah / Sum -'], ['B', '- Baris Kosong / Blank -'], ['', '- Judul / Header -']] }, { n: 'rumus', l: 'Rumus Jumlah', t: 'all', w: 140, hint: 'untuk Jumlah/Sum, mis. 2+3 atau 4-5 (kosong = jumlah kelompoknya)' }, { n: 'aktif', l: 'Aktif', t: 'sel', o: YN },
    { n: 'tipe', l: 'Tipe', t: 'sel', o: [['B', '- Neraca -'], ['P', '- Laba Rugi -'], ['1', '- Laba Ditahan -'], ['2', '- Tahun Berjalan -'], ['3', '- Bulan Berjalan -'], ['', '- Non COA -']] },
    { n: 'memo', l: 'Boleh Memorial', t: 'sel', o: [['Y', '- Yes -'], ['N', '- No -'], ['', '- Non COA -']] }, { n: 'penerimaan', l: 'Boleh Penerimaan', t: 'sel', o: [['Y', '- Yes -'], ['N', '- No -'], ['', '- Non COA -']] }, { n: 'pengeluaran', l: 'Boleh Pengeluaran', t: 'sel', o: [['Y', '- Yes -'], ['N', '- No -'], ['', '- Non COA -']] }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Detail', 'detail'], ['Aktif', 'aktif'], ['Tipe', 'tipe'], ['Memo', 'memo'], ['Cin', 'penerimaan'], ['Cout', 'pengeluaran']] },
  bank: { t: 'Master Bank', kind: 'bank', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'norek', l: 'No Rek', w: 350 }, { n: 'cabang', l: 'Cabang', t: 'lk', lk: 'cabang', w: 70, w2: 245 }, { n: 'gl', l: 'Kode GL', t: 'lk', lk: 'coa', w: 70, w2: 245, req: 1 },
    { n: 'tipe', l: 'Tipe', t: 'sel', o: [['K', '- Kas -'], ['B', '- Bank -']] }, { n: 'kdakt', l: 'Prefik', w: 35 }, { n: 'range_bef', l: 'Batas', t: 'num', w: 35, inl: 'sampai', n2: 'range_aft', suf: 'hari' }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Cabang', 'cabang'], ['KodeGL', 'gl'], ['R_Before', 'range_bef'], ['R_After', 'range_aft']] },
  kary: { t: 'Master Karyawan', kind: 'kary', fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 525, req: 1 }, { n: 'wareh', l: 'Warehouse', t: 'lk', lk: 'wareh', w: 140, w2: 350 }, { n: 'alamat', l: 'Alamat', w: 525 }, { n: 'hp', l: 'HP', w: 140 }, { n: 'tgl_masuk', l: 'Tgl Masuk', t: 'date' }, { n: 'tgl_keluar', l: 'Tgl Keluar', t: 'date' },
    { n: 'is_mek', l: 'Mekanik', t: 'sel', o: TY }, { n: 'is_sal', l: 'Salesman', t: 'sel', o: TY }, { n: 'is_driver', l: 'Driver', t: 'sel', o: TY }, { n: 'is_admin', l: 'Admin', t: 'sel', o: TY }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Alamat', 'alamat'], ['HP', 'hp'], ['Cabang', r => D.nama('wareh', r.wareh)], ['Mekanik', 'is_mek'], ['Salesman', 'is_sal'], ['Driver', 'is_driver'], ['Admin', 'is_admin']] },
  level: { t: 'User Level', kind: 'level', root: 1, fields: [{ n: 'kode', l: 'Kode', w: 140, key: 1 }, { n: 'nama', l: 'Nama', w: 350, req: 1 }, { n: 'menus', l: 'Menu', t: 'menus' }],
    cols: [['Kode', 'kode'], ['Nama', 'nama'], ['Menu_Aktif', r => (r.kode === 'ROOT' ? MENU_ALL.length : (r.menus || []).length) + ' / ' + MENU_ALL.length]] },
};

/* referensi silang: master tidak boleh dihapus kalau masih dipakai */
const MASTER_REF = {
  kota: [['kec', 'kota'], ['cust', 'kota']], kec: [['kel', 'kec'], ['cust', 'kec']], kel: [['cust', 'kel']],
  grup: [['item', 'grup']], sat: [['item', 'sat']], cabang: [['wareh', 'cabang'], ['bank', 'cabang']], wareh: [['kary', 'wareh'], ['lok', 'ref']],
};

/* ===== kelompok aset tetap / biaya dibayar dimuka (fas_group) ===== */
const FAGRP_SEED = [
  ['TNH', 'TANAH', 'A', '1.2.01', '', '', 0], ['BGN', 'BANGUNAN', 'A', '1.2.02', '1.2.12', '6.1.06', 240], ['KND', 'KENDARAAN', 'A', '1.2.03', '1.2.13', '6.1.06', 48],
  ['PRL', 'PERALATAN & INVENTARIS', 'A', '1.2.04', '1.2.14', '6.1.06', 48], ['MSN', 'MESIN PRODUKSI', 'A', '1.2.05', '1.2.15', '6.1.06', 96],
  ['SWA', 'SEWA DIBAYAR DIMUKA', 'B', '1.1.41', '1.1.49', '6.1.07', 12], ['ASR', 'ASURANSI DIBAYAR DIMUKA', 'B', '1.1.42', '1.1.49', '6.1.07', 12], ['BDM', 'BIAYA DIBAYAR DIMUKA LAIN', 'B', '1.1.43', '1.1.49', '6.1.07', 12],
];

/* ===== bagan akun bawaan ===== kode, nama, detail, tipe, memo, in, out */
const COA_SEED = [
  ['1', 'AKTIVA', '', 'B'], ['1.1', 'AKTIVA LANCAR', '', 'B'],
  ['1.1.01', 'KAS BESAR', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.02', 'KAS KECIL', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.03', 'BANK BCA', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.04', 'BANK BRI', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.05', 'BANK MANDIRI', 'Y', 'B', 'Y', 'N', 'N'],
  ['1.1.10', 'PIUTANG DAGANG', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.11', 'PIUTANG KARYAWAN (KASBON)', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.12', 'PIUTANG LAIN-LAIN', 'Y', 'B', 'Y', 'Y', 'Y'],
  ['1.1.20', 'PERSEDIAAN BAHAN BAKU', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.21', 'PERSEDIAAN BARANG JADI', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.22', 'BARANG DALAM PROSES', 'Y', 'B', 'Y', 'N', 'N'], ['1.1.23', 'PERSEDIAAN BAHAN PEMBANTU', 'Y', 'B', 'Y', 'N', 'N'],
  ['1.1.30', 'PPN MASUKAN', 'Y', 'B', 'Y', 'N', 'Y'], ['1.1.31', 'PPH DIBAYAR DIMUKA', 'Y', 'B', 'Y', 'N', 'Y'], ['1.1.32', 'UANG MUKA PEMBELIAN', 'Y', 'B', 'Y', 'Y', 'Y'],
  ['1.1.41', 'SEWA DIBAYAR DIMUKA', 'Y', 'B', 'Y', 'N', 'Y'], ['1.1.42', 'ASURANSI DIBAYAR DIMUKA', 'Y', 'B', 'Y', 'N', 'Y'], ['1.1.43', 'BIAYA DIBAYAR DIMUKA LAIN', 'Y', 'B', 'Y', 'N', 'Y'], ['1.1.49', 'AKUM. AMORTISASI DIBAYAR DIMUKA', 'Y', 'B', 'Y', 'N', 'N'],
  ['1.1.99', 'JUMLAH AKTIVA LANCAR', 'S', 'B'],
  ['1.2', 'AKTIVA TETAP', '', 'B'],
  ['1.2.01', 'TANAH', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.02', 'BANGUNAN', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.03', 'KENDARAAN', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.04', 'PERALATAN & INVENTARIS', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.05', 'MESIN PRODUKSI', 'Y', 'B', 'Y', 'N', 'N'],
  ['1.2.12', 'AKUM. PENYUSUTAN BANGUNAN', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.13', 'AKUM. PENYUSUTAN KENDARAAN', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.14', 'AKUM. PENYUSUTAN PERALATAN', 'Y', 'B', 'Y', 'N', 'N'], ['1.2.15', 'AKUM. PENYUSUTAN MESIN', 'Y', 'B', 'Y', 'N', 'N'],
  ['1.2.99', 'JUMLAH AKTIVA TETAP', 'S', 'B'], ['1.9', '', 'G', 'B'], ['1.99', 'TOTAL AKTIVA', 'S', 'B'], ['1.999', '', 'B', 'B'],
  ['2', 'KEWAJIBAN', '', 'B'], ['2.1', 'KEWAJIBAN LANCAR', '', 'B'],
  ['2.1.01', 'HUTANG DAGANG', 'Y', 'B', 'Y', 'N', 'N'], ['2.1.02', 'HUTANG LAIN-LAIN', 'Y', 'B', 'Y', 'Y', 'Y'], ['2.1.03', 'PPN KELUARAN', 'Y', 'B', 'Y', 'N', 'Y'], ['2.1.04', 'TITIPAN PELANGGAN', 'Y', 'B', 'Y', 'N', 'N'],
  ['2.1.05', 'BIAYA YMH DIBAYAR', 'Y', 'B', 'Y', 'N', 'Y'], ['2.1.06', 'HUTANG PAJAK', 'Y', 'B', 'Y', 'N', 'Y'], ['2.1.07', 'HUTANG CUKAI', 'Y', 'B', 'Y', 'N', 'Y'],
  ['2.1.99', 'JUMLAH KEWAJIBAN LANCAR', 'S', 'B'],
  ['2.2', 'KEWAJIBAN JANGKA PANJANG', '', 'B'], ['2.2.01', 'HUTANG BANK', 'Y', 'B', 'Y', 'Y', 'Y'], ['2.2.02', 'HUTANG PEMEGANG SAHAM', 'Y', 'B', 'Y', 'Y', 'Y'], ['2.2.99', 'JUMLAH KEWAJIBAN JANGKA PANJANG', 'S', 'B'],
  ['3', 'MODAL', '', 'B'], ['3.1.01', 'MODAL DISETOR', 'Y', 'B', 'Y', 'Y', 'Y'], ['3.1.02', 'PRIVE', 'Y', 'B', 'Y', 'Y', 'Y'], ['3.1.03', 'LABA DITAHAN', 'Y', '1', 'Y', 'N', 'N'], ['3.1.04', 'LABA TAHUN BERJALAN', 'Y', '2', 'N', 'N', 'N'],
  ['3.1.99', 'JUMLAH MODAL', 'S', 'B'], ['3.9', '', 'G', 'B'], ['3.99', 'TOTAL KEWAJIBAN DAN MODAL', 'S', 'B', '', '', '', '2+3'],
  ['4', 'PENDAPATAN', '', 'P'], ['4.1.01', 'PENJUALAN', 'Y', 'P', 'Y', 'N', 'N'], ['4.1.02', 'RETUR & POTONGAN PENJUALAN', 'Y', 'P', 'Y', 'N', 'N'], ['4.1.99', 'PENJUALAN BERSIH', 'S', 'P'],
  ['5', 'HARGA POKOK PENJUALAN', '', 'P'], ['5.1.01', 'HPP BARANG JADI', 'Y', 'P', 'Y', 'N', 'N'], ['5.1.02', 'HPP BAHAN BAKU', 'Y', 'P', 'Y', 'N', 'N'], ['5.1.03', 'BIAYA PRODUKSI DIBEBANKAN', 'Y', 'P', 'Y', 'N', 'N'], ['5.1.04', 'BIAYA OVERHEAD PRODUKSI', 'Y', 'P', 'Y', 'Y', 'Y'], ['5.1.99', 'JUMLAH HPP', 'S', 'P'],
  ['5.9', '', 'G', 'P'], ['5.99', 'LABA KOTOR', 'S', 'P', '', '', '', '4-5'], ['5.999', '', 'B', 'P'],
  ['6', 'BIAYA OPERASIONAL', '', 'P'], ['6.1.01', 'BIAYA GAJI & UPAH', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.02', 'BIAYA LISTRIK, AIR & TELEPON', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.03', 'BIAYA TRANSPORT & BBM', 'Y', 'P', 'Y', 'N', 'Y'],
  ['6.1.04', 'BIAYA ATK & CETAKAN', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.05', 'BIAYA SEWA', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.06', 'BIAYA PENYUSUTAN', 'Y', 'P', 'Y', 'N', 'N'], ['6.1.07', 'BIAYA AMORTISASI', 'Y', 'P', 'Y', 'N', 'N'],
  ['6.1.08', 'BIAYA PEMELIHARAAN', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.09', 'BIAYA PEMASARAN & PROMOSI', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.10', 'BIAYA PAJAK & PERIJINAN', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.11', 'BIAYA KOMISI SALESMAN', 'Y', 'P', 'Y', 'N', 'Y'], ['6.1.19', 'BIAYA LAIN-LAIN', 'Y', 'P', 'Y', 'N', 'Y'],
  ['6.1.99', 'JUMLAH BIAYA OPERASIONAL', 'S', 'P'],
  ['7', 'PENDAPATAN / BIAYA LAIN-LAIN', '', 'P'], ['7.1.01', 'PENDAPATAN LAIN-LAIN', 'Y', 'P', 'Y', 'Y', 'N'], ['7.1.02', 'PENDAPATAN BUNGA BANK', 'Y', 'P', 'Y', 'Y', 'N'], ['7.1.03', 'LABA PENJUALAN AKTIVA', 'Y', 'P', 'Y', 'N', 'N'], ['7.1.04', 'SELISIH LEBIH PERSEDIAAN', 'Y', 'P', 'Y', 'N', 'N'],
  ['7.2.01', 'BIAYA ADMINISTRASI BANK', 'Y', 'P', 'Y', 'N', 'Y'], ['7.2.02', 'RUGI PENJUALAN AKTIVA', 'Y', 'P', 'Y', 'N', 'N'], ['7.2.03', 'SELISIH KURANG PERSEDIAAN', 'Y', 'P', 'Y', 'N', 'N'], ['7.2.04', 'BIAYA LAIN-LAIN NON OPERASIONAL', 'Y', 'P', 'Y', 'N', 'Y'],
  ['7.99', 'JUMLAH LAIN-LAIN', 'S', 'P'], ['7.9', '', 'G', 'P'], ['8.99', 'LABA BERSIH', 'S', 'P', '', '', '', '4-5-6+7'],
];

/* akun default untuk jurnal otomatis (bisa diubah di Setting > Parameter) */
const GL_DEF = {
  gl_kas: '1.1.01', gl_piutang: '1.1.10', gl_kasbon: '1.1.11', gl_piutlain: '1.1.12', gl_wip: '1.1.22', gl_ppnin: '1.1.30',
  gl_hutang: '2.1.01', gl_hutlain: '2.1.02', gl_ppnout: '2.1.03', gl_titipan: '2.1.04', gl_jual: '4.1.01', gl_bprod: '5.1.03',
  gl_inv: '1.1.21', gl_hpp: '5.1.01', gl_adj: '7.2.03', gl_lbt: '3.1.03',
};
const GL_LABEL = {
  gl_kas: 'Kas default (pembayaran tunai)', gl_piutang: 'Piutang Dagang', gl_kasbon: 'Piutang Karyawan (Kasbon)', gl_piutlain: 'Piutang Lain-lain (disposal tempo)', gl_wip: 'Barang Dalam Proses',
  gl_ppnin: 'PPN Masukan', gl_hutang: 'Hutang Dagang', gl_hutlain: 'Hutang Lain-lain (aset tempo)', gl_ppnout: 'PPN Keluaran', gl_titipan: 'Titipan Pelanggan', gl_jual: 'Penjualan',
  gl_bprod: 'Biaya Produksi Dibebankan', gl_inv: 'Persediaan (kelompok tanpa GL)', gl_hpp: 'HPP (kelompok tanpa GL)', gl_adj: 'Penyesuaian Stok default', gl_lbt: 'Laba Ditahan',
};
const gl = k => (P()[k] || GL_DEF[k]);

/* data awal yang dibuat saat akun ROOT pertama masuk */
function seedDocs() {
  const out = [];
  const add = (kind, data, id) => out.push({ id: id || kind + '-' + U(data.kode).replace(/[^A-Z0-9]+/g, '_'), kind, data });
  add('param', { nama: 'ROKOK PENJUALAN', alamat: '', kota: '', telp: '', npwp: '', ppn: 11, ...GL_DEF }, 'param');
  COA_SEED.forEach(([kode, nama, detail, tipe, memo, cin, cout, rumus]) => add('coa', { kode, nama, ket: '', rumus: rumus || '', detail, aktif: 'Y', tipe, memo: detail === 'Y' ? memo || 'Y' : '', penerimaan: detail === 'Y' ? cin || 'N' : '', pengeluaran: detail === 'Y' ? cout || 'N' : '' }));
  FAGRP_SEED.forEach(([kode, nama, tipe, ga, gk, gd, bln]) => add('fagrp', { kode, nama, tipe, glasset: ga, glakdep: gk, gldep: gd, bulan: bln }));
  add('cabang', { kode: 'PST', nama: 'PUSAT', alamat: '', kota: '', telp: '', npwp: '', pkp: '' });
  add('wareh', { kode: 'PST', cabang: 'PST', nama: 'PUSAT' });
  add('lok', { kode: 'GDG', nama: 'GUDANG UTAMA', tipe: '1', ref: 'PST' });
  [['BAL', 'BAL'], ['SLOP', 'SLOP'], ['BKS', 'BUNGKUS'], ['PCS', 'PCS'], ['KG', 'KILOGRAM'], ['DUS', 'DUS']].forEach(([kode, nama]) => add('sat', { kode, nama }));
  add('grup', { kode: 'BB', nama: 'BAHAN BAKU', class: '1', tipe_hrg: '3', max_disc: 0, show_usage: '1', inv_gl: '1.1.20', cogs_gl: '5.1.02' });
  add('grup', { kode: 'BJ', nama: 'BARANG JADI', class: '2', tipe_hrg: '2', max_disc: 10, show_usage: '0', inv_gl: '1.1.21', cogs_gl: '5.1.01' });
  add('bank', { kode: 'KAS', nama: 'KAS BESAR', norek: '', cabang: 'PST', gl: '1.1.01', tipe: 'K', kdakt: 'KS', range_bef: 0, range_aft: 0 });
  add('level', { kode: 'ROOT', nama: 'ROOT', menus: MENU_ALL.map(m => m.k) });
  add('level', { kode: 'ADMIN', nama: 'ADMIN', menus: MENU_ALL.filter(m => !['u:user', 'm:level', 'u:sess', 'u:batal', 'u:hapus', 'u:tutup', 'm:coa', 'u:param'].includes(m.k)).map(m => m.k) });
  add('level', { kode: 'SALES', nama: 'SALESMAN', menus: ['m:cust', 'm:item', 't:si', 'r:penj1', 'r:penj2', 't:ks', 't:kt', 't:kr', 'r:stok', 'u:passwd', 'fc:all', 'fc:jual', 'fc:stok'] });
  return out;
}
