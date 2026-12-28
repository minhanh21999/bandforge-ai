(function bindModalBackdropClose() {
      const modalCloseMap = {
        vocabModal: () => {
          if (typeof cleanupVocabModalHooks === 'function') cleanupVocabModalHooks();
          if (typeof stopAllSpeech === 'function') stopAllSpeech();
          document.getElementById('vocabModal')?.classList.add('hidden');
        },
        grammarModal: () => {
          if (typeof stopAllSpeech === 'function') stopAllSpeech();
          document.getElementById('grammarModal')?.classList.add('hidden');
        },
        biometricModal: () => {
          if (typeof cleanupBiometricModal === 'function') cleanupBiometricModal();
          if (typeof stopAllSpeech === 'function') stopAllSpeech();
          document.getElementById('biometricModal')?.classList.add('hidden');
        },
        studyCalendarModal: () => {
          if (typeof closeStudyCalendarModal === 'function') closeStudyCalendarModal();
          else {
            const m = document.getElementById('studyCalendarModal');
            if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
          }
        },
        syncModal: () => document.getElementById('syncModal')?.classList.add('hidden'),
        voiceModal: () => {
          if (typeof stopAllSpeech === 'function') stopAllSpeech();
          document.getElementById('voiceModal')?.classList.add('hidden');
        },
        apiModal: () => document.getElementById('apiModal')?.classList.add('hidden'),
        profileModal: () => document.getElementById('profileModal')?.classList.add('hidden'),
      };

      Object.entries(modalCloseMap).forEach(([id, closeFn]) => {
        const modal = document.getElementById(id);
        if (!modal || modal.dataset.backdropCloseBound === '1') return;
        modal.dataset.backdropCloseBound = '1';
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeFn();
        });
      });
    })();
