export function readingYear(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date
    ? null
    : date.slice(0, 4);
}

/** @returns {{ year: string | null, genre: string, author: string, pages: number | null }[]} */
export function statisticsRecords(posts) {
  return posts.map(({ frontmatter }) => ({
    year: readingYear(frontmatter.readEnd),
    genre: frontmatter.genre?.trim() || 'Sin género',
    author: frontmatter.bookAuthor?.trim() || 'Sin autor',
    pages: Number.isInteger(frontmatter.pageCount) && frontmatter.pageCount > 0 ? frontmatter.pageCount : null,
  }));
}

function countsBy(records, key) {
  const counts = new Map();
  for (const record of records) counts.set(record[key], (counts.get(record[key]) ?? 0) + 1);
  return Array.from(counts, ([name, count]) => ({ name, count }));
}

/** @returns {{ total: number, pages: number | null, averagePages: number | null, pagesAvailable: number, excluded: number, genres: { name: string, count: number }[], authors: { name: string, count: number }[], years: { name: string, count: number }[] }} */
export function calculateStatistics(records, filters = {}) {
  const dated = records.filter((record) => record.year);
  const comparable = dated.filter((record) =>
    (!filters.genre || record.genre === filters.genre) &&
    (!filters.author || record.author === filters.author));
  const selected = comparable.filter((record) => !filters.year || record.year === filters.year);
  const pages = selected.filter((record) => record.pages != null);
  const pageTotal = pages.reduce((sum, record) => sum + record.pages, 0);
  const byCount = (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es');
  return {
    total: selected.length,
    pages: pages.length ? pageTotal : null,
    averagePages: pages.length ? Math.round(pageTotal / pages.length) : null,
    pagesAvailable: pages.length,
    excluded: records.length - dated.length,
    genres: countsBy(selected, 'genre').sort(byCount),
    authors: countsBy(selected, 'author').sort(byCount),
    years: countsBy(comparable, 'year').sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function genreColors(names) {
  const sorted = [...new Set(names)].sort((a, b) => a.localeCompare(b, 'es'));
  return new Map(sorted.map((name, index) => [
    name,
    `hsl(${index * 360 / sorted.length} 55% 46%)`,
  ]));
}

export function genreGradient(genres, total, colors) {
  if (!total) return '';
  let start = 0;
  const stops = genres.map(({ name, count }) => {
    const end = start + count / total * 100;
    const stop = `${colors.get(name)} ${start}% ${end}%`;
    start = end;
    return stop;
  });
  return `conic-gradient(${stops.join(', ')})`;
}

/** @returns {{ points: { name: string, count: number, x: number, y: number }[], ticks: { value: number, y: number }[] }} */
export function yearChartData(years) {
  if (!years.length) return { points: [], ticks: [] };
  const firstYear = Number(years[0].name);
  const lastYear = Number(years[years.length - 1].name);
  const step = Math.ceil(Math.max(...years.map(({ count }) => count)) / 4);
  const maximum = step * 4;
  const ticks = Array.from({ length: 5 }, (_, index) => ({
    value: index * step,
    y: 190 - index * 37.5,
  }));
  const points = years.map(({ name, count }) => ({
    name,
    count,
    x: firstYear === lastYear ? 400 : 60 + (Number(name) - firstYear) / (lastYear - firstYear) * 680,
    y: 190 - count / maximum * 150,
  }));
  return { points, ticks };
}
