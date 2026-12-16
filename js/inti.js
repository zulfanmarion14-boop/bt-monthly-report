/* inti.js — Inti aplikasi: utilitas, klien API (POST text/plain, ulang otomatis), lapisan data SWR + batch +
 * prefetch (gas-scale-turbo2), sesi, router instan, kerangka (sidebar/topbar/bottom-nav), komponen UI. */
'use strict';
var CFG = window.CONFIG || {};
var DEMO = CFG.USE_MOCK === true || !CFG.GAS_API_URL || /XXXX|PASTE|TEMPEL/i.test(CFG.GAS_API_URL);

/* ============================================================ UTILITAS */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ikon(n, c) { return '<svg class="i ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function elHTML(h) { var t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; }
function fmt1(x) { return x === null || x === undefined || x === '' || isNaN(x) ? '-' : (Math.round(+x * 10) / 10).toFixed(1).replace('.', ','); }
function fmtR(x) { if (x === null || x === undefined || x === '' || isNaN(x)) return '-'; var r = Math.round(+x * 10) / 10; return r % 1 === 0 ? String(r) : fmt1(r); }
var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function namaBulan(b) { return NAMA_BULAN[+String(b).slice(5, 7) - 1] || ''; }
function labelBulan(b) { return b ? namaBulan(b) + ' ' + String(b).slice(0, 4) : ''; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function inisial(n) { var p = String(n || '?').replace(/,.*$/, '').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
function warnaAvatar(n) { return ['', 'hijau', 'oranye', 'ungu', ''][Math.abs(hashData(n)) % 5]; }
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function unduhB64(b64, nama, tipe) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); unduhBlob(new Blob([u], { type: tipe || 'application/pdf' }), nama); }
function salinTeks(t) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { toast('Tersalin', '', 'ok', 1800); }, function () { cadanganSalin(t); });
  cadanganSalin(t); return Promise.resolve();
}
function cadanganSalin(t) { Modal.buka({ html: '<div class="modal-h"><div><h3>Salin manual</h3><p>Teks sudah terpilih. Tekan Ctrl+C (⌘+C).</p></div></div><div class="modal-b"><textarea class="input" readonly style="min-height:120px">' + esc(t) + '</textarea></div><div class="modal-f"><button class="btn" data-tutup>Tutup</button></div>' }); setTimeout(function () { var ta = $('.modal textarea'); if (ta) { ta.focus(); ta.select(); } }, 50); }
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
function simpanLokal(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function bacaLokal(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function simpanSesiStore(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function bacaSesiStore(k, d) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }

/* ============================================================ UMPAN BALIK: progres, toast */
var Muat = { n: 0, t: null,
  mulai: function () { var b = $('#muat'); this.n++; if (!b) return; b.classList.add('on'); b.style.width = '35%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '75%'; }, 600); },
  selesai: function () { var b = $('#muat'); this.n = Math.max(0, this.n - 1); if (!b || this.n) return; b.style.width = '100%'; setTimeout(function () { b.classList.remove('on'); b.style.width = '0'; }, 250); }
};
function toast(judul, pesan, jenis, ms) {
  var ik = { ok: 'circle-check', galat: 'circle-alert', awas: 'triangle-alert', info: 'info' }[jenis || 'info'];
  var t = elHTML('<div class="toast ' + (jenis || '') + '" role="status"><span class="ik">' + ikon(ik) + '</span><div><b>' + esc(judul) + '</b>' + (pesan ? '<p>' + esc(pesan) + '</p>' : '') + '</div><button aria-label="Tutup">' + ikon('x', 'k') + '</button></div>');
  $('#toasts').appendChild(t);
  var hapus = function () { t.remove(); };
  t.querySelector('button').onclick = hapus;
  setTimeout(hapus, ms || (jenis === 'galat' ? 6500 : 4200));
}
function tampilGalat(e, judul) { toast(judul || 'Gagal', (e && e.message) || 'Terjadi kesalahan.', e && e.code === 'LOCKED' ? 'awas' : 'galat'); }

/* ============================================================ MODAL & POP */
var Modal = {
  buka: function (o) {
    var m = elHTML('<div class="modal" role="dialog" aria-modal="true"><div class="modal-isi ' + (o.kelas || '') + '">' + o.html + '</div></div>');
    var fokusLama = document.activeElement;
    document.body.appendChild(m);
    var tutup = function () { if (!m.parentNode) return; m.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); if (fokusLama && fokusLama.focus) fokusLama.focus(); };
    var esc_ = function (e) { if (e.key === 'Escape' && !o.kunci) tutup(); };
    document.addEventListener('keydown', esc_);
    m.addEventListener('click', function (e) { if ((e.target === m && !o.kunci) || e.target.closest('[data-tutup]')) tutup(); });
    setTimeout(function () { var f = m.querySelector('[autofocus], textarea, input:not([type=hidden]):not([readonly]), .btn.utama, .btn.biru'); if (f) f.focus(); }, 30);
    return { el: m, isi: m.firstChild, tutup: tutup };
  },
  konfirmasi: function (o) {
    return new Promise(function (ok) {
      var ringkas = o.ringkas ? '<div class="ringkas">' + o.ringkas.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b class="' + (r[2] || '') + '">' + r[1] + '</b></div>'; }).join('') + '</div>' : '';
      var alasan = o.alasan ? '<div class="medan" style="width:100%;text-align:left"><label class="lbl">' + esc(o.alasan.label) + ' <span style="color:var(--merah)">*</span></label><textarea class="input" data-alasan placeholder="' + esc(o.alasan.placeholder || '') + '" style="min-height:96px"></textarea><span class="bantu">' + ikon('info', 'k') + ' ' + esc(o.alasan.bantu || 'Aksi dan alasan ini dicatat permanen di Log Aktivitas.') + '</span><span class="salah-t" hidden></span></div>' : '';
      var m = Modal.buka({ kelas: o.kelasModal || '', html: '<div class="modal-tengah"><div class="ik-bulat ' + (o.warna || '') + '">' + ikon(o.ikon || 'info', 'b') + '</div><h3>' + esc(o.judul) + '</h3>' + (o.teks ? '<p>' + o.teks + '</p>' : '') + ringkas + alasan + (o.tambahan || '') + '</div>' +
        '<div class="modal-f" style="justify-content:center"><button class="btn" data-tutup style="min-width:120px">' + esc(o.tidak || 'Batal') + '</button><button class="btn ' + (o.yaKelas || 'biru') + '" data-ya style="min-width:200px">' + esc(o.ya || 'Ya') + '</button></div>',
        saatTutup: function () { ok(false); } });
      m.el.querySelector('[data-ya]').onclick = function () {
        var hasil = { ok: true };
        if (o.alasan) {
          var ta = m.el.querySelector('[data-alasan]'), v = ta.value.trim(), min = o.alasan.min || 10, st = m.el.querySelector('.salah-t');
          if (v.length < min) { ta.classList.add('salah'); st.hidden = false; st.textContent = 'Minimal ' + min + ' karakter.'; ta.focus(); return; }
          hasil.alasan = v;
        }
        $$('input[data-opsi]', m.el).forEach(function (x) { hasil[x.getAttribute('data-opsi')] = x.type === 'checkbox' ? x.checked : x.value; });
        o.saatTutup = null; var cb = ok; ok = function () { }; m.tutup(); cb(hasil);
      };
    });
  },
  /* Formulir generik. medan: [{k,label,tipe:'text|email|number|select|textarea|cek|kelasMulti',opsi:[[v,l]],nilai,bantu,penuh,wajib,attr}] */
  form: function (o) {
    var isiMedan = function (f) {
      var v = f.nilai === undefined || f.nilai === null ? '' : f.nilai, attr = (f.attr || '') + (f.wajib ? ' required' : '');
      var inp;
      if (f.tipe === 'select') inp = '<select class="select" name="' + f.k + '"' + attr + '>' + f.opsi.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>';
      else if (f.tipe === 'textarea') inp = '<textarea class="input" name="' + f.k + '"' + attr + '>' + esc(v) + '</textarea>';
      else if (f.tipe === 'cek') return '<div class="medan ' + (f.penuh ? 'penuh' : '') + '"><label class="saklar"><input type="checkbox" name="' + f.k + '"' + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>' + (f.bantu ? '<span class="bantu">' + f.bantu + '</span>' : '') + '</div>';
      else if (f.tipe === 'multi') inp = '<div class="baris wrap" data-multi="' + f.k + '">' + f.opsi.map(function (x) { return '<label class="pil biru-t klik"><input type="checkbox" value="' + esc(x[0]) + '"' + ((v || []).indexOf(x[0]) >= 0 ? ' checked' : '') + '> ' + esc(x[1]) + '</label>'; }).join('') + '</div>';
      else inp = '<input class="input" name="' + f.k + '" type="' + (f.tipe || 'text') + '" value="' + esc(v) + '"' + attr + '>';
      return '<div class="medan ' + (f.penuh ? 'penuh' : '') + '" data-medan="' + f.k + '"' + (f.sembunyi ? ' hidden' : '') + '><label class="lbl">' + esc(f.label) + (f.wajib ? ' <span style="color:var(--merah)">*</span>' : '') + '</label>' + inp + (f.bantu ? '<span class="bantu">' + f.bantu + '</span>' : '') + '<span class="salah-t" hidden></span></div>';
    };
    var m = Modal.buka({ kelas: o.lebar ? 'sedang' : '', html: '<form novalidate><div class="modal-h">' + (o.ikon ? '<span class="ik-kotak">' + ikon(o.ikon) + '</span>' : '') + '<div><h3>' + esc(o.judul) + '</h3>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '</div><button type="button" class="tutup" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
      '<div class="modal-b"><div class="grid-form">' + o.medan.map(isiMedan).join('') + '</div>' + (o.catatan || '') + '</div><div class="modal-f"><button type="button" class="btn" data-tutup>Batal</button><button class="btn biru" type="submit">' + esc(o.simpan || 'Simpan') + '</button></div></form>' });
    var form = m.el.querySelector('form');
    if (o.saatUbah) { form.addEventListener('change', function () { o.saatUbah(form, baca()); }); o.saatUbah(form, baca()); }
    function baca() {
      var d = {};
      o.medan.forEach(function (f) {
        if (f.tipe === 'multi') d[f.k] = $$('[data-multi="' + f.k + '"] input:checked', form).map(function (x) { return x.value; });
        else if (f.tipe === 'cek') d[f.k] = form.elements[f.k].checked;
        else d[f.k] = form.elements[f.k] ? form.elements[f.k].value.trim() : '';
      });
      return d;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var tombol = form.querySelector('[type=submit]');
      $$('.salah-t', form).forEach(function (x) { x.hidden = true; }); $$('.salah', form).forEach(function (x) { x.classList.remove('salah'); });
      var d = baca(), kurang = o.medan.filter(function (f) { return f.wajib && !d[f.k] && !$('[data-medan="' + f.k + '"]', form).hidden; });
      if (kurang.length) { tandaiSalah(form, kurang.reduce(function (a, f) { a[f.k] = 'Wajib diisi'; return a; }, {})); return; }
      tombol.classList.add('memuat');
      Promise.resolve(o.kirim(d)).then(function (r) { m.tutup(); if (o.selesai) o.selesai(r); }, function (err) {
        tombol.classList.remove('memuat');
        if (err && err.fields) tandaiSalah(form, err.fields);
        tampilGalat(err);
      });
    });
    return m;
  }
};
function tandaiSalah(wadah, fields) {
  Object.keys(fields || {}).forEach(function (k) {
    var md = $('[data-medan="' + k + '"]', wadah); if (!md) return;
    var inp = $('.input, .select', md), st = $('.salah-t', md);
    if (inp) inp.classList.add('salah'); if (st) { st.hidden = false; st.textContent = fields[k]; }
  });
  var pertama = $('.salah', wadah); if (pertama) pertama.focus();
}
var Pop = {
  el: null,
  buka: function (anchor, html, opsi) {
    Pop.tutup(); opsi = opsi || {};
    var p = elHTML('<div class="pop" role="menu">' + html + '</div>'); document.body.appendChild(p); Pop.el = p;
    var r = anchor.getBoundingClientRect(), w = Math.max(p.offsetWidth, opsi.lebar || 0);
    if (opsi.lebar) p.style.width = opsi.lebar + 'px';
    var kiri = opsi.kanan ? r.right - w : r.left; kiri = Math.max(8, Math.min(kiri, innerWidth - w - 8));
    var atas = r.bottom + 8; if (atas + p.offsetHeight > innerHeight - 8 && r.top > p.offsetHeight + 16) atas = r.top - p.offsetHeight - 8;
    p.style.left = kiri + 'px'; p.style.top = Math.max(8, atas) + 'px';
    setTimeout(function () { document.addEventListener('click', Pop._luar, true); window.addEventListener('resize', Pop.tutup); document.addEventListener('keydown', Pop._esc); }, 0);
    p.addEventListener('click', function (e) { var b = e.target.closest('[data-pilih]'); if (b && opsi.pilih) { opsi.pilih(b.getAttribute('data-pilih'), b); Pop.tutup(); } });
    if (opsi.niat) p.addEventListener('mouseover', function (e) { var b = e.target.closest('[data-pilih]'); if (b) opsi.niat(b.getAttribute('data-pilih')); });
    return p;
  },
  _luar: function (e) { if (Pop.el && !Pop.el.contains(e.target)) Pop.tutup(); },
  _esc: function (e) { if (e.key === 'Escape') Pop.tutup(); },
  tutup: function () { if (Pop.el) Pop.el.remove(); Pop.el = null; document.removeEventListener('click', Pop._luar, true); window.removeEventListener('resize', Pop.tutup); document.removeEventListener('keydown', Pop._esc); }
};

/* ============================================================ KLIEN API */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config tampilan.aset auth.boot notif.inapp kelas.data master.data raport.arsip raport.verifikasi ortu.data sekolah.aset sistem.info sistem.backup.list sistem.log');
var TULIS_DIAM = { 'notif.kuras': 1, 'siswa.tautan': 1, 'raport.unduh': 1, 'sistem.wa.uji': 1, 'sistem.template.pindai': 1, 'sistem.migrasi.pindai': 1 };
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: Sesi.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !TULIS_DIAM[action]) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    if (DEMO) return jeda(84 + Math.random() * 56).then(function () { return JSON.parse(JSON.stringify(DemoServer.post(JSON.parse(JSON.stringify(req))))); });
    var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        if (self.putus) { self.putus = false; Shell.banner(); }
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Shell.banner();
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /Server membalas/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
      });
  },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).then(function () { Data.tandaiBasi('kelas.data'); }).catch(function () { }); }, 600);

