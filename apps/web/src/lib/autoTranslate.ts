import { useAuth } from './store';
import { GU_EN } from './guEn';

const GU = /[\u0A80-\u0AFF]/;
/** a run of Gujarati words (with the spaces / punctuation between them) */
const RUN = /[\u0A80-\u0AFF][\u0A80-\u0AFF\s/(),.:?!–\-]*[\u0A80-\u0AFF]|[\u0A80-\u0AFF]/g;
const cache = new Map<string, string>();

/** true when Gujarati source text should be shown in English */
export const toEnglish = () => (useAuth.getState().session?.user.language ?? 'en') !== 'gu';

/** Gujarati text → English (exact phrase first, then word-runs inside a mixed string). */
export function gu2en(s: string): string {
  if (!GU.test(s)) return s;
  const hit = cache.get(s);
  if (hit !== undefined) return hit;
  const lead = s.match(/^\s*/)![0];
  const tail = s.match(/\s*$/)![0];
  const core = s.trim();
  // word-runs only inside mixed text ("3 ફોટો ઉમેર્યા"), so a user's own Gujarati notes are left alone
  const out = GU_EN[core] !== undefined ? lead + GU_EN[core] + tail : /[A-Za-z0-9₹]/.test(s) ? s.replace(RUN, (r) => GU_EN[r.trim()] ?? r) : s;
  cache.set(s, out);
  return out;
}

/** For text outside JSX (confirm dialogs): English unless the user chose Gujarati. */
export const tx = (s: string) => (toEnglish() ? gu2en(s) : s);

const fix = (v: unknown): unknown => (typeof v === 'string' ? gu2en(v) : Array.isArray(v) ? v.map(fix) : v);

/** Translate string children and string props of an element (used by the JSX runtime). */
export function translateProps(props: Record<string, unknown> | null | undefined) {
  if (!props || !toEnglish()) return props;
  let out: Record<string, unknown> | null = null;
  for (const k in props) {
    if (k === 'value' || k === 'defaultValue') continue; // typed data stays as typed
    const v = props[k];
    if (typeof v === 'string' ? GU.test(v) : k === 'children' && Array.isArray(v)) {
      const n = fix(v);
      if (n !== v) (out ??= { ...props })[k] = n;
    }
  }
  return out ?? props;
}
