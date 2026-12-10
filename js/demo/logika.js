/* logika.js — DIBANGKITKAN OTOMATIS oleh tools/build.js dari backend/*.gs. Jangan diedit langsung. */
/* ===== Config.gs ===== */
/* Config.gs — Skema tabel, peran, menu, dan pengaturan bawaan.
 * Berkas ini dipakai bersama oleh server (Apps Script) dan mode demo di peramban.
 * Jangan menaruh rahasia apa pun di sini: semua rahasia ada di Script Properties. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};
CC.env = CC.env || {};
CC.VERSI = '1.0.0';
CC.APP = 'BT Monthly Report';

/* ---------- Peran (RBAC) ---------- */
CC.PERAN = { SA: 'Superadmin', AD: 'Admin', WK: 'Wali Kelas', OT: 'Orang Tua' };
CC.KODE_PERAN = { 'Superadmin': 'SA', 'Admin': 'AD', 'Wali Kelas': 'WK', 'Orang Tua': 'OT' };
CC.STAF = ['SA', 'AD', 'WK'];

/* ---------- Nama tab Google Sheets ---------- */
CC.T = {
  SISWA: 'Siswa', KELAS: 'Kelas', MAPEL: 'Kelas_Mapel', NILAI: 'Nilai_Bulanan', ABSEN: 'Absensi_Sikap',
  TERBIT: 'Penerbitan', USER: 'Pengguna', LOGN: 'Log_Notifikasi', LOGA: 'Log_Aktivitas', SET: 'Pengaturan'
};

/* Skema: kunci = kolom pembentuk kunci unik; teks = kolom yang diformat teks (@) agar
 * angka nol di depan & format "2026-11" tidak diubah Sheets menjadi angka/tanggal. */
CC.SKEMA = {
  Siswa: {
    kunci: ['ID_Siswa'],
    kolom: ['ID_Siswa', 'NIS', 'NISN', 'Nama', 'JK', 'Kelas', 'Nama_Orang_Tua', 'No_WA_Ortu', 'Email_Ortu',
      'Token_Akses', 'Status_Aktif', 'Status_WA', 'OptOut', 'Diperbarui'],
    teks: ['ID_Siswa', 'NIS', 'NISN', 'Kelas', 'No_WA_Ortu', 'Token_Akses']
  },
  Kelas: {
    kunci: ['ID_Kelas'],
    kolom: ['ID_Kelas', 'Nama_Kelas', 'Tingkat', 'Jurusan', 'Wali_Kelas', 'Aktif'],
    teks: ['ID_Kelas', 'Tingkat']
  },
  Kelas_Mapel: {
    kunci: ['ID_Kelas', 'ID_Mapel'],
    kolom: ['ID_Kelas', 'ID_Mapel', 'Nama_Mapel', 'Nama_Lengkap', 'KKM', 'Bobot', 'Urutan'],
    teks: ['ID_Kelas', 'ID_Mapel']
  },
  Nilai_Bulanan: {
    kunci: ['ID_Siswa', 'Bulan', 'ID_Mapel'],
    kolom: ['ID_Siswa', 'Tahun_Ajaran', 'Bulan', 'ID_Mapel', 'Nilai', 'Catatan_Mapel', 'Diinput_Oleh', 'Timestamp'],
    teks: ['ID_Siswa', 'Tahun_Ajaran', 'Bulan', 'ID_Mapel']
  },
  Absensi_Sikap: {
    kunci: ['ID_Siswa', 'Bulan'],
    kolom: ['ID_Siswa', 'Tahun_Ajaran', 'Bulan', 'Sakit', 'Izin', 'Alpa', 'Hari_Efektif', 'Catatan_Wali_Kelas',
      'Status_Terbit', 'Kode_Verifikasi', 'Snapshot', 'File_PDF', 'Hash_PDF', 'Diinput_Oleh', 'Timestamp'],
    teks: ['ID_Siswa', 'Tahun_Ajaran', 'Bulan', 'Kode_Verifikasi']
  },
  Penerbitan: {
    kunci: ['ID_Kelas', 'Bulan'],
    kolom: ['ID_Kelas', 'Tahun_Ajaran', 'Bulan', 'Status', 'Jumlah_Siswa', 'Diterbitkan_Oleh', 'Waktu_Terbit',
      'Izin_Kosong', 'Dibuka_Oleh', 'Alasan_Buka', 'Waktu_Buka'],
    teks: ['ID_Kelas', 'Tahun_Ajaran', 'Bulan']
  },
  Pengguna: {
    kunci: ['Email'],
    kolom: ['Email', 'Nama', 'Peran', 'Kelas_Diampu', 'ID_Siswa_Terkait', 'NIP', 'Status', 'Login_Terakhir', 'Dibuat'],
    teks: ['NIP', 'ID_Siswa_Terkait']
  },
  Log_Notifikasi: {
    kunci: ['ID'],
    kolom: ['ID', 'ID_Siswa', 'Nama_Siswa', 'ID_Kelas', 'Bulan', 'Kanal', 'Tujuan', 'Pesan', 'Status_Kirim',
      'Percobaan', 'Respon', 'Waktu_Antre', 'Waktu_Kirim', 'Oleh'],
    teks: ['ID', 'ID_Siswa', 'ID_Kelas', 'Bulan', 'Tujuan']
  },
  Log_Aktivitas: {
    kunci: null, append: true,
    kolom: ['Waktu', 'Email', 'Peran', 'Aksi', 'Detail', 'Alasan'],
    teks: []
  },
  Pengaturan: {
    kunci: ['Kunci'],
    kolom: ['Kunci', 'Nilai', 'Keterangan'],
    teks: ['Kunci', 'Nilai']
  }
};

/* ---------- Menu per peran (sidebar, bottom-nav HP) ---------- */
CC.MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'house', peran: ['SA', 'AD', 'WK'], hp: 1 },
  { id: 'siswa', label: 'Data Siswa', ikon: 'users', peran: ['SA', 'AD', 'WK'] },
  { id: 'input', label: 'Input Perkembangan', pendek: 'Input', ikon: 'file-pen-line', peran: ['SA', 'WK'], hp: 1 },
  { id: 'kehadiran', label: 'Kehadiran', ikon: 'calendar-days', peran: ['SA', 'WK'] },
  { id: 'catatan', label: 'Catatan Siswa', ikon: 'file-text', peran: ['SA', 'WK'] },
  { id: 'raport', label: 'Raport Bulanan', pendek: 'Raport', ikon: 'clipboard-list', peran: ['SA', 'AD', 'WK'], hp: 1 },
  { id: 'wa', label: 'WhatsApp', ikon: 'message-square-text', peran: ['SA', 'AD', 'WK'], hp: 1 },
  { id: 'sistem', label: 'Pengaturan Sistem', ikon: 'settings', peran: ['SA'], bawah: 1 },
  { id: 'ortu', label: 'Raport Anak', ikon: 'graduation-cap', peran: ['OT'] }
];

/* ---------- Pengaturan bawaan (sheet "Pengaturan", kelas C: bukan rahasia) ---------- */
CC.SETELAN_BAWAAN = {
  NAMA_SEKOLAH: ['SMK Bintang Timur Pematangsiantar', 'Nama sekolah pada header & kop raport'],
  SUBJUDUL: ['Sistem Raport Bulanan & Perkembangan Belajar Siswa', 'Subjudul di header aplikasi'],
  YAYASAN: ['Yayasan Pendidikan Bintang Timur', 'Baris kecil di atas nama sekolah pada kop'],
  ALAMAT: ['Jl. Merdeka No. 142, Kota Pematangsiantar, Sumatera Utara 21112', 'Alamat pada kop raport'],
  TELEPON: ['(0622) 21456', 'Telepon pada kop raport'],
  KOTA: ['Pematangsiantar', 'Kota pada tanggal tanda tangan'],
  KEPALA_SEKOLAH: ['Drs. H. Parlindungan, M.Pd', 'Nama kepala sekolah'],
  NIP_KEPSEK: ['19680512 199403 1 004', 'NIP kepala sekolah'],
  APP_URL: ['', 'Alamat frontend (GitHub Pages), dipakai untuk tautan WA & QR verifikasi'],
  TAHUN_AJARAN: ['2026/2027', 'Tahun ajaran aktif'],
  BULAN_AKTIF: ['2026-11', 'Bulan raport aktif (format YYYY-MM)'],
  HARI_EFEKTIF: ['{}', 'Hari efektif per bulan, JSON {"2026-11":22}'],
  HARI_EFEKTIF_DEFAULT: ['22', 'Hari efektif bila bulan belum diatur'],
  TANGGAL_TERBIT: ['akhir', 'Tanggal di raport: "akhir" = akhir bulan, atau angka 1–31'],
  KKM_DEFAULT: ['75', 'KKM bawaan mapel baru'],
  PREDIKAT: ['A:86,B+:81,B:76,C+:71,C:66,D:0', 'Batas bawah predikat nilai'],
  KATEGORI: ['Sangat Baik:86,Baik:76,Cukup:66,Perlu Bimbingan:0', 'Kategori rata-rata raport'],
  WA_AKTIF: ['YA', 'Saklar utama notifikasi WhatsApp (YA/TIDAK)'],
  WA_TEMPLATE: ['Yth. Bapak/Ibu {ortu}, raport bulanan {nama} ({kelas}) periode {periode} sudah terbit. Rata-rata: *{rata}*. {peringkat} {catatan_singkat}\nLihat detail: {tautan}\n— {sekolah}', 'Template pesan WA raport'],
  WA_BATCH: ['20', 'Jumlah pesan per putaran antrean'],
  WA_JEDA: ['3-8', 'Jeda acak antarpesan (detik) di sisi Fonnte'],
  EMAIL_CADANGAN: ['YA', 'Kirim email bila nomor WA tidak tersedia (YA/TIDAK)'],
  PERINGKAT_ORTU: ['YA', 'Tampilkan peringkat kelas di raport PDF, portal & pesan orang tua (YA/TIDAK). Wali kelas selalu melihatnya'],
  SARAN_CATATAN: ['Pertahankan semangat belajar|Tingkatkan kehadiran|Perlu pendampingan di rumah|Aktif dalam diskusi kelas|Perlu meningkatkan ketelitian|Tingkatkan kedisiplinan', 'Saran cepat catatan wali kelas, dipisah |'],
  RAPOR_ENGINE: ['html', 'Mesin PDF raport: html (bawaan) atau docs (template Google Docs)'],
  DOC_TEMPLATE_ID: ['', 'ID Google Docs template raport (opsional)'],
  SLIP_KERTAS: ['58', 'Lebar kertas slip thermal (58/80)'],
  SLIP_TEMPLATE: ['', 'Template slip thermal (kosong = bawaan)'],
  BACKUP_JADWAL: ['mingguan', 'Cadangan otomatis: harian/mingguan/mati'],
  BACKUP_TERAKHIR: ['', 'Waktu cadangan terakhir'],
  LOGO_FILE_ID: ['', 'ID berkas logo di Drive'],
  TTD_KEPSEK_FILE_ID: ['', 'ID berkas tanda tangan kepala sekolah di Drive']
};

/* Pengaturan yang boleh dikirim ke peramban (allowlist, kelas C). */
CC.SETELAN_PUBLIK = ['NAMA_SEKOLAH', 'SUBJUDUL', 'YAYASAN', 'ALAMAT', 'TELEPON', 'KOTA', 'KEPALA_SEKOLAH', 'NIP_KEPSEK',
  'APP_URL', 'TAHUN_AJARAN', 'BULAN_AKTIF', 'HARI_EFEKTIF', 'HARI_EFEKTIF_DEFAULT', 'TANGGAL_TERBIT', 'KKM_DEFAULT',
  'PREDIKAT', 'KATEGORI', 'WA_AKTIF', 'WA_TEMPLATE', 'SARAN_CATATAN', 'RAPOR_ENGINE', 'SLIP_KERTAS', 'SLIP_TEMPLATE',
  'BACKUP_JADWAL'];

CC.SLIP_BAWAAN = [
  '[C][B]{{SEKOLAH}}',
  '[C]{{ALAMAT}}',
  '[=]',
  '[C][B]RINGKASAN RAPORT BULANAN',
  '[C]Periode {{PERIODE}}',
  '[-]',
  '[LR]Nama||{{NAMA}}',
  '[LR]NIS||{{NIS}}',
  '[LR]Kelas||{{KELAS}}',
  '[-]',
  '{{#MAPEL}}',
  '[LR]{{NAMA}}||{{NILAI}} {{PREDIKAT}}',
  '{{/MAPEL}}',
  '[-]',
  '[LR][B]Rata-rata||{{RATA}}',
  '[LR]Kategori||{{KATEGORI}}',
  '{{?PERINGKAT}}',
  '[LR]Peringkat||{{PERINGKAT}}',
  '{{/PERINGKAT}}',
  '[LR]Kehadiran||{{HADIR}}%',
  '[LR]Sakit/Izin/Alpa||{{S}}/{{I}}/{{A}}',
  '{{?TERBIT}}',
  '[-]',
  '[C]Pindai untuk verifikasi keaslian',
  '[QR]',
  '[C]{{KODE}}',
  '{{/TERBIT}}',
  '[FEED]',
  '[CUT]'
].join('\n');

/* ===== Logika_Umum.gs ===== */
/* Logika_Umum.gs — Utilitas bersama, pintu aksi + RBAC, pengaturan, dan perhitungan nilai.
 * Murni: hanya memakai CC.env (db, now, lock, sesi, …) sehingga sama persis di server, mode demo, dan uji Node. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};
CC.env = CC.env || {};

CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; };

/* ============================================================ UTILITAS */
CC.u = {
  pad: function (n) { return (n < 10 ? '0' : '') + n; },
  wib: function (d) { d = d || CC.env.now(); return new Date(d.getTime() + 7 * 3600e3); },   // baca dengan getUTC*
  tanggal: function (d) { var w = CC.u.wib(d); return w.getUTCFullYear() + '-' + CC.u.pad(w.getUTCMonth() + 1) + '-' + CC.u.pad(w.getUTCDate()); },
  waktu: function (d) { var w = CC.u.wib(d); return CC.u.tanggal(d) + ' ' + CC.u.pad(w.getUTCHours()) + ':' + CC.u.pad(w.getUTCMinutes()); },
  jam: function (d) { var w = CC.u.wib(d); return CC.u.pad(w.getUTCHours()) + ':' + CC.u.pad(w.getUTCMinutes()); },
  bulanIni: function () { return CC.u.tanggal().slice(0, 7); },
  validBulan: function (b) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(b || '')); },
  namaBulan: function (b) { return CC.BULAN[+String(b).slice(5, 7) - 1] || ''; },
  labelBulan: function (b) { return CC.u.validBulan(b) ? CC.u.namaBulan(b) + ' ' + String(b).slice(0, 4) : String(b || ''); },
  taDari: function (b) { var y = +String(b).slice(0, 4), m = +String(b).slice(5, 7); return m >= 7 ? y + '/' + (y + 1) : (y - 1) + '/' + y; },
  bulanTA: function (ta) {
    var y = +String(ta).slice(0, 4), out = [];
    for (var i = 0; i < 12; i++) { var m = 7 + i, yy = y + (m > 12 ? 1 : 0); m = m > 12 ? m - 12 : m; out.push(yy + '-' + CC.u.pad(m)); }
    return out;
  },
  geserBulan: function (b, n) { var y = +b.slice(0, 4), m = +b.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + CC.u.pad(m + 1); },
  hariBulan: function (b) { var y = +b.slice(0, 4), m = +b.slice(5, 7); return new Date(Date.UTC(y, m, 0)).getUTCDate(); },
  tglIndo: function (s) {   // 'YYYY-MM-DD…' → '30 November 2026'
    s = String(s || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return s;
    return (+s.slice(8, 10)) + ' ' + CC.BULAN[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);
  },
  angka: function (v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).trim().replace(',', '.'); if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    return +s;
  },
  bulat1: function (x) { return Math.round(x * 10) / 10; },
  fmt1: function (x) { return x === null || x === undefined || x === '' ? '-' : CC.u.bulat1(+x).toFixed(1).replace('.', ','); },
  rata: function (arr) { if (!arr.length) return null; var s = 0; arr.forEach(function (x) { s += x; }); return CC.u.bulat1(s / arr.length); },
  hp62: function (x) {
    var d = String(x || '').replace(/[^0-9+]/g, '').replace(/^\+/, '');
    if (!d) return '';
    if (d.indexOf('0') === 0) d = '62' + d.slice(1);
    else if (d.indexOf('8') === 0) d = '62' + d;
    return d;
  },
  hpValid: function (x) { return /^628[0-9]{7,12}$/.test(String(x || '')); },
  samarHp: function (x) {
    x = String(x || ''); if (!x) return '';
    if (x.length < 9) return x.replace(/\d(?=\d{2})/g, '•');
    return '+' + x.slice(0, 2) + ' ' + x.slice(2, 5) + '-****-' + x.slice(-4);
  },
  emailValid: function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x || '').trim()); },
  inisial: function (nama) {
    var p = String(nama || '?').replace(/,.*$/, '').trim().split(/\s+/);
    return ((p[0] || '?').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
  },
  potong: function (s, n) { s = String(s === undefined || s === null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; },
  bersih: function (s, n) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n || 500); },
  json: function (s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } }
};

CC.kunci = function (t, r) {
  var k = CC.SKEMA[t].kunci; if (!k) return '';
  return k.map(function (c) { return String(r[c] === undefined || r[c] === null ? '' : r[c]); }).join('|');
};

