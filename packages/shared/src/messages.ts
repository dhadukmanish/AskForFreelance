/**
 * WhatsApp messages, built from the business profile (settings 'company').
 * Formats follow the samples the client sent (AM PHOTO STUDIO): booking confirmation and free dates.
 */
import { money } from './format';

export interface MsgProfile {
  name?: string;
  ownerName?: string;
  city?: string;
  phone?: string;
  workCategory?: string;
  tagline?: string;
  msgIcon?: string;
  equipmentTitle?: string;
  equipment?: string;
  bankName?: string;
  accountName?: string;
  accountNo?: string;
  ifsc?: string;
  branch?: string;
  upiId?: string;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const LINE = '━━━━━━━━━━━━━━';
const RULE = '______________________________';

/** yyyy-mm-dd → "09 Dec 2026" */
export const fmtLong = (iso?: string | null) => (iso ? `${iso.slice(8, 10)} ${MON[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : '');

const head = (p: MsgProfile) => {
  const icon = p.msgIcon ?? '📸';
  const n = (p.name || '').toUpperCase();
  return icon ? `${icon} ${n} ${icon}` : n;
};
const footer = (p: MsgProfile) => [(p.name || '').toUpperCase(), p.tagline].filter(Boolean).join('\n');
const equipmentBlock = (p: MsgProfile) => {
  const list = (p.equipment || '').split('\n').map((s) => s.replace(/^[\s*•-]+/, '').trim()).filter(Boolean);
  if (!list.length) return '';
  return `${p.equipmentTitle || '📷 CAMERA & EQUIPMENT'}\n\n${list.map((s) => `* ${s}`).join('\n')}\n\n${LINE}\n\n`;
};

export interface MsgBooking {
  bookingNo: string;
  partyName: string;
  partyCompany?: string;
  coupleName?: string;
  total: number;
  paid: number;
  balance: number;
  fromDate: string;
  status?: string;
  lines: { date?: string | null; event?: string; venue?: string; itemName?: string; qty: number; slot?: string }[];
}

const SLOT_EN: Record<string, string> = { Morning: 'Morning', Evening: 'Evening' };

/** Booking confirmation (enquiry: same layout, "received" wording). */
export function bookingMessage(p: MsgProfile, b: MsgBooking) {
  const dates = [...new Set(b.lines.map((l) => l.date || b.fromDate))].sort();
  const pad = ' '.repeat(16);
  const services = new Map<string, number>();
  for (const l of b.lines) {
    const k = `${l.itemName ?? ''}${l.slot ? ` (${SLOT_EN[l.slot] ?? l.slot})` : ''}`;
    // Same service on several dates counts once (× the most booked on one day), as in the studio's sample.
    services.set(k, Math.max(services.get(k) ?? 0, l.qty));
  }
  const events = b.lines.filter((l) => l.event || l.venue).map((l) => `  ・ ${fmtLong(l.date || b.fromDate)}${l.event ? ` – ${l.event}` : ''}${l.venue ? ` @ ${l.venue}` : ''}`);
  const enquiry = b.status === 'enquiry';
  const hold = b.status === 'hold';
  return [
    head(p),
    enquiry ? 'BOOKING ENQUIRY' : hold ? 'DATE ON HOLD' : 'BOOKING CONFIRMATION',
    '',
    `Dear ${b.partyName}`,
    b.partyCompany ? `Studio Name :- ${b.partyCompany}` : null,
    '',
    enquiry ? '📝 *Your Booking Enquiry Has Been Received!*' : hold ? '⏳ *Your Date Is On Hold For You!*' : '🎉 *Your Date Booking Has Been Successfully Confirmed!*',
    '',
    '*📋 BOOKING DETAILS*',
    '',
    `Booking ID :- ${b.bookingNo}`,
    b.coupleName ? `Couple :- ${b.coupleName}` : null,
    '',
    `Event Dates :- ${dates.map((d, i) => (i ? pad : '') + fmtLong(d)).join('\n')}`,
    '',
    events.length ? `Event Details :-\n${events.join('\n')}\n` : null,
    'Service Details :-',
    ...[...services].map(([n, q]) => `  ・ ${n} × ${q}`),
    RULE,
    '',
    '💰 *PAYMENT DETAILS*',
    '',
    `   Total Amount :- ${money(b.total)}`,
    `   Amount Received :- ${money(b.paid)}`,
    `*Outstanding Balance :- ${money(b.balance)}*`,
    '',
    RULE,
    '',
    'We appreciate your trust in our services and look forward to being a part of your special occasion.',
    '',
    'Warm Regards,',
    `Team ${(p.name || '').toUpperCase()}`,
    '',
    p.tagline || null,
  ]
    .filter((x) => x !== null)
    .join('\n');
}

/** "Your data is delivered" message for the party. */
export function dataDeliveredMessage(p: MsgProfile, b: { partyName: string; coupleName?: string; bookingNo: string; dates: string[]; dataSize?: string }) {
  return [
    head(p),
    '📦 *DATA DELIVERED*',
    '',
    `Dear ${b.partyName},`,
    '',
    '✅ *Your photos / videos have been delivered!*',
    '',
    LINE,
    `Booking ID :- ${b.bookingNo}`,
    b.coupleName ? `Couple :- ${b.coupleName}` : null,
    b.dates.length ? `Event Date :- ${b.dates.map((d) => fmtLong(d)).join(', ')}` : null,
    b.dataSize ? `Data Size :- *${b.dataSize}*` : null,
    LINE,
    '',
    'Please check everything and keep a backup copy safely.',
    'Thank you for choosing us — it was a pleasure to be part of your special day! 🙏',
    '',
    'Warm Regards,',
    `Team ${(p.name || '').toUpperCase()}`,
    '',
    p.tagline || null,
  ]
    .filter((x) => x !== null)
    .join('\n');
}

/** Free dates grouped by month: "DECEMBER – 2026\n15, 16, 17". */
export function freeDatesMessage(p: MsgProfile, dates: string[]) {
  const by = new Map<string, string[]>();
  for (const d of [...dates].sort()) {
    const k = d.slice(0, 7);
    by.set(k, [...(by.get(k) ?? []), d.slice(8, 10)]);
  }
  const months = [...by].map(([k, ds]) => `${MONTH[Number(k.slice(5)) - 1]} – ${k.slice(0, 4)}\n${ds.join(', ')}`).join('\n\n');
  const who = [p.ownerName && `Name :- ${p.ownerName}`, p.city && `Location :- ${p.city}`, p.phone && `Contact :- ${p.phone}`].filter(Boolean).join('\n');
  return [
    head(p),
    '*_Free Date Availability_*',
    '',
    LINE,
    '',
    who ? `👤 PHOTOGRAPHER DETAILS\n\n${who}\n` : null,
    p.workCategory ? `🎥 WORK CATEGORY\n*${p.workCategory}*\n\n${LINE}\n` : who ? `${LINE}\n` : null,
    '📅 *AVAILABLE DATES*',
    '',
    months || '—',
    '',
    LINE,
    '',
    equipmentBlock(p) + '✅ ALL ABOVE DATES ARE OPEN FOR BOOKING.',
    '',
    `📲 For date confirmation & booking inquiries, please contact ${(p.name || '').toUpperCase()}.${p.phone ? ` (${p.phone})` : ''}`,
    '',
    footer(p),
  ]
    .filter((x) => x !== null)
    .join('\n');
}

/** Bank & UPI details from the business profile. */
export function bankMessage(p: MsgProfile) {
  const rows = [
    p.accountName && `Account Name :- ${p.accountName}`,
    p.bankName && `Bank :- ${p.bankName}`,
    p.accountNo && `A/c No :- ${p.accountNo}`,
    p.ifsc && `IFSC :- ${p.ifsc}`,
    p.branch && `Branch :- ${p.branch}`,
    p.upiId && `UPI :- ${p.upiId}`,
  ].filter(Boolean);
  return [head(p), '🏦 *BANK DETAILS*', '', LINE, '', ...rows, '', LINE, '', footer(p)].join('\n');
}

/** UPI pay link with the amount filled (opens the payer's UPI app). */
export function upiLink(p: MsgProfile, amount: number, note = '') {
  if (!p.upiId) return '';
  const q: [string, string][] = [['pa', p.upiId], ['pn', p.accountName || p.name || ''], ['am', (Math.round(amount * 100) / 100).toFixed(2)], ['cu', 'INR']];
  if (note) q.push(['tn', note.slice(0, 50)]);
  return `upi://pay?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

/** Pending balance reminder (QR image is shared separately). */
export function pendingMessage(p: MsgProfile, partyName: string, balance: number) {
  return [
    head(p),
    '*PAYMENT REMINDER*',
    '',
    `Dear ${partyName}`,
    '',
    `*Outstanding Balance :- ${money(balance)}*`,
    '',
    p.upiId ? `UPI :- ${p.upiId}\n(Scan the QR to pay)` : null,
    p.accountNo ? `\nBank :- ${p.bankName ?? ''}\nA/c No :- ${p.accountNo}\nIFSC :- ${p.ifsc ?? ''}` : null,
    '',
    'Thank you.',
    footer(p),
  ]
    .filter((x) => x !== null)
    .join('\n');
}