/* ============================================================ LAPISAN DATA: SWR + dedupe + epoch + batch + prefetch */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  punya: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
  isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; this.simpanSesi(); },
  tandaiBasi: function (awalan) { var c = this.c; Object.keys(c).forEach(function (k) { if (!awalan || k.indexOf(awalan + '|') === 0) c[k].basi = true; }); },
  _jaringan: function (a, p, k, latar, paksa) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, paksa ? Object.assign({ _fresh: true }, p) : p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if ((!self.c[k] || self.c[k].tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { var o = bacaSesiStore('swr_' + Sesi.uid, {}); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ============================================================ SESI & STATE */
var Sesi = {
  token: '', me: null, boot: null, uid: '',
  pulihkan: function () { var s = bacaLokal('bt_sesi', null); if (s && s.token) { this.token = s.token; this.me = s.me; this.uid = String(hashData(s.me && s.me.email)); } },
  simpan: function (token, me) { this.token = token; this.me = me; this.uid = String(hashData(me && me.email)); simpanLokal('bt_sesi', { token: token, me: me }); },
  simpanToken: function (t) { this.token = t; var s = bacaLokal('bt_sesi', null); if (s) { s.token = t; simpanLokal('bt_sesi', s); } },
  hapus: function () { Data.hapusSemua(); simpanSesiStore('boot_' + this.uid, null); simpanSesiStore('st_' + this.uid, null); simpanLokal('bt_sesi', null); this.token = ''; this.me = null; this.boot = null; Shell.siap = false; },
  berakhir: function (pesan) { if (!this.token) return; this.hapus(); toast('Sesi berakhir', pesan || 'Silakan masuk kembali.', 'awas'); location.hash = '#/' + portalAwal(); Router.tampilkan(); },
  bootTersimpan: function () { return bacaSesiStore('boot_' + this.uid, null); },
  terapkanBoot: function (b) {
    this.boot = b; this.me = b.me; simpanSesiStore('boot_' + this.uid, b);
    if (b.tampilan && Tema.dariServer(b.tampilan)) Shell.siap = false;
    var st = bacaSesiStore('st_' + this.uid, {});
    S.kelas = st.kelas && b.kelas.some(function (k) { return k.id === st.kelas; }) ? st.kelas : (b.kelas[0] ? b.kelas[0].id : '');
    S.bulan = st.bulan && b.periode.bulan.indexOf(st.bulan) >= 0 ? st.bulan : b.periode.aktif;
  },
  muatBoot: function () { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  punya: function (peran) { return !!(this.me && peran.indexOf(this.me.peran) >= 0); }
};
var S = { kelas: '', bulan: '',
  set: function (k, v) { S[k] = v; simpanSesiStore('st_' + Sesi.uid, { kelas: S.kelas, bulan: S.bulan }); Shell.perbarui(); Router.tampilkan(); }
};
function pk() { return { kelas: S.kelas, bulan: S.bulan }; }
var HST = {};
function hst(id, awal) { if (!HST[id]) HST[id] = JSON.parse(JSON.stringify(awal)); return HST[id]; }
function namaKelas(id) { var k = Sesi.boot && Sesi.boot.kelas.filter(function (x) { return x.id === id; })[0]; return k ? k.nama : id; }
function predikat(n) { if (n === null || n === undefined) return '-'; var p = Sesi.boot.nilai.predikat; for (var i = 0; i < p.length; i++) if (n >= p[i].min) return p[i].label; return p.length ? p[p.length - 1].label : '-'; }
function kategori(n) { if (n === null || n === undefined) return '-'; var p = Sesi.boot.nilai.kategori; for (var i = 0; i < p.length; i++) if (n >= p[i].min) return p[i].label; return '-'; }

/* ============================================================ ROUTER INSTAN */
var Halaman = {};
var Router = {
  seq: 0, ctx: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function () {
    var h = location.hash.replace(/^#\/?/, ''), qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, qs = qi >= 0 ? h.slice(qi + 1) : '';
    var parts = path.split('/').filter(String), q = {};
    qs.split('&').forEach(function (x) { if (!x) return; var i = x.indexOf('='); q[decodeURIComponent(i < 0 ? x : x.slice(0, i))] = decodeURIComponent(i < 0 ? '' : x.slice(i + 1)); });
    return { id: parts[0] || '', arg: parts.slice(1), q: q };
  },
  tampilkan: function (o) {
    o = o || {};
    var r = Router.urai(), def = Halaman[r.id];
    var masuk = !!(Sesi.token && Sesi.boot);
    if (def && def.publik && !(def.login && masuk)) return Router._render(r, def, o, true);   // halaman masuk saat sudah login → ke beranda
    if (!masuk) { var tuju = portalAwal(); history.replaceState(null, '', '#/' + tuju); return Router._render({ id: tuju, arg: [], q: {} }, Halaman[tuju], o, true); }
    var bolehkan = Sesi.boot.menu.map(function (m) { return m.id; });
    if (!def || def.login || (bolehkan.indexOf(r.id) < 0 && !def.semua)) {
      var awal = Sesi.me.peran === 'OT' ? 'ortu' : 'dashboard';
      history.replaceState(null, '', '#/' + awal); r = { id: awal, arg: [], q: {} }; def = Halaman[awal];
    }
    Router._render(r, def, o, false);
  },
  _render: function (r, def, o, polos) {
    var lama = this.ctx;
    if (lama && lama.id !== r.id && lama._pergi) lama._pergi.forEach(function (f) { try { f(); } catch (e) { } });
    var seq = ++this.seq, isi;
    if (polos || def.polos) { Shell.lepas(); isi = $('#app'); }
    else { Shell.pasang(); Shell.aktif(r.id); isi = $('#isi'); }
    var ctx = { id: r.id, arg: r.arg, q: r.q, seq: seq, el: document.createElement('div'), diam: !!o.diam, _nanti: [], _pergi: [],
      basi: function () { return seq !== Router.seq; },
      nanti: function (f) { this._nanti.push(f); }, pergi: function (f) { this._pergi.push(f); },
      aksi: function (peta) { var c = this; c.el.addEventListener('click', function (e) { var b = e.target.closest('[data-aksi]'); if (!b || !c.el.contains(b)) return; var f = peta[b.getAttribute('data-aksi')]; if (f) { e.preventDefault(); f(b, e); } }); },
      on: function (ev, sel, fn) { var c = this; c.el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && c.el.contains(t)) fn(t, e); }); }
    };
    ctx.el.className = 'isi-hal' + (o.diam ? '' : '');
    if (o.diam) ctx.el.style.animation = 'none';
    this.ctx = ctx;
    document.title = (def.judul ? def.judul + ' · ' : '') + 'BT Monthly Report';
    var sk = null;
    if (!o.diam) sk = setTimeout(function () { if (!ctx.basi() && !ctx._selesai) isi.innerHTML = Router.kerangka(def.kerangka); }, 90);
    var gulir = o.diam ? window.scrollY : 0;
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(sk); ctx._selesai = true;
      if (ctx.basi()) return;
      isi.innerHTML = ''; isi.appendChild(ctx.el); isi.classList.remove('memuat-ulang');
      if (polos || def.polos) isi.insertAdjacentHTML('beforeend', Tema.hakCipta());   // halaman masuk, portal orang tua, verifikasi
      window.scrollTo(0, gulir);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }, function (err) {
      clearTimeout(sk); ctx._selesai = true;
      if (ctx.basi()) return;
      isi.classList.remove('memuat-ulang');
      if (err && err.code === 'AUTH_REQUIRED') return;
      isi.innerHTML = '<div class="kartu kosong"><div class="gbr">' + ikon(err && err.code === 'JARINGAN' ? 'wifi-off' : 'circle-alert', 'b') + '</div><h3>' + (err && err.code === 'JARINGAN' ? 'Tidak dapat memuat data' : 'Terjadi kendala') + '</h3><p>' + esc(err && err.message) + '</p><button class="btn biru" onclick="Router.muatUlang(true)">' + ikon('refresh-cw') + ' Coba lagi</button></div>';
    });
  },
  segarkanDiam: debounce(function () {
    var a = document.activeElement;
    if (a && $('#isi') && $('#isi').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    if (Pop.el || $('.modal')) return;
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang: function (paksa) {
    var isi = $('#isi'); if (isi) isi.classList.add('memuat-ulang');
    if (paksa) Data.tandaiBasi();
    Router.tampilkan({ diam: true });
  },
  kerangka: function (jenis) {
    var b = function (h, w) { return '<div class="sk" style="height:' + h + 'px;width:' + (w || '100%') + '"></div>'; };
    if (jenis === 'polos') return '<div class="kerangka">' + b(40, '40%') + b(300) + '</div>';
    return '<div class="kerangka">' + b(36, '42%') + b(18, '60%') + '<div class="stat-grid">' + b(110) + b(110) + b(110) + b(110) + '</div>' + b(280) + b(240) + '</div>';
  }
};

/* ============================================================ TEMA (diatur Superadmin: warna, sudut, huruf, teks)
 * Diterapkan lewat variabel CSS, disimpan di localStorage agar langsung tampil saat aplikasi dibuka (tanpa kedip). */
var Tema = {
  KUNCI: 'bt_tampilan', aktif: null,
  bawaan: { warna: { utama: '#0B2D5E', aksen: '#1F5FAD', sorot: '#F2B705', latar: '#F4F7FB' }, sudut: 'sedang', huruf: 'jakarta', namaApp: 'BINTANG TIMUR', subApp: 'STUDENT MONTHLY REPORT',
    login: { judul: 'Masuk ke Raport Bulanan', sambut: 'Pilih halaman sesuai tugas Anda.', kaki: 'Raport bulanan · Grafik perkembangan · Notifikasi orang tua' }, sambutDashboard: 'Selamat Datang',
    hakCipta: '© {tahun} AT Digital Innovation\nDeveloped by Andhika Tambunan\nAll Rights Reserved.', tampilHakCipta: true, menu: {} },
  HURUF: { jakarta: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif", sistem: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
    serif: "Georgia, Cambria, 'Times New Roman', serif", bulat: "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Varela Round', 'Plus Jakarta Sans', system-ui, sans-serif" },
  SUDUT: { kecil: [8, 7, 6], sedang: [16, 12, 10], besar: [22, 16, 14] },
  campur: function (hex, ke, t) {                                         // campur warna hex dengan warna lain (t = porsi warna lain)
    var a = parseInt(hex.slice(1), 16), b = parseInt(ke.slice(1), 16), c = function (x, y) { return Math.round(x + (y - x) * t); };
    var r = c(a >> 16, b >> 16), g = c(a >> 8 & 255, b >> 8 & 255), bl = c(a & 255, b & 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  },
  lengkap: function (t) {
    var b = Tema.bawaan, o = JSON.parse(JSON.stringify(b)); t = t || {};
    Object.keys(o).forEach(function (k) { if (t[k] === undefined) return; o[k] = (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? Object.assign({}, o[k], t[k]) : t[k]; });
    return o;
  },
  terapkan: function (t, simpan) {
    t = Tema.lengkap(t || bacaLokal(Tema.KUNCI, null));
    var w = t.warna, st = document.documentElement.style, hex = /^#[0-9a-f]{6}$/i;
    Object.keys(Tema.bawaan.warna).forEach(function (k) { if (!hex.test(w[k] || '')) w[k] = Tema.bawaan.warna[k]; });
    var v = { '--navy': w.utama, '--navy-2': Tema.campur(w.utama, '#000000', .12), '--biru': w.aksen, '--biru-terang': Tema.campur(w.aksen, '#FFFFFF', .2),
      '--s-biru': Tema.campur(w.aksen, '#FFFFFF', .88), '--emas': w.sorot, '--kanvas': w.latar, '--f': Tema.HURUF[t.huruf] || Tema.HURUF.jakarta };
    var r = Tema.SUDUT[t.sudut] || Tema.SUDUT.sedang; v['--r'] = r[0] + 'px'; v['--r-m'] = r[1] + 'px'; v['--r-s'] = r[2] + 'px';
    Object.keys(v).forEach(function (k) { st.setProperty(k, v[k]); });
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', w.utama);
    var g = document.getElementById('gaya-rapor');
    if (window.CC && CC.raporHtml) { if (!g) { g = document.createElement('style'); g.id = 'gaya-rapor'; document.head.appendChild(g); } g.textContent = CC.raporHtml.gaya(w.utama); }
    Tema.aktif = t;
    if (simpan) simpanLokal(Tema.KUNCI, t);
    return t;
  },
  /* Perbarui bila server mengirim tampilan berbeda (setelah Superadmin mengubahnya). true = berubah. */
  dariServer: function (t) {
    if (!t) return false;
    var lama = bacaLokal(Tema.KUNCI, null);
    if (lama && hashData(lama) === hashData(t)) { if (!Tema.aktif) Tema.terapkan(t); return false; }
    Tema.terapkan(t, true); return true;
  },
  teks: function (k) { var t = Tema.aktif || Tema.lengkap(null); return k.split('.').reduce(function (o, x) { return o ? o[x] : ''; }, t) || ''; },
  /* Catatan kaki hak cipta (teks diatur Superadmin; {tahun} = tahun berjalan). Tampil di semua halaman termasuk portal orang tua. */
  hakCipta: function () {
    var t = Tema.aktif || Tema.lengkap(null); if (t.tampilHakCipta === false) return '';
    var baris = String(t.hakCipta || '').replace(/\{tahun\}/g, new Date().getFullYear()).split(/\r?\n/).filter(function (x) { return x.trim(); });
    return baris.length ? '<footer class="hak-cipta">' + baris.map(function (x, i) { return '<p' + (i ? '' : ' class="utama"') + '>' + esc(x) + '</p>'; }).join('') + '</footer>' : '';
  }
};

/* ============================================================ KERANGKA APLIKASI */
var Shell = {
  siap: false, pasang: function () {
    if (Shell.siap && $('.shell')) return;
    var b = Sesi.boot, me = b.me, sk = b.sekolah;
    var menu = b.menu.filter(function (m) { return !m.bawah; }), bawah = b.menu.filter(function (m) { return m.bawah; });
    var hp = b.menu.filter(function (m) { return m.hp; }).slice(0, 4), lain = b.menu.filter(function (m) { return !m.hp; });
    $('#app').innerHTML =
      '<div class="shell"><aside class="sidebar" aria-label="Menu utama"><div class="brand"><div class="lencana" data-logo>' + Shell.lambang() + '</div><b>' + esc(Tema.teks('namaApp')) + '</b><small>' + esc(Tema.teks('subApp')) + '</small></div>' +
      '<nav class="menu">' + menu.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '" title="' + esc(m.label) + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; }).join('') + '</nav>' +
      '<div class="menu-bawah menu">' + bawah.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '" title="' + esc(m.label) + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; }).join('') +
      '<button data-keluar title="Keluar">' + ikon('log-out') + '<span>Keluar</span></button></div></aside>' +
      '<div class="kolom-utama"><header class="topbar"><div class="sek"><span class="logo-k" data-logo-k>' + ikon('graduation-cap', 'b') + '</span><div style="min-width:0"><b><span class="panjang">' + esc(String(sk.nama).toUpperCase()) + '</span><span class="pendek">' + esc(String(sk.nama).replace(/\s+pematangsiantar$/i, '')) + '</span></b><small>' + esc(sk.subjudul) + '</small></div></div>' +
      '<button class="pilih-bulan" data-bulan aria-haspopup="menu">' + ikon('calendar-days') + '<span class="bln-panjang" data-bulan-l></span><span class="bln-pendek" data-bulan-p></span>' + ikon('chevron-down', 'k') + '</button>' +
      '<button class="lonceng" data-lonceng aria-label="Notifikasi">' + ikon('bell') + '<span class="titik" hidden></span></button>' +
      '<button class="akun" data-akun aria-haspopup="menu"><span class="avatar">' + esc(me.inisial) + '</span><div><b>' + esc(me.peranLabel) + '</b><small data-akun-sub></small></div>' + ikon('chevron-down', 'k') + '</button></header>' +
      '<div data-banner></div><main id="isi" tabindex="-1"></main>' + Tema.hakCipta() + '</div></div>' +
      '<nav class="bottomnav" aria-label="Menu bawah">' + hp.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.pendek) + '</span></a>'; }).join('') +
      (lain.length ? '<button data-lainnya>' + ikon('ellipsis') + '<span>Lainnya</span></button>' : '') + '</nav>';
    Shell.siap = true;
    $('[data-keluar]').onclick = Shell.keluar;
    $('[data-bulan]').onclick = function (e) { Shell.menuBulan(e.currentTarget); };
    $('[data-lonceng]').onclick = function (e) { Shell.menuNotif(e.currentTarget); };
    $('[data-akun]').onclick = function (e) { Shell.menuAkun(e.currentTarget); };
    var ln = $('[data-lainnya]'); if (ln) ln.onclick = function (e) {
      Pop.buka(e.currentTarget, '<div style="padding:8px 12px"><b>' + esc(me.nama) + '</b><br><small class="redup">' + esc(me.peranLabel) + '</small></div><hr>' + lain.map(function (m) { return '<a href="#/' + m.id + '">' + ikon(m.ikon) + esc(m.label) + '</a>'; }).join('') +
        '<hr><button data-pilih="segar">' + ikon('refresh-cw') + 'Segarkan data</button>' + (PWA.prompt ? '<button data-pilih="pasang">' + ikon('smartphone') + 'Pasang aplikasi</button>' : '') + '<button data-pilih="keluar">' + ikon('log-out') + 'Keluar</button>',
        { kanan: true, lebar: 260, pilih: Shell.pilihAkun });
    };
    $$('.menu a, .bottomnav a').forEach(function (a) {                        // prefetch saat niat (kursor/jari mendekat)
      ['mouseenter', 'touchstart', 'focus'].forEach(function (ev) { a.addEventListener(ev, function () { Shell.niat(a.getAttribute('data-m')); }, { passive: true }); });
    });
    Shell.perbarui(); Shell.banner(); Shell.pasangAset();
    Notif.mulai();
    var awal = [];                                                          // prefetch per peran saat idle (1 batch)
    b.menu.forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) awal = awal.concat(d.muat({})); });
    Data.prefetch(awal);
  },
  lepas: function () { if (Shell.siap) { Shell.siap = false; Notif.henti(); } },
  lambang: function () { return '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M24 5l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L24 28.6l-9.3 4.9 1.8-10.3L9 15.9l10.4-1.5z" fill="#F2B600"/><path d="M12 36c4-2 8-2 12 0 4-2 8-2 12 0v6c-4-2-8-2-12 0-4-2-8-2-12 0z" fill="#fff" opacity=".9"/></svg>'; },
  pasangAset: function () {
    if (!Sesi.boot.sekolah.logo) return;
    Q('sekolah.aset', {}).then(function (a) { if (!a || !a.logo) return; $$('[data-logo], [data-logo-k]').forEach(function (x) { x.innerHTML = '<img alt="Logo sekolah" src="' + a.logo + '">'; }); }).catch(function () { });
  },
  aktif: function (id) { $$('.menu a, .bottomnav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-m') === id); }); },
  perbarui: function () {
    if (!Shell.siap) return;
    var l = $('[data-bulan-l]'); if (l) l.textContent = labelBulan(S.bulan);
    var lp = $('[data-bulan-p]'); if (lp) lp.textContent = namaBulan(S.bulan).slice(0, 3) + ' ' + String(S.bulan).slice(0, 4);
    var s = $('[data-akun-sub]'); if (s) s.textContent = Sesi.me.peran === 'WK' ? namaKelas(S.kelas) : (Sesi.me.peran === 'SA' ? 'Administrator' : Sesi.me.peran === 'AD' ? 'Admin Master Data' : '');
  },
  banner: function () {
    var b = $('[data-banner]'); if (!b) return;
    var h = '';
    if (API.putus) h += '<div class="banner putus">' + ikon('wifi-off') + ' Koneksi ke server terputus. Data yang tampil mungkin belum terbaru.</div>';
    if (DEMO) h += '<div class="banner demo">' + ikon('info') + ' <span><b>Mode demo</b> — data contoh tersimpan di browser ini. Isi <code>js/config.js</code> dengan URL /exec untuk memakai server sungguhan.</span></div>';
    if (Sesi.me && Sesi.me.darurat) h += '<div class="banner darurat">' + ikon('shield-alert') + ' Anda masuk dengan <b>akses darurat</b>. Atur Google Client ID & daftarkan akun di Pengaturan Sistem, lalu ganti sandi darurat.</div>';
    b.innerHTML = h;
  },
  niat: function (id) { var d = Halaman[id]; if (d && d.muat) Data.prefetch(d.muat({}), true); },
  menuBulan: function (anchor) {
    var bl = Sesi.boot.periode.bulan.slice().reverse();
    Pop.buka(anchor, '<div class="judul">Tahun Ajaran ' + esc(Sesi.boot.periode.ta) + '</div>' + bl.map(function (b) { return '<button data-pilih="' + b + '" class="' + (b === S.bulan ? 'aktif' : '') + '">' + ikon('calendar') + labelBulan(b) + (b === Sesi.boot.periode.aktif ? ' <span class="pil biru-t" style="margin-left:auto;height:22px">Aktif</span>' : '') + '</button>'; }).join(''),
      { pilih: function (b) { S.set('bulan', b); }, niat: function (b) { var d = Halaman[Router.ctx && Router.ctx.id]; if (d && d.muat) Data.prefetch(d.muat({ bulan: b }), true); }, lebar: 260 });
  },
  pilihKelas: function (anchor) {
    var k = Sesi.boot.kelas; if (k.length < 2) return;
    Pop.buka(anchor, '<div class="judul">Pilih kelas</div>' + k.map(function (x) { return '<button data-pilih="' + esc(x.id) + '" class="' + (x.id === S.kelas ? 'aktif' : '') + '">' + ikon('users-round') + '<span>' + esc(x.nama) + (x.wali ? '<br><small class="redup">' + esc(x.wali) + '</small>' : '') + '</span></button>'; }).join(''),
      { pilih: function (id) { S.set('kelas', id); }, niat: function (id) { Data.prefetch([['kelas.data', { kelas: id, bulan: S.bulan }]], true); }, lebar: 260 });
  },
  menuNotif: function (anchor) {
    Q('notif.inapp', {}, { ttl: 20000 }).then(function (n) {
      Pop.buka(anchor, '<div class="judul">Notifikasi</div>' + (n.items.length ? n.items.map(function (x, i) { return '<button data-pilih="' + i + '" class="notif-i ' + (x.jenis || '') + '"><span class="ik">' + ikon(x.ikon) + '</span><span><b>' + esc(x.judul) + '</b><small>' + esc(x.teks) + '</small></span></button>'; }).join('') : '<p class="redup" style="padding:8px 12px">Tidak ada notifikasi baru.</p>'),
        { kanan: true, lebar: 340, pilih: function (i) { var x = n.items[+i]; if (x.kelas && x.kelas !== S.kelas) { S.kelas = x.kelas; simpanSesiStore('st_' + Sesi.uid, { kelas: S.kelas, bulan: S.bulan }); } location.hash = '#/' + x.ke; } });
    }).catch(tampilGalat);
  },
  menuAkun: function (anchor) {
    var me = Sesi.me;
    Pop.buka(anchor, '<div style="padding:10px 12px"><b>' + esc(me.nama) + '</b><br><small class="redup">' + esc(me.email) + ' · ' + esc(me.peranLabel) + '</small></div><hr>' +
      '<button data-pilih="segar">' + ikon('refresh-cw') + 'Segarkan data</button>' + (PWA.prompt ? '<button data-pilih="pasang">' + ikon('smartphone') + 'Pasang aplikasi</button>' : '') +
      '<button data-pilih="keluar">' + ikon('log-out') + 'Keluar</button><hr><div class="kecil redup" style="padding:4px 12px">Versi ' + esc(Sesi.boot.versi) + (API.lastMs ? ' · server ' + API.lastMs + ' ms' : '') + '</div>',
      { kanan: true, lebar: 280, pilih: Shell.pilihAkun });
  },
  pilihAkun: function (v) { if (v === 'keluar') Shell.keluar(); if (v === 'pasang') PWA.pasang(); if (v === 'segar') { Data.hapusSemua(); Sesi.muatBoot().then(function () { Shell.siap = false; Router.tampilkan(); toast('Data diperbarui', '', 'ok', 1800); }).catch(tampilGalat); } },
  keluar: function () { Sesi.hapus(); location.hash = '#/' + portalAwal(); Router.tampilkan(); }
};

