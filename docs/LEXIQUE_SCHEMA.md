# Schéma des fichiers de lexique (`data/lex-*.js`)

Chaque fichier est un script autonome (pas de module) qui AJOUTE des entrées au lexique global :

```js
(function(){ var L = window.SUMER_LEXICON; if(!L) return;
  L.entries.push( /* objets */ );
  L.phrases.push( /* optionnel */ );
})();
```
Ne jamais définir `window.SUMER_LEXICON` (déjà créé par `data/lexicon.js`). Génère le fichier par script Python (`json.dumps(..., ensure_ascii=False)`), puis teste-le sous Node (`global.window=global; require('data/lexicon.js'); require('data/lex-xxx.js')`).

## Entrée
```
{ "id":"ki-ag2", "cls":"n|v|adj|adv|pron|dem|conj|prep|post|num|neg|int",
  "sux":"…translittération ePSD2 normalisée (š ĝ ḫ, indices ₂ ₃ …)",
  "cun":"…signes Unicode U+12000–U+1254F UNIQUEMENT, construits par script depuis les noms Unicode",
  "fr":["lemme principal","synonyme"…]   // infinitif pour les verbes, masculin singulier pour adj ; plusieurs mots permis ("grand prêtre", "le long de", "se promener")
  "att":"att|recon",   // att = attesté tel quel (ePSD2/corpus) ; recon = reconstruit/approché (sera signalé à l'utilisateur)
  "note":"remarque courte en français (facultative)" }
```
### Noms (`n`)
`anim` (true = humain/divin → pluriel -ene, ergatif…), `g` ("m"|"f" genre du 1er lemme français), `frPl` (si pluriel irrégulier).
### Adjectifs (`adj`)
`frF` (féminin), `frPl`/`frFPl` si irréguliers.
### Verbes (`v`)
- `sux`: forme de citation ; `stemH` (hamṭu) et `stemM` (marû) translittérés (ex. `ĝen`/`du`).
- `cun`: signe du radical hamṭu ; `cunM` si le signe du marû diffère.
- `trans`: true/false.
- **Verbes composés** (très fréquents en sumérien : « aimer » = *ki … ág*, « décider » = *di … kud*) : `comp`: [{"sux":"ki","cun":"𒆠"}] = éléments nominaux placés juste avant la chaîne verbale (plusieurs possibles), `stemH/stemM` = radical verbal seul (ex. `ĝá`…). `sux`/`cun` de l'entrée = le composé complet.
- `objCase`: cas que prend le COD/complément principal du verbe français : `"abs"` (défaut), `"dat"`, `"loc"` (-a), `"loc1"` (-e, locatif-terminatif), `"term"`, `"com"`, `"abl"`. `subjCase`: `"erg"` (défaut si trans), `"abs"`, `"dat"` (expérienceur).
- `inf`: `"masdar"` = forme nominalisée utilisée quand le verbe est complément d'un autre verbe (ex. « aimer *marcher* »), sinon on utilise stemM + `-a`.
- `refl`: true si le lemme français est pronominal (écrire `fr:["se promener"]`; le moteur gère me/te/se/nous/vous).
- Français : `frAux` ("avoir"|"être"), `frPP` (participe passé), et POUR LES VERBES IRRÉGULIERS `frPres` (je tu il nous vous ils), `frFut` (6 formes), `frImpf` (6), `frForms` (toute autre forme à reconnaître : participes féminins/pluriels, subjonctif courant, impératif). Les verbes réguliers en -er/-ir(-issons)/-re n'ont pas besoin de formes.
### Prépositions/postpositions (`prep`)
`fr` peut être multi-mots (« le long de », « au milieu de », « à cause de »). `case`: `"erg|abs|gen|dat|loc|loc1|term|abl|com|equ"` (suffixe de cas sumérien sur le groupe nominal) ou `"pre"` (mot placé avant), `"post"` (mot placé après, ex. `ugu`, `ša₃`). `sux` donne la forme si mot indépendant.
### Adverbes (`adv`)
`pos`: `"verb"` (juste avant le verbe), `"clause"` (début de proposition, ex. temporels), `"adj"` (avant un adjectif, ex. « très » = *šeg₁₂*… vérifie !).
### Pronoms/démonstratifs/interrogatifs/conjonctions/négation : comme décrit dans les entrées existantes de `data/lexicon.js` (consulte-les).

## Règles d'or (honnêteté scientifique)
1. **Aucune invention.** Un mot n'entre que s'il est attesté (ePSD2, corpus ORACC, Jagersma/Edzard/Thomsen, Attinger, ETCSL) ; sinon `att:"recon"` avec une note explicite, ou on l'omet.
2. Chaque caractère de `cun` est vérifié par script (`unicodedata.lookup("CUNEIFORM SIGN …")`, Python 3.9 = Unicode 13). Compose les graphies à partir des noms de signes. Si un signe n'existe pas en Unicode 13, omet l'entrée ou indique-le en note et utilise une graphie syllabique valide.
3. Pas de doublon d'`id` ni de `sux`+`fr[0]` avec `data/lexicon.js`, `data/lexicon-extra.js` ni les autres fichiers `data/lex-*.js` (lis-les d'abord). Préfixe tes ids par le préfixe de ton fichier pour éviter les collisions.
4. Les synonymes français utiles vont dans `fr` (« aimer », « chérir »…), le premier = traduction préférée.
5. Les mots modernes sans équivalent : ne pas inventer ; proposer un équivalent attesté proche avec `att:"recon"`.
