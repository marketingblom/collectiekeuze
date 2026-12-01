# Lokaal draaien (testkopie)

Deze kopie van de Collectiekeuze is losgekoppeld van Database V1. Met de lokale server werkt de app toch,
volledig op de eigen computer.

## Starten

Dubbelklik op `start-lokaal.cmd` in de hoofdmap. De app opent op http://localhost:8770.
Sluit het zwarte venster om te stoppen.

Nodig: Node.js, en de kopie van `collectiekeuze-data` in de map naast deze repo
(`..\collectiekeuze-data\collectie`). Staat de data ergens anders:

```
node lokaal\server.js "C:\pad\naar\collectiekeuze-data\collectie"
```

## Wat anders is dan de echte app

| Onderdeel | Lokaal |
| --- | --- |
| Inloggen | Geen. Je bent altijd de proefgebruiker, als beheerder. |
| Andere rol | Voeg `?rol=beoordelaar` of `?rol=beoordelaar_zonder_prijzen` toe aan het adres. |
| Collectie, foto's, prijzen | Uit de lokale map met collectiedata. |
| Keuzes | In `lokaal/keuzes.json` (wordt niet meegestuurd naar GitHub). Verwijder het bestand om opnieuw te beginnen. |
| Gebruikers beheren, accounts aanmaken | Werkt niet: daar is de database voor nodig. |
| Model, korte uitvoeringsnaam, brandvertragend | Leeg: die gegevens staan alleen in de database. |

De server is alleen bereikbaar vanaf deze computer. De app bewaart keuzes ook in de browser;
wis de sitegegevens van localhost voor een helemaal schone start.
