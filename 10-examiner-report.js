(function () {
    function roundHalf(n) {
      return Math.max(4.0, Math.min(8.5, Math.round(n * 2) / 2));
    }

    function countWordsLocal(txt) {
      const m = String(txt || '').trim().match(/[A-Za-z0-9''-]+/g);
      return m ? m.length : 0;
    }

    function splitParagraphs(essay) {
      const raw = String(essay || '')
        .split(/\n\s*\n+|\r?\n/)
        .map(p => p.trim())
        .filter(Boolean);
      return raw.length ? raw : [String(essay || '').trim()].filter(Boolean);
    }

    function labelParagraphs(paras, isTask1) {
      const n = paras.length;
      return paras.map((text, i) => {
        if (isTask1) {
          if (i === 0) return { label: '1. Introduction', text };
          if (i === 1 && /\b(overall|in\s+general|in\s+summary|broadly|it\s+is\s+clear\s+that|main\s+trend)/i.test(text)) {
            return { label: '2. Overview', text };
          }
          if (i === 1) return { label: '2. Body 1 (or Overview)', text };
          if (i === 2) return { label: '3. Body 2', text };
          return { label: `${i + 1}. Body ${i}`, text };
        }
        if (n === 1) return { label: '1. Full Essay Paragraph', text };
        if (i === 0) return { label: '1. Introduction', text };
        if (i === n - 1 && n >= 3) return { label: `${n}. Conclusion`, text };
        return { label: `${i + 1}. Body ${i}`, text };
      });
    }

    // Comprehensive IELTS Examiner ruleset for paragraph-by-paragraph scanning
    const EXAMINER_RULES = [
      // Voice & Verb Forms (GRA)
      {
        id: 'passive_experienced',
        crit: 'GRA',
        priorityKey: 'voice',
        rx: /\b(?:has|have|had)\s+been\s+experienced(?:\s+upward\s+trend)?\b/gi,
        fix: (m) => /upward\s+trend/i.test(m) ? 'has experienced an upward trend' : 'has/have experienced',
        rule: 'active voice, not passive (+ article "an" before singular countable noun)'
      },
      {
        id: 'modal_be_ving',
        crit: 'GRA',
        priorityKey: 'voice',
        rx: /\b(?:can\s*not|cannot|can't|could\s*not|couldn't)\s+be\s+([a-z]+)ing\b/gi,
        fix: (m, stem) => `cannot be ${stem}ed`,
        rule: 'passive voice after "cannot be" requires past participle (V3/V-ed), not V-ing'
      },
      {
        id: 'be_base_passive',
        crit: 'GRA',
        priorityKey: 'voice',
        rx: /\b(was|were|is|are)\s+(destroy|build|create|produce|cause|affect|use|make|recycle|pollute|reduce)\b/gi,
        fix: (m, aux, verb) => {
          const map = { destroy: 'destroyed', build: 'built', create: 'created', produce: 'produced', cause: 'caused', affect: 'affected', use: 'used', make: 'made', recycle: 'recycled', pollute: 'polluted', reduce: 'reduced' };
          return `${aux} ${map[verb.toLowerCase()] || (verb + 'ed')}`;
        },
        rule: 'passive voice needs past participle (V3/V-ed)'
      },
      {
        id: 'due_to_clause',
        crit: 'GRA',
        priorityKey: 'due_to',
        rx: /\bdue\s+to\s+(?:it|they|he|she|we|people|individuals|consumers|companies|factories|governments|the\s+[a-z]+)\s+(?:is|are|was|were|has|have|had|can|will|do|does|did|[a-z]+s)\b/gi,
        fix: () => 'because + [S + V]  OR  due to + [Noun Phrase]',
        rule: '"due to" can ONLY be followed by a noun/noun phrase, never a full clause (S + V)'
      },
      {
        id: 'economic_is_grow',
        crit: 'GRA',
        priorityKey: 'word_form',
        rx: /\bthe\s+economic\s+is\s+grow\b/gi,
        fix: () => 'the economy is growing',
        rule: '"economy" (noun) + present continuous "is growing"'
      },
      {
        id: 'require_the_grow',
        crit: 'GRA',
        priorityKey: 'word_form',
        rx: /\brequire(?:s|d)?\s+the\s+grow\b/gi,
        fix: () => 'require the growth of / drive demand for',
        rule: 'noun form "growth" required after "the", not verb "grow"'
      },
      {
        id: 'missing_comparative',
        crit: 'GRA',
        priorityKey: 'comparative',
        rx: /\b(rapidly|quickly|slowly|easily|frequently|significantly)\s+than\b/gi,
        fix: (m, adv) => `more ${adv} than (or: much faster than)`,
        rule: 'missing comparative "more" or "-er" before "than"'
      },
      {
        id: 'more_singular_noun',
        crit: 'GRA',
        priorityKey: 'agreement',
        rx: /\bmore\s+(factory|company|person|car|item|product|problem|issue|student|worker|country)\b/gi,
        fix: (m, n) => {
          const pl = { factory: 'factories', company: 'companies', person: 'people', country: 'countries' };
          return `more ${pl[n.toLowerCase()] || (n + 's')}`;
        },
        rule: 'plural countable noun required after "more"'
      },
      {
        id: 'individuals_is',
        crit: 'GRA',
        priorityKey: 'agreement',
        rx: /\bindividuals\b([^.!?]{0,35})\bis\b/gi,
        fix: (m) => m.replace(/\bis\b/i, 'are'),
        rule: 'plural subject "individuals" requires plural verb "are"'
      },
      {
        id: 'third_person_bare',
        crit: 'GRA',
        priorityKey: 'agreement',
        rx: /\b(it|he|she)\s+(reach|stay|own|have|make|go|rise|fall|drop|grow|increase|decrease)\b/gi,
        fix: (m, s, v) => `${s} ${v}ed / ${s} ${v}s (match tense & 3rd-person singular)`,
        rule: 'singular subject requires -s/-es (present) or past tense (Task 1 past data)'
      },
      {
        id: 'num_percentage',
        crit: 'LR',
        priorityKey: 'word_form',
        rx: /\b(\d+(?:\.\d+)?)\s+percentage\b/gi,
        fix: (m, num) => `${num}% / ${num} percent`,
        rule: 'use "%" or "percent" after a number ("percentage" is used without a number)'
      },
      {
        id: 'compare_to',
        crit: 'GRA',
        priorityKey: 'voice',
        rx: /\bcompare\s+to\b/gi,
        fix: () => 'compared to / compared with',
        rule: 'past participle "compared" needed in reduced comparative clause'
      },
      {
        id: 'double_conj',
        crit: 'GRA',
        priorityKey: 'clause_link',
        rx: /\b(?:although|though)[^.!?]{2,60}\bbut\b|\bbecause[^.!?]{2,60}\bso\b/gi,
        fix: () => 'Keep ONLY "Although" (drop "but") OR ONLY "Because" (drop "so")',
        rule: 'never pair "Although...but" or "Because...so" in the same sentence'
      },
      // Spelling & Lexical Precision (LR)
      { id: 'sp_perpective', crit: 'LR', priorityKey: 'spelling', rx: /\bperpective\b/gi, fix: () => 'perspective', rule: 'spelling' },
      { id: 'sp_fisrtly', crit: 'LR', priorityKey: 'spelling', rx: /\bfisrtly\b/gi, fix: () => 'Firstly', rule: 'spelling' },
      { id: 'sp_manufature', crit: 'LR', priorityKey: 'spelling', rx: /\bmanufature(\w*)\b/gi, fix: (m, s) => 'manufacture' + (s || ''), rule: 'spelling' },
      { id: 'sp_asmotphere', crit: 'LR', priorityKey: 'spelling', rx: /\basmotphere\b/gi, fix: () => 'atmosphere', rule: 'spelling' },
      { id: 'sp_neccessary', crit: 'LR', priorityKey: 'spelling', rx: /\bneccessary\b/gi, fix: () => 'necessary', rule: 'spelling' },
      { id: 'sp_propotion', crit: 'LR', priorityKey: 'spelling', rx: /\bpropotion\b/gi, fix: () => 'proportion', rule: 'spelling' },
      { id: 'sp_eletricity', crit: 'LR', priorityKey: 'spelling', rx: /\beletricity\b/gi, fix: () => 'electricity', rule: 'spelling' },
      { id: 'sp_goverment', crit: 'LR', priorityKey: 'spelling', rx: /\bgoverment\b/gi, fix: () => 'government', rule: 'spelling' },
      { id: 'sp_enviroment', crit: 'LR', priorityKey: 'spelling', rx: /\benviroment\b/gi, fix: () => 'environment', rule: 'spelling' },
      { id: 'sp_sequenty', crit: 'LR', priorityKey: 'spelling', rx: /\bsequent(?:y|ly)\b/gi, fix: () => 'respectively', rule: 'wrong word — place "respectively" at the end of the list' },
      { id: 'sp_alot', crit: 'LR', priorityKey: 'spelling', rx: /\balot\b/gi, fix: () => 'a considerable amount / significantly', rule: 'spelling & academic register' },
      { id: 'lr_realizable', crit: 'LR', priorityKey: 'lexis', rx: /\brealizable\b/gi, fix: () => 'awareness / public awareness', rule: 'wrong word choice ("realizable" = achievable, not "awareness")' },
      { id: 'lr_climate_heat', crit: 'LR', priorityKey: 'lexis', rx: /\bexpose\s+the\s+heating\s+of\s+climate\b/gi, fix: () => 'accelerates global warming / exacerbates climate change', rule: 'unnatural collocation' },
      { id: 'lr_in_my_perspective', crit: 'LR', priorityKey: 'lexis', rx: /\bin\s+my\s+perspective\b/gi, fix: () => 'From my perspective,', rule: 'preposition collocation ("from", not "in")' },
      { id: 'lr_we_can_see', crit: 'LR', priorityKey: 'lexis', rx: /\bwe\s+can\s+(?:see|experience)\b/gi, fix: () => 'It is evident that / The chart indicates that', rule: 'avoid 1st-person "we" in academic IELTS Writing' },
      { id: 'lr_uncountable_s', crit: 'LR', priorityKey: 'lexis', rx: /\b(informations|advices|equipments)\b/gi, fix: (m, w) => w.slice(0, -1), rule: 'uncountable noun — no plural "-s"' }
    ];

    window.buildSmartOfflineWritingReport = function (opts) {
      const mode = opts.mode || 'wt2';
      const isTask1 = mode === 'wt1';
      const essay = String(opts.essay || '').trim();
      const promptText = String(opts.promptText || '').trim();
      const type = opts.type || (isTask1 ? 'Task 1 Chart/Process' : 'Task 2 Essay');
      const vocabLevel = opts.vocabLevel || 'Band 6.5–7.5';
      const minWords = isTask1 ? 150 : 250;
      const wc = countWordsLocal(essay);
      const rawParas = splitParagraphs(essay);
      const labeledParas = labelParagraphs(rawParas, isTask1);
      const numMatches = essay.match(/\b\d+(?:\.\d+)?%?/g) || [];
      const hasOverview = /\b(overall|in\s+general|in\s+summary|broadly|it\s+is\s+clear\s+that|main\s+trend)/i.test(essay);

      // Scan each paragraph
      const paraFindings = [];
      const allFindings = [];
      const spellingHits = [];
      const graHits = [];
      const lrHits = [];
      const ccHits = [];
      const trHits = [];
      const priorityCounts = {};

      // Detect prompt type hints for Task 2
      const promptIsTwoPart = /\b(why|reasons?|causes?)\b/i.test(promptText) && /\b(positive\s+or\s+negative|negative\s+development|effects?|solutions?|measures?)\b/i.test(promptText);
      const promptIsFactual = !/\b(some\s+people\s+(?:think|believe|argue|say))\b/i.test(promptText) && promptText.length > 20;

      labeledParas.forEach((p, idx) => {
        const items = [];
        const seenInPara = new Set();

        // Contextual TR / CC checks per paragraph
        if (!isTask1 && idx === 0) {
          if (promptIsFactual && /\bsome\s+people\s+(?:argue|think|believe)\s+that\b/i.test(p.text)) {
            const f = {
              crit: 'TR', priorityKey: 'task_framing',
              orig: 'Some people argue that...',
              fix: 'Start directly with a factual paraphrase (e.g., "In recent years, ... has risen sharply.")',
              rule: 'The prompt states a fact, not an opinion — avoid "Some people argue that..."'
            };
            items.push(f); allFindings.push(f); trHits.push('"Some people argue..." (factual prompt treated as opinion)');
          }
          if (promptIsTwoPart && /\bthis\s+opinion\s+is\s+completely\s+true\b/i.test(p.text)) {
            const f = {
              crit: 'TR', priorityKey: 'task_framing',
              orig: 'this opinion is completely true',
              fix: 'Directly answer BOTH parts of the prompt in Sentence 2 (e.g., "This trend stems from ... and represents a largely negative development.")',
              rule: 'Cause + Positive/Negative essay, not Agree/Disagree'
            };
            items.push(f); allFindings.push(f); trHits.push('"this opinion is completely true" (mismatched essay frame)');
          }
        }

        // Body 2 transition check ("Moreover," shifting to a second question)
        if (!isTask1 && idx === 2 && /^\s*moreover\b/i.test(p.text)) {
          const f = {
            crit: 'CC', priorityKey: 'cohesion',
            orig: 'Moreover, ... (starting Body 2)',
            fix: 'However, this trend is a largely negative development... / Turning to its impacts, ...',
            rule: '"Moreover," sounds like a continuation of Body 1 rather than a shift to the second question'
          };
          items.push(f); allFindings.push(f); ccHits.push('Body 2 starts with "Moreover," instead of a clear topic-shift linker');
        }

        // Context mismatch: FMCG in fashion/clothing prompt
        if (/\bfmcg\b/i.test(p.text) && /\b(?:cloth\w*|fashion\w*|garment\w*|apparel)\b/i.test(promptText + ' ' + essay)) {
          const f = {
            crit: 'LR', priorityKey: 'lexis',
            orig: 'FMCG',
            fix: 'fast fashion / disposable apparel',
            rule: 'FMCG refers to groceries/toiletries, not clothing — use "fast fashion"'
          };
          items.push(f); allFindings.push(f); lrHits.push('`FMCG` instead of **fast fashion**');
        }

        // Run regex rules
        EXAMINER_RULES.forEach(rule => {
          const rx = new RegExp(rule.rx.source, rule.rx.flags);
          let m;
          while ((m = rx.exec(p.text)) !== null) {
            const orig = m[0];
            const key = `${rule.id}:${orig.toLowerCase()}`;
            if (seenInPara.has(key)) continue;
            seenInPara.add(key);
            const fixStr = typeof rule.fix === 'function' ? rule.fix(...m) : rule.fix;
            const f = { crit: rule.crit, priorityKey: rule.priorityKey, orig, fix: fixStr, rule: rule.rule };
            items.push(f);
            allFindings.push(f);
            priorityCounts[rule.priorityKey] = (priorityCounts[rule.priorityKey] || 0) + 1;
            if (rule.priorityKey === 'spelling') spellingHits.push(`\`${orig}\``);
            else if (rule.crit === 'GRA') graHits.push(`\`${orig}\``);
            else if (rule.crit === 'LR') lrHits.push(`\`${orig}\` → **${fixStr}**`);
          }
        });

        paraFindings.push({ label: p.label, items });
      });

      // Compute dynamic evidence-backed 4-Criteria scores
      const uniqSpell = [...new Set(spellingHits)];
      const uniqGra = [...new Set(graHits)];
      const uniqLr = [...new Set(lrHits)];

      let trScore = 6.0;
      if (wc < minWords * 0.7) trScore = 4.5;
      else if (wc < minWords) trScore = 5.5;
      if (isTask1 && !hasOverview) trScore -= 0.5;
      if (isTask1 && numMatches.length < 3) trScore -= 0.5;
      if (trHits.length >= 1) trScore = Math.min(trScore, 5.5);
      trScore = roundHalf(trScore);

      let ccScore = rawParas.length >= 4 ? 6.0 : rawParas.length >= 3 ? 5.5 : 5.0;
      if (ccHits.length >= 1) ccScore = Math.min(ccScore, 5.5);
      ccScore = roundHalf(ccScore);

      let lrScore = 6.0;
      if (uniqSpell.length >= 4 || uniqLr.length >= 3) lrScore = 5.0;
      else if (uniqSpell.length >= 2 || uniqLr.length >= 1) lrScore = 5.5;
      lrScore = roundHalf(lrScore);

      const gbDiag = window.BandForgeGrammarBridge ? window.BandForgeGrammarBridge.analyze(essay, mode) : null;
      let graScore = gbDiag ? gbDiag.rangeCeiling : 6.0;
      const totalGraErr = uniqGra.length + (gbDiag ? gbDiag.errors.length : 0);
      if (totalGraErr >= 4) graScore = Math.min(graScore - 1.5, 5.0);
      else if (totalGraErr >= 2) graScore = Math.min(graScore - 1.0, 5.5);
      else if (totalGraErr >= 1) graScore = Math.min(graScore - 0.5, 6.5);
      graScore = Math.max(4.5, Math.min(8.5, roundHalf(graScore)));

      const overall = roundHalf((trScore + ccScore + lrScore + graScore) / 4);
      const crit1Code = isTask1 ? 'TA' : 'TR';
      const crit1Name = isTask1 ? 'Task Achievement' : 'Task Response';

      // Build Evidence-Backed 4-Criteria Verdicts
      const trVerdict = isTask1
        ? `${hasOverview ? 'Includes an Overview signal' : 'Missing a clear Overview paragraph ("Overall, ...")'} and cites ${numMatches.length} data figure(s). ${wc < minWords ? `Word count is **~${wc} words** (under the ${minWords}-word minimum — add ${minWords - wc} words).` : `Meets the ${minWords}-word minimum (${wc} words).`}`
        : `${rawParas.length >= 4 ? 'Addresses the prompt in a clear 4-paragraph layout' : `Structured in ${rawParas.length} paragraph(s) — aim for 4 clear paragraphs`}. ${wc < minWords ? `However, the essay is **~${wc} words** (under the 250-word minimum — add ${250 - wc} words).` : `Meets the 250-word minimum (${wc} words).`}${trHits.length ? ` Framing slip: ${trHits.join('; ')}.` : ''}`;

      const ccVerdict = `${rawParas.length >= 4 ? 'Clear 4-paragraph layout' : `${rawParas.length}-paragraph layout (split into Intro · Body 1 · Body 2 · Conclusion)`}${ccHits.length ? `, but ${ccHits.join('; ')}.` : ', with logical progression; upgrade mechanical openers to Band 6.5–7.0 referencing (*This trend*, *Such measures*, *By contrast*).'}`;

      const lrVerdict = (uniqSpell.length || uniqLr.length)
        ? `${uniqSpell.length ? `Spelling slips detected (${uniqSpell.slice(0, 6).join(', ')})` : 'Spelling looks clean'}${uniqLr.length ? `${uniqSpell.length ? ' and ' : ''}word-choice slips (${uniqLr.slice(0, 4).join(', ')})` : ''}.`
        : `Adequate topic vocabulary (${vocabLevel} target). Replace repeated general words with same-band context synonyms and natural collocations.`;

      const gbRangeStr = (gbDiag && gbDiag.deployed.length)
        ? `Range detected: ${gbDiag.deployed.map(d => `${d.key} ${d.short}`).slice(0, 5).join(', ')} (${gbDiag.rangeLabel}). `
        : 'Range: mostly basic simple/compound clauses (add B1–B2 complex structures to lift GRA above 6.0). ';
      const graVerdict = uniqGra.length
        ? `${gbRangeStr}Grammar/verb-form slips detected (${uniqGra.slice(0, 5).join(', ')})${priorityCounts.due_to ? ', plus `due to` + clause' : ''}${priorityCounts.voice ? ' — focus on Active vs. Passive voice accuracy' : ''}.`
        : `${gbRangeStr}Clean baseline accuracy in offline scan (no major surface slips detected).`;

      // Build Section 2: Paragraph-by-Paragraph Corrections
      const paraSections = paraFindings.map(pf => {
        if (!pf.items.length) {
          return `#### ${pf.label}\n- ✓ Không phát hiện lỗi ngữ pháp/chính tả rõ rệt ở đoạn này (chế độ quét nhanh offline). Tập trung nâng cấp collocations & độ tự nhiên của từ nối.`;
        }
        return `#### ${pf.label}\n` + pf.items.map(it => `- *${it.orig}* → **${it.fix}** (${it.rule}).`).join('\n');
      }).join('\n\n');

      // Build Section 3: Dynamic Top 3 Priorities for Your Next Essay
      const priorities = [];
      if (priorityCounts.voice) {
        priorities.push(`1. **Active vs. Passive Voice (Thể chủ động vs. bị động):** Subject doing the action = Active; subject receiving the action = Passive (\`be + V3/V-ed\`).\n   - *Wrong:* \`has been experienced\` / \`cannot be recycling\` / \`was destroy\` → **Right:** **has experienced** / **cannot be recycled** / **was destroyed**.`);
      }
      if (priorityCounts.due_to) {
        priorities.push(`${priorities.length + 1}. **\`Because\` vs. \`Due to\` (Mệnh đề vs. Cụm danh từ):**\n   - \`Because / Since + [Subject + Verb]\` (e.g., *because it is affordable*).\n   - \`Due to + [Noun Phrase]\` (e.g., *due to its affordability*).`);
      }
      if (wc < minWords || uniqSpell.length >= 2) {
        priorities.push(`${priorities.length + 1}. **Word Count (${isTask1 ? '165–185' : '260–280'} words) & 2-Minute Spelling Check:**\n   - Aim for **${isTask1 ? '165–185' : '260–280'} words** (currently ${wc} words) so you safely clear the ${minWords}-word minimum.${uniqSpell.length ? ` Watch recurring typos: ${uniqSpell.slice(0, 5).join(', ')}.` : ''}`);
      }
      if (ccHits.length && priorities.length < 3) {
        priorities.push(`${priorities.length + 1}. **Paragraph Transition Signposting (Chuyển ý giữa Body 1 & Body 2):**\n   - Avoid starting Body 2 with \`Moreover,\` when shifting to a new question; use **However, this trend...** or **Turning to its negative impacts, ...**.`);
      }
      if (priorityCounts.agreement || priorityCounts.word_form || priorityCounts.comparative) {
        if (priorities.length < 3) {
          priorities.push(`${priorities.length + 1}. **Word Form, Plural Agreement & Comparatives:**\n   - Match singular/plural subjects (*individuals are*, *more factories*) and always include *more / -er* before *than* (*more rapidly than*).`);
        }
      }
      while (priorities.length < 3) {
        const defaults = [
          `**Paraphrase & Same-Band Synonyms:** Avoid repeating exact prompt keywords — rotate 2–3 natural context synonyms per paragraph.`,
          `**Clear Topic Sentence + Concrete Example:** Start each body paragraph with 1 clear main claim, then add 1 specific cause/effect or real-world example.`,
          `**2-Minute Final Proofread:** Check subject-verb agreement, articles (*a/an/the*), and tense consistency before submitting.`
        ];
        priorities.push(`${priorities.length + 1}. ${defaults[priorities.length]}`);
      }

      return `### Estimated Band Score: ${overall.toFixed(1)} (Smart Examiner Demo · ${wc} words · ${rawParas.length} paragraphs)
- **Overall Band:** ${overall.toFixed(1)} | **${crit1Code}:** ${trScore.toFixed(1)} · **CC:** ${ccScore.toFixed(1)} · **LR:** ${lrScore.toFixed(1)} · **GRA:** ${graScore.toFixed(1)}
- **${crit1Name} (${trScore.toFixed(1)}):** ${trVerdict}
- **Coherence & Cohesion (${ccScore.toFixed(1)}):** ${ccVerdict}
- **Lexical Resource (${lrScore.toFixed(1)}):** ${lrVerdict}
- **Grammatical Range & Accuracy (${graScore.toFixed(1)}):** ${graVerdict}

### Paragraph-by-Paragraph Corrections (Sửa lỗi theo từng đoạn)
${paraSections}

### Top 3 Priorities for Your Next Essay (3 ưu tiên nâng Band nhanh nhất)
${priorities.slice(0, 3).join('\n')}

### Upgraded Model Essay (Band 6.5–7.0 — Built from Your Exact Ideas)
- *Nhập **Gemini API Key** ở góc trên phải để Gemini viết lại **Full Upgraded Model Essay** (Band 6.5–7.0, 260–280 từ) bám sát 100% ý tưởng gốc của bạn, kèm phân tích chi tiết từng câu.*`;
    };
  })();
