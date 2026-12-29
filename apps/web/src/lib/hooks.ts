import { useQuery } from '@tanstack/react-query';
import { can, type Permission } from '@aff/shared';
import { api } from './api';
import { useAuth } from './store';

export interface Party {
  id: string;
  name: string;
  company: string;
  mobile: string;
  whatsapp: string;
  city: string;
  gstin: string;
  notes: string;
  color?: string;
  isActive: boolean;
  billed?: number;
  paid?: number;
  balance?: number;
}
export type ItemKind = 'day' | 'slot' | 'project';
export interface SlotDef { name: string; from: string; to: string; rate: number }
export interface Item {
  id: string;
  name: string;
  category: string;
  kind: ItemKind;
  unit: 'day' | 'hour' | 'piece' | 'person' | 'event';
  rate: number;
  stockQty: number;
  slots: SlotDef[];
  capacity: number;
  capacityPeriod: 'week' | 'month';
  color: string;
  isActive: boolean;
  isDefault?: boolean;
}
export interface BookingLine { id?: string; itemId: string; qty: number; rate: number; days: number; slot: string; lineDate?: string | null; event?: string; venue?: string; amount?: number; itemName?: string; kind?: ItemKind; unit?: string }
export interface Payment { id: string; partyId: string; bookingId: string | null; payDate: string; amount: number; mode: string; note: string; partyName?: string; bookingNo?: string | null }
export interface Booking {
  id: string;
  bookingNo: string;
  partyId: string;
  fromDate: string;
  toDate: string;
  venue: string;
  event: string;
  status: 'enquiry' | 'hold' | 'confirmed' | 'done' | 'cancelled';
  coupleName?: string;
  dataDelivered?: boolean;
  dataSize?: string;
  guests: number;
  extraCharges: number;
  discount: number;
  lumpSum?: boolean;
  color?: string;
  deposit: number;
  deliveryDate: string | null;
  workStatus: '' | 'received' | 'editing' | 'delivered';
  notes: string;
  total: number;
  paid: number;
  balance: number;
  party?: Party;
  partyName?: string;
  partyMobile?: string;
  partyColor?: string;
  lines?: BookingLine[];
  items?: { itemId: string; name: string; qty: number; slot: string; color: string; date?: string | null; event?: string; venue?: string }[];
  payments?: Payment[];
}

export const useParties = (all = false) => useQuery({ queryKey: ['parties', all], queryFn: () => api.get<Party[]>(`/api/parties${all ? '?all=1' : ''}`) });
export const useItems = (all = false) => useQuery({ queryKey: ['items', all], queryFn: () => api.get<Item[]>(`/api/items${all ? '?all=1' : ''}`) });
export const useCompany = () => useQuery({ queryKey: ['company'], queryFn: () => api.get<Record<string, any>>('/api/settings/company') });

/** What the signed-in user's role may do (the API enforces the same rules). */
export function useCan() {
  const role = useAuth((s) => s.session?.user.role);
  return (p: Permission) => can(role, p);
}

export const KIND_LABEL: Record<ItemKind, string> = { day: 'દિવસ પ્રમાણે', slot: 'Slot પ્રમાણે', project: 'Project' };
export const UNIT_LABEL: Record<string, string> = { day: 'દિવસ', hour: 'કલાક', piece: 'નંગ', person: 'વ્યક્તિ', event: 'પ્રસંગ' };
export const STATUS_LABEL: Record<string, string> = { enquiry: 'પૂછપરછ', hold: 'હોલ્ડ', confirmed: 'કન્ફર્મ', done: 'પૂરું', cancelled: 'રદ' };
export const MODE_LABEL: Record<string, string> = { cash: 'રોકડ', upi: 'UPI', bank: 'બેંક', cheque: 'ચેક' };
/** Modes offered when taking money (cheque kept only to show old entries). */
export const PAY_MODES = ['cash', 'upi', 'bank'] as const;
export const WORK_LABEL: Record<string, string> = { received: 'મળ્યું', editing: 'ચાલુ', delivered: 'આપ્યું' };

/** Calendar colours a party can take (drawn as a light tint, so text stays dark). */
export const PARTY_COLORS = ['#5B5FC7', '#0F6CBD', '#038387', '#0B6A0B', '#986F0B', '#BC4B09', '#C50F1F', '#B4235A', '#8764B8', '#616161'];
/** Colour of a party with none chosen. */
export const DEFAULT_PARTY_COLOR = '#7F85F5';
export const partyColor = (c?: string | null) => c || DEFAULT_PARTY_COLOR;

/** wa.me link (free, opens WhatsApp with the text ready). */
export function waLink(mobile: string, text: string) {
  const d = (mobile || '').replace(/\D/g, '');
  const n = d.length === 10 ? `91${d}` : d;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
