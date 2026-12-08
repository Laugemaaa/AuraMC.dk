(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const progress = document.createElement('div');
  progress.className = 'reading-progress'; progress.setAttribute('aria-hidden', 'true'); document.body.append(progress);
  const top = document.createElement('button'); top.className = 'back-to-top'; top.type = 'button'; top.setAttribute('aria-label', 'Til toppen'); top.title = 'Til toppen'; top.textContent = '↑'; top.hidden = true;
  document.body.append(top);
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' }));
  let scrollFrame = 0;
  function updateScroll() {
    scrollFrame = 0;
    const available = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${available > 0 ? Math.min(1, Math.max(0, scrollY / available)) : 0})`;
    const show = scrollY > 600;
    if (!show && top === document.activeElement) return;
    top.hidden = !show;
  }
  addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }, { passive: true });
  addEventListener('resize', updateScroll, { passive: true }); updateScroll();
  if ('ResizeObserver' in window) new ResizeObserver(updateScroll).observe(document.body);
  const panels = [...document.querySelectorAll('.aura-story,.discord-support,.join-panel,.product-card,.team-member,.support-quicklinks>a,.team-contact')];
  function attachSpotlight(panel) {
    if (panel.dataset.fxBound) return;
    panel.dataset.fxBound = 'true'; panel.classList.add('fx-panel');
    let pointerFrame = 0;
    panel.addEventListener('pointermove', event => {
      if (motion.matches || !finePointer.matches || pointerFrame) return;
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
    const particles = document.createElement('div'); particles.className = 'aura-particles'; particles.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 16; i++) {
      const dot = document.createElement('span'); dot.style.setProperty('--px', `${(i * 37 + 11) % 100}%`); dot.style.setProperty('--py', `${(i * 23 + 13) % 100}%`); dot.style.setProperty('--pd', `${-i * .71}s`); dot.style.setProperty('--ps', `${i % 3 + 2}px`); particles.append(dot);
    }
    hero.append(particles);
    const art = hero.querySelector('.aura-art');
    if (art) {
      let tiltFrame = 0;
      art.addEventListener('pointermove', event => {
        if (motion.matches || !finePointer.matches || tiltFrame) return;
        const x = event.clientX, y = event.clientY;
        tiltFrame = requestAnimationFrame(() => { tiltFrame = 0; const box = art.getBoundingClientRect(); art.style.setProperty('--tilt-x', `${-(y - box.top - box.height / 2) / box.height * 7}deg`); art.style.setProperty('--tilt-y', `${(x - box.left - box.width / 2) / box.width * 9}deg`); });
      });
      art.addEventListener('pointerleave', () => { if (tiltFrame) cancelAnimationFrame(tiltFrame); tiltFrame = 0; art.style.setProperty('--tilt-x', '0deg'); art.style.setProperty('--tilt-y', '0deg'); });
    }
  }
  const targets = document.querySelectorAll('.aura-story,.community-inner,.connection-panel,.page-heading,.team-section,.shop-banner,.discord-support,.support-quicklinks>a');
  let observer;
  function reveal() {
    observer?.disconnect();
    if (motion.matches || !('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(items => {
      for (const item of items) {
        if (!item.isIntersecting) continue;
        item.target.animate([{ opacity: .35, transform: 'translateY(22px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
        observer.unobserve(item.target);
      }
    }, { threshold: .12 });
    targets.forEach(element => observer.observe(element));
  }
  reveal();
  motion.addEventListener('change', () => {
    document.querySelector('.aura-art')?.style.removeProperty('--tilt-x'); document.querySelector('.aura-art')?.style.removeProperty('--tilt-y');
    if (motion.matches) { observer?.disconnect(); targets.forEach(element => element.getAnimations().forEach(animation => animation.cancel())); }
  });
})();
