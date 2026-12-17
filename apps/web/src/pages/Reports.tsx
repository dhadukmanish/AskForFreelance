import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, QrCode } from 'lucide-react';
import { fmtDate, pendingMessage } from '@aff/shared';
import { api, qs } from '@/lib/api';
import { MODE_LABEL, partyColor, useCompany, useParties, waLink, type Booking, type Party, type Payment } from '@/lib/hooks';
import { Empty, Loading, Money, PageHeader, SearchBox, Tabs } from '@/components/ui';
import { DateInput } from '@/components/DateInput';
import { UpiQrModal } from '@/components/UpiQr';
import { downloadCsv } from '@/lib/files';

type Tab = 'booked' | 'received' | 'pending';

/** Dashboard figures in detail: what was booked, what was received, and party-wise pending (with QR). */
export default function Reports() {
  const [sp, setSp] = useSearchParams();
  const tab = (['booked', 'received', 'pending'].includes(sp.get('tab') ?? '') ? sp.get('tab') : 'pending') as Tab;
  const [s, setS] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const needle = s.trim().toLowerCase();
  const has = (...xs: (string | null | undefined)[]) => !needle || xs.join(' ').toLowerCase().includes(needle);

  return (
    <div className="space-y-3">
      <PageHeader title="રિપોર્ટ" />
      <Tabs<Tab>
        value={tab}
        onChange={(t) => setSp({ tab: t }, { replace: true })}
        tabs={[
          { value: 'booked', label: 'બુકિંગ રકમ' },
          { value: 'received', label: 'મળેલ' },
          { value: 'pending', label: 'બાકી (પાર્ટી પ્રમાણે)' },
        ]}
      />
      <div className="grid gap-2 sm:grid-cols-[1fr_150px_150px]">
        <SearchBox value={s} onChange={setS} placeholder="પાર્ટીનું નામ / મોબાઇલ શોધો…" />
        {tab !== 'pending' && (
          <>
            <DateInput value={from} onChange={setFrom} placeholder="તારીખથી" />
            <DateInput value={to} min={from || undefined} onChange={setTo} placeholder="તારીખ સુધી" />
          </>
        )}
      </div>
      {tab === 'booked' && <Booked from={from} to={to} has={has} />}
      {tab === 'received' && <Received from={from} to={to} has={has} />}
      {tab === 'pending' && <Pending has={has} />}
    </div>
  );
}

type Has = (...xs: (string | null | undefined)[]) => boolean;

