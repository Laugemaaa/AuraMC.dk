import { API_ORIGIN } from './community-config.js';
import { METRICS, cleanLeaderboard } from './hub-data.js?v=toplists-1';
const metrics = Object.entries(METRICS).filter(([, value]) => !value.comingSoon);
const tabs = document.querySelector('#leaderboard-tabs'), podium = document.querySelector('#leaderboard-podium'), list = document.querySelector('#leaderboard-list'), status = document.querySelector('#leaderboard-status');
let current = Object.hasOwn(METRICS, location.hash.slice(1)) && !METRICS[location.hash.slice(1)].comingSoon ? location.hash.slice(1) : 'playtime', snapshot = null, loading = false;
const number = value => new Intl.NumberFormat('da-DK').format(value);
const panel = document.querySelector('#leaderboard-panel');
let switchVersion = 0, switchAnimations = [];
async function selectMetric(key, changeHash = true) {
  if (key === current && panel.getAttribute('aria-busy') !== 'true') return;
  const version = ++switchVersion;
  switchAnimations.forEach(animation => animation.cancel()); switchAnimations = [];
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('fx-paused');
  panel.setAttribute('aria-busy', 'true');
  if (motion() && panel.animate) {
    const exit = panel.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -7px' }], { duration: 110, easing: 'ease-out' });
    switchAnimations.push(exit); await exit.finished.catch(() => {});
  }
  if (version !== switchVersion) return;
  current = key; if (changeHash) history.replaceState(null, '', `#${key}`);
  render(); panel.setAttribute('aria-busy', 'false');
  if (!motion() || !panel.animate) return;
  const enter = (node, delay, distance = 15) => {
    const animation = node.animate([{ opacity: 0, translate: `0 ${distance}px` }, { opacity: 1, translate: '0 0' }], { duration: 470, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    switchAnimations.push(animation);
  };
  enter(document.querySelector('#leaderboard-title'), 0, 7);
  [...podium.children].forEach((node, index) => enter(node, index * 65, 24));
  [...list.children].forEach((node, index) => enter(node, 70 + Math.min(index * 28, 230)));
  const flash = panel.animate([{ filter: 'brightness(1.12)' }, { filter: 'brightness(1)' }], { duration: 550, easing: 'ease-out' });
  switchAnimations.push(flash);
}
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
function stopSwitchMotion() { if (motionPreference.matches || document.documentElement.classList.contains('fx-paused')) switchAnimations.forEach(animation => animation.cancel()); }
motionPreference.addEventListener('change', stopSwitchMotion);
new MutationObserver(stopSwitchMotion).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
function el(tag, cls, text = '') { const node = document.createElement(tag); node.className = cls; node.textContent = text; return node; }
export function formatValue(value, unit) {
  if (unit !== 'ticks') return `${number(value)} ${unit === 'blocks' ? 'blocks' : 'kills'}`;
  const minutes = Math.floor(value / 1200), days = Math.floor(minutes / 1440), hours = Math.floor(minutes % 1440 / 60);
  return days ? `${days} d ${hours} t` : hours ? `${hours} t ${minutes % 60} min` : `${minutes} min`;
}
function avatar(row, body = false) {
  const holder = el(body ? 'button' : 'span', body ? 'rank-skin' : 'rank-face');
  const dancer = body ? el('span', 'skin-dancer', row.name.slice(0, 2).toUpperCase()) : holder;
  if (!body) holder.append(document.createTextNode(row.name.slice(0, 2).toUpperCase()));
  if (body) {
    holder.type = 'button'; holder.setAttribute('aria-label', `Få ${row.name} til at danse`); holder.title = `Tryk og se ${row.name} danse`;
    holder.append(dancer); let turn = 0, reset;
    holder.addEventListener('click', () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('fx-paused')) return;
      if (holder.dataset.dance) return;
      holder.dataset.dance = ['jump', 'spin', 'shuffle'][turn++ % 3];
      const spark = el('span', 'skin-cheer', ['✦', '★', '✧'][turn % 3]); spark.setAttribute('aria-hidden', 'true'); holder.append(spark);
      clearTimeout(reset); reset = setTimeout(() => { delete holder.dataset.dance; spark.remove(); }, 1400);
    });
  }
  const image = document.createElement('img'); image.alt = ''; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer';
  image.src = `https://mc-heads.net/${body ? 'body' : 'avatar'}/${row.uuid}/${body ? 160 : 48}`;
  image.addEventListener('load', () => { holder.classList.add('skin-loaded'); }); image.addEventListener('error', () => image.remove(), { once: true }); dancer.append(image); return holder;
}
if ('IntersectionObserver' in window) new IntersectionObserver(entries => { podium.classList.toggle('skin-motion-visible', entries[0].isIntersecting); }, { threshold: 0.05 }).observe(podium);
else podium.classList.add('skin-motion-visible');
function render() {
  const metric = METRICS[current], rows = snapshot?.boards[current] || [];
  document.querySelector('#leaderboard-title').textContent = metric.title;
  document.querySelector('#leaderboard-description').textContent = `AuraTops top 10 over ${current === 'playtime' ? 'de mest aktive spillere på AuraMC' : current === 'minedBlocks' ? 'spillere med flest mined blocks' : metric.label.toLowerCase()}.`;
  [...tabs.children].forEach(tab => { const selected = tab.dataset.metric === current; tab.setAttribute('aria-selected', String(selected)); tab.tabIndex = selected ? 0 : -1; });
  document.querySelector('#leaderboard-panel').setAttribute('aria-labelledby', `metric-${current}`);
  podium.replaceChildren(); list.replaceChildren();
  if (!rows.length) {
    podium.hidden = true;
    const empty = el('li', 'leaderboard-empty'); empty.append(el('span', 'empty-trophy', '♜'), el('h2', '', snapshot ? 'Ingen registrerede spillere endnu' : 'Vi gør toplisterne klar'), el('p', '', snapshot ? 'Denne kategori har endnu ingen spillere i det seneste snapshot fra AuraTop.' : 'Her kommer serverens rigtige ranglister. De vises, når forbindelsen til AuraTop er sat op.'));
    list.append(empty);
  } else {
    podium.hidden = false;
    rows.slice(0, 3).forEach((row, index) => {
      const place = el('article', `leaderboard-place place-${index + 1}`), name = el('strong', 'podium-name', row.name), value = el('span', 'podium-value', formatValue(row.value, metric.unit));
      const block = el('div', 'leaderboard-block'); block.append(el('span', 'rank-medal', ['🥇', '🥈', '🥉'][index]), el('b', '', `#${index + 1}`)); place.append(name, value, avatar(row, true), block); podium.append(place);
    });
    rows.forEach((row, index) => {
      const item = el('li', 'leaderboard-row'), bar = el('span', 'leaderboard-bar'), fill = el('i', ''); fill.style.width = `${rows[0].value ? row.value / rows[0].value * 100 : 0}%`; bar.setAttribute('aria-hidden', 'true'); bar.append(fill);
      item.append(el('b', 'leaderboard-position', `#${index + 1}`), avatar(row), el('strong', 'leaderboard-name', row.name), bar, el('span', 'leaderboard-value', formatValue(row.value, metric.unit))); list.append(item);
    });
  }
  if (snapshot) { const age = Date.now() - Date.parse(snapshot.updatedAt); status.textContent = `${age > 180000 ? 'Senest modtagne data · ' : 'Opdateret · '}${new Intl.DateTimeFormat('da-DK', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(snapshot.updatedAt))}${age > 180000 ? ' · Afventer nye serverdata' : ''}`; }
}
metrics.forEach(([key, metric], index) => {
  const button = el('button', 'leaderboard-tab', metric.label); button.type = 'button'; button.dataset.metric = key; button.id = `metric-${key}`; button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', 'leaderboard-panel');
  button.onclick = () => selectMetric(key);
  button.onkeydown = event => { const i = event.key === 'ArrowRight' ? (index + 1) % metrics.length : event.key === 'ArrowLeft' ? (index + metrics.length - 1) % metrics.length : -1; if (i >= 0) { event.preventDefault(); tabs.children[i].click(); tabs.children[i].focus(); } }; tabs.append(button);
});
async function load() {
  if (loading) return; loading = true;
  try {
    const response = await fetch(API_ORIGIN ? `${API_ORIGIN.replace(/\/$/, '')}/api/leaderboards` : 'data/leaderboards.json', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error(); const raw = await response.json();
    if (raw.updatedAt === null) { status.textContent = 'Afventer den første opdatering fra AuraTop'; return; }
    snapshot = cleanLeaderboard(raw); render();
  } catch { status.textContent = snapshot ? 'Forbindelsen er afbrudt · Viser sidst modtagne data' : 'Forbindelsen til toplisterne er ikke klar endnu'; }
  finally { loading = false; }
}
addEventListener('hashchange', () => { const key = location.hash.slice(1); if (Object.hasOwn(METRICS, key) && !METRICS[key].comingSoon) selectMetric(key, false); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); setInterval(() => { if (!document.hidden) load(); }, 60000);
render(); load();
