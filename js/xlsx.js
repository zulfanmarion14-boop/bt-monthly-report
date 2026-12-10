/* xlsx.js — Tulis & baca Excel (.xlsx) tanpa pustaka luar, plus CSV.
 * Tulis: ZIP "stored" + CRC32. Baca: ZIP + DecompressionStream('deflate-raw') + DOMParser. */
'use strict';
var Xlsx = (function () {
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  function xe(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function zip(files) {
    var bagian = [], pusat = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = typeof f.isi === 'string' ? enc.encode(f.isi) : f.isi, c = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true);
      bagian.push(new Uint8Array(h.buffer), nama, data);
      var p = new DataView(new ArrayBuffer(46));
      p.setUint32(0, 0x02014b50, true); p.setUint16(4, 20, true); p.setUint16(6, 20, true); p.setUint16(8, 0x0800, true);
      p.setUint32(16, c, true); p.setUint32(20, data.length, true); p.setUint32(24, data.length, true); p.setUint16(28, nama.length, true); p.setUint32(42, off, true);
      pusat.push(new Uint8Array(p.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
    return new Blob(bagian.concat(pusat, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  /* Satu lembar. Opsional: judul (baris di atas tabel, digabung selebar tabel), kaki (baris ringkasan tebal),
   * tanda (baris teks di bawah, mis. tanda tangan), garis (bingkai sel data), lebar (lebar kolom manual). */
  function lembar(s) {
    var judul = s.judul || [], kaki = s.kaki || [], tanda = s.tanda || [], nKol = s.kolom.length, baris = [];
    judul.forEach(function (t, i) { baris.push({ sel: [t], gaya: i === 0 ? 2 : 3, gabung: true }); });
    if (judul.length) baris.push({ sel: [] });
    var hRow = baris.length + 1;
    baris.push({ sel: s.kolom, gaya: 1 });
    s.baris.forEach(function (r) { baris.push({ sel: r, gaya: s.garis ? 4 : 0 }); });
    kaki.forEach(function (r) { baris.push({ sel: r, gaya: 5 }); });
    if (tanda.length) baris.push({ sel: [] });
    tanda.forEach(function (r) { baris.push({ sel: r, gaya: 0 }); });
    var tabel = [s.kolom].concat(s.baris, kaki);
    var lebar = s.lebar || s.kolom.map(function (k, j) { return Math.min(60, Math.max(8, tabel.reduce(function (m, r) { return Math.max(m, String(r[j] === undefined || r[j] === null ? '' : r[j]).length); }, 0) + 2)); });
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="' + hRow + '" topLeftCell="A' + (hRow + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      lebar.map(function (w, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>';
    var gabung = [];
    baris.forEach(function (r, i) {
      x += '<row r="' + (i + 1) + '"' + (r.gaya === 2 ? ' ht="22" customHeight="1"' : '') + '>';
      r.sel.forEach(function (v, j) {
        var ref = kol(j) + (i + 1), st = r.gaya ? ' s="' + r.gaya + '"' : '';
        if (v === null || v === undefined || v === '') x += '<c r="' + ref + '"' + st + '/>';
        else if (typeof v === 'number' && isFinite(v)) x += '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>';
        else x += '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + xe(v) + '</t></is></c>';
      });
      if ((r.gaya === 4 || r.gaya === 5) && r.sel.length < nKol) for (var j = r.sel.length; j < nKol; j++) x += '<c r="' + kol(j) + (i + 1) + '" s="' + r.gaya + '"/>';
      x += '</row>';
      if (r.gabung && nKol > 1) gabung.push('A' + (i + 1) + ':' + kol(nKol - 1) + (i + 1));
    });
    x += '</sheetData>';
    if (gabung.length) x += '<mergeCells count="' + gabung.length + '">' + gabung.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>';
    if (s.landscape) x += '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>';
    return x + '</worksheet>';
  }
  function tulis(sheets) {
    var f = [
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        sheets.map(function (s, i) { return '<sheet name="' + xe(String(s.nama).slice(0, 31).replace(/[\\\/?*\[\]:]/g, ' ')) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0B2D5E"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF0F1E3D"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B2D5E"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EEFF"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFB9C3D1"/></left><right style="thin"><color rgb="FFB9C3D1"/></right><top style="thin"><color rgb="FFB9C3D1"/></top><bottom style="thin"><color rgb="FFB9C3D1"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf fontId="2" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf fontId="3" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf borderId="1" applyBorder="1"/><xf fontId="3" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
    ];
    sheets.forEach(function (s, i) { f.push({ nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: lembar(s) }); });
    return zip(f);
  }
  /* ---------- Baca ---------- */
  function inflate(u) {
    if (!window.DecompressionStream) return Promise.reject(new Error('Browser terlalu lama untuk membaca .xlsx. Simpan sebagai CSV lalu impor ulang.'));
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(u); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function unzip(buf) {
    var d = new DataView(buf), u = new Uint8Array(buf), e = -1;
    for (var i = u.length - 22; i >= Math.max(0, u.length - 66000); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Berkas bukan .xlsx yang valid.');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true), ent = {}, dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      var metode = d.getUint16(p + 10, true), uk = d.getUint32(p + 20, true), pn = d.getUint16(p + 28, true), pe = d.getUint16(p + 30, true), pk = d.getUint16(p + 32, true), lo = d.getUint32(p + 42, true);
      var nama = dec.decode(u.subarray(p + 46, p + 46 + pn)), mulai = lo + 30 + d.getUint16(lo + 26, true) + d.getUint16(lo + 28, true);
      ent[nama] = { metode: metode, data: u.subarray(mulai, mulai + uk) };
      p += 46 + pn + pe + pk;
    }
    return { ambil: function (nm) { var x = ent[nm]; if (!x) return Promise.resolve(null); return (x.metode === 8 ? inflate(x.data) : Promise.resolve(x.data)).then(function (b) { return new TextDecoder().decode(b); }); } };
  }
  function xml(s) { return new DOMParser().parseFromString(s, 'application/xml'); }
  function idxKol(ref) { var m = ref.match(/^[A-Z]+/)[0], n = 0; for (var i = 0; i < m.length; i++) n = n * 26 + m.charCodeAt(i) - 64; return n - 1; }
  function bacaXlsx(buf) {
    var z = unzip(buf);
    return Promise.all([z.ambil('xl/sharedStrings.xml'), z.ambil('xl/workbook.xml'), z.ambil('xl/_rels/workbook.xml.rels')]).then(function (r) {
      var ss = r[0] ? Array.prototype.map.call(xml(r[0]).getElementsByTagName('si'), function (si) { return Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''); }) : [];
      var target = 'xl/worksheets/sheet1.xml';
      try {
        var rid = xml(r[1]).getElementsByTagName('sheet')[0].getAttribute('r:id');
        var rel = Array.prototype.filter.call(xml(r[2]).getElementsByTagName('Relationship'), function (x) { return x.getAttribute('Id') === rid; })[0];
        if (rel) target = 'xl/' + rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '');
      } catch (e) { }
      return z.ambil(target).then(function (s) {
        if (!s) throw new Error('Lembar pertama tidak ditemukan.');
        var rows = [];
        Array.prototype.forEach.call(xml(s).getElementsByTagName('row'), function (row) {
          var ri = (+row.getAttribute('r') || rows.length + 1) - 1, out = rows[ri] = rows[ri] || [];
          Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
            var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = v ? v.textContent : '';
            if (t === 's') val = ss[+val] || ''; else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
            else if (t !== 'str' && val !== '' && !isNaN(val)) val = +val;
            out[idxKol(c.getAttribute('r'))] = val;
          });
        });
        for (var i = 0; i < rows.length; i++) rows[i] = rows[i] || [];
        return rows;
      });
    });
  }
  function bacaCsv(teks) {
    teks = teks.replace(/^﻿/, ''); var pem = (teks.split('\n')[0].match(/;/g) || []).length > (teks.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    var rows = [], row = [], sel = '', kutip = false;
    for (var i = 0; i < teks.length; i++) {
      var ch = teks[i];
      if (kutip) { if (ch === '"' && teks[i + 1] === '"') { sel += '"'; i++; } else if (ch === '"') kutip = false; else sel += ch; }
      else if (ch === '"') kutip = true; else if (ch === pem) { row.push(sel); sel = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && teks[i + 1] === '\n') i++; row.push(sel); rows.push(row); row = []; sel = ''; }
      else sel += ch;
    }
    if (sel || row.length) { row.push(sel); rows.push(row); }
    return rows.map(function (r) { return r.map(function (v) { v = v.trim(); return v !== '' && /^-?\d+([.,]\d+)?$/.test(v) && !/^0\d/.test(v) ? +v.replace(',', '.') : v; }); });
  }
  return {
    unduh: function (nama, sheets) { unduhBlob(tulis(sheets), nama); },
    baca: function (file) {
      return file.arrayBuffer().then(function (buf) {
        if (/\.csv$/i.test(file.name) || /text\/csv/.test(file.type)) return bacaCsv(new TextDecoder().decode(buf));
        return bacaXlsx(buf);
      }).then(function (rows) { return rows.filter(function (r) { return r.some(function (v) { return v !== '' && v !== null && v !== undefined; }); }); });
    },
    /* Ubah baris (header di baris pertama) menjadi objek, header dinormalkan huruf kecil tanpa spasi */
    objek: function (rows) {
      var h = (rows[0] || []).map(function (x) { return String(x || '').trim(); });
      return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i] === undefined ? '' : r[i]; }); return o; });
    }
  };
})();
