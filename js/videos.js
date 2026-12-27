// Videos and captions come from the "KLP Website Videos" Google Sheet, read fresh on each visit.
// The videos already in the page stay up if the sheet can't be reached.
{
  // One tab per page. The numbers are the tabs' ids, so renaming a tab is safe.
  const TABS = { 'Homepage': 101, 'Portfolio': 0, 'Brand Films': 102, 'Ads and Commercials': 103, 'Event Coverage': 104, 'Podcast Production': 105, 'Editing': 106, 'Content Days': 107 };
  const page = document.currentScript.dataset.sheet;
  const LIMIT = page === 'Homepage' ? 3 : 6; // videos shown at once: per page, or per section on the portfolio
  const SHEET = 'https://docs.google.com/spreadsheets/d/1gN4dKxAco97LS11ELI77NdeBeMIW-tD_Zk5mATZ6lpI/gviz/tq?tqx=out:csv&headers=1&gid=' + TABS[page];
  const spots = [...document.querySelectorAll('[data-videos]')];

  const parse = text => {
    const rows = [[]];
    let cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      }
      else if (c === '"') quoted = true;
      else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
      else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
      else if (c !== '\r') cell += c;
    }
    rows.at(-1).push(cell);
    return rows;
  };

  const read = text => {
    const [head, ...rows] = parse(text);
    const names = head.map(h => h.trim().toLowerCase());
    if (!['show', 'title', 'youtube link'].every(n => names.includes(n))) return null;
    const list = rows.map(r => {
      const get = n => (r[names.indexOf(n)] || '').trim();
      const link = get('youtube link');
      const id = (link.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})(?![\w-])/) || link.match(/^([\w-]{11})$/) || [])[1];
      return {
        id, title: get('title'), text: get('caption'), section: get('section'),
        show: get('show').toLowerCase() === 'yes', tall: get('shape').toLowerCase() === 'tall'
      };
    }).filter(v => v.id && v.title);
    return list.length ? list.filter(v => v.show) : null; // null: nothing usable, keep what's built in
  };

  // Wide and tall never share a row, and no row is left with an odd one out.
  // Wide: one leads, the rest pair up, and a leftover becomes a second lead.
  // Tall: rows of three, with the last two or four set in pairs beside their captions.
  const arrange = list => {
    const wide = list.filter(v => !v.tall), tall = list.filter(v => v.tall);
    const n = tall.length, threes = n - (n % 3 === 0 ? 0 : n % 3 === 2 ? 2 : Math.min(n, 4));
    const lead = i => i === 0 || (i === wide.length - 1 && wide.length % 2 === 0);
    const first = wide.map((v, i) => ({ ...v, kind: lead(i) ? 'lead' : '' }));
    const row = tall.slice(0, threes).map(v => ({ ...v, kind: 'up' }));
    const pairs = tall.slice(threes).map(v => ({ ...v, kind: 'tall' }));
    return (row.length ? [['films', first], ['trio', row], ['films', pairs]] : [['films', [...first, ...pairs]]]).filter(([, items]) => items.length);
  };

  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const card = v => {
    const a = el('article', ('film ' + v.kind).trim());
    const b = el('button', 'play');
    b.type = 'button';
    b.dataset.vid = v.id;
    b.setAttribute('aria-label', 'Play ' + v.title + ' video');
    const img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = 'https://img.youtube.com/vi/' + v.id + '/maxresdefault.jpg';
    const i = el('i');
    i.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l14-8z"/></svg>';
    b.append(img, i);
    const d = el('div'), h = el('h3'), p = el('p');
    h.textContent = v.title;
    p.textContent = v.text;
    d.append(h, p);
    a.append(b, d);
    window.wirePlay(b);
    return a;
  };

  const boxes = plan => plan.map(([cls, items]) => {
    const box = el('div', cls);
    box.append(...items.map(card));
    return box;
  });

  // Portfolio: each press adds the next few in the same pattern
  const showMore = rest => {
    const b = el('button', 'show-more');
    b.type = 'button';
    b.textContent = 'Show more';
    b.addEventListener('click', () => {
      const more = boxes(arrange(rest.splice(0, LIMIT)));
      b.before(...more);
      if (!rest.length) b.remove();
      more[0].querySelector('.play').focus({ preventScroll: true });
    });
    return b;
  };

  const now = spot => [...spot.querySelectorAll('.film')].map(f => [f.className, f.querySelector('.play')?.dataset.vid, f.querySelector('h3').textContent, f.querySelector('p').textContent].join('|')).join('\n');

  const draw = all => {
    if (!all) return;
    for (const spot of spots) {
      if (spot.querySelector('.frame')) continue; // someone is watching
      const section = spot.dataset.videos;
      const list = section ? all.filter(v => v.section === section) : all;
      spot.classList.toggle('empty', !list.length);
      if (!list.length) continue;
      const plan = arrange(list.slice(0, LIMIT)), rest = page === 'Portfolio' ? list.slice(LIMIT) : [];
      const want = plan.flatMap(([, items]) => items).map(v => [('film ' + v.kind).trim(), v.id, v.title, v.text].join('|')).join('\n') + (rest.length ? JSON.stringify(rest) : '');
      if (want === (spot.drawn ?? now(spot))) continue;
      spot.drawn = want;
      spot.built ??= [...spot.querySelectorAll('.films, .trio, .show-more')];
      spot.querySelectorAll('.films, .trio, .show-more').forEach(x => x.remove());
      spot.querySelector('.after').before(...boxes(plan));
      if (rest.length) spot.querySelector('.after').before(showMore(rest));
    }
    document.dispatchEvent(new Event('videos'));
  };

  if (spots.length && page in TABS) {
    const key = 'videos ' + page;
    let last = '';
    try { last = sessionStorage.getItem(key) || ''; if (last) draw(read(last)); } catch { /* storage is off */ }
    const stop = new AbortController();
    setTimeout(() => stop.abort(), 6000);
    fetch(SHEET, { signal: stop.signal }).then(r => r.ok ? r.text() : '').then(text => {
      if (!text || text === last) return;
      const all = read(text);
      if (!all) {
        // Nothing usable in the sheet now, so drop the saved copy and go back to what's built in
        try { sessionStorage.removeItem(key); } catch { /* storage is off */ }
        for (const spot of spots) {
          if (!spot.built || spot.querySelector('.frame')) continue;
          spot.querySelectorAll('.films, .trio, .show-more').forEach(x => x.remove());
          spot.querySelector('.after').before(...spot.built);
          spot.classList.remove('empty');
          spot.built = spot.drawn = undefined;
        }
        document.dispatchEvent(new Event('videos'));
        return;
      }
      draw(all);
      try { sessionStorage.setItem(key, text); } catch { /* storage is off */ }
    }).catch(() => {});
  }
}
