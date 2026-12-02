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
    un: '𒌦', an: '𒀭', in: '𒅔', en: '𒂗', es: '𒌍', ka: '𒅗', la: '𒆷', sze: '𒂠', ta: '𒋫', da: '𒁕', gin: '𒄀',
    am: '𒄠', me: '𒈨', gu: '𒈬', zu: '𒍪', bi: '𒁉', ke4: '𒆤', hi: '𒄭', de3: '𒁲', ze2: '𒍢', ga2: '𒂷', za: '𒍝' };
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
    return stripDigits(t.toLowerCase()).replace(/\./g, '')
      .replace(/ĝ/g, 'ng').replace(/š/g, 'ch').replace(/ḫ/g, 'kh').replace(/ṣ/g, 's').replace(/ṭ/g, 't')
      .replace(/u/g, 'ou').replace(/e/g, 'é');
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

  /* ---------- Français -> Sumérien ---------- */
  function classify(tok, prev) {
    if (isP(tok)) return { k: 'punct', tok };
    if (/^\d+$/.test(tok)) return { k: 'num', tok, n: +tok };
    if (SUBJ[tok]) return { k: 'subj', tok, p: SUBJ[tok] };
    if (POSSF[tok]) return { k: 'poss', tok, p: POSSF[tok] };
    if (DET.has(tok)) return { k: 'det', tok, pl: tok === 'les' || tok === 'ces' };
    if (NEG.has(tok)) return { k: 'neg', tok };
    if (CONJ.has(tok)) return { k: 'conj', tok };
    const hits = byFr.get(tok) || byFr.get(deacc(tok));
    const nm = NUMS.find(n => deacc(n.fr) === deacc(tok));
    if (PREP[tok] && !(hits && hits.some(h => h.e.cls === 'v') && tok === 'en')) return { k: 'prep', tok, c: PREP[tok] };
    if (nm) return { k: 'numw', tok, n: nm };
    if (hits) {
      // priorité: si précédé d'un sujet/ne, préférer verbe ; si précédé d'un déterminant, préférer nom/adj
      const pick = (cl) => hits.filter(h => cl.includes(h.e.cls));
      let c;
      if (prev && (prev.k === 'det' || prev.k === 'poss')) c = pick(['n', 'adj']);
      else if (prev && (prev.k === 'subj' || prev.k === 'neg')) c = pick(['v']);
      if (!c || !c.length) c = hits;
      const h = c[0];
      return { k: h.e.cls === 'v' ? 'verb' : h.e.cls === 'adj' ? 'adj' : h.e.cls === 'n' ? 'noun' : 'word', tok, h, alts: hits };
    }
    return { k: 'unk', tok };
  }

  function frToSux(text) {
    const toks = tokenize(text);
    const notes = []; const breakdown = []; const sentences = [];
    // phrases figées sur toute la phrase
    const whole = toks.filter(t => !isP(t)).join(' ');
    const exact = PH.find(p => p.frs.includes(whole));
    if (exact) {
      return { words: [[M(exact.sux, exact.cun)]], cun: exact.cun, translit: exact.sux,
        breakdown: [{ src: text.trim(), sux: exact.sux, cun: exact.cun, gloss: exact.note || 'expression' }], notes: exact.note ? [exact.note] : [] };
    }
    // segmentation en propositions
    let clauses = [[]]; let punct = [];
    toks.forEach(t => { if (/^[.;!?]$/.test(t) || t === '…') { clauses.push([]); punct.push(t); } else if (!isP(t)) clauses[clauses.length - 1].push(t); });
    clauses = clauses.filter(c => c.length);
    const outWords = [];
    for (const cl of clauses) outWords.push(...translateClause(cl, breakdown, notes));
    if (/\?\s*$/.test(text)) notes.push('Question : le sumérien marque l’interrogation par le contexte ou le suffixe -a ; non rendu ici.');
    const translit = outWords.map(wordT).join(' ');
    return { words: outWords, translit, cun: outWords.map(wordC).join(' '), breakdown, notes: [...new Set(notes)] };
  }

  function translateClause(tokens, breakdown, notes) {
    // 1) phrases figées intra-propositionnelles
    const items = [];
    for (let i = 0; i < tokens.length;) {
      let hit = null;
      for (const p of PH) for (const f of p.frs) { const w = f.split(' '); if (w.length > 1 && w.length <= tokens.length - i && w.every((x, j) => x === tokens[i + j])) { hit = { p, n: w.length }; break; } if (hit) break; }
      if (hit) { items.push({ k: 'phrase', p: hit.p, tok: tokens.slice(i, i + hit.n).join(' ') }); i += hit.n; } else { items.push(classify(tokens[i], items[items.length - 1])); i++; }
    }
    // 2) conjugaisons composées (passé composé)
    for (let i = 0; i < items.length - 1; i++) {
      const a = items[i];
      if (a.k === 'verb' && ['avoir', 'être'].includes(a.h.e.fr[0]) && a.h.p !== undefined) {
        let j = i + 1; while (items[j] && (items[j].k === 'neg' || items[j].k === 'subj')) j++;
        const b = items[j];
        if (b && b.k === 'verb' && b.h.tense === 'pp') { b.h = { ...b.h, tense: 'past', p: a.h.p }; b.aux = a.tok; items.splice(i, 1); i--; }
        else if (b && b.k === 'verb' && b.alts) { const pp = b.alts.find(h => h.tense === 'pp'); if (pp) { b.h = { ...pp, tense: 'past', p: a.h.p }; items.splice(i, 1); i--; } }
      }
    }
    // 3) groupes nominaux et prépositionnels
    const subjP = items.find(x => x.k === 'subj');
    const neg = items.some(x => x.k === 'neg' && (x.tok === 'pas' || x.tok === 'jamais' || x.tok === 'plus' || x.tok === 'point'));
    const chunks = []; let cur = null; let pendingPrep = null;
    const flush = () => { if (cur) { if (!cur.head && cur.preAdj && cur.preAdj.length) { cur.head = cur.preAdj.pop(); cur.predAdj = true; } chunks.push(cur); cur = null; } };
    let verbIdx = items.findIndex(x => x.k === 'verb' && x.h.tense !== 'inf' || (x.k === 'verb'));
    for (let i = 0; i < items.length; i++) {
      const x = items[i], prev = items[i - 1], next = items[i + 1];
      if (x.k === 'phrase') { flush(); chunks.push({ type: 'phrase', x, case: pendingPrep }); pendingPrep = null; continue; }
      if (x.k === 'verb' && !(cur && !cur.head && false)) {
        if (cur && cur.pre && !cur.head) { /* déterminant devant un verbe: ignorer */ }
        flush(); chunks.push({ type: 'verb', x }); continue;
      }
      if (x.k === 'prep') {
        let c = x.c;
        const prevIsNoun = prev && (prev.k === 'noun' || prev.k === 'adj' || prev.k === 'word' || prev.k === 'unk');
        if (c === 'de' && prev && prev.k === 'verb') { continue; }
        if (c === 'de') { if ((x.tok === 'des') && !(prevIsNoun && next && ['noun', 'adj', 'det', 'poss'].includes(next.k))) { cur = cur || { type: 'np', pre: [] }; cur.pl = true; continue; }
          if (x.tok === 'du' && !prevIsNoun) { continue; } // partitif
          c = prevIsNoun ? 'gen' : 'abl'; }
        if (prevIsNoun && c !== 'gen' && cur && x.tok !== 'de') { /* PP attaché: nouvelle chunk */ }
        if (c === 'gen' && cur) { cur.genPending = true; pendingPrep = 'gen'; chunks.push(cur); cur = null; continue; }
        flush(); pendingPrep = c; continue;
      }
      if (x.k === 'conj') { flush(); chunks.push({ type: 'conj', x }); continue; }
      if (x.k === 'subj' || x.k === 'neg') continue;
      // éléments nominaux
      cur = cur || { type: 'np', pre: [], adj: [], case: pendingPrep }; if (!cur.case && pendingPrep) cur.case = pendingPrep; pendingPrep = null;
      if (x.k === 'det') { if (x.pl) cur.pl = true; cur.det = x.tok; }
      else if (x.k === 'poss') { cur.poss = x.p; if (/^(mes|tes|ses|nos|vos|leurs)$/.test(x.tok)) cur.pl = true; }
      else if (x.k === 'num' || x.k === 'numw') { cur.num = x; cur.pl = true; }
      else if (x.k === 'adj' && cur.head) cur.adj.push(x);
      else if (x.k === 'adj' && !cur.head) cur.preAdj = (cur.preAdj || []).concat(x);
      else if (x.k === 'noun' || x.k === 'word' || x.k === 'unk') { if (cur.head) { flush(); cur = { type: 'np', pre: [], adj: [], case: null }; } cur.head = x; if (x.h && x.h.pl) cur.pl = true; }
      else if (x.k === 'pron') { cur.head = x; }
    }
    flush();
    // propositions pronominales toniques: "avec moi" -> traités comme tokens inconnus; gérés via TONIC
    // 4) analyse de la structure
    const verbChunk = chunks.find(c => c.type === 'verb');
    const out = [];
    const gloss = (src, w, g) => breakdown.push({ src, sux: wordT(w), cun: wordC(w), gloss: g });

    // copule / avoir
    let verbEntry = verbChunk && verbChunk.x.h.e;
    const frInf = verbEntry ? verbEntry.fr[0] : null;
    const isBe = frInf === 'être', isHave = frInf === 'avoir';
    let person = subjP ? subjP.p : (verbChunk && verbChunk.x.h.p !== undefined && verbChunk.x.h.tense !== 'inf' ? PERS[verbChunk.x.h.p] : '3sg');
    // pronoms toniques / compléments
    chunks.forEach(c => { if (c.type === 'np' && !c.head && c.pre && false) return; });

    const npWords = (c) => { // construit les mots d'un GN (+ génitifs enchaînés)
      let words = [];
      const h = c.head; let headW;
      if (!h) return null;
      if (h.k === 'unk') { const n = spellName(h.tok); headW = [M(n.t, n.c)]; breakdown.push({ src: h.tok, sux: n.t, cun: n.c, gloss: 'mot inconnu — transcrit phonétiquement', unknown: true }); notes.push('« ' + h.tok + ' » n’est pas dans le lexique : transcrit phonétiquement.'); }
      else { headW = [M(h.h.e.sux, stemCun(h.h.e))]; if (c.predAdj) gloss(h.tok, headW, h.h.e.fr[0] + ' (adjectif prédicat)'); }
      words.push(headW);
      (c.preAdj || []).concat(c.adj || []).forEach(a => { const w = [M(a.h.e.sux, stemCun(a.h.e))]; words.push(w); gloss(a.tok, w, a.h.e.fr[0] + ' (adjectif, après le nom)'); });
      if (c.num) { const n = c.num.n; if (c.num.k === 'num') { const nm = NUMS.find(q => q.n === n); if (nm) words.unshift([M(nm.sux, nm.cun)]); } else words.unshift([M(n.sux, n.cun)]); // en sumérien le nombre suit le nom ; on place devant puis on réordonne
        const nw = words.shift(); words.splice(1 + (c.adj || []).length, 0, nw); gloss(c.num.tok, nw, 'nombre'); }
      const last = () => words[words.length - 1];
      if (c.poss) { const p = POSS[c.poss]; last().push(M('-' + p[0], p[1])); }
      if (c.pl) { if (h.h && h.h.e.anim) last().push(M('-ene', S.e + S.ne)); else if (!c.num) last().push(M('-hi-a', S.hi + S.a)); }
      if (h.k !== 'unk') gloss(h.tok, headW.concat(c.poss ? [] : []), h.h.e.fr[0] + (h.h.e.anim ? ' (animé)' : '') + (c.poss ? ' + possessif ' + POSS[c.poss][0] : '') + (c.pl ? ' + pluriel' : ''));
      return words;
    };

    const addCase = (words, key, anim) => {
      if (key === 'a') key = anim ? 'dat' : 'loc'; else if (key === 'in') key = 'loc'; else if (key === 'to') key = 'term'; else if (key === 'with') key = 'com'; else if (key === 'from') key = 'abl'; else if (key === 'like') key = 'equ';
      { const lw = words[words.length - 1]; const ll = lw[lw.length - 1]; if (key === 'erg' && /-(ene|hi-a)$/.test(ll.t)) return; }
      const w = words[words.length - 1]; const lastM = w[w.length - 1].t;
      if (key === 'gen') { const cons = !lastVowel(lastM); const L = lastM.replace(/[\d₀-₉]/g, '').slice(-1); const syl = SYL[L + 'a'];
        if (cons && syl) { w.push(M('-' + L + 'a', syl)); w.genC = true; } else { w.push(M('-ka', S.ka)); } return; }
      const c = CASE[key]; w.push(M('-' + c[0], c[1]));
    };

    const buildNP = (c) => {
      const words = npWords(c); if (!words) return null; return words;
    };

    // assemblage des GN avec génitifs: [NP(gen)] suit le NP possédé
    const argChunks = []; // {words, case}
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (c.type !== 'np') { argChunks.push(c); continue; }
      let words = buildNP(c); if (!words) continue;
      let cs = c.case;
      // enchaîner les génitifs
      let k = i;
      while (chunks[k] && chunks[k].genPending && chunks[k + 1] && chunks[k + 1].type === 'np') {
        const g = buildNP(chunks[k + 1]); if (!g) break;
        addCase(g, 'gen'); // génitif sur le possesseur
        words = words.concat(g); k++; cs = chunks[k].case === 'gen' ? c.case : chunks[k].case || c.case;
        if (chunks[k].genPending) continue; else break;
      }
      i = k;
      argChunks.push({ type: 'arg', words, case: cs, head: c.head, hasGen: words.length > 1 && c.genPending });
    }

    // verbe
    const vIdx = argChunks.findIndex(c => c.type === 'verb');
    const before = vIdx < 0 ? argChunks : argChunks.slice(0, vIdx);
    const after = vIdx < 0 ? [] : argChunks.slice(vIdx + 1);
    const args = [...before, ...after].filter(c => c.type === 'arg');
    const phrases = argChunks.filter(c => c.type === 'phrase');
    const conj = argChunks.filter(c => c.type === 'conj');
    const rc = (k, anim) => k === 'a' ? (anim ? 'dat' : 'loc') : ({ in: 'loc', to: 'term', with: 'com', from: 'abl', like: 'equ' }[k] || k);
    args.forEach(a => { if (a.case) a.case = rc(a.case, !!(a.head && a.head.h && a.head.h.e.anim)); });
    const noCase = args.filter(a => !a.case);
    let subject = null, object = null;
    if (verbEntry && !isBe) {
      const hasSubjPron = !!subjP;
      if (hasSubjPron) { object = noCase[0] || null; }
      else if (noCase.length >= 2) { subject = noCase[0]; object = noCase[1]; }
      else if (noCase.length === 1) { if (before.includes(noCase[0])) subject = noCase[0]; else object = noCase[0]; }
    } else if (isBe) { subject = noCase[0] || null; }
    if (subject) { const hn = subject.head; if (hn && hn.h) person = subject.words[0].pl || (/pl/.test('')) ? person : person; }
    const subjPerson = subject ? (subject.plural ? '3pl' : '3sg') : person;
    const subjPl = subject && args && (subject.words.some(w => w.some(m => m.t === '-ene' || m.t === '-hi-a')));
    const effPerson = subject ? (subjPl ? '3pl' : '3sg') : person;

    const emit = (words, casekey) => { words.forEach(w => out.push(w)); };
    const finish = (a, key) => { if (key) addCase(a.words, key, !!(a.head && a.head.h && a.head.h.e.anim)); return a.words; };

    // sujet / compléments
    if (isBe || isHave) {
      const pred = noCase.filter(a => a !== subject);
      if (isHave) {
        // « j'ai un frère » -> frère-ĝu10 ĝál
        const posKey = effPerson;
        const o = object || pred[0];
        if (o) { const w = o.words[0]; w.push(M('-' + POSS[posKey][0], POSS[posKey][1])); o.words.forEach(x => out.push(x)); }
        const g = bySux.get('ĝál') ? null : null; const ge = (byStem.get('ĝál') || byStem.get('ĝal') || [])[0];
        const st = ge ? [M(ge.e.sux, stemCun(ge.e))] : [M('ĝal2', S.ga2 ? '𒅅' : '')];
        const vv = [M('i3', S.i3), M('-', ''), ...st]; vv.splice(1, 1);
        out.push([M('i3', S.i3), M('ĝál', ge ? stemCun(ge.e) : '𒅅')]); gloss(verbChunk.x.tok, out[out.length - 1], 'avoir = « exister à/pour » (ĝál) + possessif');
      } else {
        const loc = args.find(a => a.case);
        const sub = subject || null; const pr = pred.find(a => a !== sub);
        if (subjP && pr) { // « je suis roi »
          const w = pr.words; const cop = copula(effPerson); w[w.length - 1].push(...cop); w.forEach(x => out.push(x)); gloss(verbChunk.x.tok, [...cop], 'copule (« être »)');
        } else if (sub && pr) { const w = pr.words; const cop = copula(effPerson); w[w.length - 1].push(...cop); sub.words.forEach(x => out.push(x)); w.forEach(x => out.push(x)); gloss(verbChunk.x.tok, cop, 'copule (« être »)'); }
        else if (loc) { if (sub) sub.words.forEach(x => out.push(x)); finish(loc, loc.case).forEach(x => out.push(x)); const ge = (byStem.get('ĝál') || [])[0]; out.push([M('i3', S.i3), M('ĝál', ge ? stemCun(ge.e) : '𒅅')]); }
        else if (sub) { sub.words.forEach(x => out.push(x)); const cop = copula(effPerson); out[out.length - 1].push(...cop); }
        else if (subjP) { out.push(PRON[subjP.p] ? [M(PRON[subjP.p][0], PRON[subjP.p][1])] : []); out.push(copula(effPerson)); }
      }
      return out.filter(w => w.length);
    }

    if (!verbEntry) { // groupe nominal seul / énumération
      let first = true;
      argChunks.forEach(c => {
        if (c.type === 'arg') { finish(c, c.case).forEach(w => out.push(w)); }
        else if (c.type === 'phrase') { out.push([M(c.x.p.sux, c.x.p.cun)]); gloss(c.x.tok, out[out.length - 1], c.x.p.note || 'expression'); }
        else if (c.type === 'conj') { const cj = c.x.tok === 'et' ? [M('u3', S.u3)] : [M(c.x.tok === 'ou' ? 'u3-ba-a' : 'u3', S.u3)]; if (!first) { out.push(cj); gloss(c.x.tok, cj, 'conjonction'); } }
        first = false;
      });
      return out;
    }

    // verbe fini
    const trans = verbEntry.trans !== false && !!object || (verbEntry.trans && !!object);
    const isTrans = !!verbEntry.trans || !!object;
    const t = verbChunk.x.h.tense;
    const asp = (t === 'past' || t === 'pp') ? 'H' : 'M';
    if (!subjP && !subject && verbChunk.x.h.tense === 'inf') { notes.push('Verbe à l’infinitif : forme nominale (masdar) approchée par le radical + -a.'); }
    // sujet: ergatif si transitif
    if (subject) { const key = isTrans ? 'erg' : null; finish(subject, key).forEach(w => out.push(w)); }
    // oblique
    args.filter(a => a.case).forEach(a => { finish(a, a.case).forEach(w => out.push(w)); });
    if (object) object.words.forEach(w => out.push(w));
    // pronom tonique objet
    // verbe
    const dat = args.find(a => a.case === 'dat');
    const vm = buildVerb(verbEntry, asp, effPerson, isTrans, neg, dat ? '3sg' : null);
    out.push(vm);
    gloss(verbChunk.x.tok + (verbChunk.aux ? '' : ''), vm, `${verbEntry.fr[0]} — ${asp === 'H' ? 'hamṭu (accompli)' : 'marû (inaccompli/présent-futur)'}${neg ? ', négation' : ''}`);
    if (subjP) breakdown.unshift({ src: subjP.tok, sux: '—', cun: '', gloss: 'sujet pronominal : porté par le verbe (' + effPerson + ')' });

    return out.filter(w => w.length);
  }

  function copula(p) {
    switch (p) {
      case '1sg': case '2sg': return [M('-me-en', S.me + S.en)];
      case '3sg': return [M('-am3', S.am)];
      case '1pl': return [M('-me-en-de3-en', S.me + S.en + S.de3 + S.en)];
      case '2pl': return [M('-me-en-ze2-en', S.me + S.en + S.ze2 + S.en)];
      default: return [M('-me-eš', S.me + S.es)];
    }
  }
  function buildVerb(e, asp, person, trans, neg, datP) {
    const stem = asp === 'H' ? (e.stemH || e.sux) : (e.stemM || e.stemH || e.sux);
    const sc = asp === 'M' && e.cunM ? e.cunM : stemCun(e);
    const w = [];
    const ventive = person === '1sg' || person === '1pl';
    const cp = neg ? M('nu', S.nu) : (datP || ventive) ? M('mu', S.mu) : M('i3', S.i3);
    w.push(cp);
    if (datP) w.push(M('na', S.na));
    // marqueur d'agent 3sg animé (hamṭu transitif)
    if (asp === 'H' && trans && person === '3sg') { const prevT = w[w.length - 1].t; const n = prevT === 'i3' ? M('in', S.in) : M('un', S.un); if (prevT === 'na') w.push(M('an', S.an)); else w.push(prevT === 'mu' ? M('un', S.un) : M('in', S.in)); }
    w.push(M(stem, sc));
    const sfx = { H: { '1sg': ['en', S.en], '2sg': ['en', S.en], '3sg': null, '1pl': ['en-de3-en', S.en + S.de3 + S.en], '2pl': ['en-ze2-en', S.en + S.ze2 + S.en], '3pl': ['eš', S.es] },
      M: { '1sg': ['en', S.en], '2sg': ['en', S.en], '3sg': ['e', S.e], '1pl': ['en-de3-en', S.en + S.de3 + S.en], '2pl': ['en-ze2-en', S.en + S.ze2 + S.en], '3pl': ['ne', S.ne] } }[asp][person];
    if (sfx) w.push(M(sfx[0], sfx[1]));
    // joindre avec tirets
    return w.map((m, i) => i === 0 ? m : M('-' + m.t.replace(/^-/, ''), m.c));
  }

  /* rendu typographique: join mots avec '-' initiaux cachés */
  const fmt = words => words.map(w => w.map((m, i) => i === 0 ? m.t : (m.t[0] === '-' ? m.t : '-' + m.t)).join('').replace(/--+/g, '-')).join(' ');
  function renderWord(w) { return w.map((m, i) => i === 0 ? m.t : (m.t[0] === '-' ? m.t : '-' + m.t)).join('').replace(/--+/g, '-'); }

  function suxOut(text) {
    const r = frToSux(text);
    const wordsT = r.words.map(renderWord);
    const translit = subscript(wordsT.join(' '));
    return {
      dir: 'fr-sux', cuneiform: r.words.map(wordC).join(' ').trim(), translit,
      pron: wordsT.map(pron).join(' '), ipa: wordsT.map(ipa).join(' '),
      breakdown: r.breakdown.map(b => ({ ...b, sux: subscript(b.sux) })), notes: r.notes };
  }
  // pour les phrases figées renvoyées par frToSux
  const _frToSux = frToSux;

  /* ---------- Sumérien -> Français ---------- */
  const SUFFIX = [ // ordre de décapage depuis la droite
    ['-me-en-de3-en', 'cop1pl'], ['-me-en-ze2-en', 'cop2pl'], ['-me-eš', 'cop3pl'], ['-me-en', 'cop1sg'], ['-am3', 'cop3sg'], ['-am', 'cop3sg'],
    ['-ene', 'pl'], ['-ne-ne', 'pl'], ['-hi-a', 'plx'], ['-e-ne', 'pl'],
    ['-ke4', 'gen+erg'], ['-ka', 'gen+loc'], ['-la', 'gen'], ['-ra', 'dat'], ['-še3', 'term'], ['-še', 'term'], ['-ta', 'abl'], ['-da', 'com'], ['-gin7', 'equ'], ['-gin', 'equ'],
    ['-ĝu10', 'p1sg'], ['-mu', 'p1sg'], ['-ĝu', 'p1sg'], ['-zu-ne-ne', 'p2pl'], ['-zu', 'p2sg'], ['-a-ne-ne', 'p3pl'], ['-a-ni', 'p3sg'], ['-ani', 'p3sg'], ['-bi', 'p3sg'], ['-me', 'p1pl'],
    ['-e', 'erg'], ['-a', 'loc'] ];

  function readInput(text) {
    // cunéiforme -> translittération si possible
    if (/[\u{12000}-\u{123FF}]/u.test(text)) {
      const out = [];
      for (const word of text.trim().split(/\s+/)) {
        const sy = []; const cps = [...word];
        for (let i = 0; i < cps.length;) {
          let matched = false;
          for (let L = Math.min(cps.length - i, 6); L >= 1 && !matched; L--) {
            const sub = cps.slice(i, i + L).join(''); const es = byCun.get(sub);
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
  const lookup = (map, mapD, k) => { const d = dkey(k); return (/\d/.test(d) ? (mapD.get(d) || []) : []).concat(map.get(normKey(k)) || []); };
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
        const pickE = st.find(x => x.asp === asp) || st[0];
        return { k: 'verb', e: pickE.e, asp, person, neg, dat, trans: !!pickE.e.trans || hasAgent, raw };
      }
    }
    // nom/adjectif + suffixes
    let rest = parts.slice(); const tags = [];
    const SF = SUFFIX.map(([s, t]) => [s.slice(1).split('-'), t]).sort((x, y) => y[0].length - x[0].length);
    const find = (ps) => lookup(bySux, bySuxD, ps.join('')).concat(lookup(bySux, bySuxD, ps.join('-')));
    for (let guard = 0; guard < 6 && rest.length; guard++) {
      if (find(rest).length && guard >= 0 && !(tags.length === 0 && false)) { /* base trouvée */ }
      let hit = null;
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
    const poss = w.tags.find(t => t[0] === 'p');
    let lem = e.fr[0]; const g = e.g || 'm';
    let noun = e.cls === 'adj' ? adjForm(e, g, pl) : pl ? pluralFr(lem, e) : lem;
    let det = '';
    if (poss) det = FR_POSS[poss][pl ? 2 : (g === 'f' && !vowelStart(noun) ? 1 : 0)];
    else if (e.cls === 'n') det = pl ? 'les' : vowelStart(noun) ? "l’" : (g === 'f' ? 'la' : 'le');
    return { text: det ? (det.endsWith('’') ? det + noun : det + ' ' + noun) : noun, noun, g, pl, e };
  }

  function suxToFr(text) {
    const src = readInput(text).trim();
    const words = src.split(/\s+/).filter(Boolean).map(analyseSumWord);
    const breakdown = []; const notes = [];
    const phr = (LEX.phrases || []).find(p => normKey(p.sux.replace(/-/g, '')) === normKey(src.replace(/[\s-]/g, '')));
    if (phr) return { dir: 'sux-fr', translit: subscript(src), french: Array.isArray(phr.fr) ? phr.fr[0] : phr.fr, breakdown: [{ src: phr.sux, sux: phr.sux, cun: phr.cun, gloss: phr.note || 'expression' }], notes: phr.note ? [phr.note] : [], cuneiform: phr.cun };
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
      const e = vb.e; const inf = e.fr[0];
      const ergs = flat.filter(c => caseTag(c) === 'erg'); const abs = flat.filter(c => !caseTag(c));
      const subjC = vb.trans ? (ergs[0] || null) : (abs[0] || null);
      const objC = vb.trans ? abs[0] : null;
      const persons = vb.person.split('|'); const pers = persons[0];
      const pi = PERS.indexOf(subjC ? (subjC.tags.some(t => t === 'pl') ? '3pl' : '3sg') : pers);
      let vf;
      if (vb.asp === 'H') { const aux = (e.frAux === 'être' || IRR[inf] && IRR[inf].aux === 'être' || MOTION_ETRE.has(inf)) ? 'être' : 'avoir'; vf = frConj(aux, 'pres', pi) + ' ' + frConj(inf, 'pp', pi, e); }
      else vf = frConj(inf, 'pres', pi, e);
      if (vb.neg) vf = /^[aeiouéèh]/.test(vf) ? "n’" + vf.replace(/ (\S+)$/, ' pas $1') : 'ne ' + vf.replace(/ (\S+)$/, ' pas $1');
      if (vb.neg && !/ pas /.test(vf)) vf = vf + ' pas'; // temps simple: ne V pas
      if (vb.neg && /^(n’|ne) \S+$/.test(vf)) vf = vf.replace(/^(n’|ne) (\S+)$/, '$1 $2 pas');
      const subjTxt = subjC ? render(subjC) : FR_PERS[pers];
      const sj = subjC ? subjTxt : FR_PERS[pers];
      const pre = /^(il|je)$/.test(sj) && /^[aeiouéèh]/.test(vf) ? (sj === 'je' ? "j’" : sj + ' ') : sj + ' ';
      french = (pre + vf).replace(/^j’ /, 'j’').replace(/ +/g, ' ');
      if (objC) french += ' ' + render(objC);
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
      return suxOut(text);
    } catch (err) { console.error(err); return { dir, error: true, notes: ['Une erreur est survenue lors de l’analyse.'], breakdown: [], translit: '', cuneiform: '', french: '' }; }
  }
  function detect(text) { // détecte le sens probable
    if (/[\u{12000}-\u{123FF}]/u.test(text)) return 'sux-fr';
    if (/[ĝšḫṣṭ₀-₉]|\b[a-z]+\d\b|-[a-z]/i.test(text) && !/[éèêàùçô]/i.test(text)) return 'sux-fr';
    return 'fr-sux';
  }
  root.SumerEngine = { translate, detect, pron, ipa, stats: { entries: entries.length, phrases: PH.length }, SYL };
})(typeof window !== 'undefined' ? window : globalThis);
