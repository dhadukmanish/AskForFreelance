import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, Copy, IndianRupee, NotebookPen, Plus, Trash2, UserRound } from 'lucide-react';
import { addDays, bookingTotal, fmtDate, todayIST } from '@aff/shared';
import { api, errText, qs } from '@/lib/api';
import { toast } from '@/lib/store';
import { MODE_LABEL, PAY_MODES, UNIT_LABEL, useItems, useParties, type Booking, type Party } from '@/lib/hooks';
import { Combo, Field, Loading, Money, cx } from '@/components/ui';
import { DateInput } from '@/components/DateInput';
import { PartyModal } from '@/components/Forms';
import { BookingPhotos, PendingPhotos, uploadPhotos } from '@/components/Photos';

interface Clash { itemId: string; name: string; date: string; slot?: string; free: number; need: number; off?: boolean }
/** One row = one day's work: date + event + venue + service + rate. A wedding is several rows. */
interface Row { key: number; date: string; event: string; venue: string; itemId: string; qty: number; rate: number; slot: string }
let k = 0;
/** Half-day parts of a day service. Full day = both; morning booked still leaves the evening open. */
const DAY_PARTS = ['Morning', 'Evening'];
const PART_LABEL: Record<string, string> = { Morning: 'Morning (સવાર)', Evening: 'Evening (સાંજ)' };
const newRow = (p: Partial<Row> = {}): Row => ({ key: ++k, date: todayIST(), event: '', venue: '', itemId: '', qty: 1, rate: 0, slot: '', ...p });

/** Card title with a small coloured icon tile. */
function Head({ icon, title, tone, right }: { icon: ReactNode; title: ReactNode; tone: string; right?: ReactNode }) {
  return (
    <div className={cx('-mx-4 -mt-4 mb-3 flex items-center gap-2.5 rounded-t-[inherit] bg-gradient-to-r px-4 py-2.5 text-white', tone)}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/20">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-bold">{title}</span>
      {right}
    </div>
  );
}

