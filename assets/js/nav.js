(function () {
  const nav = document.querySelector('.site-nav');
  const current = nav.querySelector('[aria-current]');
  const marker = document.createElement('span');
  let target;

  function moveTo(link) {
    target?.classList.remove('marked');
    target = link;
    target.classList.add('marked');
    marker.style.width = target.offsetWidth + 'px';
    marker.style.transform = `translateX(${target.offsetLeft}px)`;
  }

  marker.className = 'nav-marker';
  moveTo(current);
  nav.prepend(marker);

  for (const link of nav.querySelectorAll('a')) {
    // A tap also fires pointerenter, but touch has no pointer to follow.
    link.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') moveTo(link); });
    link.addEventListener('focus', () => moveTo(link));
  }
  nav.addEventListener('pointerleave', () => moveTo(current));
  nav.addEventListener('focusout', () => moveTo(current));
  // Link widths change when the web font loads or the window is resized.
  new ResizeObserver(() => moveTo(target)).observe(nav);
})();
