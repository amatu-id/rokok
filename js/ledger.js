/* Rokok Penjualan — mesin hitung: stok, HPP rata-rata, jurnal otomatis, piutang/hutang, kasbon, titipan, aset. */
'use strict';

/* jenis transaksi */
const TRX = {
  gr: { t: 'Penerimaan Barang', pre: 'PB', jr: 'Pembelian' }, pi: { t: 'Invoice Pembelian', pre: 'PI', jr: 'Pembelian' },
  si: { t: 'Invoice Penjualan', pre: 'INV', jr: 'Penjualan' },
  ks: { t: 'Konsinyasi Sales', pre: 'KS', jr: 'Persediaan' }, kt: { t: 'Konsinyasi Toko', pre: 'KT', jr: 'Persediaan' }, kr: { t: 'Pengembalian', pre: 'RT', jr: 'Persediaan' },
  bkm: { t: 'Penerimaan Kas/Bank', pre: 'BKM', jr: 'Kas dan Bank' }, bkk: { t: 'Pengeluaran Kas/Bank', pre: 'BKK', jr: 'Kas dan Bank' },
  kw: { t: 'Kwitansi', pre: 'KW', jr: '' },
  pu: { t: 'Pemakaian Barang', pre: 'PK', jr: 'Produksi' }, pc: { t: 'Selesai Produksi', pre: 'SP', jr: 'Produksi' },
  bd: { t: 'By Dibyr Dimuka', pre: 'BD', jr: 'Fixed Asset' }, fa: { t: 'Pembelian Asset', pre: 'FA', jr: 'Fixed Asset' }, dep: { t: 'Depresiasi', pre: 'DEP', jr: 'Fixed Asset' }, dis: { t: 'Disposal', pre: 'DIS', jr: 'Fixed Asset' },
  mj: { t: 'Memorial', pre: 'MJ', jr: 'Memorial' }, adj: { t: 'Penyesuaian Stok', pre: 'ADJ', jr: 'Persediaan' },
};
const TRX_KINDS = Object.keys(TRX);
const BKM_TIPE = [['AR', 'PELUNASAN PIUTANG'], ['IN', 'PENERIMAAN LAIN-LAIN'], ['KB', 'PENGEMBALIAN KASBON'], ['TT', 'TITIPAN PELANGGAN']];
const BKK_TIPE = [['AP', 'PELUNASAN HUTANG'], ['OUT', 'PENGELUARAN / BIAYA'], ['KB', 'KASBON KARYAWAN'], ['TT', 'PENGEMBALIAN TITIPAN']];

const ppnRate = () => num(P().ppn ?? 11) / 100;
const isVal = d => d && d.data.validasi === 'SUDAH';
const itemGrp = kode => { const it = D.byKode('item', kode); return it ? D.byKode('grup', it.data.grup) : null; };
const invGL = kode => { const g = itemGrp(kode); return (g && g.data.inv_gl) || gl('gl_inv'); };
const cogsGL = kode => { const g = itemGrp(kode); return (g && g.data.cogs_gl) || gl('gl_hpp'); };
const bankGL = kode => { const b = D.byKode('bank', kode); return (b && b.data.gl) || gl('gl_kas'); };

/* total faktur (penjualan/pembelian) */
function lineNet(l) { return num(l.qty) * num(l.hrg) * (1 - num(l.disc) / 100); }
function invTotals(d) {
  const x = d.data, lines = x.lines || [];
  const bruto = sum(lines, l => num(l.qty) * num(l.hrg)), net = sum(lines, lineNet), disc = bruto - net, rate = ppnRate();
  let dpp = net, ppn = 0;
  if (x.ppn === 'Y') { dpp = net / (1 + rate); ppn = net - dpp; } else if (x.ppn === 'E') { ppn = net * rate; }
  dpp = r2(dpp); ppn = r2(ppn);
  const total = r2(dpp + ppn), tunai = Math.min(num(x.tunai), total);
  return { qty: sum(lines, l => l.qty), bruto: r2(bruto), disc: r2(disc), dpp, ppn, total, tunai: r2(tunai), sisa: r2(total - tunai), kembali: r2(Math.max(0, num(x.tunai) - total)) };
}
/* nilai DPP per baris (porsi dari DPP faktur) */
function lineDpp(d, i) { const t = invTotals(d), net = sum(d.data.lines || [], lineNet); return net ? t.dpp * lineNet(d.data.lines[i]) / net : 0; }

