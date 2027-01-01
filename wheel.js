import { TAU, normalizeAngle, parseEntries, randomIndex, spinDestination } from './wheel-math.js?v=1';
const entries = document.querySelector('#name-entries');
const canvas = document.querySelector('#names-canvas');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#wheel-status');
const spinButton = document.querySelector('#spin-wheel');
const trigger = document.querySelector('#wheel-trigger');
const winnerList = document.querySelector('#winner-list');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#b58af1', '#79cadc', '#f1b76c', '#dc8bb8', '#91c99d', '#8fa4ee', '#dcc575', '#c19ade'];
const storageKey = 'auramc-name-wheel-v1';
let names = ['Alex', 'Steve', 'Freja', 'Oscar', 'Clara', 'Lucas', 'Emma', 'Noah'];
let winners = [];
let rotation = 0;
let spinning = false;
let audioContext;
let previousTick = -1;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (typeof saved?.entries === 'string') names = parseEntries(saved.entries);
  if (Array.isArray(saved?.winners)) winners = saved.winners.filter(item => typeof item === 'string').map(item => item.slice(0, 80)).slice(0, 100);
} catch {}
entries.value = names.join('\n');
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ entries: entries.value, winners })); }
  catch { document.querySelector('.wheel-save-note').textContent = 'Browseren kunne ikke gemme. Hjulet virker stadig, mens siden er åben.'; }
}
function draw() {
  const size = 800;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  const radius = 376;
  if (!names.length) {
    ctx.fillStyle = '#34303e'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.fill();
  } else {
    const step = TAU / names.length;
    for (let i = 0; i < names.length; i++) {
      const angle = rotation + i * step;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, radius, angle, angle + step); ctx.closePath();
      ctx.fillStyle = colors[i % colors.length]; ctx.fill();
      ctx.strokeStyle = '#211b2f30'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.rotate(angle + step / 2);
      ctx.fillStyle = '#241c31'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const fontSize = Math.max(8, Math.min(34, 900 / names.length));
      ctx.font = `700 ${fontSize}px Nunito, sans-serif`;
      let label = names[i];
      while (ctx.measureText(label).width > radius - 120 && label.length > 1) label = label.slice(0, -1);
      if (label !== names[i]) label = label.slice(0, -1) + '…';
      ctx.fillText(label, radius - 24, 0);
      ctx.restore();
    }
  }
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.strokeStyle = '#d4bcfa'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
function updateCounts() { document.querySelector('#entry-count').textContent = names.length; document.querySelector('#result-count').textContent = winners.length; }
function renderResults() {
  winnerList.replaceChildren();
  winners.forEach((name, i) => {
    const li = document.createElement('li');
    const number = document.createElement('span'); number.textContent = String(winners.length - i).padStart(2, '0');
    const label = document.createElement('strong'); label.textContent = name;
    li.append(number, label); winnerList.append(li);
  });
  document.querySelector('#no-results').hidden = winners.length > 0;
  updateCounts();
}
function updateEntries() {
  names = parseEntries(entries.value); rotation = 0; draw(); updateCounts(); save();
  status.textContent = names.length ? 'Klar til at finde en vinder' : 'Tilføj et navn for at komme i gang';
  if (entries.value.split('\n').filter(line => line.trim()).length > 200) status.textContent = 'De første 200 navne er på hjulet';
}
function lock(value) {
  spinning = value;
  [entries, spinButton, trigger, ...document.querySelectorAll('.wheel-tools button')].forEach(element => element.disabled = value);
  trigger.setAttribute('aria-busy', String(value));
  spinButton.textContent = value ? 'Hjulet drejer…' : 'Drej igen ↻';
}
function tick() {
  if (!audioContext || !document.querySelector('#wheel-sound').checked) return;
  try {
    const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
    oscillator.type = 'triangle'; oscillator.frequency.value = 550;
    gain.gain.setValueAtTime(.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .035);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + .04);
  } catch {}
}
function confetti() {
  if (motion.matches) return;
  const layer = document.querySelector('#wheel-confetti'); layer.replaceChildren();
  for (let i = 0; i < 55; i++) {
    const piece = document.createElement('i'); piece.style.setProperty('--x', `${Math.random() * 100}vw`);
    piece.style.setProperty('--drift', `${Math.random() * 240 - 120}px`); piece.style.setProperty('--delay', `${Math.random() * .5}s`);
    piece.style.background = colors[i % colors.length]; piece.addEventListener('animationend', () => piece.remove(), { once: true }); layer.append(piece);
  }
}
function showWinner(index) {
  const name = names[index]; winners.unshift(name); winners = winners.slice(0, 100); renderResults(); save();
  status.textContent = `Vinderen er ${name}!`;
  const modal = document.querySelector('dialog');
  document.querySelector('#dialog-label').textContent = 'VI HAR EN VINDER!';
  document.querySelector('#dialog-title').textContent = name;
  const body = document.querySelector('#dialog-body'); body.replaceChildren();
  const copy = document.createElement('p'); copy.textContent = 'Tillykke! Vil du beholde navnet på hjulet eller fjerne det før næste spin?';
  const actions = document.createElement('div'); actions.className = 'winner-actions';
  const keep = document.createElement('button'); keep.className = 'primary'; keep.textContent = 'Behold og luk'; keep.addEventListener('click', () => modal.close());
  const remove = document.createElement('button'); remove.className = 'secondary'; remove.textContent = 'Fjern vinderen';
  remove.addEventListener('click', () => { names.splice(index, 1); entries.value = names.join('\n'); updateEntries(); modal.close(); });
  actions.append(keep, remove); body.append(copy, actions); modal.showModal(); confetti();
}
function spin() {
  if (spinning) return;
  names = parseEntries(entries.value);
  if (!names.length) { status.textContent = 'Tilføj mindst ét navn først'; entries.focus(); draw(); return; }
  if (document.querySelector('#wheel-sound').checked) {
    try { audioContext ||= new (window.AudioContext || window.webkitAudioContext)(); audioContext.resume(); } catch {}
  }
  const index = randomIndex(names.length);
  const start = rotation; const target = spinDestination(start, index, names.length);
  const duration = motion.matches ? 0 : 6200;
  lock(true); status.textContent = 'Spændingen stiger…'; previousTick = -1;
  let started;
  function frame(time) {
    started ??= time;
    const progress = duration ? Math.min((time - started) / duration, 1) : 1;
    rotation = start + (target - start) * (1 - Math.pow(1 - progress, 4)); draw();
    const segment = Math.floor(rotation / (TAU / names.length));
    if (segment !== previousTick && progress < 1) { tick(); previousTick = segment; }
    if (progress < 1) requestAnimationFrame(frame);
    else { rotation = normalizeAngle(target); draw(); lock(false); showWinner(index); }
  }
  requestAnimationFrame(frame);
}
entries.addEventListener('input', updateEntries);
spinButton.addEventListener('click', spin); trigger.addEventListener('click', spin);
document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !document.querySelector('dialog').open) { event.preventDefault(); spin(); } });
document.querySelector('#shuffle-names').addEventListener('click', () => {
  const list = parseEntries(entries.value);
  for (let i = list.length - 1; i > 0; i--) { const j = randomIndex(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  entries.value = list.join('\n'); updateEntries();
});
document.querySelector('#sort-names').addEventListener('click', () => { entries.value = parseEntries(entries.value).sort((a, b) => a.localeCompare(b, 'da')).join('\n'); updateEntries(); });
document.querySelector('#clear-names').addEventListener('click', () => { entries.value = ''; updateEntries(); entries.focus(); });
document.querySelector('#clear-results').addEventListener('click', () => { winners = []; renderResults(); save(); });
const tabs = [...document.querySelectorAll('.wheel-tabs [role="tab"]')];
function switchTab(tab) {
  tabs.forEach(item => { const selected = item === tab; item.setAttribute('aria-selected', String(selected)); item.tabIndex = selected ? 0 : -1; document.getElementById(item.getAttribute('aria-controls')).hidden = !selected; });
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => switchTab(tab));
  tab.addEventListener('keydown', event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs[1 - index]; switchTab(next); next.focus(); } });
});
draw(); renderResults();
