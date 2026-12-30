# AuraMC.dk

Statisk Minecraft-serverhjemmeside med lilla tema. HTML, CSS og JavaScript uden byggetrin.

## Lokal visning

Kør `python3 -m http.server 4173` i denne mappe og åbn http://localhost:4173.

## GitHub Pages

Publiceres fra `main` via `.github/workflows/pages.yml` til https://auramc.dk. Vælg **GitHub Actions** som kilde i Settings → Pages. Domæne og HTTPS administreres i GitHub Pages og DNS hos domæneudbyderen.

## Indhold

- index.html: sidens indhold.
- style.css: tema og responsive layouts.
- app.js: kopiknap, dialoger og mobilmenu.
- assets/aura-world.png: original AI-genereret illustration.

Nyheder og butiksprodukter er foreløbige. Priser, betalingslinks, serverversion og eventuel Bedrock-understøttelse mangler før endelig lancering.

## Sidemenu og effekter

Fast venstremenu med egen scrolling og sammenfoldning på computer. På mobil åbnes menuen fra knappen øverst til venstre. Layoutet bruger mørkegrå flader og lilla accenter uden baggrundsbilleder.

Hoverglød, klikbølger, fold-ud-menuer, dialoger og svævende CSS-elementer respekterer systemets indstilling for reduceret bevægelse.

Wheel of Names fungerer lokalt i browseren. Bans og ansøgninger har foreløbige informationsdialoger. Support og anmeldelser henviser til Discord. Online tid, itempriser og straf appeals er fjernet.

## Butik

`shop.html` åbner butikken. Produktdata og kategorier findes i `shop.js`; udseendet i `shop.css`. Butikken indeholder tre foreløbige ranks, to kits, syv pets og key-pakker på 1, 3 og 5.

Butikken har direkte KØB NU-knapper uden navnefelt eller kurv. Produkternes checkoutUrl kan udfyldes med et betalingslink. Uden betalingslink viser knappen, at salget ikke er åbnet. Der gennemføres endnu ingen betaling eller levering.

## Support og regler

`support.html` henviser til AuraMCs Discord via https://discord.gg/AR5wY88bUj.

`rules.html` indeholder brugerens Discord- og Minecraft-regler, dateret 22.01.2022 kl. 14.12. Den oprindelige nummerering er bevaret, inklusive det manglende punkt 11 for Discord.

## Staff / Vagter og Discord-synkronisering

`staff.html` viser de udvalgte staff- og vagtroller. Synkronisering foregår via en separat Discord-bot og GitHub Actions, når den er tilkoblet. Roller og server-ID konfigureres i `discord-sync/config.json`. Se [opsætningsguiden](discord-sync/README.md).

GitHub Pages bruger nu `.github/workflows/pages.yml` til at pakke og publicere de offentlige filer. Botkode, konfiguration og hemmeligheder bliver ikke sendt med i hjemmeside-buildet. Indtil Discord er tilkoblet, vises tydelig opsætningsstatus uden medlemsdata.

## Forslag og toplister

- `suggestions.html`: forslagside med kategorier, statussortering, søgning, Discord-login og stemmer, når API'et er tilkoblet. Indtil da henvises til Discord.
- Toplisten er fjernet fra hjemmesiden efter brugerens ønske.
- `community-config.js`: offentlig API-adresse; tom indtil en HTTPS-host er klar. Ingen hemmeligheder her.
- `community-api`: separat Node.js/SQLite-server med login, moderation, afstemninger og modtagelse af AuraTop-data. [Opsætning](community-api/README.md).
- `minecraft-bridge`: separat Java 8-kompatibelt plugin, der læser AuraTop 1.0.0 og sender snapshots hver 30. sekund. [Installation](minecraft-bridge/README.md).
- Browseren henter toplister cirka hvert minut, mens siden er synlig. Hovereffekter bruger transform/opacity uden partikel-canvas eller scroll-animationer. Reduceret bevægelse respekteres.

Kør `npm test` med Node.js 24+. API-kode, Java-kildekode, private configs og databaser er udeladt fra det offentlige Pages-build.

## Ansøgninger

`applications.html` har fire roller: vagt, hjælper, content creator og bygger. Alle sidemenuer og footerlinks peger på siden, og de tidligere ansøgningsdialoger er erstattet af direkte links til hver rolle. `application-data.js` indeholder de fælles og rollebestemte spørgsmål. Indholdet er tilpasset AuraMC ud fra de leverede eksempler.

Google Forms-linkene sættes i `applications-config.js`, når formularerne er oprettet og maillevering til help.graze@gmail.com er testet. Indtil da er siden en tydeligt markeret forhåndsvisning uden indsendelse. [Google Forms-opsætning](google-forms/README.md). Dette kræver ingen ekstra Node.js-server.
