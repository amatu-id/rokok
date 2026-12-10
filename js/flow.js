/* Rokok Penjualan — menu Flowchart: diagram alur penggunaan tiap modul dan integrasinya. Klik kotak = buka menunya. */
'use strict';

const FC_COL = { set: '#7a869a', mas: '#5C84D4', beli: '#d9822b', stok: '#2f9e72', jual: '#c2410c', kas: '#0e7490', prod: '#8b5cf6', fa: '#a16207', akun: '#be185d', lap: '#475569' };
/* node: [id, judul, menu, kolom, baris, warna, keterangan] ; edge: [dari, ke, label] */
const FC = {
  all: { t: 'Alur Terintegrasi', d: 'Gambaran besar: data master dipakai semua transaksi; setiap transaksi yang divalidasi otomatis menggerakkan stok dan membuat jurnal, lalu mengalir ke laporan keuangan.',
    n: [['par', 'Parameter & Akun', 'u:param', 0, 0, 'set', 'akun default jurnal'], ['coa', 'Master Account', 'm:coa', 0, 1, 'set', 'bagan akun'], ['mst', 'Master Material', 'm:item', 0, 2, 'mas', 'kelompok · satuan · harga'], ['cus', 'Customer & Salesman', 'm:cust', 0, 3, 'mas', 'wilayah · TOP'], ['sup', 'Master Supplier', 'm:sup', 0, 4, 'mas', ''], ['lok', 'Master Lokasi', 'm:lok', 0, 5, 'mas', 'gudang · konsinyasi'],
      ['gr', 'Penerimaan Barang', 't:gr', 1, 3, 'beli', 'stok masuk'], ['pi', 'Invoice Pembelian', 't:pi', 1, 4, 'beli', 'harga · PPN · hutang'],
      ['stk', 'Stok Gudang', 'r:stok', 2, 3, 'stok', 'per lokasi'], ['ks', 'Konsinyasi Sales', 't:ks', 2, 1, 'stok', 'gudang → salesman'], ['kt', 'Konsinyasi Toko', 't:kt', 2, 0, 'stok', '→ toko'], ['kr', 'Pengembalian', 't:kr', 2, 2, 'stok', '→ gudang'],
      ['pu', 'Pemakaian Barang', 't:pu', 2, 4, 'prod', 'bahan → proses'], ['pc', 'Selesai Produksi', 't:pc', 2, 5, 'prod', 'barang jadi'],
      ['si', 'Invoice Penjualan', 't:si', 3, 2, 'jual', 'stok keluar · piutang'], ['kw', 'Cetak Kwitansi', 'k:kw', 3, 0, 'kas', ''], ['fa', 'Pembelian Asset', 'f:fa', 3, 5, 'fa', 'aset tetap'],
      ['bkm', 'Penerimaan Kas/Bank', 't:bkm', 4, 1, 'kas', 'pelunasan piutang'], ['bkk', 'Pengeluaran Kas/Bank', 't:bkk', 4, 4, 'kas', 'pelunasan hutang · biaya'], ['dep', 'Depresiasi', 't:dep', 4, 5, 'fa', 'bulanan'],
      ['jr', 'Jurnal Otomatis + Memorial', 't:mj', 5, 2, 'akun', 'setiap validasi'], ['bb', 'Buku Besar', 'r:bb', 5, 3, 'akun', ''], ['nr', 'Neraca', 'r:neraca', 6, 2, 'lap', ''], ['lr', 'Laba Rugi', 'r:lr', 6, 3, 'lap', ''], ['tb', 'Tutup Buku', 'u:tutup', 6, 4, 'akun', 'kunci periode']],
    e: [['par', 'coa', ''], ['coa', 'mst', 'GL kelompok'], ['mst', 'gr', ''], ['sup', 'gr', ''], ['lok', 'gr', ''], ['gr', 'stk', 'qty +'], ['gr', 'pi', 'dasar invoice'], ['pi', 'bkk', 'hutang'], ['pi', 'jr', 'Dr Persediaan / Cr Hutang'],
      ['stk', 'ks', ''], ['ks', 'kt', ''], ['kt', 'kr', ''], ['kr', 'stk', ''], ['stk', 'si', 'qty −'], ['ks', 'si', 'jual dari lokasi sales'], ['cus', 'si', ''], ['si', 'bkm', 'piutang'], ['si', 'jr', 'Dr Piutang · HPP / Cr Penjualan'], ['bkm', 'kw', 'kwitansi'],
      ['stk', 'pu', ''], ['pu', 'pc', 'bahan'], ['pc', 'stk', 'barang jadi +'], ['fa', 'dep', ''], ['dep', 'jr', 'Dr Biaya / Cr Akum'], ['bkm', 'jr', ''], ['bkk', 'jr', ''], ['jr', 'bb', ''], ['bb', 'nr', ''], ['bb', 'lr', ''], ['lr', 'nr', 'laba berjalan'], ['nr', 'tb', '']],
    s: ['Isi Setting (Parameter, Master Account, Cabang, Warehouse, Bank) lalu Master (Material, Customer, Supplier, Salesman, Lokasi).', 'Barang datang → Penerimaan Barang (stok gudang bertambah) → Invoice Pembelian dari penerimaan tersebut (hutang & jurnal).',
      'Barang dititipkan → Konsinyasi Sales / Toko (pindah lokasi), sisa dikembalikan lewat Pengembalian.', 'Penjualan → Invoice Penjualan dari lokasi gudang/konsinyasi sales (stok keluar, HPP rata-rata, piutang & jurnal).',
      'Pembayaran → Penerimaan (pelunasan piutang) / Pengeluaran (pelunasan hutang, biaya); cetak Kwitansi.', 'Produksi → Pemakaian Barang (bahan) → Selesai Produksi (barang jadi masuk stok).',
      'Aset → Pembelian Asset / By Dibyr Dimuka → Depresiasi tiap bulan → Disposal bila dijual.', 'Semua "simpan dan validasi" otomatis membuat jurnal → Buku Besar → Neraca & Laba Rugi → Tutup Buku.'] },
  master: { t: 'Alur Master Data', d: 'Urutan pengisian master dan ke mana master dipakai.',
    n: [['kab', 'Master Kabupaten', 'm:kota', 0, 0, 'mas', ''], ['kec', 'Master Kecamatan', 'm:kec', 0, 1, 'mas', 'di kabupaten'], ['kel', 'Master Kelurahan', 'm:kel', 0, 2, 'mas', 'di kecamatan · kodepos'],
      ['coa', 'Master Account', 'm:coa', 0, 4, 'set', 'GL persediaan & HPP'], ['sat', 'Master Satuan', 'm:sat', 1, 3, 'mas', 'BAL · SLOP · BKS'], ['grp', 'Master Kelompok', 'm:grup', 1, 4, 'mas', 'aturan harga · diskon · GL'],
      ['itm', 'Master Material', 'm:item', 2, 3, 'mas', 'kode · harga jual'], ['cus', 'Master Customer', 'm:cust', 1, 1, 'mas', 'alamat wilayah · TOP'], ['cab', 'Master Cabang', 'm:cabang', 0, 6, 'set', ''], ['wh', 'Master Warehouse', 'm:wareh', 1, 6, 'set', 'cabang'],
      ['kar', 'Master Karyawan', 'm:kary', 1, 7, 'set', 'flag salesman'], ['sls', 'Master Salesman', 'm:sales', 2, 7, 'mas', ''], ['lok', 'Master Lokasi', 'm:lok', 2, 5, 'mas', 'gudang/konsinyasi'], ['sup', 'Master Supplier', 'm:sup', 2, 0, 'mas', 'TOP'],
      ['tb', 'Pembelian', 't:gr', 3, 1, 'beli', 'PB · PI'], ['tj', 'Penjualan', 't:si', 3, 3, 'jual', 'invoice'], ['ts', 'Persediaan', 't:ks', 3, 5, 'stok', 'konsinyasi'], ['tk', 'Kas dan Bank', 't:bkm', 3, 7, 'kas', 'kasbon · titipan']],
    e: [['kab', 'kec', ''], ['kec', 'kel', ''], ['kel', 'cus', ''], ['coa', 'grp', ''], ['sat', 'itm', ''], ['grp', 'itm', ''], ['cab', 'wh', ''], ['wh', 'lok', 'tipe warehouse'], ['kar', 'sls', 'is salesman'], ['sls', 'lok', 'konsinyasi sales'], ['cus', 'lok', 'konsinyasi toko'],
      ['sup', 'tb', ''], ['itm', 'tb', ''], ['itm', 'tj', ''], ['cus', 'tj', ''], ['sls', 'tj', ''], ['lok', 'ts', ''], ['lok', 'tj', 'lokasi keluar'], ['kar', 'tk', 'kasbon'], ['cus', 'tk', 'titipan']],
    s: ['Wilayah: Kabupaten → Kecamatan → Kelurahan (dipakai alamat Customer).', 'Barang: Satuan + Kelompok (pilih aturan harga jual, maks diskon, akun Persediaan & HPP) → Material.', 'Organisasi: Cabang → Warehouse → Lokasi tipe WAREHOUSE.', 'Salesman = Karyawan dengan flag Salesman; buat Lokasi tipe KONSINYASI SALES dengan referensi salesman, dan KONSINYASI TOKO dengan referensi customer.'] },
  beli: { t: 'Alur Pembelian', d: 'Dari barang datang sampai hutang lunas.',
    n: [['sup', 'Supplier + Material', 'm:sup', 0, 1, 'mas', ''], ['gr', 'Penerimaan Barang', 't:gr', 1, 1, 'beli', 'lokasi terima · qty'], ['vg', 'Validasi PB', null, 2, 0, 'stok', 'stok lokasi +'], ['pi', 'Invoice Pembelian', 't:pi', 2, 2, 'beli', 'cari penerimaan · harga · PPN'],
      ['vp', 'Validasi PI', null, 3, 2, 'akun', 'Dr Persediaan, PPN Masukan / Cr Kas, Hutang'], ['lh', 'Lap Hutang', 'r:hutang', 4, 1, 'lap', 'sisa per invoice'], ['bkk', 'Pengeluaran', 't:bkk', 4, 3, 'kas', 'tipe PELUNASAN HUTANG'],
      ['vk', 'Validasi BKK', null, 5, 3, 'akun', 'Dr Hutang / Cr Kas Bank'], ['lp', 'Lap Pemb Global / Detail', 'r:pemb1', 5, 1, 'lap', ''], ['lks', 'Lap Kas Bank', 'r:lhb', 6, 3, 'lap', '']],
    e: [['sup', 'gr', ''], ['gr', 'vg', 'simpan dan validasi'], ['gr', 'pi', 'nomor PB'], ['pi', 'vp', 'simpan dan validasi'], ['vp', 'lh', 'tempo'], ['lh', 'bkk', 'bayar'], ['bkk', 'vk', 'validasi'], ['vp', 'lp', ''], ['vk', 'lks', ''], ['vk', 'lh', 'sisa berkurang']],
    s: ['Penerimaan Barang: pilih lokasi terima & supplier, scan/ketik kode item + qty, "simpan dan validasi" → stok bertambah.', 'Invoice Pembelian: pilih supplier, klik "CARI PENERIMAAN BARANG" → baris terisi; isi harga, diskon, PPN, tunai/tempo, lalu validasi → jurnal & hutang.', 'Pelunasan: Kas dan Bank > Pengeluaran, tipe PELUNASAN HUTANG, pilih invoice (atau "bayar semua") → validasi.'] },
  jual: { t: 'Alur Penjualan', d: 'Dari invoice sampai piutang lunas dan kwitansi.',
    n: [['m', 'Customer · Salesman · Material', 'm:cust', 0, 1, 'mas', ''], ['si', 'Invoice Penjualan', 't:si', 1, 1, 'jual', 'scan kode item'], ['rule', 'Aturan Kelompok', 'm:grup', 1, 3, 'mas', 'harga tetap/naik/bebas · maks diskon'],
      ['v', 'Simpan dan Validasi', null, 2, 1, 'akun', 'stok −, HPP rata-rata'], ['j', 'Jurnal', null, 3, 0, 'akun', 'Dr Kas/Piutang, HPP / Cr Penjualan, PPN, Persediaan'], ['lp', 'Lap Piutang', 'r:piutang', 3, 2, 'lap', 'jatuh tempo'],
      ['bkm', 'Penerimaan', 't:bkm', 4, 2, 'kas', 'PELUNASAN PIUTANG · bayar semua'], ['kw', 'Cetak Kwitansi', 'k:kw', 5, 2, 'kas', 'dari penerimaan/invoice'], ['lj', 'Lap Penj Global / Detail', 'r:penj1', 4, 0, 'lap', 'laba kotor per item'], ['lr', 'Laba Rugi', 'r:lr', 5, 0, 'lap', '']],
    e: [['m', 'si', ''], ['rule', 'si', 'cek harga'], ['si', 'v', ''], ['v', 'j', ''], ['v', 'lp', 'tempo'], ['lp', 'bkm', 'tagih'], ['bkm', 'kw', ''], ['j', 'lj', ''], ['j', 'lr', ''], ['bkm', 'lp', 'sisa berkurang']],
    s: ['Tambah invoice → pilih lokasi keluar, salesman, customer (TOP terisi otomatis).', 'Ketik kode item + Enter: item masuk qty 1 (ulangi untuk menambah); klik "ubah" pada baris untuk qty/harga/diskon. Harga dicek sesuai aturan kelompok.', 'Isi tunai bila ada; sisanya jadi piutang. "simpan dan validasi" → stok keluar & jurnal.', 'Tagihan: Penerimaan tipe PELUNASAN PIUTANG; cetak kwitansi.'] },
  stok: { t: 'Alur Persediaan & Konsinyasi', d: 'Perpindahan barang antar lokasi (gudang → salesman → toko) dan pengendaliannya.',
    n: [['gdg', 'Gudang (Lokasi WAREHOUSE)', 'm:lok', 0, 1, 'mas', ''], ['ks', 'Konsinyasi Sales', 't:ks', 1, 0, 'stok', 'gudang → lokasi salesman'], ['kt', 'Konsinyasi Toko', 't:kt', 2, 0, 'stok', 'gudang/sales → lokasi toko'],
      ['si', 'Invoice Penjualan', 't:si', 2, 2, 'jual', 'dari gudang / lokasi sales'], ['kr', 'Pengembalian', 't:kr', 3, 1, 'stok', 'lokasi konsinyasi → gudang'], ['adj', 'Penyesuaian Stok', 't:adj', 1, 3, 'stok', 'opname ±qty · GL adj'],
      ['ls', 'Lap Stok', 'r:stok', 4, 0, 'lap', 'per item per lokasi'], ['lh', 'Lap HPP Stok', 'r:hpp', 4, 2, 'lap', 'nilai rata-rata']],
    e: [['gdg', 'ks', ''], ['ks', 'kt', ''], ['gdg', 'kt', ''], ['ks', 'si', 'laku'], ['gdg', 'si', ''], ['kt', 'kr', 'tidak laku'], ['ks', 'kr', 'sisa'], ['kr', 'gdg', ''], ['gdg', 'adj', 'selisih opname'], ['kr', 'ls', ''], ['adj', 'lh', 'jurnal selisih'], ['si', 'lh', 'HPP']],
    s: ['Konsinyasi hanya memindah stok antar lokasi (tanpa jurnal).', 'Penjualan bisa diambil dari lokasi konsinyasi sales.', 'Selisih opname dicatat di Utility > Penyesuaian Stok (qty + atau −) dengan akun penyesuaian → jurnal.'] },
  kas: { t: 'Alur Kas dan Bank', d: 'Semua uang masuk/keluar lewat Penerimaan & Pengeluaran per Kas/Bank.',
    n: [['bank', 'Master Bank', 'm:bank', 0, 2, 'set', 'GL kas/bank · prefik nomor'], ['in', 'Penerimaan', 't:bkm', 1, 1, 'kas', ''], ['out', 'Pengeluaran', 't:bkk', 1, 3, 'kas', ''],
      ['ar', 'Pelunasan Piutang', 't:si', 2, 0, 'jual', 'ref invoice penjualan'], ['ki', 'Penerimaan Lain / Titipan / Kembali Kasbon', null, 2, 1, 'kas', 'GL bebas'], ['ap', 'Pelunasan Hutang', 't:pi', 2, 3, 'beli', 'ref invoice pembelian/aset'], ['ko', 'Biaya / Kasbon / Kembali Titipan', null, 2, 4, 'kas', 'GL biaya'],
      ['jr', 'Jurnal Kas Bank', 'r:jurnal', 3, 2, 'akun', ''], ['lkb', 'Lap Kas Bank', 'r:lhb', 4, 1, 'lap', 'saldo berjalan'], ['lks', 'Lap Kasbon / Titipan', 'r:kasbon', 4, 2, 'lap', ''], ['lhp', 'Lap Hutang / Piutang', 'r:piutang', 4, 3, 'lap', ''], ['kw', 'Cetak Kwitansi', 'k:kw', 2, 2, 'kas', '']],
    e: [['bank', 'in', ''], ['bank', 'out', ''], ['in', 'ar', ''], ['in', 'ki', ''], ['out', 'ap', ''], ['out', 'ko', ''], ['ar', 'jr', ''], ['ki', 'jr', ''], ['ap', 'jr', ''], ['ko', 'jr', ''], ['jr', 'lkb', ''], ['jr', 'lks', ''], ['jr', 'lhp', ''], ['in', 'kw', '']],
    s: ['Pilih Kode Bank (kas/bank) dan pelanggan/penerima (tombol ..).', 'Tambah detail: pilih tipe → buku besar otomatis (piutang/hutang/kasbon/titipan) atau pilih sendiri untuk lain-lain/biaya → no referensi → nilai → simpan. "bayar semua" mengisi semua invoice terbuka.', 'Validasi → jurnal Dr/Cr Kas Bank, saldo laporan ter-update.'] },
  prod: { t: 'Alur Produksi', d: 'Bahan baku diproses menjadi barang jadi dengan HPP dari nilai bahan + biaya.',
    n: [['bb', 'Bahan Baku (kelompok BOLEH pemakaian)', 'm:grup', 0, 1, 'mas', ''], ['pu', 'Pemakaian Barang', 't:pu', 1, 1, 'prod', 'warehouse · item · qty'], ['v1', 'Validasi', null, 2, 0, 'akun', 'Dr Barang Dalam Proses / Cr Persediaan Bahan'],
      ['pc', 'Selesai Produksi', 't:pc', 2, 2, 'prod', '+ pilih pemakaian · hasil · qty · biaya'], ['v2', 'Validasi', null, 3, 2, 'akun', 'Dr Persediaan Barang Jadi / Cr BDP, Biaya Produksi'],
      ['stk', 'Stok Barang Jadi', 'r:stok', 4, 1, 'stok', 'HPP = (bahan + biaya) / qty'], ['si', 'Invoice Penjualan', 't:si', 5, 1, 'jual', ''], ['lp', 'Lap Pemakaian / Produksi', 'r:prod', 4, 3, 'lap', '']],
    e: [['bb', 'pu', ''], ['pu', 'v1', ''], ['pu', 'pc', 'bahan belum selesai'], ['pc', 'v2', ''], ['v2', 'stk', ''], ['stk', 'si', ''], ['v2', 'lp', '']],
    s: ['Pemakaian Barang mengeluarkan bahan dari gudang (nilai HPP rata-rata) ke Barang Dalam Proses.', 'Selesai Produksi: klik "+" untuk memilih baris pemakaian yang belum diselesaikan, isi hasil produksi, qty dan biaya produksi lain.', 'Validasi → barang jadi masuk stok dengan HPP gabungan.'] },
  fa: { t: 'Alur Fixed Asset', d: 'Siklus aset tetap dan biaya dibayar dimuka.',
    n: [['bd', 'By Dibyr Dimuka', 'f:bd', 0, 0, 'fa', 'sewa · asuransi'], ['fa', 'Pembelian Asset', 'f:fa', 0, 2, 'fa', 'tunai via bank / tempo'], ['v', 'Validasi', null, 1, 1, 'akun', 'Dr Aset / Cr Kas, Hutang Lain'],
      ['bkk', 'Pengeluaran (pelunasan)', 't:bkk', 2, 3, 'kas', 'hutang aset'], ['dep', 'Depresiasi', 't:dep', 2, 1, 'fa', 'proses per bulan'], ['vd', 'Validasi', null, 3, 1, 'akun', 'Dr Biaya Penyusutan/Amortisasi / Cr Akum'],
      ['dis', 'Disposal', 't:dis', 3, 3, 'fa', 'jual asset'], ['vs', 'Validasi', null, 4, 3, 'akun', 'Dr Kas, Akum / Cr Aset ± laba/rugi'], ['lap', 'Lap Asset / Depresiasi / Disposal', 'r:lasset', 5, 2, 'lap', '']],
    e: [['bd', 'v', ''], ['fa', 'v', ''], ['v', 'bkk', 'tempo'], ['v', 'dep', 'nilai per bulan'], ['dep', 'vd', ''], ['vd', 'dis', 'nilai buku'], ['dis', 'vs', ''], ['vs', 'lap', ''], ['vd', 'lap', '']],
    s: ['Pilih tipe asset → akun aset/akumulasi/biaya & umur terisi otomatis; nilai per bulan = (harga − nilai akhir) / bulan.', 'Tiap akhir bulan: Depresiasi → tambah → proses → validasi.', 'Dijual: Disposal → pilih asset → harga jual → validasi (laba/rugi otomatis).'] },
  akun: { t: 'Alur Akuntansi', d: 'Dari transaksi ke laporan keuangan.',
    n: [['trx', 'Semua transaksi tervalidasi', null, 0, 1, 'jual', 'PI · INV · BKM · BKK · PK · SP · DEP · DIS · ADJ'], ['mj', 'Memorial', 't:mj', 0, 3, 'akun', 'jurnal manual'], ['up', 'Upload Memorial', 'u:upload', 0, 4, 'akun', 'CSV'],
      ['pg', 'Posting Memorial', 'u:postgj', 1, 4, 'akun', 'validasi massal'], ['jr', 'Lap Jurnal', 'r:jurnal', 1, 2, 'lap', ''], ['bb', 'Buku Besar', 'r:bb', 2, 2, 'lap', 'mutasi · kartu'], ['nr', 'Neraca', 'r:neraca', 3, 1, 'lap', ''], ['lr', 'Laba Rugi', 'r:lr', 3, 3, 'lap', ''],
      ['tb', 'Tutup Buku', 'u:tutup', 4, 2, 'akun', 'kunci periode'], ['bv', 'Batal Validasi', 'u:batal', 1, 0, 'set', 'ROOT membuka transaksi']],
    e: [['trx', 'jr', 'otomatis'], ['mj', 'jr', 'validasi'], ['up', 'pg', ''], ['pg', 'jr', ''], ['jr', 'bb', ''], ['bb', 'nr', ''], ['bb', 'lr', ''], ['lr', 'nr', 'laba berjalan'], ['nr', 'tb', ''], ['bv', 'trx', 'koreksi']],
    s: ['Jurnal tidak diketik ulang: setiap transaksi tervalidasi langsung menjadi jurnal sesuai akun di Parameter, Kelompok dan Bank.', 'Koreksi: Batal Validasi (ROOT) → ubah → validasi lagi; atau Memorial.', 'Neraca memasukkan laba berjalan & laba ditahan otomatis; Tutup Buku mengunci tanggal.'] },
  util: { t: 'Alur Setting & Utility', d: 'Pengaturan akses dan pemeliharaan data.',
    n: [['par', 'Parameter', 'u:param', 0, 0, 'set', 'perusahaan · akun default · kode daftar'], ['lvl', 'User Level', 'm:level', 0, 2, 'set', 'centang menu'], ['usr', 'User Login', 'u:user', 1, 2, 'set', 'level · warehouse'], ['ses', 'Session Control', 'u:sess', 2, 2, 'set', 'cabut perangkat'],
      ['pw', 'Ubah Password', 'u:passwd', 2, 3, 'set', ''], ['bk', 'Backup Data', 'u:backup', 0, 4, 'set', 'unduh JSON'], ['hd', 'Hapus Data', 'u:hapus', 1, 4, 'set', 'kosongkan transaksi'], ['wh', 'Warehouse aktif', 'm:wareh', 1, 0, 'set', 'klik nama warehouse di menu kiri']],
    e: [['lvl', 'usr', ''], ['usr', 'ses', ''], ['usr', 'pw', ''], ['bk', 'hd', 'sebelum hapus'], ['par', 'wh', '']],
    s: ['Akun pertama yang dibuat otomatis ROOT. ROOT membuat User Level (menu apa saja yang tampil) lalu User Login.', 'Selalu Backup Data sebelum Hapus Data.'] },
};

