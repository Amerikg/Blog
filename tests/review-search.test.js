import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesReview } from '../src/utils/review-search.js';

test('busca por título o autor sin distinguir mayúsculas ni acentos', () => {
  assert.equal(matchesReview('  PACIENTE ', 'La Paciente Silenciosa', 'Alex Michaelides'), true);
  assert.equal(matchesReview('jOel', 'Un libro', 'Joël Dicker'), true);
  assert.equal(matchesReview('aventura', 'La Paciente Silenciosa', 'Alex Michaelides'), false);
  assert.equal(matchesReview('   ', 'La Paciente Silenciosa', 'Alex Michaelides'), true);
  assert.equal(matchesReview('silenciosa alex', 'La Paciente Silenciosa', 'Alex Michaelides'), false);
});
