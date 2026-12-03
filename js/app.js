/* Sumer — interface */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const E = window.SumerEngine, SP = window.SumerSpeech;
  const st = { dir: localStorage.getItem('sumer.dir') || 'fr-sux', last: null };
  const EX_FR = ['Le roi est grand', 'Je mange le pain', 'La maison du roi', 'Le roi a donné un cheval à son fils', 'Bonjour', 'Mon frère va au temple'];
  const EX_SUX = ['lugal gal-am3', 'e2 lugal-la', '𒈗𒂍', 'dumu-ĝu10 e2-a i3-ĝen'];
  const KEYS = ['š', 'ĝ', 'ḫ', 'ṣ', 'ṭ', '₂', '₃', '₄', '-', 'ĝ', 'Š'];

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function setDir(dir, keepText) {
    st.dir = dir; localStorage.setItem('sumer.dir', dir);
    const fr = dir === 'fr-sux';
    $('#lang-from').textContent = fr ? 'Français' : 'Sumérien';
    $('#lang-to').textContent = fr ? 'Sumérien' : 'Français';
    $('#input').placeholder = fr ? 'Écrivez ou dictez une phrase…' : 'Translittération (lugal-e e2 mu-du3) ou signes cunéiformes 𒈗';
    $('#input').lang = fr ? 'fr' : 'sux';
    $('#btn-mic').hidden = !fr;
    $('#sumerian-keyboard').hidden = fr;
    $('#out-cuneiform-block').hidden = !fr && false;
    $('#out-french-block').hidden = fr;
    $('#label-phonetic').textContent = fr ? 'Phonétique' : 'Translittération';
    $('#btn-speak').hidden = !(SP.synthSupported);
    renderExamples();
    if (!keepText) $('#input').value = '';
    run();
  }

  function renderExamples() {
    const box = $('#examples'); box.innerHTML = '';
    (st.dir === 'fr-sux' ? EX_FR : EX_SUX).forEach(x => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = x;
      b.onclick = () => { $('#input').value = x; run(true); }; box.appendChild(b);
    });
  }

  function render(r) {
    const card = $('#output-card');
    if (!r) { card.hidden = true; return; }
    card.hidden = false; st.last = r;
    if (st.dir === 'fr-sux') {
      $('#out-cuneiform').textContent = r.cuneiform || '—';
      $('#out-phonetic').innerHTML = `<div class="phon-main">${esc(r.translit) || '—'}</div><div class="phon-sub">Prononciation : <em>${esc(r.pron || '')}</em></div><div class="phon-sub">API : ${esc(r.ipa || '')}</div>`;
      $('#out-cuneiform-block').hidden = false;
    } else {
      $('#out-cuneiform').textContent = r.cuneiform || '';
      $('#out-cuneiform-block').hidden = !r.cuneiform;
      $('#out-phonetic').innerHTML = `<div class="phon-main">${esc(r.translit)}</div>`;
      $('#out-french').textContent = r.french || '—';
    }
    const bd = $('#out-breakdown'); bd.innerHTML = '';
    (r.breakdown || []).forEach(b => {
      const d = document.createElement('div'); d.className = 'tok' + (b.unknown ? ' unknown' : '') + (b.approx ? ' approx' : '');
      d.innerHTML = `<span class="tok-src">${esc(b.src)}</span><span class="tok-cun cuneiform" lang="sux-Xsux">${esc(b.cun || '')}</span><span class="tok-sux" lang="sux-Latn">${esc(b.sux || '')}</span><span class="tok-gloss">${esc(b.gloss || '')}</span>${b.approx ? '<span class="tok-flag">≈ approximatif</span>' : ''}`;
      bd.appendChild(d);
    });
    $('#out-breakdown-block').hidden = !(r.breakdown && r.breakdown.length);
    $('#out-notes').innerHTML = (r.notes || []).map(n => `<span class="note">${esc(n)}</span>`).join('');
  }

  let timer;
  function run(save) {
    const text = $('#input').value;
    const r = E.translate(text, st.dir);
    render(r);
    if (save && r && !r.error) addHistory(text, r);
  }
  function addHistory(text, r) {
    const h = JSON.parse(localStorage.getItem('sumer.history') || '[]').filter(x => !(x.text === text && x.dir === st.dir));
    h.unshift({ text, dir: st.dir, out: st.dir === 'fr-sux' ? r.translit : r.french }); localStorage.setItem('sumer.history', JSON.stringify(h.slice(0, 20)));
    renderHistory();
  }
  function renderHistory() {
    const h = JSON.parse(localStorage.getItem('sumer.history') || '[]'); const ul = $('#history'); ul.innerHTML = '';
    $('#history-card').hidden = !h.length;
    h.forEach(x => { const li = document.createElement('li'); li.tabIndex = 0; li.setAttribute('role', 'button'); li.innerHTML = `${esc(x.text)}<small>${esc(x.out)}</small>`;
      const go = () => { if (x.dir !== st.dir) setDir(x.dir, true); $('#input').value = x.text; run(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      li.onclick = go; li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; ul.appendChild(li); });
  }

  /* événements */
  $('#input').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(), 250); });
  $('#input').addEventListener('blur', () => { if ($('#input').value.trim()) run(true); });
  $('#input').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(true); $('#input').blur(); } });
  $('#btn-clear').onclick = () => { $('#input').value = ''; run(); $('#input').focus(); };
  $('#btn-swap').onclick = () => {
    const r = st.last; let nv = '';
    if (r) nv = st.dir === 'fr-sux' ? r.translit : r.french.replace(/\.$/, '');
    setDir(st.dir === 'fr-sux' ? 'sux-fr' : 'fr-sux', true); $('#input').value = nv; run();
  };
  $('#btn-clear-history').onclick = () => { localStorage.removeItem('sumer.history'); renderHistory(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b || !st.last) return;
    const k = b.dataset.copy; const v = k === 'cuneiform' ? st.last.cuneiform : k === 'phonetic' ? st.last.translit : st.last.french;
    (navigator.clipboard ? navigator.clipboard.writeText(v || '') : Promise.reject()).then(() => toast('Copié'), () => toast('Copie impossible'));
  });
  $('#btn-speak').onclick = () => {
    const r = st.last; if (!r) return;
    // en fr->sux on lit exactement la ligne « Prononciation » affichée (sans les mots non traduits ⟨…⟩)
    const line = $('#out-phonetic .phon-sub em');
    const text = st.dir === 'fr-sux' ? (line ? line.textContent : '').replace(/⟨[^⟩]*⟩\S*/g, ' ').trim() : r.french;
    if (!SP.speak(text, 'fr-FR')) toast('Synthèse vocale indisponible');
  };

  /* clavier sumérien */
  const kbd = $('#kbd');
  [...new Set(KEYS)].forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'key'; b.textContent = k;
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => { const i = $('#input'); const s = i.selectionStart, en = i.selectionEnd; i.value = i.value.slice(0, s) + k + i.value.slice(en); i.selectionStart = i.selectionEnd = s + k.length; i.focus(); run(); };
    kbd.appendChild(b); });

  /* dictée */
  const mic = $('#btn-mic'), ms = $('#mic-status');
  function micOff() { mic.setAttribute('aria-pressed', 'false'); $('#mic-label').textContent = 'Dicter'; }
  mic.onclick = () => {
    if (!SP.supported) { ms.textContent = 'La dictée n’est pas prise en charge par ce navigateur (essayez Chrome, Edge ou Safari).'; return; }
    if (SP.listening) { SP.stop(); return; }
    ms.textContent = 'Je vous écoute…'; mic.setAttribute('aria-pressed', 'true'); $('#mic-label').textContent = 'Arrêter';
    SP.start({
      onResult: (t) => { $('#input').value = t; run(); },
      onEnd: (t) => { micOff(); ms.textContent = t ? '' : 'Rien entendu. Réessayez.'; if (t) run(true); },
      onError: (er) => { micOff(); ms.textContent = er === 'not-allowed' || er === 'service-not-allowed' ? 'Accès au micro refusé : autorisez-le dans les réglages du navigateur.' : er === 'no-speech' ? 'Rien entendu. Réessayez.' : er === 'unsupported' ? 'Dictée non prise en charge.' : 'Erreur de dictée (' + er + '). Une connexion est parfois requise.'; }
    });
  };

  /* à propos */
  $('#btn-about').onclick = () => {
    $('#about-body').innerHTML = `
<h3>Sumer</h3><p>Traducteur approximatif <b>français ⇄ sumérien</b>, fonctionnant entièrement hors-ligne. Lexique : <b>${E.stats.entries}</b> entrées, <b>${E.stats.phrases}</b> expressions.</p>
<h3>Comment ça marche</h3><p>Le texte français est analysé (lemmes, conjugaison, groupes nominaux), puis reconstruit selon la grammaire sumérienne : ordre <b>sujet–objet–verbe</b>, ergatif <code>-e</code>, génitif <code>-ak</code>, datif <code>-ra</code>, locatif <code>-a</code>, terminatif <code>-šè</code>, ablatif <code>-ta</code>, comitatif <code>-da</code>, copule <code>-am₃</code>. Les signes sont ceux du bloc Unicode <i>Cuneiform</i>.</p>
<h3>Limites</h3><p>Le sumérien est une langue isolat, éteinte, au vocabulaire limité à ce qui est attesté. Les phrases modernes sont <b>reconstruites</b> : la traduction est pédagogique, pas philologique. La chaîne verbale est volontairement simplifiée. Un mot absent du lexique reste entre ⟨ ⟩ ; « ≈ » signale une forme reconstruite. Sources principales : ePSD2 et OGSL (ORACC).</p>
<h3>Dictée</h3><p>La dictée utilise la reconnaissance vocale de votre navigateur (souvent via un service en ligne).</p>`;
    $('#about').showModal();
  };

  /* installation */
  let deferred;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#btn-install').hidden = false; });
  $('#btn-install').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#btn-install').hidden = true; };
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  setDir(st.dir, true); renderHistory();
  $('#output-card').hidden = true;
  const qs = new URLSearchParams(location.search); if (qs.get('q')) { if (qs.get('d')) setDir(qs.get('d'), true); $('#input').value = qs.get('q'); run(); }
  if (/dictate=1/.test(location.search) && SP.supported) setTimeout(() => mic.click(), 400);
})();