function Booked({ from, to, has }: { from: string; to: string; has: Has }) {
  const q = useQuery({ queryKey: ['bookings', 'report', from, to], queryFn: () => api.get<Booking[]>(`/api/bookings${qs({ status: 'confirmed,done', from: from || undefined, to: to || undefined })}`) });
  if (q.isLoading) return <Loading />;
  const rows = (q.data ?? []).filter((b) => has(b.partyName, b.partyMobile, b.bookingNo));
  const sum = (k: 'total' | 'paid' | 'balance') => rows.reduce((a, b) => a + b[k], 0);
  return (
    <div className="card">
      <div className="grid grid-cols-3 gap-2 border-b border-line px-4 py-3 text-sm">
        <div><div className="text-xs text-slate-500">કુલ</div><Money v={sum('total')} className="font-bold" /></div>
        <div><div className="text-xs text-slate-500">મળ્યા</div><Money v={sum('paid')} className="font-bold text-[#0E700E]" /></div>
        <div><div className="text-xs text-slate-500">બાકી</div><Money v={sum('balance')} className="font-bold text-[#B10E1C]" /></div>
      </div>
      {rows.length ? rows.map((b) => (
        <Link key={b.id} to={`/bookings/${b.id}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 hover:bg-slate-50">
          <span className="w-1 self-stretch rounded" style={{ background: partyColor(b.partyColor) }} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{b.partyName}</div>
            <div className="truncate text-xs text-slate-500">{b.bookingNo} · {fmtDate(b.fromDate)}{b.toDate !== b.fromDate && ` – ${fmtDate(b.toDate)}`}</div>
          </div>
          <div className="text-right text-sm">
            <Money v={b.total} className="font-semibold" />
            <div className="text-[11px] text-[#B10E1C]">{b.balance > 0 ? <>બાકી <Money v={b.balance} /></> : <span className="text-[#0E700E]">ચૂકવ્યું</span>}</div>
          </div>
        </Link>
      )) : <Empty title="કોઈ બુકિંગ નથી" />}
      {rows.length > 0 && (
        <div className="px-4 py-2 text-right">
          <button className="text-xs font-semibold text-brand-700" onClick={() => downloadCsv('booking-report.csv', (rows.map((b) => ({ ...b, from: fmtDate(b.fromDate), to: fmtDate(b.toDate) })) as unknown as Record<string, unknown>[]), [{ key: 'bookingNo', label: 'Booking' }, { key: 'partyName', label: 'Party' }, { key: 'from', label: 'From' }, { key: 'to', label: 'To' }, { key: 'total', label: 'Total' }, { key: 'paid', label: 'Paid' }, { key: 'balance', label: 'Balance' }])}>CSV ડાઉનલોડ</button>
        </div>
      )}
    </div>
  );
}

function Received({ from, to, has }: { from: string; to: string; has: Has }) {
  const q = useQuery({ queryKey: ['payments', 'report', from, to], queryFn: () => api.get<Payment[]>(`/api/payments${qs({ from: from || undefined, to: to || undefined })}`) });
  if (q.isLoading) return <Loading />;
  const rows = (q.data ?? []).filter((p) => has(p.partyName, p.bookingNo, p.note));
  return (
    <div className="card">
      <div className="border-b border-line px-4 py-3 text-sm">
        <div className="text-xs text-slate-500">કુલ મળેલ ({rows.length})</div>
        <Money v={rows.reduce((a, p) => a + p.amount, 0)} className="text-lg font-bold text-[#0E700E]" />
      </div>
      {rows.length ? rows.map((p) => (
        <Link key={p.id} to={`/parties/${p.partyId}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 hover:bg-slate-50">
          <div className="w-20 shrink-0 text-xs text-slate-500">{fmtDate(p.payDate)}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{p.partyName}</div>
            <div className="truncate text-xs text-slate-500">{MODE_LABEL[p.mode] ?? p.mode}{p.bookingNo && ` · ${p.bookingNo}`}{p.note && ` · ${p.note}`}</div>
          </div>
          <Money v={p.amount} className="font-semibold text-[#0E700E]" />
        </Link>
      )) : <Empty title="કોઈ પેમેન્ટ નથી" />}
    </div>
  );
}

function Pending({ has }: { has: Has }) {
  const parties = useParties(true);
  const company = useCompany();
  const [qr, setQr] = useState<Party | null>(null);
  if (parties.isLoading) return <Loading />;
  const rows = (parties.data ?? []).filter((p) => (p.balance ?? 0) > 0 && has(p.name, p.mobile, p.company, p.city)).sort((a, b) => (b.balance ?? 0) - (a.balance ?? 0));
  const total = rows.reduce((a, p) => a + (p.balance ?? 0), 0);
  return (
    <div className="card">
      <div className="flex items-end justify-between border-b border-line px-4 py-3 text-sm">
        <div>
          <div className="text-xs text-slate-500">કુલ બાકી · {rows.length} પાર્ટી</div>
          <Money v={total} className="text-lg font-bold text-[#B10E1C]" />
        </div>
        {rows.length > 0 && <button className="text-xs font-semibold text-brand-700" onClick={() => downloadCsv('pending-report.csv', rows as unknown as Record<string, unknown>[], [{ key: 'name', label: 'Party' }, { key: 'mobile', label: 'Mobile' }, { key: 'billed', label: 'Billed' }, { key: 'paid', label: 'Paid' }, { key: 'balance', label: 'Pending' }])}>CSV ડાઉનલોડ</button>}
      </div>
      {rows.length ? rows.map((p) => (
        <div key={p.id} className="flex items-center gap-2 border-b border-line px-4 py-2.5 last:border-0">
          <span className="w-1 self-stretch rounded" style={{ background: partyColor(p.color) }} />
          <Link to={`/parties/${p.id}`} className="min-w-0 flex-1">
            <div className="truncate font-semibold">{p.name}</div>
            <div className="truncate text-xs text-slate-500">કુલ <Money v={p.billed} /> · મળ્યા <Money v={p.paid} />{p.mobile && ` · ${p.mobile}`}</div>
          </Link>
          <Money v={p.balance} className="font-bold text-[#B10E1C]" />
          <button className="btn-ghost px-2" aria-label={`${p.name} નો QR`} title="QR" onClick={() => setQr(p)}><QrCode className="h-5 w-5" /></button>
          <a className="btn-ghost px-2 text-[#128C4A]" aria-label={`${p.name} ને WhatsApp`} title="WhatsApp" target="_blank" rel="noreferrer"
            href={waLink(p.whatsapp || p.mobile, pendingMessage(company.data ?? {}, p.name, p.balance ?? 0))}><MessageCircle className="h-5 w-5" /></a>
        </div>
      )) : <Empty title="કોઈ બાકી નથી" />}
      <UpiQrModal open={!!qr} onClose={() => setQr(null)} partyName={qr?.name ?? ''} mobile={qr?.whatsapp || qr?.mobile} amount={qr?.balance ?? 0} />
    </div>
  );
}