let L = null, Lver = -1;
function ledger() {
  if (L && Lver === S.ver) return L;
  Lver = S.ver;
  const docs = [];
  for (const d of S.docs.values()) if (!d.del && TRX[d.kind] && isVal(d)) docs.push(d);
  const ord = { pi: 1, adj: 2, gr: 3, pu: 4, pc: 5, ks: 6, kt: 6, kr: 6, si: 7, fa: 8, bd: 8, bkm: 9, bkk: 9, mj: 9, dep: 10, dis: 11 };
  docs.sort((a, b) => (a.data.tgl || '').localeCompare(b.data.tgl || '') || (ord[a.kind] || 9) - (ord[b.kind] || 9) || (a.data.nofaktur || '').localeCompare(b.data.nofaktur || ''));
  const R = { docs, cost: new Map(), mv: [], cv: [], jr: [], errs: [], warn: [], avg: new Map(), ar: new Map(), ap: new Map(), kasbon: new Map(), titip: new Map(), fa: new Map(), pcUsed: new Set(), grUsed: new Map() };
  const cl = new Map(); // costing per item {q, v}
  const C = k => cl.get(k) || cl.set(k, { q: 0, v: 0, last: 0 }).get(k);
  /* harga pokok cadangan bila stok belum ada saat barang keluar (mis. dijual tgl 9, dibeli tgl 10):
     pakai harga beli bersih (DPP/qty) pembelian pertama item itu, lalu harga pokok standar master */
  const firstCost = new Map();
  for (const d of docs) {
    if (d.kind === 'pi') (d.data.lines || []).forEach((l, i) => { if (!firstCost.has(l.item) && num(l.qty) > 0) firstCost.set(l.item, lineDpp(d, i) / num(l.qty)); });
    if (d.kind === 'adj') (d.data.lines || []).forEach(l => { if (!firstCost.has(l.item) && num(l.qty) > 0 && num(l.hrg) > 0) firstCost.set(l.item, num(l.hrg)); });
  }
  const avgOf = k => { const c = C(k); return c.q > 0.0001 ? c.v / c.q : c.last || firstCost.get(k) || num((D.byKode('item', k) || { data: {} }).data.hrg_pokok); };
  let curD = null;
  const cin = (k, q, v) => { R.cv.push({ tgl: curD.data.tgl, no: curD.data.nofaktur, kind: curD.kind, item: k, q: num(q), v: num(v) }); const c = C(k); c.q += num(q); c.v += num(v); if (c.q > 0.0001) c.last = c.v / c.q; else if (Math.abs(c.q) < 0.0001) { c.q = 0; c.v = 0; } };
  const cout = (k, q) => {
    const c = C(k); const a = avgOf(k); const v = r2(a * num(q));
    if (c.q < num(q) - 0.0001) R.warn.push(curD.data.nofaktur + ': stok ' + k + ' ' + fmt(Math.max(0, c.q)) + ' < ' + fmt(q) + ' pada ' + curD.data.tgl + ', HPP memakai ' + fmt(a) + '/unit');
    c.q -= num(q); c.v -= v; R.cv.push({ tgl: curD.data.tgl, no: curD.data.nofaktur, kind: curD.kind, item: k, q: -num(q), v: -v }); if (Math.abs(c.q) < 0.0001) { c.v = 0; c.q = 0; } c.last = a; return v;
  };
  const mv = (d, lok, item, qty, ket) => { if (lok && item && num(qty)) R.mv.push({ tgl: d.data.tgl, no: d.data.nofaktur, kind: d.kind, id: d.id, lok, item, qty: num(qty), ket }); };
  const J = (d, glk, dk, amt, ket, ref) => { amt = r2(amt); if (!amt) return; if (amt < 0) { dk = dk === 'D' ? 'K' : 'D'; amt = -amt; } R.jr.push({ tgl: d.data.tgl, no: d.data.nofaktur, kind: d.kind, id: d.id, gl: glk, d: dk === 'D' ? amt : 0, k: dk === 'K' ? amt : 0, ket: ket || d.data.ket || '', ref: ref || '' }); };

  for (const d of docs) {
    const x = d.data, lines = x.lines || [], costs = []; curD = d;
    switch (d.kind) {
      case 'gr': lines.forEach(l => mv(d, x.lok, l.item, l.qty, 'terima ' + D.nama('sup', x.sup))); break;
      case 'pi': {
        const t = invTotals(d);
        lines.forEach((l, i) => { const v = lineDpp(d, i); cin(l.item, l.qty, v); J(d, invGL(l.item), 'D', v, 'pembelian ' + l.item); if (l.gr) R.grUsed.set(l.gr + '|' + l.item, (R.grUsed.get(l.gr + '|' + l.item) || 0) + num(l.qty)); });
        J(d, gl('gl_ppnin'), 'D', t.ppn, 'PPN masukan'); J(d, gl('gl_kas'), 'K', t.tunai, 'tunai'); J(d, gl('gl_hutang'), 'K', t.sisa, 'hutang ' + D.nama('sup', x.sup));
        if (t.sisa > 0) R.ap.set(x.nofaktur, { id: d.id, no: x.nofaktur, tgl: x.tgl, top: num(x.top), subj: x.sup, nama: D.nama('sup', x.sup), ket: x.ket, ext: x.no_extrn, qty: t.qty, dpp: t.dpp, ppn: t.ppn, total: t.sisa, bayar: 0, gl: gl('gl_hutang') });
        break;
      }
      case 'si': {
        const t = invTotals(d);
        lines.forEach((l, i) => { const c = cout(l.item, l.qty); costs[i] = c; mv(d, x.lok, l.item, -num(l.qty), 'jual ' + D.nama('cust', x.cust)); J(d, cogsGL(l.item), 'D', c, 'HPP ' + l.item); J(d, invGL(l.item), 'K', c, 'HPP ' + l.item); });
        J(d, gl('gl_kas'), 'D', t.tunai, 'tunai'); J(d, gl('gl_piutang'), 'D', t.sisa, 'piutang ' + D.nama('cust', x.cust)); J(d, gl('gl_jual'), 'K', t.dpp, 'penjualan'); J(d, gl('gl_ppnout'), 'K', t.ppn, 'PPN keluaran');
        if (t.sisa > 0) R.ar.set(x.nofaktur, { id: d.id, no: x.nofaktur, tgl: x.tgl, top: num(x.top), subj: x.cust, nama: D.nama('cust', x.cust), ket: x.ket, qty: t.qty, dpp: t.dpp, ppn: t.ppn, total: t.sisa, bayar: 0, sales: x.sales });
        break;
      }
      case 'ks': case 'kt': case 'kr': lines.forEach(l => { mv(d, x.lok, l.item, -num(l.qty), 'ke ' + x.lok2); mv(d, x.lok2, l.item, num(l.qty), 'dari ' + x.lok); }); break;
      case 'pu': lines.forEach((l, i) => { const c = cout(l.item, l.qty); costs[i] = c; mv(d, x.lok, l.item, -num(l.qty), 'pemakaian'); J(d, gl('gl_wip'), 'D', c, 'pemakaian ' + l.item); J(d, invGL(l.item), 'K', c, 'pemakaian ' + l.item); }); break;
      case 'pc': {
        let wip = 0;
        lines.forEach(l => { const k = l.pu + '|' + l.li; R.pcUsed.add(k); wip += num((R.cost.get(l.pu) || [])[l.li]); });
        const val = r2(wip + num(x.biaya));
        cin(x.item, x.qty, val); mv(d, x.lok, x.item, x.qty, 'hasil produksi');
        J(d, invGL(x.item), 'D', val, 'hasil produksi ' + x.item); J(d, gl('gl_wip'), 'K', wip, 'bahan terpakai'); J(d, gl('gl_bprod'), 'K', x.biaya, 'biaya produksi');
        costs.val = val; break;
      }
      case 'adj': lines.forEach((l, i) => {
        const q = num(l.qty); let v;
        if (q >= 0) { v = r2(q * num(l.hrg)); cin(l.item, q, v); J(d, invGL(l.item), 'D', v, 'penyesuaian ' + l.item); J(d, x.gl || gl('gl_adj'), 'K', v, 'penyesuaian ' + l.item); }
        else { v = cout(l.item, -q); J(d, x.gl || gl('gl_adj'), 'D', v, 'penyesuaian ' + l.item); J(d, invGL(l.item), 'K', v, 'penyesuaian ' + l.item); }
        costs[i] = v; mv(d, x.lok, l.item, q, 'penyesuaian');
      }); break;
      case 'bkm': case 'bkk': {
        const isIn = d.kind === 'bkm', tot = sum(lines, l => l.jml);
        J(d, bankGL(x.bank), isIn ? 'D' : 'K', tot, x.ket);
        lines.forEach(l => {
          const g = l.tipe === 'AR' ? gl('gl_piutang') : l.tipe === 'AP' ? (l.gl || gl('gl_hutang')) : l.tipe === 'KB' ? gl('gl_kasbon') : l.tipe === 'TT' ? gl('gl_titipan') : l.gl;
          J(d, g, isIn ? 'K' : 'D', l.jml, l.ket || x.ket, l.ref);
          if (l.tipe === 'KB') { const k = R.kasbon.get(l.ref) || R.kasbon.set(l.ref, { kode: l.ref, n: 0 }).get(l.ref); k.n += isIn ? -num(l.jml) : num(l.jml); }
          if (l.tipe === 'TT') { const k = R.titip.get(l.ref) || R.titip.set(l.ref, { kode: l.ref, n: 0 }).get(l.ref); k.n += isIn ? num(l.jml) : -num(l.jml); }
        });
        break;
      }
      case 'fa': case 'bd': {
        J(d, x.glasset, 'D', x.harga, x.nama); J(d, bankGL(x.bank), 'K', x.cash, x.nama); J(d, gl('gl_hutlain'), 'K', x.top, 'hutang ' + x.nama);
        R.fa.set(d.id, { id: d.id, kind: d.kind, kode: x.kode, nama: x.nama, tgl: x.tgl, grp: x.grp, harga: num(x.harga), nakhir: num(x.nakhir), bulan: num(x.bulan), perbln: num(x.dep_month), akum: 0, deps: [], dis: null, glasset: x.glasset, glakdep: x.glakdep, gldep: x.gldep });
        if (num(x.top) > 0) R.ap.set(x.nofaktur, { id: d.id, no: x.nofaktur, tgl: x.tgl, top: 0, subj: x.sup, nama: D.nama('sup', x.sup) || x.nama, ket: x.nama, qty: 0, dpp: num(x.top), ppn: 0, total: num(x.top), bayar: 0, gl: gl('gl_hutlain') });
        break;
      }
      case 'dep': lines.forEach(l => { const a = R.fa.get(l.asset); J(d, a ? a.gldep : '', 'D', l.nilai, 'depresiasi ' + (a ? a.nama : '')); J(d, a ? a.glakdep : '', 'K', l.nilai, 'depresiasi ' + (a ? a.nama : '')); if (a) { a.akum += num(l.nilai); a.deps.push({ tgl: x.tgl, no: x.nofaktur, nilai: num(l.nilai) }); } }); break;
      case 'dis': {
        let nb = 0, jual = 0;
        lines.forEach(l => { const a = R.fa.get(l.asset); if (!a) return; J(d, a.glakdep, 'D', a.akum, 'disposal ' + a.nama); J(d, a.glasset, 'K', a.harga, 'disposal ' + a.nama); nb += a.harga - a.akum; jual += num(l.jual); a.dis = { tgl: x.tgl, no: x.nofaktur, jual: num(l.jual), nb: a.harga - a.akum }; });
        J(d, bankGL(x.bank), 'D', x.cash, 'disposal'); J(d, gl('gl_piutlain'), 'D', x.top, 'disposal tempo');
        const diff = r2(num(x.cash) + num(x.top) - nb);
        if (diff > 0) J(d, x.gl_gain, 'K', diff, 'laba disposal'); else if (diff < 0) J(d, x.gl_loss, 'D', -diff, 'rugi disposal');
        break;
      }
      case 'mj': lines.forEach(l => { J(d, l.gl, 'D', l.debet, l.ket, l.ref); J(d, l.gl, 'K', l.kredit, l.ket, l.ref); }); break;
    }
    R.cost.set(d.id, costs);
  }
  // pembayaran piutang/hutang
  for (const d of docs) if (d.kind === 'bkm' || d.kind === 'bkk') for (const l of d.data.lines || []) {
    const m = l.tipe === 'AR' ? R.ar : l.tipe === 'AP' ? R.ap : null;
    if (m && m.has(l.ref)) { const a = m.get(l.ref); a.bayar += num(l.jml); (a.pay = a.pay || []).push({ tgl: d.data.tgl, no: d.data.nofaktur, jml: num(l.jml) }); }
  }
  for (const [k, c] of cl) R.avg.set(k, c.q > 0.0001 ? c.v / c.q : c.last);
  // cek keseimbangan jurnal per dokumen
  const bal = new Map();
  for (const j of R.jr) { const b = bal.get(j.no) || 0; bal.set(j.no, b + j.d - j.k); if (!j.gl) R.errs.push(j.no + ': akun kosong'); }
  for (const [no, b] of bal) if (Math.abs(b) > 0.5) R.errs.push(no + ': jurnal tidak seimbang ' + fmt(b));
  return (L = R);
}

