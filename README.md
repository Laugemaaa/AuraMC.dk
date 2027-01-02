# AuraMC.dk

Dansk Minecraft jumper prison-hjemmeside i HTML, CSS og JavaScript uden byggetrin. Forsiden bruger AuraMCs eksisterende logo, en mørk lilla farvepalet og et sponsoreret Plexhost-afsnit direkte under velkomsten.

## Forhåndsvisning og publicering

Kør `python -m http.server 4173 --bind 127.0.0.1` fra projektmappen, og åbn `http://127.0.0.1:4173`. Den lokale udviklingsserver må kun bruges til forhåndsvisning.

`main` publiceres til https://auramc.dk via `.github/workflows/pages.yml`. Ændringer på en separat arbejdsgren ændrer ikke den live hjemmeside. Workflowet pakker kun offentlige hjemmesidefiler og udelader backend, botkonfiguration, tests og hemmeligheder.

## Design og menu

- `index.html`: velkomst, to Java-forbindelsesmuligheder, Plexhost, serverbeskrivelse og tilslutningsguide. Bedrock eller onlinetal vises ikke, da de ikke er bekræftet.
- `site-shell.js`: fælles header med Forside, lukket Butik, Bans, Support Tickets, Regler, Forslag, Ansøgninger, Staff/Vagter samt Wheel of Names og Anmeldelser under Mere. Mobilmenuen indeholder de samme kategorier.
- `redesign.css`: fælles design, navigation og mobiltilpasning. Eksisterende informationssider beholder deres indhold.
- `assets/fonts/`: den lokalt hostede Nunito-font og dens SIL Open Font License. Fonten bruges på alle sider, formularer og navnehjulet.
- `account.js`: Discord-login og kontovisning i headeren.
- `effects.css` og `effects.js`: lys og stjerner i baggrunden, svævende logo med lysringe, farvespil i overskriften, scroll-entréer, lys på kort, knaprespons, læseindikator og glidende sideovergange. Effekterne tilpasses berøringsskærme og systemets indstilling for reduceret bevægelse. Knappen nederst til højre kan sætte effekterne på pause og husker valget lokalt. JavaScript reagerer på brugerinput og synlighed; der kører ingen kontinuerlig canvas-animation.

Butik-knappen er deaktiveret. `shop.html` viser kun **under opbygning**, også når adressen åbnes direkte. Produktfilerne er bevaret til en senere åbning.

## Ansøgninger og Discord

`applications.html` har Staff, Vagt og Unban. Under Staff vælges Hjælper, Content creator eller Bygger. Formularerne er indbygget på hjemmesiden og bruger ikke Google Forms.

`application-forms.js` deler formulardefinitioner og validering mellem browser og backend. Vagtformularen kræver godkendelse af de ejerbekræftede betalingsbetingelser to gange og mindst 45/25 ord i de angivne felter. Staffformularen viser Discord-navnet fra den autentificerede session. Minecraft-navnet er selvoplyst; der påstås ingen verificeret Minecraft-kobling.

`community-api/tickets.mjs` opretter en privat tekstkanal på Discord, hvor ansøgeren og de valgte staffroller kan skrive. Den fulde ansøgning vedhæftes som en tekstfil. Login, CSRF, medlemskab, feltvalidering og indsendelsesgrænser kontrolleres på serveren. Ved genforsøg kan eksisterende kanal og besked genbruges.

**Opsætning:** [Discord-login og ticketopsætning](community-api/DISCORD-SETUP.md). Hjemmesiden kan fortsat hostes på GitHub Pages; Node.js-backenden skal køre på en privat host med HTTPS og vedvarende SQLite-lager. Den eksisterende Discord-bot kan bruges uden ændringer i botkoden. Hemmeligheder sættes udelukkende på backend-hosten.

`community-config.js` har bevidst en tom `API_ORIGIN`, indtil backend er konfigureret. Login og afsendelse er derfor tydeligt lukket i forhåndsvisningen. Den gamle Google Forms-generator ligger kun som historisk værktøj og bruges ikke af ansøgningssiden.

## Øvrige sider

Support og anmeldelser henviser til Discord: https://discord.gg/AR5wY88bUj. Regelsiden beholder det eksisterende regelsæt og nummereringen. Bans viser en informationsdialog med adgang til Unban.

`staff.html` viser udvalgte Discord-roller via den eksisterende synkronisering i `discord-sync`. Se [synkroniseringsguiden](discord-sync/README.md).

`suggestions.html` bruger den samme Node.js/SQLite-backend til login, forslag, moderation og stemmer. Se [API-opsætningen](community-api/README.md). AuraTop-toplister findes via forsiden og Mere → Toplister.

Wheel of Names fungerer lokalt i browseren og bruger Nunito i tegningen af navne.

## Test

Kræver Node.js 24+: `npm test`.

Tests dækker eksisterende staffsynkronisering, forslag, OAuth-sessioner og navnehjul samt nye ansøgninger, vagtbetingelser, ticketrettigheder og genforsøg. Discord-kald simuleres i testen; ingen rigtige tickets eller beskeder sendes. Live OAuth, botrettigheder og svar i Discord skal verificeres efter privat konfiguration.

## AuraTop-toplister

leaderboards.html viser AuraTop 1.0.1s seks top 10-lister med et top 3-podium: spilletid, mined blocks, fangekills, vagtkills, officerkills og inspektørkills. Adgang via forsiden og Mere → Toplister. Skinbilleder hentes fra mc-heads.net, når der er rigtige spillerdata; ved fejl vises initialer. Der vises ikke ubekræftet online-status eller senest set.

Uden API hentes et offentligt snapshot fra data/leaderboards.json. Filen starter tom, så der ikke vises fiktive spillere. Med API_ORIGIN bruges /api/leaderboards og genindlæsning cirka hvert minut. Sidste modtagne data og tidspunkt bevares ved forbindelsesfejl.

Se minecraft-bridge/README.md for installation af AuraWebBridge 1.1.0 og eksport fra AuraTop. De to nye kategorier er valgfrie for ældre fire-kategori-snapshots.
