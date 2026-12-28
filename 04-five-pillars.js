(function() {
  // --- UPGRADE 3: CONFUSED PAIRS TRACKER & MICRO-DRILL ---
  window.recordConfusedPair = function(wordA, wordB) {
    try {
      if (typeof state === 'undefined') return;
      const a = String(wordA || '').trim();
      const b = String(wordB || '').trim();
      if (!a || !b || a.toLowerCase() === b.toLowerCase()) return;
      if (!Array.isArray(state.confusedPairs)) state.confusedPairs = [];
      const pairKey = [a.toLowerCase(), b.toLowerCase()].sort().join('||');
      const existing = state.confusedPairs.find((p) => p.key === pairKey);
      if (existing) {
        existing.count = (existing.count || 1) + 1;
        existing.streak = 0;
        existing.updatedAt = Date.now();
      } else {
        state.confusedPairs.unshift({ key: pairKey, a, b, count: 1, streak: 0, updatedAt: Date.now() });
      }
      if (typeof saveState === 'function') saveState();
      refreshConfusedPairsBadge();
    } catch (e) {}
  };

  function refreshConfusedPairsBadge() {
    const btn = document.getElementById('openConfusedPairsBtn');
    const cnt = document.getElementById('confusedPairsCount');
    if (!btn || !cnt || typeof state === 'undefined') return;
    const list = Array.isArray(state.confusedPairs) ? state.confusedPairs : [];
    cnt.textContent = String(list.length);
    btn.classList.toggle('hidden', list.length === 0);
  }

  window.openConfusedPairsDrill = function() {
    if (typeof state === 'undefined') return;
    const list = Array.isArray(state.confusedPairs) ? state.confusedPairs : [];
    if (!list.length) {
      if (typeof showToast === 'function') showToast('Chưa có cặp từ hay nhầm nào — tuyệt vời!');
      return;
    }
    if (typeof cleanupVocabModalHooks === 'function') cleanupVocabModalHooks();
    const idxMap = typeof getBandforgeVocabIndex === 'function' ? getBandforgeVocabIndex() : {};
    document.getElementById('vocabModalDefaultHeader')?.classList.remove('hidden');
    document.getElementById('vmMetaLabel').textContent = 'PERSONAL CONFUSED PAIRS DRILL';
    document.getElementById('vmTitle').textContent = '🔀 Luyện phân biệt cặp từ bạn hay nhầm';
    document.getElementById('vocabModal')?.classList.remove('hidden');

    // Build 2 contrast questions per confused pair (up to 10 questions)
    const questions = [];
    list.slice(0, 6).forEach((pair) => {
      const recA = idxMap[pair.a.toLowerCase()];
      const recB = idxMap[pair.b.toLowerCase()];
      if (recA && recB) {
        questions.push({ pair, target: recA, other: recB });
        questions.push({ pair, target: recB, other: recA });
      }
    });
    if (!questions.length) {
      document.getElementById('vocabModalBody').innerHTML = '<p class="text-sm text-slate-300">Không tìm thấy đủ dữ liệu để tạo bài luyện.</p>';
      return;
    }

    let qi = 0;
    let answered = false;
    let rightCount = 0;
    const body = document.getElementById('vocabModalBody');

    function renderStep() {
      if (qi >= questions.length) {
        if (typeof saveState === 'function') saveState();
        refreshConfusedPairsBadge();
        body.innerHTML = `
          <div class="rounded-2xl p-6 bg-emerald-950/40 border border-emerald-400/45 text-center space-y-3">
            <div class="text-3xl">🎯</div>
            <h3 class="text-xl font-extrabold text-white">Hoàn thành Confused Pairs Drill: ${rightCount}/${questions.length}</h3>
            <p class="text-xs text-slate-300">Các cặp bạn chọn đúng liên tiếp 2 lần sẽ tự động được gỡ khỏi danh sách hay nhầm.</p>
            <div class="flex justify-center gap-2 pt-2">
              <button type="button" id="cpCloseBtn" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold">↩ Quay lại học</button>
            </div>
          </div>`;
        document.getElementById('cpCloseBtn')?.addEventListener('click', () => {
          document.getElementById('vocabModal')?.classList.add('hidden');
        });
        return;
      }

      const q = questions[qi];
      const opts = Math.random() < 0.5 ? [q.target, q.other] : [q.other, q.target];
      answered = false;
      body.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span>Câu ${qi + 1} / ${questions.length} · Cặp nhầm ${q.pair.count} lần</span>
            <span class="text-emerald-300 font-bold">Đúng: ${rightCount}</span>
          </div>
          <div class="rounded-2xl bg-[#0b1120] border border-slate-700 p-5 text-center space-y-2">
            <div class="text-xs uppercase tracking-wider text-amber-300 font-bold">Chọn từ đúng với nghĩa tiếng Việt sau:</div>
            <div class="text-xl sm:text-2xl font-extrabold text-white">"${escapeHtml(q.target.vi)}"</div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${opts.map((o, oi) => `
              <button type="button" data-cp-opt="${oi}" data-cp-w="${escapeHtml(o.w)}" class="rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400/60 p-4 text-left space-y-1 transition">
                <div class="text-base font-extrabold text-white">${escapeHtml(o.w)}</div>
                <div class="text-xs font-mono text-emerald-300">${escapeHtml(o.ipa || '')}</div>
              </button>
            `).join('')}
          </div>
          <div id="cpFeedbackSlot"></div>
        </div>`;

      body.querySelectorAll('[data-cp-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const picked = btn.dataset.cpW;
          const isRight = picked === q.target.w;
          if (isRight) {
            rightCount++;
            q.pair.streak = (q.pair.streak || 0) + 1;
            if (q.pair.streak >= 2) {
              state.confusedPairs = (state.confusedPairs || []).filter((p) => p.key !== q.pair.key);
            }
          } else {
            q.pair.streak = 0;
          }
          if (typeof speakText === 'function') speakText(q.target.w);
          const slot = document.getElementById('cpFeedbackSlot');
          slot.innerHTML = `
            <div class="rounded-2xl p-4 border ${isRight ? 'bg-emerald-950/40 border-emerald-400/45' : 'bg-rose-950/40 border-rose-400/45'} space-y-2.5 text-xs">
              <div class="font-extrabold ${isRight ? 'text-emerald-300' : 'text-rose-300'} flex items-center justify-between">
                <span>${isRight ? '✓ Chính xác!' : `✕ Nhầm rồi! Đáp án đúng là "${escapeHtml(q.target.w)}"`}</span>
                <button type="button" id="cpSpeakBtn" class="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-200 font-bold">🔊 Repeat</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-100">
                  <strong>${escapeHtml(q.target.w)}</strong> <span class="font-mono text-emerald-300">${escapeHtml(q.target.ipa || '')}</span><br/>
                  → ${escapeHtml(q.target.vi)}
                </div>
                <div class="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200">
                  <strong>${escapeHtml(q.other.w)}</strong> <span class="font-mono text-sky-300">${escapeHtml(q.other.ipa || '')}</span><br/>
                  → ${escapeHtml(q.other.vi)}
                </div>
              </div>
              <button type="button" id="cpNextBtn" class="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs">Câu tiếp theo →</button>
            </div>`;
          document.getElementById('cpSpeakBtn')?.addEventListener('click', () => speakText(q.target.w));
          document.getElementById('cpNextBtn')?.addEventListener('click', () => { qi++; renderStep(); });
        });
      });
    }
    renderStep();
  };

  // --- UPGRADE 4: LIVE LEARNED-VOCAB USAGE TRACKER (WRITING T1, T2 & SPEAKING) ---
  function attachLearnedVocabTracker(inputId, barId, targetWords) {
    const inp = document.getElementById(inputId);
    const bar = document.getElementById(barId);
    if (!inp || !bar || inp.dataset.bfVocabTrackerBound) return;
    inp.dataset.bfVocabTrackerBound = '1';

    const updateTracker = () => {
      const txt = inp.value || '';
      const wordsCount = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      if (wordsCount < 3) {
        bar.classList.add('hidden');
        return;
      }
      bar.classList.remove('hidden');
      const learned = typeof getLearnedVocabSet === 'function' ? Array.from(getLearnedVocabSet()) : [];
      const matched = [];
      for (let i = 0; i < learned.length; i++) {
        const term = learned[i];
        if (!term || term.length < 3) continue;
        if (typeof termMatchesText === 'function' ? termMatchesText(term, txt) : txt.toLowerCase().includes(term.toLowerCase())) {
          matched.push(term);
          if (matched.length >= 16) break;
        }
      }
      const paceOk = !targetWords || wordsCount >= targetWords;
      const paceText = targetWords
        ? (paceOk ? `✓ Đạt chuẩn (${wordsCount}/${targetWords} từ)` : `Tiến độ: ${wordsCount}/${targetWords} từ`)
        : `${wordsCount} từ`;
      bar.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-emerald-300">🎯 Từ vựng BandForge đã vận dụng: <span class="text-white">${matched.length}</span> từ</span>
          <span class="text-[11px] font-semibold ${paceOk ? 'text-emerald-300' : 'text-amber-300'}">${paceText}</span>
        </div>
        ${matched.length > 0
          ? `<div class="flex flex-wrap gap-1.5 mt-1.5">${matched.map((m) => `<span class="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">${escapeHtml(m)}</span>`).join('')}</div>`
          : `<div class="text-[11px] text-slate-400 mt-1">Hãy thử đưa 2–3 từ vựng hoặc từ nối bạn đã học vào bài để tăng điểm Lexical Resource!</div>`}
      `;
    };
    inp.addEventListener('input', updateTracker);
  }

  function initV49() {
    document.getElementById('openConfusedPairsBtn')?.addEventListener('click', window.openConfusedPairsDrill);
    refreshConfusedPairsBadge();
    attachLearnedVocabTracker('wt2EssayInput', 'wt2LearnedVocabBar', 250);
    attachLearnedVocabTracker('wt1EssayInput', 'wt1LearnedVocabBar', 150);
    attachLearnedVocabTracker('speakingTranscriptInput', 'spLearnedVocabBar', 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(initV49, 300));
  } else {
    setTimeout(initV49, 300);
  }
})();
