import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Download, ImagePlus, Loader2, Share2, Trash2, X } from 'lucide-react';
import { api, errText } from '@/lib/api';
import { toast, useAuth } from '@/lib/store';
import { fileToJpeg, downloadBlob } from '@/lib/files';
import { cx } from './ui';
import { tx } from '@/lib/autoTranslate';

type Photo = { id: string; createdAt: string };

/** Loads a photo with the login token (an <img src> can't send it) and returns an object URL. */
function usePhotoUrl(id: string) {
  const token = useAuth((s) => s.token);
  const q = useQuery({
    queryKey: ['photo', id],
    staleTime: Infinity,
    gcTime: 10 * 60_000,
    queryFn: async () => {
      const res = await fetch(`/api/photos/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error('photo');
      return res.blob();
    },
  });
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!q.data) return;
    const u = URL.createObjectURL(q.data);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [q.data]);
  return { url, blob: q.data };
}

function Thumb({ id, onOpen }: { id: string; onOpen: () => void }) {
  const { url } = usePhotoUrl(id);
  return (
    <button type="button" onClick={onOpen} className="aspect-square overflow-hidden rounded-lg bg-slate-100">
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <Loader2 className="m-auto h-5 w-5 animate-spin text-slate-400" />}
    </button>
  );
}

function Viewer({ id, onClose, onDelete, canEdit }: { id: string; onClose: () => void; onDelete: () => void; canEdit: boolean }) {
  const { url, blob } = usePhotoUrl(id);
  const share = async () => {
    if (!blob) return;
    const file = new File([blob], `photo-${id.slice(0, 6)}.jpg`, { type: blob.type || 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => undefined);
    else downloadBlob(blob, file.name);
  };
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90" onClick={onClose}>
      <div className="flex justify-end gap-2 p-3" onClick={(e) => e.stopPropagation()}>
        <button className="rounded-full bg-white/15 p-2.5 text-white" onClick={share} aria-label="Share"><Share2 className="h-5 w-5" /></button>
        {blob && <button className="rounded-full bg-white/15 p-2.5 text-white" onClick={() => downloadBlob(blob, `photo-${id.slice(0, 6)}.jpg`)} aria-label="Download"><Download className="h-5 w-5" /></button>}
        {canEdit && <button className="rounded-full bg-red-500/80 p-2.5 text-white" onClick={onDelete} aria-label="Delete"><Trash2 className="h-5 w-5" /></button>}
        <button className="rounded-full bg-white/15 p-2.5 text-white" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex flex-1 items-center justify-center p-2">{url ? <img src={url} alt="" className="max-h-full max-w-full rounded" /> : <Loader2 className="h-8 w-8 animate-spin text-white" />}</div>
    </div>
  );
}

/** Camera / gallery buttons. Hidden inputs: capture opens the back camera on phones. */
function PickButtons({ onFiles, busy }: { onFiles: (f: File[]) => void; busy?: boolean }) {
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const take = (e: ChangeEvent<HTMLInputElement>) => {
    const f = [...(e.target.files ?? [])];
    e.target.value = '';
    if (f.length) onFiles(f);
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" disabled={busy} onClick={() => cam.current?.click()} className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60">
        <Camera className="h-5 w-5" /> કેમેરા
      </button>
      <button type="button" disabled={busy} onClick={() => gal.current?.click()} className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-pink-500 to-orange-500 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60">
        <ImagePlus className="h-5 w-5" /> ગેલેરી
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={take} />
      <input ref={gal} type="file" accept="image/*" multiple className="hidden" onChange={take} />
    </div>
  );
}

/** Upload files one by one to a saved booking. Returns how many went up. */
export async function uploadPhotos(bookingId: string, files: File[], onProgress?: (done: number) => void) {
  let done = 0;
  for (const f of files) {
    try {
      await api.upload(`/api/bookings/${bookingId}/photos`, await fileToJpeg(f), 'image/jpeg');
      done++;
      onProgress?.(done);
    } catch (e) {
      toast.error(errText(e));
    }
  }
  return done;
}

/** Photos of a saved booking: grid + camera/gallery buttons. */
export function BookingPhotos({ bookingId, canEdit }: { bookingId: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const key = ['booking-photos', bookingId];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Photo[]>(`/api/bookings/${bookingId}/photos`) });
  const [busy, setBusy] = useState<string>();
  const [open, setOpen] = useState<string>();
  const add = async (files: File[]) => {
    setBusy(`0/${files.length}`);
    const n = await uploadPhotos(bookingId, files, (d) => setBusy(`${d}/${files.length}`));
    setBusy(undefined);
    if (n) toast.success(`${n} ફોટો ઉમેર્યા`);
    qc.invalidateQueries({ queryKey: key });
  };
  const del = async (id: string) => {
    if (!confirm(tx('આ ફોટો કાઢી નાખવો છે?'))) return;
    try {
      await api.del(`/api/photos/${id}`);
      setOpen(undefined);
      qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error(errText(e));
    }
  };
  const list = q.data ?? [];
  if (!canEdit && !list.length) return null;
  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold">ફોટો {list.length > 0 && <span className="text-slate-500">({list.length})</span>}</div>
        {busy && <div className="flex items-center gap-1 text-xs text-brand-700"><Loader2 className="h-3.5 w-3.5 animate-spin" /> અપલોડ {busy}</div>}
      </div>
      {list.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {list.map((p) => <Thumb key={p.id} id={p.id} onOpen={() => setOpen(p.id)} />)}
        </div>
      )}
      {canEdit && <PickButtons onFiles={add} busy={!!busy} />}
      {open && <Viewer id={open} canEdit={canEdit} onClose={() => setOpen(undefined)} onDelete={() => del(open)} />}
    </div>
  );
}

/** For a new booking: photos picked before saving, uploaded right after save. */
export function PendingPhotos({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const urls = useRef(new Map<File, string>());
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const urlOf = (f: File) => {
    let u = urls.current.get(f);
    if (!u) urls.current.set(f, (u = URL.createObjectURL(f)));
    return u;
  };
  return (
    <div className="card space-y-3 p-4">
      <div className="text-sm font-bold">ફોટો {files.length > 0 && <span className="text-slate-500">({files.length})</span>}</div>
      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {files.map((f, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-lg bg-slate-100">
              <img src={urlOf(f)} alt="" className="h-full w-full object-cover" />
              <button type="button" className={cx('absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white')} onClick={() => onChange(files.filter((x) => x !== f))} aria-label="Remove">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <PickButtons onFiles={(f) => onChange([...files, ...f])} />
      <div className="text-[11px] text-slate-500">બુકિંગ સેવ થશે ત્યારે ફોટો અપલોડ થશે.</div>
    </div>
  );
}
