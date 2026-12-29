import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileText, Loader2, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { addDays, fmtDate, money, quotationTotal, todayIST, type QuotationInput } from '@aff/shared';
import { api, errText } from '@/lib/api';
import { useCompany, useItems, useParties, waLink } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/store';
import { downloadBlob } from '@/lib/files';
import { drawQuotation, quotationFileName, quotationPdf, type QuoteDoc } from '@/lib/quotePdf';
import { Combo, Empty, Field, Loading, Modal, Money, PageHeader, cx } from '@/components/ui';
import { DateInput } from '@/components/DateInput';

type Row = { key: number; date: string; event: string; service: string; qty: string; rate: string };
type Saved = QuotationInput & { id: string; quoteNo: string; total: number };
let seq = 1;
const blank = (date = ''): Row => ({ key: seq++, date, event: '', service: '', qty: '1', rate: '' });

/** /quotations = list, /quotations/new and /quotations/:id = editor */
export default function Quotations() {
  const { id } = useParams();
  return id ? <Editor id={id === 'new' ? undefined : id} /> : <List />;
}

function List() {
  const t = useT();
  const q = useQuery({ queryKey: ['quotations'], queryFn: () => api.get<{ id: string; quoteNo: string; partyName: string; mobile: string; quoteDate: string; total: number }[]>('/api/quotations') });
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <PageHeader title={t('Quotations')} subtitle={t('Make a quotation and send it as a PDF on WhatsApp')} actions={<Link to="/quotations/new" className="btn-primary"><Plus className="h-4 w-4" /> {t('New quotation')}</Link>} />
      <div className="card overflow-hidden">
        {q.isLoading ? <Loading /> : q.data?.length ? (
          q.data.map((x) => (
            <Link key={x.id} to={`/quotations/${x.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-slate-50">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white"><FileText className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{x.partyName}</div>
                <div className="truncate text-xs text-slate-500">{x.quoteNo} · {fmtDate(x.quoteDate)}{x.mobile ? ` · ${x.mobile}` : ''}</div>
              </div>
              <Money v={x.total} className="font-bold text-emerald-700" />
            </Link>
          ))
        ) : (
          <Empty icon={<FileText className="h-10 w-10" />} title={t('No quotations yet')} action={<Link to="/quotations/new" className="btn-primary">{t('New quotation')}</Link>} />
        )}
      </div>
    </div>
  );
}

function Editor({ id }: { id?: string }) {
  const t = useT();
  const nav = useNavigate();
  const qc = useQueryClient();
  const company = useCompany();
  const parties = useParties();
  const items = useItems();
  const existing = useQuery({ queryKey: ['quotation', id], queryFn: () => api.get<Saved>(`/api/quotations/${id}`), enabled: !!id });

  const [partyName, setPartyName] = useState('');
  const [mobile, setMobile] = useState('');
  const [coupleName, setCoupleName] = useState('');
  const [venue, setVenue] = useState('');
  const [quoteDate, setQuoteDate] = useState(todayIST());
  const [validTill, setValidTill] = useState(addDays(todayIST(), 15));
  const [rows, setRows] = useState<Row[]>([blank()]);
  const [discount, setDiscount] = useState('');
  const [extra, setExtra] = useState('');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState<Saved | null>(null);
  const [busy, setBusy] = useState<string>();
  const [preview, setPreview] = useState<string[] | null>(null);

  // New quotation: start with the services marked "Default" in Items.
  const [defaultsDone, setDefaultsDone] = useState(false);
  useEffect(() => {
    if (defaultsDone || id || !items.data) return;
    setDefaultsDone(true);
    const defs = items.data.filter((i) => i.isDefault && i.isActive !== false);
    if (defs.length) setRows((rs) => (rs.length === 1 && !rs[0].service ? defs.map((d) => ({ ...blank(), service: d.name, rate: d.rate ? String(d.rate) : '' })) : rs));
  }, [items.data, id, defaultsDone]);

  useEffect(() => {
    const d = existing.data;
    if (!d) return;
    setSaved(d);
    setPartyName(d.partyName);
    setMobile(d.mobile);
    setCoupleName(d.coupleName);
    setVenue(d.venue);
    setQuoteDate(d.quoteDate);
    setValidTill(d.validTill);
    setRows(d.lines.map((l) => ({ key: seq++, date: l.date, event: l.event, service: l.service, qty: String(l.qty), rate: l.rate ? String(l.rate) : '' })));
    setDiscount(d.discount ? String(d.discount) : '');
    setExtra(d.extra ? String(d.extra) : '');
    setNotes(d.notes);
  }, [existing.data]);

  const body: QuotationInput = {
    partyName: partyName.trim().toUpperCase(),
    mobile,
    coupleName,
    venue,
    quoteDate,
    validTill,
    lines: rows.filter((r) => r.service.trim()).map((r) => ({ date: r.date, event: r.event, service: r.service.trim(), qty: Number(r.qty) || 0, rate: Number(r.rate) || 0 })),
    discount: Number(discount) || 0,
    extra: Number(extra) || 0,
    notes,
  };
  const { sub, total } = quotationTotal(body);
  const set = (k: number, f: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...f } : r)));
  const itemRate = (name: string) => items.data?.find((i) => i.name.toLowerCase() === name.trim().toLowerCase())?.rate;

  const save = async (): Promise<Saved | null> => {
    if (!body.partyName) return toast.error(t('Enter party name')), null;
    if (!body.lines.length) return toast.error(t('Add at least one service')), null;
    try {
      setBusy('save');
      const d = id || saved ? await api.put<Saved>(`/api/quotations/${saved?.id ?? id}`, body) : await api.post<Saved>('/api/quotations', body);
      setSaved(d);
      qc.invalidateQueries({ queryKey: ['quotations'] });
      if (!id && !saved) nav(`/quotations/${d.id}`, { replace: true });
      return d;
    } catch (e) {
      toast.error(errText(e));
      return null;
    } finally {
      setBusy(undefined);
    }
  };
  const doc = (d: Saved): QuoteDoc => ({ ...body, quoteNo: d.quoteNo });

  const pdf = async (mode: 'download' | 'share' | 'preview') => {
    const d = await save();
    if (!d) return;
    setBusy(mode);
    try {
      if (mode === 'preview') {
        const pages = await drawQuotation(doc(d), company.data ?? {});
        setPreview(pages.map((c) => c.toDataURL('image/jpeg', 0.85)));
        return;
      }
      const blob = await quotationPdf(doc(d), company.data ?? {});
      const name = quotationFileName(doc(d));
      const file = new File([blob], name, { type: 'application/pdf' });
      const text = `${t('Quotation')} ${d.quoteNo} — ${body.partyName}\n${t('Total')}: ${money(total)}\n\n${company.data?.name ?? ''}`;
      if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text }).catch(() => undefined);
      } else {
        downloadBlob(blob, name);
        if (mode === 'share') {
          toast.success(t('PDF downloaded — attach it in the WhatsApp chat'));
          window.open(mobile ? waLink(mobile, text) : `https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }
      }
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setBusy(undefined);
    }
  };
  const remove = async () => {
    if (!saved || !confirm(t('Delete this quotation?'))) return;
    await api.del(`/api/quotations/${saved.id}`).catch((e) => toast.error(errText(e)));
    qc.invalidateQueries({ queryKey: ['quotations'] });
    nav('/quotations', { replace: true });
  };

  if (id && existing.isLoading) return <Loading />;
  const head = (title: string, tone: string) => (
    <div className={cx('-mx-4 -mt-4 mb-3 rounded-t-[inherit] bg-gradient-to-r px-4 py-2.5 text-sm font-bold text-white', tone)}>{title}</div>
  );
  return (
    <div className="mx-auto max-w-3xl space-y-3 pb-40 lg:pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">{saved ? `${t('Quotation')} ${saved.quoteNo}` : t('New quotation')}</h1>
          <p className="text-xs text-slate-500">{t('A quotation does not block any date.')}</p>
        </div>
        {saved && <button className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={remove} aria-label={t('Delete')}><Trash2 className="h-5 w-5" /></button>}
      </div>

      <div className="card relative z-[3] p-4">
        {head(t('Quotation for'), 'from-indigo-600 to-blue-500')}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('Party name')} required>
            <Combo items={parties.data ?? []} value={partyName} getKey={(x) => x.id} getLabel={(x) => x.name}
              onSelect={(x) => { setPartyName(x.name); setMobile(x.whatsapp || x.mobile); }}
              onTextChange={(v) => setPartyName(v.toUpperCase())} placeholder={t('Type name or pick a party')} />
          </Field>
          <Field label={t('Mobile / WhatsApp')}><input className="input" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} /></Field>
          <Field label={t('Couple name')}><input className="input" value={coupleName} onChange={(e) => setCoupleName(e.target.value)} placeholder={t('Optional')} /></Field>
          <Field label={t('Venue')}><input className="input" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder={t('Optional')} /></Field>
          <Field label={t('Quotation date')}><DateInput value={quoteDate} onChange={setQuoteDate} /></Field>
          <Field label={t('Valid till')}><DateInput value={validTill} min={quoteDate} onChange={setValidTill} /></Field>
        </div>
      </div>

      <div className="card relative z-[2] p-4">
        {head(t('Services'), 'from-brand-600 to-violet-500')}
        <datalist id="qt-services">{(items.data ?? []).map((i) => <option key={i.id} value={i.name} />)}</datalist>
        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={r.key} className="rounded-lg border border-line bg-slate-50/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                {rows.length > 1 && <button className="rounded p-1 text-slate-400 hover:text-red-600" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label={t('Remove')}><Trash2 className="h-4 w-4" /></button>}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[150px_1fr_1.4fr_70px_110px]">
                <Field label={t('Date')}><DateInput value={r.date} onChange={(v) => set(r.key, { date: v })} /></Field>
                <Field label={t('Event')}><input className="input" value={r.event} onChange={(e) => set(r.key, { event: e.target.value })} placeholder="Haldi, Wedding…" /></Field>
                <Field label={t('Service')} required className="col-span-2 sm:col-span-1">
                  <input className="input" list="qt-services" value={r.service}
                    onChange={(e) => { const v = e.target.value; const rate = itemRate(v); set(r.key, { service: v, ...(rate && !r.rate ? { rate: String(rate) } : {}) }); }}
                    placeholder={t('Candid photo, Drone…')} />
                </Field>
                <Field label={t('Qty')}><input className="input" inputMode="decimal" value={r.qty} onChange={(e) => set(r.key, { qty: e.target.value })} /></Field>
                <Field label={t('Rate ₹')}><input className="input" inputMode="decimal" value={r.rate} onChange={(e) => set(r.key, { rate: e.target.value })} placeholder="0" /></Field>
              </div>
              <div className="mt-1 text-right text-xs text-slate-500">{t('Amount')}: <b className="text-slate-800">{money((Number(r.qty) || 0) * (Number(r.rate) || 0))}</b></div>
            </div>
          ))}
        </div>
        <button className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-300 bg-white py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
          onClick={() => setRows([...rows, blank(rows[rows.length - 1]?.date ?? '')])}>
          <Plus className="h-4 w-4" /> {t('Add service')}
        </button>
      </div>

      <div className="card p-4">
        {head(t('Amount'), 'from-emerald-600 to-teal-500')}
        <div className="grid grid-cols-2 gap-2">
          <Field label={t('Extra charges ₹')}><input className="input" inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} /></Field>
          <Field label={t('Discount ₹')}><input className="input" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
        </div>
        <div className="mt-3 space-y-1.5 rounded-lg bg-slate-800 p-3 text-white">
          <div className="flex justify-between text-sm text-white/80"><span>{t('Sub total')}</span><span>{money(sub)}</span></div>
          <div className="flex justify-between border-t border-white/15 pt-1.5 text-lg font-bold"><span>{t('Grand total')}</span><span>{money(total)}</span></div>
        </div>
      </div>

      <div className="card p-4">
        {head(t('Notes / Terms'), 'from-amber-500 to-orange-400')}
        <textarea className="input min-h-[90px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('e.g. 50% advance to confirm the date. Travel extra outside the city.')} />
        <p className="mt-1 text-[11px] text-slate-500">{t('Terms from Settings → Business are added below these notes. Logo, bank and UPI come from there too.')}</p>
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-line bg-white/95 p-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4">
          <button className="btn-secondary py-2.5" disabled={!!busy} onClick={save}>{busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{t('Save')}</button>
          <button className="btn-secondary py-2.5" disabled={!!busy} onClick={() => pdf('preview')}>{busy === 'preview' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}{t('Preview')}</button>
          <button className="btn-secondary py-2.5" disabled={!!busy} onClick={() => pdf('download')}>{busy === 'download' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}PDF</button>
          <button className="btn-wa py-2.5" disabled={!!busy} onClick={() => pdf('share')}>{busy === 'share' ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}WhatsApp</button>
        </div>
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={t('Quotation preview')} size="lg">
        <div className="space-y-3 bg-slate-100 p-2">{preview?.map((src, i) => <img key={i} src={src} alt={`Page ${i + 1}`} className="w-full rounded shadow" />)}</div>
      </Modal>
    </div>
  );
}