/* ============================================================ PINTU AKSI */
/* Registry aksi: CC.A['nama'] = { peran:[…], tulis, publik, kunciSendiri, fn(ctx, payload) } */
CC.handle = function (req) {
  var a = CC.A[req.action], ctx = { user: null, sesi: {} }, p = req.payload || {};
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  try {
    if (!a.publik) {
      var u = CC.env.sesi.verifikasi(req.token, ctx.sesi);
      if (!u) throw CC.galat('AUTH_REQUIRED', 'Sesi Anda berakhir. Silakan masuk kembali.');
      if (a.peran && a.peran.indexOf(u.peran) < 0) throw CC.galat('FORBIDDEN', 'Anda tidak memiliki akses untuk tindakan ini.');
      ctx.user = u;
    }
    var data = (a.tulis && !a.kunciSendiri) ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
    var res = { ok: true, data: data === undefined ? null : data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    if (!e.code && CC.env.catatGalat) CC.env.catatGalat(req.action, e);
    return { ok: false, error: { code: e.code || 'SERVER', message: e.code ? e.message : 'Terjadi kesalahan server: ' + (e.message || e), fields: e.fields || null } };
  }
};

CC.me = function (u) {
  return {
    email: u.email || u.e, nama: u.nama || u.n || '', peran: u.peran || u.r, peranLabel: CC.PERAN[u.peran || u.r],
    kelas: u.kelas || u.k || [], siswa: u.siswa || u.s || [], darurat: !!(u.darurat || u.d), inisial: CC.u.inisial(u.nama || u.n)
  };
};

/* ============================================================ PENGATURAN */
CC.setelan = function () {
  var m = {};
  Object.keys(CC.SETELAN_BAWAAN).forEach(function (k) { m[k] = CC.SETELAN_BAWAAN[k][0]; });
  CC.env.db.all(CC.T.SET).forEach(function (r) { if (r.Kunci) m[r.Kunci] = r.Nilai === null || r.Nilai === undefined ? '' : String(r.Nilai); });
  return m;
};
CC.setel = function (k) { return CC.setelan()[k]; };
CC.setelSimpan = function (obj) {
  var db = CC.env.db;
  Object.keys(obj).forEach(function (k) {
    var v = String(obj[k] === null || obj[k] === undefined ? '' : obj[k]);
    if (db.get(CC.T.SET, k)) db.update(CC.T.SET, k, { Nilai: v });
    else db.insert(CC.T.SET, [{ Kunci: k, Nilai: v, Keterangan: (CC.SETELAN_BAWAAN[k] || [])[1] || '' }]);
  });
};
CC.ambang = function (s) {   // 'A:86,B+:81' → [{label:'A',min:86},…] urut menurun
  return String(s || '').split(',').map(function (x) { var i = x.lastIndexOf(':'); return { label: x.slice(0, i).trim(), min: +x.slice(i + 1) }; })
    .filter(function (x) { return x.label && isFinite(x.min); }).sort(function (a, b) { return b.min - a.min; });
};
CC.labelAmbang = function (n, daftar) {
  if (n === null || n === undefined) return '-';
  for (var i = 0; i < daftar.length; i++) if (n >= daftar[i].min) return daftar[i].label;
  return daftar.length ? daftar[daftar.length - 1].label : '-';
};
CC.hariEfektif = function (bulan, s) {
  s = s || CC.setelan();
  var peta = CC.u.json(s.HARI_EFEKTIF, {}), v = +peta[bulan];
  return v > 0 ? v : (+s.HARI_EFEKTIF_DEFAULT || 22);
};
CC.tanggalTerbit = function (bulan, s) {
  s = s || CC.setelan();
  var t = String(s.TANGGAL_TERBIT || 'akhir'), akhir = CC.u.hariBulan(bulan);
  var hari = /^\d+$/.test(t) ? Math.min(+t, akhir) : akhir;
  return hari + ' ' + CC.u.namaBulan(bulan) + ' ' + bulan.slice(0, 4);
};

/* ============================================================ DATA INDUK */
CC.kelasInfo = function (id) {
  var k = CC.env.db.get(CC.T.KELAS, id);
  if (!k) throw CC.galat('NOT_FOUND', 'Kelas ' + id + ' tidak ditemukan.');
  var w = k.Wali_Kelas ? CC.env.db.get(CC.T.USER, String(k.Wali_Kelas).toLowerCase()) : null;
  return { id: k.ID_Kelas, nama: k.Nama_Kelas || k.ID_Kelas, tingkat: k.Tingkat, jurusan: k.Jurusan, wali: k.Wali_Kelas || '',
    waliNama: w ? w.Nama : '', waliNip: w ? String(w.NIP || '') : '' };
};
CC.daftarKelas = function () {
  return CC.env.db.all(CC.T.KELAS).filter(function (k) { return k.Aktif !== 'TIDAK'; })
    .sort(function (a, b) { return String(a.Nama_Kelas).localeCompare(String(b.Nama_Kelas), 'id', { numeric: true }); });
};
CC.mapelKelas = function (id) {
  return (CC.env.db.grup(CC.T.MAPEL, 'ID_Kelas')[id] || []).slice()
    .sort(function (a, b) { return (+a.Urutan || 99) - (+b.Urutan || 99) || String(a.ID_Mapel).localeCompare(String(b.ID_Mapel)); })
    .map(function (m) {
      return { id: String(m.ID_Mapel), nama: m.Nama_Mapel || m.ID_Mapel, lengkap: m.Nama_Lengkap || m.Nama_Mapel || m.ID_Mapel,
        kkm: CC.u.angka(m.KKM) === null ? 75 : +m.KKM, bobot: CC.u.angka(m.Bobot) > 0 ? +m.Bobot : 1, urutan: +m.Urutan || 0 };
    });
};
CC.siswaKelas = function (id, semua) {
  return (CC.env.db.grup(CC.T.SISWA, 'Kelas')[id] || []).filter(function (s) { return semua || s.Status_Aktif === 'Aktif'; })
    .sort(function (a, b) { return String(a.NIS).localeCompare(String(b.NIS), 'id', { numeric: true }) || String(a.Nama).localeCompare(String(b.Nama)); });
};
CC.kelasWali = function (email) {
  email = String(email || '').toLowerCase();
  return CC.daftarKelas().filter(function (k) { return String(k.Wali_Kelas || '').toLowerCase() === email; }).map(function (k) { return k.ID_Kelas; });
};
/* Nilai seorang siswa dikelompokkan per bulan: { '2026-11': { BD: 90, … } } */
CC.nilaiPerBulan = function (idSiswa) {
  var out = {};
  (CC.env.db.grup(CC.T.NILAI, 'ID_Siswa')[idSiswa] || []).forEach(function (n) {
    var v = CC.u.angka(n.Nilai); if (v === null) return;
    (out[n.Bulan] = out[n.Bulan] || {})[n.ID_Mapel] = v;
  });
  return out;
};
CC.rataNilai = function (nilai, mapel) {   // rata-rata berbobot dari mapel yang sudah terisi
  var s = 0, b = 0;
  mapel.forEach(function (m) { var v = nilai[m.id]; if (v !== undefined && v !== null) { s += v * m.bobot; b += m.bobot; } });
  return b ? CC.u.bulat1(s / b) : null;
};

/* ============================================================ RBAC */
/* Peringkat kelas: rata-rata berbobot; nilai sama = peringkat sama (1, 2, 2, 4); hanya siswa aktif bernilai lengkap. */
CC.hitungPeringkat = function (daftar) {
  var ok = daftar.filter(function (d) { return d.lengkap && d.rata !== null && d.rata !== undefined; }), out = {};
  ok.forEach(function (d) { out[d.id] = { ke: 1 + ok.filter(function (e) { return e.rata > d.rata; }).length, dari: ok.length }; });
  return out;
};
/* Peringkat satu kelas-bulan. Raport TERBIT memakai peringkat beku di Snapshot (pk/pd) agar tidak berubah. */
CC.peringkatKelas = function (kelas, bulan) {
  var db = CC.env.db, mapel = CC.mapelKelas(kelas), daftar = [], beku = {}, adaBeku = false;
  CC.siswaKelas(kelas).forEach(function (x) {
    var ab = db.get(CC.T.ABSEN, x.ID_Siswa + '|' + bulan), sn = ab && ab.Status_Terbit === 'Terbit' ? CC.u.json(ab.Snapshot, null) : null;
    if (sn && sn.pk !== undefined) { beku[x.ID_Siswa] = sn.pk ? { ke: sn.pk, dari: sn.pd } : null; adaBeku = true; return; }
    var nb = sn && sn.n ? sn.n : (CC.nilaiPerBulan(x.ID_Siswa)[bulan] || {});
    daftar.push({ id: x.ID_Siswa, rata: sn ? sn.r : CC.rataNilai(nb, mapel),
      lengkap: mapel.length > 0 && mapel.every(function (m) { return nb[m.id] !== undefined && nb[m.id] !== ''; }) });
  });
  var hasil = adaBeku ? {} : CC.hitungPeringkat(daftar);
  Object.keys(beku).forEach(function (k) { hasil[k] = beku[k]; });
  return hasil;
};
CC.teksPeringkat = function (p) { return p && p.ke ? p.ke + ' dari ' + p.dari + ' siswa' : ''; };

/* Template WA: per kelas (Pengaturan WA_TEMPLATE__<ID_Kelas>) bila ada, selain itu template sekolah. */
CC.templateWA = function (kelas, s) {
  s = s || CC.setelan(); var t = s['WA_TEMPLATE__' + kelas];
  return { teks: t || s.WA_TEMPLATE, kelas: !!t };
};
CC.kelasAkses = function (ctx) {
  var u = ctx.user;
  if (u.peran === 'SA' || u.peran === 'AD') return CC.daftarKelas().map(function (k) { return k.ID_Kelas; });
  if (u.peran === 'WK') return CC.kelasWali(u.email);                       // langsung dari kolom Wali_Kelas: kelas baru/lepas berlaku seketika
  return [];
};
CC.cekKelas = function (ctx, id) {
  var akses = CC.kelasAkses(ctx);
  if (!id) { if (!akses.length) throw CC.galat('NOT_FOUND', 'Belum ada kelas yang dapat Anda akses.'); return akses[0]; }
  if (akses.indexOf(id) < 0) throw CC.galat('FORBIDDEN', 'Anda tidak memiliki akses ke kelas ini.');
  return id;
};
CC.cekBulan = function (b) {
  if (!CC.u.validBulan(b)) b = CC.setel('BULAN_AKTIF');
  if (!CC.u.validBulan(b)) throw CC.galat('VALIDATION', 'Format bulan tidak valid.');
  return b;
};
CC.cekSiswa = function (ctx, id) {
  var s = CC.env.db.get(CC.T.SISWA, id);
  if (!s) throw CC.galat('NOT_FOUND', 'Siswa tidak ditemukan.');
  var u = ctx.user;
  if (u.peran === 'OT' && (u.siswa || []).indexOf(id) < 0) throw CC.galat('FORBIDDEN', 'Anda hanya dapat melihat data anak sendiri.');
  if (u.peran === 'WK' && CC.kelasAkses(ctx).indexOf(s.Kelas) < 0) throw CC.galat('FORBIDDEN', 'Siswa ini bukan dari kelas Anda.');
  return s;
};
CC.statusTerbit = function (kelas, bulan) {
  var p = CC.env.db.get(CC.T.TERBIT, kelas + '|' + bulan);
  return p ? String(p.Status || 'Draf') : 'Draf';
};
CC.cekTerkunci = function (kelas, bulan) {
  if (CC.statusTerbit(kelas, bulan) === 'Terbit')
    throw CC.galat('LOCKED', 'Raport bulan ini sudah terbit dan terkunci. Hubungi Superadmin untuk membuka kunci.');
};
CC.upsertTerbit = function (kelas, bulan, patch) {
  var db = CC.env.db, k = kelas + '|' + bulan;
  if (db.get(CC.T.TERBIT, k)) db.update(CC.T.TERBIT, k, patch);
  else {
    var r = { ID_Kelas: kelas, Tahun_Ajaran: CC.u.taDari(bulan), Bulan: bulan, Status: 'Draf', Jumlah_Siswa: '', Diterbitkan_Oleh: '',
      Waktu_Terbit: '', Izin_Kosong: '', Dibuka_Oleh: '', Alasan_Buka: '', Waktu_Buka: '' };
    Object.keys(patch).forEach(function (x) { r[x] = patch[x]; });
    db.insert(CC.T.TERBIT, [r]);
  }
};
CC.upsertAbsen = function (idSiswa, bulan, patch, he) {
  var db = CC.env.db, k = idSiswa + '|' + bulan;
  if (db.get(CC.T.ABSEN, k)) { db.update(CC.T.ABSEN, k, patch); return; }
  var r = { ID_Siswa: idSiswa, Tahun_Ajaran: CC.u.taDari(bulan), Bulan: bulan, Sakit: 0, Izin: 0, Alpa: 0, Hari_Efektif: he || CC.hariEfektif(bulan),
    Catatan_Wali_Kelas: '', Status_Terbit: 'Draf', Kode_Verifikasi: '', Snapshot: '', File_PDF: '', Hash_PDF: '', Diinput_Oleh: '', Timestamp: '' };
  Object.keys(patch).forEach(function (x) { r[x] = patch[x]; });
  db.insert(CC.T.ABSEN, [r]);
};

/* ============================================================ LOG AKTIVITAS */
CC.log = function (ctx, aksi, detail, alasan) {
  var u = ctx && ctx.user;
  CC.env.db.append(CC.T.LOGA, [{ Waktu: CC.u.waktu(), Email: u ? u.email : '-', Peran: u ? (CC.PERAN[u.peran] || u.peran) : '-',
    Aksi: aksi, Detail: CC.u.potong(detail || '', 500), Alasan: CC.u.potong(alasan || '', 300) }]);
};

/* ============================================================ BOOT & NOTIFIKASI LONCENG */
CC.A['auth.boot'] = {
  peran: ['SA', 'AD', 'WK', 'OT'], fn: function (ctx) {
    var u = ctx.user, s = CC.setelan(), db = CC.env.db;
    if (u.peran !== 'OT' && !u.darurat && u.email !== CC.env.sesi.superadminUtama()) {
      var r = db.get(CC.T.USER, u.email);
      if (!r || r.Status !== 'Aktif') throw CC.galat('AUTH_REQUIRED', 'Akun Anda sudah dinonaktifkan. Hubungi admin sekolah.');
    }
    var kelas = CC.kelasAkses(ctx).map(function (id) { var k = CC.kelasInfo(id); return { id: k.id, nama: k.nama, wali: k.waliNama }; });
    var aktif = CC.u.validBulan(s.BULAN_AKTIF) ? s.BULAN_AKTIF : CC.u.geserBulan(CC.u.bulanIni(), -1);
    var ta = /^\d{4}\/\d{4}$/.test(s.TAHUN_AJARAN) ? s.TAHUN_AJARAN : CC.u.taDari(aktif);
    var bulan = CC.u.bulanTA(ta).filter(function (b) { return b <= aktif; });
    if (!bulan.length) bulan = [aktif];
    var me = CC.me(u); if (u.peran === 'WK') me.kelas = kelas.map(function (k) { return k.id; });
    return {
      me: me,
      menu: CC.MENU.filter(function (m) { return m.peran.indexOf(u.peran) >= 0; })
        .map(function (m) { return { id: m.id, label: m.label, pendek: m.pendek || m.label, ikon: m.ikon, hp: !!m.hp, bawah: !!m.bawah }; }),
      kelas: kelas,
      sekolah: { nama: s.NAMA_SEKOLAH, subjudul: s.SUBJUDUL, yayasan: s.YAYASAN, alamat: s.ALAMAT, telepon: s.TELEPON, kota: s.KOTA,
        kepsek: s.KEPALA_SEKOLAH, nipKepsek: s.NIP_KEPSEK, appUrl: s.APP_URL, logo: !!s.LOGO_FILE_ID, ttd: !!s.TTD_KEPSEK_FILE_ID },
      periode: { ta: ta, aktif: aktif, bulan: bulan },
      nilai: { predikat: CC.ambang(s.PREDIKAT), kategori: CC.ambang(s.KATEGORI), kkm: +s.KKM_DEFAULT || 75 },
      hariEfektif: CC.u.json(s.HARI_EFEKTIF, {}), hariDefault: +s.HARI_EFEKTIF_DEFAULT || 22, tanggalTerbit: s.TANGGAL_TERBIT,
      saran: String(s.SARAN_CATATAN || '').split('|').filter(String),
      wa: { aktif: s.WA_AKTIF === 'YA', template: s.WA_TEMPLATE, ubahSekolah: u.peran === 'SA' || u.peran === 'AD' },
      slip: { kertas: s.SLIP_KERTAS || '58', template: s.SLIP_TEMPLATE || CC.SLIP_BAWAAN },
      versi: CC.VERSI, demo: !!CC.env.demo
    };
  }
};

CC.A['notif.inapp'] = {
  peran: ['SA', 'AD', 'WK', 'OT'], fn: function (ctx) {
    var u = ctx.user, s = CC.setelan(), bulan = s.BULAN_AKTIF, db = CC.env.db, items = [];
    if (u.peran === 'OT') {
      (u.siswa || []).forEach(function (id) {
        var ab = db.get(CC.T.ABSEN, id + '|' + bulan), si = db.get(CC.T.SISWA, id);
        if (ab && ab.Status_Terbit === 'Terbit' && si) items.push({ ikon: 'file-check', judul: 'Raport ' + CC.u.labelBulan(bulan) + ' terbit', teks: si.Nama, ke: 'ortu' });
      });
      return { n: items.length, items: items };
    }
    var logN = db.grup(CC.T.LOGN, 'ID_Kelas');
    CC.kelasAkses(ctx).slice(0, 40).forEach(function (id) {
      var st = CC.statusTerbit(id, bulan), k = db.get(CC.T.KELAS, id), nm = k ? k.Nama_Kelas : id;
      var gagal = (logN[id] || []).filter(function (r) { return r.Bulan === bulan && r.Status_Kirim === 'Gagal'; }).length;
      if (gagal) items.push({ ikon: 'circle-alert', jenis: 'bahaya', judul: gagal + ' notifikasi WA gagal', teks: nm + ' · ' + CC.u.labelBulan(bulan), ke: 'wa', kelas: id });
      if (st !== 'Terbit' && u.peran === 'WK') {
        var mapel = CC.mapelKelas(id), belum = 0;
        CC.siswaKelas(id).forEach(function (x) { var nb = CC.nilaiPerBulan(x.ID_Siswa)[bulan] || {}; if (!mapel.every(function (m) { return nb[m.id] !== undefined; })) belum++; });
        if (belum) items.push({ ikon: 'clock', jenis: 'peringatan', judul: belum + ' siswa belum lengkap nilainya', teks: nm + ' · ' + CC.u.labelBulan(bulan), ke: 'input', kelas: id });
      }
      if (st === 'Terbit' && u.peran === 'WK') items.push({ ikon: 'lock', judul: 'Raport ' + nm + ' sudah terbit', teks: CC.u.labelBulan(bulan) + ' · terkunci', ke: 'raport', kelas: id });
    });
    if (u.peran !== 'WK') {
      var belumTerbit = CC.kelasAkses(ctx).filter(function (id) { return CC.statusTerbit(id, bulan) !== 'Terbit'; }).length;
      if (belumTerbit) items.push({ ikon: 'clipboard-list', judul: belumTerbit + ' kelas belum menerbitkan raport', teks: CC.u.labelBulan(bulan), ke: 'dashboard' });
    }
    return { n: items.filter(function (x) { return x.jenis; }).length, items: items.slice(0, 20) };
  }
};

/* ===== Logika_Auth.gs ===== */
/* Logika_Auth.gs — Masuk dengan Google, akses darurat Superadmin, dan tautan token orang tua.
 * Halaman masuk dipisah per portal: 'wali' (Wali Kelas), 'admin' (Superadmin/Admin), 'ortu' (orang tua ber-akun Google).
 * Server menolak peran yang masuk lewat portal yang bukan miliknya, jadi pemisahan tidak hanya di tampilan. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

CC.A['auth.config'] = {
  publik: true, fn: function () {
    var s = CC.setelan();
    return { googleClientId: CC.env.sesi.googleClientId(), sekolah: s.NAMA_SEKOLAH, subjudul: s.SUBJUDUL, ta: s.TAHUN_AJARAN,
      versi: CC.VERSI, demo: !!CC.env.demo };
  }
};

/* Portal masuk → peran yang boleh lewat. Tanpa portal (klien lama) = semua peran terdaftar. */
CC.PORTAL = { wali: ['WK'], admin: ['SA', 'AD'], ortu: ['OT'] };
CC.cekPortal = function (portal, peran) {
  if (!portal) return;
  var boleh = CC.PORTAL[portal];
  if (!boleh) throw CC.galat('VALIDATION', 'Halaman masuk tidak dikenal.');
  if (boleh.indexOf(peran) >= 0) return;
  var arah = peran === 'WK' ? 'Akun ini terdaftar sebagai Wali Kelas. Silakan masuk lewat halaman Masuk Wali Kelas.'
    : peran === 'OT' ? 'Akun ini terdaftar sebagai orang tua. Buka raport anak lewat tautan dari WhatsApp atau halaman Masuk Orang Tua.'
    : 'Akun ini terdaftar sebagai ' + (peran === 'SA' ? 'Superadmin' : 'Admin') + '. Silakan masuk lewat halaman Masuk Superadmin/Admin.';
  throw CC.galat('PORTAL', arah);
};

/* Satu pintu untuk semua cara masuk staf/ortu via email Google. */
CC.masukEmail = function (email, metode, portal) {
  email = String(email || '').trim().toLowerCase();
  if (!CC.u.emailValid(email)) throw CC.galat('AUTH_DENIED', 'Email Google tidak valid.');
  var db = CC.env.db, utama = CC.env.sesi.superadminUtama(), u = db.get(CC.T.USER, email), peran, nama;
  if (utama && email === utama) { peran = 'SA'; nama = (u && u.Nama) || 'Superadmin'; }
  else {
    if (!u || u.Status !== 'Aktif') throw CC.galat('AUTH_DENIED', 'Email Anda belum terdaftar. Hubungi admin sekolah.');
    peran = CC.KODE_PERAN[u.Peran];
    if (!peran) throw CC.galat('AUTH_DENIED', 'Peran akun Anda belum diatur. Hubungi admin sekolah.');
    nama = u.Nama || email;
  }
  CC.cekPortal(portal, peran);
  var info = { e: email, r: peran, n: nama };
  if (peran === 'WK') {
    info.k = CC.kelasWali(email);   // boleh kosong: wali kelas baru membuat kelas pertamanya sendiri
  }
  if (peran === 'OT') {
    info.s = String((u && u.ID_Siswa_Terkait) || '').split(/[,;\s]+/).filter(function (x) { return x && db.get(CC.T.SISWA, x); });
    if (!info.s.length) throw CC.galat('AUTH_DENIED', 'Akun orang tua Anda belum dihubungkan ke data siswa. Hubungi admin sekolah.');
  }
  var token = CC.env.sesi.buat(info);
  CC.env.lock(function () {
    if (u && String(u.Login_Terakhir || '').slice(0, 13) !== CC.u.waktu().slice(0, 13)) db.update(CC.T.USER, email, { Login_Terakhir: CC.u.waktu() });   // maks. 1×/jam agar cache tidak sering basi
    CC.log({ user: { email: email, peran: peran } }, 'Masuk', 'Metode: ' + metode + (portal ? ' · halaman ' + portal : ''));
  });
  return { token: token, me: CC.me(info) };
};

CC.A['auth.google'] = {
  publik: true, tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var email = CC.env.google.verifikasi(String(p.idToken || ''));   // UrlFetch di luar lock
    return CC.masukEmail(email, 'Google', p.portal ? String(p.portal) : '');
  }
};

