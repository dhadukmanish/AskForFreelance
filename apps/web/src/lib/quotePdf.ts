import { fmtDate, money, quotationTotal, type QuotationInput } from '@aff/shared';

/**
 * Quotation → colourful A4 PDF, drawn on a canvas (so Gujarati names and ₹ render with the
 * app's own fonts) and wrapped as JPEG pages in a tiny hand-written PDF. No library needed.
 */
type Company = Record<string, any>;
export type QuoteDoc = QuotationInput & { quoteNo: string };

export const W = 1240; // A4 at 150 dpi
export const H = 1754;
export const M = 70;
const FONT = "'Segoe UI', 'Noto Sans Gujarati', 'Noto Sans', Arial, sans-serif";
export const C = { a: '#4F46E5', b: '#7C3AED', ink: '#1E1B4B', text: '#334155', mute: '#64748B', line: '#E2E8F0', zebra: '#F8FAFC', soft: '#F5F3FF', ok1: '#059669', ok2: '#0D9488' };

const font = (g: CanvasRenderingContext2D, px: number, weight = 400) => (g.font = `${weight} ${px}px ${FONT}`);
export function grad(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c1 = C.a, c2 = C.b) {
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, c1);
  gr.addColorStop(1, c2);
  return gr;
}
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y);
  g.arcTo(x + w, y, x + w, y + h, q);
  g.arcTo(x + w, y + h, x, y + h, q);
  g.arcTo(x, y + h, x, y, q);
  g.arcTo(x, y, x + w, y, q);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
export function txt(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string, weight = 400, align: CanvasTextAlign = 'left', maxW?: number) {
  font(g, px, weight);
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  let t = s;
  if (maxW) while (t.length > 1 && g.measureText(t).width > maxW) t = t.slice(0, -2) + '…';
  g.fillText(t, x, y);
}
function wrap(g: CanvasRenderingContext2D, s: string, px: number, maxW: number) {
  font(g, px);
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (g.measureText(tryLine).width > maxW && line) {
        out.push(line);
        line = word;
      } else line = tryLine;
    }
    out.push(line);
  }
  return out;
}
export const loadImg = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    if (!src) return res(null);
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });

