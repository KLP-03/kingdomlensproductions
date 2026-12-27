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
    // YouTube sends a tiny gray image when a video has no large thumbnail
    const check = () => { if (img.naturalWidth <= 120) drop(); };
    img.addEventListener('error', drop);
    if (img.complete && img.currentSrc) check(); else img.addEventListener('load', check);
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

// Background reel: plays by itself unless the visitor's device asks for less motion
if (document.getElementById('reel')) {
  const v = document.getElementById('reel');
  const b = document.querySelector('.pause');
  const show = () => {
    b.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' background video');
    b.querySelector('path').setAttribute('d', v.paused ? 'M7 4v16l14-8z' : 'M7 5h4v14H7zM13 5h4v14h-4z');
  };
  v.muted = true;
  v.addEventListener('play', show);
  v.addEventListener('pause', show);
  b.addEventListener('click', () => v.paused ? v.play().catch(show) : v.pause());
  show();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(show);
}
