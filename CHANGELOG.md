# Fjordvuur — wijzigingen

## 1.6.0 — 20 december 2026
- Nieuw begin (Bob 20-12: 'direct grondstoffen ophalen slaat nergens op'): `nieuwSpel(nu, { leeg: true })` = leeg eiland met kamp (tenten), bos en steengroeve op niveau 0 (geen werkman, levert niets). Eerst de hal (200 hout, 120 steen van de boot), dan huizen (2 werklui per huis), dan werklui naar bos en groeve (`werkluiVrij`, `magOpwaarderen` → 'werklui').
- Vijf nieuwe levels vooraan (hal, huis, houthakker, steenhouwer, uitkijktoren); oude opslag schuift mee (`levelVersie: 2`). Zeekaart op slot tot het level 'De eerste tocht'.
- Getest: tools/test.mjs (957, met het hele nieuwe begin), tools/speel.cjs (begin tot en met plunderen).

## 1.5.0 — 19 december 2026
- Na onderzoek naar Boom Beach en Warcraft 2 (Bob: 'neem de beste spelelementen over'): campagne-opdracht per level (`VERHAAL`, WC2), schatting van verslagen jarls die per uur oploopt tot 8 uur (`schattingKlaar`/`haalSchatting`, zoals de grondstofeilanden in Boom Beach), groepen apart sturen met de raaf (WC2-achtige besturing).
- Runestenen (zoals de standbeelden in Boom Beach) niet gebouwd: geen goed vrij model gevonden.
- Getest: tools/test.mjs (932), tools/speel.cjs.

## 1.4.1 — 19 december 2026
- Reparatie: iOS stuurt na de tik die het onderblad opent nog een klik op dezelfde plek; die koos direct het kaartje onder de vinger (Woonhuis). Klikken binnen 450 ms na openen worden genegeerd. Regressietest met een echte vingertik in tools/speel.cjs.
- Wijzer: gouden pijl op de plek waar je moet tikken voor het huidige level (na 2 s niets doen); in een blad licht de juiste knop op.
- Waarom: Bob 19-12: 'hij bouwt direct een huis' en 'level twee, geen idee hoe'.

## 1.4.0 — 19 december 2026
- Vikinghelm (Michael Fuchs, CC BY) in plaats van de berenmuts; völva zonder tovenaarshoed.
- Verhoudingen: gebouwen 1,3–1,6× groter (huis ~3× een krijger), krijgers 0,44 → 0,26.
- Verdedigers (`VERDEDIGERS` in data.js): komen uit hal, huizen en wachthuis zodra aanvallers binnen 5,5 komen of het gebouw geraakt wordt; man-tegen-man gevecht in `Strijd`. Torens, stenen, heling en mist werken alleen voor/tegen aanvallers. Balans opnieuw (torens 0,38·s).
- Vuur op geraakte gebouwen met Kenney-vlammen en rook, brandgeluid als lus; burgers (vrouwen, kinderen) die gillend naar de verste kust vluchten.
- iPhone: deeltjestextuur zonder canvas (kleurruis), canvas volgt de echte schermmaat (lege balk onderin).
- Waarom: Bob 19-12: berenmuts, verhoudingen zoek, geen weerstand, niks in de fik, geen vluchtende burgers.
- Getest: tools/test.mjs (926), tools/speel.cjs en tools/winter.cjs, close-ups van helm, verhoudingen en vuur.

## 1.3.0 — 19 december 2026
- Bob: "Steengroeve en hout zijn resources, niet iets dat je kunt bouwen." Bos (`zagerij`, model `trees_A_large`) en steengroeve (`groeve`, model `mountain_B_grass` op 0,55) zijn nu natuur (`natuur: true` in `src/data.js`): niet in het bouwmenu (`BOUWBAAR`), `magBouwen` geeft `'natuur'`, geen teamkleur. Interne namen blijven voor oude spellen.
- Natuur komt vanzelf: `natuurAanvullen` (src/regels.js) vult bij openen en na een grotere mede-hal aan tot `AANTAL` (vrije binnentegels, liefst aan de rand, vast zaad).
- Verbeteren = meer werklui: geen steigers of bouwtijd; vanaf niveau 3 twee werklui per plek. Houthakkers hakken in het bos en brengen stammen naar de mede-hal (net als steen).
- Strijd: natuur is geen doelwit (ook niet in de winter). Buit ligt in gebouwen die maken of bewaren (`buitSoorten`: hal, huis, markt, klooster). Vijandelijke eilanden krijgen bij elk bos en elke groeve een voorraadhuis; vijandelijke mede-hal hp 4200 → 4100 zodat de sterkste jarl net te verslaan blijft (simulatie liet 70 van 12.751 hp over).
- Level 1 is nu "Bouw een tweede woonhuis"; level 2 "Haal 300 hout op uit het bos".
- Tests: 913/913 (`tools/test.mjs`, nieuw blok natuur), `tools/speel.cjs` licht en donker zonder fouten (controleert ook dat bos en groeve niet in het bouwmenu staan).

## 1.2.0 — 18 december 2026
- Introfilmpje (17 s, camera over de fjord, drie langschepen, titel; overslaan en terugkijken).
- 15 levels met doel, voortgang en beloning (`LEVELS` in data.js, `levelStand`/`levelGehaald` in regels.js); oude opslag krijgt levels erbij.
- Werklui met taak en kortste weg over de tegels: houthakker (boom → zagerij), steenhouwer (groeve → hal), koopman (markt → hal).
- Waarom: Bob wilde een intro, levels 'als een echt spel' en werklui die hout hakken en stenen afleveren.
- Getest: tools/test.mjs (883), tools/speel.cjs (intro, levelkaart, level 1 gehaald, hele route), werklui gevolgd in de browser.

## 1.1.0 — 18 december 2026
- Dorpelingen: Vikingen lopen over vrije tegels en werken bij zagerij, groeve, smidse, markt en bron; aantal groeit met de woonhuizen. Krijgers in de strijd groter (0,38 → 0,44).
- Waarom: Bob zag geen mannetjes lopen.
- Getest: tools/test.mjs (848), tools/speel.cjs op 2x, schermafbeeldingen bekeken.

## 1.0.0 — 18 december 2026
- Eerste versie: eigen Vikingdorp op een hex-eiland, houtzagerij, steengroeve, markt, woonhuizen, smidse, Mímirs bron, uitkijktoren, werptoren, wachthuis.
- Zeekaart met tien jarls en drie kloosters, wolken over wat je nog niet kent.
- Strijd: schepen landen waar je tikt, de raaf van Odin stuurt je krijgers (berserker, schildmaagd, bijlwerper, völva), godenkrachten bliksem, mist en heling.
- Winter na drie tochten: bevroren fjord, sneeuw, een jarl valt je eiland aan.
- Getest: 848 regelcontroles (ook: geen eiland loopt vast, eerste eiland winbaar), browserroutes op iPhone-formaat (bouwen, ophalen, zeekaart, plunderen, raaf, bliksem, uitslag, herladen, winter, oude versie, liggend, donker).
