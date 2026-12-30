// Calculate at the precision of the printed schedules. Never fill gaps with zero.
export const periods = ['2024', '2025', 'both'];

export function comparison(sides, selection) {
  const totals = sides.map(({ years }, i) => {
    const period = selection[i];
    if (!periods.includes(period)) throw Error('Invalid comparison period');
    const included = period === 'both' ? ['2024', '2025'] : [period];
    const lines = included.map((year) => {
      if (!Number.isSafeInteger(years[year]?.amount)) throw Error('Missing annual amount');
      return { year, ...years[year] };
    });
    return { lines, total: lines.reduce((sum, row) => sum + row.amount, 0) };
  });
  const delta = totals[1].total - totals[0].total;
  return { totals, gap: Math.abs(delta), winner: delta === 0 ? 2 : delta < 0 ? 0 : 1 };
}

export function matchingAmounts(data, cities) {
  const byAmount = new Map();
  for (const [doc, page, name, amount] of data.rows) {
    const { year, url, city } = data.documents[doc];
    if (!cities.includes(city)) continue;
    if (!byAmount.has(amount)) byAmount.set(amount, []);
    byAmount.get(amount).push({ city, year, page, name, url: url + '#page=' + page });
  }
  return [...byAmount].filter(([, rows]) => cities.every((city) =>
    rows.some((row) => row.city === city))).sort(([a], [b]) => a - b);
}

export function selectionFrom(params, sides) {
  const answer = params.get('view') === 'answer';
  const years = sides.map((side, i) => {
    const value = params.get(i ? 'right' : 'left');
    return answer && periods.includes(value) ? value : String(side.start);
  });
  return { answer, years };
}

export function shareState(sides, { answer, years }) {
  const state = { tie: 'suppliers', view: answer ? 'answer' : 'play' };
  if (answer) sides.forEach((side, i) => {
    if (years[i] !== String(side.start)) state[i ? 'right' : 'left'] = years[i];
  });
  return state;
}
