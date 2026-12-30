# AuraWebBridge 1.0.0

Separat bridge-plugin til det uploadede **AuraTop 1.0.0**. Originalpluginet beholdes uændret.

## Installation

1. Sæt først community-API'et op med HTTPS, se `community-api/README.md`.
2. Stop Minecraft-serveren, læg `AuraWebBridge-1.0.0.jar` i `plugins`, og start igen. AuraTop, Skript og Vault skal fortsat være installeret som før.
3. Åbn `plugins/AuraWebBridge/config.yml` i hostens filmanager. Udfyld:

```yaml
api-url: 'https://api.auramc.dk/api/leaderboards/ingest'
ingest-token: 'DEN_SAMME_HEMMELIGE_NØGLE_SOM_PÅ_API_HOSTEN'
update-seconds: 30
```

4. Genstart serveren. Hvis config er tom, deaktiverer bridge-pluginet sig selv med en besked. Det ændrer ikke AuraTop.
5. Kontrollér serverkonsollen, API'ets `/api/leaderboards` og hjemmesidens opdateringstidspunkt. Nye tal ses normalt inden for cirka 90 sekunder med disse indstillinger.

## Hvad det gør

- Læser `AuraTop.stats.top(Category)` og de tilhørende navne fra AuraTops eksisterende statistik. Kategorierne og de maksimalt ti pladser følger pluginet.
- Kategorier: fangekills, vagtkills, officerkills og inspektørkills. Bandelevel indsamles ikke.
- Læsningen sker på Minecraft-serverens hovedtråd, hvor AuraTop/Skript skal læses. Netværkskald sker på en separat tråd med fem sekunders timeouts. Der sættes ikke en kø af uploads i gang, hvis forbindelsen hænger.
- Sender kun Minecraft-navn, UUID, killtal og tidspunkt. Ingen IP-adresser, Discord-profiler, databasekoder eller andre Skript-variable sendes.
- Tæller ikke selv kills og skriver ikke i AuraTops statistik. Spillere uden et gyldigt kendt Minecraft-navn springes over.
- Kræver en rigtig HTTPS-adresse, og følger ikke redirects med tokenet. Tokenet skrives ikke i logs.
- Bevarer det eksisterende plugin og bruger dets interne læsemetoder via reflection. Ved en fremtidig AuraTop-opdatering med ændrede interne klasser kan adapteren kræve opdatering.

Kompileret til Java 8 bytecode mod Spigot API 1.8.8. Klasse- og metodesignaturer er kontrolleret mod den leverede JAR. Ikke prøvekørt på jeres Minecraft-server; første installation skal kontrolleres i konsollen.

## Byg fra kildekoden

Med Maven og JDK 17+ i denne mappe:

```sh
mvn package
```

Filen ligger derefter i `target/AuraWebBridge-1.0.0.jar`. Hele kildekoden og standardconfig følger med i repositoryet.
