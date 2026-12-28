/** Every comment as spaces, so the offsets still hold. An escaped \% is text. */
export const blankComments = (src: string): string =>
  src.replace(
    /((?:^|[^\\])(?:\\\\)*)(%.*)/gm,
    (_, before: string, comment: string) => before + ' '.repeat(comment.length)
  );
