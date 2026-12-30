// BandForge.ai v133 — Official IELTS Speaking Exam Studio (Part 1 · Part 2 Cue Card · Part 3)
// Built directly into the Speaking Practice tab with TTS Examiner, 1m Prep / 2m Speak timers,
// MediaRecorder playback, Web Speech API live transcript, and 4-Criteria Gemini Examiner Grading.
// Zero regex lookbehinds for 100% iOS WebKit compatibility.
(function () {
  if (window.__bfSpeakingStudioV133Loaded) return;
  window.__bfSpeakingStudioV133Loaded = true;

  var activeTimerInt = null;
  var mediaRecorder = null;
  var mediaChunks = [];
  var mediaStream = null;
  var recognition = null;
  var isListeningStt = false;

  // Persist user transcripts & notes per itemId across Part switches in session
  var speakingDraftStore = {};

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveSpeakingItem() {
    var sel = document.getElementById('practiceItemSelect');
    var selId = sel ? String(sel.value || '').trim() : '';
    if (typeof window.getAllPracticeItems === 'function') {
      var all = window.getAllPracticeItems();
      if (selId) {
        for (var i = 0; i < all.length; i++) {
          if (all[i] && all[i].id === selId) return all[i];
        }
      }
      var h3 = document.querySelector('#practiceWorkspace h3');
      var title = h3 ? String(h3.textContent || '').trim() : '';
      if (title) {
        for (var j = 0; j < all.length; j++) {
          if (all[j] && all[j].skill === 'speaking' && all[j].title === title) return all[j];
        }
      }
    }
    return null;
  }

  // Parse Cambridge Speaking content cleanly into Part 1, Part 2 (Cue Card + bullets), and Part 3
  function parseSpeakingParts(item) {
    var raw = String((item && item.content) || '').trim();
    var result = {
      hasStandard3Parts: false,
      part1: { title: 'Part 1 — Introduction & Interview', prompts: [] },
      part2: { title: 'Part 2 — Individual Long Turn (Cue Card)', mainPrompt: '', bullets: [] },
      part3: { title: 'Part 3 — Two-Way Discussion', prompts: [] }
    };

    var isCombinedTopic = /^PART\s*1[–\-]3\s*TOPIC\s*:/i.test(raw);
    var p1Match = !isCombinedTopic && raw.match(/PART\s*1(?:\s*\([^)]*\))?\s*[—–\-:]\s*([\s\S]*?)(?=PART\s*2(?:\s*\([^)]*\))?\s*[—–\-:]|$)/i);
    var p2Match = !isCombinedTopic && raw.match(/PART\s*2(?:\s*\([^)]*\))?\s*[—–\-:]\s*([\s\S]*?)(?=PART\s*3(?:\s*\([^)]*\))?\s*[—–\-:]|$)/i);
    var p3Match = !isCombinedTopic && raw.match(/PART\s*3(?:\s*\([^)]*\))?\s*[—–\-:]\s*([\s\S]*)$/i);

    if (p1Match || p2Match || p3Match) {
      result.hasStandard3Parts = true;

      if (p1Match) {
        var p1Lines = p1Match[1].trim().split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
        if (p1Lines.length) {
          var first1 = p1Lines[0].replace(/:$/, '').trim();
          if (first1.length < 70 && p1Lines.length > 1) {
            result.part1.title = 'Part 1 — ' + first1;
            p1Lines = p1Lines.slice(1);
          }
          p1Lines.forEach(function (line) {
            var cleaned = line.replace(/^[•\-\*]\s*/, '').trim();
            if (cleaned) result.part1.prompts.push(cleaned);
          });
        }
      }

      if (p2Match) {
        var p2Lines = p2Match[1].trim().split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
        var rest2 = [];
        p2Lines.forEach(function (line, idx) {
          if (idx === 0 && /^cue card/i.test(line)) return;
          if (/^(?:cover|you should say)\s*:/i.test(line)) {
            var after = line.replace(/^(?:cover|you should say)\s*:/i, '').trim();
            after.split(/\s*[·•;]\s*/).forEach(function (b) {
              if (b.trim()) result.part2.bullets.push(b.trim());
            });
          } else if (/^[•\-\*]\s*/.test(line)) {
            result.part2.bullets.push(line.replace(/^[•\-\*]\s*/, '').trim());
          } else {
            rest2.push(line);
          }
        });
        var joined2 = rest2.join(' ').trim();
        var inlineSay = joined2.split(/You should say\s*:/i);
        result.part2.mainPrompt = (inlineSay[0] || joined2).trim();
        if (inlineSay[1] && !result.part2.bullets.length) {
          inlineSay[1].split(/\s*[,;·•]\s*/).forEach(function (b) {
            var cb = b.replace(/^and\s+/i, '').replace(/\.$/, '').trim();
            if (cb) result.part2.bullets.push(cb);
          });
        }
      }

      if (p3Match) {
        var p3Lines = p3Match[1].trim().split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
        if (p3Lines.length) {
          var first3 = p3Lines[0].replace(/:$/, '').trim();
          if (first3.length < 90 && p3Lines.length > 1) {
            result.part3.title = 'Part 3 — ' + first3;
            p3Lines = p3Lines.slice(1);
          }
          p3Lines.forEach(function (line) {
            var cleaned = line.replace(/^[•\-\*]\s*/, '').trim();
            if (cleaned) result.part3.prompts.push(cleaned);
          });
        }
      }
      return result;
    }

    // Legacy Cam 1-5 format: "CANDIDATE CUE CARD: ... Follow-up: ..."
    var followSplit = raw.split(/Follow-up\s*:/i);
    var mainCard = (followSplit[0] || raw).replace(/^CANDIDATE CUE CARD\s*:\s*/i, '').trim();
    var followUp = (followSplit[1] || '').trim();

    result.part1.title = 'Part 1 — Warm-up & Context';
    result.part1.prompts = [
      'Introduce yourself briefly and share your personal experience related to: ' + ((item && item.title) || 'this topic') + '.'
    ];
    result.part2.title = 'Part 2 — Candidate Cue Card';
    var askSplit = mainCard.split(/(?:Ask about|Discuss)\s*:/i);
    result.part2.mainPrompt = (askSplit[0] || mainCard).trim();
    if (askSplit[1]) {
      askSplit[1].split(/\s*[,;·•]\s*/).forEach(function (b) {
        var cleanB = b.replace(/\.$/, '').trim();
        if (cleanB) result.part2.bullets.push(cleanB);
      });
    }
    result.part3.title = 'Part 3 — Follow-up Discussion';
    result.part3.prompts = followUp ? [followUp] : ['Expand on the broader social or academic implications of this topic.'];
    return result;
  }

  function speakExaminer(text, accent) {
    var clean = String(text || '').trim();
    if (!clean) return;
    if (typeof speakText === 'function') {
      speakText(clean, { accent: accent || 'en-GB', rate: 0.96 });
      return;
    }
    if (typeof window.speakText === 'function') {
      window.speakText(clean, { accent: accent || 'en-GB', rate: 0.96 });
      return;
    }
    if ('speechSynthesis' in window) {
      try {
        var ss = window.speechSynthesis;
        if (ss.speaking || ss.pending) ss.cancel();
        if (typeof ss.resume === 'function') ss.resume();
        var utter = new SpeechSynthesisUtterance(clean);
        utter.lang = accent || 'en-GB';
        utter.rate = 0.96;
        utter.volume = 1.0;
        window.__bfLastUtterance = utter;
        ss.speak(utter);
      } catch (e) {}
    }
  }

  function stopTimersAndMedia() {
    if (activeTimerInt) { clearInterval(activeTimerInt); activeTimerInt = null; }
    if (recognition && isListeningStt) {
      try { recognition.stop(); } catch (e) {}
      isListeningStt = false;
    }
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      try { mediaRecorder.stop(); } catch (e) {}
    }
    if (mediaStream) {
      try { mediaStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      mediaStream = null;
    }
  }

  function wordCount(str) {
    var t = String(str || '').trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function buildOfflineSpeakingFeedback(partLabel, promptText, answerText) {
    var wc = wordCount(answerText);
    var words = String(answerText || '').toLowerCase().match(/[a-z']+/g) || [];
    var uniq = {};
    words.forEach(function (w) { uniq[w] = true; });
    var uniqueCount = Object.keys(uniq).length;
    var ttr = words.length ? (uniqueCount / words.length) : 0;

    var markers = ['however', 'moreover', 'furthermore', 'on the other hand', 'for instance', 'for example', 'actually', 'honestly', 'in particular', 'as a result', 'personally', 'to be honest', 'nevertheless', 'whereas'];
    var usedMarkers = markers.filter(function (m) {
      return String(answerText || '').toLowerCase().indexOf(m) !== -1;
    });

    var targetWc = partLabel.indexOf('2') !== -1 ? 180 : 60;
    var lenScore = wc >= targetWc ? 7.0 : (wc >= targetWc * 0.65 ? 6.0 : (wc >= 25 ? 5.5 : 4.5));
    var lexScore = ttr >= 0.58 && wc >= 40 ? 6.5 : (ttr >= 0.48 ? 6.0 : 5.5);
    var fcScore = Math.min(7.5, lenScore + (usedMarkers.length >= 2 ? 0.5 : 0));
    var overall = Math.round(((fcScore + lexScore + lenScore + 6.0) / 4) * 2) / 2;

    return (
      '### Đánh giá nhanh Speaking (' + partLabel + ' — Offline Diagnostic)\n' +
      '- **Estimated Band:** **' + overall.toFixed(1) + '** _(Nhập Gemini API Key để chấm chuyên sâu theo chuẩn Giám khảo IELTS)_\n' +
      '- **Fluency & Coherence (FC):** ' + fcScore.toFixed(1) + ' — Độ dài hiện tại: **' + wc + ' từ** (mục tiêu khuyến nghị cho ' + partLabel + ': ~' + targetWc + '+ từ). Discourse markers đã dùng: ' + (usedMarkers.length ? usedMarkers.join(', ') : 'chưa rõ — hãy thêm *For instance, On the other hand, Personally...*') + '.\n' +
      '- **Lexical Resource (LR):** ' + lexScore.toFixed(1) + ' — Từ vựng khác nhau: **' + uniqueCount + '/' + words.length + '** (' + Math.round(ttr * 100) + '% đa dạng từ).\n' +
      '- **Grammatical Range & Accuracy (GRA):** ' + lenScore.toFixed(1) + ' — Thử bổ sung câu điều kiện (*If I had the chance...*), mệnh đề quan hệ (*which really helped me...*), và đối chiếu quá khứ–hiện tại.\n' +
      '- **Pronunciation (PR):** Hãy nghe lại bản ghi âm của bạn để kiểm tra âm cuối (*-s/-ed*), trọng âm từ và ngữ điệu lên xuống tự nhiên.'
    );
  }

  function mountSpeakingStudio() {
    var ws = document.getElementById('practiceWorkspace');
    if (!ws) return;
    var legacyBtn = document.getElementById('openSpeakingFromPracticeBtn');
    if (!legacyBtn) return; // Not in Speaking Practice tab

    var item = getActiveSpeakingItem();
    var itemId = item ? item.id : 'custom_speaking';
    if (ws.dataset.bfV133SpeakingMounted === itemId && document.getElementById('bfSpeakingStudioRoot')) return;
    ws.dataset.bfV133SpeakingMounted = itemId;

    stopTimersAndMedia();

    var parsed = parseSpeakingParts(item);
    if (!speakingDraftStore[itemId]) {
      speakingDraftStore[itemId] = { p1: '', p2Notes: '', p2: '', p3: '', activePart: 1, accent: 'en-GB' };
    }
    var state = speakingDraftStore[itemId];

    // Preserve the existing top header bar (with #practiceItemSelect) so switching tests works seamlessly
    var selEl = document.getElementById('practiceItemSelect');
    var topHeaderRow = selEl ? selEl.closest('div.flex') : ws.querySelector('div.flex');

    var studioRoot = document.createElement('div');
    studioRoot.id = 'bfSpeakingStudioRoot';
    studioRoot.className = 'space-y-4 mt-2';

    // Hide the bare legacy box & button cleanly (keeping button in DOM so any existing listener doesn't break)
    legacyBtn.classList.add('hidden');
    var prevContentDiv = legacyBtn.previousElementSibling;
    if (prevContentDiv && prevContentDiv.tagName === 'DIV') prevContentDiv.classList.add('hidden');

    var discourseChips = {
      1: ['To be honest,', 'Personally speaking,', 'Off the top of my head,', 'It really depends on', 'What I enjoy most is'],
      2: ['I\'d like to talk about', 'To give you some background,', 'What struck me most was', 'Looking back on it,', 'The reason why it stands out is'],
      3: ['From a broader perspective,', 'On the one hand... on the other hand,', 'A prime example of this is', 'In the long run,', 'It is undeniable that']
    };

    function renderStudioInner() {
      var curPart = state.activePart;
      var p1Done = wordCount(state.p1) >= 15;
      var p2Done = wordCount(state.p2) >= 30;
      var p3Done = wordCount(state.p3) >= 15;

      var partPromptHtml = '';
      var activePromptPlain = '';

      if (curPart === 1) {
        activePromptPlain = parsed.part1.title + '. ' + parsed.part1.prompts.join(' ');
        partPromptHtml =
          '<div class="rounded-2xl bg-[#0c1528] border border-sky-500/35 p-4 space-y-3">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div>' +
                '<div class="text-[10px] font-extrabold uppercase tracking-wider text-sky-400">IELTS Speaking · Part 1 (4–5 phút)</div>' +
                '<h4 class="text-sm font-extrabold text-white mt-0.5">' + esc(parsed.part1.title) + '</h4>' +
              '</div>' +
              '<button type="button" id="bfSpReadPromptBtn" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">🔊 Giám khảo đọc</button>' +
            '</div>' +
            '<div class="space-y-2">' +
              parsed.part1.prompts.map(function (q, qi) {
                return '<div class="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">' +
                  '<span><strong class="text-sky-300 mr-1">Q' + (qi + 1) + '.</strong>' + esc(q) + '</span>' +
                  '<button type="button" data-read-line="' + esc(q) + '" class="shrink-0 px-2 py-1 rounded bg-slate-800 hover:bg-sky-600/40 text-sky-300 text-[10px] font-bold">🔊</button>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="text-[11px] text-slate-400 bg-slate-900/50 rounded-lg px-3 py-2 border border-slate-800/80">' +
              '💡 <strong class="text-slate-200">Công thức Part 1 (A–R–E):</strong> Trả lời trực tiếp (Answer) → Giải thích 1–2 ý (Reason) → Ví dụ ngắn cá nhân (Example), khoảng 3–4 câu/ý.' +
            '</div>' +
          '</div>';
      } else if (curPart === 2) {
        activePromptPlain = parsed.part2.mainPrompt + ' You should say: ' + parsed.part2.bullets.join(', ');
        partPromptHtml =
          '<div class="rounded-2xl bg-gradient-to-br from-[#131d36] to-[#0c1426] border border-amber-500/45 p-4 space-y-3 shadow-lg">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div>' +
                '<div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">IELTS Speaking · Part 2 Cue Card (1m chuẩn bị + 2m nói)</div>' +
                '<h4 class="text-sm font-extrabold text-white mt-0.5">' + esc(parsed.part2.title) + '</h4>' +
              '</div>' +
              '<button type="button" id="bfSpReadPromptBtn" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">🔊 Đọc đề Cue Card</button>' +
            '</div>' +
            '<div class="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2">' +
              '<p class="text-sm font-bold text-amber-100 leading-relaxed">' + esc(parsed.part2.mainPrompt || 'Describe the topic below in detail.') + '</p>' +
              (parsed.part2.bullets.length ? (
                '<div class="text-xs text-slate-300 font-semibold pt-1">You should say:</div>' +
                '<ul class="list-disc pl-5 space-y-1 text-xs text-slate-200">' +
                  parsed.part2.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') +
                '</ul>'
              ) : '') +
            '</div>' +
            '<div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">' +
              '<div class="flex items-center gap-2">' +
                '<span id="bfSpTimerBadge" class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">Sẵn sàng</span>' +
                '<span id="bfSpTimerClock" class="font-mono text-base font-extrabold text-white">01:00</span>' +
              '</div>' +
              '<div class="flex flex-wrap items-center gap-1.5">' +
                '<button type="button" id="bfSpStartPrepBtn" class="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold">⏱ 1 phút Chuẩn bị</button>' +
                '<button type="button" id="bfSpStartSpeakBtn" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold">🎤 2 phút Nói</button>' +
                '<button type="button" id="bfSpStopTimerBtn" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold">⏹ Dừng</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-amber-300 mb-1">📝 Giấy nháp 1 phút (Từ khóa: Who / What / Where / Why / Feelings)</label>' +
              '<textarea id="bfSpCueNotes" rows="2" placeholder="Ghi nhanh 4–6 từ khóa trước khi nói..." class="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400">' + esc(state.p2Notes) + '</textarea>' +
            '</div>' +
          '</div>';
      } else {
        activePromptPlain = parsed.part3.title + '. ' + parsed.part3.prompts.join(' ');
        partPromptHtml =
          '<div class="rounded-2xl bg-[#0c1528] border border-purple-500/35 p-4 space-y-3">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<div>' +
                '<div class="text-[10px] font-extrabold uppercase tracking-wider text-purple-400">IELTS Speaking · Part 3 (4–5 phút)</div>' +
                '<h4 class="text-sm font-extrabold text-white mt-0.5">' + esc(parsed.part3.title) + '</h4>' +
              '</div>' +
              '<button type="button" id="bfSpReadPromptBtn" class="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold">🔊 Giám khảo đọc</button>' +
            '</div>' +
            '<div class="space-y-2">' +
              parsed.part3.prompts.map(function (q, qi) {
                return '<div class="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">' +
                  '<span><strong class="text-purple-300 mr-1">Q' + (qi + 1) + '.</strong>' + esc(q) + '</span>' +
                  '<button type="button" data-read-line="' + esc(q) + '" class="shrink-0 px-2 py-1 rounded bg-slate-800 hover:bg-purple-600/40 text-purple-300 text-[10px] font-bold">🔊</button>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="text-[11px] text-slate-400 bg-slate-900/50 rounded-lg px-3 py-2 border border-slate-800/80">' +
              '💡 <strong class="text-slate-200">Công thức Part 3 (P–E–E–C):</strong> Quan điểm tổng quát (Point) → Phân tích nguyên nhân (Explain) → Ví dụ xã hội (Example) → Góc nhìn đối lập (Contrast).' +
            '</div>' +
          '</div>';
      }

      var curAnswerVal = curPart === 1 ? state.p1 : (curPart === 2 ? state.p2 : state.p3);
      var curWc = wordCount(curAnswerVal);

      studioRoot.innerHTML =
        // Stepper & Accent Bar
        '<div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-[#0c1528] border border-indigo-500/35">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button type="button" data-sp-part="1" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' +
              (curPart === 1 ? 'bg-sky-600 text-white border-sky-400 shadow-sm' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400/60') +
              '">Part 1 · Interview ' + (p1Done ? '✓' : '') + '</button>' +
            '<button type="button" data-sp-part="2" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' +
              (curPart === 2 ? 'bg-amber-600 text-white border-amber-400 shadow-sm' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/60') +
              '">Part 2 · Cue Card ' + (p2Done ? '✓' : '') + '</button>' +
            '<button type="button" data-sp-part="3" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ' +
              (curPart === 3 ? 'bg-purple-600 text-white border-purple-400 shadow-sm' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-purple-400/60') +
              '">Part 3 · Discussion ' + (p3Done ? '✓' : '') + '</button>' +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            '<select id="bfSpAccentSel" class="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-slate-200 font-semibold">' +
              '<option value="en-GB" ' + (state.accent === 'en-GB' ? 'selected' : '') + '>🇬🇧 Giọng Anh (UK)</option>' +
              '<option value="en-US" ' + (state.accent === 'en-US' ? 'selected' : '') + '>🇺🇸 Giọng Mỹ (US)</option>' +
            '</select>' +
            '<button type="button" id="bfSpOpenLegacyCoach" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-semibold">Speaking AI Coach ↗</button>' +
          '</div>' +
        '</div>' +

        // 2-column Studio Layout: Left = Official Prompt / Cue Card, Right = Mic + Transcript + Grading
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4">' +
          '<div class="lg:col-span-5 space-y-3">' +
            partPromptHtml +
            '<div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3 space-y-2">' +
              '<div class="text-[11px] font-bold text-indigo-300">✨ Cụm nối Band 7.0+ (Bấm để chèn vào bài nói)</div>' +
              '<div class="flex flex-wrap gap-1.5">' +
                (discourseChips[curPart] || []).map(function (ch) {
                  return '<button type="button" data-insert-phrase="' + esc(ch) + '" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400 text-[11px] text-slate-200 transition">' + esc(ch) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lg:col-span-7 space-y-3">' +
            '<div class="rounded-2xl bg-[#0c1528] border border-slate-800 p-4 space-y-3">' +
              '<div class="flex flex-wrap items-center justify-between gap-2">' +
                '<span class="text-xs font-extrabold text-white">🎙️ Phòng thu &amp; Bản ghi câu trả lời (Part ' + curPart + ')</span>' +
                '<span id="bfSpWcBadge" class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-bold text-indigo-300">' + curWc + ' từ</span>' +
              '</div>' +

              // Voice Controls
              '<div class="flex flex-wrap items-center gap-2">' +
                '<button type="button" id="bfSpRecAudioBtn" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5">● Ghi âm giọng nói</button>' +
                '<button type="button" id="bfSpSttBtn" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5">🗣️ Nói → Chữ (Live)</button>' +
                '<button type="button" id="bfSpClearAnsBtn" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold ml-auto">🗑 Xóa nháp</button>' +
              '</div>' +

              '<div id="bfSpRecStatus" class="hidden text-[11px] font-semibold text-rose-300 bg-rose-950/35 border border-rose-500/35 rounded-lg px-3 py-1.5"></div>' +
              '<audio id="bfSpPlaybackAudio" controls class="hidden w-full h-9"></audio>' +

              '<textarea id="bfSpAnswerInput" rows="7" placeholder="Bấm 🗣️ Nói → Chữ để ghi trực tiếp giọng nói của bạn, hoặc gõ/dán câu trả lời Part ' + curPart + ' vào đây để Giám khảo AI chấm điểm theo 4 tiêu chí FC / LR / GRA / PR..." class="w-full rounded-xl bg-[#081020] border border-slate-700 px-3.5 py-3 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-indigo-500">' + esc(curAnswerVal) + '</textarea>' +

              '<div class="flex flex-wrap items-center gap-2">' +
                '<button type="button" id="bfSpGradePartBtn" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold">✨ Chấm điểm Part ' + curPart + ' (4 tiêu chí)</button>' +
                '<button type="button" id="bfSpGradeFullBtn" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold">🏆 Chấm Full Test (Part 1–3)</button>' +
                '<button type="button" id="bfSpNextPartBtn" class="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold ml-auto">' + (curPart < 3 ? ('Sang Part ' + (curPart + 1) + ' →') : '← Về Part 1') + '</button>' +
              '</div>' +
            '</div>' +

            '<div id="bfSpFeedbackBox" class="hidden rounded-2xl bg-[#0b1120] border border-emerald-500/35 p-4 prose-ai text-xs"></div>' +
          '</div>' +
        '</div>';

      // Wire Stepper tabs
      var partBtns = studioRoot.querySelectorAll('button[data-sp-part]');
      for (var i = 0; i < partBtns.length; i++) {
        partBtns[i].addEventListener('click', function () {
          stopTimersAndMedia();
          state.activePart = parseInt(this.getAttribute('data-sp-part'), 10);
          renderStudioInner();
        });
      }

      document.getElementById('bfSpAccentSel').addEventListener('change', function () {
        state.accent = this.value || 'en-GB';
      });
      document.getElementById('bfSpOpenLegacyCoach').addEventListener('click', function () {
        legacyBtn.click();
      });

      // TTS Read-Aloud
      var readMain = document.getElementById('bfSpReadPromptBtn');
      if (readMain) readMain.addEventListener('click', function () { speakExaminer(activePromptPlain, state.accent); });
      var lineBtns = studioRoot.querySelectorAll('button[data-read-line]');
      for (var lb = 0; lb < lineBtns.length; lb++) {
        lineBtns[lb].addEventListener('click', function () {
          speakExaminer(this.getAttribute('data-read-line'), state.accent);
        });
      }

      // Part 2 Timers & Scratchpad
      var notesEl = document.getElementById('bfSpCueNotes');
      if (notesEl) {
        notesEl.addEventListener('input', function () { state.p2Notes = this.value; });
      }
      function startCountdown(seconds, labelText, badgeClass) {
        if (activeTimerInt) clearInterval(activeTimerInt);
        var rem = seconds;
        var clk = document.getElementById('bfSpTimerClock');
        var bdg = document.getElementById('bfSpTimerBadge');
        if (bdg) {
          bdg.className = 'text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ' + badgeClass;
          bdg.textContent = labelText;
        }
        function draw() {
          if (!clk) return;
          var m = Math.floor(rem / 60);
          var s = rem % 60;
          clk.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        }
        draw();
        activeTimerInt = setInterval(function () {
          if (!document.getElementById('bfSpTimerClock')) { clearInterval(activeTimerInt); activeTimerInt = null; return; }
          if (rem > 0) {
            rem--;
            draw();
          } else {
            clearInterval(activeTimerInt);
            activeTimerInt = null;
            if (bdg) bdg.textContent = 'Hết giờ!';
            if (typeof window.showToast === 'function') window.showToast('⏰ Hết giờ ' + labelText + '!');
          }
        }, 1000);
      }
      var prepBtn = document.getElementById('bfSpStartPrepBtn');
      if (prepBtn) prepBtn.addEventListener('click', function () { startCountdown(60, 'Chuẩn bị (1m)', 'bg-amber-500/25 text-amber-300'); });
      var spkBtn = document.getElementById('bfSpStartSpeakBtn');
      if (spkBtn) spkBtn.addEventListener('click', function () { startCountdown(120, 'Đang nói (2m)', 'bg-emerald-500/25 text-emerald-300'); });
      var stopBtn = document.getElementById('bfSpStopTimerBtn');
      if (stopBtn) stopBtn.addEventListener('click', function () {
        if (activeTimerInt) { clearInterval(activeTimerInt); activeTimerInt = null; }
        var bdg = document.getElementById('bfSpTimerBadge');
        if (bdg) bdg.textContent = 'Đã dừng';
      });

      // Answer textarea & discourse chips
      var ansEl = document.getElementById('bfSpAnswerInput');
      var wcBadge = document.getElementById('bfSpWcBadge');
      function syncAns() {
        var val = ansEl.value || '';
        if (curPart === 1) state.p1 = val;
        else if (curPart === 2) state.p2 = val;
        else state.p3 = val;
        if (wcBadge) wcBadge.textContent = wordCount(val) + ' từ';
      }
      ansEl.addEventListener('input', syncAns);

      var phraseBtns = studioRoot.querySelectorAll('button[data-insert-phrase]');
      for (var pb = 0; pb < phraseBtns.length; pb++) {
        phraseBtns[pb].addEventListener('click', function () {
          var phr = this.getAttribute('data-insert-phrase') + ' ';
          var start = ansEl.selectionStart || ansEl.value.length;
          ansEl.value = ansEl.value.slice(0, start) + phr + ansEl.value.slice(start);
          ansEl.focus();
          syncAns();
        });
      }

      document.getElementById('bfSpClearAnsBtn').addEventListener('click', function () {
        ansEl.value = '';
        syncAns();
      });

      document.getElementById('bfSpNextPartBtn').addEventListener('click', function () {
        stopTimersAndMedia();
        state.activePart = curPart < 3 ? (curPart + 1) : 1;
        renderStudioInner();
      });

      // MediaRecorder Audio Capture
      var recBtn = document.getElementById('bfSpRecAudioBtn');
      var recStatus = document.getElementById('bfSpRecStatus');
      var playAudio = document.getElementById('bfSpPlaybackAudio');
      recBtn.addEventListener('click', async function () {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          recBtn.textContent = '● Ghi âm giọng nói';
          recBtn.classList.remove('animate-pulse');
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (typeof window.showToast === 'function') window.showToast('Trình duyệt này không hỗ trợ ghi âm trực tiếp.');
          return;
        }
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaChunks = [];
          mediaRecorder = new MediaRecorder(mediaStream);
          mediaRecorder.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) mediaChunks.push(ev.data); };
          mediaRecorder.onstop = function () {
            var blob = new Blob(mediaChunks, { type: 'audio/webm' });
            playAudio.src = URL.createObjectURL(blob);
            playAudio.classList.remove('hidden');
            recStatus.textContent = '✓ Đã lưu bản ghi âm! Nhấn ▶ bên dưới để nghe lại phát âm & ngữ điệu của bạn.';
            recStatus.className = 'text-[11px] font-semibold text-emerald-300 bg-emerald-950/35 border border-emerald-500/35 rounded-lg px-3 py-1.5';
            if (mediaStream) { mediaStream.getTracks().forEach(function (t) { t.stop(); }); mediaStream = null; }
          };
          mediaRecorder.start();
          recBtn.textContent = '⏹ Dừng ghi âm';
          recBtn.classList.add('animate-pulse');
          recStatus.classList.remove('hidden');
          recStatus.className = 'text-[11px] font-semibold text-rose-300 bg-rose-950/35 border border-rose-500/35 rounded-lg px-3 py-1.5';
          recStatus.textContent = '🔴 Đang ghi âm giọng nói của bạn... Hãy nói tự nhiên như trong phòng thi IELTS.';
        } catch (err) {
          if (typeof window.showToast === 'function') window.showToast('Không thể truy cập Microphone. Hãy cấp quyền Mic trong trình duyệt.');
        }
      });

      // Web Speech API Live Speech-to-Text
      var sttBtn = document.getElementById('bfSpSttBtn');
      sttBtn.addEventListener('click', function () {
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          if (typeof window.showToast === 'function') window.showToast('Trình duyệt không hỗ trợ Live Speech-to-Text. Bạn vẫn có thể ghi âm hoặc gõ câu trả lời!');
          return;
        }
        if (isListeningStt && recognition) {
          recognition.stop();
          return;
        }
        recognition = new SR();
        recognition.lang = state.accent || 'en-GB';
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.onstart = function () {
          isListeningStt = true;
          sttBtn.textContent = '⏹ Dừng nhận giọng nói';
          sttBtn.classList.add('animate-pulse', 'bg-rose-600');
        };
        recognition.onresult = function (e) {
          var appended = '';
          for (var r = e.resultIndex; r < e.results.length; r++) {
            if (e.results[r].isFinal) appended += e.results[r][0].transcript + ' ';
          }
          if (appended) {
            ansEl.value = (ansEl.value ? ansEl.value.trim() + ' ' : '') + appended.trim();
            syncAns();
          }
        };
        recognition.onerror = function () {
          isListeningStt = false;
          sttBtn.textContent = '🗣️ Nói → Chữ (Live)';
          sttBtn.classList.remove('animate-pulse', 'bg-rose-600');
        };
        recognition.onend = function () {
          isListeningStt = false;
          sttBtn.textContent = '🗣️ Nói → Chữ (Live)';
          sttBtn.classList.remove('animate-pulse', 'bg-rose-600');
        };
        recognition.start();
      });

      // Grading Helper (4 Official Criteria)
      async function runSpeakingGrading(mode) {
        var fbBox = document.getElementById('bfSpFeedbackBox');
        var partLabel = mode === 'full' ? 'Full Test (Part 1–3)' : ('Part ' + curPart);
        var payloadText = mode === 'full'
          ? ('[PART 1]\n' + (state.p1 || '(Chưa trả lời)') + '\n\n[PART 2]\n' + (state.p2 || '(Chưa trả lời)') + '\n\n[PART 3]\n' + (state.p3 || '(Chưa trả lời)'))
          : (ansEl.value || '').trim();

        if (wordCount(payloadText.replace(/\[PART \d\]|\(Chưa trả lời\)/g, '')) < 8) {
          if (typeof window.showToast === 'function') window.showToast('Hãy nói hoặc nhập câu trả lời (ít nhất 1–2 câu) trước khi chấm điểm nhé!');
          ansEl.focus();
          return;
        }

        fbBox.classList.remove('hidden');
        fbBox.innerHTML = '<p class="text-indigo-300 font-semibold">⏳ Giám khảo IELTS AI đang chấm điểm ' + esc(partLabel) + ' theo 4 tiêu chí chính thức (FC, LR, GRA, PR)...</p>';

        var promptStr =
          'Đề thi IELTS Speaking (' + ((item && item.title) || 'Cambridge Speaking') + ' — ' + partLabel + '):\n' +
          (mode === 'full' ? ((item && item.content) || activePromptPlain) : activePromptPlain) +
          '\n\nCâu trả lời của thí sinh:\n' + payloadText +
          '\n\nHãy chấm điểm theo đúng 4 tiêu chí IELTS Speaking (Band 0.0–9.0):' +
          '\n1. Overall Band + điểm chi tiết FC (Fluency & Coherence), LR (Lexical Resource), GRA (Grammatical Range & Accuracy), PR (Pronunciation & Delivery tips).' +
          '\n2. Chỉ ra 3–5 lỗi diễn đạt / ngữ pháp cụ thể kèm câu sửa tự nhiên hơn (Native/Band 7.5+).' +
          '\n3. Viết 1 bài mẫu nâng cấp Band 7.0–7.5 dựa trên chính ý tưởng của thí sinh.';

        if (typeof window.callGemini === 'function') {
          var res = await window.callGemini({
            systemInstruction: 'Bạn là Giám khảo IELTS Speaking chính thức (IDP/British Council). Nhận xét ngắn gọn, sắc bén bằng tiếng Việt, giữ ví dụ và bài mẫu bằng tiếng Anh chuẩn tự nhiên.',
            prompt: promptStr,
            fallbackGenerator: function () { return buildOfflineSpeakingFeedback(partLabel, activePromptPlain, payloadText); }
          });
          var htmlOut = typeof window.simpleMarkdown === 'function' ? window.simpleMarkdown(res.text) : '<pre class="whitespace-pre-wrap">' + esc(res.text) + '</pre>';
          fbBox.innerHTML = htmlOut;

          // Extract estimated band to log completion
          var bm = String(res.text || '').match(/(?:overall\s*band|estimated\s*band|band)\D{0,12}(\d(?:\.5|\.0)?)/i);
          var estBand = bm ? parseFloat(bm[1]) : 6.0;
          if (typeof window.recordSkillTestCompletion === 'function') {
            window.recordSkillTestCompletion('speaking', ((item && item.title) || 'Speaking Practice') + ' (' + partLabel + ')', estBand);
          }
        } else {
          var offlineText = buildOfflineSpeakingFeedback(partLabel, activePromptPlain, payloadText);
          fbBox.innerHTML = typeof window.simpleMarkdown === 'function' ? window.simpleMarkdown(offlineText) : '<pre class="whitespace-pre-wrap">' + esc(offlineText) + '</pre>';
        }
      }

      document.getElementById('bfSpGradePartBtn').addEventListener('click', function () { runSpeakingGrading('part'); });
      document.getElementById('bfSpGradeFullBtn').addEventListener('click', function () { runSpeakingGrading('full'); });
    }

    if (topHeaderRow && topHeaderRow.parentNode) {
      topHeaderRow.parentNode.insertBefore(studioRoot, topHeaderRow.nextSibling);
    } else {
      ws.appendChild(studioRoot);
    }
    renderStudioInner();
  }

  var spTimer = null;
  function scheduleSpeakingMount() {
    clearTimeout(spTimer);
    spTimer = setTimeout(mountSpeakingStudio, 80);
  }

  function initSpeakingObserver() {
    var ws = document.getElementById('practiceWorkspace');
    if (ws) {
      var obs = new MutationObserver(function () {
        if (document.getElementById('openSpeakingFromPracticeBtn') && !document.getElementById('bfSpeakingStudioRoot')) {
          scheduleSpeakingMount();
        }
      });
      obs.observe(ws, { childList: true, subtree: false });
      scheduleSpeakingMount();
    } else {
      setTimeout(initSpeakingObserver, 300);
    }
  }

  window.BandForgeSpeakingStudio = {
    version: 'v136',
    parseSpeakingParts: parseSpeakingParts,
    mount: mountSpeakingStudio
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSpeakingObserver);
  } else {
    initSpeakingObserver();
  }
})();
