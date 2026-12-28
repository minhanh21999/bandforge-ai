(function () {
    const COLORS = ['#34d399', '#60a5fa', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c'];

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    // ---------- 1. LINE GRAPH SVG BUILDER ----------
    function renderLineGraph(cfg) {
      const W = 680, H = 310;
      const padL = 56, padR = 26, padT = 32, padB = 46;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const xs = cfg.xLabels;
      const xStep = plotW / Math.max(1, xs.length - 1);
      const yMax = cfg.yMax;
      const yTicks = cfg.yTicks || 5;

      let grid = '';
      for (let i = 0; i <= yTicks; i++) {
        const val = (yMax / yTicks) * i;
        const y = padT + plotH - (val / yMax) * plotH;
        const lbl = cfg.yFormat ? cfg.yFormat(val) : `${Math.round(val)}`;
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="4 4" stroke-width="1"/>`;
        grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" fill="#94a3b8" font-size="11" text-anchor="end" font-family="ui-sans-serif,system-ui">${esc(lbl)}</text>`;
      }
      xs.forEach((xl, idx) => {
        const x = padL + idx * xStep;
        grid += `<text x="${x.toFixed(1)}" y="${H - 18}" fill="#94a3b8" font-size="11" text-anchor="middle" font-family="ui-sans-serif,system-ui">${esc(xl)}</text>`;
      });

      let linesSvg = '';
      let legendHtml = '';
      cfg.series.forEach((s, si) => {
        const col = s.color || COLORS[si % COLORS.length];
        const pts = s.values.map((v, i) => {
          const x = padL + i * xStep;
          const y = padT + plotH - (v / yMax) * plotH;
          return { x, y, v };
        });
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        linesSvg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
        pts.forEach((p, i) => {
          linesSvg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#070d19" stroke="${col}" stroke-width="2.2"/>`;
          const showLbl = i === 0 || i === pts.length - 1 || (s.highlightIdx && s.highlightIdx.includes(i));
          if (showLbl) {
            const dy = (s.labelOffsetY && s.labelOffsetY[i] !== undefined) ? s.labelOffsetY[i] : -10;
            const vTxt = cfg.valFormat ? cfg.valFormat(p.v) : `${p.v}`;
            linesSvg += `<text x="${p.x.toFixed(1)}" y="${(p.y + dy).toFixed(1)}" fill="${col}" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">${esc(vTxt)}</text>`;
          }
        });
        legendHtml += `<span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200"><span class="w-3 h-1 rounded-full inline-block" style="background:${col}"></span>${esc(s.name)}</span>`;
      });

      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">${esc(cfg.title)}</div>
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto max-h-[340px]" role="img" aria-label="${esc(cfg.title)}">
            <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0b1324"/>
            ${grid}
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#334155" stroke-width="1.2"/>
            <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#334155" stroke-width="1.2"/>
            ${cfg.yUnit ? `<text x="${padL}" y="18" fill="#64748b" font-size="10.5" font-weight="600" font-family="ui-sans-serif,system-ui">${esc(cfg.yUnit)}</text>` : ''}
            ${linesSvg}
          </svg>
          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-0.5">${legendHtml}</div>
        </div>`;
    }

    // ---------- 2. GROUPED BAR CHART SVG BUILDER ----------
    function renderGroupedBar(cfg) {
      const W = 680, H = 315;
      const padL = 52, padR = 22, padT = 30, padB = 52;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const cats = cfg.categories;
      const grpW = plotW / cats.length;
      const nS = cfg.series.length;
      const barW = Math.min(34, (grpW * 0.72) / nS);
      const yMax = cfg.yMax;
      const yTicks = cfg.yTicks || 5;

      let grid = '';
      for (let i = 0; i <= yTicks; i++) {
        const val = (yMax / yTicks) * i;
        const y = padT + plotH - (val / yMax) * plotH;
        const lbl = cfg.yFormat ? cfg.yFormat(val) : `${Math.round(val)}`;
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-dasharray="4 4" stroke-width="1"/>`;
        grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" fill="#94a3b8" font-size="11" text-anchor="end" font-family="ui-sans-serif,system-ui">${esc(lbl)}</text>`;
      }

      let bars = '';
      cats.forEach((cat, ci) => {
        const cx = padL + ci * grpW + grpW / 2;
        const totalBarsW = nS * barW + (nS - 1) * 4;
        const startX = cx - totalBarsW / 2;
        cfg.series.forEach((s, si) => {
          const val = s.values[ci];
          const col = s.color || COLORS[si % COLORS.length];
          const bh = (val / yMax) * plotH;
          const x = startX + si * (barW + 4);
          const y = padT + plotH - bh;
          const vTxt = cfg.valFormat ? cfg.valFormat(val) : `${val}`;
          bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${col}" fill-opacity="0.9"/>`;
          bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" fill="#e2e8f0" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">${esc(vTxt)}</text>`;
        });
        bars += `<text x="${cx.toFixed(1)}" y="${H - 20}" fill="#cbd5e1" font-size="11" font-weight="600" text-anchor="middle" font-family="ui-sans-serif,system-ui">${esc(cat)}</text>`;
      });

      const legendHtml = cfg.series.map((s, si) => {
        const col = s.color || COLORS[si % COLORS.length];
        return `<span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200"><span class="w-3 h-3 rounded-sm inline-block" style="background:${col}"></span>${esc(s.name)}</span>`;
      }).join('');

      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">${esc(cfg.title)}</div>
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto max-h-[340px]" role="img" aria-label="${esc(cfg.title)}">
            <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0b1324"/>
            ${grid}
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#334155" stroke-width="1.2"/>
            <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#334155" stroke-width="1.2"/>
            ${cfg.yUnit ? `<text x="${padL}" y="18" fill="#64748b" font-size="10.5" font-weight="600" font-family="ui-sans-serif,system-ui">${esc(cfg.yUnit)}</text>` : ''}
            ${bars}
          </svg>
          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-0.5">${legendHtml}</div>
        </div>`;
    }

    // ---------- 3. PIE / DONUT CHART SVG BUILDER ----------
    function buildPieSvg(slices, cx, cy, r, titleText) {
      let total = slices.reduce((a, b) => a + b.value, 0) || 100;
      let startAngle = -Math.PI / 2;
      let out = `<text x="${cx}" y="22" fill="#e2e8f0" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">${esc(titleText)}</text>`;
      slices.forEach((sl, i) => {
        const frac = sl.value / total;
        const angle = frac * Math.PI * 2;
        const endAngle = startAngle + angle;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = angle > Math.PI ? 1 : 0;
        const col = sl.color || COLORS[i % COLORS.length];
        out += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${largeArc},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${col}" stroke="#0b1324" stroke-width="2"/>`;
        const mid = startAngle + angle / 2;
        const lr = r * 0.65;
        const lx = cx + lr * Math.cos(mid);
        const ly = cy + lr * Math.sin(mid);
        if (sl.value >= 5) {
          out += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" fill="#070d19" font-size="11" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">${sl.value}%</text>`;
        }
        startAngle = endAngle;
      });
      // Center hole for clean modern donut look
      out += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.34).toFixed(1)}" fill="#0b1324"/>`;
      return out;
    }

    function renderDualPie(cfg) {
      const W = 680, H = 265;
      const left = buildPieSvg(cfg.left.slices, 175, 145, 95, cfg.left.title);
      const right = buildPieSvg(cfg.right.slices, 505, 145, 95, cfg.right.title);
      const legendHtml = cfg.left.slices.map((s, i) => {
        const col = s.color || COLORS[i % COLORS.length];
        return `<span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200"><span class="w-3 h-3 rounded-sm inline-block" style="background:${col}"></span>${esc(s.label)}</span>`;
      }).join('');
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">${esc(cfg.title)}</div>
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto max-h-[300px]" role="img" aria-label="${esc(cfg.title)}">
            <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0b1324"/>
            <line x1="340" y1="24" x2="340" y2="${H - 20}" stroke="#1e293b" stroke-dasharray="4 4"/>
            ${left}
            ${right}
          </svg>
          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-0.5">${legendHtml}</div>
        </div>`;
    }

    // ---------- 4. MIXED CHART (PIE + BAR) ----------
    function renderMixedWater() {
      const W = 680, H = 285;
      const pieSlices = [
        { label: 'Agriculture', value: 70, color: '#34d399' },
        { label: 'Industry', value: 19, color: '#60a5fa' },
        { label: 'Domestic', value: 11, color: '#fbbf24' }
      ];
      const pieSvg = buildPieSvg(pieSlices, 155, 150, 88, 'Global Freshwater Use (%)');
      const barsData = [
        { name: 'USA', val: 1450, col: '#f472b6' },
        { name: 'Australia', val: 1050, col: '#a78bfa' },
        { name: 'Vietnam', val: 890, col: '#34d399' },
        { name: 'Germany', val: 390, col: '#60a5fa' }
      ];
      let barSvg = `<text x="495" y="22" fill="#e2e8f0" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Per-Capita Use (m³/year)</text>`;
      const bx0 = 375, by0 = 54, bwMax = 245, rowH = 48;
      barsData.forEach((b, i) => {
        const y = by0 + i * rowH;
        const bw = (b.val / 1600) * bwMax;
        barSvg += `<text x="${bx0 - 10}" y="${y + 20}" fill="#cbd5e1" font-size="11.5" font-weight="700" text-anchor="end" font-family="ui-sans-serif,system-ui">${b.name}</text>`;
        barSvg += `<rect x="${bx0}" y="${y + 4}" width="${bwMax}" height="24" rx="5" fill="#1e293b"/>`;
        barSvg += `<rect x="${bx0}" y="${y + 4}" width="${bw.toFixed(1)}" height="24" rx="5" fill="${b.col}"/>`;
        barSvg += `<text x="${(bx0 + bw + 6).toFixed(1)}" y="${y + 20}" fill="#f8fafc" font-size="11" font-weight="800" font-family="ui-sans-serif,system-ui">${b.val.toLocaleString()}</text>`;
      });
      const legendHtml = pieSlices.map((s) => `<span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200"><span class="w-3 h-3 rounded-sm inline-block" style="background:${s.color}"></span>${s.label} (${s.value}%)</span>`).join('');
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">Global Water Withdrawal by Sector &amp; Per-Capita Consumption</div>
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto max-h-[320px]" role="img" aria-label="Water Use Mixed Chart">
            <rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="#0b1324"/>
            <line x1="295" y1="20" x2="295" y2="${H - 20}" stroke="#1e293b" stroke-dasharray="4 4"/>
            ${pieSvg}
            ${barSvg}
          </svg>
          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-0.5">${legendHtml}</div>
        </div>`;
    }

    // ---------- 5. STYLED IELTS DATA TABLES ----------
    function renderTableHtml(cfg) {
      const ths = cfg.headers.map((h) => `<th class="px-3 py-2 text-left text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 border-b border-slate-700">${esc(h)}</th>`).join('');
      const trs = cfg.rows.map((r, ri) => {
        const tds = r.map((cell, ci) => `<td class="px-3 py-2 text-xs ${ci === 0 ? 'font-bold text-white' : 'text-slate-200'} border-b border-slate-800/80">${cell}</td>`).join('');
        return `<tr class="${ri % 2 === 0 ? 'bg-slate-900/50' : 'bg-slate-900/20'}">${tds}</tr>`;
      }).join('');
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">${esc(cfg.title)}</div>
          <div class="overflow-x-auto rounded-xl border border-slate-700/80">
            <table class="w-full border-collapse">${`<thead><tr class="bg-slate-900">${ths}</tr></thead><tbody>${trs}</tbody>`}</table>
          </div>
          ${cfg.note ? `<div class="text-[11px] text-slate-400 text-center">${esc(cfg.note)}</div>` : ''}
        </div>`;
    }

    // ---------- 6. COMPASS ROSE HELPER FOR MAPS ----------
    function compassSvg(x, y) {
      return `
        <g transform="translate(${x},${y})">
          <circle cx="0" cy="0" r="15" fill="#0f172a" stroke="#475569" stroke-width="1"/>
          <polygon points="0,-11 3,-2 0,-4 -3,-2" fill="#34d399"/>
          <polygon points="0,11 3,2 0,4 -3,2" fill="#64748b"/>
          <text x="0" y="-17" fill="#34d399" font-size="9.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">N</text>
          <text x="0" y="24" fill="#64748b" font-size="8.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">S</text>
          <text x="-20" y="3" fill="#64748b" font-size="8.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">W</text>
          <text x="20" y="3" fill="#64748b" font-size="8.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">E</text>
        </g>`;
    }

    // ---------- 7. THREE BEFORE-VS-AFTER MAPS ----------
    function renderHarborviewMap() {
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">Harborview Coastal Town — Spatial Changes (1995 vs 2025)</div>
          <svg viewBox="0 0 700 320" class="w-full h-auto max-h-[360px]" role="img" aria-label="Harborview Map 1995 vs 2025">
            <rect x="0" y="0" width="700" height="320" rx="12" fill="#0b1324"/>
            <!-- LEFT: 1995 -->
            <text x="170" y="22" fill="#fbbf24" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">1995 (BEFORE)</text>
            <rect x="16" y="32" width="308" height="270" rx="10" fill="#132238" stroke="#334155" stroke-width="1.5"/>
            <!-- Sea south -->
            <path d="M16,238 Q110,226 190,238 T324,235 L324,302 L16,302 Z" fill="#0c4a6e" fill-opacity="0.75"/>
            <text x="170" y="290" fill="#7dd3fc" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">COASTAL SEA</text>
            <!-- Lighthouse NW -->
            <rect x="34" y="48" width="66" height="36" rx="6" fill="#334155" stroke="#fbbf24" stroke-width="1.2"/>
            <text x="67" y="70" fill="#fde68a" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Lighthouse</text>
            <!-- Farmland NE -->
            <rect x="178" y="46" width="130" height="82" rx="8" fill="#14532d" fill-opacity="0.7" stroke="#4ade80" stroke-dasharray="4 3"/>
            <text x="243" y="90" fill="#86efac" font-size="11" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Farmland</text>
            <!-- Two-lane Road W-E -->
            <rect x="16" y="148" width="308" height="16" fill="#475569"/>
            <line x1="20" y1="156" x2="320" y2="156" stroke="#cbd5e1" stroke-dasharray="8 6" stroke-width="1.2"/>
            <text x="170" y="142" fill="#cbd5e1" font-size="9.5" font-weight="600" text-anchor="middle" font-family="ui-sans-serif,system-ui">Two-Lane Road (W → E)</text>
            <!-- Small Town Cottages -->
            <rect x="44" y="176" width="84" height="36" rx="6" fill="#1e293b" stroke="#64748b"/>
            <text x="86" y="198" fill="#cbd5e1" font-size="9.5" font-weight="600" text-anchor="middle" font-family="ui-sans-serif,system-ui">Old Cottages</text>
            <!-- Fishing Port S -->
            <rect x="150" y="216" width="110" height="44" rx="6" fill="#7c2d12" fill-opacity="0.75" stroke="#fb923c"/>
            <text x="205" y="242" fill="#fed7aa" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Fishing Port</text>

            <!-- Divider + Compass -->
            <line x1="350" y1="18" x2="350" y2="306" stroke="#1e293b" stroke-dasharray="4 4"/>
            ${compassSvg(350, 62)}

            <!-- RIGHT: 2025 -->
            <text x="530" y="22" fill="#34d399" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">2025 (AFTER)</text>
            <rect x="376" y="32" width="308" height="270" rx="10" fill="#132238" stroke="#34d399" stroke-opacity="0.55" stroke-width="1.5"/>
            <!-- Sea south -->
            <path d="M376,238 Q470,226 550,238 T684,235 L684,302 L376,302 Z" fill="#0c4a6e" fill-opacity="0.75"/>
            <!-- Pedestrianized Promenade -->
            <rect x="378" y="218" width="304" height="14" rx="4" fill="#10b981" fill-opacity="0.8"/>
            <text x="530" y="228" fill="#052e16" font-size="8.8" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">PEDESTRIANIZED PROMENADE</text>
            <!-- Lighthouse NW intact -->
            <rect x="394" y="48" width="66" height="36" rx="6" fill="#334155" stroke="#fbbf24" stroke-width="1.2"/>
            <text x="427" y="64" fill="#fde68a" font-size="9" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Lighthouse</text>
            <text x="427" y="76" fill="#94a3b8" font-size="8" text-anchor="middle" font-family="ui-sans-serif,system-ui">(Intact)</text>
            <!-- Solar Park + Apartments NE -->
            <rect x="526" y="44" width="144" height="40" rx="6" fill="#1d4ed8" fill-opacity="0.65" stroke="#60a5fa"/>
            <text x="598" y="68" fill="#dbeafe" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">☀ Solar Park</text>
            <rect x="526" y="90" width="144" height="42" rx="6" fill="#6d28d9" fill-opacity="0.65" stroke="#c084fc"/>
            <text x="598" y="115" fill="#f3e8ff" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Residential Apts</text>
            <!-- Road + Central Roundabout -->
            <rect x="376" y="148" width="308" height="16" fill="#475569"/>
            <rect x="522" y="116" width="16" height="102" fill="#475569"/>
            <circle cx="530" cy="156" r="16" fill="#0f172a" stroke="#34d399" stroke-width="3"/>
            <text x="468" y="142" fill="#34d399" font-size="9" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Roundabout</text>
            <!-- Yacht Marina S -->
            <rect x="498" y="242" width="128" height="42" rx="6" fill="#0284c7" fill-opacity="0.85" stroke="#7dd3fc"/>
            <text x="562" y="267" fill="#f0f9ff" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">⛵ Yacht Marina</text>
          </svg>
        </div>`;
    }

    function renderCampusMap() {
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">University Campus Expansion (2005 vs Present)</div>
          <svg viewBox="0 0 700 320" class="w-full h-auto max-h-[360px]" role="img" aria-label="University Campus Map 2005 vs Present">
            <rect x="0" y="0" width="700" height="320" rx="12" fill="#0b1324"/>
            <!-- 2005 -->
            <text x="170" y="22" fill="#fbbf24" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">2005</text>
            <rect x="16" y="32" width="308" height="270" rx="10" fill="#132238" stroke="#334155" stroke-width="1.5"/>
            <rect x="30" y="46" width="96" height="38" rx="6" fill="#1e3a5f" stroke="#60a5fa"/>
            <text x="78" y="69" fill="#bfdbfe" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Sports Complex</text>
            <rect x="234" y="46" width="76" height="34" rx="6" fill="#334155" stroke="#94a3b8"/>
            <text x="272" y="67" fill="#e2e8f0" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Main Gate</text>
            <rect x="30" y="118" width="74" height="78" rx="6" fill="#4c1d95" fill-opacity="0.7" stroke="#a78bfa"/>
            <text x="67" y="161" fill="#ede9fe" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Old Library</text>
            <rect x="132" y="114" width="118" height="84" rx="10" fill="#14532d" fill-opacity="0.75" stroke="#4ade80"/>
            <text x="191" y="160" fill="#bbf7d0" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Grass Courtyard</text>
            <rect x="44" y="232" width="106" height="46" rx="6" fill="#3f3f46" stroke="#a1a1aa" stroke-dasharray="4 3"/>
            <text x="97" y="259" fill="#e4e4e7" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Car Park A</text>
            <rect x="176" y="232" width="112" height="46" rx="6" fill="#3f3f46" stroke="#a1a1aa" stroke-dasharray="4 3"/>
            <text x="232" y="259" fill="#e4e4e7" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Car Park B</text>

            <line x1="350" y1="18" x2="350" y2="306" stroke="#1e293b" stroke-dasharray="4 4"/>
            ${compassSvg(350, 62)}

            <!-- PRESENT -->
            <text x="530" y="22" fill="#34d399" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">PRESENT</text>
            <rect x="376" y="32" width="308" height="270" rx="10" fill="#132238" stroke="#34d399" stroke-opacity="0.55" stroke-width="1.5"/>
            <!-- Northern Cycle Path -->
            <path d="M438,44 L630,44" stroke="#34d399" stroke-width="5" stroke-dasharray="8 4"/>
            <text x="535" y="40" fill="#34d399" font-size="8.8" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">🚲 New Northern Cycle Path</text>
            <rect x="390" y="54" width="96" height="36" rx="6" fill="#1e3a5f" stroke="#60a5fa"/>
            <text x="438" y="76" fill="#bfdbfe" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Sports Complex</text>
            <rect x="594" y="54" width="76" height="34" rx="6" fill="#334155" stroke="#94a3b8"/>
            <text x="632" y="75" fill="#e2e8f0" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Main Gate</text>
            <!-- Expanded Library -->
            <rect x="390" y="118" width="112" height="78" rx="6" fill="#6d28d9" fill-opacity="0.8" stroke="#c084fc" stroke-width="1.5"/>
            <text x="446" y="154" fill="#f5f3ff" font-size="10" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Expanded Library</text>
            <text x="446" y="168" fill="#ddd6fe" font-size="8.5" text-anchor="middle" font-family="ui-sans-serif,system-ui">(Eastward →)</text>
            <!-- Preserved Courtyard -->
            <rect x="518" y="114" width="118" height="84" rx="10" fill="#14532d" fill-opacity="0.75" stroke="#4ade80"/>
            <text x="577" y="153" fill="#bbf7d0" font-size="10" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Grass Courtyard</text>
            <text x="577" y="167" fill="#86efac" font-size="8.5" text-anchor="middle" font-family="ui-sans-serif,system-ui">(Preserved Intact)</text>
            <!-- Innovation Hub + Student Residence -->
            <rect x="396" y="228" width="124" height="52" rx="6" fill="#0369a1" fill-opacity="0.8" stroke="#38bdf8"/>
            <text x="458" y="258" fill="#e0f2fe" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Innovation Hub</text>
            <rect x="536" y="228" width="132" height="52" rx="6" fill="#b45309" fill-opacity="0.8" stroke="#fbbf24"/>
            <text x="602" y="258" fill="#fef3c7" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Student Residence</text>
          </svg>
        </div>`;
    }

    function renderGreenfieldParkMap() {
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">Greenfield Park Renovation (1985 vs 2021)</div>
          <svg viewBox="0 0 700 320" class="w-full h-auto max-h-[360px]" role="img" aria-label="Greenfield Park 1985 vs 2021">
            <rect x="0" y="0" width="700" height="320" rx="12" fill="#0b1324"/>
            <!-- 1985 -->
            <text x="170" y="22" fill="#fbbf24" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">1985</text>
            <rect x="16" y="32" width="308" height="270" rx="10" fill="#102820" stroke="#334155" stroke-width="1.5"/>
            <!-- Entrance Road W -->
            <rect x="16" y="148" width="76" height="20" fill="#475569"/>
            <text x="54" y="142" fill="#cbd5e1" font-size="8.8" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Entrance Road</text>
            <!-- Rose Garden NW -->
            <rect x="34" y="48" width="110" height="62" rx="8" fill="#881337" fill-opacity="0.7" stroke="#fb7185"/>
            <text x="89" y="83" fill="#ffe4e6" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">🌹 Rose Garden</text>
            <!-- Central Pond -->
            <ellipse cx="158" cy="168" rx="54" ry="38" fill="#0369a1" fill-opacity="0.85" stroke="#38bdf8" stroke-width="1.5"/>
            <text x="158" y="172" fill="#e0f2fe" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Central Pond</text>
            <!-- Open Lawns East -->
            <rect x="228" y="64" width="82" height="196" rx="8" fill="#14532d" fill-opacity="0.7" stroke="#4ade80" stroke-dasharray="4 3"/>
            <text x="269" y="166" fill="#bbf7d0" font-size="10.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Open Lawns</text>

            <line x1="350" y1="18" x2="350" y2="306" stroke="#1e293b" stroke-dasharray="4 4"/>
            ${compassSvg(350, 62)}

            <!-- 2021 -->
            <text x="530" y="22" fill="#34d399" font-size="13" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">2021</text>
            <rect x="376" y="32" width="308" height="270" rx="10" fill="#102820" stroke="#34d399" stroke-opacity="0.55" stroke-width="1.5"/>
            <!-- Pedestrianized Entrance W -->
            <rect x="376" y="148" width="76" height="20" fill="#10b981" fill-opacity="0.85"/>
            <text x="414" y="142" fill="#6ee7b7" font-size="8.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Pedestrian Entry</text>
            <!-- Playground + Cafe NW -->
            <rect x="394" y="46" width="118" height="36" rx="6" fill="#b45309" fill-opacity="0.8" stroke="#fbbf24"/>
            <text x="453" y="68" fill="#fef3c7" font-size="9.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Playground</text>
            <rect x="394" y="88" width="118" height="30" rx="6" fill="#6d28d9" fill-opacity="0.8" stroke="#c084fc"/>
            <text x="453" y="107" fill="#f3e8ff" font-size="9.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">☕ Park Café</text>
            <!-- Central Pond + Wooden Footbridge -->
            <ellipse cx="518" cy="168" rx="54" ry="38" fill="#0369a1" fill-opacity="0.85" stroke="#38bdf8" stroke-width="1.5"/>
            <rect x="462" y="162" width="112" height="11" rx="3" fill="#d97706" stroke="#fde68a"/>
            <text x="518" y="154" fill="#fde68a" font-size="8.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Wooden Footbridge</text>
            <!-- Open Lawns NE -->
            <rect x="590" y="54" width="80" height="116" rx="8" fill="#14532d" fill-opacity="0.7" stroke="#4ade80"/>
            <text x="630" y="116" fill="#bbf7d0" font-size="9.5" font-weight="700" text-anchor="middle" font-family="ui-sans-serif,system-ui">Lawns</text>
            <!-- Amphitheater SE -->
            <path d="M582,272 A48,48 0 0,1 674,272 Z" fill="#4f46e5" fill-opacity="0.75" stroke="#818cf8" stroke-width="1.5"/>
            <text x="628" y="264" fill="#e0e7ff" font-size="9.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Amphitheater</text>
          </svg>
        </div>`;
    }

    // ---------- 8. THREE PROCESS DIAGRAMS ----------
    function renderLinearProcess(title, steps, cols) {
      const colCount = cols || 4;
      const cards = steps.map((st, idx) => {
        const isLast = idx === steps.length - 1;
        return `
          <div class="relative rounded-xl bg-[#0f1b30] border border-indigo-400/30 p-2.5 flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between gap-1.5">
              <span class="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold">Step ${idx + 1}</span>
              <span class="text-base leading-none">${st.icon}</span>
            </div>
            <div class="text-[11px] font-extrabold text-white leading-snug">${esc(st.title)}</div>
            <div class="text-[10.5px] text-slate-300 leading-snug">${esc(st.desc)}</div>
            ${!isLast ? '<span class="hidden sm:inline-block absolute -right-2.5 top-1/2 -translate-y-1/2 text-emerald-400 font-extrabold text-xs z-10">→</span>' : ''}
          </div>`;
      }).join('');
      const gridCls = colCount === 5 ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4';
      return `
        <div class="space-y-2.5">
          <div class="text-center text-xs font-bold text-slate-200">${esc(title)}</div>
          <div class="grid ${gridCls} gap-3">${cards}</div>
        </div>`;
    }

    function renderGeothermalProcess() {
      return `
        <div class="space-y-2">
          <div class="text-center text-xs font-bold text-slate-200">Geothermal Power Plant — Electricity Generation Process</div>
          <svg viewBox="0 0 680 300" class="w-full h-auto max-h-[340px]" role="img" aria-label="Geothermal Power Plant Diagram">
            <rect x="0" y="0" width="680" height="300" rx="12" fill="#0b1324"/>
            <!-- Ground surface line -->
            <line x1="20" y1="150" x2="660" y2="150" stroke="#475569" stroke-width="2"/>
            <text x="42" y="143" fill="#94a3b8" font-size="9.5" font-weight="700" font-family="ui-sans-serif,system-ui">GROUND SURFACE</text>
            <!-- Underground rock strata -->
            <rect x="20" y="151" width="640" height="135" rx="6" fill="#1c1917" fill-opacity="0.75"/>
            <rect x="135" y="218" width="240" height="54" rx="10" fill="#7c2d12" fill-opacity="0.85" stroke="#fb923c" stroke-width="1.5"/>
            <text x="255" y="242" fill="#fed7aa" font-size="11" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">🔥 Geothermal Zone (4.5 km deep)</text>
            <text x="255" y="258" fill="#fdba74" font-size="9.5" text-anchor="middle" font-family="ui-sans-serif,system-ui">Hot Fractured Rocks heat water</text>

            <!-- 1. Cold water tank + Injection Well -->
            <rect x="52" y="88" width="110" height="44" rx="8" fill="#0369a1" fill-opacity="0.8" stroke="#38bdf8"/>
            <text x="107" y="108" fill="#e0f2fe" font-size="10" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">1. Cold Water</text>
            <text x="107" y="122" fill="#bae6fd" font-size="9" text-anchor="middle" font-family="ui-sans-serif,system-ui">Pumped down</text>
            <line x1="156" y1="132" x2="156" y2="228" stroke="#38bdf8" stroke-width="6"/>
            <text x="148" y="192" fill="#7dd3fc" font-size="9.5" font-weight="700" text-anchor="end" font-family="ui-sans-serif,system-ui">Injection Well ↓</text>

            <!-- 2. Production Well up -->
            <line x1="354" y1="228" x2="354" y2="118" stroke="#f97316" stroke-width="6"/>
            <text x="364" y="192" fill="#fdba74" font-size="9.5" font-weight="700" font-family="ui-sans-serif,system-ui">↑ Production Well</text>

            <!-- 3. Condenser -->
            <rect x="304" y="64" width="104" height="54" rx="8" fill="#9a3412" fill-opacity="0.85" stroke="#fb923c"/>
            <text x="356" y="88" fill="#ffedd5" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">3. Condenser</text>
            <text x="356" y="104" fill="#fed7aa" font-size="9" text-anchor="middle" font-family="ui-sans-serif,system-ui">Hot water → Steam</text>

            <!-- Arrow to Turbine -->
            <line x1="408" y1="90" x2="444" y2="90" stroke="#fbbf24" stroke-width="3"/>
            <polygon points="444,85 454,90 444,95" fill="#fbbf24"/>

            <!-- 4. Turbine & Generator -->
            <rect x="454" y="58" width="108" height="64" rx="8" fill="#4c1d95" fill-opacity="0.85" stroke="#a78bfa"/>
            <text x="508" y="84" fill="#ede9fe" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">4. Turbine &amp;</text>
            <text x="508" y="100" fill="#ddd6fe" font-size="10.5" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">Generator</text>
            <text x="508" y="114" fill="#c4b5fd" font-size="8.5" text-anchor="middle" font-family="ui-sans-serif,system-ui">Steam drives blades</text>

            <!-- Arrow to Grid -->
            <line x1="562" y1="90" x2="588" y2="90" stroke="#34d399" stroke-width="3"/>
            <polygon points="588,85 598,90 588,95" fill="#34d399"/>

            <!-- 5. National Grid -->
            <rect x="598" y="64" width="66" height="54" rx="8" fill="#065f46" fill-opacity="0.85" stroke="#34d399"/>
            <text x="631" y="88" fill="#d1fae5" font-size="10" font-weight="800" text-anchor="middle" font-family="ui-sans-serif,system-ui">⚡ 5. Grid</text>
            <text x="631" y="104" fill="#6ee7b7" font-size="8.5" text-anchor="middle" font-family="ui-sans-serif,system-ui">Electricity</text>
          </svg>
        </div>`;
    }

    // ---------- 9. REGISTRY FOR ALL 15 PAST IELTS TASK 1 EXAMS ----------
    function renderWt1VisualForExam(examId) {
      switch (examId) {
        case 'wt1_2025_1':
          return renderLineGraph({
            title: 'Electric Vehicle Share of New Car Sales (2018–2025)',
            yUnit: '% of new car sales',
            yMax: 100,
            yTicks: 5,
            yFormat: (v) => `${v}%`,
            valFormat: (v) => `${v}%`,
            xLabels: ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025'],
            series: [
              { name: 'Norway', color: '#34d399', values: [49, 56, 65, 74, 79, 82, 85, 88] },
              { name: 'China', color: '#fbbf24', values: [4, 5, 6, 15, 26, 33, 38, 42] },
              { name: 'Germany', color: '#60a5fa', values: [2, 3, 13, 21, 25, 28, 25, 24], highlightIdx: [5], labelOffsetY: { 0: -10, 5: -10, 7: 15 } },
              { name: 'USA', color: '#f472b6', values: [2, 2, 3, 5, 7, 9, 10, 11], labelOffsetY: { 0: 15, 7: 15 } }
            ]
          });
        case 'wt1_2025_2':
          return renderHarborviewMap();
        case 'wt1_2024_1':
          return renderGroupedBar({
            title: 'Renewable Electricity Share by Region (2024)',
            yUnit: '% of electricity generation',
            yMax: 65,
            yTicks: 5,
            yFormat: (v) => `${Math.round(v)}%`,
            valFormat: (v) => `${v}%`,
            categories: ['South America', 'Europe', 'East Asia', 'North America', 'Africa'],
            series: [
              { name: 'Hydropower', color: '#60a5fa', values: [58, 16, 15, 13, 17] },
              { name: 'Wind', color: '#34d399', values: [9, 24, 13, 11, 3] },
              { name: 'Solar', color: '#fbbf24', values: [6, 12, 15, 8, 4] }
            ]
          });
        case 'wt1_2024_2':
          return renderLinearProcess('Plastic Bottle Recycling — 8-Stage Process', [
            { icon: '🗑️', title: '1. Collection Bins', desc: 'Consumers place used bottles in bins.' },
            { icon: '🚛', title: '2. Transport', desc: 'Trucks carry bottles to sorting center.' },
            { icon: '🔍', title: '3. Optical Sorting', desc: 'Scanners sort by color & resin type.' },
            { icon: '📦', title: '4. Compression', desc: 'Sorted bottles pressed into dense bales.' },
            { icon: '⚙️', title: '5. Shredding', desc: 'Bales shredded into small plastic flakes.' },
            { icon: '🫧', title: '6. Hot Washing', desc: 'Flakes washed & sterilized chemically.' },
            { icon: '🔥', title: '7. Melting & Pellets', desc: 'Clean flakes melted into raw pellets.' },
            { icon: '👕', title: '8. New Products', desc: 'Molded into bottles, textiles, packaging.' }
          ], 4);
        case 'wt1_2024_3':
          return renderTableHtml({
            title: 'Average Daily Commute Time & Modal Share in 4 Megacities (2024)',
            headers: ['City', 'Avg. Commute', 'Public Transit', 'Private Car / Motorbike', 'Cycling & Walking'],
            rows: [
              ['Tokyo', '48 min', '<span class="text-emerald-300 font-bold">72%</span>', '12%', '16%'],
              ['London', '46 min', '<span class="text-emerald-300 font-bold">54%</span>', '28%', '18%'],
              ['New York', '42 min', '<span class="text-emerald-300 font-bold">56%</span>', '32%', '12%'],
              ['Ho Chi Minh City', '34 min', '11%', '<span class="text-amber-300 font-bold">78% (motorbike/car)</span>', '11%']
            ]
          });
        case 'wt1_2023_1':
          return renderDualPie({
            title: 'Average Household Expenditure in a European Country (1980 vs 2023)',
            left: {
              title: '1980',
              slices: [
                { label: 'Housing', value: 21, color: '#60a5fa' },
                { label: 'Food', value: 29, color: '#34d399' },
                { label: 'Transport', value: 14, color: '#fbbf24' },
                { label: 'Healthcare', value: 5, color: '#f472b6' },
                { label: 'Leisure & Tech', value: 11, color: '#a78bfa' },
                { label: 'Other Goods', value: 20, color: '#fb923c' }
              ]
            },
            right: {
              title: '2023',
              slices: [
                { label: 'Housing', value: 34, color: '#60a5fa' },
                { label: 'Food', value: 15, color: '#34d399' },
                { label: 'Transport', value: 17, color: '#fbbf24' },
                { label: 'Healthcare', value: 10, color: '#f472b6' },
                { label: 'Leisure & Tech', value: 16, color: '#a78bfa' },
                { label: 'Other Goods', value: 8, color: '#fb923c' }
              ]
            }
          });
        case 'wt1_2023_2':
          return renderCampusMap();
        case 'wt1_2023_3':
          return renderLineGraph({
            title: 'Annual Coffee & Tea Export Volumes (2000–2023)',
            yUnit: 'Million metric tons',
            yMax: 3.0,
            yTicks: 6,
            yFormat: (v) => `${v.toFixed(1)}M`,
            valFormat: (v) => `${v.toFixed(2).replace(/0$/, '')}M`,
            xLabels: ['2000', '2005', '2010', '2015', '2020', '2023'],
            series: [
              { name: 'Brazil (Coffee)', color: '#34d399', values: [1.2, 1.6, 1.9, 2.1, 2.35, 2.5] },
              { name: 'Vietnam (Coffee)', color: '#fbbf24', values: [0.7, 0.9, 1.25, 1.15, 1.55, 1.7], highlightIdx: [3] },
              { name: 'India (Tea)', color: '#60a5fa', values: [0.20, 0.21, 0.23, 0.24, 0.25, 0.26] }
            ]
          });
        case 'wt1_2022_1':
          return renderMixedWater();
        case 'wt1_2022_2':
          return renderGeothermalProcess();
        case 'wt1_2022_3':
          return renderGroupedBar({
            title: 'University Graduates by Field & Gender (2022)',
            yUnit: 'Thousands of graduates',
            yMax: 140,
            yTicks: 7,
            yFormat: (v) => `${v}k`,
            valFormat: (v) => `${v}k`,
            categories: ['Business', 'Engineering', 'Healthcare', 'Comp. Sci', 'Humanities'],
            series: [
              { name: 'Male', color: '#60a5fa', values: [110, 95, 38, 88, 42] },
              { name: 'Female', color: '#f472b6', values: [115, 32, 124, 29, 76] }
            ]
          });
        case 'wt1_2021_1':
          return renderTableHtml({
            title: 'Major Underground Metro Systems Worldwide',
            headers: ['City', 'Opening Year', 'Route Length (km)', 'Annual Passengers (M)'],
            rows: [
              ['London', '1863', '402 km', '1,350M'],
              ['Paris', '1900', '226 km', '1,520M'],
              ['New York', '1904', '399 km', '1,700M'],
              ['Tokyo', '1927', '195 km', '2,750M'],
              ['Singapore', '1987', '230 km', '1,240M'],
              ['Shanghai', '1993', '<span class="text-emerald-300 font-bold">802 km</span>', '<span class="text-emerald-300 font-bold">3,880M</span>']
            ]
          });
        case 'wt1_2021_2':
          return renderGreenfieldParkMap();
        case 'wt1_2020_1':
          return renderLineGraph({
            title: 'Daily Internet Access by Age Group (2005–2020)',
            yUnit: '% of age bracket',
            yMax: 100,
            yTicks: 5,
            yFormat: (v) => `${v}%`,
            valFormat: (v) => `${v}%`,
            xLabels: ['2005', '2008', '2011', '2014', '2017', '2020'],
            series: [
              { name: '18–29', color: '#34d399', values: [78, 84, 90, 94, 97, 99] },
              { name: '30–49', color: '#60a5fa', values: [65, 73, 81, 87, 92, 95], labelOffsetY: { 0: 15, 5: 15 } },
              { name: '50–64', color: '#fbbf24', values: [42, 51, 60, 69, 77, 84] },
              { name: '65+', color: '#f472b6', values: [14, 23, 34, 46, 57, 68] }
            ]
          });
        case 'wt1_2020_2':
          return renderLinearProcess('Instant Coffee Manufacturing — 10-Stage Process', [
            { icon: '🍒', title: '1. Pick Beans', desc: 'Harvest ripe coffee cherries.' },
            { icon: '☀️', title: '2. Sun Drying', desc: 'Dry beans under natural sun.' },
            { icon: '🔥', title: '3. Roasting', desc: 'Roast beans to develop aroma.' },
            { icon: '❄️', title: '4. Rapid Cooling', desc: 'Cool roasted beans quickly.' },
            { icon: '⚙️', title: '5. Coarse Grind', desc: 'Grind into coarse powder.' },
            { icon: '☕', title: '6. Hot Brewing', desc: 'Mix with hot water to brew.' },
            { icon: '🧊', title: '7. Strain & Freeze', desc: 'Strain liquid & freeze solid.' },
            { icon: '🔨', title: '8. Frozen Grind', desc: 'Grind frozen coffee slabs.' },
            { icon: '💨', title: '9. Vacuum Dry', desc: 'Evaporate ice into dry granules.' },
            { icon: '🫙', title: '10. Jar Packing', desc: 'Seal into airtight glass jars.' }
          ], 5);
        case 'idp_wt1_au_sports_2009': {
          const rows = [
            { s: 'Other Sport', g: 33, b: 13 },
            { s: 'Cricket (Outdoor)', g: 2, b: 9 },
            { s: 'Martial Arts', g: 5, b: 7 },
            { s: 'Basketball', g: 7, b: 8 },
            { s: 'Tennis', g: 7, b: 9 },
            { s: 'Netball', g: 17, b: 0 },
            { s: 'Australian Rules Football', g: 2, b: 16 },
            { s: 'Soccer (Outdoor)', g: 7, b: 20 },
            { s: 'Swimming', g: 20, b: 18 }
          ];
          const barsHtml = rows.map((r) => `
            <div class="grid grid-cols-12 items-center gap-2 text-[11px]">
              <div class="col-span-4 text-right text-slate-300 font-semibold truncate">${r.s}</div>
              <div class="col-span-8 space-y-1">
                <div class="flex items-center gap-1.5">
                  <div class="h-3 rounded bg-pink-400/90" style="width:${Math.round((r.g / 35) * 100)}%"></div>
                  <span class="text-[10px] text-pink-300 font-bold">${r.g}%</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <div class="h-3 rounded bg-indigo-400/95" style="width:${Math.round((r.b / 35) * 100)}%"></div>
                  <span class="text-[10px] text-indigo-300 font-bold">${r.b}%</span>
                </div>
              </div>
            </div>
          `).join('');
          return `
            <div class="rounded-2xl bg-[#0b1120] border border-slate-700/80 p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs sm:text-sm font-extrabold text-white">Sports involvement in Australia in 2009 (Children aged 5–14)</div>
                <div class="flex items-center gap-3 text-[11px] font-bold">
                  <span class="flex items-center gap-1 text-pink-300"><span class="w-3 h-3 rounded bg-pink-400 inline-block"></span> Girls</span>
                  <span class="flex items-center gap-1 text-indigo-300"><span class="w-3 h-3 rounded bg-indigo-400 inline-block"></span> Boys</span>
                </div>
              </div>
              <div class="space-y-2">${barsHtml}</div>
              <div class="text-[10px] text-slate-400 text-right">Scale: 0% – 35% of children involved in each sport (ABS 2009 · IDP Sample)</div>
            </div>`;
        }
        case 'idp_wt1_largest_countries_2012':
          return `
            <div class="rounded-2xl bg-[#0b1120] border border-slate-700/80 p-4 space-y-2.5 overflow-x-auto">
              <div class="text-xs sm:text-sm font-extrabold text-white">Statistics for the World's Largest Countries (2012)</div>
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-700 text-indigo-300">
                    <th class="py-2 pr-3">Country</th>
                    <th class="py-2 px-3 text-right">Area (million km²)</th>
                    <th class="py-2 px-3 text-right">Arable land*</th>
                    <th class="py-2 pl-3 text-right">Population (millions)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-200">
                  <tr><td class="py-1.5 pr-3 font-bold">Russia</td><td class="py-1.5 px-3 text-right">17.1</td><td class="py-1.5 px-3 text-right">7.2%</td><td class="py-1.5 pl-3 text-right">143.1</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Canada</td><td class="py-1.5 px-3 text-right">10.0</td><td class="py-1.5 px-3 text-right">4.6%</td><td class="py-1.5 pl-3 text-right">35.0</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">USA</td><td class="py-1.5 px-3 text-right">9.6</td><td class="py-1.5 px-3 text-right text-emerald-300 font-bold">18.0%</td><td class="py-1.5 pl-3 text-right">317.0</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">China</td><td class="py-1.5 px-3 text-right">9.6</td><td class="py-1.5 px-3 text-right">14.9%</td><td class="py-1.5 pl-3 text-right text-amber-300 font-bold">1,347.4</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Brazil</td><td class="py-1.5 px-3 text-right">8.5</td><td class="py-1.5 px-3 text-right">7.0%</td><td class="py-1.5 pl-3 text-right">192.4</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Australia</td><td class="py-1.5 px-3 text-right">7.7</td><td class="py-1.5 px-3 text-right">6.2%</td><td class="py-1.5 pl-3 text-right">23.0</td></tr>
                </tbody>
              </table>
              <div class="text-[10px] text-slate-400">*Arable land is land that can be used for food production. (IDP Academic Sample)</div>
            </div>`;
        case 'idp_wt1_petroleum_imports':
          return renderLineChart({
            title: 'Import of Petroleum Goods Over a 50-Year Period (MMbbl)',
            yLabel: 'MMbbl (Million Barrels)',
            xLabels: ['1960', '1970', '1980', '1990', '2000', '2010'],
            yMax: 6,
            series: [
              { name: 'Country A', color: '#38bdf8', values: [3.5, 3.0, 2.0, 2.0, 1.5, 1.5] },
              { name: 'Country B', color: '#f43f5e', values: [3.5, 4.5, 5.5, 5.5, 4.5, 3.5] },
              { name: 'Country C', color: '#34d399', values: [1.5, 2.5, 3.5, 4.5, 5.5, 3.5] }
            ]
          });
        case 'idp_wt1_temperatures_rainfall':
          return `
            <div class="rounded-2xl bg-[#0b1120] border border-slate-700/80 p-4 space-y-2.5 overflow-x-auto">
              <div class="text-xs sm:text-sm font-extrabold text-white">Average Temperatures and Rainfall for Four Cities (January &amp; July)</div>
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-700 text-indigo-300">
                    <th class="py-2 pr-3">City</th>
                    <th class="py-2 px-2 text-right">Temp (Jan)</th>
                    <th class="py-2 px-2 text-right">Rain (Jan)</th>
                    <th class="py-2 px-2 text-right">Temp (Jul)</th>
                    <th class="py-2 pl-2 text-right">Rain (Jul)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800 text-slate-200">
                  <tr><td class="py-1.5 pr-3 font-bold">New York</td><td class="py-1.5 px-2 text-right text-sky-300">2°C</td><td class="py-1.5 px-2 text-right">85mm</td><td class="py-1.5 px-2 text-right">25°C</td><td class="py-1.5 pl-2 text-right text-sky-300 font-bold">101mm</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Athens</td><td class="py-1.5 px-2 text-right">10°C</td><td class="py-1.5 px-2 text-right">57mm</td><td class="py-1.5 px-2 text-right text-amber-300 font-bold">29°C</td><td class="py-1.5 pl-2 text-right">5mm</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Mexico City</td><td class="py-1.5 px-2 text-right">13°C</td><td class="py-1.5 px-2 text-right">10mm</td><td class="py-1.5 px-2 text-right">17°C</td><td class="py-1.5 pl-2 text-right">60mm</td></tr>
                  <tr><td class="py-1.5 pr-3 font-bold">Cairo</td><td class="py-1.5 px-2 text-right">14°C</td><td class="py-1.5 px-2 text-right">15mm</td><td class="py-1.5 px-2 text-right text-amber-300">28°C</td><td class="py-1.5 pl-2 text-right">0mm</td></tr>
                </tbody>
              </table>
              <div class="text-[10px] text-slate-400">Source: Official IDP IELTS Academic Writing Task 1 Sample</div>
            </div>`;

        default:
          return '';
      }
    }

    function syncWt1TypeSelect(examType) {
      const typeSel = document.getElementById('wt1TypeSelect');
      if (!typeSel || !examType) return;
      const t = String(examType).toLowerCase();
      if (t.includes('map')) typeSel.value = 'Map (Spatial Changes)';
      else if (t.includes('process')) typeSel.value = 'Process (Diagram/Manufacturing)';
      else typeSel.value = 'Line/Bar/Pie Chart';
    }

    function showWt1Visual(examObj) {
      const stage = document.getElementById('wt1VisualStage');
      const body = document.getElementById('wt1VisualBody');
      const badge = document.getElementById('wt1VisualTypeBadge');
      const title = document.getElementById('wt1VisualTitle');
      const toggleBtn = document.getElementById('wt1VisualToggleBtn');
      if (!stage || !body || !examObj) return;
      const html = renderWt1VisualForExam(examObj.id);
      if (!html) {
        stage.classList.add('hidden');
        return;
      }
      stage.classList.remove('hidden');
      body.classList.remove('hidden');
      body.innerHTML = html;
      if (badge) badge.textContent = examObj.type || 'CHART';
      if (title) title.textContent = `[${examObj.year}] ${examObj.topic}`;
      if (toggleBtn) toggleBtn.textContent = state.lang === 'en' ? 'Hide' : 'Ẩn hình';
      window._bfActiveWt1Exam = examObj;
      window._bfActiveWt1VisualHtml = html;
      syncWt1TypeSelect(examObj.type);
    }

    function wireWt1Visuals() {
      const wt1Sel = document.getElementById('wt1PastExamSelect');
      const randBtn = document.getElementById('wt1RandomPastBtn');
      const zoomBtn = document.getElementById('wt1VisualZoomBtn');
      const toggleBtn = document.getElementById('wt1VisualToggleBtn');
      const body = document.getElementById('wt1VisualBody');
      const modal = document.getElementById('wt1VisualModal');
      const modalClose = document.getElementById('wt1ModalCloseBtn');

      if (wt1Sel && !wt1Sel._bfVisualBound) {
        wt1Sel._bfVisualBound = true;
        wt1Sel.addEventListener('change', () => {
          if (typeof PAST_WT1_EXAMS === 'undefined') return;
          const found = PAST_WT1_EXAMS.find((x) => x.id === wt1Sel.value);
          if (found) showWt1Visual(found);
          else document.getElementById('wt1VisualStage')?.classList.add('hidden');
        });
      }

      if (randBtn && !randBtn._bfVisualBound) {
        randBtn._bfVisualBound = true;
        randBtn.addEventListener('click', () => {
          setTimeout(() => {
            if (typeof PAST_WT1_EXAMS === 'undefined' || !wt1Sel) return;
            const found = PAST_WT1_EXAMS.find((x) => x.id === wt1Sel.value);
            if (found) showWt1Visual(found);
          }, 0);
        });
      }

      if (toggleBtn && !toggleBtn._bfVisualBound) {
        toggleBtn._bfVisualBound = true;
        toggleBtn.addEventListener('click', () => {
          if (!body) return;
          const hidden = body.classList.toggle('hidden');
          toggleBtn.textContent = hidden
            ? (state.lang === 'en' ? 'Show Visual' : 'Hiện hình')
            : (state.lang === 'en' ? 'Hide' : 'Ẩn hình');
        });
      }

      if (zoomBtn && !zoomBtn._bfVisualBound) {
        zoomBtn._bfVisualBound = true;
        zoomBtn.addEventListener('click', () => {
          if (!modal || !window._bfActiveWt1VisualHtml) return;
          const ex = window._bfActiveWt1Exam || {};
          document.getElementById('wt1ModalBadge').textContent = ex.type || 'CHART';
          document.getElementById('wt1ModalTitle').textContent = `[${ex.year || ''}] ${ex.topic || 'IELTS Writing Task 1'}`;
          document.getElementById('wt1ModalContent').innerHTML = window._bfActiveWt1VisualHtml;
          document.getElementById('wt1ModalCaption').textContent = ex.prompt || '';
          modal.classList.remove('hidden');
        });
      }

      if (modal && !modal._bfVisualBound) {
        modal._bfVisualBound = true;
        modalClose?.addEventListener('click', () => modal.classList.add('hidden'));
        modal.addEventListener('click', (e) => {
          if (e.target === modal) modal.classList.add('hidden');
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !modal.classList.contains('hidden')) modal.classList.add('hidden');
        });
      }

      // If an exam is already preselected on load, render it immediately
      if (wt1Sel && wt1Sel.value && typeof PAST_WT1_EXAMS !== 'undefined') {
        const found = PAST_WT1_EXAMS.find((x) => x.id === wt1Sel.value);
        if (found) showWt1Visual(found);
      }
    }

    window.renderWt1VisualForExam = renderWt1VisualForExam;
    window.showWt1Visual = showWt1Visual;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wireWt1Visuals);
    } else {
      setTimeout(wireWt1Visuals, 60);
    }
  })();
