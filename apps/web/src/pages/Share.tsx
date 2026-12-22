import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck2, Check, Copy, MessageCircle, Send } from 'lucide-react';
import { addDays, addMonths, freeDatesMessage, todayIST } from '@aff/shared';
import { api, qs, useSave } from '@/lib/api';
import { useCompany, useParties, waLink } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/store';
import { Combo, Field, Loading, Switch, cx } from '@/components/ui';
import { DateInput } from '@/components/DateInput';

interface Free { dates: string[]; partial: { date: string; slots: string[] }[] }
const endOfMonth = (iso: string, plus: number) => addDays(addMonths(`${iso.slice(0, 7)}-01`, plus + 1), -1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Monday-first weekday index of an ISO date */
const dow = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
const RANGES = [
  { key: 'm1', label: 'This month', months: 0 },
  { key: 'm3', label: 'Next 3 months', months: 2 },
  { key: 'm6', label: '6 months', months: 5 },
] as const;

/** Free dates of the business → WhatsApp, in the studio's own format (profile from Settings → Business). */
export default function Share() {
  const t = useT();
  const parties = useParties();
  const company = useCompany();
  const today = todayIST();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(endOfMonth(today, 2));
  const [off, setOff] = useState<string[]>([]);
  const [withHalf, setWithHalf] = useState(false);
  const [phone, setPhone] = useState('');
  const [partyName, setPartyName] = useState('');
  const [copied, setCopied] = useState(false);
  const q = useQuery({ queryKey: ['free-dates', from, to], queryFn: () => api.get<Free>(`/api/free-dates${qs({ from, to })}`), enabled: to >= from });
  useEffect(() => setOff([]), [from, to, withHalf]);
  const send = useSave({ success: 'WhatsApp મોકલવા માટે મૂક્યું' });

  const full = useMemo(() => new Set(q.data?.dates ?? []), [q.data]);
  const half = useMemo(() => new Map((q.data?.partial ?? []).map((p) => [p.date, p.slots])), [q.data]);
  const offSet = new Set(off);
  const isFree = (d: string) => full.has(d) || (withHalf && half.has(d));
  const all = [...full, ...(withHalf ? half.keys() : [])].sort();
  const picked = all.filter((d) => !offSet.has(d));
  const p = company.data ?? {};
  const message = freeDatesMessage(p, picked);
  const profileMissing = !p.ownerName && !p.workCategory && !p.equipment;
  const toggle = (d: string) => setOff(offSet.has(d) ? off.filter((x) => x !== d) : [...off, d]);
  const waHref = phone ? waLink(phone, message) : `https://wa.me/?text=${encodeURIComponent(message)}`;

  // months of the range, each with its dates
  const months = useMemo(() => {
    const out: { key: string; days: string[] }[] = [];
    for (let m = `${from.slice(0, 7)}-01`; m <= to; m = addMonths(m, 1)) {
      const days: string[] = [];
      for (let d = m < from ? from : m; d <= to && d.slice(0, 7) === m.slice(0, 7); d = addDays(d, 1)) days.push(d);
      out.push({ key: m, days });
    }
    return out;
  }, [from, to]);
  const range = RANGES.find((r) => from === today && to === endOfMonth(today, r.months))?.key;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(t('Could not copy'));
    }
  };

  if (company.isLoading) return <Loading />;
  return (
    <div className="mx-auto grid max-w-6xl gap-4 pb-20 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-4">
      <div className="space-y-4">
        {/* range */}
        <div className="card space-y-3 p-4">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="tablist">
            {RANGES.map((r) => (
              <button key={r.key} role="tab" aria-selected={range === r.key} onClick={() => { setFrom(today); setTo(endOfMonth(today, r.months)); }}
                className={cx('flex-1 rounded-md px-2 py-1.5 text-sm font-semibold transition', range === r.key ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>
                {t(r.label)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label={t('From date')}><DateInput value={from} onChange={(v) => { setFrom(v); if (to < v) setTo(v); }} /></Field>
            <Field label={t('To date')}><DateInput value={to} min={from} onChange={setTo} /></Field>
          </div>
        </div>

        {/* summary */}
        <div className="grid grid-cols-3 gap-2">
          {([['Fully free', full.size, 'from-emerald-500 to-teal-500'], ['Half day free', half.size, 'from-amber-400 to-orange-500'], ['In message', picked.length, 'from-brand-600 to-violet-500']] as const).map(([l, n, c]) => (
            <div key={l} className={cx('rounded-xl bg-gradient-to-br p-3 text-white shadow-sm', c)}>
              <div className="text-[11px] font-medium text-white/90">{t(l)}</div>
              <div className="text-2xl font-bold">{n}</div>
            </div>
          ))}
        </div>

        {/* month calendars */}
        <div className="card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold">{t('Select dates')}</h2>
              <p className="text-xs text-slate-500">{t('Tap a date to add or remove it from the message.')}</p>
            </div>
            {off.length > 0 && <button className="text-sm font-semibold text-brand-700" onClick={() => setOff([])}>{t('Select all again')}</button>}
          </div>
          {half.size > 0 && (
            <div className="mb-3 rounded-lg bg-amber-50 px-3 py-1 ring-1 ring-amber-200">
              <Switch checked={withHalf} onChange={setWithHalf} label={<span className="text-sm font-semibold">{t('Also include half-day free dates')} ({half.size})</span>} hint={t('Morning or Evening is still free on these dates.')} />
            </div>
          )}
          {q.isLoading ? <Loading /> : (
            <div className="grid gap-4 sm:grid-cols-2">
              {months.map(({ key, days }) => {
                const freeDays = days.filter(isFree);
                const on = freeDays.filter((d) => !offSet.has(d)).length;
                const m = Number(key.slice(5, 7));
                return (
                  <div key={key} className="rounded-xl border border-line p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="font-bold text-slate-800">{t(MONTHS[m - 1])} {key.slice(0, 4)}</div>
                      {freeDays.length > 0 && (
                        <button className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                          onClick={() => setOff(on ? [...new Set([...off, ...freeDays])] : off.filter((d) => !freeDays.includes(d)))}>
                          {on ? `${on}/${freeDays.length} · ${t('Clear')}` : t('Select all')}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-slate-400">
                      {WEEK.map((w) => <span key={w}>{t(w)}</span>)}
                    </div>
                    <div className="mt-1 grid grid-cols-7 gap-1">
                      {days.length > 0 && Array.from({ length: dow(days[0]) }, (_, i) => <span key={`b${i}`} />)}
                      {days.map((d) => {
                        const free = isFree(d);
                        const sel = free && !offSet.has(d);
                        const h = full.has(d) ? undefined : half.get(d);
                        return (
                          <button key={d} type="button" disabled={!free} onClick={() => toggle(d)} aria-pressed={sel}
                            title={free ? (h ? `${t('Free')}: ${h.map((s) => t(s)).join(', ')}` : t('Free')) : t('Booked')}
                            className={cx('relative flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition',
                              !free && 'cursor-default text-slate-300',
                              sel && !h && 'bg-emerald-500 text-white shadow-sm hover:bg-emerald-600',
                              sel && h && 'bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-500',
                              free && !sel && 'bg-white text-slate-400 line-through ring-1 ring-slate-200 hover:ring-slate-300',
                              d === today && 'ring-2 ring-brand-600 ring-offset-1')}>
                            {Number(d.slice(8))}
                            {h && <span className="absolute bottom-0.5 text-[8px] font-bold leading-none">{h.map((s) => s[0]).join('/')}</span>}
                            {sel && !h && <Check className="absolute right-0.5 top-0.5 h-2.5 w-2.5 opacity-80" />}
                          </button>
                        );
                      })}
                    </div>
                    {!freeDays.length && <div className="mt-2 text-center text-xs text-slate-400">{t('No free dates this month')}</div>}
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" />{t('Free')}</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-400" />{t('Half day (M = Morning, E = Evening)')}</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded ring-1 ring-slate-300" />{t('Removed')}</span>
            <span className="flex items-center gap-1"><span className="font-semibold text-slate-300">12</span>{t('Booked')}</span>
          </div>
        </div>
      </div>

      {/* send panel */}
      <div className="space-y-3 lg:sticky lg:top-16 lg:self-start">
        {profileMissing && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {t('Fill your')} <Link to="/settings/company" className="font-semibold underline">{t('Business profile')}</Link> {t('for name, work category and equipment in the message.')}
          </div>
        )}
        <div className="card space-y-3 p-4">
          <Field label={t('Send to (party or new number)')}>
            <Combo
              items={parties.data ?? []}
              value={partyName}
              getKey={(x) => x.id}
              getLabel={(x) => x.name}
              onSelect={(x) => { setPartyName(x.name); setPhone(x.whatsapp || x.mobile); }}
              onTextChange={(v) => { setPartyName(v); setPhone(/^[\d\s+]{8,}$/.test(v) ? v : ''); }}
              placeholder={t('Name or mobile number')}
            />
          </Field>
          <a className={cx('btn-wa w-full rounded-lg py-3 text-base', !picked.length && 'pointer-events-none opacity-50')} href={waHref} target="_blank" rel="noreferrer">
            <MessageCircle className="h-5 w-5" /> {t('Open WhatsApp')} ({picked.length})
          </a>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary py-2.5" onClick={copy} disabled={!picked.length}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />} {copied ? t('Copied') : t('Copy text')}
            </button>
            <button className="btn-secondary py-2.5" disabled={!phone || !picked.length || send.isPending} onClick={() => send.mutate({ method: 'post', url: '/api/whatsapp/send', body: { to: phone, message, eventType: 'AVAILABILITY' } })}>
              <Send className="h-4 w-4" /> {t('Send via API')}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">{t('Without a number, Open WhatsApp lets you pick any chat or group.')}</p>
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line bg-slate-50 px-4 py-2.5 text-sm font-semibold">
            <CalendarCheck2 className="h-4 w-4 text-emerald-600" /> {t('Message preview')}
          </div>
          <div className="max-h-[420px] overflow-y-auto bg-[#E5DDD5] p-3">
            <div className="ml-auto max-w-[95%] whitespace-pre-line rounded-lg rounded-tr-none bg-[#D9FDD3] px-3 py-2 text-[13px] leading-relaxed shadow-sm">{message}</div>
          </div>
        </div>
      </div>

      {/* phone: send button always in reach, above the bottom menu */}
      <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <a className={cx('btn-wa w-full rounded-lg py-3 text-base', !picked.length && 'pointer-events-none opacity-50')} href={waHref} target="_blank" rel="noreferrer">
          <MessageCircle className="h-5 w-5" /> {t('Open WhatsApp')} · {picked.length} {t('dates')}
        </a>
      </div>
    </div>
  );
}
