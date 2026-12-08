(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const canMove = () => !motion.matches;
  const top = document.createElement('button'); top.className = 'back-to-top'; top.type = 'button'; top.setAttribute('aria-label', 'Til toppen'); top.title = 'Til toppen'; top.textContent = '↑'; top.hidden = true;
  document.body.append(top);
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' }));
  let scrollFrame = 0;
  function updateScroll() {
    scrollFrame = 0;
    const show = scrollY > 600;
    if (!show && top === document.activeElement) return;
    top.hidden = !show;
  }
  addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }, { passive: true });
  addEventListener('resize', updateScroll, { passive: true }); updateScroll();
  if ('ResizeObserver' in window) new ResizeObserver(updateScroll).observe(document.body);
  const panels = [...document.querySelectorAll('.aura-story,.discord-support,.product-card,.team-member,.support-quicklinks>a,.team-contact')];
  function attachSpotlight(panel) {
    if (panel.dataset.fxBound) return;
    panel.dataset.fxBound = 'true'; panel.classList.add('fx-panel');
    let pointerFrame = 0;
    panel.addEventListener('pointermove', event => {
      if (!canMove() || !finePointer.matches || pointerFrame) return;
      const x = event.clientX, y = event.clientY;
      pointerFrame = requestAnimationFrame(() => { pointerFrame = 0; const rect = panel.getBoundingClientRect(); panel.style.setProperty('--fx-x', `${x - rect.left}px`); panel.style.setProperty('--fx-y', `${y - rect.top}px`); });
    });
  }
  panels.forEach(attachSpotlight);
  const catalog = document.querySelector('#product-grid');
  if (catalog) new MutationObserver(() => catalog.querySelectorAll('.product-card').forEach(attachSpotlight)).observe(catalog, { childList: true });
  const teams = document.querySelector('#team-groups');
  if (teams) new MutationObserver(() => teams.querySelectorAll('.team-member').forEach(attachSpotlight)).observe(teams, { childList: true, subtree: true });
  const hero = document.querySelector('.hero');
  if (hero) {
    const art = hero.querySelector('.aura-art');
    if (art) {
      let tiltFrame = 0;
      art.addEventListener('pointermove', event => {
        if (!canMove() || !finePointer.matches || tiltFrame) return;
        const x = event.clientX, y = event.clientY;
        tiltFrame = requestAnimationFrame(() => { tiltFrame = 0; const box = art.getBoundingClientRect(); art.style.setProperty('--tilt-x', `${-(y - box.top - box.height / 2) / box.height * 7}deg`); art.style.setProperty('--tilt-y', `${(x - box.left - box.width / 2) / box.width * 9}deg`); });
      });
      art.addEventListener('pointerleave', () => { if (tiltFrame) cancelAnimationFrame(tiltFrame); tiltFrame = 0; art.style.setProperty('--tilt-x', '0deg'); art.style.setProperty('--tilt-y', '0deg'); });
    }
  }
  motion.addEventListener('change', () => {
    document.querySelector('.aura-art')?.style.removeProperty('--tilt-x'); document.querySelector('.aura-art')?.style.removeProperty('--tilt-y');
  });
})();
