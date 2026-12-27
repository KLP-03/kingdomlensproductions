// The offer section on the homepage comes from the "Offers" tab of the "KLP Website Videos" Google Sheet.
// The first row set to Yes shows, until its last day has passed. With no offer, the section stays hidden.
{
  const box = document.getElementById('offer');
  const SHEET = 'https://docs.google.com/spreadsheets/d/1gN4dKxAco97LS11ELI77NdeBeMIW-tD_Zk5mATZ6lpI/gviz/tq?tqx=out:csv&headers=1&gid=110';
  const part = n => box.querySelector('.offer-' + n);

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

  // Days are compared on Atlanta time, so an offer ends at midnight there
  const pick = text => {
    const [head, ...rows] = parse(text);
    const names = head.map(h => h.trim().toLowerCase());
    if (!['show', 'offer name', 'description'].every(n => names.includes(n))) return null;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    for (const r of rows) {
      const get = n => (r[names.indexOf(n)] || '').trim();
      if (get('show').toLowerCase() !== 'yes' || !get('offer name') || !get('description')) continue;
      let last = null;
      if (get('last day')) {
        last = new Date(get('last day'));
        if (isNaN(last)) continue;
        if (last.toLocaleDateString('en-CA') < today) continue;
      }
      return {
        name: get('offer name'), text: get('description'), price: get('price'),
        items: get('what they get').split('\n').map(s => s.trim()).filter(Boolean),
        last: last && last.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
      };
    }
    return null;
  };

  // In the list, a line ending with a colon becomes a heading, like "Choose one:"
  const draw = o => {
    if (o) {
      part('name').textContent = o.name;
      part('text').textContent = o.text;
      part('price').textContent = o.price;
      part('price').hidden = !o.price;
      part('last').textContent = o.last ? 'Book by ' + o.last + '.' : '';
      part('last').hidden = !o.last;
      part('list').replaceChildren(...o.items.map(t => { const li = document.createElement('li'); if (t.endsWith(':')) { li.className = 'head'; t = t.slice(0, -1); } li.textContent = t; return li; }));
      part('list').hidden = !o.items.length;
      part('go').href = 'start/?offer=' + encodeURIComponent(o.name);
    }
    box.hidden = !o;
  };

  // A link ending in #offer goes straight to it
  const jump = () => { if (location.hash === '#offer' && !box.hidden) box.scrollIntoView({ behavior: 'instant' }); };

  const key = 'offer';
  let last = '';
  try { last = sessionStorage.getItem(key) || ''; if (last) { draw(pick(last)); jump(); } } catch { /* storage is off */ }
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 6000);
  fetch(SHEET, { signal: stop.signal }).then(r => r.ok ? r.text() : '').then(text => {
    if (!text || text === last) return;
    draw(pick(text));
    if (!last) jump();
    try { sessionStorage.setItem(key, text); } catch { /* storage is off */ }
  }).catch(() => {});
}
