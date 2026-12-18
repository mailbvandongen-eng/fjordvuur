# Fjordvuur — wijzigingen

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
