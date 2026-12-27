// Portfolio filters. Without JavaScript the buttons stay hidden and all work shows.
{
  const bar = document.querySelector('.filters');
  const groups = document.querySelectorAll('[data-group]');
  const pill = document.createElement('span');
  pill.className = 'pill';
  bar.prepend(pill);
  bar.classList.add('glide');
  bar.hidden = false;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const box = b => ({ left: b.offsetLeft, top: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight });
  const css = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const current = () => bar.querySelector('[aria-pressed=true]');
  const place = () => Object.assign(pill.style, css(box(current())));
  place();
  new ResizeObserver(place).observe(bar);
  document.fonts?.ready.then(place);

  // The front edge leads and the back edge catches up
  const glide = (from, to) => {
    place();
    if (calm.matches) return;
    const left = Math.min(from.left, to.left);
    const right = Math.max(from.left + from.width, to.left + to.width);
    const steps = from.top === to.top
      ? [css(from), { ...css(to), left: left + 'px', width: right - left + 'px', offset: .45 }, css(to)]
      : [css(from), css(to)];
    pill.animate(steps, { duration: 340, easing: 'cubic-bezier(.3,.7,.2,1)' });
  };

  // A filter goes away when its section has no videos
  document.addEventListener('videos', () => {
    bar.querySelectorAll('button').forEach(b => { b.hidden = !!document.getElementById(b.dataset.show)?.classList.contains('empty'); });
    place();
  });

  bar.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const from = box(current());
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn));
    glide(from, box(btn));
    window.stopVideo?.();
    document.dispatchEvent(new Event('leavefind'));
    groups.forEach(g => { g.hidden = btn.dataset.show !== 'all' && g.id !== btn.dataset.show; });
  });
}

// Search, picks and the "only my picks" switch
{
  const tools = document.querySelector('.tools');
  const find = tools.querySelector('.find');
  const [open, field] = [find.querySelector('button'), find.querySelector('input')];
  const box = tools.querySelector('.picks');
  const only = box.querySelector('input');
  const hold = box.querySelector('.hold');
  const found = document.getElementById('found');
  const status = found.querySelector('[role=status]');
  const groups = [...document.querySelectorAll('[data-group]')];
  let picks = {}, before = null;
  try { picks = JSON.parse(localStorage.getItem('picks')) || {}; } catch { /* storage is off */ }
  tools.hidden = false;

  // Hearts fill up like a glass
  const paint = () => {
    document.querySelectorAll('.heart').forEach(h => {
      const on = h.dataset.id in picks;
      h.setAttribute('aria-pressed', on);
      h.querySelector('span').textContent = on ? 'Picked' : 'Pick';
    });
    box.hidden = !Object.keys(picks).length;
  };
  const save = () => {
    try { localStorage.setItem('picks', JSON.stringify(picks)); } catch { /* storage is off */ }
    if (!Object.keys(picks).length) only.checked = false;
    paint();
  };
  const hearts = () => {
    document.querySelectorAll('.film').forEach(f => {
      if (f.querySelector('.heart')) return;
      const id = f.querySelector('.play')?.dataset.vid;
      if (!id) return;
      const title = f.querySelector('h3').textContent;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'heart';
      b.dataset.id = id;
      b.setAttribute('aria-label', 'Pick ' + title);
      b.innerHTML = '<i><b></b></i><span>Pick</span>';
      b.addEventListener('click', () => {
        if (id in picks) delete picks[id]; else picks[id] = title;
        save();
        if (only.checked || (before && !Object.keys(picks).length)) show();
      });
      f.lastElementChild.append(b);
    });
    paint();
  };

  // Matches show in the same layout as the rest of the page
  const show = () => {
    const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const on = words.length > 0 || only.checked;
    window.stopVideo?.();
    if (!on) {
      found.hidden = true;
      if (before) groups.forEach((g, i) => { g.hidden = before[i]; });
      before = null;
      return;
    }
    before ??= groups.map(g => g.hidden);
    document.querySelectorAll('.show-more').forEach(b => { while (b.isConnected) b.click(); });
    const seen = new Set(), list = [];
    groups.forEach(g => g.querySelectorAll('.film').forEach(f => {
      const id = f.querySelector('.play')?.dataset.vid;
      const title = f.querySelector('h3').textContent, text = f.querySelector('p').textContent;
      const all = (title + ' ' + text + ' ' + g.dataset.videos).toLowerCase();
      if (!id || seen.has(id) || g.classList.contains('empty') || (only.checked && !(id in picks)) || !words.every(w => all.includes(w))) return;
      seen.add(id);
      list.push({ id, title, text, tall: f.matches('.tall, .up') });
    }));
    groups.forEach(g => { g.hidden = true; });
    found.hidden = false;
    found.querySelector('h2').textContent = only.checked ? 'Your picks' : 'Matches';
    found.querySelectorAll('.films, .trio').forEach(x => x.remove());
    status.textContent = list.length ? list.length + (list.length === 1 ? ' video' : ' videos') : 'No videos match that. Try a name, or a type like podcast or event.';
    found.querySelector('.after').hidden = !only.checked || !list.length;
    found.querySelector('.after').before(...window.layVideos(list));
    hearts();
  };

  // The search icon unrolls into a field
  const roll = wide => {
    find.classList.toggle('open', wide);
    open.setAttribute('aria-expanded', wide);
    field.tabIndex = wide ? 0 : -1;
    if (wide) field.focus();
    else if (field.value) { field.value = ''; show(); }
  };
  open.addEventListener('click', () => roll(!find.classList.contains('open')));
  field.addEventListener('input', show);
  field.addEventListener('keydown', e => { if (e.key === 'Escape') { roll(false); open.focus(); } });
  only.addEventListener('change', show);
  document.addEventListener('leavefind', () => { only.checked = false; roll(false); show(); });
  document.addEventListener('videos', hearts);

  // Hold to clear: letting go early drains it back
  let timer = 0;
  const stop = () => { clearTimeout(timer); hold.classList.remove('down'); };
  const start = () => {
    if (hold.classList.contains('down')) return;
    hold.classList.add('down');
    timer = setTimeout(() => { stop(); picks = {}; save(); show(); open.focus({ preventScroll: true }); }, 900);
  };
  hold.addEventListener('pointerdown', e => { if (e.button === 0) start(); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup'].forEach(n => hold.addEventListener(n, stop));
  hold.addEventListener('contextmenu', e => e.preventDefault());
  hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } });
  hearts();
}
