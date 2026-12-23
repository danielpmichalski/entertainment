const $ = id => document.getElementById(id);
let items = [];
let picked = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function tile(item) {
  const col = el('div', 'col');
  const card = el(item.url ? 'a' : 'div', 'card h-100 text-decoration-none');
  if (item.url) Object.assign(card, { href: item.url, target: '_blank', rel: 'noopener' });
  if (item.coverUrl) {
    const img = el('img', 'card-img-top tile');
    Object.assign(img, { src: item.coverUrl, alt: '', loading: 'lazy' });
    card.append(img);
  }
  const body = el('div', 'card-body p-2');
  body.append(el('div', 'fw-semibold', item.title));
  body.append(el('div', 'small text-body-secondary', [item.creator, item.year].filter(Boolean).join(', ')));
  if (item.note) body.append(el('div', 'small', item.note));
  card.append(body);
  col.append(card);
  return col;
}

function visible() {
  const query = $('search').value.trim().toLowerCase();
  const sort = $('sort').value;
  return items
    .filter(i => !['done', 'dropped'].includes(i.status))
    .filter(i => !$('type').value || i.type === $('type').value)
    .filter(i => !$('mood').value || i.mood?.includes($('mood').value))
    .filter(i => `${i.title} ${i.creator ?? ''}`.toLowerCase().includes(query))
    .sort((a, b) => sort === 'newest' ? b.id - a.id
      : (a[sort] ?? 'żżż').localeCompare(b[sort] ?? 'żżż', 'pl'));
}

function render() {
  const mood = $('mood').value;
  document.body.dataset.mood = mood;
  document.documentElement.dataset.bsTheme = ['learning', 'serious'].includes(mood) ? 'dark' : 'light';
  const shown = picked ? [picked] : visible();
  $('count').textContent = picked ? 'Wylosowane. Zmień filtr, żeby zobaczyć całą listę.' : `Pozycji: ${shown.length}`;
  $('list').replaceChildren(...shown.map(tile));
}

for (const id of ['type', 'mood', 'search', 'sort']) {
  $(id).addEventListener('input', () => { picked = null; render(); });
}

$('random').addEventListener('click', () => {
  const pool = visible();
  picked = pool[Math.floor(Math.random() * pool.length)] ?? null;
  render();
});

fetch('shelf.json')
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { items = data.items; render(); })
  .catch(() => { $('count').textContent = 'Nie udało się wczytać listy.'; });
