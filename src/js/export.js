/* ---------------------------------------------------------------------------
   Export: Excel, backup file, and printing.

   Otzaria has no API for saving a file into the user's Downloads folder -
   fs.writeFile (0.9.97) writes into the plugin's own private workspace - so
   saving happens the way a WebView allows: build the bytes in memory and hand
   them to the browser as a blob download. Otzaria's PluginDownloadHandler
   answers WebView2 downloads with handled:true, which suppresses its own
   download panel *without cancelling the download*, so the file still lands in
   the user's Downloads folder. That is host behaviour, not documented API: if
   it ever changes, download() below still returns true - there is nothing to
   read back - and the "saved" toast would be wrong.

   The .xlsx is written directly rather than through a library, because plugins
   cannot load anything from a CDN and a real workbook is only a store-only ZIP
   around a handful of XML parts. Writing it properly avoids handing the user an
   .xls that makes Excel complain the extension doesn't match the contents.
--------------------------------------------------------------------------- */

'use strict';

var Exporter = (function () {

  // ------------------------------------------------------------------ zip
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(str) { return new TextEncoder().encode(str); }

  /** Store-only ZIP (no compression) - simple, and xlsx does not require deflate. */
  function zip(files) {
    var parts = [], central = [], offset = 0;

    function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
    function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

    for (var i = 0; i < files.length; i++) {
      var nameBytes = utf8(files[i].name);
      var data = files[i].data;
      var crc = crc32(data);

      // Bit 11 marks the filename as UTF-8, which Hebrew sheet names need.
      // The timestamp is 1980-01-01 00:00 (DOS date 0x0021): a zero date is
      // "month 0, day 0", which strict readers reject.
      var local = [].concat(
        u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x0021),
        u32(crc), u32(data.length), u32(data.length),
        u16(nameBytes.length), u16(0)
      );
      parts.push(new Uint8Array(local), nameBytes, data);

      central.push(new Uint8Array([].concat(
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x0021),
        u32(crc), u32(data.length), u32(data.length),
        u16(nameBytes.length), u16(0), u16(0), u16(0), u16(0), u32(0),
        u32(offset)
      )), nameBytes);

      offset += local.length + nameBytes.length + data.length;
    }

    var centralSize = 0;
    for (var c = 0; c < central.length; c++) centralSize += central[c].length;

    var end = new Uint8Array([].concat(
      u32(0x06054b50), u16(0), u16(0),
      u16(files.length), u16(files.length),
      u32(centralSize), u32(offset), u16(0)
    ));

    var all = parts.concat(central, [end]);
    var total = 0, k;
    for (k = 0; k < all.length; k++) total += all[k].length;
    var buf = new Uint8Array(total), pos = 0;
    for (k = 0; k < all.length; k++) { buf.set(all[k], pos); pos += all[k].length; }
    return buf;
  }

  // ----------------------------------------------------------------- xlsx
  function xmlEscape(s) {
    return String(s == null ? '' : s)
      // Control characters other than tab, newline and return are not legal in
      // XML 1.0 at all, escaped or not. A note pasted from Word can carry one,
      // and Excel then declares the whole workbook corrupt.
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function colName(n) {
    var s = '';
    n = n + 1;
    while (n > 0) {
      var r = (n - 1) % 26;
      s = String.fromCharCode(65 + r) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function sheetXml(rows) {
    var out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><sheetData>';
    for (var r = 0; r < rows.length; r++) {
      out += '<row r="' + (r + 1) + '">';
      for (var c = 0; c < rows[r].length; c++) {
        var v = rows[r][c];
        if (v === null || v === undefined || v === '') continue;
        var ref = colName(c) + (r + 1);
        if (typeof v === 'number' && isFinite(v)) {
          out += '<c r="' + ref + '"><v>' + v + '</v></c>';
        } else {
          out += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' +
                 xmlEscape(v) + '</t></is></c>';
        }
      }
      out += '</row>';
    }
    return out + '</sheetData></worksheet>';
  }

  /** `sheets` is [{ name, rows }]; returns xlsx bytes. */
  function buildXlsx(sheets) {
    var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
    var wbSheets = '', wbRels = '';
    for (var i = 0; i < sheets.length; i++) {
      var n = i + 1;
      types += '<Override PartName="/xl/worksheets/sheet' + n + '.xml" ' +
               'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      wbSheets += '<sheet name="' + xmlEscape(sheets[i].name) + '" sheetId="' + n + '" r:id="rId' + n + '"/>';
      wbRels += '<Relationship Id="rId' + n + '" ' +
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" ' +
        'Target="worksheets/sheet' + n + '.xml"/>';
    }
    types += '</Types>';

    var files = [
      { name: '[Content_Types].xml', data: utf8(types) },
      { name: '_rels/.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>') },
      { name: 'xl/workbook.xml', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets>' + wbSheets + '</sheets></workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        wbRels + '</Relationships>') }
    ];
    for (var j = 0; j < sheets.length; j++) {
      files.push({ name: 'xl/worksheets/sheet' + (j + 1) + '.xml', data: utf8(sheetXml(sheets[j].rows)) });
    }
    return zip(files);
  }

  // ------------------------------------------------------------- delivery
  /**
   * Hand bytes to the user as a download.
   * Returns false when the WebView refuses, so callers can offer a fallback
   * rather than leaving the user staring at a button that did nothing.
   */
  function download(filename, bytes, mime) {
    try {
      var blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 4000);
      return true;
    } catch (err) {
      return false;
    }
  }

  function downloadText(filename, text, mime) {
    return download(filename, utf8(text), (mime || 'text/plain') + ';charset=utf-8');
  }

  return {
    buildXlsx: buildXlsx,
    download: download,
    downloadText: downloadText,
    crc32: crc32,
    zip: zip
  };
})();
