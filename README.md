# Sumer — Traducteur Français ⇄ Sumérien (PWA)

Application web progressive, mobile-first et utilisable hors-ligne, qui traduit (de façon approximative et pédagogique) du **français vers le sumérien** — en **cunéiforme** et en **phonétique** — et inversement. Le français peut être **écrit ou dicté à la voix**.

**Application :** https://etiszc.github.io/Sumer/

## Fonctions
- Français → sumérien : cunéiforme Unicode, translittération savante, prononciation à la française, API, analyse mot à mot.
- Sumérien → français : saisie en translittération (`lugal-e e2 mu-un-du3`) ou en signes cunéiformes (`𒈗𒂍`), clavier de caractères spéciaux (š ĝ ḫ ₂ …).
- Dictée vocale (Web Speech API, fr-FR), lecture de la prononciation, copie, historique.
- Installable (PWA), 100 % hors-ligne après la première visite, police cunéiforme embarquée (Noto Sans Cuneiform, OFL).
- Zéro dépendance, zéro build : HTML/CSS/JS purs.

## Limites (à lire)
Le sumérien est une langue éteinte et isolat. Le lexique (≈ 1 160 entrées et 131 expressions, tirées en grande partie d'ePSD2 et d'OGSL) reste partiel ; les phrases modernes sont reconstruites et la chaîne verbale est simplifiée. Voir [docs/LINGUISTIQUE.md](docs/LINGUISTIQUE.md). Un mot absent du lexique n'est **pas** transcrit phonétiquement : il reste visible entre ⟨ ⟩. Seuls les noms propres inconnus sont épelés. Les formes reconstruites sont marquées « ≈ ».

## Documentation
- [docs/METHODE.md](docs/METHODE.md) — comment ce projet a été conçu et réalisé.
- [docs/LINGUISTIQUE.md](docs/LINGUISTIQUE.md) — grammaire et conventions.

## Développement
```
python3 -m http.server 8000   # puis http://localhost:8000
node tests/run.js             # test rapide du moteur
```
Paramètres d'URL : `?q=texte&d=fr-sux|sux-fr`, `?dictate=1`.
