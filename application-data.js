// AuraMC wording based on the builder and creator examples supplied by the owner.
// Helper and guard questions are written specifically for AuraMC.
export const APPLICATION_ROLES = {
  vagt: { title: 'Vagt', label: 'Vagtansøgning', color: '#e1b46c', icon: 'shield', short: 'Hold styr på prison.', description: 'Som vagt står du midt i prison. Fortæl os, hvordan du spiller, og hvordan du vil håndtere rollen.', focus: ['Dit kendskab til prison og reglerne', 'Hvordan du reagerer under pres', 'Hvornår du har tid til at spille'], requirements: ['Du skal kende serverens regler.', 'Du skal kunne holde en ordentlig tone, også når andre bliver sure.', 'Du skal kunne kontaktes på Discord.'], questions: [
    {id:'experience',title:'Har du været vagt før?',type:'paragraph',help:'Fortæl hvor, hvor længe og hvad du lavede.'},
    {id:'motivation',title:'Hvorfor vil du være vagt på AuraMC?',type:'paragraph'},
    {id:'rules',title:'Hvordan vil du sikre, at du følger vagtreglerne?',type:'paragraph'},
    {id:'friend',title:'En ven bryder reglerne, mens du er på vagt. Hvad gør du?',type:'paragraph'},
    {id:'pressure',title:'En spiller bliver sur på dig i chatten. Hvordan håndterer du det?',type:'paragraph'},
    {id:'mistake',title:'Hvad gør du, hvis du opdager, at du selv har lavet en fejl som vagt?',type:'paragraph'},
  ]},
  hjaelper: { title: 'Hjælper', label: 'Hjælperansøgning', color: '#87b9f1', icon:'help', short:'Hjælp spillerne videre.', description:'Du skal kunne svare på spørgsmål og bevare roen, når snakken går højt. Vi vil gerne høre, hvordan du griber det an.', focus:['Hvordan du hjælper nye spillere', 'Din erfaring med moderation', 'Hvordan du håndterer konflikter'], requirements:['Du skal have lyst til at hjælpe både nye og erfarne spillere.', 'Du skal kende AuraMCs regler og kunne forklare dem.', 'Du skal kunne kontaktes på Discord.'], questions:[
    {id:'minecraft-experience',title:'Hvor længe har du spillet Minecraft og prison?',type:'paragraph'},
    {id:'experience',title:'Har du været staff på andre Minecraft-servere?',type:'paragraph',help:'Skriv servernes navne, din rolle, hvor længe du var der, og hvad du lavede. Skriv også gerne, hvorfor du stoppede. Har du ikke været staff før, siger du bare det.'},
    {id:'current-staff',title:'Er du staff på en anden server lige nu?',type:'paragraph',help:'Skriv hvilken server og hvilken rolle du har. Skriv nej, hvis du ikke er.'},
    {id:'motivation',title:'Hvorfor vil du være hjælper på AuraMC?',type:'paragraph'},
    {id:'new-player',title:'En ny spiller forstår ikke, hvordan prison fungerer. Hvordan hjælper du?',type:'paragraph'},
    {id:'conflict',title:'To spillere skændes i chatten. Hvad gør du?',type:'paragraph'},
    {id:'cheating',title:'Du mistænker en spiller for at snyde. Hvad gør du, før du reagerer?',type:'paragraph'},
    {id:'team',title:'Hvad gør du, hvis du er uenig med en anden fra staff?',type:'paragraph'},
  ]},
  creator: { title:'Content creator', label:'Content creator-ansøgning', color:'#cc9bf4', icon:'video', short:'Vis AuraMC på din kanal.', description:'Laver du videoer, streams eller korte klip? Send dine kanaler og et par eksempler, så vi kan se, hvad du laver.', focus:['Links til dine kanaler', 'Eksempler på dit indhold', 'Hvad du vil lave på AuraMC'], requirements:['Dine kanaler skal være dine egne.', 'Du skal kunne vise noget indhold, du selv har lavet.', 'Skriv dine faktiske seer- og visningstal.'], questions:[
    {id:'platform',title:'Hvor laver du indhold?',type:'choice',choices:['YouTube','Twitch','TikTok','Flere platforme','Andet']},
    {id:'channels',title:'Links til dine kanaler',type:'paragraph',help:'Brug offentlige links, så vi kan se dit indhold.'},
    {id:'audience',title:'Hvor mange følgere og typiske visninger eller seere har du?',type:'paragraph',help:'Skriv gerne tallene for hver platform.'},
    {id:'examples',title:'Link til 2–3 videoer, streams eller klip, du selv har lavet',type:'paragraph'},
    {id:'ideas',title:'Hvorfor søger du content creator på AuraMC, og hvad vil du bruge rollen til?',type:'paragraph'},
    {id:'auramc-content',title:'Har du allerede lavet indhold fra AuraMC?',type:'paragraph',help:'Send gerne links. Hvis du ikke er begyndt endnu, så fortæl hvad du har planlagt.'},
    {id:'recent-ban',title:'Har du været banned inden for de sidste tre måneder?',type:'paragraph',help:'Fortæl kort hvad der skete, hvis svaret er ja.'},
    {id:'schedule',title:'Hvor ofte laver du normalt indhold?',type:'text'},
  ]},
  bygger: { title:'Bygger', label:'Byggeransøgning', color:'#8acbab', icon:'tools', short:'Vær med til at bygge serveren.', description:'Vis os noget, du har bygget. Fortæl hvad du selv har stået for, og hvilke typer builds du helst arbejder med.', focus:['Billeder eller links til dine builds', 'Hvad du selv har bygget', 'Dine byggestile og værktøjer'], requirements:['Du skal være fyldt 13 år.', 'Du skal kunne bruge WorldEdit uden at lave skade på andres arbejde.', 'Du skal have Discord og en mikrofon, der virker.', 'De builds, du viser os, skal være dine egne. Fortæl tydeligt, hvis andre har hjulpet.', 'Som bygger på AuraMC skal du kunne prioritere vores byggerhold.'], questions:[
    {id:'experience',title:'Har du været bygger på AuraMC eller andre Minecraft-servere?',type:'paragraph',help:'Skriv hvor, hvornår og hvilke opgaver du stod for.'},
    {id:'portfolio',title:'Links til billeder eller videoer af dine builds',type:'paragraph',help:'Vis dine builds med standard-texturepack og uden shaders. Brug f.eks. et offentligt Imgur-link. Skriv hvad du selv har lavet, og om du har fået hjælp.'},
    {id:'styles',title:'Hvilke byggestile og typer builds arbejder du helst med?',type:'paragraph'},
    {id:'tools',title:'Hvilke byggeværktøjer kan du bruge?',type:'paragraph',help:'F.eks. WorldEdit, VoxelSniper eller andre værktøjer.'},
    {id:'collaboration',title:'Hvordan arbejder du i et byggerhold, og hvordan har du det med at bygge alene?',type:'paragraph'},
    {id:'past-applications',title:'Har du søgt som bygger på AuraMC før?',type:'paragraph',help:'Hvis ja, cirka hvor mange gange og hvornår var det sidst?'},
    {id:'other-teams',title:'Er du med i et byggerhold på andre servere?',type:'paragraph',help:'Fortæl hvor, og om du kan prioritere AuraMC, hvis du bliver valgt.'},
    {id:'portfolio-ownership',title:'Om de builds du sender',type:'checkbox',choices:['Jeg har selv bygget det, jeg viser. Hvis andre har hjulpet, har jeg skrevet det tydeligt.']},
    {id:'motivation',title:'Hvorfor vil du bygge på AuraMC?',type:'paragraph'},
  ]},
};
export const COMMON_QUESTIONS = [
  {id:'firstname',title:'Dit fornavn',type:'text',help:'Kun dit fornavn — vi skal ikke bruge dit fulde navn.'},
  {id:'age',title:'Din alder',type:'age'},
  {id:'minecraft',title:'Dit Minecraft-navn',type:'minecraft',help:'Skriv navnet på den konto, du spiller mest på.'},
  {id:'other-accounts',title:'Har du andre Minecraft-konti, som du bruger?',type:'paragraph',help:'Skriv kontonavnene. Hvis du kun bruger én konto, så skriv nej.'},
  {id:'discord',title:'Dit Discord-brugernavn',type:'text',help:'Dit brugernavn, så vi kan kontakte dig.'},
  {id:'main-server',title:'Hvor på AuraMC spiller du mest?',type:'text'},
  {id:'playtime',title:'Hvor længe har du spillet på AuraMC?',type:'text'},
  {id:'availability',title:'Hvornår og hvor meget har du normalt tid til at spille?',type:'paragraph'},
];
export const FINAL_QUESTIONS = [
  {id:'extra',title:'Er der andet, vi skal vide?',type:'paragraph',required:false},
  {id:'confirmation',title:'Inden du sender',type:'checkbox',choices:['Jeg har læst AuraMCs regler, og svarene er mine egne.','Jeg er indforstået med, at min ansøgning bliver sendt til help.graze@gmail.com, så AuraMC kan behandle den og kontakte mig.'],help:'Del ikke adgangskoder, din adresse eller andre private oplysninger.'},
];
export function roleFromHash(hash){const key=hash.replace(/^#/,'');return Object.hasOwn(APPLICATION_ROLES,key)?key:'vagt';}
export function publicFormUrl(value){
  if(!value)return null;
  try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='docs.google.com'||u.username||u.password||!/^\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/.test(u.pathname))return null;u.search='';u.hash='';return u.href;}catch{return null;}
}
