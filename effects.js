(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let paused = false;
  try { paused = localStorage.getItem('aura-motion') === 'paused'; } catch {}
  const moving = () => !reduced.matches && !paused;
  const decorative = (tag, className) => { const node = document.createElement(tag); node.className = className; node.setAttribute('aria-hidden', 'true'); return node; };

  const sky = decorative('div', 'ambient-sky');
  sky.append(decorative('i', 'ambient-glow glow-violet'), decorative('i', 'ambient-glow glow-rose'), decorative('i', 'ambient-glow glow-blue'));
  const stars = decorative('div', 'ambient-stars');
  for (let i = 0; i < 24; i++) {
    const star = decorative('i', `ambient-star${i % 5 === 0 ? ' cross-star' : ''}`);
    star.style.cssText = `--x:${(i * 37 + 13) % 100}%;--y:${(i * 23 + 9) % 100}%;--size:${i % 5 === 0 ? 6 : 1 + i % 3}px;--duration:${9 + i % 8}s;--phase:-${i * 1.7}s;--star-color:${['#dbb1ff', '#ffdfac', '#8fc6ff'][i % 3]}`;
    stars.append(star);
  }
  sky.append(stars); document.body.prepend(sky);

  const hero = document.querySelector('.home-hero');
  if (hero) {
    const atmosphere = decorative('div', 'hero-atmosphere');
    atmosphere.innerHTML = '<div class="hero-nebula nebula-one"></div><div class="hero-nebula nebula-two"></div><div class="hero-grid-light"></div><div class="hero-horizon"></div>';
    hero.prepend(atmosphere);
    const art = hero.querySelector('.home-art');
    if (art) {
      const orbit = decorative('div', 'logo-orbits');
      orbit.innerHTML = '<i class="logo-ring ring-outer"></i><i class="logo-ring ring-inner"></i><i class="orbital-star star-one">✦</i><i class="orbital-star star-two">✦</i><i class="orbital-star star-three">✧</i>';
      art.prepend(orbit);
      let frame = 0;
      art.addEventListener('pointermove', event => {
        if (!moving() || !fine.matches || event.pointerType === 'touch') return;
        const x = event.clientX, y = event.clientY;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => { frame = 0; if (!moving()) return; const rect = art.getBoundingClientRect(); art.style.setProperty('--tilt-x', `${-(y - rect.top - rect.height / 2) / rect.height * 7}deg`); art.style.setProperty('--tilt-y', `${(x - rect.left - rect.width / 2) / rect.width * 9}deg`); });
      });
      art.addEventListener('pointerleave', () => { if (frame) cancelAnimationFrame(frame); frame = 0; art.style.removeProperty('--tilt-x'); art.style.removeProperty('--tilt-y'); });
    }
  }

  const motionButton = document.createElement('button');
  motionButton.className = 'motion-switch'; motionButton.type = 'button';
  motionButton.innerHTML = '<svg class="motion-spark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z"/><path d="M20 3v4m-2-2h4"/></svg><svg class="motion-play" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 10 7-10 7Z"/></svg>';
  function syncMotion() {
    root.classList.toggle('fx-paused', !moving());
    motionButton.hidden = reduced.matches;
    motionButton.setAttribute('aria-label', paused ? 'Slå effekter til' : 'Sæt effekter på pause');
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.title = paused ? 'Slå effekter til' : 'Sæt effekter på pause';
    if (!moving()) document.querySelectorAll('.home-art').forEach(art => { art.style.removeProperty('--tilt-x'); art.style.removeProperty('--tilt-y'); });
  }
  motionButton.addEventListener('click', () => { paused = !paused; try { localStorage.setItem('aura-motion', paused ? 'paused' : 'active'); } catch {} syncMotion(); });
  reduced.addEventListener('change', syncMotion); document.body.append(motionButton); syncMotion();
  document.addEventListener('visibilitychange', () => root.classList.toggle('fx-tab-hidden', document.hidden));

  const progress = decorative('div', 'reading-progress'); document.body.append(progress);
  const header = document.querySelector('.site-header');
  let scrollFrame = 0;
  function updateScroll() { scrollFrame = 0; const range = document.documentElement.scrollHeight - innerHeight; progress.style.setProperty('--progress', range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0); header?.classList.toggle('has-scrolled', scrollY > 24); }
  addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }, { passive: true });
  addEventListener('resize', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }, { passive: true });
  new ResizeObserver(() => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }).observe(document.body);
  updateScroll();

  const revealSelector = '.leaderboard-heading, .leaderboard-podium, .leaderboard-row, .home-leaderboard-link, .home-copy > *, .home-art, .home-sponsor > *, .story-grid > *, .home-join > .section-kicker, .home-join > h2, .home-join > p, .join-card, .application-intro, .applications-box, .application-help, .page-heading, .rules-panel, .rules-bottom, .discord-support, .support-quicklinks > a, .hub-header, .hub-hero > *, .suggestion-layout > *, .suggestion-card, .team-hero > *, .team-member, .team-contact, .wheel-heading, .wheel-layout > *, .shop-coming > *, .footer-content, .footer-legal';
  const cardSelector = '.leaderboard-row, .leaderboard-empty, .server-address, .sponsor-visual, .home-quicklinks > a, .join-card, .form-tab, .applications-box, .discord-support, .rules-panel, .support-quicklinks > a, .hub-card, .suggestion-card, .team-member, .team-contact, .wheel-panel';
  const buttonSelector = '.primary, .secondary, .discord-account, .header-play, .application-submit, .server-address button, .menu-toggle';
  const seen = new WeakSet();
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('fx-visible'); observer.unobserve(entry.target); }
  }, { threshold: 0.06, rootMargin: '0px 0px -14px 0px' }) : null;
  function matching(container, selector) { return [...(container.matches?.(selector) ? [container] : []), ...container.querySelectorAll(selector)]; }
  function enhance(container) {
    for (const element of matching(container, revealSelector)) {
      if (seen.has(element)) continue; seen.add(element);
      if (!observer || !moving() || element.getBoundingClientRect().bottom < 0) continue;
      // Stagger adjacent cards; long forms reveal as a single unit without waiting for their bottom edge.
      const siblings = [...(element.parentElement?.children || [])];
      element.style.setProperty('--reveal-delay', `${Math.min(siblings.indexOf(element) % 4, 3) * 65}ms`);
      element.classList.add('fx-reveal'); observer.observe(element);
    }
    for (const element of matching(container, cardSelector)) element.classList.add('fx-card');
    for (const element of matching(container, buttonSelector)) element.classList.add('fx-button');
  }
  enhance(document.body);
  const additions = new Set(); let mutationFrame = 0;
  const mutations = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1 && !node.classList.contains('click-ripple')) additions.add(node);
    if (!additions.size || mutationFrame) return;
    mutationFrame = requestAnimationFrame(() => { mutationFrame = 0; for (const node of additions) if (node.isConnected) enhance(node); additions.clear(); });
  });
  for (const target of [document.querySelector('main'), header]) if (target) mutations.observe(target, { childList: true, subtree: true });

  let pointerFrame = 0, pointerTarget = null;
  document.addEventListener('pointermove', event => {
    if (!moving() || !fine.matches || event.pointerType === 'touch') return;
    const target = event.target.closest('.fx-card'); if (!target) return;
    const x = event.clientX, y = event.clientY;
    if (pointerFrame) cancelAnimationFrame(pointerFrame); pointerTarget = target;
    pointerFrame = requestAnimationFrame(() => { pointerFrame = 0; if (!moving() || !pointerTarget?.isConnected) return; const rect = pointerTarget.getBoundingClientRect(); pointerTarget.style.setProperty('--spot-x', `${x - rect.left}px`); pointerTarget.style.setProperty('--spot-y', `${y - rect.top}px`); });
  }, { passive: true });
  document.addEventListener('click', event => {
    const button = event.target.closest('.fx-button'); if (!button || button.disabled || !moving() || event.detail === 0) return;
    const rect = button.getBoundingClientRect(), ripple = decorative('span', 'click-ripple');
    ripple.style.cssText = `left:${event.clientX - rect.left}px;top:${event.clientY - rect.top}px;--ripple-size:${Math.max(rect.width, rect.height) * 2}px`;
    button.append(ripple); ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    setTimeout(() => ripple.remove(), 1000);
  });
  addEventListener('pageshow', () => { root.classList.remove('fx-tab-hidden'); updateScroll(); });
})();
