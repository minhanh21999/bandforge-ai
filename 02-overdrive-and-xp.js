(function initV45OverdriveAndXpAudit() {
      const extraBtn = document.getElementById('dmExtraTargetBtn');
      const resetBtn = document.getElementById('dmResetTargetBtn');
      if (extraBtn && extraBtn.dataset.bound !== '1') {
        extraBtn.dataset.bound = '1';
        extraBtn.addEventListener('click', () => {
          const m = getTodayMission();
          m.bonusLevel = (m.bonusLevel || 0) + 1;
          // If the current dictation deck is already finished, clear it so the next click deals 10 fresh words
          if (m.dictationDeck && (m.dictationWords || 0) >= m.dictationDeck.length) {
            m.dictationDeck = null;
          }
          saveState();
          renderDailyMissionBoard();
          const srsT = 10 + m.bonusLevel * 10;
          const gramT = 15 + m.bonusLevel * 15;
          const dictT = 10 + m.bonusLevel * 10;
          showToast(dmT(
            `🔥 Overdrive +${m.bonusLevel} unlocked! New targets: ${srsT} SRS · ${gramT} Grammar · ${dictT} Dictation.`,
            `🔥 Đã mở mức vượt chỉ tiêu +${m.bonusLevel}! Mục tiêu mới: ${srsT} SRS · ${gramT} Ngữ pháp · ${dictT} Nghe chép.`
          ));
        });
      }
      if (resetBtn && resetBtn.dataset.bound !== '1') {
        resetBtn.dataset.bound = '1';
        resetBtn.addEventListener('click', () => {
          const m = getTodayMission();
          m.bonusLevel = 0;
          saveState();
          renderDailyMissionBoard();
          showToast(dmT('Reset to base daily targets (10 / 15 / 1 / 10).', 'Đã đặt lại về chỉ tiêu cơ bản (10 / 15 / 1 / 10).'));
        });
      }

      // Recalculate Rewrite XP strictly from unique completed prompts (zero duplicate XP)
      if (typeof rwState !== 'undefined' && rwState && rwState.scores) {
        const cleanRwXp = Object.values(rwState.scores).reduce((acc, rec) => {
          if (!rec) return acc;
          return acc + ((rec.best || 0) >= 7.5 ? 20 : 10);
        }, 0);
        if (rwState.xp !== cleanRwXp) {
          rwState.xp = cleanRwXp;
          if (typeof saveRwState === 'function') saveRwState();
        }
      }

      // Recalculate Linkers XP strictly from unique mastered cards & completed sentence builds
      if (typeof lkState !== 'undefined' && lkState) {
        const uniqMastered = Array.from(new Set(lkState.masteredIds || []));
        const uniqBuilds = Array.from(new Set(lkState.buildDoneIds || []));
        lkState.masteredIds = uniqMastered;
        lkState.buildDoneIds = uniqBuilds;
        const cleanLkXp = uniqMastered.length * 10 + uniqBuilds.length * 20;
        if (lkState.xp > cleanLkXp) {
          lkState.xp = cleanLkXp;
          if (typeof saveLkState === 'function') saveLkState();
        }
      }

      // Re-sync Global XP strictly from computeEarnedXP() (unique completed exercises only)
      if (typeof computeEarnedXP === 'function' && typeof renderHomeStats === 'function') {
        state.xp = computeEarnedXP().totalXp;
        saveState();
        renderHomeStats();
      }
    })();
