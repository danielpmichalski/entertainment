const $ = id => document.getElementById(id);
let items = [];
let picked = null;

const darkMode = matchMedia('(prefers-color-scheme: dark)');
const applyTheme = () => { document.documentElement.dataset.bsTheme = darkMode.matches ? 'dark' : 'light'; };
darkMode.addEventListener('change', applyTheme);
applyTheme();

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Covers for books without coverUrl: looked up in Open Library when the tile scrolls into view.
const covers = new Map();

function addCover(card, url) {
  const img = el('img', 'card-img-top tile');
  Object.assign(img, { src: url, alt: '', loading: 'lazy' });
  img.onerror = () => img.remove();
  card.prepend(img);
}

function findCover(item) {
  if (!covers.has(item.id)) {
    const query = new URLSearchParams({ title: item.title.replace(/ \(.*\)/, ''), fields: 'cover_i', limit: 1 });
    if (item.creator) query.set('author', item.creator.split(',')[0]);
    covers.set(item.id, fetch(`https://openlibrary.org/search.json?${query}`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => d.docs[0]?.cover_i && `https://covers.openlibrary.org/b/id/${d.docs[0].cover_i}-M.jpg`)
      .catch(() => { covers.delete(item.id); }));
  }
  return covers.get(item.id);
}

const observer = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    findCover(target.item).then(url => url && addCover(target, url));
  }
});

function tile(item) {
  const col = el('div', 'col');
  const card = el(item.url ? 'a' : 'div', 'card h-100 text-decoration-none');
  if (item.url) Object.assign(card, { href: item.url, target: '_blank', rel: 'noopener' });
  const body = el('div', 'card-body p-2');
  body.append(el('div', 'fw-semibold', item.title));
  body.append(el('div', 'small text-body-secondary', [item.creator, item.year].filter(Boolean).join(', ')));
  if (item.note) body.append(el('div', 'small', item.note));
  card.append(body);
  if (item.coverUrl) addCover(card, item.coverUrl);
  else if (item.type === 'book') {
    card.item = item;
    observer.observe(card);
  }
  col.append(card);
  return col;
}

function visible() {
  const type = document.querySelector('input[name=type]:checked').value;
  const query = $('search').value.trim().toLowerCase();
  const sort = $('sort').value;
  return items
    .filter(i => !['done', 'dropped'].includes(i.status))
    .filter(i => !type || i.type === type)
    .filter(i => !$('mood').value || i.mood?.includes($('mood').value))
    .filter(i => `${i.title} ${i.creator ?? ''}`.toLowerCase().includes(query))
    .sort((a, b) => sort === 'newest' ? b.id - a.id
      : (a[sort] ?? 'żżż').localeCompare(b[sort] ?? 'żżż', 'pl'));
}

function render() {
  document.body.dataset.mood = $('mood').value;
  const shown = picked ? [picked] : visible();
  $('count').textContent = picked ? 'Wylosowane. Zmień filtr, żeby zobaczyć całą listę.' : `Pozycji: ${shown.length}`;
  observer.disconnect();
  $('list').replaceChildren(...shown.map(tile));
}

for (const control of document.querySelectorAll('input, select')) {
  control.addEventListener('input', () => { picked = null; render(); });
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
