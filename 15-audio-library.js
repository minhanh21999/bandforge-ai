// BandForge.ai v133 — Cambridge IELTS 1-20 Smart Audio Library & Section 1-4 Auto-Linker
// Supports standardized Cam{N}-Test{T}-Section{S}.mp3 (320 tracks, Cam 1-20) + legacy filenames + Cam 12 Test 5-8 normalization.
// Zero regex lookbehinds for 100% iOS WebKit compatibility.
(function () {
  if (window.__bfAudioLibV133Loaded) return;
  window.__bfAudioLibV133Loaded = true;
  window.__bfAudioLibLoaded = true;

  var DB_NAME = 'BandForgeAudioLib_v1';
  var STORE_NAME = 'tracks';
  var dbPromise = null;
  var currentBlobUrl = null;
  var activeTrackKey = null;
  var activeTestInfo = null;
  var autoAdvanceEnabled = true;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error); };
    });
    return dbPromise;
  }

  function putTrack(record) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function (e) { reject(e.target.error); };
      });
    });
  }

  function getTrack(key) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function (e) { reject(e.target.error); };
      });
    });
  }

  function getAllTrackMeta() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = function () {
          var rows = (req.result || []).map(function (r) {
            return {
              key: r.key,
              book: r.book,
              test: r.test,
              section: r.section,
              name: r.name,
              size: r.size || (r.blob ? r.blob.size : 0),
              savedAt: r.savedAt || 0
            };
          });
          resolve(rows);
        };
        req.onerror = function (e) { reject(e.target.error); };
      });
    }).catch(function () { return []; });
  }

  function clearAllTracks() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function (e) { reject(e.target.error); };
      });
    });
  }

  // Normalize Cam 12 Test 5-8 <-> Test 1-4 so Cam12-Test1..4-Section1..4.mp3 links automatically
  function normalizeBookTest(book, test) {
    var b = parseInt(book, 10);
    var t = parseInt(test, 10);
    if (b === 12 && t >= 5 && t <= 8) t = t - 4;
    return { book: b, test: t };
  }

  function makeTrackKey(book, test, section) {
    var nt = normalizeBookTest(book, test);
    var s = parseInt(section, 10);
    return 'cam' + nt.book + '_t' + nt.test + '_s' + s;
  }

  // Parse Cambridge book, test, section from any filename or relative path
  function parseAudioFilename(rawName, relPath) {
    var pathStr = (relPath || rawName || '').replace(/\\/g, '/');
    var base = pathStr.split('/').pop() || rawName || '';
    var clean = base.replace(/\.(mp3|m4a|wav|ogg|aac|flac)$/i, '');

    // 1. Primary standardized format: Cam{N}-Test{T}-Section{S} or Cam{N}_T{T}_Part{S}
    var mStd = clean.match(/(?:cam|cambridge|ielts)[\s._-]*0?(\d{1,2})[\s._-]*(?:test|t)[\s._-]*0?(\d)[\s._-]*(?:section|sec|part|p|s|audio)[\s._-]*0?([1-4])\b/i);
    if (mStd) {
      var nt1 = normalizeBookTest(mStd[1], mStd[2]);
      if (nt1.book >= 1 && nt1.book <= 20 && nt1.test >= 1 && nt1.test <= 4) {
        return { book: nt1.book, test: nt1.test, section: parseInt(mStd[3], 10), matchedBy: 'standard' };
      }
    }

    // 2. Folder provides Cam number + filename has T{T}S{S} or Test{T}-Section{S}
    var mFolderCam = pathStr.match(/(?:cam|cambridge|ielts)[\s._-]*0?(\d{1,2})(?:\/|$|\s|_|-)/i);
    var mTS = clean.match(/(?:^|[\s._-])(?:test|t)[\s._-]*0?(\d)[\s._-]*(?:section|sec|part|s|audio)[\s._-]*0?([1-4])(?:$|[\s._-])/i);
    if (mFolderCam && mTS) {
      var nt2 = normalizeBookTest(mFolderCam[1], mTS[1]);
      if (nt2.book >= 1 && nt2.book <= 20 && nt2.test >= 1 && nt2.test <= 4) {
        return { book: nt2.book, test: nt2.test, section: parseInt(mTS[2], 10), matchedBy: 'folder+ts' };
      }
    }

    // 3. Legacy Chinese Cam 18/17/16/etc.: 剑18 Test 1 Section 1 or 剑18-T1-P1
    var mCn = clean.match(/剑\s*0?(\d{1,2})[\s._-]*(?:test|t)[\s._-]*0?(\d)[\s._-]*(?:section|sec|part|p|s)[\s._-]*0?([1-4])/i);
    if (mCn) {
      var nt3 = normalizeBookTest(mCn[1], mCn[2]);
      if (nt3.book >= 1 && nt3.book <= 20 && nt3.test >= 1 && nt3.test <= 4) {
        return { book: nt3.book, test: nt3.test, section: parseInt(mCn[3], 10), matchedBy: 'legacy-cn' };
      }
    }

    // 4. Legacy ELT_IELTS17_T1_P1 or IELTS15_test1_audio1
    var mElt = clean.match(/ielts[\s._-]*0?(\d{1,2})[\s._-]*(?:test|t)[\s._-]*0?(\d)[\s._-]*(?:audio|part|p|s|sec|section)[\s._-]*0?([1-4])/i);
    if (mElt) {
      var nt4 = normalizeBookTest(mElt[1], mElt[2]);
      if (nt4.book >= 1 && nt4.book <= 20 && nt4.test >= 1 && nt4.test <= 4) {
        return { book: nt4.book, test: nt4.test, section: parseInt(mElt[3], 10), matchedBy: 'legacy-ielts' };
      }
    }

    // 5. Legacy sequential track (01..16 or Track01..Track16) when folder specifies Cam book
    var mTrack = clean.match(/^(?:track|tr|cd\d*[\s._-]*track|曲目)?[\s._-]*0?(\d{1,2})$/i);
    if (mFolderCam && mTrack) {
      var b5 = parseInt(mFolderCam[1], 10);
      var idx = parseInt(mTrack[1], 10);
      if (b5 >= 1 && b5 <= 20 && idx >= 1 && idx <= 16) {
        var t5 = Math.floor((idx - 1) / 4) + 1;
        var s5 = ((idx - 1) % 4) + 1;
        return { book: b5, test: t5, section: s5, matchedBy: 'folder+seq' };
      }
    }

    return null;
  }

  // Parse active Cambridge Listening test from Practice item id/title
  function detectCurrentListeningTest() {
    var sel = document.getElementById('practiceItemSelect');
    var idVal = sel ? (sel.value || '') : '';
    var titleText = '';
    if (sel && sel.options && sel.selectedIndex >= 0) {
      titleText = sel.options[sel.selectedIndex].text || '';
    }
    if (!titleText) {
      var h3 = document.querySelector('#practiceWorkspace h3');
      if (h3) titleText = h3.textContent || '';
    }

    // Try ID: cam18_t1_l, cam12_t5_l, cam1_t2_l
    var mId = idVal.match(/cam0?(\d{1,2})[_-]t0?(\d)/i);
    if (mId) {
      var nt = normalizeBookTest(mId[1], mId[2]);
      return { book: nt.book, test: nt.test, rawTest: parseInt(mId[2], 10), itemId: idVal, title: titleText };
    }

    // Try Title: "Cam 18 · Test 1" or "Cambridge 12 · Test 5"
    var mTitle = titleText.match(/(?:cam|cambridge)[\s._-]*0?(\d{1,2})[\s·._-]+(?:test|t)[\s._-]*0?(\d)/i);
    if (mTitle) {
      var nt2 = normalizeBookTest(mTitle[1], mTitle[2]);
      return { book: nt2.book, test: nt2.test, rawTest: parseInt(mTitle[2], 10), itemId: idVal, title: titleText };
    }

    return null;
  }

  // Ingest uploaded files into IndexedDB; optionally assign sequential unmatched files to active test
  async function ingestAudioFiles(fileList, fallbackTestInfo) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) {
      return /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name) || (f.type && f.type.indexOf('audio/') === 0);
    });
    if (!files.length) return { matched: 0, unmatched: 0, total: 0, books: [] };

    // Sort naturally so sequential fallback assigns Section 1 -> 2 -> 3 -> 4 in exact order
    files.sort(function (a, b) {
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });

    var matched = 0;
    var unmatchedFiles = [];
    var touchedBooks = {};

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var parsed = parseAudioFilename(f.name, f.webkitRelativePath || f.name);
      if (parsed) {
        var key = makeTrackKey(parsed.book, parsed.test, parsed.section);
        await putTrack({
          key: key,
          book: parsed.book,
          test: parsed.test,
          section: parsed.section,
          name: f.name,
          size: f.size,
          blob: f,
          savedAt: Date.now()
        });
        matched++;
        touchedBooks[parsed.book] = true;
      } else {
        unmatchedFiles.push(f);
      }
    }

    // If user uploaded 1-4 files directly inside an active Listening test without Cam{N} in filename, map in order to Section 1..4
    if (unmatchedFiles.length > 0 && unmatchedFiles.length <= 4 && fallbackTestInfo) {
      for (var j = 0; j < unmatchedFiles.length; j++) {
        var uf = unmatchedFiles[j];
        var sec = j + 1;
        // Try extracting section digit if present (e.g. "section 3.mp3" or "part2.mp3")
        var mSec = uf.name.match(/(?:section|sec|part|p|s|audio|track)[\s._-]*0?([1-4])\b/i);
        if (mSec) sec = parseInt(mSec[1], 10);
        var fKey = makeTrackKey(fallbackTestInfo.book, fallbackTestInfo.test, sec);
        await putTrack({
          key: fKey,
          book: fallbackTestInfo.book,
          test: fallbackTestInfo.test,
          section: sec,
          name: uf.name,
          size: uf.size,
          blob: uf,
          savedAt: Date.now()
        });
        matched++;
        touchedBooks[fallbackTestInfo.book] = true;
      }
      unmatchedFiles = [];
    }

    return {
      matched: matched,
      unmatched: unmatchedFiles.length,
      total: files.length,
      books: Object.keys(touchedBooks).map(Number).sort(function (a, b) { return a - b; })
    };
  }

  function notify(msg) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg);
    }
  }

  // Play a specific section (1-4) for the active test and sync Answer Sheet + PDF
  async function playSection(book, test, section, shouldAutoPlay, skipSectionSync) {
    var key = makeTrackKey(book, test, section);
    var rec = await getTrack(key);
    var audioEl = document.getElementById('bfSectionAudioEl') || document.getElementById('practiceAudioEl');
    var statusEl = document.getElementById('bfAudioNowPlaying');

    // Sync active button styles
    var btns = document.querySelectorAll('#bfAudioSectionBar button[data-audio-sec]');
    for (var i = 0; i < btns.length; i++) {
      var bSec = parseInt(btns[i].getAttribute('data-audio-sec'), 10);
      if (bSec === section) {
        btns[i].classList.add('ring-2', 'ring-sky-400', 'bg-sky-600/35', 'text-white');
        btns[i].classList.remove('bg-slate-900/90');
      } else {
        btns[i].classList.remove('ring-2', 'ring-sky-400', 'bg-sky-600/35', 'text-white');
        btns[i].classList.add('bg-slate-900/90');
      }
    }

    // Sync Listening Answer Sheet tab + PDF Part jump
    if (!skipSectionSync) {
      if (typeof window.__bfSwitchListeningSection === 'function') {
        window.__bfSwitchListeningSection(section, true);
      }
      if (typeof window.__bfJumpPdfPart === 'function') {
        window.__bfJumpPdfPart(section);
      }
    }

    if (!rec || !rec.blob) {
      activeTrackKey = null;
      if (statusEl) {
        statusEl.innerHTML = '<span class="text-amber-300">Chưa có file <code>Cam' + book + '-Test' + test + '-Section' + section + '.mp3</code>. Nhấn <strong>Tải MP3</strong> để liên kết tự động.</span>';
      }
      return false;
    }

    if (currentBlobUrl) {
      try { URL.revokeObjectURL(currentBlobUrl); } catch (e) {}
    }
    currentBlobUrl = URL.createObjectURL(rec.blob);
    activeTrackKey = key;

    if (audioEl) {
      audioEl.src = currentBlobUrl;
      audioEl.classList.remove('hidden');
      var speedSel = document.getElementById('bfAudioSpeedSel');
      if (speedSel) audioEl.playbackRate = parseFloat(speedSel.value) || 1.0;
      if (shouldAutoPlay) {
        audioEl.play().catch(function () {});
      }
    }
    if (statusEl) {
      statusEl.innerHTML = '<span class="text-emerald-300 font-semibold">▶ Đang nạp Section ' + section + ':</span> <span class="text-slate-200">' + escapeHtmlSimple(rec.name) + '</span>';
    }
    return true;
  }

  function escapeHtmlSimple(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Render the 20-Book Audio Library Manager Modal
  async function openAudioLibraryModal() {
    var old = document.getElementById('bfAudioLibModal');
    if (old) old.remove();

    var allMeta = await getAllTrackMeta();
    var map = {};
    allMeta.forEach(function (r) { map[r.key] = r; });

    var totalLinked = allMeta.length;
    var booksHtml = '';
    for (var b = 1; b <= 20; b++) {
      var bookCount = 0;
      var testsHtml = '';
      for (var t = 1; t <= 4; t++) {
        var secsHtml = '';
        for (var s = 1; s <= 4; s++) {
          var k = makeTrackKey(b, t, s);
          var has = !!map[k];
          if (has) bookCount++;
          secsHtml += '<span title="Cam' + b + '-Test' + t + '-Section' + s + '.mp3" class="inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold ' +
            (has ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50' : 'bg-slate-800/80 text-slate-500 border border-slate-700/60') +
            '">' + s + '</span>';
        }
        testsHtml += '<div class="flex items-center justify-between gap-1 text-[11px]"><span class="text-slate-400 font-medium">T' + t + '</span><div class="flex gap-1">' + secsHtml + '</div></div>';
      }
      var pctColor = bookCount === 16 ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/25' : (bookCount > 0 ? 'text-sky-300 border-sky-500/35 bg-sky-950/20' : 'text-slate-400 border-slate-800 bg-slate-900/60');
      booksHtml += '<div class="rounded-xl border p-2.5 space-y-1.5 ' + pctColor + '">' +
        '<div class="flex items-center justify-between"><span class="text-xs font-extrabold text-white">Cam ' + b + '</span><span class="text-[10px] font-bold">' + bookCount + '/16</span></div>' +
        '<div class="space-y-1">' + testsHtml + '</div>' +
        '</div>';
    }

    var modal = document.createElement('div');
    modal.id = 'bfAudioLibModal';
    modal.className = 'fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto';
    modal.innerHTML =
      '<div class="w-full max-w-5xl rounded-2xl bg-[#0e172a] border border-sky-500/40 shadow-2xl p-4 sm:p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto">' +
        '<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">' +
          '<div>' +
            '<div class="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">BandForge.ai v133 · Smart Audio Auto-Linker</div>' +
            '<h3 class="text-lg font-extrabold text-white">Thư viện Audio Cambridge IELTS 1–20 (' + totalLinked + '/320 tracks)</h3>' +
            '<p class="text-xs text-slate-400 mt-0.5">Tự động nhận diện chuẩn <code>Cam{1-20}-Test{1-4}-Section{1-4}.mp3</code>, sắp xếp đúng thứ tự Section 1 → 4 và lưu cục bộ trong trình duyệt (IndexedDB).</p>' +
          '</div>' +
          '<button type="button" id="bfCloseAudioModalBtn" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">✕</button>' +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-2.5">' +
          '<label class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">' +
            '<span>📂 Chọn thư mục Audio (Cam 1–20)</span>' +
            '<input id="bfAudioFolderInput" type="file" webkitdirectory directory multiple accept="audio/*" class="hidden" />' +
          '</label>' +
          '<label class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">' +
            '<span>🎵 Chọn nhiều file MP3/M4A</span>' +
            '<input id="bfAudioMultiInput" type="file" multiple accept="audio/*" class="hidden" />' +
          '</label>' +
          '<button type="button" id="bfAudioClearAllBtn" class="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-semibold ml-auto">🗑 Xóa thư viện đã lưu</button>' +
        '</div>' +
        '<div id="bfAudioModalProgress" class="hidden text-xs text-sky-300 font-semibold px-3 py-2 rounded-lg bg-sky-950/40 border border-sky-500/30"></div>' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">' + booksHtml + '</div>' +
      '</div>';

    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.remove();
    });
    document.getElementById('bfCloseAudioModalBtn').addEventListener('click', function () {
      modal.remove();
    });

    async function handleBatchUpload(fileList) {
      var prog = document.getElementById('bfAudioModalProgress');
      if (prog) {
        prog.classList.remove('hidden');
        prog.textContent = '⏳ Đang phân tích và liên kết ' + fileList.length + ' file audio theo chuẩn Cambridge...';
      }
      var res = await ingestAudioFiles(fileList, activeTestInfo);
      notify('✅ Đã liên kết ' + res.matched + '/' + res.total + ' file audio (Cam ' + (res.books.join(', ') || '—') + ')!');
      modal.remove();
      await mountInlineListeningAudioBar();
      openAudioLibraryModal();
    }

    document.getElementById('bfAudioFolderInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files.length) handleBatchUpload(e.target.files);
    });
    document.getElementById('bfAudioMultiInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files.length) handleBatchUpload(e.target.files);
    });
    document.getElementById('bfAudioClearAllBtn').addEventListener('click', async function () {
      if (!confirm('Xóa toàn bộ file audio đã lưu trong bộ nhớ trình duyệt?')) return;
      await clearAllTracks();
      notify('🗑 Đã xóa toàn bộ thư viện audio cục bộ.');
      modal.remove();
      await mountInlineListeningAudioBar();
    });
  }

  // Mount the enhanced Section 1-4 Audio Bar inside the Listening Practice pane
  async function mountInlineListeningAudioBar() {
    var ws = document.getElementById('practiceWorkspace');
    if (!ws) return;
    var oldAudioFile = document.getElementById('practiceAudioFile');
    if (!oldAudioFile) return; // Not in Listening workspace

    activeTestInfo = detectCurrentListeningTest();
    var allMeta = await getAllTrackMeta();
    var metaMap = {};
    allMeta.forEach(function (r) { metaMap[r.key] = r; });

    var hostCard = oldAudioFile.closest('div.rounded-xl') || oldAudioFile.parentElement;
    if (!hostCard) return;

    var existingBar = document.getElementById('bfAudioSectionWrap');
    if (existingBar) existingBar.remove();

    var wrap = document.createElement('div');
    wrap.id = 'bfAudioSectionWrap';
    wrap.className = 'space-y-3 pt-1';

    var linkedCountForTest = 0;
    var sectionButtonsHtml = '';
    var ranges = ['Q1–10', 'Q11–20', 'Q21–30', 'Q31–40'];

    for (var s = 1; s <= 4; s++) {
      var hasTrack = false;
      var trackName = '';
      if (activeTestInfo) {
        var tk = makeTrackKey(activeTestInfo.book, activeTestInfo.test, s);
        if (metaMap[tk]) {
          hasTrack = true;
          trackName = metaMap[tk].name;
          linkedCountForTest++;
        }
      }
      sectionButtonsHtml +=
        '<button type="button" data-audio-sec="' + s + '" title="' + escapeHtmlSimple(trackName || ('Chưa có Section ' + s)) + '" ' +
        'class="px-2.5 py-2 rounded-xl border text-left transition-all bg-slate-900/90 ' +
        (hasTrack ? 'border-emerald-500/45 hover:border-sky-400 text-slate-100' : 'border-slate-700/80 hover:border-amber-400/50 text-slate-400') + '">' +
          '<div class="flex items-center justify-between gap-1">' +
            '<span class="text-xs font-extrabold">Section ' + s + '</span>' +
            '<span class="text-[10px] font-bold ' + (hasTrack ? 'text-emerald-400' : 'text-slate-500') + '">' + (hasTrack ? '✓ MP3' : 'Trống') + '</span>' +
          '</div>' +
          '<div class="text-[10px] text-slate-400 mt-0.5">' + ranges[s - 1] + '</div>' +
        '</button>';
    }

    var testBadge = activeTestInfo
      ? ('Cam ' + activeTestInfo.book + ' · Test ' + activeTestInfo.rawTest + (activeTestInfo.book === 12 && activeTestInfo.rawTest >= 5 ? ' (MP3 Test ' + activeTestInfo.test + ')' : '') + ' · ' + linkedCountForTest + '/4 sections')
      : ('Thư viện: ' + allMeta.length + '/320 tracks');

    wrap.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-800/80">' +
        '<div class="flex items-center gap-2">' +
          '<span class="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-[10px] font-extrabold text-sky-300">' + escapeHtmlSimple(testBadge) + '</span>' +
          '<span class="text-[11px] text-slate-400">(' + allMeta.length + '/320 đã lưu)</span>' +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-1.5">' +
          '<label class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer">' +
            '⬆ Tải MP3 bài này / nhiều bài' +
            '<input id="bfQuickAudioUpload" type="file" multiple accept="audio/*" class="hidden" />' +
          '</label>' +
          '<button type="button" id="bfOpenAudioLibBtn" class="px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold">📚 Kho 20 bộ Cam</button>' +
        '</div>' +
      '</div>' +
      '<div id="bfAudioSectionBar" class="grid grid-cols-2 sm:grid-cols-4 gap-2">' + sectionButtonsHtml + '</div>' +
      '<div id="bfAudioNowPlaying" class="text-[11px] text-slate-300 bg-slate-900/70 rounded-lg px-3 py-1.5 border border-slate-800">' +
        (linkedCountForTest > 0
          ? '<span class="text-emerald-300">✓ Đã tự động liên kết ' + linkedCountForTest + '/4 Section theo đúng thứ tự. Nhấn Section 1 để bắt đầu nghe!</span>'
          : '<span class="text-slate-400">Chọn file <code>Cam' + (activeTestInfo ? activeTestInfo.book : 'X') + '-Test' + (activeTestInfo ? activeTestInfo.test : 'Y') + '-Section1..4.mp3</code> hoặc mở <strong>Kho 20 bộ Cam</strong> để tải cả bộ.</span>') +
      '</div>' +
      '<audio id="bfSectionAudioEl" controls class="w-full h-10 rounded-lg"></audio>' +
      '<div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">' +
        '<div class="flex items-center gap-1.5">' +
          '<button type="button" id="bfSeekBack10" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">⏪ -10s</button>' +
          '<button type="button" id="bfSeekFwd10" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">+10s ⏩</button>' +
          '<select id="bfAudioSpeedSel" class="rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-slate-200 font-semibold">' +
            '<option value="0.75">0.75×</option>' +
            '<option value="0.9">0.9×</option>' +
            '<option value="1" selected>1.0×</option>' +
            '<option value="1.15">1.15×</option>' +
            '<option value="1.25">1.25×</option>' +
            '<option value="1.5">1.5×</option>' +
          '</select>' +
        '</div>' +
        '<label class="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">' +
          '<input id="bfAutoAdvanceChk" type="checkbox" ' + (autoAdvanceEnabled ? 'checked' : '') + ' class="w-3.5 h-3.5 accent-sky-500 rounded" />' +
          '<span>Tự chuyển Section 1 → 4</span>' +
        '</label>' +
      '</div>';

    // Hide legacy single file picker label & old audio element cleanly while keeping DOM intact
    var legacyLabel = oldAudioFile.closest('label');
    if (legacyLabel) legacyLabel.classList.add('hidden');
    var legacyAudio = document.getElementById('practiceAudioEl');
    if (legacyAudio) legacyAudio.classList.add('hidden');

    hostCard.insertBefore(wrap, hostCard.children[1] || null);

    // Wire events
    document.getElementById('bfOpenAudioLibBtn').addEventListener('click', openAudioLibraryModal);
    document.getElementById('bfQuickAudioUpload').addEventListener('change', async function (e) {
      if (!e.target.files || !e.target.files.length) return;
      var res = await ingestAudioFiles(e.target.files, activeTestInfo);
      notify('✅ Đã liên kết ' + res.matched + '/' + res.total + ' file audio đúng thứ tự Section!');
      await mountInlineListeningAudioBar();
    });

    var secBtns = wrap.querySelectorAll('button[data-audio-sec]');
    for (var j = 0; j < secBtns.length; j++) {
      secBtns[j].addEventListener('click', function () {
        var secNum = parseInt(this.getAttribute('data-audio-sec'), 10);
        if (activeTestInfo) {
          playSection(activeTestInfo.book, activeTestInfo.test, secNum, true, false);
        } else {
          notify('Đề luyện tập này không thuộc bộ Cambridge 1–20.');
        }
      });
    }

    var audioEl = document.getElementById('bfSectionAudioEl');
    document.getElementById('bfSeekBack10').addEventListener('click', function () {
      if (audioEl && !isNaN(audioEl.currentTime)) audioEl.currentTime = Math.max(0, audioEl.currentTime - 10);
    });
    document.getElementById('bfSeekFwd10').addEventListener('click', function () {
      if (audioEl && !isNaN(audioEl.currentTime)) audioEl.currentTime = Math.min(audioEl.duration || 9999, audioEl.currentTime + 10);
    });
    document.getElementById('bfAudioSpeedSel').addEventListener('change', function () {
      if (audioEl) audioEl.playbackRate = parseFloat(this.value) || 1.0;
    });
    document.getElementById('bfAutoAdvanceChk').addEventListener('change', function () {
      autoAdvanceEnabled = !!this.checked;
    });

    if (audioEl) {
      audioEl.addEventListener('ended', function () {
        if (!autoAdvanceEnabled || !activeTestInfo || !activeTrackKey) return;
        var m = activeTrackKey.match(/_s([1-4])$/);
        if (m) {
          var nextSec = parseInt(m[1], 10) + 1;
          if (nextSec <= 4) {
            playSection(activeTestInfo.book, activeTestInfo.test, nextSec, true, false);
          }
        }
      });
    }

    // Pre-load Section 1 silently (no autoplay) if available
    if (activeTestInfo && linkedCountForTest > 0) {
      for (var firstSec = 1; firstSec <= 4; firstSec++) {
        if (metaMap[makeTrackKey(activeTestInfo.book, activeTestInfo.test, firstSec)]) {
          playSection(activeTestInfo.book, activeTestInfo.test, firstSec, false, true);
          break;
        }
      }
    }
  }

  // Public API for cross-module sync with 16-pdf-and-ielts-ui.js
  window.__bfAudioLib = {
    parseAudioFilename: parseAudioFilename,
    normalizeBookTest: normalizeBookTest,
    makeTrackKey: makeTrackKey,
    openModal: openAudioLibraryModal,
    mount: mountInlineListeningAudioBar,
    selectSection: function (secNum, autoPlay) {
      if (activeTestInfo) {
        return playSection(activeTestInfo.book, activeTestInfo.test, secNum, !!autoPlay, true);
      }
      return Promise.resolve(false);
    }
  };

  // Observe practiceWorkspace re-renders
  var debounceTimer = null;
  function scheduleMount() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      mountInlineListeningAudioBar();
    }, 90);
  }

  function initObserver() {
    var ws = document.getElementById('practiceWorkspace');
    if (ws) {
      var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          if (muts[i].addedNodes && muts[i].addedNodes.length > 0) {
            if (document.getElementById('practiceAudioFile') && !document.getElementById('bfAudioSectionWrap')) {
              scheduleMount();
              break;
            }
          }
        }
      });
      obs.observe(ws, { childList: true, subtree: false });
      scheduleMount();
    } else {
      setTimeout(initObserver, 300);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    initObserver();
  }
})();
