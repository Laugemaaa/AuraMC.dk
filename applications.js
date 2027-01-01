import { API_ORIGIN } from './community-config.js';
import { getSession, sessionReady, loginWithDiscord } from './account.js?v=2';
import { FORM_ROLES, GUARD_TERMS, formRole, wordCount, validateApplication } from './application-forms.js';
const form = document.querySelector('#application-form');
const fields = document.querySelector('#application-fields');
const feedback = document.querySelector('#application-feedback');
const submit = document.querySelector('#application-submit');
const tabs = [...document.querySelectorAll('[data-group]')];
const drafts = new Map();
let current = formRole(location.hash), busy = false, succeeded = false;
function el(tag, className = '', text = '') { const node = document.createElement(tag); node.className = className; node.textContent = text; return node; }
function draft() { return drafts.get(current) || { answers: {}, termsAccepted: false, termsConfirmed: false, requestId: crypto.randomUUID() }; }
function remember() { if (succeeded) return; const previous = draft(); drafts.set(current, { ...previous, answers: fields.disabled ? previous.answers : Object.fromEntries(new FormData(form)), termsAccepted: Boolean(document.querySelector('#terms-start')?.checked), termsConfirmed: Boolean(document.querySelector('#terms-end')?.checked) }); }
function terms(final = false) {
  const box = el('div', 'terms-box'), title = el('h2', '', final ? 'Godkend igen, før du sender' : 'Læs og godkend, før du går i gang');
  const list = el('ul'); GUARD_TERMS.forEach(text => list.append(el('li', '', text)));
  const label = el('label', 'terms-checkbox'), input = document.createElement('input'); input.type = 'checkbox'; input.id = final ? 'terms-end' : 'terms-start'; input.checked = final ? draft().termsConfirmed : draft().termsAccepted;
  label.append(input, document.createTextNode(final ? 'Jeg godkender betingelserne igen og vil sende min ansøgning' : 'Jeg har læst og godkender betingelserne'));
  input.addEventListener('change', () => { const data = draft(); data[final ? 'termsConfirmed' : 'termsAccepted'] = input.checked; drafts.set(current, data); syncAccess(); }); box.append(title, list, label); return box;
}
function field(question, value = '') {
  const label = el('label', 'field', question.title), input = document.createElement(question.type === 'number' || question.type === 'text' ? 'input' : 'textarea');
  if (input.tagName === 'INPUT') input.type = question.type;
  input.name = question.id; input.id = `answer-${question.id}`; input.required = question.required !== false; input.value = value; input.maxLength = question.id === 'minecraft' ? 16 : 3000;
  if (question.type === 'number') { input.min = question.min; input.max = question.max; input.step = '1'; }
  if (question.id === 'minecraft') { input.pattern = '[A-Za-z0-9_]{3,16}'; input.minLength = 3; input.autocomplete = 'off'; input.spellcheck = false; }
  input.placeholder = question.placeholder || (input.tagName === 'TEXTAREA' ? 'Skriv dit svar her...' : 'Dit svar...');
  label.append(input);
  if (question.id === 'minecraft') label.append(el('small', '', 'Dit navn i Minecraft Java. Discord-login bekræfter din Discord-konto, ikke din Minecraft-konto.'));
  if (question.minWords) { const counter = el('span', 'word-counter'); counter.id = `count-${question.id}`; counter.setAttribute('aria-live', 'polite'); input.setAttribute('aria-describedby', counter.id); const count = () => { const n = wordCount(input.value); counter.textContent = `${n} / ${question.minWords} ord`; counter.classList.toggle('enough', n >= question.minWords); input.setCustomValidity(n < question.minWords ? `Skriv mindst ${question.minWords} ord.` : ''); }; input.addEventListener('input', count); count(); label.append(counter); }
  return label;
}
function syncAccess() {
  const state = getSession(), accepted = current !== 'vagt' || Boolean(document.querySelector('#terms-start')?.checked);
  fields.disabled = !state.user || !accepted || busy;
  const hint = document.querySelector('#terms-hint'); hint.hidden = current !== 'vagt' || accepted;
  const finalCheck = document.querySelector('#terms-end'); if (finalCheck) finalCheck.disabled = !state.user || !accepted || busy;
  const firstCheck = document.querySelector('#terms-start'); if (firstCheck) firstCheck.disabled = busy;
  submit.disabled = busy || !state.user || !state.applicationsEnabled || !accepted || (current === 'vagt' && !finalCheck?.checked);
  tabs.forEach(tab => tab.disabled = busy);
  submit.textContent = busy ? 'SENDER ANSØGNING…' : current === 'vagt' ? 'SEND VAGT-ANSØGNING →' : current === 'unban' ? 'SEND UNBAN-ANSØGNING →' : 'SEND ANSØGNING →';
  const login = document.querySelector('#application-login'); login.replaceChildren(); login.classList.toggle('connected', Boolean(state.user));
  const copy = el('div');
  if (state.user) { copy.append(el('strong', '', `Logget ind som ${state.user.name}`), el('p', '', state.applicationsEnabled ? 'Din ansøgning bliver knyttet til din Discord-konto.' : 'Ansøgninger åbner, når forbindelsen til Discord-tickets er klar.')); }
  else { copy.append(el('strong', '', 'Log ind med Discord for at søge'), el('p', '', state.loginEnabled ? 'Vi bruger din konto til at oprette en privat ticket, hvor du får svar.' : 'Discord-login og indsendelse åbner snart. Her kan du se formularerne.')); }
  login.append(copy);
  if (!state.user) { const button = el('button', '', 'Log ind med Discord'); button.type = 'button'; button.onclick = loginWithDiscord; login.append(button); }
  if (state.user && FORM_ROLES[current].group === 'staff') { const discord = fields.querySelector('[name=discord]'); if (discord) discord.value = state.user.name; }
}
function render() {
  succeeded = false; busy = false; form.hidden = false;
  document.querySelector('.application-success')?.remove();
  const role = FORM_ROLES[current], data = draft(); if (!drafts.has(current)) drafts.set(current, data);
  tabs.forEach(tab => { const active = tab.dataset.group === role.group; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; });
  document.querySelector('#application-panel').setAttribute('aria-labelledby', `tab-${role.group}`);
  document.querySelector('#application-terms').replaceChildren(...(current === 'vagt' ? [terms()] : []));
  document.querySelector('#application-final-terms').replaceChildren(...(current === 'vagt' ? [terms(true)] : []));
  fields.replaceChildren(field({ id: 'minecraft', title: 'Minecraft brugernavn', type: 'text', placeholder: 'Dit navn i spillet' }, data.answers.minecraft));
  if (role.group === 'staff') {
    const label = el('label', 'field', 'Hvilken rolle søger du?'), select = document.createElement('select'); select.id = 'staff-role';
    for (const [key, config] of Object.entries(FORM_ROLES).filter(([, value]) => value.group === 'staff')) { const option = el('option', '', config.title); option.value = key; option.selected = key === current; select.append(option); }
    select.addEventListener('change', () => { remember(); location.hash = select.value; }); label.append(select); fields.append(label);
  }
  for (const question of role.questions) {
    fields.append(field(question, data.answers[question.id] || ''));
    if (question.id === 'age' && role.group === 'staff') { const label = field({ id: 'discord', title: 'Hvad er dit Discord-brugernavn?', type: 'text', placeholder: 'Bekræftes med Discord-login' }, getSession().user?.name || ''); label.querySelector('input').readOnly = true; label.querySelector('input').required = false; fields.append(label); }
  }
  feedback.textContent = new URLSearchParams(location.search).has('login') ? 'Discord-login blev ikke gennemført. Prøv igen via knappen ovenfor.' : '';
  syncAccess();
}
form.addEventListener('input', () => { const previous = draft(); drafts.set(current, { ...previous, answers: Object.fromEntries(new FormData(form)) }); });
form.addEventListener('submit', async event => {
  event.preventDefault(); if (busy || submit.disabled) return;
  remember(); const data = draft(), state = getSession();
  let payload;
  try { payload = { ...validateApplication({ role: current, ...data }), requestId: data.requestId }; } catch (error) { feedback.textContent = error.message; return; }
  busy = true; syncAccess(); feedback.textContent = 'Sender din ansøgning og opretter en privat ticket…';
  try {
    const response = await fetch(`${API_ORIGIN}/api/applications`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': state.csrf }, body: JSON.stringify(payload), signal: AbortSignal.timeout(35000) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Ansøgningen kunne ikke sendes. Prøv igen.');
    if (typeof result.ticketUrl !== 'string' || !/^https:\/\/discord\.com\/channels\/\d{16,22}\/\d{16,22}$/.test(result.ticketUrl)) throw new Error('Kunne ikke åbne din ticket. Kontakt os på Discord.');
    succeeded = true; drafts.delete(current); form.hidden = true;
    const success = el('div', 'application-success'); success.setAttribute('role', 'status'); success.append(el('h2', '', 'Din ansøgning er sendt.'), el('p', '', 'Vi har oprettet en privat ticket på Discord. Her kan du læse og svare, når teamet skriver.'));
    const link = el('a', '', 'Åbn din ticket på Discord ↗'); link.href = result.ticketUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; success.append(link); form.after(success);
  } catch (error) { feedback.textContent = error.name === 'TimeoutError' ? 'Discord svarer langsomt. Prøv at sende igen – vi bruger samme reference, så en oprettet ticket kan genbruges.' : error.message; }
  finally { busy = false; syncAccess(); }
});
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => { if (busy) return; remember(); const target = tab.dataset.group === 'staff' ? 'hjaelper' : tab.dataset.group; if (current !== target) location.hash = target; });
  tab.addEventListener('keydown', event => { const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1; if (next < 0 || busy) return; event.preventDefault(); tabs[next].click(); tabs[next].focus(); });
});
addEventListener('hashchange', () => { if (busy) { history.replaceState(null, '', `#${current}`); return; } remember(); current = formRole(location.hash); render(); });
addEventListener('aura:session', syncAccess);
render(); await sessionReady; syncAccess();
