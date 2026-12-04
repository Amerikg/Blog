import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateStatistics, genreColors, genreGradient, readingYear, statisticsRecords, yearChartData } from '../src/utils/reading-statistics.js';

test('agrupa por fecha de finalización y excluye fechas ausentes o inválidas', () => {
  const records = statisticsRecords([
    { frontmatter: { readEnd: '2025-12-31', pubDate: '2026-01-03', genre: 'Ficción', bookAuthor: 'A', pageCount: 200 } },
    { frontmatter: { readEnd: '2026-02-01', pubDate: '2025-01-01', genre: 'Ficción', bookAuthor: 'A', pageCount: null } },
    { frontmatter: { readEnd: '2026-05-01', genre: 'Thriller', bookAuthor: 'B', pageCount: 400 } },
    { frontmatter: { readEnd: null, pubDate: '2025-01-01', genre: 'Ficción', bookAuthor: 'A', pageCount: 100 } },
    { frontmatter: { readEnd: '2025-02-30', genre: 'Ficción', bookAuthor: 'A', pageCount: 100 } },
  ]);
  const stats = calculateStatistics(records);
  assert.deepEqual(stats.years, [{ name: '2025', count: 1 }, { name: '2026', count: 2 }]);
  assert.equal(stats.excluded, 2);
  assert.equal(stats.total, 3);
  assert.equal(stats.pages, 600);
  assert.equal(stats.averagePages, 300);
  assert.equal(stats.pagesAvailable, 2);
  assert.equal(readingYear('2025-02-30'), null);
});

test('filtra el desglose y compara años sin aplicar el filtro de año', () => {
  const records = [
    { year: '2025', genre: 'Ficción', author: 'A', pages: 200 },
    { year: '2026', genre: 'Ficción', author: 'A', pages: null },
    { year: '2026', genre: 'Thriller', author: 'B', pages: 400 },
  ];
  const stats = calculateStatistics(records, { year: '2026', genre: 'Ficción', author: 'A' });
  assert.equal(stats.total, 1);
  assert.equal(stats.pages, null);
  assert.equal(stats.averagePages, null);
  assert.deepEqual(stats.genres, [{ name: 'Ficción', count: 1 }]);
  assert.deepEqual(stats.authors, [{ name: 'A', count: 1 }]);
  assert.deepEqual(stats.years, [{ name: '2025', count: 1 }, { name: '2026', count: 1 }]);
  assert.match(genreGradient(stats.genres, stats.total, genreColors(['Ficción', 'Thriller'])), /^conic-gradient\(/);
  assert.equal(genreGradient([], 0), '');
  assert.equal(calculateStatistics(records, { author: 'Otro' }).total, 0);
});

test('asigna colores diferentes y estables al filtrar los géneros', () => {
  const names = ['Thriller', 'Fantasia', 'Fantasía', 'Ficción', 'Novela', 'Body Horror',
    'Romance', 'Romantasy', 'Gothic Horror', 'Drama', 'Histórica'];
  const colors = genreColors(names);
  assert.equal(new Set(colors.values()).size, names.length);
  assert.deepEqual(genreColors([...names].reverse()), colors);
  const gradient = genreGradient([{ name: 'Ficción', count: 2 }, { name: 'Thriller', count: 1 }], 3, colors);
  assert.ok(gradient.includes(colors.get('Ficción')));
  assert.ok(gradient.includes(colors.get('Thriller')));
});

test('coloca los años proporcionalmente y representa un año o ninguno', () => {
  const { points, ticks } = yearChartData([{ name: '2022', count: 2 }, { name: '2023', count: 4 }, { name: '2026', count: 8 }]);
  assert.deepEqual(points.map(({ x, y }) => [x, y]), [[60, 152.5], [230, 115], [740, 40]]);
  assert.deepEqual(ticks.map(({ value }) => value), [0, 2, 4, 6, 8]);
  assert.deepEqual(yearChartData([{ name: '2025', count: 2 }]).points, [{ name: '2025', count: 2, x: 400, y: 115 }]);
  assert.deepEqual(yearChartData([]), { points: [], ticks: [] });
});
