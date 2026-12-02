# Notes linguistiques : le sumérien simplifié de l'application

## Langue visée
Sumérien classique, état néo-sumérien (Gudéa de Lagaš, Ur III, vers 2100-2000 av. J.-C.), normalisé à la manière de l'ePSD2. Le sumérien est un isolat (aucune parenté démontrée), agglutinant et à alignement ergatif. Aucune prononciation n'est directement attestée : la translittération est une convention savante.

## Grammaire utilisée par l'application
- **Ordre des mots** : sujet - objet - verbe (SOV). Le verbe est en fin de proposition ; le déterminant et l'adjectif suivent le nom (`lugal gal` « grand roi »).
- **Groupe nominal** : nom + adjectif + génitif + possessif + pluriel + postposition. Les suffixes se placent à la fin du groupe entier (« les marqueurs de cas s'attachent au dernier mot »).
- **Cas / postpositions**
  - ergatif `-e` (agent du verbe transitif) ; absolutif non marqué (sujet intransitif, objet)
  - génitif `-ak` (`lugal-ak` > `lugal-la`, devant voyelle `lugal-la-ke₄`)
  - datif `-ra` (animés) ; locatif `-a` ; locatif-terminatif `-e`
  - terminatif `-šè` (« vers, pour ») ; ablatif `-ta` ; comitatif `-da` ; équatif `-gin₇` (« comme »)
- **Nombre** : pluriel des animés `-ene` (`lugal-ene`) ; pluriel collectif ou inanimé par réduplication ou `-ḫi-a` ; le nom reste souvent au singulier après un nombre.
- **Animé / inanimé** : les noms animés (humains, dieux) prennent `-ene`, `-ra`, le possessif `-a-ni` ; les inanimés prennent `-bi`.
- **Possessifs** (suffixes) : `-ĝu₁₀` (1sg), `-zu` (2sg), `-a-ni` (3sg animé), `-bi` (3sg inanimé), `-me` (1pl), `-zu-ne-ne` (2pl), `-a-ne-ne` (3pl).
- **Pronoms indépendants** : `ĝe₂₆`, `za-e`, `e-ne`, `me-en-dè-en`, `me-en-zé-en`, `e-ne-ne`.
- **Copule** : enclitique `-am₃` (3sg) ; `-me-en` (1sg/2sg), `-me-eš` (3pl). Dans l'application, le verbe `me` est utilisé pour « être ».
- **Chaîne verbale** (schématique, de gauche à droite) :
  préfixe modal ou de conjugaison (`ḫe₂-`, `nu-`, `na-`, `i₃-`, `mu-`, `ba-`, `al-`) - ventif `-mu-` - préfixes de cas dimensionnels (`-na-` datif, `-da-` comitatif, `-ši-` terminatif, `-ni-` locatif) - préfixe pronominal (`-n-`, `-b-`) - **base verbale** - suffixes (`-en` 1sg/2sg, `-e` 3sg marû, `-eš` 3pl, `-ed` futur / non-fini).
- **Aspect** : les verbes ont deux bases, le **ḫamṭu** (action accomplie, ex. `dug4`) et le **marû** (action en cours ou future, ex. `e`). Le lexique donne `stemH` / `stemM` : `dug4`/`e`, `ĝen`/`du`, `tum₂`/`de₆`, `gub`/`gub`.
- **Adjectifs** : verbes d'état, placés après le nom (`lugal gal`).

## Conventions de translittération
- Digrammes remplacés par `š` (sh), `ĝ` (ng vélaire), `ḫ` (kh), `ṣ`.
- Indices `₂ ₃ ₄…` distinguent les homophones (`du₃`, `dug₄` écrit `dug4` en ASCII). `ĝe₂₆` = ĝe26.
- Le trait d'union sépare les morphèmes d'un mot ; les suffixes commencent par `-` ; les verbes composés sont notés avec une espace (`šu ti`).
- Les signes cunéiformes sont ceux du bloc Unicode *Cuneiform* (U+12000-U+123FF, nombres U+12400-U+1247F). Les noms Unicode ne correspondent pas toujours aux noms usuels des sumérologues (par exemple `LU` = `udu`, `BI` = `kaš`).
- Les formes cunéiformes sont des écritures normalisées (liste de signes standard) : les graphies d'époque varient selon les scribes et les périodes.

## Limites honnêtes
- Le sumérien est une langue morte, isolée, connue par des textes écrits seulement ; le sens et la grammaire de nombreux éléments (préfixes verbaux, rôle exact de chaque marqueur) sont toujours discutés.
- La traduction est **approximative** : le lexique est limité (quelques centaines d'entrées), l'application ne gère qu'un sous-ensemble simplifié de la morphologie verbale et ne distingue pas les registres.
- Les concepts modernes (« ordinateur », « merci », « comment vas-tu ? ») n'ont pas d'équivalent attesté : les phrases correspondantes sont des **reconstructions plausibles**, signalées comme telles dans le lexique.
- Les valeurs de certains signes (`du₃`, `ĝál`, `gin₇`, `sig₅`) sont à vérifier ; elles sont signalées dans les notes des entrées.
- Aucune garantie d'exactitude scientifique : ne pas utiliser pour des travaux académiques sans recourir aux sources ci-dessous.

## Sources
- *Electronic Pennsylvania Sumerian Dictionary / ePSD2* (Oracc), pour les lemmes et les normalisations.
- Thomsen, M.-L., *The Sumerian Language*, Akademisk Forlag, Copenhague, 1984 (2e éd. 1987).
- Jagersma, B., *A Descriptive Grammar of Sumerian*, thèse, Université de Leyde, 2010.
- Edzard, D. O., *Sumerian Grammar*, Brill, 2003.
- Standard Unicode, bloc *Cuneiform* (U+12000-U+123FF) et *Cuneiform Numbers and Punctuation* (U+12400-U+1247F).
