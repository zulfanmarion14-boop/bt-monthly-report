/* halaman.js — Halaman: masuk, tautan orang tua, verifikasi QR, dashboard, input nilai, kehadiran, catatan, portal orang tua. */
'use strict';

/* ============================================================ BANTUAN BERSAMA */
function badgeKelas() {
  var banyak = Sesi.boot.kelas.length > 1;
  return '<button class="pil biru besar' + (banyak ? ' klik' : '') + '" data-aksi="kelas"' + (banyak ? ' title="Ganti kelas"' : '') + '>' + ikon('users-round') + ' ' + esc(namaKelas(S.kelas)) + (banyak ? ikon('chevron-down', 'k') : '') + '</button>';
}
function muatKelas(q) { q = q || {}; return S.kelas ? [['kelas.data', { kelas: q.kelas || S.kelas, bulan: q.bulan || S.bulan }]] : []; }
function ambilKelas() { return Q('kelas.data', pk()); }
function terkunci(d) { return d.status.status === 'Terbit'; }
function pilStatus(d) {
  var s = d.status.status;
  return s === 'Terbit' ? '<span class="pil navy">' + ikon('lock') + ' Terbit</span>' : s === 'Selesai' ? '<span class="pil hijau titik">Selesai diisi</span>' : '<span class="pil oranye titik">Draf</span>';
}
function bannerKunci(d) {
  if (!terkunci(d)) return '';
  return '<div class="info oranye" style="margin-bottom:20px;align-items:center">' + ikon('lock') + '<span>Raport ' + esc(d.kelas.nama) + ' ' + labelBulan(d.bulan) + ' sudah <b>terbit dan terkunci</b>' + (d.status.waktu ? ' sejak ' + esc(d.status.waktu) : '') + '. Perubahan hanya dapat dilakukan setelah Superadmin membuka kunci.</span>' +
    (Sesi.me.peran === 'SA' ? '<button class="btn kecil emas-garis kanan" data-aksi="bukaKunci">' + ikon('lock-open', 'k') + ' Buka Kunci</button>' : '') + '</div>';
}
function bukaKunci(kelasId, kelasNama, bulan) {
  return Modal.konfirmasi({ ikon: 'lock-open', warna: 'oranye', judul: 'Buka Kunci Raport?', yaKelas: 'emas', ya: 'Ya, Buka Kunci Raport',
    teks: 'Anda akan membuka kembali raport kelas ' + esc(kelasNama) + ' periode ' + labelBulan(bulan) + ' yang sudah diterbitkan. Wali kelas akan dapat mengubah nilai dan catatan siswa kembali.',
    ringkas: [['Kelas', esc(kelasNama)], ['Periode', labelBulan(bulan)], ['Status Saat Ini', '<span class="pil oranye">' + ikon('lock') + ' Terkunci (Terbit)</span>']],
    alasan: { label: 'Alasan Pembukaan Kunci', placeholder: 'Masukkan alasan pembukaan kunci (misal: Revisi nilai PBO siswa Budi Santoso)…', min: 10 } })
    .then(function (h) {
      if (!h) return false;
      return T('raport.buka', { kelas: kelasId, bulan: bulan, alasan: h.alasan }, { sesudah: kelasId === S.kelas && bulan === S.bulan ? [['kelas.data', pk()]] : null })
        .then(function () { toast('Kunci raport dibuka', kelasNama + ' · ' + labelBulan(bulan), 'ok'); Router.muatUlang(); return true; }, function (e) { tampilGalat(e); return false; });
    });
}
function aksiDasar(ctx, d, lain) {
  var peta = { kelas: function (b) { Shell.pilihKelas(b); }, bukaKunci: function () { bukaKunci(d.kelas.id, d.kelas.nama, d.bulan); } };
  Object.keys(lain || {}).forEach(function (k) { peta[k] = lain[k]; });
  ctx.aksi(peta);
}
function kosongKelas(ctx) {
  var wk = Sesi.me.peran === 'WK', bisa = wk || Sesi.me.peran === 'SA' || Sesi.me.peran === 'AD';
  var keKelas = function () { var st = hst('master', { tab: 'siswa', kelas: '' }); st.tab = 'kelas'; st.buka = wk ? 'kelas' : ''; location.hash = '#/siswa'; };
  if (wk) { ctx.el.innerHTML = langkahAwalKelas(); ctx.aksi({ mulaiKelas: keKelas }); return; }   // wali kelas baru: langkah awal lengkap
  ctx.el.innerHTML = '<div class="kartu kosong"><div class="gbr">' + ikon('users-round', 'b') + '</div><h3>' + (wk ? 'Anda belum memegang kelas' : 'Belum ada kelas') + '</h3><p>' +
    (wk ? 'Buat kelas Anda sendiri, tambahkan mapel dan siswa, lalu mulai mengisi raport bulanan.' : 'Tambahkan kelas dan siswa di menu Data Siswa terlebih dahulu.') + '</p>' +
    (bisa ? '<button class="btn biru" data-aksi="keKelas" style="margin-top:6px">' + ikon(wk ? 'plus' : 'arrow-right') + (wk ? ' Buat Kelas Pertama' : ' Buka Kelas &amp; Mapel') + '</button>' : '') + '</div>';
  ctx.aksi({ keKelas: keKelas });
}
function avatarHTML(nama, kecil) { return '<span class="avatar ' + (kecil ? 'm ' : '') + warnaAvatar(nama) + '">' + esc(inisial(nama)) + '</span>'; }
function PenyimpanOtomatis(o) {
  var antre = {}, sibuk = false, t = null, janji = Promise.resolve();
  var api = {
    tandai: function (k, v) { antre[k] = v; window.__perubahanBelumTersimpan = true; clearTimeout(t); t = setTimeout(api.kirim, o.jeda || 1200); o.status('kotor'); },
    kirim: function () {
      clearTimeout(t);
      if (sibuk) return janji.then(function () { return api.kirim(); });
      var paket = antre; antre = {};
      if (!Object.keys(paket).length) { window.__perubahanBelumTersimpan = false; return Promise.resolve(); }
      sibuk = true; o.status('sibuk');
      janji = o.kirim(paket).then(function (r) { sibuk = false; o.status('ok', r); window.__perubahanBelumTersimpan = Object.keys(antre).length > 0; if (Object.keys(antre).length) return api.kirim(); },
        function (e) { sibuk = false; Object.keys(paket).forEach(function (k) { if (!(k in antre)) antre[k] = paket[k]; }); o.status('galat', e); throw e; });
      return janji;
    },
    ada: function () { return sibuk || Object.keys(antre).length > 0; }
  };
  return api;
}
function statusSimpan(el, s, e, jam) {
  if (!el) return;
  el.className = 'status-simpan' + (s === 'sibuk' || s === 'kotor' ? ' sibuk' : s === 'galat' ? ' galat' : '');
  el.innerHTML = s === 'kotor' ? ikon('pencil', 'k') + ' Perubahan belum disimpan' : s === 'sibuk' ? ikon('loader-circle', 'k putar') + ' Menyimpan…'
    : s === 'galat' ? ikon('circle-alert', 'k') + ' Gagal menyimpan — ' + esc(e && e.message) : ikon('circle-check', 'k') + ' Tersimpan otomatis' + (jam ? ' · ' + esc(jam) : '');
}
function alasanDarurat() { return Promise.resolve(''); }   // Superadmin mengisi langsung; setiap perubahan tetap tercatat di Log Aktivitas

/* ============================================================ MASUK */
function logoGoogle() { return '<svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>'; }
/* Animasi halaman masuk (SVG + CSS, tanpa berkas video): nilai terisi → grafik naik → raport dicap TERBIT →
 * pesawat kertas terbang → notifikasi WhatsApp masuk di HP orang tua. Satu putaran 12 detik, berulang.
 * Hanya transform/opacity yang dianimasikan (ringan). "Kurangi gerakan" di HP/laptop → tampil diam dalam keadaan akhir. */
