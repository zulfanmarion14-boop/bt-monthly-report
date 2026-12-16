/* halaman2.js — Halaman: raport bulanan (terbit, pratinjau 2 lembar, cetak massal, arsip PDF), WhatsApp,
 * data siswa / master data (siswa, kelas & mapel, pengguna, tahun ajaran), dan pengaturan sistem Superadmin. */
'use strict';

/* ============================================================ LOGO, TTD & STEMPEL (Wali Kelas & Superadmin)
 * Sekolah: logo kiri & kanan kop raport, TTD & stempel kepala sekolah. Per kelas: TTD & stempel wali kelas.
 * Gambar diperkecil di perangkat; latar putih foto tanda tangan/stempel bisa dibuat transparan otomatis. */
var ASET_SLOT = {
  logoKiri: ['Logo kiri', 'Kop raport sebelah kiri (logo sekolah); juga tampil di aplikasi.', 'image', 360, 'logo'],
  logoKanan: ['Logo kanan', 'Kop raport sebelah kanan, mis. logo yayasan/dinas. Opsional.', 'image', 360, 'logoKanan'],
  ttdKepsek: ['Tanda tangan kepala sekolah', 'Foto/pindaian tanda tangan di atas kertas putih.', 'signature', 620, 'ttd'],
  stempelKepsek: ['Stempel kepala sekolah', 'Dicetak menumpuk di sebelah kiri tanda tangan kepala sekolah.', 'stamp', 520, 'stempel'],
  ttdWali: ['Tanda tangan wali kelas', 'Khusus kelas ini.', 'signature', 620, 'ttdWali'],
  stempelWali: ['Stempel wali kelas', 'Khusus kelas ini; menumpuk di kiri tanda tangan wali kelas.', 'stamp', 520, 'stempelWali']
};
function gambarAset(file, maks, latarPutih) {
  return new Promise(function (ok, gagal) {
    if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar PNG atau JPG.'));
    var img = new Image(); img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s)); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
      if (latarPutih) {                                                   // putih → transparan (tepi dihaluskan)
        var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
        for (var i = 0; i < p.length; i += 4) {
          var mn = Math.min(p[i], p[i + 1], p[i + 2]), mx = Math.max(p[i], p[i + 1], p[i + 2]);
          if (mx - mn < 40) { if (mn > 222) p[i + 3] = 0; else if (mn > 185) p[i + 3] = Math.round(p[i + 3] * (222 - mn) / 37); }
        }
        g.putImageData(d, 0, 0);
      }
      var u = c.toDataURL('image/png'); if (u.length > 690000) u = c.toDataURL('image/webp', .9);
      if (u.length > 690000) return gagal(new Error('Gambar terlalu besar, coba gambar yang lebih kecil.'));
      ok(u);
    }; img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); }; img.src = URL.createObjectURL(file);
  });
}
function panelAset(ctx, kelas, opsi) {
  opsi = opsi || {};
  var slot = function (j) {
    var m = ASET_SLOT[j], a = Cetak.aset[m[4]], ttd = m[2] !== 'image';
    return '<div class="aset-slot" data-slot="' + j + '"><div class="aset-pv' + (ttd ? ' catur' : '') + '" data-aset-pv="' + j + '">' + (a ? '<img src="' + a + '" alt="' + esc(m[0]) + '">' : ikon(m[2], 'b')) + '</div>' +
      '<div class="aset-info"><b>' + esc(m[0]) + '</b><small>' + esc(m[1]) + '</small><div class="baris wrap" style="gap:6px;margin-top:8px">' +
      '<label class="btn kecil">' + ikon('upload', 'k') + ' ' + (a ? 'Ganti' : 'Pilih gambar') + '<input type="file" accept="image/png,image/jpeg,image/webp" data-aset-file="' + j + '" hidden></label>' +
      (a ? '<button type="button" class="btn kecil teks" style="color:var(--merah)" data-aset-hapus="' + j + '">' + ikon('trash-2', 'k') + ' Hapus</button>' : '') + '</div>' +
      (ttd ? '<label class="saklar kecil" style="margin-top:6px"><input type="checkbox" data-aset-putih="' + j + '" checked> Jadikan latar putih transparan</label>' : '') + '</div></div>';
  };
  var html = function () {
    return '<div class="aset-grup"><div class="aset-judul">' + ikon('school', 'k') + ' Kop raport &amp; kepala sekolah <span class="pil biru-t">Berlaku untuk semua kelas</span></div><div class="aset-grid">' +
      ['logoKiri', 'logoKanan', 'ttdKepsek', 'stempelKepsek'].map(slot).join('') + '</div></div>' +
      (kelas && !opsi.hanyaSekolah ? '<div class="aset-grup"><div class="aset-judul">' + ikon('users-round', 'k') + ' Wali kelas <span class="pil ungu">' + esc(namaKelas(kelas)) + '</span></div><div class="aset-grid">' + ['ttdWali', 'stempelWali'].map(slot).join('') + '</div></div>' : '');
  };
  var gambar = function () { var w = ctx.el.querySelector('[data-aset-panel]'); if (w) w.innerHTML = html(); };
  var kirim = function (j, data) {
    var el = ctx.el.querySelector('[data-slot="' + j + '"]'); if (el) el.classList.add('memuat');
    return T('aset.simpan', { jenis: j, data: data, kelas: kelas || undefined }).then(function (r) {
      Cetak.aset = r.aset; Data.tandaiBasi('sekolah.aset'); Data.tandaiBasi('auth.config'); gambar();
      toast(data ? 'Gambar disimpan' : 'Gambar dihapus', ASET_SLOT[j][0] + (data ? ' tampil di raport.' : ''), 'ok');
      if (j === 'logoKiri') Sesi.muatBoot().then(function () { Shell.siap = false; Shell.pasang(); Router.tampilkan({ diam: true }); });
    }).catch(function (e) { if (el) el.classList.remove('memuat'); tampilGalat(e); });
  };
  ctx.on('change', '[data-aset-file]', function (inp) {
    var j = inp.getAttribute('data-aset-file'), putih = ctx.el.querySelector('[data-aset-putih="' + j + '"]');
    gambarAset(inp.files && inp.files[0], ASET_SLOT[j][3], putih ? putih.checked : false).then(function (u) {
      var pv = ctx.el.querySelector('[data-aset-pv="' + j + '"]'); if (pv) pv.innerHTML = '<img src="' + u + '" alt="">';
      return kirim(j, u);
    }, tampilGalat);
  });
  ctx.on('click', '[data-aset-hapus]', function (b) {
    var j = b.getAttribute('data-aset-hapus');
    Modal.konfirmasi({ ikon: 'trash-2', warna: 'merah', judul: 'Hapus ' + ASET_SLOT[j][0].toLowerCase() + '?', ya: 'Ya, Hapus', yaKelas: 'merah',
      teks: /Wali$/.test(j) ? 'Raport kelas ' + esc(namaKelas(kelas)) + ' dicetak tanpa gambar ini.' : 'Raport semua kelas dicetak tanpa gambar ini.' }).then(function (ok) { if (ok) kirim(j, ''); });
  });
  ctx.nanti(function () { Cetak.muatAset(kelas || '').then(gambar); });
  return '<div data-aset-panel>' + html() + '</div>';
}

