# Forslag og AuraTop-data

Hjemmesiden kan fortsat ligge på GitHub Pages. Denne lille serverdel skal køre på en Node.js-host med permanent lager og HTTPS, eksempelvis en passende Node.js-server eller VPS hos jeres host. En Minecraft-server alene giver ikke nødvendigvis en Node.js-host.

## Det der er lavet

- Discord-login med `identify` (ingen adgang til mail, beskeder eller Discord-bot-token).
- Forslag gemmes i SQLite. De starter som `pending` og er kun synlige for forfatteren og moderatorer.
- Moderatorer kan sætte forslag til afstemning, godkende og afvise fra samme side.
- Én stemme pr. Discord-konto pr. forslag; stemmen kan ændres og fjernes. Der kan kun stemmes på åbne afstemninger.
- AuraTop-snapshots modtages med en separat hemmelig nøgle. Kun navn, UUID, kills og tidspunkt gemmes.
- Ansøgninger opretter private Discord-tickets med den eksisterende bot. Se [Discord-login og ticketopsætning](DISCORD-SETUP.md).
- Minecraft-kontolink og private DM'er er ikke en del af denne udgave.

## 1. Start API'et

Kræver Node.js 24 eller nyere og en persistent mappe til SQLite. Ingen npm-pakker er nødvendige.

1. Kopiér `community-api/*.mjs`, `hub-data.js`, `application-forms.js` og `package.json` til en privat mappe på hosten med samme mappestruktur. Upload ikke eksisterende database eller `.env` til GitHub.
2. Kopiér `.env.example` til `.env` på hosten. Udfyld `API_ORIGIN`, `SITE_ORIGIN` og `DB_PATH`. Opret databasmappen, og giv processen skriverettigheder til den. `SITE_ORIGIN` skal være den præcise adresse browseren bruger, normalt `https://auramc.dk`.
3. Generér en tilfældig nøgle med `openssl rand -hex 32`, og gem den som `LEADERBOARD_INGEST_TOKEN`. Den samme nøgle skal stå i bridge-pluginets private config. Send den ikke i chatten.
4. Start fra roden: `node --env-file=community-api/.env community-api/server.mjs`. Sæt `HOST=0.0.0.0` hvis jeres hostingpanel kræver det. På en VPS med lokal reverse proxy beholdes `127.0.0.1`.
5. Kobl `api.auramc.dk` på Node-hosten og få HTTPS til at virke. DNS skal pege på denne host, ikke GitHub Pages. `https://api.auramc.dk/health` skal returnere `{"ok":true}`.
6. Sæt `API_ORIGIN` i hjemmesidens **offentlige** `community-config.js` til `https://api.auramc.dk`, og publicér ændringen. Der skal aldrig stå en nøgle i den fil.

Toplister kan bruges uden at sætte Discord-login op. Lad Discord-felterne være tomme, indtil login skal aktiveres. Aktivér først forslags-login i praksis, når trin 2 er færdigt.

Der ligger også en Dockerfile med kun de nødvendige offentlige moduler og serverkoden. Gem `/data` på en permanent volume; SQLite-filen må ikke forsvinde ved genstart. Tag backup af databasen regelmæssigt. Testet med HTTP-integrationstest lokalt, ikke installeret hos Plexhost endnu.

## 2. Aktivér Discord-login

1. Brug jeres Discord-applikation i Developer Portal → OAuth2. Tilføj redirect-URL'en **præcist** `https://api.auramc.dk/auth/callback`.
2. Gem applikationens Client ID i `DISCORD_CLIENT_ID` og dens Client Secret i `DISCORD_CLIENT_SECRET` på Node-hosten. Det er **ikke bot-tokenet** fra GitHub Actions. Se [Discords OAuth2-dokumentation](https://docs.discord.com/developers/topics/oauth2).
3. Udfyld `DISCORD_ADMIN_IDS` med Discord-bruger-ID'er for dem, der må behandle forslag, adskilt med komma. Det er bruger-ID'er, ikke rolle-ID'er. Tom liste giver ingen moderatorer.
4. Genstart API'et. Log ind på hjemmesiden, og test et forslag. En moderator åbner **Alle**, vælger **Til afstemning**, og trykker **Gem status**.

Sessioner bruger HttpOnly-cookie, SameSite=Lax, Secure i produktion, CSRF-token og en uges udløb. Discord-adgangstokens bliver kun brugt til at hente profilen og gemmes ikke. OAuth-state er browserbundet, engangsbrug og udløber efter fem minutter. En browser uden login kan kun se offentlige forslag.

## 3. Tilslut AuraTop

Se `minecraft-bridge/README.md`. Bridge-pluginet sender et snapshot cirka hvert 30. sekund. En åben, synlig toplisteside henter cirka hvert minut; nye kills vises derfor normalt inden for cirka 90 sekunder. Skjulte faner poller ikke. Hvis forbindelsen afbrydes, bevares de sidst modtagne tal med deres faktiske tidspunkt.

Data kommer fra AuraTop 1.0.0's egne top 10-lister: fange, vagt, officer og inspektør. Bandelevel vises som **Kommer snart**. Dette er ikke en live forbindelse, før API-host og bridge er sat op.

## Endpoints

| Metode | Sti | Formål |
| --- | --- | --- |
| GET | `/health` | Driftsstatus |
| GET | `/api/leaderboards` | Seneste modtagne snapshot |
| POST | `/api/leaderboards/ingest` | Bridge-upload; `Authorization: Bearer <hemmelig nøgle>` |
| GET | `/auth/discord` | Start login |
| GET | `/auth/callback` | Discord-callback |
| GET | `/api/session` | Profil og CSRF for den aktuelle browser |
| POST | `/api/applications` | Indsend valideret ansøgning og opret/genbrug privat Discord-ticket |
| GET/POST | `/api/suggestions` | Læs/send forslag |
| POST | `/api/suggestions/:id/vote` | `{"direction":1}`, `-1` eller `0` |
| POST | `/api/suggestions/:id/status` | Moderatorens statusskift |
| POST | `/api/logout` | Afslut session |

Alle brugerændringer kræver den rigtige website-Origin, en gyldig sessionscookie og `X-CSRF-Token`. Der er grundlæggende begrænsning af kald og indsendelser. Sæt også hostens normale request-/trafikgrænser op ved offentlig drift.
