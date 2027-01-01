/*
  Word files, without any library. No DOM, so it can be tested with `node --test`.
  - readDocx: text and pictures from a .docx. A picture's place is marked [[Bild 1]].
  - makeDocx: a .docx from the blocks in sitter.js. `images` is Map(key -> { bytes, w, h }), JPEG only.
  A .docx is a zip of XML files. Reading needs DecompressionStream, which browsers have since 2023.
*/
const enc = new TextEncoder(), dec = new TextDecoder();

// ---------- reading ----------
const MAX_OUT = 60e6; // a small zip can unpack to something enormous
async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), files = new Map();
  let end = bytes.length - 22; while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('zip');
  let p = v.getUint32(end + 16, true), total = 0;
  for (let n = v.getUint16(end + 10, true); n > 0 && v.getUint32(p, true) === 0x02014b50; n--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nl)), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = bytes.subarray(from, from + size);
    files.set(name, async () => {
      if (method === 0) return raw;
      if (method !== 8) throw new Error('zip');
      const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = [];
      for (let x = await r.read(); !x.done; x = await r.read()) { total += x.value.length; if (total > MAX_OUT) throw new Error('too_big'); out.push(x.value); }
      return new Uint8Array(await new Blob(out).arrayBuffer());
    });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return files;
}
const unxml = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (m, h, d, n) => (n ? { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()] : String.fromCodePoint(Math.min(0x10ffff, h ? parseInt(h, 16) : Number(d)))));
// Returns { text, images: [{ bytes, type }] }.
export async function readDocx(bytes) {
  const files = await unzip(bytes), get = async (n) => (files.has(n) ? dec.decode(await files.get(n)()) : '');
  const xml = await get('word/document.xml'), rels = {}, images = [], seen = {};
  if (!xml) throw new Error('docx');
  for (const m of (await get('word/_rels/document.xml.rels')).matchAll(/<Relationship\b[^>]*>/g)) { const id = /\bId="([^"]*)"/.exec(m[0]), to = /\bTarget="([^"]*)"/.exec(m[0]); if (id && to) rels[id[1]] = unxml(to[1]); }
  let text = '';
  // mc:Fallback repeats what mc:Choice already says.
  for (const m of xml.replace(/<mc:Fallback\b[\s\S]*?<\/mc:Fallback>/g, '').matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:(?:br|cr)\b[^>]*>|(<w:numPr>)|(<\/w:p>)|(<\/w:tr>)|<a:blip\b[^>]*r:embed="([^"]*)"|<v:imagedata\b[^>]*r:id="([^"]*)"/g)) {
    const pic = m[5] || m[6];
    if (m[1] !== undefined) text += unxml(m[1]);
    else if (m[2]) text += '- ';
    else if (m[3]) text += '\n';
    else if (m[4]) text += '\n';
    else if (pic) {
      const path = rels[pic] && ('word/' + rels[pic]).replace(/^word\/\//, '').replace(/^word\/\.\.\//, ''), type = /\.(jpe?g|png|gif|bmp|webp)$/i.exec(path || '');
      if (!type || !files.has(path)) continue;
      if (!seen[path]) { images.push({ bytes: await files.get(path)(), type: 'image/' + type[1].toLowerCase().replace('jpg', 'jpeg') }); seen[path] = images.length; }
      text += '[[Bild ' + seen[path] + ']]';
    } else text += m[0].startsWith('<w:tab') ? '\t' : '\n';
  }
  return { text: text.replace(/\n{3,}/g, '\n\n').trim(), images };
}

