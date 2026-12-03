/* Sumer — français -> sumérien (v2)
 * Principe : AUCUNE transcription phonétique d'un mot commun. Un mot absent du lexique reste visible
 * entre ⟨ ⟩ (non traduit) ; seuls les noms propres (majuscule) sont épelés syllabiquement.
 * Dépend de js/engine.js (utilitaires partagés dans SumerEngine._k) et des lexiques data/*.js. */
(function (root) {
  'use strict';
  const K = root.SumerEngine._k;
  const { S, SYL, PRON, POSS, IRR, PERS, frConj, pluralFr, adjForm, deacc, subscript, pron, ipa, M, wordC, renderWord, stemCun, spellName, LEX, NUMS } = K;
  const entries = LEX.entries || [];

  /* ---------- tables de cas ---------- */
  const CASE = { erg: ['e', S.e], dat: ['ra', S.ra], loc: ['a', S.a], loc1: ['e', S.e], term: ['šè', S.sze], abl: ['ta', S.ta], com: ['da', S.da], equ: ['gin7', S.gin], gen: null };
  const NORM_CASE = { a: 'dat?', in: 'loc', to: 'term', with: 'com', from: 'abl', like: 'equ', abs: 'abs', erg: 'erg', gen: 'gen', dat: 'dat', loc: 'loc', loc1: 'loc1', term: 'term', abl: 'abl', com: 'com', equ: 'equ' };
  const BUILTIN_PREP = { 'à': 'a', 'dans': 'in', 'en': 'in', 'sur': 'in', 'chez': 'in', 'vers': 'to', 'pour': 'to', 'jusqu': 'to', 'avec': 'with', 'depuis': 'from', 'par': 'from', 'comme': 'like', 'de': 'de', 'd': 'de' };
  const DET = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'ce', 'cet', 'cette', 'ces']);
  const POSSF = { mon: '1sg', ma: '1sg', mes: '1sg', ton: '2sg', ta: '2sg', tes: '2sg', son: '3sg', sa: '3sg', ses: '3sg', notre: '1pl', nos: '1pl', votre: '2pl', vos: '2pl', leur: '3pl', leurs: '3pl' };
  const SUBJ = { je: '1sg', j: '1sg', tu: '2sg', il: '3sg', elle: '3sg', on: '3sg', nous: '1pl', vous: '2pl', ils: '3pl', elles: '3pl', c: '3sg', ce: '3sg' };
  const CLIT = { me: '1sg', m: '1sg', te: '2sg', t: '2sg', se: 'refl', s: 'refl', nous: '1pl', vous: '2pl' };
  const NEG = new Set(['ne', 'n', 'pas', 'jamais', 'plus', 'point', 'rien', 'aucun']);
  const CONJ_B = { et: 'u3', mais: null, ou: null, car: null };
  const isP = t => /^[.,;:!?«»"()…]$/.test(t);
  // modaux absents du lexique : verbes non traduits, jamais des noms
  const MODAL = new Set('veux veut voulons voulez veulent voulais voulait voudrais voudrait voudrions voudriez voudraient vouloir peux peut puis pouvons pouvez peuvent pouvais pouvait pourrais pourrait pouvoir dois doit devons devez doivent devais devait devrais devrait devoir faut fallait faudrait'.split(' '));
  // mots courants qui, avec une majuscule en début de phrase, ne sont pas des noms propres
  const NOT_NAME = new Set([...MODAL, ...'merci salut oui non voici voilà où quand comment pourquoi combien quel quelle si alors donc puis aussi très trop quelqu quelque chaque tout toute tous toutes certains plusieurs aucun personne désolé pardon svp'.split(' ')]);

  /* ---------- index français ---------- */
  const F = new Map(), F2 = new Map(); let maxLen = 1;
  const push = (m, k, v) => { (m.get(k) || m.set(k, []).get(k)).push(v); };
  function reg(form, cand, rank) {
    if (rank) cand = { ...cand, rank };
    form = form.toLowerCase().replace(/’/g, "'").trim(); if (!form) return;
    push(F, form, cand); push(F2, deacc(form), cand);
    maxLen = Math.max(maxLen, form.split(' ').length);
  }
  const BUILTIN = [{ id: '_be', cls: 'v', builtin: 'be', fr: ['être'], sux: 'me', trans: false }, { id: '_have', cls: 'v', builtin: 'have', fr: ['avoir'], sux: 'ĝál', trans: false }];
  const SKIP = new Set(['être', 'avoir']);
  function verbForms(base, e, first) { // -> [[tense, person, form]]
    const out = []; const ee = first ? e : null;
    for (const tn of ['pres', 'fut', 'impf']) for (let p = 0; p < 6; p++) out.push([tn, p, frConj(base, tn, p, ee)]);
    out.push(['pp', 0, frConj(base, 'pp', 0, ee)]); out.push(['inf', 0, base]);
    // variantes orthographiques courantes
    if (/ger$/.test(base)) out.push(['pres', 3, base.slice(0, -2) + 'eons']);
    if (/cer$/.test(base)) out.push(['pres', 3, base.slice(0, -3) + 'çons']);
    if (/yer$/.test(base)) { const st = base.slice(0, -3) + 'i'; ['e', 'es', 'e', null, null, 'ent'].forEach((x, i) => x !== null && out.push(['pres', i, st + x])); }
    const m = base.match(/^(.*e)([mnvsl])er$/); // promener -> promène
    if (m && !/(appeler|jeter)$/.test(base)) { const st = m[1].slice(0, -1) + 'è' + m[2]; ['e', 'es', 'e', null, null, 'ent'].forEach((x, i) => x !== null && out.push(['pres', i, st + x])); }
    return out;
  }
  for (const e of BUILTIN.concat(entries)) {
    if (!e.fr) continue;
    // les morphèmes liés (ga-, -am₃…) ne sont pas des mots traduisibles isolément
    if (/^-|-$/.test(e.sux) && !['prep', 'post', 'pron'].includes(e.cls)) continue;
    if (!e.builtin && e.cls === 'v' && e.fr.some(x => SKIP.has(x))) { e.fr = e.fr.filter(x => !SKIP.has(x)); delete e.frForms; delete e.frPres; delete e.frFut; delete e.frImpf; delete e.frPP; if (!e.fr.length) continue; }
    e.fr.forEach((lem, idx) => {
      const L = lem.toLowerCase();
      const R = (f, c) => reg(f, c, idx);
      switch (e.cls) {
        case 'n': R(L, { e, k: 'n', pl: false }); R(pluralFr(L, idx === 0 ? e : null), { e, k: 'n', pl: true }); break;
        case 'adj': for (const g of ['m', 'f']) for (const pl of [false, true]) R(adjForm({ ...e, fr: [L] }, g, pl), { e, k: 'adj', pl, g }); break;
        case 'v': {
          const refl = /^(se |s')/.test(L); const base = L.replace(/^(se |s')/, '');
          const parts = base.split(' '); const head = parts[0], rest = parts.slice(1).join(' ');
          for (const [tn, p, f] of verbForms(head, e, idx === 0)) R(rest ? f + ' ' + rest : f, { e, k: 'v', tense: tn, p, refl });
          if (idx === 0 && !rest) { (e.frForms || []).forEach(f => R(f, { e, k: 'v', tense: 'form', refl })); (e.frPres || []).forEach((f, i) => R(f, { e, k: 'v', tense: 'pres', p: i, refl })); (e.frFut || []).forEach((f, i) => R(f, { e, k: 'v', tense: 'fut', p: i, refl })); (e.frImpf || []).forEach((f, i) => R(f, { e, k: 'v', tense: 'impf', p: i, refl })); }
          break; }
        default: R(L, { e, k: e.cls });
      }
    });
  }
  const PH = (LEX.phrases || []).map(p => ({ ...p, frs: (Array.isArray(p.fr) ? p.fr : [p.fr]).map(x => tokenize(x).map(t => t.l).join(' ')) }));
  PH.forEach(p => p.frs.forEach(f => { maxLen = Math.max(maxLen, f.split(' ').length); }));

  /* ---------- tokenisation ---------- */
  function tokenize(s) {
    s = s.replace(/[’`]/g, "'").replace(/(^|\s)est[- ]ce (que\s+|qu')/gi, (m, a) => a) // « est-ce que » : simple marque de question
      .replace(/\b(qu|jusqu|lorsqu|puisqu|quoiqu)'/gi, '$1 ').replace(/\b([ldjmtscn])'(?=\S)/gi, '$1 ')
      .replace(/\b(du)\b/gi, 'de le').replace(/\b(au)\b/gi, 'à le').replace(/\b(aux)\b/gi, 'à les')
      .replace(/[.,;:!?«»"()…]/g, ' $& ')
      // inversions et impératifs : « vas-tu », « y a-t-il », « donne-moi » (sauf mot composé connu)
      .replace(/\S+-\S+/g, w => F.has(w.toLowerCase()) ? w : w.replace(/(?:-t)?-(je|tu|il|elle|on|nous|vous|ils|elles|moi|toi|le|la|les|lui|leur|ce)(?![\p{L}-])/giu, ' $1'));
    return s.split(/\s+/).filter(Boolean).map(w => ({ w, l: w.toLowerCase() }));
  }

  /* ---------- lexification ---------- */
  const lk = k => F.get(k) || F2.get(deacc(k));
  function lexify(toks) {
    const items = [];
    for (let i = 0; i < toks.length;) {
      let done = false;
      // « il y a » : existentiel
      if (toks[i].l === 'y' && toks[i + 1] && /^(a|avait|aura)$/.test(toks[i + 1].l)) {
        if (items.length && items[items.length - 1].l === 'il') items.pop();
        items.push({ k: 'v', tok: 'il y ' + toks[i + 1].w, cand: { e: { builtin: 'exist', fr: ['il y a'], sux: 'ĝál' }, tense: 'pres', p: 2 } }); i += 2; continue;
      }
      // expressions figées
      for (let L = Math.min(maxLen, toks.length - i); L >= 2 && !done; L--) {
        const key = toks.slice(i, i + L).map(t => t.l).join(' ');
        const ph = PH.find(p => p.frs.includes(key));
        if (ph) { items.push({ k: 'phrase', ph, tok: toks.slice(i, i + L).map(t => t.w).join(' ') }); i += L; done = true; break; }
        const c = lk(key);
        if (c) { items.push({ k: 'cands', cands: c, tok: toks.slice(i, i + L).map(t => t.w).join(' '), pos: i }); i += L; done = true; }
      }
      if (done) continue;
      const t = toks[i]; items.push(single(t, i, items)); i++;
    }
    return items;
  }
  function single(t, i, prevItems) {
    const l = t.l;
    if (isP(l)) return { k: 'punct', tok: t.w };
    if (/^\d+$/.test(l)) return { k: 'num', tok: t.w, n: +l };
    if (NEG.has(l)) return { k: 'neg', tok: t.w };
    if (DET.has(l) && !SUBJ[l]) return { k: 'det', tok: t.w, l, pl: l === 'les' || l === 'ces' };
    if (POSSF[l]) return { k: 'poss', tok: t.w, p: POSSF[l], l };
    const c = lk(l);
    const nm = NUMS.find(n => deacc(n.fr) === deacc(l) && l !== 'un');
    if (nm) return { k: 'num', tok: t.w, nm };
    if (SUBJ[l] && !(c && c.some(x => x.k === 'v') && l !== 'on')) return { k: 'subj', tok: t.w, p: SUBJ[l], l };
    if (CLIT[l]) return { k: 'clit', tok: t.w, p: CLIT[l], l };
    if (BUILTIN_PREP[l]) return { k: 'prep', tok: t.w, key: BUILTIN_PREP[l], l };
    if (c) return { k: 'cands', cands: c, tok: t.w, pos: i };
    if (CONJ_B[l] !== undefined) return { k: 'conj', tok: t.w, l };
    if (/^[A-ZÀ-ÖØ-Þ]/.test(t.w) && !NOT_NAME.has(l)) return { k: 'pn', tok: t.w };
    return { k: 'unk', tok: t.w };
  }
  const first = (c, ks) => c.find(x => ks.includes(x.k));
  function resolve(items) {
    items.forEach((it, i) => {
      if (it.k === 'unk') { const pv = items[i - 1]; if (MODAL.has(it.tok.toLowerCase()) || pv && (pv.k === 'subj' || pv.k === 'neg' && /^ne?$/i.test(pv.tok))) it.k = 'uverb'; return; }
      if (it.k !== 'cands') return;
      // à catégorie égale, préférer l'entrée dont ce mot est le sens principal
      const q = {}; it.cands.forEach(x => (q[x.k] = q[x.k] || []).push(x)); Object.values(q).forEach(l => l.sort((a, b) => !!a.rank - !!b.rank));
      const prev = items[i - 1], c = it.cands.map(x => q[x.k].shift());
      let pick = null;
      const nominal = prev && ['det', 'poss', 'num'].includes(prev.k);
      if (nominal) pick = first(c, ['n', 'adj']);
      else if (prev && ['subj', 'neg', 'clit'].includes(prev.k)) pick = first(c, ['v']);
      else if (prev && (prev.k === 'n' || prev.k === 'adj' || prev.k === 'pn')) pick = first(c, ['v', 'adj', 'adv', 'prep']) || null;
      if (!pick) pick = first(c, ['prep', 'conj', 'adv', 'int', 'dem', 'pron', 'n', 'adj', 'v', 'neg', 'post']) || c[0];
      // préférer une forme conjuguée à l'infinitif quand un sujet précède
      if (pick.k === 'v' && prev && prev.k === 'subj') pick = c.find(x => x.k === 'v' && x.tense !== 'inf' && x.tense !== 'pp') || pick;
      Object.assign(it, pick.k === 'n' ? { k: 'n', cand: pick } : pick.k === 'adj' ? { k: 'adj', cand: pick } : pick.k === 'v' ? { k: 'v', cand: pick } :
        { k: pick.k, e: pick.e, cand: pick });
      if (['prep', 'post'].includes(pick.k)) it.k = 'prep';
      if (!['n', 'adj', 'v', 'prep', 'adv', 'conj', 'int', 'dem', 'pron', 'neg'].includes(it.k)) it.k = 'n';
    });
    // le/la/les devant un verbe = pronom COD ; leur/lui devant un verbe = datif
    items.forEach((it, i) => {
      const nx = items[i + 1];
      if (it.k === 'det' && ['le', 'la', 'l', 'les'].includes(it.l) && nx && nx.k === 'v') { it.k = 'clit'; it.p = 'obj3'; }
      if (it.k === 'poss' && it.l === 'leur' && nx && nx.k === 'v') { it.k = 'clit'; it.p = 'dat3'; }
    });
    return items;
  }

  /* ---------- analyse en groupes ---------- */
  function chunk(items, notes) {
    const out = []; let cur = null, pend = null, lastNP = null, genParent = null;
    const flush = () => {
      if (!cur) return;
      if (!cur.head && cur.pre.length) { cur.head = cur.pre.pop(); cur.pred = true; }
      if (cur.head || cur.num) { if (genParent) { genParent.gens.push(cur); } else out.push(cur); lastNP = cur; }
      else if (!cur.head && !cur.num) { /* groupe vide */ }
      cur = null; genParent = null;
    };
    const mk = () => (cur = cur || { t: 'np', pre: [], adj: [], gens: [], case: null, ...(pend ? { case: pend.case, prep: pend.prep } : {}) }, pend && (pend = null), cur);
    for (let i = 0; i < items.length; i++) {
      const it = items[i], prev = items[i - 1], nx = items[i + 1];
      switch (it.k) {
        case 'det': if (cur && cur.head) flush(); mk(); if (it.pl) cur.pl = true; cur.det = it.l; break;
        case 'poss': if (cur && cur.head) flush(); mk(); cur.poss = it.p; if (/s$/.test(it.l) && it.l !== 'nos' || ['mes', 'tes', 'ses', 'nos', 'vos', 'leurs'].includes(it.l)) cur.pl = true; break;
        case 'num': if (cur && cur.head) flush(); mk(); cur.num = it; cur.pl = true; break;
        case 'adj': if (cur && cur.head) cur.adj.push(it); else { mk(); cur.pre.push(it); } break;
        case 'n': case 'pn': case 'unk': case 'pron': case 'dem':
          if (cur && cur.head) flush(); mk(); cur.head = it; if (it.cand && it.cand.pl) cur.pl = true; break;
        case 'prep': {
          const c = it.e && it.e.case ? it.e.case : it.key;
          const prevNominal = prev && ['n', 'adj', 'pn', 'unk', 'pron'].includes(prev.k);
          const isDe = it.key === 'de' || (it.e && it.e.fr && it.e.fr.includes('de') && it.e.fr.length === 1);
          if (isDe) {
            let j = i - 1; while (items[j] && ['neg', 'adv', 'subj'].includes(items[j].k)) j--;
            if (items[j] && ['v', 'uverb'].includes(items[j].k)) { flush(); break; } // partitif : « manger de l'eau »
            if (prevNominal) { flush(); if (lastNP) genParent = lastNP; pend = null; break; }
            flush(); pend = { case: 'abl' }; break;
          }
          flush(); pend = { case: c, prep: it.e || null }; break;
        }
        case 'phrase': { flush(); const np = { t: 'np', fixed: it, pre: [], adj: [], gens: [], case: pend ? pend.case : null, prep: pend ? pend.prep : null }; pend = null; out.push(np); lastNP = np; break; }
        default: flush(); out.push({ t: it.k, it });
      }
    }
    flush();
    return out;
  }

  /* ---------- construction de mots ---------- */
  const lemmaSux = e => [M(e.sux, stemCun(e))];
  function nameWord(tok, notes, bd) { const n = spellName(tok); const w = [M(n.t, n.c)]; bd.push({ src: tok, sux: subscript(n.t), cun: n.c, gloss: 'nom propre : épelé syllabiquement (approximation)', approx: true }); notes.add('« ' + tok + ' » : nom propre épelé syllabiquement ; une forme sumérienne attestée peut différer.'); return w; }
  function gapWord(tok, notes, bd, miss) { miss.add(tok); bd.push({ src: tok, sux: '⟨' + tok + '⟩', cun: '', gloss: 'absent du lexique sumérien — non traduit (aucune transcription phonétique inventée)', unknown: true }); return [M('⟨' + tok + '⟩', '[?]')]; }
  const att = (e, notes) => { if (e && e.att === 'recon') notes.add('« ' + e.fr[0] + ' » : forme reconstruite/approchée' + (e.note ? ' (' + e.note + ')' : '') + '.'); };

  function npWords(c, ctx) {
    const { notes, bd, miss } = ctx; const h = c.head; const words = [];
    if (c.fixed) { const ph = c.fixed.ph; bd.push({ src: c.fixed.tok, sux: subscript(ph.sux), cun: ph.cun, gloss: ph.note || 'expression', approx: ph.att === 'recon' }); if (ph.att === 'recon') notes.add('Expression reconstruite : ' + (ph.note || c.fixed.tok)); return [[M(ph.sux, ph.cun)]]; }
    if (!h) { // groupe sans tête (numéral seul)
      return null;
    }
    let hw;
    if (h.k === 'unk') hw = gapWord(h.tok, notes, bd, miss);
    else if (h.k === 'pn') hw = nameWord(h.tok, notes, bd);
    else { hw = [M(h.cand ? h.cand.e.sux : h.e.sux, stemCun(h.cand ? h.cand.e : h.e))]; att(h.cand ? h.cand.e : h.e, notes); }
    words.push(hw);
    const ent = h.cand ? h.cand.e : h.e;
    for (const a of c.pre.concat(c.adj)) { if (a.k === 'adj') { const w = [M(a.cand.e.sux, stemCun(a.cand.e))]; words.push(w); att(a.cand.e, notes); bd.push({ src: a.tok, sux: subscript(renderWord(w)), cun: wordC(w), gloss: a.cand.e.fr[0] + ' (adjectif, après le nom)' + (a.cand.e.att === 'recon' ? ' ≈' : ''), approx: a.cand.e.att === 'recon' }); } }
    if (c.num) { const n = c.num; const nm = n.nm || NUMS.find(q => q.n === n.n); if (nm) { const w = [M(nm.sux, nm.cun)]; words.push(w); bd.push({ src: n.tok, sux: subscript(nm.sux), cun: nm.cun, gloss: 'nombre' }); } else { notes.add('Le nombre ' + n.tok + ' n’est pas rendu (numération non codée).'); } }
    const last = () => words[words.length - 1];
    if (c.poss) { const p = POSS[c.poss]; last().push(M('-' + p[0], p[1])); }
    if (c.pl && !c.num) { if (ent && ent.anim) last().push(M('-ene', S.e + S.ne)); else if (h.k !== 'unk') last().push(M('-ḫi-a', S.hi + S.a)); }
    if (h.k !== 'unk' && h.k !== 'pn') bd.push({ src: h.tok, sux: subscript(renderWord(hw)), cun: wordC(hw), gloss: ent.fr[0] + (ent.anim ? ' (animé)' : '') + (c.poss ? ' + possessif -' + POSS[c.poss][0] : '') + (c.pl ? ' + pluriel' : '') + (ent.att === 'recon' ? ' ≈' : ''), approx: ent.att === 'recon' });
    // génitifs enchaînés : possédé + possesseur-ak
    for (const g of c.gens) { const gw = npWords(g, ctx); if (gw) { addCase(gw, 'gen', ctx); words.push(...gw); } }
    return words;
  }
  function addCase(words, key, ctx, anim) {
    if (key === 'abs' || !key) return;
    const w = words[words.length - 1]; const lm = w[w.length - 1];
    if (key === 'erg' && /-(ene|ḫi-a)$/.test(lm.t)) return;
    if (key === 'gen') {
      const L = lm.t.replace(/[\d₀-₉]/g, '').slice(-1);
      if (!K.lastVowel(lm.t) && SYL[L + 'a']) w.push(M('-' + L + 'a', SYL[L + 'a'])); else w.push(M('-ka', S.ka));
      return;
    }
    const c = CASE[key]; if (!c) return; w.push(M('-' + c[0], c[1]));
  }
  const normCase = (k, anim) => k === 'a' ? (anim ? 'dat' : 'loc') : (NORM_CASE[k] || k);

  function copula(p) {
    switch (p) {
      case '1sg': case '2sg': return [M('-me-en', S.me + S.en)];
      case '3sg': return [M('-am3', S.am3)];
      case '1pl': return [M('-me-en-de3-en', S.me + S.en + S.de3 + S.en)];
      case '2pl': return [M('-me-en-ze2-en', S.me + S.en + S.ze2 + S.en)];
      default: return [M('-me-eš', S.me + S.es)];
    }
  }
  function verbWord(e, asp, person, trans, neg, dat, nomin) {
    const stem = asp === 'H' ? (e.stemH || e.sux) : (e.stemM || e.stemH || e.sux);
    const sc = asp === 'M' && e.cunM ? e.cunM : stemCun(e);
    if (nomin) return [M(stem, sc), M('-a', S.a)];
    const w = []; const ventive = person === '1sg' || person === '1pl';
    w.push(neg ? M('nu', S.nu) : (dat || ventive) ? M('mu', S.mu) : M('i3', S.i3));
    if (dat) w.push(M(dat === '2sg' ? 'ra' : dat === '1sg' ? 'ma' : 'na', dat === '2sg' ? S.ra : dat === '1sg' ? S.ma : S.na));
    if (asp === 'H' && trans && person === '3sg') { const pt = w[w.length - 1].t; w.push(pt === 'na' || pt === 'ra' || pt === 'ma' ? M('an', S.an) : pt === 'mu' ? M('un', S.un) : M('in', S.in)); }
    w.push(M(stem, sc));
    const sfx = { H: { '1sg': ['en', S.en], '2sg': ['en', S.en], '3sg': null, '1pl': ['en-de3-en', S.en + S.de3 + S.en], '2pl': ['en-ze2-en', S.en + S.ze2 + S.en], '3pl': ['eš', S.es] },
      M: { '1sg': ['en', S.en], '2sg': ['en', S.en], '3sg': ['e', S.e], '1pl': ['en-de3-en', S.en + S.de3 + S.en], '2pl': ['en-ze2-en', S.en + S.ze2 + S.en], '3pl': ['ene', S.e + S.ne] } }[asp][person];
    if (sfx) w.push(M(sfx[0], sfx[1]));
    return w.map((m, i) => i === 0 ? m : M('-' + m.t.replace(/^-/, ''), m.c));
  }

  /* ---------- une proposition ---------- */
  function clauseWords(chunks, ctx) {
    const { notes, bd, miss } = ctx;
    const out = [];
    const vIdxs = chunks.map((c, i) => c.t === 'v' ? i : -1).filter(i => i >= 0);
    let mainI = vIdxs.find(i => chunks[i].it.cand.tense !== 'inf' && chunks[i].it.cand.tense !== 'pp');
    if (mainI === undefined) mainI = vIdxs[0];
    const neg = chunks.some(c => c.t === 'neg' && ['pas', 'jamais', 'plus', 'point', 'aucun', 'rien'].includes(c.it.tok.toLowerCase()));
    const subjP = chunks.find(c => c.t === 'subj'); const clits = chunks.filter(c => c.t === 'clit');
    const advs = chunks.filter(c => c.t === 'adv');
    const nps = chunks.filter(c => c.t === 'np');
    
    // pas de verbe : groupe nominal / expression
    if (mainI === undefined) {
      let firstW = true;
      for (const c of chunks) {
        if (c.t === 'np') { const w = npWords(c, ctx); if (w) { addCase(w, normCase(c.case, c.head && c.head.cand && c.head.cand.e.anim), ctx); out.push(...w); } }
        else if (c.t === 'phrase') { out.push([M(c.it.ph.sux, c.it.ph.cun)]); bd.push({ src: c.it.tok, sux: subscript(c.it.ph.sux), cun: c.it.ph.cun, gloss: c.it.ph.note || 'expression', approx: c.it.ph.att === 'recon' }); if (c.it.ph.att === 'recon') notes.add('Expression reconstruite : ' + (c.it.ph.note || c.it.tok)); }
        else if (c.t === 'adv' || c.t === 'dem' || c.t === 'int' || c.t === 'pron') { const e = c.it.e || (c.it.cand && c.it.cand.e); if (e) { out.push([M(e.sux, stemCun(e))]); bd.push({ src: c.it.tok, sux: subscript(e.sux), cun: stemCun(e), gloss: e.fr[0] }); } }
        else if (c.t === 'conj') { const e = c.it.e; const w = e ? [M(e.sux, stemCun(e))] : (c.it.l === 'et' ? [M('u3', S.u3)] : null); if (w && !firstW) { out.push(w); bd.push({ src: c.it.tok, sux: subscript(renderWord(w)), cun: wordC(w), gloss: 'conjonction' }); } }
        else if (c.t === 'prep') { /* préposition isolée */ }
        else if (c.t === 'unk' || c.t === 'uverb') { out.push(gapWord(c.it.tok, notes, bd, miss)); }
        firstW = false;
      }
      return out;
    }
    const V = chunks[mainI]; const ve = V.it.cand.e;
    const unkVerbs = () => chunks.filter(c => c.t === 'uverb').forEach(c => out.push(gapWord(c.it.tok, notes, bd, miss)));
    if (ve.builtin === 'exist') {
      for (const c of chunks) if (c.t === 'np') { const w = npWords(c, ctx); if (w) { if (c.case) addCase(w, normCase(c.case, false), ctx); out.push(...w); } }
      const vw = [M(neg ? 'nu' : 'i3', neg ? S.nu : S.i3), M('-ĝal2', '𒅅')]; unkVerbs(); out.push(vw);
      bd.push({ src: V.it.tok, sux: subscript(renderWord(vw)), cun: wordC(vw), gloss: 'il y a = « exister » (ĝál)' + (neg ? ', négation nu-' : '') });
      return out;
    }
    const isBe = ve.builtin === 'be', isHave = ve.builtin === 'have';
    // verbes à l'infinitif enchaînés (complément)
    const chain = vIdxs.filter(i => i > mainI && ['inf'].includes(chunks[i].it.cand.tense));
    const compI = chain[0];
    const region = (a, b) => chunks.slice(a, b);
    const mainRegion = compI === undefined ? chunks : chunks.slice(0, compI);
    const compRegion = compI === undefined ? [] : chunks.slice(compI + 1);
    // personne
    let person = subjP ? subjP.it.p : (V.it.cand.p !== undefined && !['inf', 'pp', 'form'].includes(V.it.cand.tense) ? PERS[V.it.cand.p] : '3sg');
    const tense = V.it.cand.tense;
    const asp = (tense === 'past' || tense === 'pp') ? 'H' : 'M';
    // arguments de la proposition principale
    const mainNPs = mainRegion.filter(c => c.t === 'np');
    const before = mainNPs.filter(c => chunks.indexOf(c) < mainI), after = mainNPs.filter(c => chunks.indexOf(c) > mainI);
    const bare = mainNPs.filter(c => !c.case);
    let subject = null, object = null;
    if (!subjP) { subject = bare.find(c => before.includes(c)) || null; if (subject) { const hn = subject.head; if (subject.pl) person = '3pl'; else person = '3sg'; } }
    object = bare.find(c => c !== subject) || null;
    if (isBe && !subjP) { /* « le roi est grand » : sujet = 1er nom, prédicat = suivant */ }
    const anyRefl = vIdxs.some(i => chunks[i].it.cand.refl);
    const clitObj = clits.filter(c => ['1sg', '2sg', '1pl', '2pl', 'obj3'].includes(c.it.p) && !(anyRefl && c.it.p === (subjP ? subjP.it.p : person)));
    const datClit = clits.find(c => c.it.p === 'dat3');
    const reflexive = clits.some(c => c.it.p === 'refl') || anyRefl;
    if (reflexive) notes.add('Verbe pronominal : le sumérien n’a pas de pronom réfléchi, la forme est celle du verbe simple.');
    const anim = c => !!(c && c.head && c.head.cand && c.head.cand.e.anim);
    const pps = mainNPs.filter(c => c.case && c !== subject && c !== object);
    // pronoms COD 1re/2e personne -> mot indépendant en absolutif
    const clitWords = [];
    clitObj.forEach(c => { if (c.it.p !== 'obj3') { const p = PRON[c.it.p]; clitWords.push([M(p[0], p[1])]); bd.push({ src: c.it.tok, sux: p[0], cun: p[1], gloss: 'pronom complément (absolutif)' }); } });
    if (clitObj.some(c => c.it.p === 'obj3')) notes.add('Pronom COD de 3e personne : non marqué en sumérien (absolutif zéro).');

    /* ---- être / avoir ---- */
    if (isBe || isHave) {
      unkVerbs();
      if (neg) notes.add('ATTENTION : la négation n’est pas rendue avec « être » / « avoir » ; la phrase sumérienne est affirmative.');
      const pred = bare.filter(c => c !== subject);
      if (isHave) {
        const o = pred.find(c => !c.case && chunks.indexOf(c) > mainI) || object || pred[0]; const pk = subjP ? subjP.it.p : person;
        if (o) { const w = npWords(o, ctx); if (w) { w[0].push(M('-' + POSS[pk][0], POSS[pk][1])); out.push(...w); } }
        const g = entries.find(e => e.cls === 'v' && e.sux === 'ĝál') || { sux: 'ĝál', cun: '𒅅' };
        const vw = [M('i3', S.i3), M(g.sux, g.cun || '𒅅')]; out.push(vw);
        bd.push({ src: V.it.tok, sux: renderWord(vw), cun: wordC(vw), gloss: 'avoir = « exister pour/à » (ĝál) + possessif sur l’objet' });
        return out;
      }
      const locPP = pps[0];
      const pr = pred.find(c => c !== subject);
      if (pr) {
        const w = npWords(pr, ctx); const cop = copula(subjP ? subjP.it.p : person); w[w.length - 1].push(...cop);
        if (subject) { const sw = npWords(subject, ctx); if (sw) out.push(...sw); }
        out.push(...w); bd.push({ src: V.it.tok, sux: renderWord(cop), cun: wordC(cop), gloss: 'copule (« être »)' }); return out;
      }
      if (locPP) { if (subject) { const sw = npWords(subject, ctx); if (sw) out.push(...sw); } const w = npWords(locPP, ctx); if (w) { addCase(w, normCase(locPP.case, anim(locPP)), ctx); out.push(...w); }
        const g = entries.find(e => e.cls === 'v' && e.sux === 'ĝál'); const vw = [M('i3', S.i3), M('ĝál', g && g.cun || '𒅅')]; out.push(vw); bd.push({ src: V.it.tok, sux: renderWord(vw), cun: wordC(vw), gloss: 'être (présent en un lieu) = ĝál' }); return out; }
      if (subject) { const sw = npWords(subject, ctx); if (sw) { sw[sw.length - 1].push(...copula(person)); out.push(...sw); } }
      return out;
    }

    /* ---- verbe plein ---- */
    const trans = typeof ve.trans === 'boolean' ? (ve.trans || !!object) : !!object;
    // adverbes de phrase
    const advW = (list, pos) => list.filter(a => ((a.it.e || (a.it.cand && a.it.cand.e)).pos || 'verb') === pos).map(a => { const e = a.it.e || a.it.cand.e; bd.push({ src: a.it.tok, sux: subscript(e.sux), cun: stemCun(e), gloss: e.fr[0] + ' (adverbe)' + (e.att === 'recon' ? ' ≈' : ''), approx: e.att === 'recon' }); att(e, notes); return [M(e.sux, stemCun(e))]; });
    out.push(...advW(advs, 'clause'));
    // sujet
    const subjCase = ve.subjCase || (trans ? 'erg' : 'abs');
    if (subject) { const w = npWords(subject, ctx); if (w) { addCase(w, subjCase, ctx); out.push(...w); } }
    // compléments circonstanciels
    for (const p of pps) { const w = npWords(p, ctx); if (!w) continue; const k = normCase(p.case, anim(p)); addCase(w, k, ctx); out.push(...w); if (p.prep) { bd.push({ src: p.prep.fr[0], sux: p.prep.case || '', cun: '', gloss: 'locution « ' + p.prep.fr[0] + ' » → cas ' + (p.prep.case || '?') + (p.prep.att === 'recon' ? ' ≈' : '') }); att(p.prep, notes); } }
    clitWords.forEach(w => out.push(w));
    // objet
    const objCase = ve.objCase || 'abs';
    if (compI !== undefined) {
      // complément verbal à l'infinitif (« aimer marcher ») : proposition nominalisée
      const CV = chunks[compI]; const ce = CV.it.cand.e;
      const cnps = compRegion.filter(c => c.t === 'np');
      const cbare = cnps.filter(c => !c.case); const cobj = cbare[0] || null; const cpps = cnps.filter(c => c !== cobj);
      const cw = [];
      for (const p of cpps) { const w = npWords(p, ctx); if (!w) continue; addCase(w, normCase(p.case, anim(p)), ctx); cw.push(...w); if (p.prep) { bd.push({ src: p.prep.fr[0], sux: p.prep.case || '', cun: '', gloss: 'locution « ' + p.prep.fr[0] + ' » → cas ' + (p.prep.case || '?') }); att(p.prep, notes); } }
      if (cobj) { const w = npWords(cobj, ctx); if (w) { addCase(w, ce.objCase || 'abs', ctx); cw.push(...w); } }
      for (const comp of (ce.comp || [])) cw.push([M(comp.sux, comp.cun || sylcun(comp.sux))]);
      const nom = verbWord(ce, 'M', '3sg', false, false, null, true); cw.push(nom);
      bd.push({ src: CV.it.tok, sux: subscript(renderWord(nom)), cun: wordC(nom), gloss: ce.fr[0] + ' — forme nominalisée (stem + -a), complément du verbe principal', approx: true });
      att(ce, notes); notes.add('Verbe à l’infinitif complément : rendu par une forme nominalisée en -a, approximation de la syntaxe sumérienne.');
      addCase(cw, objCase === 'abs' ? 'abs' : objCase, ctx);
      out.push(...cw);
    } else if (object) { const w = npWords(object, ctx); if (w) { addCase(w, objCase, ctx); out.push(...w); } }
    // adverbes de verbe
    out.push(...advW(advs, 'verb').concat(advW(advs, 'adj')));
    // éléments nominaux du verbe composé
    for (const comp of (ve.comp || [])) { const w = [M(comp.sux, comp.cun || '')]; out.push(w); bd.push({ src: ve.fr[0] + ' (élément nominal)', sux: subscript(comp.sux), cun: comp.cun || '', gloss: 'verbe composé : ' + subscript(ve.sux), approx: ve.att === 'recon' }); }
    const datP = pps.some(c => normCase(c.case, anim(c)) === 'dat') ? '3sg' : datClit ? '3sg' : (clitObj.find(c => ['1sg', '2sg'].includes(c.it.p)) && ve.objCase === 'dat' ? clitObj.find(c => ['1sg', '2sg'].includes(c.it.p)).it.p : null);
    const eff = subject ? (subject.pl ? '3pl' : '3sg') : person;
    const vw = verbWord(ve, asp, eff, trans, neg, datP);
    unkVerbs();
    out.push(vw); att(ve, notes);
    const sj = subjP ? subjP.it.tok + ' = ' + eff : '';
    bd.push({ src: V.it.tok, sux: subscript(renderWord(vw)), cun: wordC(vw), gloss: `${ve.fr[0]} — ${asp === 'H' ? 'hamṭu (accompli)' : 'marû (inaccompli : présent/futur)'}${neg ? ', négation nu-' : ''}${sj ? ' ; sujet ' + sj + ' porté par le verbe' : ''}`, approx: ve.att === 'recon' });
    return out;
  }
  const sylcun = t => K.sylCun(t);

  /* ---------- contrôle des mots perdus ---------- */
  const GRAM = new Set('le la les l un une des ce cet cette ces c je j tu il elle on nous vous ils elles me m te t se s à de d dans en sur chez vers pour avec depuis par comme jusqu et ne n pas y mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs'.split(' '));
  function lostWords(toks, bd, aux) {
    const have = new Map(); const add = s => tokenize(s).forEach(t => have.set(t.l, (have.get(t.l) || 0) + 1));
    bd.forEach(b => { if (!/\(élément nominal\)/.test(b.src)) add(b.src); });
    aux.forEach(add);
    return toks.filter(t => { if (isP(t.l)) return false; const n = have.get(t.l); if (n) { have.set(t.l, n - 1); return false; } return !GRAM.has(t.l); }).map(t => t.w);
  }

  /* ---------- API ---------- */
  function translate(text) {
    // « le long de » : aucune locution attestée dans le lexique -> locatif -a (approximation signalée)
    const longRe = /\b(?:le|au) long (du |des |de l['’]|de la |de |d['’])/gi;
    const along = longRe.test(text);
    const toks = tokenize(text.replace(longRe, (m, d) => 'dans ' + (/^du/i.test(d) ? 'le ' : /^des/i.test(d) ? 'les ' : d.replace(/^de |^d['’]/i, '').replace(/^de l/i, 'l'))));
    const notes = new Set(), bd = [], miss = new Set(); const ctx = { notes, bd, miss };
    if (along) { notes.add('« le long de » : pas d’équivalent attesté dans le lexique ; rendu approximativement par le locatif -a (« à, dans »).'); }
    const aux = []; // auxiliaires absorbés par le passé composé
    // phrase entière
    const whole = toks.filter(t => !isP(t.l)).map(t => t.l).join(' ');
    const ex = PH.find(p => p.frs.includes(whole));
    let words = [];
    if (ex) {
      words = [[M(ex.sux, ex.cun)]]; bd.push({ src: text.trim(), sux: subscript(ex.sux), cun: ex.cun, gloss: ex.note || 'expression', approx: ex.att === 'recon' });
      if (ex.note) notes.add(ex.note);
    } else {
      // propositions
      const clauses = [[]];
      toks.forEach(t => { if (/^[.;!?…]$/.test(t.l)) clauses.push([]); else if (!isP(t.l)) clauses[clauses.length - 1].push(t); });
      for (const cl of clauses.filter(c => c.length)) {
        let items = resolve(lexify(cl));
        // passé composé : avoir/être + participe
        for (let i = 0; i < items.length - 1; i++) {
          const a = items[i];
          if (a.k === 'v' && a.cand.e.builtin && a.cand.p !== undefined && a.cand.tense === 'pres') {
            let j = i + 1; while (items[j] && ['neg', 'subj', 'clit', 'adv'].includes(items[j].k)) j++;
            const b = items[j];
            if (b && b.k === 'v' && b.cand.tense === 'pp') { aux.push(a.tok); b.cand = { ...b.cand, tense: 'past', p: a.cand.p }; items.splice(i, 1); i--; }
            else if (b && b.cands) { const pp = b.cands.find(h => h.k === 'v' && h.tense === 'pp'); if (pp) { aux.push(a.tok); Object.assign(b, { k: 'v', cand: { ...pp, tense: 'past', p: a.cand.p } }); items.splice(i, 1); i--; } }
          }
        }
        const cks = chunk(items, notes);
        words.push(...clauseWords(cks, ctx));
      }
    }
    // aucun mot ne doit disparaître en silence
    const lost = lostWords(toks, bd, aux);
    if (lost.length) notes.add('ATTENTION, traduction incomplète — mots non rendus : ' + lost.join(', ') + '.');
    const wt = words.map(renderWord);
    const translit = subscript(wt.join(' '));
    if (miss.size) notes.add('Mots absents du lexique, laissés entre ⟨ ⟩ : ' + [...miss].join(', ') + '.');
    if (/\?\s*$/.test(text)) notes.add('Question : l’interrogation n’est pas marquée morphologiquement ici.');
    const clean = wt.map(t => t.replace(/[⟨⟩]/g, ''));
    return {
      dir: 'fr-sux', cuneiform: words.map(wordC).join(' ').trim(), translit,
      pron: wt.map(t => /^⟨/.test(t) ? t : pron(t)).join(' '), ipa: wt.map(t => /^⟨/.test(t) ? t : ipa(t)).join(' '),
      breakdown: bd, notes: [...notes].sort((a, b) => b.startsWith('ATTENTION') - a.startsWith('ATTENTION')), missing: [...miss]
    };
  }
  root.SumerFr2Sux = { translate, _F: F };
})(typeof window !== 'undefined' ? window : globalThis);
