/* demo/adaptor.js — Adaptor CC.env untuk mode demo di peramban. Logika bisnis (logika.js) sama persis dengan server;
 * hanya penyimpanan (memori + localStorage), sesi, WhatsApp, Drive, dan PDF yang disimulasikan. */
'use strict';
var DemoServer = (function () {
  var KUNCI = 'bt_demo_db_v4', tabel = {}, versi = {}, grupMemo = {}, idxMemo = {}, props = { WA_PROVIDER: 'Fonnte', WA_SENDER: '6281234567890' }, aset = {}, cadangan = [], nq = 0, rev = {};
  function buatTabel(t) { tabel[t] = []; versi[t] = 1; }
  function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify({ tabel: tabel, props: props, aset: aset, cadangan: cadangan.slice(0, 3), rev: rev })); } catch (e) { } }
  function naik(t) { versi[t] = (versi[t] || 0) + 1; delete grupMemo[t]; delete idxMemo[t]; }
  function idx(t) { if (!idxMemo[t]) { var m = {}; tabel[t].forEach(function (r, i) { m[CC.kunci(t, r)] = i; }); idxMemo[t] = m; } return idxMemo[t]; }
  var db = {
    all: function (t) { return tabel[t]; },
    get: function (t, k) { var i = idx(t)[k]; return i === undefined ? null : tabel[t][i]; },
    grup: function (t, kol) {
      var g = grupMemo[t] = grupMemo[t] || {};
      if (!g[kol]) { var m = {}; tabel[t].forEach(function (r) { (m[r[kol]] = m[r[kol]] || []).push(r); }); g[kol] = m; }
      return g[kol];
    },
    insert: function (t, rows) { rows.forEach(function (r) { var o = {}; CC.SKEMA[t].kolom.forEach(function (c) { o[c] = r[c] === undefined ? '' : r[c]; }); tabel[t].push(o); }); naik(t); },
    update: function (t, k, patch) { var r = db.get(t, k); if (!r) throw new Error('Baris ' + k + ' tidak ada di ' + t + '.'); Object.keys(patch).forEach(function (c) { if (CC.SKEMA[t].kolom.indexOf(c) >= 0) r[c] = patch[c]; }); naik(t); },
    remove: function (t, k) { var i = idx(t)[k]; if (i === undefined) return; tabel[t].splice(i, 1); naik(t); },
    append: function (t, rows) { rows.forEach(function (r) { tabel[t].push(r); }); if (tabel[t].length > 3000) tabel[t] = tabel[t].slice(-2000); naik(t); },
    tail: function (t, n) { return tabel[t].slice(-n).map(function (r) { return Object.assign({}, r); }); }
  };
  function hashTeks(s) {   // hash deterministik sederhana (demo saja; server memakai HMAC-SHA256 + kunci rahasia)
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, out = '';
    for (var r = 0; r < 4; r++) {
      for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) + r; h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      out += (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
    }
    return out;
  }
  function acak(n) { var huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += huruf[a[i] % huruf.length]; return s; }
  function b64(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, ''); }
  function unb64(s) { return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  CC.env = {
    demo: true, db: db, now: function () { return new Date(); }, acak: acak, hmac: function (s) { return hashTeks('demo|' + s); },
    lock: function (fn) {
      var cadang = JSON.stringify(tabel);
      try { var r = fn(); simpan(); return r; } catch (e) { tabel = JSON.parse(cadang); Object.keys(tabel).forEach(naik); throw e; }
    },
    catatGalat: function (a, e) { console.error('[demo] ' + a, e); },
    sesi: {
      buat: function (info) { var now = Date.now(), p = Object.assign({}, info, { i: now, x: now + (info.r === 'OT' ? 30 * 864e5 : 12 * 36e5) }); return 'demo.' + b64(p) + '.' + hashTeks(b64(p)).slice(0, 12); },
      verifikasi: function (t) {
        try { var p = String(t || '').split('.'); if (p.length !== 3 || hashTeks(p[1]).slice(0, 12) !== p[2]) return null; var o = unb64(p[1]); if (o.x < Date.now() || o.i < (rev[o.e] || 0) || o.i < (rev.__semua || 0)) return null;
          return { email: o.e, peran: o.r, nama: o.n, kelas: o.k || [], siswa: o.s || [], darurat: !!o.d }; } catch (e) { return null; }
      },
      cabut: function (e) { rev[String(e).toLowerCase()] = Date.now(); },
      superadminUtama: function () { return 'jhonatan.sitorus@smkbintangtimur.sch.id'; },
      googleClientId: function () { return ''; },
      cekDarurat: function () { throw CC.galat('AUTH_DENIED', 'Akses darurat tidak tersedia di mode demo.'); },
      info: function () { return { googleClientId: props.GOOGLE_CLIENT_ID || '', utama: 'jhonatan.sitorus@smkbintangtimur.sch.id', darurat: { user: 'darurat', ada: true, terkunci: false }, sesiJam: 12 }; },
      rotasi: function () { rev.__semua = Date.now(); },
      gantiDarurat: function () { }
    },
    google: { verifikasi: function () { throw CC.galat('AUTH_DENIED', 'Login Google tidak tersedia di mode demo.'); } },
    wa: {
      kirim: function (items) { return items.map(function (x) { return /0000$/.test(x.target) ? { ok: false, pesan: 'Nomor tidak terdaftar di WhatsApp (simulasi)' } : { ok: true, pesan: 'Terkirim (simulasi demo)' }; }); },
      validasi: function (nomor) { return { terdaftar: nomor.filter(function (n) { return !/0000$/.test(n); }), tidak: nomor.filter(function (n) { return /0000$/.test(n); }) }; },
      uji: function () { props.WA_TERAKHIR_UJI = CC.u.waktu() + ' WIB'; props.WA_STATUS = 'Terhubung'; return { ok: true, pesan: 'Pesan uji terkirim (simulasi demo)' }; }
    },
    email: { kirim: function () { } },
    antrePdf: function () { }, antreNotif: function (n) { nq += n; }, antreKosong: function () { },
    rahasia: {
      info: function () { var t = props.FONNTE_TOKEN || ''; return { provider: props.WA_PROVIDER || 'Fonnte', sender: props.WA_SENDER || '', apiKey: t ? t.slice(0, 4) + '••••••' + t.slice(-3) : '', ada: !!t || true, terakhirUji: props.WA_TERAKHIR_UJI || '', status: props.WA_STATUS || 'Terhubung (simulasi)' }; },
      simpan: function (o) { Object.keys(o).forEach(function (k) { if (o[k] === '__HAPUS__') delete props[k]; else if (o[k]) props[k] = String(o[k]); }); }
    },
    aset: { simpan: function (j, url, lama) { if (lama) delete aset[lama]; var id = 'aset-' + j + '-' + Date.now(); aset[id] = url; return id; }, ambil: function (id) { return aset[id] || ''; } },
    backup: {
      buat: function (label) { var b = { id: 'bak-' + Date.now(), nama: 'Backup BT Monthly Report ' + CC.u.waktu() + ' (' + label + ')', waktu: CC.u.waktu(), isi: JSON.stringify(tabel) }; cadangan.unshift(b); cadangan = cadangan.slice(0, 5); return { id: b.id, nama: b.nama, waktu: b.waktu }; },
      daftar: function () { return cadangan.map(function (b) { return { id: b.id, nama: b.nama, waktu: b.waktu }; }); },
      pulihkan: function (id) { var b = cadangan.filter(function (x) { return x.id === id; })[0]; if (!b) throw CC.galat('NOT_FOUND', 'Cadangan tidak ditemukan.'); var p = CC.env.backup.buat('Sebelum restore'); tabel = JSON.parse(b.isi); Object.keys(tabel).forEach(naik); simpan(); return { nama: b.nama, pengaman: p.nama }; },
      jadwal: function () { }
    },
    migrasi: {
      jalankan: function (sumber, t, dry) { if (!/[A-Za-z0-9_-]{20,}/.test(sumber)) throw CC.galat('VALIDATION', 'Isi ID atau tautan spreadsheet lama.', { sumber: 'ID/tautan tidak valid' }); var r = {}; Object.keys(CC.SKEMA).filter(function (x) { return x !== CC.T.LOGA; }).forEach(function (x) { r[x] = { tambah: 0, ubah: 0, lewati: tabel[x].length }; }); return { dryRun: dry, sumber: 'Spreadsheet lama (simulasi demo)', ringkas: r }; },
      skema: function () { return { ringkas: 'Struktur sudah lengkap', detail: [] }; },
      rapikan: function () { return { ringkas: 'Tidak ada baris kosong', detail: [] }; }
    },
    doc: {
      pindai: function () { return { nama: 'Template Raport (demo)', ditemukan: ['NAMA', 'KELAS', 'PERIODE', 'RATA', 'M_NAMA', 'M_NILAI', 'QR', 'NILAI_SIKAP'], dikenal: ['NAMA', 'KELAS', 'PERIODE', 'RATA', 'M_NAMA', 'M_NILAI', 'QR'], asing: ['NILAI_SIKAP'], kurang: [] }; },
      buatContoh: function () { return { id: 'DemoTemplateDocs1234567890', url: '' }; }
    },
    bersihkanCache: function () { }
  };
  /* Muat data tersimpan atau buat data contoh */
  var lama = null; try { lama = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { }
  if (lama && lama.tabel && lama.tabel.Siswa && lama.tabel.Siswa.length) { tabel = lama.tabel; props = lama.props || props; aset = lama.aset || {}; cadangan = lama.cadangan || []; rev = lama.rev || {}; Object.keys(CC.SKEMA).forEach(function (t) { if (!tabel[t]) buatTabel(t); naik(t); }); }
  else {
    Object.keys(CC.SKEMA).forEach(buatTabel);
    Object.keys(CC.SETELAN_BAWAAN).forEach(function (k) { tabel[CC.T.SET].push({ Kunci: k, Nilai: CC.SETELAN_BAWAAN[k][0], Keterangan: CC.SETELAN_BAWAAN[k][1] }); });
    CC.env.lock(function () { CC.seed(); });
    props.FONNTE_TOKEN = 'DEMO1234TOKENxyz';
    simpan();
  }
  function jalankan(req) { return CC.handle(req); }
  return {
    post: function (req) {
      var t0 = Date.now(), res;
      if (req.action === 'batch') {
        res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) {
          var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } };
          return jalankan({ action: c.action, token: req.token, payload: c.payload || {} });
        }) };
      } else {
        var sesudah = req.payload && req.payload._sesudah; if (sesudah) delete req.payload._sesudah;
        res = jalankan(req);
        if (res.ok && sesudah) {
          var tok = res.tokenBaru || (res.data && res.data.token) || req.token;
          res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return jalankan({ action: c[0], token: tok, payload: c[1] || {} }); });
        }
      }
      res.ms = Date.now() - t0; res.v = CC.VERSI;
      if (nq) { res.nq = nq; nq = 0; }
      return res;
    },
    reset: function () { localStorage.removeItem(KUNCI); location.reload(); }
  };
})();
