(function() {
  function backfillSrsIpa() {
    try {
      if (typeof state === 'undefined' || !state.srsCards) return;
      const ipaLookup = {};
      const addList = (topics) => {
        if (!Array.isArray(topics)) return;
        topics.forEach((t) => {
          (t.lessons || []).forEach((l) => {
            (l.words || []).forEach((w) => {
              if (w && w.w && w.ipa) ipaLookup[String(w.w).trim().toLowerCase()] = w.ipa;
            });
          });
        });
      };
      if (typeof VOCAB_TOPICS !== 'undefined') addList(VOCAB_TOPICS);
      if (typeof VOCAB_COLLOC_TOPICS !== 'undefined') addList(VOCAB_COLLOC_TOPICS);
      if (typeof VOCAB_PHRASAL_TOPICS !== 'undefined') addList(VOCAB_PHRASAL_TOPICS);
      if (typeof VOCAB_EVERYDAY_TOPICS !== 'undefined') addList(VOCAB_EVERYDAY_TOPICS);
      if (typeof VOCAB_PREPOSITIONS_TOPICS !== 'undefined') addList(VOCAB_PREPOSITIONS_TOPICS);
      if (typeof VOCAB_TASK1_TRENDS_TOPICS !== 'undefined') addList(VOCAB_TASK1_TRENDS_TOPICS);
      if (typeof VOCAB_TASK1_MAPS_TOPICS !== 'undefined') addList(VOCAB_TASK1_MAPS_TOPICS);
      if (typeof LINKERS_PORTAL_CARDS !== 'undefined' && Array.isArray(LINKERS_PORTAL_CARDS)) {
        LINKERS_PORTAL_CARDS.forEach((c) => {
          if (c && c.phrase && c.ipa) ipaLookup[String(c.phrase).trim().toLowerCase()] = c.ipa;
        });
      }
      let changed = false;
      Object.keys(state.srsCards).forEach((k) => {
        const card = state.srsCards[k];
        if (card && (!card.ipa || !String(card.ipa).trim())) {
          const found = ipaLookup[String(card.w || k).trim().toLowerCase()];
          if (found) {
            card.ipa = found;
            changed = true;
          }
        }
      });
      if (changed && typeof saveState === 'function') saveState();
    } catch (e) {
      console.warn('IPA backfill skipped:', e);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(backfillSrsIpa, 250));
  } else {
    setTimeout(backfillSrsIpa, 250);
  }
})();
