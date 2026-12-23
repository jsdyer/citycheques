export const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
export function group({ documents, rows }) {
  const map = new Map();
  for (const [doc, page, name, amount] of rows) {
    const { city, year, url } = documents[doc],
      id = city + ' ' + norm(name);
    if (!map.has(id)) map.set(id, { name, city, key: norm(name), id });
    if (map.get(id)[year])
      throw Error('Check duplicate annual names before publishing');
    map.get(id)[year] = { name, amount, page, url: url + '#page=' + page };
  }
  return [...map.values()].map((r) => ({
    ...r,
    delta: r[2024] && r[2025] ? r[2025].amount - r[2024].amount : null,
  }));
}
export function search(all, q, city, order) {
  const words = norm(q).split(' ');
  const metric = (r) =>
    order === 'gain'
      ? r.delta
      : (r[order === 'earliest' ? 2024 : 2025]?.amount ?? -1);
  const filtered = all.filter(
    (r) =>
      (!city || city === r.city) &&
      words.every((w) => r.key.includes(w)) &&
      (order !== 'gain' || r.delta > 0),
  );
  return filtered.sort(
    (a, b) =>
      (order === 'name' ? 0 : metric(b) - metric(a)) ||
      a.key.localeCompare(b.key) ||
      a.city.localeCompare(b.city),
  );
}