/* Polling adaptif notifikasi lonceng: hanya saat tab terlihat; 60 dtk aktif, 180 dtk diam */
var Notif = {
  t: null, aktifTerakhir: Date.now(),
  mulai: function () { Notif.henti(); Notif.cek(); ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, Notif.gerak, { passive: true }); }); },
  gerak: function () { Notif.aktifTerakhir = Date.now(); },
  henti: function () { clearTimeout(Notif.t); },
  cek: function () {
    clearTimeout(Notif.t);
    var jadwal = function () { Notif.t = setTimeout(Notif.cek, Date.now() - Notif.aktifTerakhir > 120000 ? 180000 : 60000); };
    if (document.hidden || !Sesi.token) return jadwal();
    Q('notif.inapp', {}, { ttl: 55000 }).then(function (n) { var t = $('.lonceng .titik'); if (t) t.hidden = !(n && n.n); }).catch(function () { }).then(jadwal);
  }
};
document.addEventListener('visibilitychange', function () { if (!document.hidden && Shell.siap) Notif.cek(); });

/* ============================================================ KOMPONEN: tabel dengan cari, filter, urut, halaman, ekspor */
function Tabel(ctx, o) {
  var st = hst(ctx.id + ':' + o.id, { q: '', urut: o.urutAwal || null, arah: 1, hal: 1, f: {} }), per = o.per || 10;
  var saring = function () {
    var q = st.q.toLowerCase(), b = o.baris.filter(function (r) {
      if (q && (o.cari ? o.cari(r) : JSON.stringify(r)).toLowerCase().indexOf(q) < 0) return false;
      return (o.filter || []).every(function (f) { var v = st.f[f.k]; return !v || f.fn(r, v); });
    });
    if (st.urut) { var kol = o.kolom.filter(function (k) { return k.k === st.urut; })[0]; if (kol) { var nil = kol.nilai || function (r) { return r[kol.k]; }; b = b.slice().sort(function (x, y) { var a = nil(x), c = nil(y); a = a === null || a === undefined ? -Infinity : a; c = c === null || c === undefined ? -Infinity : c; return (typeof a === 'number' && typeof c === 'number' ? a - c : String(a).localeCompare(String(c), 'id', { numeric: true })) * st.arah; }); } }
    return b;
  };
  var isi = function () {
    var b = saring(), maks = Math.max(1, Math.ceil(b.length / per)); st.hal = Math.min(st.hal, maks);
    var potong = o.semua ? b : b.slice((st.hal - 1) * per, st.hal * per), awal = (st.hal - 1) * per;
    var h = '<div class="tbl-wrap ' + (o.kartu ? 'tanpa-bingkai-hp' : '') + '"><table class="tbl ' + (o.kartu ? 'tbl-kartu' : '') + ' ' + (o.kelas || '') + '"><thead><tr>' +
      o.kolom.map(function (k) { return '<th class="' + (k.cls || '') + (k.urut !== false && !o.tanpaUrut ? ' urut' : '') + '" data-urut="' + k.k + '">' + esc(k.label) + (k.urut !== false && !o.tanpaUrut ? ikon(st.urut === k.k ? (st.arah > 0 ? 'arrow-up' : 'arrow-down') : 'arrow-up-down') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (potong.length ? potong.map(function (r, i) { return '<tr class="' + (o.klik ? 'klik' : '') + (o.pilih && o.pilih(r) ? ' pilih' : '') + '" data-i="' + o.baris.indexOf(r) + '">' + o.kolom.map(function (k) { return '<td class="' + (k.cls || '') + ' ' + (k.kc || '') + '"' + (k.lbl ? ' data-l="' + esc(k.lbl) + '"' : '') + '>' + (k.render ? k.render(r, awal + i) : esc(r[k.k])) + '</td>'; }).join('') + '</tr>'; }).join('')
        : '<tr><td colspan="' + o.kolom.length + '"><div class="kosong" style="padding:28px">' + (o.kosong || 'Tidak ada data yang cocok.') + '</div></td></tr>') + '</tbody></table></div>';
    if (!o.semua && b.length > per) {
      var tombol = [], mulaiH = Math.max(1, Math.min(st.hal - 2, maks - 4));
      for (var p = mulaiH; p <= Math.min(maks, mulaiH + 4); p++) tombol.push('<button data-hal="' + p + '" class="' + (p === st.hal ? 'aktif' : '') + '">' + p + '</button>');
      h += '<div class="halaman"><span>Menampilkan ' + (awal + 1) + '–' + Math.min(b.length, awal + per) + ' dari ' + b.length + ' ' + (o.satuan || 'baris') + '</span><span class="tombol"><button data-hal="' + (st.hal - 1) + '"' + (st.hal < 2 ? ' disabled' : '') + '>Sebelumnya</button>' + tombol.join('') + '<button data-hal="' + (st.hal + 1) + '"' + (st.hal >= maks ? ' disabled' : '') + '>Berikutnya</button></span></div>';
    } else if (o.info !== false) h += '<div class="halaman"><span>' + b.length + ' ' + (o.satuan || 'baris') + '</span></div>';
    return h;
  };
  var wid = 'tb-' + o.id;
  var gambar = function () { var w = ctx.el.querySelector('[data-tabel="' + wid + '"]'); if (w) w.innerHTML = isi(); };
  ctx.on('click', '[data-tabel="' + wid + '"] th.urut', function (th) { var k = th.getAttribute('data-urut'); if (st.urut === k) st.arah = -st.arah; else { st.urut = k; st.arah = 1; } gambar(); });
  ctx.on('click', '[data-tabel="' + wid + '"] [data-hal]', function (b) { st.hal = +b.getAttribute('data-hal'); gambar(); });
  if (o.klik) ctx.on('click', '[data-tabel="' + wid + '"] tbody tr[data-i]', function (tr, e) { if (e.target.closest('button, a, input')) return; o.klik(o.baris[+tr.getAttribute('data-i')], tr); });
  ctx.on('input', '[data-cari="' + wid + '"]', debounce(function (inp) { st.q = inp.value; st.hal = 1; gambar(); }, 120));
  ctx.on('change', '[data-filter-t="' + wid + '"]', function (s) { st.f[s.getAttribute('data-k')] = s.value; st.hal = 1; gambar(); });
  if (o.ekspor) {
    ctx.on('click', '[data-ekspor="' + wid + '"]', function (b) {
      var data = saring(), kol = o.ekspor.kolom, jenis = b.getAttribute('data-jenis');
      var baris = data.map(function (r, i) { return kol.map(function (k) { return k.nilai(r, i); }); });
      if (jenis === 'xlsx') Xlsx.unduh(o.ekspor.nama + '.xlsx', [{ nama: o.ekspor.lembar || 'Data', kolom: kol.map(function (k) { return k.label; }), baris: baris }]);
      else Cetak.tabel(o.ekspor.judul || o.ekspor.nama, kol.map(function (k) { return k.label; }), baris);
    });
  }
  var alat = o.alat === false ? '' : '<div class="tbl-alat">' + (o.alatKiri || '') +
    (o.cari !== false ? '<label class="cari">' + ikon('search') + '<span class="sr">Cari</span><input class="input" data-cari="' + wid + '" placeholder="' + esc(o.placeholder || 'Cari nama atau NIS…') + '" value="' + esc(st.q) + '"></label>' : '') +
    (o.filter || []).map(function (f) { return '<select class="select" style="width:auto;min-width:160px" data-filter-t="' + wid + '" data-k="' + f.k + '" aria-label="' + esc(f.label) + '"><option value="">' + esc(f.label) + '</option>' + f.opsi.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (st.f[f.k] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; }).join('') +
    (o.ekspor && !o.eksporLuar ? '<button class="btn kecil hijau-muda" data-ekspor="' + wid + '" data-jenis="xlsx">' + ikon('file-spreadsheet', 'k') + ' Unduh Excel</button><button class="btn kecil merah-muda" data-ekspor="' + wid + '" data-jenis="pdf">' + ikon('file-down', 'k') + ' Unduh PDF</button>' : '') + (o.alatKanan || '') + '</div>';
  return alat + '<div data-tabel="' + wid + '">' + isi() + '</div>';
}

function tombolEkspor(id) { var w = 'tb-' + id; return '<button class="btn kecil hijau-muda" data-ekspor="' + w + '" data-jenis="xlsx">' + ikon('file-spreadsheet', 'k') + ' Unduh Excel</button><button class="btn kecil merah-muda" data-ekspor="' + w + '" data-jenis="pdf">' + ikon('file-down', 'k') + ' Unduh PDF</button>'; }

/* ============================================================ GRAFIK GARIS SVG (tanpa pustaka) */
function grafikGaris(data, o) {
  o = o || {};
  var titik = data.filter(function (d) { return d.nilai !== null && d.nilai !== undefined; });
  var W = o.lebar || 640, H = o.tinggi || 240, pl = o.ringkas ? 12 : 44, pr = 26, pt = 30, pb = 34;
  var vals = titik.map(function (d) { return d.nilai; }), lo = Math.min.apply(null, vals.concat([o.min === undefined ? 70 : o.min])), hi = 100;
  lo = Math.max(0, Math.floor((lo - (lo < 70 ? 5 : 0)) / 5) * 5);
  var dalam = o.ringkas ? 26 : 34;
  var x = function (i) { return pl + dalam + (data.length < 2 ? (W - pl - pr - 2 * dalam) / 2 : i * (W - pl - pr - 2 * dalam) / (data.length - 1)); };
  var y = function (v) { return pt + (hi - v) * (H - pt - pb) / (hi - lo); };
  var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik perkembangan nilai') + '"><defs><linearGradient id="gr' + (o.id || 'a') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F7BD6" stop-opacity=".22"/><stop offset="1" stop-color="#2F7BD6" stop-opacity="0"/></linearGradient></defs>';
  var langkah = (hi - lo) / 5 <= 5 ? 5 : 10;
  if (!o.ringkas) for (var v = lo; v <= hi; v += langkah) s += '<line class="grid" x1="' + pl + '" x2="' + (W - pr + 8) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="sumbu" x="' + (pl - 10) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
  else s += '<line class="grid" x1="0" x2="' + W + '" y1="' + y(lo) + '" y2="' + y(lo) + '"/>';
  data.forEach(function (d, i) { s += '<text class="sumbu" x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle"' + (o.tebalAkhir && i === data.length - 1 ? ' style="font-weight:700;fill:#0F1E3D"' : '') + '>' + esc(d.label) + '</text>'; });
  var idx = data.map(function (d, i) { return d.nilai === null || d.nilai === undefined ? -1 : i; }).filter(function (i) { return i >= 0; });
  if (idx.length) {
    var p = idx.map(function (i) { return x(i) + ',' + y(data[i].nilai); }).join(' ');
    s += '<polygon points="' + x(idx[0]) + ',' + y(lo) + ' ' + p + ' ' + x(idx[idx.length - 1]) + ',' + y(lo) + '" fill="url(#gr' + (o.id || 'a') + ')"/><polyline class="garis" points="' + p + '"/>';
    idx.forEach(function (i, n) {
      var akhir = o.gelapAkhir && n === idx.length - 1, lbl = fmtR(data[i].nilai), lw = lbl.length * 7.4 + 14;
      s += '<g class="kap' + (akhir ? ' akhir' : '') + '"><rect x="' + (x(i) - lw / 2) + '" y="' + (y(data[i].nilai) - 31) + '" width="' + lw + '" height="20" rx="6"/><text x="' + x(i) + '" y="' + (y(data[i].nilai) - 17) + '" text-anchor="middle">' + lbl + '</text></g>';
      s += '<circle class="titik" cx="' + x(i) + '" cy="' + y(data[i].nilai) + '" r="' + (akhir ? 5.5 : 6) + '"' + (akhir ? ' style="fill:#1F5FAD"' : '') + '/>';
    });
  }
  return s + '</svg>';
}

/* ============================================================ PWA */
var PWA = {
  prompt: null,
  pasangSW: function () {
    if (!('serviceWorker' in navigator) || !/^https:|^http:\/\/localhost|^http:\/\/127\./.test(location.href) || CFG.NO_SW) return;
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
  },
  pasang: function () { if (!PWA.prompt) return; PWA.prompt.prompt(); PWA.prompt.userChoice.then(function () { PWA.prompt = null; }); }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; });

/* ============================================================ MULAI */
function mulaiApp() {
  Tema.terapkan();
  PWA.pasangSW();
  window.addEventListener('hashchange', function () { Pop.tutup(); Router.tampilkan(); });
  window.addEventListener('beforeunload', function (e) { if (window.__perubahanBelumTersimpan) { e.preventDefault(); e.returnValue = ''; } });
  var siapDemo = DEMO ? muatSkrip('js/demo/logika.js').then(function () { return muatSkrip('js/demo/adaptor.js'); }) : Promise.resolve();
  siapDemo.then(function () {
    var r = Router.urai();
    API.hangatkan('app');
    Sesi.pulihkan();
    if (r.id === 'o' || (Halaman[r.id] && Halaman[r.id].publik)) return Router.tampilkan();
    var bootLama = Sesi.token ? Sesi.bootTersimpan() : null;
    if (Sesi.token && bootLama) {                                            // F5 tanpa menunggu server
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.siap = false; Router.tampilkan({ diam: true }); }
      }).catch(function () { });
    } else if (Sesi.token) {
      $('#app').innerHTML = '<div style="display:grid;place-items:center;min-height:100vh"><div class="baris redup">' + ikon('loader-circle', 'putar') + ' Memuat…</div></div>';
      Sesi.muatBoot().then(function () { Data.pulihkanSesi(); Router.tampilkan(); }, function (e) { if (e.code !== 'AUTH_REQUIRED') { Router.tampilkan(); tampilGalat(e, 'Gagal memuat'); } });
    } else Router.tampilkan();
  }).catch(function (e) { $('#app').innerHTML = '<div class="verif"><div class="status no">' + esc(e.message) + '</div></div>'; });
}
