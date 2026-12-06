# AuraMC Staff Sync — opsætning af den nye Discord-bot

Hjemmesiden og synkroniseringskoden er klar. Selve Discord-applikationen skal oprettes af en person med adgang til AuraMCs Discord-server. Før opsætningen er færdig, viser staff.html ingen opdigtede medlemmer.

## 1. Opret den nye bot

1. Åbn https://discord.com/developers/applications og vælg New Application.
2. Kald den fx **AuraMC Staff Sync**.
3. Åbn fanen **Bot** og aktivér **Server Members Intent**. Det er nødvendigt for at hente medlemmer og deres roller. Presence Intent og Message Content Intent er ikke nødvendige.
4. Installér botten på AuraMCs Discord-server via **OAuth2 → URL Generator**, med scopet **bot**. Der kræves ikke Administrator, Manage Roles eller adgang til at læse beskeder. Botten skal kun læse medlemslisten via Discord API.
5. Opret/kopiér bot-tokenet under Bot. Indtast det direkte i GitHub som beskrevet nedenfor. Send det ikke i chat eller læg det i et kodecommit.

Botten kører som planlagte API-forespørgsler fra GitHub Actions. Den behøver ikke en ekstra hostingserver og behøver ikke stå online i Discord. Der er ingen slashkommandoer.

## 2. Kontrollér server og roller

AuraMCs server-ID **1567266540351524915** er allerede sat ind i `discord-sync/config.json`. Det er fundet via den oplyste Discord-invitation til **» AuraMC NETWORK «**. Hvis Discord-serveren skiftes, skal ID'et opdateres i denne fil.

Rollerne er allerede indsat i den ønskede rækkefølge:

- Staff: Ejer, H-Admin, Admin, Moderator, Hjælper, Bygger.
- Vagter: Direktør, Inspektør, Officer, C-Vagt.

Navnene matches uden hensyn til store/små bogstaver, men ellers præcist. Hvis en rolle har emoji, ekstra tekst eller et navn der findes flere gange, skal dens ID tilføjes. Eksempel:

```json
{ "name": "Ejer", "id": "ROLLE_ID_HER" }
```

Der må kun indsættes faktiske rolle-ID'er. Medlemmer med flere roller i samme gruppe vises én gang, under den første matchende rolle i konfigurationen. Et medlem, der både er staff og vagt, kan vises i begge grupper.

## 3. Gem tokenet sikkert på GitHub

Åbn https://github.com/Laugemaaa/AuraMC.dk/settings/secrets/actions

Opret en **Repository secret** med navnet **DISCORD_BOT_TOKEN**, og indsæt tokenet direkte i feltet. Tokenet bliver kun sendt til Discord fra synkroniseringstrinnet og bliver ikke en del af hjemmesidens filer.

## 4. Aktivér synkroniseringen

Åbn https://github.com/Laugemaaa/AuraMC.dk/settings/variables/actions

Opret en **Repository variable** med navnet **DISCORD_STAFF_SYNC_ENABLED** og værdien **true**.

Åbn derefter Actions → **Publish AuraMC and sync Discord staff** → **Run workflow**. Et succesfuldt run offentliggør den nye teamoversigt.

## Automatisk opdatering

- Når synkronisering er aktiveret, planlægger workflowet en kørsel hvert 15. minut.
- GitHub kan forsinke eller springe planlagte jobs over under høj belastning. Intervallet er derfor vejledende.
- Offentlige repositories kan få planlagte workflows deaktiveret efter 60 dage uden aktivitet. De kan aktiveres igen under Actions.
- Frontenden genhenter den offentliggjorte oversigt hvert femte minut, når siden er synlig.
- Hver normal ændring på main publicerer også hele hjemmesiden med samme workflow.
- Sæt variablen til false for at slå den automatiske tilkobling fra. Næste manuelle kørsel/push viser opsætningsstatus i stedet for medlemmer.

Der er ingen ændringer af Discord-roller, beskeder, bans eller andre moderatorhandlinger. Kun medlemmer med de udvalgte roller offentliggøres. De offentlige data indeholder navn, rolle, bruger-ID og avatar-URL; ingen e-mails, medlemsdatoer, beskeder eller tokens. Data genereres i en midlertidig Actions-build, så der kommer ikke et nyt kodecommit ved hver opdatering.

Ved ugyldige roller, netværksfejl eller manglende adgang stopper workflowet før publicering. Den tidligere hjemmeside bevares, og tidspunktet på staff-siden viser, hvornår data sidst blev hentet.

## Lokal kontrol

```sh
node --test discord-sync/sync.test.mjs
node discord-sync/sync.mjs
node discord-sync/package-site.mjs
python3 -m http.server 4173 --directory _site
```

Den lokale standardtilstand kontakter ikke Discord. Et live test-run kræver variablen DISCORD_STAFF_SYNC_ENABLED=true og bot-token i miljøet. Del ikke tokenet via kommandolinjeargumenter.

## Dokumentation

- Discord-medlemmer og nødvendigt intent: https://docs.discord.com/developers/resources/guild#list-guild-members
- Oprettelse af Discord-app: https://docs.discord.com/developers/quick-start/getting-started
- GitHub Secrets: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
- GitHub Pages-workflow: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- Planlagte jobs og begrænsninger: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule

## Nuværende rollekobling

Ejer og Admin er koblet via deres konkrete Discord-ID'er. De øvrige otte roller står som optional, fordi de endnu ikke findes på Discord-serveren. De tages automatisk med, når de oprettes med de konfigurerede navne (et indledende │ accepteres). Rolle-ID'er kan også indsættes manuelt. Generiske roller som Staff, Vagtledelse, Vagt og Admin Tilladelse giver ikke i sig selv en placering i oversigten.

Det manuelle workflow **Check Discord role names and IDs** kan bruges ved fejlfinding. Det viser kun rollenavne og rolle-ID'er, ingen tokens eller medlemsdata.

## Rollefarver

Synkroniseringen medtager Discord-rollens primære farve og eventuelle sekundære/tertiære farver. De bruges på rollemærker, profilkort og avatarernes kanter. Teksten lysnes for at være læselig på den mørke baggrund; farveaccenterne beholder Discord-farverne. Roller uden tildelt farve eller roller, der endnu ikke findes, vises neutralt.
