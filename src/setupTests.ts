// jest-dom adds custom matchers for asserting on DOM nodes.
// Learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';

// jsdom's Range cannot measure: the polyfill keeps CodeMirror's deferred
// measurement from throwing after a test unmounts the editor.
if (typeof Range !== 'undefined') {
  Range.prototype.getClientRects = (() => {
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
    const list: DOMRectList = {
      0: rect,
      item: () => rect,
      length: 1,
      [Symbol.iterator]: function* () {
        yield rect;
      },
    };
    return () => list;
  })();
  Range.prototype.getBoundingClientRect = () =>
    ({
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
    }) as DOMRect;
}