CC.A['auth.darurat'] = {
  publik: true, tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    if (p.portal && p.portal !== 'admin') throw CC.galat('PORTAL', 'Akses darurat hanya tersedia di halaman Masuk Superadmin/Admin.');
    CC.env.sesi.cekDarurat(String(p.username || ''), String(p.password || ''));   // gagal → galat + hitung penguncian
    var info = { e: 'darurat', r: 'SA', n: 'Akses Darurat', d: 1 };
    var token = CC.env.sesi.buat(info);
    CC.env.lock(function () { CC.log({ user: { email: 'darurat', peran: 'SA' } }, 'Masuk', 'Akses darurat Superadmin'); });
    return { token: token, me: CC.me(info) };
  }
};

CC.A['auth.ortu'] = {
  publik: true, fn: function (ctx, p) {
    var t = String(p.token || '').trim();
    if (t.length < 16 || !/^[A-Za-z0-9_-]+$/.test(t)) throw CC.galat('AUTH_DENIED', 'Tautan raport tidak valid.');
    var s = CC.env.db.all(CC.T.SISWA).filter(function (r) { return r.Token_Akses === t; })[0];
    if (!s || s.Status_Aktif !== 'Aktif') throw CC.galat('AUTH_DENIED', 'Tautan raport tidak berlaku lagi. Hubungi wali kelas untuk tautan baru.');
    var info = { e: 'ortu:' + s.ID_Siswa, r: 'OT', n: s.Nama_Orang_Tua || ('Orang Tua ' + s.Nama), s: [s.ID_Siswa], t: 1 };
    return { token: CC.env.sesi.buat(info), me: CC.me(info) };
  }
};

/* Mode demo: masuk sebagai peran contoh tanpa Google (tidak terdaftar di server sungguhan). */
CC.A['auth.demo'] = {
  publik: true, fn: function (ctx, p) {
    if (!CC.env.demo) throw CC.galat('FORBIDDEN', 'Hanya tersedia di mode demo.');
    var peta = { SA: 'jhonatan.sitorus@smkbintangtimur.sch.id', AD: 'rina.damayanti@smkbintangtimur.sch.id',
      WK: 'rina.kartika@smkbintangtimur.sch.id', WK_BARU: 'dewi.anggraini@smkbintangtimur.sch.id', OT: 'hendra.pratama82@gmail.com' };
    if (p.peran === 'OT_TAUTAN') {
      var s = CC.env.db.all(CC.T.SISWA)[0];
      return CC.A['auth.ortu'].fn(ctx, { token: s.Token_Akses });
    }
    return CC.masukEmail(peta[p.peran] || peta.WK, 'Demo', p.portal ? String(p.portal) : '');
  }
};

/* ===== Logika_Akademik.gs ===== */
/* Logika_Akademik.gs — Satu paket data kelas-bulan (dashboard, input, kehadiran, catatan, raport, WA)
 * + simpan nilai, kehadiran, dan catatan wali kelas. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

/* Paket lengkap satu kelas & satu bulan. Semua menu kelas merender dari paket ini,
 * sehingga pindah menu = 0 panggilan server. */
CC.dataKelas = function (ctx, kelas, bulan) {
  var db = CC.env.db, s = CC.setelan(), K = CC.kelasInfo(kelas), mapel = CC.mapelKelas(kelas), siswa = CC.siswaKelas(kelas);
  var heDefault = CC.hariEfektif(bulan, s), ta = CC.u.taDari(bulan);
  var bulanTA = CC.u.bulanTA(ta).filter(function (b) { return b <= bulan; });
  var logN = {};
  (db.grup(CC.T.LOGN, 'ID_Kelas')[kelas] || []).forEach(function (r) { if (r.Bulan === bulan) logN[r.ID_Siswa] = r; });
  var perBulanKelas = {};
  var rows = siswa.map(function (x) {
    var pb = CC.nilaiPerBulan(x.ID_Siswa), nb = pb[bulan] || {};
    bulanTA.forEach(function (b) { var r = CC.rataNilai(pb[b] || {}, mapel); if (r !== null) (perBulanKelas[b] = perBulanKelas[b] || []).push(r); });
    var ab = db.get(CC.T.ABSEN, x.ID_Siswa + '|' + bulan), he = ab && +ab.Hari_Efektif > 0 ? +ab.Hari_Efektif : heDefault;
    var S = ab ? +ab.Sakit || 0 : 0, I = ab ? +ab.Izin || 0 : 0, A = ab ? +ab.Alpa || 0 : 0;
    var terisi = mapel.filter(function (m) { return nb[m.id] !== undefined; }).length;
    var ln = logN[x.ID_Siswa], hp = CC.u.hp62(x.No_WA_Ortu);
    var terbit = !!(ab && ab.Status_Terbit === 'Terbit');
    return {
      id: x.ID_Siswa, nis: String(x.NIS || ''), nisn: String(x.NISN || ''), nama: x.Nama, jk: x.JK || '', ortu: x.Nama_Orang_Tua || '',
      wa: CC.u.samarHp(hp), waValid: CC.u.hpValid(hp) && x.Status_WA !== 'Tidak Terdaftar', statusWa: x.Status_WA || '',
      optout: x.OptOut === 'YA', email: !!x.Email_Ortu,
      nilai: nb, terisi: terisi, lengkap: mapel.length > 0 && terisi === mapel.length, rata: CC.rataNilai(nb, mapel),
      absen: !!ab, s: S, i: I, a: A, he: he, hadir: he ? Math.round(Math.max(0, he - S - I - A) / he * 100) : null,
      catatan: ab ? String(ab.Catatan_Wali_Kelas || '') : '', terbit: terbit, kode: terbit ? String(ab.Kode_Verifikasi || '') : '',
      pdf: !!(ab && ab.File_PDF),
      kirim: ln ? { id: ln.ID, status: ln.Status_Kirim, waktu: String(ln.Waktu_Kirim || ln.Waktu_Antre || ''), kanal: ln.Kanal, respon: CC.u.potong(ln.Respon, 120) } : null
    };
  });
  var beku = {}, adaBeku = false;                                           // peringkat: beku saat terbit, selain itu dihitung langsung
  rows.forEach(function (r) {
    if (!r.terbit) return;
    var sn = CC.u.json((db.get(CC.T.ABSEN, r.id + '|' + bulan) || {}).Snapshot, null);
    if (sn && sn.pk !== undefined) { beku[r.id] = sn.pk ? { ke: sn.pk, dari: sn.pd } : null; adaBeku = true; }
  });
  var hitung = adaBeku ? {} : CC.hitungPeringkat(rows);
  rows.forEach(function (r) { var pk = r.id in beku ? beku[r.id] : hitung[r.id]; r.peringkat = pk ? pk.ke : null; r.dariPeringkat = pk ? pk.dari : null; });
  var grafik = bulanTA.map(function (b) { var a = perBulanKelas[b]; return { bulan: b, nilai: a && a.length ? CC.u.rata(a) : null }; })
    .filter(function (g) { return g.nilai !== null || g.bulan === bulan; });
  var P = db.get(CC.T.TERBIT, kelas + '|' + bulan);
  var rataArr = rows.filter(function (r) { return r.rata !== null; }).map(function (r) { return r.rata; });
  var out = {
    kelas: K, bulan: bulan, ta: ta, mapel: mapel, rows: rows, grafik: grafik, hariEfektif: heDefault, tpl: CC.templateWA(kelas, s), peringkatOrtu: s.PERINGKAT_ORTU !== 'TIDAK',
    tanggal: CC.tanggalTerbit(bulan, s),
    status: {
      status: P ? String(P.Status || 'Draf') : 'Draf', waktu: P ? String(P.Waktu_Terbit || '') : '', oleh: P ? String(P.Diterbitkan_Oleh || '') : '',
      izinKosong: !!(P && P.Izin_Kosong === 'YA'), dibuka: P && P.Dibuka_Oleh ? { oleh: P.Dibuka_Oleh, alasan: P.Alasan_Buka, waktu: String(P.Waktu_Buka || '') } : null
    },
    stat: {
      jumlah: rows.length, terisi: rows.filter(function (r) { return r.lengkap; }).length,
      catatan: rows.filter(function (r) { return r.catatan; }).length, absen: rows.filter(function (r) { return r.absen; }).length,
      rata: CC.u.rata(rataArr)
    }
  };
  out.stat.belum = out.stat.jumlah - out.stat.terisi;
  if (ctx.user.peran === 'SA' || ctx.user.peran === 'AD') out.semuaKelas = CC.ringkasKelas(bulan);
  return out;
};

CC.ringkasKelas = function (bulan) {
  return CC.daftarKelas().map(function (k) {
    var mapel = CC.mapelKelas(k.ID_Kelas), siswa = CC.siswaKelas(k.ID_Kelas), terisi = 0;
    siswa.forEach(function (x) { var nb = CC.nilaiPerBulan(x.ID_Siswa)[bulan] || {}; if (mapel.length && mapel.every(function (m) { return nb[m.id] !== undefined; })) terisi++; });
    var w = k.Wali_Kelas ? CC.env.db.get(CC.T.USER, String(k.Wali_Kelas).toLowerCase()) : null;
    return { id: k.ID_Kelas, nama: k.Nama_Kelas, wali: w ? w.Nama : '', jumlah: siswa.length, terisi: terisi, status: CC.statusTerbit(k.ID_Kelas, bulan) };
  });
};

CC.A['kelas.data'] = {
  peran: ['SA', 'AD', 'WK'], fn: function (ctx, p) {
    return CC.dataKelas(ctx, CC.cekKelas(ctx, p.kelas), CC.cekBulan(p.bulan));
  }
};

/* ---------- Simpan nilai (grid, form satu siswa, impor Excel) ---------- */
CC.A['nilai.simpan'] = {
  peran: ['SA', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan), alasan = CC.u.bersih(p.alasan, 300);
    CC.cekTerkunci(kelas, bulan);
    var mapel = {}, siswa = {};
    CC.mapelKelas(kelas).forEach(function (m) { mapel[m.id] = m; });
    CC.siswaKelas(kelas).forEach(function (x) { siswa[x.ID_Siswa] = x; });
    var ubah = p.ubah || [], salah = [], n = 0, ta = CC.u.taDari(bulan), now = CC.u.waktu(), email = ctx.user.email;
    if (ubah.length > 3000) throw CC.galat('VALIDATION', 'Terlalu banyak perubahan dalam sekali simpan (maks. 3000).');
    ubah.forEach(function (x) {
      if (!siswa[x.s] || !mapel[x.m]) { salah.push({ s: x.s, m: x.m, pesan: 'Siswa/mapel bukan bagian kelas ini' }); return; }
      var kosong = x.v === '' || x.v === null || x.v === undefined, v = kosong ? '' : CC.u.angka(x.v);
      if (!kosong && (v === null || v < 0 || v > 100)) { salah.push({ s: x.s, m: x.m, pesan: 'Nilai harus 0–100' }); return; }
      if (!kosong) v = CC.u.bulat1(v);
      var key = x.s + '|' + bulan + '|' + x.m, ada = db.get(CC.T.NILAI, key);
      if (ada) {
        if (String(ada.Nilai) !== String(v)) { db.update(CC.T.NILAI, key, { Nilai: v, Diinput_Oleh: email, Timestamp: now }); n++; }
      } else if (!kosong) {
        db.insert(CC.T.NILAI, [{ ID_Siswa: x.s, Tahun_Ajaran: ta, Bulan: bulan, ID_Mapel: x.m, Nilai: v, Catatan_Mapel: '', Diinput_Oleh: email, Timestamp: now }]);
        n++;
      }
    });
    if (p.selesai) CC.upsertTerbit(kelas, bulan, { Status: 'Selesai' });
    if (n || p.selesai) {
      var K = CC.kelasInfo(kelas);
      CC.log(ctx, p.impor ? 'Impor nilai' : 'Input nilai',
        K.nama + ' · ' + CC.u.labelBulan(bulan) + ' · ' + n + ' nilai diubah' + (p.selesai ? ' · ditandai selesai' : ''), alasan);
    }
    return { diubah: n, salah: salah, jam: CC.u.jam() };
  }
};

/* ---------- Simpan kehadiran ---------- */
CC.A['absensi.simpan'] = {
  peran: ['SA', 'WK'], tulis: true, fn: function (ctx, p) {
    var kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan), alasan = CC.u.bersih(p.alasan, 300);
    CC.cekTerkunci(kelas, bulan);
    var siswa = {}; CC.siswaKelas(kelas).forEach(function (x) { siswa[x.ID_Siswa] = 1; });
    var he = Math.round(CC.u.angka(p.hariEfektif) || CC.hariEfektif(bulan));
    if (he < 1 || he > 31) throw CC.galat('VALIDATION', 'Hari efektif harus 1–31.');
    var salah = [], n = 0, now = CC.u.waktu();
    (p.baris || []).forEach(function (b) {
      if (!siswa[b.s]) return;
      var v = [b.sakit, b.izin, b.alpa].map(function (x) { var a = CC.u.angka(x); return a === null ? 0 : a; });
      if (v.some(function (a) { return a < 0 || Math.round(a) !== a; })) { salah.push({ s: b.s, pesan: 'Kehadiran harus bilangan bulat ≥ 0' }); return; }
      if (v[0] + v[1] + v[2] > he) { salah.push({ s: b.s, pesan: 'Jumlah S+I+A melebihi hari efektif' }); return; }
      CC.upsertAbsen(b.s, bulan, { Sakit: v[0], Izin: v[1], Alpa: v[2], Hari_Efektif: he, Diinput_Oleh: ctx.user.email, Timestamp: now }, he);
      n++;
    });
    if (p.semuaHari) Object.keys(siswa).forEach(function (id) { if (!(p.baris || []).some(function (b) { return b.s === id; })) CC.upsertAbsen(id, bulan, { Hari_Efektif: he }, he); });
    CC.log(ctx, 'Input kehadiran', CC.kelasInfo(kelas).nama + ' · ' + CC.u.labelBulan(bulan) + ' · ' + n + ' siswa · ' + he + ' hari efektif', alasan);
    return { disimpan: n, salah: salah, jam: CC.u.jam() };
  }
};

