(function () {
    function isVisible(el) {
      if (!el) return false;
      if (el.disabled) return false;
      if (el.classList && el.classList.contains('hidden')) return false;
      return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function blurButtonIfFocused() {
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'BUTTON' || (ae.tagName === 'INPUT' && ae.type === 'checkbox'))) {
        try { ae.blur(); } catch (_) {}
      }
    }

    // Unified capture-phase Enter-to-advance safeguard across all quizzes & study views
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.repeat || e.isComposing) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

      const ae = document.activeElement;
      const tag = ae ? ae.tagName : '';
      const isTextArea = tag === 'TEXTAREA';
      const isTextInput = tag === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes((ae.type || '').toLowerCase());

      // 1. Vocab & SRS Modal: activeVocabKeyHandler handles flashcards; handle Confused Pairs Drill & post-answer cooldown here
      const vocabModal = document.getElementById('vocabModal');
      if (vocabModal && !vocabModal.classList.contains('hidden')) {
        const cpNext = document.getElementById('cpNextBtn') || document.getElementById('cpCloseBtn');
        if (isVisible(cpNext) && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          if (window.__bfQuizEnterUnlockAt && Date.now() < window.__bfQuizEnterUnlockAt) return;
          blurButtonIfFocused();
          cpNext.click();
        }
        return;
      }

      // 2. Daily Dictation / Biometric Modal is handled directly by capture-phase sprintKeyHandler
      const bioModal = document.getElementById('biometricModal');
      if (bioModal && !bioModal.classList.contains('hidden')) return;

      // 3. Grammar Quiz Modal: Enter advances cleanly AFTER post-answer review cooldown
      const gramModal = document.getElementById('grammarModal');
      if (gramModal && !gramModal.classList.contains('hidden')) {
        const qzNext = document.getElementById('qzNextBtn');
        if (isVisible(qzNext) && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          if (window.__bfQuizEnterUnlockAt && Date.now() < window.__bfQuizEnterUnlockAt) return;
          blurButtonIfFocused();
          qzNext.click();
        }
        return;
      }

      // 4. Linkers Portal (Flashcards/SRS, Context Quiz, Sentence Builder, Register Spotter)
      const view = typeof currentView !== 'undefined' ? currentView : '';
      if (view === 'linkers') {
        const lkInp = document.getElementById('lkRecallInput');
        if (lkInp && isVisible(lkInp)) {
          // If focus is inside #lkRecallInput, let its own keydown handler run;
          // otherwise (button focused, checkbox focused, or unfocused) handle Enter here!
          if (ae !== lkInp && !isTextArea) {
            e.preventDefault();
            e.stopPropagation();
            blurButtonIfFocused();
            if (typeof lkCardRevealed !== 'undefined' && !lkCardRevealed) {
              document.getElementById('lkCheckInputBtn')?.click();
            } else {
              if (typeof lkEnterUnlockAt !== 'undefined' && Date.now() < lkEnterUnlockAt) return;
              document.getElementById('lkNextCardBtn')?.click();
            }
          }
          return;
        }
        const lkQuizNext = document.getElementById('lkQuizNextBtn');
        if (isVisible(lkQuizNext) && !isTextInput && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          blurButtonIfFocused();
          lkQuizNext.click();
          return;
        }
        const lkBuildNext = document.getElementById('lkBuildNextBtn');
        if (isVisible(lkBuildNext) && !isTextInput && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          blurButtonIfFocused();
          lkBuildNext.click();
          return;
        }
        const lkRegNext = document.getElementById('lkRegNextBtn');
        if (isVisible(lkRegNext) && !isTextInput && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          blurButtonIfFocused();
          lkRegNext.click();
          return;
        }
      }

      // 5. Trap Game: Enter advances cleanly even if an option/audio button has focus
      if (view === 'trap-game') {
        const tgNext = document.getElementById('tgNextBtn');
        if (isVisible(tgNext) && !isTextInput && !isTextArea) {
          e.preventDefault();
          e.stopPropagation();
          blurButtonIfFocused();
          tgNext.click();
          return;
        }
      }

      // 6. Rewrite Studio: After grading, Enter (outside textarea/input) advances to Next Prompt
      if (view === 'rewrite' && !isTextInput && !isTextArea) {
        const rwAnchor = document.getElementById('rwResultCardAnchor');
        const rwNext = document.getElementById('rwNextBtn');
        if (rwAnchor && isVisible(rwNext)) {
          e.preventDefault();
          e.stopPropagation();
          blurButtonIfFocused();
          rwNext.click();
          return;
        }
      }
    }, true);
  })();
