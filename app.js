const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 820px)');
const toast = document.querySelector('.toast');
const dialog = document.querySelector('dialog');
const menu = document.querySelector('.mobile-menu');
const sidebarToggle = document.querySelector('.sidebar-toggle');
let toastTimer;
let spinTimer;

async function copyIP(event) {
  const button = event.currentTarget;
  const value = button.dataset.copy || 'AuraMC.dk';
  try {
    await navigator.clipboard.writeText(value);
    toast.textContent = button.dataset.message || 'Serveradressen er kopieret!';
  } catch {
    toast.textContent = `Kopiér manuelt: ${value}`;
  }
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

const content = {
  welcome: ['Velkommen', 'Et nyt eventyr. En helt ny aura.', 'Velkommen til AuraMC.dk! Tag dine venner med, og begynd jeres næste Minecraft-eventyr. Her samler vi nyheder og information fra serveren.'],
  community: ['Fællesskab', 'De bedste eventyr deles med venner', 'Inviter dine venner med på AuraMC.dk. Du finder fællesskabet på vores Discord.'],
  updates: ['Opdateringer', 'Der er mere på vej', 'Her kommer serverens næste opdateringer. Dette nyhedsfelt er foreløbigt.'],
  news: ['Nyheder', 'Nyt fra AuraMC', 'Nyhederne på forsiden er foreløbige introduktionstekster. De kan erstattes med serverens officielle udmeldinger.'],
  bans: ['Moderation', 'Bans', 'Banoversigten er endnu ikke koblet til serveren. Når integrationen er klar, kan denne oversigt vise de relevante moderationer.'],
  suggestions: ['Fællesskab', 'Forslag', 'Har du en idé til AuraMC? Forslagsfunktionen får plads her. Der er endnu ikke en tilknyttet kanal til at sende eller gemme forslag.'],
  time: ['Spillerstatistik', 'Online Tid', 'Statistikken er endnu ikke forbundet til Minecraft-serveren. Derfor vises der ingen spillertider eller ranglister endnu.'],
  prices: ['Økonomi', 'Item Priser', 'Her kommer serverens vejledende itempriser. Priser og kategorier tilføjes, når de er fastlagt for AuraMC.'],
  reports: ['Spiller', 'Anmeld en spiller', 'Anmeldelsessystemet er endnu ikke tilknyttet. Når det er klar, vil du kunne indsende spillerens navn, tidspunkt og dokumentation. Indtil da skal du bruge serverens eksisterende kontaktvej til staff.'],
  appeals: ['Spiller', 'Straf Appeals', 'Har du fået en straf, du vil klage over? Den officielle klagekanal er endnu ikke tilknyttet hjemmesiden. Kontakt staff via serverens eksisterende kontaktvej.'],
  youtube: ['Ansøgninger', 'YouTube Ansøgninger', 'Vil du skabe indhold fra AuraMC? Her kommer information om YouTube-rollen og ansøgning. Krav og ansøgningslink er endnu ikke tilføjet.'],
  helper: ['Ansøgninger', 'Hjælper Ansøgninger', 'Vil du hjælpe andre spillere og bidrage til fællesskabet? Her kommer krav og ansøgningslink til hjælperrollen. Ansøgninger kan endnu ikke indsendes på hjemmesiden.'],
  builder: ['Ansøgninger', 'Bygger Ansøgninger', 'Vil du være med til at bygge AuraMC? Her kommer information om byggerrollen og muligheden for at vise dine builds. Krav og ansøgningslink er endnu ikke tilføjet.'],
  wheel: ['Værktøjer', 'Wheel of Names', 'Skriv et navn på hver linje, og træk en tilfældig vinder. Navnene behandles kun i din browser.']
};

function closeMobileMenu() {
  document.body.classList.remove('sidebar-open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Åbn menu');
}

function showInfo(key) {
  if (!content[key]) return;
  const [label, title, body] = content[key];
  document.querySelector('#dialog-label').textContent = label;
  document.querySelector('#dialog-title').textContent = title;
  const container = document.querySelector('#dialog-body');
  container.replaceChildren();
  const p = document.createElement('p');
  p.textContent = body;
  container.append(p);
  if (key === 'wheel') buildWheel(container);
  closeMobileMenu();
  if (key === 'community') {
    const link = document.createElement('a');
    link.className = 'primary';
    link.href = 'https://discord.gg/AR5wY88bUj';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Åbn vores Discord';
    document.querySelector('#dialog-body').append(link);
  }
  dialog.showModal();
}

function buildWheel(container) {
  const label = document.createElement('label');
  label.htmlFor = 'wheel-names';
  label.textContent = 'Deltagere · ét navn pr. linje';
  const textarea = document.createElement('textarea');
  textarea.id = 'wheel-names';
  textarea.placeholder = 'Skriv navnene her…';
  textarea.maxLength = 10000;
  const result = document.createElement('div');
  result.className = 'wheel-result';
  result.textContent = 'Hvem bliver det?';
  result.setAttribute('role', 'status');
  result.setAttribute('aria-live', 'polite');
  const spin = document.createElement('button');
  spin.className = 'primary wheel-spin';
  spin.textContent = 'Træk et navn';
  spin.addEventListener('click', () => {
    const names = textarea.value.split('\n').map(n => n.trim()).filter(Boolean);
    if (!names.length) {
      result.textContent = 'Tilføj et navn først';
      textarea.focus();
      return;
    }
    const randomIndex = () => {
      const limit = Math.floor(4294967296 / names.length) * names.length;
      const value = new Uint32Array(1);
      do { crypto.getRandomValues(value); } while (value[0] >= limit);
      return value[0] % names.length;
    };
    const winner = names[randomIndex()];
    spin.disabled = true;
    textarea.disabled = true;
    result.setAttribute('aria-live', 'off');
    let ticks = 0;
    const finish = () => {
      result.setAttribute('aria-live', 'polite');
      result.textContent = winner;
      spin.disabled = false;
      textarea.disabled = false;
      spin.textContent = 'Træk igen';
      if (!reducedMotion.matches) result.animate([{ transform: 'scale(.9)', opacity: .4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    if (reducedMotion.matches) { finish(); return; }
    spinTimer = setInterval(() => {
      result.textContent = names[randomIndex()];
      if (++ticks >= 18) { clearInterval(spinTimer); finish(); }
    }, 75);
  });
  container.append(label, textarea, result, spin);
}

document.querySelectorAll('.copy').forEach(button => button.addEventListener('click', copyIP));
document.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => showInfo(button.dataset.info)));
document.querySelectorAll('[data-play]').forEach(button => button.addEventListener('click', () => {
  const playSection = document.querySelector('#play');
  if (playSection) playSection.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  else location.href = 'index.html#play';
  closeMobileMenu();
}));
document.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => clearInterval(spinTimer));
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
menu.addEventListener('click', () => {
  const open = document.body.classList.toggle('sidebar-open');
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Luk menu' : 'Åbn menu');
});
sidebarToggle.addEventListener('click', () => {
  if (mobileLayout.matches) { closeMobileMenu(); menu.focus(); return; }
  const collapsed = document.body.classList.toggle('sidebar-collapsed');
  sidebarToggle.setAttribute('aria-label', collapsed ? 'Fold menu ud' : 'Fold menu sammen');
  sidebarToggle.title = collapsed ? 'Fold menu ud' : 'Fold menu sammen';
});
document.querySelector('.sidebar-overlay').addEventListener('click', closeMobileMenu);
mobileLayout.addEventListener('change', () => {
  closeMobileMenu();
  document.body.classList.remove('sidebar-collapsed');
  sidebarToggle.setAttribute('aria-label', 'Fold menu sammen');
  sidebarToggle.title = 'Fold menu sammen';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) { closeMobileMenu(); menu.focus(); }
});
document.querySelectorAll('.sidebar a').forEach(link => link.addEventListener('click', closeMobileMenu));
const currentPage = document.body.dataset.page || 'index';
document.querySelectorAll('.sidebar .nav-item').forEach(item => {
  const href = item.getAttribute('href') || '';
  const active = currentPage === 'index' ? href === '#top' : href === `${currentPage}.html`;
  item.classList.toggle('active', active);
  if (active) item.setAttribute('aria-current', 'page');
  else item.removeAttribute('aria-current');
});

const staffNavigation = document.querySelector('.nav-group summary[title="Staff / Vagter"]')?.parentElement;
if (currentPage === 'staff' && staffNavigation) {
  staffNavigation.open = true;
  staffNavigation.classList.add('active');
}

// Pointer effects stay on the hovered element and respect reduced motion.
document.querySelectorAll('button, a.nav-item, a.primary, .nav-group summary').forEach(element => {
  element.addEventListener('click', event => {
    if (reducedMotion.matches || event.detail === 0) return;
    const rect = element.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    element.append(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  });
});
document.querySelectorAll('.news-card').forEach(card => {
  card.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    card.style.setProperty('--my', `${event.clientY - rect.top}px`);
  });
});
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('reveal');
      observer.unobserve(entry.target);
    });
  }, { threshold: .12 });
  document.querySelectorAll('.news-card, .welcome, .join-panel, .support').forEach(element => observer.observe(element));
}

// Opening an icon-only menu group restores its labels and submenu.
document.querySelectorAll('.nav-group summary').forEach(summary => {
  summary.addEventListener('click', () => {
    if (!document.body.classList.contains('sidebar-collapsed')) return;
    document.body.classList.remove('sidebar-collapsed');
    sidebarToggle.setAttribute('aria-label', 'Fold menu sammen');
    sidebarToggle.title = 'Fold menu sammen';
  });
});
