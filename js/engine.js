/* Sumer — moteur de traduction FR <-> SUX (règles + lexique). Voir docs/LINGUISTIQUE.md */
(function (root) {
  'use strict';
  const LEX = (root.SUMER_LEXICON || { entries: [], phrases: [], numbers: [] });

  /* ---------- utilitaires ---------- */
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const stripDigits = s => s.replace(/[₀-₉0-9]/g, '');
  const deacc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
  const subscript = s => s.replace(/([a-zšĝḫṣṭ])(\d+)/gi, (m, a, d) => a + d.split('').map(x => SUB[+x]).join(''));
  const normKey = s => stripDigits(s.toLowerCase().normalize('NFC'))
    .replace(/sh/g, 'š').replace(/ŋ|g~|ng(?![aeiou])/g, 'ĝ').replace(/j/g, 'ĝ').replace(/h/g, 'ḫ').replace(/ś/g, 'š');

  /* ---------- signes de la morphologie (vérifiés Unicode) ---------- */
  const S = { a: '𒀀', e: '𒂊', i3: '𒉌', u: '𒌋', u3: '𒅇', mu: '𒈬', nu: '𒉡', na: '𒈾', ra: '𒊏', ma: '𒈠', ne: '𒉈', ni: '𒉌',
    un: '𒌦', an: '𒀭', in: '𒅔', en: '𒂗', es: '𒌍', ka: '𒅗', la: '𒆷', sze: '𒂠', ta: '𒋫', da: '𒁕', gin: '𒁶', am3: '𒀀𒀭',
    am: '𒄠', me: '𒈨', gu: '𒈬', zu: '𒍪', bi: '𒁉', ke4: '𒆤', hi: '𒄭', de3: '𒉈', ze2: '𒍢', ga2: '𒂷', za: '𒍝' };
  // syllabaire de secours (translittération phonétique des noms propres)
  const SYL = { a: S.a, e: S.e, i: '𒄿', u: S.u, ba: '𒁀', bi: S.bi, bu: '𒁍', da: S.da, di: '𒁲', du: '𒁺', ga: '𒂵', gi: '𒄀', gu: '𒄖',
    ḫa: '𒄩', ḫi: '𒄭', ḫu: '𒄷', ka: S.ka, ki: '𒆠', ku: '𒆪', la: S.la, li: '𒇷', lu: '𒇻', ma: S.ma, me: S.me, mi: '𒈪', mu: S.mu,
    na: S.na, ne: S.ne, ni: S.ni, nu: S.nu, pa: '𒉺', ra: S.ra, ri: '𒊑', ru: '𒊒', sa: '𒊓', si: '𒋛', su: '𒋢', ša: '𒊭', še: '𒊺',
    ši: '𒅆', šu: '𒋗', ta: S.ta, te: '𒋼', ti: '𒋾', tu: '𒌅', za: S.za, zi: '𒍣', zu: S.zu, ĝa: S.ga2,
    ab: '𒀊', ad: '𒀜', al: '𒀠', am: S.am, an: S.an, en: S.en, ib: '𒅁', im: '𒅎', in: S.in, ir: '𒅕', il: '𒅋', un: S.un, ur: '𒌨', ud: '𒌓', um: '𒌝' };

  const PRON = {
    '1sg': ['ĝe26', S.ga2], '2sg': ['za-e', S.za + S.e], '3sg': ['e-ne', S.e + S.ne],
    '1pl': ['me-en-de3-en', S.me + S.en + S.de3 + S.en], '2pl': ['me-en-ze2-en', S.me + S.en + S.ze2 + S.en], '3pl': ['e-ne-ne', S.e + S.ne + S.ne] };
  const POSS = {
    '1sg': ['ĝu10', S.mu], '2sg': ['zu', S.zu], '3sg': ['a-ni', S.a + S.ni], '1pl': ['me', S.me],
    '2pl': ['zu-ne-ne', S.zu + S.ne + S.ne], '3pl': ['a-ne-ne', S.a + S.ne + S.ne] };

  /* ---------- phonétique ---------- */
  function pron(t) { // lecture « à la française » d'une translittération
    return stripDigits(t.toLowerCase().normalize('NFC')).replace(/\./g, '')
      .replace(/[áà]/g, 'a').replace(/[éè]/g, 'e').replace(/[íì]/g, 'i').replace(/[úù]/g, 'u')
      .replace(/ĝ/g, 'ng').replace(/š/g, 'ch').replace(/ḫ/g, 'kh').replace(/ṣ/g, 's').replace(/ṭ/g, 't')
      .replace(/u/g, 'ou').replace(/e/g, 'é')
      // orthographe que lit correctement une voix française
      .replace(/(?<!n)g(?=[éi])/g, 'gu')                       // gi -> gui (g dur)
      .replace(/ng(?=[éi])/g, 'ngu')
      .replace(/(a|é|i|ou)(n|m)(?=$|[\s-])/g, '$1$2$2e')      // an -> anne (pas de voyelle nasale)
      .replace(/g(?=$|[\s-])/g, 'gue')                         // sig -> sigue (sinon épelé comme un sigle)
      .replace(/([bdfhklprstvz])(?=$|[\s-])/g, '$1e');         // toute consonne finale est prononcée
  }
  function ipa(t) {
    return '/' + stripDigits(t.toLowerCase()).replace(/-/g, '').replace(/ĝ/g, 'ŋ').replace(/š/g, 'ʃ').replace(/ḫ/g, 'x')
      .replace(/ṣ/g, 's').replace(/ṭ/g, 't').replace(/y/g, 'j') + '/';
  }

  /* ---------- index du lexique ---------- */
  const entries = LEX.entries || [];
  const byFr = new Map();            // forme française -> [{e, f}]
  const bySux = new Map();           // clé normalisée -> [entry]
  const byStem = new Map(); const bySuxD = new Map(); const byStemD = new Map();
  const dkey = s => s.toLowerCase().normalize('NFC').replace(/[₀-₉]/g, c => SUB.indexOf(c)).replace(/sh/g, 'š').replace(/j/g, 'ĝ').replace(/h/g, 'ḫ').replace(/ś/g, 'š').replace(/([aeiu])1(?!\d)/g, '$1');          // radical verbal -> [{e, asp}]
  const byCun = new Map();           // cunéiforme -> [entry]
  function add(map, k, v) { if (!k) return; (map.get(k) || map.set(k, []).get(k)).push(v); }

  const IRR = { // personnes: je tu il nous vous ils
    'être': { p: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], f: ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'], i: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'], pp: 'été' },
    'avoir': { p: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], f: ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'], i: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'], pp: 'eu' },
    'aller': { p: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], f: ['irai', 'iras', 'ira', 'irons', 'irez', 'iront'], pp: 'allé' },
    'faire': { p: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], f: ['ferai', 'feras', 'fera', 'ferons', 'ferez', 'feront'], pp: 'fait' },
    'dire': { p: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], f: ['dirai', 'diras', 'dira', 'dirons', 'direz', 'diront'], pp: 'dit' },
    'venir': { p: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], f: ['viendrai', 'viendras', 'viendra', 'viendrons', 'viendrez', 'viendront'], pp: 'venu', aux: 'être' },
    'voir': { p: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], f: ['verrai', 'verras', 'verra', 'verrons', 'verrez', 'verront'], pp: 'vu' },
    'prendre': { p: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], f: ['prendrai', 'prendras', 'prendra', 'prendrons', 'prendrez', 'prendront'], pp: 'pris' },
    'pouvoir': { p: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], f: ['pourrai', 'pourras', 'pourra', 'pourrons', 'pourrez', 'pourront'], pp: 'pu' },
    'vouloir': { p: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], f: ['voudrai', 'voudras', 'voudra', 'voudrons', 'voudrez', 'voudront'], pp: 'voulu' },
    'savoir': { p: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], f: ['saurai', 'sauras', 'saura', 'saurons', 'saurez', 'sauront'], pp: 'su' },
    'lire': { p: ['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], f: ['lirai', 'liras', 'lira', 'lirons', 'lirez', 'liront'], i: ['lisais', 'lisais', 'lisait', 'lisions', 'lisiez', 'lisaient'], pp: 'lu' },
    'donner': null };
  const PERS = ['1sg', '2sg', '3sg', '1pl', '2pl', '3pl'];

  function frConj(inf, tense, pi, e) { // tense: pres|fut|impf|pp
    const irr = IRR[inf] || (e && e.frPres ? { p: e.frPres, f: e.frFut, pp: e.frPP } : null);
    if (irr) {
      if (tense === 'pp') return irr.pp || (e && e.frPP) || inf;
      if (tense === 'pres' && irr.p) return irr.p[pi];
      if (tense === 'fut' && irr.f) return irr.f[pi];
      if (tense === 'impf' && irr.i) return irr.i[pi];
    }
    let st, g;
    if (/er$/.test(inf)) { st = inf.slice(0, -2); g = 1; } else if (/ir$/.test(inf)) { st = inf.slice(0, -2); g = 2; } else if (/re$/.test(inf)) { st = inf.slice(0, -2); g = 3; } else return inf;
    if (/uire$/.test(inf)) { const u = inf.slice(0, -2); if (tense === 'pp') return u + 't'; if (tense === 'pres') return u + ['s', 's', 't', 'sons', 'sez', 'sent'][pi]; if (tense === 'impf') return u + ['sais', 'sais', 'sait', 'sions', 'siez', 'saient'][pi]; }
    if (g === 1 && tense === 'pres' && [0, 1, 2, 5].includes(pi) && /e[mnv]$/.test(st)) st = st.slice(0, -2) + 'è' + st.slice(-1);
    if (tense === 'pp') return (e && e.frPP) || (g === 1 ? st + 'é' : g === 2 ? st + 'i' : st + 'u');
    if (tense === 'fut') return (g === 3 ? inf.slice(0, -1) : inf) + ['ai', 'as', 'a', 'ons', 'ez', 'ont'][pi];
    if (tense === 'impf') { const s2 = g === 2 ? st + 'iss' : st; return s2 + ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'][pi]; }
    const sfx = g === 1 ? ['e', 'es', 'e', 'ons', 'ez', 'ent'] : g === 2 ? ['is', 'is', 'it', 'issons', 'issez', 'issent'] : ['s', 's', '', 'ons', 'ez', 'ent'];
    return st + sfx[pi];
  }
  const vowelStart = w => /^[aeiouhéèêàâîïôûœ]/i.test(deacc(w)) && !/^h(é|[^aeiou])/.test(w) ? true : /^h[aeiou]/i.test(deacc(w));
  function pluralFr(w, e) {
    if (e && e.frPl) return e.frPl;
    if (/(s|x|z)$/.test(w)) return w; if (/al$/.test(w)) return w.slice(0, -2) + 'aux';
    if (/(eau|eu|au)$/.test(w)) return w + 'x'; return w + 's';
  }
  function adjForm(e, g, pl) {
    const m = e.fr[0]; let f = e.frF || (/e$/.test(m) ? m : m + 'e');
    let w = g === 'f' ? f : m;
    if (pl) { const ex = g === 'f' ? e.frFPl : e.frPl; w = ex || (/(s|x)$/.test(w) ? w : (/(al|eau)$/.test(w) ? w.replace(/al$/, 'aux').replace(/eau$/, 'eaux') : w + 's')); }
    return w;
  }

  const BUILTIN = [{ id: '_be', cls: 'v', builtin: 'be', fr: ['être'], sux: 'me', trans: false }, { id: '_have', cls: 'v', builtin: 'have', fr: ['avoir'], sux: 'ĝál', trans: false }];
  const SKIP_FR = new Set(['être', 'avoir']);
  for (const e of BUILTIN.concat(entries)) {
    if (!e.builtin && e.cls === 'v') { e.fr = e.fr.filter(x => !SKIP_FR.has(x)); if (!e.fr.length) continue; if (e.frForms && e.fr0skip) e.frForms = []; }
    const feats = [];
    (e.fr || []).forEach((lem, idx) => {
      const L = lem.toLowerCase();
      if (e.cls === 'n') { add(byFr, L, { e, pl: false }); add(byFr, pluralFr(L, idx === 0 ? e : null), { e, pl: true }); }
      else if (e.cls === 'adj') {
        for (const g of ['m', 'f']) for (const pl of [false, true]) add(byFr, adjForm({ ...e, fr: [L] }, g, pl), { e, pl, g });
        add(byFr, L, { e });
      }
      else if (e.cls === 'v') {
        const pi = [0, 1, 2, 3, 4, 5];
        for (const tn of ['pres', 'fut', 'impf']) for (const p of pi) add(byFr, frConj(L, tn, p, idx === 0 ? e : null), { e, tense: tn, p });
        add(byFr, frConj(L, 'pp', 0, idx === 0 ? e : null), { e, tense: 'pp' });
        add(byFr, L, { e, tense: 'inf' });
        if (!e.builtin && !IRR[L] && !(e.frPres)) (e.frForms || []).forEach(f => add(byFr, f.toLowerCase(), { e, tense: 'form' }));
        else if (e.frPres) { e.frPres.forEach((f, i) => add(byFr, f.toLowerCase(), { e, tense: 'pres', p: i })); (e.frFut || []).forEach((f, i) => add(byFr, f.toLowerCase(), { e, tense: 'fut', p: i })); }
      } else add(byFr, L, { e });
    });
    if (e.cls === 'v' && !e.builtin) { add(byStem, normKey(e.stemH || e.sux), { e, asp: 'H' }); add(byStemD, dkey(e.stemH || e.sux), { e, asp: 'H' }); if (e.stemM) { add(byStem, normKey(e.stemM), { e, asp: 'M' }); add(byStemD, dkey(e.stemM), { e, asp: 'M' }); } }
    if (!e.builtin) { add(bySux, normKey(e.sux), e); add(bySuxD, dkey(e.sux), e); }
    if (e.cun && !e.builtin) add(byCun, e.cun, e);
  }
  const PH = (LEX.phrases || []).map(p => ({ ...p, frs: (Array.isArray(p.fr) ? p.fr : [p.fr]).map(x => tokenize(x).join(' ')) }))
    .sort((a, b) => Math.max(...b.frs.map(x => x.length)) - Math.max(...a.frs.map(x => x.length)));
  const NUMS = LEX.numbers || [];

  /* ---------- fonctions mots-outils français ---------- */
  const DET = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'ce', 'cet', 'cette', 'ces']);
  const POSSF = { mon: '1sg', ma: '1sg', mes: '1sg', ton: '2sg', ta: '2sg', tes: '2sg', son: '3sg', sa: '3sg', ses: '3sg', notre: '1pl', nos: '1pl', votre: '2pl', vos: '2pl', leur: '3pl', leurs: '3pl' };
  const SUBJ = { je: '1sg', j: '1sg', tu: '2sg', il: '3sg', elle: '3sg', on: '3sg', nous: '1pl', vous: '2pl', ils: '3pl', elles: '3pl' };
  const TONIC = { moi: '1sg', toi: '2sg', lui: '3sg', eux: '3pl', elles: '3pl' };
  const PREP = { 'à': 'a', 'au': 'a', 'aux': 'a', 'dans': 'in', 'en': 'in', 'sur': 'in', 'chez': 'in', 'vers': 'to', 'pour': 'to', 'jusqu': 'to', 'avec': 'with', 'depuis': 'from', 'par': 'from', 'comme': 'like', 'de': 'de', 'du': 'de', 'des': 'de', 'd': 'de' };
  const CASE = { // clé -> [suffixe, cunéiforme, libellé]
    erg: ['e', S.e, 'ergatif (sujet agent)'], dat: ['ra', S.ra, 'datif « à »'], loc: ['a', S.a, 'locatif « dans, à »'], term: ['šè', S.sze, 'terminatif « vers, pour »'],
    abl: ['ta', S.ta, 'ablatif « depuis, par »'], com: ['da', S.da, 'comitatif « avec »'], equ: ['gin7', S.gin, 'équatif « comme »'], gen: ['ak', '', 'génitif « de »'] };
  const FR_CASE_WORD = { dat: 'à', loc: 'dans', term: 'vers', abl: 'depuis', com: 'avec', equ: 'comme', gen: 'de' };
  const NEG = new Set(['ne', 'n', 'pas', 'jamais', 'plus', 'point']);
  const CONJ = new Set(['et', 'ou', 'mais']);

  function tokenize(s) {
    return s.toLowerCase().replace(/[’`]/g, "'").replace(/\b(qu|jusqu|lorsqu|puisqu)'/g, '$1 ')
      .replace(/\b([ldjmtscn])'(?=\S)/g, '$1 ').replace(/[.,;:!?«»"()…]/g, ' $& ').split(/\s+/).filter(Boolean);
  }
  const isP = t => /^[.,;:!?«»"()…]$/.test(t);

  /* ---------- construction d'un mot sumérien ---------- */
  // un mot = liste de morphèmes {t: translit, c: cunéiforme}
  const M = (t, c) => ({ t, c });
  const wordT = w => renderWord(w);
  const wordC = w => w.map(m => m.c).join('');
  const lastVowel = t => /[aeiu]\d*$/.test(t);
  function stemCun(e) { return e.cun || sylCun(e.sux); }
  function sylCun(t) { // écriture syllabique de secours
    const parts = stripDigits(t).split('-').filter(Boolean); let o = '';
    for (const p of parts) o += SYL[p] || (SYL[p.slice(0, 2)] || '') + (p.length > 2 ? '' : '');
    return o;
  }
  function spellName(fr) { // nom propre -> syllabes sumériennes approchées
    let s = deacc(fr.toLowerCase()).replace(/[^a-z]/g, '').replace(/ch/g, 'š').replace(/ph/g, 'f').replace(/ou/g, 'u').replace(/qu/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/f/g, 'p').replace(/v/g, 'b').replace(/w/g, 'u').replace(/x/g, 'ks').replace(/y/g, 'i').replace(/o/g, 'u').replace(/h/g, '').replace(/(.)\1+/g, '$1');
    const syl = []; const re = /([^aeiu]?)([aeiu])([^aeiu]?(?![aeiu]))?/g; let m;
    while ((m = re.exec(s))) syl.push(m[0]);
    const out = [], cun = [];
    for (let sy of syl) {
      const key = sy.replace(/š/g, 'š');
      if (SYL[key]) { out.push(key); cun.push(SYL[key]); continue; }
      const cv = key.replace(/[^aeiuš]$/, ''); // coda éventuelle
      if (SYL[cv]) { out.push(cv); cun.push(SYL[cv]); } else { out.push(key); }
    }
    return { t: out.join('-'), c: cun.join('') };
  }

  function renderWord(w) { return w.map((m, i) => i === 0 ? m.t : (m.t[0] === '-' ? m.t : '-' + m.t)).join('').replace(/--+/g, '-'); }

  /* ---------- Sumérien -> Français ---------- */
  const SUFFIX = [ // ordre de décapage depuis la droite
    ['-me-en-de3-en', 'cop1pl'], ['-me-en-ze2-en', 'cop2pl'], ['-me-eš', 'cop3pl'], ['-me-en', 'cop1sg'], ['-am3', 'cop3sg'], ['-am', 'cop3sg'],
    ['-ene', 'pl'], ['-ne-ne', 'pl'], ['-hi-a', 'plx'], ['-e-ne', 'pl'],
    ['-ke4', 'gen+erg'], ['-ka', 'gen+loc'], ['-la', 'gen'], ['-ra', 'dat'], ['-še3', 'term'], ['-še', 'term'], ['-ta', 'abl'], ['-da', 'com'], ['-gin7', 'equ'], ['-gin', 'equ'],
    ['-ĝu10', 'p1sg'], ['-mu', 'p1sg'], ['-ĝu', 'p1sg'], ['-zu-ne-ne', 'p2pl'], ['-zu', 'p2sg'], ['-a-ne-ne', 'p3pl'], ['-a-ni', 'p3sg'], ['-ani', 'p3sg'], ['-bi', 'p3sg'], ['-me', 'p1pl'],
    ['-e', 'erg'], ['-a', 'loc'] ];

  const SUFSIGN = { [S.e]: 'e', [S.a]: 'a', [S.ra]: 'ra', [S.sze]: 'še3', [S.ta]: 'ta', [S.da]: 'da', [S.la]: 'la', [S.ni]: 'ni', [S.mu]: 'mu', [S.zu]: 'zu', [S.en]: 'en' };
  function readInput(text) {
    // cunéiforme -> translittération si possible
    if (/[\u{12000}-\u{123FF}]/u.test(text)) {
      const out = [];
      for (const word of text.trim().split(/\s+/)) {
        const sy = []; const cps = [...word.replace(/\u{12000}\u{1202D}/gu, '\u0001').replace(/\u{12076}/gu, '\u0002')];
        let start = 0;
        // chaîne verbale : préfixe i3 / mu / nu suivi d'un radical verbal
        const pre = { [S.i3]: 'i3', [S.mu]: 'mu', [S.nu]: 'nu' }[cps[0]];
        const vb1 = pre && cps.length > 1 && (byCun.get(cps[1]) || []).find(e => e.cls === 'v' && !(e.comp || []).length);
        if (vb1) { sy.push(pre, vb1.sux); start = 2; }
        for (let i = start; i < cps.length;) {
          let matched = false;
          if (cps[i] === '\u0001' || cps[i] === '\u0002') { sy.push(cps[i] === '\u0001' ? 'am3' : 'gin7'); i++; continue; }
          for (let L = Math.min(cps.length - i, 6); L >= 1 && !matched; L--) {
            const sub = cps.slice(i, i + L).join('');
            if (L === 1 && i > 0 && SUFSIGN[sub]) { sy.push(SUFSIGN[sub]); i++; matched = true; break; }
            const es = byCun.get(sub);
            if (es) { const pe = es.slice().sort((a, b) => (a.cls === 'n' ? 0 : a.cls === 'v' ? 2 : 1) - (b.cls === 'n' ? 0 : b.cls === 'v' ? 2 : 1))[0]; sy.push(pe.sux.replace(/^-+|-+$/g, '').toLowerCase()); i += L; matched = true; }
          }
          if (!matched) { const sylEntry = Object.entries(SYL).find(([, v]) => v === cps[i]); sy.push(sylEntry ? sylEntry[0] : '?'); i++; }
        }
        out.push(sy.join('-'));
      }
      return out.join(' ');
    }
    return text;
  }

  const VPRE = new Set(['i', 'mu', 'ba', 'bi', 'nu', 'ib', 'al', 'ḫa', 'ḫe', 'ga', 'na', 'ša', 'u', 'in', 'im', 'ni', 'ma', 'bara', 'nam', 'ša', 'ne']);
  const INFIX = new Set(['na', 'ra', 'ma', 'ne', 'ni', 'ba', 'bi', 'da', 'ta', 'še', 'un', 'in', 'an', 'n', 'b', 'e', 'ne', 'ni', 'mu', 'ta', 'ši', 'im', 'ib', 'ib', 'i', 'a']);
  const sdig = p => p.replace(/\d+/g, '');
  const lookup = (map, mapD, k) => { const d = dkey(k); return (mapD.get(d) || []).concat(map.get(normKey(k)) || []); };
  function analyseSumWord(word) {
    const raw = word.replace(/[.,;:!?]/g, '');
    const parts = raw.split('-').filter(Boolean);
    const whole = lookup(bySux, bySuxD, parts.join(''));
    // verbe : préfixe verbal + (infixes) + radical (+ suffixes)
    if (parts.length > 1 && VPRE.has(normKey(parts[0]))) {
      for (let idx = parts.length - 1; idx >= 1; idx--) {
        const st = lookup(byStem, byStemD, parts[idx]); if (!st.length) continue;
        const pre = parts.slice(0, idx).map(normKey), post = parts.slice(idx + 1).map(normKey);
        if (!pre.slice(1).every(x => INFIX.has(x))) continue;
        const neg = pre[0] === 'nu'; const dat = pre.slice(1).find(x => ['na', 'ra', 'ma', 'ne'].includes(x));
        const hasAgent = pre.slice(1).some(x => ['un', 'in', 'an', 'n'].includes(x));
        let person = '3sg', asp = st[0].asp; const sfx = post.join('-');
        if (sfx === 'en') person = '1sg|2sg'; else if (sfx === 'eš') person = '3pl'; else if (/^en-d[ea]\d*-en$/.test(sfx)) person = '1pl'; else if (/^en-z[ea]\d*-en$/.test(sfx)) person = '2pl'; else if (sfx === 'e') { asp = 'M'; } else if (sfx === 'ne' || sfx === 'ene') { person = '3pl'; asp = 'M'; } else if (sfx) continue;
        if (sfx === 'en' && !hasAgent && st[0].e.stemH === st[0].e.stemM) asp = 'M';
        const pickE = st.find(x => x.asp === asp) || st[0];
        return { k: 'verb', e: pickE.e, alts: st.map(x => x.e), asp, person, neg, dat, trans: !!pickE.e.trans || hasAgent, raw };
      }
    }
    // nom/adjectif + suffixes
    let rest = parts.slice(); const tags = [];
    const SF = SUFFIX.map(([s, t]) => [s.slice(1).split('-'), t]).sort((x, y) => y[0].length - x[0].length);
    const find = (ps) => lookup(bySux, bySuxD, ps.join('')).concat(lookup(bySux, bySuxD, ps.join('-')));
    for (let guard = 0; guard < 6 && rest.length; guard++) {
      if (find(rest).length && guard >= 0 && !(tags.length === 0 && false)) { /* base trouvée */ }
      let hit = null;
      if (lookup(bySux, bySuxD, rest.join('-')).length) break;
      for (const [sp, t] of SF) { if (rest.length > sp.length && sp.every((x, i) => normKey(rest[rest.length - sp.length + i]) === normKey(x))) { const base = rest.slice(0, rest.length - sp.length); const ok = find(base).length || (t.startsWith('gen') && find([...base.slice(0, -1), base[base.length - 1].replace(/[^aeiu]*$/, '')]).length) || SF.some(([s2]) => base.length > s2.length && s2.every((x, i) => normKey(base[base.length - s2.length + i]) === normKey(x))); if (ok) { hit = [sp, t]; break; } } }
      if (!hit) break; tags.unshift(hit[1]); rest = rest.slice(0, rest.length - hit[0].length);
    }
    let cands = find(rest);
    if (!cands.length && rest.length) { const l = rest[rest.length - 1]; // génitif après consonne: lugal-la -> lugal
      cands = find(rest.slice(0, -1).concat([l])); }
    if (!cands.length && tags.length && tags[0].startsWith('gen') && rest.length) cands = find(rest);
    const e = cands.filter(x => x.cls !== 'v')[0] || cands[0];
    if (e) return { k: e.cls === 'adj' ? 'adj' : e.cls === 'pron' ? 'pron' : e.cls === 'v' ? 'verb0' : 'noun', e, tags, raw };
    if (whole.length) return { k: 'noun', e: whole[0], tags: [], raw };
    return { k: 'unk', raw };
  }

  const FR_PERS = { '1sg': 'je', '2sg': 'tu', '3sg': 'il', '1pl': 'nous', '2pl': 'vous', '3pl': 'ils' };
  const FR_POSS = { p1sg: ['mon', 'ma', 'mes'], p2sg: ['ton', 'ta', 'tes'], p3sg: ['son', 'sa', 'ses'], p1pl: ['notre', 'notre', 'nos'], p2pl: ['votre', 'votre', 'vos'], p3pl: ['leur', 'leur', 'leurs'] };
  const MOTION_ETRE = new Set(['aller', 'venir', 'arriver', 'partir', 'monter', 'descendre', 'sortir', 'entrer', 'rester', 'tomber', 'naître', 'mourir']);

  function npFr(w, forceDef = true) {
    const e = w.e; const pl = w.tags.includes('pl') || w.tags.includes('plx');
    const poss = w.tags.find(t => /^p\d/.test(t));
    let lem = e.fr[0]; const g = e.g || 'm';
    let noun = e.cls === 'adj' ? adjForm(e, g, pl) : pl ? pluralFr(lem, e) : lem;
    let det = '';
    if (poss) det = FR_POSS[poss][pl ? 2 : (g === 'f' && !vowelStart(noun) ? 1 : 0)];
    else if (e.cls === 'n' && !/^[A-ZÀ-ÖØ-Þ]/.test(lem)) det = pl ? 'les' : vowelStart(noun) ? "l’" : (g === 'f' ? 'la' : 'le');
    return { text: det ? (det.endsWith('’') ? det + noun : det + ' ' + noun) : noun, noun, g, pl, e };
  }

  function suxToFr(text) {
    const src = readInput(text).trim();
    const words = src.split(/\s+/).filter(Boolean).map(analyseSumWord);
    const breakdown = []; const notes = [];
    const phr = (LEX.phrases || []).find(p => normKey(p.sux.replace(/-/g, '')) === normKey(src.replace(/[\s-]/g, '')));
    if (phr) return { dir: 'sux-fr', translit: subscript(src), french: Array.isArray(phr.fr) ? phr.fr[0] : phr.fr, breakdown: [{ src: phr.sux, sux: phr.sux, cun: phr.cun, gloss: phr.note || 'expression' }], notes: phr.note ? [phr.note] : [], cuneiform: phr.cun };
    // verbes composés : l'élément nominal précède la chaîne verbale (ki … aĝ₂)
    const ck = t => normKey(String(t).replace(/-/g, ''));
    for (let i = 0; i < words.length; i++) {
      const v = words[i]; if (v.k !== 'verb') continue;
      let best = null;
      for (const e of v.alts) {
        const comp = e.comp || []; if (!comp.length || comp.length > i) continue;
        if (comp.every((c, j) => ck(words[i - comp.length + j].raw) === ck(c.sux)) && (!best || comp.length > best.comp.length)) best = e;
      }
      if (best) { v.e = best; v.trans = best.trans !== false; v.raw = words.slice(i - best.comp.length, i + 1).map(x => x.raw).join(' '); words.splice(i - best.comp.length, best.comp.length); i -= best.comp.length; }
      else v.e = v.alts.find(e => !(e.comp || []).length && e === v.e) || v.alts.find(e => !(e.comp || []).length) || v.e;
    }
    const vIdx = words.findIndex(w => w.k === 'verb' || w.k === 'verb0');
    let subj = null, obj = null; const adj = []; const obl = []; const coord = [];
    const sentence = [];
    const nps = [];
    // regrouper adjectifs après leur nom, génitifs
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w.k === 'adj' && nps.length && !nps[nps.length - 1].gen && !(w.tags || []).some(t => t.startsWith('cop'))) { nps[nps.length - 1].adj.push(w); continue; }
      if (w.k === 'noun' || w.k === 'pron' || w.k === 'unk') nps.push({ w, adj: [], tags: w.tags || [] });
      else if (w.k === 'adj') nps.push({ w, adj: [], tags: w.tags || [], adjHead: true });
    }
    // génitifs: nom N1 + nom N2-ak
    const flat = [];
    for (let i = 0; i < nps.length; i++) {
      const c = nps[i];
      if (flat.length && c.tags.some(t => t.startsWith('gen')) && flat[flat.length - 1].tags.every(t => !t.startsWith('gen') )) { flat[flat.length - 1].gen = c; continue; }
      flat.push(c);
    }
    const render = (c) => {
      if (c.w.k === 'unk') return c.w.raw + '?';
      if (c.w.k === 'pron') return pronFr(c.w.e);
      const np = npFr({ e: c.w.e, tags: c.tags }); let t = np.text;
      c.adj.forEach(a => { t += ' ' + adjForm(a.e, np.g, np.pl); });
      if (c.gen) { const g = npFr({ e: c.gen.w.e, tags: c.gen.tags.filter(x => !x.startsWith('gen')) }); t += ' de ' + g.text.replace(/^le /, 'le ').replace(/^de le /, 'du ').replace(/^l’/, 'l’'); t = t.replace(' de le ', ' du ').replace(' de les ', ' des '); }
      return t;
    };
    const caseTag = c => c.tags.find(t => ['dat', 'term', 'abl', 'com', 'equ', 'loc', 'erg'].includes(t)) || (c.tags.find(t => t === 'gen+loc') ? 'loc' : c.tags.find(t => t === 'gen+erg') ? 'erg' : null);
    const copTag = c => c.tags.find(t => t.startsWith('cop'));

    let french = '';
    const vb = words[vIdx];
    const copIdx = flat.findIndex(copTag);
    if (copIdx >= 0 && !(words[vIdx] && words[vIdx].k === 'verb')) {
      const c = flat[copIdx]; const p = copTag(c).slice(3);
      const subjs = flat.filter((x, i) => i !== copIdx && !caseTag(x));
      const sj = subjs[0]; const plural = sj ? sj.tags.includes('pl') : /pl$/.test(p);
      const g = sj && sj.w.e.g || 'm';
      let pred;
      if (c.w.e.cls === 'adj') pred = adjForm(c.w.e, g, plural); else pred = render(c).replace(/^(le|la|l’|les) ?/, '');
      const be = sj ? (plural ? 'sont' : 'est') : { '1sg': 'suis', '2sg': 'es', '3sg': 'est', '1pl': 'sommes', '2pl': 'êtes', '3pl': 'sont' }[p];
      const subjTxt = sj ? render(sj) : ({ '1sg': 'je', '2sg': 'tu', '3sg': 'il', '1pl': 'nous', '2pl': 'vous', '3pl': 'ils' }[p]);
      french = subjTxt + ' ' + be + ' ' + pred;
      flat.forEach((x, i) => { const ct = caseTag(x); if (i !== copIdx && ct) french += ' ' + ({ dat: 'à', term: 'vers', abl: 'depuis', com: 'avec', equ: 'comme', loc: 'dans' }[ct] || '') + ' ' + render(x); });
      notes.push('Copule -am₃ : « est ».');
    } else if (vb && vb.k === 'verb') {
      const e = vb.e; const refl = /^(se |s')/.test(e.fr[0]); const parts = e.fr[0].replace(/^(se |s')/, '').split(' '); const inf = parts[0]; const rest = parts.slice(1).join(' ');
      const ergs = flat.filter(c => caseTag(c) === 'erg'); const abs = flat.filter(c => !caseTag(c));
      const twoAbs = vb.trans && !ergs.length && abs.length > 1;
      const subjC = twoAbs ? abs[0] : vb.trans ? (ergs[0] || null) : (abs[0] || null);
      const objC = twoAbs ? abs[1] : vb.trans ? abs[0] : null;
      const persons = vb.person.split('|'); const pers = persons[0];
      const pi = PERS.indexOf(subjC ? (subjC.tags.some(t => t === 'pl') ? '3pl' : '3sg') : pers);
      let vf;
      if (vb.asp === 'H') { const aux = (e.frAux === 'être' || IRR[inf] && IRR[inf].aux === 'être' || MOTION_ETRE.has(inf)) ? 'être' : 'avoir'; vf = frConj(aux, 'pres', pi) + ' ' + frConj(inf, 'pp', pi, e); }
      else vf = frConj(inf, 'pres', pi, e);
      if (rest) vf += ' ' + rest;
      if (refl) { const pro = ['me', 'te', 'se', 'nous', 'vous', 'se'][pi < 0 ? 2 : pi]; vf = (/^[aeiouéèêh]/.test(vf) && pro.length === 2 ? pro[0] + '’' : pro + ' ') + vf; }
      if (vb.neg) vf = /^[aeiouéèh]/.test(vf) ? "n’" + vf.replace(/ (\S+)$/, ' pas $1') : 'ne ' + vf.replace(/ (\S+)$/, ' pas $1');
      if (vb.neg && !/ pas /.test(vf)) vf = vf + ' pas'; // temps simple: ne V pas
      if (vb.neg && /^(n’|ne) \S+$/.test(vf)) vf = vf.replace(/^(n’|ne) (\S+)$/, '$1 $2 pas');
      const subjTxt = subjC ? render(subjC) : FR_PERS[pers];
      const sj = subjC ? subjTxt : FR_PERS[pers];
      const pre = /^(il|je)$/.test(sj) && /^[aeiouéèh]/.test(vf) ? (sj === 'je' ? "j’" : sj + ' ') : sj + ' ';
      french = (pre + vf).replace(/^j’ /, 'j’').replace(/ +/g, ' ');
      if (objC) french += ' ' + render(objC);
      const lost = flat.filter(c => c !== subjC && c !== objC && !['dat', 'term', 'abl', 'com', 'equ', 'loc'].includes(caseTag(c)));
      if (lost.length) notes.push('ATTENTION, traduction incomplète — non rendu dans la phrase : ' + lost.map(c => c.w.raw + ' (' + render(c) + ')').join(', ') + '.');
      flat.filter(c => c !== subjC && c !== objC && caseTag(c)).forEach(c => { const ct = caseTag(c); const w = { dat: 'à', term: 'vers', abl: 'depuis', com: 'avec', equ: 'comme', loc: 'dans' }[ct]; if (w) { let r = render(c); r = r.replace(/^le /, ct === 'dat' || ct === 'loc' ? 'le ' : 'le '); french += ' ' + (w === 'à' ? r.replace(/^le /, 'au ').replace(/^les /, 'aux ') && (r.startsWith('le ') ? 'au ' + r.slice(3) : r.startsWith('les ') ? 'aux ' + r.slice(4) : 'à ' + r) : w + ' ' + r); } });
      if (vb.asp === 'M') notes.push('Le marû est traduit par le présent ; il peut aussi exprimer le futur ou l’habituel.');
      else notes.push('Le hamṭu est traduit par le passé composé.');
      if (persons.length > 1) notes.push('La finale -en peut désigner « je » ou « tu » : « je » retenu par défaut.');
    } else {
      // énoncé nominal / copule
      const parts = [];
      flat.forEach(c => {
        const ct = copTag(c); const r = render(c);
        if (ct) { const p = ct.slice(3); parts.push((p === '3sg' ? 'c’est' : { '1sg': 'je suis', '2sg': 'tu es', '1pl': 'nous sommes', '2pl': 'vous êtes', '3pl': 'ils sont' }[p]) + ' ' + r.replace(/^(le|la|l’|les) ?/, m => m === 'l’' ? '' : m.trim() ? '' : '')); }
        else { const ct2 = caseTag(c); const w = { dat: 'à', term: 'vers', abl: 'depuis', com: 'avec', equ: 'comme', loc: 'dans', erg: '' }[ct2 || ''] || ''; parts.push((w ? w + ' ' : '') + r); }
      });
      french = parts.join(' ');
      words.filter(w => w.k === 'adj' && !flat.find(c => c.w === w) ).forEach(w => french += ' ' + w.e.fr[0]);
      // adjectifs prédicats
      words.forEach(w => { if (w.k === 'adj' && flat.find(c => c.w === w && c.adjHead)) { } });
    }
    french = french.replace(/\bde le\b/g, 'du').replace(/\bde les\b/g, 'des').replace(/\bà le\b/g, 'au').replace(/\bà les\b/g, 'aux').replace(/\bde l’/g, 'de l’').trim();
    if (!french) french = words.filter(w => w.e).map(w => w.e.fr[0]).join(' ');
    french = french.charAt(0).toUpperCase() + french.slice(1) + (french ? '.' : '');
    words.forEach(w => {
      if (w.k === 'unk') breakdown.push({ src: w.raw, sux: w.raw, cun: '', gloss: 'inconnu du lexique', unknown: true });
      else if (w.k === 'verb') breakdown.push({ src: w.raw, sux: subscript(w.raw), cun: w.e.cun || '', gloss: `${w.e.fr[0]} (${w.asp === 'H' ? 'hamṭu' : 'marû'}${w.neg ? ', négatif' : ''})` });
      else breakdown.push({ src: w.raw, sux: subscript(w.raw), cun: w.e.cun || '', gloss: w.e.fr.join(', ') + (w.tags && w.tags.length ? ' [' + w.tags.join(' ') + ']' : '') });
    });
    if (words.some(w => w.k === 'unk')) notes.push('Certains mots ne figurent pas au lexique.');
    return { dir: 'sux-fr', translit: subscript(src), cuneiform: '', french, breakdown, notes };
  }
  function pronFr(e) { return e.fr[0]; }

  /* ---------- API ---------- */
  function translate(text, dir) {
    text = (text || '').trim(); if (!text) return null;
    try {
      if (dir === 'sux-fr') { const r = suxToFr(text); return r; }
      return root.SumerFr2Sux.translate(text);
    } catch (err) { console.error(err); return { dir, error: true, notes: ['Une erreur est survenue lors de l’analyse.'], breakdown: [], translit: '', cuneiform: '', french: '' }; }
  }
  function detect(text) { // détecte le sens probable
    if (/[\u{12000}-\u{123FF}]/u.test(text)) return 'sux-fr';
    if (/[ĝšḫṣṭ₀-₉]|\b[a-z]+\d\b|-[a-z]/i.test(text) && !/[éèêàùçô]/i.test(text)) return 'sux-fr';
    return 'fr-sux';
  }
  root.SumerEngine = { _k: { S, SYL, PRON, POSS, IRR, PERS, frConj, pluralFr, adjForm, deacc, subscript, stripDigits, pron, ipa, M, wordC, renderWord, stemCun, sylCun, spellName, lastVowel, vowelStart, LEX, NUMS, normKey, dkey }, translate, detect, pron, ipa, stats: { entries: entries.length, phrases: PH.length }, SYL };
})(typeof window !== 'undefined' ? window : globalThis);
