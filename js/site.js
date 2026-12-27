// Mobile menu
{
  const btn = document.querySelector('.menu');
  const nav = document.getElementById('nav');
  const set = open => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
  };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); }
  });
}

// Videos: YouTube only loads after someone presses play. One plays at a time.
{
  let stop = null;
  document.querySelectorAll('.play').forEach(btn => {
    const img = btn.querySelector('img');
    const drop = () => img.remove();
    if (img.complete && !img.naturalWidth) drop(); else img.addEventListener('error', drop);
    btn.addEventListener('click', () => {
      if (stop) stop();
      const frame = document.createElement('div');
      frame.className = 'frame';
      const v = document.createElement('iframe');
      v.src = 'https://www.youtube.com/embed/' + btn.dataset.vid + '?autoplay=1&rel=0&playsinline=1';
      v.title = btn.getAttribute('aria-label').replace(/^Play /, '');
      v.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      v.allowFullscreen = true;
      v.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.append(v);
      btn.replaceWith(frame);
      v.focus();
      stop = () => { frame.replaceWith(btn); stop = null; };
    });
  });
}