/* ============================================================ RAPORT BULANAN */
Router.daftar('raport', {
  judul: 'Raport Bulanan', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    var st = hst('raport', { tab: 'gen', idx: 0, lembar: 'semua' });
    var bisaAset = Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA'; if (st.tab === 'aset' && !bisaAset) st.tab = 'gen';
    var seg = '<div class="seg" role="tablist"><button data-aksi="tab" data-t="gen" class="' + (st.tab === 'gen' ? 'aktif' : '') + '">Generator Raport</button><button data-aksi="tab" data-t="arsip" class="' + (st.tab === 'arsip' ? 'aktif' : '') + '">Arsip Raport</button>' +
      (bisaAset ? '<button data-aksi="tab" data-t="aset" class="' + (st.tab === 'aset' ? 'aktif' : '') + '">' + ikon('stamp', 'k') + ' Logo, TTD &amp; Stempel</button>' : '') + '</div>';
    var kepala = '<div class="kepala"><div><h1>Raport Bulanan</h1><p>Kelola penerbitan, pratinjau, dan pencetakan raport bulanan siswa kelas ' + esc(namaKelas(S.kelas)) + '.</p></div><div class="aksi">' + seg + '</div></div>';
    if (st.tab === 'aset') {
      ctx.el.innerHTML = kepala + '<div class="kartu"><div class="kartu-h"><span class="ik-kotak ungu">' + ikon('stamp') + '</span><div><h2>Logo, Tanda Tangan &amp; Stempel</h2><p>Dicetak di kop dan kolom tanda tangan raport (pratinjau, cetak, PDF, dan unduhan orang tua). Gunakan PNG berlatar transparan atau foto di atas kertas putih.</p></div><div class="aksi">' + badgeKelas() + '</div></div>' +
        panelAset(ctx, S.kelas) + '<div class="baris" style="justify-content:flex-end;margin-top:18px"><button class="btn" data-aksi="lihatRaport">' + ikon('eye', 'k') + ' Lihat di pratinjau raport</button></div></div>';
      ctx.aksi({ tab: function (b) { st.tab = b.getAttribute('data-t'); Router.tampilkan(); }, kelas: function (b) { Shell.pilihKelas(b); },
        lihatRaport: function () { st.tab = 'gen'; st.lembar = 'semua'; Router.tampilkan(); } });
      return Promise.resolve();
    }
    if (st.tab === 'arsip') return Q('raport.arsip', { kelas: S.kelas }).then(function (a) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = kepala + '<div class="kartu"><div class="kartu-h"><span class="ik-kotak">' + ikon('archive') + '</span><div><h2>Arsip Raport – ' + esc(namaKelas(S.kelas)) + '</h2><p>Riwayat penerbitan per bulan dan kelengkapan PDF di Google Drive.</p></div><div class="aksi">' + badgeKelas() + '</div></div>' +
        (a.length ? Tabel(ctx, { id: 'arsip', baris: a, kartu: true, cari: false, satuan: 'periode', tanpaUrut: true, kolom: [
          { k: 'label', label: 'Periode', kc: 'k-judul', render: function (r) { return '<b>' + esc(r.label) + '</b>'; } },
          { k: 'status', label: 'Status', kc: 'k-kanan', render: function (r) { return r.status === 'Terbit' ? '<span class="pil navy">' + ikon('lock') + ' Terbit</span>' : '<span class="pil oranye titik">' + esc(r.status) + '</span>'; } },
          { k: 'waktu', label: 'Diterbitkan', lbl: 'Terbit', render: function (r) { return esc(r.waktu || '-'); } },
          { k: 'oleh', label: 'Oleh', lbl: 'Oleh', render: function (r) { return esc(r.oleh || '-'); } },
          { k: 'pdf', label: 'PDF di Drive', lbl: 'PDF', render: function (r) { return r.jumlah ? r.pdf + '/' + r.jumlah : '-'; } },
          { k: 'aksi', label: 'Aksi', kc: 'k-penuh', render: function (r) { return '<button class="btn kecil" data-aksi="lihat" data-b="' + r.bulan + '">' + ikon('eye', 'k') + ' Lihat</button>' + (r.dibuka ? ' <span class="pil oranye" title="' + esc(r.dibuka.alasan) + '">Pernah dibuka</span>' : ''); } }] })
          : '<div class="kosong"><div class="gbr">' + ikon('archive', 'b') + '</div><h3>Belum ada raport terbit</h3><p>Raport yang sudah diterbitkan akan muncul di sini.</p></div>') + '</div>';
      ctx.aksi({ tab: function (b) { st.tab = b.getAttribute('data-t'); Router.tampilkan(); }, kelas: function (b) { Shell.pilihKelas(b); },
        lihat: function (b) { st.tab = 'gen'; S.set('bulan', b.getAttribute('data-b')); } });
    });
    return Promise.all([ambilKelas(), Cetak.muatAset()]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], kunci = terkunci(d), me = Sesi.me, adm = me.peran === 'SA' || me.peran === 'AD', n = d.rows.length;
      st.idx = Math.min(st.idx, Math.max(0, n - 1));
      var chip = function (ok, teksOk, teksBelum) { return ok ? '<span class="pil hijau besar">' + ikon('circle-check') + ' ' + teksOk + ' ✓</span>' : '<span class="pil oranye besar">' + ikon('triangle-alert') + ' ' + teksBelum + ' ⚠</span>'; };
      var info = kunci ? '<div class="info" style="margin-top:4px">' + ikon('lock') + '<span>Diterbitkan oleh <b>' + esc(d.status.oleh) + '</b> pada ' + esc(d.status.waktu) + '. Nilai, kehadiran, dan catatan terkunci. Kode verifikasi QR berlaku.</span></div>'
        : d.status.dibuka ? '<div class="info oranye" style="margin-top:4px">' + ikon('lock-open') + '<span>Kunci dibuka oleh ' + esc(d.status.dibuka.oleh) + ' (' + esc(d.status.dibuka.waktu) + '): “' + esc(d.status.dibuka.alasan) + '”. Terbitkan ulang setelah revisi selesai.</span></div>' : '';
      var tombol = '<button class="btn" data-aksi="pratinjau">' + ikon('eye') + ' Pratinjau Raport</button>' +
        (kunci ? '<span class="pil navy besar">' + ikon('lock') + ' Terbit &amp; Terkunci</span>' + (me.peran === 'SA' ? '<button class="btn emas-garis" data-aksi="bukaKunci">' + ikon('lock-open') + ' Buka Kunci</button>' : '')
          : '<button class="btn biru" data-aksi="terbit"' + (n ? '' : ' disabled') + '>' + ikon('upload') + ' Terbitkan Raport</button>') +
        '<button class="btn utama" data-aksi="massal"' + (n ? '' : ' disabled') + '>' + ikon('printer') + ' Cetak Massal (' + n + ')</button>' +
        (me.peran === 'WK' || me.peran === 'SA' ? '<button class="btn" data-aksi="leger"' + (n ? '' : ' disabled') + '>' + ikon('sheet') + ' Cetak Leger</button>' : '') +
        (kunci ? '<button class="btn" data-aksi="arsipPdf">' + ikon('cloud-upload') + ' Arsip PDF ke Drive</button><a class="btn wa" href="#/wa">' + ikon('send') + ' Kirim WA</a>' : '') +
        (!kunci && adm && d.stat.belum ? '<button class="btn teks" data-aksi="izin">' + ikon('shield-check') + (d.status.izinKosong ? ' Izin terbit tidak lengkap: aktif' : ' Izinkan terbit tidak lengkap') + '</button>' : '');
      var r = d.rows[st.idx];
      ctx.el.innerHTML = kepala +
        '<div class="kartu" style="margin-bottom:24px"><div class="baris wrap"><button class="pil biru-t' + (Sesi.boot.kelas.length > 1 ? ' klik' : '') + '" data-aksi="kelas">' + ikon('graduation-cap') + ' Kelas ' + esc(d.kelas.nama) + '</button><h2 style="font-size:21px">Kesiapan Penerbitan Raport</h2><span class="kanan">' + pilStatus(d) + '</span></div>' +
        '<div class="siap-chip">' + chip(!d.stat.belum, 'Nilai lengkap', 'Nilai ' + d.stat.terisi + '/' + n) + chip(d.stat.absen === n, 'Kehadiran', 'Kehadiran ' + d.stat.absen + '/' + n) + chip(d.stat.catatan === n, 'Catatan ' + n + '/' + n, 'Catatan ' + d.stat.catatan + '/' + n) +
        (function () { var l2 = d.rows.filter(function (x) { return x.sikap; }).length; return chip(l2 === n, 'Lembar 2 ' + n + '/' + n, 'Lembar 2 ' + l2 + '/' + n); })() +
        (d.status.izinKosong && !kunci ? '<span class="pil ungu besar">' + ikon('shield-check') + ' Diizinkan terbit tidak lengkap</span>' : '') + '</div>' +
        '<div class="baris wrap">' + tombol + '</div>' + info + '</div>' +
        (n ? '<div class="pratinjau" data-pratinjau><div class="pratinjau-h"><span data-judul-p>PRATINJAU RAPORT 2 LEMBAR — ' + esc(String(r.nama).toUpperCase()) + '</span>' +
          '<div class="seg kecil" role="tablist" data-lembar>' + [['semua', 'Kedua lembar'], ['1', 'Lembar 1'], ['2', 'Lembar 2']].map(function (x) { return '<button data-aksi="lembar" data-l="' + x[0] + '" class="' + (st.lembar === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<span class="baris"><button class="btn ikon kecil" data-aksi="geser" data-n="-1" aria-label="Sebelumnya">' + ikon('chevron-left') + '</button>' +
          '<select class="select" data-pilih-siswa style="width:auto;min-height:38px">' + d.rows.map(function (x, i) { return '<option value="' + i + '"' + (i === st.idx ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join('') + '</select>' +
          '<button class="btn ikon kecil" data-aksi="geser" data-n="1" aria-label="Berikutnya">' + ikon('chevron-right') + '</button><span data-hal>Siswa ' + (st.idx + 1) + ' dari ' + n + '</span></span></div><div class="skala-a4" data-skala>' + pratinjauRapor(d, r, st.lembar) + '</div>' +
          '<div class="baris" style="justify-content:center;margin-top:16px;gap:10px"><button class="btn" data-aksi="cetakSatu">' + ikon('printer') + ' Cetak raport ini</button>' + (r.terbit ? '<button class="btn" data-aksi="unduhSatu">' + ikon('file-down') + ' Unduh PDF</button>' : '') + '</div></div>'
          : '<div class="kartu kosong"><p>Belum ada siswa aktif.</p></div>');
      var skala = function () { skalaRapor(ctx.el.querySelector('[data-skala]')); };
      var tampil = function (i) {
        st.idx = (i + n) % n; var x = d.rows[st.idx];
        ctx.el.querySelector('[data-skala]').innerHTML = pratinjauRapor(d, x, st.lembar); skala();
        ctx.el.querySelector('[data-judul-p]').textContent = 'PRATINJAU RAPORT 2 LEMBAR — ' + String(x.nama).toUpperCase();
        ctx.el.querySelector('[data-hal]').textContent = 'Siswa ' + (st.idx + 1) + ' dari ' + n; ctx.el.querySelector('[data-pilih-siswa]').value = st.idx;
      };
      ctx.nanti(skala); window.addEventListener('resize', skala); ctx.pergi(function () { window.removeEventListener('resize', skala); });
      ctx.on('change', '[data-pilih-siswa]', function (s) { tampil(+s.value); });
      aksiDasar(ctx, d, {
        leger: function () { Leger.buka(d); },
        tab: function (b) { st.tab = b.getAttribute('data-t'); Router.tampilkan(); },
        pratinjau: function () { var p = ctx.el.querySelector('[data-pratinjau]'); if (p) p.scrollIntoView({ behavior: 'smooth' }); },
        geser: function (b) { tampil(st.idx + +b.getAttribute('data-n')); },
        lembar: function (b) { st.lembar = b.getAttribute('data-l'); $$('[data-lembar] button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); tampil(st.idx); },
        cetakSatu: function () { Cetak.raport([Cetak.model(d, d.rows[st.idx])]); },
        unduhSatu: function (b) { var x = d.rows[st.idx]; b.classList.add('memuat'); Cetak.unduhRaport(x.id, d.bulan, function () { return Cetak.model(d, x); }).catch(tampilGalat).then(function () { b.classList.remove('memuat'); }); },
        massal: function () { Cetak.raport(d.rows.map(function (x) { return Cetak.model(d, x); }), { progres: true }); },
        izin: function () {
          if (d.status.izinKosong) return T('raport.izinkan', { kelas: d.kelas.id, bulan: d.bulan, izin: false, alasan: 'Cabut izin' }, { sesudah: [['kelas.data', pk()]] }).then(function () { Router.muatUlang(); }, tampilGalat);
          Modal.konfirmasi({ ikon: 'shield-check', warna: 'oranye', judul: 'Izinkan terbit tidak lengkap?', yaKelas: 'emas', ya: 'Ya, Izinkan',
            teks: d.stat.belum + ' siswa belum lengkap nilainya. Dengan izin ini wali kelas dapat menerbitkan raport; mapel kosong tampil sebagai “-”.',
            alasan: { label: 'Alasan izin', placeholder: 'Contoh: guru mapel PBO cuti, nilai menyusul bulan depan', min: 5 } }).then(function (hh) {
            if (hh) T('raport.izinkan', { kelas: d.kelas.id, bulan: d.bulan, alasan: hh.alasan }, { sesudah: [['kelas.data', pk()]] }).then(function () { toast('Izin diberikan', '', 'ok'); Router.muatUlang(); }, tampilGalat);
          });
        },
        terbit: function () {
          if (d.stat.belum && !d.status.izinKosong && !adm) { toast('Nilai belum lengkap', d.stat.belum + ' siswa belum lengkap. Lengkapi nilai atau minta Admin mengizinkan penerbitan.', 'awas', 6000); return; }
          var lengkap = !d.stat.belum && d.stat.absen === n;
          Modal.konfirmasi({ ikon: 'shield-check', judul: 'Konfirmasi Penerbitan Raport', ya: 'Ya, Terbitkan Raport',
            teks: 'Anda akan menerbitkan ' + n + ' raport bulanan untuk kelas ' + esc(d.kelas.nama) + ' periode ' + labelBulan(d.bulan) + '. Setelah diterbitkan, nilai dan catatan akan terkunci dan hanya dapat dibuka kembali oleh Superadmin.',
            ringkas: [['Total Siswa', n], ['Nilai & Kehadiran', lengkap ? 'Lengkap' : d.stat.terisi + '/' + n + ' · ' + d.stat.absen + '/' + n, lengkap ? 'tebal" style="color:var(--t-hijau)' : '" style="color:var(--t-oranye)'], ['Catatan', d.stat.catatan + '/' + n, d.stat.catatan === n ? '" style="color:var(--t-hijau)' : '" style="color:var(--t-oranye)']],
            tambahan: d.stat.belum && adm && !d.status.izinKosong ? '<label class="saklar" style="justify-self:start"><input type="checkbox" data-opsi="izin"> Izinkan terbit walau ' + d.stat.belum + ' siswa belum lengkap</label>' : '' })
            .then(function (hh) {
              if (!hh) return;
              return T('raport.terbit', { kelas: d.kelas.id, bulan: d.bulan, izinkanKosong: !!hh.izin }, { sesudah: [['kelas.data', pk()]] }).then(function (res) {
                toast('Raport diterbitkan', res.terbit + ' raport terkunci dan siap dikirim ke orang tua. PDF arsip dibuat otomatis di latar.', 'ok', 6000); Router.muatUlang();
              }, tampilGalat);
            });
        },
        arsipPdf: function () { arsipPdf(d); }
      });
    });
  }
});
/* Pratinjau raport di layar: lembar 1, lembar 2, atau keduanya (diperkecil mengikuti lebar layar). */
function pratinjauRapor(d, r, lembar) {
  var m = Cetak.model(d, r), o = Cetak.opsi();
  return lembar === '1' ? CC.raporHtml.satu(m, o) : lembar === '2' ? CC.raporHtml.dua(m, o) : CC.raporHtml.lembar(m, o);
}
function skalaRapor(w) {
  if (!w) return; var a = w.querySelector('.rp'); if (!a) return;
  a.style.transform = ''; var s = Math.min(1, w.clientWidth / a.offsetWidth);
  a.style.transform = 'scale(' + s + ')'; a.style.margin = s < 1 ? '0' : '0 auto'; w.style.height = Math.ceil(a.offsetHeight * s) + 'px';
}
function arsipPdf(d) {
  var antre = d.rows.map(function (r) { return r.id; }), selesai = 0, batal = false, n = antre.length;
  var m = Modal.buka({ kunci: true, kelas: 'sedang', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('printer') + '</span><div><h3 data-j>Membuat PDF 0/' + n + '…</h3><p>Mohon tunggu, sistem sedang menyusun berkas raport kelas ' + esc(d.kelas.nama) + ' ke Google Drive.</p></div></div>' +
    '<div class="modal-b"><div class="baris antara kecil"><span>Progres Pembuatan Berkas</span><b data-p style="color:var(--biru)">0% Selesai</b></div><div class="bar tebal" style="margin:8px 0 14px"><i class="biru" data-b style="width:0"></i></div>' +
    '<div class="tbl-wrap" style="max-height:260px">' + d.rows.map(function (r, i) { return '<div class="baris antara" style="padding:12px 16px;border-top:' + (i ? '1px solid var(--garis-2)' : '0') + '" data-r="' + r.id + '"><span><b>' + esc(r.nama) + '</b><br><small class="redup">' + esc(r.nis) + '</small></span><span class="pil" data-s>Menunggu</span></div>'; }).join('') + '</div></div>' +
    '<div class="modal-f"><button class="btn" data-batal>Batalkan</button></div>' });
  var tombol = m.el.querySelector('[data-batal]');
  tombol.onclick = function () { batal = true; m.tutup(); toast('Dihentikan', selesai + ' dari ' + n + ' PDF sudah dibuat. Sisanya dibuat otomatis oleh pemicu server.', 'info'); };
  var setSt = function (id, cls, teks) { var x = m.el.querySelector('[data-r="' + id + '"] [data-s]'); if (x) { x.className = 'pil ' + cls; x.innerHTML = teks; x.closest('[data-r]').scrollIntoView({ block: 'nearest' }); } };
  (function lanjut() {
    if (batal) return;
    if (!antre.length) { m.el.querySelector('[data-j]').textContent = 'Selesai: ' + selesai + '/' + n + ' PDF'; tombol.textContent = 'Tutup'; tombol.onclick = function () { m.tutup(); Router.muatUlang(true); }; return; }
    var paket = antre.splice(0, 3);
    paket.forEach(function (id) { setSt(id, 'biru-t', ikon('loader-circle', 'k putar') + ' Sedang memproses…'); });
    T('raport.pdfBatch', { kelas: d.kelas.id, bulan: d.bulan, ids: paket }, { diam: true, batasMs: 90000 }).then(function (r) {
      r.hasil.forEach(function (h) { if (h.ok) { selesai++; setSt(h.id, 'hijau', '✓ Selesai'); } else if (h.lanjut) { antre.push(h.id); setSt(h.id, '', 'Menunggu'); } else setSt(h.id, 'merah', ikon('circle-alert', 'k') + ' Gagal'); });
      var p = Math.round(selesai / n * 1000) / 10;
      m.el.querySelector('[data-j]').textContent = 'Membuat PDF ' + selesai + '/' + n + '…'; m.el.querySelector('[data-p]').textContent = fmtR(p) + '% Selesai'; m.el.querySelector('[data-b]').style.width = p + '%';
      lanjut();
    }, function (e) { tampilGalat(e, 'Pembuatan PDF terhenti'); tombol.textContent = 'Tutup'; tombol.onclick = function () { m.tutup(); }; });
  })();
}

/* ============================================================ WHATSAPP */
var LABEL_KIRIM = { Terkirim: ['hijau', 'circle-check'], Gagal: ['merah', 'circle-alert'], Antre: ['biru-t', 'clock'], Proses: ['biru-t', 'loader-circle'], Dilewati: ['', 'circle-slash'], Belum: ['', 'circle'] };
Router.daftar('wa', {
  judul: 'WhatsApp', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    return ambilKelas().then(function (d) {
      if (ctx.basi()) return;
      var me = Sesi.me, b = Sesi.boot, kunci = terkunci(d), adm = me.peran === 'SA' || me.peran === 'AD';
      var valid = d.rows.filter(function (r) { return r.waValid && !r.optout; }), tidak = d.rows.length - d.rows.filter(function (r) { return r.waValid; }).length;
      var sudah = d.rows.filter(function (r) { return r.kirim && r.kirim.status === 'Terkirim'; }).length;
      var antre = d.rows.filter(function (r) { return r.kirim && (r.kirim.status === 'Antre' || r.kirim.status === 'Proses'); }).length;
      var belumKirim = valid.filter(function (r) { return !r.kirim || ['Terkirim', 'Antre', 'Proses'].indexOf(r.kirim.status) < 0; });
      var contoh = d.rows[0], tpl = d.tpl || { teks: b.wa.template, kelas: false }, bisaTpl = adm || me.peran === 'WK';
      var isiTpl = function (r) {
        var v = { ortu: r.ortu || 'Orang Tua ' + r.nama, nama: r.nama, nis: r.nis, kelas: d.kelas.nama, periode: labelBulan(d.bulan), bulan: namaBulan(d.bulan), rata: fmt1(r.rata), sekolah: b.sekolah.nama,
          catatan_singkat: r.catatan ? 'Catatan wali kelas: "' + (r.catatan.length > 110 ? r.catatan.slice(0, 109) + '…' : r.catatan) + '"' : '', tautan: '\u0000',
          peringkat: d.peringkatOrtu !== false && r.peringkat ? 'Peringkat kelas: *' + r.peringkat + '* dari ' + r.dariPeringkat + ' siswa.' : '' };
        return esc(String(tpl.teks).replace(/\{(\w+)\}/g, function (m0, k) { return v[k] === undefined ? m0 : v[k]; })).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace('\u0000', '<u style="color:var(--biru)">[tautan]</u>');
      };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Notifikasi WhatsApp Orang Tua</h1><p>Kirim pemberitahuan raport bulanan siswa secara langsung ke nomor WhatsApp orang tua/wali.</p></div><div class="aksi">' + badgeKelas() + '</div></div>' +
        (b.wa.aktif ? '' : '<div class="info oranye" style="margin-bottom:18px">' + ikon('triangle-alert') + '<span>Saklar notifikasi WhatsApp sedang dimatikan di Pengaturan Sistem. Pesan hanya dikirim lewat email cadangan bila tersedia.</span></div>') +
        '<div class="dua-kolom sama"><div class="kartu"><div class="kartu-h"><span class="ik-kotak hijau">' + ikon('message-square-text') + '</span><div><h2>Pratinjau Pesan WhatsApp</h2><p>Template otomatis per siswa (Contoh: ' + esc(contoh ? contoh.nama : '-') + ')</p></div><div class="aksi"><span class="pil ' + (tpl.kelas ? 'biru' : 'hijau') + '" title="' + (tpl.kelas ? 'Template khusus kelas ' + esc(d.kelas.nama) : 'Template yang sama untuk semua kelas') + '">' + (tpl.kelas ? 'Template Kelas' : 'Template Sekolah') + '</span>' + (bisaTpl ? '<button class="btn kecil" data-aksi="template">' + ikon('pencil', 'k') + ' Ubah</button>' : '') + '</div></div>' +
        '<div class="wa-pratinjau"><div class="wa-pengirim"><span class="avatar">BT</span><div><b>' + esc(b.sekolah.nama.replace(/\s+Pematangsiantar$/i, '')) + '</b><small>Akun Resmi Sekolah</small></div></div>' +
        (contoh ? '<div class="gelembung">' + isiTpl(contoh) + '<div class="jam">' + new Date().toTimeString().slice(0, 5) + ' ' + ikon('check-check') + '</div></div>' : '<p class="redup">Belum ada siswa.</p>') + '</div></div>' +
        '<div class="kartu"><div class="kartu-h"><span class="ik-kotak">' + ikon('users') + '</span><div><h2>Ringkasan Penerima</h2><p>Kelas ' + esc(d.kelas.nama) + ' • Periode ' + labelBulan(d.bulan) + '</p></div></div>' +
        '<div class="penerima"><div class="stat biru"><b>' + d.rows.length + '</b><span>Total Siswa</span></div><div class="stat hijau"><b>' + valid.length + '</b><span>Nomor Valid</span></div><div class="stat merah"><b>' + tidak + '</b><span>Tidak Valid</span></div></div>' +
        (kunci ? (belumKirim.length ? '<button class="btn hijau blok besar" data-aksi="kirim">' + ikon('send') + ' Kirim ke ' + belumKirim.length + ' Orang Tua</button>' : '<button class="btn hijau-muda blok besar" disabled>' + ikon('check-check') + ' ' + (antre ? 'Sedang dikirim…' : 'Semua nomor valid sudah dikirimi') + '</button>')
          : '<div class="info oranye">' + ikon('lock-open') + '<span>Raport ' + labelBulan(d.bulan) + ' belum terbit. Notifikasi hanya dapat dikirim untuk bulan yang sudah terbit. <a href="#/raport">Buka Raport Bulanan</a></span></div>') +
        '<div class="baris antara wrap kecil redup" style="margin-top:14px"><span>' + sudah + ' sudah terkirim' + (antre ? ' · <b style="color:var(--biru)">' + antre + ' dalam antrean</b>' : '') + (d.rows.some(function (r) { return r.optout; }) ? ' · ' + d.rows.filter(function (r) { return r.optout; }).length + ' opt-out' : '') + '</span><button class="btn teks kecil" data-aksi="cek">' + ikon('phone', 'k') + ' Cek nomor WA terdaftar</button></div></div></div>' +
        '<div class="kartu" style="margin-top:28px"><div class="kartu-h"><span class="ik-kotak ungu">' + ikon('history') + '</span><div><h2>Log Pengiriman</h2><p>Riwayat status pengiriman notifikasi WhatsApp</p></div></div>' +
        Tabel(ctx, { id: 'log', baris: d.rows, kartu: true, satuan: 'siswa', placeholder: 'Cari nama siswa…', cari: function (r) { return r.nama + ' ' + r.nis; },
          filter: [{ k: 'st', label: 'Semua Status', opsi: Object.keys(LABEL_KIRIM).map(function (k) { return [k, k]; }), fn: function (r, v) { return (r.kirim ? r.kirim.status : 'Belum') === v; } }],
          kolom: [
            { k: 'nama', label: 'Nama Siswa', kc: 'k-judul' },
            { k: 'wa', label: 'No. WA', lbl: 'WA', render: function (r) { return r.wa ? esc(r.wa) + (r.waValid ? '' : ' <span class="pil merah" style="height:22px">tidak valid</span>') : '<span class="redup">kosong</span>'; } },
            { k: 'status', label: 'Status', kc: 'k-kanan', nilai: function (r) { return r.kirim ? r.kirim.status : 'Belum'; }, render: function (r) { var s = r.kirim ? r.kirim.status : 'Belum', l = LABEL_KIRIM[s] || LABEL_KIRIM.Belum; return '<span class="pil ' + l[0] + '" title="' + esc(r.kirim ? r.kirim.respon : '') + '">' + ikon(l[1], s === 'Proses' ? 'putar' : '') + ' ' + (s === 'Antre' ? 'Antre' : s) + '</span>'; } },
            { k: 'waktu', label: 'Waktu', lbl: 'Waktu', nilai: function (r) { return r.kirim ? r.kirim.waktu : ''; }, render: function (r) { return r.kirim && r.kirim.waktu ? esc(r.kirim.waktu.slice(11) + ' WIB') + '<br><small class="redup">' + esc(r.kirim.waktu.slice(0, 10)) + '</small>' : '-'; } },
            { k: 'aksi', label: 'Aksi', kc: 'k-penuh', urut: false, render: function (r) { return kunci && !r.optout ? '<button class="btn teks kecil" data-aksi="ulang" data-s="' + r.id + '">' + ikon('rotate-cw', 'k') + ' Kirim Ulang</button>' : (r.optout ? '<span class="redup kecil">opt-out</span>' : ''); } }
          ] }) + '</div>';
      var putaran = 0, jalan = function () {
        if (ctx.basi() || putaran++ > 40) return;
        T('notif.kuras', {}, { diam: true }).catch(function () { }).then(function () { return Data.ambil('kelas.data', pk(), { paksa: true }); })
          .then(function (dd) { if (ctx.basi()) return; if (dd && dd.rows.some(function (r) { return r.kirim && (r.kirim.status === 'Antre' || r.kirim.status === 'Proses'); })) setTimeout(jalan, 4000); Router.segarkanDiam(); });
      };
      if (antre) setTimeout(jalan, DEMO ? 1500 : 2500);
      aksiDasar(ctx, d, {
        kirim: function () {
          var lewat = d.rows.length - valid.length;
          Modal.konfirmasi({ ikon: 'send', judul: 'Kirim notifikasi ke ' + belumKirim.length + ' orang tua?', ya: 'Ya, Kirim Sekarang', yaKelas: 'hijau',
            teks: 'Pesan berisi sapaan, rata-rata nilai, catatan singkat, dan tautan pribadi ke halaman raport. Nilai lengkap tidak dikirim lewat WhatsApp. Pengiriman berjalan di latar dengan jeda antarpesan.',
            ringkas: [['Akan dikirim', belumKirim.length], ['Dilewati (tidak valid / opt-out)', lewat], ['Sudah terkirim sebelumnya', sudah + (sudah ? ' (pakai Kirim Ulang per siswa)' : '')]] })
            .then(function (hh) {
              if (!hh) return;
              T('wa.kirim', { kelas: d.kelas.id, bulan: d.bulan }, { sesudah: [['kelas.data', pk()]] }).then(function (r) {
                toast(r.antre + ' pesan masuk antrean', (r.lewati ? r.lewati + ' dilewati. ' : '') + (r.sudah ? r.sudah + ' sudah terkirim sebelumnya.' : 'Status diperbarui otomatis.'), 'ok', 6000); Router.muatUlang();
              }, tampilGalat);
            });
        },
        ulang: function (btn) { var r = d.rows.filter(function (x) { return x.id === btn.getAttribute('data-s'); })[0]; btn.classList.add('memuat');
          T('wa.ulang', r.kirim ? { id: r.kirim.id } : { kelas: d.kelas.id, bulan: d.bulan, s: r.id }, { sesudah: [['kelas.data', pk()]] }).then(function () { toast('Dikirim ulang', r.nama, 'ok', 2500); Router.muatUlang(); }, function (e) { btn.classList.remove('memuat'); tampilGalat(e); }); },
        cek: function (btn) { btn.classList.add('memuat'); T('wa.cek', { kelas: d.kelas.id }, { sesudah: [['kelas.data', pk()]] }).then(function (r) { toast('Cek nomor selesai', r.terdaftar + ' terdaftar, ' + r.tidak + ' tidak terdaftar, ' + r.kosong + ' kosong/tidak valid.', 'ok', 6000); Router.muatUlang(); }, function (e) { btn.classList.remove('memuat'); tampilGalat(e); }); },
        template: function () {
          var medan = [{ k: 'template', label: 'Isi pesan', tipe: 'textarea', nilai: tpl.teks, penuh: true, wajib: true, bantu: 'Penanda: {ortu} {nama} {nis} {kelas} {periode} {bulan} {rata} {peringkat} {catatan_singkat} {tautan} {sekolah}. Teks di antara *bintang* tampil tebal di WhatsApp.' }];
          if (adm) medan.unshift({ k: 'untuk', label: 'Berlaku untuk', tipe: 'select', penuh: true, nilai: tpl.kelas ? 'kelas' : 'sekolah', opsi: [['kelas', 'Kelas ' + d.kelas.nama + ' saja'], ['sekolah', 'Semua kelas (template sekolah)']] });
          if (tpl.kelas) medan.push({ k: 'pakaiSekolah', label: 'Hapus template kelas ini dan pakai template sekolah', tipe: 'cek', penuh: true });
          Modal.form({ judul: 'Template Pesan WhatsApp', ikon: 'message-square-text', lebar: true, simpan: 'Simpan Template',
            sub: adm ? 'Template kelas menggantikan template sekolah hanya untuk kelas itu' : 'Khusus kelas ' + d.kelas.nama + ' · kelas lain tidak terpengaruh',
            medan: medan,
            kirim: function (v) {
              var kelasSaja = !adm || v.untuk === 'kelas', bd = { template: v.template };
              if (kelasSaja || v.pakaiSekolah) bd.kelas = d.kelas.id;
              if (v.pakaiSekolah) bd.pakaiSekolah = true;
              return T('wa.template.simpan', bd, { sesudah: [['kelas.data', pk()]] }).then(function () { if (adm && !kelasSaja && !v.pakaiSekolah) { b.wa.template = v.template; simpanSesiStore('boot_' + Sesi.uid, b); } });
            },
            selesai: function () { toast('Template disimpan', '', 'ok'); Router.muatUlang(); } });
        }
      });
    });
  }
});

/* ============================================================ DATA SISWA / MASTER DATA */
Router.daftar('siswa', {
  judul: 'Data Siswa', muat: function () { return [['master.data', {}]]; }, render: function (ctx) {
    return Q('master.data', {}).then(function (m) { if (!ctx.basi()) masterData(ctx, m); });
  }
});
function tautanOrtu(id, janji) {
  janji.then(function (r) {
    var url = /^https?:/.test(r.url) ? r.url : Cetak.basisUrl() + '/' + r.url.replace(/^\//, '');
    var pesan = 'Yth. Bapak/Ibu orang tua ' + r.nama + ', berikut tautan pribadi untuk melihat raport bulanan ananda: ' + url;
    Modal.buka({ html: '<div class="modal-h"><span class="ik-kotak hijau">' + ikon('link') + '</span><div><h3>Tautan raport orang tua</h3><p>' + esc(r.nama) + ' · bersifat pribadi, jangan dibagikan ke grup.</p></div><button class="tutup" data-tutup>' + ikon('x') + '</button></div>' +
      '<div class="modal-b"><input class="input" readonly value="' + esc(url) + '" onclick="this.select()"></div><div class="modal-f"><button class="btn" data-salin>' + ikon('copy') + ' Salin</button>' +
      (r.wa ? '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(r.wa) + '?text=' + encodeURIComponent(pesan) + '">' + ikon('send') + ' Kirim via WhatsApp</a>' : '') + '</div>' }).el.querySelector('[data-salin]').onclick = function () { salinTeks(url); };
  }, tampilGalat);
}
var PERAN_PIL = { SA: ['navy', 'Superadmin'], AD: ['biru-t', 'Admin'], WK: ['hijau', 'Wali Kelas'], OT: ['oranye', 'Orang Tua'] };
function masterData(ctx, m) {
  var st = hst('master', { tab: 'siswa', kelas: '' }), adm = Sesi.me.peran === 'SA', wk = !!m.wk;
  var kelasNama = {}; m.kelas.forEach(function (k) { kelasNama[k.id] = k.nama; });
  var tabs = wk ? [['siswa', 'Siswa'], ['kelas', 'Kelas & Mapel']] : [['siswa', 'Siswa'], ['kelas', 'Kelas & Mapel'], ['pengguna', 'Pengguna'], ['ta', 'Tahun Ajaran']];
  if (tabs.every(function (t) { return t[0] !== st.tab; })) st.tab = 'siswa';
  var baru = wk && !m.kelas.length; if (baru) st.tab = 'kelas';             // wali kelas baru: mulai dari membuat kelas
  var aktifS = m.siswa.filter(function (x) { return x.status === 'Aktif'; }), waOk = aktifS.filter(function (x) { return x.wa && x.statusWa !== 'Tidak Terdaftar'; }).length;
  var ringkas = [['school', 'biru', m.kelas.length, wk ? 'Kelas Saya' : 'Kelas'], ['users', 'hijau', aktifS.length, 'Siswa Aktif'],
    ['message-square-text', waOk === aktifS.length ? 'hijau' : 'oranye', waOk + '<small>/' + aktifS.length + '</small>', 'No. WA Ortu Terisi'], ['book-open', 'ungu', m.mapel.length, 'Mapel']];
  var h = '<div class="kepala"><div><h1>' + (wk ? 'Data Siswa &amp; Kelas Saya' : 'Master Data') + '</h1><p>' + (wk ? 'Kelola siswa, nomor WhatsApp orang tua, kelas, dan mata pelajaran untuk kelas yang Anda pegang.' : 'Kelola data siswa, kelas &amp; mata pelajaran, akun pengguna, dan tahun ajaran sekolah.') + '</p></div><div class="aksi"><span class="pil biru-t besar">' + ikon('calendar-check') + ' Tahun Ajaran ' + esc(m.ta.ta) + '</span></div></div>' +
    (baru ? '' : '<div class="ringkas-data">' + ringkas.map(function (r) { return '<div class="rd"><span class="ik-kotak ' + r[1] + '">' + ikon(r[0]) + '</span><span><b>' + r[2] + '</b><small>' + r[3] + '</small></span></div>'; }).join('') + '</div>' +
    '<div class="seg" style="margin-bottom:22px">' + tabs.map(function (t) { return '<button data-aksi="tab" data-t="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>');
  var aksi = { tab: function (b) { st.tab = b.getAttribute('data-t'); Router.tampilkan({ diam: true }); } };
  var segar = function (pesan) { if (pesan) toast(pesan, '', 'ok', 2500); Router.muatUlang(); };
  if (st.tab === 'siswa') {
    h += '<div class="kartu">' + Tabel(ctx, { id: 'ms', baris: m.siswa, kartu: true, satuan: 'siswa', placeholder: 'Cari nama, NIS, atau orang tua…', cari: function (r) { return r.nama + ' ' + r.nis + ' ' + r.ortu + ' ' + r.wa; },
      filter: [{ k: 'k', label: 'Semua Kelas', opsi: m.kelas.map(function (k) { return [k.id, k.nama]; }), fn: function (r, v) { return r.kelas === v; } }, { k: 's', label: 'Semua Status', opsi: [['Aktif', 'Aktif'], ['Pindah', 'Pindah'], ['Lulus', 'Lulus']], fn: function (r, v) { return r.status === v; } }],
      alatKanan: '<button class="btn kecil" data-aksi="imporSiswa">' + ikon('file-up', 'k') + ' Import Excel</button><button class="btn kecil biru" data-aksi="tambahSiswa">' + ikon('user-plus', 'k') + ' Tambah Siswa</button>',
      kolom: [
        { k: 'nama', label: 'Nama', kc: 'k-judul', render: function (r) { return '<span class="baris">' + avatarHTML(r.nama, true) + '<span><b style="font-weight:600">' + esc(r.nama) + '</b><br><small class="redup">' + esc(r.nisn ? 'NISN ' + r.nisn : '') + '</small></span></span>'; } },
        { k: 'nis', label: 'NIS', lbl: 'NIS' }, { k: 'kelas', label: 'Kelas', lbl: 'Kelas', render: function (r) { return '<span class="pil biru">' + esc(kelasNama[r.kelas] || r.kelas) + '</span>'; } },
        { k: 'ortu', label: 'Orang Tua', lbl: 'Ortu' }, { k: 'wa', label: 'No. WA', lbl: 'WA', render: function (r) { return r.wa ? esc(r.wa) + (r.statusWa === 'Tidak Terdaftar' ? ' <span class="pil merah" style="height:22px">tdk terdaftar</span>' : '') : '<span class="redup">-</span>'; } },
        { k: 'status', label: 'Status', kc: 'k-kanan', render: function (r) { return '<span class="pil titik ' + (r.status === 'Aktif' ? 'hijau' : r.status === 'Lulus' ? 'biru-t' : 'oranye') + '">' + esc(r.status) + '</span>'; } },
        { k: 'aksi', label: 'Aksi', urut: false, kc: 'k-penuh', render: function (r) { return '<span class="baris" style="gap:4px"><button class="btn ikon teks" title="Ubah" data-aksi="ubahSiswa" data-id="' + r.id + '">' + ikon('pencil') + '</button><button class="btn ikon teks" title="Tautan orang tua" data-aksi="tautan" data-id="' + r.id + '">' + ikon('link') + '</button><button class="btn ikon teks" title="Reset token orang tua" data-aksi="resetToken" data-id="' + r.id + '">' + ikon('key-round') + '</button><button class="btn ikon teks" style="color:var(--merah)" title="Hapus" data-aksi="hapusSiswa" data-id="' + r.id + '">' + ikon('trash-2') + '</button></span>'; } }],
      ekspor: { nama: 'Master_Siswa', judul: 'Data Siswa', lembar: 'Siswa', kolom: ['NIS', 'NISN', 'Nama', 'JK', 'Kelas', 'Nama_Orang_Tua', 'No_WA_Ortu', 'Email_Ortu', 'Status_Aktif'].map(function (k) { var f = { NIS: 'nis', NISN: 'nisn', Nama: 'nama', JK: 'jk', Kelas: 'kelas', Nama_Orang_Tua: 'ortu', No_WA_Ortu: 'wa', Email_Ortu: 'email', Status_Aktif: 'status' }[k]; return { label: k, nilai: function (r) { return k === 'Kelas' ? kelasNama[r.kelas] || r.kelas : r[f]; } }; }) } }) + '</div>';
    var formSiswa = function (r) {
      Modal.form({ judul: r ? 'Ubah Data Siswa' : 'Tambah Siswa', ikon: 'user-plus', lebar: true, sub: r ? r.nama : 'Token tautan orang tua dibuat otomatis',
        medan: [{ k: 'Nama', label: 'Nama lengkap', wajib: true, nilai: r && r.nama, penuh: true }, { k: 'NIS', label: 'NIS', wajib: true, nilai: r && r.nis }, { k: 'NISN', label: 'NISN', nilai: r && r.nisn },
          { k: 'Kelas', label: 'Kelas', tipe: 'select', wajib: true, nilai: r ? r.kelas : (m.kelas[0] || {}).id, opsi: m.kelas.map(function (k) { return [k.id, k.nama]; }) },
          { k: 'JK', label: 'Jenis kelamin', tipe: 'select', nilai: r && r.jk, opsi: [['', '-'], ['L', 'Laki-laki'], ['P', 'Perempuan']] },
          { k: 'Nama_Orang_Tua', label: 'Nama orang tua/wali', nilai: r && r.ortu }, { k: 'No_WA_Ortu', label: 'No. WhatsApp orang tua', tipe: 'tel', nilai: r && r.wa, bantu: 'Contoh 0812xxxxxxx — disimpan sebagai 62xxxx. Mengganti nomor akan mereset tautan orang tua.' },
          { k: 'Email_Ortu', label: 'Email orang tua (cadangan)', tipe: 'email', nilai: r && r.email }, { k: 'Status_Aktif', label: 'Status', tipe: 'select', nilai: r ? r.status : 'Aktif', opsi: [['Aktif', 'Aktif'], ['Pindah', 'Pindah'], ['Lulus', 'Lulus']] },
          { k: 'OptOut', label: 'Orang tua berhenti menerima WA (opt-out)', tipe: 'cek', nilai: r && r.optout, penuh: true }],
        kirim: function (v) { v.ID_Siswa = r ? r.id : ''; v.OptOut = v.OptOut ? 'YA' : ''; return T('master.siswa.simpan', { data: v }, { sesudah: [['master.data', {}]] }).then(function (x) { Data.tandaiBasi('kelas.data'); return x; }); },
        selesai: function () { segar(r ? 'Data siswa diperbarui' : 'Siswa ditambahkan'); } });
    };
    var cari = function (id) { return m.siswa.filter(function (x) { return x.id === id; })[0]; };
    aksi.tambahSiswa = function () { formSiswa(null); };
    aksi.ubahSiswa = function (b) { formSiswa(cari(b.getAttribute('data-id'))); };
    aksi.tautan = function (b) { tautanOrtu(b.getAttribute('data-id'), T('siswa.tautan', { s: b.getAttribute('data-id') })); };
    aksi.resetToken = function (b) { var r = cari(b.getAttribute('data-id')); Modal.konfirmasi({ ikon: 'key-round', warna: 'oranye', judul: 'Reset tautan orang tua?', yaKelas: 'emas', ya: 'Ya, Reset', teks: 'Tautan lama milik orang tua <b>' + esc(r.nama) + '</b> langsung tidak berlaku. Bagikan tautan baru setelah reset.' }).then(function (hh) { if (hh) tautanOrtu(r.id, T('master.token.reset', { s: r.id }).then(function (x) { return { url: x.url, nama: r.nama, wa: r.wa }; })); }); };
    aksi.hapusSiswa = function (b) { var r = cari(b.getAttribute('data-id')); Modal.konfirmasi({ ikon: 'trash-2', warna: 'merah', judul: 'Hapus data siswa?', yaKelas: 'bahaya', ya: 'Ya, Hapus Permanen', teks: 'Data <b>' + esc(r.nama) + '</b> (' + esc(r.nis) + ') akan dihapus. Siswa yang sudah memiliki nilai tidak dapat dihapus — ubah statusnya menjadi Pindah/Lulus.', ringkas: [['Kelas', esc(kelasNama[r.kelas] || r.kelas)], ['Orang tua', esc(r.ortu || '-')]] }).then(function (hh) { if (hh) T('master.siswa.hapus', { id: r.id }, { sesudah: [['master.data', {}]] }).then(function () { segar('Siswa dihapus'); }, tampilGalat); }); };
    aksi.imporSiswa = function () { modalImporUmum({ judul: 'Import Siswa dari Excel', aksi: 'master.siswa.impor', kolom: ['NIS', 'NISN', 'Nama', 'JK', 'Kelas', 'Nama_Orang_Tua', 'No_WA_Ortu', 'Email_Ortu'], contoh: [['2026101', '0084512999', 'Contoh Siswa', 'L', (m.kelas[0] || {}).nama || 'XII RPL', 'Bapak Contoh', '081234567890', '']], nama: 'template_siswa.xlsx', selesai: segar }); };
  } else if (st.tab === 'kelas') {
    var kSel = m.kelas.filter(function (k) { return k.id === st.kelas; })[0] || m.kelas[0];
    var mapel = kSel ? m.mapel.filter(function (x) { return x.kelas === kSel.id; }).sort(function (a, b) { return (+a.urutan || 99) - (+b.urutan || 99); }) : [];
    if (wk && !m.kelas.length) h += langkahAwalKelas();
    else h += '<div class="dua-kolom kiri-kecil"><div class="kartu"><div class="kartu-h"><h2>Daftar Kelas</h2><div class="aksi"><button class="btn kecil biru" data-aksi="tambahKelas">' + ikon('plus', 'k') + ' Tambah Kelas</button></div></div><div class="kelas-list">' +
      (m.kelas.length ? m.kelas.map(function (k) { return '<div class="kelas-baris' + (kSel && k.id === kSel.id ? ' aktif' : '') + '" data-aksi="pilihK" data-k="' + esc(k.id) + '" role="button" tabindex="0"><span><b>' + esc(k.nama) + '</b>' + (k.aktif ? '' : ' <span class="pil">nonaktif</span>') + '<br><small class="redup">' + esc(k.waliNama || 'Belum ada wali kelas') + ' · ' + k.jumlah + ' siswa</small></span><span class="baris" style="gap:2px"><button class="btn ikon teks" data-aksi="ubahKelas" data-k="' + esc(k.id) + '" title="Ubah">' + ikon('pencil') + '</button><button class="btn ikon teks" style="color:var(--merah)" data-aksi="hapusKelas" data-k="' + esc(k.id) + '" title="Hapus">' + ikon('trash-2') + '</button></span></div>'; }).join('') : '<p class="redup">Belum ada kelas.</p>') + '</div>' + (wk ? '<p class="kecil redup" style="margin:12px 2px 0">' + ikon('info', 'k') + ' Kelas yang Anda buat otomatis menjadi kelas Anda. Mengganti wali kelas dilakukan Superadmin/Admin.</p>' : '') + '</div>' +
      '<div class="kartu">' + (kSel ? '<div class="kartu-h"><span class="ik-kotak">' + ikon('book-open') + '</span><div><h2>Mata Pelajaran – ' + esc(kSel.nama) + '</h2><p>KKM per mapel dan bobot rata-rata (bobot 1 = rata-rata biasa)</p></div><div class="aksi"><button class="btn kecil" data-aksi="salinMapel">' + ikon('copy', 'k') + ' Salin dari kelas</button><button class="btn kecil biru" data-aksi="tambahMapel">' + ikon('plus', 'k') + ' Tambah Mapel</button></div></div>' +
        Tabel(ctx, { id: 'mp', baris: mapel, kartu: true, cari: false, satuan: 'mapel', alat: false, kolom: [
          { k: 'id', label: 'Kode', lbl: 'Kode', render: function (r) { return '<code>' + esc(r.id) + '</code>'; } }, { k: 'nama', label: 'Nama Singkat', kc: 'k-judul' }, { k: 'lengkap', label: 'Nama Lengkap (di raport)', lbl: 'Raport' },
          { k: 'kelompok', label: 'Kelompok', lbl: 'Kelompok', render: function (r) { return r.kelompok === 'Umum' ? '<span class="pil biru-t">A · Umum</span>' : '<span class="pil ungu">B · Kejuruan</span>'; } },
          { k: 'kkm', label: 'KKM', cls: 'num', lbl: 'KKM' }, { k: 'bobot', label: 'Bobot', cls: 'num', lbl: 'Bobot' }, { k: 'urutan', label: 'Urutan', cls: 'num', lbl: 'Urut' },
          { k: 'aksi', label: 'Aksi', urut: false, kc: 'k-kanan', render: function (r) { return '<button class="btn ikon teks" data-aksi="ubahMapel" data-id="' + esc(r.id) + '" title="Ubah">' + ikon('pencil') + '</button><button class="btn ikon teks" style="color:var(--merah)" data-aksi="hapusMapel" data-id="' + esc(r.id) + '" title="Hapus">' + ikon('trash-2') + '</button>'; } }],
          kosong: 'Belum ada mata pelajaran. Tambahkan mapel atau salin dari kelas lain.' }) : '<div class="kosong"><p>Tambahkan kelas terlebih dahulu.</p></div>') + '</div></div>';
    var wali = m.pengguna.filter(function (u) { return u.peran === 'WK' && u.status === 'Aktif'; });
    var formKelas = function (k) {
      Modal.form({ judul: k ? 'Ubah Kelas' : 'Tambah Kelas', ikon: 'users-round', sub: wk && !k ? 'Anda otomatis menjadi wali kelas ini' : '', medan: [{ k: 'Nama_Kelas', label: 'Nama kelas', wajib: true, nilai: k && k.nama, bantu: 'Contoh: XII RPL', attr: k ? ' readonly' : '' }, { k: 'Tingkat', label: 'Tingkat', tipe: 'select', nilai: k && k.tingkat, opsi: [['X', 'X'], ['XI', 'XI'], ['XII', 'XII'], ['XIII', 'XIII']] },
        { k: 'Jurusan', label: 'Jurusan', nilai: k && k.jurusan, penuh: true }].concat(wk ? [] : [{ k: 'Wali_Kelas', label: 'Wali kelas', tipe: 'select', penuh: true, nilai: k && k.wali, opsi: [['', '— Belum ditentukan —']].concat(wali.map(function (u) { return [u.email, u.nama + ' (' + u.email + ')']; })), bantu: 'Daftarkan dulu akun wali kelas di tab Pengguna.' }]).concat([
        { k: 'Aktif', label: 'Kelas aktif', tipe: 'cek', nilai: k ? k.aktif : true, penuh: true }]),
        kirim: function (v) { v.ID_Kelas = k ? k.id : ''; return T('master.kelas.simpan', { data: v }, { sesudah: [['master.data', {}]] }); }, selesai: function (r) { st.kelas = r.id; Sesi.muatBoot().then(function () { Shell.siap = false; segar(k ? 'Kelas diperbarui' : 'Kelas ditambahkan'); }); } });
    };
    var formMapel = function (x) {
      Modal.form({ judul: x ? 'Ubah Mapel' : 'Tambah Mapel', ikon: 'book-open', sub: kSel.nama, medan: [{ k: 'ID_Mapel', label: 'Kode', wajib: true, nilai: x && x.id, attr: x ? ' readonly' : ' maxlength="10"', bantu: 'Huruf/angka, contoh BD' },
        { k: 'Nama_Mapel', label: 'Nama singkat', wajib: true, nilai: x && x.nama, bantu: 'Dipakai di leger' }, { k: 'Nama_Lengkap', label: 'Nama lengkap (di raport)', nilai: x && x.lengkap, penuh: true },
        { k: 'Kelompok', label: 'Kelompok di raport', tipe: 'select', penuh: true, nilai: x ? x.kelompok : 'Kejuruan', opsi: [['Umum', 'A. Kelompok Umum'], ['Kejuruan', 'B. Kelompok Kejuruan']] },
        { k: 'KKM', label: 'KKM', tipe: 'number', wajib: true, nilai: x ? x.kkm : m.ta.kkm, attr: ' min="0" max="100"' }, { k: 'Bobot', label: 'Bobot', tipe: 'number', nilai: x ? x.bobot : 1, attr: ' min="0.1" max="10" step="0.1"' }, { k: 'Urutan', label: 'Urutan', tipe: 'number', nilai: x && x.urutan }],
        kirim: function (v) { v.ID_Kelas = kSel.id; return T('master.mapel.simpan', { data: v }, { sesudah: [['master.data', {}]] }); }, selesai: function () { segar('Mapel disimpan'); } });
    };
    aksi.pilihK = function (b, e) { if (e.target.closest('button')) return; st.kelas = b.getAttribute('data-k'); Router.tampilkan({ diam: true }); };
    aksi.tambahKelas = function () { formKelas(null); };
    aksi.ubahKelas = function (b) { formKelas(m.kelas.filter(function (k) { return k.id === b.getAttribute('data-k'); })[0]); };
    aksi.hapusKelas = function (b) { var k = m.kelas.filter(function (x) { return x.id === b.getAttribute('data-k'); })[0]; Modal.konfirmasi({ ikon: 'trash-2', warna: 'merah', judul: 'Hapus kelas ' + k.nama + '?', yaKelas: 'bahaya', ya: 'Ya, Hapus', teks: 'Kelas hanya dapat dihapus bila tidak memiliki siswa. Mapel kelas ini ikut terhapus.' }).then(function (hh) { if (hh) T('master.kelas.hapus', { id: k.id }, { sesudah: [['master.data', {}]] }).then(function () { Sesi.muatBoot().then(function () { Shell.siap = false; segar('Kelas dihapus'); }); }, tampilGalat); }); };
    aksi.tambahMapel = function () { formMapel(null); };
    aksi.ubahMapel = function (b) { formMapel(mapel.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]); };
    aksi.hapusMapel = function (b) { var id = b.getAttribute('data-id'); Modal.konfirmasi({ ikon: 'trash-2', warna: 'merah', judul: 'Hapus mapel ' + id + '?', yaKelas: 'bahaya', ya: 'Ya, Hapus', teks: 'Mapel yang sudah memiliki nilai tidak dapat dihapus.' }).then(function (hh) { if (hh) T('master.mapel.hapus', { kelas: kSel.id, id: id }, { sesudah: [['master.data', {}]] }).then(function () { segar('Mapel dihapus'); }, tampilGalat); }); };
    aksi.salinMapel = function () { Modal.form({ judul: 'Salin mapel', ikon: 'copy', sub: 'Ke kelas ' + kSel.nama, medan: [{ k: 'dari', label: 'Salin dari kelas', tipe: 'select', penuh: true, opsi: (m.sumberMapel || []).filter(function (k) { return k.id !== kSel.id; }).map(function (k) { return [k.id, k.nama + ' · ' + k.mapel + ' mapel']; }), bantu: 'Mapel yang sudah ada di kelas tujuan tidak ditimpa. KKM & bobot ikut tersalin.' }], simpan: 'Salin', kirim: function (v) { return T('master.mapel.salin', { dari: v.dari, ke: kSel.id }, { sesudah: [['master.data', {}]] }); }, selesai: function (r) { segar(r.disalin + ' mapel disalin'); } }); };
  } else if (st.tab === 'pengguna') {
    var bolehUbah = function (u) { return adm || (u.peran !== 'SA' && u.peran !== 'AD'); };
    h += '<div class="kartu">' + Tabel(ctx, { id: 'pg', baris: m.pengguna, kartu: true, satuan: 'pengguna', placeholder: 'Cari nama atau email Google…', cari: function (r) { return r.nama + ' ' + r.email; },
      filter: [{ k: 'p', label: 'Semua Peran', opsi: Object.keys(PERAN_PIL).map(function (k) { return [k, PERAN_PIL[k][1]]; }), fn: function (r, v) { return r.peran === v; } }],
      alatKanan: '<button class="btn kecil" data-aksi="imporUser">' + ikon('file-up', 'k') + ' Import Excel</button><button class="btn kecil biru" data-aksi="tambahUser">' + ikon('user-plus', 'k') + ' Tambah Pengguna</button>',
      kolom: [
        { k: 'nama', label: 'Nama', kc: 'k-judul', render: function (r) { return '<span class="baris">' + avatarHTML(r.nama, true) + '<b style="font-weight:600">' + esc(r.nama) + '</b>' + (r.utama ? ' <span class="pil emas" style="height:22px">UTAMA</span>' : '') + '</span>'; } },
        { k: 'email', label: 'Email Google', lbl: 'Email' },
        { k: 'peran', label: 'Peran', kc: 'k-kanan', render: function (r) { var p = PERAN_PIL[r.peran] || ['', r.peran]; return '<span class="pil ' + p[0] + '">' + p[1] + '</span>'; } },
        { k: 'kelas', label: 'Kelas Diampu', lbl: 'Kelas', render: function (r) { return r.peran === 'WK' ? (r.kelas.length ? r.kelas.map(function (k) { return '<span class="pil biru">' + esc(kelasNama[k] || k) + '</span>'; }).join(' ') : '<span class="redup">-</span>') : r.peran === 'OT' ? '<small class="redup">' + esc(r.siswa) + '</small>' : '-'; } },
        { k: 'status', label: 'Status Aktif', lbl: 'Status', render: function (r) { return '<span class="pil titik ' + (r.status === 'Aktif' ? 'hijau' : 'merah') + '">' + esc(r.status) + '</span>'; } },
        { k: 'aksi', label: 'Aksi', urut: false, kc: 'k-penuh', render: function (r) { return bolehUbah(r) && !(r.utama && !adm) ? '<button class="btn ikon teks" data-aksi="ubahUser" data-e="' + esc(r.email) + '" title="Ubah">' + ikon('pencil') + '</button>' + (r.utama ? '' : '<button class="btn ikon teks" style="color:var(--merah)" data-aksi="hapusUser" data-e="' + esc(r.email) + '" title="Hapus">' + ikon('trash-2') + '</button>') : '<span class="redup kecil" title="Hanya Superadmin">' + ikon('lock', 'k') + '</span>'; } }],
      ekspor: { nama: 'Pengguna', judul: 'Daftar Pengguna', kolom: [{ label: 'Email', nilai: function (r) { return r.email; } }, { label: 'Nama', nilai: function (r) { return r.nama; } }, { label: 'Peran', nilai: function (r) { return (PERAN_PIL[r.peran] || [])[1]; } }, { label: 'Kelas', nilai: function (r) { return r.kelas.map(function (k) { return kelasNama[k] || k; }).join(', '); } }, { label: 'ID_Siswa_Terkait', nilai: function (r) { return r.siswa; } }, { label: 'NIP', nilai: function (r) { return r.nip; } }, { label: 'Status', nilai: function (r) { return r.status; } }, { label: 'Login Terakhir', nilai: function (r) { return r.login; } }] } }) + '</div>';
    aksi.tambahUser = function () { formPengguna(null, m, adm, segar); };
    aksi.ubahUser = function (b) { formPengguna(m.pengguna.filter(function (u) { return u.email === b.getAttribute('data-e'); })[0], m, adm, segar); };
    aksi.hapusUser = function (b) { var u = m.pengguna.filter(function (x) { return x.email === b.getAttribute('data-e'); })[0]; Modal.konfirmasi({ ikon: 'trash-2', warna: 'merah', judul: 'Hapus pengguna?', yaKelas: 'bahaya', ya: 'Ya, Hapus', teks: '<b>' + esc(u.nama) + '</b> (' + esc(u.email) + ') tidak akan bisa masuk lagi. Sesi aktifnya langsung dicabut.' }).then(function (hh) { if (hh) T('master.pengguna.hapus', { email: u.email }, { sesudah: [['master.data', {}]] }).then(function () { segar('Pengguna dihapus'); }, tampilGalat); }); };
    aksi.imporUser = function () { modalImporUmum({ judul: 'Import Pengguna dari Excel', aksi: 'master.pengguna.impor', kolom: ['Email', 'Nama', 'Peran', 'Kelas', 'ID_Siswa_Terkait', 'NIP', 'Status'], contoh: [['guru@sekolah.sch.id', 'Nama Guru, S.Pd', 'Wali Kelas', 'XII RPL', '', '1990…', 'Aktif']], nama: 'template_pengguna.xlsx', selesai: segar }); };
  } else {
    var bl = (function () { var y = +m.ta.ta.slice(0, 4), o = []; for (var i = 0; i < 12; i++) { var mm = 7 + i, yy = y + (mm > 12 ? 1 : 0); mm = mm > 12 ? mm - 12 : mm; o.push(yy + '-' + (mm < 10 ? '0' : '') + mm); } return o; })();
    h += '<div class="kartu"><div class="kartu-h"><span class="ik-kotak">' + ikon('calendar-check') + '</span><div><h2>Tahun Ajaran &amp; Bulan Aktif</h2><p>Bulan aktif menentukan pilihan bulan di header dan bulan raport yang sedang dikerjakan.</p></div></div><form data-form-ta class="tumpuk">' +
      '<div class="grid-form"><div class="medan" data-medan="ta"><label class="lbl">Tahun ajaran</label><input class="input" name="ta" value="' + esc(m.ta.ta) + '" placeholder="2026/2027"><span class="salah-t" hidden></span></div>' +
      '<div class="medan" data-medan="aktif"><label class="lbl">Bulan aktif</label><select class="select" name="aktif">' + bl.map(function (b) { return '<option value="' + b + '"' + (b === m.ta.aktif ? ' selected' : '') + '>' + labelBulan(b) + '</option>'; }).join('') + '</select><span class="salah-t" hidden></span></div>' +
      '<div class="medan" data-medan="kkm"><label class="lbl">KKM bawaan mapel baru</label><input class="input" name="kkm" type="number" min="0" max="100" value="' + m.ta.kkm + '"><span class="salah-t" hidden></span></div>' +
      '<div class="medan" data-medan="hariDefault"><label class="lbl">Hari efektif bawaan</label><input class="input" name="hariDefault" type="number" min="1" max="31" value="' + m.ta.hariDefault + '"><span class="salah-t" hidden></span></div></div>' +
      '<div><label class="lbl">Hari efektif per bulan (kosong = bawaan)</label><div class="grid-form" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">' + bl.map(function (b) { return '<label class="medan"><span class="kecil redup">' + labelBulan(b) + '</span><input class="input" type="number" min="1" max="31" data-hari="' + b + '" value="' + (m.ta.hari[b] || '') + '"></label>'; }).join('') + '</div></div>' +
      '<div class="baris"><button class="btn biru kanan">' + ikon('save') + ' Simpan</button></div></form></div>';
    ctx.on('submit', '[data-form-ta]', function (f, e) {
      e.preventDefault(); var hari = {}; $$('[data-hari]', f).forEach(function (i) { if (i.value) hari[i.getAttribute('data-hari')] = +i.value; });
      var b = f.querySelector('button'); b.classList.add('memuat');
      T('master.ta.simpan', { ta: f.ta.value.trim(), aktif: f.aktif.value, kkm: f.kkm.value, hariDefault: f.hariDefault.value, hari: hari }, { sesudah: [['master.data', {}]] })
        .then(function () { return Sesi.muatBoot(); }).then(function () { S.bulan = Sesi.boot.periode.aktif; Shell.siap = false; segar('Tahun ajaran disimpan'); }, function (e2) { b.classList.remove('memuat'); tandaiSalah(f, e2.fields); tampilGalat(e2); });
    });
  }
  if (st.tab === 'kelas') aksi.mulaiKelas = function () { aksi.tambahKelas(); };
  ctx.el.innerHTML = h;
  ctx.aksi(aksi);
  if (st.buka === 'kelas' && st.tab === 'kelas' && aksi.tambahKelas) { st.buka = ''; setTimeout(aksi.tambahKelas, 60); }
}
/* Langkah awal wali kelas yang belum memegang kelas: buat kelas → mapel → siswa → mulai input. */
function langkahAwalKelas(ringkas) {
  var langkah = [['school', 'Buat kelas', 'Beri nama kelas, misalnya X TKJ. Anda otomatis menjadi wali kelasnya.'],
    ['book-open', 'Tambah mata pelajaran', 'Isi sendiri atau salin dari kelas lain lengkap dengan KKM & bobot.'],
    ['users', 'Masukkan siswa', 'Tambah satu per satu atau Import Excel, termasuk nomor WhatsApp orang tua.'],
    ['file-pen-line', 'Mulai mengisi', 'Input nilai, kehadiran, catatan, lalu terbitkan & kirim raport.']];
  return '<div class="kartu mulai-kelas"><div class="mk-kepala"><span class="ik-kotak biru besar">' + ikon('sparkles') + '</span><div><h2>Selamat datang, ' + esc(Sesi.me.nama || 'Wali Kelas') + '!</h2>' +
    '<p>Anda belum memegang kelas. Siapkan kelas Anda dalam empat langkah — semuanya bisa Anda lakukan sendiri.</p></div></div>' +
    '<ol class="mk-langkah">' + langkah.map(function (l, i) { return '<li class="' + (i === 0 ? 'aktif' : '') + '"><span class="mk-no">' + (i + 1) + '</span><span class="ik">' + ikon(l[0]) + '</span><b>' + l[1] + '</b><small>' + l[2] + '</small></li>'; }).join('') + '</ol>' +
    '<div class="baris wrap"><button class="btn biru besar" data-aksi="mulaiKelas">' + ikon('plus') + ' Buat Kelas Pertama</button><span class="kecil redup">Sudah ditunjuk sebagai wali oleh admin? Muat ulang halaman ini.</span></div></div>';
}
function formPengguna(u, m, adm, segar) {
  var opsiPeran = (adm ? [['SA', 'Superadmin'], ['AD', 'Admin']] : []).concat([['WK', 'Wali Kelas'], ['OT', 'Orang Tua']]);
  Modal.form({ judul: u ? 'Ubah Pengguna' : 'Tambah Pengguna', ikon: 'user-plus', lebar: true, sub: 'Peran ditentukan dari email Google yang terdaftar',
    medan: [{ k: 'Email', label: 'Email Google', tipe: 'email', wajib: true, nilai: u && u.email, attr: u ? ' readonly' : '' }, { k: 'Nama', label: 'Nama lengkap & gelar', wajib: true, nilai: u && u.nama },
      { k: 'Peran', label: 'Peran', tipe: 'select', wajib: true, nilai: u ? u.peran : 'WK', opsi: opsiPeran }, { k: 'NIP', label: 'NIP (opsional)', nilai: u && u.nip },
      { k: 'Kelas', label: 'Kelas yang diampu', tipe: 'multi', penuh: true, nilai: u ? u.kelas : [], opsi: m.kelas.map(function (k) { return [k.id, k.nama + (k.wali && (!u || k.wali !== u.email) ? ' (wali: ' + (k.waliNama || k.wali) + ')' : '')]; }) },
      { k: 'ID_Siswa_Terkait', label: 'ID siswa (anak)', penuh: true, nilai: u && u.siswa, bantu: 'Contoh S-2026-001. Pisahkan dengan koma bila lebih dari satu anak. ID ada di ekspor Excel tab Siswa.' },
      { k: 'Status', label: 'Status', tipe: 'select', nilai: u ? u.status : 'Aktif', opsi: [['Aktif', 'Aktif'], ['Nonaktif', 'Nonaktif']] }],
    saatUbah: function (f, v) { f.querySelector('[data-medan="Kelas"]').hidden = v.Peran !== 'WK'; f.querySelector('[data-medan="ID_Siswa_Terkait"]').hidden = v.Peran !== 'OT'; },
    kirim: function (v) { v.baru = !u; return T('master.pengguna.simpan', { data: v }, { sesudah: [['master.data', {}]] }); },
    selesai: function () { Sesi.muatBoot().then(function () { Shell.siap = false; segar(u ? 'Pengguna diperbarui' : 'Pengguna ditambahkan'); }); } });
}
function modalImporUmum(o) {
  var baris = [], m = Modal.buka({ kelas: 'lebar', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('file-spreadsheet') + '</span><div><h3>' + esc(o.judul) + '</h3><p>Data dicocokkan berdasarkan kunci unik, aman diimpor berulang (tidak membuat data ganda).</p></div><button class="tutup" data-tutup>' + ikon('x') + '</button></div>' +
    '<div class="modal-b"><label class="unggah"><input type="file" accept=".xlsx,.csv" hidden><span class="ik-bulat">' + ikon('cloud-upload', 'b') + '</span><span>Pilih file Excel/CSV dengan kolom: <b>' + o.kolom.join(', ') + '</b></span></label>' +
    '<div class="baris antara wrap" style="margin-top:12px"><span data-berkas></span><button class="btn teks kecil" data-template>' + ikon('download', 'k') + ' Unduh Template</button></div><div data-hasil style="margin-top:14px"></div></div>' +
    '<div class="modal-f"><button class="btn" data-tutup>Batal</button><button class="btn biru" data-impor disabled>Impor</button></div>' });
  m.el.querySelector('[data-template]').onclick = function () { Xlsx.unduh(o.nama, [{ nama: 'Data', kolom: o.kolom, baris: o.contoh }]); };
  m.el.querySelector('input[type=file]').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    m.el.querySelector('[data-berkas]').innerHTML = '<span class="pil hijau">' + ikon('circle-check') + ' ' + esc(f.name) + '</span>';
    Xlsx.baca(f).then(function (rows) {
      baris = Xlsx.objek(rows).map(function (r) { var o2 = {}; Object.keys(r).forEach(function (k) { var kk = k.replace(/\s+/g, '_'); kk = { 'Orang_Tua': 'Nama_Orang_Tua', 'No_WA': 'No_WA_Ortu', 'Email': 'Email' }[kk] || kk; o2[kk] = r[k]; }); return o2; });
      return T(o.aksi, { baris: baris, dryRun: true });
    }).then(function (r) {
      m.el.querySelector('[data-hasil]').innerHTML = '<div class="ringkas"><div><span>Akan ditambahkan</span><b style="color:var(--t-hijau)">' + r.tambah + '</b></div><div><span>Akan diperbarui</span><b style="color:var(--biru)">' + r.ubah + '</b></div><div><span>Dilewati (sama/ganda)</span><b>' + (r.lewati || 0) + '</b></div><div><span>Bermasalah</span><b style="color:var(--merah)">' + r.salah.length + '</b></div></div>' +
        (r.salah.length ? '<div class="info merah" style="margin-top:12px;max-height:160px;overflow:auto;display:block">' + r.salah.slice(0, 30).map(function (s) { return 'Baris ' + s.baris + ': ' + esc(s.pesan); }).join('<br>') + '</div>' : '');
      var b = m.el.querySelector('[data-impor]'); b.disabled = !(r.tambah + r.ubah); b.textContent = 'Impor ' + (r.tambah + r.ubah) + ' Baris';
    }).catch(function (e2) { m.el.querySelector('[data-hasil]').innerHTML = '<div class="info merah">' + ikon('circle-alert') + '<span>' + esc(e2.message) + '</span></div>'; });
  };
  m.el.querySelector('[data-impor]').onclick = function (e) {
    var b = e.currentTarget; b.classList.add('memuat');
    T(o.aksi, { baris: baris, dryRun: false }, { sesudah: [['master.data', {}]] }).then(function (r) { m.tutup(); o.selesai('Impor selesai: ' + r.tambah + ' baru, ' + r.ubah + ' diperbarui'); }, function (er) { b.classList.remove('memuat'); tampilGalat(er); });
  };
}

/* ============================================================ PENGATURAN SISTEM (SUPERADMIN) */
var SUBNAV = [['tampilan', 'Tampilan & Raport', 'palette'], ['akun', 'Akun Admin', 'shield-user'], ['wa', 'WhatsApp Gateway', 'message-square-text'], ['identitas', 'Identitas Sekolah', 'building-2'], ['kunci', 'Kunci Raport', 'lock'],
  ['backup', 'Backup & Restore', 'database-backup'], ['log', 'Log Aktivitas', 'history'], ['keamanan', 'Keamanan', 'key-round'], ['migrasi', 'Migrasi Data', 'arrow-right-left'], ['template', 'Template Raport', 'file-cog']];
function kecilkanGambar(file, maks) {
  return new Promise(function (ok, gagal) {
    if (!/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar PNG/JPG.'));
    var img = new Image(); img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); ok(c.toDataURL('image/png'));
    }; img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); }; img.src = URL.createObjectURL(file);
  });
}
/* ============================================================ EDITOR TAMPILAN (khusus Superadmin)
 * Tema (warna, sudut, huruf) berlaku langsung di seluruh aplikasi sebagai pratinjau; teks login/sidebar/menu;
 * format raport 2 lembar dengan pratinjau langsung. Disimpan di sheet Pengaturan (TAMPILAN, RAPOR_FORMAT). */
var PRESET_TEMA = [
  ['Navy Bintang Timur', { utama: '#0B2D5E', aksen: '#1F5FAD', sorot: '#F2B705', latar: '#F4F7FB' }],
  ['Hijau Sekolah', { utama: '#0E4D3A', aksen: '#16825D', sorot: '#F2B705', latar: '#F3F8F5' }],
  ['Merah Marun', { utama: '#5C1424', aksen: '#A8243F', sorot: '#E8B04B', latar: '#FAF5F5' }],
  ['Ungu Prestasi', { utama: '#2E1A5E', aksen: '#5B3CC4', sorot: '#F5B700', latar: '#F6F4FB' }],
  ['Teal Modern', { utama: '#0B4650', aksen: '#0E8A9A', sorot: '#FFB703', latar: '#F2F8F9' }],
  ['Cokelat Klasik', { utama: '#3E2A1E', aksen: '#8A5A33', sorot: '#E3A72F', latar: '#F8F5F1' }],
  ['Arang Elegan', { utama: '#1C232E', aksen: '#3A6EA5', sorot: '#E9B949', latar: '#F4F5F7' }]
];
var WARNA_LABEL = [['utama', 'Warna utama', 'Sidebar, judul, tombol utama'], ['aksen', 'Warna aksen', 'Tautan, tombol biru, sorotan menu'], ['sorot', 'Warna sorot', 'Garis emas, lencana, bintang'], ['latar', 'Warna latar', 'Latar belakang halaman']];
function salinDalam(o) { return JSON.parse(JSON.stringify(o)); }
function aturJalur(obj, jalur, v) { var k = jalur.split('.'), o = obj; for (var i = 0; i < k.length - 1; i++) { if (o[k[i]] === undefined) o[k[i]] = {}; o = o[k[i]]; } o[k[k.length - 1]] = v; }
function ambilJalur(obj, jalur) { return jalur.split('.').reduce(function (o, k) { return o === undefined || o === null ? undefined : o[k]; }, obj); }
function gambarJpeg(file, maks) {
  return new Promise(function (ok, gagal) {
    if (!/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar PNG/JPG.'));
    var img = new Image(); img.onload = function () {
      var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); var u = c.toDataURL('image/jpeg', .82); if (u.length > 690000) u = c.toDataURL('image/jpeg', .6); ok(u);
    }; img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); }; img.src = URL.createObjectURL(file);
  });
}
/* Contoh siswa untuk pratinjau format raport: siswa pertama kelas terpilih, atau data contoh bila belum ada kelas. */
function modelContoh(x, f) {
  var m;
  if (x && x.rows && x.rows.length) {
    var r = x.rows.filter(function (y) { return y.lengkap; })[0] || x.rows[0]; m = Cetak.model(x, r);
  } else {
    var nama = [['Pendidikan Agama dan Budi Pekerti', 'Umum'], ['Pendidikan Pancasila dan Kewarganegaraan', 'Umum'], ['Bahasa Indonesia', 'Umum'], ['Matematika', 'Kejuruan'], ['Bahasa Inggris', 'Kejuruan'], ['Dasar-Dasar Program Keahlian', 'Kejuruan']];
    m = { sekolah: Sesi.boot.sekolah, siswa: { nama: 'Andi Pratama', nis: '2026001', nisn: '0084512901', ortu: 'Hendra Pratama' }, kelas: { nama: 'XII RPL', wali: 'Wali Kelas', nipWali: '-' },
      bulan: Sesi.boot.periode.aktif, periode: labelBulan(Sesi.boot.periode.aktif), tanggal: (Sesi.boot.sekolah.kota || 'Pematangsiantar') + ', 30 November 2026', semester: semesterDari(Sesi.boot.periode.aktif), ta: Sesi.boot.periode.ta, konsentrasi: 'Rekayasa Perangkat Lunak',
      mapel: nama.map(function (n, i) { return { no: i + 1, nama: n[0], kelompok: n[1], nilai: 85 + (i % 4), predikat: 'A' }; }), total: 519, rata: 86.5, kategori: 'Sangat Baik', peringkat: { ke: 3, dari: 32 }, tampilPeringkat: true, peringkatAktif: true, jumlahSiswa: 32,
      absen: { s: 2, i: 1, a: 1, he: 22, hadir: 82 }, lhbs: '', l2: { t: 1, pr: 0, bolos: 0, spp: 0, lhbs: '', les: [], osis: [{ k: 'Pramuka', s: 1, i: 0, a: 0, ubah: false }, { k: 'OSIS', s: 2, i: 2, a: 1, ubah: false }], kp: [] },
      catatan: 'Andi menunjukkan peningkatan konsisten. Pertahankan kedisiplinan serta keaktifan dalam proyek kelompok.', terbit: false, kode: '', url: '' };
  }
  m = salinDalam(m); m.format = f;
  var dasar = f.aturan.dasar, kpLama = {}; (m.l2.kp || []).forEach(function (k) { if (k.ubah) kpLama[k.aspek] = k.nilai; });
  m.l2.osis = (m.l2.osis || []).map(function (o) { var oto = predikatOto(totalAbsen(o, dasar), f); return { k: o.k, s: o.s, i: o.i, a: o.a, p: o.ubah && f.predikat.indexOf(o.p) >= 0 ? o.p : oto, ubah: o.ubah }; });
  m.l2.kp = f.kepribadian.map(function (asp) { var u = f.predikat.indexOf(kpLama[asp]) >= 0 ? kpLama[asp] : ''; return { aspek: asp, nilai: u || predikatOto(totalAbsen(m.absen, dasar), f), ubah: !!u }; });
  return m;
}
function editorTampilan(ctx, info, x, aksi) {
  var st = hst('tampilanEd', { sub: 'tema', lembar: '1' });
  var ed = hst('tampilanData', { t: salinDalam(info.tampilan), f: salinDalam(info.format), gambar: undefined, ubahT: false, ubahF: false });
  if (!ed.ubahT) ed.t = salinDalam(info.tampilan); if (!ed.ubahF) ed.f = salinDalam(info.format);
  var B = info.bawaan, t = ed.t, f = ed.f;
  var medan = function (jenis, jalur, label, o) {
    o = o || {}; var v = ambilJalur(jenis === 't' ? t : f, jalur), bawa = ambilJalur(jenis === 't' ? B.tampilan : B.format, jalur);
    if (o.tipe === 'cek') return '<label class="saklar' + (o.penuh ? ' penuh' : '') + '"><input type="checkbox" data-' + jenis + '="' + jalur + '" data-tipe="cek"' + (v ? ' checked' : '') + '> ' + esc(label) + '</label>';
    if (o.tipe === 'baris') return '<div class="medan' + (o.penuh ? ' penuh' : '') + '"><label class="lbl">' + esc(label) + '</label><textarea class="input" rows="' + (o.rows || 3) + '" data-' + jenis + '="' + jalur + '" data-tipe="baris">' + esc((v || []).join('\n')) + '</textarea><span class="bantu">' + esc(o.bantu || 'Satu per baris') + '</span></div>';
    if (o.tipe === 'pilih') return '<div class="medan' + (o.penuh ? ' penuh' : '') + '"><label class="lbl">' + esc(label) + '</label><select class="select" data-' + jenis + '="' + jalur + '">' + o.opsi.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (String(v) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>' + (o.bantu ? '<span class="bantu">' + esc(o.bantu) + '</span>' : '') + '</div>';
    return '<div class="medan' + (o.penuh ? ' penuh' : '') + '"><label class="lbl">' + esc(label) + '</label><input class="input' + (o.tipe === 'angka' ? ' angka' : '') + '" ' + (o.tipe === 'angka' ? 'type="number" min="' + (o.min || 0) + '" max="' + (o.max || 31) + '" data-tipe="angka"' : 'maxlength="' + (o.maks || 90) + '"') + ' data-' + jenis + '="' + jalur + '" value="' + esc(v === undefined ? '' : v) + '" placeholder="' + esc(bawa === undefined ? '' : bawa) + '">' + (o.bantu ? '<span class="bantu">' + o.bantu + '</span>' : '') + '</div>';
  };
  var subTab = '<div class="seg tp-sub" role="tablist">' + [['tema', 'palette', 'Tema & Warna'], ['teks', 'type', 'Teks & Menu'], ['rapor', 'file-text', 'Format Raport']].map(function (s2) { return '<button data-aksi="tpSub" data-t="' + s2[0] + '" class="' + (st.sub === s2[0] ? 'aktif' : '') + '">' + ikon(s2[1], 'k') + ' ' + s2[2] + '</button>'; }).join('') + '</div>';
  var badan = '';
  if (st.sub === 'tema') {
    badan = '<div class="tp-grid"><div class="tumpuk">' +
      '<div><div class="lbl">Pilihan tema siap pakai</div><div class="preset-grid">' + PRESET_TEMA.map(function (p, i) { var w = p[1], aktif = w.utama.toLowerCase() === String(t.warna.utama).toLowerCase() && w.aksen.toLowerCase() === String(t.warna.aksen).toLowerCase();
        return '<button class="preset' + (aktif ? ' aktif' : '') + '" data-aksi="preset" data-i="' + i + '"><span class="sw" style="background:linear-gradient(135deg,' + w.utama + ' 0 50%,' + w.aksen + ' 50% 78%,' + w.sorot + ' 78%)"></span><b>' + esc(p[0]) + '</b></button>'; }).join('') + '</div></div>' +
      '<div class="warna-grid">' + WARNA_LABEL.map(function (w) { return '<label class="warna-f"><input type="color" data-wc="' + w[0] + '" value="' + esc(t.warna[w[0]]) + '" aria-label="' + w[1] + '"><span><b>' + w[1] + '</b><small>' + w[2] + '</small></span><input class="input angka" data-wh="' + w[0] + '" value="' + esc(t.warna[w[0]]) + '" maxlength="7" aria-label="Kode ' + w[1] + '"></label>'; }).join('') + '</div>' +
      '<div class="tp-dua"><div class="medan"><div class="lbl">Sudut kartu & tombol</div><div class="seg">' + [['kecil', 'Tegas'], ['sedang', 'Sedang'], ['besar', 'Membulat']].map(function (u) { return '<button data-aksi="sudut" data-v="' + u[0] + '" class="' + (t.sudut === u[0] ? 'aktif' : '') + '">' + u[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="medan"><label class="lbl">Jenis huruf</label><select class="select" data-t="huruf">' + [['jakarta', 'Plus Jakarta Sans (bawaan)'], ['sistem', 'Huruf sistem perangkat'], ['serif', 'Serif klasik (Georgia)'], ['bulat', 'Membulat ramah']].map(function (h) { return '<option value="' + h[0] + '"' + (t.huruf === h[0] ? ' selected' : '') + ' style="font-family:' + Tema.HURUF[h[0]].replace(/"/g, "'") + '">' + h[1] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="info">' + ikon('sparkles') + '<span>Perubahan langsung terlihat di seluruh aplikasi sebagai pratinjau. Klik <b>Simpan Tampilan</b> agar berlaku untuk semua pengguna.</span></div></div>' +
      '<div class="tp-pv"><div class="lbl">Pratinjau</div><div class="mock" data-mock></div></div></div>';
  } else if (st.sub === 'teks') {
    var mn = info.menu || [];
    badan = '<div class="tp-grid"><div class="tumpuk"><div class="grid-form">' +
      medan('t', 'namaApp', 'Nama aplikasi (sidebar)', { maks: 30 }) + medan('t', 'subApp', 'Subjudul aplikasi', { maks: 40 }) +
      medan('t', 'sambutDashboard', 'Sapaan di dashboard', { maks: 40, bantu: 'Baris kecil di atas judul dashboard. Contoh: Selamat Datang → “Selamat Datang, Rina Kartika”' }) + medan('t', 'login.judul', 'Judul halaman masuk', { maks: 90 }) +
      medan('t', 'login.sambut', 'Kalimat sambutan halaman masuk', { maks: 90, penuh: true }) + medan('t', 'login.kaki', 'Teks pada ilustrasi halaman masuk', { maks: 90, penuh: true }) + '</div>' +
      '<div class="kartu-dalam"><div class="lbl" style="margin:0">Catatan kaki hak cipta</div><textarea class="input" rows="3" maxlength="300" data-t="hakCipta" placeholder="© {tahun} …">' + esc(t.hakCipta || '') + '</textarea>' +
      '<span class="bantu">Tampil di bagian bawah semua halaman, termasuk halaman masuk dan portal orang tua. Satu baris per kalimat (maks. 4); <code>{tahun}</code> = tahun berjalan.</span>' +
      medan('t', 'tampilHakCipta', 'Tampilkan catatan kaki hak cipta', { tipe: 'cek' }) + '</div>' +
      '<div class="kartu-dalam"><div class="baris antara wrap"><div><b>Gambar latar halaman masuk</b><p class="redup kecil" style="margin:2px 0 0">Pilih foto dari perangkat (JPG/PNG). Foto memenuhi panel kiri halaman masuk; logo &amp; nama sekolah tetap di atasnya.</p></div><div class="baris"><label class="btn kecil">' + ikon('image-up', 'k') + ' Pilih gambar<input type="file" accept="image/*" data-gbr-login hidden></label>' + (info.gambarLogin || ed.gambar ? '<button class="btn kecil teks" data-aksi="hapusGambar" style="color:var(--merah)">' + ikon('trash-2', 'k') + ' Hapus</button>' : '') + '</div></div><div class="gbr-login" data-gbr-pv>' + (ed.gambar ? '<img src="' + ed.gambar + '" alt="">' : '<span class="redup kecil">' + (ed.gambar === '' ? 'Gambar akan dihapus saat disimpan' : info.gambarLogin ? 'Memuat gambar…' : 'Memakai ilustrasi bawaan') + '</span>') + '</div></div>' +
      '<div><div class="lbl">Nama menu</div><p class="redup kecil" style="margin:0 0 10px">Kosongkan untuk memakai nama bawaan. Nama ≤ 12 huruf juga dipakai di menu bawah HP.</p><div class="menu-ganti">' +
      mn.map(function (m) { return '<label>' + ikon(m.ikon, 'k') + '<span class="redup">' + esc(m.label) + '</span><input class="input" maxlength="30" data-menu="' + m.id + '" value="' + esc(t.menu[m.id] || '') + '" placeholder="' + esc(m.label) + '"></label>'; }).join('') + '</div></div></div>' +
      '<div class="tp-pv"><div class="lbl">Pratinjau</div><div class="mock" data-mock></div></div></div>';
  } else {
    var intra = f.intra.map(function (it, i) { return '<div class="intra-baris"><span class="no">' + (i + 2) + '</span><input class="input" data-f="intra.' + i + '.label" value="' + esc(it.label) + '" maxlength="40" aria-label="Uraian"><input class="input" data-f="intra.' + i + '.satuan" value="' + esc(it.satuan) + '" maxlength="12" aria-label="Satuan" style="max-width:110px"><label class="saklar"><input type="checkbox" data-f="intra.' + i + '.tampil" data-tipe="cek"' + (it.tampil ? ' checked' : '') + '> Tampil</label></div>'; }).join('');
    var bagian = function (ik, judul, isiB, buka) { return '<details class="tp-bagian"' + (buka ? ' open' : '') + '><summary>' + ikon(ik) + '<b>' + judul + '</b>' + ikon('chevron-down', 'k panah') + '</summary><div class="tp-bagian-isi">' + isiB + '</div></details>'; };
    badan = '<div class="tp-grid rapor"><div class="tumpuk">' +
      bagian('file-text', 'Lembar 1 — Laporan Hasil Belajar', '<div class="grid-form">' + medan('f', 'judul', 'Judul raport', { penuh: true }) + medan('f', 'subjudul', 'Subjudul', { penuh: true, bantu: 'Penanda: <code>{bulan}</code> <code>{semester}</code> <code>{ta}</code>' }) +
        medan('f', 'kelompok.Umum', 'Label kelompok A') + medan('f', 'kelompok.Kejuruan', 'Label kelompok B') + medan('f', 'labelKonsentrasi', 'Label konsentrasi keahlian') + medan('f', 'labelLhbs', 'Label LHBS (diisi wali kelas)') +
        medan('f', 'labelTotal', 'Label total nilai') + medan('f', 'labelRata', 'Label rata-rata') + medan('f', 'labelRanking', 'Label ranking') + medan('f', 'kolomPredikat', 'Tampilkan kolom predikat nilai (A/B/C) di samping angka', { tipe: 'cek', penuh: true }) + '</div>', true) +
      bagian('list-checks', 'Lembar 2 — Kegiatan Intrakurikuler', medan('f', 'judulIntra', 'Judul bagian') + '<div class="lbl" style="margin-top:12px">Uraian (no. 1 selalu Ketidakhadiran: Sakit/Izin/Alpa)</div><div class="intra-daftar">' + intra + '</div>') +
      bagian('clock', 'Lembar 2 — Les Sore & Pengembangan Diri/OSIS', '<div class="grid-form">' + medan('f', 'judulLes', 'Judul les sore') + medan('f', 'lesBaris', 'Jumlah baris les sore', { tipe: 'angka', max: 10 }) +
        medan('f', 'kegiatanLes', 'Nama mapel les sore bawaan', { tipe: 'baris', rows: 4 }) + medan('f', 'kegiatanOsis', 'Nama kegiatan pengembangan diri bawaan', { tipe: 'baris', rows: 4 }) +
        medan('f', 'judulOsis', 'Judul pengembangan diri') + medan('f', 'osisBaris', 'Jumlah baris pengembangan diri', { tipe: 'angka', max: 10 }) + '</div>') +
      bagian('heart-handshake', 'Lembar 2 — Kepribadian, Catatan & Tanda Tangan', '<div class="grid-form">' + medan('f', 'judulKep', 'Judul kepribadian') + medan('f', 'kepribadian', 'Aspek kepribadian', { tipe: 'baris', rows: 3 }) +
        medan('f', 'judulCatatan', 'Judul catatan') + '<div class="medan">' + medan('f', 'tampilCatatan', 'Tampilkan catatan wali kelas', { tipe: 'cek' }) + medan('f', 'ttdOrtu', 'Kolom tanda tangan orang tua/wali', { tipe: 'cek' }) + '</div></div>') +
      bagian('wand-sparkles', 'Predikat Otomatis (OSIS & Kepribadian)', '<div class="grid-form">' + medan('f', 'predikat.0', 'Predikat 1 (terbaik)', { maks: 20 }) + medan('f', 'predikat.1', 'Predikat 2', { maks: 20 }) + medan('f', 'predikat.2', 'Predikat 3', { maks: 20 }) +
        medan('f', 'aturan.dasar', 'Dihitung dari', { tipe: 'pilih', opsi: [['sia', 'Sakit + Izin + Alpa'], ['ia', 'Izin + Alpa'], ['a', 'Alpa saja']] }) +
        medan('f', 'aturan.baik', 'Batas predikat 1 (≤ hari)', { tipe: 'angka' }) + medan('f', 'aturan.cukup', 'Batas predikat 2 (≤ hari)', { tipe: 'angka' }) + '</div><div class="info" style="margin-top:12px">' + ikon('info') + '<span><span data-aturan-teks>' + esc(teksAturan(f)) + '</span>. Wali kelas tetap bisa mengubah predikat per siswa.</span></div>', true) +
      '</div><div class="tp-pv lembar"><div class="baris antara wrap"><div class="lbl" style="margin:0">Pratinjau' + (x && x.rows && x.rows.length ? ' — ' + esc(x.kelas.nama) : ' (contoh)') + '</div><div class="seg kecil">' + [['1', 'Lembar 1'], ['2', 'Lembar 2']].map(function (l) { return '<button data-aksi="tpLembar" data-l="' + l[0] + '" class="' + (st.lembar === l[0] ? 'aktif' : '') + '">' + l[1] + '</button>'; }).join('') + '</div></div><div class="skala-a4 tp-rapor" data-pv-rapor></div></div></div>';
  }
  var simpanT = st.sub !== 'rapor';
  var isi = '<div class="kartu tp-kartu"><div class="kartu-h"><span class="ik-kotak ungu">' + ikon('palette') + '</span><div><h2>Tampilan Aplikasi & Format Raport</h2><p>Ubah warna, huruf, teks, nama menu, dan susunan raport 2 lembar — tanpa menyentuh kode.</p></div></div>' + subTab +
    badan + '<div class="tp-aksi"><span class="redup kecil" data-tp-status>' + ((simpanT ? ed.ubahT || ed.gambar !== undefined : ed.ubahF) ? '● Ada perubahan yang belum disimpan' : 'Semua perubahan tersimpan') + '</span>' +
    '<button class="btn" data-aksi="tpReset">' + ikon('rotate-ccw', 'k') + ' Kembalikan bawaan</button>' +
    '<button class="btn utama" data-aksi="tpSimpan">' + ikon('save') + (simpanT ? ' Simpan Tampilan' : ' Simpan Format Raport') + '</button></div></div>';

  var mockFoto = '';
  var mock = function () {
    var el = ctx.el.querySelector('[data-mock]'); if (!el) return;
    el.innerHTML = '<div class="mock-app"><div class="mock-side"><div class="mock-brand"><span>' + Shell.lambang() + '</span><b>' + esc(t.namaApp || B.tampilan.namaApp) + '</b><small>' + esc(t.subApp || '') + '</small></div>' +
      (info.menu || []).slice(0, 5).map(function (m, i) { return '<div class="mock-m' + (i === 0 ? ' aktif' : '') + '">' + ikon(m.ikon, 'k') + '<span>' + esc(t.menu[m.id] || m.label) + '</span></div>'; }).join('') + '</div>' +
      '<div class="mock-isi"><h4>' + esc(t.sambutDashboard || B.tampilan.sambutDashboard) + ', Wali Kelas</h4><div class="mock-garis"></div><div class="mock-stat"><div><b>32</b><small>Siswa</small></div><div><b>28</b><small>Terisi</small></div></div>' +
      '<div class="baris wrap" style="gap:6px"><span class="btn utama kecil">Simpan</span><span class="btn biru kecil">Terbitkan</span><span class="pil emas">Terbit</span></div></div></div>' +
      '<div class="mock-login"><div class="mock-login-kiri" data-mock-foto><b>' + esc(Sesi.boot.sekolah.nama) + '</b><small>' + esc(t.login.kaki || '') + '</small></div><div class="mock-login-kanan"><b>' + esc(t.login.judul || '') + '</b><div class="mock-garis"></div><small>' + esc(t.login.sambut || '') + '</small></div></div>' +
      (t.tampilHakCipta !== false && t.hakCipta ? '<div class="mock-kaki">' + String(t.hakCipta).replace(/\{tahun\}/g, new Date().getFullYear()).split('\n').map(function (x, i) { return '<p' + (i ? '' : ' class="utama"') + '>' + esc(x) + '</p>'; }).join('') + '</div>' : '');
    var fotoMock = ed.gambar || (ed.gambar === '' ? '' : mockFoto);
    var mf = el.querySelector('[data-mock-foto]'); if (mf && fotoMock) { mf.style.setProperty('--foto-masuk', 'url("' + fotoMock + '")'); mf.classList.add('berfoto'); }
  };
  var pvRapor = function () {
    var w = ctx.el.querySelector('[data-pv-rapor]'); if (!w) return;
    Cetak.muatAset().then(function () {
      var m = modelContoh(x, f), o = Cetak.opsi();
      w.innerHTML = st.lembar === '2' ? CC.raporHtml.dua(m, o) : CC.raporHtml.satu(m, o); skalaRapor(w);
      var at = ctx.el.querySelector('[data-aturan-teks]'); if (at) at.textContent = teksAturan(f);
    });
  };
  var pvRaporNanti = debounce(pvRapor, 160);
  var status = function () { var e = ctx.el.querySelector('[data-tp-status]'); if (e) e.textContent = (simpanT ? ed.ubahT || ed.gambar !== undefined : ed.ubahF) ? '● Ada perubahan yang belum disimpan' : 'Semua perubahan tersimpan'; };
  var ubahT = function () { ed.ubahT = true; Tema.terapkan(t); mock(); status(); };
  var ubahF = function () { ed.ubahF = true; pvRaporNanti(); status(); };
  var nilaiInput = function (inp) { var tp = inp.getAttribute('data-tipe'); return tp === 'cek' ? inp.checked : tp === 'angka' ? Math.max(0, Math.round(+inp.value || 0)) : tp === 'baris' ? inp.value.split('\n').map(function (z) { return z.trim(); }).filter(String) : inp.value; };
  ctx.on('input', '[data-t]', function (inp) { aturJalur(t, inp.getAttribute('data-t'), nilaiInput(inp)); ubahT(); });
  ctx.on('change', 'select[data-t]', function (inp) { aturJalur(t, inp.getAttribute('data-t'), inp.value); ubahT(); });
  ctx.on('input', '[data-menu]', function (inp) { var id = inp.getAttribute('data-menu'); if (inp.value.trim()) t.menu[id] = inp.value.trim(); else delete t.menu[id]; ubahT(); });
  ctx.on('input', '[data-wc]', function (inp) { var k = inp.getAttribute('data-wc'); t.warna[k] = inp.value.toUpperCase(); ctx.el.querySelector('[data-wh="' + k + '"]').value = t.warna[k]; ubahT(); });
  ctx.on('input', '[data-wh]', function (inp) { var k = inp.getAttribute('data-wh'), v = inp.value.trim(); if (!/^#[0-9a-f]{6}$/i.test(v)) return; t.warna[k] = v.toUpperCase(); ctx.el.querySelector('[data-wc="' + k + '"]').value = v; ubahT(); });
  ctx.on('input', '[data-f]', function (inp) { if (inp.type === 'checkbox') return; aturJalur(f, inp.getAttribute('data-f'), nilaiInput(inp)); ubahF(); });
  ctx.on('change', '[data-f]', function (inp) { if (inp.type !== 'checkbox' && inp.tagName !== 'SELECT') return; aturJalur(f, inp.getAttribute('data-f'), nilaiInput(inp)); ubahF(); });
  ctx.on('change', '[data-gbr-login]', function (inp) {
    var fl = inp.files && inp.files[0]; if (!fl) return;
    gambarJpeg(fl, 1600).then(function (u) { ed.gambar = u; var pv = ctx.el.querySelector('[data-gbr-pv]'); pv.innerHTML = '<img src="' + u + '" alt="">'; status(); mock(); }, tampilGalat);
  });
  aksi.tpSub = function (b) { st.sub = b.getAttribute('data-t'); Router.tampilkan({ diam: true }); };
  aksi.tpLembar = function (b) { st.lembar = b.getAttribute('data-l'); $$('[data-aksi="tpLembar"]', ctx.el).forEach(function (z) { z.classList.toggle('aktif', z === b); }); pvRapor(); };
  aksi.preset = function (b) { var p = PRESET_TEMA[+b.getAttribute('data-i')][1]; t.warna = salinDalam(p); Object.keys(p).forEach(function (k) { var c = ctx.el.querySelector('[data-wc="' + k + '"]'), h = ctx.el.querySelector('[data-wh="' + k + '"]'); if (c) c.value = p[k]; if (h) h.value = p[k]; }); $$('.preset', ctx.el).forEach(function (z) { z.classList.toggle('aktif', z === b); }); ubahT(); };
  aksi.sudut = function (b) { t.sudut = b.getAttribute('data-v'); $$('[data-aksi="sudut"]', ctx.el).forEach(function (z) { z.classList.toggle('aktif', z === b); }); ubahT(); };
  aksi.hapusGambar = function () { ed.gambar = ''; ctx.el.querySelector('[data-gbr-pv]').innerHTML = '<span class="redup kecil">Gambar akan dihapus saat disimpan</span>'; status(); mock(); };
  aksi.tpSimpan = function (b) {
    b.classList.add('memuat');
    var p = simpanT ? { tampilan: t } : { format: f }; if (simpanT && ed.gambar !== undefined) p.gambarLogin = ed.gambar;
    T('sistem.tampilan.simpan', p).then(function (r) {
      if (simpanT) { ed.ubahT = false; ed.gambar = undefined; info.tampilan = r.tampilan; info.gambarLogin = r.gambarLogin; Tema.terapkan(r.tampilan, true); simpanLokal('bt_aset_masuk', null); }
      else { ed.ubahF = false; info.format = r.format; Sesi.boot.format = r.format; }
      ['auth.config', 'tampilan.aset', 'sistem.info', 'kelas.data', 'ortu.data'].forEach(function (a) { Data.tandaiBasi(a); });
      return Sesi.muatBoot().then(function () { Shell.siap = false; toast(simpanT ? 'Tampilan disimpan' : 'Format raport disimpan', 'Berlaku untuk semua pengguna.', 'ok'); Router.tampilkan({ diam: true }); });
    }).catch(tampilGalat).then(function () { b.classList.remove('memuat'); });
  };
  aksi.tpReset = function () {
    Modal.konfirmasi({ ikon: 'rotate-ccw', warna: 'oranye', judul: simpanT ? 'Kembalikan tampilan bawaan?' : 'Kembalikan format raport bawaan?', yaKelas: 'emas', ya: 'Ya, Kembalikan',
      teks: simpanT ? 'Warna, huruf, teks halaman masuk, dan nama menu kembali seperti semula.' : 'Judul, label, daftar kegiatan, kepribadian, dan aturan predikat kembali seperti format sekolah semula.' }).then(function (ok) {
      if (!ok) return;
      T('sistem.tampilan.simpan', { reset: simpanT ? 'tampilan' : 'format' }).then(function (r) {
        if (simpanT) { ed.ubahT = false; ed.gambar = undefined; Tema.terapkan(r.tampilan, true); } else { ed.ubahF = false; Sesi.boot.format = r.format; }
        ['auth.config', 'sistem.info', 'kelas.data', 'ortu.data'].forEach(function (a) { Data.tandaiBasi(a); });
        return Sesi.muatBoot().then(function () { Shell.siap = false; toast('Dikembalikan ke bawaan', '', 'ok'); Router.tampilkan({ diam: true }); });
      }).catch(tampilGalat);
    });
  };
  ctx.nanti(function () {
    mock(); pvRapor(); if (ed.ubahT) Tema.terapkan(t);
    if (info.gambarLogin) Q('tampilan.aset', {}).then(function (a) { mockFoto = a.login || ''; mock(); var pv = ctx.el.querySelector('[data-gbr-pv]'); if (pv && a.login && ed.gambar === undefined) pv.innerHTML = '<img src="' + a.login + '" alt="">'; }, function () { });
    var sk = function () { skalaRapor(ctx.el.querySelector('[data-pv-rapor]')); }; window.addEventListener('resize', sk); ctx.pergi(function () { window.removeEventListener('resize', sk); });
  });
  ctx.pergi(function () { if (location.hash.indexOf('#/sistem') !== 0) { HST.tampilanData = null; Tema.terapkan(null); } });   // keluar tanpa simpan → kembali ke tema tersimpan
  return isi;
}
Router.daftar('sistem', {
  judul: 'Pengaturan Sistem', muat: function () { return [['sistem.info', {}]]; }, render: function (ctx) {
    var st = hst('sistem', { tab: 'wa' });
    var tambahan = st.tab === 'akun' ? Q('master.data', {}) : st.tab === 'backup' ? Q('sistem.backup.list', {}) : st.tab === 'log' ? Q('sistem.log', st.log || {}) : st.tab === 'tampilan' && S.kelas ? Q('kelas.data', pk()).catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([Q('sistem.info', {}), tambahan]).then(function (h) {
      if (ctx.basi()) return;
      var info = h[0], x = h[1], isi = '';
      var kartu = function (ik, warna, judul, sub, badan, kanan) { return '<div class="kartu"><div class="kartu-h"><span class="ik-kotak ' + warna + '">' + ikon(ik) + '</span><div><h2>' + judul + '</h2><p>' + sub + '</p></div>' + (kanan ? '<div class="aksi">' + kanan + '</div>' : '') + '</div><hr class="pisah" style="margin-top:0">' + badan + '</div>'; };
      var aksi = { sub: function (b) { st.tab = b.getAttribute('data-t'); Router.tampilkan({ diam: true }); } };
      var segar = function (p) { if (p) toast(p, '', 'ok', 2500); Data.tandaiBasi('sistem.info'); Router.muatUlang(); };
      if (st.tab === 'wa') {
        var w = info.wa, ok = /Terhubung/.test(w.status);
        isi = kartu('message-square-text', 'hijau', 'WhatsApp Gateway', 'Konfigurasi API untuk pengiriman notifikasi raport ke orang tua siswa.',
          '<form data-f="wa" class="tumpuk"><div class="grid-form"><div class="medan" data-medan="provider"><label class="lbl">Penyedia Layanan</label><select class="select" name="provider"><option>Fonnte</option></select></div>' +
          '<div class="medan" data-medan="sender"><label class="lbl">Nomor Pengirim</label><input class="input" name="sender" value="' + esc(w.sender ? '+' + w.sender : '') + '" placeholder="+62 812-3456-7890"><span class="salah-t" hidden></span></div>' +
          '<div class="medan penuh"><label class="lbl">API Key (token Fonnte)</label><div class="baris"><input class="input" name="apiKey" data-kunci readonly value="' + esc(w.ada ? w.apiKey : '') + '" placeholder="Belum diatur" style="background:var(--kanvas)"><button type="button" class="btn" data-aksi="gantiKunci">Ganti Kunci</button></div><span class="bantu">Disimpan di Script Properties, tidak pernah dikirim utuh ke browser.</span></div>' +
          '<label class="saklar"><input type="checkbox" name="WA_AKTIF"' + (info.notif.WA_AKTIF === 'YA' ? ' checked' : '') + '> Notifikasi WhatsApp aktif</label><label class="saklar"><input type="checkbox" name="EMAIL_CADANGAN"' + (info.notif.EMAIL_CADANGAN === 'YA' ? ' checked' : '') + '> Email cadangan bila tanpa WA</label>' +
          '<div class="medan"><label class="lbl">Pesan per putaran antrean</label><input class="input" type="number" min="5" max="50" name="WA_BATCH" value="' + esc(info.notif.WA_BATCH) + '"></div><div class="medan"><label class="lbl">Jeda acak antarpesan (detik)</label><input class="input" name="WA_JEDA" value="' + esc(info.notif.WA_JEDA) + '" placeholder="3-8"></div></div>' +
          '<hr class="pisah" style="margin:6px 0"><div class="baris antara wrap"><span class="kecil redup">Terakhir diuji: ' + esc(w.terakhirUji || 'belum pernah') + '</span><span class="baris"><button type="button" class="btn wa" data-aksi="uji">' + ikon('send') + ' Uji Kirim</button><button class="btn biru">' + ikon('save') + ' Simpan</button></span></div></form>',
          '<span class="pil titik ' + (ok ? 'hijau' : w.ada ? 'oranye' : '') + '">' + esc(w.status) + '</span>');
        aksi.gantiKunci = function () { var i = ctx.el.querySelector('[data-kunci]'); i.readOnly = false; i.value = ''; i.placeholder = 'Tempel token Fonnte baru'; i.style.background = '#fff'; i.focus(); };
        aksi.uji = function (b) { Modal.form({ judul: 'Uji kirim WhatsApp', ikon: 'send', medan: [{ k: 'nomor', label: 'Nomor WhatsApp tujuan', tipe: 'tel', wajib: true, penuh: true, bantu: 'Contoh 0812xxxxxxx (nomor Anda sendiri).' }], simpan: 'Kirim Uji', kirim: function (v) { return T('sistem.wa.uji', { nomor: v.nomor }); }, selesai: function (r) { toast(r.ok ? 'Pesan uji terkirim' : 'Uji kirim gagal', r.pesan, r.ok ? 'ok' : 'galat'); segar(); } }); };
        ctx.on('submit', '[data-f="wa"]', function (f, e) { e.preventDefault(); var kunci = f.apiKey.readOnly ? '' : f.apiKey.value.trim(), b = f.querySelector('button.biru'); b.classList.add('memuat');
          T('sistem.wa.simpan', { provider: f.provider.value, sender: f.sender.value, apiKey: kunci, WA_AKTIF: f.WA_AKTIF.checked, EMAIL_CADANGAN: f.EMAIL_CADANGAN.checked, WA_BATCH: f.WA_BATCH.value, WA_JEDA: f.WA_JEDA.value.trim() })
            .then(function () { Sesi.boot.wa.aktif = f.WA_AKTIF.checked; segar('WhatsApp Gateway disimpan'); }, function (er) { b.classList.remove('memuat'); tandaiSalah(f, er.fields); tampilGalat(er); }); });
      } else if (st.tab === 'akun') {
        var admin = x.pengguna.filter(function (u) { return u.peran === 'SA' || u.peran === 'AD'; });
        isi = kartu('shield-user', '', 'Akun Admin & Superadmin', 'Hanya Superadmin yang dapat mengelola akun ini. Minimal satu Superadmin aktif selalu dijaga sistem.',
          '<div class="tumpuk">' + admin.map(function (u) { var p = PERAN_PIL[u.peran]; return '<div class="kotak-lembut"><span class="baris">' + avatarHTML(u.nama) + '<span><b>' + esc(u.nama) + '</b>' + (u.utama ? ' <span class="pil emas" style="height:22px">UTAMA</span>' : '') + '<br><small class="redup">' + esc(u.email) + (u.login ? ' · login ' + esc(u.login) : '') + '</small></span></span><span class="baris"><span class="pil ' + p[0] + '">' + p[1] + '</span><span class="pil titik ' + (u.status === 'Aktif' ? 'hijau' : 'merah') + '">' + u.status + '</span>' + (u.utama ? '' : '<button class="btn ikon teks" data-aksi="ubahAdm" data-e="' + esc(u.email) + '">' + ikon('pencil') + '</button>') + '</span></div>'; }).join('') + '</div>',
          '<button class="btn kecil biru" data-aksi="tambahAdm">' + ikon('user-plus', 'k') + ' Tambah Admin</button>');
        aksi.tambahAdm = function () { formPengguna(null, x, true, function (p) { Data.tandaiBasi(); segar(p); }); };
        aksi.ubahAdm = function (b) { formPengguna(x.pengguna.filter(function (u) { return u.email === b.getAttribute('data-e'); })[0], x, true, function (p) { Data.tandaiBasi(); segar(p); }); };
      } else if (st.tab === 'identitas') {
        var idn = info.identitas, f2 = function (k, l, penuh, bantu) { return '<div class="medan' + (penuh ? ' penuh' : '') + '" data-medan="' + k + '"><label class="lbl">' + l + '</label><input class="input" name="' + k + '" value="' + esc(idn[k]) + '">' + (bantu ? '<span class="bantu">' + bantu + '</span>' : '') + '<span class="salah-t" hidden></span></div>'; };
        var aplUrl = (location.origin + location.pathname).replace(/index\.html$/, '').replace(/\/+$/, '');
        isi = kartu('building-2', '', 'Identitas Sekolah', 'Dipakai pada header aplikasi, kop raport PDF, tautan WhatsApp, dan QR verifikasi.',
          '<form data-f="id" class="tumpuk"><div class="grid-form">' + f2('NAMA_SEKOLAH', 'Nama sekolah', true) + f2('YAYASAN', 'Yayasan') + f2('SUBJUDUL', 'Subjudul aplikasi') + f2('ALAMAT', 'Alamat', true) + f2('TELEPON', 'Telepon') + f2('KOTA', 'Kota (tanggal tanda tangan)') +
          f2('KEPALA_SEKOLAH', 'Nama kepala sekolah') + f2('NIP_KEPSEK', 'NIP kepala sekolah') + f2('TANGGAL_TERBIT', 'Tanggal di raport', false, '"akhir" = akhir bulan, atau angka 1–31') +
          '<div class="medan penuh" data-medan="APP_URL"><label class="lbl">Alamat aplikasi (frontend)</label><div class="baris"><input class="input" name="APP_URL" value="' + esc(idn.APP_URL) + '" placeholder="https://username.github.io/bt-monthly-report"><button type="button" class="btn" data-aksi="pakaiUrl" data-u="' + esc(aplUrl) + '">Pakai alamat ini</button></div><span class="bantu">Wajib diisi agar tautan WhatsApp orang tua & QR verifikasi mengarah ke situs Anda.</span><span class="salah-t" hidden></span></div>' +
          f2('PREDIKAT', 'Batas predikat', false, 'Format A:86,B+:81,B:76,…') + f2('KATEGORI', 'Kategori rata-rata', false, 'Format Sangat Baik:86,Baik:76,…') + f2('SARAN_CATATAN', 'Saran cepat catatan', true, 'Pisahkan dengan tanda |') +
          '<div class="medan penuh"><label class="saklar"><input type="checkbox" name="PERINGKAT_ORTU"' + (idn.PERINGKAT_ORTU !== 'TIDAK' ? ' checked' : '') + '> Tampilkan peringkat kelas di raport PDF, portal &amp; pesan WhatsApp orang tua</label><span class="bantu">Wali kelas &amp; Superadmin selalu melihat peringkat di Dashboard dan Leger. Raport yang sudah terbit tetap memakai peringkat saat diterbitkan.</span></div></div>' +
          '<div class="baris"><button class="btn biru kanan">' + ikon('save') + ' Simpan Identitas</button></div></form>' +
          '<hr class="pisah"><h3 style="font-size:18px;margin:0 0 4px">Logo, Tanda Tangan &amp; Stempel</h3><p class="redup kecil" style="margin:0 0 14px">Tersimpan langsung saat gambar dipilih. TTD &amp; stempel wali kelas diatur per kelas di Raport Bulanan → Logo, TTD &amp; Stempel.</p>' + panelAset(ctx, '', { hanyaSekolah: true }));
        aksi.pakaiUrl = function (b) { ctx.el.querySelector('[name=APP_URL]').value = b.getAttribute('data-u'); };
        ctx.on('submit', '[data-f="id"]', function (f, e) {
          e.preventDefault(); var data = {}; $$('input[name]', f).forEach(function (i) { data[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
          var p = { data: data };
          var b = f.querySelector('button.biru'); b.classList.add('memuat');
          T('sistem.identitas.simpan', p).then(function () { return Sesi.muatBoot(); }).then(function () { Data.tandaiBasi('sekolah.aset'); Shell.siap = false; segar('Identitas sekolah disimpan'); }, function (er) { b.classList.remove('memuat'); tandaiSalah(f, er.fields); tampilGalat(er); });
        });
      } else if (st.tab === 'kunci') {
        isi = kartu('lock', 'oranye', 'Kunci Raport', 'Daftar raport kelas-bulan yang telah terbit dan terkunci dari perubahan nilai.',
          info.kunci.length ? '<div class="tbl-wrap"><table class="tbl tbl-kartu"><thead><tr><th>Kelas</th><th>Periode Terbit</th><th>Status</th><th>Diterbitkan</th><th style="text-align:right">Aksi</th></tr></thead><tbody>' +
            info.kunci.map(function (k) { return '<tr><td class="k-judul"><b>' + esc(k.nama) + '</b></td><td data-l="Periode">' + esc(k.label) + '</td><td class="k-kanan"><span class="pil oranye">' + ikon('lock') + ' Terkunci</span></td><td data-l="Terbit">' + esc(k.waktu) + '</td><td class="k-penuh" style="text-align:right"><button class="btn kecil emas-garis" data-aksi="buka" data-k="' + esc(k.kelas) + '" data-n="' + esc(k.nama) + '" data-b="' + k.bulan + '">Buka Kunci</button></td></tr>'; }).join('') + '</tbody></table></div>'
            : '<div class="kosong"><p>Belum ada raport terbit.</p></div>');
        aksi.buka = function (b) { bukaKunci(b.getAttribute('data-k'), b.getAttribute('data-n'), b.getAttribute('data-b')).then(function (ok) { if (ok) segar(); }); };
      } else if (st.tab === 'backup') {
        var jd = { harian: 'Harian', mingguan: 'Mingguan', mati: 'Nonaktif' };
        isi = kartu('database-backup', 'ungu', 'Backup &amp; Restore', 'Cadangkan seluruh basis data nilai, kehadiran, dan arsip raport bulanan.',
          '<div class="kotak-lembut"><div><b>Cadangan Otomatis ' + jd[info.backup.jadwal] + (info.backup.jadwal === 'mati' ? '' : ' Aktif') + '</b><br><small class="redup">Backup terakhir: ' + esc(info.backup.terakhir || 'belum ada') + ' · disimpan di folder Drive "Backup" (30 terbaru)</small></div>' +
          '<span class="baris wrap"><select class="select" data-jadwal style="width:auto">' + Object.keys(jd).map(function (k) { return '<option value="' + k + '"' + (k === info.backup.jadwal ? ' selected' : '') + '>' + jd[k] + '</option>'; }).join('') + '</select><button class="btn utama" data-aksi="backup">' + ikon('cloud-upload') + ' Backup Sekarang</button></span></div>' +
          '<h3 style="margin:22px 0 10px;font-size:16px">Riwayat cadangan</h3>' + (x && x.length ? '<div class="tbl-wrap"><table class="tbl tbl-kartu"><tbody>' + x.map(function (b) { return '<tr><td class="k-judul">' + ikon('file-spreadsheet', 'k') + ' ' + esc(b.nama) + '</td><td data-l="Waktu">' + esc(b.waktu) + '</td><td class="k-kanan" style="text-align:right"><button class="btn kecil emas-garis" data-aksi="pulihkan" data-id="' + esc(b.id) + '" data-n="' + esc(b.nama) + '">' + ikon('rotate-ccw', 'k') + ' Pulihkan</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="redup">Belum ada cadangan.</p>'));
        aksi.backup = function (b) { b.classList.add('memuat'); T('sistem.backup.buat', {}).then(function (r) { Data.tandaiBasi('sistem.backup.list'); segar('Backup dibuat: ' + r.nama); }, function (e) { b.classList.remove('memuat'); tampilGalat(e); }); };
        aksi.pulihkan = function (b) { Modal.form({ judul: 'Pulihkan dari cadangan?', ikon: 'rotate-ccw', sub: b.getAttribute('data-n'), simpan: 'Pulihkan Sekarang', catatan: '<div class="info merah" style="margin-top:12px">' + ikon('triangle-alert') + '<span>Seluruh data saat ini akan diganti isi cadangan. Sistem membuat cadangan pengaman otomatis sebelum memulihkan.</span></div>',
          medan: [{ k: 'konfirmasi', label: 'Ketik PULIHKAN untuk konfirmasi', wajib: true, penuh: true }], kirim: function (v) { return T('sistem.backup.pulihkan', { id: b.getAttribute('data-id'), konfirmasi: v.konfirmasi }); }, selesai: function () { Data.hapusSemua(); segar('Data dipulihkan'); } }); };
        ctx.on('change', '[data-jadwal]', function (s) { T('sistem.backup.jadwal', { jadwal: s.value }).then(function () { segar('Jadwal backup: ' + jd[s.value]); }, tampilGalat); });
      } else if (st.tab === 'log') {
        var lg = st.log || {};
        isi = kartu('history', '', 'Log Aktivitas', 'Semua aksi tulis tercatat: input nilai, terbit, buka kunci, kirim notifikasi, perubahan pengaturan.',
          '<form data-f="log" class="tbl-alat"><label class="cari">' + ikon('search') + '<input class="input" name="q" placeholder="Cari email, detail, atau alasan…" value="' + esc(lg.q || '') + '"></label><select class="select" name="aksi" style="width:auto"><option value="">Semua aksi</option>' + x.aksi.map(function (a) { return '<option' + (a === lg.aksi ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select>' +
          '<input class="input" type="date" name="dari" value="' + esc(lg.dari || '') + '" style="width:auto"><input class="input" type="date" name="sampai" value="' + esc(lg.sampai || '') + '" style="width:auto"><button class="btn biru kecil">Terapkan</button></form>' +
          Tabel(ctx, { id: 'lg', baris: x.rows, kartu: true, alat: false, satuan: 'aktivitas (dari ' + x.total + ')', kolom: [
            { k: 'waktu', label: 'Waktu', lbl: 'Waktu' }, { k: 'email', label: 'Pengguna', kc: 'k-judul' }, { k: 'aksi', label: 'Aksi', kc: 'k-kanan', render: function (r) { return '<span class="pil biru-t">' + esc(r.aksi) + '</span>'; } },
            { k: 'detail', label: 'Detail', lbl: 'Detail' }, { k: 'alasan', label: 'Alasan', lbl: 'Alasan', render: function (r) { return r.alasan ? '<i>' + esc(r.alasan) + '</i>' : ''; } }] }) +
          '<div class="baris" style="margin-top:12px"><button class="btn kecil hijau-muda" data-aksi="eksLog">' + ikon('file-spreadsheet', 'k') + ' Unduh Excel</button></div>');
        ctx.on('submit', '[data-f="log"]', function (f, e) { e.preventDefault(); st.log = { q: f.q.value.trim(), aksi: f.aksi.value, dari: f.dari.value, sampai: f.sampai.value }; Router.tampilkan({ diam: true }); });
        aksi.eksLog = function () { Xlsx.unduh('Log_Aktivitas.xlsx', [{ nama: 'Log', kolom: ['Waktu', 'Email', 'Peran', 'Aksi', 'Detail', 'Alasan'], baris: x.rows.map(function (r) { return [r.waktu, r.email, r.peran, r.aksi, r.detail, r.alasan]; }) }]); };
      } else if (st.tab === 'keamanan') {
        var k = info.keamanan;
        isi = kartu('key-round', '', 'Keamanan', 'Login Google, akses darurat, sesi, dan pemeliharaan database.',
          '<form data-f="cid" class="tumpuk"><div class="medan" data-medan="googleClientId"><label class="lbl">Google OAuth Client ID</label><input class="input" name="googleClientId" value="' + esc(k.googleClientId) + '" placeholder="1234567890-abc….apps.googleusercontent.com"><span class="bantu">Authorized JavaScript origin di Google Cloud: <code>' + esc(location.origin) + '</code></span><span class="salah-t" hidden></span></div><div class="baris"><button class="btn biru kanan">' + ikon('save') + ' Simpan Client ID</button></div></form>' +
          '<hr class="pisah"><div class="kotak-lembut"><div><b>Superadmin utama</b><br><small class="redup">' + esc(k.utama || '-') + ' · pemilik skrip, tidak dapat dihapus atau diturunkan</small></div><span class="pil emas">TERLINDUNGI</span></div>' +
          '<div class="kotak-lembut" style="margin-top:12px"><div><b>Akses darurat</b><br><small class="redup">Nama pengguna: ' + esc(k.darurat.user) + (k.darurat.terkunci ? ' · <b style="color:var(--merah)">terkunci sementara</b>' : '') + ' · sesi maks. 4 jam · 5× salah = kunci 15 menit</small></div><button class="btn kecil" data-aksi="gantiDarurat">' + ikon('key-round', 'k') + ' Ganti Sandi</button></div>' +
          '<div class="kotak-lembut" style="margin-top:12px"><div><b>Rotasi kunci sesi</b><br><small class="redup">Semua pengguna (termasuk Anda) harus masuk ulang. Pakai bila ada perangkat hilang.</small></div><button class="btn kecil bahaya" data-aksi="rotasi">' + ikon('refresh-cw', 'k') + ' Rotasi</button></div>' +
          '<hr class="pisah"><h3 style="font-size:16px;margin-bottom:12px">Pemeliharaan database</h3><div class="baris wrap"><button class="btn kecil" data-aksi="cache">' + ikon('refresh-cw', 'k') + ' Bersihkan cache</button><button class="btn kecil" data-aksi="skema">' + ikon('database', 'k') + ' Periksa struktur</button><button class="btn kecil" data-aksi="rapikan">' + ikon('eraser', 'k') + ' Rapikan baris kosong</button></div><p class="kecil redup" style="margin-top:10px">Mengedit Google Sheets langsung? Tekan <b>Bersihkan cache</b> agar perubahan langsung terbaca (tanpa itu terbaca otomatis ≤ 1 jam).</p>');
        ctx.on('submit', '[data-f="cid"]', function (f, e) { e.preventDefault(); T('sistem.keamanan.simpan', { googleClientId: f.googleClientId.value.trim() }).then(function () { Data.tandaiBasi('auth.config'); segar('Client ID disimpan'); }, function (er) { tandaiSalah(f, er.fields); tampilGalat(er); }); });
        aksi.gantiDarurat = function () { Modal.form({ judul: 'Ganti sandi akses darurat', ikon: 'key-round', medan: [{ k: 'sandi', label: 'Sandi baru', tipe: 'password', wajib: true, penuh: true, bantu: 'Minimal 12 karakter berisi huruf dan angka. Simpan di pengelola sandi.' }], kirim: function (v) { return T('sistem.darurat.ganti', v); }, selesai: function () { toast('Sandi darurat diganti', 'Sesi darurat lama dicabut.', 'ok'); } }); };
        aksi.rotasi = function () { Modal.konfirmasi({ ikon: 'refresh-cw', warna: 'merah', judul: 'Rotasi kunci sesi?', yaKelas: 'bahaya', ya: 'Ya, Keluarkan Semua', teks: 'Semua pengguna akan keluar dan harus masuk ulang, termasuk Anda.' }).then(function (hh) { if (hh) T('sistem.sesi.rotasi', {}).then(function () { Shell.keluar(); }, tampilGalat); }); };
        aksi.cache = function (b) { b.classList.add('memuat'); T('sistem.cache.bersihkan', {}).then(function () { Data.hapusSemua(); segar('Cache dibersihkan'); }, tampilGalat); };
        aksi.skema = function (b) { b.classList.add('memuat'); T('sistem.skema.periksa', {}).then(function (r) { b.classList.remove('memuat'); toast('Struktur database', r.ringkas, 'ok', 6000); }, function (e2) { b.classList.remove('memuat'); tampilGalat(e2); }); };
        aksi.rapikan = function (b) { b.classList.add('memuat'); T('sistem.rapikan', {}).then(function (r) { b.classList.remove('memuat'); toast('Rapikan database', r.ringkas, 'ok', 6000); }, function (e2) { b.classList.remove('memuat'); tampilGalat(e2); }); };
      } else if (st.tab === 'migrasi') {
        var hm = st.migrasi;
        isi = kartu('arrow-right-left', 'ungu', 'Migrasi Data', 'Pindahkan data dari spreadsheet versi lama tanpa menyentuh spreadsheet lama. Aman diulang (delta-sync sebelum cutover).',
          '<form data-f="mig" class="tumpuk"><div class="medan" data-medan="sumber"><label class="lbl">ID atau tautan spreadsheet lama</label><input class="input" name="sumber" value="' + esc(st.sumber || '') + '" placeholder="https://docs.google.com/spreadsheets/d/…"><span class="bantu">Harus berada di akun Google pemilik skrip. Tab dicocokkan berdasarkan nama (Siswa, Kelas, Kelas_Mapel, Nilai_Bulanan, …) dan kolom berdasarkan judul.</span><span class="salah-t" hidden></span></div>' +
          '<div class="baris"><button class="btn" name="pindai">' + ikon('scan-search') + ' Pindai (tanpa menulis)</button>' + (hm && hm.dryRun ? '<button type="button" class="btn biru" data-aksi="impor">' + ikon('download') + ' Impor Sekarang</button>' : '') + '</div></form>' +
          (hm ? '<div class="tbl-wrap" style="margin-top:18px"><table class="tbl"><thead><tr><th>Tab</th><th class="num">Tambah</th><th class="num">Ubah</th><th class="num">Lewati</th></tr></thead><tbody>' + Object.keys(hm.ringkas).map(function (t) { var r = hm.ringkas[t]; return '<tr><td>' + esc(t) + '</td>' + (r.ada === false ? '<td colspan="3" class="redup">tidak ada di sumber</td>' : r.lanjut ? '<td colspan="3">batas waktu — ulangi impor</td>' : '<td class="num">' + r.tambah + '</td><td class="num">' + r.ubah + '</td><td class="num">' + r.lewati + '</td>') + '</tr>'; }).join('') + '</tbody></table></div><p class="kecil redup">' + (hm.dryRun ? 'Hasil pindai dari "' + esc(hm.sumber) + '". Belum ada yang ditulis.' : 'Impor selesai dari "' + esc(hm.sumber) + '".') + '</p>' : '') +
          '<div class="info" style="margin-top:14px">' + ikon('info') + '<span>Aturan: baris baru ditambahkan; baris yang sudah ada hanya mengisi kolom kosong, kecuali data lama lebih baru (Timestamp). Keputusan baru di aplikasi ini (mis. raport terbit) tidak tertimpa.</span></div>');
        ctx.on('submit', '[data-f="mig"]', function (f, e) { e.preventDefault(); st.sumber = f.sumber.value.trim(); var b = f.querySelector('[name=pindai]'); b.classList.add('memuat'); T('sistem.migrasi.pindai', { sumber: st.sumber }, { batasMs: 300000 }).then(function (r) { st.migrasi = r; Router.tampilkan({ diam: true }); }, function (er) { b.classList.remove('memuat'); tandaiSalah(f, er.fields); tampilGalat(er); }); });
        aksi.impor = function (b) { Modal.konfirmasi({ ikon: 'download', judul: 'Impor data sekarang?', ya: 'Ya, Impor', teks: 'Data dari spreadsheet lama ditulis ke database aplikasi sesuai hasil pindai. Spreadsheet lama tidak diubah.' }).then(function (hh) { if (!hh) return; b.classList.add('memuat'); T('sistem.migrasi.impor', { sumber: st.sumber }, { batasMs: 300000 }).then(function (r) { st.migrasi = r; Data.hapusSemua(); segar('Migrasi selesai'); }, function (er) { b.classList.remove('memuat'); tampilGalat(er); }); }); };
      } else if (st.tab === 'template') {
        var tp = info.template, pd = st.pindai;
        isi = kartu('file-cog', '', 'Template Raport (PDF Arsip)', 'Pilih mesin pembuat PDF raport yang disimpan ke Google Drive.',
          '<form data-f="tpl" class="tumpuk"><label class="saklar"><input type="radio" name="engine" value="html"' + (tp.engine !== 'docs' ? ' checked' : '') + '> Bawaan (HTML → PDF, cepat, mengikuti desain aplikasi)</label>' +
          '<label class="saklar"><input type="radio" name="engine" value="docs"' + (tp.engine === 'docs' ? ' checked' : '') + '> Template Google Docs (kop & tata letak didesain sendiri)</label>' +
          '<div class="medan" data-medan="docId"><label class="lbl">ID / tautan Google Docs template</label><input class="input" name="docId" value="' + esc(tp.docId) + '" placeholder="https://docs.google.com/document/d/…"><span class="bantu">Klik <b>Buat Template Contoh</b> untuk mendapatkan template 2 lembar siap ubah di Google Drive. Penanda utama: {{NAMA}} {{NIS}} {{KELAS}} {{PERIODE}} {{SEMESTER}} {{TAHUN_PELAJARAN}} {{KONSENTRASI}} {{NILAI_LHBS}} {{TOTAL_NILAI}} {{RATA}} {{RANKING}} {{JUMLAH_SISWA}} {{SAKIT}} {{IZIN}} {{ALPA}} {{TERLAMBAT}} {{TIDAK_PR}} {{BOLOS}} {{TUNGGAKAN_SPP}} {{LES1_MAPEL}}…{{LES4_B}} {{OSIS1_KEGIATAN}}…{{OSIS3_PREDIKAT}} {{KELAKUAN}} {{KERAJINAN}} {{KERAPIHAN}} {{CATATAN}} {{TANGGAL}} {{KEPALA_SEKOLAH}} {{WALI_KELAS}} · gambar: {{LOGO_KIRI}} {{LOGO_KANAN}} {{TTD_KEPSEK}} {{STEMPEL_KEPSEK}} {{TTD_WALI}} {{STEMPEL_WALI}} {{QR}} · baris tabel: {{M_NO}} {{M_NAMA}} {{M_NILAI}} {{M_PREDIKAT}}</span><span class="salah-t" hidden></span></div>' +
          '<div class="baris wrap"><button type="button" class="btn" data-aksi="pindaiTpl">' + ikon('scan-search') + ' Pindai Template</button><button type="button" class="btn" data-aksi="contohTpl">' + ikon('file-plus') + ' Buat Template Contoh</button><button class="btn biru kanan">' + ikon('save') + ' Simpan</button></div></form>' +
          (pd ? '<div class="tumpuk" style="margin-top:18px;gap:10px"><b>' + esc(pd.nama) + '</b><div>Dikenal: ' + (pd.dikenal.map(function (k) { return '<span class="pil hijau" style="margin:2px">' + esc(k) + '</span>'; }).join('') || '-') + '</div>' + (pd.asing.length ? '<div>Tidak dikenal: ' + pd.asing.map(function (k) { return '<span class="pil merah" style="margin:2px">' + esc(k) + '</span>'; }).join('') + '</div>' : '') + (pd.kurang.length ? '<div class="info oranye">' + ikon('triangle-alert') + '<span>Disarankan menambah: ' + pd.kurang.map(esc).join(', ') + '</span></div>' : '<div class="info hijau">' + ikon('circle-check') + '<span>Template lengkap.</span></div>') + '</div>' : ''));
        aksi.pindaiTpl = function (b) { var id = ctx.el.querySelector('[name=docId]').value.trim(); b.classList.add('memuat'); T('sistem.template.pindai', { docId: id }).then(function (r) { st.pindai = r; Router.tampilkan({ diam: true }); }, function (e2) { b.classList.remove('memuat'); tandaiSalah(ctx.el, e2.fields); tampilGalat(e2); }); };
        aksi.contohTpl = function (b) { b.classList.add('memuat'); T('sistem.template.contoh', {}).then(function (r) { b.classList.remove('memuat'); ctx.el.querySelector('[name=docId]').value = r.id; if (r.url) window.open(r.url, '_blank', 'noopener'); toast('Template contoh dibuat', 'Desain ulang di Google Docs, lalu Simpan.', 'ok'); }, function (e2) { b.classList.remove('memuat'); tampilGalat(e2); }); };
        ctx.on('submit', '[data-f="tpl"]', function (f, e) { e.preventDefault(); T('sistem.template.simpan', { engine: f.engine.value, docId: f.docId.value.trim() }).then(function () { segar('Mesin raport disimpan'); }, function (er) { tandaiSalah(f, er.fields); tampilGalat(er); }); });
      } else if (st.tab === 'tampilan') {
        isi = editorTampilan(ctx, info, x, aksi);
      }
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengaturan Sistem <span class="pil emas">SUPERADMIN</span></h1><p>Kelola tampilan aplikasi &amp; format raport, integrasi WhatsApp Gateway, keamanan, kunci raport bulanan, serta pencadangan data sistem.</p></div></div>' +
        '<div class="sistem-grid' + (st.tab === 'tampilan' ? ' lebar' : '') + '"><nav class="subnav" aria-label="Bagian pengaturan">' + SUBNAV.map(function (s) { return '<button data-aksi="sub" data-t="' + s[0] + '" class="' + (st.tab === s[0] ? 'aktif' : '') + '">' + ikon(s[2]) + s[1] + '</button>'; }).join('') + '</nav><div class="tumpuk r">' + isi +
        (info.demo ? '<div class="info">' + ikon('info') + '<span>Mode demo: koneksi Fonnte, Drive, dan Google Docs disimulasikan.</span></div>' : '') + '</div></div>';
      ctx.aksi(aksi);
    });
  }
});
