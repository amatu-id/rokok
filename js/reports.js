/* Rokok Penjualan — laporan. Pola Kite: filter → "cetak" → hasil interaktif (atau Excel). */
'use strict';

const RF = { // filter umum
  from: (l) => ({ n: 'from', l: l || 'dari tanggal', t: 'date' }), to: (l) => ({ n: 'to', l: l || 'sampai tanggal', t: 'date' }),
  bentuk: (ex = 1) => ({ n: 'bentuk', l: 'Bentuk laporan', t: 'sel', o: [['I', '- Interaktif -'], ...(ex ? [['E', '- Excel -']] : [])] }),
};
const startMonth = () => today().slice(0, 8) + '01';

/* hasil laporan: { title, sub, head: [[judul, kanan?]], rows: [{c: [..], cls}] } */
function showReport(r, bentuk) {
  const headers = r.head.map(h => h[0]);
  if (bentuk === 'E') return exportXLS(r.title, headers, r.rows.map(x => x.c.map((v, i) => r.head[i] && r.head[i][1] && typeof v === 'number' ? r2(v) : v)));
  if (r.html) { // laporan resmi (kertas)
    const w = popup(r.title, `<div class="rep-bar"><input type="button" class="kbtn rp-print" value="cetak / simpan PDF"> <input type="button" class="kbtn rp-xls" value="ekspor excel"></div><div class="rep-wrap rep-paper">${r.html}</div>`, { w: Math.min(innerWidth - 40, r.landscape ? 1180 : 880) });
    $('.rp-print', w).onclick = () => printHTML(r.file || r.title, r.html, { bare: 1, landscape: r.landscape, foot: r.foot });
    $('.rp-xls', w).onclick = () => showReport({ ...r, html: '' }, 'E');
    return;
  }
  const body = `<div class="rep-h"><b>${esc(P().nama || '')}</b><br><span class="rep-t">${esc(r.title)}</span><br>${esc(r.sub || '')}</div>
    <table class="grid rep"><thead><tr>${r.head.map(h => `<th class="${h[1] ? 'r' : ''}">${esc(h[0])}</th>`).join('')}</tr></thead><tbody>${r.rows.map((x, i) => `<tr class="${x.cls || (i % 2 ? 'even' : 'odd')}">${x.c.map((v, j) => `<td class="${r.head[j] && r.head[j][1] ? 'r' : ''}"${x.span && j === 0 ? ` colspan="${x.span}"` : ''}>${esc(r.head[j] && r.head[j][1] && typeof v === 'number' ? fmt(v) : v ?? '')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${r.head.length}" class="kosong">tidak ada data</td></tr>`}</tbody></table>`;
  const w = popup(r.title, `<div class="rep-bar"><input type="button" class="kbtn rp-print" value="cetak"> <input type="button" class="kbtn rp-xls" value="ekspor excel"></div><div class="rep-wrap">${body}</div>`, { w: Math.min(innerWidth - 40, Math.max(760, r.head.length * 115)) });
  $('.rp-print', w).onclick = () => printHTML(r.title, body);
  $('.rp-xls', w).onclick = () => showReport(r, 'E');
  if (r.onRow) $('tbody', w).addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) r.onRow([...tr.parentNode.children].indexOf(tr)); });
}

function repPage(el, def) {
  const fields = def.fields();
  const cols = def.cols || null;
  el.innerHTML = `<div class="kform"><table class="ftab">${fieldRows(fields, def.defaults ? def.defaults() : { from: startMonth(), to: today() })}${cols ? `<tr><td class="lbl">Tampilkan</td><td>:</td><td class="cols">${cols.map((c, i) => `<label><input type="checkbox" class="rcol" value="${i}"${c[2] === 0 ? '' : ' checked'}> ${esc(c[0])}</label>`).join(' ')}</td></tr>` : ''}</table>${def.note ? `<p class="hint">${esc(def.note)}</p>` : ''}</div>${footHTML(['reload', 'help', def.btn || 'cetak'], def.lbl)}`;
  const form = $('.kform', el);
  bindInputs(form, () => fields);
  bindFoot(el, {
    reload: () => repPage(el, def), help: () => kAlert(def.help || HELP.lap),
    [def.btn || 'cetak']: () => {
      const f = readFields(form, fields);
      if (cols) f.cols = $$('.rcol', form).filter(c => c.checked).map(c => +c.value);
      const r = def.run(f); if (!r) return;
      if (cols && r.full) { const keep = f.cols; r.head = keep.map(i => r.head[i]); r.rows = r.rows.map(x => ({ ...x, c: x.grp ? [x.c[0], ...Array(keep.length - 1).fill('')] : keep.map(i => x.c[i]) })); }
      showReport(r, f.bentuk);
    },
  });
}
const inRange = (t, f) => (!f.from || t >= f.from) && (!f.to || t <= f.to);
const rangeTxt = f => (f.from ? 'dari ' + f.from + ' ' : '') + (f.to ? 'sampai ' + f.to : '');
function grouped(rows, keyFn, labelFn, sumIdx, ncol) {
  const out = [], g = new Map();
  for (const r of rows) { const k = keyFn(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
  for (const [k, rs] of g) {
    out.push({ c: [labelFn(k), ...Array(ncol - 1).fill('')], cls: 'grp', grp: 1 });
    rs.forEach(r => out.push({ c: r }));
    out.push({ c: Array.from({ length: ncol }, (_, i) => i === 0 ? 'Sub total' : sumIdx.includes(i) ? sum(rs, r => r[i]) : ''), cls: 'sub' });
  }
  return out;
}
const totalRow = (rows, sumIdx, ncol, lbl = 'TOTAL') => ({ c: Array.from({ length: ncol }, (_, i) => i === 0 ? lbl : sumIdx.includes(i) ? sum(rows.filter(r => !r.cls), r => r.c[i]) : ''), cls: 'tot' });

const REP = {
  /* ---- pembelian & penjualan ---- */
  pemb1: { fields: () => [RF.from(), RF.to(), { n: 'sup', l: 'Supplier', t: 'lk', lk: 'sup', w: 105, w2: 280 }, { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Supplier -']] }, RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Supplier'], ['Keterangan'], ['No Eksternal'], ['Qty', 1], ['DPP', 1], ['PPN', 1], ['Total', 1], ['Tunai', 1], ['Tempo', 1]];
      const rs = D.all('pi').filter(d => isVal(d) && inRange(d.data.tgl, f) && (!f.sup || d.data.sup === f.sup)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).map(d => { const t = invTotals(d); return [d.data.nofaktur, d.data.tgl, D.nama('sup', d.data.sup), d.data.ket, d.data.no_extrn, t.qty, t.dpp, t.ppn, t.total, t.tunai, t.sisa]; });
      const S5 = [5, 6, 7, 8, 9, 10];
      const rows = f.urut === '1' ? grouped(rs, r => r[2], k => k, S5, head.length) : rs.map(c => ({ c }));
      rows.push(totalRow(f.urut === '1' ? rs.map(c => ({ c })) : rows, S5, head.length));
      return { title: 'Laporan Pembelian Global', sub: rangeTxt(f), head, rows };
    } },
  pemb2: { fields: () => [RF.from(), RF.to(), { n: 'sup', l: 'Supplier', t: 'lk', lk: 'sup', w: 105, w2: 280 }, { n: 'item', l: 'Item', t: 'lk', lk: 'item', w: 105, w2: 280 }, RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Supplier'], ['Kode Item'], ['Nama Item'], ['Qty', 1], ['Harga', 1], ['Diskon %', 1], ['Total', 1], ['Penerimaan']];
      const rows = [];
      D.all('pi').filter(d => isVal(d) && inRange(d.data.tgl, f) && (!f.sup || d.data.sup === f.sup)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).forEach(d => (d.data.lines || []).forEach(l => { if (f.item && l.item !== f.item) return; rows.push({ c: [d.data.nofaktur, d.data.tgl, D.nama('sup', d.data.sup), l.item, D.nama('item', l.item), num(l.qty), num(l.hrg), num(l.disc), lineNet(l), l.gr || ''] }); }));
      rows.push(totalRow(rows, [5, 8], head.length));
      return { title: 'Laporan Pembelian Detail', sub: rangeTxt(f), head, rows };
    } },
  penj1: { fields: () => [RF.from(), RF.to(), { n: 'cust', l: 'Customer', t: 'lk', lk: 'cust', w: 105, w2: 280 }, { n: 'sales', l: 'Salesman', t: 'lk', lk: 'sales', w: 105, w2: 280 }, { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Customer -'], ['2', '- Salesman -'], ['3', '- Tanggal -']] }, RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Customer'], ['Salesman'], ['Keterangan'], ['Qty', 1], ['Bruto', 1], ['Diskon', 1], ['DPP', 1], ['PPN', 1], ['Total', 1], ['Tunai', 1], ['Tempo', 1]];
      const rs = D.all('si').filter(d => isVal(d) && inRange(d.data.tgl, f) && (!f.cust || d.data.cust === f.cust) && (!f.sales || d.data.sales === f.sales)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).map(d => { const t = invTotals(d); return [d.data.nofaktur, d.data.tgl, D.nama('cust', d.data.cust), D.nama('kary', d.data.sales), d.data.ket, t.qty, t.bruto, t.disc, t.dpp, t.ppn, t.total, t.tunai, t.sisa]; });
      const SI = [5, 6, 7, 8, 9, 10, 11, 12];
      const rows = f.urut !== '0' ? grouped(rs, r => r[{ 1: 2, 2: 3, 3: 1 }[f.urut]], k => k || '-', SI, head.length) : rs.map(c => ({ c }));
      rows.push(totalRow(rs.map(c => ({ c })), SI, head.length));
      return { title: 'Laporan Penjualan Global', sub: rangeTxt(f), head, rows };
    } },
  penj2: { fields: () => [RF.from(), RF.to(), { n: 'cust', l: 'Customer', t: 'lk', lk: 'cust', w: 105, w2: 280 }, { n: 'item', l: 'Item', t: 'lk', lk: 'item', w: 105, w2: 280 }, { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Kode Item -'], ['2', '- Customer -']] }, RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Customer'], ['Salesman'], ['Kode Item'], ['Nama Item'], ['Qty', 1], ['Harga', 1], ['Diskon %', 1], ['Total', 1], ['HPP', 1], ['Laba Kotor', 1]];
      const rs = [], R = ledger();
      D.all('si').filter(d => isVal(d) && inRange(d.data.tgl, f) && (!f.cust || d.data.cust === f.cust)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).forEach(d => (d.data.lines || []).forEach((l, i) => { if (f.item && l.item !== f.item) return; const dpp = lineDpp(d, i), hpp = num((R.cost.get(d.id) || [])[i]); rs.push([d.data.nofaktur, d.data.tgl, D.nama('cust', d.data.cust), D.nama('kary', d.data.sales), l.item, D.nama('item', l.item), num(l.qty), num(l.hrg), num(l.disc), lineNet(l), hpp, r2(dpp - hpp)]); }));
      const SI = [6, 9, 10, 11];
      const rows = f.urut !== '0' ? grouped(rs, r => r[f.urut === '1' ? 4 : 2], k => k + (f.urut === '1' ? ' - ' + D.nama('item', k) : ''), SI, head.length) : rs.map(c => ({ c }));
      rows.push(totalRow(rs.map(c => ({ c })), SI, head.length));
      return { title: 'Laporan Penjualan Detail', sub: rangeTxt(f) + ' (laba kotor = DPP - HPP)', head, rows };
    } },
  /* ---- persediaan ---- */
  hpp: { fields: () => [RF.from('daari tanggal'), RF.to(), { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Kelompok -'], ['2', '- Kode Item -']] }, RF.bentuk()],
    cols: [['Kode Item'], ['Nama Item'], ['Kelompok'], ['Satuan'], ['Qty Awal'], ['Qty In'], ['Qty Out'], ['Qty Akhir'], ['HPP Awal'], ['HPP In'], ['HPP Out'], ['HPP Akhir'], ['Harga Jual', 0, 0], ['HPP Satuan']],
    run: f => {
      const head = [['Kode Item'], ['Nama Item'], ['Kelompok'], ['Satuan'], ['Qty Awal', 1], ['Qty In', 1], ['Qty Out', 1], ['Qty Akhir', 1], ['HPP Awal', 1], ['HPP In', 1], ['HPP Out', 1], ['HPP Akhir', 1], ['Harga Jual', 1], ['HPP Satuan', 1]];
      const m = new Map();
      for (const v of ledger().cv) { if (f.to && v.tgl > f.to) continue; const a = m.get(v.item) || m.set(v.item, { qa: 0, qi: 0, qo: 0, va: 0, vi: 0, vo: 0 }).get(v.item); if (f.from && v.tgl < f.from) { a.qa += v.q; a.va += v.v; } else if (v.q >= 0) { a.qi += v.q; a.vi += v.v; } else { a.qo -= v.q; a.vo -= v.v; } }
      let rs = D.all('item').map(d => d.data).sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true })).map(it => { const a = m.get(it.kode) || { qa: 0, qi: 0, qo: 0, va: 0, vi: 0, vo: 0 }; const qk = a.qa + a.qi - a.qo, vk = a.va + a.vi - a.vo; return [it.kode, it.nama, D.nama('grup', it.grup), D.nama('sat', it.sat), a.qa, a.qi, a.qo, qk, a.va, a.vi, a.vo, vk, num(it.hrg_jual), qk ? vk / qk : 0]; }).filter(r => r[4] || r[5] || r[6]);
      const SI = [4, 5, 6, 7, 8, 9, 10, 11];
      if (f.urut === '2') rs.sort((a, b) => a[0].localeCompare(b[0]));
      const rows = f.urut === '1' ? grouped(rs, r => r[2], k => k || '-', SI, head.length) : rs.map(c => ({ c }));
      rows.push(totalRow(rs.map(c => ({ c })), SI, head.length));
      return { title: 'Laporan HPP Stok', sub: rangeTxt(f) + ' (HPP rata-rata)', head, rows, full: 1 };
    } },
  stok: { fields: () => [RF.from('daari tanggal'), RF.to(), { n: 'lok', l: 'Lokasi', t: 'lk', lk: 'lok', w: 105, w2: 280 }, { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Kelompok -'], ['2', '- Kode Item -'], ['3', '- Lokasi -']] }, RF.bentuk()],
    cols: [['Kode Item'], ['Nama Item'], ['Kelompok'], ['Satuan'], ['Cabang'], ['Lokasi'], ['Qty Awal'], ['Qty In'], ['Qty Out'], ['Qty Akhir'], ['Harga Jual', 0, 0]],
    run: f => {
      const head = [['Kode Item'], ['Nama Item'], ['Kelompok'], ['Satuan'], ['Cabang'], ['Lokasi'], ['Qty Awal', 1], ['Qty In', 1], ['Qty Out', 1], ['Qty Akhir', 1], ['Harga Jual', 1]];
      const m = new Map();
      for (const v of ledger().mv) { if (f.to && v.tgl > f.to) continue; if (f.lok && v.lok !== f.lok) continue; const k = v.item + '|' + v.lok; const a = m.get(k) || m.set(k, { item: v.item, lok: v.lok, qa: 0, qi: 0, qo: 0 }).get(k); if (f.from && v.tgl < f.from) a.qa += v.qty; else if (v.qty >= 0) a.qi += v.qty; else a.qo -= v.qty; }
      const rs = [...m.values()].map(a => { const it = (D.byKode('item', a.item) || { data: {} }).data, lk = (D.byKode('lok', a.lok) || { data: {} }).data; return [a.item, it.nama, D.nama('grup', it.grup), D.nama('sat', it.sat), lk.tipe === '1' ? D.nama('wareh', lk.ref) : '', lk.nama || a.lok, a.qa, a.qi, a.qo, a.qa + a.qi - a.qo, num(it.hrg_jual)]; }).filter(r => r[6] || r[7] || r[8]).sort((a, b) => a[0].localeCompare(b[0], 'id', { numeric: true }) || a[5].localeCompare(b[5]));
      const SI = [6, 7, 8, 9];
      const gi = { 1: 2, 2: 0, 3: 5 }[f.urut];
      const rows = gi != null ? grouped(rs, r => r[gi], k => gi === 0 ? k + ' - ' + D.nama('item', k) : k || '-', SI, head.length) : rs.map(c => ({ c }));
      rows.push(totalRow(rs.map(c => ({ c })), SI, head.length));
      return { title: 'Laporan Stok', sub: rangeTxt(f), head, rows, full: 1 };
    } },
  /* ---- kas & bank ---- */
  lhb: { fields: () => [RF.from(), RF.to(), { n: 'bank', l: 'Kode Bank', t: 'lk', lk: 'bank', w: 70, w2: 280 }, RF.bentuk(0), { n: 'groupby', l: 'Kelompokkan', t: 'sel', o: [['N', '- Semua -'], ['T', '- Tanggal -']] }],
    cols: [['Tanggal'], ['No Bukti'], ['Keterangan'], ['Masuk'], ['Keluar'], ['Saldo'], ['User Input', 0, 0], ['Waktu Input', 0, 0]],
    run: f => {
      const banks = f.bank ? [D.byKode('bank', f.bank)].filter(Boolean) : D.all('bank');
      const head = [['Tanggal'], ['No Bukti'], ['Keterangan'], ['Masuk', 1], ['Keluar', 1], ['Saldo', 1], ['User Input'], ['Waktu Input']];
      const rows = [];
      for (const b of banks) {
        const g = b.data.gl; let bal = 0;
        for (const j of ledger().jr) if (j.gl === g && f.from && j.tgl < f.from) bal += j.d - j.k;
        rows.push({ c: [b.data.kode + ' - ' + b.data.nama + ' (' + g + ')', '', '', '', '', '', '', ''], cls: 'grp', grp: 1 });
        rows.push({ c: ['', '', 'SALDO AWAL', '', '', bal, '', ''] });
        let lastT = '', ti = 0, to = 0;
        for (const j of ledger().jr.filter(j => j.gl === g && inRange(j.tgl, f))) {
          if (f.groupby === 'T' && lastT && j.tgl !== lastT) rows.push({ c: ['', '', 'Jumlah ' + lastT, ti, to, '', '', ''], cls: 'sub' }), ti = to = 0;
          bal += j.d - j.k; ti += j.d; to += j.k; lastT = j.tgl;
          const d = D.get(j.id) || { by: '', at: '' };
          rows.push({ c: [j.tgl, j.no, j.ket, j.d, j.k, bal, d.by || '', String(d.at || '').slice(0, 16).replace('T', ' ')] });
        }
        if (f.groupby === 'T' && lastT) rows.push({ c: ['', '', 'Jumlah ' + lastT, ti, to, '', '', ''], cls: 'sub' });
        rows.push({ c: ['', '', 'SALDO AKHIR', '', '', bal, '', ''], cls: 'tot' });
      }
      return { title: 'Laporan Kas Bank', sub: rangeTxt(f), head, rows, full: 1 };
    } },
  kasbon: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), RF.bentuk(0), { n: 'groupby', l: 'Kelompokkan', t: 'sel', o: [['N', '- Semua -']] }], cols: [['Nama'], ['Alamat'], ['HP'], ['Sisa Kasbon']],
    run: f => subjBal(f, 'KB', 'kary', 'Laporan Kasbon', 'Sisa Kasbon') },
  titipan: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), RF.bentuk(0), { n: 'groupby', l: 'Kelompokkan', t: 'sel', o: [['N', '- Semua -']] }], cols: [['Nama'], ['Alamat'], ['HP'], ['Sisa Titipan']],
    run: f => subjBal(f, 'TT', 'cust', 'Laporan Titipan', 'Sisa Titipan') },
  hutang: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Supplier -']] }, RF.bentuk()],
    cols: [['No Bukti'], ['Tanggal'], ['Keterangan'], ['No Eksternal'], ['Kode Supplier'], ['Nama Supplier'], ['Jatuh Tempo'], ['Total Qty', 0, 0], ['Total DPP'], ['Total PPN'], ['Total Hutang'], ['Dibayar'], ['Sisa Hutang']],
    run: f => arap(f, 'AP') },
  piutang: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), { n: 'urut', l: 'Kelompokkan', t: 'sel', o: [['0', '- -Tidak- -'], ['1', '- Customer -'], ['2', '- Salesman -']] }, RF.bentuk()],
    cols: [['No Bukti'], ['Tanggal'], ['Keterangan'], ['Salesman'], ['Kode Customer'], ['Nama Customer'], ['Jatuh Tempo'], ['Total Qty', 0, 0], ['Total DPP'], ['Total PPN'], ['Total Piutang'], ['Dibayar'], ['Sisa Piutang']],
    run: f => arap(f, 'AR') },
  /* ---- produksi ---- */
  pakai: { fields: () => [RF.from(), RF.to(), { n: 'item', l: 'Item', t: 'lk', lk: 'item', w: 105, w2: 280 }, RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Warehouse'], ['Keterangan'], ['Kode Item'], ['Nama Item'], ['Qty', 1], ['Satuan'], ['Nilai HPP', 1], ['Diselesaikan']], rows = [], R = ledger();
      D.all('pu').filter(d => isVal(d) && inRange(d.data.tgl, f)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).forEach(d => (d.data.lines || []).forEach((l, i) => { if (f.item && l.item !== f.item) return; const it = D.byKode('item', l.item); rows.push({ c: [d.data.nofaktur, d.data.tgl, D.nama('lok', d.data.lok), d.data.ket, l.item, it ? it.data.nama : '', num(l.qty), it ? D.nama('sat', it.data.sat) : '', num((R.cost.get(d.id) || [])[i]), R.pcUsed.has(d.id + '|' + i) ? 'SUDAH' : 'BELUM'] }); }));
      rows.push(totalRow(rows, [6, 8], head.length));
      return { title: 'Laporan Pemakaian Barang', sub: rangeTxt(f), head, rows };
    } },
  prod: { fields: () => [RF.from(), RF.to(), RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Lokasi'], ['Hasil Produksi'], ['Nama'], ['Qty', 1], ['Nilai Bahan', 1], ['Biaya Produksi', 1], ['Total HPP', 1], ['HPP / Unit', 1]], rows = [], R = ledger();
      D.all('pc').filter(d => isVal(d) && inRange(d.data.tgl, f)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).forEach(d => { const bahan = sum(d.data.lines || [], l => (R.cost.get(l.pu) || [])[l.li]); const tot = bahan + num(d.data.biaya); rows.push({ c: [d.data.nofaktur, d.data.tgl, D.nama('lok', d.data.lok), d.data.item, D.nama('item', d.data.item), num(d.data.qty), bahan, num(d.data.biaya), tot, num(d.data.qty) ? tot / num(d.data.qty) : 0] }); });
      rows.push(totalRow(rows, [5, 6, 7, 8], head.length));
      return { title: 'Laporan Produksi', sub: rangeTxt(f), head, rows };
    } },
  /* ---- fixed asset ---- */
  labd: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), RF.bentuk()], run: f => faList(f, 'bd', 'Laporan Biaya Dibayar Dimuka') },
  lasset: { defaults: () => ({ to: today() }), fields: () => [RF.to('per tanggal'), RF.bentuk()], run: f => faList(f, 'fa', 'Laporan Asset') },
  ldep: { fields: () => [RF.from(), RF.to(), RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Kode Asset'], ['Nama Asset'], ['Jenis'], ['Nilai', 1]], rows = [];
      D.all('dep').filter(d => isVal(d) && inRange(d.data.tgl, f)).sort((a, b) => a.data.tgl.localeCompare(b.data.tgl)).forEach(d => (d.data.lines || []).forEach(l => { const a = ledger().fa.get(l.asset); rows.push({ c: [d.data.nofaktur, d.data.tgl, l.kode, l.nama, a && a.kind === 'bd' ? 'AMORTISASI' : 'DEPRESIASI', num(l.nilai)] }); }));
      rows.push(totalRow(rows, [5], head.length));
      return { title: 'Laporan Depresiasi', sub: rangeTxt(f), head, rows };
    } },
  ldis: { fields: () => [RF.from(), RF.to(), RF.bentuk()],
    run: f => {
      const head = [['No Bukti'], ['Tanggal'], ['Customer'], ['Kode Asset'], ['Nama Asset'], ['Nilai Buku', 1], ['Harga Jual', 1], ['Laba/Rugi', 1]], rows = [];
      D.all('dis').filter(d => isVal(d) && inRange(d.data.tgl, f)).forEach(d => (d.data.lines || []).forEach(l => rows.push({ c: [d.data.nofaktur, d.data.tgl, D.nama('cust', d.data.cust), l.kode, l.nama, num(l.nb), num(l.jual), num(l.jual) - num(l.nb)] })));
      rows.push(totalRow(rows, [5, 6, 7], head.length));
      return { title: 'Laporan Disposal', sub: rangeTxt(f), head, rows };
    } },
  /* ---- akuntansi ---- */
  jurnal: { fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.from('dati tanggal'), RF.to(), { n: 'tipef', l: 'Tipe Laporan', t: 'sel', o: [['', '- Semua -'], ['Memorial', '- Memorial -'], ['Kas dan Bank', '- Kas dan Bank -'], ['Pembelian', '- Pembelian -'], ['Penjualan', '- Penjualan -'], ['Persediaan', '- Persediaan -'], ['Produksi', '- Produksi -'], ['Fixed Asset', '- Fixed Asset -']] }, RF.bentuk()],
    run: f => {
      const head = [['Tanggal'], ['No Bukti'], ['Kode Akun'], ['Nama Akun'], ['Keterangan'], ['Ref'], ['Debet', 1], ['Kredit', 1]], rows = [];
      let last = '';
      for (const j of ledger().jr) {
        if (!inRange(j.tgl, f) || (f.tipef && TRX[j.kind].jr !== f.tipef)) continue;
        if (j.no !== last) { rows.push({ c: [j.tgl, j.no, '', TRX[j.kind].t, (D.get(j.id) || { data: {} }).data.ket || '', '', '', ''], cls: 'grp' }); last = j.no; }
        rows.push({ c: ['', '', j.gl, coaNama(j.gl), j.ket, j.ref, j.d, j.k] });
      }
      rows.push(totalRow(rows.filter(r => r.cls !== 'grp'), [6, 7], head.length));
      const errs = ledger().errs;
      return { title: 'Laporan Jurnal' + (f.tipef ? ' - ' + f.tipef : ''), sub: rangeTxt(f) + (errs.length ? ' | PERHATIAN: ' + errs.join('; ') : ''), head, rows };
    } },
  bb: { fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.from('dati tanggal'), RF.to(), { n: 'tipef', l: 'Filter', t: 'sel', o: [['S', '- Tampilkan Semua -'], ['K', '- Per Kelompok -'], ['C', '- Custom Filter -']] },
    { n: 'glkode', l: 'Kelompok', t: 'lk', lk: 'coahdr', w: 140, w2: 280 }, { n: 'gl_from', l: 'dari GL', t: 'lk', lk: 'coa', w: 140, w2: 280 }, { n: 'gl_to', l: 'Sampai GL', t: 'lk', lk: 'coa', w: 140, w2: 280 },
    { n: 'tipe', l: 'Bentuk laporan', t: 'sel', o: [['M', '- Mutasi Buku Besar -'], ['K', '- Kartu Buku Besar -']] }, { n: 'showline', l: 'Mutasi ditampilkan', t: 'sel', o: [['1', '- Ada saldo atau mutasi -'], ['2', '- Ada saldo saja -']] }],
    run: f => {
      const cmp = (a, b) => a.localeCompare(b, 'id', { numeric: true });
      let accts = D.all('coa').map(d => d.data).filter(c => c.detail === 'Y').sort((a, b) => cmp(a.kode, b.kode));
      if (f.tipef === 'K' && f.glkode) accts = accts.filter(c => c.kode.startsWith(f.glkode + '.') || c.kode === f.glkode);
      if (f.tipef === 'C') accts = accts.filter(c => (!f.gl_from || cmp(c.kode, f.gl_from) >= 0) && (!f.gl_to || cmp(c.kode, f.gl_to) <= 0));
      const awal = bbAwal(f.from), mut = glSum(f.from, f.to);
      if (f.tipe === 'K') {
        const head = [['Tanggal'], ['No Bukti'], ['Keterangan'], ['Ref'], ['Debet', 1], ['Kredit', 1], ['Saldo', 1]], rows = [];
        for (const c of accts) {
          const a = awal.get(c.kode) || { d: 0, k: 0 }, m = mut.get(c.kode) || { d: 0, k: 0 }; let bal = a.d - a.k;
          if (f.showline === '2' ? Math.abs(bal + m.d - m.k) < 0.5 : (Math.abs(bal) < 0.5 && !m.d && !m.k)) continue;
          rows.push({ c: [c.kode + ' ' + c.nama, '', '', '', '', '', ''], cls: 'grp' }); rows.push({ c: ['', '', 'SALDO AWAL', '', '', '', bal] });
          for (const j of ledger().jr) if (j.gl === c.kode && inRange(j.tgl, f)) { bal += j.d - j.k; rows.push({ c: [j.tgl, j.no, j.ket, j.ref, j.d, j.k, bal] }); }
          rows.push({ c: ['', '', 'SALDO AKHIR', '', m.d, m.k, bal], cls: 'sub' });
        }
        return { title: 'Kartu Buku Besar', sub: rangeTxt(f) + ' (saldo = debet - kredit)', head, rows };
      }
      const head = [['Kode'], ['Nama Akun'], ['Saldo Awal', 1], ['Debet', 1], ['Kredit', 1], ['Saldo Akhir', 1]], rows = [];
      for (const c of accts) { const a = awal.get(c.kode) || { d: 0, k: 0 }, m = mut.get(c.kode) || { d: 0, k: 0 }; const sa = a.d - a.k, se = sa + m.d - m.k; if (f.showline === '2' ? Math.abs(se) < 0.5 : (Math.abs(sa) < 0.5 && !m.d && !m.k)) continue; rows.push({ c: [c.kode, c.nama, sa, m.d, m.k, se] }); }
      rows.push(totalRow(rows, [2, 3, 4, 5], head.length));
      return { title: 'Mutasi Buku Besar', sub: rangeTxt(f) + ' (saldo = debet - kredit)', head, rows };
    } },
  hppcalc: { defaults: () => ({ from: today().slice(0, 4) + '-01-01', to: today() }), fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.from('dari tanggal'), RF.to(), RF.bentuk()],
    note: 'HPP dihitung dari akun persediaan: persediaan awal + pembelian bersih + biaya produksi ± penyesuaian - persediaan akhir. HPP per barang memakai harga rata-rata bergerak; barang yang keluar sebelum ada stok memakai harga beli pertamanya.',
    run: f => hppReport(f) },
  neraca: { defaults: () => ({ to: today(), nol: 'N' }), fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.to('per tanggal'), { n: 'nol', l: 'Akun saldo nol', t: 'sel', o: [['N', '- Sembunyikan -'], ['Y', '- Tampilkan -']] }, RF.bentuk()], run: f => coaStatement(f, 'B') },
  lr: { defaults: () => ({ from: today().slice(0, 4) + '-01-01', to: today(), nol: 'N', banding: 'Y' }), fields: () => [{ n: 'pt', l: 'Perusahaan', w: 140, ro: () => P().nama || '' }, RF.from('dari tanggal'), RF.to(), { n: 'nol', l: 'Akun saldo nol', t: 'sel', o: [['N', '- Sembunyikan -'], ['Y', '- Tampilkan -']] }, { n: 'banding', l: 'Pembanding tahun lalu', t: 'sel', o: [['Y', '- Tampilkan bila ada -'], ['N', '- Tidak -']] }, RF.bentuk()], run: f => coaStatement(f, 'P') },
};
/* saldo awal buku besar per tanggal `from`: akun laba rugi mulai nol tiap 1 Januari,
   laba/rugi tahun-tahun sebelumnya pindah ke akun Laba Ditahan (tipe 1) supaya sambung dengan Neraca */
function bbAwal(from) {
  if (!from) return new Map();
  const all = glSum('', prevDay(from)), y0 = from.slice(0, 4) + '-01-01';
  const fy = from > y0 ? glSum(y0, prevDay(from)) : new Map();
  const tipe = k => (D.byKode('coa', k) || { data: {} }).data.tipe;
  let prior = 0; const out = new Map();
  for (const [k, a] of all) {
    if (tipe(k) === 'P') { const b = fy.get(k) || { d: 0, k: 0 }; prior += (a.d - a.k) - (b.d - b.k); out.set(k, { d: b.d, k: b.k }); }
    else out.set(k, { d: a.d, k: a.k });
  }
  if (Math.abs(prior) > 0.001) {
    const lbt = gl('gl_lbt') || (D.all('coa').map(d => d.data).find(c => c.tipe === '1') || {}).kode;
    const a = out.get(lbt) || out.set(lbt, { d: 0, k: 0 }).get(lbt);
    if (prior > 0) a.d += prior; else a.k -= prior;
  }
  return out;
}
const prevDay = d => addDays(d, -1); // dulu lewat toISOString lokal → di WIB mundur 2 hari (saldo awal & laba ditahan bolong)

function subjBal(f, tipe, kind, title, lbl) {
  const m = new Map();
  for (const d of S.docs.values()) {
    if (d.del || !(d.kind === 'bkm' || d.kind === 'bkk') || !isVal(d) || (f.to && d.data.tgl > f.to)) continue;
    for (const l of d.data.lines || []) if (l.tipe === tipe) { const s = (tipe === 'KB' ? (d.kind === 'bkk' ? 1 : -1) : (d.kind === 'bkm' ? 1 : -1)) * num(l.jml); m.set(l.ref, (m.get(l.ref) || 0) + s); }
  }
  const head = [['Nama'], ['Alamat'], ['HP'], [lbl, 1]];
  const rows = [...m].filter(([, v]) => Math.abs(v) > 0.5).map(([k, v]) => { const s = (D.byKode(kind, k) || { data: { nama: k } }).data; return { c: [k + ' - ' + s.nama, s.alamat || '', s.hp || '', v] }; });
  rows.push(totalRow(rows, [3], 4));
  return { title, sub: 'per tanggal ' + (f.to || today()), head, rows, full: 1 };
}
function arap(f, t) {
  const R = ledger(), m = t === 'AR' ? R.ar : R.ap;
  const head = [['No Bukti'], ['Tanggal'], ['Keterangan'], [t === 'AR' ? 'Salesman' : 'No Eksternal'], [t === 'AR' ? 'Kode Customer' : 'Kode Supplier'], [t === 'AR' ? 'Nama Customer' : 'Nama Supplier'], ['Jatuh Tempo'], ['Total Qty', 1], ['Total DPP', 1], ['Total PPN', 1], [t === 'AR' ? 'Total Piutang' : 'Total Hutang', 1], ['Dibayar', 1], [t === 'AR' ? 'Sisa Piutang' : 'Sisa Hutang', 1]];
  const rs = [];
  for (const a of m.values()) {
    if (f.to && a.tgl > f.to) continue;
    const bayar = sum((a.pay || []).filter(p => !f.to || p.tgl <= f.to), p => p.jml), sisa = r2(a.total - bayar);
    if (sisa <= 0.5) continue;
    rs.push([a.no, a.tgl, a.ket, t === 'AR' ? D.nama('kary', a.sales) : a.ext || '', a.subj, a.nama, addDays(a.tgl, a.top), a.qty, a.dpp, a.ppn, a.total, bayar, sisa]);
  }
  rs.sort((a, b) => a[1].localeCompare(b[1]));
  const SI = [7, 8, 9, 10, 11, 12];
  const gi = { 1: 5, 2: 3 }[f.urut];
  const rows = gi != null ? grouped(rs, r => r[gi], k => k || '-', SI, head.length) : rs.map(c => ({ c }));
  rows.push(totalRow(rs.map(c => ({ c })), SI, head.length));
  return { title: t === 'AR' ? 'Laporan Piutang' : 'Laporan Hutang', sub: 'per tanggal ' + (f.to || today()), head, rows, full: 1 };
}
function faList(f, kind, title) {
  const head = [['Kode'], ['Nama'], ['Tipe'], ['Tgl Beli'], ['Harga', 1], ['Nilai Akhir', 1], ['Bulan', 1], ['Per Bulan', 1], ['Akumulasi', 1], ['Nilai Buku', 1], ['Status']], rows = [];
  for (const a of ledger().fa.values()) {
    if (a.kind !== kind || (f.to && a.tgl > f.to)) continue;
    const ak = sum(a.deps.filter(x => !f.to || x.tgl <= f.to), x => x.nilai); const dis = a.dis && (!f.to || a.dis.tgl <= f.to);
    rows.push({ c: [a.kode, a.nama, D.nama('fagrp', a.grp), a.tgl, a.harga, a.nakhir, a.bulan, a.perbln, ak, dis ? 0 : a.harga - ak, dis ? 'DISPOSAL ' + a.dis.no : 'AKTIF'] });
  }
  rows.push(totalRow(rows, [4, 8, 9], head.length));
  return { title, sub: 'per tanggal ' + (f.to || today()), head, rows };
}
/* Neraca / Laba Rugi dari bagan akun (detail: Y=COA, ''=judul, S=jumlah, G=garis, B=kosong) */
function coaStatement(f, mode) {
  const cmp = (a, b) => a.localeCompare(b, 'id', { numeric: true });
  const coa = D.all('coa').map(d => d.data).filter(c => c.aktif !== 'N').sort((a, b) => cmp(a.kode, b.kode));
  const to = f.to || today(), from = mode === 'P' ? (f.from || to.slice(0, 4) + '-01-01') : '';
  const isP = k => (D.byKode('coa', k) || { data: {} }).data.tipe === 'P';
  const plOf = (a, b) => { let v = 0; for (const j of ledger().jr) { if ((a && j.tgl < a) || (b && j.tgl > b)) continue; if (isP(j.gl)) v += j.k - j.d; } return v; };
  const has3 = coa.some(c => c.tipe === '3');
  const credNat = k => !/^(1|5|6)/.test(k);
  const types = mode === 'B' ? ['B', '1', '2', '3'] : ['P'];
  const rowsC = coa.filter(c => types.includes(c.tipe) || (c.detail !== 'Y' && c.tipe === (mode === 'B' ? 'B' : 'P')));
  const calc = (from, to) => {
    const bal = glSum(from, to), yStart = to.slice(0, 4) + '-01-01', mStart = to.slice(0, 8) + '01';
    const val = c => {
      const b = bal.get(c.kode) || { d: 0, k: 0 };
      let v = credNat(c.kode) ? b.k - b.d : b.d - b.k;
      if (mode === 'B') {
        if (c.tipe === '1') v += plOf('', prevDay(yStart));
        if (c.tipe === '2') v = plOf(yStart, has3 ? prevDay(mStart) : to);
        if (c.tipe === '3') v = plOf(mStart, to);
      }
      return v;
    };
    const vals = new Map(rowsC.filter(c => c.detail === 'Y').map(c => [c.kode, val(c)]));
    const sumPrefix = p => { let t = 0; for (const [k, v] of vals) if (k === p || k.startsWith(p + '.')) t += v; return t; };
    const evalS = c => {
      const rm = String(c.rumus || '').replace(/\s+/g, '');
      if (rm) { let t = 0; for (const m of rm.matchAll(/([+-]?)([\d.]+)/g)) t += (m[1] === '-' ? -1 : 1) * sumPrefix(m[2]); return t; }
      return sumPrefix(c.kode.split('.').slice(0, -1).join('.'));
    };
    return { vals, sumPrefix, evalS };
  };
  const A = calc(from, to);
  // pembanding: tahun sebelumnya penuh (mis. biaya Des 2025 tetap terlihat di Laba Rugi 2026)
  let B = null, pf = '', pt = '';
  if (mode === 'P') { const py = +from.slice(0, 4) - 1; pf = py + '-01-01'; pt = py + '-12-31'; if (f.banding !== 'N' && ledger().jr.some(j => j.tgl >= pf && j.tgl <= pt && isP(j.gl))) B = calc(pf, pt); }
  const V = (X, c) => c.detail === 'Y' ? X.vals.get(c.kode) : X.evalS(c);
  const nz = c => Math.abs(A.vals.get(c.kode)) >= 0.5 || (B && Math.abs(B.vals.get(c.kode)) >= 0.5);
  const head = [['Kode'], ['Keterangan'], [B ? colLbl(from, to) : 'Nilai', 1], ...(B ? [['Tahun ' + pf.slice(0, 4), 1]] : [])], rows = [];
  const vv = c => B ? [V(A, c), V(B, c)] : [V(A, c)];
  for (const c of rowsC) {
    if (c.detail === 'Y') { if (!nz(c) && f.nol !== 'Y') continue; rows.push({ c: [c.kode, '   ' + c.nama, ...vv(c)] }); }
    else if (c.detail === 'S') rows.push({ c: ['', c.nama, ...vv(c)], cls: 'sub' });
    else if (c.detail === 'G') rows.push({ c: ['', '', '------------------', ...(B ? ['------------------'] : [])], cls: 'line' });
    else if (c.detail === 'B') rows.push({ c: ['', '', '', ...(B ? [''] : [])], cls: 'blank' });
    else rows.push({ c: [c.kode, c.nama, '', ...(B ? [''] : [])], cls: 'grp' });
  }
  let sub = mode === 'B' ? 'per tanggal ' + to : 'dari ' + from + ' sampai ' + to + (B ? ' | pembanding tahun ' + pf.slice(0, 4) : '');
  if (mode === 'B') { const a = A.sumPrefix('1'), lm = A.sumPrefix('2') + A.sumPrefix('3'); sub += Math.abs(a - lm) > 1 ? ' | TIDAK SEIMBANG: aktiva ' + fmt(a) + ' vs pasiva ' + fmt(lm) : ' | seimbang'; }
  const r = { title: mode === 'B' ? 'Neraca' : 'Laba Rugi', sub, head, rows };
  const items = [];
  for (const c of rowsC) {
    const t = c.detail === 'Y' ? 'y' : c.detail === 'S' ? 's' : !c.detail ? 'h' : '';
    if (!t) continue;
    if (t === 'y' && !nz(c) && f.nol !== 'Y') continue;
    const v = t === 'h' ? 0 : V(A, c);
    items.push({ kode: c.kode, nama: c.nama, t, v, v2: B && t !== 'h' ? V(B, c) : 0, d: c.kode.split('.').length, rm: String(c.rumus || '').trim() });
  }
  if (mode === 'B') { const a = A.sumPrefix('1'), lm = A.sumPrefix('2') + A.sumPrefix('3'); Object.assign(r, neracaResmi(items, to, A.sumPrefix, a - lm), { landscape: 1 }); }
  else {
    // rincian HPP (persediaan awal + pembelian - persediaan akhir) dan saldo laba yang sambung ke Neraca
    const H = [hppCalc(from, to), B ? hppCalc(pf, pt) : null];
    const cogsV = X => { let t = 0; for (const [k, v] of X.vals) if (H[0].cogs.has(k) && k.split('.')[0] === '5') t += v; return t; };
    H[0].koreksi = cogsV(A) - H[0].barang; if (B) H[1].koreksi = cogsV(B) - H[1].barang;
    const lbAwal = d => { let v = plOf('', prevDay(d)); for (const j of ledger().jr) { if (j.tgl >= d) continue; const t = (D.byKode('coa', j.gl) || { data: {} }).data.tipe; if (t === '1' || t === '2' || t === '3') v += j.k - j.d; } return v; };
    const gRow = rowsC.filter(c => c.detail === 'S' && String(c.rumus || '').trim()).pop();
    const grandA = gRow ? A.evalS(gRow) : 0, grandB = B && gRow ? B.evalS(gRow) : 0;
    const SL = [{ awal: lbAwal(from), laba: grandA }, B ? { awal: lbAwal(pf), laba: grandB } : null];
    rows.push({ c: ['', '', '', ...(B ? [''] : [])], cls: 'blank' });
    rows.push({ c: ['', 'Saldo laba (rugi) ditahan awal periode', SL[0].awal, ...(B ? [SL[1].awal] : [])] });
    rows.push({ c: ['', 'Laba (rugi) bersih periode ini', SL[0].laba, ...(B ? [SL[1].laba] : [])] });
    rows.push({ c: ['', 'SALDO LABA (RUGI) AKHIR - sesuai Neraca', SL[0].awal + SL[0].laba, ...(B ? [SL[1].awal + SL[1].laba] : [])], cls: 'tot' });
    Object.assign(r, labaRugiResmi(items, from, to, { B: !!B, lbl: B ? [colLbl(from, to), 'Tahun ' + pf.slice(0, 4)] : null, H, SL }));
  }
  return r;
}
const BLN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tglS = d => { const [y, m, dd] = String(d).split('-'); return +dd + ' ' + BLN_S[+m - 1] + ' ' + y; };
const colLbl = (from, to) => from.slice(5) === '01-01' && to.slice(5) === '12-31' && from.slice(0, 4) === to.slice(0, 4) ? 'Tahun ' + to.slice(0, 4) : tglS(from).replace(' ' + from.slice(0, 4), from.slice(0, 4) === to.slice(0, 4) ? '' : ' ' + from.slice(0, 4)) + ' - ' + tglS(to);
/* perhitungan HPP model periodik dari akun persediaan: awal + pembelian + biaya produksi ± penyesuaian - akhir */
function hppCalc(from, to) {
  const grp = D.all('grup').map(g => g.data);
  const inv = new Set([gl('gl_inv'), gl('gl_wip'), ...grp.map(g => g.inv_gl)].filter(Boolean));
  const cogs = new Set([gl('gl_hpp'), ...grp.map(g => g.cogs_gl)].filter(Boolean));
  const r = { awal: 0, beli: 0, prod: 0, adj: 0, lain: 0, akhir: 0, inv, cogs, koreksi: 0 };
  for (const j of ledger().jr) {
    if (!inv.has(j.gl) || j.tgl > to) continue;
    const v = j.d - j.k; r.akhir += v;
    if (from && j.tgl < from) { r.awal += v; continue; }
    if (j.kind === 'pi') r.beli += v; else if (j.kind === 'pc') r.prod += v; else if (j.kind === 'adj') r.adj += v; else if (j.kind !== 'si') r.lain += v;
  }
  r.tersedia = r.awal + r.beli + r.prod + r.adj + r.lain; r.barang = r.tersedia - r.akhir;
  return r;
}

/* ===== Neraca resmi: dua kolom (Aset | Kewajiban & Ekuitas), kop, tanda tangan ===== */
const BLN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tglID = d => { const [y, m, dd] = String(d || '').slice(0, 10).split('-'); return y ? +dd + ' ' + BLN_ID[+m - 1] + ' ' + y : ''; };
const fmtAk = v => Math.abs(v) < 0.5 ? '-' : v < 0 ? '(' + fmt(-v) + ')' : fmt(v);
const NR_CSS = `<style>
.nr{font:10.5pt/1.35 "Times New Roman",Times,serif;color:#000;background:#fff;font-variant-numeric:tabular-nums}
.nr .kop{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px double #000;padding-bottom:6px}
.nr .kop .pt{font-size:15pt;font-weight:bold;letter-spacing:.4px}.nr .kop .al{font-size:9.5pt}.nr .kop .np{font-size:9pt;text-align:right}
.nr .jdl{text-align:center;margin:12px 0 14px}.nr .jdl b{display:block;font-size:13pt;letter-spacing:1px}.nr .jdl span{display:block;font-size:10.5pt}.nr .jdl i{font-size:9.5pt}
.nr table{border-collapse:collapse;width:100%}.nr td{padding:1.5px 4px;vertical-align:bottom;border:0}
.nr table.sd{border-top:1.5px solid #000;border-bottom:1.5px solid #000}
.nr table.sd>tbody>tr>td.sx{width:50%;vertical-align:top;padding:6px 10px 8px}.nr table.sd>tbody>tr>td.sx+td.sx{border-left:1px solid #000}
.nr table.sd>tbody>tr.ft>td.sx{vertical-align:bottom}
.nr .n{text-align:right;white-space:nowrap;width:19%}.nr .i1{padding-left:14px}.nr .i2{padding-left:28px}
.nr tr.h1 td{font-weight:bold;font-size:11pt;padding-top:8px;letter-spacing:.3px}.nr tr.h1:first-child td{padding-top:0}.nr tr.h2 td{font-weight:bold;padding-top:5px}
.nr tr.st td{font-weight:bold}.nr tr.st td.r1{border-top:1px solid #000}.nr tr.gi td{font-weight:bold}.nr tr.gi td.n2{border-top:1px solid #000}
.nr tr.sp td{height:6px;padding:0}.nr.lr table.sd>tbody>tr>td.sx{width:auto;padding:8px 14px 10px}.nr.lr .n{width:17%}.nr.lr tr.h1.f td{padding-top:0}.nr.lr tr.gi td{padding-top:2px}
.nr table.sd>tbody>tr.ft>td.sx{padding-top:4px;padding-bottom:6px}.nr tr.gt td{font-weight:bold;font-size:10.5pt;padding-top:3px}.nr tr.gt td.n2{border-top:1px solid #000;border-bottom:3px double #000}
.nr .warn{margin-top:8px;color:#b00;font-weight:bold;font-size:9.5pt}
.nr td.bt{border-top:1px solid #000}.nr tr.s1 td{font-style:italic}.nr tr.ch td{font-weight:bold;border-bottom:1px solid #000;padding-bottom:3px;font-size:9.5pt}
.nr.cmp col.w{width:20%}.nr.cmp .n{width:20%}.nr table.sl{margin-top:10px}.nr table.sl tr.gt td{font-size:10pt}
.nr .ttd{margin-top:26px;page-break-inside:avoid;break-inside:avoid}.nr .ttd .tp{text-align:right;margin:0 2% 6px 0}
.nr .ttd table td{width:33.3%;text-align:center;vertical-align:top;padding:0 18px}
.nr .ttd .sg{height:62px}.nr .ttd .nm{display:inline-block;min-width:70%;border-bottom:1px solid #000;font-weight:bold;padding:0 6px 1px}.nr .ttd .jb{font-size:9.5pt;margin-top:2px}
.nr .cat{margin-top:18px;font-size:8pt;color:#444;display:flex;justify-content:space-between;border-top:1px solid #999;padding-top:3px}
@media print{.nr .cat{display:none}}
.nr.cp{font-size:9.5pt;line-height:1.22}.nr.cp td{padding-top:1px;padding-bottom:1px}.nr.cp tr.h1 td{font-size:10pt;padding-top:5px}.nr.cp tr.h2 td{padding-top:3px}.nr.cp tr.sp td{height:3px}.nr.cp .ttd{margin-top:16px}.nr.cp .ttd .sg{height:52px}
</style>`;
function neracaResmi(items, to, sumPrefix, selisih) {
  const p = P(), L = items.filter(x => x.kode.split('.')[0] === '1'), R = items.filter(x => x.kode.split('.')[0] !== '1');
  const prune = arr => arr.filter(x => { // buang sub-kelompok yang semua akunnya tersembunyi
    const h = x.t === 'h' && x.d >= 2 ? x.kode : arr.find(y => y.t === 'h' && y.d >= 2 && x.t === 's' && x.d > 2 && x.kode.startsWith(y.kode + '.'))?.kode;
    return !h || arr.some(y => y.t === 'y' && y.kode.startsWith(h + '.'));
  });
  let left = prune(L), right = prune(R);
  const h2 = right.find(x => x.t === 'h' && x.kode === '2');
  if (h2 && !right.some(x => x.t === 's' && x.d <= 2 && x.kode.split('.')[0] === '2')) { // tambah "Jumlah Kewajiban" bila bagan tidak punya
    let k = -1; right.forEach((x, i) => { if (x.kode.split('.')[0] === '2') k = i; });
    if (k >= 0) right.splice(k + 1, 0, { kode: '2.99', nama: 'JUMLAH ' + h2.nama, t: 's', v: sumPrefix('2'), d: 2, auto: 1 });
  }
  const grand = arr => { for (let i = arr.length - 1; i >= 0; i--) if (arr[i].t === 's' && arr[i].d <= 2) return arr.splice(i, 1)[0]; return null; };
  const gl = grand(left), gr = grand(right);
  const row = x => {
    if (x.t === 'h') return `<tr class="${x.d === 1 ? 'h1' : 'h2'}"><td colspan="3" class="${x.d === 1 ? '' : 'i1'}">${esc(x.nama)}</td></tr>`;
    if (x.t === 'y') return `<tr><td class="${x.d >= 3 ? 'i2' : 'i1'}">${esc(x.nama)}</td><td class="n">${fmtAk(x.v)}</td><td class="n"></td></tr>`;
    if (x.d <= 2) return `<tr class="gi"><td class="i1">${esc(x.nama)}</td><td class="n"></td><td class="n n2">${fmtAk(x.v)}</td></tr><tr class="sp"><td colspan="3"></td></tr>`;
    return `<tr class="st"><td class="i1">${esc(x.nama)}</td><td class="n r1"></td><td class="n">${fmtAk(x.v)}</td></tr><tr class="sp"><td colspan="3"></td></tr>`;
  };
  const side = arr => `<table>${arr.map(row).join('')}</table>`;
  const tot = x => x ? `<table><tr class="gt"><td>${esc(x.nama)}</td><td class="n"></td><td class="n n2">${fmtAk(x.v)}</td></tr></table>` : '';
  const cat = resmiFoot();
  const nrow = arr => arr.reduce((t, x) => t + (x.t === 's' ? 2 : 1), 0);
  const html = `${NR_CSS}<div class="nr${Math.max(nrow(left), nrow(right)) > 24 ? ' cp' : ''}">
  ${resmiKop()}
  <div class="jdl"><b>LAPORAN POSISI KEUANGAN (NERACA)</b><span>Per ${esc(tglID(to))}</span><i>(Dinyatakan dalam Rupiah)</i></div>
  <table class="sd"><tr><td class="sx">${side(left)}</td><td class="sx">${side(right)}</td></tr><tr class="ft"><td class="sx">${tot(gl)}</td><td class="sx">${tot(gr)}</td></tr></table>
  ${Math.abs(selisih) > 1 ? `<div class="warn">Catatan: neraca belum seimbang, selisih Rp ${fmt(Math.abs(selisih))}. Periksa jurnal sebelum laporan ditandatangani.</div>` : ''}
  ${resmiTtd(cat)}
</div>`;
  return { html, file: 'Neraca ' + (p.nama || '') + ' per ' + to, foot: cat };
}

/* bagian bersama laporan resmi */
function resmiKop() {
  const p = P();
  return `<div class="kop"><div><div class="pt">${esc(p.nama || '')}</div><div class="al">${esc([p.alamat, p.kota].filter(Boolean).join(', '))}${p.telp ? ' &middot; Telp. ' + esc(p.telp) : ''}</div></div><div class="np">${p.npwp ? 'NPWP: ' + esc(p.npwp) : ''}</div></div>`;
}
function resmiFoot() {
  const now = new Date(), jam = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return ['Dicetak ' + tglID(today()) + ' ' + jam + (S.user ? ' oleh ' + S.user.login : ''), 'Laporan ini dihasilkan oleh sistem dan sah setelah ditandatangani'];
}
function resmiTtd(cat) {
  const p = P(), sg = (lbl, n, j) => `<td><div>${lbl},</div><div class="sg"></div><div class="nm">${esc(p[n] || '') || '&nbsp;'}</div><div class="jb">${esc(p[j] || '') || '&nbsp;'}</div></td>`;
  return `<div class="ttd"><div class="tp">${esc(p.kota ? titleCase(p.kota) + ', ' : '')}${esc(tglID(today()))}</div><table><tr>${sg('Dibuat oleh', 'ttd1_nama', 'ttd1_jab')}${sg('Diperiksa oleh', 'ttd2_nama', 'ttd2_jab')}${sg('Disetujui oleh', 'ttd3_nama', 'ttd3_jab')}</tr></table></div>
  <div class="cat"><span>${esc(cat[0])}</span><span>${esc(cat[1])}</span></div>`;
}

/* ===== Laba Rugi resmi: periode, rincian HPP, laba kotor/bersih bergaris, pembanding tahun lalu, saldo laba ===== */
function labaRugiResmi(items, from, to, X = {}) {
  const g1 = x => x.kode.split('.')[0], cmpr = !!X.B, H = X.H || [], nc = cmpr ? 2 : 1;
  const hasH = h => h && [h.awal, h.beli, h.prod, h.adj, h.lain, h.akhir].some(v => Math.abs(v) >= 0.5);
  const hppOn = hasH(H[0]) || hasH(H[1]);
  let arr = items.filter(x => { // buang kelompok tanpa akun tampil (baris rumus tetap)
    if (x.t === 'y' || (x.t === 's' && x.rm)) return true;
    if (g1(x) === '5' && hppOn) return true;
    return items.some(y => y.t === 'y' && g1(y) === g1(x));
  });
  let gi = -1; arr.forEach((x, i) => { if (x.t === 's' && x.rm) gi = i; });
  const grand = gi >= 0 ? arr.splice(gi, 1)[0] : null;
  const nm = (x, v) => v < -0.5 && /^LABA\b/i.test(x.nama) ? x.nama.replace(/^LABA/i, 'RUGI') : x.nama;
  const vs = (a, b) => cmpr ? [a, b] : [a];
  /* baris: k = h judul | y akun | s1 subtotal di kolom rincian | st jumlah kelompok | gi laba (rumus) | gt total akhir */
  const R = [];
  const cogs = H[0] ? H[0].cogs : new Set();
  let hppDone = false;
  const hppBlock = () => {
    const h0 = H[0] || {}, h1 = H[1] || {}, line = (nama, k, f, ind) => { const a = f(h0), b = f(h1); if (k === 'y' && Math.abs(a) < 0.5 && (!cmpr || Math.abs(b) < 0.5)) return; R.push({ k, nama, v: vs(a, b), ind }); };
    line('Persediaan awal', 'y', h => h.awal || 0);
    line('Pembelian bersih (DPP setelah diskon)', 'y', h => h.beli || 0);
    line('Biaya produksi dibebankan ke barang jadi', 'y', h => h.prod || 0);
    line('Penyesuaian / selisih stok opname', 'y', h => h.adj || 0);
    line('Mutasi persediaan lain-lain', 'y', h => h.lain || 0);
    line('Barang tersedia untuk dijual', 's1', h => h.tersedia || 0);
    R.push({ k: 'y', nama: 'Dikurangi: persediaan akhir', v: vs(-(h0.akhir || 0), -(h1.akhir || 0)) });
    line('Harga pokok barang terjual', 's1', h => h.barang || 0);
    line('Koreksi HPP (memorial)', 'y', h => h.koreksi || 0);
  };
  arr.forEach(x => {
    const v = vs(x.v, x.v2);
    if (x.t === 'h') return R.push({ k: 'h', nama: x.nama });
    if (x.t === 'y') {
      if (g1(x) === '5' && hppOn) { if (!hppDone) { hppBlock(); hppDone = true; } if (cogs.has(x.kode)) return; }
      return R.push({ k: 'y', nama: x.nama, v });
    }
    if (g1(x) === '5' && hppOn && !hppDone) { hppBlock(); hppDone = true; }
    R.push({ k: x.rm ? 'gi' : 'st', nama: x.rm ? nm(x, x.v) : x.nama, v });
  });
  const F = v => fmtAk(v);
  let rows;
  if (!cmpr) rows = R.map((x, i) => {
    if (x.k === 'h') return `<tr class="${i ? 'h1' : 'h1 f'}"><td colspan="3">${esc(x.nama)}</td></tr>`;
    if (x.k === 'y') return `<tr><td class="i2">${esc(x.nama)}</td><td class="n">${F(x.v[0])}</td><td class="n"></td></tr>`;
    if (x.k === 's1') return `<tr class="s1"><td class="i2">${esc(x.nama)}</td><td class="n bt">${F(x.v[0])}</td><td class="n"></td></tr>`;
    if (x.k === 'gi') return `<tr class="gi"><td>${esc(x.nama)}</td><td class="n"></td><td class="n n2">${F(x.v[0])}</td></tr><tr class="sp"><td colspan="3"></td></tr>`;
    return `<tr class="st"><td class="i1">${esc(x.nama)}</td><td class="n r1"></td><td class="n">${F(x.v[0])}</td></tr><tr class="sp"><td colspan="3"></td></tr>`;
  }).join('');
  else rows = `<tr class="ch"><td></td><td class="n">${esc(X.lbl[0])}</td><td class="n">${esc(X.lbl[1])}</td></tr>` + R.map((x, i) => {
    if (x.k === 'h') return `<tr class="h1"><td colspan="3">${esc(x.nama)}</td></tr>`;
    const cl = x.k === 'y' ? '' : x.k === 's1' ? 'bt' : x.k === 'gi' ? 'n2' : 'bt';
    const tr = x.k === 'y' ? '' : x.k === 's1' ? 's1' : x.k === 'gi' ? 'gi' : 'st';
    return `<tr class="${tr}"><td class="${x.k === 'y' || x.k === 's1' ? 'i2' : x.k === 'st' ? 'i1' : ''}">${esc(x.nama)}</td>${x.v.map(v => `<td class="n ${cl}">${F(v)}</td>`).join('')}</tr>${x.k === 'st' || x.k === 'gi' ? '<tr class="sp"><td colspan="3"></td></tr>' : ''}`;
  }).join('');
  const gv = grand ? vs(grand.v, grand.v2) : null;
  const grandRow = grand ? (cmpr ? `<tr class="gt"><td>${esc(nm(grand, grand.v))}</td>${gv.map(v => `<td class="n n2">${F(v)}</td>`).join('')}</tr>` : `<tr class="gt"><td>${esc(nm(grand, grand.v))}</td><td class="n"></td><td class="n n2">${F(grand.v)}</td></tr>`) : '';
  const SL = X.SL || [];
  const slv = f => SL.filter(Boolean).map(f);
  const slRow = (nama, f, cls) => cmpr ? `<tr class="${cls || ''}"><td class="${cls ? '' : 'i2'}">${esc(nama)}</td>${slv(f).map(v => `<td class="n${cls ? ' n2' : ''}">${F(v)}</td>`).join('')}</tr>` : `<tr class="${cls || ''}"><td class="${cls ? '' : 'i2'}">${esc(nama)}</td><td class="n">${cls ? '' : F(f(SL[0]))}</td><td class="n${cls ? ' n2' : ''}">${cls ? F(f(SL[0])) : ''}</td></tr>`;
  const saldo = SL[0] ? `<table class="sd sl"><tr><td class="sx"><table>${cmpr ? '<colgroup><col><col class="w"><col class="w"></colgroup>' : ''}<tr class="h1 f"><td colspan="3">SALDO LABA (RUGI)</td></tr>
    ${slRow('Saldo laba (rugi) ditahan awal periode', s => s.awal)}${slRow('Laba (rugi) bersih periode berjalan', s => s.laba)}${slRow('Saldo laba (rugi) akhir — sesuai Neraca', s => s.awal + s.laba, 'gt')}</table></td></tr></table>` : '';
  const cat = resmiFoot();
  const per = from.slice(0, 4) === to.slice(0, 4) && from.slice(5) === '01-01' && to.slice(5) === '12-31' ? 'Untuk Tahun yang Berakhir pada ' + tglID(to) : 'Untuk Periode ' + tglID(from) + ' s.d. ' + tglID(to);
  const html = `${NR_CSS}<div class="nr lr${cmpr ? ' cmp' : ''}${R.length > 40 ? ' cp' : ''}">
  ${resmiKop()}
  <div class="jdl"><b>LAPORAN LABA RUGI</b><span>${esc(per)}</span><i>(Dinyatakan dalam Rupiah)</i></div>
  <table class="sd"><tr><td class="sx"><table>${cmpr ? '<colgroup><col><col class="w"><col class="w"></colgroup>' : ''}${rows}${grandRow}</table></td></tr></table>
  ${saldo}
  ${resmiTtd(cat)}
</div>`;
  return { html, file: 'Laba Rugi ' + (P().nama || '') + ' ' + from + ' sd ' + to, foot: cat };
}

/* ===== Perhitungan HPP: ringkasan periodik + per barang + harga pokok produksi ===== */
function hppReport(f) {
  const to = f.to || today(), from = f.from || to.slice(0, 4) + '-01-01', Rl = ledger(), H = hppCalc(from, to);
  const cmp = (a, b) => String(a).localeCompare(String(b), 'id', { numeric: true });
  // per akun persediaan
  const acc = [...H.inv].sort(cmp).map(k => { let a = 0, z = 0; for (const j of Rl.jr) { if (j.gl !== k || j.tgl > to) continue; z += j.d - j.k; if (j.tgl < from) a += j.d - j.k; } return { k, nama: coaNama(k), a, z }; }).filter(x => Math.abs(x.a) >= 0.5 || Math.abs(x.z) >= 0.5);
  // per barang
  const m = new Map(), I = k => m.get(k) || m.set(k, { qa: 0, va: 0, qi: 0, vi: 0, qs: 0, vs: 0, qo: 0, vo: 0, jual: 0 }).get(k);
  for (const v of Rl.cv) {
    if (v.tgl > to) continue; const a = I(v.item);
    if (v.tgl < from) { a.qa += v.q; a.va += v.v; continue; }
    if (v.q >= 0) { a.qi += v.q; a.vi += v.v; } else if (v.kind === 'si') { a.qs -= v.q; a.vs -= v.v; } else { a.qo -= v.q; a.vo -= v.v; }
  }
  for (const d of Rl.docs) if (d.kind === 'si' && inRange(d.data.tgl, { from, to })) (d.data.lines || []).forEach((l, i) => { I(l.item).jual += lineDpp(d, i); });
  const items = [...m].map(([k, a]) => { const it = (D.byKode('item', k) || { data: {} }).data; return { k, nama: it.nama || k, sat: D.nama('sat', it.sat) || it.sat || '', ...a, qz: a.qa + a.qi - a.qs - a.qo, vz: a.va + a.vi - a.vs - a.vo }; })
    .filter(x => x.qa || x.qi || x.qs || x.qo).sort((a, b) => cmp(a.k, b.k));
  // harga pokok produksi
  const prod = Rl.docs.filter(d => d.kind === 'pc' && inRange(d.data.tgl, { from, to })).map(d => { const bahan = sum(d.data.lines || [], l => (Rl.cost.get(l.pu) || [])[l.li]); return { no: d.data.nofaktur, tgl: d.data.tgl, item: d.data.item, qty: num(d.data.qty), bahan, biaya: num(d.data.biaya) }; });
  const warn = Rl.warn.filter(w => { const t = (w.match(/pada (\d{4}-\d{2}-\d{2})/) || [])[1]; return !t || inRange(t, { from, to }); });
  // laporan interaktif / excel: per barang
  const head = [['Kode'], ['Nama Barang'], ['Satuan'], ['Qty Awal', 1], ['Nilai Awal', 1], ['Qty Masuk', 1], ['Nilai Masuk', 1], ['Biaya/Unit Masuk', 1], ['Qty Terjual', 1], ['HPP/Unit', 1], ['Total HPP', 1], ['Penjualan (DPP)', 1], ['Laba Kotor', 1], ['Margin %', 1], ['Qty Akhir', 1], ['Nilai Akhir', 1]];
  const rows = items.map(x => ({ c: [x.k, x.nama, x.sat, x.qa, x.va, x.qi, x.vi, x.qi ? x.vi / x.qi : 0, x.qs, x.qs ? x.vs / x.qs : 0, x.vs, x.jual, x.jual - x.vs, x.jual ? (x.jual - x.vs) / x.jual * 100 : 0, x.qz, x.vz] }));
  rows.push(totalRow(rows, [4, 6, 10, 11, 12, 15], head.length));
  const r = { title: 'Perhitungan HPP', sub: rangeTxt({ from, to }), head, rows, landscape: 1 };
  // kertas resmi
  const F = fmtAk, q = v => Math.abs(v) < 0.0001 ? '-' : fmt(v);
  const ln = (nama, v, cls, ind = 'i2') => `<tr class="${cls || ''}"><td class="${ind}">${esc(nama)}</td><td class="n${cls === 's1' ? ' bt' : ''}">${cls === 'gi' ? '' : F(v)}</td><td class="n${cls === 'gi' ? ' n2' : ''}">${cls === 'gi' ? F(v) : ''}</td></tr>`;
  const opt = (nama, v) => Math.abs(v) >= 0.5 ? ln(nama, v) : '';
  const ring = `<table>
    <tr class="h1 f"><td colspan="3">A. PERHITUNGAN HARGA POKOK PENJUALAN</td></tr>
    <tr class="h2"><td colspan="3" class="i1">Persediaan awal</td></tr>${acc.map(x => ln(x.nama, x.a)).join('') || ln('Persediaan awal', 0)}
    ${ln('Jumlah persediaan awal', H.awal, 's1')}
    ${ln('Pembelian bersih (DPP setelah diskon, tanpa PPN)', H.beli)}${opt('Biaya produksi (upah linting, pita cukai, overhead)', H.prod)}${opt('Penyesuaian / selisih stok opname', H.adj)}${opt('Mutasi persediaan lain-lain', H.lain)}
    ${ln('Barang tersedia untuk dijual', H.tersedia, 's1')}
    <tr class="h2"><td colspan="3" class="i1">Dikurangi: persediaan akhir</td></tr>${acc.map(x => ln(x.nama, -x.z)).join('')}
    ${ln('HARGA POKOK PENJUALAN', H.barang, 'gi', '')}</table>`;
  const pb = `<table class="gr"><tr><th>Kode</th><th>Nama Barang</th><th>Sat</th><th>Qty Awal</th><th>Masuk</th><th>Biaya/Unit Masuk</th><th>Terjual</th><th>HPP/Unit</th><th>Total HPP</th><th>Penjualan (DPP)</th><th>Laba Kotor</th><th>Margin</th><th>Qty Akhir</th><th>Nilai Akhir</th></tr>
    ${items.map(x => `<tr><td>${esc(x.k)}</td><td>${esc(x.nama)}</td><td>${esc(x.sat)}</td><td class="n">${q(x.qa)}</td><td class="n">${q(x.qi)}</td><td class="n">${x.qi ? F(x.vi / x.qi) : '-'}</td><td class="n">${q(x.qs)}</td><td class="n">${x.qs ? F(x.vs / x.qs) : '-'}</td><td class="n">${F(x.vs)}</td><td class="n">${F(x.jual)}</td><td class="n">${F(x.jual - x.vs)}</td><td class="n">${x.jual ? fmt((x.jual - x.vs) / x.jual * 100, 1) + '%' : '-'}</td><td class="n">${q(x.qz)}</td><td class="n">${F(x.vz)}</td></tr>`).join('')}
    <tr class="tt"><td colspan="8">JUMLAH</td><td class="n">${F(sum(items, x => x.vs))}</td><td class="n">${F(sum(items, x => x.jual))}</td><td class="n">${F(sum(items, x => x.jual - x.vs))}</td><td class="n">${sum(items, x => x.jual) ? fmt(sum(items, x => x.jual - x.vs) / sum(items, x => x.jual) * 100, 1) + '%' : '-'}</td><td></td><td class="n">${F(sum(items, x => x.vz))}</td></tr></table>`;
  const pp = prod.length ? `<div class="sb">C. HARGA POKOK PRODUKSI (per hasil produksi)</div><table class="gr"><tr><th>No Bukti</th><th>Tanggal</th><th>Hasil Produksi</th><th>Qty</th><th>Bahan Baku</th><th>Biaya Produksi</th><th>Total</th><th>HPP / Unit</th></tr>
    ${prod.map(x => `<tr><td>${esc(x.no)}</td><td>${esc(x.tgl)}</td><td>${esc(D.nama('item', x.item) || x.item)}</td><td class="n">${q(x.qty)}</td><td class="n">${F(x.bahan)}</td><td class="n">${F(x.biaya)}</td><td class="n">${F(x.bahan + x.biaya)}</td><td class="n">${x.qty ? F((x.bahan + x.biaya) / x.qty) : '-'}</td></tr>`).join('')}
    <tr class="tt"><td colspan="3">JUMLAH</td><td class="n">${q(sum(prod, x => x.qty))}</td><td class="n">${F(sum(prod, x => x.bahan))}</td><td class="n">${F(sum(prod, x => x.biaya))}</td><td class="n">${F(sum(prod, x => x.bahan + x.biaya))}</td><td></td></tr></table>` : '';
  const cek = Math.abs(H.barang - sum(items, x => x.vs)) < 1 ? '' : `<div class="warn">Selisih HPP ringkasan vs per barang: Rp ${fmt(H.barang - sum(items, x => x.vs))}</div>`;
  const cat = resmiFoot();
  r.html = `${NR_CSS}<style>.nr .sb{font-weight:bold;margin:14px 0 4px}.nr table.gr{border-collapse:collapse;width:100%;font-size:8.6pt}.nr table.gr th{border:1px solid #000;background:#eee;padding:3px 4px;font-weight:bold;text-align:center}.nr table.gr td{border:1px solid #777;padding:2px 4px;vertical-align:top}.nr table.gr tr.tt td{font-weight:bold;border-top:1.5px solid #000}.nr table.gr td.n{width:auto}.nr .w50{width:60%}.nr .ket{font-size:8.5pt;margin-top:6px;color:#333}</style>
  <div class="nr lr">${resmiKop()}
  <div class="jdl"><b>PERHITUNGAN HARGA POKOK PENJUALAN</b><span>Untuk Periode ${esc(tglID(from))} s.d. ${esc(tglID(to))}</span><i>(Dinyatakan dalam Rupiah)</i></div>
  <table class="sd w50"><tr><td class="sx">${ring}</td></tr></table>
  <div class="sb">B. RINCIAN HPP PER BARANG (metode rata-rata bergerak)</div>${pb}${pp}${cek}
  <div class="ket">Penjualan dan pembelian dicatat sebesar DPP (tanpa PPN). Margin = laba kotor ÷ penjualan DPP.${warn.length ? '<br>Catatan stok: ' + warn.map(esc).join('; ') : ''}</div>
  ${resmiTtd(cat)}</div>`;
  r.file = 'Perhitungan HPP ' + (P().nama || '') + ' ' + from + ' sd ' + to; r.foot = cat;
  return r;
}
