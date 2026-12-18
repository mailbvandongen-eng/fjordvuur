# Fjordvuur

Bouw je eigen Vikingdorp op een eiland in de fjord, vaar uit en plunder de eilanden van tien jarls en drie kloosters. Eigen spel in het genre "basis bouwen en eilanden aanvallen"; geen namaak van een bestaand spel.

Live: https://bobvindt.nl/fjordvuur/ (bron: GitHub Pages, https://mailbvandongen-eng.github.io/fjordvuur/). Assets: `assets.html`.

## Spelen

- **Thuis:** tik op een lege tegel om te bouwen, op een gebouw om het sterker te maken, op een bubbel om hout, steen of zilver op te halen, op een schip om te kiezen wie meevaart.
- **Zeekaart:** tik op een eiland, dan op Plunder. Elk verslagen eiland laat nieuwe eilanden zien.
- **Strijd:** tik in zee of op het strand: daar landt je schip. Tik op het eiland: de raaf van Odin wijst je krijgers de weg. Godenkrachten rechts (bliksem, mist, heling) kosten gunst; gunst krijg je voor elk gebouw dat valt.
- **Winter:** na drie tochten bevriest de fjord en valt een jarl jouw eiland aan. Je torens verdedigen; jij helpt met Thors bliksem.

## Opbouw

| Bestand | Wat |
|---|---|
| `src/data.js` | gebouwen, krijgers, krachten, eilanden, kosten (geen three.js) |
| `src/regels.js` | eilanden maken, bouwen, grondstoffen, de strijd (`Strijd`), winter. Draait ook in node |
| `src/wereld.js` | three.js: renderer, camera met vingerbediening, zee-shader met schuim, lucht, sneeuw, modellen laden, deeltjes, plaatjes |
| `src/eilandbeeld.js` | eiland in beeld: hex-tegels (instancing), kust, gebouwen, steigers, puin, levensbalken |
| `src/strijdbeeld.js` | strijd in beeld: schepen, krijgers, pijlen, stenen, bijlen, bliksem, mist, heling, raaf |
| `src/main.js` | schermen, onderbladen, opslaan, updates |
| `src/versies.js` | het versienummer en de wijzigingen (één vaste plek) |

## Testen

| Wat | Hoe |
|---|---|
| Spelregels (848 controles, ook: geen eiland loopt vast) | `node tools/test.mjs` |
| Lokale server | `python3 -m http.server 8792 --bind 127.0.0.1` |
| Echte route in de browser (bouwen, zeekaart, plunderen, raaf, bliksem, herladen) | `node tools/speel.cjs /tmp/fjord-test` (`DONKER=1`, `LIGGEND=1`) |
| Winter, oude versie, liggend en donker | `node tools/winter.cjs /tmp/fjord-test` |
| Balans (wie wint van wie) | zie `tools/test.mjs`, laatste blok |

## Bronnen opnieuw ophalen

Alles komt in `/tmp/fjord-dl`:

| Wat | Hoe |
|---|---|
| KayKit Adventurers | `git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0` → `/tmp/fjord-dl/kay` (map `addons/kaykit_character_pack_adventures`) |
| KayKit Medieval Hexagon | `git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 /tmp/fjord-dl/hex` |
| KayKit Dungeon (munten, kist) | sparse clone van `KayKit-Dungeon-Remastered-1.0` → `/tmp/fjord-dl/dung` |
| Langschip, raaf | Poly Pizza: `python3 -I tools/pizza.py <zoekterm>` toont licentie en maker; download `static.poly.pizza/<id>.glb` → `vikingboat.glb`, `raaf_p4puYPVor6.glb` |
| Modellen klein maken | `node tools/modellen.mjs` |
| Kleurenkaart (gras groener) | `python3 -I tools/atlas.py` |
| Geluiden | Freesound-ids in `assets/geluid/bronnen.json`; ophalen met `/root/apps/beleg/tools/haalgeluid.py`, knippen met `tools/geluiden.sh` |
| Icoon | `node tools/icoon.cjs` (lokale server nodig) |
| Assets-catalogus | `node tools/assets.mjs` → `assets.html` |

## Makers en licenties

| Wat | Bron | Maker | Licentie |
|---|---|---|---|
| Krijgers (Barbarian, Rogue, Rogue Hooded, Mage), bewegingen, bijl, schilden, pijl | [KayKit Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) | Kay Lousberg | CC0 |
| Eilandtegels, gebouwen (blauw en rood), bomen, rotsen, wolken, spullen | [KayKit Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) | Kay Lousberg | CC0 (gras in de kleurenkaart groener gemaakt) |
| Munten, kist | [KayKit Dungeon Remastered 1.0](https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0) | Kay Lousberg | CC0 |
| Langschip | [Viking Boat](https://poly.pizza/m/J7SCPiNoSy) | Quaternius | CC0 |
| Vikinghelm | [Viking Helmet](https://poly.pizza/m/apPuLbVJ4N5) | Michael Fuchs | CC BY 3.0 |
| Vlam, vuurgloed, rook | [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) | Kenney | CC0 |
| Raaf (met vleugelslag) | [Flying Raven](https://poly.pizza/m/p4puYPVor6) | Google Data Arts | CC BY 3.0 |
| Geluiden | Freesound, zie `assets/geluid/bronnen.json` (per geluid id, maker, licentie) | o.a. ReflektWave, SoundsLikeYukon, Kinoton, aidansamuel, craigsmith, klavo1985 (CC0); cetsoundcrew, Artninja, Hybrid_V, qubodup, juskiddink (CC BY) | CC0 / CC BY |
| Klik-, munt- en kraakgeluiden | Kenney RPG Audio, Impact Sounds | Kenney | CC0 |
| Iconen | [Lucide](https://lucide.dev) | Lucide-bijdragers | ISC |
| 3D | three.js r187, meshoptimizer | | MIT |

Kosten: €0 per maand (GitHub Pages, geen AI, geen server).
