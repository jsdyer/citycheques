import { $, cash, count, el, link, params, route } from './ui.mjs';
import { comparison, matchingAmounts, selectionFrom, shareState } from './versus-model.mjs';

const panel = $('tie');
const cards = [...panel.querySelectorAll('.tie-slip')];
const sides = JSON.parse(panel.dataset.round);
const picks = [...$('tie-picks').children];
const start = sides.map(side => String(side.start));
let state;
let matches = [];

function resetView() {
  $('tie-title').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function render(guess) {
  const { answer, years } = state;
  const { totals, winner, gap } = comparison(sides, years);
  const first = years.every((year, i) => year === start[i]);
  const verdict = guess == null ? '' : guess === winner ? 'Correct! ' :
    'You picked ' + picks[guess].textContent + '. ';
  $('tie-title').textContent = !answer ? 'Which supplier got more?' :
    winner === 2 ? 'It’s a tie!' : sides[winner].label + ' got more';
  const mixed = years.includes('both') && years[0] !== years[1];
  const oneYearWon = mixed && years[winner] !== 'both';
  $('tie-result').textContent = !answer ? 'Pick the larger payment or call a tie.' :
    verdict + (winner === 2 ? cash(totals[0].total) + ' each, to the dollar.' :
      cash(gap) + (oneYearWon ? ' more in one year than the other supplier got in two.' :
        ' more for the selected years.'));
  $('tie-picks').hidden = answer;
  $('tie-controls').hidden = !answer;
  $('tie-next').textContent = first ? '2 years vs 1 →' : 'Original years';
  $('tie-copy').textContent = answer ? 'Copy comparison' : 'Copy challenge';
  $('tie-browse').hidden = $('tie-matches').hidden = !answer || !matches.length;
  $('tie-matches').open = false;
  cards.forEach((card, i) => {
    const select = card.querySelector('select');
    card.querySelector('.tie-date').hidden = answer;
    select.hidden = !answer;
    select.value = years[i];
    const amount = card.querySelector('.tie-value');
    amount.textContent = answer ? cash(totals[i].total) : '?';
    card.classList.toggle('winner', answer && (winner === 2 || winner === i));
    const links = card.querySelector('.tie-lines');
    links.hidden = !answer;
    links.replaceChildren();
    if (!answer) return;
    for (const row of totals[i].lines) {
      const text = totals[i].lines.length > 1 ? row.year + ' · ' + cash(row.amount) : 'PDF p. ' + row.page;
      const a = link(row.url, text);
      a.setAttribute('aria-label', sides[i].name + ' · ' + row.year + ' · ' +
        cash(row.amount) + ' · PDF page ' + row.page);
      links.append(a);
    }
  });
}

function change(years, answer = true, guess) {
  state = { years, answer };
  route(shareState(sides, state));
  render(guess);
}

function restore() {
  const p = params();
  panel.hidden = p.get('tie') !== 'suppliers';
  if (panel.hidden) return;
  state = selectionFrom(p, sides);
  render();
  window.scrollTo(0, 0);
}

export function startDuel() {
  cards.forEach((card, i) => {
    const select = card.querySelector('select');
    select.onchange = () => {
      const years = [...state.years];
      years[i] = select.value;
      change(years);
    };
  });
  picks.forEach((button, i) => {
    button.removeAttribute("data-picked");
    button.onclick = () => { change(start, true, i); resetView(); };
  });
  $('tie-next').onclick = () => {
    change(state.years.every((year, i) => year === start[i]) ? ['both', '2025'] : start);
  };
  $('tie-retry').onclick = () => { change(start, false); resetView(); };
  $('tie-open').onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null, '', $('tie-open').href);
    restore();
    resetView();
  };
  $('tie-copy').onclick = async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = new URLSearchParams(shareState(sides, state));
    try {
      await navigator.clipboard.writeText(url.href);
      $('tie-copy').textContent = 'Link copied';
    } catch {
      window.prompt('Copy this link', url.href);
    }
  };
  $('tie-browse').onclick = e => {
    e.preventDefault();
    $('tie-matches').open = true;
    $('tie-more').focus({ preventScroll: true });
    $('tie-matches').scrollIntoView({block:'start'});
  };
  window.addEventListener('hashchange', restore);
  restore();
  if (!panel.hidden && !state.answer && panel.dataset.early !== undefined)
    picks[Number(panel.dataset.early)]?.click();
  delete panel.dataset.early;
}

// Additional matches use the complete selected index. A slow archive request
// never blocks the opening round or its four primary-source links.
export function loadMatches(data) {
  matches = matchingAmounts(data, sides.map(side => side.city));
  if (!matches.length) return;
  const picker = $('tie-picker');
  const size = matches.length;
  $('tie-more').textContent = count(size) + ' amounts in both cities';
  $('tie-browse').textContent = 'Explore ' + count(size) + ' ties ↓';
  $('tie-browse').hidden = $('tie-matches').hidden = !state?.answer;
  $('tie-hint').textContent = 'Pick a total to see every matching row in this selection of ' +
    count(data.rows.length) + ' annual payments. Matches can span years. Tap a name for the city’s PDF.';
  matches.forEach(([amount], i) => picker.add(new Option(cash(amount) + ' · ' + (i+1) + '/' + size, i)));
  function show(index) {
    const current = (index + size) % size;
    picker.selectedIndex = current;
    const [amount, rows] = matches[current];
    $('tie-rows').replaceChildren(...rows.map(row => {
      const a = link(row.url, row.name);
      a.prepend(el('b', '', row.city + ' · ' + row.year + ' · ' + cash(amount)));
      return a;
    }));
  }
  picker.onchange = () => show(picker.selectedIndex);
  $('tie-prev').onclick = () => show(picker.selectedIndex - 1);
  $('tie-forward').onclick = () => show(picker.selectedIndex + 1);
  const opening = matches.findIndex(([amount]) => amount === sides[0].years[start[0]].amount);
  show(Math.max(0, opening));
}
