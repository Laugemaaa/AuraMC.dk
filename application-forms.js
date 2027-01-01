// Shared by the browser and the private API. No credentials or responses belong here.
export const GUARD_TERMS = [
  'Bliver min ansøgning godkendt, skal jeg bagefter selv betale det, Vagt-ranket koster, via /buy i spillet. Godkendelsen giver mig ikke ranket gratis.',
  'Der gives ingen refund på Vagt-ranket. Det gælder også, hvis jeg bliver fyret eller selv stopper som vagt.',
  'AuraMC har lov til at fyre mig som vagt, hvis jeg ikke overholder reglerne, eller hvis der er andre grunde til det.',
];
const age = { id: 'age', title: 'Hvor gammel er du?', type: 'number', min: 1, max: 100, placeholder: 'F.eks. 14 år' };
export const FORM_ROLES = {
  hjaelper: { title: 'Hjælper', group: 'staff', questions: [age, { id: 'experience', title: 'Har du tidligere erfaring som staff eller på Minecraft-servere?' }, { id: 'motivation', title: 'Hvorfor skal vi vælge netop dig til AuraMC?' }, { id: 'extra', title: 'Andet vi skal vide?', required: false }] },
  creator: { title: 'Content creator', group: 'staff', questions: [age, { id: 'channels', title: 'Links til dine kanaler', placeholder: 'YouTube, Twitch, TikTok eller andre platforme' }, { id: 'experience', title: 'Har du tidligere erfaring som staff eller på Minecraft-servere?' }, { id: 'motivation', title: 'Hvorfor skal vi vælge netop dig til AuraMC?' }, { id: 'extra', title: 'Andet vi skal vide?', required: false }] },
  bygger: { title: 'Bygger', group: 'staff', questions: [age, { id: 'portfolio', title: 'Links til billeder eller videoer af dine builds' }, { id: 'experience', title: 'Har du tidligere erfaring som staff eller på Minecraft-servere?' }, { id: 'motivation', title: 'Hvorfor skal vi vælge netop dig til AuraMC?' }, { id: 'extra', title: 'Andet vi skal vide?', required: false }] },
  vagt: { title: 'Vagt', group: 'vagt', questions: [{ ...age, title: 'Alder' }, { id: 'servers', title: 'Har du været vagt på andre servere? Hvis ja, hvilke? (mindst 45 ord)', minWords: 45, placeholder: 'Fortæl hvilke servere, hvor længe og hvad du lavede. Har du ikke været vagt før, så fortæl om det i stedet.' }, { id: 'experience', title: 'Har du erfaring som vagt?' }, { id: 'motivation', title: 'Hvorfor skal vi vælge dig frem for andre? (mindst 25 ord)', minWords: 25 }, { id: 'extra', title: 'Andet vi bør vide?', placeholder: 'Skriv Nej, hvis der ikke er andet' }] },
  unban: { title: 'Unban', group: 'unban', questions: [{ id: 'reason', title: 'Hvorfor blev du banned?' }, { id: 'when', title: 'Hvornår blev du banned?', type: 'text' }, { id: 'motivation', title: 'Hvorfor mener du, at dit ban skal fjernes?' }, { id: 'extra', title: 'Andet vi skal vide?', required: false }] },
};
export const wordCount = value => String(value).trim().split(/\s+/u).filter(Boolean).length;
export function formRole(hash) { const key = hash.replace(/^#/, ''); return Object.hasOwn(FORM_ROLES, key) ? key : 'hjaelper'; }
export function validateApplication(raw) {
  if (!raw || !Object.hasOwn(FORM_ROLES, raw.role)) throw new Error('Vælg en gyldig ansøgning.');
  const role = FORM_ROLES[raw.role], answers = raw.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new Error('Udfyld ansøgningen.');
  const clean = {};
  if (typeof answers.minecraft !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(answers.minecraft.trim())) throw new Error('Skriv et gyldigt Minecraft Java-brugernavn på 3–16 tegn.');
  clean.minecraft = answers.minecraft.trim();
  for (const q of role.questions) {
    const value = answers[q.id];
    if (q.type === 'number') { const n = Number(value); if (!['string', 'number'].includes(typeof value) || String(value ?? '').trim() === '' || !Number.isInteger(n) || n < q.min || n > q.max) throw new Error('Skriv en gyldig alder.'); clean[q.id] = String(n); continue; }
    if (value !== undefined && typeof value !== 'string') throw new Error('Svarene skal være tekst.');
    const text = (value || '').trim();
    if (text.length > 3000 || (q.required !== false && !text)) throw new Error(`Udfyld feltet: ${q.title} (højst 3000 tegn).`);
    if (q.minWords && wordCount(text) < q.minWords) throw new Error(`Skriv mindst ${q.minWords} ord i feltet: ${q.title}`);
    clean[q.id] = text;
  }
  if (raw.role === 'vagt' && (raw.termsAccepted !== true || raw.termsConfirmed !== true)) throw new Error('Godkend vagtbetingelserne begge steder, før du sender.');
  return { role: raw.role, answers: clean, termsAccepted: raw.role === 'vagt', termsConfirmed: raw.role === 'vagt' };
}
