(function () {
      'use strict';

      var PDF_DB_NAME = 'BandForgePdfDB_v1';
      var PDF_STORE = 'pdfs';
      var PDF_DB_VER = 1;
      var pdfMem = new Map();
      var pdfDbPromise = null;
      var pdfIdbOk = typeof indexedDB !== 'undefined';
      var activePdfBlobUrl = null;

      function normStr(s) {
        return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
      }

      function openPdfDb() {
        if (!pdfIdbOk) return Promise.resolve(null);
        if (pdfDbPromise) return pdfDbPromise;
        pdfDbPromise = new Promise(function (resolve) {
          try {
            var req = indexedDB.open(PDF_DB_NAME, PDF_DB_VER);
            req.onupgradeneeded = function (e) {
              var db = e.target.result;
              if (!db.objectStoreNames.contains(PDF_STORE)) {
                db.createObjectStore(PDF_STORE, { keyPath: 'key' });
              }
            };
            req.onsuccess = function (e) { resolve(e.target.result); };
            req.onerror = function () { pdfIdbOk = false; resolve(null); };
          } catch (err) {
            pdfIdbOk = false;
            resolve(null);
          }
        });
        return pdfDbPromise;
      }

      function savePdfFile(file) {
        var rec = {
          key: normStr(file.name),
          name: file.name,
          size: file.size || 0,
          blob: file,
          savedAt: Date.now()
        };
        pdfMem.set(rec.key, rec);
        return openPdfDb().then(function (db) {
          if (!db) return rec;
          return new Promise(function (resolve, reject) {
            var tx = db.transaction(PDF_STORE, 'readwrite');
            tx.objectStore(PDF_STORE).put(rec);
            tx.oncomplete = function () { resolve(rec); };
            tx.onerror = function () { reject(tx.error || new Error('IndexedDB PDF write error')); };
          });
        });
      }

      function listPdfMeta() {
        return openPdfDb().then(function (db) {
          if (!db) {
            var out = [];
            pdfMem.forEach(function (v) { out.push({ key: v.key, name: v.name, size: v.size }); });
            return out;
          }
          return new Promise(function (resolve) {
            var out = [];
            var tx = db.transaction(PDF_STORE, 'readonly');
            var req = tx.objectStore(PDF_STORE).openCursor();
            req.onsuccess = function (e) {
              var cursor = e.target.result;
              if (cursor) {
                var v = cursor.value;
                out.push({ key: v.key, name: v.name, size: v.size || 0 });
                cursor.continue();
              } else {
                out.sort(function (a, b) { return a.name.localeCompare(b.name); });
                resolve(out);
              }
            };
            req.onerror = function () { resolve([]); };
          });
        });
      }

      function getPdfByKey(key) {
        var k = normStr(key);
        if (pdfMem.has(k)) return Promise.resolve(pdfMem.get(k));
        return openPdfDb().then(function (db) {
          if (!db) return null;
          return new Promise(function (resolve) {
            var tx = db.transaction(PDF_STORE, 'readonly');
            var req = tx.objectStore(PDF_STORE).get(k);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { resolve(null); };
          });
        });
      }

      function clearAllPdfs() {
        pdfMem.clear();
        return openPdfDb().then(function (db) {
          if (!db) return;
          return new Promise(function (resolve) {
            var tx = db.transaction(PDF_STORE, 'readwrite');
            tx.objectStore(PDF_STORE).clear();
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { resolve(); };
          });
        });
      }

      function getLeftCol(qBox) {
        if (!qBox || !qBox.parentElement) return null;
        return qBox.parentElement.previousElementSibling || null;
      }

      function getActiveExamTitle(qBox) {
        // Read ONLY the active test title, never all <option> elements
        var sel = document.getElementById('practiceItemSelect');
        if (sel && sel.options && sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) {
          var t = String(sel.options[sel.selectedIndex].textContent || '').trim();
          if (t) return t;
        }
        var leftCol = getLeftCol(qBox);
        if (leftCol) {
          var h3 = leftCol.querySelector('h3');
          if (h3 && h3.textContent) return String(h3.textContent).trim();
        }
        return '';
      }

      function getAllExamItems() {
        var out = [];
        try {
          if (typeof USER_UPLOADED_IELTS_PACK_V1 !== 'undefined' && Array.isArray(USER_UPLOADED_IELTS_PACK_V1)) {
            return USER_UPLOADED_IELTS_PACK_V1;
          }
        } catch (e) {}
        if (window.__BF_DATA__ && typeof window.__BF_DATA__ === 'object') {
          var keys = Object.keys(window.__BF_DATA__);
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            if (k.indexOf('CAMBRIDGE_') === 0 && Array.isArray(window.__BF_DATA__[k])) {
              for (var j = 0; j < window.__BF_DATA__[k].length; j++) {
                out.push(window.__BF_DATA__[k][j]);
              }
            }
          }
        }
        return out;
      }

      function findActiveExamItemByTitle(activeTitle) {
        if (!activeTitle) return null;
        var all = getAllExamItems();
        var normTarget = normStr(activeTitle);
        for (var i = 0; i < all.length; i++) {
          var it = all[i];
          if (it && it.title === activeTitle) return it;
        }
        for (var j = 0; j < all.length; j++) {
          var it2 = all[j];
          if (it2 && it2.title && normStr(it2.title) === normTarget) return it2;
        }
        return null;
      }

      function detectCamBookAndPage(text) {
        var txt = String(text || '');
        var book = null;
        var mBook = txt.match(/Cambridge\s*(?:IELTS\s*)?(\d{1,2})\b/i) || txt.match(/\bCam\s*(\d{1,2})\b/i);
        if (mBook) book = parseInt(mBook[1], 10);

        var page = 1;
        var mPage = txt.match(/Book\s*pp?\.\s*(\d{1,3})/i) || txt.match(/PDF\s*pp?\.?\s*(\d{1,3})/i);
        if (mPage) {
          page = parseInt(mPage[1], 10) + (txt.match(/Book\s*pp?\./i) ? 2 : 0);
        }
        return { book: book, page: page };
      }

      function matchPdfForBook(pdfItems, bookNum) {
        if (!bookNum || !pdfItems.length) return null;
        var numStr = String(bookNum);
        var exactPatterns = [
          new RegExp('^' + numStr + '\\.pdf$', 'i'),
          new RegExp('cam(?:bridge)?[\\s_\\-]*(?:ielts[\\s_\\-]*)?' + numStr + '(?:\\D|$)', 'i'),
          new RegExp('ielts[\\s_\\-]*cambridge[\\s_\\-]*' + numStr + '(?:\\D|$)', 'i')
        ];
        for (var p = 0; p < exactPatterns.length; p++) {
          for (var i = 0; i < pdfItems.length; i++) {
            var nm = pdfItems[i].name;
            if (/audio\s*script/i.test(nm)) continue;
            if (exactPatterns[p].test(nm)) return pdfItems[i];
          }
        }
        return null;
      }

      function inferQuestionControlTypes(item) {
        if (!item || !Array.isArray(item.questions) || !item.questions.length) return [];
        var qs = item.questions;
        var rawTypes = qs.map(function (qObj) {
          var ans = String((qObj && qObj.answer) || '').trim();
          var first = ans.split('|')[0].trim();
          var up = first.toUpperCase();
          if (up === 'TRUE' || up === 'FALSE') return { kind: 'tfng' };
          if (up === 'YES' || up === 'NO') return { kind: 'ynng' };
          if (up === 'NOT GIVEN') return { kind: 'ng_pending' };
          if (/^(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i.test(first) && first === first.toLowerCase()) {
            return { kind: 'roman' };
          }
          if (/^[A-I]$/.test(first)) {
            return { kind: 'letter', code: first.charCodeAt(0) };
          }
          return { kind: 'text' };
        });

        for (var i = 0; i < rawTypes.length; i++) {
          if (rawTypes[i].kind === 'ng_pending') {
            var resolved = 'tfng';
            for (var d = 1; d <= 6; d++) {
              if (i - d >= 0 && (rawTypes[i - d].kind === 'tfng' || rawTypes[i - d].kind === 'ynng')) {
                resolved = rawTypes[i - d].kind; break;
              }
              if (i + d < rawTypes.length && (rawTypes[i + d].kind === 'tfng' || rawTypes[i + d].kind === 'ynng')) {
                resolved = rawTypes[i + d].kind; break;
              }
            }
            rawTypes[i] = { kind: resolved };
          }
        }

        var idx = 0;
        while (idx < rawTypes.length) {
          if (rawTypes[idx].kind === 'letter') {
            var start = idx;
            var maxCode = 68; // at least 'D'
            while (idx < rawTypes.length && rawTypes[idx].kind === 'letter') {
              if (rawTypes[idx].code > maxCode) maxCode = rawTypes[idx].code;
              idx++;
            }
            var capCode = maxCode <= 68 ? 68 : (maxCode <= 71 ? 71 : 73); // D, G, or I
            var letters = [];
            for (var c = 65; c <= capCode; c++) letters.push(String.fromCharCode(c));
            for (var k = start; k < idx; k++) {
              rawTypes[k] = { kind: 'letter', options: letters };
            }
          } else {
            idx++;
          }
        }
        return rawTypes;
      }

      function enhanceIeltsQuestionControls(qBox, activeItem) {
        if (!qBox || qBox.dataset.bfV114IeltsUi === '1') return;
        qBox.dataset.bfV114IeltsUi = '1';

        var types = inferQuestionControlTypes(activeItem);
        var inputs = qBox.querySelectorAll('input[data-q-idx]');
        if (!inputs.length || !types.length) return;

        var contentText = String((activeItem && activeItem.content) || '');
        var wordLimitHint = '';
        var wlMatch = contentText.match(/(ONE WORD AND\/OR A NUMBER|NO MORE THAN (?:TWO|THREE) WORDS(?: AND\/OR A NUMBER)?|ONE WORD ONLY)/i);
        if (wlMatch) wordLimitHint = wlMatch[1].toUpperCase();

        var chipGroups = [];

        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          var qIdx = parseInt(inp.getAttribute('data-q-idx'), 10);
          var spec = types[qIdx];
          if (!spec) continue;

          if (spec.kind === 'text') {
            var badge = document.createElement('div');
            badge.className = 'text-[10px] font-bold uppercase tracking-wide text-amber-300/90';
            badge.textContent = wordLimitHint ? ('✍️ Điền từ · ' + wordLimitHint) : '✍️ Điền từ / Số (Gap-fill)';
            inp.parentElement.insertBefore(badge, inp);
            continue;
          }

          var options = [];
          var labelText = '';
          if (spec.kind === 'tfng') {
            options = ['TRUE', 'FALSE', 'NOT GIVEN'];
            labelText = 'Chọn TRUE / FALSE / NOT GIVEN';
          } else if (spec.kind === 'ynng') {
            options = ['YES', 'NO', 'NOT GIVEN'];
            labelText = 'Chọn YES / NO / NOT GIVEN';
          } else if (spec.kind === 'roman') {
            options = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
            labelText = 'Chọn Heading (i–x)';
          } else if (spec.kind === 'letter') {
            options = spec.options || ['A', 'B', 'C', 'D'];
            labelText = options.length <= 4 ? 'Trắc nghiệm (A–D)' : 'Ghép nối / Chọn chữ cái (' + options[0] + '–' + options[options.length - 1] + ')';
          }

          var wrap = document.createElement('div');
          wrap.className = 'space-y-1.5';
          var cap = document.createElement('div');
          cap.className = 'text-[10px] font-bold uppercase tracking-wide text-sky-300/90';
          cap.textContent = '🎯 ' + labelText;
          wrap.appendChild(cap);

          var row = document.createElement('div');
          row.className = 'flex flex-wrap gap-1.5';
          var btns = [];

          for (var oi = 0; oi < options.length; oi++) {
            var optVal = options[oi];
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = optVal;
            btn.dataset.optVal = optVal;
            btn.className = 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
            (function (targetInput, allBtns, chosenVal, thisBtn) {
              thisBtn.addEventListener('click', function () {
                targetInput.value = chosenVal;
                targetInput.dispatchEvent(new Event('input', { bubbles: true }));
                for (var bi = 0; bi < allBtns.length; bi++) {
                  allBtns[bi].className = allBtns[bi] === thisBtn
                    ? 'px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold border border-indigo-400 shadow-sm transition'
                    : 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
                }
              });
            })(inp, btns, optVal, btn);
            btns.push(btn);
            row.appendChild(btn);
          }

          chipGroups.push({ inp: inp, btns: btns });
          wrap.appendChild(row);
          inp.classList.add('hidden');
          inp.parentElement.insertBefore(wrap, inp);
        }

        var retakeBtn = document.getElementById('retakeObjectiveBtn');
        if (retakeBtn && retakeBtn.dataset.bfV114RetakeHook !== '1') {
          retakeBtn.dataset.bfV114RetakeHook = '1';
          retakeBtn.addEventListener('click', function () {
            for (var gi = 0; gi < chipGroups.length; gi++) {
              chipGroups[gi].inp.value = '';
              var bList = chipGroups[gi].btns;
              for (var bi = 0; bi < bList.length; bi++) {
                bList[bi].className = 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
              }
            }
          });
        }
      }

      function injectPdfViewerPanel(qBox, activeItem, activeTitle) {
        var leftCol = getLeftCol(qBox);
        if (!leftCol) return;
        if (leftCol.querySelector('#bfPdfViewerPanel')) return;

        var fullText = activeItem
          ? (activeItem.title + '\n' + (activeItem.content || ''))
          : (activeTitle || '');
        var info = detectCamBookAndPage(fullText);

        var panel = document.createElement('div');
        panel.id = 'bfPdfViewerPanel';
        panel.className = 'rounded-xl bg-slate-900/80 border border-indigo-500/35 p-3 space-y-2.5';
        panel.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="text-xs font-bold text-indigo-300">📖 Xem trang đề PDF gốc (IndexedDB · v114)</div>' +
            '<div id="bfPdfStats" class="text-[11px] text-slate-400">Đang kiểm tra kho PDF...</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<label class="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer transition">' +
              '📂 Nạp nhiều file PDF Cambridge' +
              '<input id="bfBulkPdfInput" type="file" accept="application/pdf,.pdf" multiple class="hidden" />' +
            '</label>' +
            '<button type="button" id="bfTogglePdfFrameBtn" class="hidden px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 transition">👁️ Ẩn/Hiện PDF</button>' +
            '<a id="bfOpenPdfTabLink" target="_blank" rel="noopener" class="hidden px-2.5 py-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white text-xs font-semibold transition">↗ Mở PDF toàn màn hình</a>' +
            '<button type="button" id="bfClearPdfLibBtn" class="px-2.5 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-xs font-semibold border border-rose-500/30 transition">🗑️ Xóa kho PDF</button>' +
          '</div>' +
          '<div id="bfPdfControlsRow" class="hidden flex flex-wrap items-center gap-2">' +
            '<select id="bfPdfSelect" class="flex-1 min-w-[160px] rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 px-2.5 py-1.5"></select>' +
            '<div class="inline-flex items-center gap-1">' +
              '<button type="button" id="bfPdfPrevPage" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700">-1</button>' +
              '<span class="text-[11px] text-slate-400">Trang</span>' +
              '<input id="bfPdfPageInput" type="number" min="1" value="' + info.page + '" class="w-14 rounded bg-slate-950 border border-slate-700 text-xs text-white px-2 py-1 text-center" />' +
              '<button type="button" id="bfPdfNextPage" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700">+1</button>' +
            '</div>' +
          '</div>' +
          '<div id="bfPdfFrameWrap" class="hidden rounded-lg overflow-hidden border border-slate-700 bg-slate-950">' +
            '<iframe id="bfPdfIframe" title="Cambridge PDF Viewer" class="w-full h-[520px] bg-white"></iframe>' +
          '</div>';

        // Insert right below the title/select header so the test picker stays cleanly at top
        var headerRow = leftCol.firstElementChild;
        if (headerRow && headerRow.nextSibling) {
          leftCol.insertBefore(panel, headerRow.nextSibling);
        } else {
          leftCol.insertBefore(panel, leftCol.firstChild);
        }

        var statsEl = panel.querySelector('#bfPdfStats');
        var bulkPdfInput = panel.querySelector('#bfBulkPdfInput');
        var toggleBtn = panel.querySelector('#bfTogglePdfFrameBtn');
        var openTabLink = panel.querySelector('#bfOpenPdfTabLink');
        var clearBtn = panel.querySelector('#bfClearPdfLibBtn');
        var ctrlRow = panel.querySelector('#bfPdfControlsRow');
        var pdfSelect = panel.querySelector('#bfPdfSelect');
        var pageInput = panel.querySelector('#bfPdfPageInput');
        var prevBtn = panel.querySelector('#bfPdfPrevPage');
        var nextBtn = panel.querySelector('#bfPdfNextPage');
        var frameWrap = panel.querySelector('#bfPdfFrameWrap');
        var iframeEl = panel.querySelector('#bfPdfIframe');

        var currentKey = null;

        function renderPdfAtPage(key, pageNum) {
          var p = Math.max(1, parseInt(pageNum, 10) || 1);
          pageInput.value = String(p);
          return getPdfByKey(key).then(function (rec) {
            if (!rec || !rec.blob) return;
            currentKey = key;
            if (activePdfBlobUrl) {
              try { URL.revokeObjectURL(activePdfBlobUrl); } catch (e) {}
            }
            activePdfBlobUrl = URL.createObjectURL(rec.blob);
            var urlWithPage = activePdfBlobUrl + '#page=' + p + '&view=FitH';
            iframeEl.src = urlWithPage;
            openTabLink.href = urlWithPage;
            openTabLink.classList.remove('hidden');
            toggleBtn.classList.remove('hidden');
            frameWrap.classList.remove('hidden');
          });
        }

        function refreshPdfUI() {
          listPdfMeta().then(function (items) {
            var totalBytes = 0;
            for (var i = 0; i < items.length; i++) totalBytes += items[i].size || 0;
            var mb = (totalBytes / (1024 * 1024)).toFixed(1);
            if (!items.length) {
              statsEl.textContent = 'Kho PDF trống (0 file) — Nạp file PDF sách Cambridge để xem đề song song';
              ctrlRow.classList.add('hidden');
              frameWrap.classList.add('hidden');
              toggleBtn.classList.add('hidden');
              openTabLink.classList.add('hidden');
              return;
            }
            statsEl.textContent = items.length + ' file PDF · ' + mb + ' MB (IndexedDB)';
            ctrlRow.classList.remove('hidden');
            var opts = ['<option value="">-- Chọn file PDF (' + items.length + ') --</option>'];
            for (var j = 0; j < items.length; j++) {
              var escN = items[j].name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
              opts.push('<option value="' + items[j].key.replace(/"/g, '&quot;') + '">' + escN + '</option>');
            }
            pdfSelect.innerHTML = opts.join('');

            var matched = matchPdfForBook(items, info.book);
            if (matched) {
              pdfSelect.value = matched.key;
              renderPdfAtPage(matched.key, info.page);
            }
          });
        }

        bulkPdfInput.addEventListener('change', function (e) {
          var files = [];
          for (var i = 0; i < e.target.files.length; i++) {
            var f = e.target.files[i];
            if (f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf')) files.push(f);
          }
          e.target.value = '';
          if (!files.length) return;
          statsEl.textContent = 'Đang lưu ' + files.length + ' file PDF vào IndexedDB...';
          Promise.all(files.map(savePdfFile)).then(function () {
            refreshPdfUI();
          });
        });

        pdfSelect.addEventListener('change', function (e) {
          if (e.target.value) renderPdfAtPage(e.target.value, pageInput.value);
        });
        pageInput.addEventListener('change', function () {
          if (currentKey) renderPdfAtPage(currentKey, pageInput.value);
        });
        prevBtn.addEventListener('click', function () {
          if (currentKey) renderPdfAtPage(currentKey, Math.max(1, (parseInt(pageInput.value, 10) || 1) - 1));
        });
        nextBtn.addEventListener('click', function () {
          if (currentKey) renderPdfAtPage(currentKey, (parseInt(pageInput.value, 10) || 1) + 1);
        });
        toggleBtn.addEventListener('click', function () {
          frameWrap.classList.toggle('hidden');
        });
        clearBtn.addEventListener('click', function () {
          if (typeof confirm === 'function' && !confirm('Xóa toàn bộ file PDF đã lưu trong trình duyệt?')) return;
          clearAllPdfs().then(refreshPdfUI);
        });

        refreshPdfUI();
      }

      function runEnhancer() {
        var qBox = document.getElementById('practiceQuestionsBox');
        if (!qBox) return;
        var activeTitle = getActiveExamTitle(qBox);
        var activeItem = findActiveExamItemByTitle(activeTitle);
        enhanceIeltsQuestionControls(qBox, activeItem);
        injectPdfViewerPanel(qBox, activeItem, activeTitle);
      }

      window.BandForgePdfAndIeltsUI = {
        listPdfs: listPdfMeta,
        clearAllPdfs: clearAllPdfs,
        enhance: runEnhancer
      };

      if (typeof MutationObserver !== 'undefined' && document.body) {
        var obs = new MutationObserver(function () {
          if (document.getElementById('practiceQuestionsBox')) runEnhancer();
        });
        obs.observe(document.body, { childList: true, subtree: true });
      }
      runEnhancer();
    })();
