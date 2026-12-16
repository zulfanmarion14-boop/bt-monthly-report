/* rapor.js — DIBANGKITKAN OTOMATIS oleh tools/build.js dari backend/Rapor_Html.gs. Jangan diedit langsung. */
/* Rapor_Html.gs — Tata letak raport 2 lembar (dipakai bersama: PDF server, pratinjau & cetak di peramban).
 * Lembar 1: Laporan Hasil Belajar (A. Kelompok Umum, B. Kelompok Kejuruan, total, Nilai LHBS, ranking).
 * Lembar 2: Kegiatan Intrakurikuler, Les Sore, Pengembangan Diri/OSIS, Kepribadian, Catatan Wali Kelas, tanda tangan.
 * Masukan: model dari CC.modelRaport (server) atau Cetak.model (peramban). Judul, label, jumlah baris, dan predikat
 * mengikuti Format Raport yang diatur Superadmin (m.format). Murni: tanpa API GAS/DOM. */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

CC.raporHtml = (function () {
  var esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var angka = function (v) { return v === null || v === undefined || v === '' ? '-' : String(Math.round(+v * 10) / 10).replace('.', ','); };
  var satuDesimal = function (v) { return v === null || v === undefined || v === '' ? '-' : (Math.round(+v * 10) / 10).toFixed(1).replace('.', ','); };
  var isiPola = function (t, v) { return String(t || '').replace(/\{(\w+)\}/g, function (a, k) { return v[k] === undefined ? a : v[k]; }); };

  /* Gaya bersama. --rp-aksen diganti dengan warna utama tema. Hanya pemilih kelas sederhana agar mesin PDF Google pun memahaminya. */
  var CSS = [
    '.rp{font-family:Arial,Helvetica,sans-serif;color:#141B2D;font-size:10pt;line-height:1.35}',
    '.rp *{box-sizing:border-box}',
    '.rp-hal{position:relative;width:210mm;min-height:297mm;padding:12mm 15mm 16mm;background:#fff;overflow:hidden}',
    '.rp table{width:100%;border-collapse:collapse}',
    '.rp-kop td{vertical-align:middle}',
    '.rp-kop .lg{width:22mm;text-align:center}',
    '.rp-kop .lg img,.rp-kop .lg svg{width:19mm;height:19mm}',
    '.rp-kop .kt{text-align:center}',
    '.rp-kop .yy{font-size:8pt;letter-spacing:1.2px;color:#4A5568;font-weight:bold}',
    '.rp-kop .nm{font-size:17pt;font-weight:bold;color:AKSEN;letter-spacing:.3px;margin:1px 0}',
    '.rp-kop .al{font-size:8pt;color:#4A5568}',
    '.rp-garis{border-top:2.6px solid AKSEN;border-bottom:.8px solid AKSEN;height:3.5px;margin:6px 0 10px}',
    '.rp-judul{text-align:center;margin:4px 0 10px}',
    '.rp-judul b{display:block;font-size:13.5pt;letter-spacing:.6px}',
    '.rp-judul span{display:block;font-size:9.5pt;color:#4A5568;margin-top:2px}',
    '.rp-idn{margin-bottom:10px}',
    '.rp-idn td{padding:2.4px 4px;font-size:10pt;vertical-align:top}',
    '.rp-idn .lb{width:24mm;color:#4A5568}',
    '.rp-idn .lb2{width:38mm;color:#4A5568}',
    '.rp-idn .ti{width:3mm}',
    '.rp-idn b{font-weight:bold}',
    '.rp-lhbs{display:inline-block;min-width:20mm;min-height:4.6mm;background:SOROT;border:1px solid AKSEN;color:AKSEN;font-weight:bold;padding:0 7px;border-radius:4px;vertical-align:middle}',
    '.rp-t th,.rp-t td{border:.8px solid #3B4252;padding:4.2px 7px}',
    '.rp-t.longgar td{padding:6.2px 8px;font-size:10.4pt}',
    '.rp-t th{background:AKSEN;color:#fff;font-size:9pt;font-weight:bold;text-align:center}',
    '.rp-t .c{text-align:center}',
    '.rp-t .kel td{background:TINT;font-weight:bold;font-size:9.2pt;letter-spacing:.3px;color:AKSEN}',
    '.rp-t .jml td{font-weight:bold;background:#F7F8FA}',
    '.rp-t .jml .lhbs{background:TINT;color:AKSEN}',
    '.rp-t .kosong td{color:#B8C0CC}',
    '.rp-t .sub th{background:TINT;color:AKSEN;font-size:8.4pt}',
    '.rp-rank{margin:10px 0 0;border:1.2px solid AKSEN;border-radius:6px;padding:7px 12px;font-size:11pt}',
    '.rp-rank b{font-size:13pt;color:AKSEN}',
    '.rp-rank .kat{float:right;font-size:9.5pt;color:#4A5568;padding-top:2px}',
    '.rp-mini{border-bottom:1.4px solid AKSEN;margin-bottom:10px}',
    '.rp-mini td{padding:0 4px 5px;font-size:9.5pt;color:#4A5568}',
    '.rp-mini b{color:#141B2D}',
    '.rp-h{font-weight:bold;font-size:10.5pt;margin:11px 0 5px;padding-left:7px;border-left:3.5px solid AKSEN;color:#141B2D}',
    '.rp-dua td.kol{vertical-align:top;padding:0}',
    '.rp-cat{border:.8px solid #3B4252;min-height:30mm;padding:7px 9px;line-height:1.5;font-size:9.6pt}',
    '.rp-tgl{text-align:right;margin:12px 0 2px;font-size:10pt}',
    '.rp-ttd td{text-align:center;vertical-align:top;font-size:10pt;padding:0 4px}',
    '.rp-ttd .ruang{height:20mm;position:relative;text-align:center}',
    '.rp-ttd .ruang .ttd{max-height:18mm;max-width:40mm;position:relative;z-index:2}',
    '.rp-ttd .ruang .stp{position:absolute;left:50%;top:50%;width:25mm;height:25mm;margin:-12.5mm 0 0 -24mm;object-fit:contain;opacity:.88;z-index:1}',
    '.rp.server .rp-ttd .ruang .stp{position:static;margin:0 2mm 0 0;width:17mm;height:17mm;vertical-align:middle}',
    '.rp.server .rp-ttd .ruang .ttd{position:static;vertical-align:middle}',
    '.rp-ttd .nama{font-weight:bold;text-decoration:underline}',
    '.rp-ttd .nip{font-size:8.5pt;color:#4A5568}',
    '.rp-ttd .titik{color:#8A94A6;letter-spacing:1px}',
    '.rp-ver{margin-top:9px;border-top:.8px dashed #C3CAD5;padding-top:7px}',
    '.rp-ver td{vertical-align:middle;font-size:8pt;color:#4A5568}',
    '.rp-ver .q{width:20mm}',
    '.rp-ver .q svg{width:18mm;height:18mm;display:block}',
    '.rp-kaki{font-size:7.5pt;color:#8A94A6;margin-top:8px;border-top:.6px solid #E2E6EC;padding-top:4px}',
    '.rp-kaki span{float:right}',
    '.rp-draf{position:absolute;top:42%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font-size:76pt;font-weight:bold;color:rgba(198,40,40,.08);letter-spacing:8px;pointer-events:none}',
    '.rp-draf-pita{text-align:center;color:#B45309;font-weight:bold;font-size:9.5pt;border:1px dashed #B45309;padding:3px;margin-bottom:6px}',
    '.rp.layar .rp-kaki{position:absolute;left:15mm;right:15mm;bottom:8mm}',
    '.rp.server .rp-hal{width:auto;min-height:0;padding:0}'
  ].join('\n');

  var tint = function (hex, t) {                                        // campur warna dengan putih (t = porsi putih)
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#EEF3FA';
    var n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    var c = function (x) { var v = Math.round(x + (255 - x) * t).toString(16); return v.length < 2 ? '0' + v : v; };
    return '#' + c(r) + c(g) + c(b);
  };
  var gaya = function (aksen) {
    aksen = /^#[0-9a-f]{6}$/i.test(aksen || '') ? aksen : '#0B2D5E';
    return CSS.replace(/AKSEN/g, aksen).replace(/TINT/g, tint(aksen, .9)).replace(/SOROT/g, tint(aksen, .94));
  };

  /* Centang predikat pada kolom Baik/Cukup/Kurang. */
  var kolomPredikat = function (fmt, nilai, centang) {
    return fmt.predikat.map(function (p) { return '<td class="c">' + (nilai === p ? centang : '') + '</td>'; }).join('');
  };

  var lembar1 = function (m, o) {
    var f = m.format, sk = m.sekolah, aksen = o.aksen, prd = !!f.kolomPredikat, lbRata = f.labelRata || 'Rata-rata';
    var lhbs = m.lhbs !== undefined ? m.lhbs : (m.l2 && m.l2.lhbs) || '';                    // diisi sendiri oleh wali kelas
    var kelompok = [['Umum', f.kelompok.Umum], ['Kejuruan', f.kelompok.Kejuruan]], kol = prd ? 4 : 3;
    var badan = kelompok.map(function (k) {
      var isi = m.mapel.filter(function (x) { return (x.kelompok === 'Umum' ? 'Umum' : 'Kejuruan') === k[0]; });
      if (!isi.length) return '';
      return '<tr class="kel"><td colspan="' + kol + '">' + esc(k[1]) + '</td></tr>' + isi.map(function (x, i) {
        return '<tr' + (x.nilai === null ? ' class="kosong"' : '') + '><td class="c" style="width:11mm">' + (i + 1) + '</td><td>' + esc(x.nama) + '</td>' +
          '<td class="c" style="width:24mm;font-weight:bold">' + angka(x.nilai) + '</td>' + (prd ? '<td class="c" style="width:22mm">' + esc(x.predikat) + '</td>' : '') + '</tr>';
      }).join('');
    }).join('');
    var rank = m.peringkatAktif === false ? '' : '<div class="rp-rank"><span class="kat">' + esc(lbRata) + ': <b style="font-size:11pt">' + satuDesimal(m.rata) + '</b> · ' + esc(m.kategori || '-') + '</span>' +
      esc(f.labelRanking) + ' : <b>' + (m.peringkat ? m.peringkat.ke : '–') + '</b> dari <b>' + esc(m.peringkat ? m.peringkat.dari : (m.jumlahSiswa || '–')) + '</b> siswa.</div>';
    return '<div class="rp-hal">' + (m.terbit ? '' : (o.server ? '<div class="rp-draf-pita">DRAF — BELUM DITERBITKAN</div>' : '<div class="rp-draf">DRAF</div>')) +
      '<table class="rp-kop"><tr><td class="lg">' + (o.logo ? '<img src="' + o.logo + '" alt="">' : (o.lambang || '')) + '</td><td class="kt">' +
      (sk.yayasan ? '<div class="yy">' + esc(String(sk.yayasan).toUpperCase()) + '</div>' : '') + '<div class="nm">' + esc(String(sk.nama || '').toUpperCase()) + '</div>' +
      '<div class="al">' + esc(sk.alamat || '') + (sk.telepon ? ' • Telp. ' + esc(sk.telepon) : '') + '</div></td><td class="lg">' + (o.logoKanan ? '<img src="' + o.logoKanan + '" alt="">' : '') + '</td></tr></table><div class="rp-garis"></div>' +
      '<div class="rp-judul"><b>' + esc(f.judul) + '</b><span>' + esc(isiPola(f.subjudul, { bulan: m.periode, semester: m.semester, ta: m.ta })) + '</span></div>' +
      '<table class="rp-idn"><tr><td class="lb">Nama</td><td class="ti">:</td><td><b>' + esc(m.siswa.nama) + '</b></td><td class="lb2">' + esc(f.labelKonsentrasi) + '</td><td class="ti">:</td><td><b>' + esc(m.konsentrasi || '-') + '</b></td></tr>' +
      '<tr><td class="lb">NIS / NISN</td><td class="ti">:</td><td><b>' + esc(m.siswa.nis || '-') + (m.siswa.nisn ? ' / ' + esc(m.siswa.nisn) : '') + '</b></td><td class="lb2">' + esc(f.labelLhbs) + '</td><td class="ti">:</td><td><span class="rp-lhbs">' + esc(lhbs) + '</span></td></tr>' +
      '<tr><td class="lb">Kelas</td><td class="ti">:</td><td><b>' + esc(m.kelas.nama) + '</b></td><td class="lb2">Semester</td><td class="ti">:</td><td><b>' + esc(m.semester) + ' · ' + esc(m.ta) + '</b></td></tr></table>' +
      '<table class="rp-t' + (m.mapel.length <= 16 ? ' longgar' : '') + '"><thead><tr><th style="width:11mm">No</th><th>Mata Pelajaran</th><th style="width:24mm">Angka</th>' + (prd ? '<th style="width:22mm">Predikat</th>' : '') + '</tr></thead><tbody>' + badan +
      '<tr class="jml"><td colspan="2" style="text-align:right">' + esc(f.labelTotal) + '</td><td class="c">' + angka(m.total) + '</td>' + (prd ? '<td></td>' : '') + '</tr>' +
      '<tr class="jml"><td colspan="2" style="text-align:right" class="lhbs">' + esc(lbRata) + '</td><td class="c lhbs">' + satuDesimal(m.rata) + '</td>' + (prd ? '<td class="c lhbs">' + esc(m.kategori || '-') + '</td>' : '') + '</tr>' +
      '</tbody></table>' + rank +
      '<div class="rp-kaki">' + esc(m.siswa.nama) + ' · ' + esc(m.kelas.nama) + ' · ' + esc(m.periode) + '<span>Lembar 1 dari 2</span></div></div>';
  };

  var lembar2 = function (m, o) {
    var f = m.format, l2 = m.l2 || { les: [], osis: [], kp: [] }, sk = m.sekolah, ctg = o.centang || '✓', A = m.absen || {};
    var nilaiIntra = { terlambat: l2.t, pr: l2.pr, bolos: l2.bolos, spp: l2.spp };
    var intra = [{ label: 'Ketidakhadiran', isi: 'Sakit <b>' + (A.s || 0) + '</b> hari &nbsp;·&nbsp; Izin <b>' + (A.i || 0) + '</b> hari &nbsp;·&nbsp; Alpa <b>' + (A.a || 0) + '</b> hari' }]
      .concat(f.intra.filter(function (x) { return x.tampil; }).map(function (x) { return { label: x.label, isi: '<b>' + (nilaiIntra[x.k] || 0) + '</b> ' + esc(x.satuan) }; }));
    var tIntra = '<div class="rp-h">' + esc(f.judulIntra) + '</div><table class="rp-t"><tbody>' + intra.map(function (x, i) {
      return '<tr><td class="c" style="width:11mm">' + (i + 1) + '</td><td style="width:62mm">' + esc(x.label) + '</td><td>' + x.isi + '</td></tr>';
    }).join('') + '</tbody></table>';

    var nLes = Math.max(f.lesBaris, l2.les.length), tLes = '';
    if (nLes) {
      var baris = []; for (var i = 0; i < nLes; i++) {
        var r = l2.les[i];
        baris.push('<tr><td class="c" style="width:11mm">' + (i + 1) + '</td><td>' + (r ? esc(r.m) : (f.kegiatanLes[i] ? esc(f.kegiatanLes[i]) : '&nbsp;')) + '</td>' +
          ['s', 'i', 'a', 't', 'b'].map(function (k) { return '<td class="c" style="width:17mm">' + (r ? r[k] : '') + '</td>'; }).join('') + '</tr>');
      }
      tLes = '<div class="rp-h">' + esc(f.judulLes) + '</div><table class="rp-t"><thead><tr><th style="width:11mm">No</th><th>Mata Pelajaran</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Terlambat</th><th>Bolos</th></tr></thead><tbody>' + baris.join('') + '</tbody></table>';
    }

    var nOsis = Math.max(f.osisBaris, l2.osis.length), tOsis = '';
    if (nOsis) {
      var bo = []; for (var j = 0; j < nOsis; j++) {
        var x = l2.osis[j];
        bo.push('<tr><td class="c" style="width:11mm">' + (j + 1) + '</td><td>' + (x ? esc(x.k) : (f.kegiatanOsis[j] ? esc(f.kegiatanOsis[j]) : '&nbsp;')) + '</td>' +
          ['s', 'i', 'a'].map(function (k) { return '<td class="c" style="width:12mm">' + (x ? x[k] : '') + '</td>'; }).join('') + kolomPredikat(f, x ? x.p : '', ctg) + '</tr>');
      }
      tOsis = '<div class="rp-h">' + esc(f.judulOsis) + '</div><table class="rp-t"><thead><tr><th rowspan="2" style="width:11mm">No</th><th rowspan="2">Kegiatan</th><th colspan="3">Ketidakhadiran</th><th colspan="' + f.predikat.length + '">Predikat</th></tr>' +
        '<tr class="sub"><th>S</th><th>I</th><th>A</th>' + f.predikat.map(function (p) { return '<th style="width:15mm">' + esc(p) + '</th>'; }).join('') + '</tr></thead><tbody>' + bo.join('') + '</tbody></table>';
    }

    var tKp = '<table class="rp-t"><thead><tr><th style="width:11mm">No</th><th>Aspek</th>' + f.predikat.map(function (p) { return '<th style="width:14mm">' + esc(p) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (l2.kp.length ? l2.kp : f.kepribadian.map(function (a) { return { aspek: a, nilai: '' }; })).map(function (k, i) {
        return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(k.aspek) + '</td>' + kolomPredikat(f, k.nilai, ctg) + '</tr>';
      }).join('') + '</tbody></table>';
    var dua = f.tampilCatatan
      ? '<table class="rp-dua"><tr><td class="kol" style="width:47%"><div class="rp-h">' + esc(f.judulKep) + '</div>' + tKp + '</td><td style="width:4%"></td>' +
        '<td class="kol"><div class="rp-h">' + esc(f.judulCatatan) + '</div><div class="rp-cat">' + (esc(m.catatan) || '<span style="color:#8A94A6">-</span>') + '</div></td></tr></table>'
      : '<div class="rp-h">' + esc(f.judulKep) + '</div>' + tKp;

    var kolTtd = [];
    if (f.ttdOrtu) kolTtd.push('<td><div>&nbsp;</div><div>Orangtua/Wali</div><div class="ruang"></div><div class="nama">' + (m.siswa.ortu ? esc(m.siswa.ortu) : '<span class="titik">( .............................. )</span>') + '</div></td>');
    var ruang = function (ttd, stp) { return '<div class="ruang">' + (stp ? '<img class="stp" src="' + stp + '" alt="">' : '') + (ttd ? '<img class="ttd" src="' + ttd + '" alt="">' : '') + '</div>'; };
    kolTtd.push('<td><div>Mengetahui,</div><div>Kepala Sekolah</div>' + ruang(o.ttd, o.stempel) + '<div class="nama">' + esc(sk.kepsek || '-') + '</div><div class="nip">NIP. ' + esc(sk.nipKepsek || '-') + '</div></td>');
    kolTtd.push('<td><div>&nbsp;</div><div>Wali Kelas</div>' + ruang(o.ttdWali, o.stempelWali) + '<div class="nama">' + esc(m.kelas.wali || '-') + '</div><div class="nip">NIP. ' + esc(m.kelas.nipWali || '-') + '</div></td>');
    var ver = m.kode
      ? '<table class="rp-ver"><tr><td class="q">' + (o.qr ? o.qr(m.url || m.kode) : '') + '</td><td>Raport ini diterbitkan secara elektronik oleh ' + esc(sk.nama || '') + '. Pindai kode QR untuk memeriksa keasliannya.<br>Kode verifikasi: <b style="font-family:monospace;color:#141B2D">' + esc(m.kode) + '</b></td></tr></table>'
      : '<table class="rp-ver"><tr><td>Kode QR verifikasi keaslian dicetak setelah raport diterbitkan.</td></tr></table>';

    return '<div class="rp-hal"' + (o.server ? ' style="page-break-before:always"' : '') + '>' + (m.terbit || o.server ? '' : '<div class="rp-draf">DRAF</div>') +
      '<table class="rp-mini"><tr><td>Nama: <b>' + esc(m.siswa.nama) + '</b></td><td>NIS: <b>' + esc(m.siswa.nis || '-') + '</b></td><td>Kelas: <b>' + esc(m.kelas.nama) + '</b></td><td style="text-align:right">Bulan: <b>' + esc(m.periode) + '</b></td></tr></table>' +
      tIntra + tLes + tOsis + dua +
      '<div class="rp-tgl">' + esc(m.tanggal || '') + '</div><table class="rp-ttd"><tr>' + kolTtd.join('') + '</tr></table>' + ver +
      '<div class="rp-kaki">' + esc(m.siswa.nama) + ' · ' + esc(m.kelas.nama) + ' · ' + esc(m.periode) + '<span>Lembar 2 dari 2</span></div></div>';
  };

  return {
    gaya: gaya,
    /* Dua lembar sebagai potongan HTML. opsi: { logo, logoKanan, ttd, stempel, ttdWali, stempelWali, lambang, qr(teks)→html, aksen, centang, server } */
    lembar: function (m, opsi) { var o = opsi || {}; return '<div class="rp ' + (o.server ? 'server' : 'layar') + '">' + lembar1(m, o) + lembar2(m, o) + '</div>'; },
    satu: function (m, opsi) { var o = opsi || {}; return '<div class="rp ' + (o.server ? 'server' : 'layar') + '">' + lembar1(m, o) + '</div>'; },
    dua: function (m, opsi) { var o = opsi || {}; return '<div class="rp ' + (o.server ? 'server' : 'layar') + '">' + lembar2(m, o) + '</div>'; },
    /* Dokumen lengkap untuk konversi PDF di server. */
    dokumen: function (m, opsi) {
      var o = opsi || {}; o.server = true;
      return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:11mm 14mm}body{margin:0}' + gaya(o.aksen) + '</style></head><body>' + this.lembar(m, o) + '</body></html>';
    }
  };
})();