// The photos inside a PDF: JPEG files lie there as they are. Others are still seen by Claude in the document itself.
export function pdfImages(bytes) {
  const s = new TextDecoder('latin1').decode(bytes), out = [];
  if (/\/Encrypt\b/.test(s)) return out;
  for (const m of s.matchAll(/<<(?:[^<>]|<<[^<>]*>>|<[^<>]*>)*>>\s*stream\r?\n/g)) {
    const d = m[0], n = (k) => Number((new RegExp('/' + k + '\\s+(\\d+)').exec(d) || [])[1]);
    if (!/\/Subtype\s*\/Image\b/.test(d) || !/\/Filter\s*(?:\/DCTDecode\b|\[\s*\/DCTDecode\s*\])/.test(d) || n('Width') < 150 || n('Height') < 150) continue;
    const from = m.index + d.length, end = s.indexOf('endstream', from);
    if (end > from && bytes[from] === 0xff && bytes[from + 1] === 0xd8) out.push({ bytes: bytes.slice(from, end), type: 'image/jpeg' });
  }
  return out;
}

// ---------- writing ----------
const TABLE = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
function crc(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function zip(files) {
  const out = [], dir = []; let at = 0;
  const head = (sig, size, set) => { const b = new Uint8Array(size), v = new DataView(b.buffer); v.setUint32(0, sig, true); set(v); return b; };
  files.forEach(([name, data]) => {
    const n = enc.encode(name), b = typeof data === 'string' ? enc.encode(data) : data, c = crc(b), from = at;
    const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true); };
    out.push(head(0x04034b50, 30, (v) => common(v, 4)), n, b); at += 30 + n.length + b.length;
    dir.push(head(0x02014b50, 46, (v) => { v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, from, true); }), n);
  });
  const size = dir.reduce((m, b) => m + b.length, 0);
  out.push(...dir, head(0x06054b50, 22, (v) => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); }));
  return new Blob(out, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
// Characters XML does not allow would make Word refuse the whole file.
// eslint-disable-next-line no-control-regex
const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const run = (t, pr = '') => '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
const para = (inner, style = '', extra = '') => '<w:p><w:pPr>' + (style ? '<w:pStyle w:val="' + style + '"/>' : '') + extra + '</w:pPr>' + inner + '</w:p>';
const lines = (text, pr = '') => String(text).split('\n').map((l) => { const b = /^\s*[-•*]\s+(.*)$/.exec(l); return b ? para(run('•\t' + b[1], pr), '', '<w:tabs><w:tab w:val="left" w:pos="284"/></w:tabs><w:ind w:left="284" w:hanging="284"/>') : para(run(l, pr)); }).join('');
const NONE = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
const borders = (on, color = 'D8D0C4') => '<w:tblBorders>' + NONE.map((k) => '<w:' + k + ' w:val="' + (on.includes(k) ? 'single' : 'nil') + '" w:sz="4" w:space="0" w:color="' + color + '"/>').join('') + '</w:tblBorders>';
const table = (cols, rows, border) => '<w:tbl><w:tblPr><w:tblW w:w="' + cols.reduce((a, b) => a + b, 0) + '" w:type="dxa"/>' + border + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + cols.map((c) => '<w:gridCol w:w="' + c + '"/>').join('') + '</w:tblGrid>' +
  rows.map((r) => '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + r.map((c, i) => '<w:tc><w:tcPr><w:tcW w:w="' + cols[i] + '" w:type="dxa"/></w:tcPr>' + c + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>' + para('', 'Gap');
const WIDTH = 9860; // twentieths of a point between the margins of an A4 page

export function makeDocx(blocks, images, { title, footer }) {
  const media = [], rels = []; let n = 0;
  const picture = (key, caption, maxW, maxH) => {
    const im = images.get(key); if (!im) return '';
    const k = Math.min(maxW / im.w, maxH / im.h), cx = Math.round(im.w * k * 12700), cy = Math.round(im.h * k * 12700), id = ++n;
    media.push(['word/media/image' + id + '.jpeg', im.bytes]); rels.push('<Relationship Id="img' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image' + id + '.jpeg"/>');
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Bild ' + id + '" descr="' + x(caption) + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="Bild ' + id + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  const body = blocks.map((b) => {
    if (b.t === 'title') return para(run(b.text), 'Title') + (b.sub ? para(run(b.sub), 'Soft') : '');
    if (b.t === 'h') return para(run(b.text), 'Heading1');
    if (b.t === 'h3') return para(run(b.text), 'Heading2');
    if (b.t === 'p') return lines(b.text);
    if (b.t === 'note') return table([WIDTH], [[lines(b.text, '<w:b/>')]], borders(NONE.slice(0, 4), 'A84B2F'));
    if (b.t === 'rows') { const a = b.wide ? 3400 : 2900; return table([a, WIDTH - a], b.rows.map((r) => [String(r[0]).split('\n').map((l, i) => para(run(l, i ? '<w:color w:val="6B6257"/>' : '<w:b/>'))).join(''), lines(r[1])]), borders(['insideH'])); }
    if (b.t === 'page') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (b.t === 'sign') return para(run('Fullmakt'), 'Heading2') + para(run(b.text), '', '<w:keepNext/>') + para(run('Datum: ____________________    Telefon: ____________________'), '', '<w:keepNext/><w:spacing w:before="280"/>') + para(run('Namnteckning: ________________________________________'), '', '<w:keepNext/><w:spacing w:before="280"/>') + para(run('Namnförtydligande: ____________________________________'), '', '<w:spacing w:before="280"/>');
    if (b.t === 'imgs') {
      const per = b.small ? 1 : Math.min(3, b.items.length), w = Math.floor(WIDTH / (b.small ? 4 : Math.max(2, per))), out = [];
      for (let i = 0; i < b.items.length; i += per) out.push(Array.from({ length: per }, (_, j) => { const it = b.items[i + j]; if (!it) return para(''); return para(picture(it.id || it.data, it.caption, w / 20 - 10, b.small ? 110 : 190) || run('Bilden saknas', '<w:i/>'), '', '<w:keepNext/>') + (it.caption ? para(run(it.caption), 'Soft') : ''); }));
      return table(Array(per).fill(w), out, borders([]));
    }
    return '';
  }).join('');
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', DOC = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const style = (id, name, ppr, rpr) => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/>' + (id === 'Gap' ? '' : '<w:next w:val="Normal"/><w:qFormat/>') + '<w:pPr>' + ppr + '</w:pPr><w:rPr>' + rpr + '</w:rPr></w:style>';
  const field = (f) => '<w:fldSimple w:instr=" ' + f + ' "><w:r><w:t>1</w:t></w:r></w:fldSimple>';
  return zip([
    ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="' + DOC + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + DOC + 'styles+xml"/><Override PartName="/word/footer1.xml" ContentType="' + DOC + 'footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="' + REL + 'officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
    ['docProps/core.xml', XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + x(title) + '</dc:title><dc:language>sv-SE</dc:language></cp:coreProperties>'],
    ['word/document.xml', XML + '<w:document ' + NS + '><w:body>' + body + '<w:sectPr><w:footerReference w:type="default" r:id="foot"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="560" w:footer="560" w:gutter="0"/></w:sectPr></w:body></w:document>'],
    ['word/_rels/document.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="' + REL + 'styles" Target="styles.xml"/><Relationship Id="foot" Type="' + REL + 'footer" Target="footer1.xml"/>' + rels.join('') + '</Relationships>'],
    ['word/footer1.xml', XML + '<w:ftr ' + NS + '>' + para(run(footer + '   Sida ') + field('PAGE') + run(' av ') + field('NUMPAGES'), 'Soft') + '</w:ftr>'],
    ['word/styles.xml', XML + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/><w:lang w:val="sv-SE"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      style('Title', 'Title', '<w:spacing w:after="40"/>', '<w:b/><w:sz w:val="44"/>') + style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="280" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="A84B2F"/><w:sz w:val="30"/>') + style('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="160" w:after="40"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="24"/>') + style('Soft', 'Soft', '', '<w:color w:val="6B6257"/><w:sz w:val="19"/>') + style('Gap', 'Gap', '<w:spacing w:after="0" w:line="120" w:lineRule="exact"/>', '<w:sz w:val="8"/>') + '</w:styles>'],
    ...media
  ]);
}
