/**
 * Editor preferences, kept where the Milkdown plugin keeps its layout: in
 * the component data Standard Notes stores on the editor's component item
 * (synced, and immune to iframe origins that make localStorage fail or
 * forget; docs/adr/0004), with localStorage as the fallback before
 * registration or outside the app. Nothing here goes into the note.
 * Unknown stored values fall back to the defaults, so a value from another
 * version never breaks the editor.
 */

export type View = 'split' | 'source' | 'preview';
/** Side by side or one above the other. */
export type Orientation = 'side' | 'stacked';

/** Key/value store backed by the Standard Notes component data. */
export interface PreferenceStore {
  get: (key: string) => unknown;
  set: (key: string, value: string) => void;
}

export interface Preferences {
  view: View;
  orientation: Orientation;
  /** Preview pane first (left or top). */
  swapped: boolean;
  /** The share of the first pane in the split view. */
  split: number;
  menuBar: boolean;
  toolbar: boolean;
  /** The side panel of headings. */
  outline: boolean;
  /** Multiplier on the app's editor font size, for both panes. */
  zoom: number;
}

const VIEWS = ['split', 'source', 'preview'] as const;
const ORIENTATIONS = ['side', 'stacked'] as const;
const SPLIT_MIN = 0.15;
const SPLIT_MAX = 0.85;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;

const STORAGE_PREFIX = 'standardnotes-latex';

let preferenceStore: PreferenceStore | null = null;

export function setPreferenceStore(store: PreferenceStore | null): void {
  preferenceStore = store;
}

function readRaw(key: string): string | null {
  try {
    const synced = preferenceStore?.get(key);
    if (typeof synced === 'string') {
      return synced;
    }
  } catch {
    // Not registered yet; localStorage below.
  }
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}-${key}`);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    preferenceStore?.set(key, value);
  } catch {
    // Not registered yet; localStorage below still keeps it.
  }
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}-${key}`, value);
  } catch {
    // Non persistable contexts keep the in-memory preference only.
  }
}

const oneOf = <T extends string>(allowed: readonly T[], fallback: T) => ({
  parse: (raw: string | null): T => allowed.find((candidate) => candidate === raw) ?? fallback,
  format: (value: T) => value,
});

const flag = (fallback: boolean) => ({
  parse: (raw: string | null) => (raw === 'true' ? true : raw === 'false' ? false : fallback),
  format: (value: boolean) => String(value),
});

export const clampSplit = (split: number) =>
  Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, Math.round(split * 1000) / 1000));

/** Tenths of the app's editor size, rounded, within the range. */
export const clampZoom = (zoom: number) =>
  Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(zoom * 10) / 10));

const codecs = {
  view: oneOf(VIEWS, 'split'),
  orientation: oneOf(ORIENTATIONS, 'side'),
  swapped: flag(false),
  split: {
    parse: (raw: string | null) => {
      const split = Number(raw);
      return raw !== null && Number.isFinite(split) ? clampSplit(split) : 0.5;
    },
    format: (value: number) => String(value),
  },
  menuBar: flag(true),
  toolbar: flag(true),
  outline: flag(false),
  zoom: {
    parse: (raw: string | null) => {
      const zoom = Number(raw);
      return raw !== null && Number.isFinite(zoom) ? clampZoom(zoom) : 1;
    },
    format: (value: number) => String(value),
  },
} satisfies {
  [K in keyof Preferences]: {
    parse: (raw: string | null) => Preferences[K];
    format: (value: Preferences[K]) => string;
  };
};

const KEYS: Record<keyof Preferences, string> = {
  view: 'view',
  orientation: 'orientation',
  swapped: 'swapped',
  split: 'split',
  menuBar: 'menu-bar',
  toolbar: 'toolbar',
  outline: 'outline',
  zoom: 'zoom',
};

export function readPreference<K extends keyof Preferences>(key: K): Preferences[K] {
  return codecs[key].parse(readRaw(KEYS[key])) as Preferences[K];
}

export function writePreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  const codec = codecs[key] as { format: (value: Preferences[K]) => string };
  writeRaw(KEYS[key], codec.format(value));
}

/**
 * All preferences. On phones the bars start collapsed, so the writing gets
 * the screen; a value the user chose wins over that default.
 */
export function readPreferences(mobile = false): Preferences {
  const prefs = Object.fromEntries(
    (Object.keys(codecs) as Array<keyof Preferences>).map((key) => [key, readPreference(key)])
  ) as unknown as Preferences;
  if (mobile) {
    if (readRaw(KEYS.menuBar) === null) prefs.menuBar = false;
    if (readRaw(KEYS.toolbar) === null) prefs.toolbar = false;
  }
  return prefs;
}
