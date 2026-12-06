const teamStatus = document.querySelector('#team-status');
let lastRoster;
let loadingRoster = false;

function safeAvatar(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'cdn.discordapp.com' ? url.href : null;
  } catch { return null; }
}
function validRoster(data) {
  return data?.version === 1 && typeof data.configured === 'boolean' && Array.isArray(data.groups)
    && ['staff', 'vagter'].every(id => data.groups.filter(group => group.id === id).length === 1)
    && data.groups.every(group => ['staff', 'vagter'].includes(group.id) && Array.isArray(group.roles) && Array.isArray(group.members)
      && group.roles.every(role => typeof role.name === 'string')
      && group.members.every(member => typeof member.name === 'string' && typeof member.role === 'string'));
}
function applyRoleColors(element, role) {
  const valid = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const primary = valid(role.color) ? role.color : '#969aa7';
  const secondary = valid(role.secondaryColor) ? role.secondaryColor : primary;
  const tertiary = valid(role.tertiaryColor) ? role.tertiaryColor : secondary;
  element.style.setProperty('--role-color', primary);
  element.style.setProperty('--role-end', secondary);
  element.style.setProperty('--role-third', tertiary);
  element.classList.toggle('discord-colored', valid(role.color));
}

function renderTeam(data) {
  for (const group of data.groups) {
    const section = document.querySelector(`#${group.id}`);
    section.querySelector('.role-chips').replaceChildren();
    for (const role of group.roles) {
      const chip = document.createElement('span');
      chip.textContent = role.name;
      applyRoleColors(chip, role);
      section.querySelector('.role-chips').append(chip);
    }
    section.querySelectorAll('.role-group, .team-empty').forEach(element => element.remove());
    if (!data.configured || !group.members.length) {
      const empty = document.createElement('p');
      empty.className = 'team-empty';
      empty.textContent = !data.configured ? 'Holdoversigten bliver snart offentliggjort.' : 'Der er endnu ingen medlemmer at vise i denne gruppe.';
      section.append(empty);
      continue;
    }
    for (const role of group.roles) {
      const members = group.members.filter(member => member.role === role.name);
      if (!members.length) continue;
      const roleSection = document.createElement('section');
      roleSection.className = 'role-group';
      applyRoleColors(roleSection, role);
      const title = document.createElement('h3');
      title.textContent = role.name;
      const grid = document.createElement('div');
      grid.className = 'team-grid';
      for (const member of members) {
        const card = document.createElement('article');
        card.className = 'team-member';
        const avatarBox = document.createElement('div');
        avatarBox.className = 'member-avatar';
        avatarBox.textContent = member.name.slice(0, 1).toLocaleUpperCase('da-DK');
        const avatar = safeAvatar(member.avatar);
        if (avatar) {
          const image = document.createElement('img');
          image.src = avatar;
          image.alt = '';
          image.width = 64;
          image.height = 64;
          image.loading = 'lazy';
          image.addEventListener('error', () => image.remove(), { once: true });
          avatarBox.append(image);
        }
        const name = document.createElement('h4');
        name.textContent = member.name;
        const badge = document.createElement('span');
        badge.className = 'member-role';
        badge.textContent = member.role;
        card.append(avatarBox, name, badge);
        grid.append(card);
      }
      roleSection.append(title, grid);
      section.append(roleSection);
    }
  }
  if (!data.configured) teamStatus.textContent = 'Teamoversigten er snart klar.';
  else {
    const date = new Date(data.updatedAt);
    teamStatus.textContent = Number.isFinite(date.getTime())
      ? `Senest opdateret ${new Intl.DateTimeFormat('da-DK', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Copenhagen' }).format(date)}`
      : 'Teamoversigt fra vores Discord.';
  }
}
async function loadTeam() {
  if (loadingRoster) return;
  loadingRoster = true;
  try {
    const response = await fetch(`data/staff.json?v=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('staff fetch failed');
    const data = await response.json();
    if (!validRoster(data)) throw new Error('invalid staff data');
    lastRoster = data;
    renderTeam(data);
  } catch {
    teamStatus.textContent = lastRoster?.configured ? 'Oversigten kunne ikke opdateres. Den senest hentede oversigt vises.' : 'Teamoversigten kan ikke hentes lige nu. Prøv igen senere.';
  } finally { loadingRoster = false; }
}
loadTeam();
setInterval(() => { if (!document.hidden) loadTeam(); }, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadTeam(); });
