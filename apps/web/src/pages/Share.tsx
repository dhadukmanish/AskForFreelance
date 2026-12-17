import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, Send } from 'lucide-react';
import { addDays, addMonths, fmtDate, freeDatesMessage, todayIST } from '@aff/shared';
import { api, qs, useSave } from '@/lib/api';
import { useCompany, useParties, waLink } from '@/lib/hooks';
import { Combo, Field, Loading, cx } from '@/components/ui';
import { DateInput } from '@/components/DateInput';

interface Free { dates: string[]; partial: { date: string; slots: string[] }[] }
const endOfMonth = (iso: string, plus: number) => addDays(addMonths(`${iso.slice(0, 7)}-01`, plus + 1), -1);

/** Free dates of the business → WhatsApp, in the studio's own format (profile from Settings → Business). */
export default function Share() {
  const parties = useParties();
  const company = useCompany();
  const [from, setFrom] = useState(todayIST());
  const [to, setTo] = useState(endOfMonth(todayIST(), 3));
  const [off, setOff] = useState<string[]>([]);
  const [withHalf, setWithHalf] = useState(false);
  const [phone, setPhone] = useState('');
  const [partyName, setPartyName] = useState('');
  const q = useQuery({ queryKey: ['free-dates', from, to], queryFn: () => api.get<Free>(`/api/free-dates${qs({ from, to })}`), enabled: to >= from });
  useEffect(() => setOff([]), [from, to]);
  const send = useSave({ success: 'WhatsApp મોકલવા માટે મૂક્યું' });

  const all = [...(q.data?.dates ?? []), ...(withHalf ? (q.data?.partial ?? []).map((p) => p.date) : [])].sort();
  const half = new Map((q.data?.partial ?? []).map((p) => [p.date, p.slots]));
  const picked = all.filter((d) => !off.includes(d));
  const p = company.data ?? {};
  const message = freeDatesMessage(p, picked);
  const profileMissing = !p.ownerName && !p.workCategory && !p.equipment;

  if (company.isLoading) return <Loading />;
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="card space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <Field label="તારીખથી"><DateInput value={from} onChange={(v) => { setFrom(v); if (to < v) setTo(v); }} /></Field>
          <Field label="તારીખ સુધી"><DateInput value={to} min={from} onChange={setTo} /></Field>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button className="btn-secondary btn-sm" onClick={() => { setFrom(todayIST()); setTo(endOfMonth(todayIST(), 0)); }}>આ મહિનો</button>
          <button className="btn-secondary btn-sm" onClick={() => { setFrom(todayIST()); setTo(endOfMonth(todayIST(), 3)); }}>આવતા 3 મહિના</button>
          <button className="btn-secondary btn-sm" onClick={() => { setFrom(todayIST()); setTo(endOfMonth(todayIST(), 5)); }}>6 મહિના</button>
        </div>
      </div>

      <div className="card p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-bold">ખાલી તારીખો ({picked.length}) — ટૅપ કરી કાઢો</span>
          {off.length > 0 && <button className="text-xs font-semibold text-brand-700" onClick={() => setOff([])}>બધી પાછી</button>}
        </div>
        {q.isLoading ? <Loading /> : all.length ? (
          <div className="flex flex-wrap gap-1.5">
            {all.map((d) => (
              <button key={d} onClick={() => setOff(off.includes(d) ? off.filter((x) => x !== d) : [...off, d])} aria-pressed={!off.includes(d)}
                className={cx('min-h-[36px] rounded px-2 text-sm font-semibold', off.includes(d) ? 'bg-white text-slate-400 line-through ring-1 ring-slate-300' : half.has(d) ? 'bg-[#FFF4CE] text-[#6B4E00] ring-1 ring-[#E8C25A]' : 'bg-[#E7F4E8] text-[#0B6A0B] ring-1 ring-[#128C4A]')}>
                {fmtDate(d).slice(0, 5)}{half.has(d) && ` (${half.get(d)!.join(', ')})`}
              </button>
            ))}
          </div>
        ) : <div className="py-4 text-center text-sm text-slate-500">આ સમયમાં કોઈ તારીખ ખાલી નથી</div>}
        {(q.data?.partial.length ?? 0) > 0 && (
          <label className="mt-3 flex min-h-[40px] items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={withHalf} onChange={(e) => setWithHalf(e.target.checked)} />
            ફક્ત Morning કે Evening ખાલી હોય તે {q.data!.partial.length} તારીખો પણ બતાવો
          </label>
        )}
      </div>

      {profileMissing && (
        <div className="rounded border border-[#F5E2B0] bg-[#FFF9EB] px-3 py-2 text-sm text-[#6B4E00]">
          મેસેજમાં નામ, Work category અને Equipment માટે <Link to="/settings/company" className="font-semibold underline">Business profile</Link> ભરો.
        </div>
      )}

      <div className="rounded-lg bg-[#E5DDD5] p-3">
        <div className="ml-auto max-w-[95%] whitespace-pre-line rounded-lg bg-[#D9FDD3] px-3 py-2 text-sm shadow-sm">{message}</div>
      </div>

      <div className="card space-y-3 p-4">
        <Field label="કોને મોકલવું (પાર્ટી કે નવો નંબર)">
          <Combo
            items={parties.data ?? []}
            value={partyName}
            getKey={(x) => x.id}
            getLabel={(x) => x.name}
            onSelect={(x) => { setPartyName(x.name); setPhone(x.whatsapp || x.mobile); }}
            onTextChange={(t) => { setPartyName(t); if (/^[\d\s+]{8,}$/.test(t)) setPhone(t); }}
            placeholder="નામ અથવા મોબાઇલ નંબર"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <a className={cx('btn-wa py-3', !picked.length && 'pointer-events-none opacity-50')} href={phone ? waLink(phone, message) : `https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
            <MessageCircle className="h-4 w-4" /> WhatsApp ખોલો
          </a>
          <button className="btn-secondary py-3" disabled={!phone || !picked.length || send.isPending} onClick={() => send.mutate({ method: 'post', url: '/api/whatsapp/send', body: { to: phone, message, eventType: 'AVAILABILITY' } })}>
            <Send className="h-4 w-4" /> API થી મોકલો
          </button>
        </div>
        <p className="text-xs text-slate-500">નંબર વગર "WhatsApp ખોલો" દબાવશો તો કોઈ પણ chat કે group માં મોકલી શકશો.</p>
      </div>
    </div>
  );
}
