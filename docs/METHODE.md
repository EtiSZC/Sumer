# Comment ce projet a été réalisé

Demande : une PWA professionnelle, responsive, traduisant français ⇄ sumérien (cunéiforme + phonétique), avec dictée vocale, publiée sur GitHub Pages — le tout sans intervention de l'utilisateur. Décisions prises de façon autonome.

## 1. Cadrage et décisions d'architecture
- **Pas de serveur, pas d'API de traduction** : aucune API ne traduit le sumérien de façon fiable, et l'app doit marcher hors-ligne. → un **moteur à règles + lexique curaté**, exécuté dans le navigateur.
- **Zéro build, zéro dépendance** : HTML/CSS/JS purs ⇒ déploiement trivial sur GitHub Pages, aucune chaîne de compilation à maintenir.
- **PWA** : manifest, service worker (stale-while-revalidate), icônes any + maskable, installable.
- **Dictée** : Web Speech API (`SpeechRecognition`, fr-FR) avec dégradation élégante si non supportée.
- **Cunéiforme** : caractères Unicode (U+12000…) + police Noto Sans Cuneiform embarquée (sinon rendu en « tofu » sur mobile).

## 2. Répartition en équipe d'agents spécialisés
| Rôle | Livrables |
|---|---|
| **Sumérologue / linguiste** (sous-agent) | `data/lexicon.js` (noms, verbes avec radicaux hamṭu/marû, adjectifs, pronoms, nombres, expressions) et `docs/LINGUISTIQUE.md`. Signes cunéiformes construits **par script à partir des noms Unicode** (pas de saisie « de mémoire »), entrées incertaines écartées plutôt qu'inventées. |
| **Directeur artistique / UI mobile** (sous-agent) | `css/styles.css` (thèmes sombre « lapis & or » et clair « parchemin », safe-areas, cibles tactiles ≥ 44 px, reduced-motion), icônes SVG/PNG, `manifest.webmanifest`, police. |
| **Ingénieur** (agent principal) | `index.html`, `js/engine.js` (moteur), `js/app.js`, `js/speech.js`, `sw.js`, tests, intégration, déploiement. |
Les agents travaillaient en parallèle avec une propriété de fichiers disjointe et un contrat de schéma (champs du lexique, classes CSS) défini à l'avance.

## 3. Le moteur de traduction
**FR → SUX** : tokenisation (élisions) → reconnaissance d'expressions figées → lemmatisation française (pluriels, féminins, conjugaisons régulières + irrégulières) → regroupement en groupes nominaux/prépositionnels → réordonnancement SOV → morphologie sumérienne (ergatif -e, génitif -ak, datif -ra, locatif -a, terminatif -šè, ablatif -ta, comitatif -da, équatif -gin₇, pluriel -ene / -ḫi-a, possessifs, copule -am₃/-me-en, chaîne verbale simplifiée hamṭu/marû avec suffixes de personne) → rendu cunéiforme (logogrammes du lexique + signes syllabiques pour la morphologie) et phonétique. « Avoir » est rendu par la tournure sumérienne réelle (possessif + ĝál « exister »). Les noms propres inconnus sont épelés avec un syllabaire de secours et signalés ; un mot commun absent du lexique reste entre ⟨ ⟩, jamais transcrit phonétiquement.
**SUX → FR** : lecture du cunéiforme (plus longue correspondance) ou de la translittération (normalisation sh→š, indices) → analyse morphologique (préfixes verbaux, radicaux, suffixes) → génération française (accords, passé composé/présent, prépositions).

## 4. Qualité et vérifications
- Chargement du lexique sous Node, unicité des ids, plage Unicode des signes.
- Jeu de phrases de test (`tests/run.js`) dans les deux sens ; corrections itératives (ex. collision d'homophones e₂/e, partitif, ergatif après pluriel).
- Rendu mobile vérifié par capture Chrome headless.

## 5. Limites assumées
Lexique d'environ 1 160 entrées (couverture encore partielle), grammaire simplifiée, certains signes marqués « à vérifier » dans les notes du lexique, phrases modernes reconstruites. L'outil est **pédagogique**, pas philologique.

## 6. Publication
Dépôt GitHub `Sumer`, branche `main`, GitHub Pages servi depuis la racine (`.nojekyll`).

## 7. Renforcement linguistique (2ᵉ itération)
Retour utilisateur : des mots connus en sumérien (« aimer » = *ki aĝ₂*) étaient transcrits phonétiquement.
- Cinq sous-agents sumérologues par domaine (`data/lex-*.js`, contrat : `docs/LEXIQUE_SCHEMA.md`), avec le glossaire **ePSD2** et la liste de signes **OGSL** quand ils y ont eu accès (le premier lot de verbes et une partie des formules reposent sur les connaissances du modèle, à vérifier).
- Moteur français → sumérien réécrit (`js/fr2sux.js`) : verbes composés, verbes pronominaux, infinitif complément, locutions, cas régis par le verbe.
- Signes corrigés après contrôle OGSL (-am₃, -gin₇, -še₃, kam, de₃…).
- Seconde vague d'extension et domaine « nature » interrompus par une limite d'usage : couverture à compléter. Aucun relecteur sumérologue humain n'a validé le lexique.
