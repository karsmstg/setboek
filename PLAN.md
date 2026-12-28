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
3. **Voortgang**: spierkaart gemiddeld over 4 weken of per week, en per oefening het lichaam, grafiek en records.
4. **Geschiedenis**: zoeken, bekijken en verbeteren.
5. **Schema's**: schema's en oefeningen beheren.
6. **Meer**: back-up, herstel, lichaamsgewicht en instellingen.

## Keuzes waar de opdracht ruimte liet

- *Drie trainingen op rij geen vooruitgang*: drie trainingen met hetzelfde gewicht waarvan
  de tweede en derde niet beter waren dan de eerste. Beter is meer herhalingen, dezelfde
  herhalingen met een nettere uitvoering, of dezelfde herhalingen met meer over.
- Een vervolgstap (2 over, dan 1 set minder) komt na minstens 21 dagen én 3 trainingen.
- *Ongeveer 10% minder* is 10 tot 15%, zoals in het fitnessdocument, in hele gewichtsstappen.
  Past dat niet, dan de stap die het dichtst bij 10% ligt.
- *Ver boven het bereik*: de eerste werkset zit 3 of meer herhalingen boven het bereik, met
  goede uitvoering en geen set eronder. Dan volgt direct een verhoging.
- *Focus*: geldt voor één training en komt nooit in het schema. De app kiest 1 of 2 oefeningen
  die nog niet in de training zitten, voor de spier met de minste sets (`src/domain/focus.ts`).
- De regels voor de schema's staan als controle in `tests/document.test.ts`.
- Nieuwe meegeleverde schema's komen ook op bestaande telefoons (`upgradeCatalog`), behalve
  bij dagen die zelf zijn gewijzigd.
- Ontbrekende werksets of onbekende herhalingen over: geen verhoging of verlaging, en de
  app zegt wat er ontbreekt.
- Geschat maximum: formule van Epley, alleen bij oefeningen met gewicht. Bij extra gewicht
  en hulpgewicht telt je lichaamsgewicht mee, dus daar zou de schatting niet kloppen.
- Sets met een minder goede uitvoering tellen niet als record.
- Sets per spier tellen de hoofdspier. Spieren die meehelpen staan er apart naast.
- Na een opwarmset is de rust hooguit 1 minuut.
- Haal je het bereik niet met 0 over, dan stelt de app voor de volgende set al minder gewicht voor.
- Verwijderen kan 8 seconden lang ongedaan worden gemaakt.

## Vormgeving

- Het lichaam is het kenmerk: elk belangrijk scherm opent met een petrol veld waarop de
  spieren oplichten die je traint. De rest blijft rustig.
- Twee rustige kleuren, petrol (`#113a40`) en wit, met één accent: amber (`#ffb72b`). Amber
  is op het petrol veld altijd een werkende spier of de belangrijkste knop.
- Fel amber traint vooral, gedempt amber helpt mee. Het staat er altijd ook in woorden bij.
- Eén lettertypefamilie: Barlow voor tekst, Barlow Condensed voor cijfers.
- Tijdens de training is de voortgang een halterstang; elke oefening is een schijf.
- Vaste afstanden: 4, 8, 12, 16, 24 en 32 pixels. Hoeken: 20 buiten, 12 en 8 daarbinnen.
- Een blad opent in 240 ms en sluit in 160 ms. Geen animatie loopt door.
- `src/domain/targets.ts` bepaalt per oefening de spieren; `src/ui/Body.tsx` tekent ze.