/* ---------- Simpan catatan wali kelas ---------- */
CC.A['catatan.simpan'] = {
  peran: ['SA', 'WK'], tulis: true, fn: function (ctx, p) {
    var kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan);
    CC.cekTerkunci(kelas, bulan);
    var s = CC.cekSiswa(ctx, p.s);
    if (s.Kelas !== kelas) throw CC.galat('VALIDATION', 'Siswa bukan dari kelas ini.');
    var teks = CC.u.bersih(p.catatan, 2000);
    if (teks.length > 500) throw CC.galat('VALIDATION', 'Catatan maksimal 500 karakter.', { catatan: 'Maksimal 500 karakter' });
    CC.upsertAbsen(s.ID_Siswa, bulan, { Catatan_Wali_Kelas: teks, Diinput_Oleh: ctx.user.email, Timestamp: CC.u.waktu() });
    CC.log(ctx, 'Catatan wali kelas', s.Nama + ' · ' + CC.u.labelBulan(bulan) + ' · ' + teks.length + ' karakter');
    return { jam: CC.u.jam() };
  }
};

/* ---------- Tautan orang tua (diminta saat dibutuhkan, tidak ikut paket besar) ---------- */
CC.A['siswa.tautan'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var s = CC.cekSiswa(ctx, p.s), tok = s.Token_Akses;
    if (!tok) { tok = CC.env.acak(28); CC.env.db.update(CC.T.SISWA, s.ID_Siswa, { Token_Akses: tok }); }
    CC.log(ctx, 'Lihat tautan orang tua', s.Nama);
    return { url: CC.tautanOrtu(tok), nama: s.Nama, wa: CC.u.hp62(s.No_WA_Ortu) };
  }
};
CC.tautanOrtu = function (tok) {
  var base = String(CC.setel('APP_URL') || '').replace(/[#?].*$/, '').replace(/\/+$/, '');
  return (base ? base + '/' : '') + '#/o/' + tok;
};

/* ===== Logika_Raport.gs ===== */
/* Logika_Raport.gs — Model raport, terbitkan (kunci + kode verifikasi HMAC), buka kunci, arsip PDF,
 * unduh PDF, verifikasi publik QR, dan portal orang tua. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

/* Kode verifikasi 20 karakter = 10 acak + 10 HMAC(siswa|bulan|acak|rata). Server authority. */
CC.buatKode = function (idSiswa, bulan, rata) {
  var acak = CC.env.acak(10);
  return acak + CC.env.hmac(idSiswa + '|' + bulan + '|' + acak + '|' + CC.u.fmt1(rata)).replace(/[^A-Za-z0-9]/g, '').slice(0, 10);
};
CC.cekKode = function (kode, idSiswa, bulan, rata) {
  var acak = kode.slice(0, 10);
  return CC.env.hmac(idSiswa + '|' + bulan + '|' + acak + '|' + CC.u.fmt1(rata)).replace(/[^A-Za-z0-9]/g, '').slice(0, 10) === kode.slice(10);
};
CC.urlVerifikasi = function (kode) {
  var base = String(CC.setel('APP_URL') || '').replace(/[#?].*$/, '').replace(/\/+$/, '');
  return (base ? base + '/' : '') + '#/v/' + kode;
};

/* Model lengkap satu raport (dipakai PDF server, unduh, slip, verifikasi). TERBIT = beku: memakai snapshot. */
CC.modelRaport = function (idSiswa, bulan) {
  var db = CC.env.db, s = CC.setelan(), x = db.get(CC.T.SISWA, idSiswa);
  if (!x) throw CC.galat('NOT_FOUND', 'Siswa tidak ditemukan.');
  var K = CC.kelasInfo(x.Kelas), mapel = CC.mapelKelas(x.Kelas), ab = db.get(CC.T.ABSEN, idSiswa + '|' + bulan);
  var terbit = !!(ab && ab.Status_Terbit === 'Terbit'), snap = terbit ? CC.u.json(ab.Snapshot, null) : null;
  var nb = snap && snap.n ? snap.n : (CC.nilaiPerBulan(idSiswa)[bulan] || {});
  var pred = CC.ambang(s.PREDIKAT), kat = CC.ambang(s.KATEGORI), he = CC.hariEfektif(bulan, s);
  var S = ab ? +ab.Sakit || 0 : 0, I = ab ? +ab.Izin || 0 : 0, A = ab ? +ab.Alpa || 0 : 0;
  if (ab && +ab.Hari_Efektif > 0) he = +ab.Hari_Efektif;
  if (snap) { S = snap.s; I = snap.i; A = snap.a; he = snap.he || he; }
  var rata = snap ? snap.r : CC.rataNilai(nb, mapel);
  var kode = terbit ? String(ab.Kode_Verifikasi || '') : '';
  var pk = snap && snap.pk !== undefined ? (snap.pk ? { ke: snap.pk, dari: snap.pd } : null) : (CC.peringkatKelas(x.Kelas, bulan)[idSiswa] || null);
  return {
    sekolah: { nama: s.NAMA_SEKOLAH, yayasan: s.YAYASAN, alamat: s.ALAMAT, telepon: s.TELEPON, kota: s.KOTA, kepsek: s.KEPALA_SEKOLAH, nipKepsek: s.NIP_KEPSEK },
    siswa: { id: x.ID_Siswa, nama: x.Nama, nis: String(x.NIS || ''), nisn: String(x.NISN || ''), ortu: x.Nama_Orang_Tua || '' },
    kelas: { id: K.id, nama: K.nama, wali: K.waliNama, nipWali: K.waliNip },
    bulan: bulan, periode: CC.u.labelBulan(bulan), tanggal: (s.KOTA ? s.KOTA + ', ' : '') + CC.tanggalTerbit(bulan, s),
    mapel: mapel.map(function (m, i) {
      var v = nb[m.id]; v = v === undefined ? null : v;
      return { no: i + 1, id: m.id, nama: m.lengkap, singkat: m.nama, nilai: v, predikat: v === null ? '-' : CC.labelAmbang(v, pred), kkm: m.kkm };
    }),
    rata: rata, kategori: CC.labelAmbang(rata, kat), peringkat: pk, tampilPeringkat: s.PERINGKAT_ORTU !== 'TIDAK' && !!pk,
    absen: { s: S, i: I, a: A, he: he, hadir: he ? Math.round(Math.max(0, he - S - I - A) / he * 100) : null },
    catatan: snap && snap.c !== undefined ? snap.c : (ab ? String(ab.Catatan_Wali_Kelas || '') : ''),
    terbit: terbit, kode: kode, url: kode ? CC.urlVerifikasi(kode) : '',
    fileNama: String(x.NIS || x.ID_Siswa) + '_' + String(x.Nama).replace(/[^A-Za-z0-9]+/g, '_') + '_' + bulan + '.pdf'
  };
};

/* ---------- Terbitkan raport satu kelas ---------- */
CC.A['raport.terbit'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan), u = ctx.user;
    var P = db.get(CC.T.TERBIT, kelas + '|' + bulan);
    if (P && P.Status === 'Terbit') throw CC.galat('VALIDATION', 'Raport bulan ini sudah terbit.');
    var d = CC.dataKelas(ctx, kelas, bulan);
    if (!d.rows.length) throw CC.galat('VALIDATION', 'Belum ada siswa aktif di kelas ini.');
    var belum = d.rows.filter(function (r) { return !r.lengkap; }), izin = false;
    if (belum.length) {
      izin = !!(P && P.Izin_Kosong === 'YA') || (!!p.izinkanKosong && (u.peran === 'SA' || u.peran === 'AD'));
      if (!izin) throw CC.galat('INCOMPLETE', 'Nilai belum lengkap untuk ' + belum.length + ' siswa (' +
        belum.slice(0, 3).map(function (r) { return r.nama; }).join(', ') + (belum.length > 3 ? ', …' : '') +
        '). Lengkapi nilai, atau minta Admin mengizinkan penerbitan.');
    }
    var now = CC.u.waktu();
    d.rows.forEach(function (r) {
      var kode = CC.buatKode(r.id, bulan, r.rata);
      var snap = { r: r.rata, n: r.nilai, s: r.s, i: r.i, a: r.a, he: r.he, c: r.catatan, pk: r.peringkat, pd: r.dariPeringkat };   // peringkat ikut beku
      CC.upsertAbsen(r.id, bulan, { Status_Terbit: 'Terbit', Kode_Verifikasi: kode, Snapshot: JSON.stringify(snap), File_PDF: '', Hash_PDF: '',
        Sakit: r.s, Izin: r.i, Alpa: r.a, Hari_Efektif: r.he }, r.he);
    });
    CC.upsertTerbit(kelas, bulan, { Status: 'Terbit', Jumlah_Siswa: d.rows.length, Diterbitkan_Oleh: u.email, Waktu_Terbit: now, Izin_Kosong: izin ? 'YA' : (P ? P.Izin_Kosong : '') });
    if (CC.env.antrePdf) CC.env.antrePdf(kelas, bulan);
    CC.log(ctx, 'Terbitkan raport', d.kelas.nama + ' · ' + CC.u.labelBulan(bulan) + ' · ' + d.rows.length + ' siswa' + (belum.length ? ' · ' + belum.length + ' belum lengkap (diizinkan)' : ''));
    return { terbit: d.rows.length, waktu: now };
  }
};

/* ---------- Izinkan terbit walau nilai belum lengkap (Admin/Superadmin) ---------- */
CC.A['raport.izinkan'] = {
  peran: ['SA', 'AD'], tulis: true, fn: function (ctx, p) {
    var kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan), alasan = CC.u.bersih(p.alasan, 300);
    if (alasan.length < 5) throw CC.galat('VALIDATION', 'Tuliskan alasan izin (min. 5 karakter).', { alasan: 'Wajib diisi' });
    CC.upsertTerbit(kelas, bulan, { Izin_Kosong: p.izin === false ? '' : 'YA' });
    CC.log(ctx, p.izin === false ? 'Cabut izin terbit tidak lengkap' : 'Izinkan terbit tidak lengkap', CC.kelasInfo(kelas).nama + ' · ' + CC.u.labelBulan(bulan), alasan);
    return true;
  }
};

/* ---------- Buka kunci (khusus Superadmin, alasan wajib) ---------- */
CC.A['raport.buka'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan), alasan = CC.u.bersih(p.alasan, 500);
    if (alasan.length < 10) throw CC.galat('VALIDATION', 'Alasan pembukaan kunci wajib diisi (min. 10 karakter).', { alasan: 'Minimal 10 karakter' });
    if (CC.statusTerbit(kelas, bulan) !== 'Terbit') throw CC.galat('VALIDATION', 'Raport ini belum terbit.');
    CC.siswaKelas(kelas, true).forEach(function (x) { if (db.get(CC.T.ABSEN, x.ID_Siswa + '|' + bulan)) db.update(CC.T.ABSEN, x.ID_Siswa + '|' + bulan, { Status_Terbit: 'Draf' }); });
    CC.upsertTerbit(kelas, bulan, { Status: 'Draf', Dibuka_Oleh: ctx.user.email, Alasan_Buka: alasan, Waktu_Buka: CC.u.waktu() });
    CC.log(ctx, 'Buka kunci raport', CC.kelasInfo(kelas).nama + ' · ' + CC.u.labelBulan(bulan), alasan);
    return true;
  }
};

/* ---------- Arsip PDF ke Drive, per kelompok kecil (progres di peramban) ---------- */
CC.A['raport.pdfBatch'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan);
    if (!CC.env.pdf || !CC.env.pdf.buat) return { hasil: (p.ids || []).map(function (id) { return { id: id, ok: true, demo: true }; }) };
    if (CC.statusTerbit(kelas, bulan) !== 'Terbit') throw CC.galat('VALIDATION', 'Arsip PDF hanya untuk raport yang sudah terbit.');
    var mulai = Date.now(), hasil = [];
    (p.ids || []).slice(0, 6).forEach(function (id) {
      if (Date.now() - mulai > 22000) { hasil.push({ id: id, ok: false, lanjut: true, pesan: 'Dilanjutkan pada putaran berikutnya' }); return; }
      try {
        var s = CC.env.db.get(CC.T.SISWA, id);
        if (!s || s.Kelas !== kelas) throw new Error('Siswa bukan dari kelas ini');
        var f = CC.env.pdf.buat(CC.modelRaport(id, bulan));
        hasil.push({ id: id, ok: true, fileId: f.id, hash: f.hash });
      } catch (e) { hasil.push({ id: id, ok: false, pesan: String(e.message || e) }); }
    });
    CC.env.lock(function () {
      hasil.forEach(function (h) { if (h.ok && h.fileId) CC.env.db.update(CC.T.ABSEN, h.id + '|' + bulan, { File_PDF: h.fileId, Hash_PDF: h.hash }); });
      var ok = hasil.filter(function (h) { return h.ok; }).length;
      if (ok) CC.log(ctx, 'Arsip PDF raport', CC.kelasInfo(kelas).nama + ' · ' + CC.u.labelBulan(bulan) + ' · ' + ok + ' berkas');
    });
    return { hasil: hasil.map(function (h) { return { id: h.id, ok: h.ok, lanjut: !!h.lanjut, pesan: h.pesan || '' }; }) };
  }
};

/* ---------- Unduh PDF (staf: kelasnya; orang tua: anak sendiri & sudah terbit) ---------- */
CC.A['raport.unduh'] = {
  peran: ['SA', 'AD', 'WK', 'OT'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var s = CC.cekSiswa(ctx, p.s), bulan = CC.cekBulan(p.bulan), ab = CC.env.db.get(CC.T.ABSEN, s.ID_Siswa + '|' + bulan);
    var terbit = !!(ab && ab.Status_Terbit === 'Terbit');
    if (ctx.user.peran === 'OT' && !terbit) throw CC.galat('FORBIDDEN', 'Raport bulan ini belum terbit.');
    if (!CC.env.pdf || !CC.env.pdf.buat) return { cetak: true };
    var model = CC.modelRaport(s.ID_Siswa, bulan), fileId = terbit ? String(ab.File_PDF || '') : '', b64 = null;
    if (fileId) { try { b64 = CC.env.pdf.ambil(fileId); } catch (e) { fileId = ''; } }
    if (!b64) {
      var f = CC.env.pdf.buat(model, { simpan: terbit });
      b64 = f.b64 || CC.env.pdf.ambil(f.id);
      if (terbit && f.id) CC.env.lock(function () { CC.env.db.update(CC.T.ABSEN, s.ID_Siswa + '|' + bulan, { File_PDF: f.id, Hash_PDF: f.hash }); });
    }
    return { nama: model.fileNama, b64: b64 };
  }
};

/* ---------- Arsip penerbitan satu kelas ---------- */
CC.A['raport.arsip'] = {
  peran: ['SA', 'AD', 'WK'], fn: function (ctx, p) {
    var db = CC.env.db, kelas = CC.cekKelas(ctx, p.kelas), siswa = CC.siswaKelas(kelas, true);
    return (db.grup(CC.T.TERBIT, 'ID_Kelas')[kelas] || []).slice().sort(function (a, b) { return a.Bulan < b.Bulan ? 1 : -1; }).map(function (r) {
      var pdf = 0, n = 0;
      siswa.forEach(function (x) { var ab = db.get(CC.T.ABSEN, x.ID_Siswa + '|' + r.Bulan); if (ab && ab.Status_Terbit === 'Terbit') { n++; if (ab.File_PDF) pdf++; } });
      return { bulan: r.Bulan, label: CC.u.labelBulan(r.Bulan), status: r.Status, waktu: String(r.Waktu_Terbit || ''), oleh: r.Diterbitkan_Oleh, jumlah: n, pdf: pdf,
        dibuka: r.Dibuka_Oleh ? { oleh: r.Dibuka_Oleh, alasan: r.Alasan_Buka, waktu: String(r.Waktu_Buka || '') } : null };
    });
  }
};

/* ---------- Verifikasi keaslian (publik, dari QR) ---------- */
CC.A['raport.verifikasi'] = {
  publik: true, fn: function (ctx, p) {
    var kode = String(p.kode || '').trim();
    if (!/^[A-Za-z0-9]{20}$/.test(kode)) return { valid: false, pesan: 'Format kode verifikasi tidak dikenal.' };
    var ab = CC.env.db.all(CC.T.ABSEN).filter(function (r) { return r.Kode_Verifikasi === kode; })[0];
    if (!ab) return { valid: false, pesan: 'Kode verifikasi tidak terdaftar. Dokumen ini kemungkinan tidak asli atau sudah diganti versi baru.' };
    var snap = CC.u.json(ab.Snapshot, {});
    if (!CC.cekKode(kode, ab.ID_Siswa, ab.Bulan, snap.r)) return { valid: false, pesan: 'Tanda tangan digital tidak cocok dengan data raport.' };
    if (ab.Status_Terbit !== 'Terbit') return { valid: false, revisi: true, pesan: 'Raport ini sedang direvisi oleh sekolah (kunci dibuka). Mintalah versi terbaru.' };
    var m = CC.modelRaport(ab.ID_Siswa, ab.Bulan), P = CC.env.db.get(CC.T.TERBIT, m.kelas.id + '|' + ab.Bulan);
    return { valid: true, sekolah: m.sekolah.nama, nama: m.siswa.nama, nis: m.siswa.nis, kelas: m.kelas.nama, periode: m.periode,
      rata: m.rata, kategori: m.kategori, terbit: P ? String(P.Waktu_Terbit || '') : '', hash: String(ab.Hash_PDF || '').slice(0, 16),
      mapel: m.mapel.map(function (x) { return { nama: x.nama, nilai: x.nilai, predikat: x.predikat }; }), absen: m.absen };
  }
};

/* ---------- Portal orang tua ---------- */
CC.A['ortu.data'] = {
  peran: ['OT'], fn: function (ctx, p) {
    var db = CC.env.db, ids = ctx.user.siswa || [], id = ids.indexOf(p.s) >= 0 ? p.s : ids[0];
    var x = CC.cekSiswa(ctx, id), K = CC.kelasInfo(x.Kelas), mapel = CC.mapelKelas(x.Kelas), s = CC.setelan();
    var terbit = (db.grup(CC.T.ABSEN, 'ID_Siswa')[id] || []).filter(function (r) { return r.Status_Terbit === 'Terbit'; })
      .sort(function (a, b) { return a.Bulan < b.Bulan ? -1 : 1; });
    var arsip = terbit.map(function (r) { var sn = CC.u.json(r.Snapshot, {}); return { bulan: r.Bulan, label: CC.u.labelBulan(r.Bulan), rata: sn.r === undefined ? null : sn.r }; });
    var anak = ids.map(function (i) { var r = db.get(CC.T.SISWA, i); return r ? { id: i, nama: r.Nama } : null; }).filter(Boolean);
    if (!arsip.length) return { anak: anak, siswa: { id: id, nama: x.Nama, nis: String(x.NIS || '') }, kelas: K.nama, arsip: [], detail: null };
    var bulan = arsip.some(function (a) { return a.bulan === p.bulan; }) ? p.bulan : arsip[arsip.length - 1].bulan;
    var m = CC.modelRaport(id, bulan), idx = arsip.map(function (a) { return a.bulan; }).indexOf(bulan);
    var ta = CC.u.taDari(bulan), tren = arsip.filter(function (a) { return CC.u.taDari(a.bulan) === ta && a.bulan <= bulan; });
    return {
      anak: anak, siswa: m.siswa, kelas: K.nama, wali: K.waliNama, arsip: arsip.slice().reverse(), tren: tren,
      detail: { bulan: bulan, periode: m.periode, rata: m.rata, kategori: m.kategori, delta: idx > 0 && arsip[idx - 1].rata !== null && m.rata !== null ? CC.u.bulat1(m.rata - arsip[idx - 1].rata) : null,
        sebelum: idx > 0 ? arsip[idx - 1].label : '', peringkat: m.tampilPeringkat ? m.peringkat : null, mapel: m.mapel, absen: m.absen, catatan: m.catatan, kode: m.kode, kkm: +s.KKM_DEFAULT || 75 }
    };
  }
};

