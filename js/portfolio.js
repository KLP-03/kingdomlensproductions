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
    window.stopVideo?.(); // don't leave a hidden video playing
    groups.forEach(g => { g.hidden = btn.dataset.show !== 'all' && g.id !== btn.dataset.show; });
  });
}
