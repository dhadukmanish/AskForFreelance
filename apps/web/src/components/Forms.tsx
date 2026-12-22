import { useEffect, useState } from 'react';
import { todayIST } from '@aff/shared';
import { useSave } from '@/lib/api';
import type { Party } from '@/lib/hooks';
import { DEFAULT_PARTY_COLOR, MODE_LABEL, PAY_MODES, PARTY_COLORS, waLink } from '@/lib/hooks';
import { Field, Modal, cx } from './ui';
import { DateInput } from './DateInput';
import { toast } from '@/lib/store';

const emptyParty = { name: '', company: '', mobile: '', whatsapp: '', city: '', gstin: '', notes: '', color: '', isActive: true };

/** Add / edit a party. onSaved gets the saved row (used by the booking form to select it). */
export function PartyModal({ open, value, onClose, onSaved }: { open: boolean; value?: Partial<Party> | null; onClose: () => void; onSaved?: (p: Party) => void }) {
  const [f, setF] = useState<typeof emptyParty & { id?: string }>(emptyParty);
  useEffect(() => {
    if (open) setF({ ...emptyParty, ...(value ?? {}) } as typeof f);
  }, [open, value]);
  const save = useSave<Party>({ invalidate: ['parties'], success: 'પાર્ટી સેવ થઈ', onSuccess: (p) => { onSaved?.(p); onClose(); } });
  const set = (k: keyof typeof emptyParty, v: string) => setF({ ...f, [k]: v });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={f.id ? 'પાર્ટી બદલો' : 'નવી પાર્ટી'}
      footer={
        <button className="btn-primary" disabled={save.isPending || !f.name.trim()} onClick={() => save.mutate({ method: f.id ? 'put' : 'post', url: f.id ? `/api/parties/${f.id}` : '/api/parties', body: f })}>
          સેવ કરો
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="નામ" required className="sm:col-span-2">
          <input className="input uppercase" autoFocus value={f.name} onChange={(e) => set('name', e.target.value.toUpperCase())} />
        </Field>
        <Field label="મોબાઇલ">
          <input className="input" inputMode="tel" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} />
        </Field>
        <Field label="WhatsApp (અલગ હોય તો)">
          <input className="input" inputMode="tel" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
        </Field>
        <Field label="કંપની">
          <input className="input" value={f.company} onChange={(e) => set('company', e.target.value)} />
        </Field>
        <Field label="શહેર">
          <input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} />
        </Field>
        <Field label="નોંધ" className="sm:col-span-2">
          <input className="input" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        <Field label="કેલેન્ડરમાં આ પાર્ટીનો રંગ" className="sm:col-span-2">
          <div role="radiogroup" aria-label="પાર્ટીનો રંગ" className="flex flex-wrap items-center gap-2">
            {PARTY_COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={f.color === c} aria-label={c} onClick={() => set('color', c)}
                className={cx('h-9 w-9 rounded-full ring-offset-2 transition', f.color === c ? 'ring-2 ring-slate-900' : 'hover:scale-110')} style={{ background: c }} />
            ))}
            <button type="button" role="radio" aria-checked={!f.color} onClick={() => set('color', '')}
              className={cx('flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold', !f.color ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-300')}>
              <span className="h-3 w-3 rounded-full" style={{ background: DEFAULT_PARTY_COLOR }} /> Default
            </button>
            <label title="બીજો કોઈ પણ રંગ" className={cx('relative flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1', f.color && !PARTY_COLORS.includes(f.color) ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-300')}>
              <span className="h-4 w-4 rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" style={f.color && !PARTY_COLORS.includes(f.color) ? { background: f.color } : undefined} />
              બીજો રંગ
              <input type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={f.color || DEFAULT_PARTY_COLOR} onChange={(e) => set('color', e.target.value)} aria-label="બીજો રંગ પસંદ કરો" />
            </label>
          </div>
        </Field>
      </div>
    </Modal>
  );
}

/** Receive a payment for a party (optionally against one booking). */
export function PaymentModal({ open, partyId, bookingId, suggested, onClose }: { open: boolean; partyId: string; bookingId?: string | null; suggested?: number; onClose: () => void }) {
  const [f, setF] = useState({ payDate: todayIST(), amount: '', mode: 'cash', note: '' });
  /** After saving: the receipt for the party (sent by API, or ready to open in WhatsApp). */
  const [done, setDone] = useState<{ sent: boolean; text: string; mobile: string } | null>(null);
  useEffect(() => {
    if (open) {
      setF({ payDate: todayIST(), amount: suggested && suggested > 0 ? String(suggested) : '', mode: 'cash', note: '' });
      setDone(null);
    }
  }, [open, suggested]);
  const save = useSave<{ wa?: { sent: boolean; text: string; mobile: string } }>({
    invalidate: ['parties', 'bookings', 'booking', 'payments', 'ledger', 'dashboard'],
    success: 'પેમેન્ટ સેવ થયું',
    onSuccess: (d) => {
      if (d.wa?.sent) toast.success('પાર્ટીને WhatsApp મોકલ્યો');
      if (d.wa && !d.wa.sent && d.wa.mobile) setDone(d.wa);
      else onClose();
    },
  });
  if (done)
    return (
      <Modal open={open} onClose={onClose} title="પેમેન્ટ સેવ થયું ✓"
        footer={<>
          <button className="btn-secondary" onClick={onClose}>બંધ કરો</button>
          <a className="btn-wa" href={waLink(done.mobile, done.text)} target="_blank" rel="noreferrer" onClick={onClose}>WhatsApp પર મોકલો</a>
        </>}>
        <div className="mb-2 text-sm text-slate-600">પાર્ટીને આ મેસેજ મોકલો:</div>
        <pre className="whitespace-pre-wrap rounded-lg bg-emerald-50 p-3 font-sans text-sm text-slate-800 ring-1 ring-emerald-200">{done.text}</pre>
        <div className="mt-2 text-[11px] text-slate-500">Settings → WhatsApp માં API ચાલુ કરી "પેમેન્ટ મળે ત્યારે રસીદ મોકલો" on કરશો તો આ મેસેજ જાતે જ જશે. મેસેજનું format પણ ત્યાંથી બદલાય.</div>
      </Modal>
    );
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="પેમેન્ટ મળ્યું"
      footer={
        <button className="btn-primary" disabled={save.isPending || !(Number(f.amount) > 0)} onClick={() => save.mutate({ method: 'post', url: '/api/payments', body: { ...f, partyId, bookingId: bookingId ?? null } })}>
          સેવ કરો
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="રકમ ₹" required>
          <input className="input text-lg" inputMode="decimal" autoFocus value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        </Field>
        <Field label="તારીખ">
          <DateInput value={f.payDate} onChange={(v) => setF({ ...f, payDate: v })} />
        </Field>
        <Field label="કેવી રીતે" className="sm:col-span-2">
          <div className="grid grid-cols-3 gap-2">
            {PAY_MODES.map((k) => [k, MODE_LABEL[k]] as const).map(([k, l]) => (
              <button key={k} type="button" className={f.mode === k ? 'btn-primary' : 'btn-secondary'} onClick={() => setF({ ...f, mode: k })}>
                {l}
              </button>
            ))}
          </div>
        </Field>
        <Field label="નોંધ" className="sm:col-span-2">
          <input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}