/* ---------- Aset sekolah (logo & tanda tangan kepala sekolah) sebagai data URL ---------- */
CC.A['sekolah.aset'] = {
  peran: ['SA', 'AD', 'WK', 'OT'], fn: function () {
    var s = CC.setelan(), ambil = function (id) { try { return id && CC.env.aset ? CC.env.aset.ambil(id) : ''; } catch (e) { return ''; } };
    return { logo: ambil(s.LOGO_FILE_ID), ttd: ambil(s.TTD_KEPSEK_FILE_ID) };
  }
};

/* ===== Logika_Notif.gs ===== */
/* Logika_Notif.gs — Notifikasi WhatsApp orang tua (antrean non-blocking), email cadangan, cek nomor,
 * kirim ulang, dan template pesan. Pengiriman nyata lewat CC.env.wa (Fonnte) di luar lock. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

CC.isiTemplate = function (tpl, v) {
  return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined || v[k] === null ? '' : String(v[k]); }).replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n');
};
CC.varPesan = function (siswa, kelasNama, bulan, rata, catatan, s, peringkat) {
  var c = String(catatan || '').replace(/\s+/g, ' ').trim();
  return {
    ortu: siswa.Nama_Orang_Tua || 'Orang Tua ' + siswa.Nama, nama: siswa.Nama, nis: siswa.NIS, kelas: kelasNama,
    periode: CC.u.labelBulan(bulan), bulan: CC.u.namaBulan(bulan), rata: CC.u.fmt1(rata),
    catatan_singkat: c ? 'Catatan wali kelas: "' + CC.u.potong(c, 110) + '"' : '',
    tautan: CC.tautanOrtu(siswa.Token_Akses), sekolah: s.NAMA_SEKOLAH,
    peringkat: s.PERINGKAT_ORTU !== 'TIDAK' && peringkat && peringkat.ke ? 'Peringkat kelas: *' + peringkat.ke + '* dari ' + peringkat.dari + ' siswa.' : ''
  };
};

/* ---------- Antrekan notifikasi satu kelas (atau sebagian siswa) ---------- */
CC.A['wa.kirim'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, s = CC.setelan(), kelas = CC.cekKelas(ctx, p.kelas), bulan = CC.cekBulan(p.bulan);
    if (CC.statusTerbit(kelas, bulan) !== 'Terbit') throw CC.galat('VALIDATION', 'Raport bulan ini belum terbit. Terbitkan dulu sebelum mengirim notifikasi.');
    var waOn = s.WA_AKTIF === 'YA', emOn = s.EMAIL_CADANGAN === 'YA';
    if (!waOn && !emOn) throw CC.galat('VALIDATION', 'Notifikasi WhatsApp dan email sedang dimatikan di pengaturan.');
    var K = CC.kelasInfo(kelas), pilih = p.siswa && p.siswa.length ? p.siswa : null, now = CC.u.waktu();
    var n = { antre: 0, lewati: 0, sudah: 0 }, tpl = CC.templateWA(kelas, s).teks, pkMap = CC.peringkatKelas(kelas, bulan);
    CC.siswaKelas(kelas).forEach(function (x) {
      if (pilih && pilih.indexOf(x.ID_Siswa) < 0) return;
      var id = 'N-' + x.ID_Siswa + '-' + bulan, ada = db.get(CC.T.LOGN, id);
      if (ada && (ada.Status_Kirim === 'Terkirim' || ada.Status_Kirim === 'Antre' || ada.Status_Kirim === 'Proses') && !p.ulang) { n.sudah++; return; }
      if (!x.Token_Akses) { x.Token_Akses = CC.env.acak(28); db.update(CC.T.SISWA, x.ID_Siswa, { Token_Akses: x.Token_Akses }); }
      var ab = db.get(CC.T.ABSEN, x.ID_Siswa + '|' + bulan), snap = ab ? CC.u.json(ab.Snapshot, {}) : {};
      var hp = CC.u.hp62(x.No_WA_Ortu), kanal = '', tujuan = '', status = 'Antre', respon = '';
      if (x.OptOut === 'YA') { status = 'Dilewati'; respon = 'Orang tua berhenti berlangganan (opt-out)'; }
      else if (waOn && CC.u.hpValid(hp) && x.Status_WA !== 'Tidak Terdaftar') { kanal = 'WA'; tujuan = hp; }
      else if (emOn && CC.u.emailValid(x.Email_Ortu)) { kanal = 'EMAIL'; tujuan = String(x.Email_Ortu).trim(); }
      else { status = 'Dilewati'; respon = hp ? 'Nomor WA tidak valid/tidak terdaftar' : 'Nomor WA kosong'; kanal = 'WA'; tujuan = hp; }
      var pesan = CC.isiTemplate(tpl, CC.varPesan(x, K.nama, bulan, snap.r, snap.c, s, pkMap[x.ID_Siswa]));
      var row = { ID: id, ID_Siswa: x.ID_Siswa, Nama_Siswa: x.Nama, ID_Kelas: kelas, Bulan: bulan, Kanal: kanal, Tujuan: tujuan, Pesan: pesan,
        Status_Kirim: status, Percobaan: 0, Respon: respon, Waktu_Antre: now, Waktu_Kirim: status === 'Dilewati' ? now : '', Oleh: ctx.user.email };
      if (ada) db.update(CC.T.LOGN, id, row); else db.insert(CC.T.LOGN, [row]);
      if (status === 'Antre') n.antre++; else n.lewati++;
    });
    if (n.antre && CC.env.antreNotif) CC.env.antreNotif(n.antre);
    CC.log(ctx, 'Kirim notifikasi WA', K.nama + ' · ' + CC.u.labelBulan(bulan) + ' · antre ' + n.antre + ', dilewati ' + n.lewati + ', sudah ' + n.sudah);
    return n;
  }
};

CC.A['wa.ulang'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, r = db.get(CC.T.LOGN, String(p.id || ''));
    if (r) {
      CC.cekKelas(ctx, r.ID_Kelas);
      return CC.A['wa.kirim'].fn(ctx, { kelas: r.ID_Kelas, bulan: r.Bulan, siswa: [r.ID_Siswa], ulang: true });
    }
    return CC.A['wa.kirim'].fn(ctx, { kelas: p.kelas, bulan: p.bulan, siswa: [p.s], ulang: true });
  }
};

/* ---------- Proses antrean: klaim (lock) → kirim (tanpa lock) → tulis status (lock) ---------- */
CC.prosesNotif = function (maks) {
  var s = CC.setelan(), batas = Date.now() - 10 * 60e3;
  maks = Math.min(+maks || +s.WA_BATCH || 20, 50);
  var ambil = CC.env.lock(function () {
    var db = CC.env.db, out = [];
    db.all(CC.T.LOGN).forEach(function (r) {
      if (out.length >= maks) return;
      var basi = r.Status_Kirim === 'Proses' && (Date.parse(String(r.Waktu_Kirim).replace(' ', 'T') + ':00+07:00') || 0) < batas;
      if (r.Status_Kirim !== 'Antre' && !basi) return;
      db.update(CC.T.LOGN, r.ID, { Status_Kirim: 'Proses', Percobaan: (+r.Percobaan || 0) + 1, Waktu_Kirim: CC.u.waktu() });
      out.push({ ID: r.ID, Kanal: r.Kanal, Tujuan: r.Tujuan, Pesan: r.Pesan, Nama: r.Nama_Siswa, Bulan: r.Bulan, Coba: (+r.Percobaan || 0) + 1 });
    });
    return out;
  });
  if (!ambil.length) { if (CC.env.antreKosong) CC.env.antreKosong(); return { diproses: 0 }; }
  var hasil = {}, wa = ambil.filter(function (x) { return x.Kanal === 'WA'; });
  if (wa.length) {
    try {
      var r = CC.env.wa.kirim(wa.map(function (x) { return { target: x.Tujuan, message: x.Pesan }; }), s.WA_JEDA);
      wa.forEach(function (x, i) { hasil[x.ID] = r[i] || { ok: false, pesan: 'Tanpa respon' }; });
    } catch (e) { wa.forEach(function (x) { hasil[x.ID] = { ok: false, pesan: String(e.message || e), sementara: true }; }); }
  }
  ambil.filter(function (x) { return x.Kanal === 'EMAIL'; }).forEach(function (x) {
    try { CC.env.email.kirim(x.Tujuan, 'Raport Bulanan ' + x.Nama + ' — ' + CC.u.labelBulan(x.Bulan), x.Pesan); hasil[x.ID] = { ok: true, pesan: 'Email terkirim' }; }
    catch (e) { hasil[x.ID] = { ok: false, pesan: String(e.message || e) }; }
  });
  var ringkas = { diproses: ambil.length, terkirim: 0, gagal: 0 };
  CC.env.lock(function () {
    ambil.forEach(function (x) {
      var h = hasil[x.ID] || { ok: false, pesan: 'Tanpa respon' };
      var ulang = !h.ok && h.sementara && x.Coba < 3;
      CC.env.db.update(CC.T.LOGN, x.ID, { Status_Kirim: h.ok ? 'Terkirim' : (ulang ? 'Antre' : 'Gagal'), Respon: CC.u.potong(h.pesan || (h.ok ? 'OK' : ''), 300), Waktu_Kirim: CC.u.waktu() });
      if (h.ok) ringkas.terkirim++; else if (!ulang) ringkas.gagal++;
    });
  });
  return ringkas;
};

CC.A['notif.kuras'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, kunciSendiri: true, fn: function () { return CC.prosesNotif(10); }
};

/* ---------- Cek nomor WA terdaftar (Fonnte /validate) ---------- */
CC.A['wa.cek'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var kelas = CC.cekKelas(ctx, p.kelas), siswa = CC.siswaKelas(kelas);
    var nomor = siswa.map(function (x) { return CC.u.hp62(x.No_WA_Ortu); }).filter(CC.u.hpValid);
    if (!nomor.length) return { terdaftar: 0, tidak: 0, kosong: siswa.length };
    var hasil = CC.env.wa.validasi(nomor), ya = {}, tidak = {};
    (hasil.terdaftar || []).forEach(function (h) { ya[h] = 1; });
    (hasil.tidak || []).forEach(function (h) { tidak[h] = 1; });
    CC.env.lock(function () {
      siswa.forEach(function (x) {
        var h = CC.u.hp62(x.No_WA_Ortu), st = ya[h] ? 'Terdaftar' : tidak[h] ? 'Tidak Terdaftar' : (CC.u.hpValid(h) ? x.Status_WA : 'Tidak Terdaftar');
        if (st !== x.Status_WA) CC.env.db.update(CC.T.SISWA, x.ID_Siswa, { Status_WA: st || '' });
      });
      CC.log(ctx, 'Cek nomor WA', CC.kelasInfo(kelas).nama + ' · terdaftar ' + Object.keys(ya).length + ', tidak ' + Object.keys(tidak).length);
    });
    return { terdaftar: Object.keys(ya).length, tidak: Object.keys(tidak).length, kosong: siswa.length - nomor.length };
  }
};

/* Template sekolah (Superadmin/Admin) atau template khusus satu kelas (siapa pun yang memegang kelas itu).
 * p.kelas + p.pakaiSekolah → hapus template kelas, kembali ke template sekolah. */
CC.A['wa.template.simpan'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var kelas = p.kelas ? CC.cekKelas(ctx, p.kelas) : '';
    if (!kelas && ctx.user.peran === 'WK') throw CC.galat('FORBIDDEN', 'Wali kelas hanya dapat mengubah template untuk kelasnya sendiri.');
    if (kelas && p.pakaiSekolah) {
      var kosong = {}; kosong['WA_TEMPLATE__' + kelas] = ''; CC.setelSimpan(kosong);
      CC.log(ctx, 'Template WA kelas', CC.kelasInfo(kelas).nama + ' · kembali ke template sekolah');
      return CC.templateWA(kelas);
    }
    var t = CC.u.bersih(p.template, 1500);
    if (t.length < 20) throw CC.galat('VALIDATION', 'Template terlalu pendek.', { template: 'Minimal 20 karakter' });
    if (t.indexOf('{tautan}') < 0) throw CC.galat('VALIDATION', 'Template wajib memuat {tautan} agar orang tua dapat membuka raport.', { template: 'Tambahkan {tautan}' });
    var set = {}; set[kelas ? 'WA_TEMPLATE__' + kelas : 'WA_TEMPLATE'] = t;
    CC.setelSimpan(set);
    CC.log(ctx, kelas ? 'Template WA kelas' : 'Ubah template WA sekolah', (kelas ? CC.kelasInfo(kelas).nama + ' · ' : '') + t.length + ' karakter');
    return kelas ? CC.templateWA(kelas) : { teks: t, kelas: false };
  }
};

