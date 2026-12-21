/** Small colourful tag before a party name: Inq = enquiry, Hold = date kept for the client. */
export function StatusTag({ status, className = 'mr-1' }: { status?: string; className?: string }) {
  if (status !== 'enquiry' && status !== 'hold') return null;
  const hold = status === 'hold';
  return (
    <span className={`${className} inline-block rounded px-1 align-middle text-[9px] font-bold uppercase leading-[14px] text-white shadow-sm bg-gradient-to-r ${hold ? 'from-amber-500 to-yellow-500' : 'from-orange-500 to-pink-500'}`}>
      {hold ? 'Hold' : 'Inq'}
    </span>
  );
}