export default function BookingForm() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const items = useItems();
  const parties = useParties();
  const existing = useQuery({ queryKey: ['booking', id], queryFn: () => api.get<Booking>(`/api/bookings/${id}`), enabled: !!id });

  const [partyId, setPartyId] = useState('');
  const [rows, setRows] = useState<Row[]>(() => [newRow({ date: sp.get('date') || todayIST(), itemId: sp.get('item') || '' })]);
  const [lumpSum, setLumpSum] = useState(false);
  const [lumpTotal, setLumpTotal] = useState(0);
  const [extraCharges, setExtra] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [advance, setAdvance] = useState(0);
  const [advanceMode, setAdvanceMode] = useState('cash');
  const [notes, setNotes] = useState('');
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [status, setStatus] = useState<'confirmed' | 'hold' | 'enquiry'>('confirmed');
  const [coupleName, setCoupleName] = useState('');
  const [dataDelivered, setDataDelivered] = useState(false);
  const [dataSize, setDataSize] = useState('');
  const [newParty, setNewParty] = useState<string | null>(null);
  const [clashes, setClashes] = useState<Clash[]>([]);
  const [busy, setBusy] = useState(false);

  // Edit: load the booking into rows.
  useEffect(() => {
    const b = existing.data;
    if (!b) return;
    setPartyId(b.partyId);
    setRows((b.lines ?? []).map((l) => newRow({ date: l.lineDate || b.fromDate, event: l.event || b.event, venue: l.venue || b.venue, itemId: l.itemId, qty: l.qty, rate: l.rate, slot: l.slot })));
    setLumpSum(!!b.lumpSum);
    setLumpTotal(b.lumpSum ? b.total : 0);
    setExtra(b.extraCharges);
    setDiscount(b.discount);
    setNotes(b.notes);
    setStatus(b.status === 'enquiry' || b.status === 'hold' ? b.status : 'confirmed');
    setCoupleName(b.coupleName ?? '');
    setDataDelivered(!!b.dataDelivered);
    setDataSize(b.dataSize ?? '');
  }, [existing.data]);

  const itemById = useMemo(() => new Map((items.data ?? []).map((i) => [i.id, i])), [items.data]);
  // New booking: fill the services marked "Default" in Items (once, only while the form is untouched).
  const [defaultsDone, setDefaultsDone] = useState(false);
  useEffect(() => {
    if (defaultsDone || id || !items.data) return;
    setDefaultsDone(true);
    const defs = items.data.filter((i) => i.isDefault && i.isActive !== false);
    if (!defs.length) return;
    setRows((rs) => (rs.length === 1 && !rs[0].itemId ? defs.map((d) => newRow({ date: rs[0].date, itemId: d.id, rate: d.rate })) : rs));
  }, [items.data, id, defaultsDone]);
  // Rate follows the service unless typed.
  useEffect(() => {
    if (!items.data) return;
    setRows((rs) => rs.map((r) => (r.itemId && !r.rate ? { ...r, rate: itemById.get(r.itemId)?.rate ?? 0 } : r)));
  }, [items.data, itemById]);

  const setRow = (key: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const pickItem = (key: number, itemId: string) => setRow(key, { itemId, rate: itemById.get(itemId)?.rate ?? 0, slot: '' });
  const last = rows[rows.length - 1];
  const addSameDay = () => setRows([...rows, newRow({ date: last?.date, event: last?.event, venue: last?.venue })]);
  const addNextDay = () => setRows([...rows, newRow({ date: last ? addDays(last.date, 1) : todayIST(), venue: last?.venue })]);

  const lines = rows.map((r) => ({ itemId: r.itemId, qty: r.qty, rate: r.rate, days: 1, slot: r.slot, date: r.date, event: r.event, venue: r.venue }));
  const lineSum = bookingTotal({ lines });
  const total = bookingTotal({ lines, extraCharges, discount, lumpSum, lumpTotal });
  const paidBefore = existing.data?.paid ?? 0;
  const balance = total - paidBefore - (id ? 0 : advance);
  const ready = rows.length > 0 && rows.every((r) => r.itemId && r.date);
  const hasProject = rows.some((r) => itemById.get(r.itemId)?.kind === 'project');
  const [deliveryDate, setDeliveryDate] = useState('');
  useEffect(() => setDeliveryDate(existing.data?.deliveryDate ?? ''), [existing.data]);

  // Live availability check (debounced).
  const dates = rows.map((r) => r.date).filter(Boolean).sort();
  useEffect(() => {
    if (!ready) return setClashes([]);
    const t = setTimeout(() => {
      api
        .post<{ clashes: Clash[] }>('/api/bookings/check', { fromDate: dates[0], toDate: dates[dates.length - 1], deliveryDate: deliveryDate || null, excludeId: id ?? null, lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, slot: l.slot, date: l.date })) })
        .then((r) => setClashes(r.clashes))
        .catch(() => setClashes([]));
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(lines), deliveryDate, id, ready]);

  const sugg = useQuery({
    queryKey: ['booking-suggest', partyId],
    queryFn: () => api.get<{ events: string[]; venues: string[]; last: { event: string; venue: string; color: string } | null }>(`/api/bookings/suggest${qs({ partyId: partyId || undefined })}`),
  });
  // New booking: party chosen → its last venue in empty rows.
  useEffect(() => {
    const lastV = sugg.data?.last;
    if (id || !lastV) return;
    setRows((rs) => rs.map((r) => ({ ...r, venue: r.venue || lastV.venue })));
  }, [sugg.data?.last, id]);

  const party = parties.data?.find((p) => p.id === partyId);
  const submit = async () => {
    if (!partyId) return toast.error('પાર્ટી પસંદ કરો');
    if (!ready) return toast.error('દરેક લાઇનમાં તારીખ અને સર્વિસ પસંદ કરો');
    if (hasProject && !deliveryDate) return toast.error('આપવાની તારીખ પસંદ કરો');
    setBusy(true);
    try {
      const body = {
        partyId,
        status: existing.data && (existing.data.status === 'done' || existing.data.status === 'cancelled') ? existing.data.status : status,
        extraCharges: lumpSum ? 0 : extraCharges,
        discount: lumpSum ? 0 : discount,
        lumpSum,
        lumpTotal,
        notes,
        coupleName,
        dataDelivered,
        dataSize: dataDelivered ? dataSize : '',
        deliveryDate: hasProject ? deliveryDate : null,
        advance,
        advanceMode,
        lines,
      };
      const b = id ? await api.put<Booking>(`/api/bookings/${id}`, body) : await api.post<Booking>('/api/bookings', body);
      toast.success(id ? 'બુકિંગ સેવ થયું' : `બુકિંગ ${b.bookingNo} સેવ થયું`);
      if (!id && newPhotos.length) await uploadPhotos(b.id, newPhotos);
      nav(`/bookings/${b.id}`, { replace: true });
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(false);
    }
  };

  if (items.isLoading || parties.isLoading || (id && existing.isLoading)) return <Loading />;

  return (
    <div className="mx-auto max-w-2xl space-y-3 pb-24">
      <div className="card relative p-4" style={{ zIndex: rows.length + 2 }}>
        <Head icon={<UserRound className="h-4 w-4" />} tone="from-indigo-600 to-blue-500" title="પાર્ટી / કંપની" />
        <Field label="પાર્ટી પસંદ કરો" required>
          <div className="flex gap-2">
          <div className="min-w-0 flex-1">
          <Combo<Party>
            items={parties.data ?? []}
            value={party?.name ?? ''}
            getKey={(p) => p.id}
            getLabel={(p) => p.name}
            renderItem={(p) => <div><div className="font-medium">{p.name}</div><div className="text-xs text-slate-500">{[p.mobile, p.city].filter(Boolean).join(' · ')}</div></div>}
            onSelect={(p) => setPartyId(p.id)}
            onCreate={(t) => setNewParty(t)}
            createLabel="+ નવી પાર્ટી"
            placeholder="નામ કે મોબાઇલ લખો"
          />
          </div>
          <button type="button" onClick={() => setNewParty('')} aria-label="નવી પાર્ટી ઉમેરો" title="નવી પાર્ટી ઉમેરો"
            className="flex w-10 shrink-0 items-center justify-center self-stretch rounded-md bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 active:bg-indigo-800">
            <Plus className="h-5 w-5" />
          </button>
          </div>
        </Field>
        <Field label="Couple નું નામ" className="mt-3">
          <input className="input" autoComplete="off" placeholder="જેમ કે: રાહુલ & પ્રિયા (ઇચ્છા હોય તો)" value={coupleName} onChange={(e) => setCoupleName(e.target.value)} />
        </Field>
      </div>

      {/* date-wise rows */}
      {rows.map((r, i) => {
        const it = itemById.get(r.itemId);
        const bad = clashes.filter((c) => c.itemId === r.itemId && c.date === r.date && (!c.slot || c.slot === r.slot));
        return (
          <div key={r.key} className="card relative space-y-2.5 border-l-4 border-l-brand-600 p-4" style={{ zIndex: rows.length - i + 1 }}>
            <div className="-mx-4 -mt-4 mb-1 flex items-center gap-2.5 rounded-tr-[inherit] bg-gradient-to-r from-brand-600 to-violet-500 px-4 py-2.5 text-white">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-brand-700">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.date ? fmtDate(r.date) : 'તારીખ પસંદ કરો'}{r.event && <span className="font-medium text-white/85"> · {r.event}</span>}</span>
              {rows.length > 1 && <button className="rounded p-1.5 text-white/80 hover:bg-white/20 hover:text-white" aria-label="આ લાઇન કાઢો" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 className="h-4 w-4" /></button>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="તારીખ" required><DateInput value={r.date} onChange={(v) => setRow(r.key, { date: v })} /></Field>
              <Field label="પ્રસંગ"><input className="input" list="dl-event" autoComplete="off" placeholder="ગરબા, રિસેપ્શન…" value={r.event} onChange={(e) => setRow(r.key, { event: e.target.value })} /></Field>
            </div>
            <Field label="સ્થળ (Venue)"><input className="input" list="dl-venue" autoComplete="off" value={r.venue} onChange={(e) => setRow(r.key, { venue: e.target.value })} /></Field>
            <div className={cx('grid gap-2', it && it.stockQty > 1 ? 'grid-cols-[1fr_64px_110px]' : 'grid-cols-[1fr_120px]')}>
              <Field label="સર્વિસ" required>
                <select className="input" value={r.itemId} onChange={(e) => pickItem(r.key, e.target.value)}>
                  <option value="">પસંદ કરો…</option>
                  {(items.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </Field>
              {it && it.stockQty > 1 && <Field label="નંગ"><input className="input" inputMode="numeric" value={r.qty} onChange={(e) => setRow(r.key, { qty: Math.max(1, Number(e.target.value) || 1) })} /></Field>}
              <Field label={`ભાવ ₹${it ? ` / ${UNIT_LABEL[it.unit]}` : ''}`}>
                <input className={cx('input', lumpSum && 'text-slate-400')} inputMode="decimal" value={r.rate || ''} placeholder={lumpSum ? 'ઇચ્છા હોય તો' : '0'} onChange={(e) => setRow(r.key, { rate: Number(e.target.value) || 0 })} />
              </Field>
            </div>
            {it && (it.kind === 'day' || (it.kind === 'slot' && it.slots.length > 0)) && (
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="સમય">
                {[{ name: '', rate: it.rate }, ...(it.kind === 'day' ? DAY_PARTS.map((name) => ({ name, rate: 0 })) : it.slots)].map((s) => (
                  <button key={s.name || 'all'} type="button" className={cx('rounded-full px-3.5 py-1.5 text-xs font-semibold transition', r.slot === s.name ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 ring-1 ring-slate-300 hover:bg-white')}
                    role="radio" aria-checked={r.slot === s.name} onClick={() => setRow(r.key, { slot: s.name, rate: it.kind === 'slot' ? s.rate || it.rate : r.rate })}>
                    {s.name ? PART_LABEL[s.name] ?? s.name : 'Full Day'}
                  </button>
                ))}
              </div>
            )}
            {r.itemId && r.date && (bad.length ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700">{bad[0].off ? 'આ દિવસે રજા છે' : bad[0].slot ? `${PART_LABEL[bad[0].slot] ?? bad[0].slot} બુક છે` : r.slot ? `${PART_LABEL[r.slot] ?? r.slot} બુક છે` : 'Full Day ખાલી નથી (સવાર કે સાંજ બુક છે)'}</div>
            ) : <div className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">✓ ખાલી છે</div>)}
          </div>
        );
      })}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-300 bg-white py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50" onClick={addSameDay}><Copy className="h-4 w-4" /> આ જ દિવસે બીજી સર્વિસ</button>
        <button type="button" className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-300 bg-white py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50" onClick={addNextDay}><CalendarPlus className="h-4 w-4" /> બીજી તારીખ ઉમેરો</button>
      </div>

      {hasProject && (
        <div className="card p-4">
          <Field label="આપવાની તારીખ (એડિટિંગ)" required><DateInput value={deliveryDate} min={dates[0]} onChange={setDeliveryDate} /></Field>
        </div>
      )}

      {/* totals */}
      <div className="card space-y-2 overflow-hidden p-4 text-sm">
        <Head icon={<IndianRupee className="h-4 w-4" />} tone="from-emerald-600 to-teal-500" title="હિસાબ" />
        <div className="flex justify-between"><span className="text-slate-500">લાઇનોનો સરવાળો ({rows.length})</span><Money v={lineSum} /></div>
        <label className="flex min-h-[44px] items-center gap-2 font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={lumpSum} onChange={(e) => { setLumpSum(e.target.checked); if (e.target.checked && !lumpTotal) setLumpTotal(lineSum); }} />
          Lumpsum total લખવો છે
        </label>
        {lumpSum ? (
          <Field label="કુલ રકમ (Lumpsum) ₹" required>
            <input className="input text-lg font-bold" inputMode="decimal" autoFocus value={lumpTotal || ''} onChange={(e) => setLumpTotal(Number(e.target.value) || 0)} />
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Field label="ટ્રાન્સપોર્ટ / બીજા ચાર્જ ₹"><input className="input" inputMode="decimal" value={extraCharges || ''} onChange={(e) => setExtra(Number(e.target.value) || 0)} /></Field>
            <Field label="ડિસ્કાઉન્ટ ₹"><input className="input" inputMode="decimal" value={discount || ''} onChange={(e) => setDiscount(Number(e.target.value) || 0)} /></Field>
          </div>
        )}
        {!id && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <div className="mb-1.5 text-xs font-bold text-emerald-800">એડવાન્સ મળ્યું (ઇચ્છા હોય તો)</div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input className="input bg-white text-base font-semibold" inputMode="decimal" placeholder="₹ 0" value={advance || ''} onChange={(e) => setAdvance(Number(e.target.value) || 0)} aria-label="એડવાન્સ ₹" />
              <select className="input w-28 bg-white" value={advanceMode} onChange={(e) => setAdvanceMode(e.target.value)} aria-label="કેવી રીતે">
                {PAY_MODES.map((m) => [m, MODE_LABEL[m]] as const).map(([m, l]) => <option key={m} value={m}>{l}</option>)}
              </select>
            </div>
          </div>
        )}
        <div className="mt-1 space-y-1.5 rounded-lg bg-slate-800 p-3 text-white">
          <div className="flex justify-between text-base font-bold"><span>કુલ ચાર્જ</span><Money v={total} /></div>
          {(paidBefore > 0 || advance > 0) && <div className="flex justify-between text-emerald-300"><span>મળ્યા</span><Money v={paidBefore + (id ? 0 : advance)} /></div>}
          <div className="flex justify-between border-t border-white/15 pt-1.5 font-bold text-rose-300"><span>બાકી</span><Money v={balance} /></div>
        </div>
      </div>

      <div className="card overflow-hidden p-4">
        <Head icon={<NotebookPen className="h-4 w-4" />} tone="from-amber-500 to-orange-400" title="Remark / નોંધ" />
        <div>
          <textarea className="input min-h-[80px] py-2" placeholder="જેમ કે: સ્ટેજ 6 વાગ્યા સુધી તૈયાર, લાઇટ વધારે જોઈએ…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      <div className="card p-4">
        <label className="flex min-h-[40px] items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={dataDelivered} onChange={(e) => setDataDelivered(e.target.checked)} />
          Data Delivered (ડેટા આપી દીધો)
        </label>
        {dataDelivered && (
          <Field label="Data size" className="mt-2">
            <input className="input" autoComplete="off" placeholder="જેમ કે: 250 GB, 2 Pendrive" value={dataSize} onChange={(e) => setDataSize(e.target.value)} />
          </Field>
        )}
      </div>

      {id ? <BookingPhotos bookingId={id} canEdit /> : <PendingPhotos files={newPhotos} onChange={setNewPhotos} />}

      <div className="fixed inset-x-0 bottom-0 z-20 space-y-2 border-t border-line bg-white/95 p-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="સ્થિતિ">
          {(['confirmed', 'hold', 'enquiry'] as const).map((st) => (
            <button key={st} type="button" role="radio" aria-checked={status === st} onClick={() => setStatus(st)}
              className={cx('min-h-[40px] rounded-lg border text-sm font-semibold transition', status === st ? (st === 'confirmed' ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm' : st === 'hold' ? 'border-yellow-500 bg-yellow-500 text-white shadow-sm' : 'border-orange-500 bg-orange-500 text-white shadow-sm') : 'border-slate-300 bg-white text-slate-600')}>
              {st === 'confirmed' ? '✓ Confirm' : st === 'hold' ? '⏳ Hold' : 'Inquiry'}
            </button>
          ))}
        </div>
        <button className="btn-primary w-full rounded-lg bg-gradient-to-r from-brand-600 to-indigo-600 py-3 text-base shadow-fluent disabled:from-slate-400 disabled:to-slate-400" disabled={busy || (status !== 'enquiry' && clashes.length > 0)} onClick={submit}>
          {status !== 'enquiry' && clashes.length ? 'તારીખ ખાલી નથી' : status === 'enquiry' ? 'Inquiry સેવ કરો' : status === 'hold' ? 'Hold સેવ કરો' : 'સેવ કરો'}
        </button>
      </div>
      <datalist id="dl-event">{(sugg.data?.events ?? []).map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-venue">{(sugg.data?.venues ?? []).map((v) => <option key={v} value={v} />)}</datalist>
      <PartyModal open={newParty !== null} value={{ name: newParty ?? '' }} onClose={() => setNewParty(null)} onSaved={(p) => setPartyId(p.id)} />
    </div>
  );
}
