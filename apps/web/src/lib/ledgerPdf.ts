import { fmtDate, money, todayIST } from '@aff/shared';
import { C, H, M, W, grad, jpegPdf, loadImg, rr, toJpeg, txt } from './quotePdf';

/** Party ledger (statement of account) → colourful A4 PDF, same look as the quotation. */
type Company = Record<string, any>;
export interface LedgerDoc {
  party: { name: string; mobile?: string; whatsapp?: string; city?: string; company?: string };
  billed: number;
  paid: number;
  balance: number;
  rows: { type: 'booking' | 'payment'; date: string; ref: string; note: string; debit: number; credit: number; balance: number }[];
}

/** Draw the statement pages (used for the on-screen preview and the PDF). */
export async function drawLedger(d: LedgerDoc, co: Company): Promise<HTMLCanvasElement[]> {
  await document.fonts?.ready;
  const logo = await loadImg(co.logo || '');
  const pages: HTMLCanvasElement[] = [];
  let g!: CanvasRenderingContext2D;
  let y = 0;
  const bottom = H - 130;
  const today = todayIST();

  const page = (first: boolean) => {
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    pages.push(cv);
    g = cv.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    const hh = first ? 250 : 140;
    g.fillStyle = grad(g, 0, 0, W, hh, '#0F766E', '#4F46E5');
    g.fillRect(0, 0, W, hh);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.beginPath(); g.arc(W - 110, 30, 160, 0, Math.PI * 2); g.fill();
    let x = M;
    if (logo && first) {
      rr(g, M, 50, 140, 140, 22, '#fff');
      const s = Math.min(116 / logo.width, 116 / logo.height);
      g.drawImage(logo, M + 70 - (logo.width * s) / 2, 120 - (logo.height * s) / 2, logo.width * s, logo.height * s);
      x = M + 170;
    }
    txt(g, (co.name || 'Your Business').toUpperCase(), x, first ? 104 : 76, first ? 48 : 36, '#fff', 700, 'left', 560);
    if (first) {
      const contact = [co.phone && `📞 ${co.phone}`, co.email && `✉ ${co.email}`].filter(Boolean).join('    ');
      if (contact) txt(g, contact, x, 150, 23, 'rgba(255,255,255,0.9)', 400, 'left', 580);
      const addr = [co.address, co.city].filter(Boolean).join(', ');
      if (addr) txt(g, addr, x, 188, 21, 'rgba(255,255,255,0.82)', 400, 'left', 580);
    }
    txt(g, 'STATEMENT', W - M, first ? 104 : 76, first ? 56 : 36, '#fff', 800, 'right');
    txt(g, 'of account', W - M, first ? 144 : 112, 24, 'rgba(255,255,255,0.9)', 600, 'right');
    if (first) txt(g, `As on ${fmtDate(today)}`, W - M, 184, 22, 'rgba(255,255,255,0.88)', 400, 'right');
    y = hh + 46;
  };
  const cols = [
    { k: 'DATE', x: M + 22, a: 'left' as CanvasTextAlign },
    { k: 'PARTICULARS', x: M + 190, a: 'left' as CanvasTextAlign },
    { k: 'BOOKED', x: M + 760, a: 'right' as CanvasTextAlign },
    { k: 'RECEIVED', x: M + 930, a: 'right' as CanvasTextAlign },
    { k: 'BALANCE', x: W - M - 22, a: 'right' as CanvasTextAlign },
  ];
  const head = () => {
    rr(g, M, y, W - 2 * M, 62, 14, grad(g, M, y, W - 2 * M, 62, '#134E4A', '#312E81'));
    for (const c of cols) txt(g, c.k, c.x, y + 41, 20, '#fff', 700, c.a);
    y += 72;
  };

  page(true);
  // party card + summary tiles
  rr(g, M, y, 520, 200, 18, '#F0FDFA');
  rr(g, M, y, 10, 200, 5, '#0D9488');
  txt(g, 'STATEMENT FOR', M + 32, y + 44, 20, '#0F766E', 800);
  txt(g, d.party.name, M + 32, y + 96, 36, C.ink, 700, 'left', 460);
  const sub = [d.party.company, d.party.city].filter(Boolean).join(' · ');
  if (sub) txt(g, sub, M + 32, y + 134, 22, C.text, 400, 'left', 460);
  if (d.party.whatsapp || d.party.mobile) txt(g, `📞 ${d.party.whatsapp || d.party.mobile}`, M + 32, y + 172, 22, C.text);
  const tiles: [string, number, string, string][] = [
    ['TOTAL BOOKED', d.billed, '#4F46E5', '#7C3AED'],
    ['RECEIVED', d.paid, '#059669', '#0D9488'],
    ['BALANCE DUE', d.balance, d.balance > 0 ? '#DC2626' : '#059669', d.balance > 0 ? '#F97316' : '#10B981'],
  ];
  const tw = (W - 2 * M - 560) / 1;
  tiles.forEach(([l, v, c1, c2], i) => {
    const ty = y + i * 70;
    rr(g, M + 560, ty, tw, 60, 14, grad(g, M + 560, ty, tw, 60, c1, c2));
    txt(g, l, M + 584, ty + 39, 19, 'rgba(255,255,255,0.92)', 700);
    txt(g, money(v), W - M - 22, ty + 41, 28, '#fff', 800, 'right');
  });
  y += 240;

  head();
  d.rows.forEach((r, i) => {
    if (y + 60 > bottom) {
      page(false);
      head();
    }
    if (i % 2) rr(g, M, y - 4, W - 2 * M, 56, 10, C.zebra);
    const yy = y + 33;
    const pay = r.type === 'payment';
    txt(g, fmtDate(r.date), cols[0].x, yy, 22, C.text);
    rr(g, cols[1].x, yy - 22, 12, 12, 6, pay ? '#10B981' : '#6366F1');
    txt(g, [r.ref, r.note].filter(Boolean).join(' · ') || (pay ? 'Payment' : 'Booking'), cols[1].x + 22, yy, 22, C.ink, 600, 'left', 410);
    txt(g, r.debit ? money(r.debit) : '—', cols[2].x, yy, 22, r.debit ? C.ink : C.mute, 600, 'right');
    txt(g, r.credit ? money(r.credit) : '—', cols[3].x, yy, 22, r.credit ? '#059669' : C.mute, 600, 'right');
    txt(g, money(r.balance), cols[4].x, yy, 22, r.balance > 0 ? '#B91C1C' : C.ink, 700, 'right');
    y += 56;
  });
  if (!d.rows.length) {
    txt(g, 'No entries yet', W / 2, y + 40, 24, C.mute, 600, 'center');
    y += 70;
  }
  g.fillStyle = C.line;
  g.fillRect(M, y + 4, W - 2 * M, 2);
  y += 30;

  // closing balance + payment details
  const bank = [co.bankName && `Bank: ${co.bankName}`, co.accountName && `A/c name: ${co.accountName}`, co.accountNo && `A/c no: ${co.accountNo}`, co.ifsc && `IFSC: ${co.ifsc}`, co.upiId && `UPI: ${co.upiId}`].filter(Boolean) as string[];
  const blockH = Math.max(110, bank.length ? bank.length * 36 + 76 : 0);
  if (y + blockH > bottom) page(false);
  const bx = W - M - 470;
  rr(g, bx, y, 470, 100, 18, grad(g, bx, y, 470, 100, d.balance > 0 ? '#DC2626' : '#059669', d.balance > 0 ? '#F97316' : '#0D9488'));
  txt(g, d.balance > 0 ? 'AMOUNT DUE' : d.balance < 0 ? 'ADVANCE WITH US' : 'ALL CLEAR', bx + 28, y + 60, 24, '#fff', 800);
  txt(g, money(Math.abs(d.balance)), W - M - 28, y + 64, 36, '#fff', 800, 'right');
  if (bank.length) {
    const bw = W - 2 * M - 500;
    rr(g, M, y, bw, bank.length * 36 + 70, 16, '#F0FDF4');
    txt(g, 'PAYMENT DETAILS', M + 24, y + 40, 20, '#059669', 800);
    bank.forEach((b, i) => txt(g, b, M + 24, y + 82 + i * 36, 22, C.text, 400, 'left', bw - 48));
  }

  pages.forEach((cv, i) => {
    const c = cv.getContext('2d')!;
    c.fillStyle = grad(c, 0, H - 90, W, 90, '#0F766E', '#4F46E5');
    c.fillRect(0, H - 90, W, 90);
    txt(c, co.tagline || 'Thank you for your business!', M, H - 38, 22, '#fff', 600, 'left', W - 2 * M - 180);
    txt(c, `Page ${i + 1} / ${pages.length}`, W - M, H - 38, 20, 'rgba(255,255,255,0.85)', 400, 'right');
  });
  return pages;
}

export async function ledgerPdf(d: LedgerDoc, co: Company) {
  const pages = await drawLedger(d, co);
  return jpegPdf(await Promise.all(pages.map(toJpeg)), W, H);
}
