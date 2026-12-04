import { calculateStatistics, genreColors, genreGradient, yearChartData } from '../utils/reading-statistics.js';

const root = document.querySelector('[data-statistics]');
if (root) {
  const filters = Array.from(root.querySelectorAll('select[data-stat-filter]'));
  const records = Array.from(root.querySelectorAll('[data-stat-record]'), (item) => ({
    year: item.dataset.year || null,
    genre: item.dataset.genre,
    author: item.dataset.author,
    pages: item.dataset.pages ? Number(item.dataset.pages) : null,
  }));
  const colors = genreColors(records.filter((record) => record.year).map((record) => record.genre));
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const svgElement = (tag, attributes, text) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    if (text != null) node.textContent = text;
    return node;
  };
  const update = () => {
    const selected = Object.fromEntries(filters.map((filter) => [filter.dataset.statFilter, filter.value]));
    const stats = calculateStatistics(records, selected);
    root.querySelector('[data-stat-total]').textContent = String(stats.total);
    root.querySelector('[data-stat-chart-total]').textContent = String(stats.total);
    root.querySelector('[data-stat-pages]').textContent = String(stats.pages ?? '—');
    root.querySelector('[data-stat-average]').textContent = String(stats.averagePages ?? '—');
    root.querySelector('[data-stat-pages-note]').textContent = `Con páginas registradas: ${stats.pagesAvailable} de ${stats.total}`;
    root.querySelector('[data-stat-empty]').hidden = stats.total > 0;
    root.querySelector('[data-stat-chart]').style.background = genreGradient(stats.genres, stats.total, colors);

    const genres = root.querySelector('[data-stat-genres]');
    genres.replaceChildren(...stats.genres.map(({ name, count }) => {
      const row = element('li');
      const label = element('span');
      const swatch = element('i', null, 'stats-swatch');
      swatch.style.background = colors.get(name);
      label.append(swatch, document.createTextNode(name));
      row.append(label, element('strong', `${count} · ${Math.round(count / stats.total * 100)} %`));
      return row;
    }));

    const authors = root.querySelector('[data-stat-authors]');
    authors.replaceChildren(...stats.authors.map(({ name, count }) => {
      const row = element('li');
      row.append(element('span', name), element('strong', String(count)));
      return row;
    }));

    const years = root.querySelector('[data-stat-years]');
    years.replaceChildren(...stats.years.map(({ name, count }) =>
      element('li', `${name}: ${count} ${count === 1 ? 'lectura' : 'lecturas'}`)));
    root.querySelector('[data-stat-years-empty]').hidden = stats.years.length > 0;
    root.querySelector('[data-stat-year-chart-container]').hidden = stats.years.length === 0;
    const { points, ticks } = yearChartData(stats.years);
    const grid = ticks.map(({ value, y }) => {
      const group = svgElement('g', {});
      group.append(
        svgElement('line', { class: 'stats-line-axis', x1: 60, y1: y, x2: 740, y2: y }),
        svgElement('text', { class: 'stats-line-year', x: 48, y: y + 5, 'text-anchor': 'end' }, String(value)),
      );
      return group;
    });
    const path = svgElement('polyline', {
      class: 'stats-line-path',
      points: points.map(({ x, y }) => `${x},${y}`).join(' '),
    });
    const markers = points.map(({ name, count, x, y }) => {
      const group = svgElement('g', {});
      group.append(
        svgElement('circle', { class: 'stats-line-point', cx: x, cy: y, r: 5 }),
        svgElement('text', { class: 'stats-line-count', x, y: y - 12, 'text-anchor': 'middle' }, String(count)),
        svgElement('text', { class: 'stats-line-year', x, y: 215, 'text-anchor': 'middle' }, name),
      );
      return group;
    });
    root.querySelector('[data-stat-year-chart]').replaceChildren(...grid, path, ...markers);
  };
  filters.forEach((filter) => filter.addEventListener('change', update));
  update();
}
