# AuraMC-ansøgninger i Google Forms

Fire formularer: vagt, hjælper, content creator og bygger. Spørgsmålene er omskrevet til AuraMC ud fra brugerens bygger- og creator-eksempler; hjælper/vagt er skrevet til AuraMC. Der er ikke kopieret krav om en Creative-server, som AuraMC ikke har bekræftet. Creatorens seer- og visningstal indsamles uden et opfundet minimumskrav.

## Opsætning på den Google-konto, der skal eje formularerne

1. Åbn https://script.google.com/ og opret et nyt projekt, gerne kaldet **AuraMC ansøgninger**.
2. Kopiér indholdet af `Code.gs` ind i projektets kodefil. Gem.
3. Vælg funktionen `setupAuraApplications` og klik **Kør**.
4. Gennemgå Googles tilladelser. Scriptet skal kunne oprette/læse formularer, installere indsendelses-triggere og sende mail på dine vegne. Det bruger **MailApp**, som ikke læser din Gmail-indbakke. Kontoens ejer skal selv godkende disse rettigheder. Se [Googles dokumentation om MailApp](https://developers.google.com/apps-script/reference/mail/mail-app).
5. Efter kørsel viser loggen en JSON med fire **offentlige formularlinks**. Redigeringslinks og kontooplysninger skal ikke deles. Send de fire offentlige links til hjemmesideopsætningen, eller sæt dem selv ind i `applications-config.js`.
6. Udfyld én tydeligt mærket testansøgning for hver rolle. Kontrollér både at den er gemt i Google Forms, og at mailen lander på **help.graze@gmail.com**. Hold svaroversigten privat; scriptet deaktiverer det offentlige svarresume.
7. Publicér først links på hjemmesiden, når modtagelsen er testet. Hjemmesiden åbner formularen indlejret og har også et link til et nyt vindue.

Scriptet opretter fire formularer og én installérbar `onFormSubmit`-trigger pr. formular. Det genbruger de oprettede formularer ved en ny kørsel og sletter ikke indsendte ansøgninger. Triggerne kører som den konto, der installerer dem. Afvist tilladelse, slettede triggere eller opbrugt Google-mailkvote kan forhindre maillevering; indsendelserne kan stadig findes under **Svar** i Google Forms. [Googles trigger-dokumentation](https://developers.google.com/apps-script/guides/triggers/installable).

Ingen Node.js-host, Minecraft-plugin eller Discord-login er nødvendigt for denne løsning. Ingen Google-kode eller ansøgningssvar publiceres i GitHub Pages-buildet. Indtil formularlinks er sat ind, viser hjemmesiden kun spørgsmålene og siger tydeligt, at ansøgninger ikke kan sendes endnu.

## Ændring af spørgsmål

`application-data.js` er kilden til hjemmesidens oversigt og Google-opsætning. Kør `node google-forms/generate.mjs` efter ændringer, og brug den nye `Code.gs` i Google-projektet. Ved ændring af spørgsmål i allerede oprettede formularer skal de eksisterende formularfelter gennemgås i Google Forms; opsætningsscriptet opretter manglende spørgsmål, men fjerner ikke gamle svarfelter.
