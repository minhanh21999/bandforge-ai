    // =========================================================================
    // BandForge.ai — v116 Real-PDF Page Auto-Jump + Section Quick-Jump +
    // 1-Tap Calibration + Local IndexedDB PDF Viewer + IELTS Q1-Q40 Controls
    // =========================================================================
    (function () {
      var PDF_DB_NAME = 'BandForgePdfDB_v1';
      var PDF_DB_VER = 1;
      var PDF_STORE = 'pdfs';
      var OFFSET_LS_KEY = 'bf_pdf_offset_v116';
      var pdfDbPromise = null;
      var pdfMem = new Map();
      var activePdfBlobUrl = null;

      // Exact real PDF page index scanned from user's 17 Cambridge PDFs (Books 1-9, 11, 13-17, 19-20)
      var CAMBRIDGE_PDF_PAGE_MAP = {"1":{"p":162,"t":{"1":{"l":18,"l2":20,"l3":22,"l4":24,"r":26,"r1":26,"r2":30,"r3":34,"w":37,"w1":37,"w2":38,"s":39,"l1":18},"2":{"l":40,"r":46,"r1":46,"r2":50,"r3":54,"w":57,"w1":57,"w2":58,"l1":40},"3":{"l":60,"l1":60,"l2":62,"l3":63,"l4":64,"r":66,"r1":66,"r2":66,"r3":74,"w":78,"w1":78,"w2":79},"4":{"l":81,"l1":81,"l2":83,"l3":84,"l4":85,"r":86,"r1":86,"r2":90,"r3":93,"w":97,"w1":97,"w2":98}},"k":136,"sc":113},"2":{"p":81,"t":{"1":{"l":3,"l1":3,"r":6,"r1":6,"r2":8,"r3":10,"w":12,"w1":12,"w2":13,"s":13},"2":{"l":14,"l1":14,"l3":16,"r":17,"r1":17,"r2":19,"r3":21,"w":23,"w1":23,"w2":24,"s":24},"3":{"l":25,"l1":25,"r":29,"r1":29,"r2":31,"r3":32,"w":34,"w1":34,"w2":35,"s":35},"4":{"l":36,"l1":36,"r":39,"r1":39,"r2":41,"r3":43,"w":45,"w1":45,"w2":46,"s":46}},"k":71,"sc":61},"3":{"p":179,"t":{"1":{"l":13,"l1":13,"l3":16,"l4":17,"r":19,"r1":19,"r2":24,"r3":28,"w":32,"w1":32,"w2":33,"s":34},"2":{"l":35,"l1":35,"l2":37,"l3":39,"r":43,"r1":43,"r2":47,"r3":52,"w":56,"w1":56,"w2":57,"s":58},"3":{"l":59,"l1":59,"l3":62,"r":65,"r1":65,"r2":69,"r3":74,"w":78,"w1":78,"w2":79,"s":80},"4":{"l":81,"l1":81,"l2":83,"r":89,"r1":89,"r2":93,"r3":97,"w":102,"w1":102,"w2":103,"s":104}},"k":154,"sc":132},"4":{"p":101,"t":{"1":{"l":7,"l2":7,"l3":9,"l4":12,"r":13,"r1":13,"r2":18,"r3":22,"w":26,"w1":26,"w2":27,"s":28,"l1":7},"2":{"l":29,"l1":29,"l2":33,"l3":35,"l4":37,"r":39,"r1":39,"r2":43,"r3":47,"w":51,"w1":51,"w2":52,"s":53},"3":{"l":54,"l1":54,"l2":56,"l3":58,"l4":60,"r":62,"r1":62,"r2":67,"r3":71,"w":75,"w1":75,"w2":76,"s":77},"4":{"l":78,"l1":78,"l2":79,"l3":81,"l4":83,"r":85,"r1":85,"r2":89,"r3":93,"w":97,"w1":97,"w2":98,"s":99}},"k":100},"5":{"p":178,"t":{"1":{"l":11,"l1":11,"l2":13,"l3":14,"l4":16,"r":17,"r1":17,"r2":21,"r3":25,"w":30,"w1":30,"w2":31,"s":32},"2":{"l":33,"l1":33,"l2":34,"l3":36,"l4":37,"r":39,"r1":39,"r2":44,"r3":49,"w":53,"w1":53,"w2":54,"s":55},"3":{"l":56,"l1":56,"l2":58,"l3":60,"l4":61,"r":63,"r1":63,"r2":67,"r3":72,"w":76,"w1":76,"s":78,"w2":77},"4":{"l":79,"l1":79,"l2":80,"l3":82,"l4":84,"r":86,"r1":86,"r2":90,"r3":95,"w":99,"w1":99,"w2":100,"s":101}},"k":153,"sc":129},"6":{"p":175,"t":{"1":{"l":10,"l1":10,"l2":12,"l3":14,"l4":16,"r":18,"r1":18,"r2":22,"r3":26,"w":30,"w1":30,"w2":31,"s":32},"2":{"l":33,"l1":33,"l2":35,"l3":37,"l4":38,"r":40,"r1":40,"r2":44,"r3":48,"w":52,"w1":52,"w2":53,"s":54},"3":{"l":55,"l1":55,"l2":57,"l3":59,"l4":61,"r":63,"r1":63,"r2":67,"r3":71,"w":75,"w1":75,"w2":76,"s":77},"4":{"l":78,"l1":78,"l2":79,"l3":81,"l4":83,"r":85,"r1":85,"r2":89,"r3":93,"w":98,"w1":98,"w2":99,"s":100}},"k":151,"sc":127},"7":{"p":177,"t":{"1":{"l":11,"l1":11,"l2":13,"l3":15,"l4":17,"r":19,"r1":19,"r2":23,"r3":27,"w":31,"w1":31,"w2":32},"2":{"l":34,"l1":34,"l2":35,"l3":37,"l4":39,"r":41,"r1":41,"r2":45,"r3":49,"w":54,"w1":54,"w2":55,"s":56},"3":{"l":57,"l1":57,"l2":59,"l3":61,"l4":64,"r":66,"r1":66,"r2":70,"r3":75,"w":79,"w1":79,"w2":80},"4":{"l":82,"l1":82,"l2":84,"l3":86,"l4":88,"r":90,"r1":90,"r2":93,"r3":97,"w":102,"w1":102,"w2":103,"s":104}},"k":153,"sc":130},"8":{"p":173,"t":{"1":{"l":9,"l1":9,"l2":11,"l3":13,"l4":15,"r":17,"r1":17,"r2":21,"r3":25,"w":29,"w1":29,"w2":30,"s":31},"2":{"l":32,"l1":32,"l2":34,"l3":36,"l4":38,"r":40,"r1":40,"r2":44,"r3":48,"w":52,"w1":52,"w2":53,"s":54},"3":{"l":55,"l1":55,"l2":58,"l3":60,"l4":62,"r":64,"r1":64,"r2":69,"r3":73,"w":77,"w1":77,"w2":78,"s":79},"4":{"l":80,"l1":80,"l2":81,"l3":83,"l4":85,"r":87,"r1":87,"r2":92,"r3":96,"w":100,"w1":100,"w2":101,"s":102}},"k":151,"sc":129},"9":{"p":165,"t":{"1":{"l":6,"l4":7,"r":9,"r1":9,"r2":13,"r3":17,"w":22,"w1":22,"w2":23,"s":24,"l1":6},"2":{"l":25,"l1":25,"l2":27,"l3":29,"l4":31,"r":33,"r1":33,"r2":37,"r3":41,"w":45,"w1":45,"w2":46,"s":47},"3":{"l":48,"l1":48,"l2":50,"l3":52,"l4":53,"r":55,"r1":55,"r2":59,"r3":63,"w":68,"w1":68,"w2":69,"s":70},"4":{"l":71,"l1":71,"l2":73,"l3":75,"l4":77,"r":79,"r1":79,"r2":83,"r3":88,"w":93,"w1":93,"w2":94}},"k":144,"sc":123},"11":{"p":146,"t":{"1":{"l":11,"l1":11,"l2":13,"l3":15,"l4":17,"r":19,"r1":19,"r2":22,"r3":26,"w":31,"w1":31,"w2":32,"s":33},"2":{"l":34,"l1":34,"l2":36,"l3":38,"l4":40,"r":42,"r1":42,"r2":46,"r3":50,"w":55,"w1":55,"w2":56,"s":57},"3":{"l":58,"l1":58,"l2":60,"l3":62,"l4":64,"r":66,"r1":66,"r2":70,"r3":74,"w":78,"w1":78,"w2":79,"s":80},"4":{"l":81,"l1":81,"l2":83,"l3":85,"l4":87,"r":88,"r1":88,"r2":92,"r3":97,"w":101,"w1":101,"w2":102,"s":103}},"k":125,"sc":104},"13":{"p":140,"t":{"1":{"l":9,"l1":9,"l2":10,"l3":12,"l4":14,"r":15,"r1":15,"r2":19,"r3":23,"w":29,"w1":29,"w2":29,"s":30},"2":{"l":31,"l1":31,"l4":36,"r":37,"r1":37,"r2":41,"r3":45,"w":50,"w1":50,"w2":51,"s":52},"3":{"l":53,"l2":54,"l4":53,"r":59,"r1":59,"r2":63,"r3":67,"w":72,"w1":72,"w2":73,"l1":53},"4":{"l":75,"l1":75,"l2":76,"l4":80,"r":81,"r1":81,"r2":84,"r3":88,"w":93,"w1":93,"w2":94,"s":95}},"k":116,"sc":96},"14":{"p":95,"t":{"1":{"l":3,"l3":4,"l4":6,"r":7,"r1":7,"r2":11,"r3":16,"w":20,"w1":20,"w2":21,"s":22,"l1":3},"2":{"l":23,"l1":23,"l2":24,"l3":26,"l4":28,"r":29,"r1":29,"r2":33,"r3":37,"w":41,"w1":41,"w2":42,"s":43},"3":{"l":44,"l1":44,"l2":45,"l3":47,"l4":49,"r":50,"r1":50,"r2":54,"r3":58,"w":63,"w1":63,"w2":64,"s":65},"4":{"l":66,"l1":66,"l2":68,"l3":70,"l4":72,"r":73,"r1":73,"r2":77,"r3":81,"w":85,"w1":85,"w2":86,"s":87}},"k":88},"15":{"p":147,"t":{"1":{"l":12,"l1":12,"l2":13,"l3":15,"l4":17,"r":18,"r1":18,"r2":22,"r3":26,"w":30,"w1":30,"w2":31,"s":32},"2":{"l":33,"l1":33,"l2":34,"l3":36,"l4":38,"r":39,"r1":39,"r2":42,"r3":46,"w":51,"w1":51,"w2":52},"3":{"l":54,"l1":54,"l2":56,"l3":58,"l4":59,"r":60,"r1":60,"r2":64,"r3":68,"w":73,"w1":73,"w2":74,"s":75},"4":{"l":76,"l1":76,"l2":77,"l3":79,"l4":81,"r":82,"r1":82,"r2":86,"r3":90,"w":95,"w1":95,"w2":96,"s":97}},"k":121,"sc":100},"16":{"p":143,"t":{"1":{"l":11,"l1":11,"l2":12,"l3":14,"l4":16,"r":17,"r1":17,"r2":21,"r3":25,"w":30,"w1":30,"w2":31,"s":32},"2":{"l":33,"l1":33,"l2":34,"l3":36,"l4":38,"r":39,"r1":39,"r2":43,"r3":48,"w":53,"w1":53,"w2":54,"s":55},"3":{"l":56,"l1":56,"l2":57,"l3":59,"l4":61,"r":62,"r1":62,"r2":66,"r3":70,"w":74,"w1":74,"w2":75,"s":76},"4":{"l":77,"l1":77,"l2":78,"l3":80,"l4":82,"r":83,"r1":83,"r2":87,"r3":91,"w":96,"w1":96,"w2":97,"s":98}},"k":122,"sc":101},"17":{"p":144,"t":{"1":{"l":10,"l1":10,"l2":11,"l3":13,"l4":15,"r":16,"r1":16,"r2":20,"r3":24,"w":28,"w1":28,"w2":29,"s":30},"2":{"l":31,"l1":31,"l2":32,"l3":34,"l4":36,"r":37,"r1":37,"r2":41,"r3":45,"w":50,"w1":50,"w2":51,"s":52},"3":{"l":53,"l1":53,"l2":54,"l3":56,"l4":58,"r":59,"r1":59,"r2":63,"r3":67,"w":72,"w1":72,"w2":73,"s":74},"4":{"l":75,"l1":75,"l2":76,"l3":78,"l4":80,"r":81,"r1":81,"r2":85,"r3":89,"w":93,"w1":93,"w2":94,"s":95}},"k":119,"sc":96},"19":{"p":138,"t":{"1":{"l":9,"l1":9,"l2":10,"l3":12,"l4":14,"r":15,"r1":15,"r2":19,"r3":24,"w":29,"w1":29,"w2":30,"s":31},"2":{"l":32,"l1":32,"l2":34,"l3":36,"l4":38,"r":39,"r1":39,"r2":43,"r3":47,"w":51,"w1":51,"w2":52,"s":53},"3":{"l":54,"l1":54,"l2":56,"l3":58,"l4":60,"r":61,"r1":61,"r2":65,"r3":69,"w":74,"w1":74,"w2":75,"s":76},"4":{"l":77,"l1":77,"l2":78,"l3":80,"l4":82,"r":83,"r1":83,"r2":87,"r3":91,"w":95,"w1":95,"w2":96,"s":97}},"k":119,"sc":98},"20":{"p":130,"t":{"1":{"l":2,"l1":2,"r":6,"r1":6,"r2":11,"w":23,"w1":23,"s":31,"w2":24},"2":{"l":36,"l1":36,"r":42,"r1":42,"r2":47,"w":59,"w1":59,"s":67,"w2":60},"3":{"l":71,"l1":71,"r":76,"r1":76,"r3":86},"4":{"l":102,"l1":102,"r":107,"r1":107,"r2":112,"r3":117,"w":122,"w1":122,"w2":123}}}};

      // Standard Cambridge layout fallback (used for Books 10, 12, 18 until calibrated with 1 tap)
      var DEFAULT_TEST_BASES = {
        '1': { l: 10, r: 17, w: 30, s: 32 },
        '2': { l: 33, r: 40, w: 53, s: 55 },
        '3': { l: 56, r: 63, w: 76, s: 78 },
        '4': { l: 79, r: 86, w: 99, s: 101 }
      };

      function loadBookOffsets() {
        try {
          var raw = localStorage.getItem(OFFSET_LS_KEY);
          if (!raw) return {};
          var parsed = JSON.parse(raw);
          return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) {
          return {};
        }
      }

      function saveBookOffset(bookNum, offsetVal) {
        if (!bookNum) return;
        try {
          var map = loadBookOffsets();
          if (!offsetVal) {
            delete map[String(bookNum)];
          } else {
            map[String(bookNum)] = offsetVal;
          }
          localStorage.setItem(OFFSET_LS_KEY, JSON.stringify(map));
        } catch (e) {}
      }

      function getBookOffset(bookNum) {
        if (!bookNum) return 0;
        var map = loadBookOffsets();
        var v = parseInt(map[String(bookNum)], 10);
        return isNaN(v) ? 0 : v;
      }

      function normStr(s) {
        return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      }

      function openPdfDb() {
        if (pdfDbPromise) return pdfDbPromise;
        pdfDbPromise = new Promise(function (resolve) {
          try {
            if (!window.indexedDB) { resolve(null); return; }
            var req = indexedDB.open(PDF_DB_NAME, PDF_DB_VER);
            req.onupgradeneeded = function (e) {
              var db = e.target.result;
              if (!db.objectStoreNames.contains(PDF_STORE)) {
                db.createObjectStore(PDF_STORE, { keyPath: 'key' });
              }
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
        return pdfDbPromise;
      }

      function savePdfsBulk(fileList) {
        var files = Array.prototype.slice.call(fileList || []).filter(function (f) {
          return f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf');
        });
        if (!files.length) return Promise.resolve(0);
        return openPdfDb().then(function (db) {
          if (!db) {
            files.forEach(function (f) {
              pdfMem.set(f.name.toLowerCase(), { key: f.name.toLowerCase(), name: f.name, size: f.size, blob: f });
            });
            return files.length;
          }
          return new Promise(function (resolve) {
            var tx = db.transaction(PDF_STORE, 'readwrite');
            var store = tx.objectStore(PDF_STORE);
            var saved = 0;
            files.forEach(function (f) {
              var key = f.name.toLowerCase();
              var rec = { key: key, name: f.name, size: f.size, blob: f, savedAt: Date.now() };
              pdfMem.set(key, rec);
              try { store.put(rec); saved++; } catch (e) {}
            });
            tx.oncomplete = function () { resolve(saved); };
            tx.onerror = function () { resolve(saved); };
          });
        });
      }

      function listPdfMeta() {
        return openPdfDb().then(function (db) {
          if (!db) {
            var arr = [];
            pdfMem.forEach(function (v) { arr.push({ key: v.key, name: v.name, size: v.size }); });
            return arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
          }
          return new Promise(function (resolve) {
            var out = [];
            var tx = db.transaction(PDF_STORE, 'readonly');
            var curReq = tx.objectStore(PDF_STORE).openCursor();
            curReq.onsuccess = function (e) {
              var cur = e.target.result;
              if (cur) {
                var v = cur.value;
                out.push({ key: v.key, name: v.name, size: v.size || (v.blob ? v.blob.size : 0) });
                cur.continue();
              } else {
                out.sort(function (a, b) { return a.name.localeCompare(b.name); });
                resolve(out);
              }
            };
            curReq.onerror = function () { resolve(out); };
          });
        });
      }

      function getPdfByKey(key) {
        if (pdfMem.has(key)) return Promise.resolve(pdfMem.get(key));
        return openPdfDb().then(function (db) {
          if (!db) return null;
          return new Promise(function (resolve) {
            var tx = db.transaction(PDF_STORE, 'readonly');
            var req = tx.objectStore(PDF_STORE).get(key);
            req.onsuccess = function () {
              var rec = req.result || null;
              if (rec) pdfMem.set(key, rec);
              resolve(rec);
            };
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

      function detectActiveSkillFromDom() {
        var btns = document.querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
          var cls = String(btns[i].className || '');
          if (cls.indexOf('bg-indigo-600') !== -1 || cls.indexOf('from-indigo-600') !== -1 || cls.indexOf('bg-violet-600') !== -1) {
            var txt = String(btns[i].textContent || '').toLowerCase();
            if (txt.indexOf('listening') !== -1) return 'listening';
            if (txt.indexOf('reading') !== -1) return 'reading';
            if (txt.indexOf('writing') !== -1) return 'writing';
            if (txt.indexOf('speaking') !== -1) return 'speaking';
          }
        }
        return '';
      }

      function detectCamContext(activeItem, activeTitle) {
        var titleStr = String((activeItem && activeItem.title) || activeTitle || '');
        var contentStr = String((activeItem && activeItem.content) || '');
        var fullText = titleStr + '\n' + contentStr;

        var book = null;
        var mBook = titleStr.match(/Cambridge\s*(?:IELTS\s*)?(\d{1,2})\b/i)
          || titleStr.match(/\bCam\s*(\d{1,2})\b/i)
          || fullText.match(/Cambridge\s*(?:IELTS\s*)?(\d{1,2})\b/i)
          || fullText.match(/\bCam\s*(\d{1,2})\b/i);
        if (mBook) book = parseInt(mBook[1], 10);

        var test = 1;
        var mTest = titleStr.match(/\bTest\s*([1-4])\b/i) || fullText.match(/\bTest\s*([1-4])\b/i);
        if (mTest) test = parseInt(mTest[1], 10);

        var skill = (activeItem && activeItem.skill) ? String(activeItem.skill).toLowerCase() : '';
        if (!skill) {
          if (/\blistening\b/i.test(titleStr)) skill = 'listening';
          else if (/\breading\b|\bpassage\s*[1-3]\b/i.test(titleStr)) skill = 'reading';
          else if (/\bwriting\b|\btask\s*[12]\b|\bwt[12]\b/i.test(titleStr)) skill = 'writing';
          else if (/\bspeaking\b/i.test(titleStr)) skill = 'speaking';
          else skill = detectActiveSkillFromDom() || 'listening';
        }

        var sub = null;
        if (skill === 'reading') {
          var mPass = titleStr.match(/\bPassage\s*([1-3])\b/i) || titleStr.match(/\bP([1-3])\b/);
          if (mPass) sub = 'r' + mPass[1];
        } else if (skill === 'writing') {
          var mTask = titleStr.match(/\bTask\s*([12])\b/i) || titleStr.match(/\bWT([12])\b/i);
          if (mTask) sub = 'w' + mTask[1];
        } else if (skill === 'listening') {
          var mPart = titleStr.match(/\b(?:Part|Section)\s*([1-4])\b(?!\s*[\-–]\s*[2-4])/i);
          if (mPart) sub = 'l' + mPart[1];
        }

        return { book: book, test: test, skill: skill, sub: sub, fullText: fullText };
      }

      function resolvePagesForContext(ctx) {
        var bKey = ctx.book ? String(ctx.book) : '';
        var tKey = String(ctx.test || 1);
        var bookData = bKey ? CAMBRIDGE_PDF_PAGE_MAP[bKey] : null;
        var isExact = !!(bookData && bookData.t && bookData.t[tKey]);
        var tData = isExact ? bookData.t[tKey] : (DEFAULT_TEST_BASES[tKey] || DEFAULT_TEST_BASES['1']);
        var offset = getBookOffset(ctx.book);
        var maxP = (bookData && bookData.p) ? bookData.p : 220;

        function clampP(p) {
          if (!p || isNaN(p)) return 1;
          var val = p + offset;
          if (val < 1) val = 1;
          if (val > maxP) val = maxP;
          return val;
        }

        // Compute base section pages (before offset)
        var lStart = tData.l || 10;
        var rStart = tData.r || (lStart + 7);
        var wStart = tData.w || (rStart + 13);
        var sStart = tData.s || (wStart + 2);

        // Estimate missing sub-parts smoothly within the real scanned section span
        var lSpan = Math.max(4, rStart - lStart);
        var l1 = tData.l1 || lStart;
        var l2 = tData.l2 || Math.min(rStart - 1, lStart + Math.max(1, Math.round(lSpan * 0.28)));
        var l3 = tData.l3 || Math.min(rStart - 1, lStart + Math.max(2, Math.round(lSpan * 0.55)));
        var l4 = tData.l4 || Math.min(rStart - 1, lStart + Math.max(3, Math.round(lSpan * 0.80)));

        var rSpan = Math.max(6, wStart - rStart);
        var r1 = tData.r1 || rStart;
        var r2 = tData.r2 || Math.min(wStart - 2, rStart + Math.max(3, Math.round(rSpan * 0.34)));
        var r3 = tData.r3 || Math.min(wStart - 1, rStart + Math.max(6, Math.round(rSpan * 0.68)));

        var w1 = tData.w1 || wStart;
        var w2 = tData.w2 || (w1 + 1);

        var keyBase = (bookData && bookData.k) ? bookData.k : null;
        var scriptBase = (bookData && bookData.sc) ? bookData.sc : null;

        // Determine primary basePage for current skill/sub
        var basePage = l1;
        var activeJumpId = 'l1';
        if (ctx.skill === 'listening') {
          if (ctx.sub === 'l2') { basePage = l2; activeJumpId = 'l2'; }
          else if (ctx.sub === 'l3') { basePage = l3; activeJumpId = 'l3'; }
          else if (ctx.sub === 'l4') { basePage = l4; activeJumpId = 'l4'; }
          else { basePage = l1; activeJumpId = 'l1'; }
        } else if (ctx.skill === 'reading') {
          if (ctx.sub === 'r2') { basePage = r2; activeJumpId = 'r2'; }
          else if (ctx.sub === 'r3') { basePage = r3; activeJumpId = 'r3'; }
          else { basePage = r1; activeJumpId = 'r1'; }
        } else if (ctx.skill === 'writing') {
          if (ctx.sub === 'w2') { basePage = w2; activeJumpId = 'w2'; }
          else { basePage = w1; activeJumpId = 'w1'; }
        } else if (ctx.skill === 'speaking') {
          basePage = sStart;
          activeJumpId = 's';
        }

        // Build 1-click section quick-jump pills
        var jumps = [];
        if (ctx.skill === 'listening') {
          jumps.push({ id: 'l1', label: 'Part 1', base: l1, page: clampP(l1) });
          jumps.push({ id: 'l2', label: 'Part 2', base: l2, page: clampP(l2) });
          jumps.push({ id: 'l3', label: 'Part 3', base: l3, page: clampP(l3) });
          jumps.push({ id: 'l4', label: 'Part 4', base: l4, page: clampP(l4) });
          if (scriptBase) jumps.push({ id: 'sc', label: '📝 Script', base: scriptBase, page: clampP(scriptBase) });
          if (keyBase) jumps.push({ id: 'k', label: '🔑 Đáp án', base: keyBase, page: clampP(keyBase) });
        } else if (ctx.skill === 'reading') {
          jumps.push({ id: 'r1', label: 'Passage 1', base: r1, page: clampP(r1) });
          jumps.push({ id: 'r2', label: 'Passage 2', base: r2, page: clampP(r2) });
          jumps.push({ id: 'r3', label: 'Passage 3', base: r3, page: clampP(r3) });
          if (keyBase) jumps.push({ id: 'k', label: '🔑 Đáp án', base: keyBase, page: clampP(keyBase) });
        } else if (ctx.skill === 'writing') {
          jumps.push({ id: 'w1', label: 'Task 1', base: w1, page: clampP(w1) });
          jumps.push({ id: 'w2', label: 'Task 2', base: w2, page: clampP(w2) });
          if (keyBase) jumps.push({ id: 'k', label: '🔑 Sample', base: keyBase, page: clampP(keyBase) });
        } else if (ctx.skill === 'speaking') {
          jumps.push({ id: 's', label: 'Speaking', base: sStart, page: clampP(sStart) });
          jumps.push({ id: 'l1', label: 'Listening', base: l1, page: clampP(l1) });
          jumps.push({ id: 'r1', label: 'Reading', base: r1, page: clampP(r1) });
        }

        return {
          isExact: isExact,
          offset: offset,
          basePage: basePage,
          page: clampP(basePage),
          activeJumpId: activeJumpId,
          jumps: jumps
        };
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
            var maxCode = rawTypes[idx].code;
            while (idx < rawTypes.length && rawTypes[idx].kind === 'letter') {
              if (rawTypes[idx].code > maxCode) maxCode = rawTypes[idx].code;
              idx++;
            }
            var endCode = maxCode <= 67 ? 67 : (maxCode <= 68 ? 68 : Math.min(73, Math.max(maxCode, 69)));
            var opts = [];
            for (var c = 65; c <= endCode; c++) opts.push(String.fromCharCode(c));
            for (var k = start; k < idx; k++) {
              rawTypes[k] = { kind: 'chips', options: opts, badge: opts.length <= 4 ? 'MCQ (' + opts[0] + '–' + opts[opts.length - 1] + ')' : 'Matching (' + opts[0] + '–' + opts[opts.length - 1] + ')' };
            }
          } else {
            idx++;
          }
        }

        return rawTypes.map(function (t) {
          if (t.kind === 'tfng') return { kind: 'chips', options: ['TRUE', 'FALSE', 'NOT GIVEN'], badge: 'TRUE / FALSE / NOT GIVEN' };
          if (t.kind === 'ynng') return { kind: 'chips', options: ['YES', 'NO', 'NOT GIVEN'], badge: 'YES / NO / NOT GIVEN' };
          if (t.kind === 'roman') return { kind: 'chips', options: ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'], badge: 'Heading (i–x)' };
          return t;
        });
      }

      function getExactActiveItem(qBox, activeTitle) {
        var sel = document.getElementById('practiceItemSelect');
        var selId = sel ? String(sel.value || '').trim() : '';
        if (selId && typeof window.getAllPracticeItems === 'function') {
          var all = window.getAllPracticeItems();
          for (var i = 0; i < all.length; i++) {
            if (all[i] && all[i].id === selId) return all[i];
          }
        }
        return findActiveExamItemByTitle(activeTitle);
      }

      function computeListeningSections(totalQ) {
        if (totalQ === 40) {
          return [
            { sec: 1, start: 0, end: 9, label: 'Section 1', range: 'Q1–10' },
            { sec: 2, start: 10, end: 19, label: 'Section 2', range: 'Q11–20' },
            { sec: 3, start: 20, end: 29, label: 'Section 3', range: 'Q21–30' },
            { sec: 4, start: 30, end: 39, label: 'Section 4', range: 'Q31–40' }
          ];
        }
        if (totalQ <= 12) {
          return [{ sec: 1, start: 0, end: totalQ - 1, label: 'Section 1', range: 'Q1–' + totalQ }];
        }
        var base = Math.floor(totalQ / 4);
        var rem = totalQ % 4;
        var out = [];
        var cur = 0;
        for (var s = 1; s <= 4; s++) {
          var sz = base + (s <= rem ? 1 : 0);
          var end = Math.min(totalQ - 1, cur + sz - 1);
          out.push({ sec: s, start: cur, end: end, label: 'Section ' + s, range: 'Q' + (cur + 1) + '–' + (end + 1) });
          cur = end + 1;
        }
        return out;
      }

      function officialListeningBand(score, total) {
        var scaled = total === 40 ? score : Math.round((score / Math.max(1, total)) * 40);
        if (scaled >= 39) return 9.0;
        if (scaled >= 37) return 8.5;
        if (scaled >= 35) return 8.0;
        if (scaled >= 32) return 7.5;
        if (scaled >= 30) return 7.0;
        if (scaled >= 26) return 6.5;
        if (scaled >= 23) return 6.0;
        if (scaled >= 18) return 5.5;
        if (scaled >= 16) return 5.0;
        if (scaled >= 13) return 4.5;
        if (scaled >= 10) return 4.0;
        if (scaled >= 6) return 3.5;
        return 3.0;
      }

      function officialReadingBand(score, total) {
        var scaled = total === 40 ? score : Math.round((score / Math.max(1, total)) * 40);
        if (scaled >= 39) return 9.0;
        if (scaled >= 37) return 8.5;
        if (scaled >= 35) return 8.0;
        if (scaled >= 33) return 7.5;
        if (scaled >= 30) return 7.0;
        if (scaled >= 27) return 6.5;
        if (scaled >= 23) return 6.0;
        if (scaled >= 19) return 5.5;
        if (scaled >= 15) return 5.0;
        if (scaled >= 13) return 4.5;
        if (scaled >= 10) return 4.0;
        if (scaled >= 6) return 3.5;
        return 3.0;
      }

      function mountReadingPassageBar(qBox, activeItem) {
        var oldBar = document.getElementById('bfReadingPassageBar');
        if (oldBar) oldBar.remove();
        if (!activeItem || activeItem.skill !== 'reading') return;

        var sel = document.getElementById('practiceItemSelect');
        if (!sel) return;

        var mCur = String(activeItem.id || '').match(/^cam0?(\d{1,2})[_-]t0?(\d)[_-]r(\d)/i);
        var siblings = [];
        if (mCur) {
          var prefixRe = new RegExp('^cam0?' + parseInt(mCur[1], 10) + '[_-]t0?' + parseInt(mCur[2], 10) + '[_-]r(\\d)', 'i');
          for (var i = 0; i < sel.options.length; i++) {
            var opt = sel.options[i];
            var mp = String(opt.value || '').match(prefixRe);
            if (mp) {
              siblings.push({ id: opt.value, pNum: mp ? parseInt(mp[1], 10) : (siblings.length + 1), text: opt.textContent });
            }
          }
          siblings.sort(function (a, b) { return a.pNum - b.pNum; });
        }

        var bar = document.createElement('div');
        bar.id = 'bfReadingPassageBar';
        bar.className = 'mb-3 p-3 rounded-xl bg-[#0d1629] border border-emerald-500/35 space-y-2.5';

        var passageBtns = siblings.length > 0 ? siblings.map(function (sib) {
          var isAct = sib.id === activeItem.id;
          return '<button type="button" data-goto-item="' + sib.id + '" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ' +
            (isAct ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm' : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700') +
            '">Passage ' + sib.pNum + '</button>';
        }).join('') : '<span class="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">Reading Section</span>';

        bar.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex flex-wrap items-center gap-1.5">' +
              '<span class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 mr-1">📖 Section:</span>' +
              passageBtns +
            '</div>' +
            '<div class="flex items-center gap-1.5 text-xs">' +
              '<span id="bfReadTimerDisplay" class="font-mono font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300">20:00</span>' +
              '<button type="button" id="bfReadTimerToggle" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold">▶</button>' +
              '<button type="button" id="bfReadTimerMode" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold" title="Đổi 20 phút / 60 phút">20m/60m</button>' +
            '</div>' +
          '</div>';

        qBox.parentNode.insertBefore(bar, qBox);

        var gotoBtns = bar.querySelectorAll('button[data-goto-item]');
        for (var j = 0; j < gotoBtns.length; j++) {
          gotoBtns[j].addEventListener('click', function () {
            var targetId = this.getAttribute('data-goto-item');
            if (sel && targetId && sel.value !== targetId) {
              sel.value = targetId;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        }

        // Reading countdown timer (20m per passage / 60m full)
        var totalSec = 20 * 60;
        var remSec = totalSec;
        var running = false;
        var tInt = null;
        var disp = document.getElementById('bfReadTimerDisplay');
        var tog = document.getElementById('bfReadTimerToggle');
        var mod = document.getElementById('bfReadTimerMode');

        function fmtT(s) {
          var m = Math.floor(s / 60);
          var r = s % 60;
          return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
        }
        function stopT() {
          running = false;
          if (tInt) { clearInterval(tInt); tInt = null; }
          if (tog) tog.textContent = '▶';
        }
        tog.addEventListener('click', function () {
          if (running) { stopT(); return; }
          running = true;
          tog.textContent = '⏸';
          tInt = setInterval(function () {
            if (!document.getElementById('bfReadTimerDisplay')) { stopT(); return; }
            if (remSec > 0) {
              remSec--;
              disp.textContent = fmtT(remSec);
              if (remSec <= 120) disp.classList.add('text-rose-400');
            } else {
              stopT();
              if (typeof window.showToast === 'function') window.showToast('⏰ Hết giờ phần Reading này!');
            }
          }, 1000);
        });
        mod.addEventListener('click', function () {
          stopT();
          totalSec = totalSec === 20 * 60 ? 60 * 60 : 20 * 60;
          remSec = totalSec;
          disp.classList.remove('text-rose-400');
          disp.textContent = fmtT(remSec);
        });
      }

      function enhanceQuestionControls(qBox, activeItem) {
        if (!qBox || !activeItem || !Array.isArray(activeItem.questions)) return;
        if (qBox.dataset.bfV133Enhanced === activeItem.id) return;
        qBox.dataset.bfV133Enhanced = activeItem.id;

        var types = inferQuestionControlTypes(activeItem);
        // v133 FIX: app-core.js renders data-q-idx="..." (not id="qInput_...")
        var inputs = qBox.querySelectorAll('input[data-q-idx], input[id^="qInput_"]');
        if (!inputs.length) return;

        var isListening = activeItem.skill === 'listening';
        var isReading = activeItem.skill === 'reading';
        var totalQ = inputs.length;
        var sections = isListening ? computeListeningSections(totalQ) : [];
        var activeSectionFilter = isListening ? 1 : 0; // 1..4 or 0 = All

        // Clean up any previous v133 chrome
        var oldNav = document.getElementById('bfAnswerSheetChrome');
        if (oldNav) oldNav.remove();
        var oldReadBar = document.getElementById('bfReadingPassageBar');
        if (oldReadBar) oldReadBar.remove();

        if (isReading) mountReadingPassageBar(qBox, activeItem);

        // Build cards array & attach section/task metadata
        var cardList = [];
        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          if (!inp.id) inp.id = 'qInput_' + i;
          var card = inp.closest('div.rounded-xl') || inp.parentElement;
          var spec = types[i] || { kind: 'gap', badge: 'Gap-Fill' };
          var secNum = 1;
          if (isListening) {
            for (var sc = 0; sc < sections.length; sc++) {
              if (i >= sections[sc].start && i <= sections[sc].end) { secNum = sections[sc].sec; break; }
            }
          }
          if (card) {
            card.setAttribute('data-bf-q-idx', String(i));
            card.setAttribute('data-bf-sec', String(secNum));
            card.setAttribute('data-bf-kind', spec.badge || 'Gap-Fill');
          }
          cardList.push({ idx: i, inp: inp, card: card, spec: spec, sec: secNum });
        }

        // Insert Section/Task Group Headers inside qBox
        var prevGroupKey = '';
        for (var g = 0; g < cardList.length; g++) {
          var itemC = cardList[g];
          var groupKey = isListening ? ('S' + itemC.sec + '|' + (itemC.spec.badge || 'Gap-Fill')) : (itemC.spec.badge || 'Gap-Fill');
          if (groupKey !== prevGroupKey && itemC.card && itemC.card.parentNode === qBox) {
            // Find end index of contiguous block
            var endIdx = g;
            while (endIdx + 1 < cardList.length) {
              var nextC = cardList[endIdx + 1];
              var nextKey = isListening ? ('S' + nextC.sec + '|' + (nextC.spec.badge || 'Gap-Fill')) : (nextC.spec.badge || 'Gap-Fill');
              if (nextKey !== groupKey) break;
              endIdx++;
            }
            var hdr = document.createElement('div');
            hdr.className = 'bf-task-group-hdr flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-indigo-950/50 border border-indigo-500/30 text-[11px] font-bold text-indigo-200 mt-2 first:mt-0';
            hdr.setAttribute('data-bf-sec', String(itemC.sec));
            var qRangeText = (g === endIdx) ? ('Question ' + (g + 1)) : ('Questions ' + (g + 1) + '–' + (endIdx + 1));
            hdr.innerHTML =
              '<span>' + (isListening ? ('🎧 Section ' + itemC.sec + ' · ') : ('📑 ')) + qRangeText + '</span>' +
              '<span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] uppercase tracking-wide">' + (itemC.spec.badge || 'Gap-Fill / Short Answer') + '</span>';
            qBox.insertBefore(hdr, itemC.card);
            prevGroupKey = groupKey;
          }
        }

        // Build Top Answer-Sheet Chrome: Section 1-4 Tabs (Listening) + Mini Question Navigator + Live Progress
        var chrome = document.createElement('div');
        chrome.id = 'bfAnswerSheetChrome';
        chrome.className = 'mb-3 p-3 rounded-xl bg-[#0c1528] border border-indigo-500/35 space-y-2.5';

        var tabsHtml = '';
        if (isListening && sections.length > 1) {
          tabsHtml = '<div id="bfListeningSecTabs" class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">' +
            sections.map(function (s) {
              return '<button type="button" data-sec-tab="' + s.sec + '" class="px-2.5 py-1.5 rounded-lg border text-left transition ' +
                (s.sec === 1 ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/60') + '">' +
                '<div class="text-[11px] font-extrabold leading-tight">' + s.label + '</div>' +
                '<div class="text-[10px] opacity-85" data-sec-stat="' + s.sec + '">' + s.range + ' · 0/' + (s.end - s.start + 1) + '</div>' +
              '</button>';
            }).join('') +
            '<button type="button" data-sec-tab="0" class="px-2.5 py-1.5 rounded-lg border text-left transition bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/60">' +
              '<div class="text-[11px] font-extrabold leading-tight">Tất cả</div>' +
              '<div class="text-[10px] opacity-85" data-sec-stat="0">0/' + totalQ + ' câu</div>' +
            '</button>' +
          '</div>';
        }

        var navPillsHtml = '<div id="bfMiniQNav" class="flex flex-wrap gap-1">' +
          cardList.map(function (c) {
            return '<button type="button" data-nav-q="' + c.idx + '" data-nav-sec="' + c.sec + '" class="w-7 h-7 rounded-md text-[11px] font-bold border bg-slate-900 border-slate-700 text-slate-400 hover:border-indigo-400 transition">' + (c.idx + 1) + '</button>';
          }).join('') +
        '</div>';

        chrome.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">' +
            '<span class="font-extrabold text-indigo-300 uppercase tracking-wider">' + (isListening ? '🎧 Phiếu trả lời theo Section (Listening)' : '📝 Phiếu trả lời theo Section (Reading)') + '</span>' +
            '<span id="bfAnsweredProgressPill" class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200 font-bold">Đã điền: 0/' + totalQ + '</span>' +
          '</div>' +
          tabsHtml +
          navPillsHtml;

        qBox.parentNode.insertBefore(chrome, qBox);

        function refreshNavAndStats() {
          var totalAnswered = 0;
          var secCounts = {};
          for (var i = 0; i < cardList.length; i++) {
            var c = cardList[i];
            var hasVal = String(c.inp.value || '').trim().length > 0;
            if (hasVal) {
              totalAnswered++;
              secCounts[c.sec] = (secCounts[c.sec] || 0) + 1;
            }
            var pill = chrome.querySelector('button[data-nav-q="' + c.idx + '"]');
            if (pill && !pill.dataset.graded) {
              pill.className = hasVal
                ? 'w-7 h-7 rounded-md text-[11px] font-bold border bg-indigo-600/35 border-indigo-400 text-white transition'
                : 'w-7 h-7 rounded-md text-[11px] font-bold border bg-slate-900 border-slate-700 text-slate-400 hover:border-indigo-400 transition';
            }
          }
          var prog = document.getElementById('bfAnsweredProgressPill');
          if (prog) prog.textContent = 'Đã điền: ' + totalAnswered + '/' + totalQ;
          if (isListening) {
            sections.forEach(function (s) {
              var st = chrome.querySelector('[data-sec-stat="' + s.sec + '"]');
              if (st) st.textContent = s.range + ' · ' + (secCounts[s.sec] || 0) + '/' + (s.end - s.start + 1);
            });
            var stAll = chrome.querySelector('[data-sec-stat="0"]');
            if (stAll) stAll.textContent = totalAnswered + '/' + totalQ + ' câu';
          }
        }

        function applyListeningSectionFilter(secNum, fromAudio) {
          if (!isListening) return;
          activeSectionFilter = secNum;
          var tabBtns = chrome.querySelectorAll('button[data-sec-tab]');
          for (var t = 0; t < tabBtns.length; t++) {
            var tv = parseInt(tabBtns[t].getAttribute('data-sec-tab'), 10);
            if (tv === secNum) {
              tabBtns[t].className = 'px-2.5 py-1.5 rounded-lg border text-left transition bg-indigo-600 text-white border-indigo-400 shadow-sm';
            } else {
              tabBtns[t].className = 'px-2.5 py-1.5 rounded-lg border text-left transition bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/60';
            }
          }
          // Toggle cards, task group headers, and mini nav pills
          var children = qBox.children;
          for (var k = 0; k < children.length; k++) {
            var ch = children[k];
            var cs = parseInt(ch.getAttribute('data-bf-sec') || '0', 10);
            if (secNum === 0 || cs === secNum) {
              ch.classList.remove('hidden');
            } else {
              ch.classList.add('hidden');
            }
          }
          var navBtns = chrome.querySelectorAll('button[data-nav-q]');
          for (var n = 0; n < navBtns.length; n++) {
            var ns = parseInt(navBtns[n].getAttribute('data-nav-sec') || '0', 10);
            if (secNum === 0 || ns === secNum) navBtns[n].classList.remove('hidden');
            else navBtns[n].classList.add('hidden');
          }
          if (!fromAudio && secNum >= 1 && secNum <= 4) {
            if (window.__bfAudioLib && typeof window.__bfAudioLib.selectSection === 'function') {
              window.__bfAudioLib.selectSection(secNum, false);
            }
            if (typeof window.__bfJumpPdfPart === 'function') {
              window.__bfJumpPdfPart(secNum);
            }
          }
        }

        if (isListening) {
          window.__bfSwitchListeningSection = applyListeningSectionFilter;
          var secTabBtns = chrome.querySelectorAll('button[data-sec-tab]');
          for (var tb = 0; tb < secTabBtns.length; tb++) {
            secTabBtns[tb].addEventListener('click', function () {
              applyListeningSectionFilter(parseInt(this.getAttribute('data-sec-tab'), 10), false);
            });
          }
        }

        // Wire Mini Question Navigator click-to-focus
        var miniBtns = chrome.querySelectorAll('button[data-nav-q]');
        for (var mb = 0; mb < miniBtns.length; mb++) {
          miniBtns[mb].addEventListener('click', function () {
            var qIdx = parseInt(this.getAttribute('data-nav-q'), 10);
            var target = cardList[qIdx];
            if (!target) return;
            if (isListening && activeSectionFilter !== 0 && activeSectionFilter !== target.sec) {
              applyListeningSectionFilter(target.sec, false);
            }
            if (target.card) target.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (target.inp) target.inp.focus();
          });
        }

        // Enhance each individual input with 1-tap IELTS chips or Gap-fill word counter
        var chipGroups = [];
        for (var i2 = 0; i2 < cardList.length; i2++) {
          var obj = cardList[i2];
          var targetInp = obj.inp;
          var spec2 = obj.spec;
          var card2 = obj.card;
          if (!card2 || card2.querySelector('.bf-ielts-chips') || card2.querySelector('.bf-ielts-gap-badge')) continue;

          if (spec2.kind === 'chips' && spec2.options && spec2.options.length) {
            var wrap = document.createElement('div');
            wrap.className = 'bf-ielts-chips flex flex-wrap gap-1.5 mb-2';
            var btns = [];

            (function (tInp, optList, btnArr) {
              optList.forEach(function (optVal) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.val = optVal;
                btn.textContent = optVal;
                btn.className = 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
                btn.addEventListener('click', function () {
                  tInp.value = optVal;
                  btnArr.forEach(function (b) {
                    var active = b.dataset.val === optVal;
                    b.className = active
                      ? 'px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold border border-indigo-400 shadow-sm transition'
                      : 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
                  });
                  refreshNavAndStats();
                });
                btnArr.push(btn);
                wrap.appendChild(btn);
              });
              tInp.addEventListener('input', function () {
                var cur = String(tInp.value || '').trim().toUpperCase();
                btnArr.forEach(function (b) {
                  var active = String(b.dataset.val).toUpperCase() === cur;
                  b.className = active
                    ? 'px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold border border-indigo-400 shadow-sm transition'
                    : 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
                });
                refreshNavAndStats();
              });
              chipGroups.push({ inp: tInp, btns: btnArr });
            })(targetInp, spec2.options, btns);

            targetInp.parentNode.insertBefore(wrap, targetInp);
            targetInp.placeholder = 'Bấm nút chọn nhanh ở trên hoặc gõ tay...';
          } else {
            var wcRow = document.createElement('div');
            wcRow.className = 'bf-ielts-gap-badge flex items-center justify-between text-[10px] text-slate-400 mb-1';
            var wcSpan = document.createElement('span');
            wcSpan.textContent = '0 từ';
            wcRow.innerHTML = '<span class="font-bold text-amber-300/90">✍️ Điền từ / số (Hỗ trợ chính tả UK &amp; US)</span>';
            wcRow.appendChild(wcSpan);
            targetInp.parentNode.insertBefore(wcRow, targetInp);

            (function (tInp, wEl) {
              tInp.addEventListener('input', function () {
                var val = String(tInp.value || '').trim();
                var wc = val ? val.split(/\s+/).length : 0;
                wEl.textContent = wc + ' từ';
                wEl.className = wc > 3 ? 'text-amber-400 font-bold' : 'text-slate-400';
                refreshNavAndStats();
              });
            })(targetInp, wcSpan);
          }
        }

        // Start Listening on Section 1 for clean section-by-section focus
        if (isListening && sections.length > 1) {
          applyListeningSectionFilter(1, true);
        }

        // Enhance grading button to also color mini-nav pills & show per-section breakdown + official IELTS Band
        var checkBtn = document.getElementById('checkObjectiveBtn');
        if (checkBtn && !checkBtn.dataset.bfV133Hook) {
          checkBtn.dataset.bfV133Hook = '1';
          checkBtn.addEventListener('click', function () {
            setTimeout(function () {
              var qs = activeItem.questions || [];
              var secCorrect = {};
              var totalCorrect = 0;
              for (var i3 = 0; i3 < cardList.length; i3++) {
                var fb = document.getElementById('qFeedback-' + i3);
                var isOk = fb && fb.className.indexOf('emerald') !== -1;
                var pill = chrome.querySelector('button[data-nav-q="' + i3 + '"]');
                if (isOk) {
                  totalCorrect++;
                  secCorrect[cardList[i3].sec] = (secCorrect[cardList[i3].sec] || 0) + 1;
                }
                if (pill && fb && !fb.classList.contains('hidden')) {
                  pill.dataset.graded = '1';
                  pill.className = isOk
                    ? 'w-7 h-7 rounded-md text-[11px] font-bold border bg-emerald-600/35 border-emerald-400 text-emerald-200 transition'
                    : 'w-7 h-7 rounded-md text-[11px] font-bold border bg-rose-600/35 border-rose-400 text-rose-200 transition';
                }
              }
              var sumEl = document.getElementById('practiceObjectiveSummary');
              if (sumEl && qs.length > 0) {
                var band = isListening ? officialListeningBand(totalCorrect, qs.length) : officialReadingBand(totalCorrect, qs.length);
                var breakdownHtml = '';
                if (isListening && sections.length > 1) {
                  breakdownHtml = '<div class="w-full flex flex-wrap gap-2 pt-2 mt-1 border-t border-emerald-500/25 text-[11px]">' +
                    sections.map(function (s) {
                      var scLen = s.end - s.start + 1;
                      var scOk = secCorrect[s.sec] || 0;
                      return '<span class="px-2 py-0.5 rounded bg-slate-900/80 border border-slate-700 text-slate-200 font-semibold">' + s.label + ': <strong class="text-emerald-300">' + scOk + '/' + scLen + '</strong></span>';
                    }).join('') +
                  '</div>';
                }
                sumEl.innerHTML =
                  '<span class="font-bold text-emerald-200">🎯 Kết quả: <strong class="text-white">' + totalCorrect + '/' + qs.length + '</strong> câu đúng</span>' +
                  '<span class="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/40 font-extrabold text-indigo-200">IELTS Band ' + band.toFixed(1) + '</span>' +
                  breakdownHtml;
              }
            }, 30);
          });
        }

        // Hook retake button to reset chip highlights & navigator pills
        var retakeBtn = document.getElementById('retakeObjectiveBtn');
        if (retakeBtn && !retakeBtn.dataset.bfV133Retake) {
          retakeBtn.dataset.bfV133Retake = '1';
          retakeBtn.addEventListener('click', function () {
            chipGroups.forEach(function (g) {
              g.btns.forEach(function (b) {
                b.className = 'px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 transition';
              });
            });
            var pills = chrome.querySelectorAll('button[data-nav-q]');
            for (var p = 0; p < pills.length; p++) {
              delete pills[p].dataset.graded;
            }
            refreshNavAndStats();
          });
        }

        refreshNavAndStats();
      }

      function injectPdfViewerPanel(qBox, activeItem, activeTitle) {
        var leftCol = getLeftCol(qBox);
        if (!leftCol) return;
        if (leftCol.querySelector('#bfPdfViewerPanel')) return;

        var ctx = detectCamContext(activeItem, activeTitle);
        var resolved = resolvePagesForContext(ctx);

        var statusBadgeText = '';
        if (ctx.book) {
          if (resolved.isExact) {
            statusBadgeText = '✓ Khớp trang thật · Cam ' + ctx.book + ' Test ' + ctx.test + (resolved.offset ? ' (lệch ' + (resolved.offset > 0 ? '+' : '') + resolved.offset + ')' : '');
          } else {
            statusBadgeText = '⚡ Ước lượng Cam ' + ctx.book + ' Test ' + ctx.test + (resolved.offset ? ' (đã cân ' + (resolved.offset > 0 ? '+' : '') + resolved.offset + ')' : ' · bấm 📌 nếu lệch trang');
          }
        }

        var panel = document.createElement('div');
        panel.id = 'bfPdfViewerPanel';
        panel.className = 'rounded-xl bg-slate-900/80 border border-indigo-500/35 p-3 space-y-2.5';
        panel.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="text-xs font-bold text-indigo-300">📖 Xem trang đề PDF gốc (IndexedDB · v116)</div>' +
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
            '<select id="bfPdfSelect" class="flex-1 min-w-[150px] rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 px-2.5 py-1.5"></select>' +
            '<div class="inline-flex items-center gap-1">' +
              '<button type="button" id="bfPdfPrevPage" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700">-1</button>' +
              '<span class="text-[11px] text-slate-400">Trang</span>' +
              '<input id="bfPdfPageInput" type="number" min="1" value="' + resolved.page + '" class="w-14 rounded bg-slate-950 border border-slate-700 text-xs text-white px-2 py-1 text-center" />' +
              '<button type="button" id="bfPdfNextPage" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700">+1</button>' +
              '<button type="button" id="bfCalibratePdfBtn" title="Lưu độ lệch trang cho sách này vào trình duyệt" class="px-2 py-1 rounded bg-amber-600/85 hover:bg-amber-500 text-white text-[11px] font-semibold transition">📌 Lưu mốc trang</button>' +
              '<button type="button" id="bfResetOffsetBtn" title="Đặt lại độ lệch trang về 0" class="' + (resolved.offset ? '' : 'hidden ') + 'px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-700">↺</button>' +
            '</div>' +
          '</div>' +
          '<div id="bfPdfQuickJumpWrap" class="hidden space-y-1.5">' +
            '<div class="flex flex-wrap items-center justify-between gap-1.5">' +
              '<div id="bfPdfQuickJumpRow" class="flex flex-wrap items-center gap-1.5"></div>' +
              '<div id="bfPdfMatchNote" class="text-[10px] text-emerald-300/90 font-medium">' + statusBadgeText + '</div>' +
            '</div>' +
          '</div>' +
          '<div id="bfPdfFrameWrap" class="hidden rounded-lg overflow-hidden border border-slate-700 bg-slate-950">' +
            '<iframe id="bfPdfIframe" title="Cambridge PDF Viewer" class="w-full h-[520px] bg-white"></iframe>' +
          '</div>';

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
        var calibrateBtn = panel.querySelector('#bfCalibratePdfBtn');
        var resetOffsetBtn = panel.querySelector('#bfResetOffsetBtn');
        var quickJumpWrap = panel.querySelector('#bfPdfQuickJumpWrap');
        var quickJumpRow = panel.querySelector('#bfPdfQuickJumpRow');
        var matchNoteEl = panel.querySelector('#bfPdfMatchNote');
        var frameWrap = panel.querySelector('#bfPdfFrameWrap');
        var iframeEl = panel.querySelector('#bfPdfIframe');

        var currentKey = null;
        var activeJumpId = resolved.activeJumpId;
        var currentBasePage = resolved.basePage;

        function renderQuickJumpButtons() {
          var fresh = resolvePagesForContext(ctx);
          quickJumpRow.innerHTML = '';
          if (!fresh.jumps.length) {
            quickJumpWrap.classList.add('hidden');
            return;
          }
          quickJumpWrap.classList.remove('hidden');
          fresh.jumps.forEach(function (j) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.jumpId = j.id;
            btn.dataset.basePage = String(j.base);
            var isAct = (j.id === activeJumpId);
            btn.className = isAct
              ? 'px-2.5 py-1 rounded-md bg-indigo-600 text-white text-[11px] font-bold border border-indigo-400 shadow-sm transition'
              : 'px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 transition';
            btn.textContent = j.label + ' (tr.' + j.page + ')';
            btn.addEventListener('click', function () {
              activeJumpId = j.id;
              currentBasePage = j.base;
              renderQuickJumpButtons();
              if (currentKey) renderPdfAtPage(currentKey, j.page);
            });
            quickJumpRow.appendChild(btn);
          });
        }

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
              quickJumpWrap.classList.add('hidden');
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

            renderQuickJumpButtons();

            var matched = matchPdfForBook(items, ctx.book);
            if (matched) {
              pdfSelect.value = matched.key;
              var fresh = resolvePagesForContext(ctx);
              renderPdfAtPage(matched.key, fresh.page);
            } else if (currentKey && items.some(function (x) { return x.key === currentKey; })) {
              pdfSelect.value = currentKey;
            }
          });
        }

        bulkPdfInput.addEventListener('change', function (e) {
          var fl = e.target.files;
          if (!fl || !fl.length) return;
          statsEl.textContent = 'Đang lưu ' + fl.length + ' file PDF vào IndexedDB...';
          savePdfsBulk(fl).then(function () {
            bulkPdfInput.value = '';
            refreshPdfUI();
          });
        });

        pdfSelect.addEventListener('change', function () {
          if (pdfSelect.value) {
            renderPdfAtPage(pdfSelect.value, parseInt(pageInput.value, 10) || resolved.page);
          }
        });

        prevBtn.addEventListener('click', function () {
          var p = Math.max(1, (parseInt(pageInput.value, 10) || 1) - 1);
          if (currentKey) renderPdfAtPage(currentKey, p);
        });

        nextBtn.addEventListener('click', function () {
          var p = (parseInt(pageInput.value, 10) || 1) + 1;
          if (currentKey) renderPdfAtPage(currentKey, p);
        });

        pageInput.addEventListener('change', function () {
          if (currentKey) renderPdfAtPage(currentKey, parseInt(pageInput.value, 10) || 1);
        });

        calibrateBtn.addEventListener('click', function () {
          if (!ctx.book) return;
          var curP = Math.max(1, parseInt(pageInput.value, 10) || 1);
          var newOffset = curP - currentBasePage;
          saveBookOffset(ctx.book, newOffset);
          resetOffsetBtn.classList.toggle('hidden', !newOffset);
          renderQuickJumpButtons();
          matchNoteEl.textContent = '✓ Đã lưu lệch trang ' + (newOffset >= 0 ? '+' : '') + newOffset + ' cho Cam ' + ctx.book + ' (áp dụng cả 4 Test)';
        });

        resetOffsetBtn.addEventListener('click', function () {
          if (!ctx.book) return;
          saveBookOffset(ctx.book, 0);
          resetOffsetBtn.classList.add('hidden');
          var fresh = resolvePagesForContext(ctx);
          renderQuickJumpButtons();
          matchNoteEl.textContent = '↺ Đã đặt lại mốc trang mặc định cho Cam ' + ctx.book;
          if (currentKey) renderPdfAtPage(currentKey, fresh.page);
        });

        toggleBtn.addEventListener('click', function () {
          frameWrap.classList.toggle('hidden');
        });

        clearBtn.addEventListener('click', function () {
          clearAllPdfs().then(function () {
            currentKey = null;
            refreshPdfUI();
          });
        });

        window.__bfJumpPdfPart = function (partNum) {
          var jpBtns = panel.querySelectorAll('#bfPdfQuickJump button');
          if (!jpBtns || !jpBtns.length) return;
          var targetLabel = 'part ' + partNum;
          for (var i = 0; i < jpBtns.length; i++) {
            var txt = String(jpBtns[i].textContent || '').toLowerCase();
            if (txt.indexOf(targetLabel) !== -1 || txt.indexOf('section ' + partNum) !== -1 || txt.indexOf('passage ' + partNum) !== -1) {
              jpBtns[i].click();
              return;
            }
          }
        };

        refreshPdfUI();
      }

      function runEnhancer() {
        var qBox = document.getElementById('practiceQuestionsBox');
        if (!qBox) return;
        var activeTitle = getActiveExamTitle(qBox);
        var activeItem = getExactActiveItem(qBox, activeTitle);
        if (activeItem) {
          enhanceQuestionControls(qBox, activeItem);
        }
        injectPdfViewerPanel(qBox, activeItem, activeTitle);
      }

      window.BandForgePdfAndIeltsUI = {
        version: 'v134',
        listPdfs: listPdfMeta,
        clearAllPdfs: clearAllPdfs,
        enhance: runEnhancer
      };

      var _t = null;
      var obs = new MutationObserver(function () {
        if (_t) clearTimeout(_t);
        _t = setTimeout(runEnhancer, 100);
      });
      function boot() {
        runEnhancer();
        var root = document.getElementById('practiceContainer') || document.body;
        if (root) obs.observe(root, { childList: true, subtree: true });
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    })();
