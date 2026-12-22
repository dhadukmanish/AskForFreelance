import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, IndianRupee, Phone, Plus, Send, Wallet } from 'lucide-react';
import { addDays, addMonths, fmtDate, todayIST } from '@aff/shared';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/store';
import { Empty, Loading, Money, cx } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { StatusTag } from '@/components/StatusTag';
import { partyColor } from '@/lib/hooks';

interface Dash {
  monthEarned: number;
  monthBookings: number;
  outstanding: number;
  outstandingParties: number;
  todayCount: number;
  needsOnboarding: boolean;
  totalBooked: number;
  totalReceived: number;
  totalPending: number;
  upcoming: { id: string; no: string; fromDate: string; toDate: string; deliveryDate: string | null; status: string; total: number; partyName: string; venue: string; balance: number; partyMobile?: string; partyWhatsapp?: string; items?: { name: string; color: string }[] }[];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
type CalB = { id: string; status: string; partyName: string; color?: string; fromDate: string; toDate: string; deliveryDate: string | null; items: { date?: string | null }[] };

/** This month at a glance: booked days filled, inquiry / hold days marked. Tap a day → calendar. */
function MonthHeat() {
  const t = useT();
  const nav = useNavigate();
  const today = todayIST();
  const [m, setM] = useState(`${today.slice(0, 7)}-01`);
  const to = addDays(addMonths(m, 1), -1);
  const q = useQuery({ queryKey: ['calendar', m, to, ''], queryFn: () => api.get<{ bookings: CalB[]; offDays: { date: string }[] }>(`/api/calendar?from=${m}&to=${to}`) });
  const off = new Set((q.data?.offDays ?? []).map((o) => o.date));
  const onDay = (date: string) =>
    (q.data?.bookings ?? []).filter((b) => (b.deliveryDate ? b.deliveryDate === date : b.items.some((i) => (i.date ? i.date === date : b.fromDate <= date && b.toDate >= date))));
  const lead = new Date(`${m}T00:00:00Z`).getUTCDay();
  const days: (string | null)[] = [...Array(lead).fill(null)];
  for (let d = m; d <= to; d = addDays(d, 1)) days.push(d);
  const [y, mo] = m.split('-').map(Number);
  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">{t('Booking calendar')}</h2>
        <div className="flex items-center gap-1">
          <button className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Previous month" onClick={() => setM(addMonths(m, -1))}><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[96px] text-center text-sm font-bold">{MONTHS[mo - 1].slice(0, 3)} {y}</span>
          <button className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Next month" onClick={() => setM(addMonths(m, 1))}><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          if (!d) return <span key={`b${i}`} />;
          const list = onDay(d);
          const firm = list.find((b) => b.status === 'confirmed' || b.status === 'done');
          const soft = list.some((b) => b.status === 'enquiry' || b.status === 'hold');
          return (
            <button key={d} type="button" onClick={() => nav('/calendar')} title={list.map((b) => b.partyName).join(', ') || undefined}
              className={cx('relative flex h-9 items-center justify-center rounded-md text-sm font-medium transition sm:h-10',
                off.has(d) ? 'bg-slate-200 text-slate-500' : firm ? 'text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100',
                d === today && 'ring-2 ring-brand-600 ring-offset-1')}
              style={firm && !off.has(d) ? { background: partyColor(firm.color) } : undefined}>
              {Number(d.slice(8))}
              {soft && <span className={cx('absolute right-1 top-1 h-1.5 w-1.5 rounded-full', firm ? 'bg-white' : 'bg-orange-500')} />}
              {list.length > 1 && <span className="absolute bottom-0.5 text-[8px] leading-none opacity-80">{list.length}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />{t('Booked')}</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" />Inquiry / Hold</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />{t('Off day')}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const role = useAuth((s) => s.session?.user.role);
  const t = useT();
  const [tab, setTab] = useState<'confirmed' | 'enquiry' | 'hold'>('confirmed');
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dash>('/api/dashboard') });
  if (q.isLoading || !q.data) return <Loading />;
  const d = q.data;
  if (d.needsOnboarding && role === 'admin') return <Navigate to="/start" replace />;

  const cards = [
    { to: '/reports?tab=booked', label: t('Total booking'), v: d.totalBooked, sub: t('View details') + ' →', icon: <CalendarCheck className="h-5 w-5" />, cls: 'from-indigo-500 to-violet-500' },
    { to: '/reports?tab=received', label: t('Total received'), v: d.totalReceived, sub: t('View details') + ' →', icon: <Wallet className="h-5 w-5" />, cls: 'from-emerald-500 to-teal-500' },
    { to: '/reports?tab=pending', label: t('Total pending'), v: d.totalPending, sub: `${d.outstandingParties} ${t('parties')} · ${t('View details')} →`, icon: <IndianRupee className="h-5 w-5" />, cls: 'from-rose-500 to-orange-500' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c, i) => (
          <Link key={c.to} to={c.to} className={cx('relative overflow-hidden rounded-xl bg-gradient-to-br p-3.5 text-white shadow-fluent transition active:scale-[0.98] sm:p-4', c.cls, i === 2 && 'col-span-2 lg:col-span-1')}>
            <span className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/15" />
            <div className="flex items-center gap-2 text-[13px] font-medium text-white/90">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">{c.icon}</span>
              {c.label}
            </div>
            <div className="mt-2 text-xl font-bold sm:text-2xl"><Money v={c.v} /></div>
            <div className="mt-0.5 text-[11px] text-white/85">{c.sub}</div>
          </Link>
        ))}
        <Link to="/bookings/new" className="col-span-2 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50 p-4 font-semibold text-brand-700 hover:bg-brand-100 lg:col-span-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-pink-500 text-white"><Plus className="h-5 w-5" /></span> {t('New Booking')}
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthHeat />
        <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5">
            <div className="text-[11px] font-medium text-sky-700">{t('This month')}</div>
            <div className="font-bold text-sky-900"><Money v={d.monthEarned} /> <span className="text-xs font-medium">({d.monthBookings} {t('bookings')})</span></div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
            <div className="text-[11px] font-medium text-amber-700">{t('Running today')}</div>
            <div className="font-bold text-amber-900">{d.todayCount}</div>
          </div>
        </div>
  
