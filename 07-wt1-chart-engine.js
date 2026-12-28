(function () {
    const PALETTE = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#f87171'];

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ---------- REUSABLE ZERO-CDN SVG RENDERERS ----------
    function svgHBar(cfg) {
      const items = cfg.items || [];
      const maxVal = cfg.maxVal || Math.max(10, ...items.map((x) => x.v)) * 1.15;
      const rowH = 30, topPad = 36, leftPad = 158, rightPad = 56, W = 620;
      const H = topPad + items.length * rowH + 22;
      const barW = W - leftPad - rightPad;
      const unit = cfg.unit || '%';
      let rows = '';
      items.forEach((it, idx) => {
        const y = topPad + idx * rowH;
        const w = Math.max(2, (it.v / maxVal) * barW);
        const col = it.c || PALETTE[idx % PALETTE.length];
        rows += `
          <text x="${leftPad - 8}" y="${y + 16}" text-anchor="end" fill="#cbd5e1" font-size="11" font-weight="600">${esc(it.l)}</text>
          <rect x="${leftPad}" y="${y + 4}" width="${barW}" height="18" rx="4" fill="#1e293b"/>
          <rect x="${leftPad}" y="${y + 4}" width="${w.toFixed(1)}" height="18" rx="4" fill="${col}"/>
          <text x="${(leftPad + w + 6).toFixed(1)}" y="${y + 17}" fill="#f8fafc" font-size="11" font-weight="700">${it.v}${esc(unit)}</text>`;
      });
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
            <text x="12" y="20" fill="#f8fafc" font-size="13" font-weight="800">${esc(cfg.title)}</text>
            ${cfg.sub ? `<text x="${W - 12}" y="20" text-anchor="end" fill="#94a3b8" font-size="10">${esc(cfg.sub)}</text>` : ''}
            ${rows}
          </svg>
        </div>`;
    }

    function svgGroupedBar(cfg) {
      const cats = cfg.cats || [];
      const series = cfg.series || [];
      const allVals = series.flatMap((s) => s.v);
      const minV = Math.min(0, ...allVals);
      const maxV = cfg.maxVal || Math.max(10, ...allVals) * 1.15;
      const span = (maxV - minV) || 1;
      const W = 640, H = 265, padL = 52, padR = 18, padT = 48, padB = 42;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const zeroY = padT + ((maxV - 0) / span) * plotH;
      const unit = cfg.unit || '';
      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const val = minV + (span * i) / 4;
        const y = padT + plotH - (plotH * i) / 4;
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="3,3"/>
                 <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="10">${Math.round(val)}${esc(unit)}</text>`;
      }
      if (minV < 0) {
        grid += `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="#64748b" stroke-width="1.2"/>`;
      }
      const groupW = plotW / Math.max(1, cats.length);
      const barW = Math.min(28, (groupW * 0.76) / Math.max(1, series.length));
      let bars = '';
      cats.forEach((cat, ci) => {
        const gx = padL + ci * groupW + (groupW - barW * series.length) / 2;
        series.forEach((s, si) => {
          const val = s.v[ci] || 0;
          const col = s.c || PALETTE[si % PALETTE.length];
          const yVal = padT + ((maxV - val) / span) * plotH;
          const yTop = Math.min(zeroY, yVal);
          const bh = Math.max(2, Math.abs(zeroY - yVal));
          const x = gx + si * barW;
          bars += `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${(barW - 2).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${col}"/>
                   <text x="${(x + (barW - 2) / 2).toFixed(1)}" y="${(val >= 0 ? yTop - 3 : yTop + bh + 10).toFixed(1)}" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700">${val}</text>`;
        });
        bars += `<text x="${(padL + ci * groupW + groupW / 2).toFixed(1)}" y="${H - 14}" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="600">${esc(cat)}</text>`;
      });
      let legend = '';
      series.forEach((s, si) => {
        const lx = padL + si * 120;
        const col = s.c || PALETTE[si % PALETTE.length];
        legend += `<rect x="${lx}" y="27" width="10" height="10" rx="2" fill="${col}"/>
                   <text x="${lx + 14}" y="36" fill="#cbd5e1" font-size="10">${esc(s.n)}</text>`;
      });
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
            <text x="12" y="18" fill="#f8fafc" font-size="12.5" font-weight="800">${esc(cfg.title)}</text>
            ${cfg.sub ? `<text x="${W - 12}" y="18" text-anchor="end" fill="#94a3b8" font-size="10">${esc(cfg.sub)}</text>` : ''}
            ${legend}${grid}${bars}
          </svg>
        </div>`;
    }

    function svgLine(cfg) {
      const xs = cfg.x || [];
      const series = cfg.series || [];
      const allVals = series.flatMap((s) => s.v);
      const maxV = cfg.maxVal || Math.max(10, ...allVals) * 1.15;
      const W = 640, H = 265, padL = 52, padR = 24, padT = 50, padB = 38;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const unit = cfg.unit || '';
      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const val = (maxV * i) / 4;
        const y = padT + plotH - (plotH * i) / 4;
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="3,3"/>
                 <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="10">${Math.round(val)}${esc(unit)}</text>`;
      }
      xs.forEach((xl, xi) => {
        const x = padL + (xs.length > 1 ? (plotW * xi) / (xs.length - 1) : plotW / 2);
        grid += `<text x="${x.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="600">${esc(xl)}</text>`;
      });
      let lines = '', legend = '';
      series.forEach((s, si) => {
        const col = s.c || PALETTE[si % PALETTE.length];
        const pts = s.v.map((val, vi) => {
          const x = padL + (xs.length > 1 ? (plotW * vi) / (xs.length - 1) : plotW / 2);
          const y = padT + plotH - (val / maxV) * plotH;
          return [x, y, val];
        });
        const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        lines += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
        pts.forEach((p) => {
          lines += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.6" fill="${col}" stroke="#0b1120" stroke-width="1.2"/>
                    <text x="${p[0].toFixed(1)}" y="${(p[1] - 7).toFixed(1)}" text-anchor="middle" fill="${col}" font-size="9" font-weight="700">${p[2]}</text>`;
        });
        const lx = padL + (si % 4) * 140;
        const ly = 28 + Math.floor(si / 4) * 14;
        legend += `<line x1="${lx}" y1="${ly + 4}" x2="${lx + 14}" y2="${ly + 4}" stroke="${col}" stroke-width="2.8"/>
                   <text x="${lx + 18}" y="${ly + 8}" fill="#cbd5e1" font-size="10">${esc(s.n)}</text>`;
      });
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3">
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block">
            <text x="12" y="18" fill="#f8fafc" font-size="12.5" font-weight="800">${esc(cfg.title)}</text>
            ${cfg.sub ? `<text x="${W - 12}" y="18" text-anchor="end" fill="#94a3b8" font-size="10">${esc(cfg.sub)}</text>` : ''}
            ${legend}${grid}${lines}
          </svg>
        </div>`;
    }

    function svgPie(title, slices, unit) {
      const total = slices.reduce((a, b) => a + b.v, 0) || 1;
      const cx = 92, cy = 104, r = 72;
      let start = -Math.PI / 2, paths = '', leg = '';
      slices.forEach((s, idx) => {
        const frac = s.v / total;
        const end = start + frac * Math.PI * 2;
        const large = frac > 0.5 ? 1 : 0;
        const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
        const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
        const col = s.c || PALETTE[idx % PALETTE.length];
        if (frac >= 0.999) {
          paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;
        } else {
          paths += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${col}" stroke="#0b1120" stroke-width="1.5"/>`;
        }
        const ly = 44 + idx * 21;
        leg += `<rect x="184" y="${ly - 9}" width="10" height="10" rx="2" fill="${col}"/>
                <text x="200" y="${ly}" fill="#e2e8f0" font-size="10.5" font-weight="600">${esc(s.l)}: <tspan fill="${col}" font-weight="800">${s.v}${esc(unit || '%')}</tspan></text>`;
        start = end;
      });
      const H = Math.max(195, 56 + slices.length * 21);
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-2.5">
          <svg viewBox="0 0 340 ${H}" class="w-full h-auto block">
            <text x="12" y="18" fill="#f8fafc" font-size="12" font-weight="800">${esc(title)}</text>
            ${paths}<circle cx="${cx}" cy="${cy}" r="26" fill="#0b1120"/>
            ${leg}
          </svg>
        </div>`;
    }

    function htmlTable(title, headers, rows, note) {
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3 overflow-x-auto">
          <div class="text-xs font-extrabold text-white mb-2">${esc(title)}</div>
          <table class="w-full text-[11px] text-left border-collapse">
            <thead><tr class="border-b border-slate-700 text-indigo-300">
              ${headers.map((h, i) => `<th class="py-1.5 px-2 ${i > 0 ? 'text-right' : ''}">${esc(h)}</th>`).join('')}
            </tr></thead>
            <tbody class="divide-y divide-slate-800/80 text-slate-200">
              ${rows.map((r) => `<tr>${r.map((c, i) => `<td class="py-1.5 px-2 ${i === 0 ? 'font-semibold text-white' : 'text-right font-mono'}">${esc(c)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
          ${note ? `<div class="mt-2 text-[10px] text-slate-400">${esc(note)}</div>` : ''}
        </div>`;
    }

    function htmlProcess(title, steps) {
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3.5 space-y-2.5">
          <div class="text-xs font-extrabold text-white">${esc(title)}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            ${steps.map((st, idx) => `
              <div class="rounded-lg bg-slate-900/90 border border-indigo-500/30 p-2.5 flex items-start gap-2">
                <span class="w-6 h-6 rounded-full bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[11px] font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
                <div class="min-w-0">
                  <div class="text-[11px] font-bold text-slate-100">${esc(st[0])}</div>
                  <div class="text-[10px] text-slate-400 leading-snug mt-0.5">${esc(st[1])}</div>
                </div>
              </div>`).join('')}
          </div>
        </div>`;
    }

    function htmlMapPair(title, panels) {
      return `
        <div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="text-xs font-extrabold text-white">${esc(title)}</div>
            <span class="text-[10px] font-bold text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30">N ↑ · Schematic Map</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${panels.map((p) => `
              <div class="rounded-lg bg-slate-900/90 border border-slate-700/80 p-2.5 space-y-2">
                <div class="text-[11px] font-extrabold text-amber-300">${esc(p.title)}</div>
                <svg viewBox="0 0 280 155" class="w-full h-auto block rounded bg-[#07111f] border border-slate-800">
                  ${p.svg}
                </svg>
                ${p.note ? `<div class="text-[10px] text-slate-400">${esc(p.note)}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`;
    }

    function htmlGtLetterCard(topic, promptText) {
      const bullets = [];
      const m = promptText.match(/In your letter:\s*([^.]+)/i);
      if (m) m[1].split(';').forEach((b) => { if (b.trim()) bullets.push(b.trim()); });
      const isFormal = /bank|landlord|airline|manager|company|complaint|insurance|shop/i.test(topic + ' ' + promptText);
      const tone = isFormal ? 'Formal (Dear Sir or Madam, / Yours faithfully,)' : 'Informal / Semi-formal (Dear [Name], / Best regards,)';
      return `
        <div class="rounded-xl bg-[#0b1120] border border-emerald-500/30 p-3.5 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-extrabold text-white">✉️ General Training Letter Blueprint · ${esc(topic)}</div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">${esc(tone)}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${(bullets.length ? bullets : ['State purpose clearly in opening', 'Cover all required details with examples', 'Close with polite call-to-action / sign-off']).map((b, i) => `
              <div class="rounded-lg bg-slate-900/90 border border-slate-700/80 p-2.5">
                <div class="text-[10px] font-bold text-indigo-300 uppercase">Bullet Point ${i + 1}</div>
                <div class="text-[11px] text-slate-200 mt-0.5">${esc(b)}</div>
              </div>`).join('')}
          </div>
        </div>`;
    }

    // ---------- FULL REGISTRY FOR ALL 49 CAMBRIDGE IELTS 1-9 TASK 1 EXAMS ----------
    function renderCamWt1Visual(examId, examObj) {
      switch (examId) {
        // === CAMBRIDGE 1 ===
        case 'cam1_t1_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgHBar({ title: 'Reasons Why Adults Decide to Study (%)', unit: '%', items: [
              { l: 'Interest in subject', v: 40 }, { l: 'Gain qualifications', v: 38 },
              { l: 'Helpful for current job', v: 22 }, { l: 'Improve promotion', v: 20 },
              { l: 'Enjoy learning/studying', v: 20 }, { l: 'Able to change jobs', v: 12 }, { l: 'To meet people', v: 9 }
            ]})}
            ${svgPie('How Costs of Adult Education Should Be Shared', [
              { l: 'Individual', v: 40 }, { l: 'Employer', v: 35 }, { l: 'Taxpayer', v: 25 }
            ], '%')}
          </div>`;
        case 'cam1_t2_wt1':
          return htmlProcess('Australian Bureau of Meteorology — Weather Forecasting Process', [
            ['Incoming Information', 'Satellite photos, Radar screens, and Drifting buoys collect live data.'],
            ['Analysis & Forecasting', 'Satellite photo, Radar screen & Synoptic chart are analysed by meteorologists.'],
            ['Preparing the Broadcast', 'Forecast data is compiled and formatted on computer systems.'],
            ['TV Newsreader', 'Broadcast live on television weather bulletins.'],
            ['Radio Broadcast', 'Delivered via radio weather reports nationwide.'],
            ['Recorded Announcement', 'Published to automated telephone weather line.']
          ]);
        case 'cam1_t3_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgGroupedBar({ title: 'Expenditure on Fast Foods by Income (pence/person/week)', cats: ['High Income', 'Average Income', 'Low Income'],
              series: [
                { n: 'Hamburgers', v: [42, 33, 14] }, { n: 'Fish & Chips', v: [17, 25, 17] }, { n: 'Pizza', v: [19, 12, 7] }
              ]})}
            ${svgLine({ title: 'Fast Food Consumption in Britain (1970–1990)', sub: 'grams/person/week', x: ['1970', '1975', '1980', '1985', '1990'],
              series: [
                { n: 'Fish & Chips', v: [300, 260, 220, 210, 500] },
                { n: 'Hamburgers', v: [40, 80, 120, 200, 290] },
                { n: 'Pizza', v: [30, 60, 120, 210, 210] }
              ]})}
          </div>`;
        case 'cam1_t4_wt1':
          return htmlMapPair('Development of Chorleywood Village (1868–1994)', [
            { title: '1868–1922 (Early Village & Railway)', note: 'Main roads + 1909 Railway & Station spur growth',
              svg: `<rect x="10" y="10" width="260" height="135" fill="#0d1b2a" rx="6"/>
                    <line x1="15" y1="80" x2="265" y2="80" stroke="#94a3b8" stroke-width="3"/>
                    <line x1="85" y1="15" x2="85" y2="140" stroke="#fbbf24" stroke-width="3" stroke-dasharray="6,3"/>
                    <rect x="42" y="34" width="36" height="36" fill="#38bdf8" opacity="0.7" rx="3"/>
                    <text x="60" y="55" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">1868–83</text>
                    <rect x="92" y="40" width="52" height="34" fill="#34d399" opacity="0.7" rx="3"/>
                    <text x="118" y="60" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">1883–1922</text>
                    <circle cx="85" cy="80" r="6" fill="#f472b6"/><text x="102" y="95" fill="#f472b6" font-size="8">Station (1909)</text>
                    <rect x="158" y="24" width="56" height="44" fill="#14532d" rx="4"/><text x="186" y="49" text-anchor="middle" fill="#86efac" font-size="8">Park</text>` },
            { title: '1922–1994 (Motorway 1970 & Rapid Expansion)', note: '1970 Motorway (East) drives major 1970–1994 housing zones',
              svg: `<rect x="10" y="10" width="260" height="135" fill="#0d1b2a" rx="6"/>
                    <line x1="15" y1="80" x2="265" y2="80" stroke="#94a3b8" stroke-width="3"/>
                    <line x1="228" y1="15" x2="228" y2="140" stroke="#f87171" stroke-width="4"/>
                    <text x="222" y="28" text-anchor="end" fill="#fca5a5" font-size="8" font-weight="700">Motorway (1970)</text>
                    <rect x="92" y="88" width="66" height="38" fill="#a78bfa" opacity="0.75" rx="3"/>
                    <text x="125" y="110" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">1922–1970</text>
                    <rect x="165" y="88" width="56" height="42" fill="#fb923c" opacity="0.8" rx="3"/>
                    <text x="193" y="112" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">1970–1994</text>
                    <rect x="158" y="24" width="56" height="44" fill="#14532d" rx="4"/><text x="186" y="49" text-anchor="middle" fill="#86efac" font-size="8">Golf/Park</text>` }
          ]);

        // === CAMBRIDGE 2 ===
        case 'cam2_t1_wt1':
          return htmlTable('British Households with Consumer Durables (% · 1972–1983)',
            ['Appliance', '1972', '1974', '1976', '1978', '1979', '1981', '1982', '1983'],
            [
              ['Central heating', '37%', '43%', '48%', '52%', '55%', '59%', '60%', '64%'],
              ['Television', '93%', '95%', '95%', '96%', '97%', '97%', '97%', '98%'],
              ['Video', '—', '—', '—', '—', '—', '—', '—', '18%'],
              ['Vacuum cleaner', '87%', '89%', '92%', '92%', '93%', '94%', '95%', '—'],
              ['Refrigerator', '73%', '81%', '88%', '91%', '92%', '93%', '93%', '94%'],
              ['Washing machine', '66%', '68%', '71%', '75%', '74%', '78%', '78%', '80%'],
              ['Dishwasher', '—', '—', '—', '3%', '3%', '4%', '4%', '5%'],
              ['Telephone', '42%', '50%', '54%', '60%', '67%', '75%', '76%', '77%']
            ]);
        case 'cam2_t2_wt1':
          return svgGroupedBar({ title: 'Leisure Time in a Typical Week by Sex & Employment (1998–99)', sub: 'Hours/week',
            cats: ['Full-time', 'Part-time', 'Unemployed', 'Retired', 'Housewives'],
            series: [{ n: 'Males', v: [50, 0, 85, 82, 0] }, { n: 'Females', v: [38, 40, 78, 72, 50] }] });
        case 'cam2_t3_wt1':
          return htmlTable("UK Residents' Visits Abroad by Main Purpose (thousands · 1994–1998)",
            ['Purpose', '1994', '1995', '1996', '1997', '1998'],
            [
              ['Holiday', '15,246', '14,898', '17,896', '19,703', '20,700'],
              ['Business', '3,155', '3,188', '3,249', '3,639', '3,957'],
              ['Visiting friends/relatives', '2,689', '2,628', '2,774', '3,051', '3,181'],
              ['Other reasons', '982', '896', '1,030', '1,054', '990'],
              ['Total', '22,072', '21,610', '24,949', '27,447', '28,828']
            ], 'Destinations (1998): Western Europe 24,519k · North America 1,823k · Other areas 2,486k.');
        case 'cam2_t4_wt1':
          return svgGroupedBar({ title: 'Prisoners in Five Countries (1930–1980 · Thousands)',
            cats: ['1930', '1940', '1950', '1960', '1970', '1980'],
            series: [
              { n: 'Great Britain', v: [30, 38, 42, 60, 68, 86] },
              { n: 'Australia', v: [70, 50, 52, 62, 68, 50] },
              { n: 'New Zealand', v: [100, 56, 62, 70, 65, 85] },
              { n: 'US', v: [100, 130, 118, 112, 100, 139] },
              { n: 'Canada', v: [120, 110, 90, 100, 95, 92] }
            ]});

        // === CAMBRIDGE 3 ===
        case 'cam3_t1_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgGroupedBar({ title: 'Japanese Tourists Travelling Abroad (millions)', cats: ['1985', '1987', '1989', '1991', '1993', '1995'],
              series: [{ n: 'Millions', v: [4.9, 6.8, 9.7, 10.6, 11.9, 15.2] }] })}
            ${svgLine({ title: "Australia's Share of Japan's Tourist Market (%)", unit: '%', x: ['1985', '1987', '1989', '1991', '1993', '1995'],
              series: [{ n: 'Australia Share %', v: [2.0, 3.2, 4.1, 4.9, 6.2, 6.0] }] })}
          </div>`;
        case 'cam3_t2_wt1':
          return svgGroupedBar({ title: 'Consumer Spending on Six Goods (thousand £ sterling)',
            cats: ['Photographic Film', 'Toys', 'CDs', 'Perfumes', 'Tennis Racquets', 'Personal Stereos'],
            series: [
              { n: 'Britain', v: [170, 165, 165, 160, 155, 152] },
              { n: 'France', v: [165, 158, 158, 145, 158, 142] },
              { n: 'Italy', v: [152, 158, 152, 158, 158, 150] },
              { n: 'Germany', v: [145, 148, 148, 145, 150, 148] }
            ]});
        case 'cam3_t3_wt1':
          return svgGroupedBar({ title: 'Education & Science: Developing vs. Industrialised Countries (1980 vs 1990)',
            cats: ['Schooling (yrs)', 'Scientists/1k', 'R&D Spend ($B)'],
            series: [
              { n: 'Developing 1980', v: [2.5, 10, 50] }, { n: 'Developing 1990', v: [3.5, 18, 25] },
              { n: 'Industrialised 1980', v: [8.5, 42, 150] }, { n: 'Industrialised 1990', v: [10.5, 70, 350] }
            ]});
        case 'cam3_t4_wt1':
          return svgLine({ title: 'Unemployment Rates: US and Japan (1993–1999)', unit: '%',
            x: ['1993', '1994', '1995', '1996', '1997', '1998', '1999'],
            series: [
              { n: 'United States', v: [7.0, 6.1, 5.6, 5.4, 5.0, 4.5, 5.0] },
              { n: 'Japan', v: [2.4, 2.9, 3.2, 3.4, 3.5, 4.2, 5.0] }
            ]});

        // === CAMBRIDGE 4 ===
        case 'cam4_t1_wt1':
          return htmlTable('Proportion of People Living in Poverty in Australia by Household Type (1999)',
            ['Household Type', 'Proportion in Poverty (%)', 'Number of People'],
            [
              ['Single aged person', '6%', '54,000'],
              ['Aged couple', '4%', '48,000'],
              ['Single, no children', '19%', '359,000'],
              ['Couple, no children', '7%', '211,000'],
              ['Sole parent', '21%', '232,000'],
              ['Couple with children', '12%', '933,000'],
              ['All households', '11%', '1,837,000']
            ]);
        case 'cam4_t2_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgLine({ title: 'Typical Daily Electricity Demand in England (units)', x: ['0h', '4h', '8h', '12h', '16h', '20h', '24h'],
              series: [{ n: 'Winter', v: [35000, 32000, 38000, 40000, 42000, 48000, 36000] }, { n: 'Summer', v: [18000, 14000, 16000, 20000, 18000, 19000, 17000] }] })}
            ${svgPie('Typical English Home Electricity Usage', [
              { l: 'Heating rooms & water', v: 52.5 }, { l: 'Ovens, kettles, washing', v: 17.5 },
              { l: 'Lighting, TV, radio', v: 15 }, { l: 'Vacuum, mixers, tools', v: 15 }
            ], '%')}
          </div>`;
        case 'cam4_t3_wt1':
          return svgGroupedBar({ title: 'Post-School Qualifications in Australia by Gender (1999 · %)', unit: '%',
            cats: ['Skilled Voc.', 'Undergrad Dip.', 'Bachelor Deg.', 'Postgrad Dip.', 'Master Deg.'],
            series: [{ n: 'Male %', v: [90, 30, 45, 70, 60] }, { n: 'Female %', v: [10, 70, 55, 30, 40] }] });
        case 'cam4_t4_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgLine({ title: 'Visits to and from the UK (1979–1999 · millions)', x: ['1979', '1984', '1989', '1994', '1999'],
              series: [{ n: 'UK Residents Abroad', v: [12, 20, 30, 40, 53] }, { n: 'Overseas Visitors to UK', v: [10, 13, 18, 21, 28] }] })}
            ${svgHBar({ title: 'Most Popular Countries Visited by UK Residents (1999 · M)', unit: 'M',
              items: [{ l: 'France', v: 11.2 }, { l: 'Spain', v: 9.5 }, { l: 'USA', v: 3.9 }, { l: 'Greece', v: 3.0 }, { l: 'Turkey', v: 2.3 }] })}
          </div>`;

        // === CAMBRIDGE 5 ===
        case 'cam5_t1_wt1':
          return svgLine({ title: 'Population Aged 65 and Over (1940–2040 · %)', unit: '%',
            x: ['1940', '1960', '1980', '2000', '2020', '2040'],
            series: [
              { n: 'Japan', v: [5, 4, 3, 5, 10, 27] },
              { n: 'Sweden', v: [7, 10, 14, 15, 20, 25] },
              { n: 'USA', v: [9, 12, 15, 14, 15, 23] }
            ]});
        case 'cam5_t2_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgGroupedBar({ title: 'Main Reasons for Study by Age Group (%)', unit: '%',
              cats: ['<26', '26–29', '30–39', '40–49', '49+'],
              series: [{ n: 'For Career', v: [80, 70, 55, 40, 18] }, { n: 'For Interest', v: [10, 15, 25, 40, 70] }] })}
            ${svgGroupedBar({ title: 'Employer Support by Age Group (%)', unit: '%',
              cats: ['<26', '26–29', '30–39', '40–49', '49+'],
              series: [{ n: 'Employer Support %', v: [62, 50, 35, 38, 44] }] })}
          </div>`;
        case 'cam5_t3_wt1':
          return htmlMapPair('Proposed Supermarket Sites in Garlsdon (Pop. 65,000)', [
            { title: 'Site S1 (Countryside · NW)', note: 'Outside town, near Hindon (pop. 10,000) & main road',
              svg: `<rect x="10" y="10" width="260" height="135" fill="#0d1b2a" rx="6"/>
                    <ellipse cx="140" cy="78" rx="68" ry="44" fill="#1e293b" stroke="#64748b"/>
                    <rect x="115" y="60" width="50" height="36" fill="#334155" rx="4"/><text x="140" y="81" text-anchor="middle" fill="#e2e8f0" font-size="8">Town Centre</text>
                    <circle cx="52" cy="36" r="14" fill="#34d399" opacity="0.85"/><text x="52" y="39" text-anchor="middle" fill="#06281e" font-size="9" font-weight="800">S1</text>
                    <text x="52" y="62" text-anchor="middle" fill="#86efac" font-size="8">Countryside</text>` },
            { title: 'Site S2 (Town Centre · Pedestrian Zone)', note: 'Railway & roads to Bransdon (16k) & Cransdon (29k)',
              svg: `<rect x="10" y="10" width="260" height="135" fill="#0d1b2a" rx="6"/>
                    <line x1="20" y1="78" x2="260" y2="78" stroke="#94a3b8" stroke-width="2.5"/>
                    <line x1="140" y1="15" x2="140" y2="140" stroke="#fbbf24" stroke-width="2" stroke-dasharray="5,3"/>
                    <circle cx="140" cy="78" r="14" fill="#38bdf8" opacity="0.9"/><text x="140" y="81" text-anchor="middle" fill="#062030" font-size="9" font-weight="800">S2</text>
                    <text x="140" y="108" text-anchor="middle" fill="#7dd3fc" font-size="8">No-Traffic Zone</text>` }
          ]);
        case 'cam5_t4_wt1':
          return htmlTable('Underground Railway Systems in Six Cities',
            ['City', 'Date Opened', 'Route Length (km)', 'Passengers / Year (millions)'],
            [
              ['London', '1863', '394', '775'],
              ['Paris', '1900', '199', '1,191'],
              ['Tokyo', '1927', '155', '1,927'],
              ['Washington DC', '1976', '126', '144'],
              ['Kyoto', '1981', '11', '45'],
              ['Los Angeles', '2001', '28', '50']
            ]);

        // === CAMBRIDGE 6 ===
        case 'cam6_t1_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgLine({ title: 'Global Water Use by Sector (1900–2000 · km³)', x: ['1900', '1920', '1940', '1960', '1980', '2000'],
              series: [
                { n: 'Agriculture', v: [500, 750, 1000, 1400, 2100, 3000] },
                { n: 'Industrial', v: [40, 80, 150, 300, 700, 1100] },
                { n: 'Domestic', v: [20, 40, 70, 120, 220, 380] }
              ]})}
            ${htmlTable('Water Consumption in Brazil & Congo (2000)',
              ['Country', 'Population', 'Irrigated Land', 'Water/Person'],
              [
                ['Brazil', '176 million', '26,500 km²', '359 m³'],
                ['DR Congo', '5.2 million', '100 km²', '8 m³']
              ])}
          </div>`;
        case 'cam6_t2_wt1':
          return htmlTable('Average Distance Travelled in England (miles/person/year · 1985 vs 2000)',
            ['Mode of Travel', '1985', '2000'],
            [
              ['Walking', '255', '237'], ['Bicycle', '51', '41'], ['Car', '3,199', '4,806'],
              ['Local bus', '429', '274'], ['Long distance bus', '54', '124'],
              ['Train', '289', '366'], ['Taxi', '13', '42'], ['Other', '450', '585'], ['All modes', '4,740', '6,475']
            ]);
        case 'cam6_t3_wt1':
          return htmlProcess('Silkworm Life Cycle & Silk Cloth Production', [
            ['Eggs on Mulberry Leaf', 'Moth lays eggs; after 10 days silkworm larvae hatch.'],
            ['Silkworm Larva (4–6 wks)', 'Feeds on mulberry leaves and spins silk thread (3–8 days).'],
            ['Cocoon -> Moth (16 days)', 'Larva forms cocoon; moth emerges after 16 days to repeat cycle.'],
            ['Select & Boil Cocoons', 'Selected cocoons are boiled in water to loosen silk filaments.'],
            ['Unwind & Twist Thread', 'Each cocoon unwinds into 300–900m thread, then twisted together.'],
            ['Dye & Weave Cloth', 'Threads are dyed and woven into finished silk fabric.']
          ]);
        case 'cam6_t4_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgGroupedBar({ title: 'USA Marriages & Divorces (1970–2000 · millions)', cats: ['1970', '1980', '1990', '2000'],
              series: [{ n: 'Marriages', v: [2.5, 2.5, 2.3, 2.0] }, { n: 'Divorces', v: [1.0, 1.4, 1.1, 1.0] }] })}
            ${svgGroupedBar({ title: 'Marital Status of Adult Americans (1970 vs 2000 · %)', unit: '%',
              cats: ['Never Married', 'Married', 'Widowed', 'Divorced'],
              series: [{ n: '1970', v: [15, 70, 8, 2] }, { n: '2000', v: [20, 59, 6, 9] }] })}
          </div>`;

        // === CAMBRIDGE 7 ===
        case 'cam7_t1_wt1':
          return htmlTable('National Consumer Expenditure by Category (2002 · %)',
            ['Country', 'Food / Drinks / Tobacco', 'Clothing / Footwear', 'Leisure / Education'],
            [
              ['Ireland', '28.91%', '6.43%', '2.21%'],
              ['Italy', '16.36%', '9.00%', '3.20%'],
              ['Spain', '18.80%', '6.51%', '1.98%'],
              ['Sweden', '15.77%', '5.40%', '3.22%'],
              ['Turkey', '32.14%', '6.63%', '4.35%']
            ]);
        case 'cam7_t2_wt1':
          return svgLine({ title: 'Fish & Meat Consumption in a European Country (1979–2004)', sub: 'grams/person/week',
            x: ['1979', '1984', '1989', '1994', '1999', '2004'],
            series: [
              { n: 'Chicken', v: [145, 160, 200, 220, 240, 250] },
              { n: 'Beef', v: [220, 240, 190, 165, 130, 105] },
              { n: 'Lamb', v: [150, 135, 115, 100, 75, 60] },
              { n: 'Fish', v: [60, 55, 50, 48, 48, 47] }
            ]});
        case 'cam7_t3_wt1':
          return svgGroupedBar({ title: 'Percentage Change in Average House Prices vs. 1989 (%)', unit: '%',
            cats: ['New York', 'Madrid', 'Tokyo', 'Frankfurt', 'London'],
            series: [{ n: '1990–1995', v: [-5, 2, -7, 3, -7] }, { n: '1996–2002', v: [5, 4, -5, 2, 12] }] });
        case 'cam7_t4_wt1':
          return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${svgPie('Australia 1980 (100 units)', [{ l: 'Coal', v: 50 }, { l: 'Hydro', v: 20 }, { l: 'Natural Gas', v: 20 }, { l: 'Oil', v: 10 }], 'u')}
            ${svgPie('Australia 2000 (170 units)', [{ l: 'Coal', v: 130 }, { l: 'Hydro', v: 36 }, { l: 'Natural Gas', v: 2 }, { l: 'Oil', v: 2 }], 'u')}
            ${svgPie('France 1980 (90 units)', [{ l: 'Coal', v: 25 }, { l: 'Natural Gas', v: 25 }, { l: 'Oil', v: 20 }, { l: 'Nuclear', v: 15 }, { l: 'Hydro', v: 5 }], 'u')}
            ${svgPie('France 2000 (180 units)', [{ l: 'Nuclear', v: 126 }, { l: 'Coal', v: 25 }, { l: 'Oil', v: 25 }, { l: 'Natural Gas', v: 2 }, { l: 'Hydro', v: 2 }], 'u')}
          </div>`;

        // === CAMBRIDGE 8 ===
        case 'cam8_t1_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${svgPie('Causes of Worldwide Land Degradation', [
              { l: 'Over-grazing', v: 35 }, { l: 'Deforestation', v: 30 }, { l: 'Over-cultivation', v: 28 }, { l: 'Other', v: 7 }
            ], '%')}
            ${htmlTable('Causes of Land Degradation by Region (1990s · %)',
              ['Region', 'Deforestation', 'Over-cultivation', 'Over-grazing', 'Total Degraded'],
              [
                ['North America', '0.2%', '3.3%', '1.5%', '5%'],
                ['Europe', '9.8%', '7.7%', '5.5%', '23%'],
                ['Oceania', '1.7%', '0%', '11.3%', '13%']
              ])}
          </div>`;
        case 'cam8_t2_wt1':
          return `<div class="grid grid-cols-1 md:grid-cols-3 gap-2">
            ${svgPie('UK School Spending — 1981', [{ l: 'Teachers', v: 40 }, { l: 'Other Staff', v: 28 }, { l: 'Resources', v: 15 }, { l: 'Furniture/Eq.', v: 15 }, { l: 'Insurance', v: 2 }], '%')}
            ${svgPie('UK School Spending — 1991', [{ l: 'Teachers', v: 50 }, { l: 'Other Staff', v: 22 }, { l: 'Resources', v: 20 }, { l: 'Furniture/Eq.', v: 5 }, { l: 'Insurance', v: 3 }], '%')}
            ${svgPie('UK School Spending — 2001', [{ l: 'Teachers', v: 45 }, { l: 'Other Staff', v: 15 }, { l: 'Furniture/Eq.', v: 23 }, { l: 'Resources', v: 9 }, { l: 'Insurance', v: 8 }], '%')}
          </div>`;
        case 'cam8_t3_wt1':
          return htmlProcess('Cement-Making & Concrete Production Processes', [
            ['Limestone + Clay -> Crusher', 'Raw limestone and clay are crushed into fine powder.'],
            ['Mixer -> Rotating Heater', 'Powder is mixed and heated inside a rotating kiln.'],
            ['Grinder -> Cement Bags', 'Heated clinker is ground into cement and packed in bags.'],
            ['Concrete Ingredients', '15% Cement + 10% Water + 25% Sand + 50% Gravel (small stones).'],
            ['Concrete Mixer', 'Rotating drum blends all four ingredients into ready concrete.']
          ]);
        case 'cam8_t4_wt1':
          return svgLine({ title: 'Goods Transported in the UK by Mode (1974–2002)', sub: 'million tonnes',
            x: ['1974', '1978', '1982', '1986', '1990', '1994', '1998', '2002'],
            series: [
              { n: 'Road', v: [70, 72, 70, 75, 82, 85, 92, 98] },
              { n: 'Water', v: [39, 43, 55, 58, 57, 56, 58, 65] },
              { n: 'Rail', v: [40, 38, 34, 35, 36, 32, 37, 41] },
              { n: 'Pipeline', v: [5, 10, 15, 18, 20, 22, 22, 22] }
            ]});

        // === CAMBRIDGE 9 ===
        case 'cam9_t1_wt1':
          return htmlMapPair('Island Before and After Tourist Facility Construction', [
            { title: 'Before Construction', note: 'Undeveloped ~250m island with beach (West) and palm trees',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#082f49" rx="6"/>
                    <ellipse cx="140" cy="78" rx="108" ry="44" fill="#d97706" opacity="0.35" stroke="#fbbf24" stroke-width="1.5"/>
                    <text x="58" y="82" fill="#fde68a" font-size="9" font-weight="700">Beach</text>
                    <circle cx="95" cy="56" r="6" fill="#22c55e"/><circle cx="190" cy="64" r="6" fill="#22c55e"/><circle cx="210" cy="86" r="6" fill="#22c55e"/>
                    <text x="140" y="132" text-anchor="middle" fill="#7dd3fc" font-size="8.5">Natural Island (No Facilities)</text>` },
            { title: 'After Construction', note: 'Reception, Restaurant, 2 Hut Clusters, Footpaths, Vehicle Track & Pier',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#082f49" rx="6"/>
                    <ellipse cx="140" cy="72" rx="108" ry="42" fill="#d97706" opacity="0.35" stroke="#fbbf24" stroke-width="1.5"/>
                    <rect x="122" y="42" width="36" height="14" rx="2" fill="#f472b6"/><text x="140" y="52" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Restaurant</text>
                    <rect x="125" y="64" width="30" height="14" rx="2" fill="#38bdf8"/><text x="140" y="74" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Reception</text>
                    <circle cx="88" cy="68" r="14" fill="none" stroke="#34d399" stroke-dasharray="3,2"/><text x="88" y="71" text-anchor="middle" fill="#86efac" font-size="7">Huts (W)</text>
                    <circle cx="192" cy="68" r="16" fill="none" stroke="#34d399" stroke-dasharray="3,2"/><text x="192" y="71" text-anchor="middle" fill="#86efac" font-size="7">Huts (E)</text>
                    <line x1="140" y1="78" x2="140" y2="128" stroke="#e2e8f0" stroke-width="3"/>
                    <rect x="124" y="124" width="32" height="10" rx="2" fill="#fbbf24"/><text x="140" y="132" text-anchor="middle" fill="#0b1120" font-size="7" font-weight="800">Pier</text>` }
          ]);
        case 'cam9_t2_wt1':
          return svgGroupedBar({ title: 'UK Telephone Call Minutes by Category (1995–2002 · billions)',
            cats: ['1995', '1996', '1997', '1998', '1999', '2000', '2001', '2002'],
            series: [
              { n: 'Local Fixed', v: [72, 76, 80, 86, 90, 86, 80, 72] },
              { n: 'Natl/Intl Fixed', v: [38, 42, 46, 49, 51, 55, 58, 61] },
              { n: 'Mobiles', v: [3, 5, 7, 10, 14, 24, 37, 46] }
            ]});
        case 'cam9_t3_wt1':
          return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${svgPie('Yemen — 2000', [{ l: '0–14 yrs', v: 50.1 }, { l: '15–59 yrs', v: 46.3 }, { l: '60+ yrs', v: 3.6 }], '%')}
            ${svgPie('Yemen — 2050 (Proj.)', [{ l: '0–14 yrs', v: 37.0 }, { l: '15–59 yrs', v: 57.3 }, { l: '60+ yrs', v: 5.7 }], '%')}
            ${svgPie('Italy — 2000', [{ l: '0–14 yrs', v: 14.3 }, { l: '15–59 yrs', v: 61.6 }, { l: '60+ yrs', v: 24.1 }], '%')}
            ${svgPie('Italy — 2050 (Proj.)', [{ l: '0–14 yrs', v: 11.5 }, { l: '15–59 yrs', v: 46.2 }, { l: '60+ yrs', v: 42.3 }], '%')}
          </div>`;
        case 'cam9_t4_wt1':
          return svgLine({ title: 'U.S. Energy Consumption by Fuel (1980–2030 · quadrillion units)',
            x: ['1980', '1990', '2000', '2008', '2020', '2030'],
            series: [
              { n: 'Petrol & Oil', v: [35, 34, 38, 37, 42, 47] },
              { n: 'Coal', v: [16, 19, 22, 23, 26, 31] },
              { n: 'Natural Gas', v: [20, 20, 24, 24, 25, 25] },
              { n: 'Nuclear', v: [3, 6, 8, 8, 9, 10] },
              { n: 'Solar/Wind', v: [3, 3, 4, 4, 5, 6] },
              { n: 'Hydropower', v: [3, 3, 3, 3, 3, 3] }
            ]});

        // === CAMBRIDGE 15 ===
        case 'cam15_t1_wt1':
          return svgGroupedBar({ title: 'Coffee & Tea Buying/Drinking Habits in 5 Australian Cities (% residents, last 4 weeks)',
            cats: ['Sydney', 'Melbourne', 'Brisbane', 'Adelaide', 'Hobart'],
            series: [
              { n: 'Fresh Coffee', v: [43.7, 42.2, 34.2, 34.4, 38.3] },
              { n: 'Instant Coffee', v: [45.5, 48.3, 52.6, 49.8, 54.1] },
              { n: 'Went to Café', v: [61.0, 63.3, 55.4, 49.9, 62.7] }
            ]});
        case 'cam15_t2_wt1':
          return svgLine({ title: 'Tourists Visiting a Caribbean Island (2010–2017 · millions)',
            x: ['2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017'],
            series: [
              { n: 'Total Visitors', v: [1.0, 1.25, 1.5, 2.0, 2.5, 2.75, 2.75, 3.5] },
              { n: 'Staying on Island', v: [0.75, 0.75, 1.25, 1.5, 1.5, 1.5, 1.25, 1.5] },
              { n: 'Cruise Ships', v: [0.25, 0.5, 0.25, 0.5, 1.0, 1.25, 1.5, 2.0] }
            ]});
        case 'cam15_t3_wt1':
          return htmlProcess('Manufacturing Instant Noodles (8-Stage Industrial Process)', [
            '1. Storage silos (Flour delivered by truck)',
            '2. Mixer (+ Water & oil)',
            '3. Rollers → Dough sheets',
            '4. Slitter → Dough strips',
            '5. Moulding → Noodles discs',
            '6. Cooking (oil) & Drying',
            '7. Packaging in cups (+ Veg & spices)',
            '8. Labelling & Sealing'
          ]);
        case 'cam15_t4_wt1':
          return `<div class="space-y-3">
            ${svgPie('Destination of Anthropology Graduates (Undergraduate)', [
              { l: 'Full-time work', v: 52 }, { l: 'Part-time work', v: 15 },
              { l: 'Unemployed', v: 12 }, { l: 'Full-time postgrad', v: 8 },
              { l: 'Not known', v: 8 }, { l: 'Part-time + postgrad', v: 5 }
            ], '%')}
            ${htmlTable('Salaries of Anthropology Graduates After 5 Years (% in each bracket)',
              ['Type of Employment', '$25k–$49,999', '$50k–$74,999', '$75k–$99,999', '$100,000+'],
              [
                ['Freelance consultants', '5%', '15%', '40%', '40%'],
                ['Government sector', '5%', '15%', '30%', '50%'],
                ['Private companies', '10%', '35%', '25%', '30%']
              ],
              'Source: Cambridge IELTS 15 · Test 4'
            )}
          </div>`;

        // === CAMBRIDGE 19 ===
        case 'cam19_t1_wt1':
          return svgLine({ title: 'Participants in Activities at a Melbourne Social Centre (2000–2020)',
            x: ['2000', '2005', '2010', '2015', '2020'],
            series: [
              { n: 'Film Club', v: [64, 62, 60, 64, 66] },
              { n: 'Table Tennis', v: [16, 20, 20, 36, 54] },
              { n: 'Martial Arts', v: [36, 32, 38, 34, 36] },
              { n: 'Musical Perf.', v: [0, 0, 12, 16, 18] },
              { n: 'Amateur Drama', v: [26, 28, 20, 14, 6] }
            ]});
        case 'cam19_t2_wt1':
          return htmlMapPair('Porth Harbour Redevelopment (2000 vs. Today)', [
            { title: 'Porth Harbour — 2000', note: '1 Showers/Toilets, Marina (N) / Fishing (S), 1 Ferry Dock, Disused Castle & Public Beaches',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#082f49" rx="6"/>
                    <rect x="8" y="8" width="96" height="139" fill="#1e293b" rx="4"/>
                    <line x1="22" y1="10" x2="22" y2="145" stroke="#94a3b8" stroke-width="4"/>
                    <rect x="34" y="18" width="44" height="16" rx="2" fill="#475569"/><text x="56" y="29" text-anchor="middle" fill="#e2e8f0" font-size="6.5">Car Park</text>
                    <rect x="34" y="54" width="44" height="14" rx="2" fill="#38bdf8"/><text x="56" y="63" text-anchor="middle" fill="#0b1120" font-size="6">Showers</text>
                    <rect x="112" y="22" width="62" height="18" rx="3" fill="#0284c7"/><text x="143" y="34" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Marina (N)</text>
                    <rect x="112" y="52" width="62" height="18" rx="3" fill="#0d9488"/><text x="143" y="64" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Fishing (S)</text>
                    <rect x="112" y="82" width="58" height="14" rx="2" fill="#fbbf24"/><text x="141" y="92" text-anchor="middle" fill="#0b1120" font-size="6.5" font-weight="700">1 Ferry Dock</text>
                    <rect x="184" y="106" width="64" height="20" rx="3" fill="#64748b"/><text x="216" y="119" text-anchor="middle" fill="#fff" font-size="6.5">Disused Castle</text>
                    <text x="216" y="138" text-anchor="middle" fill="#fde68a" font-size="7">Public Beach</text>` },
            { title: 'Porth Harbour — Today', note: '2nd Showers, Marina/Fishing Swapped, 2 Ferry Docks, Cafés & Shops, Hotel + Private Beach',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#082f49" rx="6"/>
                    <rect x="8" y="8" width="96" height="139" fill="#1e293b" rx="4"/>
                    <line x1="22" y1="10" x2="22" y2="145" stroke="#94a3b8" stroke-width="4"/>
                    <rect x="34" y="18" width="44" height="14" rx="2" fill="#38bdf8"/><text x="56" y="27" text-anchor="middle" fill="#0b1120" font-size="6">Showers x2</text>
                    <rect x="34" y="108" width="56" height="16" rx="2" fill="#f472b6"/><text x="62" y="119" text-anchor="middle" fill="#fff" font-size="6.5" font-weight="700">Cafés & Shops</text>
                    <rect x="112" y="22" width="62" height="18" rx="3" fill="#0d9488"/><text x="143" y="34" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Fishing (N)</text>
                    <rect x="112" y="52" width="62" height="18" rx="3" fill="#0284c7"/><text x="143" y="64" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Marina (S)</text>
                    <rect x="112" y="82" width="66" height="14" rx="2" fill="#fbbf24"/><text x="145" y="92" text-anchor="middle" fill="#0b1120" font-size="6.5" font-weight="700">2 Ferry Docks</text>
                    <rect x="184" y="106" width="64" height="20" rx="3" fill="#a855f7"/><text x="216" y="119" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">Hotel</text>
                    <text x="216" y="138" text-anchor="middle" fill="#f9a8d4" font-size="7">Private Beach</text>` }
          ]);
        case 'cam19_t3_wt1':
          return htmlProcess('Biofuel Ethanol Production (Circular Carbon Cycle)', [
            '1. Energy (Sunlight + CO2) → Plants & trees grow',
            '2. Harvesting (Tractor)',
            '3. Pre-processing (Shredding)',
            '4. Cellulose extracted',
            '5. Chemical Processing → Sugars',
            '6. Microbes added (Fermentation)',
            '7. Ethanol fuel produced',
            '8. Cars, trucks & planes emit CO2 ↻ back to plants'
          ]);
        case 'cam19_t4_wt1':
          return `<div class="space-y-3">
            ${svgPie('Location of Dance Classes for Young People', [
              { l: 'Private studios', v: 48 }, { l: 'School halls (after-school)', v: 24 },
              { l: 'Community halls & other', v: 18 }, { l: 'College-based studios', v: 10 }
            ], '%')}
            ${svgGroupedBar({ title: 'Types of Dance Classes by Age Group (number of students)',
              cats: ['Ballet', 'Tap', 'Modern'],
              series: [
                { n: 'Under 11', v: [600, 450, 300] },
                { n: '11–16', v: [300, 420, 515] }
              ]})}
          </div>`;

        // === CAMBRIDGE 20 ===
        case 'cam20_t1_wt1':
          return `<div class="space-y-3">
            ${htmlTable('New York City Population (All Five Districts · 1800–2000)',
              ['Year', 'Total NYC Population', 'Manhattan (% of NYC)', 'Other 4 Districts (% of NYC)'],
              [
                ['1800', '79,216', '60,515 (76%)', '18,701 (24%)'],
                ['1900', '3,437,202', '1,850,093 (54%)', '1,587,109 (46%)'],
                ['2000', '8,009,185', '1,538,096 (19%)', '6,471,089 (81%)']
              ],
              'Other districts: Brooklyn, Bronx, Queens & Staten Island · Source: Cambridge IELTS 20 · Test 1'
            )}
            ${svgGroupedBar({ title: 'NYC Population Share by Area (% of Total Population, 1800–2000)',
              cats: ['1800', '1900', '2000'],
              series: [
                { n: 'Manhattan (%)', v: [76, 54, 19] },
                { n: 'Other 4 Districts (%)', v: [24, 46, 81] }
              ]})}
          </div>`;
        case 'cam20_t2_wt1':
          return htmlMapPair('Beechwood Farm Redevelopment (1950 vs. Today)', [
            { title: 'Beechwood Farm — 1950', note: 'Unpaved Track, Sheep Field (N/NE), Fruit Trees / Soft Fruits / Vegetables (W), Barn, Farmhouse & Chickens (SE)',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#0f291e" rx="6"/>
                    <path d="M8,108 Q85,126 160,136 T272,130" stroke="#38bdf8" stroke-width="10" fill="none" opacity="0.8"/>
                    <text x="58" y="138" fill="#bae6fd" font-size="6.5">River</text>
                    <line x1="12" y1="30" x2="72" y2="10" stroke="#94a3b8" stroke-width="4"/>
                    <text x="36" y="18" fill="#cbd5e1" font-size="6">Main Rd</text>
                    <line x1="48" y1="22" x2="178" y2="96" stroke="#a16207" stroke-width="2.5" stroke-dasharray="4,3"/>
                    <text x="110" y="54" fill="#fde68a" font-size="6">Track</text>
                    <rect x="18" y="42" width="48" height="20" rx="3" fill="#15803d"/><text x="42" y="54" text-anchor="middle" fill="#fff" font-size="6">Fruit trees</text>
                    <rect x="18" y="66" width="48" height="16" rx="3" fill="#16a34a"/><text x="42" y="76" text-anchor="middle" fill="#fff" font-size="6">Soft fruits</text>
                    <rect x="18" y="86" width="48" height="16" rx="3" fill="#22c55e"/><text x="42" y="96" text-anchor="middle" fill="#052e16" font-size="6" font-weight="700">Vegetables</text>
                    <rect x="128" y="18" width="128" height="44" rx="4" fill="#365314" stroke="#84cc16" stroke-width="1"/><text x="192" y="43" text-anchor="middle" fill="#ecfccb" font-size="7.5" font-weight="700">Sheep Field</text>
                    <rect x="150" y="74" width="38" height="18" rx="2" fill="#b45309"/><text x="169" y="86" text-anchor="middle" fill="#fff" font-size="6.5">Barn</text>
                    <rect x="196" y="74" width="48" height="18" rx="2" fill="#64748b"/><text x="220" y="86" text-anchor="middle" fill="#fff" font-size="6.5">Farmhouse</text>
                    <rect x="196" y="98" width="48" height="18" rx="2" fill="#eab308"/><text x="220" y="110" text-anchor="middle" fill="#0b1120" font-size="6.5" font-weight="700">Chickens</text>` },
            { title: 'Beechwood Farm — Today', note: 'Paved Road, Farm Shop + 2 Parking Areas, Camping Field & Solar Panels, Holiday Cottages, Relocated Barn',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#0f291e" rx="6"/>
                    <path d="M8,108 Q85,126 160,136 T272,130" stroke="#38bdf8" stroke-width="10" fill="none" opacity="0.8"/>
                    <line x1="12" y1="30" x2="72" y2="10" stroke="#94a3b8" stroke-width="4"/>
                    <line x1="48" y1="22" x2="180" y2="96" stroke="#cbd5e1" stroke-width="3.5"/>
                    <rect x="18" y="42" width="48" height="18" rx="3" fill="#15803d"/><text x="42" y="54" text-anchor="middle" fill="#fff" font-size="6">Fruit trees</text>
                    <rect x="18" y="64" width="48" height="16" rx="3" fill="#16a34a"/><text x="42" y="74" text-anchor="middle" fill="#fff" font-size="6">Soft fruits</text>
                    <rect x="18" y="84" width="48" height="16" rx="3" fill="#22c55e"/><text x="42" y="94" text-anchor="middle" fill="#052e16" font-size="6" font-weight="700">Vegetables</text>
                    <rect x="74" y="20" width="42" height="16" rx="2" fill="#ec4899"/><text x="95" y="30" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">Farm Shop</text>
                    <rect x="74" y="40" width="38" height="14" rx="2" fill="#475569"/><text x="93" y="49" text-anchor="middle" fill="#e2e8f0" font-size="5.5">Parking x2</text>
                    <rect x="128" y="18" width="66" height="44" rx="4" fill="#0d9488"/><text x="161" y="42" text-anchor="middle" fill="#fff" font-size="6.5" font-weight="700">Camping Field</text>
                    <rect x="198" y="18" width="58" height="44" rx="4" fill="#1d4ed8"/><text x="227" y="42" text-anchor="middle" fill="#dbeafe" font-size="6.5" font-weight="700">Solar Panels</text>
                    <rect x="136" y="72" width="54" height="18" rx="2" fill="#a855f7"/><text x="163" y="84" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">Holiday Cottages</text>
                    <rect x="196" y="72" width="48" height="18" rx="2" fill="#64748b"/><text x="220" y="84" text-anchor="middle" fill="#fff" font-size="6.5">Farmhouse</text>
                    <rect x="150" y="98" width="38" height="18" rx="2" fill="#b45309"/><text x="169" y="110" text-anchor="middle" fill="#fff" font-size="6">Barn (New)</text>
                    <rect x="196" y="98" width="48" height="18" rx="2" fill="#eab308"/><text x="220" y="110" text-anchor="middle" fill="#0b1120" font-size="6.5" font-weight="700">Chickens</text>` }
          ]);
        case 'cam20_t3_wt1':
          return `<div class="space-y-3">
            ${svgPie('Little Chalfont Library — Age of Members (2016)', [
              { l: 'Adults (18–64)', v: 51 },
              { l: 'Children', v: 22 },
              { l: 'Young adults (13–17)', v: 15 },
              { l: 'Adults (65+)', v: 12 }
            ], '%')}
            ${htmlTable('Total Loans by Category (2016)',
              ['Category', '% of Total Loans'],
              [
                ["Children's fiction", '38%'],
                ['Adult fiction', '38%'],
                ['Adult non-fiction', '13%'],
                ["Children's non-fiction", '6%'],
                ['Young adults', '2%'],
                ['Adult audio books', '2%'],
                ["Children's DVDs", '1%']
              ],
              'Source: Cambridge IELTS 20 · Test 3'
            )}
            ${svgGroupedBar({ title: 'Total Number of Loans (2007–2016)',
              cats: ['07', '08', '09', '10', '11', '12', '13', '14', '15', '16'],
              series: [
                { n: 'Total Loans', v: [15800, 18900, 19000, 20600, 21000, 20700, 19600, 20700, 21200, 21600] }
              ]})}
          </div>`;
        case 'cam20_t4_wt1':
          return htmlProcess('How Bamboo Fabric Is Made (9-Stage Manufacturing Process)', [
            '1. Plant bamboo plants (Spring)',
            '2. Harvest bamboo (Autumn)',
            '3. Cut bamboo into strips',
            '4. Crush strips → Liquid pulp',
            '5. Filter (Separate long fibres from liquid)',
            '6. Soften fibres (+ Water & amine oxide)',
            '7. Spin fibres → Yarn',
            '8. Weave yarn → Fabric',
            '9. Finished garments (Clothes & socks)'
          ]);

        // === CAMBRIDGE 10 ===
        case 'cam10_t1_wt1':
          return `<div class="space-y-3">
            ${svgPie('Australian Household Energy Use (%)', [
              { l: 'Heating', v: 42 },
              { l: 'Water heating', v: 30 },
              { l: 'Other appliances', v: 15 },
              { l: 'Refrigeration', v: 7 },
              { l: 'Lighting', v: 4 },
              { l: 'Cooling', v: 2 }
            ], '%')}
            ${svgPie('Australian Household Greenhouse Gas Emissions (%)', [
              { l: 'Water heating', v: 32 },
              { l: 'Other appliances', v: 28 },
              { l: 'Heating', v: 15 },
              { l: 'Refrigeration', v: 14 },
              { l: 'Lighting', v: 8 },
              { l: 'Cooling', v: 3 }
            ], '%')}
          </div>`;
        case 'cam10_t2_wt1':
          return `<div class="space-y-3">
            ${htmlTable('Fairtrade-Labelled Coffee Sales (Millions of Euros · 1999 vs. 2004)',
              ['Country', '1999 (€m)', '2004 (€m)', 'Change'],
              [
                ['UK', '1.5', '20.0', '+1,233%'],
                ['Switzerland', '3.0', '6.0', '+100%'],
                ['Denmark', '1.8', '2.0', '+11%'],
                ['Belgium', '1.0', '1.7', '+70%'],
                ['Sweden', '0.8', '1.0', '+25%']
              ],
              'Source: Cambridge IELTS 10 · Test 2'
            )}
            ${htmlTable('Fairtrade-Labelled Bananas Sales (Millions of Euros · 1999 vs. 2004)',
              ['Country', '1999 (€m)', '2004 (€m)', 'Change'],
              [
                ['Switzerland', '15.0', '47.0', '+213%'],
                ['UK', '1.0', '5.5', '+450%'],
                ['Belgium', '0.6', '4.0', '+567%'],
                ['Sweden', '1.8', '1.0', '-44%'],
                ['Denmark', '2.0', '0.9', '-55%']
              ],
              'Source: Cambridge IELTS 10 · Test 2'
            )}
          </div>`;
        case 'cam10_t3_wt1':
          return `<div class="space-y-3">
            ${svgGroupedBar({ title: 'Destination of UK Graduates (Excluding Full-Time Work · 2008)',
              cats: ['Part-time work', 'Voluntary work', 'Further study', 'Unemployment'],
              series: [
                { n: 'Graduates', v: [17735, 3500, 29665, 16235] }
              ]})}
            ${svgGroupedBar({ title: 'Destination of UK Postgraduates (Excluding Full-Time Work · 2008)',
              cats: ['Part-time work', 'Voluntary work', 'Further study', 'Unemployment'],
              series: [
                { n: 'Postgraduates', v: [2535, 345, 2725, 1625] }
              ]})}
          </div>`;
        case 'cam10_t4_wt1':
          return htmlProcess('Life Cycle of the Salmon (4 Natural Stages · ~9.5 Years Total)', [
            '1. Upper river (slow moving) · Salmon eggs laid among reeds & small stones (approx. 5–6 months)',
            '2. "Fry" (3–8 cm) · Move downstream to lower river (fast flowing · approx. 4 years)',
            '3. "Smolt" (12–15 cm) · Migrate out to the open sea (approx. 5 years)',
            '4. "Adult salmon" (70–76 cm) · Return to upper river to spawn & restart cycle ↻'
          ]);

        // === CAMBRIDGE 12 ===
        case 'cam12_t5_wt1':
          return svgGroupedBar({ title: 'Regular Physical Activity in Australia by Age Group & Gender (2010 · %)',
            cats: ['15–24', '25–34', '35–44', '45–54', '55–64', '65+'],
            series: [
              { n: 'Male (%)', v: [52.8, 42.2, 39.5, 43.1, 45.1, 46.7] },
              { n: 'Female (%)', v: [47.7, 48.9, 52.5, 53.3, 53.0, 47.1] }
            ]});
        case 'cam12_t6_wt1':
          return htmlMapPair('Islip Town Centre Development (Now vs. Planned)', [
            { title: 'Islip Town Centre — Now', note: 'Countryside (N), Main Road (E–W) with Shops on N & S sides, Housing (centre & south), Park (SE), School (SW)',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#0f291e" rx="6"/>
                    <rect x="16" y="12" width="248" height="24" rx="4" fill="#14532d"/><text x="140" y="27" text-anchor="middle" fill="#bbf7d0" font-size="7" font-weight="700">Countryside (North)</text>
                    <rect x="64" y="42" width="152" height="14" rx="2" fill="#6366f1"/><text x="140" y="51" text-anchor="middle" fill="#fff" font-size="6">Shops (North Side)</text>
                    <line x1="12" y1="64" x2="268" y2="64" stroke="#94a3b8" stroke-width="6"/>
                    <text x="140" y="66" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">MAIN ROAD (Traffic E–W)</text>
                    <rect x="64" y="72" width="152" height="14" rx="2" fill="#818cf8"/><text x="140" y="81" text-anchor="middle" fill="#fff" font-size="6">Shops (South Side)</text>
                    <rect x="92" y="92" width="76" height="44" rx="3" fill="#b45309"/><text x="130" y="117" text-anchor="middle" fill="#fef3c7" font-size="7" font-weight="700">Housing</text>
                    <rect x="20" y="106" width="54" height="30" rx="3" fill="#0284c7"/><text x="47" y="124" text-anchor="middle" fill="#fff" font-size="7" font-weight="700">School</text>
                    <rect x="184" y="92" width="76" height="44" rx="4" fill="#16a34a"/><text x="222" y="117" text-anchor="middle" fill="#fff" font-size="7.5" font-weight="700">Park</text>` },
            { title: 'Islip Town Centre — Planned Development', note: 'Dual Carriageway Ring Road, Pedestrians-Only Main Street, Bus Station, Shopping Centre, Car Park, New Housing, Smaller Park',
              svg: `<rect x="8" y="8" width="264" height="139" fill="#0f291e" rx="6"/>
                    <rect x="30" y="16" width="220" height="114" rx="28" fill="none" stroke="#cbd5e1" stroke-width="4.5"/>
                    <text x="140" y="13" text-anchor="middle" fill="#e2e8f0" font-size="5.5" font-weight="700">Dual Carriageway Ring Road</text>
                    <rect x="46" y="28" width="44" height="18" rx="2" fill="#0d9488"/><text x="68" y="39" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Bus Station</text>
                    <rect x="94" y="28" width="56" height="18" rx="2" fill="#ec4899"/><text x="122" y="39" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Shopping Ctr</text>
                    <rect x="154" y="28" width="38" height="18" rx="2" fill="#475569"/><text x="173" y="39" text-anchor="middle" fill="#e2e8f0" font-size="5.5">Car Park</text>
                    <rect x="196" y="28" width="40" height="18" rx="2" fill="#f59e0b"/><text x="216" y="39" text-anchor="middle" fill="#0f172a" font-size="5" font-weight="700">New Housing</text>
                    <line x1="44" y1="58" x2="236" y2="58" stroke="#fbbf24" stroke-width="5" stroke-dasharray="4,2"/>
                    <text x="140" y="60" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">PEDESTRIANS ONLY</text>
                    <rect x="64" y="66" width="144" height="13" rx="2" fill="#818cf8"/><text x="136" y="75" text-anchor="middle" fill="#fff" font-size="5.5">Shops (Retained)</text>
                    <rect x="86" y="84" width="60" height="36" rx="3" fill="#b45309"/><text x="116" y="104" text-anchor="middle" fill="#fef3c7" font-size="6.5" font-weight="700">Housing</text>
                    <rect x="150" y="84" width="42" height="36" rx="3" fill="#f59e0b"/><text x="171" y="104" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">New House</text>
                    <rect x="196" y="88" width="40" height="30" rx="4" fill="#16a34a"/><text x="216" y="106" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">Park</text>
                    <rect x="14" y="114" width="42" height="24" rx="3" fill="#0284c7"/><text x="35" y="128" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">School</text>` }
          ]);
        case 'cam12_t7_wt1':
          return svgGroupedBar({ title: 'Frequency of Eating at Fast Food Restaurants in the USA (2003, 2006 & 2013 · %)',
            cats: ['Every day', 'Several/wk', 'Once/wk', '1–2x/mo', 'Few/yr', 'Never'],
            series: [
              { n: '2003 (%)', v: [4, 17, 31, 30, 13, 5] },
              { n: '2006 (%)', v: [3, 20, 33, 25, 15, 4] },
              { n: '2013 (%)', v: [3, 16, 28, 33, 15, 4] }
            ]});
        case 'cam12_t8_wt1':
          return htmlProcess('Geothermal Power Plant — How Geothermal Energy Produces Electricity (5 Stages)', [
            '1. Cold water storage · Cold water is stored in a tank at ground level',
            '2. Injection well (4.5 km deep) · Cold water is pumped down underground to the hot rock layer',
            '3. Geothermal zone & production well · Water heats up through hot rocks & is pumped back up to the surface',
            '4. Condenser · Hot water is converted into high-pressure steam inside the condenser',
            '5. Turbine & Generator · Steam spins the turbine → powers the generator → electricity sent to power grid pylons'
          ]);

        // === CAMBRIDGE 14 ===
        case 'cam14_t1_wt1':
          return `<div class="space-y-3">
            ${svgPie('Sodium in Typical USA Meals (%)', [
              { l: 'Dinner', v: 43 },
              { l: 'Lunch', v: 29 },
              { l: 'Breakfast', v: 14 },
              { l: 'Snacks', v: 14 }
            ], '%')}
            ${svgPie('Saturated Fat in Typical USA Meals (%)', [
              { l: 'Dinner', v: 37 },
              { l: 'Lunch', v: 26 },
              { l: 'Snacks', v: 21 },
              { l: 'Breakfast', v: 16 }
            ], '%')}
            ${svgPie('Added Sugar in Typical USA Meals (%)', [
              { l: 'Snacks', v: 42 },
              { l: 'Dinner', v: 23 },
              { l: 'Lunch', v: 19 },
              { l: 'Breakfast', v: 16 }
            ], '%')}
          </div>`;
        case 'cam14_t2_wt1':
          return `<div class="space-y-3">
            ${svgGroupedBar({ title: 'Export Earnings by Product Category (2015 vs. 2016 · $ Billions)',
              cats: ['Petroleum', 'Engineered', 'Gems/Jewel.', 'Agricultural', 'Textiles'],
              series: [
                { n: '2015 ($bn)', v: [61, 57, 43, 31, 25] },
                { n: '2016 ($bn)', v: [63, 62, 41, 31.5, 31] }
              ]})}
            ${htmlTable('Percentage Change in Export Values (2015–2016)',
              ['Product Category', '2015 ($bn)', '2016 ($bn)', '% Change'],
              [
                ['Petroleum products', '61.0', '63.0', '↑ +3.0%'],
                ['Engineered goods', '57.0', '62.0', '↑ +8.5%'],
                ['Gems and jewellery', '43.0', '41.0', '↓ -5.18%'],
                ['Agricultural products', '31.0', '31.5', '↑ +0.81%'],
                ['Textiles', '25.0', '31.0', '↑ +15.24%']
              ],
              'Source: Cambridge IELTS 14 · Test 2'
            )}
          </div>`;
        case 'cam14_t3_wt1':
          return htmlProcess('Hydroelectric Power Station — Day Generation & Night Pumping Cycle', [
            '1. River & Dam · River water is stored in the High-level reservoir behind the dam',
            '2. Day (Intake open) · Water flows down through the intake to the Power Station',
            '3. Reversible Turbines & Generator · Water spins turbines → powers Generator → electricity sent to National Grid',
            '4. Discharge (Day) · Used water flows into the Low-level reservoir',
            '5. Night (Intake closed) · Reversible turbines pump water back up from Low-level to High-level reservoir ↻'
          ]);
        case 'cam14_t4_wt1':
          return htmlMapPair('Grange Park Layout (1920 vs. Today)', [
            { title: 'Grange Park — 1920', note: 'Arnold Ave (N) & Eldon St (S) Entrances, Central Fountain, Stage for Musicians (W), 3 Rose Gardens + Seats, Pond (NE), Glasshouse (SE)',
              svg: `<rect x="10" y="14" width="260" height="126" fill="#0f291e" stroke="#475569" stroke-width="1.5" rx="4"/>
                    <text x="140" y="10" text-anchor="middle" fill="#cbd5e1" font-size="6" font-weight="700">ARNOLD AVENUE (Entrance)</text>
                    <text x="140" y="150" text-anchor="middle" fill="#cbd5e1" font-size="6" font-weight="700">ELDON STREET (Entrance)</text>
                    <rect x="24" y="20" width="54" height="18" rx="3" fill="#be185d"/><text x="51" y="31" text-anchor="middle" fill="#fff" font-size="5.5">Rose Garden</text>
                    <rect x="158" y="20" width="52" height="18" rx="3" fill="#be185d"/><text x="184" y="31" text-anchor="middle" fill="#fff" font-size="5.5">Rose Garden</text>
                    <ellipse cx="240" cy="40" rx="22" ry="16" fill="#0284c7"/><text x="240" y="42" text-anchor="middle" fill="#fff" font-size="5.5">Pond</text>
                    <rect x="34" y="56" width="52" height="28" rx="4" fill="#d97706"/><text x="60" y="72" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Stage (Music)</text>
                    <circle cx="140" cy="76" r="16" fill="#38bdf8"/><text x="140" y="78" text-anchor="middle" fill="#0f172a" font-size="6" font-weight="700">Fountain</text>
                    <rect x="24" y="114" width="54" height="18" rx="3" fill="#be185d"/><text x="51" y="125" text-anchor="middle" fill="#fff" font-size="5.5">Rose Garden</text>
                    <rect x="176" y="114" width="76" height="18" rx="3" fill="#64748b"/><text x="214" y="125" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">Glasshouse</text>` },
            { title: 'Grange Park — Today', note: 'Central Rose Garden + 4 Seats, Amphitheatre (W), Café (N), Children\'s Play Area (NE), Water Feature (SE), Underground Car Park Entrance (SE)',
              svg: `<rect x="10" y="14" width="260" height="126" fill="#0f291e" stroke="#475569" stroke-width="1.5" rx="4"/>
                    <text x="140" y="10" text-anchor="middle" fill="#cbd5e1" font-size="6" font-weight="700">ARNOLD AVENUE (Entrance)</text>
                    <text x="140" y="150" text-anchor="middle" fill="#cbd5e1" font-size="6" font-weight="700">ELDON STREET · + Car Park Entrance (SE)</text>
                    <rect x="24" y="20" width="54" height="18" rx="3" fill="#be185d"/><text x="51" y="31" text-anchor="middle" fill="#fff" font-size="5.5">Rose Garden</text>
                    <rect x="164" y="20" width="44" height="18" rx="3" fill="#f59e0b"/><text x="186" y="31" text-anchor="middle" fill="#0f172a" font-size="6" font-weight="700">Café</text>
                    <rect x="214" y="20" width="48" height="38" rx="4" fill="#10b981"/><text x="238" y="41" text-anchor="middle" fill="#052e16" font-size="5.5" font-weight="700">Play Area</text>
                    <rect x="24" y="50" width="60" height="44" rx="8" fill="#8b5cf6"/><text x="54" y="74" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Amphitheatre</text>
                    <rect x="112" y="54" width="56" height="42" rx="4" fill="#ec4899" stroke="#fbcfe8" stroke-width="1"/><text x="140" y="77" text-anchor="middle" fill="#fff" font-size="6" font-weight="700">Rose Garden</text>
                    <ellipse cx="222" cy="116" rx="34" ry="16" fill="#06b6d4"/><text x="222" y="118" text-anchor="middle" fill="#0f172a" font-size="6" font-weight="700">Water Feature</text>` }
          ]);

        // === CAMBRIDGE 16 ===
        case 'cam16_t1_wt1':
          return `<div class="space-y-3">
            ${svgLine({ title: 'Percentage of Households with Electrical Appliances (1920–2019)', unit: '%',
              x: ['1920', '1940', '1960', '1980', '2000', '2019'],
              series: [
                { n: 'Refrigerator', v: [2, 54, 90, 100, 100, 100] },
                { n: 'Vacuum cleaner', v: [30, 50, 70, 90, 100, 100] },
                { n: 'Washing machine', v: [40, 60, 70, 64, 70, 74] }
              ]})}
            ${svgLine({ title: 'Hours of Housework* per Week per Household (1920–2019)', sub: '*washing clothes, preparing meals, cleaning',
              x: ['1920', '1940', '1960', '1980', '2000', '2019'],
              series: [
                { n: 'Housework (hrs/wk)', v: [50, 35, 20, 15, 15, 11] }
              ]})}
          </div>`;
        case 'cam16_t2_wt1':
          return htmlProcess('Manufacturing Sugar from Sugar Cane (7 Stages)', [
            '1. Growing · Sugar cane grows in fields for 12–18 months until mature',
            '2. Harvesting · Stalks are harvested either mechanically or manually with scythes',
            '3. Crushing · Harvested canes are crushed in a mill to extract raw sugar juice',
            '4. Purifying Juice · Raw juice passes through a limestone filter to remove impurities',
            '5. Evaporator · Filtered juice is heated in an evaporator to turn into thick syrup',
            '6. Centrifuge · High-speed spinning separates sugar crystals from the syrup',
            '7. Drying & Cooling · Sugar crystals are dried and cooled into finished granulated sugar'
          ]);
        case 'cam16_t3_wt1':
          return htmlMapPair('Southwest Airport Redevelopment (Now vs. Next Year)', [
            { title: 'Southwest Airport — NOW', note: '8 Gates (1–8) + Walkway, Security/Passport (W) & Passport/Customs (E), Departures (Check-in C, Café, 1 door), Arrivals (1 door)',
              svg: `<rect x="10" y="10" width="260" height="132" fill="#0f172a" stroke="#475569" stroke-width="1.5" rx="4"/>
                    <rect x="30" y="16" width="220" height="20" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1"/>
                    <text x="140" y="29" text-anchor="middle" fill="#e0f2fe" font-size="6" font-weight="700">GATES 1 – 8 (Straight Concourse)</text>
                    <rect x="122" y="36" width="36" height="24" fill="#334155"/><text x="140" y="50" text-anchor="middle" fill="#cbd5e1" font-size="5.5">Walkway</text>
                    <rect x="34" y="60" width="96" height="22" rx="3" fill="#0284c7"/><text x="82" y="73" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Security / Passport</text>
                    <rect x="150" y="60" width="96" height="22" rx="3" fill="#0369a1"/><text x="198" y="73" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Passport / Customs</text>
                    <rect x="24" y="88" width="110" height="44" rx="3" fill="#1e293b" stroke="#64748b"/>
                    <text x="79" y="98" text-anchor="middle" fill="#f8fafc" font-size="6" font-weight="700">DEPARTURES (1 door)</text>
                    <rect x="32" y="104" width="38" height="18" rx="2" fill="#6366f1"/><text x="51" y="115" text-anchor="middle" fill="#fff" font-size="5.5">Check-in C</text>
                    <rect x="92" y="104" width="34" height="18" rx="2" fill="#f59e0b"/><text x="109" y="115" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">Café</text>
                    <rect x="146" y="88" width="110" height="44" rx="3" fill="#1e293b" stroke="#64748b"/>
                    <text x="201" y="112" text-anchor="middle" fill="#f8fafc" font-size="6" font-weight="700">ARRIVALS (1 door · Open)</text>` },
            { title: 'Southwest Airport — AFTER REDEVELOPMENT', note: '18 Gates (Y-Concourse) + Sky Train, Shops after Security, 2 Doors each side, Bag Drop (B), Relocated Café, Arrivals Café + ATM ($) + Car Hire',
              svg: `<rect x="10" y="10" width="260" height="132" fill="#0f172a" stroke="#10b981" stroke-width="1.5" rx="4"/>
                    <polygon points="22,16 115,16 140,34 165,16 258,16 258,34 156,42 124,42 22,34" fill="#064e3b" stroke="#34d399" stroke-width="1"/>
                    <text x="140" y="28" text-anchor="middle" fill="#ecfdf5" font-size="6" font-weight="700">GATES 1–18 (Y-Concourse · Sky Train)</text>
                    <rect x="32" y="46" width="96" height="18" rx="2" fill="#8b5cf6"/><text x="80" y="57" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Shops + Security/Passport</text>
                    <rect x="150" y="46" width="96" height="18" rx="2" fill="#0369a1"/><text x="198" y="57" text-anchor="middle" fill="#fff" font-size="5.5" font-weight="700">Passport / Customs</text>
                    <rect x="20" y="70" width="112" height="64" rx="3" fill="#1e293b" stroke="#64748b"/>
                    <text x="76" y="80" text-anchor="middle" fill="#f8fafc" font-size="5.8" font-weight="700">DEPARTURES (2 doors)</text>
                    <rect x="26" y="86" width="38" height="16" rx="2" fill="#ec4899"/><text x="45" y="96" text-anchor="middle" fill="#fff" font-size="5">Bag Drop B</text>
                    <rect x="86" y="86" width="40" height="16" rx="2" fill="#6366f1"/><text x="106" y="96" text-anchor="middle" fill="#fff" font-size="5">Check-in C</text>
                    <rect x="26" y="108" width="34" height="16" rx="2" fill="#f59e0b"/><text x="43" y="118" text-anchor="middle" fill="#0f172a" font-size="5.2" font-weight="700">Café</text>
                    <rect x="142" y="70" width="120" height="64" rx="3" fill="#1e293b" stroke="#64748b"/>
                    <text x="202" y="80" text-anchor="middle" fill="#f8fafc" font-size="5.8" font-weight="700">ARRIVALS (2 doors)</text>
                    <rect x="148" y="86" width="30" height="16" rx="2" fill="#f59e0b"/><text x="163" y="96" text-anchor="middle" fill="#0f172a" font-size="5.2" font-weight="700">Café</text>
                    <rect x="184" y="86" width="24" height="16" rx="2" fill="#22c55e"/><text x="196" y="96" text-anchor="middle" fill="#052e16" font-size="5.2" font-weight="700">ATM $</text>
                    <rect x="212" y="86" width="44" height="40" rx="2" fill="#0ea5e9"/><text x="234" y="108" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">Car Hire</text>` }
          ]);
        case 'cam16_t4_wt1':
          return htmlProcess('Plastic Bottle Recycling Loop (9 Stages)', [
            '1. Discarding · Consumers place used plastic bottles into dedicated recycling bins',
            '2. Collection · Recycling trucks collect bottles and transport them to a recycling centre',
            '3. Sorting · Workers manually sort recyclable bottles (✓) from non-recyclable waste (✗)',
            '4. Compressing · Sorted bottles are compressed into dense rectangular blocks',
            '5. Crushing & Washing · Compressed blocks are crushed into flakes and thoroughly washed',
            '6. Pelletizing · Clean plastic flakes are processed into uniform plastic pellets',
            '7. Heating · Pellets are heated and melted to form reusable raw plastic material',
            '8. Raw Material Storage · Cooled raw plastic is bundled onto pallets for factories',
            '9. End Products ↻ · Raw material is manufactured into new bottles, containers, clothes, pencils & bags'
          ]);

        // === CAMBRIDGE 11 ===
        case 'cam11_t1_wt1':
          return `<div class="space-y-3">
            ${svgGroupedBar({ title: 'Water Used for Different Purposes in Six World Regions (%)',
              cats: ['N. America', 'S. America', 'Europe', 'Africa', 'C. Asia', 'S.E. Asia'],
              series: [
                { n: 'Agricultural (%)', v: [39, 71, 32, 84, 88, 81] },
                { n: 'Industrial (%)', v: [48, 10, 53, 7, 5, 12] },
                { n: 'Domestic (%)', v: [13, 19, 15, 9, 7, 7] }
              ]})}
            ${htmlTable('Exact Sector Breakdown by Region (6 Pie Charts · %)',
              ['Region', 'Industrial', 'Agricultural', 'Domestic'],
              [
                ['North America', '48%', '39%', '13%'],
                ['South America', '10%', '71%', '19%'],
                ['Europe', '53%', '32%', '15%'],
                ['Africa', '7%', '84%', '9%'],
                ['Central Asia', '5%', '88%', '7%'],
                ['South East Asia', '12%', '81%', '7%']
              ],
              'Source: Cambridge IELTS 11 · Test 1'
            )}
          </div>`;
        case 'cam11_t2_wt1':
          return `<div class="space-y-3">
            ${svgPie('British Students Speaking Other Languages — 2000 (%)', [
              { l: 'Spanish only', v: 30 },
              { l: 'No other lang.', v: 20 },
              { l: 'French only', v: 15 },
              { l: 'Another lang.', v: 15 },
              { l: 'German only', v: 10 },
              { l: 'Two other langs.', v: 10 }
            ], '%')}
            ${svgPie('British Students Speaking Other Languages — 2010 (%)', [
              { l: 'Spanish only', v: 35 },
              { l: 'Another lang.', v: 20 },
              { l: 'Two other langs.', v: 15 },
              { l: 'No other lang.', v: 10 },
              { l: 'French only', v: 10 },
              { l: 'German only', v: 10 }
            ], '%')}
          </div>`;
        case 'cam11_t3_wt1':
          return svgLine({ title: 'Average CO₂ Emissions per Person (1967–2007)', sub: 'metric tonnes per capita',
            x: ['1967', '1977', '1987', '1997', '2007'],
            series: [
              { n: 'United Kingdom', v: [10.9, 10.8, 10.0, 9.5, 8.8] },
              { n: 'Sweden', v: [8.6, 10.3, 7.2, 6.2, 5.5] },
              { n: 'Italy', v: [4.3, 6.3, 6.8, 7.7, 7.7] },
              { n: 'Portugal', v: [1.2, 2.3, 3.4, 5.2, 5.5] }
            ]});
        case 'cam11_t4_wt1':
          return `<div class="space-y-3">
            ${htmlTable('Total Visitors to Ashdown Museum',
              ['Period', 'Total Visitors', 'Change'],
              [
                ['Year before refurbishment', '74,000', 'Baseline'],
                ['Year after refurbishment', '92,000', '↑ +18,000 (+24.3%)']
              ],
              'Source: Cambridge IELTS 11 · Test 4'
            )}
            ${svgPie('Visitor Satisfaction — Year Before Refurbishment (%)', [
              { l: 'Dissatisfied', v: 40 },
              { l: 'Satisfied', v: 30 },
              { l: 'Very satisfied', v: 15 },
              { l: 'Very dissatisfied', v: 10 },
              { l: 'No response', v: 5 }
            ], '%')}
            ${svgPie('Visitor Satisfaction — Year After Refurbishment (%)', [
              { l: 'Satisfied', v: 40 },
              { l: 'Very satisfied', v: 35 },
              { l: 'Dissatisfied', v: 15 },
              { l: 'Very dissatisfied', v: 5 },
              { l: 'No response', v: 5 }
            ], '%')}
          </div>`;

        case 'cam13_t1_wt1':
          return `<div class="space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-amber-400 mb-2">City Hospital Road Access — 2007</div>
                <svg viewBox="0 0 320 220" class="w-full h-auto" aria-label="City Hospital 2007 Map">
                  <rect x="0" y="0" width="320" height="220" rx="8" fill="#0f172a"/>
                  <!-- Ring Road -->
                  <rect x="85" y="25" width="150" height="100" rx="18" fill="none" stroke="#64748b" stroke-width="10"/>
                  <text x="160" y="20" fill="#94a3b8" font-size="9" text-anchor="middle">Ring Road</text>
                  <!-- City Hospital -->
                  <rect x="115" y="45" width="90" height="60" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                  <text x="160" y="72" fill="#e2e8f0" font-size="10" font-weight="bold" text-anchor="middle">City</text>
                  <text x="160" y="85" fill="#e2e8f0" font-size="10" font-weight="bold" text-anchor="middle">Hospital</text>
                  <!-- Hospital Road & City Road -->
                  <line x1="160" y1="125" x2="160" y2="190" stroke="#64748b" stroke-width="10"/>
                  <line x1="20" y1="190" x2="300" y2="190" stroke="#64748b" stroke-width="10"/>
                  <text x="160" y="210" fill="#94a3b8" font-size="9" text-anchor="middle">City Road</text>
                  <text x="118" y="160" fill="#cbd5e1" font-size="8" text-anchor="end">Hospital Rd</text>
                  <!-- 6 Bus stops -->
                  <circle cx="149" cy="140" r="3" fill="#f59e0b"/>
                  <circle cx="149" cy="156" r="3" fill="#f59e0b"/>
                  <circle cx="149" cy="172" r="3" fill="#f59e0b"/>
                  <circle cx="171" cy="140" r="3" fill="#f59e0b"/>
                  <circle cx="171" cy="156" r="3" fill="#f59e0b"/>
                  <circle cx="171" cy="172" r="3" fill="#f59e0b"/>
                  <text x="90" y="156" fill="#f59e0b" font-size="8" text-anchor="middle">6 Bus stops</text>
                  <!-- Combined Car Park -->
                  <rect x="195" y="138" width="75" height="36" rx="4" fill="#334155" stroke="#94a3b8"/>
                  <text x="232" y="154" fill="#e2e8f0" font-size="8" font-weight="bold" text-anchor="middle">Car Park</text>
                  <text x="232" y="165" fill="#94a3b8" font-size="7" text-anchor="middle">(staff &amp; public)</text>
                </svg>
              </div>
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-emerald-400 mb-2">City Hospital Road Access — 2010</div>
                <svg viewBox="0 0 320 220" class="w-full h-auto" aria-label="City Hospital 2010 Map">
                  <rect x="0" y="0" width="320" height="220" rx="8" fill="#0f172a"/>
                  <!-- Ring Road -->
                  <rect x="85" y="25" width="150" height="100" rx="18" fill="none" stroke="#64748b" stroke-width="10"/>
                  <text x="160" y="20" fill="#94a3b8" font-size="9" text-anchor="middle">Ring Road</text>
                  <!-- City Hospital -->
                  <rect x="115" y="45" width="90" height="60" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                  <text x="160" y="72" fill="#e2e8f0" font-size="10" font-weight="bold" text-anchor="middle">City</text>
                  <text x="160" y="85" fill="#e2e8f0" font-size="10" font-weight="bold" text-anchor="middle">Hospital</text>
                  <!-- Hospital Road & City Road -->
                  <line x1="160" y1="125" x2="160" y2="190" stroke="#64748b" stroke-width="10"/>
                  <line x1="20" y1="190" x2="300" y2="190" stroke="#64748b" stroke-width="10"/>
                  <text x="160" y="210" fill="#94a3b8" font-size="9" text-anchor="middle">City Road</text>
                  <!-- 2 Roundabouts -->
                  <circle cx="160" cy="125" r="11" fill="#0f172a" stroke="#10b981" stroke-width="5"/>
                  <circle cx="160" cy="190" r="11" fill="#0f172a" stroke="#10b981" stroke-width="5"/>
                  <!-- Bus Station -->
                  <rect x="52" y="138" width="76" height="36" rx="4" fill="#78350f" stroke="#f59e0b"/>
                  <text x="90" y="154" fill="#fef3c7" font-size="8" font-weight="bold" text-anchor="middle">Bus Station</text>
                  <text x="90" y="165" fill="#fde68a" font-size="7" text-anchor="middle">(replaces 6 stops)</text>
                  <line x1="128" y1="145" x2="152" y2="132" stroke="#f59e0b" stroke-width="3"/>
                  <line x1="128" y1="167" x2="152" y2="182" stroke="#f59e0b" stroke-width="3"/>
                  <!-- Staff Car Park -->
                  <rect x="195" y="138" width="75" height="36" rx="4" fill="#334155" stroke="#94a3b8"/>
                  <text x="232" y="154" fill="#e2e8f0" font-size="8" font-weight="bold" text-anchor="middle">Car Park</text>
                  <text x="232" y="165" fill="#94a3b8" font-size="7" text-anchor="middle">(staff only)</text>
                  <!-- New Public Car Park -->
                  <rect x="248" y="55" width="60" height="44" rx="4" fill="#064e3b" stroke="#10b981"/>
                  <text x="278" y="74" fill="#d1fae5" font-size="8" font-weight="bold" text-anchor="middle">Public</text>
                  <text x="278" y="85" fill="#d1fae5" font-size="8" font-weight="bold" text-anchor="middle">Car Park</text>
                  <line x1="235" y1="77" x2="248" y2="77" stroke="#10b981" stroke-width="4"/>
                </svg>
              </div>
            </div>
            <div class="text-[11px] text-slate-400">Source: Cambridge IELTS 13 · Test 1 (Book p. 29) — schematic summary diagram.</div>
          </div>`;

        case 'cam13_t2_wt1':
          return svgGroupedBars(
            'Households in Owned vs Rented Accommodation — England & Wales (%)',
            ['1918', '1939', '1953', '1961', '1971', '1981', '1991', '2001', '2011'],
            [
              { name: 'Owned (%)', values: [23, 32, 32, 42, 50, 59, 68, 69, 64], color: '#38bdf8' },
              { name: 'Rented (%)', values: [77, 68, 68, 58, 50, 41, 32, 31, 36], color: '#f59e0b' }
            ],
            '%',
            'Source: Cambridge IELTS 13 · Test 2 (Book p. 51, approximate values read from chart bars)'
          );

        case 'cam13_t3_wt1':
          return htmlTable(
            'Top 10 Countries — Electricity Production vs Consumption (2014, billion kWh)',
            ['Rank', 'Country', 'Production (bn kWh)', 'Consumption (bn kWh)', 'Net Balance'],
            [
              ['1', 'China', '5,398', '5,322', '+76 (exporter)'],
              ['2', 'United States', '4,099', '3,866', '+233 (exporter)'],
              ['3', 'Russia', '1,057', '1,038', '+19 (exporter)'],
              ['4', 'Japan', '936.2', '856.7', '+79.5 (exporter)'],
              ['5', 'India', '~871*', '698.8', '+172.2 (exporter)'],
              ['6', 'Canada', '618.9', '499.9', '+119 (exporter)'],
              ['7', 'France', '561.2', '462.9', '+98.3 (exporter)'],
              ['8', 'Brazil', '530.7', '455.8', '+74.9 (exporter)'],
              ['9', 'Germany', '526.6', '582.5', '−55.9 (only importer)'],
              ['10', 'Korea, Rep.', '485.1', '449.5', '+35.6 (exporter)']
            ],
            'Source: Cambridge IELTS 13 · Test 3 (Book p. 73; China confirmed p. 130; *India production bar slightly overlaps watermark)'
          );

        case 'cam13_t4_wt1':
          return `<div class="space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-amber-400 mb-2">University Sports Centre — Present</div>
                <svg viewBox="0 0 320 190" class="w-full h-auto" aria-label="Sports Centre Present Floor Plan">
                  <rect x="0" y="0" width="320" height="190" rx="8" fill="#0f172a"/>
                  <!-- Outdoor courts -->
                  <rect x="10" y="20" width="68" height="145" rx="4" fill="#064e3b" stroke="#10b981" stroke-dasharray="4 3"/>
                  <text x="44" y="88" fill="#d1fae5" font-size="8" text-anchor="middle">Outdoor</text>
                  <text x="44" y="100" fill="#d1fae5" font-size="8" text-anchor="middle">Courts</text>
                  <rect x="242" y="20" width="68" height="145" rx="4" fill="#064e3b" stroke="#10b981" stroke-dasharray="4 3"/>
                  <text x="276" y="88" fill="#d1fae5" font-size="8" text-anchor="middle">Outdoor</text>
                  <text x="276" y="100" fill="#d1fae5" font-size="8" text-anchor="middle">Courts</text>
                  <!-- Main building -->
                  <rect x="86" y="20" width="148" height="145" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
                  <rect x="115" y="28" width="90" height="26" rx="3" fill="#334155"/>
                  <text x="160" y="45" fill="#f8fafc" font-size="8" font-weight="bold" text-anchor="middle">Gym</text>
                  <rect x="122" y="68" width="76" height="58" rx="3" fill="#0369a1"/>
                  <text x="160" y="100" fill="#e0f2fe" font-size="8.5" font-weight="bold" text-anchor="middle">25m Pool</text>
                  <rect x="92" y="68" width="24" height="58" rx="2" fill="#475569"/>
                  <text x="104" y="99" fill="#cbd5e1" font-size="6.5" text-anchor="middle" transform="rotate(-90 104 99)">Changing</text>
                  <rect x="204" y="68" width="24" height="58" rx="2" fill="#475569"/>
                  <text x="216" y="99" fill="#cbd5e1" font-size="6.5" text-anchor="middle" transform="rotate(90 216 99)">Seating</text>
                  <rect x="128" y="138" width="64" height="20" rx="2" fill="#78350f"/>
                  <text x="160" y="151" fill="#fef3c7" font-size="7.5" text-anchor="middle">Reception</text>
                  <text x="160" y="180" fill="#94a3b8" font-size="8" text-anchor="middle">Main Entrance ▲</text>
                </svg>
              </div>
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-emerald-400 mb-2">University Sports Centre — Future Plan</div>
                <svg viewBox="0 0 320 190" class="w-full h-auto" aria-label="Sports Centre Future Floor Plan">
                  <rect x="0" y="0" width="320" height="190" rx="8" fill="#0f172a"/>
                  <!-- Full indoor expanded building -->
                  <rect x="10" y="18" width="300" height="148" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                  <!-- West: Leisure Pool + Changing + Sports Shop -->
                  <rect x="18" y="26" width="66" height="80" rx="3" fill="#0284c7"/>
                  <text x="51" y="63" fill="#e0f2fe" font-size="8" font-weight="bold" text-anchor="middle">Leisure</text>
                  <text x="51" y="74" fill="#e0f2fe" font-size="8" font-weight="bold" text-anchor="middle">Pool</text>
                  <rect x="18" y="114" width="30" height="44" rx="2" fill="#475569"/>
                  <text x="33" y="138" fill="#e2e8f0" font-size="5.5" text-anchor="middle" transform="rotate(-90 33 138)">Changing</text>
                  <rect x="54" y="132" width="46" height="26" rx="2" fill="#065f46"/>
                  <text x="77" y="148" fill="#d1fae5" font-size="6.8" text-anchor="middle">Sports Shop</text>
                  <!-- North: Extended Gym -->
                  <rect x="112" y="26" width="128" height="26" rx="3" fill="#334155"/>
                  <text x="176" y="43" fill="#f8fafc" font-size="8" font-weight="bold" text-anchor="middle">Expanded Gym</text>
                  <!-- Central: 25m Pool, Changing, Seating, Reception -->
                  <rect x="122" y="64" width="70" height="56" rx="3" fill="#0369a1"/>
                  <text x="157" y="95" fill="#e0f2fe" font-size="8" font-weight="bold" text-anchor="middle">25m Pool</text>
                  <rect x="92" y="64" width="24" height="56" rx="2" fill="#475569"/>
                  <text x="104" y="94" fill="#cbd5e1" font-size="6" text-anchor="middle" transform="rotate(-90 104 94)">Changing</text>
                  <rect x="198" y="64" width="22" height="56" rx="2" fill="#475569"/>
                  <text x="209" y="94" fill="#cbd5e1" font-size="6" text-anchor="middle" transform="rotate(90 209 94)">Seating</text>
                  <rect x="128" y="132" width="60" height="26" rx="2" fill="#78350f"/>
                  <text x="158" y="148" fill="#fef3c7" font-size="7.2" text-anchor="middle">Reception</text>
                  <!-- East: Sports Hall, 2 Dance Studios, Café, Changing -->
                  <rect x="228" y="64" width="74" height="44" rx="3" fill="#7c2d12"/>
                  <text x="265" y="89" fill="#ffedd5" font-size="7.5" font-weight="bold" text-anchor="middle">Sports Hall</text>
                  <rect x="246" y="26" width="56" height="30" rx="2" fill="#4338ca"/>
                  <text x="274" y="40" fill="#e0e7ff" font-size="6.5" text-anchor="middle">2 Dance</text>
                  <text x="274" y="49" fill="#e0e7ff" font-size="6.5" text-anchor="middle">Studios</text>
                  <rect x="196" y="132" width="42" height="26" rx="2" fill="#92400e"/>
                  <text x="217" y="148" fill="#fef3c7" font-size="7.2" text-anchor="middle">Café</text>
                  <rect x="246" y="114" width="56" height="44" rx="2" fill="#475569"/>
                  <text x="274" y="139" fill="#e2e8f0" font-size="6.8" text-anchor="middle">Changing Rm</text>
                  <text x="160" y="180" fill="#94a3b8" font-size="8" text-anchor="middle">Main Entrance ▲</text>
                </svg>
              </div>
            </div>
            <div class="text-[11px] text-slate-400">Source: Cambridge IELTS 13 · Test 4 (Book p. 94) — schematic redevelopment plans.</div>
          </div>`;

        case 'cam17_t1_wt1':
          return `<div class="space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-amber-400 mb-2">Norbiton Industrial Area — Now</div>
                <svg viewBox="0 0 320 200" class="w-full h-auto" aria-label="Norbiton Industrial Area Now">
                  <rect x="0" y="0" width="320" height="200" rx="8" fill="#0f172a"/>
                  <!-- Farmland north of river -->
                  <rect x="10" y="10" width="300" height="36" rx="4" fill="#14532d" opacity="0.7"/>
                  <text x="160" y="32" fill="#bbf7d0" font-size="9" font-weight="bold" text-anchor="middle">Farmland</text>
                  <!-- River -->
                  <path d="M 10 58 Q 90 48, 160 58 T 310 58" fill="none" stroke="#0284c7" stroke-width="12"/>
                  <text x="48" y="61" fill="#e0f2fe" font-size="7" font-weight="bold">River</text>
                  <!-- Industrial area outline -->
                  <rect x="16" y="76" width="288" height="90" rx="6" fill="#1e293b" stroke="#64748b" stroke-dasharray="4 3"/>
                  <!-- Roads -->
                  <line x1="16" y1="176" x2="304" y2="176" stroke="#94a3b8" stroke-width="6"/>
                  <line x1="150" y1="176" x2="150" y2="112" stroke="#94a3b8" stroke-width="5"/>
                  <line x1="150" y1="112" x2="275" y2="112" stroke="#94a3b8" stroke-width="4"/>
                  <circle cx="150" cy="112" r="9" fill="#0f172a" stroke="#cbd5e1" stroke-width="3"/>
                  <!-- Factories -->
                  <rect x="36" y="88" width="44" height="24" rx="3" fill="#475569"/>
                  <text x="58" y="103" fill="#f8fafc" font-size="6.8" text-anchor="middle">Factory</text>
                  <rect x="88" y="88" width="38" height="24" rx="3" fill="#475569"/>
                  <text x="107" y="103" fill="#f8fafc" font-size="6.8" text-anchor="middle">Factory</text>
                  <rect x="36" y="128" width="48" height="26" rx="3" fill="#475569"/>
                  <text x="60" y="144" fill="#f8fafc" font-size="6.8" text-anchor="middle">Factory</text>
                  <rect x="176" y="84" width="44" height="20" rx="3" fill="#475569"/>
                  <text x="198" y="97" fill="#f8fafc" font-size="6.5" text-anchor="middle">Factory</text>
                  <rect x="230" y="84" width="46" height="20" rx="3" fill="#475569"/>
                  <text x="253" y="97" fill="#f8fafc" font-size="6.5" text-anchor="middle">Factory</text>
                  <rect x="176" y="128" width="48" height="26" rx="3" fill="#475569"/>
                  <text x="200" y="144" fill="#f8fafc" font-size="6.8" text-anchor="middle">Factory</text>
                  <rect x="234" y="128" width="48" height="26" rx="3" fill="#475569"/>
                  <text x="258" y="144" fill="#f8fafc" font-size="6.8" text-anchor="middle">Factory</text>
                  <text x="160" y="193" fill="#94a3b8" font-size="7.5" text-anchor="middle">← To Town (West)   |   Main Road   |   East →</text>
                </svg>
              </div>
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-emerald-400 mb-2">Norbiton — Planned Future Development</div>
                <svg viewBox="0 0 320 200" class="w-full h-auto" aria-label="Norbiton Planned Future Development">
                  <rect x="0" y="0" width="320" height="200" rx="8" fill="#0f172a"/>
                  <!-- Northern housing in former farmland -->
                  <rect x="10" y="10" width="300" height="36" rx="4" fill="#14532d" opacity="0.55"/>
                  <rect x="65" y="16" width="52" height="22" rx="3" fill="#0d9488"/>
                  <text x="91" y="30" fill="#f0fdfa" font-size="7" font-weight="bold" text-anchor="middle">Housing</text>
                  <rect x="180" y="16" width="58" height="22" rx="3" fill="#0d9488"/>
                  <text x="209" y="30" fill="#f0fdfa" font-size="7" font-weight="bold" text-anchor="middle">Housing</text>
                  <!-- River + New Bridge -->
                  <path d="M 10 58 Q 90 48, 160 58 T 310 58" fill="none" stroke="#0284c7" stroke-width="12"/>
                  <rect x="142" y="45" width="16" height="26" fill="#e2e8f0" stroke="#0f172a" stroke-width="1"/>
                  <text x="195" y="61" fill="#bae6fd" font-size="6.5" font-weight="bold">New Bridge</text>
                  <!-- Planned Roads + 2 Roundabouts -->
                  <line x1="16" y1="176" x2="304" y2="176" stroke="#94a3b8" stroke-width="6"/>
                  <line x1="150" y1="176" x2="150" y2="28" stroke="#94a3b8" stroke-width="5"/>
                  <line x1="40" y1="112" x2="280" y2="112" stroke="#94a3b8" stroke-width="4"/>
                  <circle cx="150" cy="112" r="9" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
                  <circle cx="150" cy="176" r="8" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
                  <!-- Housing West -->
                  <rect x="28" y="80" width="44" height="22" rx="3" fill="#0d9488"/>
                  <text x="50" y="94" fill="#f0fdfa" font-size="6.8" text-anchor="middle">Housing</text>
                  <rect x="80" y="80" width="44" height="22" rx="3" fill="#0d9488"/>
                  <text x="102" y="94" fill="#f0fdfa" font-size="6.8" text-anchor="middle">Housing</text>
                  <!-- Shops SW -->
                  <rect x="82" y="130" width="52" height="26" rx="3" fill="#d97706"/>
                  <text x="108" y="146" fill="#fef3c7" font-size="7" font-weight="bold" text-anchor="middle">Shops</text>
                  <!-- Medical Centre SE -->
                  <rect x="166" y="130" width="58" height="26" rx="3" fill="#be123c"/>
                  <text x="195" y="146" fill="#ffe4e6" font-size="6.6" font-weight="bold" text-anchor="middle">Medical Ctr</text>
                  <!-- Housing North-East -->
                  <rect x="172" y="80" width="48" height="22" rx="3" fill="#0d9488"/>
                  <text x="196" y="94" fill="#f0fdfa" font-size="6.8" text-anchor="middle">Housing</text>
                  <!-- Playground & School East -->
                  <rect x="232" y="78" width="60" height="24" rx="3" fill="#15803d"/>
                  <text x="262" y="93" fill="#dcfce7" font-size="6.5" font-weight="bold" text-anchor="middle">Playground</text>
                  <rect x="234" y="128" width="58" height="28" rx="3" fill="#4338ca"/>
                  <text x="263" y="145" fill="#e0e7ff" font-size="7" font-weight="bold" text-anchor="middle">School</text>
                  <text x="160" y="193" fill="#94a3b8" font-size="7.5" text-anchor="middle">← Town   |   2nd Roundabout Added   |   East →</text>
                </svg>
              </div>
            </div>
            <div class="text-[11px] text-slate-400">Source: Cambridge IELTS 17 · Test 1 (Book p. 28) — schematic redevelopment maps.</div>
          </div>`;

        case 'cam17_t2_wt1':
          return `<div class="space-y-3">
            <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60 overflow-x-auto">
              <div class="text-xs font-bold text-sky-400 mb-2">Police Budget 2017–2018: Where the Money Came From (£m)</div>
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-700 text-slate-300">
                    <th class="py-1.5 pr-3">Source</th>
                    <th class="py-1.5 px-3 text-right">2017</th>
                    <th class="py-1.5 px-3 text-right">2018</th>
                    <th class="py-1.5 pl-3 text-right">Change</th>
                  </tr>
                </thead>
                <tbody class="text-slate-200">
                  <tr class="border-b border-slate-800/80"><td class="py-1.5 pr-3">National Government</td><td class="py-1.5 px-3 text-right">£175.5m</td><td class="py-1.5 px-3 text-right">£177.8m</td><td class="py-1.5 pl-3 text-right text-emerald-400">+£2.3m</td></tr>
                  <tr class="border-b border-slate-800/80"><td class="py-1.5 pr-3">Local Taxes</td><td class="py-1.5 px-3 text-right">£91.2m</td><td class="py-1.5 px-3 text-right">£102.3m</td><td class="py-1.5 pl-3 text-right text-emerald-400">+£11.1m</td></tr>
                  <tr class="border-b border-slate-800/80"><td class="py-1.5 pr-3">Other sources (e.g. grants)</td><td class="py-1.5 px-3 text-right">£38.0m</td><td class="py-1.5 px-3 text-right">£38.5m</td><td class="py-1.5 pl-3 text-right text-emerald-400">+£0.5m</td></tr>
                  <tr class="font-bold text-white"><td class="py-1.5 pr-3">Total</td><td class="py-1.5 px-3 text-right">£304.7m</td><td class="py-1.5 px-3 text-right">£318.6m</td><td class="py-1.5 pl-3 text-right text-emerald-400">+£13.9m</td></tr>
                </tbody>
              </table>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-center">
                <div class="text-xs font-bold text-amber-400 mb-1">2017 Spending Distribution</div>
                <svg viewBox="0 0 180 120" class="w-44 mx-auto h-auto" aria-label="2017 Police Spending Pie">
                  <!-- Salaries 75% (270 deg), Tech 8% (28.8 deg), Buildings 17% (61.2 deg) -->
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#3b82f6" stroke-width="28" stroke-dasharray="150.8 201.1" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#f59e0b" stroke-width="28" stroke-dasharray="16.1 201.1" stroke-dashoffset="-150.8" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#10b981" stroke-width="28" stroke-dasharray="34.2 201.1" stroke-dashoffset="-166.9" transform="rotate(-90 60 60)"/>
                  <rect x="110" y="34" width="8" height="8" rx="1" fill="#3b82f6"/><text x="122" y="41" fill="#e2e8f0" font-size="8.5">Salaries 75%</text>
                  <rect x="110" y="54" width="8" height="8" rx="1" fill="#f59e0b"/><text x="122" y="61" fill="#e2e8f0" font-size="8.5">Tech 8%</text>
                  <rect x="110" y="74" width="8" height="8" rx="1" fill="#10b981"/><text x="122" y="81" fill="#e2e8f0" font-size="8.5">Bldg/Trans 17%</text>
                </svg>
              </div>
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-center">
                <div class="text-xs font-bold text-emerald-400 mb-1">2018 Spending Distribution</div>
                <svg viewBox="0 0 180 120" class="w-44 mx-auto h-auto" aria-label="2018 Police Spending Pie">
                  <!-- Salaries 69% (138.7), Tech 14% (28.1), Buildings 17% (34.2) -->
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#3b82f6" stroke-width="28" stroke-dasharray="138.7 201.1" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#f59e0b" stroke-width="28" stroke-dasharray="28.1 201.1" stroke-dashoffset="-138.7" transform="rotate(-90 60 60)"/>
                  <circle cx="60" cy="60" r="32" fill="none" stroke="#10b981" stroke-width="28" stroke-dasharray="34.2 201.1" stroke-dashoffset="-166.8" transform="rotate(-90 60 60)"/>
                  <rect x="110" y="34" width="8" height="8" rx="1" fill="#3b82f6"/><text x="122" y="41" fill="#e2e8f0" font-size="8.5">Salaries 69%</text>
                  <rect x="110" y="54" width="8" height="8" rx="1" fill="#f59e0b"/><text x="122" y="61" fill="#e2e8f0" font-size="8.5">Tech 14%</text>
                  <rect x="110" y="74" width="8" height="8" rx="1" fill="#10b981"/><text x="122" y="81" fill="#e2e8f0" font-size="8.5">Bldg/Trans 17%</text>
                </svg>
              </div>
            </div>
            <div class="text-[11px] text-slate-400">Source: Cambridge IELTS 17 · Test 2 (Book p. 50) — exact table &amp; pie figures.</div>
          </div>`;

        case 'cam17_t3_wt1':
          return `<div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div class="text-xs font-bold text-sky-400 mb-2">Average Weekly Family Spending: 1968 vs 2018 (% of Weekly Income)</div>
            <svg viewBox="0 0 420 235" class="w-full h-auto" aria-label="1968 vs 2018 Weekly Family Spending">
              <rect x="0" y="0" width="420" height="235" rx="8" fill="#0f172a"/>
              <!-- Legend -->
              <rect x="260" y="10" width="10" height="8" rx="1" fill="#f59e0b"/><text x="274" y="17" fill="#e2e8f0" font-size="8.5">1968</text>
              <rect x="315" y="10" width="10" height="8" rx="1" fill="#38bdf8"/><text x="329" y="17" fill="#e2e8f0" font-size="8.5">2018</text>
              <!-- Grid (x=115 to 385 => 270px = 40% => 6.75px per %) -->
              <line x1="115" y1="28" x2="115" y2="210" stroke="#475569" stroke-width="1"/>
              <line x1="182.5" y1="28" x2="182.5" y2="210" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="250" y1="28" x2="250" y2="210" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="317.5" y1="28" x2="317.5" y2="210" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="385" y1="28" x2="385" y2="210" stroke="#1e293b" stroke-dasharray="2 2"/>
              <text x="115" y="224" fill="#94a3b8" font-size="7.5" text-anchor="middle">0%</text>
              <text x="182.5" y="224" fill="#94a3b8" font-size="7.5" text-anchor="middle">10%</text>
              <text x="250" y="224" fill="#94a3b8" font-size="7.5" text-anchor="middle">20%</text>
              <text x="317.5" y="224" fill="#94a3b8" font-size="7.5" text-anchor="middle">30%</text>
              <text x="385" y="224" fill="#94a3b8" font-size="7.5" text-anchor="middle">40%</text>
              <!-- Food: 35 vs 17 -->
              <text x="108" y="42" fill="#e2e8f0" font-size="8" text-anchor="end">Food</text>
              <rect x="115" y="32" width="236.2" height="7" rx="1" fill="#f59e0b"/><text x="355" y="39" fill="#fcd34d" font-size="7">35%</text>
              <rect x="115" y="40" width="114.8" height="7" rx="1" fill="#38bdf8"/><text x="234" y="47" fill="#7dd3fc" font-size="7">17%</text>
              <!-- Housing: 10 vs 19 -->
              <text x="108" y="64" fill="#e2e8f0" font-size="8" text-anchor="end">Housing</text>
              <rect x="115" y="54" width="67.5" height="7" rx="1" fill="#f59e0b"/><text x="186" y="61" fill="#fcd34d" font-size="7">10%</text>
              <rect x="115" y="62" width="128.2" height="7" rx="1" fill="#38bdf8"/><text x="247" y="69" fill="#7dd3fc" font-size="7">19%</text>
              <!-- Fuel & power: 6 vs 4 -->
              <text x="108" y="86" fill="#e2e8f0" font-size="8" text-anchor="end">Fuel &amp; power</text>
              <rect x="115" y="76" width="40.5" height="7" rx="1" fill="#f59e0b"/><text x="159" y="83" fill="#fcd34d" font-size="7">6%</text>
              <rect x="115" y="84" width="27.0" height="7" rx="1" fill="#38bdf8"/><text x="146" y="91" fill="#7dd3fc" font-size="7">4%</text>
              <!-- Clothing & footwear: 10 vs 5 -->
              <text x="108" y="108" fill="#e2e8f0" font-size="8" text-anchor="end">Clothing &amp; footwear</text>
              <rect x="115" y="98" width="67.5" height="7" rx="1" fill="#f59e0b"/><text x="186" y="105" fill="#fcd34d" font-size="7">10%</text>
              <rect x="115" y="106" width="33.8" height="7" rx="1" fill="#38bdf8"/><text x="153" y="113" fill="#7dd3fc" font-size="7">5%</text>
              <!-- Household goods: 8 vs 8 -->
              <text x="108" y="130" fill="#e2e8f0" font-size="8" text-anchor="end">Household goods</text>
              <rect x="115" y="120" width="54.0" height="7" rx="1" fill="#f59e0b"/><text x="173" y="127" fill="#fcd34d" font-size="7">8%</text>
              <rect x="115" y="128" width="54.0" height="7" rx="1" fill="#38bdf8"/><text x="173" y="135" fill="#7dd3fc" font-size="7">8%</text>
              <!-- Personal goods: 8 vs 4 -->
              <text x="108" y="152" fill="#e2e8f0" font-size="8" text-anchor="end">Personal goods</text>
              <rect x="115" y="142" width="54.0" height="7" rx="1" fill="#f59e0b"/><text x="173" y="149" fill="#fcd34d" font-size="7">8%</text>
              <rect x="115" y="150" width="27.0" height="7" rx="1" fill="#38bdf8"/><text x="146" y="157" fill="#7dd3fc" font-size="7">4%</text>
              <!-- Transport: 8 vs 14 -->
              <text x="108" y="174" fill="#e2e8f0" font-size="8" text-anchor="end">Transport</text>
              <rect x="115" y="164" width="54.0" height="7" rx="1" fill="#f59e0b"/><text x="173" y="171" fill="#fcd34d" font-size="7">8%</text>
              <rect x="115" y="172" width="94.5" height="7" rx="1" fill="#38bdf8"/><text x="213" y="179" fill="#7dd3fc" font-size="7">14%</text>
              <!-- Leisure: 9 vs 22 -->
              <text x="108" y="196" fill="#e2e8f0" font-size="8" text-anchor="end">Leisure</text>
              <rect x="115" y="186" width="60.8" height="7" rx="1" fill="#f59e0b"/><text x="180" y="193" fill="#fcd34d" font-size="7">9%</text>
              <rect x="115" y="194" width="148.5" height="7" rx="1" fill="#38bdf8"/><text x="267" y="201" fill="#7dd3fc" font-size="7">22%</text>
            </svg>
            <div class="text-[11px] text-slate-400 mt-1">Source: Cambridge IELTS 17 · Test 3 (Book p. 72) — approx. % values read from bars.</div>
          </div>`;

        case 'cam17_t4_wt1':
          return `<div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div class="text-xs font-bold text-sky-400 mb-2">Number of Shop Closures and Openings (2011–2018)</div>
            <svg viewBox="0 0 420 205" class="w-full h-auto" aria-label="Shop Closures and Openings 2011-2018">
              <rect x="0" y="0" width="420" height="205" rx="8" fill="#0f172a"/>
              <!-- Legend -->
              <line x1="220" y1="15" x2="238" y2="15" stroke="#f43f5e" stroke-width="2.5"/><text x="242" y="18" fill="#fda4af" font-size="8">Closures</text>
              <line x1="295" y1="15" x2="313" y2="15" stroke="#38bdf8" stroke-width="2.5"/><text x="317" y="18" fill="#7dd3fc" font-size="8">Openings</text>
              <!-- Y scale: 0->172, 9000->28 (144px / 9000 = 0.016 px/unit) -->
              <line x1="48" y1="172" x2="398" y2="172" stroke="#475569" stroke-width="1"/>
              <line x1="48" y1="140" x2="398" y2="140" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="48" y1="108" x2="398" y2="108" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="48" y1="76" x2="398" y2="76" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="48" y1="44" x2="398" y2="44" stroke="#1e293b" stroke-dasharray="2 2"/>
              <text x="42" y="175" fill="#94a3b8" font-size="7.5" text-anchor="end">0</text>
              <text x="42" y="143" fill="#94a3b8" font-size="7.5" text-anchor="end">2,000</text>
              <text x="42" y="111" fill="#94a3b8" font-size="7.5" text-anchor="end">4,000</text>
              <text x="42" y="79" fill="#94a3b8" font-size="7.5" text-anchor="end">6,000</text>
              <text x="42" y="47" fill="#94a3b8" font-size="7.5" text-anchor="end">8,000</text>
              <!-- X positions: 2011=65, 2012=110, 2013=155, 2014=200, 2015=245, 2016=290, 2017=335, 2018=380 -->
              <text x="65" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2011</text>
              <text x="110" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2012</text>
              <text x="155" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2013</text>
              <text x="200" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2014</text>
              <text x="245" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2015</text>
              <text x="290" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2016</text>
              <text x="335" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2017</text>
              <text x="380" y="187" fill="#cbd5e1" font-size="7.5" text-anchor="middle">2018</text>
              <!-- Closures: 6400->69.6, 5900->77.6, 7200->56.8, 6500->68, 600->162.4, 5200->88.8, 5000->92, 5200->88.8 -->
              <polyline fill="none" stroke="#f43f5e" stroke-width="2.5" points="65,69.6 110,77.6 155,56.8 200,68 245,162.4 290,88.8 335,92 380,88.8"/>
              <circle cx="65" cy="69.6" r="3" fill="#f43f5e"/><circle cx="110" cy="77.6" r="3" fill="#f43f5e"/>
              <circle cx="155" cy="56.8" r="3" fill="#f43f5e"/><circle cx="200" cy="68" r="3" fill="#f43f5e"/>
              <circle cx="245" cy="162.4" r="3" fill="#f43f5e"/><circle cx="290" cy="88.8" r="3" fill="#f43f5e"/>
              <circle cx="335" cy="92" r="3" fill="#f43f5e"/><circle cx="380" cy="88.8" r="3" fill="#f43f5e"/>
              <text x="155" y="50" fill="#fda4af" font-size="6.8" text-anchor="middle">~7.2k</text>
              <text x="245" y="156" fill="#fda4af" font-size="6.8" text-anchor="middle">~0.6k</text>
              <text x="380" y="82" fill="#fda4af" font-size="6.8" text-anchor="middle">~5.2k</text>
              <!-- Openings: 8500->36, 3900->109.6, 5000->92, 6200->72.8, 4000->108, 4000->108, 4200->104.8, 3000->124 -->
              <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="65,36 110,109.6 155,92 200,72.8 245,108 290,108 335,104.8 380,124"/>
              <circle cx="65" cy="36" r="3" fill="#38bdf8"/><circle cx="110" cy="109.6" r="3" fill="#38bdf8"/>
              <circle cx="155" cy="92" r="3" fill="#38bdf8"/><circle cx="200" cy="72.8" r="3" fill="#38bdf8"/>
              <circle cx="245" cy="108" r="3" fill="#38bdf8"/><circle cx="290" cy="108" r="3" fill="#38bdf8"/>
              <circle cx="335" cy="104.8" r="3" fill="#38bdf8"/><circle cx="380" cy="124" r="3" fill="#38bdf8"/>
              <text x="65" y="30" fill="#7dd3fc" font-size="6.8" text-anchor="middle">~8.5k</text>
              <text x="110" y="121" fill="#7dd3fc" font-size="6.8" text-anchor="middle">~3.9k</text>
              <text x="380" y="135" fill="#7dd3fc" font-size="6.8" text-anchor="middle">~3.0k</text>
            </svg>
            <div class="text-[11px] text-slate-400 mt-1">Source: Cambridge IELTS 17 · Test 4 (Book p. 93) — approx. values read from graph.</div>
          </div>`;

        case 'cam18_t1_wt1':
          return `<div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div class="text-xs font-bold text-sky-400 mb-2">Percentage of Population Living in Cities: 4 Asian Countries (1970–2040)</div>
            <svg viewBox="0 0 430 210" class="w-full h-auto" aria-label="Urban Population Percentage 1970-2040">
              <rect x="0" y="0" width="430" height="210" rx="8" fill="#0f172a"/>
              <!-- Legend -->
              <line x1="60" y1="14" x2="76" y2="14" stroke="#38bdf8" stroke-width="2.2"/><text x="80" y="17" fill="#7dd3fc" font-size="7.5">Malaysia</text>
              <line x1="140" y1="14" x2="156" y2="14" stroke="#f59e0b" stroke-width="2.2"/><text x="160" y="17" fill="#fcd34d" font-size="7.5">Philippines</text>
              <line x1="230" y1="14" x2="246" y2="14" stroke="#10b981" stroke-width="2.2"/><text x="250" y="17" fill="#6ee7b7" font-size="7.5">Indonesia</text>
              <line x1="315" y1="14" x2="331" y2="14" stroke="#f43f5e" stroke-width="2.2"/><text x="335" y="17" fill="#fda4af" font-size="7.5">Thailand</text>
              <!-- Y scale: 0->178, 90->34 (144px / 90 = 1.6 px/%) -->
              <line x1="42" y1="178" x2="408" y2="178" stroke="#475569" stroke-width="1"/>
              <line x1="42" y1="146" x2="408" y2="146" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="114" x2="408" y2="114" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="82" x2="408" y2="82" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="50" x2="408" y2="50" stroke="#1e293b" stroke-dasharray="2 2"/>
              <text x="36" y="181" fill="#94a3b8" font-size="7.5" text-anchor="end">0%</text>
              <text x="36" y="149" fill="#94a3b8" font-size="7.5" text-anchor="end">20%</text>
              <text x="36" y="117" fill="#94a3b8" font-size="7.5" text-anchor="end">40%</text>
              <text x="36" y="85" fill="#94a3b8" font-size="7.5" text-anchor="end">60%</text>
              <text x="36" y="53" fill="#94a3b8" font-size="7.5" text-anchor="end">80%</text>
              <!-- X: 1970=55, 1980=104, 1990=153, 2000=202, 2010=251, 2020=300, 2030=349, 2040=398 -->
              <text x="55" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">1970</text>
              <text x="104" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">1980</text>
              <text x="153" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">1990</text>
              <text x="202" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">2000</text>
              <text x="251" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">2010</text>
              <text x="300" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">2020</text>
              <text x="349" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">2030</text>
              <text x="398" y="193" fill="#cbd5e1" font-size="7.2" text-anchor="middle">2040</text>
              <!-- Malaysia: 30,40,45,60,71,76,81,83 -->
              <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" points="55,130 104,114 153,106 202,82 251,64.4 300,56.4 349,48.4 398,45.2"/>
              <text x="398" y="39" fill="#7dd3fc" font-size="6.8" text-anchor="middle">~83%</text>
              <!-- Indonesia: 14,17,25,30,43,53,61,64 -->
              <polyline fill="none" stroke="#10b981" stroke-width="2.2" points="55,155.6 104,150.8 153,138 202,130 251,109.2 300,93.2 349,80.4 398,75.6"/>
              <text x="398" y="70" fill="#6ee7b7" font-size="6.8" text-anchor="middle">~64%</text>
              <!-- Philippines: 31,34,48,46,42,45,51,56 -->
              <polyline fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="4 2" points="55,128.4 104,123.6 153,101.2 202,104.4 251,110.8 300,106 349,96.4 398,88.4"/>
              <text x="398" y="84" fill="#fcd34d" font-size="6.8" text-anchor="middle">~56%</text>
              <!-- Thailand: 18,23,30,30,32,33,41,50 -->
              <polyline fill="none" stroke="#f43f5e" stroke-width="2.2" stroke-dasharray="2 2" points="55,149.2 104,141.2 153,130 202,130 251,126.8 300,125.2 349,112.4 398,98"/>
              <text x="398" y="109" fill="#fda4af" font-size="6.8" text-anchor="middle">~50%</text>
            </svg>
            <div class="text-[11px] text-slate-400 mt-1">Source: Cambridge IELTS 18 · Test 1 (Book p. 29) — approx. % read from graph (2030–2040 projections).</div>
          </div>`;

        case 'cam18_t2_wt1':
          return `<div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div class="text-xs font-bold text-sky-400 mb-2">US Households (in Millions) by Annual Income (2007, 2011, 2015)</div>
            <svg viewBox="0 0 430 215" class="w-full h-auto" aria-label="US Households by Annual Income 2007-2015">
              <rect x="0" y="0" width="430" height="215" rx="8" fill="#0f172a"/>
              <!-- Legend -->
              <rect x="18" y="10" width="8" height="8" rx="1" fill="#475569"/><text x="29" y="17" fill="#cbd5e1" font-size="6.8">&lt;$25k</text>
              <rect x="65" y="10" width="8" height="8" rx="1" fill="#e2e8f0"/><text x="76" y="17" fill="#e2e8f0" font-size="6.8">$25k–$49k</text>
              <rect x="135" y="10" width="8" height="8" rx="1" fill="#38bdf8"/><text x="146" y="17" fill="#7dd3fc" font-size="6.8">$50k–$74k</text>
              <rect x="206" y="10" width="8" height="8" rx="1" fill="#f59e0b"/><text x="217" y="17" fill="#fcd34d" font-size="6.8">$75k–$99k</text>
              <rect x="278" y="10" width="8" height="8" rx="1" fill="#10b981"/><text x="289" y="17" fill="#6ee7b7" font-size="6.8">$100k+</text>
              <!-- Y scale: 0->178, 35->38 (140px / 35 = 4px per million) -->
              <line x1="42" y1="178" x2="408" y2="178" stroke="#475569" stroke-width="1"/>
              <line x1="42" y1="138" x2="408" y2="138" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="98" x2="408" y2="98" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="58" x2="408" y2="58" stroke="#1e293b" stroke-dasharray="2 2"/>
              <text x="36" y="181" fill="#94a3b8" font-size="7.5" text-anchor="end">0</text>
              <text x="36" y="141" fill="#94a3b8" font-size="7.5" text-anchor="end">10m</text>
              <text x="36" y="101" fill="#94a3b8" font-size="7.5" text-anchor="end">20m</text>
              <text x="36" y="61" fill="#94a3b8" font-size="7.5" text-anchor="end">30m</text>
              <!-- 2007: 25, 27, 21, 14, 29 -->
              <rect x="60" y="78" width="16" height="100" fill="#475569"/>
              <rect x="78" y="70" width="16" height="108" fill="#e2e8f0"/>
              <rect x="96" y="94" width="16" height="84" fill="#38bdf8"/>
              <rect x="114" y="122" width="16" height="56" fill="#f59e0b"/>
              <rect x="132" y="62" width="16" height="116" fill="#10b981"/>
              <text x="104" y="195" fill="#e2e8f0" font-size="8.5" font-weight="bold" text-anchor="middle">2007</text>
              <!-- 2011: 29, 30, 21, 14, 28 -->
              <rect x="180" y="62" width="16" height="116" fill="#475569"/>
              <rect x="198" y="58" width="16" height="120" fill="#e2e8f0"/>
              <rect x="216" y="94" width="16" height="84" fill="#38bdf8"/>
              <rect x="234" y="122" width="16" height="56" fill="#f59e0b"/>
              <rect x="252" y="66" width="16" height="112" fill="#10b981"/>
              <text x="224" y="195" fill="#e2e8f0" font-size="8.5" font-weight="bold" text-anchor="middle">2011</text>
              <!-- 2015: 28, 29, 21, 15, 33 -->
              <rect x="300" y="66" width="16" height="112" fill="#475569"/>
              <rect x="318" y="62" width="16" height="116" fill="#e2e8f0"/>
              <rect x="336" y="94" width="16" height="84" fill="#38bdf8"/>
              <rect x="354" y="118" width="16" height="60" fill="#f59e0b"/>
              <rect x="372" y="46" width="16" height="132" fill="#10b981"/>
              <text x="380" y="41" fill="#6ee7b7" font-size="6.8" text-anchor="middle">~33m</text>
              <text x="344" y="195" fill="#e2e8f0" font-size="8.5" font-weight="bold" text-anchor="middle">2015</text>
            </svg>
            <div class="text-[11px] text-slate-400 mt-1">Source: Cambridge IELTS 18 · Test 2 (Book p. 52) — approx. values read from bars.</div>
          </div>`;

        case 'cam18_t3_wt1':
          return `<div class="space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-amber-400 mb-2">Central Library — 20 Years Ago</div>
                <svg viewBox="0 0 320 190" class="w-full h-auto" aria-label="Central Library 20 Years Ago">
                  <rect x="0" y="0" width="320" height="190" rx="8" fill="#0f172a"/>
                  <rect x="12" y="14" width="296" height="154" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
                  <!-- NW: CDs, videos, games -->
                  <rect x="18" y="20" width="96" height="40" rx="2" fill="#334155"/><text x="66" y="37" fill="#e2e8f0" font-size="6.8" text-anchor="middle">CDs, videos,</text><text x="66" y="48" fill="#e2e8f0" font-size="6.8" text-anchor="middle">computer games</text>
                  <!-- W: Adult fiction -->
                  <rect x="18" y="64" width="96" height="48" rx="2" fill="#0f766e"/><text x="66" y="91" fill="#f0fdfa" font-size="7" text-anchor="middle">Adult fiction books</text>
                  <!-- SW: Reading room -->
                  <rect x="18" y="118" width="102" height="44" rx="2" fill="#475569"/><text x="69" y="137" fill="#f8fafc" font-size="7" text-anchor="middle">Reading room</text><text x="69" y="148" fill="#cbd5e1" font-size="6" text-anchor="middle">(newspapers/mags)</text>
                  <!-- Center: Tables & chairs -->
                  <circle cx="160" cy="68" r="14" fill="none" stroke="#94a3b8" stroke-dasharray="2 2"/>
                  <circle cx="160" cy="108" r="14" fill="none" stroke="#94a3b8" stroke-dasharray="2 2"/>
                  <text x="160" y="140" fill="#cbd5e1" font-size="6.8" text-anchor="middle">Tables &amp; chairs</text>
                  <!-- NE: Children's books -->
                  <rect x="206" y="20" width="96" height="40" rx="2" fill="#1d4ed8"/><text x="254" y="43" fill="#dbeafe" font-size="7" text-anchor="middle">Children's books</text>
                  <!-- E: Adult non-fiction -->
                  <rect x="206" y="64" width="96" height="48" rx="2" fill="#0369a1"/><text x="254" y="91" fill="#e0f2fe" font-size="7" text-anchor="middle">Adult non-fiction</text>
                  <!-- SE: Enquiry desk -->
                  <rect x="200" y="118" width="102" height="44" rx="2" fill="#92400e"/><text x="251" y="138" fill="#fef3c7" font-size="7" text-anchor="middle">Enquiry desk</text><text x="251" y="149" fill="#fde68a" font-size="5.8" text-anchor="middle">(tickets, returns)</text>
                  <text x="160" y="180" fill="#94a3b8" font-size="7.5" text-anchor="middle">Entrance ▲</text>
                </svg>
              </div>
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
                <div class="text-xs font-bold text-emerald-400 mb-2">Central Library — Today</div>
                <svg viewBox="0 0 320 190" class="w-full h-auto" aria-label="Central Library Today">
                  <rect x="0" y="0" width="320" height="190" rx="8" fill="#0f172a"/>
                  <rect x="12" y="14" width="296" height="154" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
                  <!-- NW: Storytelling + Sofas + Children's fiction -->
                  <rect x="18" y="20" width="102" height="58" rx="2" fill="#1d4ed8"/><text x="69" y="37" fill="#dbeafe" font-size="6.8" text-anchor="middle">Storytelling + Sofas</text><text x="69" y="55" fill="#93c5fd" font-size="6.5" text-anchor="middle">Children's fiction</text>
                  <!-- W: All reference books -->
                  <rect x="18" y="82" width="102" height="32" rx="2" fill="#0369a1"/><text x="69" y="101" fill="#e0f2fe" font-size="6.8" text-anchor="middle">All reference books</text>
                  <!-- SW: Computer room -->
                  <rect x="18" y="120" width="102" height="42" rx="2" fill="#4338ca"/><text x="69" y="144" fill="#e0e7ff" font-size="7" font-weight="bold" text-anchor="middle">Computer room</text>
                  <!-- Center: Open space -->
                  <text x="160" y="96" fill="#64748b" font-size="7" text-anchor="middle">Open</text>
                  <text x="160" y="106" fill="#64748b" font-size="7" text-anchor="middle">Space</text>
                  <!-- NE: Lecture room -->
                  <rect x="200" y="20" width="102" height="40" rx="2" fill="#7c2d12"/><text x="251" y="43" fill="#ffedd5" font-size="7" font-weight="bold" text-anchor="middle">Lecture room</text>
                  <!-- E: Adult fiction + Info desk + Self-service -->
                  <rect x="200" y="64" width="102" height="50" rx="2" fill="#0f766e"/>
                  <text x="251" y="79" fill="#f0fdfa" font-size="6.6" text-anchor="middle">Adult fiction books</text>
                  <rect x="214" y="85" width="74" height="12" rx="2" fill="#0f172a"/><text x="251" y="93.5" fill="#99f6e4" font-size="5.6" text-anchor="middle">Info Desk</text>
                  <text x="251" y="109" fill="#ccfbf1" font-size="5.8" text-anchor="middle">[Self-service machines]</text>
                  <!-- SE: Café -->
                  <rect x="200" y="120" width="102" height="42" rx="2" fill="#d97706"/><text x="251" y="144" fill="#fef3c7" font-size="7.5" font-weight="bold" text-anchor="middle">Café</text>
                  <text x="160" y="180" fill="#94a3b8" font-size="7.5" text-anchor="middle">Entrance ▲</text>
                </svg>
              </div>
            </div>
            <div class="text-[11px] text-slate-400">Source: Cambridge IELTS 18 · Test 3 (Book p. 75) — schematic floor plans.</div>
          </div>`;

        case 'cam18_t4_wt1':
          return `<div class="p-3 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div class="text-xs font-bold text-sky-400 mb-2">Average Monthly % Change in Metal Prices (2014)</div>
            <svg viewBox="0 0 430 215" class="w-full h-auto" aria-label="Monthly Price Change of Copper, Nickel and Zinc 2014">
              <rect x="0" y="0" width="430" height="215" rx="8" fill="#0f172a"/>
              <!-- Legend -->
              <line x1="120" y1="14" x2="138" y2="14" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="3 2"/><text x="142" y="17" fill="#7dd3fc" font-size="7.5">Copper</text>
              <line x1="195" y1="14" x2="213" y2="14" stroke="#f43f5e" stroke-width="2.2"/><text x="217" y="17" fill="#fda4af" font-size="7.5">Nickel</text>
              <line x1="265" y1="14" x2="283" y2="14" stroke="#10b981" stroke-width="2.2"/><text x="287" y="17" fill="#6ee7b7" font-size="7.5">Zinc</text>
              <!-- Y scale: +7->30, 0->128, -4->184 (14px per %) -->
              <line x1="42" y1="128" x2="412" y2="128" stroke="#64748b" stroke-width="1.2"/>
              <line x1="42" y1="44" x2="412" y2="44" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="72" x2="412" y2="72" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="100" x2="412" y2="100" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="156" x2="412" y2="156" stroke="#1e293b" stroke-dasharray="2 2"/>
              <line x1="42" y1="184" x2="412" y2="184" stroke="#1e293b" stroke-dasharray="2 2"/>
              <text x="36" y="47" fill="#94a3b8" font-size="7" text-anchor="end">+6%</text>
              <text x="36" y="75" fill="#94a3b8" font-size="7" text-anchor="end">+4%</text>
              <text x="36" y="103" fill="#94a3b8" font-size="7" text-anchor="end">+2%</text>
              <text x="36" y="131" fill="#e2e8f0" font-size="7" text-anchor="end">0%</text>
              <text x="36" y="159" fill="#94a3b8" font-size="7" text-anchor="end">-2%</text>
              <text x="36" y="187" fill="#94a3b8" font-size="7" text-anchor="end">-4%</text>
              <!-- X: Jan=55 step 31.5 -->
              <text x="55" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">J</text>
              <text x="86.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">F</text>
              <text x="118" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">M</text>
              <text x="149.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">A</text>
              <text x="181" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">M</text>
              <text x="212.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">J</text>
              <text x="244" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">J</text>
              <text x="275.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">A</text>
              <text x="307" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">S</text>
              <text x="338.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">O</text>
              <text x="370" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">N</text>
              <text x="401.5" y="202" fill="#cbd5e1" font-size="7" text-anchor="middle">D</text>
              <!-- Nickel: 6,4,1,1,0.5,-3,-1,-1,-1,-2,1,1 -->
              <polyline fill="none" stroke="#f43f5e" stroke-width="2.2" points="55,44 86.5,72 118,114 149.5,114 181,121 212.5,170 244,142 275.5,142 307,142 338.5,156 370,114 401.5,114"/>
              <text x="55" y="38" fill="#fda4af" font-size="6.5" text-anchor="middle">+6%</text>
              <text x="212.5" y="180" fill="#fda4af" font-size="6.5" text-anchor="middle">-3%</text>
              <!-- Zinc: 1,3,2,1.5,1,-1,-0.5,-0.5,-0.5,-1,1.5,2 -->
              <polyline fill="none" stroke="#10b981" stroke-width="2.2" points="55,114 86.5,86 118,100 149.5,107 181,114 212.5,142 244,135 275.5,135 307,135 338.5,142 370,107 401.5,100"/>
              <text x="86.5" y="80" fill="#6ee7b7" font-size="6.5" text-anchor="middle">+3%</text>
              <text x="401.5" y="94" fill="#6ee7b7" font-size="6.5" text-anchor="middle">+2%</text>
              <!-- Copper: 2,1,0.5,0.5,-0.5,-0.5,1,1,1,0.5,0.5,1.5 -->
              <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="3 2" points="55,100 86.5,114 118,121 149.5,121 181,135 212.5,135 244,114 275.5,114 307,114 338.5,121 370,121 401.5,107"/>
            </svg>
            <div class="text-[11px] text-slate-400 mt-1">Source: Cambridge IELTS 18 · Test 4 (Book p. 96) — monthly % change vs previous month.</div>
          </div>`;











        default:
          if (examObj && /GT Letter/i.test(examObj.type || '')) {
            return htmlGtLetterCard(examObj.topic || 'General Training Letter', examObj.prompt || '');
          }
          return '';
      }
    }

    // ---------- LIVE PROMPT-TO-CHART AUTO-PARSER (FOR ANY CUSTOM PROMPT) ----------
    function parsePromptPairs(text) {
      const pairs = [];
      const re = /([A-Za-z][A-Za-z0-9 &\/'\-]{1,30}?)\s*(?::|\s)\s*(\d+(?:\.\d+)?)\s*(%|km²|km|million|billion|units|m³|g)?/g;
      let m;
      const seen = new Set();
      while ((m = re.exec(text)) !== null) {
        const label = m[1].trim().replace(/^(and|or|with|by|in|for|of|the|a|an)\s+/i, '').trim();
        const val = parseFloat(m[2]);
        const unit = m[3] || '';
        if (!label || label.length < 2 || isNaN(val)) continue;
        if (/^(19|20)\d{2}$/.test(String(Math.round(val))) && !unit) continue; // skip bare years
        if (/^(at least|words|minutes|task|test|cam|band)$/i.test(label)) continue;
        const key = label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        pairs.push({ l: label.slice(0, 24), v: val, u: unit });
        if (pairs.length >= 10) break;
      }
      return pairs;
    }

    function renderAutoChartFromPrompt(promptText, mode) {
      const pairs = parsePromptPairs(promptText || '');
      if (pairs.length < 2) {
        return `<div class="rounded-xl bg-[#0b1120] border border-slate-800 p-3 text-xs text-slate-300">
          Chưa tìm thấy chuỗi số liệu cụ thể trong đề (ví dụ: <code class="text-teal-300">Interest 40%, Employer 35%, Taxpayer 25%</code>). Hãy chọn 1 đề Task 1 có sẵn ở trên, dán số liệu vào đề bài, hoặc tải ảnh biểu đồ bên dưới.
        </div>`;
      }
      const unit = pairs[0].u || (pairs.every((p) => p.v <= 100) ? '%' : '');
      const effectiveMode = mode && mode !== 'auto'
        ? mode
        : (/pie/i.test(promptText) ? 'pie' : (/line|trend|between\s+\d{4}/i.test(promptText) ? 'line' : (/table/i.test(promptText) ? 'table' : 'bar')));
      if (effectiveMode === 'pie') return svgPie('Auto-Generated Pie Chart from Prompt', pairs, unit);
      if (effectiveMode === 'line') return svgLine({ title: 'Auto-Generated Line Graph from Prompt', unit, x: pairs.map((p) => p.l), series: [{ n: 'Value', v: pairs.map((p) => p.v) }] });
      if (effectiveMode === 'table') return htmlTable('Auto-Generated Data Table from Prompt', ['Category', `Value ${unit ? '(' + unit + ')' : ''}`], pairs.map((p) => [p.l, `${p.v}${unit}`]));
      return svgHBar({ title: 'Auto-Generated Bar Chart from Prompt', unit, items: pairs });
    }

    // ---------- WRAP EXISTING renderWt1VisualForExam ----------
    const origRender = window.renderWt1VisualForExam;
    window.renderWt1VisualForExam = function (examId, fallbackObj) {
      const existing = typeof origRender === 'function' ? origRender(examId) : '';
      if (existing) return existing;
      const obj = fallbackObj || (typeof PAST_WT1_EXAMS !== 'undefined' ? PAST_WT1_EXAMS.find((x) => x.id === examId) : null);
      const camHtml = renderCamWt1Visual(examId, obj);
      if (camHtml) return camHtml;
      if (obj && obj.prompt) return renderAutoChartFromPrompt(obj.prompt, 'auto');
      return '';
    };
    window._bfRenderAutoChartFromPrompt = renderAutoChartFromPrompt;

    // ---------- WIRE LIVE UI ENHANCEMENTS ----------
    function initV94ChartControls() {
      // 1. Update dropdown counts dynamically (fixes stale "(18 đề)" label)
      const wt1Sel = document.getElementById('wt1PastExamSelect');
      if (wt1Sel && wt1Sel.options && wt1Sel.options.length > 1) {
        const cnt = wt1Sel.options.length - 1;
        wt1Sel.options[0].textContent = `— Chọn đề IELTS Writing Task 1 (${cnt} đề · gồm Cambridge 1–9) —`;
      }
      const wt2Sel = document.getElementById('wt2PastExamSelect');
      if (wt2Sel && wt2Sel.options && wt2Sel.options.length > 1) {
        const cnt = wt2Sel.options.length - 1;
        wt2Sel.options[0].textContent = `— Chọn đề IELTS Writing Task 2 (${cnt} đề · gồm Cambridge 1–9) —`;
      }

      // 2. Add "📊 Vẽ biểu đồ từ đề bài" button + chart mode switcher next to wt1PromptInput
      const wt1Prompt = document.getElementById('wt1PromptInput');
      if (wt1Prompt && !document.getElementById('wt1AutoDrawBtn')) {
        const bar = document.createElement('div');
        bar.className = 'flex flex-wrap items-center justify-between gap-2 mt-2';
        bar.innerHTML = `
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="wt1AutoDrawBtn" class="px-2.5 py-1 rounded-lg bg-indigo-600/85 hover:bg-indigo-500 text-white text-[11px] font-bold transition">📊 Vẽ biểu đồ từ đề bài</button>
            <span class="text-[10px] text-slate-400">Kiểu vẽ nhanh:</span>
            <button type="button" data-wt1-mode="bar" class="wt1-mode-btn px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-semibold">Bar</button>
            <button type="button" data-wt1-mode="pie" class="wt1-mode-btn px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-semibold">Pie</button>
            <button type="button" data-wt1-mode="line" class="wt1-mode-btn px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-semibold">Line</button>
            <button type="button" data-wt1-mode="table" class="wt1-mode-btn px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-semibold">Table</button>
          </div>`;
        wt1Prompt.parentNode.appendChild(bar);

        const drawFromPrompt = (mode) => {
          const text = wt1Prompt.value.trim();
          if (!text) return;
          // If prompt matches a known PAST_WT1_EXAMS entry and mode is 'auto', render its official chart!
          const matched = (typeof PAST_WT1_EXAMS !== 'undefined')
            ? PAST_WT1_EXAMS.find((e) => text.slice(0, 60).toLowerCase() === (e.prompt || '').slice(0, 60).toLowerCase())
            : null;
          if (matched && (!mode || mode === 'auto')) {
            if (typeof window.showWt1Visual === 'function') window.showWt1Visual(matched);
            return;
          }
          const stage = document.getElementById('wt1VisualStage');
          const body = document.getElementById('wt1VisualBody');
          const badge = document.getElementById('wt1VisualTypeBadge');
          const title = document.getElementById('wt1VisualTitle');
          if (!stage || !body) return;
          const html = renderAutoChartFromPrompt(text, mode || 'auto');
          stage.classList.remove('hidden');
          body.classList.remove('hidden');
          body.innerHTML = html;
          if (badge) badge.textContent = (mode && mode !== 'auto') ? mode.toUpperCase() : 'AUTO CHART';
          if (title) title.textContent = matched ? `[${matched.year}] ${matched.topic}` : 'Biểu đồ dựng tự động từ đề bài';
          window._bfActiveWt1VisualHtml = html;
        };

        document.getElementById('wt1AutoDrawBtn').addEventListener('click', () => drawFromPrompt('auto'));
        bar.querySelectorAll('.wt1-mode-btn').forEach((btn) => {
          btn.addEventListener('click', () => drawFromPrompt(btn.getAttribute('data-wt1-mode')));
        });
      }

      // 3. Smart Task 1-in-Task 2 Detector Banner (prevents pasting Task 1 chart prompts into Task 2!)
      const wt2Prompt = document.getElementById('wt2PromptInput');
      if (wt2Prompt && !document.getElementById('wt2Task1GuardBanner')) {
        const guard = document.createElement('div');
        guard.id = 'wt2Task1GuardBanner';
        guard.className = 'hidden mt-2 rounded-xl bg-amber-500/15 border border-amber-400/40 p-2.5 flex flex-wrap items-center justify-between gap-2';
        guard.innerHTML = `
          <span class="text-xs text-amber-200 font-semibold">📊 Phát hiện đề <strong>Writing Task 1 (có biểu đồ)</strong> đang nằm trong khung Task 2!</span>
          <button type="button" id="wt2MoveToWt1Btn" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition">Chuyển sang Task 1 & Vẽ biểu đồ →</button>`;
        wt2Prompt.parentNode.appendChild(guard);

        const checkWt2ForTask1 = () => {
          const val = wt2Prompt.value || '';
          const looksLikeTask1 = /\b(the\s+(?:bar\s+|pie\s+|line\s+)?(?:chart|charts|graph|graphs|table|tables|diagram|diagrams|map|maps)\s+below\s+show|write\s+at\s+least\s+150\s+words|summarise\s+the\s+information)\b/i.test(val);
          guard.classList.toggle('hidden', !looksLikeTask1);
        };
        wt2Prompt.addEventListener('input', checkWt2ForTask1);
        checkWt2ForTask1();

        document.getElementById('wt2MoveToWt1Btn').addEventListener('click', () => {
          const val = wt2Prompt.value.trim();
          const wt1Input = document.getElementById('wt1PromptInput');
          if (wt1Input && val) {
            wt1Input.value = val;
            wt2Prompt.value = '';
            guard.classList.add('hidden');
            // Click Task 1 tab if present
            const t1Tab = document.querySelector('[data-writing-tab="task1"], #writingTabTask1, #tabWt1');
            if (t1Tab) t1Tab.click();
            document.getElementById('wt1AutoDrawBtn')?.click();
            document.getElementById('wt1VisualStage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(initV94ChartControls, 120));
    } else {
      setTimeout(initV94ChartControls, 120);
    }
  })();
