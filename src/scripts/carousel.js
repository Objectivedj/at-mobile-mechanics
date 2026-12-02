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

  const scrollCards = (direction) => track.scrollBy({ left: direction * distance(), behavior: motion() });
  prev.addEventListener('click', () => scrollCards(-1));
  next.addEventListener('click', () => scrollCards(1));
  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollCards(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollCards(-1);
    }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
