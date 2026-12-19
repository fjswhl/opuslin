import type { PlaybackMode, QueueTrack } from '../store/useScoreStore';

const MODE_KEY = 'opuslin.playbackMode';
const VALID_MODES: readonly PlaybackMode[] = ['sequential', 'shuffle', 'repeat-one'];

export function readPlaybackMode(): PlaybackMode {
  try {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved && (VALID_MODES as readonly string[]).includes(saved)) {
      return saved as PlaybackMode;
    }
  } catch {
    /* Private browsing may disable localStorage. */
  }
  return 'sequential';
}

export function savePlaybackMode(mode: PlaybackMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* Ignore storage quota / privacy errors. */
  }
}

export function nextPlaybackMode(mode: PlaybackMode): PlaybackMode {
  if (mode === 'sequential') return 'shuffle';
  if (mode === 'shuffle') return 'repeat-one';
  return 'sequential';
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface PlaylistCandidate {
  id: string;
  title: string;
  subtitle?: string;
  composer?: string;
}

/**
 * Build a shuffled virtual playlist from a pool of playable scores.
 * When `diversifyComposers` is enabled, avoids back-to-back tracks from the
 * same composer whenever alternatives exist so full-library or era radio feels varied.
 */
export function buildShuffledPlaylist(
  pool: readonly PlaylistCandidate[],
  options: {
    title: string;
    href?: string;
    maxSize?: number;
    diversifyComposers?: boolean;
    startId?: string;
  },
): {
  startId: string;
  ids: string[];
  tracks: QueueTrack[];
  playlistTitle: string;
  playlistHref?: string;
  continuous: true;
  mode: PlaybackMode;
  shuffleOrder: string[];
} | null {
  const unique: PlaylistCandidate[] = [];
  const seen = new Set<string>();
  for (const item of pool) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push(item);
  }
  if (!unique.length) return null;

  const limit = Math.max(1, Math.min(options.maxSize ?? 60, unique.length));
  const shuffled = shuffleArray(unique);

  let picked: PlaylistCandidate[];
  if (options.diversifyComposers && unique.length > 2) {
    // Round-robin over randomly ordered composer buckets for pleasant variety.
    const buckets = new Map<string, PlaylistCandidate[]>();
    for (const item of shuffled) {
      const key = item.composer || '_';
      const list = buckets.get(key);
      if (list) list.push(item);
      else buckets.set(key, [item]);
    }
    const keys = shuffleArray([...buckets.keys()]);
    picked = [];
    let guard = 0;
    while (picked.length < limit && keys.length > 0 && guard < limit * 4) {
      guard++;
      for (let i = 0; i < keys.length && picked.length < limit; i++) {
        const key = keys[i];
        const bucket = buckets.get(key);
        if (!bucket || !bucket.length) {
          keys.splice(i, 1);
          i--;
          continue;
        }
        const lastComposer = picked.at(-1)?.composer;
        if (lastComposer && key === lastComposer && keys.length > 1) continue;
        picked.push(bucket.pop()!);
        if (!bucket.length) {
          keys.splice(i, 1);
          i--;
        }
      }
      // If we hit a single-composer tail, drain remaining items.
      if (keys.length === 1 && picked.length < limit) {
        const tail = buckets.get(keys[0]) ?? [];
        while (tail.length && picked.length < limit) picked.push(tail.pop()!);
        break;
      }
    }
  } else {
    picked = shuffled.slice(0, limit);
  }

  if (options.startId) {
    const existingIdx = picked.findIndex((item) => item.id === options.startId);
    if (existingIdx > 0) {
      const [item] = picked.splice(existingIdx, 1);
      picked.unshift(item);
    } else if (existingIdx < 0) {
      const found = unique.find((item) => item.id === options.startId);
      if (found) {
        picked.unshift(found);
        if (picked.length > limit) picked.pop();
      }
    }
  }

  const ids = picked.map((item) => item.id);
  const tracks: QueueTrack[] = picked.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
  }));
  return {
    startId: ids[0],
    ids,
    tracks,
    playlistTitle: options.title,
    playlistHref: options.href,
    continuous: true,
    mode: 'shuffle',
    shuffleOrder: ids,
  };
}