function ilustrasiLogin() {
  var BINTANG = 'M0 -14L3.53 -4.85L13.31 -4.33L5.71 1.85L8.23 11.33L0 6L-8.23 11.33L-5.71 1.85L-13.31 -4.33L-3.53 -4.85Z';
  var titikLangit = [[46, 30, 1.6, 0], [118, 18, 1.2, -1.2], [184, 40, 1.4, -2.3], [250, 20, 1.1, -0.7], [326, 34, 1.5, -1.8], [388, 18, 1.2, -2.7], [500, 92, 1.3, -0.4], [16, 182, 1.2, -2.1], [500, 260, 1.4, -0.9]];
  var bar = [84, 70, 92, 62], garis = [[238, 240], [266, 228], [294, 222], [322, 204], [350, 184]];
  return '<svg class="anim-masuk" viewBox="0 0 520 320" width="100%" role="img" aria-label="Animasi: nilai diisi, raport diterbitkan, lalu dikirim ke WhatsApp orang tua">' +
    '<defs><linearGradient id="bm-langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E3166"/><stop offset="1" stop-color="#0A2650"/></linearGradient>' +
    '<radialGradient id="bm-fajar" cx="452" cy="38" r="170" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F2B600" stop-opacity=".12"/><stop offset="1" stop-color="#F2B600" stop-opacity="0"/></radialGradient><radialGradient id="bm-sinar"><stop offset=".35" stop-color="#FFD54A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD54A" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="520" height="320" rx="18" fill="url(#bm-langit)"/><rect width="520" height="320" rx="18" fill="url(#bm-fajar)"/>' +
    titikLangit.map(function (t) { return '<circle class="bm-kedip" cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="#fff" style="animation-delay:' + t[3] + 's"/>'; }).join('') +
    // Bintang Timur (pojok kanan atas)
    '<g transform="translate(452 38)"><circle class="bm-pendar" r="32" fill="url(#bm-sinar)"/><path class="bm-ayun" d="' + BINTANG + '" fill="#F2B600"/></g>' +
    // Raport
    '<g class="bm-apung"><rect x="36" y="62" width="168" height="210" rx="10" fill="#fff"/>' +
    '<path d="M46 62h148a10 10 0 0 1 10 10v26H36V72a10 10 0 0 1 10-10z" fill="#0B2D5E"/><path transform="translate(54 80) scale(.55)" d="' + BINTANG + '" fill="#F2B600"/>' +
    '<rect x="68" y="74" width="80" height="5" rx="2.5" fill="#fff"/><rect x="68" y="84" width="52" height="4" rx="2" fill="#fff" opacity=".55"/>' +
    '<rect x="50" y="110" width="90" height="5" rx="2.5" fill="#DCE3EE"/><rect x="50" y="119" width="60" height="5" rx="2.5" fill="#DCE3EE"/>' +
    bar.map(function (w, i) { var y = 136 + i * 20; return '<rect x="50" y="' + y + '" width="34" height="6" rx="3" fill="#C9D3E2"/><rect x="92" y="' + (y - 1) + '" width="96" height="8" rx="4" fill="#EAF0F8"/><rect class="bm-bar" x="92" y="' + (y - 1) + '" width="' + w + '" height="8" rx="4" fill="' + (i % 2 ? '#2F7BD6' : '#1F5FAD') + '" style="animation-delay:' + (i * 0.25) + 's"/>'; }).join('') +
    '<path class="bm-ttd" pathLength="1" d="M56 240c6-10 12-10 14-2s6 8 10-2 8-8 12 0 6 4 10-2" fill="none" stroke="#0B2D5E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="54" y="250" width="50" height="3" rx="1.5" fill="#C9D3E2"/>' +
    '<g class="bm-stempel"><rect x="112" y="222" width="84" height="28" rx="6" fill="#1E9E5A" fill-opacity=".08" stroke="#1E9E5A" stroke-width="2.5"/><path d="M121 236l4 4 7-8" fill="none" stroke="#1E9E5A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><text x="138" y="240.5" font-size="12" font-weight="800" letter-spacing="1.5" fill="#1E9E5A" font-family="inherit">TERBIT</text></g></g>' +
    // Grafik perkembangan
    '<rect x="222" y="150" width="144" height="110" rx="14" fill="#fff" fill-opacity=".08" stroke="#fff" stroke-opacity=".16"/>' +
    '<rect x="236" y="164" width="60" height="5" rx="2.5" fill="#fff" opacity=".7"/><rect x="236" y="173" width="36" height="4" rx="2" fill="#fff" opacity=".35"/>' +
    '<path d="M236 196h116M236 216h116M236 236h116" stroke="#fff" stroke-opacity=".08"/>' +
    '<polygon class="bm-area" points="238,246 ' + garis.map(function (p) { return p.join(','); }).join(' ') + ' 350,246" fill="#F2B600" fill-opacity=".18"/>' +
    '<polyline class="bm-garis" pathLength="1" points="' + garis.map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="#F2B600" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    garis.map(function (p, i) { return '<circle class="bm-titik" cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#fff" stroke="#F2B600" stroke-width="2.5" style="animation-delay:' + (i * 0.3).toFixed(1) + 's"/>'; }).join('') +
    // Jejak & pesawat kertas
    '<path class="bm-jejak" d="M214 128Q312 8 414 118" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>' +
    // HP orang tua
    '<g class="bm-apung bm-apung-2"><g class="bm-goyang"><rect x="382" y="74" width="106" height="204" rx="18" fill="#081C3D" stroke="#2A4677" stroke-width="2"/>' +
    '<rect x="389" y="86" width="92" height="180" rx="11" fill="#F4F7FB"/><rect x="420" y="79" width="30" height="4" rx="2" fill="#2A4677"/>' +
    '<path d="M400 86h70a11 11 0 0 1 11 11v15h-92v-15a11 11 0 0 1 11-11z" fill="#0B2D5E"/><path transform="translate(400 99) scale(.4)" d="' + BINTANG + '" fill="#F2B600"/>' +
    '<rect x="408" y="95" width="40" height="4" rx="2" fill="#fff"/><rect x="408" y="102" width="28" height="3" rx="1.5" fill="#fff" opacity=".5"/>' +
    '<g class="bm-notif"><rect x="393" y="116" width="84" height="30" rx="8" fill="#fff" stroke="#DCE3EE"/><circle cx="405" cy="131" r="7" fill="#25D366"/><path d="M401.5 131l2.5 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="416" y="125" width="50" height="4" rx="2" fill="#0B2D5E"/><rect x="416" y="133" width="36" height="4" rx="2" fill="#9AA7BA"/></g>' +
    '<circle class="bm-ping" cx="405" cy="131" r="12" fill="none" stroke="#25D366" stroke-width="2"/>' +
    '<g class="bm-muncul"><rect x="393" y="152" width="84" height="46" rx="8" fill="#fff" stroke="#E3E8F0"/><rect x="400" y="160" width="40" height="3" rx="1.5" fill="#9AA7BA"/>' +
    '<text x="400" y="186" font-size="20" font-weight="800" fill="#0B2D5E" font-family="inherit">80,3</text><rect x="446" y="173" width="24" height="13" rx="6.5" fill="#E6F6EC"/><path d="M453 183l5-6 5 6z" fill="#1E9E5A"/></g>' +
    '<g class="bm-muncul" style="animation-delay:.3s">' + [60, 52, 66].map(function (w, i) { var y = 208 + i * 11; return '<rect x="397" y="' + y + '" width="76" height="5" rx="2.5" fill="#E3E8F0"/><rect x="397" y="' + y + '" width="' + w + '" height="5" rx="2.5" fill="#1F5FAD"/>'; }).join('') + '</g>' +
    '<g class="bm-muncul" style="animation-delay:.6s"><rect x="395" y="244" width="80" height="14" rx="7" fill="#0B2D5E"/><rect x="418" y="249.5" width="34" height="3" rx="1.5" fill="#fff"/></g></g></g>' +
    '<g class="bm-pesawat"><path d="M-11 -8L13 0L-11 8L-6 0Z" fill="#F2B600"/><path d="M-6 0H13" stroke="#FFE08A" stroke-width="1.4"/></g>' +
    '<text x="260" y="306" text-anchor="middle" fill="#fff" opacity=".75" font-size="14" font-family="inherit">' + esc(Tema.teks('login.kaki')) + '</text></svg>';
}
/* Logo & gambar halaman masuk pilihan Superadmin: tampil dari salinan lokal dulu, lalu diperbarui dari server. */
function asetMasuk(conf, ctx) {
  var lama = bacaLokal('bt_aset_masuk', null), pasang = function (a) {
    if (!a || ctx.basi()) return;
    var l = ctx.el.querySelector('.login-kiri .lencana'), k = ctx.el.querySelector('.login-kiri');
    if (l && a.logo) l.innerHTML = '<img src="' + a.logo + '" alt="Logo sekolah">';
    if (k && a.login) { k.style.setProperty('--foto-masuk', 'url("' + a.login + '")'); k.classList.add('berfoto'); }   // foto memenuhi panel kiri
  };
  if (!conf.logo && !conf.gambarLogin) { if (lama) simpanLokal('bt_aset_masuk', null); return; }
  if (lama) pasang(lama);
  Q('tampilan.aset', {}).then(function (a) { a = { logo: conf.logo ? a.logo : '', login: conf.gambarLogin ? a.login : '' }; try { simpanLokal('bt_aset_masuk', a); } catch (e) { } pasang(a); }, function () { });
}
function selesaiMasuk(res) {
  var d = res.data; Sesi.simpan(d.token, d.me);
  var sd = res.sesudah || [], boot = sd[0];
  var lanjut = function () { location.hash = '#/' + (Sesi.me.peran === 'OT' ? 'ortu' : 'dashboard'); Router.tampilkan(); };
  if (!boot || !boot.ok) return Sesi.muatBoot().then(lanjut);
  Sesi.terapkanBoot(boot.data);
  sd.slice(1).forEach(function (r) { if (!r || !r.ok || !r.data) return; if (r.data.kelas && r.data.bulan) Data.isi('kelas.data', { kelas: r.data.kelas.id, bulan: r.data.bulan }, r.data); else if (r.data.siswa) Data.isi('ortu.data', {}, r.data); });
  lanjut();
}
function masukDengan(aksi, payload, tombol) {
  var g = $('[data-galat]'); if (g) g.hidden = true;
  if (tombol) tombol.classList.add('memuat');
  var sesudah = aksi === 'auth.ortu' ? [['auth.boot', {}], ['ortu.data', {}]] : [['auth.boot', {}], ['kelas.data', {}], ['ortu.data', {}]];
  return T(aksi, payload, { lengkap: true, sesudah: sesudah }).then(function (res) { if (payload.portal) simpanLokal('bt_portal', payload.portal); return selesaiMasuk(res); }, function (e) {
    if (tombol) tombol.classList.remove('memuat');
    if (g) { g.hidden = false; g.querySelector('span').textContent = e.message; } else tampilGalat(e);
    throw e;
  });
}
/* Halaman masuk dipisah per portal. Server juga menolak peran yang masuk lewat portal yang salah (CC.cekPortal). */
var PORTAL = {
  wali: { judul: 'Masuk Wali Kelas', pil: 'Wali Kelas', ikon: 'graduation-cap', kaki: 'Portal Akademik Wali Kelas',
    ket: 'Masuk dengan akun Google sekolah yang sudah didaftarkan admin untuk kelas Anda.',
    demo: [['WK', 'Wali Kelas', 'Rina Kartika · XII RPL'], ['WK_BARU', 'Wali Kelas Baru', 'Dewi Anggraini · belum punya kelas']] },
  admin: { judul: 'Masuk Superadmin / Admin', pil: 'Superadmin · Admin', ikon: 'shield-check', kaki: 'Portal Administrasi Sekolah', darurat: true,
    ket: 'Khusus pengelola sistem dan tata usaha. Wali kelas masuk lewat halaman Wali Kelas.',
    demo: [['SA', 'Superadmin', 'Jhonatan Sitorus'], ['AD', 'Admin', 'Rina Damayanti']] },
  ortu: { judul: 'Masuk Orang Tua', pil: 'Orang Tua', ikon: 'users', kaki: 'Portal Orang Tua',
    ket: 'Biasanya cukup buka tautan raport dari WhatsApp. Halaman ini untuk orang tua yang akun Google-nya sudah didaftarkan sekolah.',
    demo: [['OT', 'Akun Google', 'Hendra Pratama'], ['OT_TAUTAN', 'Tautan WhatsApp', 'Andi Pratama']] }
};
var RUTE_PORTAL = { wali: 'wali', admin: 'admin', ortu: 'masuk-ortu' };
function portalAwal() { return DEMO ? 'masuk' : (RUTE_PORTAL[bacaLokal('bt_portal', '')] || 'masuk'); }   // demo: selalu ke halaman pilihan berisi semua akun demo   // keluar/sesi habis → halaman masuk yang terakhir dipakai
function kiriLogin(conf, kaki) {
  var sek = conf.sekolah || 'SMK Bintang Timur Pematangsiantar';
  return '<section class="login-kiri"><div class="lencana">' + Shell.lambang() + '</div><h1>' + esc(sek.toUpperCase()) + '</h1><p>' + esc(conf.subjudul || 'Sistem Raport Bulanan & Perkembangan Belajar Siswa') + '</p>' +
    '<div class="ilustrasi">' + ilustrasiLogin() + '</div><div class="kaki"><span>' + esc(kaki) + '</span><span>Tahun Ajaran ' + esc(conf.ta || '') + '</span></div></section>';
}
function halamanMasuk(id) {
  var P = PORTAL[id];
  return { publik: true, login: true, polos: true, judul: P.judul, kerangka: 'polos', render: function (ctx) {
    return Q('auth.config', {}).catch(function () { return {}; }).then(function (conf) {
      Tema.dariServer(conf.tampilan);
      var demo = DEMO, adaG = !!conf.googleClientId;
      var masukG = demo ? '<div class="pilih-peran' + (P.demo.length === 1 ? ' satu' : '') + '">' + P.demo
        .map(function (r) { return '<button data-aksi="demo" data-peran="' + r[0] + '"><b>' + r[1] + '</b><small>' + r[2] + '</small></button>'; }).join('') + '</div><p class="kecil redup" style="margin:-8px 0 0">Mode demo: klik untuk mencoba. Di server sungguhan, masuk dengan akun Google.</p>'
        : adaG ? '<div class="gis-wadah" data-gis><button class="btn-google" disabled>' + logoGoogle() + ' Memuat tombol Google…</button></div>'
          : '<div class="info oranye">' + ikon('triangle-alert') + '<span>' + (P.darurat ? 'Login Google belum diatur. Superadmin: buka <b>Akses darurat</b> di bawah, lalu isi Google Client ID di Pengaturan Sistem → Keamanan.' : 'Login Google belum diatur oleh Superadmin. Hubungi admin sekolah.') + '</span></div>';
      var darurat = P.darurat && !demo ? '<details' + (adaG ? '' : ' open') + '><summary class="redup kecil" style="cursor:pointer">Akses darurat Superadmin</summary><form class="tumpuk" style="margin-top:14px" data-form-darurat>' +
        '<div class="medan"><label class="lbl" for="du">Nama pengguna</label><input class="input" id="du" name="u" autocomplete="username" value="darurat"></div>' +
        '<div class="medan"><label class="lbl" for="dp">Kata sandi</label><input class="input" id="dp" name="p" type="password" autocomplete="current-password"></div>' +
        '<button class="btn utama blok">' + ikon('shield-check') + ' Masuk Darurat</button></form></details>' : '';
      ctx.el.innerHTML = '<div class="login portal-' + id + '">' + kiriLogin(conf, P.kaki) +
        '<section class="login-kanan"><div class="login-kartu"><div><span class="pil-portal">' + ikon(P.ikon) + ' ' + esc(P.pil) + '</span><h2>' + esc(P.judul) + '</h2><div class="emas"></div><p class="redup" style="margin:14px 0 0">' + esc(P.ket) + '</p></div>' + masukG +
        (id === 'wali' ? '<div class="info">' + ikon('message-square-text') + '<span>Orang tua? Buka tautan dari WhatsApp untuk melihat raport anak.</span></div>' : '') +
        '<div class="info merah" data-galat hidden>' + ikon('circle-alert') + '<span></span></div>' + darurat +
        '<a class="ganti-portal" href="#/masuk">' + ikon('arrow-left') + ' Pilih halaman masuk lain</a></div></section></div>';
      asetMasuk(conf, ctx);
      ctx.aksi({ demo: function (b) { masukDengan('auth.demo', { peran: b.getAttribute('data-peran'), portal: id }, b).catch(function () { }); } });
      ctx.el.addEventListener('submit', function (e) {
        var f = e.target.closest('[data-form-darurat]'); if (!f) return; e.preventDefault();
        masukDengan('auth.darurat', { username: f.u.value.trim(), password: f.p.value, portal: 'admin' }, f.querySelector('button')).catch(function () { f.p.value = ''; });
      });
      if (!demo && adaG) ctx.nanti(function () { pasangGIS(conf.googleClientId, ctx, id); });
    });
  } };
}
Router.daftar('wali', halamanMasuk('wali'));
Router.daftar('admin', halamanMasuk('admin'));
Router.daftar('masuk-ortu', halamanMasuk('ortu'));
Router.daftar('masuk', {
  publik: true, login: true, polos: true, judul: 'Masuk', kerangka: 'polos', render: function (ctx) {
    return Q('auth.config', {}).catch(function () { return {}; }).then(function (conf) {
      Tema.dariServer(conf.tampilan);
      var ubin = function (href, ik, judul, isi) { return '<a class="ubin-portal" href="' + href + '"><span class="ik">' + ikon(ik) + '</span><span><b>' + judul + '</b><small>' + isi + '</small></span>' + ikon('chevron-right', 'panah') + '</a>'; };
      ctx.el.innerHTML = '<div class="login">' + kiriLogin(conf, 'Portal Raport Bulanan') +
        '<section class="login-kanan"><div class="login-kartu"><div><h2>' + esc(Tema.teks('login.judul')) + '</h2><div class="emas"></div><p class="redup" style="margin:14px 0 0">' + esc(Tema.teks('login.sambut')) + '</p></div>' +
        (DEMO ? '<div class="tumpuk" style="gap:10px"><b>Akun demo — klik untuk langsung masuk</b><div class="pilih-peran">' +
          [['WK', 'wali', 'Wali Kelas', 'Rina Kartika · XII RPL'], ['SA', 'admin', 'Superadmin', 'Jhonatan Sitorus'], ['AD', 'admin', 'Admin', 'Rina Damayanti'], ['OT_TAUTAN', 'ortu', 'Orang Tua', 'Tautan WA · Andi Pratama'], ['WK_BARU', 'wali', 'Wali Kelas Baru', 'Dewi Anggraini · belum punya kelas, coba buat kelas sendiri', 'lebar']]
            .map(function (r) { return '<button type="button" data-aksi="demo" data-peran="' + r[0] + '" data-portal="' + r[1] + '"' + (r[4] ? ' class="' + r[4] + '"' : '') + '><b>' + r[2] + '</b><small>' + r[3] + '</small></button>'; }).join('') +
          '</div><p class="kecil redup" style="margin:0">Data contoh tersimpan di browser ini. Di server sungguhan, Wali Kelas dan Superadmin/Admin masuk lewat halaman masing-masing:</p></div>' : '') +
        '<div class="tumpuk">' + ubin('#/wali', 'graduation-cap', 'Wali Kelas', 'Input nilai, kehadiran, catatan, terbitkan & kirim raport kelas Anda') +
        ubin('#/admin', 'shield-check', 'Superadmin / Admin', 'Data siswa, kelas & mapel, akun, pengaturan sistem') + '</div>' +
        '<div class="info">' + ikon('message-square-text') + '<span>Orang tua? Buka tautan dari WhatsApp untuk melihat raport anak. Punya akun Google terdaftar? <a href="#/masuk-ortu">Masuk Orang Tua</a></span></div>' +
        '<div class="info merah" data-galat hidden>' + ikon('circle-alert') + '<span></span></div></div></section></div>';
      asetMasuk(conf, ctx);
      ctx.aksi({ demo: function (b) { masukDengan('auth.demo', { peran: b.getAttribute('data-peran'), portal: b.getAttribute('data-portal') }, b).catch(function () { }); } });
    });
  }
});
function pasangGIS(cid, ctx, portal) {
  var siap = window.google && google.accounts && google.accounts.id ? Promise.resolve() : muatSkrip('https://accounts.google.com/gsi/client');
  siap.then(function () {
    if (ctx.basi()) return;
    google.accounts.id.initialize({ client_id: cid, ux_mode: 'popup', auto_select: false, callback: function (r) { masukDengan('auth.google', { idToken: r.credential, portal: portal }).catch(function () { }); } });
    var w = $('[data-gis]'); if (!w) return; w.innerHTML = '';
    google.accounts.id.renderButton(w, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: Math.min(456, Math.max(240, w.clientWidth || 320)), locale: 'id', logo_alignment: 'center' });
  }).catch(function () { var g = $('[data-galat]'); if (g) { g.hidden = false; g.querySelector('span').textContent = 'Tombol Google tidak dapat dimuat. Periksa koneksi internet.'; } });
}

