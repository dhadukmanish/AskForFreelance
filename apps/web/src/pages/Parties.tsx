import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FileDown, Landmark, Loader2, MessageCircle, Plus, QrCode, Trash2, Users } from 'lucide-react';
import { bankMessage, fmtDate, money, pendingMessage, todayIST } from '@aff/shared';
import { api, errText } from '@/lib/api';
import { toast } from '@/lib/store';
import { tx } from '@/lib/autoTranslate';
import { MODE_LABEL, partyColor, useCan, useCompany, useParties, waLink, type Party } from '@/lib/hooks';
import { Empty, Loading, Modal, Money, PageHeader, SearchBox, cx } from '@/components/ui';
import { PartyModal, PaymentModal } from '@/components/Forms';
import { UpiQrModal } from '@/components/UpiQr';
import { drawLedger, ledgerPdf } from '@/lib/ledgerPdf';
import { downloadBlob } from '@/lib/files';

export default function Parties() {
  const q = useParties();
  const allow = useCan();
  const [s, setS] = useState('');
  const [edit, setEdit] = useState<Partial<Party> | null>(null);
  const [dueOnly, setDueOnly] = useState(false);
  if (q.isLoading) return <Loading />;
  const rows = (q.data ?? []).filter((p) => (!dueOnly || (p.balance ?? 0) > 0) && `${p.name} ${p.company} ${p.mobile} ${p.city}`.toLowerCase().includes(s.toLowerCase()));
  const totalDue = (q.data ?? []).reduce((a, p) => a + Math.max(0, p.balance ?? 0), 0);
  return (
    <div>
      <PageHeader title="પાર્ટી" subtitle={<>કુલ બાકી <Money v={totalDue} className="font-semibold text-[#B10E1C]" /></>} actions={allow('write') && <button className="btn-primary" onClick={() => setEdit({})}><Plus className="h-4 w-4" /> નવી પાર્ટી</button>} />
      <div className="mb-3 flex gap-2">
        <SearchBox value={s} onChange={setS} placeholder="નામ, મોબાઇલ, શહેર…" className="flex-1" />
        <button className={dueOnly ? 'btn-primary' : 'btn-secondary'} onClick={() => setDueOnly(!dueOnly)}>ફક્ત બાકી</button>
      </div>
      <div className="card">
        {rows.length ? (
          rows.map((p) => (
            <Link key={p.id} to={`/parties/${p.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-slate-50">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: partyColor(p.color) }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.name}</div>
                <div className="truncate text-xs text-slate-500">{[p.company, p.mobile, p.city].filter(Boolean).join(' · ')}</div>
              </div>
              <div className="text-right">
                <Money v={p.balance} className={cx('font-semibold', (p.balance ?? 0) > 0 ? 'text-[#B10E1C]' : 'text-slate-500')} />
                <div className="text-[11px] text-slate-500">બાકી</div>
              </div>
            </Link>
          ))
        ) : (
          <Empty icon={<Users className="h-10 w-10" />} title="કોઈ પાર્ટી નથી" />
        )}
      </div>
      <PartyModal open={!!edit} value={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

interface Ledger {
  party: Party;
  billed: number;
  paid: number;
  balance: number;
  ledger: { type: 'booking' | 'payment'; id: string; date: string; ref: string; note: string; debit: number; credit: number; balance: number }[];
}

export function PartyLedger() {
  const { id } = useParams();
  const allow = useCan();
  const company = useCompany();
  const q = useQuery({ queryKey: ['ledger', id], queryFn: () => api.get<Ledger>(`/api/parties/${id}/ledger`) });
  const [pay, setPay] = useState(false);
  const [edit, setEdit] = useState(false);
  const [qr, setQr] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [preview, setPreview] = useState<string[] | null>(null);
  const nav = useNavigate();
  const qc = useQueryClient();
  if (q.isLoading || !q.data) return <Loading />;
  const { party: p, ledger } = q.data;
  const sum = q.data;
  const reminder = pendingMessage(company.data ?? {}, p.name, q.data.balance);
  const to = p.whatsapp || p.mobile;
  /** Ledger PDF: on a phone the share sheet (WhatsApp) gets the file; elsewhere it downloads and WhatsApp opens. */
  const sharePdf = async () => {
    setPdfBusy(true);
    try {
      const blob = await ledgerPdf({ party: p, billed: sum.billed, paid: sum.paid, balance: sum.balance, rows: ledger }, company.data ?? {});
      const name = `Ledger-${p.name.replace(/[^\w]+/g, '-').slice(0, 30)}-${todayIST()}.pdf`;
      const file = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: reminder }).catch(() => undefined);
      else {
        downloadBlob(blob, name);
        if (to) window.open(waLink(to, reminder), '_blank');
      }
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setPdfBusy(false);
    }
  };
  const showPreview = async () => {
    setPdfBusy(true);
    try {
      const pages = await drawLedger({ party: p, billed: sum.billed, paid: sum.paid, balance: sum.balance, rows: ledger }, company.data ?? {});
      setPreview(pages.map((c) => c.toDataURL('image/jpeg', 0.85)));
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setPdfBusy(false);
    }
  };
  const remove = async () => {
    if (ledger.length > 0) return toast.error(tx('આ પાર્ટીના બુકિંગ કે પેમેન્ટ છે, એટલે કાઢી શકાય નહીં.'));
    if (!confirm(`${p.name}${tx(' ને કાઢી નાખવી છે?')}`)) return;
    try {
      await api.del(`/api/parties/${p.id}`);
      qc.invalidateQueries({ queryKey: ['parties'] });
      toast.success('પાર્ટી હટાવી');
      nav('/parties', { replace: true });
    } catch (e) {
      toast.error(errText(e));
    }
  };

  return (
    <div className="space-y-3">
      <div className="card bg-brand-600 p-4 text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-lg font-bold">{p.name}</div>
            <div className="truncate text-xs opacity-85">{[p.company, p.mobile, p.city].filter(Boolean).join(' · ')}</div>
          </div>
          <div className="flex shrink-0 gap-1.5">
            {allow('write') && <button className="rounded bg-white/15 px-2.5 py-1 text-xs font-semibold" onClick={() => setEdit(true)}>બદલો</button>}
            {allow('settings') && <button className="rounded bg-red-500/80 px-2 py-1 text-white" onClick={remove} aria-label="પાર્ટી કાઢો" title="પાર્ટી કાઢો"><Trash2 className="h-3.5 w-3.5" /></button>}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded bg-white/15 p-2"><div className="text-[11px] opacity-85">કુલ ચાર્જ</div><Money v={q.data.billed} className="font-bold" /></div>
          <div className="rounded bg-white/15 p-2"><div className="text-[11px] opacity-85">મળ્યા</div><Money v={q.data.paid} className="font-bold" /></div>
          <div className="rounded bg-white p-2 text-[#B10E1C]"><div className="text-[11px]">બાકી</div><Money v={q.data.balance} className="font-bold" /></div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {allow('write') && <button className="btn-primary py-2.5" onClick={() => setPay(true)}><Plus className="h-4 w-4" /> પેમેન્ટ મળ્યું</button>}
        <a className={cx('btn-wa py-2.5', !to && 'pointer-events-none opacity-50')} href={waLink(to, reminder)} target="_blank" rel="noreferrer">
          <MessageCircle className="h-4 w-4" /> બાકીની યાદ
        </a>
        {q.data.balance > 0 && <button className="btn-secondary py-2.5" onClick={() => setQr(true)}><QrCode className="h-4 w-4" /> બાકીનો QR</button>}
        <button className="btn-secondary py-2.5" disabled={pdfBusy} onClick={showPreview}>
          {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Ledger Preview
        </button>
        <button className="btn-wa py-2.5" disabled={pdfBusy} onClick={sharePdf}>
          {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Ledger PDF → WhatsApp
        </button>
        <a className={cx('btn-secondary py-2.5', !to && 'pointer-events-none opacity-50')} href={waLink(to, bankMessage(company.data ?? {}))} target="_blank" rel="noreferrer">
          <Landmark className="h-4 w-4" /> Bank details
        </a>
      </div>
      <div className="card">
        <div className="border-b border-line px-4 py-2.5 text-sm font-semibold">ખાતું (બુકિંગ + પેમેન્ટ)</div>
        {ledger.length ? (
          ledger.map((r) => {
            const body = (
              <>
                <div className="w-20 shrink-0 text-xs text-slate-500">{fmtDate(r.date)}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.type === 'booking' ? `બુકિંગ ${r.ref}` : `પેમેન્ટ · ${MODE_LABEL[r.ref] ?? r.ref}`}</div>
                  {r.note && <div className="truncate text-xs text-slate-500">{r.note}</div>}
                </div>
                <div className="text-right">
                  <div className={cx('text-sm font-semibold', r.credit ? 'text-[#0E700E]' : '')}>{r.credit ? `− ${money(r.credit)}` : money(r.debit)}</div>
                  <div className="text-[11px] text-slate-500">બાકી {money(r.balance)}</div>
                </div>
              </>
            );
            return r.type === 'booking' ? (
              <Link key={r.id} to={`/bookings/${r.id}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 hover:bg-slate-50">{body}</Link>
            ) : (
              <div key={r.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0">{body}</div>
            );
          })
        ) : (
          <Empty title="હજી કોઈ વ્યવહાર નથી" />
        )}
      </div>
      <PaymentModal open={pay} partyId={p.id} suggested={q.data.balance} onClose={() => setPay(false)} />
      <PartyModal open={edit} value={p} onClose={() => setEdit(false)} />
      <Modal open={!!preview} onClose={() => setPreview(null)} title={`Ledger · ${p.name}`} size="lg"
        footer={<>
          <button className="btn-secondary" onClick={() => setPreview(null)}>Close</button>
          <button className="btn-wa" disabled={pdfBusy} onClick={sharePdf}><FileDown className="h-4 w-4" /> PDF → WhatsApp</button>
        </>}>
        <div className="space-y-3 bg-slate-100 p-2">{preview?.map((src, i) => <img key={i} src={src} alt={`Page ${i + 1}`} className="w-full rounded shadow" />)}</div>
      </Modal>
      <UpiQrModal open={qr} onClose={() => setQr(false)} partyName={p.name} mobile={to} amount={q.data.balance} />
    </div>
  );
}
