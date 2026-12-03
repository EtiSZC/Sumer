// Test rapide du moteur : node tests/run.js
global.window = global; require('../data/lexicon.js'); require('../data/lexicon-extra.js'); for (const f of require('fs').readdirSync(__dirname+'/../data').filter(f=>/^lex-.*\.js$/.test(f))) require('../data/'+f); require('../js/engine.js'); require('../js/fr2sux.js');
const E = global.SumerEngine; console.log(E.stats);
const fr = ['Le roi est grand','Je mange le pain','La maison du roi','Le roi a donné un cheval à son fils','Bonjour','Mon frère va au temple','Le roi ne mange pas','Les rois boivent de l\'eau','J\'ai un frère','Gilgamesh est roi'];
for (const t of fr) { const r = E.translate(t,'fr-sux'); console.log(t,'\n  ->',r.cuneiform,'|',r.translit,'|',r.pron); }
const sx = ['lugal gal-am3','e2 lugal-la','dumu-ĝu10 e2-a i3-ĝen','lugal-e e2 mu-un-du3'];
for (const t of sx) { const r = E.translate(t,'sux-fr'); console.log(t,'\n  ->',r.french); }

// aller-retour FR -> SUX -> FR
for (const t of ['Le roi est grand','Mon frère va au temple','Le roi a donné un cheval à son fils','La maison du roi']) { const a=E.translate(t,'fr-sux'); console.log('RT',t,'=>',a.translit,'=>',E.translate(a.translit,'sux-fr').french, '|', E.translate(a.cuneiform,'sux-fr').french); }
console.log(E.translate('𒈗𒂍','sux-fr').french);