/* stok per item per lokasi sampai tanggal */
function stockAt(tgl, filt) {
  const m = new Map();
  for (const v of ledger().mv) { if (tgl && v.tgl > tgl) continue; if (filt && !filt(v)) continue; const k = v.item + '|' + v.lok; m.set(k, (m.get(k) || 0) + v.qty); }
  return m;
}
function stockOf(item, lok, exceptId) {
  let q = 0;
  for (const v of ledger().mv) if (v.item === item && (!lok || v.lok === lok) && v.id !== exceptId) q += v.qty;
  return q;
}
/* saldo akun: map gl → {d,k} dalam rentang */
function glSum(from, to, filt) {
  const m = new Map();
  for (const j of ledger().jr) {
    if (from && j.tgl < from) continue; if (to && j.tgl > to) continue; if (filt && !filt(j)) continue;
    const a = m.get(j.gl) || m.set(j.gl, { d: 0, k: 0 }).get(j.gl); a.d += j.d; a.k += j.k;
  }
  return m;
}
/* jurnal satu dokumen (draft dihitung sementara seolah tervalidasi) */
function docJournal(d) {
  if (isVal(d)) return ledger().jr.filter(j => j.id === d.id);
  const save = S.docs.get(d.id), ver = S.ver;
  const tmp = { ...d, data: { ...d.data, validasi: 'SUDAH', nofaktur: d.data.nofaktur || '(draft)' } };
  S.docs.set(d.id, tmp); S.ver = -999; L = null;
  const r = ledger().jr.filter(j => j.id === d.id);
  if (save) S.docs.set(d.id, save); else S.docs.delete(d.id);
  S.ver = ver; L = null; Lver = -1;
  return r;
}
const coaNama = k => D.nama('coa', k);
