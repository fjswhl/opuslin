import { modes, changedKey, type KeyChoice, type Mode } from '../engine/modes';

// Public links carry only a catalogue id and a key choice. A private file's
// fingerprint is used for local preferences and the owner's library only.
export const validShift = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= 12;

export async function scoreIdentity(source: File, id?: string) {
  if (id) return 'catalog:' + id;
  if (!crypto.subtle) return '';
  const bytes = await crypto.subtle.digest('SHA-256', await source.arrayBuffer());
  return (
    'file:' + Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
  );
}

function encode({ semitones, arrangement }: KeyChoice) {
  return (
    String(semitones) +
    (arrangement ? '/' + arrangement.mode + '/' + (arrangement.smart ? 'smart' : 'standard') : '')
  );
}
function decode(value: string): KeyChoice | undefined {
  const match = /^(-?\d{1,2})(?:\/([a-zA-Z]+)\/(smart|standard))?$/.exec(value);
  if (!match || !validShift(Number(match[1]))) return;
  const semitones = Number(match[1]);
  if (!match[2]) return { semitones };
  if (Object.hasOwn(modes, match[2]))
    return { semitones, arrangement: { mode: match[2] as Mode, smart: match[3] === 'smart' } };
}
export function rememberedShift(identity: string): KeyChoice {
  try {
    const value = identity && localStorage.getItem('opuslin.key.' + identity);
    if (value) return decode(value) ?? { semitones: 0 };
  } catch {
    /* Local storage is optional. */
  }
  return { semitones: 0 };
}
export function rememberShift(identity: string, choice?: KeyChoice) {
  if (!identity) return false;
  try {
    if (choice && changedKey(choice))
      localStorage.setItem('opuslin.key.' + identity, encode(choice));
    else localStorage.removeItem('opuslin.key.' + identity);
    return true;
  } catch {
    return false;
  }
}
const publicId = /^[A-Za-z0-9_-]{1,128}$/;
export function shareKey(id: string, choice: KeyChoice, time?: number) {
  if (!publicId.test(id) || !validShift(choice.semitones)) return '';
  const url = new URL('/key/' + id + '/' + encode(choice), location.origin);
  if (time !== undefined && Number.isFinite(time) && time >= 0) {
    url.searchParams.set('t', String(Math.floor(time)));
  }
  return url.href;
}
export function sharedKey(pathOrHash: string) {
  const clean = pathOrHash.replace(/^[#/]+/, '').replace(/\/$/, '');
  const [prefix, id, ...parts] = clean.split('/');
  if (prefix !== 'key' || !publicId.test(id)) return;
  const choice = decode(parts.join('/'));
  if (choice) return { id, choice };
}
export type KeyVersion = KeyChoice & { identity: string; name: string };
export function versionLabel(v: KeyVersion) {
  return (v.arrangement ? 'key-v2|' : 'key-v1|') + encode(v) + '|' + v.identity + '|' + v.name;
}
export function keyVersion(label: string | null): KeyVersion | null {
  const match = /^key-v([12])\|([^|]+)\|(catalog:[\w-]{1,128}|file:[a-f0-9]{64})\|(.{1,48})$/u.exec(
    label ?? '',
  );
  if (!match) return null;
  const choice = decode(match[2]);
  if (!choice || !!choice.arrangement !== (match[1] === '2')) return null;
  return { ...choice, identity: match[3], name: match[4] };
}
