/** Page numbers to show: first, last, current ±1, with gaps as null. */
export function pageWindow(page: number, totalPages: number): (number | null)[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter(n => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  pages.forEach((n, index) => {
    if (index > 0 && n - pages[index - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}
