(function () {
    // Official IELTS GRA Band Ladder mapped directly to BandForge 32-lesson GRAMMAR_CURRICULUM
    const GRA_BRIDGE_CATALOG = [
      { key: 'A1-01', level: 'A1', band: '5.0', short: 'To be & S-V', title: 'To be & subject pronouns', formula: 'S + am / is / are + bổ ngữ', ex: 'The laboratory equipment is ready.', rangeRe: null },
      { key: 'A1-03', level: 'A1', band: '5.0', short: 'Plurals', title: 'Nouns & plurals', formula: 'N + -s/-es/-ies/-ves · children/mice/criteria', ex: 'Strict admission criteria were published.', rangeRe: null },
      { key: 'A1-04', level: 'A1', band: '5.0', short: 'Uncountable N', title: 'Countable & uncountable nouns', formula: 'much / little / a piece of + uncountable N', ex: 'Recent research suggests a clear shift.', rangeRe: null },
      { key: 'A1-07', level: 'A1', band: '5.5', short: 'Articles', title: 'A, an & the', formula: 'a/an (âm đầu) · the (xác định) · Ø (nói chung)', ex: 'Clean water is essential for every community.', rangeRe: null },
      { key: 'A1-12', level: 'A1', band: '5.0', short: 'Present Simple', title: 'Present simple', formula: 'S(ít) + V-s/es · S(nhiều) + V0', ex: 'The pie chart illustrates household spending.', rangeRe: null },
      { key: 'A1-18', level: 'A1', band: '5.5', short: 'There is/are', title: 'There is / There are', formula: 'There is + N(ít) · There are + N(nhiều)', ex: 'There has been a sharp decline since 2015.', rangeRe: /\bthere\s+(?:is|are|was|were|has\s+been|have\s+been|will\s+be|appears?\s+to\s+be)\b/i },
      { key: 'A2-01', level: 'A2', band: '5.5', short: 'Past Simple', title: 'Past simple (Regular & Irregular)', formula: 'S + V2/V-ed · didn\'t + V0', ex: 'Smartphone imports grew by 40% in 2019.', rangeRe: /\b(?:rose|fell|grew|dropped|increased|decreased|declined|peaked|remained|accounted|reached|built|spent|became|fluctuated|surged)\b/i },
      { key: 'A2-02', level: 'A2', band: '6.0', short: 'Comparatives', title: 'Comparatives & Superlatives', formula: 'more/adj-er ... than · the most/adj-est · twice as ... as', ex: 'Electric buses are far quieter than diesel ones.', rangeRe: /\b(?:more\s+[a-z]{3,}\s+than|[a-z]{3,}er\s+than|the\s+most\s+[a-z]{3,}|the\s+[a-z]{3,}est\b|(?:twice|three\s+times|far|much|slightly)\s+(?:as\s+[a-z]+\s+as|more\s+[a-z]+|higher|lower|faster|larger|smaller|greater))\b/i },
      { key: 'A2-03', level: 'A2', band: '5.5', short: 'Future will/going to', title: 'Future with will & be going to', formula: 'will + V0 · is/are going to + V0', ex: 'Battery costs will likely drop by 2030.', rangeRe: /\b(?:will\s+(?:likely\s+)?[a-z]{2,}|is\s+going\s+to\s+[a-z]{2,}|are\s+going\s+to\s+[a-z]{2,}|is\s+projected\s+to\s+[a-z]{2,})\b/i },
      { key: 'A2-04', level: 'A2', band: '6.0', short: 'Modals', title: 'Should, must & have to', formula: 'should / must / have to + V0', ex: 'Governments should subsidize clean transit.', rangeRe: /\b(?:should|must|ought\s+to|have\s+to|has\s+to|need\s+to)\s+(?:not\s+)?[a-z]{2,}\b/i },
      { key: 'B1-01', level: 'B1', band: '6.5', short: 'Passive Voice', title: 'Passive voice for Process & Map', formula: 'S + be (chia thì) + V3/V-ed', ex: 'Plastic bottles are washed and crushed into flakes.', rangeRe: /\b(?:is|are|was|were|be|been|being)\s+(?:being\s+)?(?:made|built|used|sorted|washed|crushed|converted|demolished|replaced|constructed|developed|produced|generated|stored|reduced|affected|considered|expected|required|designed|allocated|collected|tested|seen|shown|found|given|taken|created|introduced|implemented|adopted|promoted|subsidized|regulated|measured|recorded|installed|upgraded|[a-z]{4,}ed)\b/i },
      { key: 'B1-02', level: 'B1', band: '6.5', short: 'Present Perfect', title: 'Present perfect vs Past simple', formula: 'have/has + V3 (since / over the past decade)', ex: 'Battery prices have fallen by 60% since 2015.', rangeRe: /\b(?:have|has)\s+(?:not\s+|never\s+|already\s+|steadily\s+|significantly\s+)?(?:been|become|grown|fallen|risen|increased|decreased|changed|improved|led|made|shown|seen|had|reached|expanded|declined|transformed|[a-z]{4,}ed)\b/i },
      { key: 'B1-03', level: 'B1', band: '6.5', short: 'Conditionals 1&2', title: 'Conditionals (Type 1 & 2)', formula: 'If + V(ht/qk), will/would/could + V0 · Unless...', ex: 'If public buses were free, commuters would drive less.', rangeRe: /\b(?:if|unless|provided\s+that)\s+[^.!?;]{5,90}\b(?:will|would|could|might|can|may)\b/i },
      { key: 'B1-04', level: 'B1', band: '6.5', short: 'Relative Clauses', title: 'Defining relative clauses', formula: 'N + who / which / that / whose / where + clause', ex: 'Cities whose transit systems are integrated have less smog.', rangeRe: /\b[a-z]{3,},?\s+(?:which|who|whose|where)\s+[a-z]{2,}/i },
      { key: 'B2-01', level: 'B2', band: '7.0', short: 'Although / Despite', title: 'Although, Even though vs Despite', formula: 'Although + S + V · Despite / In spite of + N / V-ing', ex: 'Despite rising fuel costs, rail ridership remained steady.', rangeRe: /\b(?:although|even\s+though|though|whereas|while|despite|in\s+spite\s+of|notwithstanding)\s+[^.!?;]{4,}/i },
      { key: 'B2-02', level: 'B2', band: '7.5', short: 'Participle Clauses', title: 'Participle clauses (-ing / -ed)', formula: 'V-ing / V3 / Having + V3 ..., S + V', ex: 'Built in 1998, this bridge now needs reinforcement.', rangeRe: /(?:^|[.!?]\s+)(?:Having\s+[a-z]{3,}(?:ed|en|t)\b|(?:Built|Designed|Powered|Made|Located|Compared|Faced|Driven|Inspired|Combined|Considering|Looking|Comparing|Assuming|Leading|Resulting)\s+[^.!?]{4,60},)/m },
      { key: 'C1-01', level: 'C1', band: '8.0', short: 'Inversion', title: 'Inversion (Not only... but also)', formula: 'Not only / Rarely / Never / Seldom + Aux + S + V', ex: 'Not only do solar panels cut bills, but they also lower emissions.', rangeRe: /\b(?:not\s+only\s+(?:do|does|did|is|are|was|were|has|have|can|will|should)|(?:rarely|seldom|never|hardly|little|no\s+sooner|under\s+no\s+circumstances)\s+(?:do|does|did|have|has|had|is|are|was|were|can|should|will))\b/i },
      { key: 'C1-02', level: 'C1', band: '8.0', short: 'Hedging & Nominal.', title: 'Academic Hedging & Nominalization', formula: 'tend to / appear to / is likely to · The rapid adoption of...', ex: 'The rapid adoption of e-bikes may ease urban congestion.', rangeRe: /\b(?:tends?\s+to|appears?\s+to|seems?\s+to|(?:is|are)\s+(?:likely|unlikely)\s+to|it\s+is\s+(?:probable|plausible|arguable|evident)\s+that|the\s+(?:rapid|gradual|steady|significant|growing)\s+[a-z]+(?:tion|sion|ment|ance|ence|ity)\s+of)\b/i },
      { key: 'C2-01', level: 'C2', band: '8.5', short: 'Subjunctive', title: 'Subjunctive & Formal Proposals', formula: 'recommend / insist / it is imperative + that + S + (not) V0 / be V3', ex: 'It is vital that every factory inspect its filters monthly.', rangeRe: /\b(?:(?:recommend|suggest|insist|demand|propose|mandate|stipulate)(?:s|ed)?|it\s+is\s+(?:vital|essential|imperative|crucial))\s+that\s+[a-z\s]{2,35}\b(?:be\s+[a-z]+ed|not\s+[a-z]{2,})\b/i }
    ];

    // High-ROI Vietnamese-learner GRA error detectors mapped directly to GRAMMAR_CURRICULUM lesson keys
    const GRA_ERROR_DETECTORS = [
      { key: 'B2-01', re: /\b(?:although|even\s+though|though)\b[^.!?\n]{3,90},\s*\bbut\b/gi, label: 'Although ... but', rule: 'Không dùng đồng thời Although và but trong cùng một câu.', fix: 'Bỏ "but" (chỉ giữ Although/Even though)' },
      { key: 'B2-01', re: /\b(?:despite|in\s+spite\s+of)\s+(?:it|they|we|he|she|there)\s+(?:is|are|was|were|has|have|can|will|[a-z]+ed)\b/gi, label: 'Despite + mệnh đề', rule: 'Sau Despite / In spite of phải là cụm danh từ, V-ing hoặc "the fact that + S + V".', fix: 'Đổi sang Despite + N/V-ing hoặc Although + S + V' },
      { key: 'B2-01', re: /\bdue\s+to\s+(?:it|they|we|he|she|people|students|the\s+[a-z]+)\s+(?:is|are|was|were|have|has|can|will)\b/gi, label: 'Due to + mệnh đề', rule: 'Due to đi với cụm danh từ; trước mệnh đề S+V phải dùng because/since.', fix: 'Đổi sang because + S + V hoặc due to + Noun Phrase' },
      { key: 'A1-04', re: /\b(?:informations|advices|equipments|furnitures|luggages|researches|knowledges|traffics|a\s+useful\s+advice|an\s+advice|an\s+information|many\s+(?:information|advice|equipment|furniture|luggage|research|traffic|water|money))\b/gi, label: 'Danh từ không đếm được thêm -s / a / many', rule: 'Information, advice, equipment, furniture, luggage, research, traffic không đếm được.', fix: 'Bỏ -s / a / many; dùng much, little hoặc a piece of' },
      { key: 'B1-01', re: /\b(?:was|were|is|are|has\s+been|have\s+been)\s+(?:occurred|happened|appeared|disappeared|risen|fallen|existed)\b/gi, label: 'Chia bị động cho nội động từ', rule: 'Nội động từ (occur, happen, appear, rise, fall) không có thể bị động.', fix: 'Chuyển về thể chủ động (occurred / happened / rose)' },
      { key: 'B1-01', re: /\b(?:cannot|can|must|should|will)\s+be\s+[a-z]{3,}ing\b/gi, label: 'Bị động modal dùng sai V-ing', rule: 'Bị động sau modal verb bắt buộc là modal + be + V3/V-ed.', fix: 'Đổi V-ing thành phân từ hai V3/V-ed' },
      { key: 'A2-02', re: /\b(?:more\s+[a-z]{3,}er|most\s+[a-z]{3,}est|more\s+better|more\s+worse|most\s+best)\b/gi, label: 'So sánh kép (more + -er)', rule: 'Không dùng đồng thời more với đuôi -er hoặc most với -est.', fix: 'Chọn 1 dạng chuẩn (quieter / better / the cheapest)' },
      { key: 'B1-03', re: /\bif\s+(?:[a-z]+\s+){1,4}(?:will|would)\s+[a-z]{2,}\b/gi, label: 'Dùng will/would trong mệnh đề If', rule: 'Mệnh đề If loại 1 dùng Present Simple, loại 2 dùng Past Simple (không dùng will/would).', fix: 'Bỏ will/would trong mệnh đề If' },
      { key: 'A2-01', re: /\b(?:falled|buyed|teached|thinked|growed|builded|spended|finded|catched|speaked|writed|drived|rised)\b/gi, label: 'Quá khứ bất quy tắc sai', rule: 'Động từ bất quy tắc không thêm -ed (fall→fell, grow→grew, spend→spent, rise→rose).', fix: 'Dùng đúng cột V2 bất quy tắc' },
      { key: 'A1-18', re: /(?:^|[.!?]\s+)Have\s+(?:many|a\s+lot\s+of|several|some|two|three|no)\s+[a-z]+/gm, label: 'Dùng "Have..." đầu câu chỉ tồn tại', rule: 'Tiếng Anh dùng There is / There are để chỉ sự tồn tại, không dịch "Có..." thành Have.', fix: 'Đổi thành There are / There is ...' },
      { key: 'A1-07', re: /\b(?:a\s+(?:hour|honest|apple|umbrella|orange|electric|important|unprecedented|increase|urban)|an\s+(?:university|useful|unit|european|unique))\b/gi, label: 'Nhầm mạo từ a / an theo chữ viết', rule: 'Chọn a/an theo ÂM phát âm đầu tiên (an hour, a university).', fix: 'Đổi a ↔ an theo phiên âm đầu từ' },
      { key: 'B1-02', re: /\b(?:have|has)\s+[a-z]{3,}(?:ed|en)\b[^.!?\n]{0,45}\b(?:in\s+(?:19\d\d|200\d|201\d|202[0-4])|yesterday|last\s+(?:year|month|week))\b/gi, label: 'Hiện tại hoàn thành + mốc quá khứ đóng', rule: 'Mốc quá khứ đã kết thúc (in 2019, yesterday, last year) bắt buộc dùng Past Simple.', fix: 'Đổi have/has + V3 sang Past Simple (V2/V-ed)' },
      { key: 'A2-04', re: /\b(?:musts|can\s+to|could\s+to|should\s+to|must\s+to|will\s+to)\b/gi, label: 'Thêm "to" hoặc "-s" sau modal verb', rule: 'Động từ khuyết thiếu (can/could/should/must/will) luôn đi trực tiếp với V0.', fix: 'Bỏ "to" / "-s" sau modal verb' }
    ];

    function getLearnedGrammarKeys() {
      const prog = (typeof state !== 'undefined' && state && state.grammarProgress) ? state.grammarProgress : {};
      return Object.keys(prog).filter((k) => {
        const p = prog[k];
        return p && (p.completions > 0 || p.stars > 0);
      });
    }

    function findGrammarLessonByKey(lessonKey) {
      if (typeof GRAMMAR_CURRICULUM === 'undefined' || !Array.isArray(GRAMMAR_CURRICULUM)) return null;
      const norm = String(lessonKey || '').replace('_', '-').toUpperCase();
      for (const lv of GRAMMAR_CURRICULUM) {
        for (const ls of lv.lessons) {
          const k = `${lv.level}-${ls.code}`.toUpperCase();
          if (k === norm) return { levelObj: lv, lesson: ls, key: `${lv.level}-${ls.code}` };
        }
      }
      return null;
    }

    function openGrammarLessonByKey(lessonKey, openTheoryDirectly) {
      const found = findGrammarLessonByKey(lessonKey);
      if (!found) {
        if (typeof showToast === 'function') showToast('Không tìm thấy bài Grammar tương ứng.');
        return false;
      }
      if (typeof openGrammarLessonModal === 'function') {
        openGrammarLessonModal(found.levelObj, found.lesson);
        if (openTheoryDirectly) {
          setTimeout(() => {
            const theoryBtn = document.getElementById('gmOpenTheoryBtn');
            if (theoryBtn) theoryBtn.click();
          }, 30);
        }
        return true;
      }
      return false;
    }

    function analyzeGrammarForIelts(text, mode) {
      const raw = String(text || '').trim();
      const wc = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
      const deployed = [];
      const deployedKeys = new Set();

      if (raw.length >= 12) {
        GRA_BRIDGE_CATALOG.forEach((item) => {
          if (!item.rangeRe) return;
          const m = raw.match(item.rangeRe);
          if (m) {
            deployedKeys.add(item.key);
            deployed.push({
              key: item.key,
              level: item.level,
              band: item.band,
              short: item.short,
              title: item.title,
              snippet: String(m[0]).trim().slice(0, 65)
            });
          }
        });
      }

      const errors = [];
      const seenErr = new Set();
      if (raw.length >= 8) {
        GRA_ERROR_DETECTORS.forEach((det) => {
          det.re.lastIndex = 0;
          const m = det.re.exec(raw);
          if (m) {
            const sig = det.key + '|' + m[0].toLowerCase();
            if (!seenErr.has(sig)) {
              seenErr.add(sig);
              errors.push({
                key: det.key,
                match: String(m[0]).trim().slice(0, 65),
                label: det.label,
                rule: det.rule,
                fix: det.fix
              });
            }
          }
        });
      }

      // Compute STRICTLY OBJECTIVE IELTS GRA Band Estimate (Range + Accuracy)
      const countByLv = (lv) => deployed.filter((d) => d.level === lv).length;
      const b1Cnt = countByLv('B1');
      const b2Cnt = countByLv('B2');
      const c12Cnt = countByLv('C1') + countByLv('C2');
      const a2Cnt = countByLv('A2');

      let rangeCeiling = 5.5;
      let rangeLabel = 'Band 5.0–5.5 (Basic Simple & Compound Clauses)';
      if (c12Cnt >= 1 && (b2Cnt >= 1 || b1Cnt >= 2)) {
        rangeCeiling = 8.0;
        rangeLabel = 'Band 7.5–8.0+ (Wide C1/C2 + B2/B1 Academic Range)';
      } else if (b2Cnt >= 2 || (c12Cnt >= 1 && b1Cnt >= 1)) {
        rangeCeiling = 7.5;
        rangeLabel = 'Band 7.0–7.5 (Strong B2/C1 Complex Range)';
      } else if (b2Cnt >= 1 && b1Cnt >= 1) {
        rangeCeiling = 7.0;
        rangeLabel = 'Band 6.5–7.0 (Good B1–B2 Complex Variety)';
      } else if (b1Cnt >= 2 || (b1Cnt >= 1 && a2Cnt >= 1)) {
        rangeCeiling = 6.5;
        rangeLabel = 'Band 6.0–6.5 (Solid Mix of Simple & Complex)';
      } else if (b1Cnt >= 1 || a2Cnt >= 2) {
        rangeCeiling = 6.0;
        rangeLabel = 'Band 6.0 (Emerging Complex Structures)';
      }

      // Guard against tiny drafts inflating range
      const minLen = mode === 'speaking' ? 22 : (mode === 'wt1' ? 80 : 120);
      if (wc < minLen) rangeCeiling = Math.min(rangeCeiling, wc < 15 ? 5.0 : 6.0);

      // Accuracy deduction from detected GRA slips
      let deduction = 0;
      if (errors.length >= 4) deduction = 1.5;
      else if (errors.length >= 2) deduction = 1.0;
      else if (errors.length === 1) deduction = 0.5;

      const graBand = Math.max(4.5, Math.min(8.5, Math.round((rangeCeiling - deduction) * 2) / 2));

      // Learned-structure transfer analysis (coaching telemetry only — NEVER alters graBand!)
      const learnedKeys = getLearnedGrammarKeys();
      const learnedCatalog = GRA_BRIDGE_CATALOG.filter((c) => learnedKeys.includes(c.key) && c.rangeRe);
      const learnedApplied = learnedCatalog.filter((c) => deployedKeys.has(c.key));
      const learnedMissed = learnedCatalog.filter((c) => !deployedKeys.has(c.key));

      // Recommended next high-ROI lessons for this mode
      const priorityByMode = mode === 'wt1'
        ? ['B1-01', 'A2-02', 'A2-01', 'B1-02', 'B2-01', 'B2-02']
        : (mode === 'speaking'
            ? ['B1-03', 'B1-04', 'B1-02', 'B2-01', 'A2-02', 'C1-01']
            : ['B2-01', 'B1-03', 'B1-04', 'B2-02', 'C1-02', 'C1-01']);

      const errKeys = Array.from(new Set(errors.map((e) => e.key)));
      const recommendedNext = [];
      errKeys.forEach((k) => {
        const meta = GRA_BRIDGE_CATALOG.find((c) => c.key === k);
        if (meta) recommendedNext.push({ ...meta, reason: 'fix' });
      });
      priorityByMode.forEach((k) => {
        if (recommendedNext.length >= 4) return;
        if (!deployedKeys.has(k) && !recommendedNext.some((r) => r.key === k)) {
          const meta = GRA_BRIDGE_CATALOG.find((c) => c.key === k);
          if (meta) recommendedNext.push({ ...meta, reason: 'upgrade' });
        }
      });

      return {
        wc,
        graBand,
        rangeCeiling,
        rangeLabel,
        deployed,
        errors,
        learnedCount: learnedKeys.length,
        learnedApplied,
        learnedMissed,
        recommendedNext
      };
    }

    function buildGrammarPromptContext(text, mode) {
      const diag = analyzeGrammarForIelts(text, mode);
      const learnedKeys = getLearnedGrammarKeys();
      const learnedList = learnedKeys.length
        ? learnedKeys.slice(0, 12).map((k) => {
            const c = GRA_BRIDGE_CATALOG.find((x) => x.key === k);
            return c ? `${k} (${c.short})` : k;
          }).join(', ')
        : 'None completed yet';
      const deployedList = diag.deployed.length
        ? diag.deployed.map((d) => `${d.key} ${d.short}`).join(', ')
        : 'Basic clauses only';
      return `\n[BANDFORGE GRA TELEMETRY — OBJECTIVE SCORING RULE]:\n` +
        `- STRICT RULE: Calculate the official GRA Band Score 100% objectively from Official IELTS Public Band Descriptors (Range + Accuracy of what the student actually produced). NEVER inflate or penalize the Band score based on completed lessons.\n` +
        `- Student's completed Grammar lessons: ${learnedList}.\n` +
        `- Automated pre-scan detected structures: ${deployedList}.\n` +
        `- In your GRA feedback, briefly note (1) which complex structures were deployed well vs. missed, and (2) tag any key grammar mistakes with their matching BandForge lesson code (e.g. [B1-01], [B2-01], [A1-04]) so the student can drill them immediately.`;
    }

    function renderGrammarBridgeCard(containerEl, text, mode) {
      if (!containerEl) return;
      const existing = containerEl.querySelector('.bf-grammar-bridge-card');
      if (existing) existing.remove();

      const diag = analyzeGrammarForIelts(text, mode);
      const card = document.createElement('div');
      card.className = 'bf-grammar-bridge-card mt-4 rounded-2xl bg-gradient-to-br from-indigo-950/75 via-slate-900/90 to-emerald-950/50 border border-indigo-400/35 p-4 space-y-3 text-xs';

      const deployedHtml = diag.deployed.length
        ? diag.deployed.map((d) => `
            <button type="button" data-gm-open="${d.key}" data-gm-theory="1" title="${d.title}: &quot;${d.snippet}&quot;"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 font-semibold transition">
              <span>✓ ${d.key}</span><span class="text-slate-200">${d.short}</span><span class="text-[10px] text-emerald-300/80">B${d.band}</span>
            </button>`).join('')
        : `<span class="text-slate-400 italic">Chưa phát hiện cấu trúc phức B1–C2 rõ rệt (đang chủ yếu dùng câu đơn/ghép cơ bản).</span>`;

      const errorsHtml = diag.errors.length
        ? `<div class="space-y-1.5 pt-1 border-t border-slate-800/80">
            <div class="text-[11px] font-bold uppercase tracking-wider text-rose-300">🔧 Lỗi GRA phát hiện → Bấm mở đúng bài Grammar để sửa ngay</div>
            ${diag.errors.map((e) => `
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-950/35 border border-rose-500/30 px-3 py-2">
                <div class="min-w-0 flex-1">
                  <span class="font-bold text-rose-200">${e.label}</span>
                  <span class="text-slate-300"> · <code class="text-rose-300">${e.match}</code></span>
                  <div class="text-[11px] text-slate-400 mt-0.5">${e.rule} → <span class="text-emerald-300 font-semibold">${e.fix}</span></div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" data-gm-open="${e.key}" data-gm-theory="1" class="px-2.5 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/40 text-indigo-200 font-bold text-[11px]">📖 Lý thuyết ${e.key}</button>
                  <button type="button" data-gm-open="${e.key}" data-gm-theory="0" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 font-bold text-[11px]">⚡ Luyện ${e.key}</button>
                </div>
              </div>`).join('')}
          </div>`
        : '';

      const transferHtml = diag.learnedCount > 0
        ? `<div class="pt-1 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
            <span class="text-[11px] font-bold text-indigo-300">🎓 Vận dụng bài Grammar đã học (${diag.learnedCount} bài):</span>
            ${diag.learnedApplied.length
              ? diag.learnedApplied.map((c) => `<span class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 font-semibold">✓ ${c.key} ${c.short}</span>`).join('')
              : '<span class="text-slate-400">Chưa dùng cấu trúc phức nào từ các bài bạn đã học</span>'}
            ${diag.learnedMissed.slice(0, 3).map((c) => `
              <button type="button" data-gm-open="${c.key}" data-gm-theory="1"
                class="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-200 hover:bg-amber-500/25 font-medium">
                💡 Chưa dùng: ${c.key} ${c.short}
              </button>`).join('')}
          </div>`
        : '';

      const nextHtml = diag.recommendedNext.length
        ? `<div class="pt-1 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-bold text-cyan-300">🚀 Gợi ý cấu trúc nâng Band GRA:</span>
            ${diag.recommendedNext.map((r) => `
              <button type="button" data-gm-open="${r.key}" data-gm-theory="1"
                class="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-semibold text-[11px]">
                ${r.reason === 'fix' ? '🔧 Sửa' : '➕ Nâng Band'}: ${r.key} · ${r.short} →
              </button>`).join('')}
          </div>`
        : '';

      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-md bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 font-extrabold text-[11px]">🎯 GRAMMAR BRIDGE · GRA</span>
            <span class="font-bold text-white">${diag.rangeLabel}</span>
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-emerald-300 font-bold text-[11px]">GRA Scan: Band ${diag.graBand.toFixed(1)}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] font-semibold text-slate-400 mr-1">Cấu trúc đã dùng:</span>
          ${deployedHtml}
        </div>
        ${errorsHtml}
        ${transferHtml}
        ${nextHtml}
      `;

      card.querySelectorAll('[data-gm-open]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openGrammarLessonByKey(btn.dataset.gmOpen, btn.dataset.gmTheory === '1');
        });
      });

      containerEl.appendChild(card);
    }

    function buildSmartOfflineSpeakingReport({ transcript, part, question, speakingAudioBase64 }) {
      const spWc = typeof countWords === 'function' ? countWords(transcript) : (transcript ? transcript.trim().split(/\s+/).length : 0);
      const diag = analyzeGrammarForIelts(transcript, 'speaking');
      const fcBand = speakingAudioBase64 && !spWc ? 5.5 : (spWc < 20 ? 5.0 : spWc >= 65 ? 6.5 : spWc >= 35 ? 6.0 : 5.5);
      const lrBand = spWc >= 50 ? 6.0 : 5.5;
      const graBand = spWc >= 12 ? diag.graBand : 5.5;
      const prBand = 5.5;
      const overall = Math.round(((fcBand + lrBand + graBand + prBand) / 4) * 2) / 2;

      const deployedTxt = diag.deployed.length
        ? diag.deployed.map((d) => `**${d.key} ${d.short}** (*"${d.snippet}"*)`).join(', ')
        : 'chủ yếu câu đơn cơ bản (chưa thấy câu điều kiện, mệnh đề quan hệ hoặc mệnh đề nhượng bộ)';

      const errorBullets = diag.errors.length
        ? diag.errors.map((e) => `- *${e.match}* → **${e.fix}** (${e.rule} · Ôn bài **${e.key}**).`).join('\n')
        : `- Không phát hiện lỗi ngữ pháp nặng trong bản quét nhanh. Hãy mở rộng thêm cấu trúc **B1-03 Conditionals**, **B1-04 Relative Clauses** hoặc **B2-01 Although/Despite** để nâng điểm GRA.`;

      return `### 1. Question Match & Task Relevance
- **Match Score:** ${spWc >= 25 || speakingAudioBase64 ? '85%' : '70%'} — You addressed the main idea${spWc > 0 ? ` (${spWc} words)` : ''}; extend with one concrete reason (*"Mainly because..."*) and a short real-life example.

### 2. Direct Error Correction (Grammar & Spoken Flow)
${errorBullets}

### 3. Official IELTS 4-Criteria Assessment (Smart Examiner Demo)
- **Overall Band:** ${overall.toFixed(1)} | **FC:** ${fcBand.toFixed(1)} · **LR:** ${lrBand.toFixed(1)} · **GRA:** ${graBand.toFixed(1)} · **PR:** ${prBand.toFixed(1)}
- **Fluency & Coherence (${fcBand.toFixed(1)}):** ${spWc >= 45 ? 'Good response length for ' + part : 'Short response (' + spWc + ' words) — aim for 4–6 connected sentences'}.
- **Grammatical Range & Accuracy (${graBand.toFixed(1)}):** ${diag.rangeLabel}. Cấu trúc phát hiện: ${deployedTxt}.${diag.errors.length ? ` Phát hiện ${diag.errors.length} lỗi ngữ pháp cần sửa.` : ''}

### 4. Same-Band Context Synonyms & Band-Tiered Spoken Linkers
- *Band 5.5–6.0:* **To be honest**, **Mainly because**, **On top of that**
- *Band 6.5–7.0:* **That said**, **What really stands out is that...**, **Comparing it to...**
- *Band 7.5–8.5:* **Not only does it..., but...**, **Were I to choose...**

### 5. Band-Upgraded Model Answer
- *"Honestly, I prefer studying alone in a quiet room, mainly because it helps me stay focused without distractions. Although group study can be motivating, I find that working independently allows me to review weak grammar points far more efficiently."*`;
    }

    function attachGrammarTargetTray(inputId, trayId, mode) {
      const inputEl = document.getElementById(inputId);
      const trayEl = document.getElementById(trayId);
      if (!inputEl || !trayEl) return;

      const defaultKeys = mode === 'wt1'
        ? ['B1-01', 'A2-02', 'A2-01', 'B1-02', 'B2-01']
        : (mode === 'speaking'
            ? ['B1-03', 'B1-04', 'B1-02', 'B2-01', 'C1-01']
            : ['B2-01', 'B1-03', 'B1-04', 'B2-02', 'C1-02']);

      const render = () => {
        const learnedKeys = getLearnedGrammarKeys();
        const learnedRangeItems = GRA_BRIDGE_CATALOG.filter((c) => learnedKeys.includes(c.key) && c.rangeRe);
        const targetItems = learnedRangeItems.length >= 2
          ? learnedRangeItems.slice(0, 6)
          : defaultKeys.map((k) => GRA_BRIDGE_CATALOG.find((c) => c.key === k)).filter(Boolean);

        const diag = analyzeGrammarForIelts(inputEl.value || '', mode);
        const hitSet = new Set(diag.deployed.map((d) => d.key));
        const hitCount = targetItems.filter((it) => hitSet.has(it.key)).length;

        const headerLabel = learnedRangeItems.length >= 2
          ? `🧩 Cấu trúc Grammar đã học (${hitCount}/${targetItems.length} đã dùng)`
          : `🧩 Mục tiêu GRA chuẩn IELTS (${hitCount}/${targetItems.length} đã dùng)`;

        trayEl.classList.remove('hidden');
        trayEl.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <span class="font-bold text-indigo-200 text-[11px]">${headerLabel}</span>
            <span class="text-[10px] text-slate-400">Bấm cấu trúc để xem Lý thuyết &amp; Công thức</span>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${targetItems.map((it) => {
              const used = hitSet.has(it.key);
              const cls = used
                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                : 'bg-slate-900/75 border-slate-700 text-slate-300 hover:border-indigo-400/50 hover:text-white';
              return `<button type="button" data-tray-gm="${it.key}" title="${it.formula} — VD: ${it.ex}"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition ${cls}">
                <span>${used ? '✓' : '○'} ${it.key}</span><span>${it.short}</span>
              </button>`;
            }).join('')}
          </div>
        `;
        trayEl.querySelectorAll('[data-tray-gm]').forEach((b) => {
          b.addEventListener('click', () => openGrammarLessonByKey(b.dataset.trayGm, true));
        });
      };

      render();
      inputEl.addEventListener('input', render);
      window.addEventListener('bf:grammar-progress-updated', render);
    }

    // Export public API on window
    window.BandForgeGrammarBridge = {
      catalog: GRA_BRIDGE_CATALOG,
      analyze: analyzeGrammarForIelts,
      buildPromptContext: buildGrammarPromptContext,
      renderDiagnosticCard: renderGrammarBridgeCard,
      buildOfflineSpeakingReport: buildSmartOfflineSpeakingReport,
      openLessonByKey: openGrammarLessonByKey,
      attachTray: attachGrammarTargetTray
    };

    // Initialize trays cleanly after DOM/state load
    setTimeout(() => {
      attachGrammarTargetTray('wt2EssayInput', 'wt2GrammarTray', 'wt2');
      attachGrammarTargetTray('wt1EssayInput', 'wt1GrammarTray', 'wt1');
      attachGrammarTargetTray('speakingTranscriptInput', 'spGrammarTray', 'speaking');
    }, 50);
  })();
