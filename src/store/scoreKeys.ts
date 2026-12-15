// Public links carry only a catalogue id and an offset. A private file's
// fingerprint is used for local preferences and the owner's library only.
export const validShift = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= 12;

export async function scoreIdentity(source: File, id?: string) {
  if (id) return 'catalog:' + id;
  if (!crypto.subtle) return '';
  const bytes = await crypto.subtle.digest('SHA-256', await source.arrayBuffer());
  return 'file:' + Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function rememberedShift(identity: string) {
  try {
    const value = Number(localStorage.getItem('opuslin.key.' + identity));
    if (identity && validShift(value)) return value;
  } catch {
    /* Local storage is optional. */
  }
  return 0;
}

export function rememberShift(identity: string, shift: number) {
  if (!identity) return false;
  try {
    if (shift) localStorage.setItem('opuslin.key.' + identity, String(shift));
    else localStorage.removeItem('opuslin.key.' + identity);
    return true;
  } catch {
    return false;
  }
}

const publicId = /^[A-Za-z0-9_-]{1,128}$/;
export function shareKey(id: string, shift: number) {
  if (!publicId.test(id) || !validShift(shift)) return '';
  return location.origin + '/#key/' + id + '/' + shift;
}

// Consume the link before the ordinary editor route is mounted. Never replace
// a recipient's remembered key with a shared choice.
export function sharedKey(hash: string) {
  const [, id, value, extra] = hash.split('/');
  if (
    !hash.startsWith('#key/') ||
    extra !== undefined ||
    !publicId.test(id) ||
    !/^-?\d{1,2}$/.test(value) ||
    !validShift(Number(value))
  )
    return;
  return { id, shift: Number(value) };
}

export type KeyVersion = { identity: string; shift: number; name: string };
export function versionLabel(v: KeyVersion) {
  return 'key-v1|' + v.shift + '|' + v.identity + '|' + v.name;
}
export function keyVersion(label: string | null): KeyVersion | null {
  const match = /^key-v1\|(-?\d{1,2})\|(catalog:[\w-]{1,128}|file:[a-f0-9]{64})\|(.{1,48})$/u.exec(label ?? '');
  if (!match || !validShift(Number(match[1]))) return null;
  return { shift: Number(match[1]), identity: match[2], name: match[3] };
}
