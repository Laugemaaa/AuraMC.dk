(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let manuallyPaused = false;
  try { manuallyPaused = localStorage.getItem('auramc-effects-paused') === 'true'; } catch {}
  const canMove = () => !motion.matches && !manuallyPaused;
  const atmosphere = document.createElement('div'); atmosphere.className = 'aura-atmosphere'; atmosphere.setAttribute('aria-hidden', 'true');
  atmosphere.innerHTML = '<div class="aurora-band aurora-one"></div><div class="aurora-band aurora-two"></div><div class="aurora-grid"></div><canvas class="constellation-field"></canvas>';
  document.body.prepend(atmosphere);
  const pause = document.createElement('button'); pause.className = 'effects-toggle'; pause.type = 'button'; document.body.append(pause);
  function syncMotion() {
    document.body.classList.toggle('effects-paused', !canMove());
    pause.hidden = motion.matches;
    pause.textContent = manuallyPaused ? '▶ Start effekter' : 'Ⅱ Pause effekter';
    pause.setAttribute('aria-pressed', String(manuallyPaused));
    if (!canMove()) {
      document.querySelectorAll('.aura-art,.hero-intro').forEach(element => { element.style.removeProperty('--hero-lift'); element.style.removeProperty('--intro-lift'); });
    }
  }
  pause.addEventListener('click', () => {
    manuallyPaused = !manuallyPaused;
    try { localStorage.setItem('auramc-effects-paused', String(manuallyPaused)); } catch {}
    syncMotion(); refreshField(); updateScroll();
    if (manuallyPaused) entranceAnimations.forEach(animation => animation.cancel());
  });
  syncMotion();
  const field = atmosphere.querySelector('canvas'); const fieldContext = field.getContext('2d');
  let fieldFrame = 0, fieldWidth = 0, fieldHeight = 0, previousPaint = 0, elapsed = 0, previousTime = 0;
  function resizeField() {
    const box = atmosphere.getBoundingClientRect(); fieldWidth = box.width; fieldHeight = box.height;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    field.width = Math.round(fieldWidth * ratio); field.height = Math.round(fieldHeight * ratio);
    fieldContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function paintField(time) {
    fieldFrame = 0;
    if (!canMove() || document.hidden) { previousTime = 0; return; }
    if (time - previousPaint >= 32) {
      elapsed += previousTime ? Math.min((time - previousTime) / 1000, .1) : 0; previousTime = time; previousPaint = time;
      fieldContext.clearRect(0, 0, fieldWidth, fieldHeight);
      const count = fieldWidth < 600 ? 18 : 42;
      const points = Array.from({ length: count }, (_, i) => ({
        x: ((i * .61803398875 % 1) * fieldWidth + Math.sin(elapsed * .12 + i) * 32 + fieldWidth) % fieldWidth,
        y: ((i * .41421356237 % 1) * fieldHeight - elapsed * (3 + i % 4) + scrollY * .035 + fieldHeight * 1000) % fieldHeight,
        r: i % 3 === 0 ? 2 : 1.2
      }));
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j], distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance > 135) continue;
          fieldContext.strokeStyle = `rgba(174,132,231,${(1 - distance / 135) * .22})`;
          fieldContext.lineWidth = .7; fieldContext.beginPath(); fieldContext.moveTo(a.x, a.y); fieldContext.lineTo(b.x, b.y); fieldContext.stroke();
        }
        fieldContext.fillStyle = i % 5 === 0 ? '#99d6dc88' : '#c8a4fa80';
        fieldContext.beginPath(); fieldContext.arc(a.x, a.y, a.r, 0, Math.PI * 2); fieldContext.fill();
      }
    }
    fieldFrame = requestAnimationFrame(paintField);
  }
  function refreshField() {
    if (fieldFrame) cancelAnimationFrame(fieldFrame); fieldFrame = 0; previousTime = 0;
    if (canMove() && !document.hidden) fieldFrame = requestAnimationFrame(paintField);
    else fieldContext.clearRect(0, 0, fieldWidth, fieldHeight);
  }
  resizeField(); refreshField();
  new ResizeObserver(() => { resizeField(); if (!canMove()) fieldContext.clearRect(0, 0, fieldWidth, fieldHeight); }).observe(atmosphere);
  document.addEventListener('visibilitychange', refreshField);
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
    if (canMove()) {
      atmosphere.style.setProperty('--scroll-drift', `${Math.min(scrollY * .035, 180)}px`);
      const heroArt = document.querySelector('.hero .aura-art');
      const intro = document.querySelector('.hero-intro');
      const lift = Math.min(scrollY, 650);
      if (heroArt) heroArt.style.setProperty('--hero-lift', `${-lift * .12}px`);
      if (intro) intro.style.setProperty('--intro-lift', `${-lift * .045}px`);
    }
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
    const particles = document.createElement('div'); particles.className = 'aura-particles'; particles.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 16; i++) {
      const dot = document.createElement('span'); dot.style.setProperty('--px', `${(i * 37 + 11) % 100}%`); dot.style.setProperty('--py', `${(i * 23 + 13) % 100}%`); dot.style.setProperty('--pd', `${-i * .71}s`); dot.style.setProperty('--ps', `${i % 3 + 2}px`); particles.append(dot);
    }
    hero.append(particles);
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
  const entranceSelector = '.section-top,.aura-story,.world-preview,.welcome>div:not(.world-preview),.community-inner,.join-heading,.join-steps,.page-heading,.team-heading,.shop-banner,.discord-art,.discord-copy,.support-quicklinks>a,.support>div,.product-card,.team-member';
  const seen = new WeakSet();
  const entranceAnimations = new Set();
  let observer;
  function watchEntrances(root = document) {
    root.querySelectorAll(entranceSelector).forEach(element => { if (!seen.has(element)) observer?.observe(element); });
  }
  function reveal() {
    observer?.disconnect();
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(items => {
      const incoming = items.filter(item => item.isIntersecting);
      incoming.forEach((item, index) => {
        observer.unobserve(item.target); seen.add(item.target);
        if (!canMove()) return;
        const horizontal = item.target.matches('.discord-art,.world-preview') ? -35 : item.target.matches('.discord-copy') ? 35 : 0;
        const animation = item.target.animate([
          { opacity: .1, transform: `translate3d(${horizontal}px,48px,0) scale(.96)`, filter: 'blur(3px)' },
          { opacity: 1, transform: 'translate3d(0,0,0) scale(1)', filter: 'blur(0)' }
        ], { duration: 900, delay: Math.min(index * 85, 255), easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        entranceAnimations.add(animation);
        animation.finished.catch(() => {}).finally(() => entranceAnimations.delete(animation));
      });
    }, { threshold: .12 });
    watchEntrances();
  }
  reveal();
  if (catalog) new MutationObserver(() => watchEntrances(catalog)).observe(catalog, { childList: true });
  if (teams) new MutationObserver(() => watchEntrances(teams)).observe(teams, { childList: true, subtree: true });
  motion.addEventListener('change', () => {
    document.querySelector('.aura-art')?.style.removeProperty('--tilt-x'); document.querySelector('.aura-art')?.style.removeProperty('--tilt-y');
    syncMotion(); refreshField(); updateScroll();
    if (motion.matches) entranceAnimations.forEach(animation => animation.cancel());
  });
})();