/* ===== Logika_Admin.gs ===== */
/* Logika_Admin.gs — Data induk: siswa, kelas & mapel, pengguna (RBAC + perlindungan Superadmin),
 * tahun ajaran & bulan aktif, reset token orang tua, impor Excel idempoten.
 * Wali Kelas mengelola penuh siswa, kelas, dan mapel — hanya untuk kelas yang ia pegang (kolom Wali_Kelas).
 * Kelas yang dibuat wali kelas otomatis menjadi kelasnya sendiri. Pengguna & tahun ajaran tetap Superadmin/Admin. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

CC.bolehKelas = function (ctx, kelas) { return ctx.user.peran !== 'WK' || CC.kelasWali(ctx.user.email).indexOf(kelas) >= 0; };
CC.wajibKelasSendiri = function (ctx, kelas, pesan) {
  if (!CC.bolehKelas(ctx, kelas)) throw CC.galat('FORBIDDEN', pesan || 'Anda hanya dapat mengelola kelas yang Anda pegang.');
};

CC.A['master.data'] = {
  peran: ['SA', 'AD', 'WK'], fn: function (ctx) {
    var db = CC.env.db, s = CC.setelan(), utama = CC.env.sesi.superadminUtama(), jml = {}, wk = ctx.user.peran === 'WK';
    var milik = {}; if (wk) CC.kelasWali(ctx.user.email).forEach(function (id) { milik[id] = 1; });
    var tampil = function (kelas) { return !wk || !!milik[kelas]; };
    db.all(CC.T.SISWA).forEach(function (x) { if (x.Status_Aktif === 'Aktif') jml[x.Kelas] = (jml[x.Kelas] || 0) + 1; });
    var pengguna = wk ? [] : db.all(CC.T.USER).map(function (u) {
      return { email: u.Email, nama: u.Nama, peran: CC.KODE_PERAN[u.Peran] || '', kelas: CC.kelasWali(u.Email), siswa: String(u.ID_Siswa_Terkait || ''),
        nip: String(u.NIP || ''), status: u.Status || 'Aktif', login: String(u.Login_Terakhir || ''), utama: u.Email === utama };
    });
    if (!wk && utama && !pengguna.some(function (u) { return u.email === utama; }))
      pengguna.unshift({ email: utama, nama: 'Superadmin Utama', peran: 'SA', kelas: [], siswa: '', nip: '', status: 'Aktif', login: '', utama: true });
    return {
      siswa: db.all(CC.T.SISWA).filter(function (x) { return tampil(x.Kelas); }).map(function (x) {
        return { id: x.ID_Siswa, nis: String(x.NIS || ''), nisn: String(x.NISN || ''), nama: x.Nama, jk: x.JK || '', kelas: x.Kelas, ortu: x.Nama_Orang_Tua || '',
          wa: String(x.No_WA_Ortu || ''), email: x.Email_Ortu || '', status: x.Status_Aktif || 'Aktif', statusWa: x.Status_WA || '', optout: x.OptOut === 'YA' };
      }),
      kelas: CC.env.db.all(CC.T.KELAS).filter(function (k) { return tampil(k.ID_Kelas); }).map(function (k) {
        var w = k.Wali_Kelas ? db.get(CC.T.USER, String(k.Wali_Kelas).toLowerCase()) : null;
        return { id: k.ID_Kelas, nama: k.Nama_Kelas, tingkat: String(k.Tingkat || ''), jurusan: k.Jurusan || '', wali: k.Wali_Kelas || '', waliNama: w ? w.Nama : '',
          aktif: k.Aktif !== 'TIDAK', jumlah: jml[k.ID_Kelas] || 0 };
      }),
      mapel: db.all(CC.T.MAPEL).filter(function (m) { return tampil(m.ID_Kelas); }).map(function (m) {
        return { kelas: m.ID_Kelas, id: m.ID_Mapel, nama: m.Nama_Mapel, lengkap: m.Nama_Lengkap || '', kkm: m.KKM, bobot: m.Bobot || 1, urutan: m.Urutan || '' };
      }),
      pengguna: pengguna,
      ta: { ta: s.TAHUN_AJARAN, aktif: s.BULAN_AKTIF, hari: CC.u.json(s.HARI_EFEKTIF, {}), hariDefault: +s.HARI_EFEKTIF_DEFAULT || 22, kkm: +s.KKM_DEFAULT || 75 },
      utama: wk ? '' : utama, bisaAdmin: ctx.user.peran === 'SA', wk: wk,
      // sumber "salin mapel": semua kelas sekolah (hanya nama & jumlah mapel, tanpa data siswa)
      sumberMapel: (function () { var g = db.grup(CC.T.MAPEL, 'ID_Kelas'); return db.all(CC.T.KELAS).filter(function (k) { return (g[k.ID_Kelas] || []).length; })
        .map(function (k) { return { id: k.ID_Kelas, nama: k.Nama_Kelas, mapel: (g[k.ID_Kelas] || []).length }; }); })()
    };
  }
};

/* ---------- Siswa ---------- */
CC.validasiSiswa = function (d, kelasAda) {
  var f = {}, nama = CC.u.bersih(d.Nama, 120), nis = CC.u.bersih(d.NIS, 30).replace(/\s+/g, '');
  if (nama.length < 2) f.Nama = 'Nama wajib diisi';
  if (!/^[0-9A-Za-z.\-]{3,30}$/.test(nis)) f.NIS = 'NIS 3–30 karakter (angka/huruf)';
  if (!kelasAda(d.Kelas)) f.Kelas = 'Kelas tidak dikenal';
  var hp = CC.u.hp62(d.No_WA_Ortu);
  if (hp && !CC.u.hpValid(hp)) f.No_WA_Ortu = 'Nomor WA tidak valid (contoh 0812xxxxxxx)';
  var em = CC.u.bersih(d.Email_Ortu, 120).toLowerCase();
  if (em && !CC.u.emailValid(em)) f.Email_Ortu = 'Email tidak valid';
  var jk = String(d.JK || '').toUpperCase().charAt(0); if (jk && jk !== 'L' && jk !== 'P') f.JK = 'L atau P';
  return { f: f, v: { Nama: nama, NIS: nis, NISN: CC.u.bersih(d.NISN, 20).replace(/\s+/g, ''), JK: jk, Kelas: d.Kelas,
    Nama_Orang_Tua: CC.u.bersih(d.Nama_Orang_Tua, 120), No_WA_Ortu: hp, Email_Ortu: em,
    Status_Aktif: ['Aktif', 'Pindah', 'Lulus'].indexOf(d.Status_Aktif) >= 0 ? d.Status_Aktif : 'Aktif', OptOut: d.OptOut === 'YA' || d.OptOut === true ? 'YA' : '' } };
};
CC.idSiswaBaru = function () {
  var db = CC.env.db, th = CC.u.tanggal().slice(0, 4), maks = 0;
  db.all(CC.T.SISWA).forEach(function (x) { var m = String(x.ID_Siswa).match(/^S-(\d{4})-(\d+)$/); if (m && m[1] === th) maks = Math.max(maks, +m[2]); });
  var id; do { maks++; id = 'S-' + th + '-' + ('00' + maks).slice(-Math.max(3, String(maks).length)); } while (db.get(CC.T.SISWA, id));
  return id;
};
CC.A['master.siswa.simpan'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, d = p.data || {}, lama = d.ID_Siswa ? db.get(CC.T.SISWA, d.ID_Siswa) : null;
    if (d.ID_Siswa && !lama) throw CC.galat('NOT_FOUND', 'Data siswa tidak ditemukan.');
    if (lama) CC.wajibKelasSendiri(ctx, lama.Kelas, 'Siswa ini bukan dari kelas Anda.');
    var cek = CC.validasiSiswa(d, function (k) { return !!db.get(CC.T.KELAS, k); });
    if (!cek.f.Kelas && !CC.bolehKelas(ctx, cek.v.Kelas)) cek.f.Kelas = 'Pilih salah satu kelas yang Anda pegang';
    var dupNis = db.all(CC.T.SISWA).filter(function (x) { return String(x.NIS) === cek.v.NIS && x.ID_Siswa !== d.ID_Siswa; })[0];
    if (dupNis) cek.f.NIS = CC.bolehKelas(ctx, dupNis.Kelas) ? 'NIS sudah dipakai ' + dupNis.Nama : 'NIS sudah dipakai siswa di kelas lain';
    if (Object.keys(cek.f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', cek.f);
    var v = cek.v; v.Diperbarui = CC.u.waktu();
    if (lama) {
      if (CC.u.hp62(lama.No_WA_Ortu) !== v.No_WA_Ortu) { v.Token_Akses = CC.env.acak(28); v.Status_WA = ''; CC.env.sesi.cabut('ortu:' + lama.ID_Siswa); }
      db.update(CC.T.SISWA, lama.ID_Siswa, v);
      CC.log(ctx, 'Ubah siswa', v.Nama + ' (' + v.NIS + ')' + (v.Token_Akses ? ' · nomor WA berganti, token direset' : ''));
      return { id: lama.ID_Siswa };
    }
    v.ID_Siswa = CC.idSiswaBaru(); v.Token_Akses = CC.env.acak(28); v.Status_WA = '';
    db.insert(CC.T.SISWA, [v]);
    CC.log(ctx, 'Tambah siswa', v.Nama + ' (' + v.NIS + ') · ' + v.Kelas);
    return { id: v.ID_Siswa };
  }
};
CC.A['master.siswa.hapus'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, x = db.get(CC.T.SISWA, p.id);
    if (!x) throw CC.galat('NOT_FOUND', 'Data siswa tidak ditemukan.');
    CC.wajibKelasSendiri(ctx, x.Kelas, 'Siswa ini bukan dari kelas Anda.');
    if ((db.grup(CC.T.NILAI, 'ID_Siswa')[x.ID_Siswa] || []).length || (db.grup(CC.T.ABSEN, 'ID_Siswa')[x.ID_Siswa] || []).length)
      throw CC.galat('VALIDATION', 'Siswa ini sudah memiliki nilai/raport, jadi tidak dapat dihapus. Ubah statusnya menjadi Pindah atau Lulus.');
    db.remove(CC.T.SISWA, x.ID_Siswa);
    CC.env.sesi.cabut('ortu:' + x.ID_Siswa);
    CC.log(ctx, 'Hapus siswa', x.Nama + ' (' + x.NIS + ')');
    return true;
  }
};
/* Impor idempoten: upsert berdasarkan NIS, pindai dulu (dryRun) sebelum menulis. */
CC.A['master.siswa.impor'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, kelasNama = {}, res = { tambah: 0, ubah: 0, lewati: 0, salah: [] }, nisLama = {}, lihat = {};
    var milik = ctx.user.peran === 'WK' ? CC.kelasWali(ctx.user.email) : null;
    var bawaan = p.kelas && db.get(CC.T.KELAS, p.kelas) ? p.kelas : (milik && milik.length === 1 ? milik[0] : '');   // kolom Kelas kosong → kelas ini
    db.all(CC.T.KELAS).forEach(function (k) { kelasNama[String(k.ID_Kelas).toLowerCase()] = k.ID_Kelas; kelasNama[String(k.Nama_Kelas).toLowerCase()] = k.ID_Kelas; });
    db.all(CC.T.SISWA).forEach(function (x) { nisLama[String(x.NIS)] = x; });
    (p.baris || []).slice(0, 3000).forEach(function (b, i) {
      b.Kelas = String(b.Kelas || '').trim() ? (kelasNama[String(b.Kelas).trim().toLowerCase()] || b.Kelas) : bawaan;
      var cek = CC.validasiSiswa(b, function (k) { return !!db.get(CC.T.KELAS, k); });
      if (!cek.f.Kelas && !CC.bolehKelas(ctx, cek.v.Kelas)) cek.f.Kelas = 'bukan kelas yang Anda pegang';
      if (!cek.f.NIS && nisLama[cek.v.NIS] && !CC.bolehKelas(ctx, nisLama[cek.v.NIS].Kelas)) cek.f.NIS = 'sudah dipakai siswa di kelas lain';
      if (Object.keys(cek.f).length) { res.salah.push({ baris: i + 2, pesan: Object.keys(cek.f).map(function (k) { return k + ': ' + cek.f[k]; }).join('; ') }); return; }
      var v = cek.v;
      if (lihat[v.NIS]) { res.lewati++; return; } lihat[v.NIS] = 1;
      var lama = nisLama[v.NIS];
      if (lama) {
        var beda = ['Nama', 'NISN', 'JK', 'Kelas', 'Nama_Orang_Tua', 'No_WA_Ortu', 'Email_Ortu'].some(function (k) { return v[k] && String(lama[k] || '') !== String(v[k]); });
        if (!beda) { res.lewati++; return; }
        res.ubah++;
        if (!p.dryRun) {
          var patch = { Diperbarui: CC.u.waktu() };
          ['Nama', 'NISN', 'JK', 'Kelas', 'Nama_Orang_Tua', 'No_WA_Ortu', 'Email_Ortu'].forEach(function (k) { if (v[k]) patch[k] = v[k]; });
          if (patch.No_WA_Ortu && CC.u.hp62(lama.No_WA_Ortu) !== patch.No_WA_Ortu) { patch.Token_Akses = CC.env.acak(28); patch.Status_WA = ''; }
          db.update(CC.T.SISWA, lama.ID_Siswa, patch);
        }
      } else {
        res.tambah++;
        if (!p.dryRun) { v.ID_Siswa = CC.idSiswaBaru(); v.Token_Akses = CC.env.acak(28); v.Status_WA = ''; v.Diperbarui = CC.u.waktu(); db.insert(CC.T.SISWA, [v]); }
      }
    });
    if (!p.dryRun) CC.log(ctx, 'Impor siswa', 'tambah ' + res.tambah + ', ubah ' + res.ubah + ', lewati ' + res.lewati + ', salah ' + res.salah.length);
    res.salah = res.salah.slice(0, 100);
    return res;
  }
};
CC.A['master.token.reset'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var x = CC.cekSiswa(ctx, p.s);
    var tok = CC.env.acak(28);
    CC.env.db.update(CC.T.SISWA, x.ID_Siswa, { Token_Akses: tok, Diperbarui: CC.u.waktu() });
    CC.env.sesi.cabut('ortu:' + x.ID_Siswa);
    CC.log(ctx, 'Reset token orang tua', x.Nama);
    return { url: CC.tautanOrtu(tok) };
  }
};

/* ---------- Kelas & Mapel ---------- */
CC.sinkronWali = function (emails) {   // Kelas_Diampu di Pengguna mengikuti kolom Wali_Kelas di sheet Kelas
  var db = CC.env.db;
  emails.forEach(function (e) {
    e = String(e || '').toLowerCase(); if (!e || !db.get(CC.T.USER, e)) return;
    var nama = CC.kelasWali(e).map(function (id) { var k = db.get(CC.T.KELAS, id); return k ? k.Nama_Kelas : id; }).join(', ');
    db.update(CC.T.USER, e, { Kelas_Diampu: nama });
  });
};
CC.A['master.kelas.simpan'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, d = p.data || {}, f = {}, nama = CC.u.bersih(d.Nama_Kelas, 40), wk = ctx.user.peran === 'WK';
    if (d.ID_Kelas) { if (!db.get(CC.T.KELAS, d.ID_Kelas)) throw CC.galat('NOT_FOUND', 'Kelas tidak ditemukan.'); CC.wajibKelasSendiri(ctx, d.ID_Kelas, 'Anda hanya dapat mengubah kelas yang Anda pegang.'); }
    var id = d.ID_Kelas || nama.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (nama.length < 2) f.Nama_Kelas = 'Nama kelas wajib diisi';
    var kembar = db.all(CC.T.KELAS).filter(function (k) { return k.ID_Kelas !== d.ID_Kelas && (k.ID_Kelas === id || String(k.Nama_Kelas).replace(/\s+/g, ' ').trim().toLowerCase() === nama.replace(/\s+/g, ' ').toLowerCase()); })[0];
    if (!f.Nama_Kelas && kembar) { var wk2 = kembar.Wali_Kelas ? db.get(CC.T.USER, String(kembar.Wali_Kelas).toLowerCase()) : null; f.Nama_Kelas = 'Kelas ' + kembar.Nama_Kelas + ' sudah ada' + (wk2 ? ' (wali: ' + wk2.Nama + ')' : ''); }
    var wali = wk ? ctx.user.email : CC.u.bersih(d.Wali_Kelas, 120).toLowerCase();   // kelas buatan wali kelas = kelasnya sendiri
    if (wali && !wk) { var w = db.get(CC.T.USER, wali); if (!w || w.Peran !== 'Wali Kelas') f.Wali_Kelas = 'Daftarkan dulu email ini sebagai pengguna Wali Kelas'; }
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    var lama = db.get(CC.T.KELAS, id), waliLama = lama ? String(lama.Wali_Kelas || '').toLowerCase() : '';
    var v = { Nama_Kelas: nama, Tingkat: CC.u.bersih(d.Tingkat, 10), Jurusan: CC.u.bersih(d.Jurusan, 60), Wali_Kelas: wali, Aktif: d.Aktif === false ? 'TIDAK' : 'YA' };
    if (lama) db.update(CC.T.KELAS, id, v); else { v.ID_Kelas = id; db.insert(CC.T.KELAS, [v]); }
    CC.sinkronWali([wali, waliLama]);
    CC.log(ctx, lama ? 'Ubah kelas' : 'Tambah kelas', nama + (wali ? ' · wali ' + wali : ''));
    return { id: id };
  }
};
CC.A['master.kelas.hapus'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, k = db.get(CC.T.KELAS, p.id);
    if (!k) throw CC.galat('NOT_FOUND', 'Kelas tidak ditemukan.');
    CC.wajibKelasSendiri(ctx, k.ID_Kelas, 'Anda hanya dapat menghapus kelas yang Anda pegang.');
    if ((db.grup(CC.T.SISWA, 'Kelas')[k.ID_Kelas] || []).length) throw CC.galat('VALIDATION', 'Kelas masih memiliki siswa. Pindahkan siswa terlebih dahulu.');
    (db.grup(CC.T.MAPEL, 'ID_Kelas')[k.ID_Kelas] || []).slice().forEach(function (m) { db.remove(CC.T.MAPEL, m.ID_Kelas + '|' + m.ID_Mapel); });
    db.remove(CC.T.KELAS, k.ID_Kelas);
    CC.sinkronWali([k.Wali_Kelas]);
    CC.log(ctx, 'Hapus kelas', k.Nama_Kelas);
    return true;
  }
};
CC.A['master.mapel.simpan'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, d = p.data || {}, f = {};
    if (!db.get(CC.T.KELAS, d.ID_Kelas)) f.ID_Kelas = 'Kelas tidak dikenal';
    else CC.wajibKelasSendiri(ctx, d.ID_Kelas);
    var id = String(d.ID_Mapel || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (!id) f.ID_Mapel = 'Kode mapel wajib (huruf/angka, maks. 10)';
    var nama = CC.u.bersih(d.Nama_Mapel, 40); if (!nama) f.Nama_Mapel = 'Nama singkat wajib diisi';
    var kkm = CC.u.angka(d.KKM); if (kkm === null || kkm < 0 || kkm > 100) f.KKM = 'KKM 0–100';
    var bobot = CC.u.angka(d.Bobot); if (bobot === null) bobot = 1; if (bobot <= 0 || bobot > 10) f.Bobot = 'Bobot 0,1–10';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    var key = d.ID_Kelas + '|' + id, v = { Nama_Mapel: nama, Nama_Lengkap: CC.u.bersih(d.Nama_Lengkap, 120) || nama, KKM: kkm, Bobot: bobot, Urutan: CC.u.angka(d.Urutan) || '' };
    if (db.get(CC.T.MAPEL, key)) db.update(CC.T.MAPEL, key, v);
    else { v.ID_Kelas = d.ID_Kelas; v.ID_Mapel = id; if (!v.Urutan) v.Urutan = (db.grup(CC.T.MAPEL, 'ID_Kelas')[d.ID_Kelas] || []).length + 1; db.insert(CC.T.MAPEL, [v]); }
    CC.log(ctx, 'Simpan mapel', d.ID_Kelas + ' · ' + id + ' ' + nama + ' · KKM ' + kkm);
    return { id: id };
  }
};
CC.A['master.mapel.hapus'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, key = p.kelas + '|' + p.id;
    CC.wajibKelasSendiri(ctx, p.kelas);
    if (!db.get(CC.T.MAPEL, key)) throw CC.galat('NOT_FOUND', 'Mapel tidak ditemukan.');
    var ids = {}; CC.siswaKelas(p.kelas, true).forEach(function (x) { ids[x.ID_Siswa] = 1; });
    var dipakai = db.all(CC.T.NILAI).some(function (n) { return ids[n.ID_Siswa] && n.ID_Mapel === p.id && n.Nilai !== ''; });
    if (dipakai) throw CC.galat('VALIDATION', 'Mapel ini sudah memiliki nilai di kelas tersebut, jadi tidak dapat dihapus.');
    db.remove(CC.T.MAPEL, key);
    CC.log(ctx, 'Hapus mapel', p.kelas + ' · ' + p.id);
    return true;
  }
};
CC.A['master.mapel.salin'] = {
  peran: ['SA', 'AD', 'WK'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, n = 0;
    if (!db.get(CC.T.KELAS, p.ke)) throw CC.galat('NOT_FOUND', 'Kelas tujuan tidak ditemukan.');
    if (!db.get(CC.T.KELAS, p.dari)) throw CC.galat('NOT_FOUND', 'Kelas sumber tidak ditemukan.');
    CC.wajibKelasSendiri(ctx, p.ke);                                          // sumber boleh kelas mana pun (hanya daftar mapel)
    (db.grup(CC.T.MAPEL, 'ID_Kelas')[p.dari] || []).slice().forEach(function (m) {
      if (db.get(CC.T.MAPEL, p.ke + '|' + m.ID_Mapel)) return;
      db.insert(CC.T.MAPEL, [{ ID_Kelas: p.ke, ID_Mapel: m.ID_Mapel, Nama_Mapel: m.Nama_Mapel, Nama_Lengkap: m.Nama_Lengkap, KKM: m.KKM, Bobot: m.Bobot, Urutan: m.Urutan }]);
      n++;
    });
    CC.log(ctx, 'Salin mapel', p.dari + ' → ' + p.ke + ' · ' + n + ' mapel');
    return { disalin: n };
  }
};

