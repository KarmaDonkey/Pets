/*
  A PDF from the blocks in sitter.js, with jsPDF in vendor/. The same arguments as makeDocx.
  A4, and only the fonts every PDF reader has, so the file is small and prints anywhere.
*/
import { jsPDF } from './vendor/jspdf-4.2.1.mjs';

const W = 595.28, H = 841.89, M = 51, IN = W - 2 * M, BOTTOM = H - 58;
const INK = '#2B241C', SOFT = '#6B6257', ACCENT = '#A84B2F', LINE = '#D8D0C4';
// The built-in fonts only have Western characters. Others would come out as rubbish.
const EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const clean = (s) => [...String(s).normalize('NFC').replace(/[\u2009\u202f\u2007]/g, ' ').replace(/[\u2010\u2011]/g, '-').replace(/→/g, '->').replace(/\t/g, '    ').replace(/[\ufe0f\u200b-\u200d\ufeff]/g, '')]
  .map((c) => (c.codePointAt(0) < 127 && c >= ' ') || (c >= '\u00a0' && c <= '\u00ff') || EXTRA.includes(c) ? c : c === '\n' ? c : /\p{Extended_Pictographic}/u.test(c) || c < ' ' ? '' : '?').join('');

export function makePdf(blocks, images, { title, footer }) {
  const d = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  d.setProperties({ title }); d.setLanguage('sv-SE');
  let y = M;
  const font = (size, bold, color = INK) => { d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); d.setTextColor(color); };
  const room = (h) => { if (y + h > BOTTOM && y > M) { d.addPage(); y = M; } };
  // Text as lines { s, x, b }, where a line starting with "- " hangs beside its bullet.
  const wrap = (text, width, size, bold) => {
    font(size, bold);
    return clean(text).split('\n').flatMap((l) => {
      const b = /^\s*[-•*]\s+(.*)$/.exec(l), x = b ? 12 : 0;
      return d.splitTextToSize(b ? b[1] : l, width - x).map((s, i) => ({ s, x, b: !!b && !i }));
    });
  };
  const write = (ls, x, size, bold, color) => ls.forEach((l) => {
    const h = size * 1.38; room(h); font(size, bold, color);
    if (l.b) d.text('•', x, y + size);
    d.text(l.s, x + l.x, y + size); y += h;
  });
  const height = (ls, size) => ls.length * size * 1.38;

  blocks.forEach((b, i) => {
    if (b.t === 'page') { if (y > M) { d.addPage(); y = M; } }
    else if (b.t === 'title') { write(wrap(b.text, IN, 23, true), M, 23, true); if (b.sub) write(wrap(b.sub, IN, 11), M, 11, false, SOFT); y += 8; }
    else if (b.t === 'h' || b.t === 'h3') {
      // A heading never stands last on a page. With pictures next, they need more room.
      const next = blocks[i + 1] || {}; y += b.t === 'h' ? 12 : 6;
      room(next.t === 'imgs' ? (next.small ? 150 : 230) : next.t === 'note' ? 110 : 62);
      write(wrap(b.text, IN, b.t === 'h' ? 15 : 12, true), M, b.t === 'h' ? 15 : 12, true, b.t === 'h' ? ACCENT : INK); y += 3;
    } else if (b.t === 'p') { write(wrap(b.text, IN, 11), M, 11); y += 5; }
    else if (b.t === 'note') {
      const ls = wrap(b.text, IN - 24, 11, true), h = height(ls, 11) + 18; room(h);
      d.setDrawColor(ACCENT); d.setLineWidth(1.2); d.roundedRect(M, y, IN, h, 5, 5, 'S'); y += 7; write(ls, M + 12, 11, true); y += 16;
    } else if (b.t === 'rows') {
      const a = b.wide ? 170 : 145;
      b.rows.forEach((r, j) => {
        const [head, ...sub] = String(r[0]).split('\n'), left = wrap(head, a - 12, 10.5, true), under = sub.length ? wrap(sub.join('\n'), a - 12, 9.5) : [], right = wrap(r[1], IN - a, 11);
        const h = Math.max(height(left, 10.5) + height(under, 9.5), height(right, 11)) + 8;
        room(Math.min(h, 300));
        if (j) { d.setDrawColor(LINE); d.setLineWidth(0.6); d.line(M, y, M + IN, y); }
        y += 4; const top = y, page = d.getNumberOfPages();
        write(left, M, 10.5, true); write(under, M, 9.5, false, SOFT); const leftEnd = y;
        y = top; write(right, M + a, 11);
        if (d.getNumberOfPages() === page) y = Math.max(y, leftEnd);
        y += 4;
      });
      y += 6;
    } else if (b.t === 'imgs') {
      const per = b.small ? 1 : Math.min(3, b.items.length), w = (b.small ? 110 : IN / Math.max(2, per)) - 10, maxH = b.small ? 110 : 190;
      for (let k = 0; k < b.items.length; k += per) {
        const row = b.items.slice(k, k + per).map((it) => { const im = images.get(it.id || it.data), s = im ? Math.min(w / im.w, maxH / im.h) : 0; return { im, iw: im ? im.w * s : 0, ih: im ? im.h * s : 14, cap: wrap(im ? it.caption : 'Bilden saknas. ' + it.caption, w, 9.5) }; });
        const tall = Math.max(...row.map((r) => r.ih)), h = tall + Math.max(...row.map((r) => height(r.cap, 9.5))) + 12;
        room(h); const top = y;
        row.forEach((r, c) => { const x = M + c * (w + 10); if (r.im) d.addImage(r.im.bytes, 'JPEG', x, top, r.iw, r.ih, undefined, 'NONE'); y = top + r.ih + 3; write(r.cap, x, 9.5, false, SOFT); });
        y = top + h;
      }
    } else if (b.t === 'sign') {
      const ls = wrap(b.text, IN, 11); y += 6; room(height(ls, 11) + 130);
      write(wrap('Fullmakt', IN, 12, true), M, 12, true); y += 2; write(ls, M, 11); y += 30;
      const line = (t, x, w) => { d.setDrawColor(INK); d.setLineWidth(0.6); d.line(x, y, x + w, y); font(9, false, SOFT); d.text(t, x, y + 11); };
      line('Datum', M, 150); line('Telefon', M + 190, 190); y += 42; line('Namnteckning', M, 220); line('Namnförtydligande', M + 240, 220); y += 24;
    }
  });
  const n = d.getNumberOfPages();
  for (let p = 1; p <= n; p++) { d.setPage(p); font(9, false, SOFT); d.text(clean(footer), M, H - 30); d.text('Sida ' + p + ' av ' + n, W - M, H - 30, { align: 'right' }); }
  return d.output('blob');
}
