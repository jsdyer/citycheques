import {
  $,
  cash,
  count,
  el,
  link,
  action,
  share,
  params,
  route,
  start,
} from './ui.mjs';
import { group, search } from './model.mjs';
import { startDuel, loadMatches } from './versus.mjs';
startDuel();
const presets = await fetch('./presets.json').then((r) => r.json());
start((data) => {
  loadMatches(data);
  const all = group(data),
    cities = [...new Set(all.map((r) => r.city))],
    p = params();
  let city = cities.includes(p.get('city')) ? p.get('city') : '',
    limit = 12;
  $('find').value = p.has('q') ? p.get('q') : presets[0];
  $('order').value = p.get('sort') || 'latest';
  if (!$('order').value) $('order').value = 'latest';
  for (const c of ['', ...cities])
    $('cities').append(
      action(c || 'Both cities', () => {
        city = c;
        redraw();
      }),
    );
  function select(q) {
    $('find').value = q;
    city = '';
    $('order').value = 'latest';
    redraw();
  }
  for (const q of presets) $('ideas').append(action(q, () => select(q)));
  $('ideas').append(
    action('Surprise me ↝', () =>
      select(all[Math.floor(Math.random() * all.length)].name),
    ),
  );
  $('clear').onclick = () => select('');
  $('find').onfocus = () => {
    if (presets.includes($('find').value)) $('find').select();
  };
  $('find').oninput = $('order').onchange = () => redraw();
  $('more').onclick = () => {
    limit += 20;
    draw();
  };
  // The supplier table can be reached by scrolling below a challenge.
  // Its own copy button should always capture the current search.
  $('share').addEventListener('click', () => draw());
  share($('share'));
  function redraw() {
    limit = 12;
    draw();
  }
  function draw(initial = false) {
    const q = $('find').value,
      sort = $('order').value,
      results = search(all, q, city, sort);
    if (!initial || $('tie').hidden) route({ city, q, sort });
    [...$('cities').children].forEach((b, i) =>
      b.setAttribute('aria-pressed', i ? city === cities[i - 1] : !city),
    );
    [...$('ideas').children].forEach((b, i) =>
      b.setAttribute('aria-pressed', presets[i] === q),
    );
    $('total').textContent =
      results.length === 1
        ? '1 supplier match'
        : count(results.length) + ' supplier matches';
    $('more').hidden = limit >= results.length;
    const max = Math.max(
      1,
      ...results.flatMap((r) => [r[2024]?.amount || 0, r[2025]?.amount || 0]),
    );
    $('grid').replaceChildren();
    if (!results.length)
      $('grid').append(
        el(
          'p',
          'bad',
          'No matches in this selection. Try a shorter name, change the sort or browse all suppliers.',
        ),
      );
    for (const r of results.slice(0, limit)) {
      const paper = el(
        'article',
        'receipt' + (r.city === 'Burnaby' ? ' burn' : ''),
      );
      const info = el('div', 'row'),
        diff = r.delta;
      info.append(
        el('span', 'kicker', 'City of ' + r.city),
        el(
          'span',
          'diff',
          diff == null
            ? 'One year listed'
            : diff === 0
              ? 'Unchanged'
              : (diff > 0 ? '↑ ' : '↓ ') +
                ((Math.abs(diff) * 100) / r[2024].amount).toFixed(1) +
                '% since 2024',
        ),
      );
      paper.append(info, el('h3', '', r.name));
      for (const y of [2025, 2024]) {
        const record = r[y];
        if (!record) {
          paper.append(
            el(
              'p',
              'record mute',
              y + ' · No matching entry in this index. This does not mean $0.',
            ),
          );
          continue;
        }
        const item = link(record.url, '');
        item.className = 'record' + (y === 2024 ? ' old' : '');
        const row = el('div', 'row', y),
          rail = el('div', 'rail'),
          bar = el('i');
        row.append(el('strong', '', cash(record.amount)));
        bar.style.width = (100 * record.amount) / max + '%';
        rail.append(bar);
        item.replaceChildren(
          row,
          rail,
          el(
            'small',
            '',
            'Open ' + r.city + ' report · PDF p. ' + record.page + ' ↗',
          ),
        );
        paper.append(item);
      }
      paper.append(
        el(
          'p',
          'change',
          diff == null
            ? 'Change unavailable'
            : diff === 0
              ? 'Same amount in both years'
              : cash(Math.abs(diff)) +
                (diff > 0 ? ' more' : ' less') +
                ' paid in 2025',
        ),
      );
      const meta = el('details', 'payee');
      meta.append(el('summary', '', 'Names as printed'));
      for (const year of [2025, 2024])
        if (r[year]) meta.append(el('p', '', year + ' · ' + r[year].name));
      paper.append(meta);
      $('grid').append(paper);
    }
  }
  for (const doc of data.documents) {
    const item = el('div');
    item.append(
      link(
        doc.url + '#page=' + doc.page,
        doc.city + ' · ' + doc.year + ' · PDF p. ' + doc.page,
      ),
      el(
        'p',
        '',
        cash(doc.subtotal) + ' paid to suppliers above the threshold.',
      ),
      el(
        'p',
        'mute',
        doc.shown +
          ' of ' +
          doc.count +
          ' lines indexed. Sum of all extracted lines minus the official subtotal is ' +
          cash(doc.delta) +
          '.',
      ),
    );
    $('documents').append(item);
  }
  $('tie-search').onclick = e => {
    e.preventDefault();
    $('tie').hidden = true;
    draw();
    $('find').focus({ preventScroll: true });
    $('main').scrollIntoView({ block: 'start' });
  };
  draw(true);
});
