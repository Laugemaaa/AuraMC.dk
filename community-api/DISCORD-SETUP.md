# Discord-login og ansøgningstickets

Hjemmesiden kan stadig ligge på GitHub Pages. Login og oprettelse af tickets kører på den private Node.js-backend i `community-api`. Der skal ikke gemmes tokens eller Client Secret i hjemmesidefilerne.

Den eksisterende Discord-bot kan bruges. Det er ikke nødvendigt at ændre dens kode for at oprette disse tickets: backend bruger Discords REST API med bot-tokenet. Ticketen er en privat tekstkanal, hvor ansøgeren og de valgte staffroller kan skrive. Den integrerer ikke automatisk med en anden bots luk-knapper eller ticketsystem.

## 1. Sæt backend op

Brug Node.js 24+ på en privat host med HTTPS og vedvarende lager. GitHub Pages kan ikke køre denne del. Se [serveropsætningen](README.md) eller brug den medfølgende Dockerfile med en permanent `/data`-volume. Kør én backendproces med adgang til SQLite-filen.

Backend skal også have rodmodulerne `hub-data.js` og `application-forms.js` samt `package.json`. De indeholder kun offentlige definitioner.

## 2. Brug din eksisterende Discord-app

Åbn [Discord Developer Portal](https://discord.com/developers/applications), og vælg appen, som botten tilhører.

1. Under **OAuth2** tilføjes redirect-adressen præcist: `https://api.auramc.dk/auth/callback`. Er backend hostet på et andet domæne, bruges dét domæne i stedet.
2. Sæt appens **Client ID** og **Client Secret** i backendens private miljøvariabler `DISCORD_CLIENT_ID` og `DISCORD_CLIENT_SECRET`.
3. Sæt bot-tokenet i `DISCORD_BOT_TOKEN` på samme private host. Det er en anden værdi end Client Secret.

Del ikke Client Secret eller bot-token i chatten, i screenshots, i frontendkoden eller i et GitHub-commit. Koden læser dem fra hostens miljøvariabler. Der bruges kun OAuth-scope `identify`; der efterspørges ikke adgang til mails eller private beskeder.

## 3. Vælg ticketkategori og ansvarlige roller

Opret en Discord-kategori til ansøgninger. Slå udviklertilstand til i Discord, og brug **Kopiér ID** på serveren, kategorien og staffrollerne.

Udfyld disse felter i den private `.env` på hosten:

```dotenv
SITE_ORIGIN=https://auramc.dk
API_ORIGIN=https://api.auramc.dk
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_BOT_TOKEN=
DISCORD_GUILD_ID=1567266540351524915
DISCORD_TICKET_CATEGORY_ID=
DISCORD_TICKET_STAFF_ROLE_IDS=
```

`DISCORD_TICKET_STAFF_ROLE_IDS` er en kommasepareret liste af roller, som må se **alle** ansøgninger og svare. Brug konkrete, ansvarlige roller – ikke `@everyone`. Discord-serverens ejere og administratorer har fortsat deres normale administratoradgang.

Botten skal være på serveren og have **Manage Channels**, **View Channels**, **Send Messages**, **Read Message History**, **Attach Files** og **Embed Links**. Den skal kunne læse ticketkategorien og sætte kanalens tilladelser. Ansøgeren skal også allerede være medlem af serveren.

Kanalen oprettes med udtrykkelige tilladelser: `@everyone` nægtes adgang; ansøgeren, botten og de konfigurerede staffroller får læse- og skriveadgang. Kategoriens øvrige roller arver ikke adgang til ansøgningen. Den fulde ansøgning vedhæftes som en UTF-8-tekstfil. Staff svarer direkte i kanalen. Lukning og sletning af tickets håndteres i Discord.

## 4. Aktivér forbindelsen

1. Genstart backend. `https://api.auramc.dk/health` skal svare `{"ok":true}`.
2. Sæt den offentlige `API_ORIGIN` i `community-config.js` til backendens HTTPS-adresse. Frontend og API bør være under samme domæne, f.eks. `auramc.dk` og `api.auramc.dk`, så login-cookien fungerer som tiltænkt.
3. Test login i headeren. Du skal vende tilbage til den samme side og ansøgningsfane.
4. Send en testansøgning med en Discord-konto, der er medlem af serveren. Kontrollér både ansøgerens adgang og staffrollernes adgang. Kontrollér med en almindelig konto, at andre ikke kan se kanalen.
5. Test svar begge veje i ticketen, og slet derefter testticketen i Discord.

Forhåndsvisningen har en tom `API_ORIGIN`. Derfor er login og afsendelse tydeligt lukket indtil opsætningen er klar. Ingen rigtige Discord-beskeder er sendt som del af de lokale tests.

## Kontrol og drift

Vagtbetingelserne kræver accept to steder. Serveren kontrollerer også ordgrænserne på 45 og 25 ord, gyldige formularfelter, login, medlemskab, CSRF og website-Origin. Gentagelse med samme indsendelsesreference genbruger den eksisterende ticket og kontrollerer, om ansøgningen allerede er afleveret. Der er højst fem nye ansøgninger pr. bruger pr. døgn og mindst fem minutter mellem dem.

Discord-login bekræfter Discord-identiteten. Minecraft-brugernavnet er oplyst af ansøgeren og **ikke** verificeret gennem Minecraft. En egentlig kontokobling kræver et separat forløb i spillet.

De automatiske tests bruger simulerede Discord-svar. Den rigtige OAuth-app, DNS, botrettigheder og levering skal testes efter konfigurationen på hosten.

Teknisk reference: [Discord OAuth2](https://docs.discord.com/developers/topics/oauth2) og [oprettelse af kanaler](https://docs.discord.com/developers/resources/guild#create-guild-channel).