/* ---------- Pengguna (Admin tidak dapat mengelola Superadmin/Admin; Superadmin utama terlindungi) ---------- */
CC.jumlahSAAktif = function (kecuali) {
  var n = CC.env.sesi.superadminUtama() ? 1 : 0;
  CC.env.db.all(CC.T.USER).forEach(function (u) { if (u.Peran === 'Superadmin' && u.Status === 'Aktif' && u.Email !== kecuali && u.Email !== CC.env.sesi.superadminUtama()) n++; });
  return n;
};
CC.A['master.pengguna.simpan'] = {
  peran: ['SA', 'AD'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, d = p.data || {}, me = ctx.user, f = {}, utama = CC.env.sesi.superadminUtama();
    var email = CC.u.bersih(d.Email, 120).toLowerCase(), peran = CC.PERAN[d.Peran] ? d.Peran : '', lama = db.get(CC.T.USER, email);
    if (!CC.u.emailValid(email)) f.Email = 'Email Google tidak valid';
    if (!peran) f.Peran = 'Pilih peran';
    if (CC.u.bersih(d.Nama, 120).length < 2) f.Nama = 'Nama wajib diisi';
    if (d.baru && lama) f.Email = 'Email ini sudah terdaftar';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    var lamaPeran = lama ? CC.KODE_PERAN[lama.Peran] : '';
    if (me.peran === 'AD' && (['SA', 'AD'].indexOf(peran) >= 0 || ['SA', 'AD'].indexOf(lamaPeran) >= 0))
      throw CC.galat('FORBIDDEN', 'Admin tidak dapat mengelola akun Superadmin atau Admin.');
    var status = d.Status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
    if (email === utama && (peran !== 'SA' || status !== 'Aktif')) throw CC.galat('FORBIDDEN', 'Superadmin utama (pemilik skrip) tidak dapat diturunkan atau dinonaktifkan.');
    if (lamaPeran === 'SA' && (peran !== 'SA' || status !== 'Aktif') && CC.jumlahSAAktif(email) < 1)
      throw CC.galat('FORBIDDEN', 'Harus selalu ada minimal 1 Superadmin aktif.');
    var siswa = '';
    if (peran === 'OT') {
      siswa = String(d.ID_Siswa_Terkait || '').split(/[,;\s]+/).filter(String);
      var salahS = siswa.filter(function (x) { return !db.get(CC.T.SISWA, x); });
      if (!siswa.length || salahS.length) throw CC.galat('VALIDATION', 'Pilih siswa yang terhubung.', { ID_Siswa_Terkait: salahS.length ? 'Tidak dikenal: ' + salahS.join(', ') : 'Wajib untuk orang tua' });
      siswa = siswa.join(',');
    }
    var v = { Nama: CC.u.bersih(d.Nama, 120), Peran: CC.PERAN[peran], NIP: CC.u.bersih(d.NIP, 30), ID_Siswa_Terkait: siswa, Status: status };
    if (lama) db.update(CC.T.USER, email, v);
    else { v.Email = email; v.Dibuat = CC.u.waktu(); v.Login_Terakhir = ''; v.Kelas_Diampu = ''; db.insert(CC.T.USER, [v]); }
    var terdampak = [email];
    if (peran === 'WK' || lamaPeran === 'WK') {
      var pilih = peran === 'WK' ? (d.Kelas || []) : [];
      db.all(CC.T.KELAS).forEach(function (k) {
        var wali = String(k.Wali_Kelas || '').toLowerCase(), mau = pilih.indexOf(k.ID_Kelas) >= 0;
        if (mau && wali !== email) { if (wali) terdampak.push(wali); db.update(CC.T.KELAS, k.ID_Kelas, { Wali_Kelas: email }); }
        if (!mau && wali === email) db.update(CC.T.KELAS, k.ID_Kelas, { Wali_Kelas: '' });
      });
    }
    CC.sinkronWali(terdampak.filter(function (e) { return e !== me.email; }));
    if (email !== me.email) CC.env.sesi.cabut(email);
    CC.log(ctx, lama ? 'Ubah pengguna' : 'Tambah pengguna', email + ' · ' + CC.PERAN[peran] + ' · ' + status);
    return { email: email };
  }
};
CC.A['master.pengguna.hapus'] = {
  peran: ['SA', 'AD'], tulis: true, fn: function (ctx, p) {
    var db = CC.env.db, email = String(p.email || '').toLowerCase(), u = db.get(CC.T.USER, email);
    if (!u) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
    var peran = CC.KODE_PERAN[u.Peran];
    if (email === CC.env.sesi.superadminUtama()) throw CC.galat('FORBIDDEN', 'Superadmin utama tidak dapat dihapus.');
    if (email === ctx.user.email) throw CC.galat('FORBIDDEN', 'Anda tidak dapat menghapus akun Anda sendiri.');
    if (ctx.user.peran === 'AD' && (peran === 'SA' || peran === 'AD')) throw CC.galat('FORBIDDEN', 'Admin tidak dapat menghapus akun Superadmin atau Admin.');
    if (peran === 'SA' && CC.jumlahSAAktif(email) < 1) throw CC.galat('FORBIDDEN', 'Harus selalu ada minimal 1 Superadmin aktif.');
    db.all(CC.T.KELAS).forEach(function (k) { if (String(k.Wali_Kelas || '').toLowerCase() === email) db.update(CC.T.KELAS, k.ID_Kelas, { Wali_Kelas: '' }); });
    db.remove(CC.T.USER, email);
    CC.env.sesi.cabut(email);
    CC.log(ctx, 'Hapus pengguna', email + ' · ' + u.Peran);
    return true;
  }
};
CC.A['master.pengguna.impor'] = {
  peran: ['SA', 'AD'], tulis: true, fn: function (ctx, p) {
    var res = { tambah: 0, ubah: 0, lewati: 0, salah: [] }, db = CC.env.db, kelasNama = {};
    db.all(CC.T.KELAS).forEach(function (k) { kelasNama[String(k.Nama_Kelas).toLowerCase()] = k.ID_Kelas; kelasNama[String(k.ID_Kelas).toLowerCase()] = k.ID_Kelas; });
    (p.baris || []).slice(0, 1000).forEach(function (b, i) {
      var peran = CC.KODE_PERAN[String(b.Peran || '').trim()] || String(b.Peran || '').trim().toUpperCase();
      var kelas = String(b.Kelas || '').split(/[,;]+/).map(function (x) { return kelasNama[x.trim().toLowerCase()]; }).filter(Boolean);
      var email = String(b.Email || '').trim().toLowerCase(), ada = db.get(CC.T.USER, email);
      if (p.dryRun) {
        if (!CC.u.emailValid(email) || !CC.PERAN[peran]) res.salah.push({ baris: i + 2, pesan: 'Email/peran tidak valid' }); else if (ada) res.ubah++; else res.tambah++;
        return;
      }
      try { CC.A['master.pengguna.simpan'].fn(ctx, { data: { Email: email, Nama: b.Nama, Peran: peran, NIP: b.NIP, Kelas: kelas, ID_Siswa_Terkait: b.ID_Siswa_Terkait, Status: b.Status } }); if (ada) res.ubah++; else res.tambah++; }
      catch (e) { res.salah.push({ baris: i + 2, pesan: e.message + (e.fields ? ' ' + JSON.stringify(e.fields) : '') }); }
    });
    return res;
  }
};

/* ---------- Tahun ajaran, bulan aktif, hari efektif ---------- */
CC.A['master.ta.simpan'] = {
  peran: ['SA', 'AD'], tulis: true, fn: function (ctx, p) {
    var f = {}, ta = String(p.ta || ''), aktif = String(p.aktif || '');
    if (!/^\d{4}\/\d{4}$/.test(ta) || +ta.slice(5) !== +ta.slice(0, 4) + 1) f.ta = 'Format 2026/2027';
    if (!CC.u.validBulan(aktif)) f.aktif = 'Pilih bulan aktif';
    else if (CC.u.taDari(aktif) !== ta) f.aktif = 'Bulan aktif harus berada di tahun ajaran ' + ta;
    var hari = {}; Object.keys(p.hari || {}).forEach(function (b) { var n = Math.round(CC.u.angka(p.hari[b]) || 0); if (CC.u.validBulan(b) && n > 0 && n <= 31) hari[b] = n; });
    var def = Math.round(CC.u.angka(p.hariDefault) || 22); if (def < 1 || def > 31) f.hariDefault = '1–31';
    var kkm = CC.u.angka(p.kkm); if (kkm === null || kkm < 0 || kkm > 100) f.kkm = 'KKM 0–100';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    CC.setelSimpan({ TAHUN_AJARAN: ta, BULAN_AKTIF: aktif, HARI_EFEKTIF: JSON.stringify(hari), HARI_EFEKTIF_DEFAULT: def, KKM_DEFAULT: kkm });
    CC.log(ctx, 'Atur tahun ajaran', ta + ' · bulan aktif ' + CC.u.labelBulan(aktif));
    return true;
  }
};

/* ===== Logika_Sistem.gs ===== */
/* Logika_Sistem.gs — Panel Superadmin: WhatsApp Gateway, identitas sekolah, keamanan, kunci raport,
 * backup & restore, log aktivitas, migrasi data, template raport (HTML/Google Docs), slip thermal. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};
CC.A = CC.A || {};

CC.A['sistem.info'] = {
  peran: ['SA'], fn: function (ctx) {
    var s = CC.setelan(), db = CC.env.db, nama = {};
    db.all(CC.T.KELAS).forEach(function (k) { nama[k.ID_Kelas] = k.Nama_Kelas; });
    var identitas = {};
    ['NAMA_SEKOLAH', 'SUBJUDUL', 'YAYASAN', 'ALAMAT', 'TELEPON', 'KOTA', 'KEPALA_SEKOLAH', 'NIP_KEPSEK', 'APP_URL', 'TANGGAL_TERBIT', 'PREDIKAT', 'KATEGORI', 'SARAN_CATATAN', 'PERINGKAT_ORTU']
      .forEach(function (k) { identitas[k] = s[k]; });
    return {
      wa: CC.env.rahasia.info(),
      notif: { WA_AKTIF: s.WA_AKTIF, EMAIL_CADANGAN: s.EMAIL_CADANGAN, WA_BATCH: s.WA_BATCH, WA_JEDA: s.WA_JEDA },
      identitas: identitas, logo: !!s.LOGO_FILE_ID, ttd: !!s.TTD_KEPSEK_FILE_ID,
      keamanan: CC.env.sesi.info(),
      kunci: db.all(CC.T.TERBIT).filter(function (r) { return r.Status === 'Terbit'; })
        .sort(function (a, b) { return a.Bulan < b.Bulan ? 1 : a.Bulan > b.Bulan ? -1 : String(nama[a.ID_Kelas]).localeCompare(String(nama[b.ID_Kelas])); })
        .map(function (r) { return { kelas: r.ID_Kelas, nama: nama[r.ID_Kelas] || r.ID_Kelas, bulan: r.Bulan, label: CC.u.labelBulan(r.Bulan), waktu: String(r.Waktu_Terbit || ''), oleh: r.Diterbitkan_Oleh }; }),
      backup: { jadwal: s.BACKUP_JADWAL, terakhir: s.BACKUP_TERAKHIR },
      template: { engine: s.RAPOR_ENGINE, docId: s.DOC_TEMPLATE_ID },
      slip: { kertas: s.SLIP_KERTAS, template: s.SLIP_TEMPLATE || CC.SLIP_BAWAAN, bawaan: CC.SLIP_BAWAAN },
      versi: CC.VERSI, demo: !!CC.env.demo
    };
  }
};

/* ---------- WhatsApp Gateway (rahasia hanya ke Script Properties, ditampilkan tersamar) ---------- */
CC.A['sistem.wa.simpan'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var f = {}, prov = String(p.provider || 'Fonnte'), sender = CC.u.hp62(p.sender);
    if (['Fonnte'].indexOf(prov) < 0) f.provider = 'Penyedia belum didukung';
    if (sender && !CC.u.hpValid(sender)) f.sender = 'Nomor pengirim tidak valid';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    CC.env.rahasia.simpan({ WA_PROVIDER: prov, WA_SENDER: sender, FONNTE_TOKEN: p.apiKey });   // kosong = tidak berubah, __HAPUS__ = hapus
    var set = {};
    if (p.WA_AKTIF !== undefined) set.WA_AKTIF = p.WA_AKTIF ? 'YA' : 'TIDAK';
    if (p.EMAIL_CADANGAN !== undefined) set.EMAIL_CADANGAN = p.EMAIL_CADANGAN ? 'YA' : 'TIDAK';
    if (p.WA_BATCH) set.WA_BATCH = Math.min(50, Math.max(5, Math.round(+p.WA_BATCH) || 20));
    if (p.WA_JEDA && /^\d+(-\d+)?$/.test(p.WA_JEDA)) set.WA_JEDA = p.WA_JEDA;
    if (Object.keys(set).length) CC.setelSimpan(set);
    CC.log(ctx, 'Ubah WhatsApp Gateway', prov + (p.apiKey ? ' · API key diganti' : '') + (sender ? ' · pengirim ' + CC.u.samarHp(sender) : ''));
    return CC.env.rahasia.info();
  }
};
CC.A['sistem.wa.uji'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var hp = CC.u.hp62(p.nomor);
    if (!CC.u.hpValid(hp)) throw CC.galat('VALIDATION', 'Nomor tujuan uji tidak valid.', { nomor: 'Contoh 0812xxxxxxx' });
    var r = CC.env.wa.uji(hp, 'Uji kirim ' + CC.APP + ' — ' + CC.setel('NAMA_SEKOLAH') + ' (' + CC.u.waktu() + ' WIB). Gateway WhatsApp terhubung.');
    CC.env.lock(function () { CC.log(ctx, 'Uji kirim WA', CC.u.samarHp(hp) + ' · ' + (r.ok ? 'berhasil' : 'gagal: ' + r.pesan)); });
    return r;
  }
};

/* ---------- Identitas sekolah, logo & tanda tangan ---------- */
CC.A['sistem.identitas.simpan'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var d = p.data || {}, set = {}, f = {};
    ['NAMA_SEKOLAH', 'SUBJUDUL', 'YAYASAN', 'ALAMAT', 'TELEPON', 'KOTA', 'KEPALA_SEKOLAH', 'NIP_KEPSEK', 'TANGGAL_TERBIT', 'PREDIKAT', 'KATEGORI', 'SARAN_CATATAN']
      .forEach(function (k) { if (d[k] !== undefined) set[k] = CC.u.bersih(d[k], 600); });
    if (d.PERINGKAT_ORTU !== undefined) set.PERINGKAT_ORTU = d.PERINGKAT_ORTU === true || d.PERINGKAT_ORTU === 'YA' ? 'YA' : 'TIDAK';
    if (d.APP_URL !== undefined) {
      var url = CC.u.bersih(d.APP_URL, 300).replace(/[#?].*$/, '').replace(/\/+$/, '');
      if (url && !/^https:\/\/[^\s]+$/.test(url)) f.APP_URL = 'Alamat harus diawali https://'; else set.APP_URL = url;
    }
    if (set.NAMA_SEKOLAH !== undefined && set.NAMA_SEKOLAH.length < 3) f.NAMA_SEKOLAH = 'Wajib diisi';
    if (set.PREDIKAT !== undefined && !CC.ambang(set.PREDIKAT).length) f.PREDIKAT = 'Format A:86,B+:81,…';
    if (set.KATEGORI !== undefined && !CC.ambang(set.KATEGORI).length) f.KATEGORI = 'Format Sangat Baik:86,Baik:76,…';
    if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    ['logo', 'ttd'].forEach(function (jenis) {
      var v = p[jenis]; if (v === undefined) return;
      var kunci = jenis === 'logo' ? 'LOGO_FILE_ID' : 'TTD_KEPSEK_FILE_ID';
      if (v === '') { set[kunci] = ''; return; }
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(v) || v.length > 400000) throw CC.galat('VALIDATION', 'Gambar harus PNG/JPG maks. ±300 KB.');
      set[kunci] = CC.env.aset.simpan(jenis, v, CC.setel(kunci));   // Drive, di luar lock
    });
    CC.env.lock(function () { CC.setelSimpan(set); CC.log(ctx, 'Ubah identitas sekolah', Object.keys(set).join(', ')); });
    return true;
  }
};

/* ---------- Keamanan ---------- */
CC.A['sistem.keamanan.simpan'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var cid = CC.u.bersih(p.googleClientId, 200);
    if (cid && !/\.apps\.googleusercontent\.com$/.test(cid)) throw CC.galat('VALIDATION', 'Client ID harus berakhiran .apps.googleusercontent.com', { googleClientId: 'Format tidak dikenal' });
    CC.env.rahasia.simpan({ GOOGLE_CLIENT_ID: cid || '__HAPUS__' });
    CC.log(ctx, 'Ubah Google Client ID', cid ? 'diatur' : 'dihapus');
    return CC.env.sesi.info();
  }
};
CC.A['sistem.sesi.rotasi'] = {
  peran: ['SA'], tulis: true, fn: function (ctx) { CC.env.sesi.rotasi(); CC.log(ctx, 'Rotasi kunci sesi', 'Semua pengguna harus masuk ulang'); return true; }
};
CC.A['sistem.darurat.ganti'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var baru = String(p.sandi || '');
    if (baru.length < 12 || !/\d/.test(baru) || !/[A-Za-z]/.test(baru)) throw CC.galat('VALIDATION', 'Sandi minimal 12 karakter, berisi huruf dan angka.', { sandi: 'Min. 12 karakter huruf+angka' });
    CC.env.sesi.gantiDarurat(baru);
    CC.log(ctx, 'Ganti sandi akses darurat', 'Sesi darurat lama dicabut');
    return true;
  }
};

/* ---------- Backup & restore ---------- */
CC.A['sistem.backup.list'] = { peran: ['SA'], fn: function () { return CC.env.backup.daftar(); } };
CC.A['sistem.backup.buat'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx) {
    var b = CC.env.backup.buat('Manual');
    CC.env.lock(function () { CC.setelSimpan({ BACKUP_TERAKHIR: CC.u.waktu() }); CC.log(ctx, 'Backup manual', b.nama); });
    return b;
  }
};
CC.A['sistem.backup.pulihkan'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    if (String(p.konfirmasi || '') !== 'PULIHKAN') throw CC.galat('VALIDATION', 'Ketik PULIHKAN untuk konfirmasi.', { konfirmasi: 'Ketik PULIHKAN' });
    var r = CC.env.backup.pulihkan(String(p.id || ''));
    CC.env.lock(function () { CC.log(ctx, 'Restore data', r.nama + ' · cadangan pengaman: ' + r.pengaman); });
    return r;
  }
};
CC.A['sistem.backup.jadwal'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var j = ['harian', 'mingguan', 'mati'].indexOf(p.jadwal) >= 0 ? p.jadwal : 'mingguan';
    CC.setelSimpan({ BACKUP_JADWAL: j });
    if (CC.env.backup.jadwal) CC.env.backup.jadwal(j);
    CC.log(ctx, 'Jadwal backup', j);
    return j;
  }
};

