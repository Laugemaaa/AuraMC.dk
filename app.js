const toast = document.querySelector('.toast');
let timer;
window.auraToast = message => { if (!toast) return; toast.textContent = message; toast.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('show'), 4500); };
document.querySelectorAll('.copy').forEach(button => button.addEventListener('click', async () => {
  const value = button.dataset.copy || 'AuraMC.dk';
  try { await navigator.clipboard.writeText(value); window.auraToast(button.dataset.message || 'Serveradressen er kopieret!'); }
  catch { window.auraToast(`Kopiér manuelt: ${value}`); }
}));
const dialog = document.querySelector('dialog');
const info = {
  bans: ['Moderation', 'Bans', 'Banoversigten er ikke åben endnu. Vil du klage over et ban, kan du sende en unban-ansøgning eller kontakte os på Discord.'],
  community: ['Fællesskab', 'Vi ses på Discord', 'Følg med i udviklingen, stil spørgsmål og mød de andre spillere på AuraMC.'],
};
document.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => {
  const entry = info[button.dataset.info]; if (!dialog || !entry) return;
  document.querySelector('#dialog-label').textContent = entry[0]; document.querySelector('#dialog-title').textContent = entry[1];
  const body = document.querySelector('#dialog-body'), text = document.createElement('p'); text.textContent = entry[2]; body.replaceChildren(text);
  const link = document.createElement('a'); link.className = 'primary'; link.href = button.dataset.info === 'bans' ? 'applications.html#unban' : 'https://discord.gg/AR5wY88bUj'; link.textContent = button.dataset.info === 'bans' ? 'Søg om unban' : 'Åbn Discord'; body.append(link); dialog.showModal();
}));
document.querySelectorAll('[data-play]').forEach(button => button.addEventListener('click', () => { const target = document.querySelector('#play'); if (target) target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); else location.href = 'index.html#play'; }));
dialog?.querySelector('.close')?.addEventListener('click', () => dialog.close());
dialog?.addEventListener('click', event => { if (event.target !== dialog) return; const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
