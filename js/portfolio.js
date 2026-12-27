// Portfolio filters. Without JavaScript the buttons stay hidden and all work shows.
{
  const bar = document.querySelector('.filters');
  const groups = document.querySelectorAll('[data-group]');
  bar.hidden = false;
  bar.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn));
    groups.forEach(g => { g.hidden = btn.dataset.show !== 'all' && g.id !== btn.dataset.show; });
  });
}
