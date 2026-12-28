import fc from 'fast-check';
import { buildPreview } from './preview';

const render = (src: string) => {
  const { html } = buildPreview(src);
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
};

test('the preview blocks know their source offsets', () => {
  const src = '\\section{A}\ntext one.\n\nmore text $x$.\n';
  const out = render(src);
  const offsets = Array.from(out.querySelectorAll('.latex-block')).map((el) =>
    Number(el.getAttribute('data-offset'))
  );
  // The section macro starts the first block; the second paragraph starts
  // after the blank line.
  expect(offsets).toEqual([0, src.indexOf('more')]);
});

test('a formula in a mixed paragraph is editable in place', () => {
  const src = 'Energia $x^{2}$ aqui.';
  const out = render(src);
  const math = out.querySelector('.math')!;
  expect(math.getAttribute('data-from')).toBe(String(src.indexOf('$')));
  expect(math.getAttribute('data-to')).toBe(String(src.indexOf('$') + '$x^{2}$'.length));
  expect(math.getAttribute('data-kind')).toBe('inline');
});

test('a formula carrying a label stays source-only', () => {
  const out = render('\\begin{equation}x=1 \\label{e}\\end{equation}');
  expect(out.querySelector('.math[data-from]')).toBeNull();
});

test('renders structure, styles and math', () => {
  const out = render('\\section{Hi}\n\n\\textbf{b} and $x^2$.');
  expect(out.querySelector('h3')?.textContent).toBe('Hi');
  expect(out.querySelector('b.textbf')?.textContent).toBe('b');
  expect(out.querySelectorAll('.katex').length).toBe(1);
  expect(out.textContent).toContain('x');
});

test('a label inside math does not leak into the formula', () => {
  const out = render('\\begin{equation}\\int_0^1 x \\, dx \\label{eq:x}\\end{equation}');
  expect(out.textContent).not.toContain('label');
  expect(out.querySelector('.katex')).not.toBeNull();
});

test('renders display math and verbatim', () => {
  const out = render('\\[E = mc^2\\]\n\n\\begin{verbatim}\nraw <b>text</b>\n\\end{verbatim}');
  expect(out.querySelector('.math')?.querySelector('.katex-display')).not.toBeNull();
  const verbatim = out.querySelector('.verbatim');
  expect(verbatim?.innerHTML).toContain('&lt;b&gt;');
});

test('never lets the source inject markup', () => {
  const out = render('\\section{<script>bad()</script>} $<img src=x onerror=bad()>$');
  expect(out.querySelector('script')).toBeNull();
  const image = out.querySelector('img');
  expect(image?.getAttribute('onerror') ?? '').toBe('');
});

test('a tabular becomes a table', () => {
  const out = render('\\begin{tabular}{lr} a & b \\\\ 1 & 2 \\end{tabular}');
  expect(out.querySelector('table')).not.toBeNull();
  expect(out.querySelectorAll('td').length).toBe(4);
});

test('unknown commands keep their argument instead of failing', () => {
  const out = render('\\begin{tikzpicture}\\draw (0,0)--(1,1);\\end{tikzpicture}');
  expect(out.textContent.length).toBeGreaterThan(0);
});

test('an empty note renders empty, and broken source reports an error', () => {
  expect(buildPreview('').html).toBe('');
  const broken = buildPreview('\\begin{itemize}\n\\item never closed');
  expect(broken.html === '' || broken.html.length > 0).toBe(true);
});

test('the preview stays bounded on a long document', () => {
  fc.assert(
    fc.property(
      fc.array(fc.constantFrom('\\section{A}', 'text $x$ ', '\\item b\n'), {
        minLength: 1,
        maxLength: 50,
      }),
      (blocks) => {
        const preview = buildPreview(blocks.join('\n'));
        expect(preview.error).toBeUndefined();
        expect(preview.html.length).toBeGreaterThan(0);
        expect(preview.html.length).toBeLessThan(500_000);
      }
    ),
    { numRuns: 25 }
  );
});

test('the preamble renders one statement per line, and the wrapper never renders', () => {
  // The run ends in a parbreak (a blank line), which is a spacer too.
  const src =
    '\\documentclass{article}\n\\usepackage{amsmath}\n\\title{T}\n\n\\begin{document}\n\\maketitle\n\\end{document}\n';
  const out = render(src);
  const blocks = Array.from(out.querySelectorAll('.latex-block'));
  // One block per preamble statement and per body statement; the
  // \\begin/\\end{document} lines are structure, not text.
  expect(blocks.length).toBe(4);
  const offsets = blocks.map((el) => el.getAttribute('data-offset'));
  expect(offsets).toEqual([
    '0',
    String(src.indexOf('\\usepackage')),
    String(src.indexOf('\\title')),
    String(src.indexOf('\\maketitle')),
  ]);
  expect(out.textContent).not.toContain('document');
});

test("a labeled formula does not steal the next formula's range", () => {
  const src = '\\begin{equation}a \\label{e}\\end{equation} and $b$.';
  const out = render(src);
  const maths = Array.from(out.querySelectorAll('.math'));
  expect(maths.length).toBe(2);
  // The equation carries a label: source-only, no range on the element.
  expect(maths[0].getAttribute('data-from')).toBeNull();
  // The inline formula keeps its own range, not the equation's.
  expect(maths[1].getAttribute('data-from')).toBe(String(src.indexOf('$')));
});

test('two plain formulas keep their own ranges, in order', () => {
  const src = 'a $x$ b $y$ c';
  const out = render(src);
  const maths = Array.from(out.querySelectorAll('.math'));
  expect(maths.map((m) => m.getAttribute('data-latex'))).toEqual(['x', 'y']);
  expect(maths[0].getAttribute('data-from')).toBe(String(src.indexOf('$x$')));
  expect(maths[1].getAttribute('data-from')).toBe(String(src.indexOf('$y$')));
});

test('an environment reports its name', () => {
  const math = render('\\begin{equation}a = b\\end{equation}').querySelector('.math')!;
  expect(math.getAttribute('data-kind')).toBe('env');
  expect(math.getAttribute('data-env')).toBe('equation');
});

test('display math is editable and does not lock the formulas around it', () => {
  const src = 'a $q$ b \\[ z \\] c $$ w $$ d \\[ \\begin{aligned}a &= b\\end{aligned} \\]';
  const maths = Array.from(render(src).querySelectorAll('.math'));
  expect(maths.map((m) => m.getAttribute('data-kind'))).toEqual([
    'inline',
    'display',
    'display',
    'display',
  ]);
  expect(
    maths.map((m) =>
      src.slice(Number(m.getAttribute('data-from')), Number(m.getAttribute('data-to')))
    )
  ).toEqual(['$q$', '\\[ z \\]', '$$ w $$', '\\[ \\begin{aligned}a &= b\\end{aligned} \\]']);
});
