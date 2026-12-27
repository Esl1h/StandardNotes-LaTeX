// jest-dom adds custom matchers for asserting on DOM nodes.
// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';

// jsdom's Range cannot measure: the polyfill keeps CodeMirror's deferred
// measurement from throwing after a test unmounts the editor.
if (typeof Range !== 'undefined') {
  // jsdom's Range cannot measure: the polyfill keeps CodeMirror's deferred
  // measurement from throwing after a test unmounts the editor.
  const rect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON() {
      return {};
    },
  } as DOMRect;
  const rectList = [rect] as unknown as DOMRectList;
  Range.prototype.getClientRects = () => rectList;
  Range.prototype.getBoundingClientRect = () => rect;
}
