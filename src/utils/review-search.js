function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

export function matchesReview(query, title, author) {
  const search = normalize(query);
  return !search || normalize(title).includes(search) || normalize(author).includes(search);
}
