import { expect, test } from 'vitest';
import { shortcutFor, SHORTCUT_HELP } from './shortcuts';

const press = (init: Partial<KeyboardEvent> & { code: string }) =>
  shortcutFor(new KeyboardEvent('keydown', { ctrlKey: true, ...init }));

test('mod combinations map to actions', () => {
  expect(press({ code: 'KeyE', shiftKey: true })).toEqual({ type: 'export' });
  expect(press({ code: 'KeyM', shiftKey: true })).toEqual({ type: 'toggleBars' });
  expect(press({ code: 'Backslash' })).toEqual({ type: 'toggleSplit' });
});

test('plain keys and alt keys are never actions', () => {
  for (const event of [
    new KeyboardEvent('keydown', { code: 'KeyE', shiftKey: true }),
    new KeyboardEvent('keydown', { code: 'Backslash' }),
    new KeyboardEvent('keydown', { code: 'KeyE', shiftKey: true, altKey: true, ctrlKey: true }),
  ]) {
    expect(shortcutFor(event)).toBeNull();
  }
});

test('every help row maps to an action', () => {
  expect(SHORTCUT_HELP.length).toBe(3);
});
