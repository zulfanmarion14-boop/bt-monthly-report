/* cetak.js — Raport A4 (pratinjau & cetak/simpan PDF), QR verifikasi, cetak tabel ke PDF, dan slip thermal
 * 58/80 mm (pola gas-struk-resi-printer): template direktif, pratinjau, dialog cetak, RawBT, Web Bluetooth ESC/POS. */
'use strict';
var Cetak = {
  aset: { logo: '', ttd: '' },
  muatAset: function () {
    var sk = Sesi.boot && Sesi.boot.sekolah;
    if (!sk || (!sk.logo && !sk.ttd)) return Promise.resolve(Cetak.aset);
    return Q('sekolah.aset', {}).then(function (a) { Cetak.aset = a || Cetak.aset; return Cetak.aset; }, function () { return Cetak.aset; });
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
  /* Model raport dari paket kelas.data (staf) */
  model: function (d, r) {
    var b = Sesi.boot, sk = b.sekolah;
    var mapel = d.mapel.map(function (m, i) { var v = r.nilai[m.id]; v = v === undefined ? null : v; return { no: i + 1, nama: m.lengkap, singkat: m.nama, nilai: v, predikat: predikat(v), kkm: m.kkm }; });
    return { sekolah: sk, siswa: { id: r.id, nama: r.nama, nis: r.nis, nisn: r.nisn }, kelas: { nama: d.kelas.nama, wali: d.kelas.waliNama, nipWali: d.kelas.waliNip },
      bulan: d.bulan, periode: labelBulan(d.bulan), tanggal: (sk.kota ? sk.kota + ', ' : '') + d.tanggal, mapel: mapel, rata: r.rata, kategori: kategori(r.rata),
      absen: { s: r.s, i: r.i, a: r.a, he: r.he, hadir: r.hadir }, catatan: r.catatan, terbit: r.terbit, kode: r.kode, url: r.kode ? Cetak.urlVerif(r.kode) : '',
      peringkat: r.peringkat ? { ke: r.peringkat, dari: r.dariPeringkat } : null, tampilPeringkat: d.peringkatOrtu !== false && !!r.peringkat };
  },
  /* Model raport dari ortu.data */
  modelOrtu: function (o) {
    var b = Sesi.boot, sk = b.sekolah, d = o.detail;
    return { sekolah: sk, siswa: o.siswa, kelas: { nama: o.kelas, wali: o.wali || '', nipWali: '' }, bulan: d.bulan, periode: d.periode, tanggal: '',
      mapel: d.mapel, rata: d.rata, kategori: d.kategori, absen: d.absen, catatan: d.catatan, terbit: true, kode: d.kode, url: d.kode ? Cetak.urlVerif(d.kode) : '',
      peringkat: d.peringkat || null, tampilPeringkat: !!d.peringkat };
  },
  a4: function (m) {
    var a = Cetak.aset, sk = m.sekolah;
    var kelasP = function (p) { return /^A/.test(p) ? 'pA' : /^B/.test(p) ? 'pB' : p === '-' ? '' : 'pC'; };
    return '<div class="a4">' + (m.terbit ? '' : '<div class="cap-draf">DRAF</div>') +
      '<div class="kop"><div class="logo">' + (a.logo ? '<img src="' + a.logo + '" alt="">' : Shell.lambang().replace('#fff', '#0B2D5E')) + '</div><div class="kop-t"><small>' + esc(String(sk.yayasan || '').toUpperCase()) + '</small><b>' + esc(String(sk.nama).toUpperCase()) + '</b><span>' + esc(sk.alamat) + (sk.telepon ? ' • Telp. ' + esc(sk.telepon) : '') + '</span></div><div></div></div>' +
      '<div class="judul"><b>LAPORAN PERKEMBANGAN BELAJAR SISWA</b><span>Periode Bulan ' + esc(m.periode) + '</span></div>' +
      '<div class="idn"><span>Nama Siswa</span><b>: ' + esc(m.siswa.nama) + '</b><span>Kelas</span><b>: ' + esc(m.kelas.nama) + '</b><span>NIS / NISN</span><b>: ' + esc(m.siswa.nis) + (m.siswa.nisn ? ' / ' + esc(m.siswa.nisn) : '') + '</b><span>Periode</span><b>: ' + esc(m.periode) + '</b></div>' +
      '<h4>A. Capaian Nilai Akademik</h4><table><thead><tr><th class="n" style="width:46px">No</th><th>Mata Pelajaran</th><th class="n" style="width:80px">Nilai</th><th class="n" style="width:100px">Predikat</th></tr></thead><tbody>' +
      m.mapel.map(function (x) { return '<tr><td class="n">' + x.no + '</td><td>' + esc(x.nama) + '</td><td class="n">' + (x.nilai === null ? '-' : fmtR(x.nilai)) + '</td><td class="n ' + kelasP(x.predikat) + '">' + esc(x.predikat) + '</td></tr>'; }).join('') +
      '<tr class="rata"><td colspan="2" style="text-align:right">Rata-rata Nilai</td><td class="n">' + fmt1(m.rata) + '</td><td class="n">' + esc(m.kategori) + '</td></tr>' +
      (m.tampilPeringkat ? '<tr class="rata pk"><td colspan="2" style="text-align:right">Peringkat Kelas</td><td class="n" colspan="2">' + m.peringkat.ke + ' dari ' + m.peringkat.dari + ' siswa</td></tr>' : '') + '</tbody></table>' +
      '<div class="bawah2"><div><h4>B. Ringkasan Kehadiran</h4><div class="hadir"><div><span>Sakit (S)</span><b>' + m.absen.s + '</b></div><div><span>Izin (I)</span><b>' + m.absen.i + '</b></div><div><span>Alpa (A)</span><b>' + m.absen.a + '</b></div></div>' +
      '<div style="font-size:8.5pt;color:#5B6B82;margin-top:6px">Kehadiran ' + (m.absen.hadir === null ? '-' : m.absen.hadir + '%') + ' dari ' + m.absen.he + ' hari efektif</div></div>' +
      '<div><h4>C. Catatan Wali Kelas</h4><div class="cat">' + (esc(m.catatan) || '<span style="color:#5B6B82">-</span>') + '</div></div></div>' +
      '<div class="ttd"><div><small>Mengetahui,</small><b>Kepala Sekolah</b><div class="ruang">' + (a.ttd && m.terbit ? '<img src="' + a.ttd + '" alt="">' : '') + '</div><u>' + esc(sk.kepsek) + '</u><div class="nip">NIP. ' + esc(sk.nipKepsek || '-') + '</div></div>' +
      '<div><small>' + esc(m.tanggal) + '</small><b>Wali Kelas ' + esc(m.kelas.nama) + '</b><div class="ruang"></div><u>' + esc(m.kelas.wali || '-') + '</u><div class="nip">NIP. ' + esc(m.kelas.nipWali || '-') + '</div></div>' +
      '<div class="qr">' + (m.kode ? '<div class="kotak-qr">' + Cetak.qrSvg(m.url) + '</div><span>Pindai untuk verifikasi keaslian</span><span style="font-family:monospace">' + esc(m.kode) + '</span>' : '<div class="qr-kosong">QR verifikasi muncul setelah raport terbit</div>') + '</div></div></div>';
  },
  cetakHTML: function (html, gaya, judul) {
    var c = $('#cetak'), s = document.createElement('style'), judulLama = document.title;
    s.id = 'gaya-cetak'; s.textContent = gaya || '@page { size: A4 portrait; margin: 0 }';
    document.head.appendChild(s); c.innerHTML = html; if (judul) document.title = judul;
    var bersih = function () { c.innerHTML = ''; s.remove(); document.title = judulLama; window.removeEventListener('afterprint', bersih); };
    window.addEventListener('afterprint', bersih);
    var img = $$('img', c).filter(function (i) { return !i.complete; });
    Promise.all(img.map(function (i) { return new Promise(function (ok) { i.onload = i.onerror = ok; }); })).then(function () { setTimeout(function () { window.print(); }, 60); });
  },
  /* Cetak satu/banyak raport. Bertahap per 8 halaman agar tampilan tetap responsif + modal progres. */
  raport: function (models, opsi) {
    opsi = opsi || {};
    return Cetak.muatAset().then(function () {
      if (models.length === 1 && !opsi.progres) return Cetak.cetakHTML(Cetak.a4(models[0]), null, models[0].siswa.nama + ' - Raport ' + models[0].periode);
      var batal = false, m = Modal.buka({ kunci: true, kelas: 'sedang', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('printer') + '</span><div><h3 data-j>Menyiapkan 0/' + models.length + '…</h3><p>Mohon tunggu, sistem sedang menyusun berkas raport kelas ' + esc(models[0].kelas.nama) + '.</p></div></div>' +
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
          setTimeout(function () { m.tutup(); Cetak.cetakHTML(html.join(''), null, 'Raport ' + models[0].kelas.nama + ' ' + models[0].periode); ok(true); }, 250);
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
  unduhRaport: function (s, bulan, cadangan) {
    return T('raport.unduh', { s: s, bulan: bulan }).then(function (r) {
      if (r.cetak || !r.b64) return cadangan ? Promise.resolve(cadangan()).then(function (m) { return Cetak.raport([m]); }) : null;
      unduhB64(r.b64, r.nama); toast('PDF diunduh', r.nama, 'ok');
    });
  }
};

/* ============================================================ SLIP THERMAL */
var Slip = {
  kolom: function (k) { return k === '80' ? 48 : 32; },
  data: function (m) {
    return { SEKOLAH: m.sekolah.nama, ALAMAT: m.sekolah.alamat, PERIODE: m.periode, NAMA: m.siswa.nama, NIS: m.siswa.nis, KELAS: m.kelas.nama,
      MAPEL: m.mapel.map(function (x) { return { NAMA: x.singkat || x.nama, NILAI: x.nilai === null ? '-' : fmtR(x.nilai), PREDIKAT: x.predikat }; }),
      RATA: fmt1(m.rata), KATEGORI: m.kategori, PERINGKAT: m.tampilPeringkat ? m.peringkat.ke + ' dari ' + m.peringkat.dari : '', HADIR: m.absen.hadir === null ? '-' : m.absen.hadir, S: m.absen.s, I: m.absen.i, A: m.absen.a,
      TERBIT: m.terbit ? 'YA' : '', KODE: m.kode || '', URL_VERIFIKASI: m.url || '', WALI: m.kelas.wali || '' };
  },
  isi: function (tpl, v) {
    var ganti = function (s, d) {
      return s.replace(/\{\{(\w+)((?:\|[\w:]+)*)\}\}/g, function (_, k, mods) {
        var x = d[k] === undefined ? v[k] : d[k]; x = x === undefined || x === null ? '' : String(x);
        (mods || '').split('|').filter(String).forEach(function (md) { if (md === 'kapital') x = x.toUpperCase(); if (md === 'kecil') x = x.toLowerCase(); if (md === 'kosong0' && (x === '0' || x === '0,0')) x = ''; });
        return x;
      });
    };
    tpl = tpl.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, function (_, k, isi) { return (v[k] || []).map(function (it) { return ganti(isi, it); }).join(''); });
    tpl = tpl.replace(/\{\{\?(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, function (_, k, isi) { return v[k] ? isi : ''; });
    return ganti(tpl, {});
  },
  urai: function (tpl, v) {
    return Slip.isi(tpl, v).split('\n').map(function (l) {
      var o = { al: 'L', b: false, s: '' }, m;
      if (/^\s*\/\//.test(l)) return null;
      while ((m = l.match(/^\[(C|L|R|B|2|H|LR|-|=|BOX|QR|LOGO|FEED|CUT)\]/))) {
        var d = m[1]; l = l.slice(m[0].length);
        if (d === 'C' || d === 'L' || d === 'R') o.al = d; else if (d === 'B') o.b = true; else if (d === '2' || d === 'H') o.s = d;
        else if (d === 'LR') o.lr = true; else if (d === '-' || d === '=') o.garis = d; else if (d === 'BOX') o.kotak = true;
        else if (d === 'QR') o.qr = true; else if (d === 'LOGO') o.logo = true; else if (d === 'FEED') o.feed = true; else if (d === 'CUT') o.cut = true;
      }
      if (o.qr) o.teks = l.trim() || v.URL_VERIFIKASI || v.KODE; else o.teks = l;
      return o;
    }).filter(function (o) { return o && !(o.teks === '' && !o.garis && !o.qr && !o.feed && !o.cut && !o.logo); });
  },
  html: function (baris, kertas) {
    var k = Slip.kolom(kertas);
    return '<div class="slip k' + kertas + '">' + baris.map(function (o) {
      if (o.garis) return '<div class="l">' + (o.garis === '=' ? '='.repeat(k) : '-'.repeat(k)) + '</div>';
      if (o.qr) return o.teks ? '<div class="qr">' + Cetak.qrSvg(o.teks) + '</div>' : '';
      if (o.logo) return Cetak.aset.logo ? '<div class="qr"><img src="' + Cetak.aset.logo + '" style="max-width:24mm" alt=""></div>' : '';
      if (o.feed) return '<div class="l">&nbsp;</div>'; if (o.cut) return '<div class="potong"></div>';
      var cls = 'l ' + (o.al === 'C' ? 'c' : o.al === 'R' ? 'r' : '') + (o.b ? ' b' : '') + (o.s === '2' ? ' x2' : o.s === 'H' ? ' h2' : '');
      if (o.kotak) return '<div class="box">' + esc(o.teks) + '</div>';
      if (o.lr) { var p = o.teks.split('||'); return '<div class="lr' + (o.b ? ' b' : '') + '"><span>' + esc(p[0]) + '</span><span>' + esc(p[1] || '') + '</span></div>'; }
      return '<div class="' + cls + '">' + esc(o.teks) + '</div>';
    }).join('') + '</div>';
  },
  ascii: function (s) { return String(s).replace(/[–—]/g, '-').replace(/[•·]/g, '*').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/✓|✔/g, 'v').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, ''); },
  bungkus: function (s, n) { var out = []; s = Slip.ascii(s); while (s.length > n) { var i = s.lastIndexOf(' ', n); if (i < n / 2) i = n; out.push(s.slice(0, i)); s = s.slice(i).replace(/^ /, ''); } out.push(s); return out; },
  escpos: function (baris, kertas) {
    var k = Slip.kolom(kertas), b = [0x1b, 0x40], tulis = function (s) { for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i)); b.push(0x0a); };
    baris.forEach(function (o) {
      if (o.garis) { b.push(0x1b, 0x61, 0); tulis((o.garis === '=' ? '=' : '-').repeat(k)); return; }
      if (o.feed) { b.push(0x1b, 0x64, 2); return; } if (o.cut) { b.push(0x1b, 0x64, 3, 0x1d, 0x56, 0x42, 0x00); return; } if (o.logo) return;
      if (o.qr) {
        if (!o.teks) return; var d = Slip.ascii(o.teks), n = d.length + 3;
        b.push(0x1b, 0x61, 1, 0x1d, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0x00, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x43, kertas === '80' ? 7 : 5, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31, 0x1d, 0x28, 0x6b, n % 256, n >> 8, 0x31, 0x50, 0x30);
        for (var i = 0; i < d.length; i++) b.push(d.charCodeAt(i));
        b.push(0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30, 0x0a); return;
      }
      var lebar = o.s === '2' ? Math.floor(k / 2) : k;
      b.push(0x1b, 0x61, o.al === 'C' || o.kotak ? 1 : o.al === 'R' ? 2 : 0, 0x1b, 0x45, o.b || o.kotak ? 1 : 0, 0x1d, 0x21, o.s === '2' ? 0x11 : o.s === 'H' ? 0x01 : 0x00, 0x1d, 0x42, o.kotak ? 1 : 0);
      if (o.lr) {
        var p = o.teks.split('||'), kiri = Slip.ascii(p[0]), kanan = Slip.ascii(p[1] || '');
        if (kiri.length + kanan.length + 1 <= lebar) tulis(kiri + ' '.repeat(lebar - kiri.length - kanan.length) + kanan);
        else { Slip.bungkus(kiri, lebar).forEach(tulis); tulis(' '.repeat(Math.max(0, lebar - kanan.length)) + kanan); }
      } else Slip.bungkus(o.teks, lebar).forEach(tulis);
      b.push(0x1b, 0x45, 0, 0x1d, 0x21, 0, 0x1d, 0x42, 0);
    });
    return new Uint8Array(b);
  },
  teksWA: function (baris, kertas) {
    var k = Slip.kolom(kertas);
    return baris.filter(function (o) { return !o.qr && !o.feed && !o.cut && !o.logo; }).map(function (o) {
      if (o.garis) return (o.garis === '=' ? '=' : '-').repeat(Math.min(k, 24));
      if (o.lr) { var p = o.teks.split('||'); return p[0] + ': ' + (p[1] || ''); }
      return o.b ? '*' + o.teks.trim() + '*' : o.teks;
    }).join('\n');
  },
  keBrowser: function (baris, kertas) { Cetak.cetakHTML(Slip.html(baris, kertas), '@page { size: ' + kertas + 'mm auto; margin: 0 } body { margin: 0 }', 'Slip raport'); },
  keRawBT: function (bytes) { var s = ''; bytes.forEach(function (x) { s += String.fromCharCode(x); }); location.href = 'rawbt:base64,' + btoa(s); },
  keBluetooth: function (bytes) {
    if (!navigator.bluetooth) return Promise.reject(new Error('Browser ini tidak mendukung Web Bluetooth. Pakai Chrome Android/desktop, atau aplikasi RawBT.'));
    var layanan = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb'];
    return navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: layanan }).then(function (dev) { return dev.gatt.connect(); }).then(function (srv) {
      return srv.getPrimaryServices().then(function (sv) {
        return Promise.all(sv.map(function (s) { return s.getCharacteristics().catch(function () { return []; }); })).then(function (all) {
          var ch = [].concat.apply([], all).filter(function (c) { return c.properties.write || c.properties.writeWithoutResponse; })[0];
          if (!ch) throw new Error('Printer tidak menyediakan karakteristik tulis.');
          var i = 0, potong = 100;
          return (function kirim() { if (i >= bytes.length) { srv.disconnect(); return; } var c = bytes.slice(i, i + potong); i += potong; return (ch.properties.writeWithoutResponse ? ch.writeValueWithoutResponse(c) : ch.writeValue(c)).then(function () { return jeda(20); }).then(kirim); })();
        });
      });
    });
  },
  dialog: function (m) {
    var b = Sesi.boot.slip, kertas = bacaLokal('bt_slip_kertas', b.kertas || '58');
    Cetak.muatAset().then(function () {
      var gambar = function () { return Slip.urai(b.template, Slip.data(m)); };
      var md = Modal.buka({ kelas: 'sedang', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('receipt') + '</span><div><h3>Slip Ringkas (Printer Thermal)</h3><p>' + esc(m.siswa.nama) + ' · ' + esc(m.periode) + '</p></div><button class="tutup" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
        '<div class="modal-b"><div class="baris wrap" style="margin-bottom:14px"><span class="lbl" style="margin:0">Kertas</span><div class="seg" data-kertas><button data-k="58">58 mm</button><button data-k="80">80 mm</button></div></div>' +
        '<div style="background:#EEF2F8;border-radius:14px;padding:18px;max-height:46vh;overflow:auto" data-pratinjau></div>' + (m.terbit ? '' : '<div class="info oranye" style="margin-top:12px">' + ikon('triangle-alert') + '<span>Raport belum terbit: slip belum memuat QR verifikasi.</span></div>') + '</div>' +
        '<div class="modal-f"><button class="btn" data-c="wa">' + ikon('copy') + ' Salin teks WA</button><button class="btn" data-c="bt">' + ikon('bluetooth') + ' Bluetooth</button><button class="btn" data-c="rawbt">' + ikon('smartphone') + ' RawBT</button><button class="btn utama" data-c="browser">' + ikon('printer') + ' Cetak</button></div>' });
      var segar = function () {
        $$('[data-kertas] button', md.el).forEach(function (x) { x.classList.toggle('aktif', x.getAttribute('data-k') === kertas); });
        md.el.querySelector('[data-pratinjau]').innerHTML = Slip.html(gambar(), kertas);
      };
      md.el.querySelector('[data-kertas]').onclick = function (e) { var x = e.target.closest('[data-k]'); if (x) { kertas = x.getAttribute('data-k'); simpanLokal('bt_slip_kertas', kertas); segar(); } };
      md.el.querySelector('.modal-f').onclick = function (e) {
        var x = e.target.closest('[data-c]'); if (!x) return; var c = x.getAttribute('data-c'), bar = gambar();
        if (c === 'browser') { md.tutup(); Slip.keBrowser(bar, kertas); }
        if (c === 'rawbt') Slip.keRawBT(Slip.escpos(bar, kertas));
        if (c === 'wa') salinTeks(Slip.teksWA(bar, kertas));
        if (c === 'bt') { x.classList.add('memuat'); Slip.keBluetooth(Slip.escpos(bar, kertas)).then(function () { toast('Terkirim ke printer', '', 'ok'); }, function (e2) { if (e2 && e2.name !== 'NotFoundError') tampilGalat(e2, 'Bluetooth gagal'); else if (e2 && /not support|tidak mendukung/i.test(e2.message)) tampilGalat(e2); }).then(function () { x.classList.remove('memuat'); }); }
      };
      segar();
    });
  }
};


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
    return '<div class="leger"><style>' + Leger.gaya + '</style>' +
      '<div class="lg-kop"><div class="lg-logo">' + (a.logo ? '<img src="' + a.logo + '" alt="">' : Shell.lambang().replace('#fff', '#0B2D5E')) + '</div><div><small>' + esc(String(sk.yayasan || '').toUpperCase()) + '</small><b>' + esc(String(sk.nama || '').toUpperCase()) + '</b><span>' + esc(sk.alamat || '') + '</span></div>' +
      '<div class="lg-st">' + (terbit ? 'TERBIT · TERKUNCI' : 'DRAF · dapat berubah') + '</div></div>' +
      '<div class="lg-judul"><b>' + esc(Leger.judul(d)) + '</b><span>' + esc(Leger.info(d)) + '</span></div>' +
      '<table class="lg"><thead><tr><th rowspan="2" style="width:26px">No</th><th rowspan="2">NIS</th><th rowspan="2" class="nm">Nama Siswa</th><th rowspan="2" style="width:24px">L/P</th>' +
      (d.mapel.length ? '<th colspan="' + d.mapel.length + '">Nilai Mata Pelajaran</th>' : '') + '<th rowspan="2">Jumlah</th><th rowspan="2">Rata-rata</th><th rowspan="2">Peringkat</th><th rowspan="2">Keterangan</th><th colspan="4">Kehadiran</th></tr><tr>' +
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
      judul: [String(sk.nama || '').toUpperCase(), Leger.judul(d), Leger.info(d) + (terkunci(d) ? ' · TERBIT' : ' · DRAF')],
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
      Cetak.cetakHTML(Leger.html(d, urut), '@page { size: A4 landscape; margin: 0 } ' + Leger.gaya, 'Leger ' + d.kelas.nama + ' ' + labelBulan(d.bulan));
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
