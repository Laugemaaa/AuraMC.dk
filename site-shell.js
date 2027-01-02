const discordIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.7 5.3a18 18 0 0 0-4.5-1.4l-.6 1.2a17 17 0 0 0-5.2 0l-.6-1.2a18 18 0 0 0-4.5 1.4C1.5 9.5.8 13.6 1.2 17.7a18 18 0 0 0 5.5 2.8L7.8 19l-1.7-.8.4-.3a13 13 0 0 0 11 0l.4.3-1.7.8 1.1 1.5a18 18 0 0 0 5.5-2.8c.5-4.8-.8-8.8-3.1-12.4ZM8.5 15.2c-1 0-1.7-.9-1.7-2s.7-2 1.7-2 1.7.9 1.7 2-.8 2-1.7 2Zm7 0c-1 0-1.7-.9-1.7-2s.7-2 1.7-2 1.7.9 1.7 2-.8 2-1.7 2Z"/></svg>';
const header = document.createElement('header');
header.className = 'site-header';
header.innerHTML = `<a class="skip-link" href="#main-content">Spring til indhold</a><div class="header-inner">
  <a class="header-brand" href="index.html" aria-label="AuraMC – forside"><img src="assets/auramc-logo.png" alt="AuraMC" width="1024" height="1024"></a>
  <button class="menu-toggle" aria-label="Åbn menu" aria-controls="main-nav" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
  <nav class="header-nav" id="main-nav" aria-label="Hovedmenu">
    <a href="index.html" data-page-link="index">Forside</a>
    <button class="closed-shop" disabled title="Butikken er under opbygning">Butik <span>Snart</span></button>
    <button data-info="bans">Bans</button>
    <a href="support.html" data-page-link="support">Support Tickets</a>
    <a href="rules.html" data-page-link="rules">Regler</a>
    <a href="suggestions.html" data-page-link="suggestions">Forslag</a>
    <details class="header-dropdown"><summary>Ansøgninger <span aria-hidden="true">⌄</span></summary><div class="header-submenu"><a href="applications.html">Alle ansøgninger</a><a href="applications.html#vagt">Vagt</a><a href="applications.html#hjaelper">Hjælper</a><a href="applications.html#creator">Content creator</a><a href="applications.html#bygger">Bygger</a><a href="applications.html#unban">Unban</a></div></details>
    <details class="header-dropdown"><summary>Staff / Vagter <span aria-hidden="true">⌄</span></summary><div class="header-submenu"><a href="staff.html#staff">Staff</a><a href="staff.html#vagter">Vagter</a></div></details>
    <details class="header-dropdown"><summary>Mere <span aria-hidden="true">⌄</span></summary><div class="header-submenu"><a href="leaderboards.html" data-page-link="leaderboards">Toplister</a><a href="wheel.html">Wheel of Names</a><a href="reports.html">Anmeldelser</a></div></details>
  </nav>
  <div class="header-actions"><div class="header-account" id="header-account"></div><button class="header-play copy" data-copy="AuraMC.dk" aria-label="Kopiér serveradressen AuraMC.dk"><span>SPIL MED</span><strong>AuraMC.dk</strong></button></div>
</div>`;
document.body.prepend(header);
const main = document.querySelector('main');
if (main) main.id = 'main-content';
const page = document.body.dataset.page || 'index';
header.querySelector(`[data-page-link="${page}"]`)?.setAttribute('aria-current', 'page');
if (page === 'applications') header.querySelector('.header-dropdown summary').classList.add('current');
const toggle = header.querySelector('.menu-toggle');
function closeMenu() { header.classList.remove('menu-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Åbn menu'); }
toggle.addEventListener('click', () => { const open = header.classList.toggle('menu-open'); toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Luk menu' : 'Åbn menu'); });
document.addEventListener('click', event => { if (!header.contains(event.target)) { closeMenu(); header.querySelectorAll('details').forEach(item => item.open = false); } });
header.querySelectorAll('details').forEach(item => item.addEventListener('toggle', () => { if (item.open) header.querySelectorAll('details').forEach(other => { if (other !== item) other.open = false; }); }));
header.querySelectorAll('nav a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') { const open = header.classList.contains('menu-open'); closeMenu(); header.querySelectorAll('details').forEach(item => { if (item.open) { item.open = false; item.querySelector('summary').focus(); } }); if (open) toggle.focus(); } });
window.auraDiscordIcon = discordIcon;
