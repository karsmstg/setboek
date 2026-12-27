# Setboek: plan

Persoonlijk logboek voor krachttraining. Eén gebruiker, één telefoon, geen server.

## Wanneer is het klaar?

Elke regel is een controle die kan mislukken.

| Klaar als | Controle |
|---|---|
| Een hele training zonder internet kan worden vastgelegd | `npm run e2e`, onderdeel offline |
| De volgende keer het juiste advies verschijnt | `tests/advice.test.ts` en e2e |
| Afsluiten tijdens een set niets kwijtmaakt | e2e sluit het tabblad en opent het opnieuw |
| Dubbel tikken één set oplevert | e2e |
| Export, wissen en herstellen dezelfde gegevens geeft | `tests/backup.test.ts` en e2e |
| Een fout back-upbestand niets verandert | `tests/backup.test.ts` en e2e |
| Een update de gegevens laat staan | `tests/db.test.ts` en e2e met een echt oudere build |
| Een schemawijziging oude trainingen niet verandert | `tests/workout.test.ts` |
| De adviestests een expres gemaakte fout vinden | `npm run bewijs` |
| Typecheck, tests en build slagen | `npm run build`, `npm test` |

## Gegevens (IndexedDB `setboek`)

| Opslag | Inhoud |
|---|---|
| `exercises` | naam, spier, grootte, soort, bereik, rust, gewichtsstap, gearchiveerd |
| `programs` | schema met dagen; elke dag een lijst oefeningen met sets en bereik |
| `workouts` | training met per oefening een **kopie** van de oefening, sets, notitie en pijn |
| `bodyweights` | datum en kilo's (vanaf databaseversie 2) |
| `meta` | instellingen en laatste back-up |

- Een training bewaart een kopie van naam, spier, soort en bereik. Daardoor verandert een
  schemawijziging nooit een oude training.
- Een open training heeft geen `finishedAt`. Ook de nog niet afgeronde set en de eindtijd
  van de timer staan erin.
- Grafieken, records, weektotalen en advies worden altijd uit de trainingen berekend en
  nergens apart opgeslagen.
- Een nieuwe databaseversie voegt alleen toe. Er is geen stap die gegevens wist.

## Schermen

1. **Trainen**: volgende training, andere dagen, losse training.
2. **Tijdens de training**: oefening, vorige keer, huidige set, advies en timer.
3. **Voortgang**: sets per spier per week, en per oefening grafiek en records.
4. **Geschiedenis**: zoeken, bekijken en verbeteren.
5. **Schema's**: schema's en oefeningen beheren.
6. **Meer**: back-up, herstel, lichaamsgewicht en instellingen.

## Keuzes waar de opdracht ruimte liet

- *Drie trainingen op rij geen vooruitgang*: drie trainingen met hetzelfde gewicht waarvan
  de tweede en derde niet beter waren dan de eerste. Beter is meer herhalingen, dezelfde
  herhalingen met een nettere uitvoering, of dezelfde herhalingen met meer over.
- Een vervolgstap (2 over, dan 1 set minder) komt na minstens 21 dagen én 3 trainingen.
- *Ongeveer 10% minder* gaat in hele gewichtsstappen vanaf het gebruikte gewicht, met
  minstens één stap. Zo komt er altijd een gewicht uit dat op dat apparaat bestaat.
- Ontbrekende werksets of onbekende herhalingen over: geen verhoging of verlaging, en de
  app zegt wat er ontbreekt.
- Geschat maximum: formule van Epley, alleen bij oefeningen met gewicht. Bij extra gewicht
  en hulpgewicht telt je lichaamsgewicht mee, dus daar zou de schatting niet kloppen.
- Sets met een minder goede uitvoering tellen niet als record.
- Weektotalen tellen alleen de hoofdspier van een oefening.

## Vormgeving

- Eén accent: het blauw van een schijf van 20 kilo. Neutrale vlakken, licht en donker.
- Cijfers in Barlow Condensed, zoals de cijfers op een halterschijf. Overige tekst in het
  systeemlettertype.
- Kenmerk: de voortgang van de training is een halterstang; elke oefening is een schijf,
  een grote spier een grote schijf. Het aantal staat er ook in woorden bij.
- Vaste afstanden: 4, 8, 12, 16, 24 en 32 pixels.