/** Draw every page; returns the canvases. */
export async function drawQuotation(q: QuoteDoc, co: Company): Promise<HTMLCanvasElement[]> {
  await document.fonts?.ready;
  const logo = await loadImg(co.logo || '');
  const pages: HTMLCanvasElement[] = [];
  let g!: CanvasRenderingContext2D;
  let y = 0;
  const bottom = H - 130; // space kept for the footer

  const newPage = (first: boolean) => {
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    pages.push(cv);
    g = cv.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    const hh = first ? 280 : 150;
    g.fillStyle = grad(g, 0, 0, W, hh);
    g.fillRect(0, 0, W, hh);
    // soft circles for depth
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.beginPath(); g.arc(W - 120, 40, 170, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(W - 330, hh + 10, 110, 0, Math.PI * 2); g.fill();
    let x = M;
    if (logo && first) {
      rr(g, M, 58, 150, 150, 24, '#fff');
      const s = Math.min(126 / logo.width, 126 / logo.height);
      g.drawImage(logo, M + 75 - (logo.width * s) / 2, 133 - (logo.height * s) / 2, logo.width * s, logo.height * s);
      x = M + 180;
    }
    txt(g, (co.name || 'Your Business').toUpperCase(), x, first ? 110 : 78, first ? 50 : 38, '#fff', 700, 'left', 560);
    if (first) {
      const sub = [co.ownerName, co.workCategory].filter(Boolean).join(' · ');
      if (sub) txt(g, sub, x, 152, 26, 'rgba(255,255,255,0.92)', 600, 'left', 560);
      const contact = [co.phone && `📞 ${co.phone}`, co.email && `✉ ${co.email}`].filter(Boolean).join('    ');
      if (contact) txt(g, contact, x, 194, 23, 'rgba(255,255,255,0.88)', 400, 'left', 580);
      const addr = [co.address, co.city].filter(Boolean).join(', ');
      if (addr) txt(g, addr, x, 230, 21, 'rgba(255,255,255,0.8)', 400, 'left', 580);
      if (co.gstin) txt(g, `GSTIN: ${co.gstin}`, x, 262, 20, 'rgba(255,255,255,0.8)', 600);
    }
    txt(g, 'QUOTATION', W - M, first ? 112 : 80, first ? 64 : 40, '#fff', 800, 'right');
    txt(g, `No. ${q.quoteNo}`, W - M, first ? 160 : 118, 26, '#fff', 600, 'right');
    if (first) {
      txt(g, `Date: ${fmtDate(q.quoteDate)}`, W - M, 198, 24, 'rgba(255,255,255,0.92)', 400, 'right');
      if (q.validTill) {
        rr(g, W - M - 300, 218, 300, 44, 22, 'rgba(255,255,255,0.18)');
        txt(g, `Valid till ${fmtDate(q.validTill)}`, W - M - 150, 248, 22, '#fff', 700, 'center');
      }
    }
    y = hh + 50;
  };
  const footer = (i: number, n: number) => {
    const c = pages[i].getContext('2d')!;
    g = c;
    g.fillStyle = grad(g, 0, H - 90, W, 90);
    g.fillRect(0, H - 90, W, 90);
    txt(g, co.tagline || 'Thank you for considering us — we look forward to working with you!', M, H - 38, 22, '#fff', 600, 'left', W - 2 * M - 160);
    txt(g, `Page ${i + 1} / ${n}`, W - M, H - 38, 20, 'rgba(255,255,255,0.85)', 400, 'right');
  };
  const need = (h: number) => {
    if (y + h > bottom) {
      newPage(false);
      return true;
    }
    return false;
  };

  newPage(true);

  // party + event cards
  const cw = (W - 2 * M - 30) / 2;
  const card = (x: number, title: string, rows: [string, number, number, string][]) => {
    rr(g, x, y, cw, 210, 18, C.soft);
    rr(g, x, y, 10, 210, 5, grad(g, x, y, 10, 210));
    txt(g, title, x + 34, y + 46, 20, C.a, 800);
    let yy = y + 96;
    for (const [s, px, w, col] of rows) {
      if (!s) continue;
      txt(g, s, x + 34, yy, px, col, w, 'left', cw - 60);
      yy += px + 16;
    }
  };
  const dates = [...new Set(q.lines.map((l) => l.date).filter(Boolean))].sort();
  card(M, 'QUOTATION FOR', [
    [q.partyName, 36, 700, C.ink],
    [q.coupleName ? `💑 ${q.coupleName}` : '', 24, 600, C.text],
    [q.mobile ? `📞 ${q.mobile}` : '', 24, 400, C.text],
  ]);
  card(M + cw + 30, 'EVENT DETAILS', [
    [dates.length ? (dates.length > 1 ? `${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])}` : fmtDate(dates[0])) : '—', 30, 700, C.ink],
    [dates.length > 1 ? `${dates.length} days` : '', 22, 600, C.mute],
    [q.venue ? `📍 ${q.venue}` : '', 24, 400, C.text],
  ]);
  y += 250;

  // table
  const cols = [
    { k: '#', x: M + 24, a: 'left' as CanvasTextAlign },
    { k: 'DATE', x: M + 80, a: 'left' as CanvasTextAlign },
    { k: 'EVENT', x: M + 250, a: 'left' as CanvasTextAlign },
    { k: 'SERVICE', x: M + 450, a: 'left' as CanvasTextAlign },
    { k: 'QTY', x: M + 790, a: 'right' as CanvasTextAlign },
    { k: 'RATE', x: M + 950, a: 'right' as CanvasTextAlign },
    { k: 'AMOUNT', x: W - M - 24, a: 'right' as CanvasTextAlign },
  ];
  const head = () => {
    rr(g, M, y, W - 2 * M, 64, 14, grad(g, M, y, W - 2 * M, 64, '#312E81', C.b));
    for (const c of cols) txt(g, c.k, c.x, y + 42, 20, '#fff', 700, c.a);
    y += 74;
  };
  head();
  q.lines.forEach((l, i) => {
    if (need(62)) head();
    if (i % 2) rr(g, M, y - 4, W - 2 * M, 58, 10, C.zebra);
    const yy = y + 34;
    txt(g, String(i + 1), cols[0].x, yy, 22, C.mute, 600);
    txt(g, l.date ? fmtDate(l.date) : '—', cols[1].x, yy, 22, C.text, 400);
    txt(g, l.event || '—', cols[2].x, yy, 22, C.text, 400, 'left', 185);
    txt(g, l.service, cols[3].x, yy, 23, C.ink, 700, 'left', 290);
    txt(g, String(l.qty), cols[4].x, yy, 22, C.text, 400, 'right');
    txt(g, money(l.rate), cols[5].x, yy, 22, C.text, 400, 'right');
    txt(g, money(l.qty * l.rate), cols[6].x, yy, 23, C.ink, 700, 'right');
    y += 58;
  });
  g.fillStyle = C.line;
  g.fillRect(M, y + 4, W - 2 * M, 2);
  y += 34;

  // totals (right) + payment details (left)
  const { sub, total } = quotationTotal(q);
  const bank = [co.bankName && `Bank: ${co.bankName}`, co.accountName && `A/c name: ${co.accountName}`, co.accountNo && `A/c no: ${co.accountNo}`, co.ifsc && `IFSC: ${co.ifsc}`, co.upiId && `UPI: ${co.upiId}`].filter(Boolean) as string[];
  const tRows = [['Sub total', sub], ...(q.extra ? [['Extra charges', q.extra]] : []), ...(q.discount ? [['Discount', -q.discount]] : [])] as [string, number][];
  const blockH = Math.max(tRows.length * 46 + 120, bank.length ? bank.length * 36 + 80 : 0);
  need(blockH + 20);
  const tx0 = W - M - 470;
  let ty = y;
  for (const [l, v] of tRows) {
    txt(g, l, tx0 + 20, ty + 30, 24, C.mute, 600);
    txt(g, (v < 0 ? '− ' : '') + money(Math.abs(v)), W - M - 20, ty + 30, 24, v < 0 ? '#DC2626' : C.ink, 700, 'right');
    ty += 46;
  }
  rr(g, tx0, ty + 6, 470, 92, 18, grad(g, tx0, ty, 470, 92, C.ok1, C.ok2));
  txt(g, 'GRAND TOTAL', tx0 + 28, ty + 62, 24, '#fff', 800);
  txt(g, money(total), W - M - 28, ty + 66, 38, '#fff', 800, 'right');
  if (bank.length) {
    const bw = W - 2 * M - 500;
    rr(g, M, y, bw, bank.length * 36 + 70, 16, '#F0FDF4');
    txt(g, 'PAYMENT DETAILS', M + 24, y + 40, 20, C.ok1, 800);
    bank.forEach((b, i) => txt(g, b, M + 24, y + 82 + i * 36, 22, C.text, 400, 'left', bw - 48));
  }
  y += blockH + 30;

  // terms / notes
  const terms = [q.notes, co.terms].filter(Boolean).join('\n');
  if (terms) {
    const lines = wrap(g, terms, 22, W - 2 * M - 60);
    let i = 0;
    while (i < lines.length) {
      need(120);
      const room = Math.max(1, Math.floor((bottom - y - 70) / 32));
      const part = lines.slice(i, i + room);
      rr(g, M, y, W - 2 * M, part.length * 32 + 70, 16, '#FFFBEB');
      rr(g, M, y, 10, part.length * 32 + 70, 5, '#F59E0B');
      txt(g, i ? 'TERMS & NOTES (contd.)' : 'TERMS & NOTES', M + 30, y + 40, 20, '#B45309', 800);
      part.forEach((l, k) => txt(g, l, M + 30, y + 80 + k * 32, 22, C.text));
      y += part.length * 32 + 90;
      i += part.length;
    }
  }

  // signature
  if (y + 150 > bottom) newPage(false);
  const sig = await loadImg(co.signature || '');
  if (sig) {
    const s = Math.min(240 / sig.width, 90 / sig.height);
    g.drawImage(sig, W - M - 240, y + 10, sig.width * s, sig.height * s);
  }
  g.fillStyle = C.line;
  g.fillRect(W - M - 300, y + 110, 300, 2);
  txt(g, `For ${(co.name || '').toUpperCase()}`, W - M, y + 142, 22, C.ink, 700, 'right', 400);

  pages.forEach((_, i) => footer(i, pages.length));
  return pages;
}

/** Minimal PDF: one JPEG per A4 page. */
export function jpegPdf(jpegs: Uint8Array[], w: number, h: number): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (b: Uint8Array | string) => {
    const u = typeof b === 'string' ? enc.encode(b) : b;
    parts.push(u);
    len += u.length;
  };
  const obj = (n: number, body: string | (Uint8Array | string)[]) => {
    offsets[n] = len;
    push(`${n} 0 obj\n`);
    if (typeof body === 'string') push(body);
    else body.forEach(push);
    push('\nendobj\n');
  };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const n = jpegs.length;
  const kids = jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  jpegs.forEach((j, i) => {
    const p = 3 + i * 3;
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${i} ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`);
    obj(p + 1, [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`, j, '\nendstream']);
    const content = `q 595.28 0 0 841.89 0 0 cm /Im${i} Do Q`;
    obj(p + 2, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  const xref = len;
  const total = 3 + n * 3;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(`${x}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

export const toJpeg = (cv: HTMLCanvasElement) =>
  new Promise<Uint8Array>((res, rej) => cv.toBlob(async (b) => (b ? res(new Uint8Array(await b.arrayBuffer())) : rej(new Error('PDF'))), 'image/jpeg', 0.9));

export async function quotationPdf(q: QuoteDoc, co: Company) {
  const pages = await drawQuotation(q, co);
  return jpegPdf(await Promise.all(pages.map(toJpeg)), W, H);
}
export const quotationFileName = (q: QuoteDoc) => `Quotation-${q.quoteNo}-${q.partyName.replace(/[^\w]+/g, '-').slice(0, 30)}.pdf`;
