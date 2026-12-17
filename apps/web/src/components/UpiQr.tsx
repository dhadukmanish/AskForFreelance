import { useEffect, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { Download, MessageCircle, Share2 } from 'lucide-react';
import { money, pendingMessage, upiLink } from '@aff/shared';
import { useCompany, waLink } from '@/lib/hooks';
import { Modal } from './ui';

/**
 * UPI QR for a pending amount, drawn on a canvas as a card (business name, party, amount, UPI id),
 * so it can be shared as an image on WhatsApp (phone share sheet) or downloaded.
 */
export function UpiQrModal({ open, onClose, partyName, mobile, amount }: { open: boolean; onClose: () => void; partyName: string; mobile?: string; amount: number }) {
  const company = useCompany();
  const p = company.data ?? {};
  const link = upiLink(p, amount, partyName);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [png, setPng] = useState<Blob | null>(null);
  const text = pendingMessage(p, partyName, amount);

  useEffect(() => {
    if (!open || !link) return;
    const c = canvas.current;
    if (!c) return;
    const qr = qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    const n = qr.getModuleCount();
    const W = 640, cell = Math.floor(460 / n), size = cell * n, top = 150;
    c.width = W;
    c.height = top + size + 170;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#242424';
    g.textAlign = 'center';
    g.font = 'bold 34px "Segoe UI", "Noto Sans Gujarati", sans-serif';
    g.fillText(String(p.name || '').toUpperCase(), W / 2, 60);
    g.font = '24px "Segoe UI", "Noto Sans Gujarati", sans-serif';
    g.fillStyle = '#616161';
    g.fillText(partyName, W / 2, 105);
    g.fillStyle = '#000000';
    const x0 = (W - size) / 2;
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) g.fillRect(x0 + col * cell, top + r * cell, cell, cell);
    g.fillStyle = '#B10E1C';
    g.font = 'bold 40px "Segoe UI", sans-serif';
    g.fillText(money(amount), W / 2, top + size + 65);
    g.fillStyle = '#424242';
    g.font = '24px "Segoe UI", sans-serif';
    g.fillText(`UPI: ${p.upiId}`, W / 2, top + size + 110);
    g.fillText('Scan with any UPI app to pay', W / 2, top + size + 145);
    c.toBlob((b) => setPng(b), 'image/png');
  }, [open, link, amount, partyName, p.name, p.upiId]);

  const file = png ? new File([png], `${partyName.replace(/[^\w]+/g, '-') || 'payment'}-qr.png`, { type: 'image/png' }) : null;
  const canShare = !!file && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] });
  const download = () => {
    if (!png) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(png);
    a.download = file!.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <Modal open={open} onClose={onClose} title={`QR · ${partyName}`}>
      {!p.upiId ? (
        <p className="text-sm text-slate-600">QR માટે Business profile (Settings → Business) માં <b>UPI ID</b> નાખો.</p>
      ) : (
        <div className="space-y-3">
          <canvas ref={canvas} className="mx-auto w-full max-w-[320px] rounded border border-line" aria-label={`${money(amount)} નો UPI QR`} />
          <div className="grid grid-cols-2 gap-2">
            {canShare ? (
              <button className="btn-wa py-2.5" onClick={() => navigator.share({ files: [file!], text }).catch(() => undefined)}><Share2 className="h-4 w-4" /> QR શેર કરો</button>
            ) : (
              <button className="btn-secondary py-2.5" onClick={download} disabled={!png}><Download className="h-4 w-4" /> QR ડાઉનલોડ</button>
            )}
            <a className="btn-wa py-2.5" href={mobile ? waLink(mobile, text) : `https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> મેસેજ મોકલો</a>
          </div>
          <p className="text-xs text-slate-500">ફોન પર "QR શેર કરો" થી WhatsApp પસંદ કરો — QR ફોટો અને મેસેજ સાથે જશે. Computer પર QR ડાઉનલોડ કરી WhatsApp માં જોડો.</p>
        </div>
      )}
    </Modal>
  );
}
