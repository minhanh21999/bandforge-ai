(() => {
    const activeSubId = { wt1: null, wt2: null, speaking: null };

    function esc60(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function ensureHistory() {
      if (!Array.isArray(state.submissionHistory)) state.submissionHistory = [];
      return state.submissionHistory;
    }

    // Parse 4 official IELTS criteria from feedback markdown
    function extractOfficialCriteria(kind, md, overallFallback) {
      const txt = String(md || '');
      const base = (Number(overallFallback) || 5.5).toFixed(1);
      const grab = (labelRe) => {
        const m = txt.match(new RegExp(`(?:^|[\\s|·*,(])${labelRe}\\s*\\*{0,2}\\s*[:\\-–—]\\s*\\*{0,2}\\s*([1-9](?:\\.0|\\.5)?)`, 'i'));
        return m && m[1] ? parseFloat(m[1]).toFixed(1) : base;
      };
      if (kind === 'wt1') {
        return {
          TA: grab('(?:TA|Task\\s+Achievement)'),
          CC: grab('(?:CC|Coherence\\s*(?:&|and)\\s*Cohesion)'),
          LR: grab('(?:LR|Lexical\\s+Resource)'),
          GRA: grab('(?:GRA|Grammatical\\s+Range\\s*(?:&|and)\\s*Accuracy)')
        };
      }
      if (kind === 'wt2') {
        return {
          TR: grab('(?:TR|Task\\s+Response)'),
          CC: grab('(?:CC|Coherence\\s*(?:&|and)\\s*Cohesion)'),
          LR: grab('(?:LR|Lexical\\s+Resource)'),
          GRA: grab('(?:GRA|Grammatical\\s+Range\\s*(?:&|and)\\s*Accuracy)')
        };
      }
      return {
        FC: grab('(?:FC|Fluency\\s*(?:&|and)\\s*Coherence)'),
        LR: grab('(?:LR|Lexical\\s+Resource)'),
        GRA: grab('(?:GRA|Grammatical\\s+Range\\s*(?:&|and)\\s*Accuracy)'),
        PR: grab('(?:PR|Pronunciation)')
      };
    }

    const RUBRIC_META = {
      TA: { name: 'Task Achievement', vi: 'Overview rõ, so sánh số liệu chính xác, ≥150 từ' },
      TR: { name: 'Task Response', vi: 'Lập trường rõ, phát triển đủ ý & ví dụ, ≥250 từ' },
      CC: { name: 'Coherence & Cohesion', vi: 'Bố cục đoạn mạch lạc, liên kết & từ nối tự nhiên' },
      LR: { name: 'Lexical Resource', vi: 'Đa dạng từ vựng, collocation chuẩn, tránh lặp từ' },
      GRA: { name: 'Grammatical Range', vi: 'Câu phức đa dạng, chính xác thì & dấu câu' },
      FC: { name: 'Fluency & Coherence', vi: 'Trôi chảy, mạch lạc, dùng discourse markers tự nhiên' },
      PR: { name: 'Pronunciation', vi: 'Âm cuối, trọng âm, ngữ điệu & ngắt nhịp rõ ràng' }
    };

    function buildOfficialScoreCard(kind, overall, criteria, revisionInfo) {
      const ov = (Number(overall) || 5.5).toFixed(1);
      const revBadge = revisionInfo && revisionInfo.revisions > 1
        ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/45 text-[10px] font-extrabold text-sky-200">✏️ Rev #${revisionInfo.revisions}${revisionInfo.prevOverall ? ` (${Number(revisionInfo.prevOverall).toFixed(1)} → ${ov})` : ''}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200">💾 Đã tự động lưu để Review &amp; Sửa</span>`;
      const cards = Object.entries(criteria || {}).map(([k, v]) => {
        const meta = RUBRIC_META[k] || { name: k, vi: '' };
        return `
          <div class="rounded-xl bg-[#070d19] border border-slate-800 px-2.5 py-2 text-center" title="${esc60(meta.vi)}">
            <div class="text-[10px] font-extrabold text-indigo-300 uppercase tracking-wider">${esc60(k)}</div>
            <div class="text-base font-black text-white leading-tight mt-0.5">${esc60(v)}</div>
            <div class="text-[9.5px] text-slate-400 truncate mt-0.5">${esc60(meta.name)}</div>
          </div>`;
      }).join('');
      return `
        <div class="bf-official-rubric-card mb-3.5 rounded-2xl bg-gradient-to-br from-[#0e1b35] to-[#091224] border border-indigo-400/40 p-3.5 space-y-2.5 not-prose">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-extrabold text-white">🏅 Official IELTS 4-Criteria Score</span>
              <span class="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-black">Overall ${ov}</span>
            </div>
            ${revBadge}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${cards}</div>
          <div class="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-1">
            <span>✏️ Bạn vẫn có thể sửa trực tiếp bài làm bên trái rồi bấm <strong>Chấm lại</strong> để so sánh điểm tiến bộ.</span>
          </div>
        </div>`;
    }

    // ==================== SAME-BAND SYNONYMS + BAND-TIERED LINKERS ====================
    const SYNONYM_DB = [
      { re: /\b(increase|increases|increased|increasing|grow|grew|rise|rose)\b/i, word: 'increase / rise', sameBand: ['go up', 'climb', 'grow steadily'], upgrade: ['surge / climb markedly', 'experience an upward trend', 'register a notable rise'], ctx: 'Energy output climbed steadily / registered a notable rise in 2020.' },
      { re: /\b(decrease|decreases|decreased|decreasing|drop|dropped|fall|fell|decline)\b/i, word: 'decrease / fall', sameBand: ['go down', 'drop', 'decline'], upgrade: ['plummet / contract sharply', 'witness a downward trajectory', 'dip marginally'], ctx: 'Coal consumption declined / witnessed a steady downward trajectory.' },
      { re: /\b(show|shows|showed|illustrate|compare)\b/i, word: 'show / compare', sameBand: ['present', 'display', 'give information about'], upgrade: ['depict / delineate', 'provide a breakdown of', 'contrast the proportions of'], ctx: 'The bar chart presents / provides a breakdown of renewable energy shares.' },
      { re: /\b(important|crucial|vital|essential|key)\b/i, word: 'important', sameBand: ['significant', 'essential', 'meaningful'], upgrade: ['pivotal / indispensable', 'paramount', 'of critical importance'], ctx: 'Education plays a significant / pivotal role in social mobility.' },
      { re: /\b(good|great|nice|positive|beneficial|helpful)\b/i, word: 'good / helpful', sameBand: ['useful', 'positive', 'beneficial'], upgrade: ['advantageous / constructive', 'highly conducive to', 'yield tangible benefits'], ctx: 'Remote work is beneficial / highly conducive to deep focus.' },
      { re: /\b(bad|negative|harmful|worse|problem|problems|issue)\b/i, word: 'bad / problem', sameBand: ['harmful', 'drawback', 'challenge'], upgrade: ['detrimental / adverse', 'pressing concern', 'exacerbate underlying issues'], ctx: 'Air pollution poses a serious challenge / has an adverse impact on public health.' },
      { re: /\b(people|person|individuals|citizens|humans)\b/i, word: 'people', sameBand: ['individuals', 'residents', 'the public'], upgrade: ['city dwellers / commuters', 'demographics / cohorts', 'members of society'], ctx: 'Many individuals / urban residents now rely on public transit.' },
      { re: /\b(many|a lot of|lots of|numerous|several)\b/i, word: 'many / a lot of', sameBand: ['numerous', 'a wide range of', 'various'], upgrade: ['a substantial proportion of', 'a plethora of', 'a multitude of'], ctx: 'Numerous / A substantial proportion of graduates seek flexible careers.' },
      { re: /\b(use|uses|used|using|apply)\b/i, word: 'use', sameBand: ['employ', 'rely on', 'make use of'], upgrade: ['adopt / harness', 'deploy', 'capitalize on'], ctx: 'Schools rely on / harness digital tools to personalize learning.' },
      { re: /\b(help|helps|helped|support|assist)\b/i, word: 'help', sameBand: ['assist', 'support', 'enable'], upgrade: ['facilitate', 'empower', 'serve as a catalyst for'], ctx: 'Public funding enables / facilitates faster green innovation.' },
      { re: /\b(percent|percentage|share|proportion|rate)\b/i, word: 'share / percentage', sameBand: ['proportion', 'figure', 'rate'], upgrade: ['accounted for X%', 'represented the largest slice', 'constituted roughly a quarter'], ctx: 'Wind energy represented a 24% proportion / accounted for nearly a quarter.' },
      { re: /\b(think|believe|feel|say|argue|prefer|like)\b/i, word: 'think / prefer', sameBand: ['believe', 'consider', 'tend to favor'], upgrade: ['contend / maintain that', 'gravitate toward', 'place greater value on'], ctx: 'I tend to favor / gravitate toward solo study because it boosts concentration.' },
      { re: /\b(change|changes|changed|develop|developed|build|built)\b/i, word: 'change / build', sameBand: ['transform', 'replace', 'construct'], upgrade: ['undergo major redevelopment', 'be converted into', 'erect / modernize'], ctx: 'The old warehouse was replaced / was converted into a modern community hub.' },
      { re: /\b(work|job|career|study|learn|education)\b/i, word: 'work / study', sameBand: ['profession', 'academic routine', 'daily schedule'], upgrade: ['career trajectory', 'intellectual development', 'professional advancement'], ctx: 'A structured daily schedule / career trajectory keeps motivation steady.' }
    ];

    const BAND_LINKERS = {
      wt1: {
        '5.5–6.0': [
          { fn: 'Overview', ph: 'Overall, ... / In general, ...', ex: 'Overall, hydropower had the highest share in South America.' },
          { fn: 'So sánh / Đối lập', ph: 'However, ... / While ... / On the other hand, ...', ex: 'Europe led in wind energy, while Africa recorded the lowest share.' },
          { fn: 'Bổ sung số liệu', ph: 'In addition, ... / Similarly, ... / Also, ...', ex: 'Similarly, East Asia showed balanced figures across all three sources.' },
          { fn: 'Trình tự / Thời gian', ph: 'First, ... / Next, ... / After that, ... / Finally, ...', ex: 'Next, the raw materials are heated in a furnace.' }
        ],
        '6.5–7.0': [
          { fn: 'Overview', ph: 'It is clear from the chart that ... / Looking at the overall trend, ...', ex: 'It is clear from the chart that renewable mixes varied markedly by region.' },
          { fn: 'So sánh / Đối lập', ph: 'By contrast, ... / Whereas ... / Compared with ...', ex: 'Europe generated 24% from wind; by contrast, Africa stood at just 3%.' },
          { fn: 'Gộp & Chuyển nhóm', ph: 'Turning to [Category], ... / ..., respectively. / Meanwhile, ...', ex: 'Turning to East Asia, hydro, wind, and solar stood at 15%, 13%, and 15%, respectively.' },
          { fn: 'Trình tự / Quy trình', ph: 'Subsequently, ... / Following this stage, ... / Prior to + V-ing,', ex: 'Following this stage, steam is directed into a turbine.' }
        ],
        '7.5–8.5': [
          { fn: 'Overview', ph: 'A cursory glance reveals that ... / What stands out most is that ...', ex: 'What stands out most is South America’s overwhelming reliance on hydropower.' },
          { fn: 'So sánh / Đối lập', ph: 'In stark contrast to ..., ... / Conversely, ... / Outperforming ...', ex: 'In stark contrast to Europe, Africa’s wind and solar shares remained negligible.' },
          { fn: 'Liên kết mạch lạc', ph: 'A comparable pattern was observed in ... / This figure was mirrored by ...', ex: 'A comparable pattern was observed in North America, where solar trailed at 8%.' },
          { fn: 'Trình tự / Quy trình', ph: 'Once [past participle], ... / Simultaneously, ... / Culminating in ...', ex: 'Once purified, the water is pumped underground, culminating in power generation.' }
        ]
      },
      wt2: {
        '5.5–6.0': [
          { fn: 'Mở luận điểm', ph: 'Firstly, ... / Secondly, ... / Another reason is that ...', ex: 'Firstly, public transport reduces daily traffic congestion.' },
          { fn: 'Đối lập / Nhượng bộ', ph: 'However, ... / Although ... / On the other hand, ...', ex: 'Although remote work saves time, it can feel isolating.' },
          { fn: 'Nguyên nhân – Hệ quả', ph: 'Because of this, ... / Therefore, ... / As a result, ...', ex: 'As a result, students can manage their study time better.' },
          { fn: 'Ví dụ & Kết luận', ph: 'For example, ... / In conclusion, ... / To sum up, ...', ex: 'In conclusion, governments should invest in both roads and rail.' }
        ],
        '6.5–7.0': [
          { fn: 'Mở & Bổ sung', ph: 'A primary factor is that ... / Furthermore, ... / In addition to + N,', ex: 'In addition to cutting emissions, metro networks lower commuting costs.' },
          { fn: 'Đối lập / Nhượng bộ', ph: 'Admittedly, ... Nevertheless, ... / While it is true that ...,', ex: 'Admittedly, upfront costs are steep; nevertheless, long-term gains justify them.' },
          { fn: 'Nguyên nhân – Hệ quả', ph: 'Consequently, ... / This stems from ... / Thereby + V-ing', ex: 'Companies adopt hybrid models, thereby boosting employee retention.' },
          { fn: 'Ví dụ & Kết luận', ph: 'A compelling illustration is ... / All things considered, ...', ex: 'All things considered, balanced regulation delivers the fairest outcome.' }
        ],
        '7.5–8.5': [
          { fn: 'Mở & Triển khai', ph: 'Central to this debate is ... / Compounding this issue, ... / Equally vital is ...', ex: 'Compounding this issue, urban housing costs continue to outpace wages.' },
          { fn: 'Đối lập / Nhượng bộ', ph: 'Notwithstanding + N, ... / Granted, ...; yet ... / Far from + V-ing,', ex: 'Notwithstanding its convenience, automation risks displacing entry-level workers.' },
          { fn: 'Nguyên nhân – Hệ quả', ph: 'This inevitably gives rise to ... / By extension, ... / In turn,', ex: 'Poor sleep impairs memory, which in turn undermines academic performance.' },
          { fn: 'Tham chiếu & Chốt ý', ph: 'Such measures ... / Ultimately, ... / Weighing both sides,', ex: 'Such targeted subsidies ultimately bridge the urban–rural divide.' }
        ]
      },
      speaking: {
        '5.5–6.0': [
          { fn: 'Mở câu trả lời', ph: 'Actually, ... / To be honest, ... / In my opinion, ...', ex: 'To be honest, I prefer studying on my own in a quiet cafe.' },
          { fn: 'Giải thích lý do', ph: 'Mainly because ... / The reason is that ...', ex: 'Mainly because I can stay focused without getting distracted.' },
          { fn: 'Bổ sung ý', ph: 'Also, ... / Besides that, ... / What’s more, ...', ex: 'Besides that, it lets me move at my own pace.' },
          { fn: 'Nêu ví dụ', ph: 'For instance, ... / Like when I ...', ex: 'For instance, before finals I usually review flashcards solo.' }
        ],
        '6.5–7.0': [
          { fn: 'Mở & Định khung', ph: 'Off the top of my head, ... / If I had to choose, ...', ex: 'If I had to choose, I’d definitely lean toward solo study.' },
          { fn: 'Chuyển hướng cân bằng', ph: 'That said, ... / Having said that, ... / On the flip side,', ex: 'That said, discussing tough cases with peers is still helpful.' },
          { fn: 'Bổ sung tự nhiên', ph: 'On top of that, ... / Not to mention ...', ex: 'On top of that, cycling clears my head after a long workday.' },
          { fn: 'Chốt ý tự nhiên', ph: 'So all in all, ... / At the end of the day,', ex: 'At the end of the day, consistency matters more than intensity.' }
        ],
        '7.5–8.5': [
          { fn: 'Mở giàu sắc thái', ph: 'I’d say it’s a bit of a mixed bag, though ... / Broadly speaking,', ex: 'Broadly speaking, I gravitate toward solo sports since I’m quite independent.' },
          { fn: 'Nhượng bộ tự nhiên', ph: 'Don’t get me wrong, ... / While I see the appeal of ...,', ex: 'Don’t get me wrong, team sports are fun, yet solo cycling fits my schedule.' },
          { fn: 'Liên kết sâu', ph: 'What really draws me to it is ... / Which, in turn, ...', ex: 'What really draws me to it is the freedom, which in turn recharges my energy.' },
          { fn: 'Chốt ý tinh tế', ph: 'Looking at the bigger picture, ... / Put simply,', ex: 'Put simply, it’s my go-to way to unwind and stay sharp.' }
        ]
      }
    };

    function buildSynonymsAndTieredLinkersHtml(rawText, mode, uid) {
      const mKey = (mode === 'wt1' || mode === 'wt2') ? mode : 'speaking';
      const matched = SYNONYM_DB.filter((row) => row.re.test(rawText));
      const fallbackIdx = mKey === 'wt1' ? [0, 1, 2, 10] : mKey === 'wt2' ? [3, 4, 5, 6] : [11, 4, 9, 13];
      const chosen = matched.slice(0, 4);
      for (const fi of fallbackIdx) {
        if (chosen.length >= 4) break;
        if (!chosen.includes(SYNONYM_DB[fi])) chosen.push(SYNONYM_DB[fi]);
      }

      const synRows = chosen.map((r) => `
        <div class="rounded-xl bg-[#070d19] border border-slate-800 p-2.5 space-y-1.5">
          <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span class="px-2 py-0.5 rounded-md bg-slate-800 text-white font-extrabold">${esc60(r.word)}</span>
            <span class="text-slate-500">→</span>
            <span class="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-200 font-bold">Cùng Band: ${esc60(r.sameBand.join(' · '))}</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span class="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-bold">🚀 Nâng Band: ${esc60(r.upgrade.join(' · '))}</span>
          </div>
          <div class="text-[11px] text-slate-400 italic">VD: ${esc60(r.ctx)}</div>
        </div>
      `).join('');

      const tiers = BAND_LINKERS[mKey];
      const tierKeys = Object.keys(tiers);
      const renderTierItems = (tk) => tiers[tk].map((item) => `
        <div class="rounded-lg bg-[#070d19] border border-slate-800/90 px-2.5 py-2 space-y-0.5">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-extrabold">${esc60(item.fn)}</span>
            <span class="text-xs font-extrabold text-emerald-300">${esc60(item.ph)}</span>
          </div>
          <div class="text-[11px] text-slate-300 leading-relaxed">${esc60(item.ex)}</div>
        </div>
      `).join('');

      return `
        <!-- 3. Context-Matched Same-Band Synonyms + Band Upgrades -->
        <div class="rounded-2xl bg-[#0b1529] border border-sky-400/35 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-sky-300">🔄 Từ đồng nghĩa cùng Band (tránh lặp từ) &amp; Nâng Band</span>
            <span class="text-[10px] text-slate-400">Phù hợp ngữ cảnh ${mKey === 'wt1' ? 'Task 1' : mKey === 'wt2' ? 'Task 2' : 'Speaking'}</span>
          </div>
          <div class="grid grid-cols-1 gap-2">${synRows}</div>
        </div>

        <!-- 4. Band-Tiered Linkers & Cohesion Ladder -->
        <div class="rounded-2xl bg-[#0b1529] border border-violet-400/35 p-3.5 space-y-2.5" data-linker-ladder="${uid}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-violet-300">🪜 Từ nối &amp; Liên kết theo từng bậc Band</span>
            <div class="flex items-center gap-1">
              ${tierKeys.map((tk, idx) => `
                <button type="button" data-tier-btn="${tk}" class="px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border transition ${idx === 1 ? 'bg-violet-600 text-white border-violet-400' : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-violet-400/50'}">Band ${tk}</button>
              `).join('')}
            </div>
          </div>
          <div class="bf-tier-slot space-y-1.5">${renderTierItems(tierKeys[1])}</div>
        </div>
      `;
    }

    // Wrap renderInlineDiagnosticStudio to inject Same-Band Synonyms, Band-Tiered Linkers, AND "Jump & Edit in Essay" buttons
    const origDiag = window.renderInlineDiagnosticStudio;
    if (typeof origDiag === 'function') {
      window.renderInlineDiagnosticStudio = function (outEl, rawText, mode, promptText, aiText) {
        origDiag(outEl, rawText, mode, promptText, aiText);
        const studio = outEl?.querySelector('.bf-diagnostic-studio');
        if (!studio) return;

        // 1) Attach "✏️ Sửa trong bài" button on every error card so user can jump straight into the editable textarea
        const targetInputId = mode === 'wt1' ? 'wt1EssayInput' : mode === 'wt2' ? 'wt2EssayInput' : 'speakingTranscriptInput';
        const attachJumpButtons = () => {
          studio.querySelectorAll('.bf-iss-card').forEach((card) => {
            if (card.querySelector('.bf-jump-edit-btn')) return;
            const matchSpan = card.querySelector('.text-white.font-extrabold');
            const phrase = matchSpan ? matchSpan.textContent.trim() : '';
            if (!phrase) return;
            const headerRow = card.querySelector('.flex.flex-wrap.items-center.justify-between');
            if (!headerRow) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'bf-jump-edit-btn px-2 py-0.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/40 border border-indigo-400/45 text-[10px] font-bold text-indigo-200 transition';
            btn.textContent = '✏️ Sửa trong bài';
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              // Fallback to pwEssayInput if inside 4 Skills Practice Hub
              const ta = document.getElementById(outEl.id === 'pwResultBox' ? 'pwEssayInput' : targetInputId);
              if (!ta) return;
              const idx = ta.value.toLowerCase().indexOf(phrase.toLowerCase());
              ta.focus();
              if (idx >= 0) {
                ta.setSelectionRange(idx, idx + phrase.length);
              }
              ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
              if (typeof showToast === 'function') showToast(`✏️ Đã chọn "${phrase}" trong ô bài làm — sửa xong hãy bấm Chấm lại nhé!`);
            });
            headerRow.appendChild(btn);
          });
        };
        attachJumpButtons();
        // Re-attach when user switches All/Errors/Linkers filter tabs
        studio.querySelectorAll('.bf-fbtn, .bf-hl-chip').forEach((b) => {
          b.addEventListener('click', () => setTimeout(attachJumpButtons, 20));
        });

        // 2) Append Same-Band Synonyms + Band-Tiered Linkers Ladder
        if (!studio.querySelector('[data-linker-ladder]')) {
          const uid = 'v60_' + Math.random().toString(36).slice(2, 7);
          const extra = document.createElement('div');
          extra.className = 'space-y-3';
          extra.innerHTML = buildSynonymsAndTieredLinkersHtml(rawText, mode, uid);
          studio.appendChild(extra);

          const mKey = (mode === 'wt1' || mode === 'wt2') ? mode : 'speaking';
          const ladder = extra.querySelector(`[data-linker-ladder="${uid}"]`);
          const slot = ladder?.querySelector('.bf-tier-slot');
          ladder?.querySelectorAll('[data-tier-btn]').forEach((tb) => {
            tb.addEventListener('click', () => {
              const tk = tb.dataset.tierBtn;
              ladder.querySelectorAll('[data-tier-btn]').forEach((o) => {
                o.className = o === tb
                  ? 'px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border transition bg-violet-600 text-white border-violet-400'
                  : 'px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border transition bg-slate-800 text-slate-300 border-slate-700 hover:border-violet-400/50';
              });
              if (slot && BAND_LINKERS[mKey][tk]) {
                slot.innerHTML = BAND_LINKERS[mKey][tk].map((item) => `
                  <div class="rounded-lg bg-[#070d19] border border-slate-800/90 px-2.5 py-2 space-y-0.5">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-extrabold">${esc60(item.fn)}</span>
                      <span class="text-xs font-extrabold text-emerald-300">${esc60(item.ph)}</span>
                    </div>
                    <div class="text-[11px] text-slate-300 leading-relaxed">${esc60(item.ex)}</div>
                  </div>
                `).join('');
              }
            });
          });
        }
      };
    }

    // ==================== AUTO-SAVE + REVIEW HISTORY BARS ====================
    function renderSavedBar(kind) {
      const barId = kind === 'wt1' ? 'wt1SavedHistoryBar' : kind === 'wt2' ? 'wt2SavedHistoryBar' : 'spSavedHistoryBar';
      const bar = document.getElementById(barId);
      if (!bar) return;
      const items = ensureHistory().filter((s) => s.kind === kind);
      if (!items.length) {
        bar.classList.add('hidden');
        return;
      }
      bar.classList.remove('hidden');
      const curId = activeSubId[kind];
      bar.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] font-extrabold text-indigo-300">🗂️ Bài đã chấm &amp; lưu (${items.length}) — chọn để Review hoặc Sửa tiếp</span>
          ${curId ? '<span class="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-[10px] font-bold text-sky-200">✏️ Đang sửa bản đã lưu</span>' : ''}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select data-sub-select="${kind}" class="flex-1 min-w-[200px] rounded-lg bg-[#0b1120] border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-400">
            <option value="">— Chọn bài cũ để xem lại nhận xét &amp; sửa từng lỗi —</option>
            ${items.map((s) => `<option value="${esc60(s.id)}" ${s.id === curId ? 'selected' : ''}>[${esc60(s.date)} · Band ${esc60(s.overall)}${s.revisions > 1 ? ` · Rev#${s.revisions}` : ''}] ${esc60((s.prompt || '').slice(0, 58))}</option>`).join('')}
          </select>
          <button type="button" data-sub-load="${kind}" class="px-2.5 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 text-white text-[11px] font-bold">📂 Mở sửa</button>
        </div>
      `;
      const sel = bar.querySelector(`[data-sub-select="${kind}"]`);
      const loadFn = () => {
        const id = sel?.value;
        if (!id) return;
        window.openSavedSubmissionInStudio(id);
      };
      bar.querySelector(`[data-sub-load="${kind}"]`)?.addEventListener('click', loadFn);
      sel?.addEventListener('change', loadFn);
    }

    window.saveAndRenderOfficialGrade = function ({ kind, outEl, prompt, meta, responseText, overall, feedbackMd, wordCount }) {
      const list = ensureHistory();
      const criteria = extractOfficialCriteria(kind, feedbackMd, overall);
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 5);
      const ovStr = (Number(overall) || 5.5).toFixed(1);

      let revisionInfo = { revisions: 1, prevOverall: null };
      const existingIdx = activeSubId[kind] ? list.findIndex((x) => x.id === activeSubId[kind] && x.kind === kind) : -1;
      if (existingIdx >= 0) {
        const prev = list[existingIdx];
        revisionInfo = { revisions: (prev.revisions || 1) + 1, prevOverall: prev.overall };
        list[existingIdx] = {
          ...prev,
          date: dateStr,
          time: timeStr,
          prompt,
          meta,
          responseText,
          overall: ovStr,
          criteria,
          feedbackMd,
          wordCount: wordCount || 0,
          revisions: revisionInfo.revisions
        };
        // Move updated item to top
        const updated = list.splice(existingIdx, 1)[0];
        list.unshift(updated);
      } else {
        const newId = `sub_${kind}_${Date.now()}`;
        list.unshift({
          id: newId,
          kind,
          date: dateStr,
          time: timeStr,
          prompt,
          meta,
          responseText,
          overall: ovStr,
          criteria,
          feedbackMd,
          wordCount: wordCount || 0,
          revisions: 1
        });
        if (list.length > 60) list.length = 60;
        activeSubId[kind] = newId;
      }
      saveState();

      // Prepend Official 4-Criteria Score Card into outEl
      if (outEl) {
        outEl.querySelector('.bf-official-rubric-card')?.remove();
        outEl.insertAdjacentHTML('afterbegin', buildOfficialScoreCard(kind, ovStr, criteria, revisionInfo));
      }
      renderSavedBar(kind);
    };

    window.openSavedSubmissionInStudio = function (subId) {
      const sub = ensureHistory().find((x) => x.id === subId);
      if (!sub) return;
      activeSubId[sub.kind] = sub.id;
      if (typeof openTool === 'function') {
        openTool(sub.kind === 'speaking' ? 'speaking-ai' : sub.kind);
      }
      if (sub.kind === 'wt2') {
        const p = document.getElementById('wt2PromptInput');
        const e = document.getElementById('wt2EssayInput');
        const out = document.getElementById('wt2ResultArea');
        if (p) p.value = sub.prompt || '';
        if (e) { e.value = sub.responseText || ''; e.dispatchEvent(new Event('input')); }
        if (out) {
          out.innerHTML = simpleMarkdown(sub.feedbackMd || '');
          if (typeof renderInlineDiagnosticStudio === 'function') renderInlineDiagnosticStudio(out, sub.responseText || '', 'wt2', sub.prompt || '', sub.feedbackMd || '');
          out.insertAdjacentHTML('afterbegin', buildOfficialScoreCard('wt2', sub.overall, sub.criteria, { revisions: sub.revisions || 1 }));
        }
      } else if (sub.kind === 'wt1') {
        const p = document.getElementById('wt1PromptInput');
        const e = document.getElementById('wt1EssayInput');
        const out = document.getElementById('wt1ResultArea');
        if (p) p.value = sub.prompt || '';
        if (e) { e.value = sub.responseText || ''; e.dispatchEvent(new Event('input')); }
        if (out) {
          out.innerHTML = simpleMarkdown(sub.feedbackMd || '');
          if (typeof renderInlineDiagnosticStudio === 'function') renderInlineDiagnosticStudio(out, sub.responseText || '', 'wt1', sub.prompt || '', sub.feedbackMd || '');
          out.insertAdjacentHTML('afterbegin', buildOfficialScoreCard('wt1', sub.overall, sub.criteria, { revisions: sub.revisions || 1 }));
        }
      } else {
        const q = document.getElementById('speakingQuestionInput');
        const t = document.getElementById('speakingTranscriptInput');
        const out = document.getElementById('speakingResultArea');
        if (q) q.value = sub.prompt || '';
        if (t) t.value = sub.responseText === '(Audio-only recording)' ? '' : (sub.responseText || '');
        if (out) {
          out.innerHTML = simpleMarkdown(sub.feedbackMd || '');
          if (sub.responseText && sub.responseText !== '(Audio-only recording)' && typeof renderInlineDiagnosticStudio === 'function') {
            renderInlineDiagnosticStudio(out, sub.responseText, 'speaking', sub.prompt || '', sub.feedbackMd || '');
          }
          out.insertAdjacentHTML('afterbegin', buildOfficialScoreCard('speaking', sub.overall, sub.criteria, { revisions: sub.revisions || 1 }));
        }
      }
      renderSavedBar(sub.kind);
      if (typeof showToast === 'function') showToast('📂 Đã mở lại bài đã lưu — bạn có thể sửa trực tiếp từng lỗi rồi bấm Chấm lại!');
    };

    window.deleteSavedSubmission = function (subId) {
      const list = ensureHistory();
      const idx = list.findIndex((x) => x.id === subId);
      if (idx >= 0) {
        const kind = list[idx].kind;
        list.splice(idx, 1);
        if (activeSubId[kind] === subId) activeSubId[kind] = null;
        saveState();
        renderSavedBar(kind);
        if (typeof showToast === 'function') showToast('Đã xóa bài khỏi kho lưu trữ.');
      }
    };

    // ==================== RETAKE BUTTON HANDLERS ====================
    document.getElementById('retakeWt2Btn')?.addEventListener('click', () => {
      activeSubId.wt2 = null;
      const inp = document.getElementById('wt2EssayInput');
      if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input')); inp.focus(); }
      const out = document.getElementById('wt2ResultArea');
      if (out) out.innerHTML = '<div class="h-full flex flex-col items-center justify-center text-center py-14 text-slate-500"><p class="text-sm text-slate-300 font-semibold">🔄 Đã reset bài viết Task 2 — đề bài được giữ nguyên!</p><p class="text-xs text-slate-500 mt-1">Bài chấm trước đó vẫn được lưu trong mục <strong>Bài đã chấm &amp; lưu</strong>.</p></div>';
      document.getElementById('saveWt2LogBtn')?.classList.add('hidden');
      document.getElementById('wt2TimerReset')?.click();
      renderSavedBar('wt2');
      showToast('🔄 Retake Writing Task 2 — sẵn sàng viết lượt mới!');
    });

    document.getElementById('retakeWt1Btn')?.addEventListener('click', () => {
      activeSubId.wt1 = null;
      const inp = document.getElementById('wt1EssayInput');
      if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input')); inp.focus(); }
      const out = document.getElementById('wt1ResultArea');
      if (out) out.innerHTML = '<div class="h-full flex flex-col items-center justify-center text-center py-14 text-slate-500"><p class="text-sm text-slate-300 font-semibold">🔄 Đã reset bài viết Task 1 — đề bài &amp; biểu đồ được giữ nguyên!</p><p class="text-xs text-slate-500 mt-1">Bài chấm trước đó vẫn được lưu trong mục <strong>Bài đã chấm &amp; lưu</strong>.</p></div>';
      document.getElementById('saveWt1LogBtn')?.classList.add('hidden');
      document.getElementById('wt1TimerReset')?.click();
      renderSavedBar('wt1');
      showToast('🔄 Retake Writing Task 1 — sẵn sàng viết lượt mới!');
    });

    document.getElementById('retakeSpeakingBtn')?.addEventListener('click', () => {
      activeSubId.speaking = null;
      const inp = document.getElementById('speakingTranscriptInput');
      if (inp) { inp.value = ''; inp.focus(); }
      try { speakingAudioBase64 = null; speakingAudioMime = null; } catch (e) {}
      const audioEl = document.getElementById('speakingAudioPlayback');
      if (audioEl) { audioEl.src = ''; audioEl.classList.add('hidden'); }
      const badge = document.getElementById('micStatusBadge');
      if (badge) { badge.textContent = 'Sẵn sàng'; badge.className = 'text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400'; }
      const out = document.getElementById('speakingResultArea');
      if (out) out.innerHTML = '<div class="h-full flex flex-col items-center justify-center text-center py-14 text-slate-500"><p class="text-sm text-slate-300 font-semibold">🔄 Đã reset câu trả lời Speaking — câu hỏi được giữ nguyên!</p><p class="text-xs text-slate-500 mt-1">Bản ghi chấm trước đó vẫn được lưu trong mục <strong>Bài đã chấm &amp; lưu</strong>.</p></div>';
      renderSavedBar('speaking');
      showToast('🔄 Retake Speaking — sẵn sàng thu âm hoặc nhập lại!');
    });

    // Clear activeSubId when user picks a brand-new past exam
    ['wt2PastExamSelect', 'wt2RandomPastBtn'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => { activeSubId.wt2 = null; renderSavedBar('wt2'); }));
    ['wt1PastExamSelect', 'wt1RandomPastBtn'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => { activeSubId.wt1 = null; renderSavedBar('wt1'); }));
    ['spPastExamSelect', 'spRandomPastBtn'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => { activeSubId.speaking = null; renderSavedBar('speaking'); }));

    // Initial render of saved bars on load
    renderSavedBar('wt1');
    renderSavedBar('wt2');
    renderSavedBar('speaking');
  })();
