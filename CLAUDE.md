# Fjordvuur — werkinstructie

Volg de standaard werkwijze in `/root/.claude/CLAUDE.md`. Aanvullend voor dit spel:

- **Wat het is:** eigen Vikingspel in het genre "basis bouwen en eilanden aanvallen" (Bob 18-12-2026: "Boom Beach maar met Vikings", als los spel naast Beleg). Geen namaak: eigen naam, hex-eilanden, raaf in plaats van een vuurpijl, godenkrachten, seizoenen, geen wachttijden of betaalde versnelling.
- **Versie:** bij elke wijziging die spelers merken bovenaan `src/versies.js` een versie toevoegen (semver, korte uitleg in gewone taal). `tools/versie.mjs` zet `?v=<versie>-<code>` in `index.html` en schrijft `versie.json`; draait vóór elke commit (`.git/hooks/pre-commit`, niet in git: na een verse clone `printf '#!/bin/sh\nnode tools/versie.mjs && git add index.html versie.json\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit`).
- **Updates:** de app kijkt bij openen, bij terugkomen en elk halfuur naar `versie.json`. Hoger nummer: oranje bolletje op de menuknop en "Nieuwe versie · bijwerken" in het menu en op het beginscherm. Nooit vanzelf herladen, niet midden in een strijd. Het spel staat in localStorage (`fjordvuur-spel`, `versie: 1`); bijwerken wist niets.
- **Testen voor live:** `node tools/test.mjs`, dan met lokale server op poort 8792 `node tools/speel.cjs` en `node tools/winter.cjs` (schermafbeeldingen in /tmp/fjord-test zelf bekijken: licht, donker, staand, liggend).
- **Balans:** `tools/test.mjs` speelt elk eiland door met een volledig leger (mag niet vastlopen) en het eerste eiland met het beginleger (moet winbaar zijn).
- **Beeld:** alleen echte modellen (KayKit, Quaternius, Poly Pizza) en echte geluiden (Freesound, Kenney). Eerst in `assets/catalogus.json` (`node tools/assets.mjs`, `assets.html`), dan in het spel. Bron, maker en licentie in README én in het Makers-scherm.
- **Bos en steengroeve zijn natuur** (Bob 19-12-2026): nooit bouwbaar; ze komen vanzelf met de mede-hal (`natuurAanvullen`), verbeteren = meer werklui, geen doelwit in een strijd. Buit ligt in hal, huizen en markt.
- **Zee:** de zee ligt op y = -0.13. Het water in de kusttegels wordt niet getekend (`tegelMat`, `zonderWater`), anders zie je randjes door de golven.
- **Teksten:** geen uitleg of meldingen in beeld tijdens het spelen zonder akkoord van Bob. Knoppen met plaatjes van echte modellen.
- **Publiceren:** push naar `main` → GitHub Pages. bobvindt.nl/fjordvuur/ gaat via de router in `/root/apps/bobvindt`.
