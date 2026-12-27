/** Uitvoering per meegeleverde oefening: eerst klaarzetten, dan bewegen, en de fout die het meest voorkomt. */
export interface Tips { steps: string[]; mistake: string }

export const TIPS: Record<string, Tips> = {
  'pec-deck': {
    steps: ['Zet de stoel zo dat je handen op borsthoogte zitten.', 'Houd je rug en schouderbladen tegen de leuning en je ellebogen licht gebogen.', 'Breng je armen in een boog naar elkaar en ga rustig terug tot je rek voelt op je borst.'],
    mistake: 'Je schouders komen naar voren. Dan neemt de voorkant van je schouder het over.',
  },
  'chest-press': {
    steps: ['Zet de stoel zo dat de handgrepen ter hoogte van het midden van je borst zitten.', 'Trek je schouderbladen iets naar achteren en houd ze tegen de leuning.', 'Duw uit en laat het gewicht in 2 tot 3 seconden terugkomen, zo diep als je schouders prettig vinden.'],
    mistake: 'Je ellebogen staan recht opzij. Houd ze iets lager dan je schouders.',
  },
  'incline-press': {
    steps: ['Zet de leuning op ongeveer 30 graden.', 'Houd je ellebogen dicht bij je lichaam, zodat je de bovenkant van je borst traint.', 'Laat het gewicht rustig zakken tot de bovenkant van je borst en duw omhoog.'],
    mistake: 'De leuning staat te steil. Dan wordt het een oefening voor je schouders.',
  },
  'lat-pulldown': {
    steps: ['Pak de stang iets breder dan je schouders en zet je bovenbenen vast onder de rol.', 'Trek je ellebogen omlaag naar je zij, tot de stang bij de bovenkant van je borst is.', 'Laat de stang rustig omhoog gaan tot je armen bijna gestrekt zijn.'],
    mistake: 'Je hangt ver achterover om vaart te maken. Kies dan een lichter gewicht.',
  },
  'smalle-row': {
    steps: ['Pak de smalle greep en zit rechtop met je borst vooruit.', 'Trek je ellebogen dicht langs je lichaam naar achteren, richting je heupen.', 'Laat je armen rustig strekken tot je rek voelt in je rug.'],
    mistake: 'Je bovenlichaam schommelt mee. Alleen je armen en schouderbladen bewegen.',
  },
  'brede-row': {
    steps: ['Zet de steun zo dat je borst er de hele set tegenaan blijft.', 'Pak breed vast en trek met je ellebogen schuin naar buiten.', 'Knijp je schouderbladen even samen en ga rustig terug.'],
    mistake: 'Je borst komt los van de steun. Dan is het gewicht te zwaar.',
  },
  'shoulder-press': {
    steps: ['Zet de stoel zo dat de handgrepen ongeveer op schouderhoogte beginnen.', 'Houd je ellebogen iets voor je lichaam en je onderrug tegen de leuning.', 'Duw omhoog zonder je schouders op te trekken en laat rustig zakken.'],
    mistake: 'Je onderrug komt hol van de leuning. Span je buik aan of neem minder gewicht.',
  },
  'lateral-raise': {
    steps: ['Houd je ellebogen licht gebogen en je armen iets voor je lichaam.', 'Til je armen opzij tot schouderhoogte. Je ellebogen leiden, niet je handen.', 'Laat in 2 tot 3 seconden zakken.'],
    mistake: 'Je zwaait of trekt je schouders op. Dan werkt je nek harder dan je schouder.',
  },
  'triceps-pushdown': {
    steps: ['Zet je bovenarmen vast naast je lichaam.', 'Strek alleen je onderarmen, tot je armen recht zijn.', 'Kom rustig terug tot je onderarmen iets boven horizontaal zijn.'],
    mistake: 'Je ellebogen gaan naar voren en achteren. Je bovenarm blijft de hele set stil.',
  },
  'overhead-triceps': {
    steps: ['Breng je bovenarmen naast of iets voor je hoofd en houd ze daar.', 'Laat het gewicht achter je hoofd zakken tot je rek voelt in je triceps.', 'Strek je armen helemaal uit.'],
    mistake: 'Je trekt je rug hol. Span je buik aan of ga zitten met steun in je rug.',
  },
  dips: {
    steps: ['Begin met gestrekte armen en je schouders laag, weg van je oren.', 'Blijf redelijk rechtop en houd je ellebogen dicht bij je lichaam, zo werkt je triceps het meest.', 'Zak tot je bovenarmen ongeveer horizontaal zijn en duw omhoog.'],
    mistake: 'Je zakt dieper dan je schouders aankunnen. Stop eerder als het daar trekt.',
  },
  'preacher-curl': {
    steps: ['Zet de stoel zo dat je oksels op de bovenrand van het kussen rusten.', 'Houd je bovenarmen plat op het kussen en buig je armen.', 'Laat in 2 tot 3 seconden zakken tot je armen bijna gestrekt zijn.'],
    mistake: 'Je stopt halverwege omlaag. Juist het onderste stuk is zwaar en telt mee.',
  },
  'incline-curl': {
    steps: ['Zet de bank op ongeveer 45 tot 60 graden en laat je armen recht naar beneden hangen.', 'Buig je armen terwijl je bovenarmen stil blijven hangen.', 'Laat rustig zakken tot je rek voelt in je biceps.'],
    mistake: 'Je ellebogen komen naar voren. Dan verdwijnt de rek waar het om gaat.',
  },
  'hammer-curl': {
    steps: ['Houd de dumbbells vast met je duimen naar boven.', 'Buig je armen met je ellebogen naast je lichaam en draai je polsen niet.', 'Laat rustig zakken tot je armen gestrekt zijn.'],
    mistake: 'Je zwaait vanuit je heupen. Ga zitten als dat steeds gebeurt.',
  },
  'leg-extension': {
    steps: ['Zet de leuning zo dat je knie gelijk zit met het draaipunt van het apparaat.', 'Houd je heupen op de stoel met de handgrepen en strek je benen helemaal.', 'Laat in 2 tot 3 seconden zakken, zo ver als prettig is.'],
    mistake: 'Je gooit het gewicht omhoog. Begin elke herhaling rustig.',
  },
  'hack-squat': {
    steps: ['Zet je voeten op schouderbreedte en je rug en heupen tegen het kussen.', 'Zak rustig, met je knieën in de richting van je tenen.', 'Ga zo diep als je kunt met je hakken op de plaat en duw omhoog.'],
    mistake: 'Je hakken komen los. Zet je voeten iets hoger op de plaat.',
  },
  'leg-press': {
    steps: ['Zet je voeten op schouderbreedte, laag genoeg om je bovenbenen te voelen en hoog genoeg om je hakken plat te houden.', 'Laat de plaat rustig zakken, met je knieën in de richting van je tenen.', 'Duw uit zonder je knieën hard op slot te zetten.'],
    mistake: 'Je onderrug rolt van de zitting. Zak dan iets minder diep.',
  },
  'seated-leg-curl': {
    steps: ['Zet je knie gelijk met het draaipunt en klem je bovenbenen goed vast.', 'Leun iets naar voren en trek je hielen onder je stoel.', 'Laat rustig terugkomen tot je benen bijna gestrekt zijn.'],
    mistake: 'Je bovenbenen komen omhoog. Zet het kussen strakker vast.',
  },
  'stiff-leg-deadlift': {
    steps: ['Sta met licht gebogen knieën en houd het gewicht dicht tegen je benen.', 'Duw je heupen naar achteren met een rechte rug, tot je rek voelt achter in je bovenbenen.', 'Duw je heupen naar voren tot je rechtop staat.'],
    mistake: 'Je rug wordt bol om dieper te komen. Stop zodra je heupen niet verder naar achteren gaan.',
  },
  'hip-thrust': {
    steps: ['Leg de onderkant van je schouderbladen op de bank en zet je voeten zo dat je schenen bovenaan recht staan.', 'Houd je kin iets in en duw je heupen omhoog tot je lichaam een rechte lijn is.', 'Knijp je billen even aan en zak rustig.'],
    mistake: 'Je trekt je onderrug hol bovenaan. Stop als je heupen gestrekt zijn.',
  },
  adductor: {
    steps: ['Zet het apparaat zo wijd dat je rek voelt zonder pijn.', 'Houd je rug tegen de leuning en breng je knieën rustig naar elkaar.', 'Ga in 2 tot 3 seconden terug naar wijd.'],
    mistake: 'Je laat het gewicht terugklappen. Houd ook de weg terug onder controle.',
  },
  kuitheffen: {
    steps: ['Zet de bal van je voet op de rand en houd je been gestrekt.', 'Laat je hiel zakken tot je rek voelt en wacht daar een tel.', 'Kom zo hoog mogelijk op je tenen.'],
    mistake: 'Je veert snel op en neer. Dan doet je pees het werk in plaats van je kuit.',
  },
  crunch: {
    steps: ['Houd je heupen stil en je kin iets van je borst.', 'Rol je bovenlichaam op, alsof je je ribben naar je heupen brengt, en adem uit.', 'Rol rustig terug tot je rek voelt in je buik.'],
    mistake: 'Je trekt met je armen of buigt vanuit je heupen. Je buik maakt de beweging.',
  },
  'kabel-fly': {
    steps: ['Zet de kabels op schouderhoogte en ga een stap naar voren staan.', 'Houd je ellebogen licht gebogen en breng je handen in een boog naar elkaar.', 'Ga rustig terug tot je rek voelt op je borst.'],
    mistake: 'Je buigt je armen steeds verder en gaat duwen. De hoek van je ellebogen blijft gelijk.',
  },
  'eenarmige-row': {
    steps: ['Steun met je vrije hand op een bank en houd je rug recht.', 'Trek je elleboog langs je lichaam naar je heup.', 'Laat het gewicht rustig zakken tot je arm gestrekt is.'],
    mistake: 'Je draait je bovenlichaam mee omhoog. Houd je schouders recht.',
  },
  'kabel-pullover': {
    steps: ['Zet de kabel hoog, pak de stang op schouderbreedte en buig iets voorover.', 'Trek de stang met bijna gestrekte armen in een boog naar je bovenbenen.', 'Ga rustig terug tot je rek voelt naast je schouderbladen.'],
    mistake: 'Je buigt je ellebogen en trekt met je triceps. Houd je armen in dezelfde stand.',
  },
  'reverse-pec-deck': {
    steps: ['Ga met je borst tegen de leuning zitten, met de handgrepen op schouderhoogte.', 'Breng je armen met licht gebogen ellebogen opzij en naar achteren.', 'Ga in 2 tot 3 seconden terug.'],
    mistake: 'Je trekt je schouders op naar je oren. Houd ze laag en neem minder gewicht.',
  },
  'kabel-lateral-raise': {
    steps: ['Zet de kabel laag en ga er zijwaarts naast staan, met de greep in je verste hand.', 'Til je arm opzij tot schouderhoogte, met je elleboog licht gebogen.', 'Laat rustig zakken tot voor je lichaam.'],
    mistake: 'Je leunt weg om te helpen. Sta stil en kies een lichter gewicht.',
  },
  'kabel-curl': {
    steps: ['Zet de kabel laag en houd je ellebogen naast je lichaam.', 'Buig je armen zonder je bovenarmen te bewegen.', 'Laat in 2 tot 3 seconden zakken tot je armen gestrekt zijn.'],
    mistake: 'Je leunt achterover om het gewicht omhoog te krijgen.',
  },
  'split-squat': {
    steps: ['Leg je achterste voet op een bank en zet je voorste voet ver genoeg naar voren.', 'Zak recht naar beneden, met je knie in de richting van je tenen.', 'Duw omhoog vanuit je voorste voet. Doe daarna je andere been.'],
    mistake: 'Je zet af met je achterste been. Dat been is alleen voor je evenwicht.',
  },
  abductor: {
    steps: ['Ga met je rug tegen de leuning zitten, met de kussens aan de buitenkant van je knieën.', 'Duw je knieën rustig naar buiten en wacht daar een tel.', 'Ga in 2 tot 3 seconden terug.'],
    mistake: 'Je laat het gewicht terugklappen. Houd ook de weg terug onder controle.',
  },
  kickback: {
    steps: ['Maak de kabel vast aan je enkel en houd je vast aan het apparaat.', 'Duw je been naar achteren tot je bil aanspant, met je buik gespannen.', 'Kom rustig terug. Doe daarna je andere been.'],
    mistake: 'Je trekt je onderrug hol om hoger te komen. De beweging is klein en komt uit je heup.',
  },
  'kuit-leg-press': {
    steps: ['Zet de bal van je voeten onderaan op de plaat en houd je benen gestrekt, maar niet hard op slot.', 'Laat je tenen naar je toe komen tot je rek voelt en wacht een tel.', 'Duw je voeten zo ver mogelijk weg.'],
    mistake: 'Je haalt de veiligheid eraf terwijl je voeten bijna van de plaat glijden. Laat de steunen erin.',
  },
  'kuit-een-been': {
    steps: ['Ga met de bal van één voet op een rand staan en houd je ergens aan vast.', 'Laat je hiel zakken met gestrekt been tot je rek voelt.', 'Kom zo hoog mogelijk op je tenen. Doe daarna je andere been.'],
    mistake: 'Je trekt jezelf omhoog met je handen. Houd je alleen vast voor je evenwicht.',
  },
  'kabel-crunch': {
    steps: ['Kniel voor een hoge kabel en houd het touw naast je hoofd.', 'Rol je bovenlichaam op, alsof je je ribben naar je heupen brengt.', 'Rol rustig terug tot je rek voelt in je buik.'],
    mistake: 'Je gaat op je hielen zitten. Je heupen blijven op dezelfde plek.',
  },
  knieheffen: {
    steps: ['Hang stil aan een stang of steun op je onderarmen.', 'Trek je knieën omhoog en kantel je bekken aan het eind naar je toe.', 'Laat je benen rustig zakken.'],
    mistake: 'Je zwaait. Wacht tot je stil hangt voor de volgende herhaling.',
  },
}
