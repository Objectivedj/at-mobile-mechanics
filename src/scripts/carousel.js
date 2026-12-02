function motion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export function initCarousel(root) {
  const track = root.querySelector('[data-track]');
  const prev = root.querySelector('[data-carousel-prev]');
  const next = root.querySelector('[data-carousel-next]');
  if (!track || !prev || !next) return;

  const distance = () => {
    const card = track.firstElementChild;
    if (!card) return track.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    return card.getBoundingClientRect().width + gap;
  };

  const update = () => {
    const overflows = track.scrollWidth > track.clientWidth + 8;
    prev.hidden = !overflows;
    next.hidden = !overflows;
    if (!overflows) return;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };

  prev.addEventListener('click', () => track.scrollBy({ left: -distance(), behavior: motion() }));
  next.addEventListener('click', () => track.scrollBy({ left: distance(), behavior: motion() }));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
