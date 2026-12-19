import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, Copy, Plus, Trash2 } from 'lucide-react';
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
  const [status, setStatus] = useState<'confirmed' | 'enquiry'>('confirmed');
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
    setStatus(b.status === 'enquiry' ? 'enquiry' : 'confirmed');
  }, [existing.data]);

  const itemById = useMemo(() => new Map((items.data ?? []).map((i) => [i.id, i])), [items.data]);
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
      <div className="card p-4">
        <Field label="પાર્ટી / કંપની" required>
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
            className="flex w-10 shrink-0 items-center justify-center self-stretch rounded bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800">
            <Plus className="h-5 w-5" />
          </button>
          </div>
        </Field>
      </div>

      {/* date-wise rows */}
      {rows.map((r, i) => {
        const it = itemById.get(r.itemId);
        const bad = clashes.filter((c) => c.itemId === r.itemId && c.date === r.date && (!c.slot || c.slot === r.slot));
        return (
          <div key={r.key} className="card space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-brand-800">{i + 1}. {r.date ? fmtDate(r.date) : 'તારીખ'}{r.event && ` · ${r.event}`}</span>
              {rows.length > 1 && <button className="btn-ghost px-1.5 text-slate-500" aria-label="આ લાઇન કાઢો" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 className="h-4 w-4" /></button>}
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
                  <button key={s.name || 'all'} type="button" className={cx('rounded-full px-3 py-1.5 text-xs font-semibold', r.slot === s.name ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-300')}
                    role="radio" aria-checked={r.slot === s.name} onClick={() => setRow(r.key, { slot: s.name, rate: it.kind === 'slot' ? s.rate || it.rate : r.rate })}>
                    {s.name ? PART_LABEL[s.name] ?? s.name : 'Full Day'}
                  </button>
                ))}
              </div>
            )}
            {r.itemId && r.date && (bad.length ? (
              <div className="rounded bg-[#FDE7E9] px-2.5 py-1.5 text-xs font-semibold text-[#B10E1C]">{bad[0].off ? 'આ દિવસે રજા છે' : bad[0].slot ? `${PART_LABEL[bad[0].slot] ?? bad[0].slot} બુક છે` : r.slot ? `${PART_LABEL[r.slot] ?? r.slot} બુક છે` : 'Full Day ખાલી નથી (સવાર કે સાંજ બુક છે)'}</div>
            ) : <div className="text-xs font-semibold text-[#0E700E]">✓ ખાલી છે</div>)}
          </div>
        );
      })}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-secondary py-2.5" onClick={addSameDay}><Copy className="h-4 w-4" /> આ જ દિવસે બીજી સર્વિસ</button>
        <button type="button" className="btn-secondary py-2.5" onClick={addNextDay}><CalendarPlus className="h-4 w-4" /> બીજી તારીખ ઉમેરો</button>
      </div>

      {hasProject && (
        <div className="card p-4">
          <Field label="આપવાની તારીખ (એડિટિંગ)" required><DateInput value={deliveryDate} min={dates[0]} onChange={setDeliveryDate} /></Field>
        </div>
      )}

      {/* totals */}
      <div className="card space-y-2 p-4 text-sm">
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
          <div className="grid grid-cols-2 gap-2">
            <Field label="એડવાન્સ મળ્યું ₹"><input className="input" inputMode="decimal" value={advance || ''} onChange={(e) => setAdvance(Number(e.target.value) || 0)} /></Field>
            {advance > 0 && (
              <Field label="કેવી રીતે">
                <select className="input" value={advanceMode} onChange={(e) => setAdvanceMode(e.target.value)}>
                  {PAY_MODES.map((m) => [m, MODE_LABEL[m]] as const).map(([m, l]) => <option key={m} value={m}>{l}</option>)}
                </select>
              </Field>
            )}
          </div>
        )}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><span>મારો ચાર્જ (કુલ)</span><Money v={total} /></div>
        {(paidBefore > 0 || advance > 0) && <div className="flex justify-between text-[#0E700E]"><span>મળ્યા</span><Money v={paidBefore + (id ? 0 : advance)} /></div>}
        <div className="flex justify-between font-bold text-[#B10E1C]"><span>બાકી</span><Money v={balance} /></div>
      </div>

      <div className="card p-4">
        <Field label="Remark / નોંધ">
          <textarea className="input min-h-[80px] py-2" placeholder="જેમ કે: સ્ટેજ 6 વાગ્યા સુધી તૈયાર, લાઇટ વધારે જોઈએ…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>

      {id ? <BookingPhotos bookingId={id} canEdit /> : <PendingPhotos files={newPhotos} onChange={setNewPhotos} />}

      <div className="fixed inset-x-0 bottom-0 z-20 space-y-2 border-t border-line bg-white p-3 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="સ્થિતિ">
          {(['confirmed', 'enquiry'] as const).map((st) => (
            <button key={st} type="button" role="radio" aria-checked={status === st} onClick={() => setStatus(st)}
              className={cx('min-h-[40px] rounded border text-sm font-semibold', status === st ? (st === 'confirmed' ? 'border-[#0E700E] bg-[#E7F4E8] text-[#0B5A0B]' : 'border-[#986F0B] bg-[#FFF4CE] text-[#6B4E00]') : 'border-slate-300 bg-white text-slate-600')}>
              {st === 'confirmed' ? '✓ Confirm' : 'Inquiry (પૂછપરછ)'}
            </button>
          ))}
        </div>
        <button className="btn-primary w-full py-3 text-base" disabled={busy || (status === 'confirmed' && clashes.length > 0)} onClick={submit}>
          {status === 'confirmed' && clashes.length ? 'તારીખ ખાલી નથી' : status === 'enquiry' ? 'Inquiry સેવ કરો' : 'સેવ કરો'}
        </button>
      </div>
      <datalist id="dl-event">{(sugg.data?.events ?? []).map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-venue">{(sugg.data?.venues ?? []).map((v) => <option key={v} value={v} />)}</datalist>
      <PartyModal open={newParty !== null} value={{ name: newParty ?? '' }} onClose={() => setNewParty(null)} onSaved={(p) => setPartyId(p.id)} />
    </div>
  );
}
