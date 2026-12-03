global.window = global; require('../data/lexicon.js'); require('../data/lexicon-extra.js');
for (const f of require('fs').readdirSync(__dirname + '/../data').filter(f => /^lex-.*\.js$/.test(f))) require('../data/' + f);
require('../js/engine.js'); require('../js/fr2sux.js');
const E = global.SumerEngine; console.log(E.stats);
const qs = process.argv.slice(2).length ? process.argv.slice(2) : ["J'aime me promener le long du fleuve", "Je t'aime", "Le roi aime son peuple", "Elle écoute les paroles du roi", "Nous allons voir le fleuve"];
for (const t of qs) { const r = E.translate(t, 'fr-sux'); console.log('\n' + t + '\n  ' + r.cuneiform + '\n  ' + r.translit + '\n  ' + (r.notes || []).join(' | ')); }
