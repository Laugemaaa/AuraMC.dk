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

Nyheder er foreløbige. Butik, Discord, serverversion og eventuel Bedrock-understøttelse skal oplyses før endelig lancering.

## Sidemenu og effekter

Fast venstremenu med egen scrolling og sammenfoldning på computer. På mobil åbnes menuen fra knappen øverst til venstre. Layoutet bruger mørkegrå flader og lilla accenter uden baggrundsbilleder.

Hoverglød, klikbølger, fold-ud-menuer, dialoger og svævende CSS-elementer respekterer systemets indstilling for reduceret bevægelse.

Wheel of Names fungerer lokalt i browseren. Bans, support tickets, regler, staff, spilletid, itempriser, anmeldelser, appeals og ansøgninger har informationsdialoger; serverdata og indsendelser er endnu ikke integreret.

## Butik

`shop.html` åbner butikken. Produktdata og kategorier findes i `shop.js`; udseendet i `shop.css`. Butikken indeholder tre foreløbige ranks, to kits, syv pets og key-pakker på 1, 3 og 5.

Minecraft-navn og kurv gemmes kun i browserens localStorage. Priser, produktindhold, betaling og levering til Minecraft-serveren er endnu ikke tilknyttet. Der er ingen aktiv checkout.