/**
 * Build an ordered virtual playlist (e.g., all pieces in a genre, era, or composer).
 */
export function buildOrderedPlaylist(
  pool: readonly PlaylistCandidate[],
  options: {
    title: string;
    href?: string;
    maxSize?: number;
    startId?: string;
  },
): {
  startId: string;
  ids: string[];
  tracks: QueueTrack[];
  playlistTitle: string;
  playlistHref?: string;
  continuous: true;
  mode: PlaybackMode;
} | null {
  const unique: PlaylistCandidate[] = [];
  const seen = new Set<string>();
  for (const item of pool) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push(item);
  }
  if (!unique.length) return null;

  const limit = Math.max(1, Math.min(options.maxSize ?? 120, unique.length));
  let startIndex = options.startId ? unique.findIndex((item) => item.id === options.startId) : 0;
  if (startIndex < 0) startIndex = 0;

  let slice: PlaylistCandidate[];
  if (unique.length <= limit) {
    slice = unique;
  } else {
    const half = Math.floor(limit / 2);
    const begin = Math.max(0, Math.min(unique.length - limit, startIndex - half));
    slice = unique.slice(begin, begin + limit);
  }

  const ids = slice.map((item) => item.id);
  const tracks: QueueTrack[] = slice.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
  }));
  const startId = options.startId && ids.includes(options.startId) ? options.startId : ids[0];
  return {
    startId,
    ids,
    tracks,
    playlistTitle: options.title,
    playlistHref: options.href,
    continuous: true,
    mode: 'sequential',
  };
}

/**
 * Ensure a valid shuffled order over `ids` containing `currentId`.
 */
export function ensureShuffleOrder(
  ids: readonly string[],
  currentId: string,
  existing?: readonly string[],
): string[] {
  if (
    existing &&
    existing.length === ids.length &&
    existing.includes(currentId) &&
    ids.every((id) => existing.includes(id))
  ) {
    return existing.slice();
  }
  const rest = shuffleArray(ids.filter((id) => id !== currentId));
  return ids.includes(currentId) ? [currentId, ...rest] : shuffleArray(ids);
}

/**
 * Compute the next or previous track id inside a queue given the playback mode.
 */
export function resolveAdjacentTrack(
  ids: readonly string[],
  currentId: string,
  direction: -1 | 1,
  mode: PlaybackMode,
  options?: {
    shuffleOrder?: readonly string[];
    daCapo?: boolean;
    automatic?: boolean;
  },
): {
  nextId: string | null;
  returning?: boolean;
  shuffleOrder?: string[];
} {
  if (ids.length < 2) return { nextId: null };

  if (mode === 'shuffle') {
    const order = ensureShuffleOrder(ids, currentId, options?.shuffleOrder);
    const idx = order.indexOf(currentId);
    if (direction < 0) {
      if (idx > 0) return { nextId: order[idx - 1], shuffleOrder: order };
      // Wrap to the tail of the shuffled order.
      return { nextId: order[order.length - 1], shuffleOrder: order };
    }
    if (idx + 1 < order.length) {
      return { nextId: order[idx + 1], shuffleOrder: order };
    }
    // Completed a full shuffle cycle: reshuffle avoiding immediate repeat of currentId.
    const fresh = shuffleArray(ids);
    if (fresh[0] === currentId && fresh.length > 1) {
      [fresh[0], fresh[fresh.length - 1]] = [fresh[fresh.length - 1], fresh[0]];
    }
    return { nextId: fresh[0], shuffleOrder: fresh };
  }

  // Sequential or manual skip during repeat-one: follow natural order and wrap smoothly.
  const idx = ids.indexOf(currentId);
  if (idx < 0) return { nextId: ids[0] };
  if (direction > 0) {
    if (idx === ids.length - 1) {
      if (options?.daCapo) return { nextId: ids[0], returning: true };
      return { nextId: ids[0] };
    }
    return { nextId: ids[idx + 1] };
  }
  if (idx === 0) return { nextId: ids[ids.length - 1] };
  return { nextId: ids[idx - 1] };
}