/* ============================================================ TAUTAN ORANG TUA (#/o/TOKEN) */
Router.daftar('o', {
  publik: true, polos: true, judul: 'Membuka raport', render: function (ctx) {
    var tok = ctx.arg[0] || '';
    ctx.el.innerHTML = '<div class="verif"><div class="kartu baris">' + ikon('loader-circle', 'putar') + ' Membuka raport anak Anda…</div></div>';
    Sesi.hapus();
    return T('auth.ortu', { token: tok }, { lengkap: true, sesudah: [['auth.boot', {}], ['ortu.data', {}]] }).then(function (res) {
      history.replaceState(null, '', '#/ortu'); selesaiMasuk(res);
    }, function (e) {
      ctx.el.innerHTML = '<div class="verif"><div class="status no">' + ikon('circle-alert', 'b') + '<div><b>Tautan tidak dapat dibuka</b><p style="margin:4px 0 0">' + esc(e.message) + '</p></div></div><a class="btn" href="#/masuk">Ke halaman masuk</a></div>';
    });
  }
});

/* ============================================================ VERIFIKASI PUBLIK (#/v/KODE) */
Router.daftar('v', {
  publik: true, polos: true, judul: 'Verifikasi Raport', render: function (ctx) {
    var kode = ctx.arg[0] || '';
    return Q('raport.verifikasi', { kode: kode }).then(function (v) {
      var st = v.valid ? '<div class="status ok">' + ikon('shield-check', 'b') + '<div><b style="font-size:20px">Raport asli & sah</b><p style="margin:4px 0 0">Data cocok dengan tanda tangan digital sekolah.</p></div></div>'
        : '<div class="status ' + (v.revisi ? 'revisi' : 'no') + '">' + ikon(v.revisi ? 'triangle-alert' : 'circle-x', 'b') + '<div><b style="font-size:20px">' + (v.revisi ? 'Sedang direvisi' : 'Tidak dapat diverifikasi') + '</b><p style="margin:4px 0 0">' + esc(v.pesan) + '</p></div></div>';
      ctx.el.innerHTML = '<div class="verif"><div class="baris"><span class="lencana" style="background:var(--navy)">' + Shell.lambang() + '</span><div><b>Verifikasi Keaslian Raport</b><br><small class="redup">' + esc(v.sekolah || 'BT Monthly Report') + '</small></div></div>' + st +
        (v.valid ? '<div class="kartu"><div class="lap-detail"><span>Nama</span><span>:</span><b>' + esc(v.nama) + '</b><span>NIS</span><span>:</span><span>' + esc(v.nis) + '</span><span>Kelas</span><span>:</span><span>' + esc(v.kelas) + '</span><span>Periode</span><span>:</span><span>' + esc(v.periode) + '</span><span>Terbit</span><span>:</span><span>' + esc(v.terbit) + '</span></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mata Pelajaran</th><th class="num">Nilai</th><th class="tengah">Predikat</th></tr></thead><tbody>' + v.mapel.map(function (m) { return '<tr><td>' + esc(m.nama) + '</td><td class="num">' + fmtR(m.nilai) + '</td><td class="tengah">' + esc(m.predikat) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          '<div class="rata-kotak">Rata-rata : ' + fmt1(v.rata) + ' · ' + esc(v.kategori) + '</div><div class="kecil redup">Kehadiran ' + v.absen.hadir + '% · Sakit ' + v.absen.s + ', Izin ' + v.absen.i + ', Alpa ' + v.absen.a + (v.hash ? ' · Sidik PDF ' + esc(v.hash) + '…' : '') + '</div></div>' : '') +
        '<p class="kecil redup" style="text-align:center">Kode: <code>' + esc(kode) + '</code></p></div>';
    });
  }
});

/* ============================================================ DASHBOARD */
/* Peringkat: medali untuk 3 besar, angka biasa sisanya, "–" bila nilai belum lengkap. */
function chipPeringkat(p) { return !p ? '<span class="redup">–</span>' : '<span class="pk-chip' + (p <= 3 ? ' pk' + p : '') + '">' + p + '</span>'; }
function kartuPeringkat(d) {
  var bisa = Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA';
  var top = d.rows.filter(function (r) { return r.peringkat; }).sort(function (a, b) { return a.peringkat - b.peringkat || String(a.nama).localeCompare(b.nama); }).slice(0, 5);
  var dari = top.length ? top[0].dariPeringkat : 0;
  return '<div class="kartu kartu-pk"><div class="kartu-h"><span class="ik-kotak emas">' + ikon('trophy') + '</span><div><h3>Peringkat Kelas</h3><p>' + (dari ? '5 besar dari ' + dari + ' siswa bernilai lengkap' : labelBulan(d.bulan)) + '</p></div>' +
    (bisa ? '<div class="aksi"><button class="btn kecil" data-aksi="leger">' + ikon('sheet', 'k') + ' Cetak Leger</button></div>' : '') + '</div>' +
    (top.length ? '<ol class="pk-daftar">' + top.map(function (r) { return '<li><button data-aksi="pilihPk" data-s="' + esc(r.id) + '">' + chipPeringkat(r.peringkat) + '<span class="nm">' + esc(r.nama) + '</span><b>' + fmt1(r.rata) + '</b></button></li>'; }).join('') + '</ol>'
      : '<p class="redup" style="margin:0">Peringkat muncul setelah nilai semua mapel seorang siswa lengkap.</p>') +
    (d.peringkatOrtu === false ? '<p class="kecil redup" style="margin:10px 0 0">' + ikon('eye-off', 'k') + ' Tidak ditampilkan ke orang tua (Pengaturan Sistem → Identitas Sekolah).</p>' : '') + '</div>';
}
function panelLaporan(d, r) {
  if (!r) return '<div class="kartu kosong"><p>Belum ada siswa.</p></div>';
  var f = Cetak.format(d.format), kel = f.kelompok || {}, jml = 0, ada = 0, no = 0, kini = '';
  var baris = d.mapel.map(function (m) {
    var v = r.nilai[m.id], k = m.kelompok === 'Umum' ? 'Umum' : 'Kejuruan', kepala = '';
    if (k !== kini) { kini = k; no = 0; kepala = '<tr class="kel-baris"><td colspan="3">' + esc(kel[k] || k) + '</td></tr>'; }
    no++; if (v !== undefined && v !== null && v !== '') { jml += +v; ada++; }
    return kepala + '<tr><td>' + no + '</td><td title="' + esc(m.lengkap) + '">' + esc(m.lengkap) + '</td><td class="num" style="' + (v !== undefined && v < m.kkm ? 'color:var(--merah);font-weight:700' : '') + '">' + (v === undefined ? '<span class="redup">–</span>' : fmtR(v)) + '</td></tr>';
  }).join('');
  return '<div class="kartu-h"><span class="ik-kotak">' + ikon('file-text') + '</span><h2 style="text-transform:uppercase;font-size:20px;line-height:1.3">' + esc(f.judul || 'Laporan Hasil Belajar Siswa') + '</h2></div>' +
    '<div class="lap-detail"><span>Nama</span><span>:</span><b style="font-weight:500">' + esc(r.nama) + '</b><span>Kelas</span><span>:</span><span>' + esc(d.kelas.nama) + '</span><span>Periode</span><span>:</span><span>' + labelBulan(d.bulan) + ' · Smt ' + esc(d.semester || semesterDari(d.bulan)) + '</span></div>' +
    '<div class="tbl-wrap lap-mapel"><table class="tbl"><thead><tr><th style="width:44px">No</th><th>Mata Pelajaran</th><th class="num">Angka</th></tr></thead><tbody>' + baris +
    '<tr class="total-baris"><td colspan="2">' + esc(f.labelTotal || 'Total Nilai') + '</td><td class="num">' + (ada ? fmtR(Math.round(jml * 10) / 10) : '–') + '</td></tr></tbody></table></div>' +
    '<div class="rata-kotak">' + esc(f.labelRata || 'Rata-rata') + ' : ' + fmt1(r.rata) + (r.lhbs ? ' · ' + esc(f.labelLhbs || 'LHBS') + ' ' + esc(r.lhbs) : '') + '<small class="pk-sub">' + esc(f.labelRanking || 'Ranking') + ' ' + (r.peringkat ? r.peringkat + ' dari ' + r.dariPeringkat : '– dari ' + d.rows.length) + ' siswa</small></div>' +
    '<button class="btn utama blok besar" data-aksi="cetak">' + ikon('printer') + ' Cetak Raport (2 Lembar)</button>' +
    '<div class="baris" style="justify-content:center;margin-top:10px">' + ((Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA') ? '<a class="btn teks kecil" href="#/catatan">' + ikon('clipboard-pen-line', 'k') + ' Isi lembar 2</a>' : '') + (r.terbit ? '<button class="btn teks kecil" data-aksi="unduh">' + ikon('file-down', 'k') + ' Unduh PDF</button>' : '') + '</div>';
}
/* Ringkasan bulan ini di dashboard: satu kartu "langkah berikutnya" (warna tema sekolah) + dua angka pendukung. */
function ringkasanBulan(d, kosong, bisaInput) {
  var jml = d.stat.jumlah, ok = d.stat.terisi, belum = d.stat.belum, pct = jml ? Math.round(ok / jml * 100) : 0, terbit = terkunci(d), kls = esc(d.kelas.nama);
  var gi = d.grafik.map(function (g) { return g.bulan; }).indexOf(d.bulan), lalu = null;
  for (var i = gi - 1; i >= 0; i--) if (d.grafik[i].nilai !== null && d.grafik[i].nilai !== undefined) { lalu = d.grafik[i]; break; }
  var adaRata = !kosong && d.stat.rata !== null && d.stat.rata !== undefined && d.stat.rata !== '';
  var beda = adaRata && lalu ? Math.round((d.stat.rata - lalu.nilai) * 10) / 10 : null;
  var tren = !adaRata ? '<span class="rk-tren datar">Belum ada nilai</span>'
    : beda === null ? '<span class="rk-tren datar">Bulan pertama tahun ajaran</span>'
    : beda > 0 ? '<span class="rk-tren naik">' + ikon('trending-up', 'k') + ' Naik ' + fmtR(beda) + ' dari ' + namaBulan(lalu.bulan) + '</span>'
    : beda < 0 ? '<span class="rk-tren turun">' + ikon('trending-down', 'k') + ' Turun ' + fmtR(-beda) + ' dari ' + namaBulan(lalu.bulan) + '</span>'
    : '<span class="rk-tren datar">' + ikon('minus', 'k') + ' Sama dengan ' + namaBulan(lalu.bulan) + '</span>';
  var a;
  if (terbit) a = { ik: 'lock', lbl: 'Sudah terbit', judul: 'Raport ' + labelBulan(d.bulan) + ' sudah terbit', ket: 'Terkunci' + (d.status.waktu ? ' sejak ' + esc(d.status.waktu) : '') + '. Langkah berikutnya: kirim tautan raport ke orang tua.',
    tombol: '<a class="btn rk-utama" href="#/wa">' + ikon('send') + ' Kirim WhatsApp</a>' };
  else if (kosong) a = { ik: 'file-pen-line', lbl: 'Mulai bulan ini', judul: 'Belum ada nilai untuk ' + labelBulan(d.bulan), ket: bisaInput ? 'Mulai dari input nilai. Semua isian tersimpan otomatis.' : 'Menunggu wali kelas mengisi nilai kelas ' + kls + '.',
    tombol: bisaInput ? '<a class="btn rk-utama" href="#/input">' + ikon('file-pen-line') + ' Mulai input nilai</a>' : '' };
  else if (belum) a = { ik: 'clock', lbl: 'Perlu dilengkapi', judul: belum + ' siswa belum lengkap nilainya', ket: 'Lengkapi dulu agar raport kelas ' + kls + ' siap diterbitkan.',
    tombol: (bisaInput ? '<a class="btn rk-utama" href="#/input">' + ikon('file-pen-line') + ' Isi nilai</a>' : '') + '<button class="btn rk-hantu" data-aksi="lihatBelum">' + ikon('users-round') + ' Lihat siswanya</button>' };
  else a = { ik: 'circle-check', lbl: 'Siap diterbitkan', judul: 'Semua nilai sudah lengkap', ket: 'Periksa pratinjau raport, lalu terbitkan dari menu Raport Bulanan.',
    tombol: '<a class="btn rk-utama" href="#/raport">' + ikon('clipboard-list') + ' Buka Raport Bulanan</a>' + (bisaInput ? '<a class="btn rk-hantu" href="#/catatan">' + ikon('file-text') + ' Isi lembar 2</a>' : '') };
  var status = 'Kelas ' + kls + ' · ' + (terbit ? jml + ' siswa · <b>sudah terbit</b>' : kosong ? jml + ' siswa · belum ada nilai'
    : '<b>' + ok + ' dari ' + jml + '</b> siswa lengkap' + (belum ? ' · ' + belum + ' belum diisi' : ' · siap diterbitkan'));
  var html = '<div class="rk-wadah"><div class="rk-grid">' +
    '<div class="rk sorot"><div><span class="rk-lbl">' + ikon(a.ik, 'k') + ' ' + a.lbl + '</span><h2>' + esc(a.judul) + '</h2><p>' + a.ket + '</p></div>' + (a.tombol ? '<div class="rk-aksi">' + a.tombol + '</div>' : '') + '</div>' +
    '<div class="rk"><span class="rk-lbl">Nilai lengkap</span><b>' + ok + '<small>/' + jml + '</small></b><span class="rk-bar" role="img" aria-label="' + pct + ' persen siswa lengkap"><i style="width:' + pct + '%"></i></span><span class="rk-ket">' + pct + '% siswa</span></div>' +
    '<div class="rk"><span class="rk-lbl">Rata-rata kelas</span><b>' + (adaRata ? fmtR(d.stat.rata) : '–') + '</b>' + tren + '</div></div></div>';
  return { status: status, html: html };
}
Router.daftar('dashboard', {
  judul: 'Dashboard', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    return ambilKelas().then(function (d) {
      if (ctx.basi()) return;
      var st = hst('dashboard', { sel: null }), me = Sesi.me;
      var sel = d.rows.filter(function (r) { return r.id === st.sel; })[0] || d.rows[0];
      var kosong = !d.rows.some(function (r) { return r.terisi; });
      var bisaInput = me.peran === 'WK' || me.peran === 'SA';
      var ringkas = ringkasanBulan(d, kosong, bisaInput);
      var tabel = kosong ? '<div class="kosong"><div class="gbr">' + ikon('clipboard-list', 'b') + '</div><h3>Belum ada nilai untuk ' + labelBulan(d.bulan) + '</h3><p>Mulai input nilai perkembangan siswa kelas ' + esc(d.kelas.nama) + ' untuk bulan ini.</p>' + (bisaInput ? '<a class="btn biru" href="#/input">' + ikon('file-pen-line') + ' Mulai Input Nilai</a>' : '') + '</div>'
        : Tabel(ctx, { id: 'siswa', baris: d.rows, kartu: true, eksporLuar: true, klik: function (r) { st.sel = r.id; ctx.el.querySelector('[data-laporan]').innerHTML = panelLaporan(d, r); $$('[data-tabel="tb-siswa"] tr', ctx.el).forEach(function (tr) { tr.classList.toggle('pilih', tr.getAttribute('data-i') === String(d.rows.indexOf(r))); }); if (innerWidth < 1280) ctx.el.querySelector('[data-laporan]').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
          pilih: function (r) { return sel && r.id === sel.id; }, satuan: 'siswa', placeholder: 'Cari nama atau NIS…',
          cari: function (r) { return r.nama + ' ' + r.nis; },
          filter: [{ k: 'st', label: 'Semua Status', opsi: [['Terisi', 'Terisi'], ['Belum', 'Belum']], fn: function (r, v) { return v === 'Terisi' ? r.lengkap : !r.lengkap; } }],
          kolom: [
            { k: 'no', label: 'No', kc: 'k-sembunyi', urut: false, render: function (r, i) { return i + 1; } },
            { k: 'nama', label: 'Nama Siswa', kc: 'k-judul' },
            { k: 'nis', label: 'NIS', lbl: 'NIS' },
            { k: 'rata', label: 'Rata-rata', cls: 'num', lbl: 'Rata-rata', render: function (r) { return fmt1(r.rata); } },
            { k: 'peringkat', label: 'Peringkat', cls: 'num', lbl: 'Peringkat', nilai: function (r) { return r.peringkat || 1e4; }, render: function (r) { return chipPeringkat(r.peringkat); } },
            { k: 'hadir', label: 'Kehadiran', cls: 'num', lbl: 'Kehadiran', render: function (r) { return r.hadir === null ? '-' : r.hadir + '%'; } },
            { k: 'lengkap', label: 'Status', kc: 'k-kanan', nilai: function (r) { return r.lengkap ? 1 : 0; }, render: function (r) { return r.lengkap ? '<span class="pil hijau">' + ikon('circle-check') + ' Terisi</span>' : '<span class="pil oranye">Belum</span>'; } }
          ],
          ekspor: { nama: 'Daftar_Siswa_' + d.kelas.nama.replace(/\s+/g, '_') + '_' + d.bulan, judul: 'Daftar Siswa ' + d.kelas.nama + ' — ' + labelBulan(d.bulan),
            kolom: [{ label: 'No', nilai: function (r, i) { return i + 1; } }, { label: 'Nama Siswa', nilai: function (r) { return r.nama; } }, { label: 'NIS', nilai: function (r) { return r.nis; } },
              { label: 'Rata-rata', nilai: function (r) { return r.rata; } }, { label: 'Peringkat', nilai: function (r) { return r.peringkat || ''; } }, { label: 'Kehadiran (%)', nilai: function (r) { return r.hadir; } }, { label: 'Status', nilai: function (r) { return r.lengkap ? 'Terisi' : 'Belum'; } }] } });
      var semua = d.semuaKelas ? '<div class="kartu"><div class="kartu-h"><span class="ik-kotak ungu">' + ikon('layers') + '</span><div><h3>Progres Semua Kelas</h3><p>' + labelBulan(d.bulan) + '</p></div></div><div class="kelas-list">' +
        d.semuaKelas.map(function (k) { var p = k.jumlah ? Math.round(k.terisi / k.jumlah * 100) : 0; return '<button class="kelas-baris' + (k.id === S.kelas ? ' aktif' : '') + '" data-aksi="pilihKelas" data-k="' + esc(k.id) + '"><span><b>' + esc(k.nama) + '</b> <small class="redup">' + esc(k.wali || 'tanpa wali') + '</small></span><span>' + (k.status === 'Terbit' ? '<span class="pil navy">' + ikon('lock') + ' Terbit</span>' : '<span class="kecil tebal">' + k.terisi + '/' + k.jumlah + '</span>') + '</span><span class="bar"><i class="' + (p === 100 ? '' : p >= 50 ? 'kuning' : 'merah') + '" style="width:' + p + '%"></i></span></button>'; }).join('') + '</div></div>' : '';
      ctx.el.innerHTML = '<div class="dua-kolom"><div class="tumpuk r">' +
        '<div class="kepala sapa" style="margin:0"><div><p class="sapa-kecil">' + esc(Tema.teks('sambutDashboard')) + ', ' + esc(me.nama || me.peranLabel) + '</p><h1 class="garis">Raport ' + labelBulan(d.bulan) + '</h1><p>' + ringkas.status + '</p></div><div class="aksi">' + badgeKelas() + '</div></div>' +
        ringkas.html +
        '<div class="kartu"><div class="kartu-h"><span class="ik-kotak">' + ikon('trending-up') + '</span><div><h2>Perkembangan Akademik Kelas</h2><p>Rata-rata nilai bulanan kelas ' + esc(d.kelas.nama) + '</p></div></div>' +
        (d.grafik.some(function (g) { return g.nilai !== null; }) ? grafikGaris(d.grafik.map(function (g) { return { label: namaBulan(g.bulan), nilai: g.nilai }; }), { id: 'dash' }) : '<div class="kosong" style="padding:24px"><p>Grafik tampil setelah ada nilai.</p></div>') + '</div>' +
        '<div class="kartu" data-daftar><div class="kartu-h"><span style="color:var(--biru)">' + ikon('users-round', 'b') + '</span><h2>Daftar Siswa – ' + esc(d.kelas.nama) + '</h2>' + pilStatus(d) + (kosong ? '' : '<div class="aksi">' + tombolEkspor('siswa') + '</div>') + '</div>' + tabel + '</div></div>' +
        '<div class="tumpuk r"><div class="kartu" data-laporan>' + panelLaporan(d, sel) + '</div>' + kartuPeringkat(d) +
        '<div class="panel-wa"><span class="ik">' + ikon('message-square-text', 'b') + '</span><div><h3>Notifikasi Orang Tua</h3><p>Kirim pemberitahuan raport bulanan ke orang tua/wali siswa melalui WhatsApp.</p><div class="baris" style="justify-content:flex-end"><a class="btn wa btn-hp-blok" href="#/wa">' + ikon('send') + ' Kirim Notifikasi</a></div></div></div>' + semua + '</div></div>';
      aksiDasar(ctx, d, {
        ke: function (b) { location.hash = '#/' + b.getAttribute('data-ke'); },
        lihatBelum: function () {
          var k = ctx.el.querySelector('[data-daftar]'), s = k && k.querySelector('select[data-k="st"]');
          if (s && s.value !== 'Belum') { s.value = 'Belum'; s.dispatchEvent(new Event('change', { bubbles: true })); }
          if (k) k.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        },
        leger: function () { Leger.buka(d); },
        pilihPk: function (b) { var r = d.rows.filter(function (x) { return x.id === b.getAttribute('data-s'); })[0]; if (!r) return; st.sel = r.id; ctx.el.querySelector('[data-laporan]').innerHTML = panelLaporan(d, r); },
        pilihKelas: function (b) { S.set('kelas', b.getAttribute('data-k')); },
        cetak: function () { var r = d.rows.filter(function (x) { return x.id === (st.sel || (sel && sel.id)); })[0] || sel; Cetak.raport([Cetak.model(d, r)]); },
        unduh: function (b) { var r = d.rows.filter(function (x) { return x.id === (st.sel || (sel && sel.id)); })[0] || sel; b.classList.add('memuat'); Cetak.unduhRaport(r.id, d.bulan, function () { return Cetak.model(d, r); }).catch(tampilGalat).then(function () { b.classList.remove('memuat'); }); }
      });
    });
  }
});

/* ============================================================ INPUT NILAI */
function baruRata(nilai, mapel) { var s = 0, b = 0; mapel.forEach(function (m) { var v = nilai[m.id]; if (v !== undefined && v !== null && v !== '') { s += +v * m.bobot; b += m.bobot; } }); return b ? Math.round(s / b * 10) / 10 : null; }
function bacaNilai(teks) {
  var t = String(teks).trim().replace(',', '.');
  if (t === '') return { kosong: true };
  if (!/^\d{1,3}(\.\d)?$/.test(t)) return { salah: 'Angka 0–100, maks. 1 desimal' };
  var v = +t; if (v > 100) return { salah: 'Nilai harus 0–100' };
  return { v: v };
}
Router.daftar('input', {
  judul: 'Input Perkembangan', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    return ambilKelas().then(function (d) {
      if (ctx.basi()) return;
      var hp = matchMedia('(max-width: 767px)').matches, kunci = terkunci(d), st = hst('input', { q: '' });
      var bisa = !kunci && (Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA'), kerja = {}, kkm = d.mapel.length ? d.mapel[0].kkm : Sesi.boot.nilai.kkm, alasan = '';
      d.rows.forEach(function (r) { kerja[r.id] = Object.assign({}, r.nilai); });
      var lengkapN = function () { return d.rows.filter(function (r) { return d.mapel.length && d.mapel.every(function (m) { var v = kerja[r.id][m.id]; return v !== undefined && v !== ''; }); }).length; };
      var progres = function () {
        var n = lengkapN(), p = d.rows.length ? Math.round(n / d.rows.length * 1000) / 10 : 0;
        return '<div class="baris antara wrap"><span class="baris" style="font-size:16px">' + ikon('circle-check', '" style="color:var(--t-hijau)') + ' <b>' + n + ' dari ' + d.rows.length + ' siswa lengkap</b></span><span class="pil hijau">' + fmtR(p) + '% Selesai</span></div><div class="bar tebal" style="margin-top:12px"><i style="width:' + p + '%"></i></div>';
      };
      var sel = function (r, m) { var v = kerja[r.id][m.id], ada = v !== undefined && v !== ''; return '<td class="sel' + (ada && +v < m.kkm ? ' bawah' : '') + '" data-sel="' + r.id + '|' + m.id + '"><input inputmode="decimal" autocomplete="off" maxlength="5" data-s="' + r.id + '" data-m="' + m.id + '" value="' + (ada ? fmtR(v) : '') + '" aria-label="' + esc(m.lengkap + ' ' + r.nama) + '"' + (bisa ? '' : ' disabled') + '></td>'; };
      var cocok = function (r) { return !st.q || (r.nama + ' ' + r.nis).toLowerCase().indexOf(st.q.toLowerCase()) >= 0; };
      var grid = hp ? d.rows.map(function (r, i) {
        var rt = baruRata(kerja[r.id], d.mapel), bawah = d.mapel.filter(function (m) { var v = kerja[r.id][m.id]; return v !== undefined && v !== '' && +v < m.kkm; });
        return '<div class="kartu-siswa" data-kartu="' + r.id + '"' + (cocok(r) ? '' : ' hidden') + '><div class="baris">' + avatarHTML(r.nama) + '<div style="flex:1;min-width:0"><b style="font-size:17px">' + esc(r.nama) + '</b><br><small class="redup">NIS: ' + esc(r.nis) + ' · ' + esc(d.kelas.nama) + '</small></div><div style="text-align:right"><small class="redup">Rata-rata</small><br><span class="pil ' + (rt !== null && rt < kkm ? 'oranye' : 'biru') + ' besar" data-rata="' + r.id + '">' + fmt1(rt) + '</span></div></div>' +
          '<div class="grid2">' + d.mapel.map(function (m) { var v = kerja[r.id][m.id], ada = v !== undefined && v !== '', b = ada && +v < m.kkm; return '<div class="' + (b ? 'bawah' : '') + '" data-sel="' + r.id + '|' + m.id + '"><label for="n-' + r.id + m.id + '"><span>' + esc(m.nama) + '</span>' + (b ? '<span>&lt; KKM</span>' : '') + '</label><input id="n-' + r.id + m.id + '" inputmode="decimal" autocomplete="off" maxlength="5" data-s="' + r.id + '" data-m="' + m.id + '" value="' + (ada ? fmtR(v) : '') + '"' + (bisa ? '' : ' disabled') + '></div>'; }).join('') + '</div>' +
          '<div data-peringatan="' + r.id + '">' + (bawah.length ? '<div class="peringatan">' + ikon('triangle-alert') + '<span>Nilai ' + bawah.map(function (m) { return esc(m.nama); }).join(', ') + ' di bawah KKM (' + kkm + '). Disarankan remedial.</span></div>' : '') + '</div></div>';
      }).join('') : '<div class="kartu rapat"><div class="tbl-wrap" style="border:0;border-radius:0"><table class="tbl grid-nilai"><thead><tr><th style="min-width:220px">Nama Siswa</th>' + d.mapel.map(function (m) { return '<th class="sel-h" title="' + esc(m.lengkap) + ' · KKM ' + m.kkm + '">' + esc(m.nama) + '</th>'; }).join('') + '<th class="rata">Rata-rata</th></tr></thead><tbody>' +
        d.rows.map(function (r, i) { return '<tr data-baris="' + r.id + '"' + (cocok(r) ? '' : ' hidden') + '><td><b style="font-weight:600">' + (i + 1) + '. ' + esc(r.nama) + '</b></td>' + d.mapel.map(function (m) { return sel(r, m); }).join('') + '<td class="rata" data-rata="' + r.id + '">' + fmt1(baruRata(kerja[r.id], d.mapel)) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="legenda"><span><i class="kotak"></i>Nilai di bawah KKM (&lt;' + kkm + ')</span><span>' + (bisa ? 'Klik sel mana saja untuk mengedit nilai secara langsung. Enter/↓ pindah ke baris berikutnya.' : 'Tampilan baca saja.') + '</span><span class="kanan" data-jumlah>Menampilkan ' + d.rows.filter(cocok).length + ' dari ' + d.rows.length + ' siswa</span></div></div>';
      ctx.el.innerHTML = (hp ? '<div class="kepala"><div><h1 style="font-size:24px">Input Nilai · ' + esc(d.kelas.nama) + '</h1><div data-status class="status-simpan"></div></div><div class="aksi" style="width:auto;margin-left:auto">' + badgeKelas() + '</div></div>'
        : '<div class="kartu" style="margin-bottom:22px"><div class="baris wrap" style="gap:14px 22px"><div><h1 style="font-size:25px">Input Perkembangan Nilai</h1><div class="redup">Kelas ' + esc(d.kelas.nama) + ' · KKM: ' + kkm + '</div></div><span style="width:1px;height:44px;background:var(--garis)"></span>' +
          '<span class="pil biru-t besar">' + ikon('calendar-days') + ' ' + labelBulan(d.bulan) + '</span>' + pilStatus(d) + '<span data-status class="status-simpan"></span><span class="kanan">' + (Sesi.boot.kelas.length > 1 ? badgeKelas() : '') + '</span></div>' +
          (bisa ? '<div class="baris wrap" style="margin-top:18px"><button class="btn" data-aksi="impor">' + ikon('file-up') + ' Import Excel</button><button class="btn biru" data-aksi="selesai">' + ikon('save') + ' Simpan &amp; Tandai Selesai</button>' + '</div>' : '') + '</div>') +
        bannerKunci(d) +
        (!d.mapel.length ? '<div class="kartu kosong"><div class="gbr">' + ikon('book-open', 'b') + '</div><h3>Kelas ini belum memiliki mata pelajaran</h3><p>Admin perlu menambahkan mapel di Data Siswa → Kelas & Mapel.</p></div>'
          : '<div class="kartu" style="margin-bottom:18px;padding:20px 24px" data-progres>' + progres() + '</div>' +
          '<div class="tbl-alat"><label class="cari">' + ikon('search') + '<span class="sr">Cari siswa</span><input class="input" data-cari-input placeholder="Cari nama siswa atau NIS…" value="' + esc(st.q) + '"></label>' + (hp && bisa ? '<button class="btn" data-aksi="impor">' + ikon('file-up') + ' Import</button>' : '') + '</div>' +
          '<div class="' + (hp ? 'tumpuk' : '') + '">' + grid + '</div>' + (hp && bisa ? '<div style="height:16px"></div><button class="btn utama blok besar" data-aksi="selesai">' + ikon('circle-check') + ' Simpan &amp; Tandai Selesai</button>' : ''));
      var elSt = function () { return ctx.el.querySelector('[data-status]'); };
      var penyimpan = PenyimpanOtomatis({
        jeda: 1100, status: function (s, x) { statusSimpan(elSt(), s, x, x && x.jam); },
        kirim: function (paket) {
          var ubah = Object.keys(paket).map(function (k) { var p = k.split('|'); return { s: p[0], m: p[1], v: paket[k] }; });
          return T('nilai.simpan', { kelas: d.kelas.id, bulan: d.bulan, ubah: ubah, alasan: alasan }, { diam: true, sesudah: [['kelas.data', { kelas: d.kelas.id, bulan: d.bulan }]] }).then(function (r) {
            (r.salah || []).forEach(function (x) { var c = ctx.el.querySelector('[data-sel="' + x.s + '|' + x.m + '"]'); if (c) c.classList.add('galat'); });
            return r;
          });
        }
      });
      statusSimpan(elSt(), 'ok', null, d.rows.length ? '' : '');
      if (kunci) elSt().innerHTML = ikon('lock', 'k') + ' Terkunci';
      ctx.pergi(function () { if (penyimpan.ada()) penyimpan.kirim().catch(function () { }); });
      var segarBaris = function (id) {
        var rt = baruRata(kerja[id], d.mapel), el = ctx.el.querySelector('[data-rata="' + id + '"]');
        if (el) { el.textContent = fmt1(rt); if (hp) el.className = 'pil besar ' + (rt !== null && rt < kkm ? 'oranye' : 'biru'); }
        var pr = ctx.el.querySelector('[data-progres]'); if (pr) pr.innerHTML = progres();
        if (hp) { var pw = ctx.el.querySelector('[data-peringatan="' + id + '"]'), bawah = d.mapel.filter(function (m) { var v = kerja[id][m.id]; return v !== undefined && v !== '' && +v < m.kkm; }); if (pw) pw.innerHTML = bawah.length ? '<div class="peringatan">' + ikon('triangle-alert') + '<span>Nilai ' + bawah.map(function (m) { return esc(m.nama); }).join(', ') + ' di bawah KKM (' + kkm + '). Disarankan remedial.</span></div>' : ''; }
      };
      ctx.on('input', 'input[data-s]', function (inp) {
        var s = inp.getAttribute('data-s'), m = inp.getAttribute('data-m'), h = bacaNilai(inp.value), c = inp.closest('[data-sel]'), mp = d.mapel.filter(function (x) { return x.id === m; })[0];
        c.classList.remove('galat');
        if (h.salah) { c.classList.add('galat'); inp.title = h.salah; return; }
        inp.title = '';
        kerja[s][m] = h.kosong ? '' : h.v;
        c.classList.toggle('bawah', !h.kosong && h.v < mp.kkm);
        if (hp) { var lb = c.querySelector('label'); if (lb) lb.innerHTML = '<span>' + esc(mp.nama) + '</span>' + (!h.kosong && h.v < mp.kkm ? '<span>&lt; KKM</span>' : ''); }
        segarBaris(s);
        penyimpan.tandai(s + '|' + m, h.kosong ? '' : h.v);
      });
      ctx.on('keydown', 'input[data-s]', function (inp, e) {
        if (['Enter', 'ArrowDown', 'ArrowUp'].indexOf(e.key) < 0) return;
        e.preventDefault();
        var semua = $$('input[data-m="' + inp.getAttribute('data-m') + '"]', ctx.el).filter(function (x) { return !x.closest('[hidden]'); }), i = semua.indexOf(inp);
        var ke = semua[i + (e.key === 'ArrowUp' ? -1 : 1)]; if (ke) { ke.focus(); ke.select(); }
      });
      ctx.on('input', '[data-cari-input]', debounce(function (inp) {
        st.q = inp.value; var n = 0;
        d.rows.forEach(function (r) { var ok = cocok(r); if (ok) n++; var x = ctx.el.querySelector(hp ? '[data-kartu="' + r.id + '"]' : '[data-baris="' + r.id + '"]'); if (x) x.hidden = !ok; });
        var j = ctx.el.querySelector('[data-jumlah]'); if (j) j.textContent = 'Menampilkan ' + n + ' dari ' + d.rows.length + ' siswa';
      }, 100));
      aksiDasar(ctx, d, {
        selesai: function (b) {
          b.classList.add('memuat');
          penyimpan.kirim().then(function () {
            return T('nilai.simpan', { kelas: d.kelas.id, bulan: d.bulan, ubah: [], selesai: true, alasan: alasan }, { sesudah: [['kelas.data', { kelas: d.kelas.id, bulan: d.bulan }]] });
          }).then(function () {
            var n = lengkapN();
            toast('Nilai tersimpan', n === d.rows.length ? 'Semua siswa lengkap. Lanjutkan ke Raport Bulanan untuk menerbitkan.' : (d.rows.length - n) + ' siswa belum lengkap.', n === d.rows.length ? 'ok' : 'awas');
            Router.muatUlang();
          }, tampilGalat).then(function () { b.classList.remove('memuat'); });
        },
        impor: function () { modalImporNilai(d); }
      });
    });
  }
});

function modalImporNilai(d) {
  var hasil = [], m = Modal.buka({ kelas: 'lebar', html: '<div class="modal-h"><span class="ik-kotak">' + ikon('file-spreadsheet') + '</span><div><h3>Import Nilai dari Excel</h3><p>Unggah file .xlsx atau .csv untuk kelas ' + esc(d.kelas.nama) + ' (' + labelBulan(d.bulan) + ')</p></div><button class="tutup" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
    '<div class="modal-b"><label class="unggah" data-drop><input type="file" accept=".xlsx,.csv,text/csv" hidden><span class="ik-bulat">' + ikon('cloud-upload', 'b') + '</span><span>Seret &amp; lepas file Excel di sini, atau <b style="color:var(--biru)">pilih file</b></span></label>' +
    '<div class="baris antara wrap" style="margin-top:12px"><span data-berkas></span><button class="btn teks kecil" data-template>' + ikon('download', 'k') + ' Unduh Template Excel (.xlsx)</button></div><div data-hasil style="margin-top:16px"></div></div>' +
    '<div class="modal-f"><button class="btn" data-tutup>Batal</button><button class="btn biru" data-impor disabled>Impor</button></div>' });
  var inp = m.el.querySelector('input[type=file]'), drop = m.el.querySelector('[data-drop]');
  m.el.querySelector('[data-template]').onclick = function () {
    Xlsx.unduh('template_nilai_' + d.kelas.nama.replace(/\s+/g, '_') + '_' + d.bulan + '.xlsx', [{ nama: 'Nilai ' + d.kelas.nama, kolom: ['NIS', 'Nama Siswa'].concat(d.mapel.map(function (x) { return x.nama; })),
      baris: d.rows.map(function (r) { return [r.nis, r.nama].concat(d.mapel.map(function (x) { return r.nilai[x.id] === undefined ? '' : r.nilai[x.id]; })); }) }]);
  };
  ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('seret'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('seret'); }); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) proses(e.dataTransfer.files[0]); });
  inp.onchange = function () { if (inp.files[0]) proses(inp.files[0]); };
  function proses(f) {
    m.el.querySelector('[data-berkas]').innerHTML = '<span class="pil hijau">' + ikon('circle-check') + ' ' + esc(f.name) + ' (' + Math.max(1, Math.round(f.size / 1024)) + ' KB)</span>';
    Xlsx.baca(f).then(function (rows) {
      if (rows.length < 2) throw new Error('File kosong atau tanpa baris data.');
      var h = rows[0].map(function (x) { return String(x || '').trim().toLowerCase(); });
      var iNis = h.findIndex(function (x) { return /^nis\b|^nis$/.test(x); }), iNama = h.findIndex(function (x) { return /nama/.test(x); });
      var kolM = d.mapel.map(function (mp) { return h.findIndex(function (x) { return x === mp.id.toLowerCase() || x === String(mp.nama).toLowerCase() || x === String(mp.lengkap).toLowerCase(); }); });
      var byNis = {}, byNama = {}; d.rows.forEach(function (r) { byNis[String(r.nis)] = r; byNama[r.nama.toLowerCase()] = r; });
      hasil = rows.slice(1).map(function (r, i) {
        var s = (iNis >= 0 && byNis[String(r[iNis]).trim()]) || (iNama >= 0 && byNama[String(r[iNama] || '').trim().toLowerCase()]), nilai = {}, salah = '';
        if (!s) salah = 'Siswa tidak ditemukan di kelas ini';
        d.mapel.forEach(function (mp, j) { if (salah) return; var v = kolM[j] < 0 ? '' : r[kolM[j]], hb = bacaNilai(v === undefined || v === null ? '' : v); if (hb.kosong) salah = salah || 'Nilai kosong'; else if (hb.salah) salah = 'Nilai harus 0–100'; else nilai[mp.id] = hb.v; });
        return { baris: i + 2, nama: s ? s.nama : String(r[iNama] || r[iNis] || '?'), s: s, nilai: nilai, salah: salah, mentah: d.mapel.map(function (mp, j) { return kolM[j] < 0 ? '' : r[kolM[j]]; }) };
      });
      var valid = hasil.filter(function (x) { return !x.salah; }), tidakKol = d.mapel.filter(function (mp, j) { return kolM[j] < 0; });
      m.el.querySelector('[data-hasil]').innerHTML = (tidakKol.length ? '<div class="info oranye" style="margin-bottom:12px">' + ikon('triangle-alert') + '<span>Kolom tidak ditemukan: ' + tidakKol.map(function (x) { return esc(x.nama); }).join(', ') + '. Gunakan template agar judul kolom cocok.</span></div>' : '') +
        '<b>Pratinjau Data (' + hasil.length + ' baris terdeteksi · ' + (hasil.length - valid.length) + ' baris perlu diperbaiki)</b><div class="tbl-wrap" style="margin-top:10px;max-height:320px"><table class="tbl"><thead><tr><th>Baris</th><th>Nama Siswa</th>' + d.mapel.map(function (x) { return '<th class="num">' + esc(x.nama) + '</th>'; }).join('') + '<th>Status</th></tr></thead><tbody>' +
        hasil.map(function (x) { return '<tr style="' + (x.salah ? 'color:var(--merah)' : '') + '"><td style="' + (x.salah ? 'background:#FDE4E4' : '') + '">' + x.baris + '</td><td style="' + (x.salah ? 'background:#FDE4E4;color:var(--tinta)' : '') + '">' + esc(x.nama) + '</td>' + x.mentah.map(function (v) { return '<td class="num" style="' + (x.salah ? 'background:#FDE4E4' : '') + '">' + (v === '' || v === undefined ? '–' : esc(v)) + '</td>'; }).join('') + '<td style="' + (x.salah ? 'background:#FDE4E4' : '') + '">' + (x.salah ? ikon('triangle-alert', 'k') + ' ' + esc(x.salah) : '<span style="color:var(--t-hijau)">✓ Valid</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      var tb = m.el.querySelector('[data-impor]'); tb.disabled = !valid.length; tb.textContent = 'Impor ' + valid.length + ' Baris';
    }).catch(function (e) { m.el.querySelector('[data-hasil]').innerHTML = '<div class="info merah">' + ikon('circle-alert') + '<span>' + esc(e.message) + '</span></div>'; });
  }
  m.el.querySelector('[data-impor]').onclick = function (e) {
    var b = e.currentTarget, ubah = [];
    hasil.filter(function (x) { return !x.salah; }).forEach(function (x) { Object.keys(x.nilai).forEach(function (k) { ubah.push({ s: x.s.id, m: k, v: x.nilai[k] }); }); });
    b.classList.add('memuat');
    alasanDarurat(d).then(function (al) {
      return T('nilai.simpan', { kelas: d.kelas.id, bulan: d.bulan, ubah: ubah, impor: true, alasan: al }, { sesudah: [['kelas.data', { kelas: d.kelas.id, bulan: d.bulan }]] }).then(function (r) {
        m.tutup(); toast('Impor berhasil', r.diubah + ' nilai diperbarui dari ' + hasil.filter(function (x) { return !x.salah; }).length + ' baris.', 'ok'); Router.muatUlang();
      });
    }).catch(function (er) { b.classList.remove('memuat'); tampilGalat(er); });
  };
}

/* ============================================================ KEHADIRAN */
Router.daftar('kehadiran', {
  judul: 'Kehadiran', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    return ambilKelas().then(function (d) {
      if (ctx.basi()) return;
      var st = hst('kehadiran', { mode: 'hadir' }), f = Cetak.format(d.format);
      var KUNCI = { terlambat: 't', pr: 'pr', bolos: 'bolos', spp: 'spp' }, MAKS = { t: 31, pr: 31, bolos: 31, spp: 36 };
      var INTRA = (f.intra || []).filter(function (x) { return x.tampil !== false; }).map(function (x) { return { f: KUNCI[x.k], label: x.label, satuan: x.satuan }; }).filter(function (x) { return x.f; });
      var bisa = !terkunci(d) && (Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA'), he = d.rows.length ? d.rows[0].he : d.hariEfektif, heUbah = false;
      var kerja = {}; d.rows.forEach(function (r) { kerja[r.id] = { s: r.s, i: r.i, a: r.a, t: r.t || 0, pr: r.pr || 0, bolos: r.bolos || 0, spp: r.spp || 0 }; });
      var persen = function (k) { return he ? Math.round(Math.max(0, he - k.s - k.i - k.a) / he * 100) : 0; };
      var warna = function (p) { return p >= 90 ? '' : p >= 80 ? 'kuning' : 'merah'; };
      var total = function (fl) { return d.rows.reduce(function (a, r) { return a + kerja[r.id][fl]; }, 0); };
      var chip = function () {
        if (st.mode === 'intra') return INTRA.map(function (x, j) { return '<span class="pil ' + ['oranye', 'biru-t', 'merah', 'ungu'][j % 4] + ' besar">' + ikon(['alarm-clock', 'notebook-pen', 'door-open', 'wallet'][j % 4]) + ' ' + esc(x.label) + ' (' + total(x.f) + ')</span>'; }).join('');
        return '<span class="pil oranye besar">' + ikon('thermometer') + ' Total Sakit (' + total('s') + ')</span><span class="pil biru-t besar">' + ikon('calendar-check') + ' Total Izin (' + total('i') + ')</span><span class="pil merah besar">' + ikon('circle-x') + ' Total Alpa (' + total('a') + ')</span>';
      };
      var step = function (r, fl, lbl) { return '<td data-l="' + esc(lbl) + '" class="tengah"><div class="stepper"><button data-aksi="kurang" data-s="' + r.id + '" data-f="' + fl + '" aria-label="Kurangi ' + esc(lbl) + ' ' + esc(r.nama) + '"' + (bisa ? '' : ' disabled') + '>−</button><output data-o="' + r.id + fl + '">' + kerja[r.id][fl] + '</output><button data-aksi="tambah" data-s="' + r.id + '" data-f="' + fl + '" aria-label="Tambah ' + esc(lbl) + ' ' + esc(r.nama) + '"' + (bisa ? '' : ' disabled') + '>+</button></div></td>'; };
      var bar = function (r) { var p = persen(kerja[r.id]); return '<div class="persen"><span class="bar"><i class="' + warna(p) + '" style="width:' + p + '%"></i></span><b style="color:' + (p >= 90 ? 'var(--t-hijau)' : p >= 80 ? 'var(--t-oranye)' : 'var(--merah)') + '">' + p + '%</b></div>'; };
      var tabel = function () {
        if (st.mode === 'intra') return '<table class="tbl tbl-kartu"><thead><tr><th>No</th><th>Nama Siswa</th>' + INTRA.map(function (x) { return '<th class="tengah">' + esc(x.label) + '<small class="th-sub">(' + esc(x.satuan) + ')</small></th>'; }).join('') + '</tr></thead><tbody>' +
          d.rows.map(function (r, i) { return '<tr><td class="k-sembunyi">' + (i + 1) + '</td><td class="k-judul" style="font-weight:500">' + esc(r.nama) + '</td>' + INTRA.map(function (x) { return step(r, x.f, x.label); }).join('') + '</tr>'; }).join('') + '</tbody></table>';
        return '<table class="tbl tbl-kartu"><thead><tr><th>No</th><th>Nama Siswa</th><th class="tengah">Sakit</th><th class="tengah">Izin</th><th class="tengah">Alpa</th><th class="tengah">Hari Efektif</th><th>Persentase Kehadiran</th></tr></thead><tbody>' +
          d.rows.map(function (r, i) { return '<tr><td class="k-sembunyi">' + (i + 1) + '</td><td class="k-judul" style="font-weight:500">' + esc(r.nama) + '</td>' + step(r, 's', 'Sakit') + step(r, 'i', 'Izin') + step(r, 'a', 'Alpa') + '<td class="tengah k-sembunyi" data-he-c>' + he + '</td><td class="k-penuh" data-p="' + r.id + '">' + bar(r) + '</td></tr>'; }).join('') + '</tbody></table>';
      };
      var seg = '<div class="seg" role="tablist" data-mode>' + [['hadir', 'calendar-check', 'Ketidakhadiran (S/I/A)'], ['intra', 'list-checks', f.judulIntra || 'Kegiatan Intrakurikuler']].map(function (x) {
        return '<button data-aksi="mode" data-m="' + x[0] + '" class="' + (st.mode === x[0] ? 'aktif' : '') + '">' + ikon(x[1], 'k') + ' ' + esc(x[2]) + '</button>'; }).join('') + '</div>';
      ctx.el.innerHTML = '<div class="kepala"><div><h1 class="garis penuh">Kehadiran Siswa – ' + esc(d.kelas.nama) + '</h1><p>Rekap ketidakhadiran serta kegiatan intrakurikuler (terlambat, PR, bolos, SPP) bulan ' + labelBulan(d.bulan) + ' — tampil di lembar 2 raport.</p><div class="baris wrap" style="margin-top:16px" data-chip>' + chip() + '</div></div><div class="aksi">' + (Sesi.boot.kelas.length > 1 ? badgeKelas() : '') + '</div></div>' + bannerKunci(d) +
        '<div class="kartu rapat"><div class="baris wrap" style="padding:22px 24px;gap:14px;border-bottom:1px solid var(--garis-2)"><span class="ik-kotak">' + ikon('list-checks') + '</span><div><h2 style="font-size:20px">Rekapitulasi Bulanan</h2><p class="redup" style="margin:2px 0 0">Periode: ' + labelBulan(d.bulan) + ' • <span data-he-l>' + he + '</span> Hari Efektif</p></div>' +
        '<div class="kanan baris wrap"><label class="baris kecil" style="gap:8px">Hari efektif <input class="input" type="number" min="1" max="31" data-he value="' + he + '" style="width:80px;min-height:40px"' + (bisa ? '' : ' disabled') + '></label><span data-status class="status-simpan"></span>' + (bisa ? '<button class="btn utama" data-aksi="simpan">' + ikon('save') + ' Simpan</button>' : '') + '</div></div>' +
        '<div style="padding:16px 24px 0">' + seg + '</div>' +
        '<div class="tbl-wrap" style="border:0;border-radius:0" data-tabel-h>' + tabel() + '</div></div>';
      var penyimpan = PenyimpanOtomatis({
        jeda: 1500, status: function (s, x) { statusSimpan(ctx.el.querySelector('[data-status]'), s, x, x && x.jam); },
        kirim: function (paket) {
          var isi = function (id) { var k = kerja[id]; return { s: id, sakit: k.s, izin: k.i, alpa: k.a, terlambat: k.t, pr: k.pr, bolos: k.bolos, spp: k.spp }; };
          var ids = heUbah ? d.rows.map(function (r) { return r.id; }) : Object.keys(paket).filter(function (k) { return k !== '_he'; });
          return T('absensi.simpan', { kelas: d.kelas.id, bulan: d.bulan, hariEfektif: he, baris: ids.map(isi), semuaHari: heUbah },
            { diam: true, sesudah: [['kelas.data', { kelas: d.kelas.id, bulan: d.bulan }]] }).then(function (r) { heUbah = false; if (r.salah && r.salah.length) toast('Sebagian ditolak', r.salah[0].pesan, 'awas'); return r; });
        }
      });
      statusSimpan(ctx.el.querySelector('[data-status]'), 'ok');
      ctx.pergi(function () { if (penyimpan.ada()) penyimpan.kirim().catch(function () { }); });
      var ubah = function (id, fl, n) {
        var k = kerja[id], v = Math.max(0, k[fl] + n);
        if (n > 0 && /^[sia]$/.test(fl) && k.s + k.i + k.a + n > he) { toast('Melebihi hari efektif', 'Jumlah S+I+A tidak boleh melebihi ' + he + ' hari.', 'awas', 2500); return; }
        if (n > 0 && MAKS[fl] && v > MAKS[fl]) { toast('Melebihi batas', 'Maksimal ' + MAKS[fl] + '.', 'awas', 2000); return; }
        k[fl] = v; ctx.el.querySelector('[data-o="' + id + fl + '"]').textContent = v;
        var bp = ctx.el.querySelector('[data-p="' + id + '"]'); if (bp) bp.innerHTML = bar(d.rows.filter(function (x) { return x.id === id; })[0]);
        ctx.el.querySelector('[data-chip]').innerHTML = chip();
        penyimpan.tandai(id, 1);
      };
      aksiDasar(ctx, d, {
        tambah: function (b) { ubah(b.getAttribute('data-s'), b.getAttribute('data-f'), 1); },
        kurang: function (b) { ubah(b.getAttribute('data-s'), b.getAttribute('data-f'), -1); },
        mode: function (b) { st.mode = b.getAttribute('data-m'); $$('[data-mode] button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); ctx.el.querySelector('[data-tabel-h]').innerHTML = tabel(); ctx.el.querySelector('[data-chip]').innerHTML = chip(); },
        simpan: function (b) { b.classList.add('memuat'); penyimpan.tandai('_he', 1); penyimpan.kirim().then(function () { toast('Kehadiran tersimpan', d.kelas.nama + ' · ' + labelBulan(d.bulan), 'ok'); }, tampilGalat).then(function () { b.classList.remove('memuat'); }); }
      });
      ctx.on('change', '[data-he]', function (inp) {
        var v = Math.round(+inp.value); if (!(v >= 1 && v <= 31)) { inp.value = he; return; }
        he = v; heUbah = true;
        ctx.el.querySelector('[data-he-l]').textContent = he; $$('[data-he-c]', ctx.el).forEach(function (c) { c.textContent = he; });
        d.rows.forEach(function (r) { var bp = ctx.el.querySelector('[data-p="' + r.id + '"]'); if (bp) bp.innerHTML = bar(r); });
        penyimpan.tandai('_he', 1);
      });
    });
  }
});

/* ============================================================ SIKAP & CATATAN (lembar 2 raport)
 * Per siswa: Catatan Wali Kelas, Les Sore, Pengembangan Diri/OSIS, Kepribadian. Predikat OSIS & kepribadian terisi
 * otomatis dari jumlah Sakit+Izin+Alpa (aturan diatur Superadmin) dan dapat diubah wali kelas/superadmin. Simpan otomatis. */
function predikatOto(total, f) { var p = f.predikat || ['Baik', 'Cukup', 'Kurang'], a = f.aturan || { baik: 3, cukup: 6 }; return total <= (+a.baik || 0) ? p[0] : total <= (+a.cukup || 0) ? p[1] : p[2]; }
function totalAbsen(o, dasar) { var S = +o.s || 0, I = +o.i || 0, A = +o.a || 0; return dasar === 'a' ? A : dasar === 'ia' ? I + A : S + I + A; }
function teksAturan(f) {
  var a = f.aturan || {}, p = f.predikat || [], dasar = { sia: 'Sakit+Izin+Alpa', ia: 'Izin+Alpa', a: 'Alpa' }[a.dasar] || 'Sakit+Izin+Alpa';
  return dasar + ' ≤ ' + a.baik + ' hari → ' + p[0] + ' · ' + (a.baik + 1) + '–' + a.cukup + ' → ' + p[1] + ' · > ' + a.cukup + ' → ' + p[2];
}
function kelasPredikat(f, p) { var i = (f.predikat || []).indexOf(p); return i === 0 ? 'hijau' : i === 1 ? 'oranye' : i === 2 ? 'merah' : ''; }
Router.daftar('catatan', {
  judul: 'Sikap & Catatan', muat: muatKelas, render: function (ctx) {
    if (!S.kelas) return kosongKelas(ctx);
    return ambilKelas().then(function (d) {
      if (ctx.basi()) return;
      var st = hst('catatan', { sel: null, q: '', tab: 'catatan' }), bisa = !terkunci(d) && (Sesi.me.peran === 'WK' || Sesi.me.peran === 'SA');
      var f = Cetak.format(d.format), dasar = (f.aturan || {}).dasar;
      var kerja = {}, lembar2 = {};
      d.rows.forEach(function (r) {
        var les = [], osis = [], kp = {};
        for (var i = 0; i < Math.max(f.lesBaris || 0, r.les.length); i++) { var l = r.les[i]; les.push(l ? { m: l.m, s: l.s, i: l.i, a: l.a, t: l.t, b: l.b } : { m: (f.kegiatanLes || [])[i] || '', s: 0, i: 0, a: 0, t: 0, b: 0 }); }
        for (var j = 0; j < Math.max(f.osisBaris || 0, r.osis.length); j++) { var o = r.osis[j]; osis.push(o ? { k: o.k, s: o.s, i: o.i, a: o.a, p: o.ubah ? o.p : '' } : { k: (f.kegiatanOsis || [])[j] || '', s: 0, i: 0, a: 0, p: '' }); }
        (r.kp || []).forEach(function (k) { if (k.ubah) kp[k.aspek] = k.nilai; });
        kerja[r.id] = { catatan: r.catatan || '', lhbs: r.lhbs || '', les: les, osis: osis, kp: kp }; lembar2[r.id] = !!r.sikap;
      });
      var cur = d.rows.filter(function (r) { return r.id === st.sel; })[0] || d.rows.filter(function (r) { return !r.catatan || !r.sikap; })[0] || d.rows[0];
      var hitung = function () {
        var c = d.rows.filter(function (r) { return String(kerja[r.id].catatan || '').trim(); }).length, l = d.rows.filter(function (r) { return lembar2[r.id]; }).length;
        return '<span class="pil hijau besar">' + ikon('notebook-pen') + ' Catatan ' + c + '/' + d.rows.length + '</span><span class="pil ' + (l === d.rows.length ? 'hijau' : 'oranye') + ' besar">' + ikon('list-checks') + ' Lembar 2 ' + l + '/' + d.rows.length + '</span>';
      };
      var item = function (r) {
        var c = !!String(kerja[r.id].catatan || '').trim(), l = lembar2[r.id];
        return '<button data-aksi="pilih" data-s="' + r.id + '" class="' + (cur && r.id === cur.id ? 'aktif' : '') + '"' + (st.q && (r.nama + r.nis).toLowerCase().indexOf(st.q.toLowerCase()) < 0 ? ' hidden' : '') + '>' + avatarHTML(r.nama, true) +
          '<span><b>' + esc(r.nama) + '</b><small>NIS: ' + esc(r.nis) + '</small></span><span class="l2-tanda"><i class="' + (c ? 'ok' : '') + '" title="Catatan ' + (c ? 'terisi' : 'belum') + '">' + ikon(c ? 'circle-check' : 'circle', 'k') + '</i><i class="' + (l ? 'ok' : '') + '" title="Lembar 2 ' + (l ? 'terisi' : 'belum') + '">' + ikon(l ? 'circle-check' : 'circle-dashed', 'k') + '</i></span></button>';
      };
      var angka = function (nama, i, k, v, lbl) { return '<label class="l2-c"><small>' + lbl + '</small><input class="input angka" type="number" inputmode="numeric" min="0" max="31" data-' + nama + '="' + k + '" data-i="' + i + '" value="' + (+v || 0) + '"' + (bisa ? '' : ' disabled') + '></label>'; };
      var isiTab = function (r) {
        var w = kerja[r.id], dis = bisa ? '' : ' disabled';
        if (st.tab === 'les') return '<p class="redup l2-ket">' + ikon('info', 'k') + ' Jumlah hari tidak hadir/terlambat pada les sore bulan ini. Kosongkan nama untuk menghapus baris.</p><div class="l2-tabel les"><div class="l2-h"><span>No</span><span>Mata Pelajaran</span><span>Sakit</span><span>Izin</span><span>Alpa</span><span>Terlambat</span><span>Bolos</span></div>' +
          w.les.map(function (x, i) { return '<div class="l2-r"><span class="no">' + (i + 1) + '</span><label class="l2-c nama"><small>Mata pelajaran</small><input class="input" data-les="m" data-i="' + i + '" maxlength="60" value="' + esc(x.m) + '" placeholder="Nama mapel les"' + dis + '></label>' +
            angka('les', i, 's', x.s, 'Sakit') + angka('les', i, 'i', x.i, 'Izin') + angka('les', i, 'a', x.a, 'Alpa') + angka('les', i, 't', x.t, 'Terlambat') + angka('les', i, 'b', x.b, 'Bolos') + '</div>'; }).join('') + '</div>' +
          (bisa ? '<div class="baris wrap" style="margin-top:12px">' + (w.les.length < 10 ? '<button class="btn kecil" data-aksi="tambahBaris" data-j="les">' + ikon('plus', 'k') + ' Tambah baris</button>' : '') + '<button class="btn kecil teks" data-aksi="samakan" data-j="les">' + ikon('copy-check', 'k') + ' Samakan nama mapel untuk semua siswa</button></div>' : '');
        if (st.tab === 'osis') return '<p class="redup l2-ket">' + ikon('wand-sparkles', 'k') + ' Predikat terisi otomatis (' + esc(teksAturan(f)) + '). Pilih predikat lain bila perlu.</p><div class="l2-tabel osis"><div class="l2-h"><span>No</span><span>Kegiatan</span><span>Sakit</span><span>Izin</span><span>Alpa</span><span>Predikat</span></div>' +
          w.osis.map(function (x, i) {
            var oto = predikatOto(totalAbsen(x, dasar), f), ef = x.p || oto;
            return '<div class="l2-r"><span class="no">' + (i + 1) + '</span><label class="l2-c nama"><small>Kegiatan</small><input class="input" data-osis="k" data-i="' + i + '" maxlength="60" value="' + esc(x.k) + '" placeholder="Nama kegiatan"' + dis + '></label>' +
              angka('osis', i, 's', x.s, 'Sakit') + angka('osis', i, 'i', x.i, 'Izin') + angka('osis', i, 'a', x.a, 'Alpa') +
              '<label class="l2-c pred"><small>Predikat</small><select class="select" data-osis-p data-i="' + i + '"' + dis + '><option value="">Otomatis · ' + esc(oto) + '</option>' + f.predikat.map(function (p) { return '<option' + (x.p === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
              '<span class="pil ' + kelasPredikat(f, ef) + ' l2-ef" data-ef="' + i + '">' + (x.p ? ikon('pencil', 'k') : ikon('wand-sparkles', 'k')) + ' ' + esc(ef) + '</span></label></div>';
          }).join('') + '</div>' +
          (bisa ? '<div class="baris wrap" style="margin-top:12px">' + (w.osis.length < 10 ? '<button class="btn kecil" data-aksi="tambahBaris" data-j="osis">' + ikon('plus', 'k') + ' Tambah baris</button>' : '') + '<button class="btn kecil teks" data-aksi="samakan" data-j="osis">' + ikon('copy-check', 'k') + ' Samakan nama kegiatan untuk semua siswa</button></div>' : '');
        if (st.tab === 'kp') {
          var tot = totalAbsen(r, dasar), oto = predikatOto(tot, f);
          return '<div class="info" style="margin-bottom:14px">' + ikon('wand-sparkles') + '<span>Ketidakhadiran bulan ini: <b>S ' + r.s + ' · I ' + r.i + ' · A ' + r.a + '</b> → predikat otomatis <b>' + esc(oto) + '</b>. ' + esc(teksAturan(f)) + '.</span></div><div class="kp-daftar">' +
            f.kepribadian.map(function (asp) {
              var u = w.kp[asp] || '', ef = u || oto;
              return '<div class="kp-baris"><b>' + esc(asp) + '</b><div class="kp-pilih" role="radiogroup" aria-label="' + esc(asp) + '">' + f.predikat.map(function (p) {
                return '<button data-aksi="kp" data-a="' + esc(asp) + '" data-p="' + esc(p) + '" role="radio" aria-checked="' + (ef === p) + '" class="' + (ef === p ? 'aktif ' + kelasPredikat(f, p) + (u ? '' : ' oto') : '') + '"' + dis + '>' + esc(p) + '</button>'; }).join('') +
                '<button data-aksi="kp" data-a="' + esc(asp) + '" data-p="" class="kp-oto' + (u ? '' : ' pakai') + '" title="Kembali ke otomatis"' + dis + '>' + ikon('wand-sparkles', 'k') + ' Otomatis</button></div></div>';
            }).join('') + '</div>';
        }
        var t = w.catatan || '';
        return '<div class="lhbs-isian"><label class="lbl" for="lhbs-in" style="margin:0">' + esc(f.labelLhbs || 'Nilai LHBS') + ' <small class="redup">(diisi wali kelas · tampil di kop raport)</small></label>' +
          '<input id="lhbs-in" class="input" maxlength="12" data-lhbs value="' + esc(w.lhbs || '') + '" placeholder="Kosongkan bila tidak diisi"' + (bisa ? '' : ' readonly') + '></div>' +
          '<div class="baris antara"><label class="lbl" for="cat-ta" style="margin:0">' + esc(f.judulCatatan || 'Catatan Wali Kelas') + '</label><small class="redup" data-hitung>' + t.length + '/500</small></div>' +
          '<textarea id="cat-ta" class="input" maxlength="500" style="min-height:200px;margin-top:8px" placeholder="Tuliskan perkembangan karakter dan akademik siswa bulan ini…"' + (bisa ? '' : ' readonly') + '>' + esc(t) + '</textarea>' +
          (bisa ? '<div style="margin:18px 0 10px;font-weight:600;font-size:14px">Saran Cepat (Klik untuk menambahkan):</div><div class="baris wrap">' + Sesi.boot.saran.map(function (x) { return '<button class="chip-saran" data-aksi="saran" data-t="' + esc(x) + '">' + ikon('plus') + esc(x) + '</button>'; }).join('') + '</div>' : '');
      };
      var TAB = [['catatan', 'notebook-pen', 'Catatan'], ['les', 'clock', 'Les Sore'], ['osis', 'users-round', 'Pengembangan Diri'], ['kp', 'heart-handshake', 'Kepribadian']];
      var editor = function (r) {
        if (!r) return '<div class="kosong"><p>Belum ada siswa.</p></div>';
        return '<div class="baris" style="align-items:flex-start;gap:16px;flex-wrap:wrap"><span class="avatar" style="width:60px;height:60px;border-radius:14px;font-size:20px">' + esc(inisial(r.nama)) + '</span><div style="flex:1;min-width:200px"><h2 style="font-size:23px">' + esc(r.nama) + '</h2>' +
          '<p class="redup" style="margin:4px 0 0">NIS ' + esc(r.nis) + ' · ' + esc(d.kelas.nama) + ' · ' + labelBulan(d.bulan) + '</p><div class="baris wrap" style="margin-top:8px;gap:6px"><span class="pil oranye">S ' + r.s + '</span><span class="pil biru-t">I ' + r.i + '</span><span class="pil merah">A ' + r.a + '</span>' +
          '<span class="pil">' + ikon('alarm-clock', 'k') + ' Terlambat ' + (r.t || 0) + '</span><a class="kecil" href="#/kehadiran">Ubah kehadiran</a></div></div>' +
          '<div style="text-align:right"><small class="redup">' + esc(f.labelRata || 'Rata-rata') + '</small><div style="font-size:22px;font-weight:700;color:var(--biru)">' + fmt1(r.rata) + '</div></div></div>' +
          '<div class="seg l2-tab" role="tablist" style="margin:18px 0 16px">' + TAB.map(function (x) { return '<button data-aksi="tabL2" data-t="' + x[0] + '" class="' + (st.tab === x[0] ? 'aktif' : '') + '">' + ikon(x[1], 'k') + ' ' + x[2] + '</button>'; }).join('') + '</div>' +
          '<div data-isi-tab>' + isiTab(r) + '</div>' +
          (bisa ? '' : '<div class="info" style="margin-top:14px">' + ikon('info') + '<span>' + (terkunci(d) ? 'Raport sudah terbit sehingga lembar 2 terkunci.' : 'Lembar 2 hanya dapat diisi oleh wali kelas atau superadmin.') + '</span></div>') +
          '<hr class="pisah"><div class="baris antara wrap"><button class="btn" data-aksi="geser" data-n="-1">' + ikon('arrow-left') + ' Sebelumnya</button><span data-status class="status-simpan"></span>' +
          (bisa ? '<button class="btn utama" data-aksi="lanjut">Simpan &amp; Lanjut ' + ikon('arrow-right') + '</button>' : '<button class="btn" data-aksi="geser" data-n="1">Berikutnya ' + ikon('arrow-right') + '</button>') + '</div>';
      };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Sikap &amp; Catatan ' + badgeKelas() + '</h1><p>Isi lembar 2 raport: catatan wali kelas, les sore, pengembangan diri/OSIS, dan kepribadian. Tersimpan otomatis.</p></div><div class="aksi" data-hitung-semua>' + hitung() + '</div></div>' + bannerKunci(d) +
        '<div class="cat-grid"><div class="kartu"><div class="baris antara" style="margin-bottom:16px"><h3 style="font-size:20px">Daftar Siswa – ' + esc(d.kelas.nama) + '</h3><small>' + d.rows.length + ' Siswa</small></div>' +
        '<label class="cari" style="display:block">' + ikon('search') + '<input class="input" data-cari-c placeholder="Cari nama atau NIS siswa…" value="' + esc(st.q) + '"></label><div class="daftar-siswa" style="margin-top:16px" data-daftar>' + d.rows.map(item).join('') + '</div></div>' +
        '<div class="kartu" data-editor>' + editor(cur) + '</div></div>';
      var paketSiswa = function (id) {
        var w = kerja[id], kp = {}; Object.keys(w.kp).forEach(function (a) { if (w.kp[a]) kp[a] = w.kp[a]; });
        return { kelas: d.kelas.id, bulan: d.bulan, s: id, catatan: w.catatan, lhbs: w.lhbs, les: w.les, osis: w.osis, kp: kp };
      };
      var penyimpan = PenyimpanOtomatis({
        jeda: 1800, status: function (s, x) { statusSimpan(ctx.el.querySelector('[data-status]'), s, x, x && x.jam); },
        kirim: function (paket) {
          var ids = Object.keys(paket);
          return ids.reduce(function (p, id) { return p.then(function () { return T('sikap.simpan', paketSiswa(id), { diam: true, sesudah: id === ids[ids.length - 1] ? [['kelas.data', { kelas: d.kelas.id, bulan: d.bulan }]] : null }).then(function (x) { lembar2[id] = true; return x; }); }); }, Promise.resolve());
        }
      });
      ctx.pergi(function () { if (penyimpan.ada()) penyimpan.kirim().catch(function () { }); });
      var pilih = function (r) {
        if (!r) return; cur = r; st.sel = r.id;
        ctx.el.querySelector('[data-editor]').innerHTML = editor(r);
        $$('[data-daftar] button', ctx.el).forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-s') === r.id); });
        var b = ctx.el.querySelector('[data-daftar] button.aktif'); if (b) b.scrollIntoView({ block: 'nearest' });
        if (innerWidth < 1024) ctx.el.querySelector('[data-editor]').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      var segarDaftar = function () { var b = ctx.el.querySelector('[data-daftar] button[data-s="' + cur.id + '"]'); if (b) b.outerHTML = item(cur); ctx.el.querySelector('[data-hitung-semua]').innerHTML = hitung(); };
      var gambarTab = function () { ctx.el.querySelector('[data-isi-tab]').innerHTML = isiTab(cur); };
      var bil = function (v) { v = Math.round(+v || 0); return Math.max(0, Math.min(31, v)); };
      ctx.on('input', '#cat-ta', function (ta) { kerja[cur.id].catatan = ta.value; ctx.el.querySelector('[data-hitung]').textContent = ta.value.length + '/500'; penyimpan.tandai(cur.id, 1); });
      ctx.on('input', '[data-lhbs]', function (inp) { kerja[cur.id].lhbs = inp.value; penyimpan.tandai(cur.id, 1); });
      ctx.on('input', '[data-les]', function (inp) { var k = inp.getAttribute('data-les'), i = +inp.getAttribute('data-i'); kerja[cur.id].les[i][k] = k === 'm' ? inp.value : bil(inp.value); penyimpan.tandai(cur.id, 1); });
      ctx.on('input', '[data-osis]', function (inp) {
        var k = inp.getAttribute('data-osis'), i = +inp.getAttribute('data-i'), x = kerja[cur.id].osis[i];
        x[k] = k === 'k' ? inp.value : bil(inp.value);
        if (k !== 'k') {                                                      // perbarui predikat otomatis langsung
          var oto = predikatOto(totalAbsen(x, dasar), f), sel = ctx.el.querySelector('[data-osis-p][data-i="' + i + '"]'), ef = x.p || oto, e = ctx.el.querySelector('[data-ef="' + i + '"]');
          if (sel) sel.options[0].textContent = 'Otomatis · ' + oto;
          if (e) { e.className = 'pil ' + kelasPredikat(f, ef) + ' l2-ef'; e.innerHTML = (x.p ? ikon('pencil', 'k') : ikon('wand-sparkles', 'k')) + ' ' + esc(ef); }
        }
        penyimpan.tandai(cur.id, 1);
      });
      ctx.on('change', '[data-osis-p]', function (sel) {
        var i = +sel.getAttribute('data-i'), x = kerja[cur.id].osis[i]; x.p = sel.value;
        var oto = predikatOto(totalAbsen(x, dasar), f), ef = x.p || oto, e = ctx.el.querySelector('[data-ef="' + i + '"]');
        if (e) { e.className = 'pil ' + kelasPredikat(f, ef) + ' l2-ef'; e.innerHTML = (x.p ? ikon('pencil', 'k') : ikon('wand-sparkles', 'k')) + ' ' + esc(ef); }
        penyimpan.tandai(cur.id, 1);
      });
      ctx.on('input', '[data-cari-c]', debounce(function (inp) { st.q = inp.value; $$('[data-daftar] button', ctx.el).forEach(function (b) { var r = d.rows.filter(function (x) { return x.id === b.getAttribute('data-s'); })[0]; b.hidden = !!st.q && (r.nama + r.nis).toLowerCase().indexOf(st.q.toLowerCase()) < 0; }); }, 100));
      aksiDasar(ctx, d, {
        pilih: function (b) { var r = d.rows.filter(function (x) { return x.id === b.getAttribute('data-s'); })[0]; if (penyimpan.ada()) penyimpan.kirim().then(segarDaftar, tampilGalat); pilih(r); },
        tabL2: function (b) { st.tab = b.getAttribute('data-t'); $$('.l2-tab button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarTab(); },
        kp: function (b) { var a = b.getAttribute('data-a'), p = b.getAttribute('data-p'); kerja[cur.id].kp[a] = p; gambarTab(); penyimpan.tandai(cur.id, 1); },
        tambahBaris: function (b) {
          var j = b.getAttribute('data-j'), w = kerja[cur.id];
          if (j === 'les') w.les.push({ m: '', s: 0, i: 0, a: 0, t: 0, b: 0 }); else w.osis.push({ k: '', s: 0, i: 0, a: 0, p: '' });
          gambarTab(); var inp = $$('[data-' + j + '="' + (j === 'les' ? 'm' : 'k') + '"]', ctx.el).pop(); if (inp) inp.focus();
        },
        samakan: function (b) {
          var j = b.getAttribute('data-j'), nama = kerja[cur.id][j].map(function (x) { return j === 'les' ? x.m : x.k; }).filter(function (x) { return String(x).trim(); });
          Modal.konfirmasi({ ikon: 'copy-check', judul: 'Samakan nama ' + (j === 'les' ? 'mapel les sore' : 'kegiatan') + '?', ya: 'Ya, Terapkan',
            teks: 'Nama berikut dipakai untuk semua ' + d.rows.length + ' siswa kelas ' + esc(d.kelas.nama) + ': <b>' + nama.map(esc).join(', ') + '</b>. Angka kehadiran tiap siswa tidak berubah.' }).then(function (ok) {
            if (!ok) return;
            var lanjut = penyimpan.ada() ? penyimpan.kirim() : Promise.resolve(), p = { kelas: d.kelas.id, bulan: d.bulan }; p[j] = nama;
            lanjut.then(function () { return T('sikap.terapkanNama', p, { sesudah: [['kelas.data', pk()]] }); }).then(function (r) { toast('Nama diterapkan', r.diterapkan + ' siswa', 'ok'); Router.muatUlang(); }, tampilGalat);
          });
        },
        saran: function (b) {
          var ta = ctx.el.querySelector('#cat-ta'), t = ta.value.trim(), tambah = b.getAttribute('data-t');
          var baru = (t ? t.replace(/[.!]?$/, '. ') : '') + tambah + '.'; if (baru.length > 500) { toast('Catatan penuh', 'Maksimal 500 karakter.', 'awas'); return; }
          ta.value = baru; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus();
        },
        geser: function (b) { var i = d.rows.indexOf(cur) + +b.getAttribute('data-n'); if (penyimpan.ada()) penyimpan.kirim().then(segarDaftar, tampilGalat); pilih(d.rows[Math.max(0, Math.min(d.rows.length - 1, i))]); },
        lanjut: function (b) {
          b.classList.add('memuat'); penyimpan.tandai(cur.id, 1);
          penyimpan.kirim().then(function () {
            segarDaftar(); toast('Tersimpan', cur.nama, 'ok', 1800);
            var i = d.rows.indexOf(cur), berikut = d.rows.slice(i + 1).filter(function (r) { return !String(kerja[r.id].catatan || '').trim() || !lembar2[r.id]; })[0] || d.rows[i + 1];
            if (berikut) pilih(berikut); else b.classList.remove('memuat');
          }, function (e) { b.classList.remove('memuat'); tampilGalat(e); });
        }
      });
    });
  }
});

/* ============================================================ PORTAL ORANG TUA */
Router.daftar('ortu', {
  judul: 'Raport Anak', polos: true, muat: function () { return [['ortu.data', {}]]; }, render: function (ctx) {
    var st = hst('ortu', { bulan: '', s: '' }), p = {};
    if (st.s) p.s = st.s; if (st.bulan) p.bulan = st.bulan;
    return Promise.all([Q('ortu.data', p), Cetak.muatAset()]).then(function (h) {
      if (ctx.basi()) return;
      var o = h[0], dt = o.detail, logo = Cetak.aset.logo;
      var kepala = '<header class="ortu-h"><span class="lencana">' + (logo ? '<img src="' + logo + '" alt="">' : Shell.lambang()) + '</span><div style="min-width:0"><small>' + esc(String(Sesi.boot.sekolah.nama).replace(/pematangsiantar/i, '').trim().toUpperCase()) + '</small><b>Raport Bulanan</b><span>' + esc(o.siswa.nama) + ' · ' + esc(o.kelas) + '</span></div><button class="lonceng" data-aksi="menu" aria-label="Menu">' + ikon('ellipsis-vertical') + '</button></header>';
      if (!dt) { ctx.el.innerHTML = '<div class="ortu">' + kepala + '<div class="ortu-isi"><div class="kartu kosong"><div class="gbr">' + ikon('clipboard-list', 'b') + '</div><h3>Belum ada raport terbit</h3><p>Raport bulanan akan tampil di sini setelah diterbitkan wali kelas. Anda akan menerima pemberitahuan lewat WhatsApp.</p></div></div></div>'; ortuAksi(ctx, o, st); return; }
      var tren = (o.tren || []).map(function (t) { return { label: namaBulan(t.bulan), nilai: t.rata }; });
      ctx.el.innerHTML = '<div class="ortu">' + kepala + '<div class="ortu-isi">' +
        '<div class="kartu"><div class="baris antara"><span class="redup">Rata-rata ' + esc(dt.periode) + '</span><span class="pil biru">' + esc(o.kelas) + '</span></div><div class="baris antara wrap" style="margin-top:6px"><span class="rata-besar">' + fmt1(dt.rata) + '</span>' +
        (dt.peringkat ? '<span class="pil emas-t">' + ikon('trophy') + ' Peringkat ' + dt.peringkat.ke + ' dari ' + dt.peringkat.dari + '</span>' : '') +
        (dt.delta !== null ? '<span class="pil ' + (dt.delta >= 0 ? 'hijau' : 'merah') + '">' + ikon(dt.delta >= 0 ? 'trending-up' : 'trending-down') + ' ' + (dt.delta >= 0 ? '+' : '') + fmt1(dt.delta) + ' dari ' + esc(String(dt.sebelum).split(' ')[0]) + '</span>' : '<span class="pil">' + esc(dt.kategori) + '</span>') + '</div></div>' +
        (tren.length > 1 ? '<div class="kartu"><div class="baris antara"><div><h3 style="font-size:20px">Tren Nilai Bulanan</h3><small class="redup">Perkembangan ' + esc(tren[0].label) + ' – ' + esc(dt.periode) + '</small></div><span style="color:var(--biru)">' + ikon('trending-up') + '</span></div>' + grafikGaris(tren, { id: 'ortu', ringkas: true, gelapAkhir: true, tebalAkhir: true, lebar: 420, tinggi: 200 }) + '</div>' : '') +
        '<div class="kartu"><div class="baris antara" style="margin-bottom:16px"><h3 style="font-size:20px">Nilai Mata Pelajaran</h3><small class="redup">KKM: ' + (dt.mapel[0] ? dt.mapel[0].kkm : dt.kkm) + '</small></div><div class="bar-mapel">' +
        dt.mapel.map(function (m, i) { var v = m.nilai, f = Cetak.format(dt.format), kp = (!i || dt.mapel[i - 1].kelompok !== m.kelompok) && m.kelompok ? '<div class="kel-judul">' + esc((f.kelompok || {})[m.kelompok] || m.kelompok) + '</div>' : ''; return kp + '<div><div class="baris antara"><span>' + esc(m.nama || m.singkat) + '</span><b style="' + (v !== null && v < m.kkm ? 'color:var(--merah)' : '') + '">' + fmtR(v) + '</b></div><div class="bar" style="margin-top:6px"><i class="' + (v !== null && v < m.kkm ? 'merah' : 'biru') + '" style="width:' + (v || 0) + '%"></i></div></div>'; }).join('') + '</div></div>' +
        '<div class="kartu"><div class="baris antara" style="margin-bottom:14px"><h3 style="font-size:20px">Kehadiran</h3><span class="pil hijau">' + (dt.absen.hadir === null ? '-' : dt.absen.hadir + '%') + ' Hadir</span></div><div class="sia"><div style="background:var(--s-oranye);color:var(--t-oranye)"><b>' + dt.absen.s + '</b>S (Sakit)</div><div style="background:var(--s-biru);color:var(--biru)"><b>' + dt.absen.i + '</b>I (Izin)</div><div style="background:var(--s-hijau);color:var(--t-hijau)"><b>' + dt.absen.a + '</b>A (Alpa)</div></div></div>' +
        kartuLembar2(dt) +
        (dt.catatan ? '<div class="kutip"><span class="q">99</span><div><h3 style="font-size:19px">Catatan Wali Kelas</h3><p>"' + esc(dt.catatan) + '"</p></div></div>' : '') +
        '<div class="kartu"><h3 style="font-size:20px;margin-bottom:8px">Arsip Raport Bulanan</h3>' + o.arsip.map(function (a) { return '<div class="arsip-i"><span style="color:var(--biru)">' + ikon('file-text') + '</span><button class="btn teks" style="padding:0;justify-content:flex-start;color:var(--tinta);text-align:left" data-aksi="bulan" data-b="' + a.bulan + '"><span><b>' + esc(a.label) + '</b><small>Rata-rata: ' + fmt1(a.rata) + (a.bulan === dt.bulan ? ' · sedang dilihat' : '') + '</small></span></button><button class="btn kecil" style="background:var(--s-biru);border-color:transparent;color:var(--biru)" data-aksi="unduh" data-b="' + a.bulan + '">' + ikon('download', 'k') + ' Unduh PDF</button></div>'; }).join('') + '</div>' +
        '</div><div class="ortu-kaki"><button class="btn utama blok besar" data-aksi="unduh" data-b="' + dt.bulan + '">' + ikon('file-down') + ' Unduh Raport PDF</button></div></div>';
      ortuAksi(ctx, o, st);
    });
  }
});
/* Lembar 2 untuk orang tua: kegiatan intrakurikuler, les sore, pengembangan diri/OSIS, kepribadian. */
function kartuLembar2(dt) {
  var l2 = dt.l2, f = Cetak.format(dt.format); if (!l2) return '';
  var nilai = { terlambat: l2.t, pr: l2.pr, bolos: l2.bolos, spp: l2.spp };
  var intra = (f.intra || []).filter(function (x) { return x.tampil !== false; }).map(function (x) { var v = +nilai[x.k] || 0; return '<div class="' + (v ? 'ada' : '') + '"><b>' + v + '</b><span>' + esc(x.label) + '</span><small>' + esc(x.satuan) + '</small></div>'; }).join('');
  var les = (l2.les || []).filter(function (x) { return x.m; }), osis = (l2.osis || []).filter(function (x) { return x.k; });
  return '<div class="kartu"><h3 style="font-size:20px;margin-bottom:14px">' + esc(f.judulIntra || 'Kegiatan Intrakurikuler') + '</h3><div class="intra-grid">' + intra + '</div>' +
    (les.length ? '<h4 class="l2-sub">' + esc(f.judulLes || 'Kegiatan Les Sore') + '</h4><div class="tbl-wrap"><table class="tbl rapat"><thead><tr><th>Mapel</th><th class="num">S</th><th class="num">I</th><th class="num">A</th><th class="num">T</th><th class="num">B</th></tr></thead><tbody>' +
      les.map(function (x) { return '<tr><td>' + esc(x.m) + '</td><td class="num">' + x.s + '</td><td class="num">' + x.i + '</td><td class="num">' + x.a + '</td><td class="num">' + x.t + '</td><td class="num">' + x.b + '</td></tr>'; }).join('') + '</tbody></table></div><small class="redup">S sakit · I izin · A alpa · T terlambat · B bolos (hari)</small>' : '') +
    (osis.length ? '<h4 class="l2-sub">' + esc(f.judulOsis || 'Pengembangan Diri/OSIS') + '</h4><div class="pred-list">' + osis.map(function (x) { return '<div><span><b>' + esc(x.k) + '</b><small>Tidak hadir: S ' + x.s + ' · I ' + x.i + ' · A ' + x.a + '</small></span><span class="pil ' + kelasPredikat(f, x.p) + '">' + esc(x.p) + '</span></div>'; }).join('') + '</div>' : '') +
    ((l2.kp || []).length ? '<h4 class="l2-sub">' + esc(f.judulKep || 'Kepribadian') + '</h4><div class="pred-list kp">' + l2.kp.map(function (k) { return '<div><b>' + esc(k.aspek) + '</b><span class="pil ' + kelasPredikat(f, k.nilai) + '">' + esc(k.nilai) + '</span></div>'; }).join('') + '</div>' : '') + '</div>';
}
function ortuAksi(ctx, o, st) {
  ctx.aksi({
    bulan: function (b) { st.bulan = b.getAttribute('data-b'); Router.tampilkan(); },
    unduh: function (b) {
      var bl = b.getAttribute('data-b'); b.classList.add('memuat');
      Cetak.unduhRaport(o.siswa.id, bl, function () { return bl === o.detail.bulan ? Cetak.modelOrtu(o) : Q('ortu.data', { s: o.siswa.id, bulan: bl }).then(Cetak.modelOrtu); }).catch(tampilGalat).then(function () { b.classList.remove('memuat'); });
    },
    menu: function (b) {
      Pop.buka(b, (o.anak.length > 1 ? '<div class="judul">Pilih anak</div>' + o.anak.map(function (a) { return '<button data-pilih="anak:' + a.id + '">' + ikon('user') + esc(a.nama) + '</button>'; }).join('') + '<hr>' : '') +
        (PWA.prompt ? '<button data-pilih="pasang">' + ikon('smartphone') + 'Pasang di layar utama</button>' : '') + '<button data-pilih="keluar">' + ikon('log-out') + 'Keluar</button>',
        { kanan: true, lebar: 240, pilih: function (v) { if (v === 'keluar') Shell.keluar(); else if (v === 'pasang') PWA.pasang(); else if (v.indexOf('anak:') === 0) { st.s = v.slice(5); st.bulan = ''; Router.tampilkan(); } } });
    }
  });
}
