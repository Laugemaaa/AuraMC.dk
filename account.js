import { API_ORIGIN } from './community-config.js';
const API = API_ORIGIN.replace(/\/$/, '');
let state = { user: null, csrf: null, loginEnabled: false, applicationsEnabled: false, ready: false };
const box = document.querySelector('#header-account');
function render() {
  box.replaceChildren();
  if (state.user) {
    const menu = document.createElement('details'); menu.className = 'account-menu';
    const summary = document.createElement('summary'); summary.className = 'account-profile';
    const name = document.createElement('strong'); name.textContent = state.user.name;
    const role = document.createElement('span'); role.textContent = 'Spiller'; summary.append(name, role);
    const logout = document.createElement('button'); logout.type = 'button'; logout.textContent = 'Log ud';
    logout.onclick = async () => { logout.disabled = true; try { const response = await fetch(`${API}/api/logout`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': state.csrf }, signal: AbortSignal.timeout(12000) }); if (!response.ok) throw Error(); location.reload(); } catch { logout.disabled = false; logout.textContent = 'Prøv at logge ud igen'; } };
    menu.append(summary, logout); box.append(menu);
  }
  const login = document.createElement(state.user ? 'a' : 'button'); login.className = 'discord-account';
  login.innerHTML = `${window.auraDiscordIcon}<span>${state.user ? 'Discord' : 'Log ind'}</span>`;
  if (state.user) { login.href = 'https://discord.gg/AR5wY88bUj'; login.target = '_blank'; login.rel = 'noopener noreferrer'; login.setAttribute('aria-label', 'Åbn AuraMCs Discord'); }
  else { login.type = 'button'; login.addEventListener('click', loginWithDiscord); login.title = state.loginEnabled ? 'Log ind med din Discord-konto' : 'Discord-login tilkobles inden åbning'; }
  box.append(login);
}
export function loginWithDiscord() {
  if (API && state.loginEnabled) { const login = new URL(`${API}/auth/discord`); login.searchParams.set('return', location.pathname + location.hash); location.assign(login.href); }
  else window.auraToast?.('Discord-login er ikke åbnet endnu. Vi gør forbindelsen klar.');
}
export function getSession() { return state; }
export async function refreshSession() {
  try { if (API) { const response = await fetch(`${API}/api/session`, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(10000) }); if (!response.ok) throw Error(); state = { ...await response.json(), ready: true }; } else state.ready = true; }
  catch { state = { user: null, csrf: null, loginEnabled: false, applicationsEnabled: false, ready: true }; }
  render(); window.dispatchEvent(new CustomEvent('aura:session', { detail: state })); return state;
}
render();
export const sessionReady = refreshSession();
