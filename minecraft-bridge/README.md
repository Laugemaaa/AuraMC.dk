# AuraWebBridge 1.1.0 til AuraTop 1.0.1

Separat Java 8-kompatibelt plugin. AuraTop beholdes uændret. Bridge-pluginet læser de samme fire kill-lister og de samme vanilla-statistikker som AuraTop 1.0.1: spilletid og mined blocks. Top 10 følger pluginet; der opfindes ingen online-status, senest set eller spillerprofiler.

## Brug allerede nu, uden webbackend

1. Stop Minecraft-serveren, og læg AuraWebBridge-1.1.0.jar i plugins-mappen. Behold AuraTop, Skript og Vault.
2. Start serveren igen. Lad api-url og ingest-token være tomme i plugins/AuraWebBridge/config.yml.
3. Efter cirka fem sekunder gemmes plugins/AuraWebBridge/leaderboards.json. Filen fornyes som standard hvert 30. sekund.
4. Hent filen fra Plexhost-panelets Files og send den her. Den kan derefter lægges i hjemmesidens data/leaderboards.json, som GitHub Pages publicerer. Dette er et manuelt snapshot, ikke en live forbindelse.

## Automatisk opdatering, når HTTPS-backend er klar

Sæt api-url til https://api.auramc.dk/api/leaderboards/ingest og ingest-token til backendens private uploadnøgle på mindst 32 tegn. Genstart serveren. Tokenet må ikke ligge i hjemmesidekoden eller deles i chatten. Browseren henter nye data cirka hvert minut, mens siden er synlig.

Spilletid sendes i Minecraft-ticks (20 ticks pr. sekund). Mined blocks sendes som antal blocks. Disk- og live-statistik kombineres med maksimum pr. spiller og statistik, som i AuraTop. Læsning sker på serverens hovedtråd; filskrivning og HTTPS-upload på en separat tråd. Statistikken ændres ikke. Filer udskiftes atomisk, når filsystemet understøtter det. Der eksporteres kun navn, UUID, statistik og tidspunkt.

Kildefilen er kompileret med JDK 21 --release 8 mod Spigot API 1.8.8. Refleksionssignaturerne er kontrolleret mod den leverede AuraTop-1.0.1.jar. Ikke prøvekørt på den rigtige Minecraft-server; kontrollér konsollen og sammenlign top 3 med /topstatistik efter installation.

## Byg med Maven

Kør mvn package med JDK 17+ i denne mappe. Output: target/AuraWebBridge-1.1.0.jar.
