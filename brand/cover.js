(() => {
  const page = document.documentElement;
  const appearance = document.querySelector('#appearance');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function theme(dark) {
    page.dataset.mode = dark ? 'dark' : 'light';
    appearance.setAttribute('aria-pressed', dark);
    document.querySelector('rsi-tour').toggleAttribute('night', dark);
    appearance.title = dark ? 'Switch to light mode' : 'Switch to night mode';
  }
  theme(page.dataset.mode === 'dark');
  appearance.onclick = () => {
    theme(page.dataset.mode !== 'dark');
    try { localStorage.setItem('shine-theme', page.dataset.mode) } catch {}
  };

  for (const surface of document.querySelectorAll('[data-tilt]')) {
    const reset = () => surface.style.removeProperty('transform');
    surface.addEventListener('pointermove', e => {
      if (reduced.matches || e.pointerType !== 'mouse' || e.buttons) return;
      const r = surface.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      const strength = surface.matches('button') ? 2 : 3.6;
      surface.style.transform = 'perspective(1500px) rotateX(' + (-y*strength) + 'deg) rotateY(' + (x*strength) + 'deg)';
    });
    surface.addEventListener('pointerleave', reset);
    surface.addEventListener('pointerdown', reset);
    reduced.addEventListener('change', reset);
  }

  const reel = document.querySelector('.showreel');
  const film = reel.querySelector('video');
  const seek = reel.querySelector('input');
  const toggle = reel.querySelector('.reel-toggle');
  const audio = reel.querySelector('.reel-sound');
  let visible = false, requested = !reduced.matches, scrubbing = false;
  const sync = () => {
    if (!requested || !visible || document.hidden || scrubbing) film.pause();
    else film.play().catch(() => {});
  };
  function updateTime() {
    if (!scrubbing) seek.value = film.duration ? film.currentTime / film.duration * 1000 : 0;
    seek.style.setProperty('--pct', seek.value/10 + '%');
    seek.setAttribute('aria-valuetext', Math.round(film.currentTime) + ' seconds');
  }
  seek.oninput = () => {
    scrubbing = true;
    film.pause();
    if (film.duration) film.currentTime = film.duration * seek.value / 1000;
    updateTime();
  };
  seek.onchange = () => { scrubbing = false; sync() };
  toggle.onclick = () => { requested = film.paused; sync() };
  film.onplay = film.onpause = () => {
    reel.classList.toggle('running', !film.paused);
    toggle.setAttribute('aria-label', film.paused ? 'Play preview' : 'Pause preview');
  };
  audio.onclick = () => {
    film.muted = !film.muted;
    audio.setAttribute('aria-label', film.muted ? 'Unmute preview' : 'Mute preview');
    if (!film.muted) { requested = true; sync() }
  };
  film.ontimeupdate = updateTime;
  reduced.addEventListener('change', () => { requested = !reduced.matches; sync() });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .35;
    if (!visible) film.muted = true;
    if (film.muted) audio.setAttribute('aria-label','Unmute preview');
    sync();
  }, {threshold:[0,.35]}).observe(film);
  updateTime();
})();
