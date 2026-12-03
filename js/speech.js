/* Sumer — dictée (Web Speech API) et lecture vocale */
(function (root) {
  'use strict';
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const Speech = {
    supported: !!SR,
    synthSupported: 'speechSynthesis' in root,
    _rec: null, listening: false,
    start({ lang = 'fr-FR', onResult, onEnd, onError }) {
      if (!SR) { onError && onError('unsupported'); return; }
      const rec = new SR();
      rec.lang = lang; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      let finalText = '';
      rec.onresult = ev => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
        }
        onResult && onResult((finalText + interim).trim(), !interim);
      };
      rec.onerror = ev => { Speech.listening = false; onError && onError(ev.error); };
      rec.onend = () => { Speech.listening = false; onEnd && onEnd(finalText.trim()); };
      try { rec.start(); Speech.listening = true; Speech._rec = rec; } catch (e) { onError && onError(String(e)); }
    },
    stop() { try { Speech._rec && Speech._rec.stop(); } catch (e) {} },
    speak(text, lang = 'fr-FR') {
      if (!Speech.synthSupported || !text) return false;
      root.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.8;
      // choisir explicitement une voix française (sinon certains appareils gardent la voix système)
      const voices = root.speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2)));
      const voice = voices.find(v => v.lang.replace('_', '-') === lang && v.localService) || voices[0];
      if (voice) u.voice = voice;
      root.speechSynthesis.speak(u); return true;
    }
  };
  root.SumerSpeech = Speech;
})(window);