function flowPage(el, id) {
  const fc = FC[id];
  const W = 190, H = 50, GX = 235, GY = 82, PAD = 20;
  const pos = new Map(fc.n.map(n => [n[0], { x: PAD + n[3] * GX, y: PAD + n[4] * GY, n }]));
  const cols = Math.max(...fc.n.map(n => n[3])) + 1, rows = Math.max(...fc.n.map(n => n[4])) + 1;
  const vw = PAD * 2 + (cols - 1) * GX + W, vh = PAD * 2 + (rows - 1) * GY + H;
  const edges = fc.e.map(([a, b, lbl]) => {
    const A = pos.get(a), B = pos.get(b); if (!A || !B) return '';
    let x1, y1, x2, y2, d;
    if (A.n[3] === B.n[3]) { const dn = B.y > A.y; x1 = A.x + W / 2; y1 = dn ? A.y + H : A.y; x2 = B.x + W / 2; y2 = dn ? B.y : B.y + H; d = `M${x1},${y1} L${x2},${y2}`; }
    else { const fw = B.x > A.x; x1 = fw ? A.x + W : A.x; y1 = A.y + H / 2; x2 = fw ? B.x : B.x + W; y2 = B.y + H / 2; const mx = (x1 + x2) / 2; d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`; }
    const lx = (x1 + x2) / 2, ly = (y1 + y2) / 2;
    return `<path d="${d}" class="fc-e" marker-end="url(#fcarr)"/>${lbl ? `<g class="fc-l"><rect x="${lx - lbl.length * 2.9 - 4}" y="${ly - 8}" width="${lbl.length * 5.8 + 8}" height="15" rx="3"/><text x="${lx}" y="${ly + 3}">${esc(lbl)}</text></g>` : ''}`;
  }).join('');
  const nodes = fc.n.map(n => { const p = pos.get(n[0]), c = FC_COL[n[5]] || '#5C84D4'; return `<g class="fc-n${n[2] ? ' link' : ''}" data-k="${n[2] || ''}" transform="translate(${p.x},${p.y})"><rect width="${W}" height="${H}" rx="9" style="fill:${c}"/><text x="${W / 2}" y="${n[6] ? 20 : 30}" class="t">${esc(n[1])}</text>${n[6] ? `<text x="${W / 2}" y="37" class="d">${esc(n[6].length > 38 ? n[6].slice(0, 37) + '…' : n[6])}</text>` : ''}<title>${esc(n[1] + (n[6] ? ' — ' + n[6] : '') + (n[2] ? '\nklik untuk membuka menu' : ''))}</title></g>`; }).join('');
  const legend = [['set', 'Setting'], ['mas', 'Master'], ['beli', 'Pembelian'], ['stok', 'Persediaan'], ['jual', 'Penjualan'], ['kas', 'Kas & Bank'], ['prod', 'Produksi'], ['fa', 'Fixed Asset'], ['akun', 'Akuntansi'], ['lap', 'Laporan']].filter(([k]) => fc.n.some(n => n[5] === k));
  el.innerHTML = `<div class="kform flow"><h3>${esc(fc.t)}</h3><p>${esc(fc.d)}</p>
    <div class="fc-leg">${legend.map(([k, t]) => `<span><i style="background:${FC_COL[k]}"></i>${t}</span>`).join('')} <span class="hint">· kotak bergaris tebal = klik untuk membuka menu</span></div>
    <div class="fc-wrap"><svg viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}" class="fc-svg"><defs><marker id="fcarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#555"/></marker></defs>${edges}${nodes}</svg></div>
    <h4>Langkah penggunaan</h4><ol>${fc.s.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="fc-other">Flowchart lain: ${Object.entries(FC).filter(([k]) => k !== id).map(([k, v]) => `<a href="#" data-fc="${k}">${esc(v.t)}</a>`).join(' · ')}</div></div>${footHTML(['help', 'cetak'])}`;
  el.addEventListener('click', e => {
    const g = e.target.closest('.fc-n.link'); if (g) { const k = g.dataset.k; if (canMenu(k)) openTab(k); else kAlert('menu ini tidak ada di level user Anda'); return; }
    const a = e.target.closest('[data-fc]'); if (a) { e.preventDefault(); openTab('fc:' + a.dataset.fc); }
  });
  bindFoot(el, { help: () => kAlert('Diagram alur penggunaan. Klik kotak berwarna untuk langsung membuka menu terkait.'), cetak: () => printHTML(fc.t, `<h2>${esc(fc.t)}</h2><p>${esc(fc.d)}</p>${$('.fc-wrap', el).innerHTML.replace(/<svg /, '<svg style="max-width:100%;height:auto" ')}<h3>Langkah penggunaan</h3><ol>${fc.s.map(x => `<li>${esc(x)}</li>`).join('')}</ol><style>.fc-e{fill:none;stroke:#555;stroke-width:1.4}.fc-l rect{fill:#fff}.fc-l text{font:9px Verdana;text-anchor:middle;fill:#333}.fc-n text{fill:#fff;text-anchor:middle;font:bold 11px Verdana}.fc-n text.d{font:9px Verdana}</style>`) });
}
