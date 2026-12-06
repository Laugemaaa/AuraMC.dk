# AuraMC.dk

Statisk Minecraft-serverhjemmeside med lilla tema. HTML, CSS og JavaScript uden byggetrin.

## Lokal visning

Kør `python3 -m http.server 4173` i denne mappe og åbn http://localhost:4173.

## GitHub Pages

Når filerne er lagt i repositoryets main-branch:

1. Åbn Settings → Pages.
2. Vælg Deploy from a branch.
3. Vælg main og / (root), og gem.

Domænet tilføjes til sidst. Der er derfor ingen CNAME-fil endnu.

## Indhold

- index.html: sidens indhold.
- style.css: tema og responsive layouts.
- app.js: kopiknap, dialoger og mobilmenu.
- assets/aura-world.png: original AI-genereret illustration.

Nyheder og butiksprodukter er foreløbige. Priser, betalingslinks, serverversion og eventuel Bedrock-understøttelse mangler før endelig lancering.

## Sidemenu og effekter

Fast venstremenu med egen scrolling og sammenfoldning på computer. På mobil åbnes menuen fra knappen øverst til venstre. Layoutet bruger mørkegrå flader og lilla accenter uden baggrundsbilleder.

Hoverglød, klikbølger, fold-ud-menuer, dialoger og svævende CSS-elementer respekterer systemets indstilling for reduceret bevægelse.

Wheel of Names fungerer lokalt i browseren. Bans, spilletid, itempriser, anmeldelser, appeals og ansøgninger har informationsdialoger; serverdata og indsendelser er endnu ikke integreret.

## Butik

`shop.html` åbner butikken. Produktdata og kategorier findes i `shop.js`; udseendet i `shop.css`. Butikken indeholder tre foreløbige ranks, to kits, syv pets og key-pakker på 1, 3 og 5.

Butikken har direkte KØB NU-knapper uden navnefelt eller kurv. Produkternes checkoutUrl kan udfyldes med et betalingslink. Uden betalingslink viser knappen, at salget ikke er åbnet. Der gennemføres endnu ingen betaling eller levering.

## Support og regler

`support.html` henviser til AuraMCs Discord via https://discord.gg/AR5wY88bUj.

`rules.html` indeholder brugerens Discord- og Minecraft-regler, dateret 22.01.2022 kl. 14.12. Den oprindelige nummerering er bevaret, inklusive det manglende punkt 11 for Discord.

## Staff / Vagter og Discord-synkronisering

`staff.html` viser de udvalgte staff- og vagtroller. Synkronisering foregår via en separat Discord-bot og GitHub Actions, når den er tilkoblet. Roller og server-ID konfigureres i `discord-sync/config.json`. Se [opsætningsguiden](discord-sync/README.md).

GitHub Pages bruger nu `.github/workflows/pages.yml` til at pakke og publicere de offentlige filer. Botkode, konfiguration og hemmeligheder bliver ikke sendt med i hjemmeside-buildet. Indtil Discord er tilkoblet, vises tydelig opsætningsstatus uden medlemsdata.
