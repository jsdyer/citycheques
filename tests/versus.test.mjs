import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { group } from '../web/model.mjs';
import {
  comparison, matchingAmounts, periods, selectionFrom, shareState,
} from '../web/versus-model.mjs';

const read = (name) => JSON.parse(readFileSync(new URL('../web/' + name, import.meta.url)));
const data = read('records.json');
const rows = group(data);
const sides = read('versus.json').map((side) => ({
  ...side,
  years: rows.find((r) => side.name === r.name && side.city === r.city),
}));

test('tie and follow-up come from all four printed rows', () => {
  const play = selectionFrom(new URLSearchParams('left=both&right=2025'), sides);
  assert.deepEqual(play, { answer: false, years: ['2025', '2024'] });
  const round = comparison(sides, play.years);
  assert.equal(round.winner, 2);
  assert.equal(round.gap, 0);
  assert.deepEqual(round.totals.map((t) => t.total), [69507, 69507]);
  assert.deepEqual(round.totals.map((t) => t.lines[0].page), [132, 77]);
  const next = comparison(sides, ['both', '2025']);
  assert.equal(next.winner, 1);
  assert.equal(next.gap, 257);
  assert.deepEqual(next.totals.map((t) => t.total), [135704, 135961]);
  assert.deepEqual(next.totals.flatMap((t) => t.lines.map((l) => l.page)), [128, 132, 75]);
  assert.equal(comparison(sides, ['both', '2024']).winner, 0);
});

test('shareable year choices are bounded and absent rows cannot turn into zero', () => {
  for (const left of periods) for (const right of periods) {
    const state = { answer: true, years: [left, right] };
    const params = new URLSearchParams(shareState(sides, state));
    assert.deepEqual(selectionFrom(params, sides), state);
  }
  const bad = selectionFrom(new URLSearchParams('view=answer&left=text&right=0'), sides);
  assert.deepEqual(bad.years, ['2025', '2024']);
  assert.throws(() => comparison([{ years: {} }], ['both']), /Missing/);
  assert.throws(() => comparison(sides, ['bad', '2025']), /Invalid/);
});

test('distinct shared amounts include every matching row, even newly added suppliers', () => {
  const cities = sides.map((s) => s.city);
  const matches = matchingAmounts(data, cities);
  assert.equal(matches.length, 23);
  assert.equal(matches.find(([n]) => n === 69507)[1].length, 2);
  const extra = { ...data, rows: [...data.rows, [0, 42, 'Sample', 25001234],
    [1, 55, 'Another', 25001234]] };
  assert.equal(matchingAmounts(extra, cities).length, matches.length);
  extra.rows.push([2, 44, 'New supplier', 25001234]);
  const more = matchingAmounts(extra, cities);
  assert.equal(more.length, matches.length + 1);
  const all = more.find(([n]) => n === 25001234)[1];
  assert.equal(all.length, 3);
  assert.ok(all.at(-1).url.endsWith('#page=44'));
});
