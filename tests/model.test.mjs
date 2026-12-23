import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import { group, search } from '../web/model.mjs';
const rows = group(data);
test('different names stay distinct across cities', () => {
  const m = search(rows, 'Microsoft');
  assert.equal(m.length, 2);
  assert.equal(m[0][2025].amount, 4617988);
  assert.equal(m[0][2025].page, 132);
  assert.equal(m[1][2024].amount, 1336457);
  assert.equal(m[1].delta, 1849198 - 1336457);
  assert.ok(search(rows, 'TELUS').some((r) => r.delta === null));
  for (const doc of data.documents) assert.ok(Math.abs(doc.delta) <= 25);
});
test('a new entry works, absence is not zero and duplicates fail', () => {
  const row = [0, 99, 'NEW TEST INC.', 44444];
  const r = search(
    group({ ...data, rows: [...data.rows, row] }),
    'test new',
  )[0];
  assert.equal(r.delta, null);
  assert.equal(search([r], '', '', 'gain').length, 0);
  assert.throws(() => group({ ...data, rows: [row, row] }), /duplicate/);
});
