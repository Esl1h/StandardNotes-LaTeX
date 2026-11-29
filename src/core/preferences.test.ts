import {
  readPreference,
  readPreferences,
  setPreferenceStore,
  writePreference,
} from './preferences';

const memoryStore = (initial: Record<string, unknown> = {}) => {
  const data: Record<string, unknown> = { ...initial };
  return {
    data,
    get: (key: string) => data[key],
    set: (key: string, value: string) => (data[key] = value),
  };
};

beforeEach(() => {
  window.localStorage.clear();
  setPreferenceStore(null);
});

test('falls back to the defaults when nothing is stored', () => {
  expect(readPreferences()).toEqual({
    view: 'split',
    orientation: 'side',
    swapped: false,
    split: 0.5,
    menuBar: true,
    toolbar: true,
    outline: false,
    zoom: 1,
  });
});

test('reads the component data first, then localStorage', () => {
  window.localStorage.setItem('standardnotes-latex-view', 'source');
  expect(readPreference('view')).toBe('source');

  setPreferenceStore(memoryStore({ view: 'preview' }));
  expect(readPreference('view')).toBe('preview');
});

test('writes to the component data and localStorage', () => {
  const store = memoryStore();
  setPreferenceStore(store);

  writePreference('menuBar', false);
  writePreference('split', 0.3);

  expect(store.data).toEqual({ 'menu-bar': 'false', split: '0.3' });
  expect(window.localStorage.getItem('standardnotes-latex-menu-bar')).toBe('false');
});

test('ignores values it does not know', () => {
  setPreferenceStore(memoryStore({ view: 'gallery', toolbar: 'maybe' }));

  expect(readPreference('view')).toBe('split');
  expect(readPreference('toolbar')).toBe(true);
});

test('keeps the split within its range', () => {
  setPreferenceStore(memoryStore({ split: '0.99' }));
  expect(readPreference('split')).toBe(0.85);
  setPreferenceStore(memoryStore({ split: 'wide' }));
  expect(readPreference('split')).toBe(0.5);
});

test('keeps the zoom within its range', () => {
  setPreferenceStore(memoryStore({ zoom: '9' }));
  expect(readPreference('zoom')).toBe(2);
  setPreferenceStore(memoryStore({ zoom: 'big' }));
  expect(readPreference('zoom')).toBe(1);
  setPreferenceStore(memoryStore({ zoom: '1.04' }));
  expect(readPreference('zoom')).toBe(1);
});

test('starts with collapsed bars on phones unless the user chose otherwise', () => {
  expect(readPreferences(true)).toMatchObject({ menuBar: false, toolbar: false });

  setPreferenceStore(memoryStore({ 'menu-bar': 'true' }));
  expect(readPreferences(true)).toMatchObject({ menuBar: true, toolbar: false });
});

test('survives a store that throws before registration', () => {
  setPreferenceStore({
    get: () => {
      throw new Error('not registered');
    },
    set: () => {
      throw new Error('not registered');
    },
  });

  writePreference('view', 'preview');
  expect(readPreference('view')).toBe('preview');
});
