(function initBandforgeV82() {
  const BRIDGE_KEY = 'bandforge_active_vocab_bridge_v82';

  function esc82(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ==================== 1. AI DICTIONARY DIRECT JUMP ====================
  window.openWordInAiDictionary = function (word) {
    const clean = String(word || '').trim();
    if (!clean) return;
    if (typeof openTool === 'function') openTool('vocab');
    const inp = document.getElementById('vocabLookupInput');
    if (inp) inp.value = clean;
    setTimeout(() => {
      if (typeof window.runAiDictionaryLookup === 'function') {
        window.runAiDictionaryLookup(clean, false);
      }
    }, 60);
  };

  // ==================== 2. WRITING TASK 1 & TASK 2 RUBRIC / RESULT TOGGLE + HISTORY DRAWER ====================
  function showWritingResultMode(kind) {
    const rubric = document.getElementById(kind + 'RubricCard');
    const topBar = document.getElementById(kind + 'ResultTopBar');
    const resArea = document.getElementById(kind + 'ResultArea');
    if (rubric) rubric.classList.add('hidden');
    if (topBar) topBar.classList.remove('hidden');
    if (resArea) resArea.classList.remove('hidden');
  }

  function showWritingRubricMode(kind) {
    const rubric = document.getElementById(kind + 'RubricCard');
    const topBar = document.getElementById(kind + 'ResultTopBar');
    const resArea = document.getElementById(kind + 'ResultArea');
    if (rubric) rubric.classList.remove('hidden');
    if (topBar) topBar.classList.add('hidden');
    if (resArea) resArea.classList.add('hidden');
  }

  // Automatically reveal result area whenever gradeWt1Btn / gradeWt2Btn is clicked or saved submission loads
  ['wt1', 'wt2'].forEach((kind) => {
    const gradeBtn = document.getElementById(kind === 'wt1' ? 'gradeWt1Btn' : 'gradeWt2Btn');
    gradeBtn?.addEventListener('click', () => showWritingResultMode(kind), true);

    const toggleRubricBtn = document.getElementById(kind + 'ToggleRubricBtn');
    toggleRubricBtn?.addEventListener('click', () => {
      const rubric = document.getElementById(kind + 'RubricCard');
      const resArea = document.getElementById(kind + 'ResultArea');
      if (!rubric || !resArea) return;
      const showingRubric = !rubric.classList.contains('hidden');
      rubric.classList.toggle('hidden', showingRubric);
      resArea.classList.toggle('hidden', !showingRubric);
      toggleRubricBtn.textContent = showingRubric ? '📋 4 Tiêu chí' : '📊 Xem kết quả';
    });

    const retakeBtn = document.getElementById(kind === 'wt1' ? 'retakeWt1Btn' : 'retakeWt2Btn');
    retakeBtn?.addEventListener('click', () => {
      setTimeout(() => showWritingRubricMode(kind), 20);
    });

    const guideBtn = document.getElementById(kind + 'GuideToggleBtn');
    const guideBox = document.getElementById(kind + 'GuideBox');
    guideBtn?.addEventListener('click', () => {
      guideBox?.classList.toggle('hidden');
      document.getElementById(kind + 'HistoryDrawer')?.classList.add('hidden');
    });

    const histBtn = document.getElementById(kind + 'HistoryDrawerBtn');
    const histDrawer = document.getElementById(kind + 'HistoryDrawer');
    histBtn?.addEventListener('click', () => {
      guideBox?.classList.add('hidden');
      if (!histDrawer) return;
      const isHidden = histDrawer.classList.contains('hidden');
      if (isHidden) renderWritingHistoryDrawer(kind);
      histDrawer.classList.toggle('hidden', !isHidden);
    });
  });

  function getSavedSubmissions(kind) {
    try {
      const arr = (typeof state !== 'undefined' && Array.isArray(state.officialSubmissions))
        ? state.officialSubmissions
        : [];
      return arr.filter((x) => x && x.kind === kind);
    } catch { return []; }
  }

  function updateHistoryCountBadges() {
    ['wt1', 'wt2'].forEach((kind) => {
      const badge = document.getElementById(kind + 'HistoryCountBadge');
      if (!badge) return;
      const count = getSavedSubmissions(kind).length;
      if (count > 0) {
        badge.textContent = String(count);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    });
  }

  function renderWritingHistoryDrawer(kind) {
    const drawer = document.getElementById(kind + 'HistoryDrawer');
    if (!drawer) return;
    const items = getSavedSubmissions(kind);
    if (!items.length) {
      drawer.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="text-sm font-bold text-white">🕒 Lịch sử chấm ${kind === 'wt1' ? 'Writing Task 1' : 'Writing Task 2'}</div>
          <button type="button" data-close-hist="${kind}" class="text-xs text-slate-400 hover:text-white">✕ Đóng</button>
        </div>
        <p class="text-xs text-slate-400">Chưa có bài chấm nào được lưu. Sau khi bạn bấm chấm bài, hệ thống sẽ tự động lưu đề bài, bài viết và toàn bộ nhận xét 4 tiêu chí tại đây.</p>`;
    } else {
      drawer.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="text-sm font-bold text-white">🕒 Lịch sử chấm ${kind === 'wt1' ? 'Writing Task 1' : 'Writing Task 2'} (${items.length} bài)</div>
          <button type="button" data-close-hist="${kind}" class="text-xs text-slate-400 hover:text-white">✕ Đóng</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          ${items.map((s) => `
            <div class="rounded-xl bg-[#0b1120] border border-slate-700/80 hover:border-teal-400/50 p-3 flex items-start justify-between gap-2 transition">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md bg-teal-500/20 border border-teal-400/40 text-teal-200 text-[11px] font-extrabold">Band ${esc82(s.overall)}</span>
                  <span class="text-[11px] text-slate-400">${esc82(s.date || '')} · ${esc82(s.wordCount || 0)} từ</span>
                </div>
                <div class="text-xs text-slate-200 font-semibold mt-1 line-clamp-2">${esc82((s.prompt || 'IELTS Writing Practice').slice(0, 110))}</div>
              </div>
              <button type="button" data-open-hist-id="${esc82(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-teal-600/80 hover:bg-teal-500 text-slate-950 text-[11px] font-extrabold shrink-0">Mở lại</button>
            </div>
          `).join('')}
        </div>`;
    }
    drawer.querySelector(`[data-close-hist="${kind}"]`)?.addEventListener('click', () => drawer.classList.add('hidden'));
    drawer.querySelectorAll('[data-open-hist-id]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.openHistId;
        if (typeof window.openSavedSubmissionInStudio === 'function') {
          window.openSavedSubmissionInStudio(id);
          showWritingResultMode(kind);
          drawer.classList.add('hidden');
        }
      });
    });
  }

  // Wrap openSavedSubmissionInStudio so opening any saved WT1/WT2 essay flips right panel to result mode
  if (typeof window.openSavedSubmissionInStudio === 'function' && !window.openSavedSubmissionInStudio._v82Wrapped) {
    const origOpenSaved = window.openSavedSubmissionInStudio;
    window.openSavedSubmissionInStudio = function (id) {
      const res = origOpenSaved.apply(this, arguments);
      try {
        const found = (state.officialSubmissions || []).find((x) => x.id === id);
        if (found && (found.kind === 'wt1' || found.kind === 'wt2')) {
          showWritingResultMode(found.kind);
        }
      } catch {}
      return res;
    };
    window.openSavedSubmissionInStudio._v82Wrapped = true;
  }

  // Wrap saveAndRenderOfficialGrade so count badges update immediately
  if (typeof window.saveAndRenderOfficialGrade === 'function' && !window.saveAndRenderOfficialGrade._v82Wrapped) {
    const origSaveGrade = window.saveAndRenderOfficialGrade;
    window.saveAndRenderOfficialGrade = function (args) {
      const r = origSaveGrade.apply(this, arguments);
      updateHistoryCountBadges();
      if (args && (args.kind === 'wt1' || args.kind === 'wt2')) {
        showWritingResultMode(args.kind);
      }
      return r;
    };
    window.saveAndRenderOfficialGrade._v82Wrapped = true;
  }

  // ==================== 3. TASK 1 DRAG-AND-DROP & CTRL+V SCREENSHOT PASTE ====================
  function loadWt1ChartFile(file) {
    if (!file || !String(file.type || '').startsWith('image/')) {
      if (typeof showToast === 'function') showToast('Vui lòng chọn hoặc dán tệp hình ảnh (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const preview = document.getElementById('wt1ImagePreview');
      const box = document.getElementById('wt1ImagePreviewBox');
      if (preview) preview.src = dataUrl;
      if (box) box.classList.remove('hidden');
      const parts = dataUrl.split(',');
      if (parts.length > 1) {
        try {
          wt1ImageBase64 = parts[1];
          wt1ImageMime = file.type || 'image/png';
        } catch {}
      }
      if (typeof showToast === 'function') showToast('📸 Đã đính kèm ảnh biểu đồ Task 1 — sẵn sàng đối chiếu số liệu!');
    };
    reader.readAsDataURL(file);
  }

  const dropZone = document.getElementById('wt1DropZone');
  const fileInput = document.getElementById('wt1ImageUpload');
  const clearImgBtn = document.getElementById('wt1ClearImageBtn');
  const wt1Panel = document.getElementById('tool-panel-wt1');

  if (dropZone && fileInput) {
    dropZone.addEventListener('click', (e) => {
      if (e.target !== fileInput) fileInput.click();
    });
    dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    ['dragenter', 'dragover'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropZone.classList.add('border-teal-400', 'bg-teal-950/30');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropZone.classList.remove('border-teal-400', 'bg-teal-950/30');
      });
    });
    dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) loadWt1ChartFile(file);
    });
  }

  if (wt1Panel) {
    wt1Panel.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            loadWt1ChartFile(file);
            break;
          }
        }
      }
    });
  }

  clearImgBtn?.addEventListener('click', () => {
    const preview = document.getElementById('wt1ImagePreview');
    const box = document.getElementById('wt1ImagePreviewBox');
    if (preview) preview.src = '';
    if (box) box.classList.add('hidden');
    if (fileInput) fileInput.value = '';
    try { wt1ImageBase64 = null; wt1ImageMime = null; } catch {}
    if (typeof showToast === 'function') showToast('Đã xóa ảnh biểu đồ Task 1.');
  });

  // ==================== 4. CROSS-MODULE VOCABULARY APPLICATION BRIDGE ====================
  function loadBridge() {
    try {
      const raw = localStorage.getItem(BRIDGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.words) && parsed.words.length) return parsed;
      }
    } catch {}
    return null;
  }

  function saveBridge(data) {
    try { localStorage.setItem(BRIDGE_KEY, JSON.stringify(data)); } catch {}
  }

  function buildDefaultBridgeFromLearned() {
    // Pull up to 10 most recent SRS/vocabBank words or first completed lesson words
    const words = [];
    const seen = new Set();
    const pushWord = (wObj) => {
      const w = String(wObj?.w || wObj?.word || '').trim();
      if (!w || seen.has(w.toLowerCase())) return;
      seen.add(w.toLowerCase());
      words.push({
        w,
        ipa: wObj.ipa || '',
        vi: wObj.vi || wObj.meaning || '',
        pos: wObj.pos || '',
        usage: wObj.usage || wObj.coll || '',
        ex: wObj.ex || wObj.example || ''
      });
    };

    try {
      if (Array.isArray(state?.vocabBank) && state.vocabBank.length) {
        state.vocabBank.slice(0, 12).forEach(pushWord);
      }
    } catch {}

    if (words.length < 6) {
      try {
        const allTopics = [].concat(
          typeof VOCAB_TOPICS !== 'undefined' ? VOCAB_TOPICS : [],
          typeof VOCAB_CEFR_TOPICS !== 'undefined' ? VOCAB_CEFR_TOPICS : []
        );
        for (const t of allTopics) {
          for (const l of (t.lessons || [])) {
            const p = state?.vocabProgress?.[l.id];
            if (p && ((p.stars || 0) > 0 || p.quizDone || p.flashDone)) {
              (l.words || []).slice(0, 8).forEach(pushWord);
              if (words.length >= 10) break;
            }
          }
          if (words.length >= 10) break;
        }
      } catch {}
    }

    if (!words.length) {
      // High-value starter IELTS set so users see the bridge working on Day 1
      [
        { w: 'mitigate', ipa: '/ˈmɪt.ɪ.ɡeɪt/', vi: 'giảm thiểu tác động tiêu cực', pos: 'verb', usage: 'mitigate climate change', ex: 'Governments must take action to mitigate the effects of climate change.' },
        { w: 'sustainable', ipa: '/səˈsteɪ.nə.bəl/', vi: 'bền vững', pos: 'adj', usage: 'sustainable development', ex: 'Investing in public transport promotes sustainable urban development.' },
        { w: 'curriculum', ipa: '/kəˈrɪk.jə.ləm/', vi: 'chương trình giảng dạy', pos: 'noun', usage: 'national curriculum', ex: 'Schools should update the curriculum to include financial literacy.' },
        { w: 'urban sprawl', ipa: '/ˌɜː.bən ˈsprɔːl/', vi: 'sự mở rộng đô thị tràn lan', pos: 'noun phrase', usage: 'curb urban sprawl', ex: 'Uncontrolled urban sprawl puts immense pressure on local infrastructure.' },
        { w: 'productivity', ipa: '/ˌprɒd.ʌkˈtɪv.ə.ti/', vi: 'năng suất lao động', pos: 'noun', usage: 'boost productivity', ex: 'Flexible working hours can significantly boost employee productivity.' },
        { w: 'alleviate', ipa: '/əˈliː.vi.eɪt/', vi: 'làm dịu bớt, giảm nhẹ', pos: 'verb', usage: 'alleviate traffic congestion', ex: 'Expanding metro networks helps alleviate severe traffic congestion.' }
      ].forEach(pushWord);
    }

    return {
      sourceTitle: 'Từ vựng BandForge trọng tâm',
      topicTitle: 'IELTS Core',
      words: words.slice(0, 10)
    };
  }

  function getActiveBridge() {
    return loadBridge() || buildDefaultBridgeFromLearned();
  }

  function termUsedInText(term, text) {
    if (!term || !text) return false;
    if (typeof termMatchesText === 'function') return termMatchesText(term, text);
    const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${esc}`, 'i').test(text);
  }

  // Render live Target Vocab Checklist Tray in Writing T2, Writing T1, and Speaking
  function renderTargetTray(trayId, inputId, accent) {
    const tray = document.getElementById(trayId);
    const inp = document.getElementById(inputId);
    if (!tray) return;
    const bridge = getActiveBridge();
    if (!bridge || !bridge.words.length) {
      tray.classList.add('hidden');
      return;
    }
    tray.classList.remove('hidden');
    const txt = inp ? inp.value : '';
    let usedCount = 0;
    const pillsHtml = bridge.words.map((item) => {
      const used = termUsedInText(item.w, txt);
      if (used) usedCount++;
      const cls = used
        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400/40'
        : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-teal-400/60';
      return `<button type="button" data-bridge-word="${esc82(item.w)}" title="${esc82(item.vi)} (${esc82(item.ipa)}) — Bấm để tra AI Dictionary" class="px-2.5 py-1 rounded-full border text-[11px] font-semibold transition flex items-center gap-1 ${cls}">
        <span>${used ? '✓' : '○'}</span>
        <span>${esc82(item.w)}</span>
        ${item.vi ? `<span class="text-[10px] opacity-75 hidden sm:inline">· ${esc82(item.vi.split(/[;,]/)[0].slice(0, 22))}</span>` : ''}
      </button>`;
    }).join('');

    tray.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-${accent}-300">🎯 Ứng dụng từ vựng đã học</span>
          <span class="text-[11px] text-slate-400">(${esc82(bridge.sourceTitle)})</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold">Đã dùng ${usedCount}/${bridge.words.length}</span>
          <button type="button" data-bridge-sync="${trayId}" title="Đồng bộ từ vựng mới học gần nhất" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-300">↻ Đồng bộ mới nhất</button>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">${pillsHtml}</div>
      <div class="text-[10.5px] text-slate-400">Gõ các từ trên vào bài để tự động tích xanh ✅ · Bấm vào bất kỳ từ nào để mở phân tích 8 phần trong <strong>AI Dictionary</strong>.</div>
    `;

    tray.querySelectorAll('[data-bridge-word]').forEach((b) => {
      b.addEventListener('click', () => window.openWordInAiDictionary(b.dataset.bridgeWord));
    });
    tray.querySelector(`[data-bridge-sync="${trayId}"]`)?.addEventListener('click', () => {
      const fresh = buildDefaultBridgeFromLearned();
      saveBridge(fresh);
      refreshAllBridgeTrays();
      if (typeof showToast === 'function') showToast('↻ Đã đồng bộ bộ từ vựng mới học gần nhất!');
    });
  }

  // ==================== 5. AI VOCAB REWRITE LAB INSIDE #view-rewrite ====================
  let rwLabSelectedIdx = 0;
  function renderVocabRewriteLab() {
    const tray = document.getElementById('rwTargetVocabTray');
    if (!tray) return;
    const bridge = getActiveBridge();
    if (!bridge || !bridge.words.length) {
      tray.classList.add('hidden');
      return;
    }
    tray.classList.remove('hidden');
    if (rwLabSelectedIdx >= bridge.words.length) rwLabSelectedIdx = 0;
    const active = bridge.words[rwLabSelectedIdx];

    tray.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-xs font-extrabold uppercase tracking-wider text-teal-300">🚀 AI Vocab → Sentence Rewrite Lab</div>
          <div class="text-xs text-slate-300 mt-0.5">Ứng dụng ngay bộ từ <strong>${esc82(bridge.sourceTitle)}</strong> vào viết câu hoàn chỉnh chuẩn IELTS &amp; chấm AI tức thì.</div>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" id="rwLabToWt2Btn" class="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold">📝 Sang Writing T2</button>
          <button type="button" id="rwLabToSpBtn" class="px-2.5 py-1 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 border border-amber-400/40 text-amber-200 text-[11px] font-bold">🎤 Sang Speaking</button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${bridge.words.map((item, i) => `
          <button type="button" data-rw-lab-idx="${i}" class="px-2.5 py-1 rounded-full text-xs font-bold border transition ${
            i === rwLabSelectedIdx
              ? 'bg-teal-400 text-slate-950 border-teal-300 shadow'
              : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-teal-400/60'
          }">${esc82(item.w)}</button>
        `).join('')}
      </div>

      <div class="rounded-xl bg-[#0b1120] border border-slate-700/80 p-3.5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-base font-extrabold text-white">${esc82(active.w)}</span>
            ${active.ipa ? `<span class="text-xs font-mono text-teal-300">${esc82(active.ipa)}</span>` : ''}
            ${active.pos ? `<span class="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold">${esc82(active.pos)}</span>` : ''}
            <span class="text-xs text-emerald-300 font-semibold">— ${esc82(active.vi)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" id="rwLabSpeakBtn" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">🔊 Nghe</button>
            <button type="button" id="rwLabDictBtn" class="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/40 text-teal-200 text-xs font-semibold">📖 AI Dictionary</button>
          </div>
        </div>
        ${active.usage ? `<div class="text-xs text-slate-400">Collocation gợi ý: <span class="text-teal-200 font-semibold">${esc82(active.usage)}</span></div>` : ''}
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="rwLabSentenceInput" type="text" placeholder="Đặt 1 câu IELTS hoàn chỉnh sử dụng '${esc82(active.w)}'..." class="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400" />
          <button type="button" id="rwLabCheckBtn" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:brightness-110 text-slate-950 text-xs sm:text-sm font-extrabold shrink-0">✨ Chấm câu AI</button>
        </div>
        <div id="rwLabFeedback" class="hidden rounded-xl bg-slate-900/90 border border-teal-500/30 p-3 text-xs text-slate-200 leading-relaxed space-y-1"></div>
      </div>
    `;

    tray.querySelectorAll('[data-rw-lab-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        rwLabSelectedIdx = parseInt(b.dataset.rwLabIdx, 10) || 0;
        renderVocabRewriteLab();
      });
    });
    document.getElementById('rwLabSpeakBtn')?.addEventListener('click', () => {
      if (typeof speakText === 'function') speakText(active.w);
    });
    document.getElementById('rwLabDictBtn')?.addEventListener('click', () => window.openWordInAiDictionary(active.w));
    document.getElementById('rwLabToWt2Btn')?.addEventListener('click', () => window.applyVocabBridgeTo('wt2', bridge));
    document.getElementById('rwLabToSpBtn')?.addEventListener('click', () => window.applyVocabBridgeTo('speaking', bridge));

    const checkBtn = document.getElementById('rwLabCheckBtn');
    const sentInp = document.getElementById('rwLabSentenceInput');
    const fb = document.getElementById('rwLabFeedback');

    const runCheck = async () => {
      const sentence = (sentInp?.value || '').trim();
      if (!sentence) {
        if (typeof showToast === 'function') showToast(`Hãy viết 1 câu có chứa "${active.w}" trước nhé!`);
        sentInp?.focus();
        return;
      }
      fb.classList.remove('hidden');
      const containsTarget = termUsedInText(active.w, sentence);
      fb.innerHTML = '<div class="text-teal-300 animate-pulse">⏳ Đang chấm độ tự nhiên, collocation &amp; ngữ pháp...</div>';

      const res = await callGemini({
        systemInstruction: `You are an IELTS Lexical Resource & Grammar Examiner. Grade the student's 1-sentence practice using the target word "${active.w}" (${active.pos || ''}, meaning: ${active.vi || ''}).
Reply concisely in Vietnamese + English with 4 bullets:
1. **Điểm câu (Band X.X/9.0)** & kiểm tra dùng đúng từ loại/collocation của "${active.w}".
2. **Sửa lỗi (nếu có)**: *câu gốc* → **câu sửa chuẩn**.
3. **Nâng cấp Band 7.5+**: 1 câu tự nhiên hơn giữ nguyên ý của học viên.
4. **Mẹo nhớ nhanh**: 1 collocation đắt giá nhất của "${active.w}".`,
        prompt: `Target word: ${active.w}\nStudent sentence: ${sentence}`,
        fallbackGenerator: () => {
          const wc = sentence.split(/\s+/).length;
          const status = containsTarget
            ? `✅ Bạn đã đưa chính xác từ **"${active.w}"** vào câu (${wc} từ).`
            : `⚠️ Câu của bạn chưa thấy xuất hiện từ mục tiêu **"${active.w}"** — hãy bổ sung vào nhé.`;
          const exLine = active.ex ? `\n- **Câu mẫu tham khảo:** *${active.ex}*` : '';
          const colLine = active.usage ? `\n- **Collocation nên dùng:** \`${active.usage}\`` : '';
          return `**Đánh giá nhanh (Offline Mode)**\n- ${status}\n- ${wc >= 8 ? 'Độ dài câu ổn để diễn đạt trọn ý IELTS.' : 'Hãy mở rộng thêm lý do hoặc kết quả (because / which leads to...) để câu đạt Band 6.5+.'}${colLine}${exLine}\n- *Kết nối Gemini API Key để AI chấm chi tiết từng lỗi ngữ pháp & tự nhiên hóa câu lên Band 7.5+.*`;
        }
      });
      fb.innerHTML = typeof simpleMarkdown === 'function' ? simpleMarkdown(res.text) : esc82(res.text);
    };

    checkBtn?.addEventListener('click', runCheck);
    sentInp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runCheck(); } });
  }

  function refreshAllBridgeTrays() {
    renderTargetTray('wt2TargetVocabTray', 'wt2EssayInput', 'teal');
    renderTargetTray('wt1TargetVocabTray', 'wt1EssayInput', 'emerald');
    renderTargetTray('spTargetVocabTray', 'speakingTranscriptInput', 'amber');
    renderVocabRewriteLab();
  }

  // Bind real-time re-render when typing in WT2, WT1, or Speaking
  document.getElementById('wt2EssayInput')?.addEventListener('input', () => renderTargetTray('wt2TargetVocabTray', 'wt2EssayInput', 'teal'));
  document.getElementById('wt1EssayInput')?.addEventListener('input', () => renderTargetTray('wt1TargetVocabTray', 'wt1EssayInput', 'emerald'));
  document.getElementById('speakingTranscriptInput')?.addEventListener('input', () => renderTargetTray('spTargetVocabTray', 'speakingTranscriptInput', 'amber'));

  // ==================== 6. ONE-CLICK APPLY BRIDGE LAUNCHER ====================
  function pickTopicMatchedPrompt(kind, topicTitle) {
    const t = String(topicTitle || '').toLowerCase();
    const selId = kind === 'wt2' ? 'wt2PastExamSelect' : kind === 'wt1' ? 'wt1PastExamSelect' : 'spPastExamSelect';
    const sel = document.getElementById(selId);
    if (!sel || !sel.options || sel.options.length <= 1) return;
    const keywords = t.split(/[^a-z]+/).filter((k) => k.length >= 4);
    for (let i = 1; i < sel.options.length; i++) {
      const txt = (sel.options[i].textContent || '').toLowerCase();
      if (keywords.some((k) => txt.includes(k))) {
        sel.selectedIndex = i;
        sel.dispatchEvent(new Event('change'));
        return;
      }
    }
  }

  window.applyVocabBridgeTo = function (target, customBridge) {
    const bridge = customBridge || getActiveBridge();
    if (bridge && bridge.words && bridge.words.length) saveBridge(bridge);
    document.getElementById('vocabModal')?.classList.add('hidden');
    refreshAllBridgeTrays();

    if (target === 'rewrite') {
      if (typeof switchView === 'function') switchView('rewrite');
      if (typeof showToast === 'function') showToast(`✍️ Đã nạp ${bridge.words.length} từ vào Sentence Rewrite Lab!`);
    } else if (target === 'wt2') {
      if (typeof openTool === 'function') openTool('wt2');
      const p = document.getElementById('wt2PromptInput');
      if (p && !p.value.trim()) pickTopicMatchedPrompt('wt2', bridge.topicTitle || bridge.sourceTitle);
      if (typeof showToast === 'function') showToast(`📝 Đã nạp ${bridge.words.length} từ mục tiêu vào Writing Task 2!`);
    } else if (target === 'wt1') {
      if (typeof openTool === 'function') openTool('wt1');
      if (typeof showToast === 'function') showToast(`📊 Đã nạp ${bridge.words.length} từ mục tiêu vào Writing Task 1!`);
    } else if (target === 'speaking') {
      if (typeof openTool === 'function') openTool('speaking-ai');
      const q = document.getElementById('speakingQuestionInput');
      if (q && !q.value.trim()) pickTopicMatchedPrompt('speaking', bridge.topicTitle || bridge.sourceTitle);
      if (typeof showToast === 'function') showToast(`🎤 Đã nạp ${bridge.words.length} từ mục tiêu vào Speaking AI Coach!`);
    }
  };

  // ==================== 7. AUTO-INJECT "ỨNG DỤNG NGAY" BAR IN VOCAB MODAL & HUB ====================
  function extractWordsFromModalMeta() {
    const metaText = (document.getElementById('vmMetaLabel')?.textContent || '').trim();
    if (!metaText) return null;
    try {
      const allTopics = [].concat(
        typeof VOCAB_TOPICS !== 'undefined' ? VOCAB_TOPICS : [],
        typeof VOCAB_CEFR_TOPICS !== 'undefined' ? VOCAB_CEFR_TOPICS : [],
        typeof VOCAB_COLLOC_TOPICS !== 'undefined' ? VOCAB_COLLOC_TOPICS : [],
        typeof VOCAB_PHRASAL_TOPICS !== 'undefined' ? VOCAB_PHRASAL_TOPICS : [],
        typeof VOCAB_EVERYDAY_TOPICS !== 'undefined' ? VOCAB_EVERYDAY_TOPICS : [],
        typeof VOCAB_PREPOSITIONS_TOPICS !== 'undefined' ? VOCAB_PREPOSITIONS_TOPICS : [],
        typeof VOCAB_TASK1_TRENDS_TOPICS !== 'undefined' ? VOCAB_TASK1_TRENDS_TOPICS : [],
        typeof VOCAB_TASK1_MAPS_TOPICS !== 'undefined' ? VOCAB_TASK1_MAPS_TOPICS : []
      );
      for (const t of allTopics) {
        for (const l of (t.lessons || [])) {
          if (metaText.includes(l.title) || (metaText.includes(t.title) && l.words && l.words.length)) {
            if (metaText.includes(l.title)) {
              return {
                sourceTitle: `${t.title} · ${l.title}`,
                topicTitle: t.title,
                words: (l.words || []).slice(0, 10).map((w) => ({
                  w: w.w, ipa: w.ipa || '', vi: w.vi || '', pos: w.pos || '', usage: w.coll || w.usage || '', ex: w.ex || ''
                }))
              };
            }
          }
        }
      }
    } catch {}
    return null;
  }

  function injectModalApplyBar() {
    const body = document.getElementById('vocabModalBody');
    if (!body || body.querySelector('#v82ModalApplyBar')) return;
    const detected = extractWordsFromModalMeta();
    if (!detected || !detected.words.length) return;
    // Automatically remember this lesson as the user's latest active vocabulary set
    saveBridge(detected);
    refreshAllBridgeTrays();

    const bar = document.createElement('div');
    bar.id = 'v82ModalApplyBar';
    bar.className = 'mt-4 rounded-2xl bg-gradient-to-r from-teal-950/60 via-slate-900 to-indigo-950/60 border border-teal-400/35 p-3.5 space-y-2';
    bar.innerHTML = `
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-xs font-extrabold text-teal-300">🚀 Ứng dụng ngay ${detected.words.length} từ bài này vào bài thi thật:</span>
        <span class="text-[10.5px] text-slate-400">Tự động ghim checklist từ vựng &amp; chấm AI</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-apply-to="rewrite" class="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-xs font-bold transition">✍️ Viết lại câu (Rewrite)</button>
        <button type="button" data-apply-to="wt2" class="px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-200 text-xs font-bold transition">📝 Writing Task 2</button>
        <button type="button" data-apply-to="wt1" class="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition">📊 Writing Task 1</button>
        <button type="button" data-apply-to="speaking" class="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-xs font-bold transition">🎤 Speaking AI</button>
      </div>
    `;
    bar.querySelectorAll('[data-apply-to]').forEach((b) => {
      b.addEventListener('click', () => window.applyVocabBridgeTo(b.dataset.applyTo, detected));
    });
    body.appendChild(bar);
  }

  // Observe vocabModalBody so whenever a lesson/quiz/pronunciation opens, the Apply Bar attaches cleanly
  const vBody = document.getElementById('vocabModalBody');
  if (vBody && typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(() => {
      if (!vBody.querySelector('#v82ModalApplyBar') && vBody.innerHTML.trim().length > 100) {
        injectModalApplyBar();
      }
    });
    mo.observe(vBody, { childList: true });
  }

  // ==================== 8. INJECT TARGET VOCAB INTO GEMINI GRADING PROMPTS ====================
  if (typeof window.callGemini === 'function' && !window.callGemini._v82BridgeWrapped) {
    const origCallGemini = window.callGemini;
    window.callGemini = function (opts) {
      try {
        if (opts && typeof opts.prompt === 'string' && /(Student Essay:|Essay:|Student Transcript:|Speaking)/i.test(opts.prompt)) {
          const bridge = loadBridge();
          if (bridge && Array.isArray(bridge.words) && bridge.words.length) {
            const wordList = bridge.words.map((x) => x.w).join(', ');
            opts = Object.assign({}, opts, {
              prompt: opts.prompt + `\n\n[Active Learned Vocabulary Target (${bridge.sourceTitle}): ${wordList} — If the student used any of these words, briefly praise accurate usage or correct collocation/grammar slips in Lexical Resource.]`
            });
          }
        }
      } catch {}
      return origCallGemini.call(this, opts);
    };
    window.callGemini._v82BridgeWrapped = true;
  }

  // Initialize safely after all scripts load
  setTimeout(() => {
    updateHistoryCountBadges();
    refreshAllBridgeTrays();
  }, 50);
})();
