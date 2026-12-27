# Setboek

Persoonlijk logboek voor krachttraining. Een webapp voor op je beginscherm die zonder internet
werkt. Geen account, server, advertenties of tracking.

## Gebruiken op je computer

Nodig: Node 22 of nieuwer.

```bash
npm ci
npm run build
npm run preview
```

Open daarna het adres dat verschijnt.

## Controleren

| Opdracht | Wat |
|---|---|
| `npm run build` | typecheck en build naar `dist` |
| `npm test` | rekenregels, back-up en database |
| `npm run bewijs` | zet in een kopie 14 fouten en controleert dat een test ze vindt |
| `npm run e2e` | hele route in Chromium op 390 x 844 |
| `npm run fotos` | schermfoto's in licht en donker, met controle op knopgrootte, contrast en overloop |
| `npm run voorbeeld` | los HTML-bestand om de app te bekijken |

De browsertests gebruiken een al geïnstalleerde Playwright. De updatetest heeft een oude build
nodig: bouw de tag `basis-v1` in een andere map en geef die mee als `OUDE_BUILD`.

## Op je telefoon

De map `dist` moet op een webadres met https staan. Elke gratis dienst voor losse bestanden kan.

- **iPhone**: open het adres in Safari, tik op Deel en kies Zet op beginscherm.
- **Android**: open het adres in Chrome, open het menu en kies App installeren.

Open de app daarna altijd via het icoon. Op een iPhone heeft het icoon een eigen opslag, los van
Safari.

Iedereen met het adres kan de lege app openen. Je trainingen staan alleen in de opslag van je
eigen telefoon en worden nergens heen gestuurd. Houd hetzelfde adres aan: op een ander adres
begint de app leeg en heb je een back-up nodig.

## Online zetten

De site is de inhoud van de branch `gh-pages`: een kopie van `dist` met een leeg bestand
`.nojekyll`. Een nieuwe versie komt dus pas online als die branch wordt bijgewerkt.

## Opbouw

- `src/domain`: rekenregels, zonder scherm of opslag
- `src/data`: IndexedDB en de stand van de app
- `src/ui`: schermen
- `src/sw.template.js`: offline gebruik; raakt trainingen nooit aan

Databasewijziging nodig? Voeg een stap toe aan `MIGRATIONS` in `src/data/db.ts`. Wijzig geen
bestaande stap en wis niets.

Lettertypen: Barlow en Barlow Condensed, SIL Open Font License (`src/ui/cijfers-LICENTIE.txt`).
Tekening van het lichaam: react-native-body-highlighter, MIT (`src/ui/body-LICENTIE.txt`).
Alle licenties gaan mee met de site in `licenties.txt`.
