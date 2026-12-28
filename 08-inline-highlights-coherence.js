(function () {
    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function escRe(s) {
      return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Comprehensive IELTS Writing & Speaking diagnostic rules
    const BASE_RULES = [
      // Spelling & Word Choice
            // v64 IELTS Examiner Writing Traps (Active/Passive, Due to + Clause, Spelling, Word Form, Comparatives)
      { rx: /\b(?:has|have|had)\s+been\s+experienced\b/gi, cat: 'grammar', badge: 'Lỗi bị động (Voice)', explain: 'Chủ ngữ trải qua một xu hướng phải dùng thể chủ động (active voice), không dùng bị động "has been experienced".', fix: 'Sửa thành: has experienced / have experienced (ví dụ: clothing consumption has experienced an upward trend).' },
      { rx: /\b(?:can\s*not|cannot|can't|could\s*not|couldn't)\s+be\s+[a-z]+ing\b/gi, cat: 'grammar', badge: 'Lỗi bị động (Voice)', explain: 'Cấu trúc bị động sau "can not be / cannot be" cần Quá khứ phân từ (V3/V-ed), không dùng V-ing.', fix: 'Đổi V-ing thành V3/V-ed (ví dụ: cannot be recycled / cannot be reused).' },
      { rx: /\b(?:was|were|is|are|be)\s+(?:destroy|build|create|produce|cause|affect|use|make|recycle|pollute|reduce|increase)\b/gi, cat: 'grammar', badge: 'Lỗi bị động (V3)', explain: 'Cấu trúc bị động "be + V3/V-ed" bị thiếu đuôi quá khứ phân từ.', fix: 'Chia quá khứ phân từ V3/V-ed (ví dụ: was destroyed / was built / is produced / was caused).' },
      { rx: /\bdue\s+to\s+(?:it|they|he|she|we|people|individuals|consumers|companies|factories|governments|the\s+[a-z]+)\s+(?:is|are|was|were|has|have|had|can|will|do|does|did|[a-z]+s)\b/gi, cat: 'grammar', badge: 'Lỗi Due to + mệnh đề', explain: '"due to" chỉ đi với Cụm danh từ (Noun Phrase), không đi với mệnh đề (S + V).', fix: 'Đổi "due to" thành "because / since / as + S + V", hoặc danh từ hóa cụm phía sau (due to + Noun).' },
      { rx: /\bperpective\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Thiếu chữ "s" trong "perspective".', fix: 'Sửa thành: perspective (From my perspective, ...).' },
      { rx: /\bfisrtly\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Đảo chữ trong "firstly".', fix: 'Sửa thành: Firstly, ...' },
      { rx: /\bmanufature\w*\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Thiếu chữ "c" trong "manufacture / manufacturing".', fix: 'Sửa thành: manufacture / manufacturing.' },
      { rx: /\basmotphere\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Sai vị trí chữ "s" và "t" trong "atmosphere".', fix: 'Sửa thành: atmosphere.' },
      { rx: /\bneccessary\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Từ "necessary" chỉ có 1 chữ "c" và 2 chữ "s".', fix: 'Sửa thành: necessary.' },
      { rx: /\beletricity\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Thiếu chữ "c" trong "electricity".', fix: 'Sửa thành: electricity.' },
      { rx: /\bthe\s+economic\s+is\s+grow\b/gi, cat: 'grammar', badge: 'Lỗi từ loại & thì', explain: '"economic" là tính từ (cần danh từ "economy"), và sau "is" cần V-ing ("is growing").', fix: 'Sửa thành: the economy is growing / economic growth.' },
      { rx: /\brequire(?:s|d)?\s+the\s+grow\b/gi, cat: 'grammar', badge: 'Lỗi từ loại (Word Form)', explain: '"grow" là động từ; sau mạo từ "the" cần danh từ "growth".', fix: 'Sửa thành: require the growth of / drive demand for.' },
      { rx: /\brealizable\b/gi, cat: 'style', badge: 'Lỗi chọn từ (LR)', explain: '"realizable" nghĩa là "có thể thực hiện được", không mang nghĩa "nhận thức".', fix: 'Nếu muốn nói về "nhận thức", dùng: awareness / public awareness.' },
      { rx: /\bmore\s+(?:factory|company|person|car|cloth|item|product|problem|issue|student)\b/gi, cat: 'grammar', badge: 'Lỗi danh từ số nhiều', explain: 'Sau "more" với danh từ đếm được cần dạng số nhiều.', fix: 'Chuyển danh từ sang số nhiều (ví dụ: more factories / more products / more people).' },
      { rx: /\b(?:rapidly|quickly|fast|slowly|easily)\s+than\b/gi, cat: 'grammar', badge: 'Thiếu từ so sánh hơn', explain: 'Thiếu "more" hoặc đuôi "-er" trước "than" trong cấu trúc so sánh hơn.', fix: 'Sửa thành: more rapidly than / much faster than.' },
      { rx: /\bindividuals\b[^.!?]{0,40}\bis\b/gi, cat: 'grammar', badge: 'Lỗi hòa hợp S-V', explain: 'Chủ ngữ số nhiều "individuals" phải đi với động từ số nhiều "are", không dùng "is".', fix: 'Đổi "is" thành "are" (ví dụ: individuals are ...).' },
      { rx: /\bexpose\s+the\s+heating\s+of\s+climate\b/gi, cat: 'style', badge: 'Lỗi Collocation (LR)', explain: 'Cụm "expose the heating of climate" không tự nhiên trong tiếng Anh học thuật.', fix: 'Sửa thành: accelerates global warming / exacerbates climate change.' },
      { rx: /\bpropotion\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Sai chính tả danh từ "proportion" (tỷ trọng/tỷ lệ).', fix: 'Sửa thành: proportion (ví dụ: the highest proportion of wind power).' },
      { rx: /\bsequent(?:y|ly)\b/gi, cat: 'spelling', badge: 'Lỗi dùng từ', explain: 'Không có từ "sequenty/sequently" khi liệt kê số liệu tương ứng trong IELTS Task 1.', fix: 'Dùng "respectively" ở cuối cụm/câu (ví dụ: 15%, 13%, and 15%, respectively).' },
      { rx: /\b\d+(?:\.\d+)?\s+percentage\b/gi, cat: 'grammar', badge: 'Lỗi dùng từ', explain: 'Sau con số cụ thể không dùng "percentage"; chỉ dùng "the percentage of + N".', fix: 'Đổi thành: % hoặc percent (ví dụ: 17 percent / 17%).' },
      { rx: /\bwork\s+day\b/gi, cat: 'spelling', badge: 'Lỗi ghép từ', explain: 'Trong văn phong tự nhiên, "workday" (ngày làm việc) thường viết liền như một danh từ ghép.', fix: 'Dùng: a long workday (hoặc working day).' },
      { rx: /\beverytime\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: '"every time" luôn viết tách thành 2 từ.', fix: 'Sửa thành: every time.' },
      { rx: /\balot\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: '"a lot" luôn viết tách và hơi suồng sã trong IELTS Writing.', fix: 'Sửa thành: a lot (Speaking) hoặc a considerable amount / significantly (Writing).' },
      { rx: /\bgoverment\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Thiếu chữ "n" trong "government".', fix: 'Sửa thành: government.' },
      { rx: /\benviroment\b/gi, cat: 'spelling', badge: 'Lỗi chính tả', explain: 'Thiếu chữ "n" trong "environment".', fix: 'Sửa thành: environment.' },
      { rx: /\binformations\b/gi, cat: 'grammar', badge: 'Lỗi danh từ', explain: '"information" là danh từ không đếm được, không thêm "s".', fix: 'Sửa thành: information / pieces of information.' },
      { rx: /\badvices\b/gi, cat: 'grammar', badge: 'Lỗi danh từ', explain: '"advice" là danh từ không đếm được, không thêm "s".', fix: 'Sửa thành: advice / pieces of advice.' },
      { rx: /\bequipments\b/gi, cat: 'grammar', badge: 'Lỗi danh từ', explain: '"equipment" là danh từ không đếm được.', fix: 'Sửa thành: equipment.' },
      // Grammar & Prepositions
      { rx: /\bcompare\s+to\b/gi, cat: 'grammar', badge: 'Lỗi ngữ pháp', explain: 'Khi dùng dạng rút gọn mệnh đề bị động để so sánh, cần phân từ quá khứ "compared".', fix: 'Sửa thành: compared to / compared with.' },
      { rx: /\bin\s+my\s+perspective\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: 'Collocation chuẩn của "perspective" đi với giới từ "from", không dùng "in".', fix: 'Sửa thành: From my perspective,' },
      { rx: /\bdepend\s+in\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: 'Động từ "depend" luôn đi với giới từ "on".', fix: 'Sửa thành: depend on.' },
      { rx: /\bdiscuss\s+about\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: '"discuss" là ngoại động từ, theo sau trực tiếp bởi tân ngữ (không có "about").', fix: 'Sửa thành: discuss + N (bỏ "about").' },
      { rx: /\bemphasize\s+on\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: '"emphasize" không đi với "on".', fix: 'Sửa thành: emphasize + N (hoặc put emphasis on + N).' },
      { rx: /\bcope\s+up\s+with\b/gi, cat: 'grammar', badge: 'Lỗi cụm động từ', explain: 'Cụm chuẩn là "cope with" (không có "up").', fix: 'Sửa thành: cope with.' },
      { rx: /\bcomprise\s+of\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: '"comprise" mang nghĩa "bao gồm", không dùng "of" ở thể chủ động.', fix: 'Sửa thành: comprise + N (hoặc consist of + N).' },
      { rx: /\bmarried\s+with\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: 'Tính từ "married" đi với "to".', fix: 'Sửa thành: married to.' },
      { rx: /\bdifferent\s+with\b/gi, cat: 'grammar', badge: 'Lỗi giới từ', explain: 'Tính từ "different" chuẩn học thuật đi với "from".', fix: 'Sửa thành: different from.' },
      { rx: /\b(?:it|he|she)\s+(?:reach|stay|own|have|make|go|rise|fall|drop|grow|increase|decrease)\b/gi, cat: 'grammar', badge: 'Lỗi chia động từ', explain: 'Chủ ngữ ngôi thứ 3 số ít (it/he/she) chưa chia động từ (thiếu -s/-es ở hiện tại hoặc chưa lùi thì quá khứ đơn cho số liệu quá khứ).', fix: 'Chia đúng ngôi & thì (ví dụ: it reached / it stayed / it accounted for / it recorded).' },
      { rx: /\bwe\s+can\s+(?:experience|see)\b/gi, cat: 'style', badge: 'Văn phong học thuật', explain: 'Trong IELTS Writing học thuật (đặc biệt Task 1), tránh dùng đại từ ngôi thứ nhất "we can see / we can experience".', fix: 'Chuyển sang chủ ngữ khách quan: "It is clear that...", "The figures remained similar...", hoặc "Share levels stayed comparable...".' },
      { rx: /\balthough[^.!?]{2,65}\bbut\b/gi, cat: 'grammar', badge: 'Lỗi liên từ kép', explain: 'Không dùng đồng thời cả "Although" và "but" trong cùng một câu.', fix: 'Giữ "Although" ở đầu câu và bỏ "but" ở mệnh đề sau.' },
      { rx: /\bbecause[^.!?]{2,65}\bso\b/gi, cat: 'grammar', badge: 'Lỗi liên từ kép', explain: 'Không dùng đồng thời cả "Because" và "so" trong cùng một câu.', fix: 'Giữ "Because" và bỏ "so" (hoặc ngược lại).' },
      // Coherence / Linker issues
      { rx: /(?:^|[.!?]\s+)(?:And\s+so|So|But|And\s+then),?\s+/g, cat: 'linker', badge: 'Từ nối chưa tự nhiên', explain: 'Mở đầu câu bằng "And so / So / But" khiến văn phong hơi rời rạc hoặc quá suồng sã.', fix: 'Nâng cấp từ nối mượt hơn: "To be honest," / "That said," / "Consequently," / "By contrast,".' }
    ];

    // Speaking-specific tense & pronunciation watchlist (Vietnamese IELTS learner common traps)
    const SPEAKING_PRON_WATCH = [
      { word: 'need', ipa: '/niːd/', explain: 'Từ "need" dễ bị đọc ngắn thành /ɪ/ hoặc nuốt âm cuối /d/.', fix: 'Kéo môi nhẹ sang hai bên, giữ nguyên âm dài /iː/ rồi chạm đầu lưỡi tạo âm /d/; đọc chậm need /niːd/ 5 lần.' },
      { word: 'schedules', ipa: '/ˈʃedjuːlz/', explain: 'Từ "schedules" dễ sai ở âm đầu /ʃ/ hoặc nguyên âm dài /uː/ và âm cuối /lz/.', fix: 'Tròn môi đẩy về trước ở /uː/, giữ rõ đuôi /lz/: schedules /ˈʃedjuːlz/ (UK) hoặc /ˈskedʒuːlz/ (US).' },
      { word: 'schedule', ipa: '/ˈʃedjuːl/', explain: 'Cần giữ rõ trọng âm âm tiết 1 và đuôi /l/.', fix: 'Nhấn âm đầu: SCHE-dule /ˈʃedjuːl/.' },
      { word: 'area', ipa: '/ˈeəriə/', explain: 'Từ "area" có 3 âm tiết (AIR-ee-uh), hay bị đọc rút còn 2 âm tiết.', fix: 'Tách rõ 3 nhịp: /ˈeə-ri-ə/, nhấn mạnh âm đầu.' },
      { word: 'energy', ipa: '/ˈenədʒi/', explain: 'Dễ mất âm bật /dʒ/ ở âm tiết cuối hoặc sai trọng âm.', fix: 'Nhấn âm đầu EN-er-gy, bật nhẹ âm /dʒ/ ở cuối: /ˈenədʒi/.' },
      { word: 'focus', ipa: '/ˈfəʊkəs/', explain: 'Dễ đọc nhầm nguyên âm đôi /əʊ/ thành /ɒ/ hoặc mất âm cuối /s/.', fix: 'Kéo tròn môi /əʊ/ và giữ âm xì /s/ cuối: /ˈfəʊkəs/.' },
      { word: 'environment', ipa: '/ɪnˈvaɪrənmənt/', explain: 'Dễ quên âm /n/ trước /m/ và âm bật /t/ cuối.', fix: 'Đọc rõ 4 nhịp in-VI-ron-ment /ɪnˈvaɪrənmənt/.' },
      { word: 'technology', ipa: '/tekˈnɒlədʒi/', explain: 'Trọng âm rơi vào âm tiết thứ 2 (-NOL-), không phải âm đầu.', fix: 'Nhấn rõ tech-NO-lo-gy /tekˈnɒlədʒi/.' },
      { word: 'comfortable', ipa: '/ˈkʌmftəbl/', explain: 'Chỉ đọc 3 âm tiết (COMF-tə-bl), không đọc 4 âm tiết "com-for-ta-ble".', fix: 'Đọc gọn 3 nhịp: /ˈkʌmftəbl/.' },
      { word: 'develop', ipa: '/dɪˈveləp/', explain: 'Trọng âm ở âm tiết thứ 2 (-VEL-) và cần đóng môi bật nhẹ /p/ cuối.', fix: 'Đọc de-VE-lop /dɪˈveləp/.' },
      { word: 'important', ipa: '/ɪmˈpɔːtnt/', explain: 'Cần kéo dài /ɔː/ ở âm tiết 2 và giữ âm cuối /t/.', fix: 'Đọc im-POR-tant /ɪmˈpɔːtnt/.' },
      { word: 'world', ipa: '/wɜːld/', explain: 'Cụm phụ âm cuối /ld/ rất dễ bị nuốt.', fix: 'Cong lưỡi ở /ɜː/, chạm nhẹ lên chân răng tạo /l/ rồi bật /d/: /wɜːld/.' },
      { word: 'culture', ipa: '/ˈkʌltʃə/', explain: 'Cần rõ âm /tʃ/ ở giữa và không nuốt âm /l/.', fix: 'Đọc CUL-ture /ˈkʌltʃə/.' }
    ];

    // Academic / Band 7.0+ linkers catalog for detection & recommendations
    const LINKER_CATALOG = {
      contrast: ['however', 'by contrast', 'in contrast', 'conversely', 'whereas', 'while', 'nevertheless', 'nonetheless', 'on the other hand', 'although', 'even though', 'despite', 'in spite of', 'that said'],
      addition: ['moreover', 'furthermore', 'in addition', 'additionally', 'besides', 'on top of that', 'not only'],
      causeEffect: ['consequently', 'therefore', 'as a result', 'thus', 'hence', 'owing to', 'due to', 'mainly because', 'leading to', 'resulting in'],
      overviewSequence: ['overall', 'in general', 'meanwhile', 'subsequently', 'respectively', 'followed by', 'similarly', 'likewise', 'in particular', 'specifically', 'to be honest', 'frankly', 'for instance', 'for example']
    };

    function parseAiCorrections(aiText, sourceText) {
      const parsed = [];
      const lines = String(aiText || '').split(/\n+/);
      const lowSrc = String(sourceText || '').toLowerCase();
      for (const ln of lines) {
        const m = ln.match(/[-*•]\s*\*?([^→\n]{2,70}?)\*?\s*(?:→|->)\s*\**([^*\n]{2,140}?)\**/);
        if (!m) continue;
        const orig = m[1].replace(/[*`"]/g, '').trim();
        const fix = m[2].replace(/[*`"]/g, '').trim();
        if (!orig || !fix || orig.length < 2) continue;
        // Only highlight if the original snippet actually exists in the user's text
        if (lowSrc.includes(orig.toLowerCase())) {
          parsed.push({
            phrase: orig,
            cat: 'grammar',
            badge: 'Gemini sửa lỗi',
            explain: `Cụm "${orig}" được đề xuất điều chỉnh để chuẩn ngữ pháp/tự nhiên hơn.`,
            fix: `Gợi ý sửa: ${fix}`
          });
        }
      }
      return parsed;
    }

    function analyzeResponseForHighlights(rawText, mode, promptText, aiText) {
      const text = String(rawText || '').trim();
      const issues = [];
      const usedSpans = [];

      const overlaps = (start, end) => usedSpans.some((s) => !(end <= s.start || start >= s.end));
      const addSpan = (start, end, item) => {
        if (start < 0 || end <= start || overlaps(start, end)) return false;
        usedSpans.push({ start, end });
        issues.push({ id: `iss_${issues.length + 1}`, start, end, match: text.slice(start, end), ...item });
        return true;
      };

      // 1. Add Gemini-parsed exact matches first
      const aiItems = parseAiCorrections(aiText, text);
      for (const it of aiItems) {
        const rx = new RegExp(`(^|[^A-Za-z])(${escRe(it.phrase)})(?![A-Za-z])`, 'i');
        const m = rx.exec(text);
        if (m) addSpan(m.index + (m[1] ? m[1].length : 0), m.index + m[0].length, it);
      }

      // 2. Run rule-based error detectors
      for (const r of BASE_RULES) {
        const rx = new RegExp(r.rx.source, r.rx.flags.includes('g') ? r.rx.flags : r.rx.flags + 'g');
        let m;
        while ((m = rx.exec(text)) !== null) {
          let s = m.index;
          let e = m.index + m[0].length;
          // Trim leading punctuation/spaces for opener rules
          const trimmed = m[0].replace(/^[\s.!?]+/, '').replace(/[\s,]+$/, '');
          const offset = m[0].indexOf(trimmed);
          if (trimmed.length >= 2) {
            s += Math.max(0, offset);
            e = s + trimmed.length;
            addSpan(s, e, { cat: r.cat, badge: r.badge, explain: r.explain, fix: r.fix });
          }
          if (issues.length >= 14) break;
        }
      }

      // 3. Task 1 specific: "In conclusion" is wrong for Task 1
      if (mode === 'wt1') {
        const incRx = /\bin\s+conclusion\b/gi;
        let m;
        while ((m = incRx.exec(text)) !== null) {
          addSpan(m.index, m.index + m[0].length, {
            cat: 'linker',
            badge: 'Lỗi cấu trúc Task 1',
            explain: 'Writing Task 1 là bài mô tả số liệu/bản đồ, không dùng "In conclusion" như Task 2.',
            fix: 'Thay bằng: "Overall," để mở đoạn Overview.'
          });
        }
      }

      // 4. Speaking-specific checks: daily habit + past tense mismatch & pronunciation watchlist
      if (mode === 'speaking') {
        const habitPast = /\b(?:on a daily basis|every day|normally|usually)[^.!?]{0,30}\b(helped|went|did|was|were|played)\b/i;
        const hm = habitPast.exec(text);
        if (hm && hm[1]) {
          const idx = text.indexOf(hm[1], hm.index);
          addSpan(idx, idx + hm[1].length, {
            cat: 'grammar',
            badge: 'Lỗi hòa hợp thì',
            explain: `Câu đang nói về thói quen hằng ngày ("On a daily basis / Normally") nhưng lại dùng quá khứ "${hm[1]}".`,
            fix: 'Chuyển về Hiện tại đơn (ví dụ: helps me relax / goes / is).'
          });
        }

        let pronCount = 0;
        for (const pw of SPEAKING_PRON_WATCH) {
          if (pronCount >= 4) break;
          const rx = new RegExp(`\\b${escRe(pw.word)}\\b`, 'i');
          const m = rx.exec(text);
          if (m) {
            if (addSpan(m.index, m.index + m[0].length, {
              cat: 'pronunciation',
              badge: 'Lỗi phát âm',
              ipa: pw.ipa,
              speakWord: pw.word,
              explain: pw.explain,
              fix: pw.fix
            })) pronCount++;
          }
        }
      }

      issues.sort((a, b) => a.start - b.start);

      // 5. Coherence & Linkers Audit
      const low = text.toLowerCase();
      const detectedLinkers = [];
      const catHits = { contrast: 0, addition: 0, causeEffect: 0, overviewSequence: 0 };
      Object.entries(LINKER_CATALOG).forEach(([catKey, list]) => {
        list.forEach((lk) => {
          const rx = new RegExp(`\\b${escRe(lk)}\\b`, 'i');
          if (rx.test(low)) {
            catHits[catKey]++;
            if (!detectedLinkers.includes(lk)) detectedLinkers.push(lk);
          }
        });
      });

      const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 3);
      const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
      const basicLinkCount = (text.match(/\b(and|but|so|also)\b/gi) || []).length;

      const ccDiagnoses = [];
      const linkerSuggestions = [];

      if (mode === 'wt1') {
        const hasOverview = /\b(overall|in general|generally speaking|it is clear that)\b/i.test(low);
        if (!hasOverview) {
          ccDiagnoses.push('Chưa có tín hiệu mở đoạn Overview rõ ràng — giảm điểm Coherence & Cohesion (CC).');
          linkerSuggestions.push({ tag: 'Overview', phrase: 'Overall, ...', usage: 'Mở đoạn tóm tắt xu hướng chính: "Overall, hydropower dominated in South America, whereas Europe led in wind energy."' });
        }
        if (catHits.contrast === 0) {
          ccDiagnoses.push('Thiếu từ nối đối lập/so sánh giữa các nhóm số liệu (các câu đang đứng rời kiểu liệt kê từng vùng).');
          linkerSuggestions.push({ tag: 'Đối lập', phrase: 'By contrast, / Whereas / Conversely,', usage: 'Nối 2 khu vực ngược nhau: "Europe led in wind at 24%; by contrast, Africa recorded only 3%."' });
        }
        if (!/\brespectively\b/i.test(low)) {
          linkerSuggestions.push({ tag: 'Liệt kê gọn', phrase: '..., respectively.', usage: 'Gộp 2–3 số liệu mượt hơn: "Hydropower, wind, and solar accounted for 15%, 13%, and 15%, respectively."' });
        }
        linkerSuggestions.push({ tag: 'Chuyển ý', phrase: 'Meanwhile, / Turning to [Region],', usage: 'Chuyển mượt sang nhóm tiếp theo thay vì lặp "In Europe... In North America...".' });
      } else if (mode === 'wt2') {
        if (paragraphs.length < 3 && sentences.length >= 6) {
          ccDiagnoses.push('Bài viết cần chia rõ 4 đoạn (Intro – Body 1 – Body 2 – Conclusion) để đạt Band 6.5+ CC.');
        }
        if (catHits.contrast === 0) {
          ccDiagnoses.push('Chưa có từ nối nhượng bộ/phản biện để tạo chiều sâu lập luận.');
          linkerSuggestions.push({ tag: 'Nhượng bộ', phrase: 'Admittedly, ... Nevertheless, ...', usage: 'Thừa nhận mặt trái rồi phản biện: "Admittedly, costs are high; nevertheless, long-term savings outweigh them."' });
        }
        if (catHits.causeEffect === 0) {
          ccDiagnoses.push('Thiếu từ nối nguyên nhân – hệ quả để liên kết câu giải thích với câu ví dụ.');
          linkerSuggestions.push({ tag: 'Hệ quả', phrase: 'Consequently, / As a result,', usage: 'Chốt tác động cuối đoạn: "Consequently, urban air quality improves markedly."' });
        }
        linkerSuggestions.push({ tag: 'Bổ sung ý', phrase: 'Furthermore, / In addition to + N,', usage: 'Mở rộng luận điểm thứ 2 thay vì lặp "Also" hoặc "And".' });
      } else {
        // Speaking
        if (sentences.length < 3) {
          ccDiagnoses.push('Câu trả lời còn hơi ngắn — nên nối thêm 1 câu giải thích nguyên nhân + 1 ví dụ ngắn (A.R.E: Answer – Reason – Example).');
        }
        if (basicLinkCount >= 3 && detectedLinkers.length <= 1) {
          ccDiagnoses.push(`Bạn đang lặp từ nối cơ bản (and/but/so: ${basicLinkCount} lần) — thêm từ nối tự nhiên của văn nói sẽ tăng mạnh điểm Fluency & Coherence.`);
        }
        linkerSuggestions.push({ tag: 'Mở ý tự nhiên', phrase: 'To be honest, / Actually,', usage: 'Thay cho "And so," ở đầu câu trả lời Speaking.' });
        linkerSuggestions.push({ tag: 'Giải thích lý do', phrase: 'Mainly because... / The primary reason is that...', usage: 'Nối mượt sang lý do thay vì chỉ dùng "because" đơn điệu.' });
        linkerSuggestions.push({ tag: 'Bổ sung / Chuyển hướng', phrase: 'On top of that, / That said,', usage: 'Thêm lợi ích thứ hai hoặc mở rộng sắc thái cân bằng cho câu trả lời Band 7.0+.' });
      }

      if (ccDiagnoses.length === 0) {
        ccDiagnoses.push(`Bố cục ${sentences.length} câu khá rõ ràng và đã vận dụng ${detectedLinkers.length} từ nối học thuật/tự nhiên — tiếp tục đa dạng hóa vị trí đặt từ nối để chạm Band 7.0+.`);
      }

      return { text, issues, detectedLinkers, ccDiagnoses, linkerSuggestions, sentencesCount: sentences.length };
    }

    function renderInlineDiagnosticStudio(outEl, rawText, mode, promptText, aiText) {
      if (!outEl || !rawText || !String(rawText).trim()) return;
      const oldBox = outEl.querySelector('.bf-diagnostic-studio');
      if (oldBox) oldBox.remove();

      const analysis = analyzeResponseForHighlights(rawText, mode, promptText, aiText);
      const uid = 'bfdiag_' + Math.random().toString(36).slice(2, 8);
      const errIssues = analysis.issues.filter((i) => i.cat !== 'linker');
      const linkIssues = analysis.issues.filter((i) => i.cat === 'linker');

      // Build annotated text HTML with clickable highlights
      const buildAnnotatedHtml = (filterMode) => {
        const activeList = analysis.issues.filter((it) => {
          if (filterMode === 'errors') return it.cat !== 'linker';
          if (filterMode === 'linkers') return it.cat === 'linker';
          return true;
        });
        let html = '';
        let cursor = 0;
        for (const it of activeList) {
          html += esc(analysis.text.slice(cursor, it.start)).replace(/\n/g, '<br/>');
          const cls = it.cat === 'linker'
            ? 'bg-sky-500/20 text-sky-200 border-b-2 border-sky-400 hover:bg-sky-500/35'
            : it.cat === 'pronunciation'
              ? 'bg-amber-500/20 text-amber-200 border-b-2 border-amber-400 hover:bg-amber-500/35'
              : 'bg-rose-500/20 text-rose-200 border-b-2 border-rose-400 hover:bg-rose-500/35';
          html += `<button type="button" data-iss-id="${it.id}" class="bf-hl-chip inline px-1 py-0.5 mx-0.5 rounded font-semibold transition cursor-pointer ${cls}" title="${esc(it.badge)}">${esc(it.match)}</button>`;
          cursor = it.end;
        }
        html += esc(analysis.text.slice(cursor)).replace(/\n/g, '<br/>');
        return html;
      };

      const buildCardsHtml = (filterMode, selectedId) => {
        const activeList = analysis.issues.filter((it) => {
          if (filterMode === 'errors') return it.cat !== 'linker';
          if (filterMode === 'linkers') return it.cat === 'linker';
          return true;
        });
        if (!activeList.length) {
          return `<div class="rounded-xl bg-emerald-950/35 border border-emerald-500/30 p-3 text-xs text-emerald-200">✓ Không phát hiện lỗi bề mặt trong nhóm lọc này — xem thêm phần <strong>Nhận xét Tính mạch lạc &amp; Từ nối</strong> bên dưới để nâng band!</div>`;
        }
        return activeList.map((it) => {
          const isSel = selectedId === it.id;
          const badgeCls = it.cat === 'linker'
            ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
            : it.cat === 'pronunciation'
              ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
              : 'bg-rose-500/20 text-rose-200 border-rose-400/40';
          const icon = it.cat === 'linker' ? '🔗' : it.cat === 'pronunciation' ? '🔊' : '❗';
          return `
            <div data-card-id="${it.id}" class="bf-iss-card rounded-xl p-3 border transition ${isSel ? 'bg-indigo-950/60 border-indigo-400 ring-1 ring-indigo-400/60' : 'bg-[#0b1324] border-slate-700/80 hover:border-slate-600'}">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badgeCls}">${icon} ${esc(it.badge)}</span>
                  <span class="text-xs font-extrabold text-white">${esc(it.match)}</span>
                  ${it.ipa ? `<span class="text-[11px] font-mono text-amber-300">${esc(it.ipa)}</span>` : ''}
                </div>
                ${it.speakWord ? `<button type="button" data-speak-word="${esc(it.speakWord)}" class="bf-pron-speak px-2 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-[10px] font-bold text-amber-100">🔊 Nghe mẫu</button>` : ''}
              </div>
              <p class="text-xs text-slate-300 leading-relaxed mb-1.5">${esc(it.explain)}</p>
              <div class="text-xs font-semibold text-emerald-300 leading-relaxed">→ ${esc(it.fix)}</div>
            </div>`;
        }).join('');
      };

      const wrapper = document.createElement('div');
      wrapper.id = uid;
      wrapper.className = 'bf-diagnostic-studio mb-4 space-y-3 not-prose';
      wrapper.innerHTML = `
        <!-- 1. Annotated Essay / Transcript with Clickable Inline Highlights -->
        <div class="rounded-2xl bg-[#0a1324] border border-indigo-400/35 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-extrabold text-white">🎯 Bài làm (Highlight lỗi cụ thể)</span>
              <span class="text-[10px] text-slate-400 hidden sm:inline">Bấm từ được tô màu để xem giải thích</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-filter="all" class="bf-fbtn px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-indigo-600 text-white border border-indigo-400">Tất cả (${analysis.issues.length})</button>
              <button type="button" data-filter="errors" class="bf-fbtn px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-800 text-rose-200 border border-slate-700 hover:border-rose-400/50">❗ Lỗi (${errIssues.length})</button>
              <button type="button" data-filter="linkers" class="bf-fbtn px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-800 text-sky-200 border border-slate-700 hover:border-sky-400/50">🔗 Từ nối (${linkIssues.length})</button>
            </div>
          </div>
          <div class="bf-annotated-text rounded-xl bg-[#070d19] border border-slate-800 p-3 text-xs sm:text-[13px] text-slate-200 leading-7">${buildAnnotatedHtml('all')}</div>
          <div class="bf-cards-slot space-y-2 max-h-[260px] overflow-y-auto pr-1">${buildCardsHtml('all', analysis.issues[0]?.id || null)}</div>
        </div>

        <!-- 2. Coherence & Linkers Coach Panel -->
        <div class="rounded-2xl bg-gradient-to-br from-[#0c1d2b] to-[#0a1426] border border-emerald-400/35 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-emerald-300">🔗 Nhận xét Tính mạch lạc (Coherence) &amp; Đề xuất Từ nối</span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200">${analysis.sentencesCount} câu · ${analysis.detectedLinkers.length} từ nối học thuật</span>
          </div>
          <div class="space-y-1">
            ${analysis.ccDiagnoses.map((d) => `<p class="text-xs text-slate-200 leading-relaxed">• ${esc(d)}</p>`).join('')}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span class="text-[11px] font-bold text-slate-400">Từ nối đã dùng:</span>
            ${analysis.detectedLinkers.length
              ? analysis.detectedLinkers.map((lk) => `<span class="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold">${esc(lk)}</span>`).join('')
              : '<span class="text-[11px] text-amber-300 font-semibold">Chưa thấy từ nối học thuật/nâng cao (nên bổ sung từ danh sách dưới)</span>'}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            ${analysis.linkerSuggestions.map((sg) => `
              <div class="rounded-xl bg-[#081020] border border-slate-700/80 p-2.5 space-y-1">
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 text-[9.5px] font-extrabold uppercase">${esc(sg.tag)}</span>
                  <span class="text-xs font-extrabold text-emerald-300">${esc(sg.phrase)}</span>
                </div>
                <p class="text-[11px] text-slate-300 leading-snug">${esc(sg.usage)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      outEl.insertBefore(wrapper, outEl.firstChild);

      let currentFilter = 'all';
      let currentSelected = analysis.issues[0]?.id || null;

      const bindInteractive = () => {
        wrapper.querySelectorAll('.bf-hl-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            currentSelected = chip.getAttribute('data-iss-id');
            wrapper.querySelector('.bf-cards-slot').innerHTML = buildCardsHtml(currentFilter, currentSelected);
            bindPronButtons();
            const targetCard = wrapper.querySelector(`[data-card-id="${currentSelected}"]`);
            if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        });
        bindPronButtons();
      };

      const bindPronButtons = () => {
        wrapper.querySelectorAll('.bf-pron-speak').forEach((b) => {
          b.addEventListener('click', () => {
            const w = b.getAttribute('data-speak-word');
            if (w && typeof speakText === 'function') speakText(w);
          });
        });
      };

      wrapper.querySelectorAll('.bf-fbtn').forEach((fb) => {
        fb.addEventListener('click', () => {
          currentFilter = fb.getAttribute('data-filter') || 'all';
          wrapper.querySelectorAll('.bf-fbtn').forEach((x) => {
            x.classList.remove('bg-indigo-600', 'text-white', 'border-indigo-400');
            x.classList.add('bg-slate-800', 'border-slate-700');
          });
          fb.classList.remove('bg-slate-800', 'border-slate-700');
          fb.classList.add('bg-indigo-600', 'text-white', 'border-indigo-400');
          wrapper.querySelector('.bf-annotated-text').innerHTML = buildAnnotatedHtml(currentFilter);
          wrapper.querySelector('.bf-cards-slot').innerHTML = buildCardsHtml(currentFilter, null);
          bindInteractive();
        });
      });

      bindInteractive();
    }

    window.analyzeResponseForHighlights = analyzeResponseForHighlights;
    window.renderInlineDiagnosticStudio = renderInlineDiagnosticStudio;
  })();
