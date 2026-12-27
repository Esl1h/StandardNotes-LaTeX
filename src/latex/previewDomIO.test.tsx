import React from 'react';
import { PreviewRenderer } from './previewDom';

// A stub IO that reports every observed element as intersecting on demand,
// so the lazy path can be driven deterministically.
class FakeIntersectionObserver {
  static callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.callback = callback;
  }
  observe(el: Element): void {
    FakeIntersectionObserver.callback(
      [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const containerSetup = () => {
  const container = document.createElement('div');
  document.body.append(container);
  return container;
};

test('blocks start as placeholders and render when they intersect', () => {
  const container = containerSetup();
  const renderer = new PreviewRenderer(container);
  renderer.render('\\section{A}\n\\begin{document}\nbody $x$.\n\\end{document}');

  // The IO stub reports intersection immediately, so every block drew.
  expect(container.querySelectorAll('.latex-block[data-rendered="1"]').length).toBeGreaterThan(0);
  expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
  for (const el of Array.from(container.querySelectorAll('.latex-block'))) {
    expect(el.getAttribute('data-rendered')).toBe('1');
  }
});

test('a placeholder that never intersects stays empty', () => {
  // An IO that never fires: the block stays an undrawn placeholder.
  class SilentIO {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }
  vi.stubGlobal('IntersectionObserver', SilentIO);
  const container = containerSetup();
  new PreviewRenderer(container).render('\\section{A}\n\\begin{document}\nbody.\n\\end{document}');

  const blocks = Array.from(container.querySelectorAll('.latex-block'));
  expect(blocks.length).toBeGreaterThan(0);
  for (const el of blocks) {
    expect(el.getAttribute('data-rendered')).toBe('0');
    expect(el.innerHTML).toBe('');
  }
});
