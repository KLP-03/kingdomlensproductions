// Videos and captions come from the "KLP Website Videos" Google Sheet, read fresh on each visit.
// The videos already in the page stay up if the sheet can't be reached.
{
  // One tab per page. The numbers are the tabs' ids, so renaming a tab is safe.
  const TABS = { 'Homepage': 101, 'Portfolio': 0, 'Brand Films': 102, 'Ads and Commercials': 103, 'Event Coverage': 104, 'Podcast Production': 105, 'Editing': 106 };
  const page = document.currentScript.dataset.sheet;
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

  // One wide video leads, the rest pair up. Three or more tall ones get a row of their own.
  const arrange = list => {
    const wide = list.filter(v => !v.tall), tall = list.filter(v => v.tall);
    const row = tall.length > 2;
    const main = wide.map((v, i) => ({ ...v, kind: i === 0 || (i === wide.length - 1 && wide.length % 2 === 0) ? 'lead' : '' }));
    if (!row) main.push(...tall.map(v => ({ ...v, kind: 'tall' })));
    return { main, row: row ? tall.map(v => ({ ...v, kind: 'up' })) : [] };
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

  const now = spot => [...spot.querySelectorAll('.film')].map(f => [f.className, f.querySelector('.play')?.dataset.vid, f.querySelector('h3').textContent, f.querySelector('p').textContent].join('|')).join('\n');

  const draw = all => {
    if (!all) return;
    for (const spot of spots) {
      if (spot.querySelector('.frame')) continue; // someone is watching
      const section = spot.dataset.videos;
      const list = section ? all.filter(v => v.section === section) : all;
      spot.classList.toggle('empty', !list.length);
      if (!list.length) continue;
      const { main, row } = arrange(list);
      const want = [...main, ...row].map(v => [('film ' + v.kind).trim(), v.id, v.title, v.text].join('|')).join('\n');
      if (want === now(spot)) continue;
      const parts = [];
      for (const [cls, items] of [['films', main], ['trio', row]]) {
        if (!items.length) continue;
        const box = el('div', cls);
        box.append(...items.map(card));
        parts.push(box);
      }
      spot.querySelectorAll('.films, .trio').forEach(x => x.remove());
      spot.querySelector('.after').before(...parts);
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
      if (!all) return;
      draw(all);
      try { sessionStorage.setItem(key, text); } catch { /* storage is off */ }
    }).catch(() => {});
  }
}
