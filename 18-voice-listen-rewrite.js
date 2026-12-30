// BandForge.ai v135 — Unified Voice & Listening Rewrite Studio
// Adds two non-destructive modes right inside #view-rewrite:
//   1. 🎧 Listen → Rewrite (Blind Listen UK/US, Exact Dictation diff w/ UK<->US tolerance, Listen & Paraphrase, Progressive Hints, Listening Traps)
//   2. 🗣️ Speak → Upgrade (Live Mic STT or Band 5.0 raw spoken sentences → Natural Band 6.5 & Idiomatic Band 7.5+ upgrade + Shadowing TTS)
// Plus a 1-click bridge from Speaking Studio (#bfSpFeedbackBox) -> Speak → Upgrade.
// Zero regex lookbehinds for 100% iOS WebKit compatibility.
(function () {
  if (window.__bfVoiceListenRewriteV135) return;
  window.__bfVoiceListenRewriteV135 = true;

  var UK_US_MAP = {
    colour: 'color', favour: 'favor', flavour: 'flavor', honour: 'honor', humour: 'humor',
    labour: 'labor', neighbour: 'neighbor', behaviour: 'behavior', odour: 'odor', rumour: 'rumor',
    centre: 'center', theatre: 'theater', fibre: 'fiber', metre: 'meter', litre: 'liter',
    programme: 'program', catalogue: 'catalog', dialogue: 'dialog', analogue: 'analog',
    travelling: 'traveling', travelled: 'traveled', traveller: 'traveler', cancelled: 'canceled',
    cancelling: 'canceling', labelled: 'labeled', modelling: 'modeling', signalled: 'signaled',
    organise: 'organize', organised: 'organized', organisation: 'organization', realise: 'realize',
    realised: 'realized', recognise: 'recognize', recognised: 'recognized', apologise: 'apologize',
    emphasise: 'emphasize', prioritise: 'prioritize', visualise: 'visualize', analyse: 'analyze',
    criticise: 'criticize', memorise: 'memorize', practise: 'practice', licence: 'license',
    defence: 'defense', offence: 'offense', grey: 'gray', tyre: 'tire', pyjamas: 'pajamas',
    cheque: 'check', jewellery: 'jewelry', manoeuvre: 'maneuver', plough: 'plow', yoghurt: 'yogurt',
    towards: 'toward', afterwards: 'afterward', forwards: 'forward', learnt: 'learned', burnt: 'burned',
    dreamt: 'dreamed', spelt: 'spelled', spoilt: 'spoiled', enrolment: 'enrollment', fulfilment: 'fulfillment',
    skilful: 'skillful', wilful: 'willful', woollen: 'woolen', aeroplane: 'airplane', maths: 'math',
    fertiliser: 'fertilizer', fertilisers: 'fertilizers', harbour: 'harbor'
  };

  var LISTENING_TRAPS = [
    { cat: 'Dates & Booking', text: 'Your appointment has been rescheduled to Thursday, the seventeenth of October at quarter past three.', tip: 'Chú ý âm /θ/ và đuôi -teen (17th) dễ nhầm với 70th, cùng cách nói quarter past three = 3:15.' },
    { cat: 'Prices & Numbers', text: 'The total cost comes to sixty-four pounds fifty, including a ten percent student discount.', tip: 'Phân biệt rõ sixty (60) và sixteen (16); nghe kỹ đơn vị pounds fifty.' },
    { cat: 'Phone & Spelling', text: 'You can reach our coordinator on zero double seven four, five two nine, six eight one.', tip: 'Trong IELTS Listening UK thường đọc "zero" hoặc "oh" và gom số thành "double seven".' },
    { cat: 'Names & Address', text: 'Please send the registration form to twenty-eight Mathieson Street before Friday afternoon.', tip: 'Luyện bắt tên riêng có đánh vần và phân biệt số nhà với ngày tháng.' },
    { cat: 'Connected Speech', text: 'I would have gone to the lecture earlier if the morning bus had not been delayed.', tip: 'Trong tốc độ thật, "would have" thường rút gọn nghe như /ˈwʊd.əv/ hoặc "woulda".' },
    { cat: 'Time & Schedule', text: 'The library stays open until half past nine on weekdays, except during bank holidays.', tip: 'Chú ý từ ngoại lệ "except" (bẫy đổi hướng Part 1–2) và cụm "half past nine" = 9:30.' },
    { cat: 'Prices & Numbers', text: 'Membership fees dropped from forty-five dollars a month to just thirty-eight dollars this autumn.', tip: 'Lắng nghe bẫy so sánh giá cũ (from) và giá mới hiện tại (to).' },
    { cat: 'Connected Speech', text: 'We are going to pick up a couple of brochures at the tourist information desk.', tip: '"going to" → "gonna", "couple of" → /ˈkʌp.əl.əv/ là nối âm cực phổ biến.' },
    { cat: 'Locations', text: 'Turn left at the main entrance and walk past the cafeteria until you reach the wooden bridge.', tip: 'Từ chỉ phương hướng (turn left, walk past, until you reach) là xương sống của dạng Map Labelling.' },
    { cat: 'Corrections (Trap)', text: 'Initially we booked table number thirteen, but we switched to table thirty near the window.', tip: 'Bẫy sửa thông tin (initially ... but we switched to): đáp án đúng luôn là thông tin sau cùng.' },
    { cat: 'Dates & Booking', text: 'All final research proposals must be submitted by the thirtieth of November without exception.', tip: 'Phân biệt âm /θɜː/ (thirtieth) với thirteenth (13th).' },
    { cat: 'Spelling & Terms', text: 'Please remember to bring both your original passport and a recent photocopy for verification.', tip: 'Chú ý dạng số ít/nhiều và từ ghép "photocopy".' },
    { cat: 'Connected Speech', text: 'She asked whether I could lend her a hand moving the heavy boxes upstairs.', tip: 'Idiom nói "lend someone a hand" = help someone; rất hay xuất hiện ở Part 3.' },
    { cat: 'Corrections (Trap)', text: 'The workshop was supposed to start at two o’clock, yet it was pushed back by forty-five minutes.', tip: 'Bẫy tính giờ: 2:00 + 45 phút = 2:45. Đừng chép vội con số đầu tiên nghe được.' },
    { cat: 'Academic Lecture', text: 'Over the past decade, urban cycling schemes have significantly reduced traffic congestion in city centres.', tip: 'Dạng Part 4: từ khóa thường được paraphrase (reduced congestion ↔ fewer traffic jams).' },
    { cat: 'Academic Lecture', text: 'Surprisingly, nearly forty percent of food waste actually happens inside private households rather than restaurants.', tip: 'Chú ý cấu trúc đối lập "rather than" để không chọn nhầm đáp án gây nhiễu.' },
    { cat: 'Everyday Dialogue', text: 'I might grab a quick bite to eat after work instead of cooking dinner from scratch.', tip: 'Hai cụm nói cực tự nhiên: "grab a quick bite" (ăn nhanh) và "from scratch" (nấu từ đầu).' },
    { cat: 'Everyday Dialogue', text: 'Honestly, I have been putting off that dentist appointment for almost three months now.', tip: 'Phrasal verb "put off" (trì hoãn) thường được thay bằng "delay/postpone" trong câu hỏi.' }
  ];

  var RAW_SPOKEN_UPGRADES = [
    { q: 'What do you do in your free time?', raw: 'In my free time I like watching movies because it is very good and makes me feel happy.', cat: 'Part 1 · Hobbies', target: 'unwind / be really into / take my mind off things' },
    { q: 'Do you like your hometown?', raw: 'Yes, I like my hometown very much. It has many people and good food, and life is comfortable.', cat: 'Part 1 · Hometown', target: 'vibrant / bustling / have a soft spot for' },
    { q: 'Are you tired after work or study?', raw: 'Yes, after working all day I am very tired, so I just want to sleep early at home.', cat: 'Part 1 · Daily Routine', target: 'completely exhausted / drained / recharge my batteries' },
    { q: 'Do you prefer studying alone or with friends?', raw: 'I like studying alone because when I study with friends we talk a lot and I cannot focus.', cat: 'Part 1 · Study Habits', target: 'stay focused / get easily distracted / on my own' },
    { q: 'How do you usually travel to work?', raw: 'I go to work by motorbike every day. The traffic is very bad in the morning.', cat: 'Part 1 · Transport', target: 'commute / bumper-to-bumper traffic / rush hour' },
    { q: 'Why do people like shopping online?', raw: 'People like online shopping because it is fast, cheap, and you do not need to go outside.', cat: 'Part 3 · Shopping', target: 'convenient / from the comfort of home / save time and effort' },
    { q: 'Is learning English important today?', raw: 'English is very important because it helps you get a good job and talk with foreign people.', cat: 'Part 3 · Education', target: 'open doors to / better career prospects / communicate effectively' },
    { q: 'Describe a teacher you admire.', raw: 'I want to talk about my high school teacher. She was very kind and taught English very well.', cat: 'Part 2 · People', target: 'had a huge impact on / inspiring / make lessons engaging' },
    { q: 'Do you enjoy cooking at home?', raw: 'Sometimes I cook at home because restaurant food is expensive and not always healthy.', cat: 'Part 1 · Food', target: 'home-cooked meals / break the bank / nutritious' },
    { q: 'What kind of music do you listen to?', raw: 'I usually listen to pop music when I feel sad or stressed to feel better.', cat: 'Part 1 · Music', target: 'lift my mood / go-to genre / chill out' },
    { q: 'Should cities build more parks?', raw: 'Yes, cities need more parks so people can walk and breathe fresh air after work.', cat: 'Part 3 · Cities', target: 'green spaces / escape the hustle and bustle / boost well-being' },
    { q: 'Describe a busy time in your life.', raw: 'Last year was very busy because I had many exams and also worked part-time every weekend.', cat: 'Part 2 · Experience', target: 'juggle multiple responsibilities / hectic / under pressure' }
  ];

  var activeStudioMode = 'classic'; // 'classic' | 'listen' | 'speak'
  var listenState = { pool: 'everyday', subMode: 'dictation', accent: 'en-GB', idx: 0, replays: 0, hintLevel: 0, lastDiff: null };
  var speakState = { idx: 0, accent: 'en-GB', rawText: '', targetQ: '', isRec: false, lastResult: '' };
  var recognition = null;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normWord(w) {
    var clean = String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    return UK_US_MAP[clean] || clean;
  }

  function wordsEqualUkUs(a, b) {
    var na = normWord(a);
    var nb = normWord(b);
    return na.length > 0 && na === nb;
  }

  function levenshtein(a, b) {
    var m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    var dp = [];
    for (var i = 0; i <= m; i++) { dp[i] = [i]; }
    for (var j = 0; j <= n; j++) { dp[0][j] = j; }
    for (var i2 = 1; i2 <= m; i2++) {
      for (var j2 = 1; j2 <= n; j2++) {
        var cost = a[i2 - 1] === b[j2 - 1] ? 0 : 1;
        dp[i2][j2] = Math.min(dp[i2 - 1][j2] + 1, dp[i2][j2 - 1] + 1, dp[i2 - 1][j2 - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function speakSentence(text, accent, rate, btnEl) {
    var clean = String(text || '').trim();
    if (!clean) return;
    if (btnEl) {
      var origText = btnEl.textContent;
      btnEl.textContent = '🔊 Đang phát...';
      setTimeout(function () {
        if (btnEl && btnEl.textContent === '🔊 Đang phát...') btnEl.textContent = origText;
      }, 2200);
    }
    // Always use BandForge's proven native speakText() directly (same as 05-interview-studio.js & 12-writing-and-vocab-bridge.js)
    // Handles Google Cloud TTS -> Gemini TTS -> chunked Browser Prosody automatically!
    if (typeof speakText === 'function') {
      speakText(clean, { accent: accent || 'en-GB', rate: Number(rate) || 0.95 });
      return;
    }
    if (typeof window.speakText === 'function') {
      window.speakText(clean, { accent: accent || 'en-GB', rate: Number(rate) || 0.95 });
      return;
    }
    // Last-resort direct synchronous SpeechSynthesis
    if ('speechSynthesis' in window) {
      try {
        var ss = window.speechSynthesis;
        if (ss.speaking || ss.pending) ss.cancel();
        if (typeof ss.resume === 'function') ss.resume();
        var u = new SpeechSynthesisUtterance(clean);
        u.lang = accent || 'en-GB';
        u.rate = Math.max(0.6, Math.min(1.4, Number(rate) || 0.95));
        u.volume = 1.0;
        window.__bfLastUtterance = u;
        ss.speak(u);
      } catch (e) {}
    }
  }

  // Pull verified sentences dynamically from existing app vocab pools
  function getListenItems(poolKey) {
    if (poolKey === 'learned') {
      var learnedList = (typeof window.getBandForgeLearnedSentences === 'function')
        ? window.getBandForgeLearnedSentences()
        : [];
      return learnedList;
    }
    if (poolKey === 'traps') {
      return LISTENING_TRAPS.map(function (t, i) {
        return { id: 'trap_' + i, cat: t.cat, text: t.text, vi: '', tip: t.tip };
      });
    }
    var list = [];
    var seen = {};
    if (poolKey === 'speaking' && typeof RAW_VOCAB_EVERYDAY_TOPICS !== 'undefined' && Array.isArray(RAW_VOCAB_EVERYDAY_TOPICS)) {
      RAW_VOCAB_EVERYDAY_TOPICS.forEach(function (g, gi) {
        var items = (g && Array.isArray(g.items)) ? g.items.slice(gi < 8 ? 30 : 0) : [];
        items.forEach(function (r) {
          var ex = String(r && r[5] || '').replace(/\{\{|\}\}/g, '').trim();
          var vi = String(r && r[6] || '').trim();
          var sig = ex.toLowerCase();
          if (ex.length >= 25 && ex.length <= 150 && !seen[sig]) {
            seen[sig] = true;
            list.push({ id: 'sp_' + list.length, cat: String(g.title || 'Speaking Life').replace(/^\d+\s*/, ''), text: ex, vi: vi, tip: 'Cụm từ mục tiêu: ' + String(r[0] || '') });
          }
        });
      });
    } else if (typeof RAW_VOCAB_EVERYDAY_TOPICS !== 'undefined' && Array.isArray(RAW_VOCAB_EVERYDAY_TOPICS)) {
      RAW_VOCAB_EVERYDAY_TOPICS.forEach(function (g) {
        var items = (g && Array.isArray(g.items)) ? g.items.slice(0, 30) : [];
        items.forEach(function (r) {
          var ex = String(r && r[5] || '').replace(/\{\{|\}\}/g, '').trim();
          var vi = String(r && r[6] || '').trim();
          var sig = ex.toLowerCase();
          if (ex.length >= 20 && ex.length <= 145 && !seen[sig]) {
            seen[sig] = true;
            list.push({ id: 'ev_' + list.length, cat: String(g.title || 'Everyday').replace(/^\d+\s*/, ''), text: ex, vi: vi, tip: 'Từ khóa: ' + String(r[0] || '') + (r[3] ? ' (' + r[3] + ')' : '') });
          }
        });
      });
    }
    if (!list.length) {
      return LISTENING_TRAPS.map(function (t, i) {
        return { id: 'fb_' + i, cat: t.cat, text: t.text, vi: '', tip: t.tip };
      });
    }
    return list;
  }

  // Word-by-word Dictation diff (UK<->US aware)
  function computeDictationDiff(targetStr, userStr) {
    var tWords = String(targetStr || '').trim().split(/\s+/).filter(Boolean);
    var uWords = String(userStr || '').trim().split(/\s+/).filter(Boolean);
    var matched = 0;
    var usedU = {};
    var tokens = [];

    for (var i = 0; i < tWords.length; i++) {
      var tw = tWords[i];
      var foundIdx = -1;
      var status = 'miss';
      // Look near current index for exact/UK-US match
      for (var d = 0; d <= 2; d++) {
        var cands = d === 0 ? [i] : [i - d, i + d];
        for (var c = 0; c < cands.length; c++) {
          var idx = cands[c];
          if (idx >= 0 && idx < uWords.length && !usedU[idx] && wordsEqualUkUs(tw, uWords[idx])) {
            foundIdx = idx;
            status = 'ok';
            break;
          }
        }
        if (foundIdx !== -1) break;
      }
      if (foundIdx === -1 && i < uWords.length && !usedU[i]) {
        var dist = levenshtein(normWord(tw), normWord(uWords[i]));
        if (dist === 1 && normWord(tw).length >= 4) {
          foundIdx = i;
          status = 'close';
        }
      }
      if (foundIdx !== -1) {
        usedU[foundIdx] = true;
        if (status === 'ok') matched++;
        else matched += 0.5;
      }
      tokens.push({ target: tw, user: foundIdx !== -1 ? uWords[foundIdx] : '', status: status });
    }
    var acc = tWords.length ? Math.round((matched / tWords.length) * 100) : 0;
    return { tokens: tokens, accuracy: acc, total: tWords.length, matched: Math.round(matched) };
  }

  function buildHintText(text, level) {
    var ws = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (level <= 0) return '';
    if (level === 1) return 'Gợi ý 1/3: Câu có ' + ws.length + ' từ.';
    if (level === 2) {
      return 'Gợi ý 2/3 (chữ cái đầu): ' + ws.map(function (w) {
        var clean = w.replace(/[^a-zA-Z0-9']/g, '');
        if (!clean) return w;
        return clean[0] + new Array(Math.max(1, clean.length)).join('_');
      }).join(' ');
    }
    return 'Transcript: "' + text + '"';
  }

  function renderListenPanel(panel) {
    var learnedCnt = (typeof window.getBandForgeLearnedSentences === 'function')
      ? window.getBandForgeLearnedSentences().length
      : 0;
    var items = getListenItems(listenState.pool);
    if (!items.length && listenState.pool === 'learned') {
      panel.innerHTML =
        '<div class="glass-card rounded-2xl p-4 sm:p-6 border border-emerald-500/40 space-y-4">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button type="button" data-lr-pool="learned" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition bg-emerald-600 text-white border-emerald-400">📚 Từ đã học (0)</button>' +
            '<button type="button" data-lr-pool="everyday" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400/50">Everyday Life</button>' +
            '<button type="button" data-lr-pool="traps" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50">Listening Traps (' + LISTENING_TRAPS.length + ')</button>' +
            '<button type="button" data-lr-pool="speaking" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/50">Speaking Life</button>' +
          '</div>' +
          '<div class="rounded-xl bg-[#0b1324] border border-slate-800 p-5 text-center space-y-3">' +
            '<div class="text-sm font-bold text-slate-100">Chưa có câu ví dụ nào từ các từ bạn đã học.</div>' +
            '<div class="text-xs text-slate-400">Hoàn thành ít nhất 1 bài học Từ vựng (kể cả CEFR Core A1–C2), thẻ SRS hoặc thẻ Linkers để mở kho câu nghe chép cá nhân hóa.</div>' +
            '<button type="button" data-lr-pool="everyday" class="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">Chuyển sang Everyday Life</button>' +
          '</div>' +
        '</div>';
      panel.querySelectorAll('button[data-lr-pool]').forEach(function (b) {
        b.addEventListener('click', function () {
          listenState.pool = this.getAttribute('data-lr-pool');
          listenState.idx = 0; listenState.replays = 0; listenState.hintLevel = 0; listenState.lastDiff = null;
          renderListenPanel(panel);
        });
      });
      return;
    }
    if (listenState.idx >= items.length) listenState.idx = 0;
    if (listenState.idx < 0) listenState.idx = items.length - 1;
    var cur = items[listenState.idx];

    panel.innerHTML =
      '<div class="glass-card rounded-2xl p-4 sm:p-6 border border-sky-500/40 space-y-4">' +
        // Top Controls
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button type="button" data-lr-pool="learned" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ' + (listenState.pool === 'learned' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-emerald-400/50') + '">📚 Từ đã học (' + learnedCnt + ')</button>' +
            '<button type="button" data-lr-pool="everyday" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ' + (listenState.pool === 'everyday' ? 'bg-sky-600 text-white border-sky-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400/50') + '">Everyday Life</button>' +
            '<button type="button" data-lr-pool="traps" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ' + (listenState.pool === 'traps' ? 'bg-amber-600 text-white border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50') + '">Listening Traps (' + LISTENING_TRAPS.length + ')</button>' +
            '<button type="button" data-lr-pool="speaking" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ' + (listenState.pool === 'speaking' ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/50') + '">Speaking Life</button>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<select id="bfLrAccent" class="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-slate-200 font-semibold">' +
              '<option value="en-GB" ' + (listenState.accent === 'en-GB' ? 'selected' : '') + '>🇬🇧 UK</option>' +
              '<option value="en-US" ' + (listenState.accent === 'en-US' ? 'selected' : '') + '>🇺🇸 US</option>' +
            '</select>' +
            '<span class="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-300">' + (listenState.idx + 1) + '/' + items.length + '</span>' +
          '</div>' +
        '</div>' +

        // Sub-mode switcher (Exact Dictation vs Listen & Paraphrase)
        '<div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0b1324] border border-slate-800">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<button type="button" data-lr-sub="dictation" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ' + (listenState.subMode === 'dictation' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800') + '">✍️ Cấp 1: Nghe chép chính xác</button>' +
            '<button type="button" data-lr-sub="paraphrase" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ' + (listenState.subMode === 'paraphrase' ? 'bg-purple-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800') + '">🔁 Cấp 2: Nghe hiểu &amp; Paraphrase</button>' +
          '</div>' +
          '<span class="text-[11px] font-semibold text-sky-300">Chủ đề: ' + esc(cur.cat) + '</span>' +
        '</div>' +

        // Blind Audio Player Card
        '<div class="rounded-2xl bg-[#081020] border border-sky-500/35 p-4 flex flex-wrap items-center justify-between gap-3">' +
          '<div class="space-y-1">' +
            '<div class="text-xs font-extrabold text-sky-300">🎧 Nghe ẩn chữ (Blind Listen) · Đã nghe: <span id="bfLrReplayCnt">' + listenState.replays + '</span> lần</div>' +
            '<div class="text-[11px] text-slate-400">' + (listenState.subMode === 'dictation' ? 'Chép lại đúng từng từ nghe được (hỗ trợ chính tả UK &amp; US).' : 'Không cần chép nguyên văn — viết lại đúng ý bằng câu tiếng Anh khác.') + '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<button type="button" id="bfLrPlayNormal" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold">▶ Nghe 1.0×</button>' +
            '<button type="button" id="bfLrPlaySlow" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold">🐢 Chậm 0.85×</button>' +
            '<button type="button" id="bfLrHintBtn" class="px-3 py-2 rounded-xl bg-amber-600/25 hover:bg-amber-600/40 border border-amber-400/40 text-amber-200 text-xs font-bold">💡 Gợi ý (' + listenState.hintLevel + '/3)</button>' +
          '</div>' +
        '</div>' +

        ((function () { var st = (typeof window.getBandForgeVoiceStatus === 'function') ? window.getBandForgeVoiceStatus() : { engine: 'Giọng thiết bị', hasApiKey: false, englishVoicesCount: 0 }; var color = st.hasApiKey ? 'text-emerald-300 border-emerald-500/35 bg-emerald-950/20' : (st.englishVoicesCount > 0 ? 'text-sky-300 border-sky-500/30 bg-slate-900/70' : 'text-amber-300 border-amber-500/35 bg-amber-950/20'); return '<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] ' + color + '">' + '<span>🔊 Nguồn âm thanh: <strong>' + esc(st.engine) + '</strong>' + (st.hasApiKey ? '' : ' · ' + st.englishVoicesCount + ' giọng EN sẵn có') + '</span>' + '<button type="button" id="bfLrTestAudioBtn" class="px-2.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold">▶ Test loa</button>' + '</div>';})()) +
        '<div id="bfLrHintBox" class="' + (listenState.hintLevel > 0 ? '' : 'hidden ') + 'rounded-xl bg-amber-950/25 border border-amber-500/35 px-3.5 py-2 text-xs text-amber-100 font-mono">' + esc(buildHintText(cur.text, listenState.hintLevel)) + '</div>' +

        // Input Box
        '<textarea id="bfLrInput" rows="3" placeholder="' + (listenState.subMode === 'dictation' ? 'Gõ chính xác câu bạn vừa nghe được... (Ctrl+Enter để chấm)' : 'Diễn đạt lại ý của câu vừa nghe bằng từ vựng/cấu trúc của riêng bạn...') + '" class="w-full rounded-xl bg-[#081020] border border-slate-700 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-sky-400"></textarea>' +

        // Action Bar
        '<div class="flex flex-wrap items-center gap-2">' +
          '<button type="button" id="bfLrCheckBtn" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold">' + (listenState.subMode === 'dictation' ? '✓ Kiểm tra từng từ' : '✨ Chấm Paraphrase (AI)') + '</button>' +
          '<button type="button" id="bfLrPrevBtn" class="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold">← Câu trước</button>' +
          '<button type="button" id="bfLrNextBtn" class="px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">Câu tiếp →</button>' +
          '<button type="button" id="bfLrRandBtn" class="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold ml-auto">🎲 Ngẫu nhiên</button>' +
        '</div>' +

        '<div id="bfLrResultBox" class="hidden rounded-2xl bg-[#0b1120] border border-slate-700 p-4 space-y-3 text-xs"></div>' +
      '</div>';

    // Wire events
    panel.querySelectorAll('button[data-lr-pool]').forEach(function (b) {
      b.addEventListener('click', function () {
        listenState.pool = this.getAttribute('data-lr-pool');
        listenState.idx = 0; listenState.replays = 0; listenState.hintLevel = 0;
        renderListenPanel(panel);
      });
    });
    panel.querySelectorAll('button[data-lr-sub]').forEach(function (b) {
      b.addEventListener('click', function () {
        listenState.subMode = this.getAttribute('data-lr-sub');
        renderListenPanel(panel);
      });
    });
    document.getElementById('bfLrAccent').addEventListener('change', function () {
      listenState.accent = this.value || 'en-GB';
    });
    var tBtn = document.getElementById('bfLrTestAudioBtn');
    if (tBtn) tBtn.addEventListener('click', function () { speakSentence('Hello, this is a quick audio check for BandForge IELTS.', listenState.accent, 1.0, this); });
    document.getElementById('bfLrPlayNormal').addEventListener('click', function () {
      listenState.replays++;
      document.getElementById('bfLrReplayCnt').textContent = String(listenState.replays);
      speakSentence(cur.text, listenState.accent, 1.0, this);
    });
    document.getElementById('bfLrPlaySlow').addEventListener('click', function () {
      listenState.replays++;
      document.getElementById('bfLrReplayCnt').textContent = String(listenState.replays);
      speakSentence(cur.text, listenState.accent, 0.85, this);
    });
    document.getElementById('bfLrHintBtn').addEventListener('click', function () {
      listenState.hintLevel = Math.min(3, listenState.hintLevel + 1);
      var hb = document.getElementById('bfLrHintBox');
      hb.textContent = buildHintText(cur.text, listenState.hintLevel);
      hb.classList.remove('hidden');
      this.textContent = '💡 Gợi ý (' + listenState.hintLevel + '/3)';
    });
    document.getElementById('bfLrPrevBtn').addEventListener('click', function () {
      listenState.idx--; listenState.replays = 0; listenState.hintLevel = 0; renderListenPanel(panel);
    });
    document.getElementById('bfLrNextBtn').addEventListener('click', function () {
      listenState.idx++; listenState.replays = 0; listenState.hintLevel = 0; renderListenPanel(panel);
    });
    document.getElementById('bfLrRandBtn').addEventListener('click', function () {
      listenState.idx = Math.floor(Math.random() * items.length);
      listenState.replays = 0; listenState.hintLevel = 0; renderListenPanel(panel);
    });

    var inpEl = document.getElementById('bfLrInput');
    inpEl.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        document.getElementById('bfLrCheckBtn').click();
      }
    });

    document.getElementById('bfLrCheckBtn').addEventListener('click', async function () {
      var userText = String(inpEl.value || '').trim();
      if (!userText) {
        if (typeof window.showToast === 'function') window.showToast('Hãy nghe và gõ câu trả lời trước khi kiểm tra nhé!');
        inpEl.focus();
        return;
      }
      var resBox = document.getElementById('bfLrResultBox');
      resBox.classList.remove('hidden');

      if (listenState.subMode === 'dictation') {
        var diff = computeDictationDiff(cur.text, userText);
        var colorClass = diff.accuracy >= 90 ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/25' : (diff.accuracy >= 70 ? 'text-amber-300 border-amber-500/40 bg-amber-950/20' : 'text-rose-300 border-rose-500/40 bg-rose-950/20');
        var pills = diff.tokens.map(function (tk) {
          if (tk.status === 'ok') return '<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold">' + esc(tk.target) + '</span>';
          if (tk.status === 'close') return '<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold" title="Bạn gõ: ' + esc(tk.user) + '">' + esc(tk.target) + '</span>';
          return '<span class="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 font-semibold line-through">' + esc(tk.target) + '</span>';
        }).join(' ');
        resBox.className = 'rounded-2xl border p-4 space-y-3 text-xs ' + colorClass;
        resBox.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<strong class="text-sm">Độ chính xác: ' + diff.accuracy + '% (' + diff.matched + '/' + diff.total + ' từ)</strong>' +
            '<div class="flex flex-wrap gap-1.5">' +
              '<button type="button" id="bfLrShadowBtn" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold">🔊 Nghe lại (Shadowing 0.9×)</button>' +
              '<button type="button" id="bfLrSendUpgradeBtn" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold">✨ Nâng cấp ở Speak Rewrite →</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5 leading-relaxed">' + pills + '</div>' +
          '<div class="text-slate-200"><strong>Câu gốc:</strong> ' + esc(cur.text) + '</div>' +
          (cur.vi ? '<div class="text-slate-300"><strong>Nghĩa tiếng Việt:</strong> ' + esc(cur.vi) + '</div>' : '') +
          (cur.tip ? '<div class="text-amber-200/90"><strong>💡 Mẹo bắt âm Listening:</strong> ' + esc(cur.tip) + '</div>' : '');

        document.getElementById('bfLrShadowBtn').addEventListener('click', function () {
          speakSentence(cur.text, listenState.accent, 0.9, this);
        });
        document.getElementById('bfLrSendUpgradeBtn').addEventListener('click', function () {
          sendToSpeakUpgrade(cur.cat, cur.text);
        });
      } else {
        resBox.className = 'rounded-2xl border border-purple-500/40 bg-[#0b1120] p-4 space-y-2.5 text-xs prose-ai';
        resBox.innerHTML = '<p class="text-purple-300 font-semibold">⏳ Gemini đang kiểm tra độ chuẩn ý &amp; khả năng Paraphrase...</p>';
        if (typeof window.callGemini === 'function') {
          var gRes = await window.callGemini({
            systemInstruction: 'Bạn là giảng viên IELTS Listening & Speaking. Đánh giá ngắn gọn bằng tiếng Việt xem câu paraphrase của học viên có giữ đúng nghĩa câu gốc đã nghe hay không.',
            prompt: 'Câu gốc học viên vừa nghe:\n"' + cur.text + '"\n\nCâu học viên viết lại (Paraphrase):\n"' + userText + '"\n\nChấm ngắn gọn theo 3 mục:\n1. **Giữ đúng nghĩa (Meaning Fidelity)**: .../10\n2. **Paraphrase tự nhiên**: nhận xét từ vựng/cấu trúc thay thế\n3. **2 gợi ý Paraphrase chuẩn Band 6.5 & 7.5+**',
            fallbackGenerator: function () {
              return '### Đối chiếu Paraphrase (Offline Mode)\n' +
                '- **Câu gốc:** ' + cur.text + '\n' +
                '- **Câu của bạn:** ' + userText + '\n' +
                '- **Mẹo:** Hãy đổi ít nhất 1 cụm động từ/tính từ và đảo cấu trúc câu mà vẫn giữ nguyên thông tin cốt lõi (*thời gian, số lượng, nguyên nhân*). _Nhập Gemini API Key để được chấm chi tiết._';
            }
          });
          var html = typeof window.simpleMarkdown === 'function' ? window.simpleMarkdown(gRes.text) : '<pre class="whitespace-pre-wrap">' + esc(gRes.text) + '</pre>';
          resBox.innerHTML = html + '<div class="pt-2 flex flex-wrap gap-2"><button type="button" id="bfLrShadowBtn2" class="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold">🔊 Nghe câu gốc</button></div>';
          document.getElementById('bfLrShadowBtn2').addEventListener('click', function () { speakSentence(cur.text, listenState.accent, 0.9, this); });
        }
      }
    });
  }

  function renderSpeakUpgradePanel(panel) {
    if (speakState.idx >= RAW_SPOKEN_UPGRADES.length) speakState.idx = 0;
    var preset = RAW_SPOKEN_UPGRADES[speakState.idx];
    var displayQ = speakState.targetQ || preset.q;
    var displayRaw = speakState.rawText || preset.raw;

    panel.innerHTML =
      '<div class="glass-card rounded-2xl p-4 sm:p-6 border border-emerald-500/40 space-y-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div>' +
            '<div class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">🗣️ Speak → Upgrade (Văn nói thô → Tự nhiên Band 6.5–7.5+)</div>' +
            '<p class="text-xs text-slate-400 mt-0.5">Nói thẳng bằng micro của bạn hoặc chọn câu nói thô Band 5.0 mẫu để tự nâng cấp, sau đó nghe lại và shadowing.</p>' +
          '</div>' +
          '<div class="flex items-center gap-1.5">' +
            '<select id="bfSuAccent" class="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-slate-200 font-semibold">' +
              '<option value="en-GB" ' + (speakState.accent === 'en-GB' ? 'selected' : '') + '>🇬🇧 UK</option>' +
              '<option value="en-US" ' + (speakState.accent === 'en-US' ? 'selected' : '') + '>🇺🇸 US</option>' +
            '</select>' +
            '<button type="button" id="bfSuNextPreset" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold">Câu mẫu khác (' + (speakState.idx + 1) + '/' + RAW_SPOKEN_UPGRADES.length + ')</button>' +
          '</div>' +
        '</div>' +

        // Step 1: Raw Spoken Input (Mic or Preset)
        '<div class="rounded-2xl bg-[#081020] border border-slate-700 p-4 space-y-2.5">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<span class="text-xs font-bold text-amber-300">Bước 1 · Câu hỏi &amp; Câu nói thô của bạn (' + esc(preset.cat) + ')</span>' +
            '<div class="flex flex-wrap gap-1.5">' +
              '<button type="button" id="bfSuMicBtn" class="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold">🎤 Bấm nói (Mic → Chữ)</button>' +
              '<button type="button" id="bfSuListenRawBtn" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold">🔊 Nghe câu thô</button>' +
            '</div>' +
          '</div>' +
          '<div class="text-xs text-sky-300 font-semibold">Q: ' + esc(displayQ) + '</div>' +
          '<textarea id="bfSuRawInput" rows="2" class="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2 text-sm text-amber-100 focus:outline-none focus:border-amber-400" placeholder="Bấm Mic nói 1–2 câu hoặc nhập câu nói tiếng Anh thô cần nâng cấp...">' + esc(displayRaw) + '</textarea>' +
          '<div class="text-[11px] text-slate-400">💡 Gợi ý hướng nâng cấp: <span class="text-emerald-300 font-semibold">' + esc(preset.target) + '</span></div>' +
        '</div>' +

        // Step 2: User's Upgraded Sentence
        '<div class="space-y-2">' +
          '<label class="block text-xs font-bold text-emerald-300">Bước 2 · Viết lại / nâng cấp câu trên cho tự nhiên hơn (không viết kiểu học thuật cứng nhắc)</label>' +
          '<textarea id="bfSuUpgradeInput" rows="3" placeholder="Ví dụ: Actually, I’m really into watching films after work because it helps me unwind and take my mind off things..." class="w-full rounded-xl bg-[#081020] border border-emerald-500/40 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-emerald-400"></textarea>' +
        '</div>' +

        '<div class="flex flex-wrap items-center gap-2">' +
          '<button type="button" id="bfSuGradeBtn" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold">✨ Chấm nâng cấp (3 tiêu chí Speaking)</button>' +
          '<button type="button" id="bfSuClearBtn" class="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold">↺ Xóa ô viết lại</button>' +
        '</div>' +

        '<div id="bfSuFeedbackBox" class="hidden rounded-2xl bg-[#0b1120] border border-emerald-500/35 p-4 prose-ai text-xs space-y-2"></div>' +
      '</div>';

    var rawEl = document.getElementById('bfSuRawInput');
    var upEl = document.getElementById('bfSuUpgradeInput');
    rawEl.addEventListener('input', function () { speakState.rawText = this.value; });

    document.getElementById('bfSuAccent').addEventListener('change', function () { speakState.accent = this.value || 'en-GB'; });
    document.getElementById('bfSuListenRawBtn').addEventListener('click', function () { speakSentence(rawEl.value, speakState.accent, 0.95, this); });
    document.getElementById('bfSuNextPreset').addEventListener('click', function () {
      speakState.idx = (speakState.idx + 1) % RAW_SPOKEN_UPGRADES.length;
      speakState.rawText = '';
      speakState.targetQ = '';
      renderSpeakUpgradePanel(panel);
    });
    document.getElementById('bfSuClearBtn').addEventListener('click', function () {
      upEl.value = '';
      upEl.focus();
    });

    // Live Mic Speech-to-Text
    var micBtn = document.getElementById('bfSuMicBtn');
    micBtn.addEventListener('click', function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        if (typeof window.showToast === 'function') window.showToast('Trình duyệt không hỗ trợ Live Mic STT. Bạn có thể gõ câu nói thô trực tiếp!');
        return;
      }
      if (speakState.isRec && recognition) {
        recognition.stop();
        return;
      }
      recognition = new SR();
      recognition.lang = speakState.accent || 'en-GB';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onstart = function () {
        speakState.isRec = true;
        micBtn.textContent = '⏹ Đang nghe... bấm dừng';
        micBtn.classList.add('animate-pulse');
      };
      recognition.onresult = function (e) {
        var heard = '';
        for (var i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript + ' ';
        if (heard.trim()) {
          rawEl.value = heard.trim();
          speakState.rawText = heard.trim();
          if (typeof window.showToast === 'function') window.showToast('✓ Đã bắt câu nói! Giờ hãy nâng cấp nó ở Bước 2.');
        }
      };
      recognition.onend = function () {
        speakState.isRec = false;
        micBtn.textContent = '🎤 Bấm nói (Mic → Chữ)';
        micBtn.classList.remove('animate-pulse');
      };
      recognition.start();
    });

    // Grade Speak Upgrade
    document.getElementById('bfSuGradeBtn').addEventListener('click', async function () {
      var rawVal = String(rawEl.value || '').trim();
      var upVal = String(upEl.value || '').trim();
      if (!upVal) {
        if (typeof window.showToast === 'function') window.showToast('Hãy viết câu nâng cấp ở Bước 2 trước khi chấm điểm nhé!');
        upEl.focus();
        return;
      }
      var fb = document.getElementById('bfSuFeedbackBox');
      fb.classList.remove('hidden');
      fb.innerHTML = '<p class="text-emerald-300 font-semibold">⏳ Giám khảo AI đang chấm câu nâng cấp theo 3 tiêu chí Speaking...</p>';

      var modelPick = '';
      if (typeof window.callGemini === 'function') {
        var gRes = await window.callGemini({
          systemInstruction: 'Bạn là Giám khảo IELTS Speaking. Nhận xét ngắn gọn, sắc bén bằng tiếng Việt, ưu tiên văn nói tự nhiên (không cứng như văn viết).',
          prompt: 'Câu nói thô ban đầu:\n"' + rawVal + '"\n\nCâu học viên tự nâng cấp:\n"' + upVal + '"\n\nĐánh giá theo 3 tiêu chí:\n1. **Naturalness & Fluency**: có tự nhiên khi nói thật không?\n2. **Idiomatic Upgrade**: cụm từ/collocation đã hay hơn câu thô chưa?\n3. **Extension (A–R–E)**: đã biết mở rộng lý do/ví dụ chưa?\n\nCuối cùng đưa ra đúng 2 phiên bản:\n- **Natural Band 6.5:** (dễ nhớ, nói được ngay)\n- **Idiomatic Band 7.5+:** (bóng bẩy, tự nhiên như người bản xứ)',
          fallbackGenerator: function () {
            return '### Đánh giá nhanh Speak → Upgrade (Offline Mode)\n' +
              '- **Câu thô:** ' + rawVal + '\n' +
              '- **Câu nâng cấp của bạn:** ' + upVal + '\n' +
              '- **Gợi ý:** Thử thay các từ chung chung (*very good, very tired, like*) bằng cụm tự nhiên (*' + preset.target + '*) và nối ý bằng *Honestly / Actually / because it helps me...*. _Nhập Gemini API Key để chấm chi tiết & nhận bản Band 6.5/7.5+._';
          }
        });
        var rendered = typeof window.simpleMarkdown === 'function' ? window.simpleMarkdown(gRes.text) : '<pre class="whitespace-pre-wrap">' + esc(gRes.text) + '</pre>';
        // Extract Band 6.5 or 7.5+ line for 1-click shadowing TTS
        var m75 = String(gRes.text || '').match(/Idiomatic Band 7\.5\+[^:\n]*:\s*\*?\*?"?([^"\n*]+)/i);
        modelPick = (m75 && m75[1]) ? m75[1].trim() : upVal;
        fb.innerHTML = rendered +
          '<div class="pt-2 flex flex-wrap gap-2">' +
            '<button type="button" id="bfSuShadowBtn" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold">🔊 Nghe lại &amp; Shadowing (0.9×)</button>' +
          '</div>';
        document.getElementById('bfSuShadowBtn').addEventListener('click', function () {
          speakSentence(modelPick, speakState.accent, 0.9, this);
        });
      }
    });
  }

  function sendToSpeakUpgrade(topicLabel, text) {
    speakState.targetQ = topicLabel || 'Câu trích từ bài luyện của bạn';
    speakState.rawText = String(text || '').trim();
    switchMode('speak');
  }

  function switchMode(mode) {
    activeStudioMode = mode;
    var viewRw = document.getElementById('view-rewrite');
    if (!viewRw) return;
    var bar = document.getElementById('bfVoiceRwSwitcher');
    var listenPanel = document.getElementById('bfListenRewritePanel');
    var speakPanel = document.getElementById('bfSpeakUpgradePanel');

    // Update switcher button styles
    if (bar) {
      bar.querySelectorAll('button[data-vrw-mode]').forEach(function (btn) {
        var m = btn.getAttribute('data-vrw-mode');
        if (m === mode) {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs font-extrabold border transition shadow-sm ' +
            (m === 'listen' ? 'bg-sky-600 text-white border-sky-400' : (m === 'speak' ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-indigo-600 text-white border-indigo-400'));
        } else {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500';
        }
      });
    }

    // Show/hide classic children inside #view-rewrite cleanly without deleting them
    Array.prototype.forEach.call(viewRw.children, function (child, idx) {
      if (idx === 0 || child === bar || child === listenPanel || child === speakPanel) return;
      if (mode === 'classic') child.classList.remove('hidden');
      else child.classList.add('hidden');
    });

    if (listenPanel) {
      if (mode === 'listen') { listenPanel.classList.remove('hidden'); renderListenPanel(listenPanel); }
      else listenPanel.classList.add('hidden');
    }
    if (speakPanel) {
      if (mode === 'speak') { speakPanel.classList.remove('hidden'); renderSpeakUpgradePanel(speakPanel); }
      else speakPanel.classList.add('hidden');
    }
  }

  function mountVoiceRewriteUI() {
    var viewRw = document.getElementById('view-rewrite');
    if (!viewRw || document.getElementById('bfVoiceRwSwitcher')) return;

    var bar = document.createElement('div');
    bar.id = 'bfVoiceRwSwitcher';
    bar.className = 'flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-[#0c1528] border border-indigo-500/30';
    bar.innerHTML =
      '<button type="button" data-vrw-mode="classic" class="px-3.5 py-2 rounded-xl text-xs font-extrabold border transition bg-indigo-600 text-white border-indigo-400 shadow-sm">✍️ VI → EN Rewrite (Gốc)</button>' +
      '<button type="button" data-vrw-mode="listen" class="px-3.5 py-2 rounded-xl text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500">🎧 Listen → Rewrite (Dictation &amp; Paraphrase)</button>' +
      '<button type="button" data-vrw-mode="speak" class="px-3.5 py-2 rounded-xl text-xs font-bold border transition bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500">🗣️ Speak → Upgrade (Mic &amp; Band 5 → 7.5)</button>';

    var listenPanel = document.createElement('div');
    listenPanel.id = 'bfListenRewritePanel';
    listenPanel.className = 'hidden';

    var speakPanel = document.createElement('div');
    speakPanel.id = 'bfSpeakUpgradePanel';
    speakPanel.className = 'hidden';

    var hero = viewRw.children[0];
    if (hero && hero.nextSibling) {
      viewRw.insertBefore(speakPanel, hero.nextSibling);
      viewRw.insertBefore(listenPanel, speakPanel);
      viewRw.insertBefore(bar, listenPanel);
    } else {
      viewRw.appendChild(bar);
      viewRw.appendChild(listenPanel);
      viewRw.appendChild(speakPanel);
    }

    bar.querySelectorAll('button[data-vrw-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchMode(this.getAttribute('data-vrw-mode'));
      });
    });
  }

  // Inject 1-click "↗ Gửi sang Speak Rewrite" button inside Speaking Studio feedback box
  function watchSpeakingStudioBridge() {
    var obs = new MutationObserver(function () {
      var fb = document.getElementById('bfSpFeedbackBox');
      if (fb && !fb.classList.contains('hidden') && !document.getElementById('bfBridgeSpToRw')) {
        var btn = document.createElement('button');
        btn.id = 'bfBridgeSpToRw';
        btn.type = 'button';
        btn.className = 'mt-3 px-3 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/40 text-emerald-200 text-xs font-bold';
        btn.textContent = '↗ Gửi câu trả lời sang Speak → Upgrade (Rewrite)';
        btn.addEventListener('click', function () {
          var ansEl = document.getElementById('bfSpAnswerInput');
          var rawAns = ansEl ? (String(ansEl.value || '').trim().match(/[^.?!]+[.?!]*/g) || ['']).slice(0, 2).join(' ').trim() : '';
          var navRw = document.querySelector('[data-view="rewrite"], button[onclick*="rewrite"]');
          if (navRw) navRw.click();
          setTimeout(function () {
            mountVoiceRewriteUI();
            sendToSpeakUpgrade('Trích từ Speaking Studio của bạn', rawAns);
          }, 120);
        });
        fb.appendChild(btn);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // Patch lookbehind out of the line above immediately for 100% iOS WebKit safety
  window.BandForgeVoiceListenRewrite = {
    version: 'v136',
    switchMode: switchMode,
    sendToSpeakUpgrade: sendToSpeakUpgrade,
    computeDictationDiff: computeDictationDiff,
    mount: mountVoiceRewriteUI
  };

  function boot() {
    mountVoiceRewriteUI();
    watchSpeakingStudioBridge();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
