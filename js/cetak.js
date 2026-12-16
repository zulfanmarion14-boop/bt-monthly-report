/* cetak.js — Raport 2 lembar (pratinjau & cetak/simpan PDF) memakai tata letak yang sama dengan PDF server
 * (CC.raporHtml, dari backend/Rapor_Html.gs), QR verifikasi, cetak tabel, dan Leger kelas (A4 lanskap + Excel). */
'use strict';
var Cetak = {
  aset: { logo: '', logoKanan: '', ttd: '', stempel: '', ttdWali: '', stempelWali: '' },
  /* Logo kiri/kanan, TTD & stempel kepala sekolah (sekolah) + TTD & stempel wali kelas (kelas). Satu panggilan, di-cache. */
  muatAset: function (kelas) {
    if (!Sesi.boot) return Promise.resolve(Cetak.aset);
    kelas = kelas === undefined ? (Sesi.me && Sesi.me.peran !== 'OT' ? S.kelas : '') : kelas;
    return Q('sekolah.aset', kelas ? { kelas: kelas } : {}).then(function (a) { Cetak.aset = a || Cetak.aset; return Cetak.aset; }, function () { return Cetak.aset; });
  },
  basisUrl: function () {
    var u = (Sesi.boot && Sesi.boot.sekolah.appUrl) || (location.origin + location.pathname).replace(/index\.html$/, '');
    return u.replace(/[#?].*$/, '').replace(/\/+$/, '');
  },
  urlVerif: function (kode) { return Cetak.basisUrl() + '/#/v/' + kode; },
  qrSvg: function (teks) {
    var q = qrcode(0, 'M'); q.addData(teks); q.make();
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + 2) + ' ' + (r + 2) + 'h1v1h-1z';
    return '<svg viewBox="0 0 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="QR verifikasi"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  },
  format: function (f) { return f || (Sesi.boot && Sesi.boot.format) || {}; },
  /* Model raport dari paket kelas.data (staf) — bentuknya sama dengan CC.modelRaport di server */
  model: function (d, r) {
    var b = Sesi.boot, sk = b.sekolah, jml = 0, ada = 0;
    var mapel = d.mapel.map(function (m, i) {
      var v = r.nilai[m.id]; v = v === undefined || v === '' ? null : v; if (v !== null) { jml += +v; ada++; }
      return { no: i + 1, id: m.id, nama: m.lengkap, singkat: m.nama, kelompok: m.kelompok || 'Kejuruan', nilai: v, predikat: predikat(v), kkm: m.kkm };
    });
    return { sekolah: sk, siswa: { id: r.id, nama: r.nama, nis: r.nis, nisn: r.nisn, ortu: r.ortu || '' }, kelas: { id: d.kelas.id, nama: d.kelas.nama, wali: d.kelas.waliNama, nipWali: d.kelas.waliNip },
      bulan: d.bulan, periode: labelBulan(d.bulan), tanggal: (sk.kota ? sk.kota + ', ' : '') + d.tanggal, semester: d.semester || semesterDari(d.bulan), ta: d.ta, konsentrasi: d.kelas.jurusan || '', lhbs: r.lhbs || '',
      format: Cetak.format(d.format), mapel: mapel, total: ada ? Math.round(jml * 10) / 10 : null, rata: r.rata, kategori: kategori(r.rata),
      absen: { s: r.s, i: r.i, a: r.a, he: r.he, hadir: r.hadir }, l2: { t: r.t || 0, pr: r.pr || 0, bolos: r.bolos || 0, spp: r.spp || 0, les: r.les || [], osis: r.osis || [], kp: r.kp || [] },
      catatan: r.catatan, terbit: r.terbit, kode: r.kode, url: r.kode ? Cetak.urlVerif(r.kode) : '',
      peringkat: r.peringkat ? { ke: r.peringkat, dari: r.dariPeringkat } : null, tampilPeringkat: d.peringkatOrtu !== false && !!r.peringkat,
      peringkatAktif: d.peringkatOrtu !== false, jumlahSiswa: r.dariPeringkat || d.rows.length };
  },
  /* Model raport dari ortu.data */
  modelOrtu: function (o) {
    var b = Sesi.boot, sk = b.sekolah, d = o.detail;
    return { sekolah: sk, siswa: o.siswa, kelas: { nama: o.kelas, wali: o.wali || '', nipWali: o.nipWali || '' }, bulan: d.bulan, periode: d.periode, tanggal: d.tanggal || '', lhbs: d.l2 ? d.l2.lhbs || '' : '',
      semester: d.semester, ta: d.ta, konsentrasi: d.konsentrasi, format: Cetak.format(d.format), total: d.total, l2: d.l2,
      mapel: d.mapel, rata: d.rata, kategori: d.kategori, absen: d.absen, catatan: d.catatan, terbit: true, kode: d.kode, url: d.kode ? Cetak.urlVerif(d.kode) : '',
      peringkat: d.peringkat || null, tampilPeringkat: !!d.peringkat, peringkatAktif: !!d.peringkat, jumlahSiswa: d.peringkat ? d.peringkat.dari : null };
  },
  opsi: function () {
    var a = Cetak.aset;
    return { logo: a.logo, logoKanan: a.logoKanan, ttd: a.ttd, stempel: a.stempel, ttdWali: a.ttdWali, stempelWali: a.stempelWali,
      lambang: Shell.lambang().replace('#fff', (Tema.aktif && Tema.aktif.warna.utama) || '#0B2D5E'), qr: Cetak.qrSvg,
      aksen: (Tema.aktif && Tema.aktif.warna.utama) || '#0B2D5E' };
  },
  /* Dua lembar A4 (lembar 1 hasil belajar, lembar 2 kegiatan & kepribadian) */
  a4: function (m) { return CC.raporHtml.lembar(m, Cetak.opsi()); },
  cetakHTML: function (html, gaya, judul) {
    var c = $('#cetak'), s = document.createElement('style'), judulLama = document.title;
    s.id = 'gaya-cetak'; s.textContent = gaya || '@page { size: A4 portrait; margin: 0 }';
    document.head.appendChild(s); c.innerHTML = html; if (judul) document.title = judul;
    var bersih = function () { c.innerHTML = ''; s.remove(); document.title = judulLama; window.removeEventListener('afterprint', bersih); };
    window.addEventListener('afterprint', bersih);
    var img = $$('img', c).filter(function (i) { return !i.complete; });
    Promise.all(img.map(function (i) { return new Promise(function (ok) { i.onload = i.onerror = ok; }); })).then(function () { setTimeout(function () { window.print(); }, 60); });
  },
  /* Cetak satu/banyak raport (2 lembar per siswa). Bertahap per 8 siswa agar tampilan tetap responsif + modal progres. */
  raport: function (models, opsi) {
    opsi = opsi || {};
    return Cetak.muatAset(models[0].kelas.id !== undefined ? models[0].kelas.id : undefined).then(function () {
      var gaya = '@page { size: A4 portrait; margin: 0 } ' + CC.raporHtml.gaya(Cetak.opsi().aksen);
      if (models.length === 1 && !opsi.progres) return Cetak.cetakHTML(Cetak.a4(models[0]), gaya, models[0].siswa.nama + ' - Raport ' + models[0].periode);
      var batal = false, m = Modal.buka({ kunci: true, kelas: 'sedang', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('printer') + '</span><div><h3 data-j>Menyiapkan 0/' + models.length + '…</h3><p>Mohon tunggu, sistem sedang menyusun raport 2 lembar kelas ' + esc(models[0].kelas.nama) + '.</p></div></div>' +
        '<div class="modal-b"><div class="baris antara kecil"><span>Progres Penyusunan Halaman</span><b data-p style="color:var(--biru)">0%</b></div><div class="bar tebal" style="margin:8px 0 14px"><i class="biru" data-b style="width:0"></i></div>' +
        '<div class="tbl-wrap" style="max-height:240px">' + models.map(function (x, i) { return '<div class="baris antara" style="padding:12px 16px;border-top:' + (i ? '1px solid var(--garis-2)' : '0') + '" data-r="' + i + '"><span><b>' + esc(x.siswa.nama) + '</b><br><small class="redup">' + esc(x.siswa.nis) + '</small></span><span class="pil" data-s>Menunggu</span></div>'; }).join('') + '</div></div>' +
        '<div class="modal-f"><button class="btn" data-batal>Batalkan</button></div>' });
      m.el.querySelector('[data-batal]').onclick = function () { batal = true; m.tutup(); };
      var html = [], i = 0;
      return new Promise(function (ok) {
        (function langkah() {
          if (batal) return ok(false);
          var akhir = Math.min(models.length, i + 8);
          for (; i < akhir; i++) {
            html.push(Cetak.a4(models[i]));
            var r = m.el.querySelector('[data-r="' + i + '"] [data-s]'); if (r) { r.className = 'pil hijau'; r.textContent = '✓ Selesai'; }
          }
          var pr = Math.round(i / models.length * 100);
          m.el.querySelector('[data-j]').textContent = 'Menyiapkan ' + i + '/' + models.length + '…';
          m.el.querySelector('[data-p]').textContent = pr + '% Selesai'; m.el.querySelector('[data-b]').style.width = pr + '%';
          var baris = m.el.querySelector('[data-r="' + Math.min(i, models.length - 1) + '"]'); if (baris) baris.scrollIntoView({ block: 'nearest' });
          if (i < models.length) return requestAnimationFrame(function () { setTimeout(langkah, 16); });
          setTimeout(function () { m.tutup(); Cetak.cetakHTML(html.join(''), gaya, 'Raport ' + models[0].kelas.nama + ' ' + models[0].periode); ok(true); }, 250);
        })();
      });
    });
  },
  tabel: function (judul, kolom, baris) {
    var sk = Sesi.boot ? Sesi.boot.sekolah.nama : '';
    Cetak.cetakHTML('<div class="cetak-tabel" style="padding:12mm"><div style="font-size:9pt;color:#555">' + esc(sk) + '</div><h2 style="margin:2px 0 10px;font-size:15pt">' + esc(judul) + '</h2>' +
      '<table><thead><tr>' + kolom.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      baris.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
      '<div style="font-size:8pt;color:#777;margin-top:8px">Dicetak ' + new Date().toLocaleString('id-ID') + ' · ' + baris.length + ' baris</div></div>', '@page { size: A4 landscape; margin: 8mm }', judul);
  },
  /* Unduh PDF dari server; bila server tidak bisa membuat PDF (mode demo, atau terjadi galat), tetap bisa disimpan
   * lewat dialog Cetak → "Simpan sebagai PDF" di browser dengan tata letak yang sama. */
  unduhRaport: function (s, bulan, cadangan) {
    var lewatCetak = function (pesan) {
      if (!cadangan) return pesan ? Promise.reject(pesan) : null;
      if (pesan) toast('PDF server belum tersedia', 'Raport dibuka di dialog cetak — pilih "Simpan sebagai PDF". ' + (pesan.message || ''), 'awas', 7000);
      return Promise.resolve(cadangan()).then(function (m) { return Cetak.raport([m]); });
    };
    return T('raport.unduh', { s: s, bulan: bulan }, { diam: !!cadangan }).then(function (r) {
      if (r.cetak || !r.b64) return lewatCetak(null);
      unduhB64(r.b64, r.nama); toast('PDF diunduh', r.nama, 'ok');
    }, function (e) { if (e && (e.code === 'FORBIDDEN' || e.code === 'AUTH_REQUIRED' || e.code === 'JARINGAN')) throw e; return lewatCetak(e); });
  }
};
function semesterDari(bulan) { return +String(bulan).slice(5, 7) >= 7 ? 'Ganjil' : 'Genap'; }

/* ============================================================ LEGER KELAS
 * Rekap seluruh siswa satu kelas-bulan: nilai per mapel, jumlah, rata-rata, peringkat, kehadiran, statistik mapel,
 * tanda tangan. Disusun dari paket kelas.data yang sudah ada di browser: 0 panggilan server. Cetak (A4 lanskap) & Excel. */
var Leger = {
  baris: function (d, urut) {
    var r = d.rows.slice();
    if (urut === 'peringkat') r.sort(function (a, b) { return (a.peringkat || 1e4) - (b.peringkat || 1e4) || String(a.nama).localeCompare(b.nama); });
    return r.map(function (x) {
      var jml = 0, ada = 0; d.mapel.forEach(function (m) { var v = x.nilai[m.id]; if (v !== undefined && v !== '' && v !== null) { jml += +v; ada++; } });
      return { x: x, jumlah: ada ? Math.round(jml * 10) / 10 : null };
    });
  },
  statistik: function (d) {
    return d.mapel.map(function (m) {
      var v = d.rows.map(function (x) { return x.nilai[m.id]; }).filter(function (n) { return n !== undefined && n !== '' && n !== null; }).map(Number);
      return { rata: v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : null,
        maks: v.length ? Math.max.apply(null, v) : null, min: v.length ? Math.min.apply(null, v) : null, bawah: v.filter(function (n) { return n < m.kkm; }).length };
    });
  },
  ringkasKelas: function (d) {
    var r = d.rows.map(function (x) { return x.rata; }).filter(function (n) { return n !== null; });
    return { rata: r.length ? Math.round(r.reduce(function (a, b) { return a + b; }, 0) / r.length * 10) / 10 : null, maks: r.length ? Math.max.apply(null, r) : null, min: r.length ? Math.min.apply(null, r) : null };
  },
  judul: function (d) { return 'LEGER NILAI KELAS ' + String(d.kelas.nama).toUpperCase(); },
  kelompok: function (d) {                                                 // kolom nilai dikelompokkan A. Umum / B. Kejuruan (format raport)
    var f = Cetak.format(d.format), lbl = f.kelompok || { Umum: 'A. KELOMPOK UMUM', Kejuruan: 'B. KELOMPOK KEJURUAN' }, out = [];
    d.mapel.forEach(function (m) { var k = m.kelompok === 'Umum' ? 'Umum' : 'Kejuruan', akhir = out[out.length - 1]; if (akhir && akhir.k === k) akhir.n++; else out.push({ k: k, n: 1, label: lbl[k] }); });
    return out;
  },
  css: function () { var w = (Tema.aktif && Tema.aktif.warna.utama) || '#0B2D5E'; return Leger.gaya.replace(/#0B2D5E/g, w).replace(/#E3EEFF/g, Tema.campur(w, '#FFFFFF', .88)); },
  info: function (d) { return 'Periode ' + labelBulan(d.bulan) + ' · Tahun Ajaran ' + d.ta + ' · Wali Kelas: ' + (d.kelas.waliNama || '-'); },
  html: function (d, urut) {
    var sk = Sesi.boot.sekolah, a = Cetak.aset, B = Leger.baris(d, urut), st = Leger.statistik(d), rk = Leger.ringkasKelas(d), terbit = terkunci(d);
    var nil = function (v, kkm) { return v === undefined || v === null || v === '' ? '<td class="n lg-ksg">–</td>' : '<td class="n' + (+v < kkm ? ' bawah' : '') + '">' + fmtR(v) + '</td>'; };
    var medali = function (p) { return !p ? '–' : p <= 3 ? '<span class="md md' + p + '">' + p + '</span>' : p; };
    var baris = B.map(function (b, i) {
      var x = b.x;
      return '<tr><td class="n">' + (i + 1) + '</td><td class="n">' + esc(x.nis) + '</td><td class="nm">' + esc(x.nama) + '</td><td class="n">' + esc(x.jk || '') + '</td>' +
        d.mapel.map(function (m) { return nil(x.nilai[m.id], m.kkm); }).join('') +
        '<td class="n tb">' + (b.jumlah === null ? '–' : fmtR(b.jumlah)) + '</td><td class="n tb">' + fmt1(x.rata) + '</td><td class="n tb">' + medali(x.peringkat) + '</td><td class="n">' + esc(x.rata === null ? '–' : kategori(x.rata)) + '</td>' +
        '<td class="n">' + x.s + '</td><td class="n">' + x.i + '</td><td class="n">' + x.a + '</td><td class="n">' + (x.hadir === null ? '–' : x.hadir + '%') + '</td></tr>';
    }).join('');
    var kaki = function (label, f, akhir) { return '<tr class="kaki"><td colspan="4" class="ka">' + label + '</td>' + st.map(function (s2, j) { return '<td class="n">' + f(s2, d.mapel[j]) + '</td>'; }).join('') + akhir + '</tr>'; };
    var kosong = function (n) { return new Array(n + 1).join('<td></td>'); };
    return '<div class="leger"><style>' + Leger.css() + '</style>' +
      '<div class="lg-kop"><div class="lg-logo">' + (a.logo ? '<img src="' + a.logo + '" alt="">' : Shell.lambang().replace('#fff', (Tema.aktif && Tema.aktif.warna.utama) || '#0B2D5E')) + '</div><div><small>' + esc(String(sk.yayasan || '').toUpperCase()) + '</small><b>' + esc(String(sk.nama || '').toUpperCase()) + '</b><span>' + esc(sk.alamat || '') + '</span></div>' +
      '<div class="lg-st">' + (terbit ? 'TERBIT · TERKUNCI' : 'DRAF · dapat berubah') + '</div></div>' +
      '<div class="lg-judul"><b>' + esc(Leger.judul(d)) + '</b><span>' + esc(Leger.info(d)) + '</span></div>' +
      '<table class="lg"><thead><tr><th rowspan="2" style="width:26px">No</th><th rowspan="2">NIS</th><th rowspan="2" class="nm">Nama Siswa</th><th rowspan="2" style="width:24px">L/P</th>' +
      Leger.kelompok(d).map(function (k) { return '<th colspan="' + k.n + '">' + esc(k.label) + '</th>'; }).join('') + '<th rowspan="2">Jumlah</th><th rowspan="2">Rata-rata</th><th rowspan="2">Peringkat</th><th rowspan="2">Keterangan</th><th colspan="4">Kehadiran</th></tr><tr>' +
      d.mapel.map(function (m) { return '<th title="' + esc(m.lengkap) + '">' + esc(m.nama) + '<small>KKM ' + m.kkm + '</small></th>'; }).join('') + '<th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>' + baris + '</tbody><tfoot>' +
      kaki('Rata-rata kelas', function (s2) { return fmt1(s2.rata); }, '<td></td><td class="n">' + fmt1(rk.rata) + '</td>' + kosong(6)) +
      kaki('Nilai tertinggi', function (s2) { return s2.maks === null ? '–' : fmtR(s2.maks); }, '<td></td><td class="n">' + fmt1(rk.maks) + '</td>' + kosong(6)) +
      kaki('Nilai terendah', function (s2) { return s2.min === null ? '–' : fmtR(s2.min); }, '<td></td><td class="n">' + fmt1(rk.min) + '</td>' + kosong(6)) +
      kaki('Di bawah KKM (siswa)', function (s2) { return s2.bawah ? '<b class="bawah">' + s2.bawah + '</b>' : '0'; }, '<td></td><td></td>' + kosong(6)) +
      '</tfoot></table>' +
      '<div class="lg-ket">Keterangan: nilai merah = di bawah KKM · Peringkat dari rata-rata berbobot, nilai sama = peringkat sama, siswa dengan nilai belum lengkap tidak diberi peringkat (–).</div>' +
      '<div class="lg-ttd"><div><span>Mengetahui,</span><span>Kepala Sekolah</span><u>' + esc(sk.kepsek || '-') + '</u><span>NIP. ' + esc(sk.nipKepsek || '-') + '</span></div>' +
      '<div><span>' + esc((sk.kota ? sk.kota + ', ' : '') + d.tanggal) + '</span><span>Wali Kelas ' + esc(d.kelas.nama) + '</span><u>' + esc(d.kelas.waliNama || '-') + '</u><span>NIP. ' + esc(d.kelas.waliNip || '-') + '</span></div></div></div>';
  },
  gaya: '.leger{font-family:"Plus Jakarta Sans",Arial,sans-serif;color:#0F1E3D;font-size:8.6pt;background:#fff;padding:10mm 9mm;width:297mm;min-height:210mm;box-sizing:border-box}' +
    '.lg-kop{display:grid;grid-template-columns:54px 1fr auto;gap:12px;align-items:center;border-bottom:2.5px solid #0B2D5E;padding-bottom:7px}.lg-logo{width:54px;height:54px;display:grid;place-items:center}.lg-logo img,.lg-logo svg{max-width:54px;max-height:54px}' +
    '.lg-kop small{display:block;font-size:7.5pt;color:#5B6B82;letter-spacing:.06em}.lg-kop b{display:block;font-size:13pt;color:#0B2D5E}.lg-kop span{font-size:7.8pt;color:#5B6B82}' +
    '.lg-st{font-size:7.5pt;font-weight:700;border:1.5px solid #0B2D5E;color:#0B2D5E;border-radius:6px;padding:4px 8px;white-space:nowrap}' +
    '.lg-judul{text-align:center;margin:8px 0 7px}.lg-judul b{display:block;font-size:12pt;letter-spacing:.03em}.lg-judul span{font-size:8pt;color:#5B6B82}' +
    'table.lg{width:100%;border-collapse:collapse;table-layout:auto}table.lg th,table.lg td{border:1px solid #B9C3D1;padding:3px 4px;line-height:1.25}' +
    'table.lg thead th{background:#0B2D5E;color:#fff;font-weight:700;font-size:7.8pt;text-align:center;vertical-align:middle}table.lg thead th small{display:block;font-weight:500;font-size:6.6pt;opacity:.8}' +
    'table.lg td.n{text-align:center;white-space:nowrap}table.lg td.nm,table.lg th.nm{text-align:left;min-width:120px}table.lg tbody tr:nth-child(even) td{background:#F6F9FE}' +
    'table.lg td.tb{font-weight:700}table.lg .bawah{color:#C62828;font-weight:700}table.lg td.lg-ksg{color:#8693A6}' +
    'table.lg tfoot td{background:#E3EEFF;font-weight:700;font-size:8pt}table.lg tfoot td.ka{text-align:right}' +
    '.md{display:inline-grid;place-items:center;width:17px;height:17px;border-radius:50%;font-size:7.6pt;color:#fff}.md1{background:#D4A000}.md2{background:#8693A6}.md3{background:#B0703C}' +
    '.lg-ket{font-size:7pt;color:#5B6B82;margin-top:5px}.lg-ttd{display:flex;justify-content:space-between;margin-top:12px;padding:0 24px;break-inside:avoid}' +
    '.lg-ttd div{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:190px;font-size:8.6pt}.lg-ttd u{margin-top:42px;font-weight:700}' +
    '@media print{.leger{padding:7mm 8mm;width:auto;min-height:0}table.lg thead{display:table-header-group}table.lg tfoot{display:table-row-group}table.lg tr{break-inside:avoid}}',
  excel: function (d, urut) {
    var B = Leger.baris(d, urut), st = Leger.statistik(d), rk = Leger.ringkasKelas(d), sk = Sesi.boot.sekolah, nM = d.mapel.length;
    var kolom = ['No', 'NIS', 'Nama Siswa', 'L/P'].concat(d.mapel.map(function (m) { return m.nama + ' (KKM ' + m.kkm + ')'; }), ['Jumlah', 'Rata-rata', 'Peringkat', 'Keterangan', 'Sakit', 'Izin', 'Alpa', 'Kehadiran (%)']);
    var angka = function (v) { return v === undefined || v === null || v === '' ? '' : +v; };
    var baris = B.map(function (b, i) {
      var x = b.x;
      return [i + 1, x.nis, x.nama, x.jk || ''].concat(d.mapel.map(function (m) { return angka(x.nilai[m.id]); }),
        [b.jumlah === null ? '' : b.jumlah, x.rata === null ? '' : x.rata, x.peringkat || '', x.rata === null ? '' : kategori(x.rata), x.s, x.i, x.a, x.hadir === null ? '' : x.hadir]);
    });
    var kaki = function (label, f, rataV) { return ['', '', label, ''].concat(st.map(f), ['', rataV === null || rataV === undefined ? '' : rataV, '', '', '', '', '', '']); };
    Xlsx.unduh('Leger_' + String(d.kelas.nama).replace(/\s+/g, '_') + '_' + d.bulan + '.xlsx', [{
      nama: 'Leger ' + d.kelas.nama, kolom: kolom, baris: baris, garis: true, landscape: true,
      judul: [String(sk.nama || '').toUpperCase(), Leger.judul(d), Leger.info(d) + (terkunci(d) ? ' · TERBIT' : ' · DRAF') + ' · ' + Leger.kelompok(d).map(function (k) { return k.label + ': ' + k.n + ' mapel'; }).join(' · ')],
      kaki: [kaki('Rata-rata kelas', function (s2) { return s2.rata === null ? '' : s2.rata; }, rk.rata), kaki('Nilai tertinggi', function (s2) { return s2.maks === null ? '' : s2.maks; }, rk.maks),
        kaki('Nilai terendah', function (s2) { return s2.min === null ? '' : s2.min; }, rk.min), kaki('Di bawah KKM (siswa)', function (s2) { return s2.bawah; }, null)],
      tanda: [['', '', 'Mengetahui,', ''].concat(new Array(nM + 2).fill(''), [(sk.kota ? sk.kota + ', ' : '') + d.tanggal]),
        ['', '', 'Kepala Sekolah', ''].concat(new Array(nM + 2).fill(''), ['Wali Kelas ' + d.kelas.nama]), [], [], [],
        ['', '', sk.kepsek || '-', ''].concat(new Array(nM + 2).fill(''), [d.kelas.waliNama || '-']),
        ['', '', 'NIP. ' + (sk.nipKepsek || '-'), ''].concat(new Array(nM + 2).fill(''), ['NIP. ' + (d.kelas.waliNip || '-')])],
      lebar: [5, 12, 30, 5].concat(d.mapel.map(function () { return 11; }), [9, 10, 10, 14, 7, 7, 7, 13])
    }]);
  },
  cetak: function (d, urut) {
    Cetak.muatAset().then(function () {
      Cetak.cetakHTML(Leger.html(d, urut), '@page { size: A4 landscape; margin: 0 } ' + Leger.css(), 'Leger ' + d.kelas.nama + ' ' + labelBulan(d.bulan));
    });
  },
  /* Jendela pratinjau: urutan (absen/peringkat), Unduh Excel, Cetak / Simpan PDF */
  buka: function (d) {
    var st = { urut: 'absen' };
    return Cetak.muatAset().then(function () {
      var m = Modal.buka({ kelas: 'leger-modal', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('sheet') + '</span><div><h3>Cetak Leger – ' + esc(d.kelas.nama) + '</h3><p>' + esc(labelBulan(d.bulan)) + ' · ' + d.rows.length + ' siswa · ' + d.mapel.length + ' mapel · A4 lanskap</p></div><button class="tutup" data-tutup>' + ikon('x') + '</button></div>' +
        '<div class="modal-b"><div class="baris antara wrap" style="margin-bottom:12px"><div class="seg" role="tablist"><button data-u="absen" class="aktif">Urut nomor absen</button><button data-u="peringkat">Urut peringkat</button></div>' +
        (terkunci(d) ? '<span class="pil navy">' + ikon('lock') + ' Terbit</span>' : '<span class="pil oranye">' + ikon('triangle-alert') + ' Draf · nilai masih bisa berubah</span>') + '</div>' +
        '<div class="leger-pv" data-pv></div></div>' +
        '<div class="modal-f"><button class="btn" data-tutup>Tutup</button><button class="btn hijau-muda" data-excel>' + ikon('file-spreadsheet') + ' Unduh Excel</button><button class="btn biru" data-cetak>' + ikon('printer') + ' Cetak / Simpan PDF</button></div>' });
      var pv = m.el.querySelector('[data-pv]');
      var gambar = function () {
        pv.innerHTML = Leger.html(d, st.urut);
        var lg = pv.querySelector('.leger'), s = Math.min(1, (pv.clientWidth - 2) / lg.offsetWidth);
        lg.style.transform = 'scale(' + s + ')'; lg.style.transformOrigin = '0 0'; pv.style.height = Math.ceil(lg.offsetHeight * s) + 'px';
      };
      setTimeout(gambar, 30);
      $$('[data-u]', m.el).forEach(function (b) { b.onclick = function () { st.urut = b.getAttribute('data-u'); $$('[data-u]', m.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); }; });
      m.el.querySelector('[data-excel]').onclick = function () { try { Leger.excel(d, st.urut); toast('Leger Excel diunduh', d.kelas.nama + ' · ' + labelBulan(d.bulan), 'ok', 3000); } catch (e) { tampilGalat(e); } };
      m.el.querySelector('[data-cetak]').onclick = function () { Leger.cetak(d, st.urut); };
    });
  }
};