        <Link to="/share" className="btn-wa w-full rounded-xl py-3 text-base">
          <Send className="h-5 w-5" /> {t('WhatsApp free dates')}
        </Link>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-gradient-to-r from-violet-50 to-pink-50 px-4 py-3">
          <h2 className="font-semibold">{t('Upcoming bookings')}</h2>
          <Link to="/calendar" className="text-sm font-semibold text-brand-700">{t('View calendar')}</Link>
        </div>
        <div className="flex gap-1.5 border-b border-line px-3 py-2 sm:px-4" role="tablist">
          {([['confirmed', t('Upcoming'), 'bg-indigo-600'], ['enquiry', 'Inq', 'bg-orange-500'], ['hold', 'Hold', 'bg-yellow-500']] as const).map(([k, label, on]) => {
            const n = d.upcoming.filter((b) => b.status === k).length;
            return (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={cx('flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition', tab === k ? `${on} text-white shadow-sm` : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>
                {label}
                <span className={cx('rounded-full px-1.5 text-[11px]', tab === k ? 'bg-white/25' : 'bg-white text-slate-500')}>{n}</span>
              </button>
            );
          })}
        </div>
        {d.upcoming.some((b) => b.status === tab) ? (
          d.upcoming.filter((b) => b.status === tab).slice(0, 10).map((b) => (
            <Link key={b.id} to={`/bookings/${b.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-3 last:border-0 hover:bg-slate-50 sm:flex-nowrap sm:px-4">
              <div className={cx('w-12 shrink-0 rounded-lg py-1 text-center text-white', b.status === 'enquiry' ? 'bg-gradient-to-b from-orange-400 to-pink-500' : b.status === 'hold' ? 'bg-gradient-to-b from-amber-400 to-yellow-500' : 'bg-gradient-to-b from-indigo-500 to-violet-500')}>
                <div className="text-lg font-bold leading-tight">{b.fromDate.slice(8)}</div>
                <div className="text-[10px]">{fmtDate(b.fromDate).slice(3)}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold uppercase"><StatusTag status={b.status} />{b.partyName}</div>
                <div className="truncate text-xs text-slate-500">
                  {b.no} · {fmtDate(b.fromDate)}{b.toDate !== b.fromDate ? ` – ${fmtDate(b.toDate)}` : ''}{b.venue ? ` · ${b.venue}` : ''}
                </div>
              </div>
              <div className="order-last flex w-full flex-wrap gap-1 pl-[60px] sm:order-none sm:w-auto sm:max-w-[40%] sm:pl-0">
                {(b.items ?? []).map((it) => (
                  <span key={it.name} className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    <span className="h-2 w-2 rounded-full" style={{ background: it.color || '#7F85F5' }} />{it.name}
                  </span>
                ))}
              </div>
              {(b.partyMobile || b.partyWhatsapp) && (
                <span role="button" tabIndex={0} aria-label={`Call ${b.partyName}`} title="Call"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.location.href = `tel:${(b.partyMobile || b.partyWhatsapp)!.replace(/[^\d+]/g, '')}`; }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm active:scale-95">
                  <Phone className="h-4 w-4" />
                </span>
              )}
              <div className="ml-auto text-right">
                <Money v={b.total} className="font-semibold" />
                <div className="mt-0.5">
                  {b.status === 'enquiry' || b.status === 'hold' ? (
                    <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-semibold', b.status === 'hold' ? 'bg-yellow-100 text-yellow-800' : 'bg-orange-100 text-orange-700')}>{b.status === 'hold' ? 'Hold' : t('Inquiry')}</span>
                  ) : b.balance > 0 ? (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">{t('Due')} <Money v={b.balance} /></span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{t('Fully paid')}</span>
                  )}
                </div>
              </div>
            </Link>
          ))
        ) : (
          <Empty icon={<CalendarDays className="h-10 w-10" />} title={tab === 'confirmed' ? t('No bookings yet') : tab === 'hold' ? 'કોઈ Hold બુકિંગ નથી' : 'કોઈ Inquiry નથી'} action={<Link to="/bookings/new" className="btn-primary">{t('Add first booking')}</Link>} />
        )}
      </div>
    </div>
  );
}
