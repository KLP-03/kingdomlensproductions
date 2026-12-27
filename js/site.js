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
  window.stopVideo = () => { if (stop) stop(); };
  window.wirePlay = btn => {
    const img = btn.querySelector('img');
    const ready = () => btn.classList.remove('wait');
    const drop = () => { img.remove(); ready(); };
    // YouTube sends a tiny gray image when a video has no large thumbnail
    const check = () => { img.naturalWidth <= 120 ? drop() : ready(); };
    img.addEventListener('error', drop);
    if (img.complete && img.currentSrc) check(); else { btn.classList.add('wait'); img.addEventListener('load', check); }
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
  };
  document.querySelectorAll('.play').forEach(wirePlay);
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

// Gold buttons lean toward the mouse. Off for touch screens and reduced motion.
if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  let held = null;
  const release = () => { if (held) { held.classList.remove('pull'); held.style.translate = ''; held = null; } };
  document.addEventListener('pointermove', e => {
    const btn = e.target.closest?.('.btn:not(.busy)');
    if (btn !== held) release();
    if (!btn) return;
    held = btn;
    btn.classList.add('pull');
    const r = btn.getBoundingClientRect();
    const t = btn.style.translate.split(' ').map(parseFloat);
    const x = e.clientX - (r.left - (t[0] || 0)) - r.width / 2;
    const y = e.clientY - (r.top - (t[1] || 0)) - r.height / 2;
    btn.style.translate = (x * 12 / r.width).toFixed(1) + 'px ' + (y * 10 / r.height).toFixed(1) + 'px';
  });
  document.documentElement.addEventListener('pointerleave', release);
}

// The aperture in the logo opens once per visit, and closes while the mouse or keyboard is on it
{
  const link = document.querySelector('header a:has(.iris)') || document.querySelector('.iris')?.closest('a');
  const blades = [...document.querySelectorAll('.iris path')];
  if (link && blades.length === 6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rest = blades.map(b => b.getAttribute('d'));
    const R = 60.637, cx = 656.716, cy = 486.511, h = Math.sqrt(3) / 2;
    // t = 0 is the logo as drawn, t = 1 is fully closed. The blades slide in and twist like a real lens.
    const draw = t => {
      if (t <= 0) return blades.forEach((b, i) => b.setAttribute('d', rest[i]));
      const d = 25.89 + (.7 - 25.89) * t, g = 7.85 + (1.4 - 7.85) * t, m = d - g;
      const a = Math.sqrt(R * R - d * d), c = Math.sqrt(R * R - m * m);
      const pts = [[(g - d / 2) / h, -d], [a, -d], [c / 2 - h * m, -h * c - m / 2]];
      blades.forEach((b, i) => {
        const turn = (i * 60 + 55 * t) * Math.PI / 180, cos = Math.cos(turn), sin = Math.sin(turn);
        const [v, p, q] = pts.map(([x, y]) => (cx + x * cos - y * sin).toFixed(2) + ' ' + (cy + x * sin + y * cos).toFixed(2));
        b.setAttribute('d', `M${v}L${p}A${R} ${R} 0 0 0 ${q}Z`);
      });
    };
    let at = 0, frame = 0;
    const go = (to, ms) => {
      cancelAnimationFrame(frame);
      const from = at, start = performance.now(), time = ms * Math.max(.35, Math.abs(to - from));
      const step = now => {
        const k = Math.min(1, (now - start) / time);
        at = from + (to - from) * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
        draw(at);
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const mouse = e => e.pointerType !== 'touch';
    link.addEventListener('pointerenter', e => { if (mouse(e)) go(1, 420); });
    link.addEventListener('pointerleave', e => { if (mouse(e)) go(0, 520); });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) go(1, 420); });
    link.addEventListener('blur', () => go(0, 520));
    let seen = true;
    try { seen = sessionStorage.getItem('opened'); sessionStorage.setItem('opened', '1'); } catch { /* storage is off */ }
    if (!seen) { at = 1; draw(1); setTimeout(() => { if (!link.matches(':hover')) go(0, 900); }, 250); }
  }
}
