(function () {
    'use strict';

    // Core high-frequency English -> Vietnamese fallback glossary (zero-CDN safety net for common quiz words)
    var MINI_VI_MAP = {
      flour: { pos: 'Danh từ', vi: 'bột mì, bột', phrase: 'wholemeal flour', phrasePos: 'Cụm danh từ', phraseVi: 'bột mì nguyên cám' },
      egg: { pos: 'Danh từ', vi: 'quả trứng' },
      eggs: { pos: 'Danh từ', vi: 'những quả trứng' },
      milk: { pos: 'Danh từ', vi: 'sữa' },
      water: { pos: 'Danh từ', vi: 'nước' },
      bread: { pos: 'Danh từ', vi: 'bánh mì' },
      sugar: { pos: 'Danh từ', vi: 'đường' },
      salt: { pos: 'Danh từ', vi: 'muối' },
      rice: { pos: 'Danh từ', vi: 'gạo, cơm' },
      money: { pos: 'Danh từ', vi: 'tiền bạc' },
      time: { pos: 'Danh từ', vi: 'thời gian, lần' },
      advice: { pos: 'Danh từ không đếm được', vi: 'lời khuyên' },
      furniture: { pos: 'Danh từ không đếm được', vi: 'đồ nội thất' },
      information: { pos: 'Danh từ không đếm được', vi: 'thông tin' },
      equipment: { pos: 'Danh từ không đếm được', vi: 'thiết bị, dụng cụ' },
      luggage: { pos: 'Danh từ không đếm được', vi: 'hành lý' },
      homework: { pos: 'Danh từ không đếm được', vi: 'bài tập về nhà' },
      traffic: { pos: 'Danh từ không đếm được', vi: 'giao thông' },
      weather: { pos: 'Danh từ không đếm được', vi: 'thời tiết' },
      either: { pos: 'Trạng từ / Hạn định từ', vi: 'cũng không (câu phủ định); một trong hai' },
      neither: { pos: 'Hạn định từ / Liên từ', vi: 'không cái nào trong hai' },
      any: { pos: 'Hạn định từ', vi: 'bất kỳ, chút nào (phủ định & nghi vấn)' },
      some: { pos: 'Hạn định từ', vi: 'một vài, một ít (khẳng định)' },
      many: { pos: 'Hạn định từ', vi: 'nhiều (danh từ đếm được số nhiều)' },
      much: { pos: 'Hạn định từ', vi: 'nhiều (danh từ không đếm được)' },
      few: { pos: 'Hạn định từ', vi: 'rất ít (đếm được, mang nghĩa phủ định)' },
      little: { pos: 'Hạn định từ', vi: 'rất ít (không đếm được, mang nghĩa phủ định)' },
      several: { pos: 'Hạn định từ', vi: 'một vài (đếm được số nhiều)' },
      however: { pos: 'Trạng từ liên kết', vi: 'tuy nhiên' },
      although: { pos: 'Liên từ', vi: 'mặc dù' },
      despite: { pos: 'Giới từ', vi: 'bất chấp, mặc dù' },
      because: { pos: 'Liên từ', vi: 'bởi vì' },
      therefore: { pos: 'Trạng từ liên kết', vi: 'do đó, vì vậy' },
      there: { pos: 'Trạng từ / Chủ ngữ giả', vi: 'có (there is/are); ở đó' },
      been: { pos: 'Động từ (V3 của be)', vi: 'đã từng, đã ở' },
      since: { pos: 'Giới từ / Liên từ', vi: 'kể từ khi; bởi vì' },
      while: { pos: 'Liên từ', vi: 'trong khi' },
      unless: { pos: 'Liên từ', vi: 'trừ khi' },
      whether: { pos: 'Liên từ', vi: 'liệu rằng, có hay không' },
      enough: { pos: 'Tính từ / Trạng từ', vi: 'đủ' },
      already: { pos: 'Trạng từ', vi: 'đã... rồi' },
      yet: { pos: 'Trạng từ / Liên từ', vi: 'vẫn chưa; nhưng' },
      still: { pos: 'Trạng từ', vi: 'vẫn còn' },
      just: { pos: 'Trạng từ', vi: 'vừa mới; chỉ' }
    };

    var POS_VI_MAP = {
      n: 'Danh từ', noun: 'Danh từ',
      v: 'Động từ', verb: 'Động từ',
      adj: 'Tính từ', adjective: 'Tính từ',
      adv: 'Trạng từ', adverb: 'Trạng từ',
      prep: 'Giới từ', preposition: 'Giới từ',
      conj: 'Liên từ', conjunction: 'Liên từ',
      pron: 'Đại từ', pronoun: 'Đại từ',
      det: 'Hạn định từ', determiner: 'Hạn định từ',
      phr: 'Cụm từ', phrase: 'Cụm từ',
      idiom: 'Thành ngữ',
      'n phrase': 'Cụm danh từ',
      'phrasal verb': 'Cụm động từ',
      'collocation': 'Cụm từ kết hợp (Collocation)'
    };

    var activeAnchorEl = null;
    var portalEl = null;
    var relatedKeysCache = null;

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function normalizePos(posRaw) {
      var p = String(posRaw || '').trim();
      if (!p) return 'Từ vựng';
      var low = p.toLowerCase().replace(/\./g, '').trim();
      if (POS_VI_MAP[low]) return POS_VI_MAP[low];
      if (low.indexOf('noun') !== -1 || low === 'n') return 'Danh từ';
      if (low.indexOf('verb') !== -1 || low === 'v') return 'Động từ';
      if (low.indexOf('adj') !== -1) return 'Tính từ';
      if (low.indexOf('adv') !== -1) return 'Trạng từ';
      if (low.indexOf('prep') !== -1) return 'Giới từ';
      if (low.indexOf('conj') !== -1) return 'Liên từ';
      return p;
    }

    function getIdx() {
      try {
        if (typeof getBandforgeVocabIndex === 'function') {
          return getBandforgeVocabIndex() || {};
        }
      } catch (e) {}
      return {};
    }

    function findRelatedPhrase(baseWord, idxMap) {
      if (!baseWord || baseWord.length < 3) return null;
      if (!relatedKeysCache) {
        relatedKeysCache = Object.keys(idxMap).filter(function (k) {
          return k.indexOf(' ') !== -1 && k.length <= 36;
        });
      }
      var target = baseWord.toLowerCase();
      var candidates = [target + ' ', ' ' + target];
      for (var i = 0; i < relatedKeysCache.length; i++) {
        var k = relatedKeysCache[i];
        if (k.indexOf(candidates[1]) === k.length - candidates[1].length || k.indexOf(candidates[0]) === 0) {
          var rec = idxMap[k];
          if (rec && rec.vi && rec.w.toLowerCase() !== target) {
            return {
              w: rec.w,
              pos: normalizePos(rec.pos || 'Cụm từ'),
              vi: rec.vi
            };
          }
        }
      }
      return null;
    }

    function lookupWordData(rawWord) {
      var clean = String(rawWord || '').trim().replace(/^[^A-Za-z0-9'-]+|[^A-Za-z0-9'-]+$/g, '');
      if (!clean) return null;
      var low = clean.toLowerCase().replace(/’/g, "'");
      var idxMap = getIdx();

      // Exact + common English stem candidates (no regex lookbehinds)
      var cands = [low];
      if (low.endsWith("'s")) cands.push(low.slice(0, -2));
      if (low.endsWith("n't")) cands.push(low);
      if (low.endsWith('ies') && low.length > 4) cands.push(low.slice(0, -3) + 'y');
      if (low.endsWith('es') && low.length > 3) cands.push(low.slice(0, -2));
      if (low.endsWith('s') && low.length > 3) cands.push(low.slice(0, -1));
      if (low.endsWith('ied') && low.length > 4) cands.push(low.slice(0, -3) + 'y');
      if (low.endsWith('ed') && low.length > 3) {
        cands.push(low.slice(0, -2));
        cands.push(low.slice(0, -1));
      }
      if (low.endsWith('ing') && low.length > 4) {
        cands.push(low.slice(0, -3));
        cands.push(low.slice(0, -3) + 'e');
        if (low.length > 5 && low[low.length - 4] === low[low.length - 5]) {
          cands.push(low.slice(0, -4));
        }
      }
      if (low.endsWith('ly') && low.length > 4) cands.push(low.slice(0, -2));

      var found = null;
      var matchedKey = low;
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i];
        if (idxMap[c] && idxMap[c].vi) {
          found = idxMap[c];
          matchedKey = c;
          break;
        }
      }

      var mini = MINI_VI_MAP[low] || MINI_VI_MAP[matchedKey] || null;
      var phrase = null;
      if (mini && mini.phrase) {
        phrase = { w: mini.phrase, pos: mini.phrasePos || 'Cụm từ', vi: mini.phraseVi };
      } else {
        phrase = findRelatedPhrase(matchedKey, idxMap);
      }

      if (found) {
        return {
          query: clean,
          w: found.w || clean,
          ipa: found.ipa || '',
          pos: normalizePos(found.pos || (mini && mini.pos) || ''),
          vi: found.vi || (mini && mini.vi) || '',
          band: found.band || found.cefr || '',
          ex: found.ex || '',
          inIndex: true,
          phrase: phrase
        };
      }
      if (mini) {
        return {
          query: clean,
          w: clean.toLowerCase(),
          ipa: '',
          pos: mini.pos,
          vi: mini.vi,
          band: '',
          ex: '',
          inIndex: false,
          phrase: phrase
        };
      }
      return {
        query: clean,
        w: clean,
        ipa: '',
        pos: 'Tra cứu trực tuyến',
        vi: 'Chưa có sẵn trong kho nội bộ — nhấn "Mở Từ điển AI" hoặc Cambridge để dịch sâu.',
        band: '',
        ex: '',
        inIndex: false,
        phrase: phrase
      };
    }

    function ensurePortal() {
      if (portalEl) return portalEl;
      var el = document.createElement('div');
      el.id = 'bfWordPortal';
      el.className = 'hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Cổng dịch nhanh');
      document.body.appendChild(el);
      portalEl = el;
      return el;
    }

    function closePortal() {
      if (activeAnchorEl) {
        activeAnchorEl.classList.remove('is-active');
        activeAnchorEl = null;
      }
      if (portalEl) {
        portalEl.classList.remove('is-open');
        portalEl.classList.add('hidden');
      }
    }

    function speakWord(text) {
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(String(text || ''));
          u.lang = 'en-GB';
          u.rate = 0.92;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    function isWordSaved(w) {
      try {
        var low = String(w || '').toLowerCase();
        var bank = (typeof state !== 'undefined' && state && Array.isArray(state.vocabBank)) ? state.vocabBank : [];
        return bank.some(function (item) {
          return String(item.word || '').toLowerCase() === low;
        });
      } catch (e) {
        return false;
      }
    }

    function saveWordToVocab(data) {
      try {
        if (typeof state === 'undefined' || !state) return false;
        if (!Array.isArray(state.vocabBank)) state.vocabBank = [];
        var low = String(data.w || '').toLowerCase();
        if (!isWordSaved(low)) {
          state.vocabBank.unshift({
            word: data.w,
            ipa: data.ipa || '',
            meaning: data.vi || '',
            band: data.band || 'B1–B2',
            example: data.ex || ''
          });
          if (typeof saveState === 'function') saveState();
          if (typeof showToast === 'function') showToast('Đã lưu "' + data.w + '" vào Bộ thẻ Từ vựng!');
        }
        return true;
      } catch (e) {
        return false;
      }
    }

    function openInVocabDict(word) {
      closePortal();
      // Close active quiz modals gently only if user clicks to jump into Dictionary
      var gm = document.getElementById('grammarModal');
      var vm = document.getElementById('vocabModal');
      if (gm && !gm.classList.contains('hidden')) gm.classList.add('hidden');
      if (vm && !vm.classList.contains('hidden')) vm.classList.add('hidden');
      if (typeof cleanupGrammarQuizHooks === 'function') cleanupGrammarQuizHooks();
      if (typeof switchView === 'function') switchView('tools');
      setTimeout(function () {
        var inp = document.getElementById('vocabLookupInput');
        var btn = document.getElementById('vocabLookupBtn');
        if (inp) {
          inp.value = word;
          inp.focus();
          inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (btn) btn.click();
      }, 120);
    }

    function positionPortal(anchorRect) {
      var el = ensurePortal();
      el.classList.remove('is-below');
      var pRect = el.getBoundingClientRect();
      var vw = window.innerWidth || document.documentElement.clientWidth || 390;
      var vh = window.innerHeight || document.documentElement.clientHeight || 720;

      var top = anchorRect.top - pRect.height - 10;
      var isBelow = false;
      if (top < 12) {
        top = anchorRect.bottom + 10;
        isBelow = true;
      }
      if (top + pRect.height > vh - 12) {
        top = Math.max(12, vh - pRect.height - 12);
      }

      var centerX = anchorRect.left + anchorRect.width / 2;
      var left = centerX - pRect.width / 2;
      if (left < 12) left = 12;
      if (left + pRect.width > vw - 12) left = Math.max(12, vw - pRect.width - 12);

      el.style.top = Math.round(top) + 'px';
      el.style.left = Math.round(left) + 'px';
      el.classList.toggle('is-below', isBelow);

      var arrow = el.querySelector('.bf-wp-arrow');
      if (arrow) {
        var relX = Math.max(18, Math.min(pRect.width - 18, centerX - left));
        arrow.style.left = Math.round(relX) + 'px';
        arrow.style.marginLeft = '-5px';
      }
    }

    function openPortalForWord(rawWord, anchorEl, rectFallback) {
      var data = lookupWordData(rawWord);
      if (!data) return;
      var el = ensurePortal();

      if (activeAnchorEl) activeAnchorEl.classList.remove('is-active');
      activeAnchorEl = anchorEl || null;
      if (activeAnchorEl) activeAnchorEl.classList.add('is-active');

      var saved = isWordSaved(data.w);
      var slug = encodeURIComponent(String(data.w || data.query).toLowerCase().trim().replace(/\s+/g, '-'));
      var cambridgeUrl = 'https://dictionary.cambridge.org/dictionary/english-vietnamese/' + slug;

      var phraseHtml = '';
      if (data.phrase) {
        phraseHtml =
          '<div class="bf-wp-phrase">' +
            '<div class="bf-wp-phrase-w">' + esc(data.phrase.w) + '</div>' +
            '<div class="bf-wp-pos">' + esc(data.phrase.pos) + '</div>' +
            '<div class="bf-wp-meaning" style="font-size:13px;">' + esc(data.phrase.vi) + '</div>' +
          '</div>';
      }

      el.innerHTML =
        '<div class="bf-wp-head">' +
          '<span class="bf-wp-title">&ldquo;' + esc(data.query) + '&rdquo;</span>' +
          '<button type="button" class="bf-wp-close" id="bfWpCloseBtn" aria-label="Đóng">&times;</button>' +
        '</div>' +
        '<div class="bf-wp-word">' + esc(data.w) +
          (data.ipa ? '<span class="bf-wp-ipa">' + esc(data.ipa) + '</span>' : '') +
        '</div>' +
        '<div class="bf-wp-pos">' + esc(data.pos) + (data.band ? ' &middot; ' + esc(data.band) : '') + '</div>' +
        '<div class="bf-wp-meaning">' + esc(data.vi) + '</div>' +
        phraseHtml +
        '<div class="bf-wp-actions">' +
          '<button type="button" class="bf-wp-btn" id="bfWpSpeakBtn">🔊 Nghe</button>' +
          '<button type="button" class="bf-wp-btn bf-wp-btn-save' + (saved ? ' is-saved' : '') + '" id="bfWpSaveBtn">' + (saved ? '✓ Đã lưu thẻ' : '+ Lưu thẻ') + '</button>' +
          '<button type="button" class="bf-wp-btn" id="bfWpDictBtn">📖 Từ điển</button>' +
        '</div>' +
        '<a class="bf-wp-cambridge" href="' + cambridgeUrl + '" target="_blank" rel="noopener noreferrer">' +
          'Tra sâu trên Cambridge (Anh-Việt) &#8599;' +
        '</a>' +
        '<div class="bf-wp-arrow"></div>';

      el.classList.remove('hidden');
      var rect = anchorEl ? anchorEl.getBoundingClientRect() : rectFallback;
      if (rect) positionPortal(rect);
      requestAnimationFrame(function () {
        el.classList.add('is-open');
      });

      var closeBtn = el.querySelector('#bfWpCloseBtn');
      if (closeBtn) closeBtn.addEventListener('click', closePortal);
      var speakBtn = el.querySelector('#bfWpSpeakBtn');
      if (speakBtn) speakBtn.addEventListener('click', function () { speakWord(data.w); });
      var saveBtn = el.querySelector('#bfWpSaveBtn');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          if (saveWordToVocab(data)) {
            saveBtn.classList.add('is-saved');
            saveBtn.textContent = '✓ Đã lưu thẻ';
          }
        });
      }
      var dictBtn = el.querySelector('#bfWpDictBtn');
      if (dictBtn) dictBtn.addEventListener('click', function () { openInVocabDict(data.w); });
    }

    // Decorate English words in quiz prompts (Grammar & Vocabulary) with clickable .bf-word-link spans
    function tokenizeElementWords(rootEl) {
      if (!rootEl) return;
      var targets = rootEl.querySelectorAll('h3, h4, .text-xl, .text-2xl, .text-lg');
      for (var t = 0; t < targets.length; t++) {
        var el = targets[t];
        if (el.getAttribute('data-bf-tokenized') === '1') continue;
        // Skip elements that contain buttons, inputs, selects, or Vietnamese-only instructions
        if (el.closest('button, a, input, select, textarea')) continue;
        var rawTxt = el.textContent || '';
        // Only tokenize if it has meaningful English words (3+ letters) and looks like an English sentence/prompt
        var enWords = rawTxt.match(/[A-Za-z][A-Za-z'’-]{1,}/g) || [];
        var hasViDiacritics = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(rawTxt);
        if (enWords.length < 2 || hasViDiacritics) continue;

        el.setAttribute('data-bf-tokenized', '1');
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
        var textNodes = [];
        var node;
        while ((node = walker.nextNode())) {
          if (node.parentNode && node.parentNode.classList && node.parentNode.classList.contains('bf-word-link')) continue;
          if (/[A-Za-z]{2,}/.test(node.nodeValue || '')) textNodes.push(node);
        }
        for (var n = 0; n < textNodes.length; n++) {
          var tn = textNodes[n];
          var val = tn.nodeValue || '';
          var frag = document.createDocumentFragment();
          var regex = /([A-Za-z][A-Za-z'’-]{1,})/g;
          var lastIdx = 0;
          var m;
          while ((m = regex.exec(val)) !== null) {
            if (m.index > lastIdx) frag.appendChild(document.createTextNode(val.slice(lastIdx, m.index)));
            var span = document.createElement('span');
            span.className = 'bf-word-link';
            span.setAttribute('data-bf-word', m[1]);
            span.setAttribute('title', 'Nhấn để dịch nhanh "' + m[1] + '"');
            span.textContent = m[1];
            frag.appendChild(span);
            lastIdx = regex.lastIndex;
          }
          if (lastIdx < val.length) frag.appendChild(document.createTextNode(val.slice(lastIdx)));
          if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
        }
      }
    }

    // Observe Grammar & Vocab modals to auto-tokenize newly rendered questions
    function attachObservers() {
      var gm = document.getElementById('grammarModalBody');
      var vm = document.getElementById('vocabModalBody');
      var scheduleTokenize = function (el) {
        if (!el) return;
        setTimeout(function () { tokenizeElementWords(el); }, 40);
      };
      if (gm && typeof MutationObserver !== 'undefined') {
        new MutationObserver(function () { scheduleTokenize(gm); }).observe(gm, { childList: true, subtree: false });
      }
      if (vm && typeof MutationObserver !== 'undefined') {
        new MutationObserver(function () { scheduleTokenize(vm); }).observe(vm, { childList: true, subtree: false });
      }
    }

    // Single-click handler on .bf-word-link tokens
    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (portalEl && portalEl.contains(target)) return;
      var wordSpan = target && target.closest ? target.closest('.bf-word-link') : null;
      if (wordSpan) {
        ev.stopPropagation();
        var w = wordSpan.getAttribute('data-bf-word') || wordSpan.textContent;
        openPortalForWord(w, wordSpan, null);
        return;
      }
      if (portalEl && !portalEl.classList.contains('hidden')) {
        closePortal();
      }
    });

    // Double-click anywhere on English text inside BandForge study views to translate instantly!
    document.addEventListener('dblclick', function (ev) {
      var target = ev.target;
      if (!target || (target.closest && target.closest('input, textarea, select, #bfWordPortal'))) return;
      try {
        var sel = window.getSelection ? window.getSelection() : null;
        var text = sel ? String(sel.toString() || '').trim() : '';
        if (!text || text.length > 42 || !/[A-Za-z]{2,}/.test(text)) return;
        var rect = (sel && sel.rangeCount > 0) ? sel.getRangeAt(0).getBoundingClientRect() : null;
        openPortalForWord(text, null, rect);
      } catch (e) {}
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closePortal();
    });

    window.addEventListener('resize', function () {
      if (portalEl && !portalEl.classList.contains('hidden') && activeAnchorEl) {
        positionPortal(activeAnchorEl.getBoundingClientRect());
      }
    });

    // Expose public API for BandForge.ai modules & testing
    window.BandForgeWordPortal = {
      version: 'v105',
      grammarTimerSeconds: 40,
      vocabTimerSeconds: 20,
      open: openPortalForWord,
      close: closePortal,
      lookup: lookupWordData,
      tokenize: tokenizeElementWords
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachObservers);
    } else {
      attachObservers();
    }
  })();
