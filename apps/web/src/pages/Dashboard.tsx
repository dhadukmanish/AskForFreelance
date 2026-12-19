import { Link, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CalendarDays, IndianRupee, Plus, Send, Wallet } from 'lucide-react';
import { fmtDate } from '@aff/shared';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/store';
import { Empty, Loading, Money, cx } from '@/components/ui';
import { useT } from '@/lib/i18n';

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
  upcoming: { id: string; no: string; fromDate: string; toDate: string; deliveryDate: string | null; status: string; total: number; partyName: string; venue: string; balance: number }[];
}

export default function Dashboard() {
  const role = useAuth((s) => s.session?.user.role);
  const t = useT();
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

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line bg-gradient-to-r from-violet-50 to-pink-50 px-4 py-3">
          <h2 className="font-semibold">{t('Upcoming bookings')}</h2>
          <Link to="/calendar" className="text-sm font-semibold text-brand-700">{t('View calendar')}</Link>
        </div>
        {d.upcoming.length ? (
          d.upcoming.map((b) => (
            <Link key={b.id} to={`/bookings/${b.id}`} className="flex items-center gap-3 border-b border-line px-3 py-3 last:border-0 hover:bg-slate-50 sm:px-4">
              <div className={cx('w-12 shrink-0 rounded-lg py-1 text-center text-white', b.status === 'enquiry' ? 'bg-gradient-to-b from-orange-400 to-pink-500' : 'bg-gradient-to-b from-indigo-500 to-violet-500')}>
                <div className="text-lg font-bold leading-tight">{b.fromDate.slice(8)}</div>
                <div className="text-[10px]">{fmtDate(b.fromDate).slice(3)}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">
                  {b.status === 'enquiry' && <span className="mr-1 rounded bg-gradient-to-r from-orange-500 to-pink-500 px-1 align-middle text-[9px] font-bold uppercase leading-[14px] text-white">Inq</span>}
                  {b.partyName}
                </div>
                <div className="truncate text-xs text-slate-500">
                  {b.no} · {fmtDate(b.fromDate)}{b.toDate !== b.fromDate ? ` – ${fmtDate(b.toDate)}` : ''}{b.venue ? ` · ${b.venue}` : ''}
                </div>
              </div>
              <div className="text-right">
                <Money v={b.total} className="font-semibold" />
                <div className={cx('text-[11px]', b.status === 'enquiry' ? 'text-orange-600' : b.balance > 0 ? 'text-[#B10E1C]' : 'text-[#0E700E]')}>
                  {b.status === 'enquiry' ? t('Inquiry') : b.balance > 0 ? <>{t('Due')} <Money v={b.balance} /></> : t('Fully paid')}
                </div>
              </div>
            </Link>
          ))
        ) : (
          <Empty icon={<CalendarDays className="h-10 w-10" />} title={t('No bookings yet')} action={<Link to="/bookings/new" className="btn-primary">{t('Add first booking')}</Link>} />
        )}
      </div>
    </div>
  );
}
