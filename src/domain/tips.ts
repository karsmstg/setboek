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
    steps: ['Houd je ellebogen licht gebogen en je armen iets voor je lichaam.', 'Til je armen opzij tot schouderhoogte. Je ellebogen leiden, niet je handen.', 'Laat in 2 tot 3 seconden zakken. Ga niet hoger dan zonder pijn kan.'],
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
    mistake: 'Je zakt dieper dan je schouders aankunnen. Lukken 5 nette herhalingen niet, gebruik dan een apparaat met hulp.',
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
    steps: ['Zet de leuning zo dat je knie gelijk zit met het draaipunt, en de rol net boven je enkels.', 'Houd je heupen op de stoel met de handgrepen en strek je benen helemaal.', 'Laat in 2 tot 3 seconden zakken, zo ver als prettig is.'],
    mistake: 'Je gooit het gewicht omhoog. Begin elke herhaling rustig.',
  },
  'hack-squat': {
    steps: ['Stel de veiligheidsstop in, zet je voeten op schouderbreedte en je rug en heupen tegen het kussen.', 'Zak rustig, met je knieën in de richting van je tenen.', 'Ga zo diep als je kunt met je hakken op de plaat en duw omhoog. Vergrendel de slee na je laatste herhaling.'],
    mistake: 'Je hakken komen los. Zet je voeten iets hoger op de plaat.',
  },
  'leg-press': {
    steps: ['Stel de veiligheidsstop in. Zet je voeten op schouderbreedte, zo laag als kan met je hakken plat.', 'Laat de plaat rustig zakken, met je knieën in de richting van je tenen.', 'Duw uit zonder je knieën hard op slot te zetten. Vergrendel de plaat na je laatste herhaling.'],
    mistake: 'Je onderrug rolt van de zitting. Zak dan iets minder diep.',
  },
  'seated-leg-curl': {
    steps: ['Zet je knie gelijk met het draaipunt en klem je bovenbenen goed vast.', 'Leun iets naar voren en trek je hielen onder je stoel.', 'Laat rustig terugkomen tot je benen bijna gestrekt zijn.'],
    mistake: 'Je bovenbenen komen omhoog. Zet het kussen strakker vast.',
  },
  'stiff-leg-deadlift': {
    steps: ['Begin licht. Sta met licht gebogen knieën, span je buik aan en houd het gewicht dicht tegen je benen.', 'Duw je heupen naar achteren met een rechte rug, tot je rek voelt achter in je bovenbenen.', 'Duw je heupen naar voren tot je rechtop staat.'],
    mistake: 'Je rug wordt bol om dieper te komen. Stop zodra je heupen niet verder naar achteren gaan.',
  },
  'hip-thrust': {
    steps: ['Leg de onderkant van je schouderbladen op de bank en de stang met een kussen op je heupen. Bovenaan staan je schenen recht.', 'Houd je kin iets in en duw je heupen omhoog tot je lichaam een rechte lijn is.', 'Knijp je billen even aan en zak rustig.'],
    mistake: 'Je trekt je onderrug hol bovenaan. Stop als je heupen gestrekt zijn.',
  },
  adductor: {
    steps: ['Zet het apparaat zo wijd dat je rek voelt zonder pijn.', 'Houd je rug tegen de leuning en breng je knieën rustig naar elkaar.', 'Ga in 2 tot 3 seconden terug naar wijd.'],
    mistake: 'Je laat het gewicht terugklappen. Houd ook de weg terug onder controle.',
  },
  kuitheffen: {
    steps: ['Gebruik een kuitapparaat, of sta met een dumbbell op een rand. Zet de bal van je voet erop en houd je been gestrekt.', 'Laat je hiel zakken tot je rek voelt en wacht daar een tel.', 'Kom zo hoog mogelijk op je tenen.'],
    mistake: 'Je veert snel op en neer. Dan doet je pees het werk in plaats van je kuit.',
  },
  crunch: {
    steps: ['Gebruik een buikapparaat, of lig op je rug met een schijf op je borst. Houd je heupen stil en je kin iets van je borst.', 'Rol je bovenlichaam op, alsof je je ribben naar je heupen brengt, en adem uit.', 'Rol rustig terug en houd spanning op je buik.'],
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
    steps: ['Oefen eerst zonder gewicht en met steun. Leg je achterste voet op een bank en zet je voorste voet ver naar voren.', 'Zak recht naar beneden, met je knie in de richting van je tenen.', 'Duw omhoog vanuit je voorste voet. Doe daarna je andere been.'],
    mistake: 'Je zet af met je achterste been. Dat been is alleen voor je evenwicht.',
  },
  abductor: {
    steps: ['Ga met je rug tegen de leuning zitten, met de kussens aan de buitenkant van je knieën.', 'Duw je knieën rustig naar buiten en wacht daar een tel. Je voelt het aan de zijkant van je bil.', 'Ga in 2 tot 3 seconden terug.'],
    mistake: 'Je laat het gewicht terugklappen. Houd ook de weg terug onder controle.',
  },
  kickback: {
    steps: ['Maak de kabel vast aan je enkel en houd je vast aan het apparaat.', 'Duw je been naar achteren tot je bil aanspant, met je buik gespannen.', 'Kom rustig terug. Doe daarna je andere been.'],
    mistake: 'Je trekt je onderrug hol om hoger te komen. De beweging is klein en komt uit je heup.',
  },
  'kuit-leg-press': {
    steps: ['Zet de bal van je voeten onderaan op de plaat en houd je benen gestrekt, maar niet hard op slot.', 'Laat je tenen naar je toe komen tot je rek voelt en wacht een tel.', 'Duw je voeten zo ver mogelijk weg.'],
    mistake: 'Je voeten staan te laag en glijden weg. Houd de bal van je voet stevig op de plaat en de veiligheidsstop altijd erin.',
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
    steps: ['Hang stil aan een stang of steun op je onderarmen.', 'Trek je knieën omhoog en kantel je bekken aan het eind naar je toe. Zonder die kanteling werken vooral je heupbuigers.', 'Laat je benen rustig zakken.'],
    mistake: 'Je zwaait. Wacht tot je stil hangt voor de volgende herhaling.',
  },
  bankdrukken: {
    steps: ['Lig met je ogen onder de stang, je voeten plat en je schouderbladen naar achteren. Zet de veiligheidspinnen op borsthoogte of vraag iemand om te helpen.', 'Laat de stang rustig zakken tot het midden van je borst, met je ellebogen iets lager dan je schouders.', 'Duw omhoog tot je armen gestrekt zijn.'],
    mistake: 'Je laat de stang op je borst stuiteren. Raak je borst alleen licht aan.',
  },
  'bankdrukken-dumbbell': {
    steps: ['Ga zitten met de dumbbells op je bovenbenen en rol samen naar achteren.', 'Laat ze naast je borst zakken tot je rek voelt, met je onderarmen recht omhoog.', 'Duw omhoog zonder de dumbbells tegen elkaar te slaan.'],
    mistake: 'Je polsen klappen naar achteren. Houd ze recht boven je ellebogen.',
  },
  'push-up': {
    steps: ['Zet je handen iets breder dan je schouders en span je buik en billen aan.', 'Zak als één plank tot je borst vlak boven de vloer is.', 'Duw de vloer weg. Te zwaar? Zet je handen op een bank.'],
    mistake: 'Je heupen zakken door. Maak je lichaam eerst recht en stijf.',
  },
  'pull-up': {
    steps: ['Pak de stang iets breder dan je schouders en hang met gestrekte armen.', 'Trek je ellebogen omlaag naar je zij, tot je kin boven de stang is.', 'Laat jezelf rustig zakken tot je armen gestrekt zijn.'],
    mistake: 'Je zwaait met je benen. Lukken 5 nette herhalingen niet, kies dan Pull-up met hulp.',
  },
  'pull-up-hulp': {
    steps: ['Stel de hulp in. Meer kilo’s hulp maakt het lichter.', 'Trek je ellebogen omlaag naar je zij, tot je kin boven de stang is.', 'Laat jezelf rustig zakken tot je armen gestrekt zijn.'],
    mistake: 'Je stopt halverwege omlaag. Neem liever iets meer hulp en maak de hele beweging.',
  },
  'row-stang': {
    steps: ['Buig vanuit je heupen voorover met een rechte rug en je buik aangespannen.', 'Trek de stang naar je onderste ribben, met je ellebogen langs je lichaam.', 'Laat rustig zakken tot je armen gestrekt zijn.'],
    mistake: 'Je komt bij elke herhaling verder overeind. Neem minder gewicht en houd je rug stil.',
  },
  'shoulder-press-dumbbell': {
    steps: ['Ga zitten met steun in je rug en breng de dumbbells naar schouderhoogte.', 'Houd je ellebogen iets voor je lichaam en je onderarmen recht omhoog.', 'Duw omhoog en laat rustig zakken, zo diep als zonder pijn kan.'],
    mistake: 'Je onderrug komt hol van de leuning. Span je buik aan of neem minder gewicht.',
  },
  'curl-dumbbell': {
    steps: ['Sta rechtop met je ellebogen naast je lichaam.', 'Buig je armen en draai je handpalmen naar boven.', 'Laat in 2 tot 3 seconden zakken tot je armen gestrekt zijn.'],
    mistake: 'Je zwaait vanuit je heupen. Doe het zittend als dat steeds gebeurt.',
  },
  squat: {
    steps: ['Zet de veiligheidspinnen net onder je diepste punt en de stang op je bovenrug.', 'Span je buik aan en zak, met je knieën in de richting van je tenen en je hakken op de vloer.', 'Ga zo diep als je met een rechte rug kunt en duw de vloer weg.'],
    mistake: 'Je heupen komen eerder omhoog dan je borst. Neem minder gewicht en kom in één geheel omhoog.',
  },
  'goblet-squat': {
    steps: ['Houd één dumbbell met twee handen tegen je borst.', 'Zak tussen je knieën, met je borst rechtop en je hakken op de vloer.', 'Duw de vloer weg tot je rechtop staat.'],
    mistake: 'De dumbbell komt los van je borst en je buigt voorover. Houd hem dicht tegen je aan.',
  },
  lunge: {
    steps: ['Sta rechtop met een dumbbell in elke hand en stap ruim naar voren.', 'Zak recht naar beneden tot je achterste knie bijna de vloer raakt.', 'Duw omhoog vanuit je voorste voet. Tel de herhalingen per been.'],
    mistake: 'Je stap is te kort, waardoor je voorste hak loskomt.',
  },
  deadlift: {
    steps: ['Begin licht. Sta met de stang boven het midden van je voeten en pak hem net buiten je benen.', 'Maak je rug recht, span je buik aan en trek de speling uit de stang.', 'Duw de vloer weg en houd de stang tegen je benen, tot je rechtop staat. Zet hem rustig terug.'],
    mistake: 'Je rug wordt bol bij het optillen. Stop je set zodra je hem niet meer recht houdt.',
  },
  'roemeense-deadlift': {
    steps: ['Begin licht. Sta rechtop met het gewicht tegen je bovenbenen, je knieën licht gebogen en je buik aangespannen.', 'Duw je heupen naar achteren en laat het gewicht langs je benen zakken tot je rek voelt.', 'Duw je heupen naar voren tot je rechtop staat.'],
    mistake: 'Je buigt je knieën steeds verder. Dan wordt het een squat en verdwijnt de rek achter in je benen.',
  },
  'liggende-leg-curl': {
    steps: ['Lig met je knieën net over de rand, gelijk met het draaipunt, en de rol net boven je hielen.', 'Druk je heupen in de bank en trek je hielen naar je billen.', 'Laat rustig terugkomen tot je benen bijna gestrekt zijn.'],
    mistake: 'Je heupen komen van de bank. Neem dan minder gewicht.',
  },
  'glute-bridge': {
    steps: ['Lig op je rug met je knieën gebogen en het gewicht met een kussen op je heupen.', 'Duw door je hakken en til je heupen op tot je lichaam een rechte lijn is.', 'Knijp je billen even aan en zak rustig.'],
    mistake: 'Je duwt je onderrug hol. Kantel je bekken iets naar je toe.',
  },
  'back-extension': {
    steps: ['Zet het kussen net onder je heupen, zodat je vrij voorover kunt buigen.', 'Zak met een rechte rug tot je rek voelt achter in je bovenbenen.', 'Duw je heupen in het kussen en kom omhoog tot je lichaam een rechte lijn is.'],
    mistake: 'Je gaat bovenaan achterover hangen. Stop zodra je recht bent.',
  },
}

/** Bij deze oefeningen noteer je het gewicht van één dumbbell. */
export const PER_DUMBBELL = ['hammer-curl', 'incline-curl', 'bankdrukken-dumbbell', 'shoulder-press-dumbbell', 'curl-dumbbell', 'lunge']
