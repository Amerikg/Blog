import { matchesReview } from '../utils/review-search.js';

const root = document.querySelector('[data-reviews-browser]');
if (root) {
  const controls = root.querySelector('[data-reviews-controls]');
  const input = root.querySelector('#reviews-search');
  const list = root.querySelector('[data-reviews-list]');
  const items = Array.from(list.querySelectorAll('.review-card'));
  const count = root.querySelector('[data-reviews-count]');
  const empty = root.querySelector('[data-reviews-empty]');

  function filter() {
    let visible = 0;
    for (const item of items) {
      const matches = matchesReview(input.value, item.dataset.reviewTitle, item.dataset.reviewAuthor);
      item.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent = `${visible} ${visible === 1 ? 'reseña' : 'reseñas'}`;
    empty.hidden = visible > 0 || !input.value.trim();
  }

  input.addEventListener('input', filter);
  controls.hidden = false;
  filter();
}