/* ---------- Log aktivitas ---------- */
CC.A['sistem.log'] = {
  peran: ['SA'], fn: function (ctx, p) {
    var q = String(p.q || '').toLowerCase(), aksi = String(p.aksi || ''), dari = String(p.dari || ''), sampai = String(p.sampai || '');
    var rows = CC.env.db.tail(CC.T.LOGA, 5000).reverse().filter(function (r) {
      var w = String(r.Waktu || '');
      if (dari && w.slice(0, 10) < dari) return false;
      if (sampai && w.slice(0, 10) > sampai) return false;
      if (aksi && r.Aksi !== aksi) return false;
      if (q && (String(r.Email) + ' ' + r.Detail + ' ' + r.Alasan + ' ' + r.Aksi).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var aksiAda = {}; rows.forEach(function (r) { aksiAda[r.Aksi] = 1; });
    return { total: rows.length, rows: rows.slice(0, 1000).map(function (r) { return { waktu: String(r.Waktu), email: r.Email, peran: r.Peran, aksi: r.Aksi, detail: r.Detail, alasan: r.Alasan }; }), aksi: Object.keys(aksiAda).sort() };
  }
};

/* ---------- Migrasi & pemeliharaan database ---------- */
CC.A['sistem.migrasi.pindai'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) { return CC.env.migrasi.jalankan(String(p.sumber || ''), p.tabel || null, true); }
};
CC.A['sistem.migrasi.impor'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var r = CC.env.migrasi.jalankan(String(p.sumber || ''), p.tabel || null, false);
    CC.env.lock(function () { CC.log(ctx, 'Migrasi data', JSON.stringify(r.ringkas)); });
    return r;
  }
};
CC.A['sistem.skema.periksa'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx) {
    var r = CC.env.migrasi.skema();
    CC.env.lock(function () { CC.log(ctx, 'Periksa struktur database', r.ringkas); });
    return r;
  }
};
CC.A['sistem.rapikan'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx) {
    var r = CC.env.migrasi.rapikan();
    CC.env.lock(function () { CC.log(ctx, 'Rapikan database', r.ringkas); });
    return r;
  }
};
CC.A['sistem.cache.bersihkan'] = {
  peran: ['SA'], tulis: true, fn: function (ctx) { CC.env.bersihkanCache(); CC.log(ctx, 'Bersihkan cache', 'Data dibaca ulang dari Sheets'); return true; }
};

/* ---------- Template raport (mesin PDF) & slip thermal ---------- */
CC.A['sistem.template.simpan'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var engine = p.engine === 'docs' ? 'docs' : 'html', id = CC.u.bersih(p.docId, 120).replace(/^.*\/d\/([A-Za-z0-9_-]+).*$/, '$1');
    if (engine === 'docs' && !/^[A-Za-z0-9_-]{20,}$/.test(id)) throw CC.galat('VALIDATION', 'Isi ID/tautan Google Docs template.', { docId: 'ID tidak valid' });
    CC.setelSimpan({ RAPOR_ENGINE: engine, DOC_TEMPLATE_ID: id });
    CC.log(ctx, 'Ubah mesin raport', engine + (id ? ' · ' + id : ''));
    return { engine: engine, docId: id };
  }
};
CC.A['sistem.template.pindai'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx, p) {
    var id = String(p.docId || '').replace(/^.*\/d\/([A-Za-z0-9_-]+).*$/, '$1');
    return CC.env.doc.pindai(id);
  }
};
CC.A['sistem.template.contoh'] = {
  peran: ['SA'], tulis: true, kunciSendiri: true, fn: function (ctx) {
    var r = CC.env.doc.buatContoh();
    CC.env.lock(function () { CC.log(ctx, 'Buat template Docs contoh', r.id); });
    return r;
  }
};
CC.A['sistem.slip.simpan'] = {
  peran: ['SA'], tulis: true, fn: function (ctx, p) {
    var t = String(p.template || '').slice(0, 4000), k = p.kertas === '80' ? '80' : '58';
    CC.setelSimpan({ SLIP_TEMPLATE: t.trim() === CC.SLIP_BAWAAN.trim() ? '' : t, SLIP_KERTAS: k });
    CC.log(ctx, 'Ubah template slip thermal', k + ' mm · ' + t.length + ' karakter');
    return true;
  }
};

/* ===== Seed.gs ===== */
/* Seed.gs — Data contoh untuk uji coba (UAT kelas XII RPL) dan mode demo.
 * Server: jalankan isiDataContoh() dari editor. Tidak menimpa data bila tabel Siswa sudah berisi. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

CC.seed = function (opsi) {
  opsi = opsi || {};
  var db = CC.env.db;
  if (db.all(CC.T.SISWA).length && !opsi.paksa) return { dilewati: true, pesan: 'Tabel Siswa sudah berisi data; data contoh tidak dimuat.' };
  var t = 20261208; function rnd() { t |= 0; t = t + 0x6D2B79F5 | 0; var r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }
  function antara(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  var dom = '@smkbintangtimur.sch.id', now = CC.u.waktu();

  var pengguna = [
    ['jhonatan.sitorus' + dom, 'Jhonatan Sitorus, S.Kom', 'Superadmin', '', '198501102010011003', 'Aktif'],
    ['rina.damayanti' + dom, 'Rina Damayanti, S.Pd', 'Admin', '', '198704222011012004', 'Aktif'],
    ['rina.kartika' + dom, 'Rina Kartika, S.Kom', 'Wali Kelas', '', '198903142015042002', 'Aktif'],
    ['budi.santoso' + dom, 'Budi Santoso, S.T', 'Wali Kelas', '', '198011052008011007', 'Aktif'],
    ['maria.lubis' + dom, 'Maria Lubis, S.Pd', 'Wali Kelas', '', '199002182019032011', 'Aktif'],
    ['dewi.anggraini' + dom, 'Dewi Anggraini, S.Pd', 'Wali Kelas', '', '199406072022032009', 'Aktif'],   // wali kelas baru: belum memegang kelas
    ['hendra.pratama82@gmail.com', 'Hendra Pratama', 'Orang Tua', 'S-2026-001', '', 'Aktif'],
    ['sitiaminah.siantar@gmail.com', 'Siti Aminah', 'Orang Tua', 'S-2026-002', '', 'Nonaktif']
  ];
  db.insert(CC.T.USER, pengguna.map(function (p) {
    return { Email: p[0], Nama: p[1], Peran: p[2], Kelas_Diampu: '', ID_Siswa_Terkait: p[3], NIP: p[4], Status: p[5], Login_Terakhir: '', Dibuat: now };
  }));
  db.insert(CC.T.KELAS, [
    { ID_Kelas: 'XII-RPL', Nama_Kelas: 'XII RPL', Tingkat: 'XII', Jurusan: 'Rekayasa Perangkat Lunak', Wali_Kelas: 'rina.kartika' + dom, Aktif: 'YA' },
    { ID_Kelas: 'XII-TKJ', Nama_Kelas: 'XII TKJ', Tingkat: 'XII', Jurusan: 'Teknik Komputer & Jaringan', Wali_Kelas: 'budi.santoso' + dom, Aktif: 'YA' },
    { ID_Kelas: 'XI-RPL', Nama_Kelas: 'XI RPL', Tingkat: 'XI', Jurusan: 'Rekayasa Perangkat Lunak', Wali_Kelas: 'maria.lubis' + dom, Aktif: 'YA' }
  ]);
  var mapelRPL = [['BD', 'Basis Data', 'Basis Data'], ['PL', 'Pemodelan PL', 'Pemodelan Perangkat Lunak'],
    ['PBO', 'PBO', 'Pemrograman Berorientasi Objek (PBO)'], ['PPL', 'PPL', 'Pengujian Perangkat Lunak (PPL)']];
  var mapelTKJ = [['AIJ', 'AIJ', 'Administrasi Infrastruktur Jaringan'], ['ASJ', 'ASJ', 'Administrasi Sistem Jaringan'],
    ['TLJ', 'TLJ', 'Teknologi Layanan Jaringan'], ['PKK', 'PKK', 'Produk Kreatif dan Kewirausahaan']];
  var mp = [];
  [['XII-RPL', mapelRPL], ['XII-TKJ', mapelTKJ], ['XI-RPL', mapelRPL]].forEach(function (km) {
    km[1].forEach(function (m, i) { mp.push({ ID_Kelas: km[0], ID_Mapel: m[0], Nama_Mapel: m[1], Nama_Lengkap: m[2], KKM: 75, Bobot: 1, Urutan: i + 1 }); });
  });
  db.insert(CC.T.MAPEL, mp);
  CC.sinkronWali && CC.sinkronWali(['rina.kartika' + dom, 'budi.santoso' + dom, 'maria.lubis' + dom]);

  var namaRPL = ['Andi Pratama', 'Siti Amelia', 'Budi Santoso', 'Dewi Lestari', 'Rizky Ramadhan', 'Nadia Putri', 'Fajar Nugroho', 'Putri Maharani',
    'Nadia Kusuma', 'Yohana Simanjuntak', 'Kevin Sinaga', 'Maria Hutapea', 'Daniel Siregar', 'Grace Manurung', 'Joshua Panjaitan', 'Ruth Situmorang',
    'Samuel Nainggolan', 'Theresia Purba', 'Bagas Saputra', 'Citra Wulandari', 'Dimas Prasetyo', 'Eka Rahmawati', 'Farhan Hidayat', 'Gita Anggraini',
    'Hafiz Maulana', 'Indah Permata', 'Jonathan Tambunan', 'Lestari Damanik', 'Michael Saragih', 'Novita Silalahi', 'Oktavia Harahap', 'Paulus Lumbantobing'];
  var namaTKJ = ['Agus Setiawan', 'Bella Sihombing', 'Cahyo Wibowo', 'Desi Ginting', 'Erwin Tarigan', 'Fitri Handayani', 'Gilang Ramadhan', 'Hana Sembiring'];
  var namaXI = ['Alya Nasution', 'Benny Simatupang', 'Clara Sitepu', 'David Pardede', 'Elisa Marpaung', 'Felix Butarbutar', 'Gabriel Hasibuan', 'Helena Sianturi'];
  var ortuDepan = ['Hendra', 'Ahmad', 'Sutrisno', 'Bambang', 'Robert', 'Junaidi', 'Marihot', 'Darwin', 'Hotman', 'Benny', 'Rudi', 'Antonius', 'Saut', 'Tigor'];
  var jkP = /^(Siti|Dewi|Nadia|Putri|Yohana|Maria|Grace|Ruth|Theresia|Citra|Eka|Gita|Indah|Lestari|Novita|Oktavia|Bella|Desi|Fitri|Hana|Alya|Clara|Elisa|Helena)/;
  var siswa = [], no = 0;
  [['XII-RPL', namaRPL], ['XII-TKJ', namaTKJ], ['XI-RPL', namaXI]].forEach(function (kn) {
    kn[1].forEach(function (nama) {
      no++;
      var id = 'S-2026-' + ('00' + no).slice(-3), belakang = nama.split(' ').slice(-1)[0];
      var hp = '628' + ['12', '13', '52', '21', '78', '11', '22'][no % 7] + String(10000000 + Math.floor(rnd() * 89999999));
      if (no === 3 || no === 21) hp = '6285' + antara(100, 999);   // dua nomor tidak valid untuk contoh
      siswa.push({ ID_Siswa: id, NIS: String(2026000 + no), NISN: '00' + String(84512900 + antara(1, 99999)), Nama: nama, JK: jkP.test(nama) ? 'P' : 'L', Kelas: kn[0],
        Nama_Orang_Tua: no === 1 ? 'Hendra Pratama' : ortuDepan[no % ortuDepan.length] + ' ' + belakang, No_WA_Ortu: hp,
        Email_Ortu: no % 9 === 0 ? 'ortu' + no + '@gmail.com' : '', Token_Akses: CC.env.acak(28), Status_Aktif: 'Aktif', Status_WA: '', OptOut: no === 30 ? 'YA' : '', Diperbarui: now });
    });
  });
  db.insert(CC.T.SISWA, siswa);

  var tetap = {   // nilai November sesuai referensi desain
    'S-2026-001': [90, 88, 85, 89], 'S-2026-002': [86, 84, 85, 86], 'S-2026-003': [80, 68, 78, 82], 'S-2026-004': [92, 90, 89, 94],
    'S-2026-005': [76, 75, 70, 79], 'S-2026-006': [88, 85, 87, 90], 'S-2026-007': [82, 80, 84, 81]
  };
  var dasarBulan = { '2026-08': 76, '2026-09': 79, '2026-10': 82, '2026-11': 85 }, bulanList = Object.keys(dasarBulan);
  var catatanContoh = ['menunjukkan peningkatan konsisten pada mata pelajaran produktif. Pertahankan kedisiplinan serta keaktifan dalam proyek kelompok.',
    'aktif bertanya dan teliti mengerjakan tugas praktik. Tingkatkan lagi ketepatan waktu pengumpulan tugas.',
    'memiliki semangat belajar yang baik. Perlu pendampingan di rumah untuk mengulang materi pemrograman.',
    'cukup baik dalam kerja tim. Tingkatkan kehadiran dan fokus saat praktik di laboratorium.'];
  var nilai = [], absen = [], terbit = [], logn = [], mapelOf = { 'XII-RPL': mapelRPL, 'XII-TKJ': mapelTKJ, 'XI-RPL': mapelRPL };
  var kemampuan = {}; siswa.forEach(function (s) { kemampuan[s.ID_Siswa] = (rnd() - 0.5) * 14; });
  bulanList.forEach(function (b, bi) {
    var ta = CC.u.taDari(b), akhir = b === '2026-11';
    siswa.forEach(function (s, si) {
      var mapel = mapelOf[s.Kelas], idxKelas = si, nb = {};
      mapel.forEach(function (m, mi) {
        if (akhir && s.Kelas === 'XII-RPL' && idxKelas >= 28 && mi >= 2 + (idxKelas % 2)) return;   // 4 siswa belum lengkap
        if (akhir && s.Kelas !== 'XII-RPL' && rnd() < 0.15) return;
        var v = tetap[s.ID_Siswa] && akhir ? tetap[s.ID_Siswa][mi] : Math.round(Math.max(55, Math.min(99, dasarBulan[b] + kemampuan[s.ID_Siswa] + (rnd() - 0.5) * 8 - (s.Kelas === 'XI-RPL' ? 2 : 0))));
        nb[m[0]] = v;
        nilai.push({ ID_Siswa: s.ID_Siswa, Tahun_Ajaran: ta, Bulan: b, ID_Mapel: m[0], Nilai: v, Catatan_Mapel: '', Diinput_Oleh: 'rina.kartika' + dom, Timestamp: b + '-' + (25 + bi) + ' 14:32' });
      });
      var S = rnd() < 0.3 ? antara(1, 3) : 0, I = rnd() < 0.25 ? antara(1, 2) : 0, A = rnd() < 0.12 ? 1 : 0;
      if (s.ID_Siswa === 'S-2026-001' && akhir) { S = 1; I = 0; A = 0; }
      var cat = (akhir && /^(S-2026-00[357]|S-2026-029)$/.test(s.ID_Siswa)) ? '' : s.Nama.split(' ')[0] + ' ' + catatanContoh[(si + bi) % catatanContoh.length];
      if (s.ID_Siswa === 'S-2026-001') cat = 'Andi menunjukkan peningkatan konsisten pada mata pelajaran Basis Data dan PPL. Pertahankan kedisiplinan serta keaktifan dalam proyek kelompok.';
      var row = { ID_Siswa: s.ID_Siswa, Tahun_Ajaran: ta, Bulan: b, Sakit: S, Izin: I, Alpa: A, Hari_Efektif: 22, Catatan_Wali_Kelas: cat, Status_Terbit: 'Draf',
        Kode_Verifikasi: '', Snapshot: '', File_PDF: '', Hash_PDF: '', Diinput_Oleh: 'rina.kartika' + dom, Timestamp: b + '-28 10:00' };
      if (!akhir) {
        var m2 = mapel.map(function (m) { return { id: m[0], bobot: 1 }; }), r = CC.rataNilai(nb, m2);
        row.Status_Terbit = 'Terbit'; row.Kode_Verifikasi = CC.buatKode(s.ID_Siswa, b, r);
        row.Snapshot = JSON.stringify({ r: r, n: nb, s: S, i: I, a: A, he: 22, c: cat });
        if (b === '2026-10' && s.Kelas === 'XII-RPL') {
          var gagal = s.ID_Siswa === 'S-2026-003' || s.ID_Siswa === 'S-2026-021', lewat = s.OptOut === 'YA';
          logn.push({ ID: 'N-' + s.ID_Siswa + '-' + b, ID_Siswa: s.ID_Siswa, Nama_Siswa: s.Nama, ID_Kelas: s.Kelas, Bulan: b, Kanal: 'WA', Tujuan: s.No_WA_Ortu,
            Pesan: 'Raport ' + CC.u.labelBulan(b) + ' sudah terbit.', Status_Kirim: lewat ? 'Dilewati' : gagal ? 'Gagal' : 'Terkirim', Percobaan: 1,
            Respon: lewat ? 'Orang tua berhenti berlangganan (opt-out)' : gagal ? 'Nomor WA tidak valid/tidak terdaftar' : 'OK', Waktu_Antre: '2026-11-01 09:14',
            Waktu_Kirim: '2026-11-01 09:' + (14 + (si % 3)), Oleh: 'rina.kartika' + dom });
        }
      }
      absen.push(row);
    });
    if (!akhir) Object.keys(mapelOf).forEach(function (k) {
      terbit.push({ ID_Kelas: k, Tahun_Ajaran: ta, Bulan: b, Status: 'Terbit', Jumlah_Siswa: siswa.filter(function (s) { return s.Kelas === k; }).length,
        Diterbitkan_Oleh: k === 'XII-RPL' ? 'rina.kartika' + dom : 'admin', Waktu_Terbit: CC.u.geserBulan(b, 1) + '-01 08:00', Izin_Kosong: '', Dibuka_Oleh: '', Alasan_Buka: '', Waktu_Buka: '' });
    });
  });
  terbit.push({ ID_Kelas: 'XII-RPL', Tahun_Ajaran: '2026/2027', Bulan: '2026-11', Status: 'Draf', Jumlah_Siswa: '', Diterbitkan_Oleh: '', Waktu_Terbit: '', Izin_Kosong: '', Dibuka_Oleh: '', Alasan_Buka: '', Waktu_Buka: '' });
  db.insert(CC.T.NILAI, nilai);
  db.insert(CC.T.ABSEN, absen);
  db.insert(CC.T.TERBIT, terbit);
  db.insert(CC.T.LOGN, logn);
  CC.setelSimpan({ TAHUN_AJARAN: '2026/2027', BULAN_AKTIF: '2026-11', HARI_EFEKTIF: JSON.stringify({ '2026-08': 22, '2026-09': 22, '2026-10': 22, '2026-11': 22 }) });
  db.append(CC.T.LOGA, [{ Waktu: now, Email: 'sistem', Peran: '-', Aksi: 'Data contoh', Detail: siswa.length + ' siswa, ' + nilai.length + ' nilai', Alasan: '' }]);
  return { siswa: siswa.length, nilai: nilai.length, absensi: absen.length };
};
