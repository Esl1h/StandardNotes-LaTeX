/**
 * What a keyboard shortcut asks for; the workspace carries it out. Only
 * Ctrl/Cmd combinations act, so plain keys always type into the source.
 */
export type ShortcutAction = { type: 'export' } | { type: 'toggleSplit' } | { type: 'toggleBars' };

export interface ShortcutHelp {
  keys: string;
  action: string;
}

export const SHORTCUT_HELP: ShortcutHelp[] = [
  { keys: 'Ctrl+Shift+E', action: 'Download the .tex source' },
  { keys: 'Ctrl+\\', action: 'Split view on or off' },
  { keys: 'Ctrl+Shift+M', action: 'Show or hide the bars' },
];

export function shortcutFor(event: KeyboardEvent): ShortcutAction | null {
  const mod = event.ctrlKey || event.metaKey;
  if (!mod || event.altKey) {
    return null;
  }
  if (event.shiftKey && event.code === 'KeyE') return { type: 'export' };
  if (event.shiftKey && event.code === 'KeyM') return { type: 'toggleBars' };
  if (!event.shiftKey && event.code === 'Backslash') return { type: 'toggleSplit' };
  return null;
}
