(function () {
      'use strict';

      var DB_NAME = 'BandForgeAudioDB_v1';
      var STORE_NAME = 'tracks';
      var DB_VERSION = 1;
      var memStore = new Map();
      var dbPromise = null;
      var activeBlobUrl = null;
      var idbAvailable = typeof indexedDB !== 'undefined';

      function normName(name) {
        return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      }

      function openAudioDb() {
        if (!idbAvailable) return Promise.resolve(null);
        if (dbPromise) return dbPromise;
        dbPromise = new Promise(function (resolve) {
          try {
            var req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = function (e) {
              var db = e.target.result;
              if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'key' });
              }
            };
            req.onsuccess = function (e) { resolve(e.target.result); };
            req.onerror = function () { idbAvailable = false; resolve(null); };
          } catch (err) {
            idbAvailable = false;
            resolve(null);
          }
        });
        return dbPromise;
      }

      function saveTrack(file) {
        var record = {
          key: normName(file.name),
          name: file.name,
          size: file.size || 0,
          type: file.type || 'audio/mpeg',
          blob: file,
          savedAt: Date.now()
        };
        memStore.set(record.key, record);
        return openAudioDb().then(function (db) {
          if (!db) return record;
          return new Promise(function (resolve, reject) {
            var tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(record);
            tx.oncomplete = function () { resolve(record); };
            tx.onerror = function () { reject(tx.error || new Error('IndexedDB write error')); };
          });
        });
      }

      function listTrackMeta() {
        return openAudioDb().then(function (db) {
          if (!db) {
            var out = [];
            memStore.forEach(function (v) { out.push({ key: v.key, name: v.name, size: v.size }); });
            return out;
          }
          return new Promise(function (resolve) {
            var out = [];
            var tx = db.transaction(STORE_NAME, 'readonly');
            var req = tx.objectStore(STORE_NAME).openCursor();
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

      function getTrackByKey(key) {
        var k = normName(key);
        if (memStore.has(k)) return Promise.resolve(memStore.get(k));
        return openAudioDb().then(function (db) {
          if (!db) return null;
          return new Promise(function (resolve) {
            var tx = db.transaction(STORE_NAME, 'readonly');
            var req = tx.objectStore(STORE_NAME).get(k);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { resolve(null); };
          });
        });
      }

      function clearAllTracks() {
        memStore.clear();
        return openAudioDb().then(function (db) {
          if (!db) return;
          return new Promise(function (resolve) {
            var tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).clear();
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { resolve(); };
          });
        });
      }

      function getActiveListeningContext(host) {
        // Read ONLY the active test title + active transcript, NEVER all <option>s in <select>
        var parts = [];
        var sel = document.getElementById('practiceItemSelect');
        if (sel && sel.options && sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) {
          parts.push(sel.options[sel.selectedIndex].textContent || '');
        }
        var leftCol = host ? host.parentElement : null;
        if (leftCol) {
          var h3 = leftCol.querySelector('h3');
          if (h3 && h3.textContent) parts.push(h3.textContent);
        }
        if (host) {
          var detP = host.querySelector('details p');
          if (detP && detP.textContent) parts.push(detP.textContent.slice(0, 600));
        }
        return parts.join('\n');
      }

      function expectedFilenamesFromContext(contextText) {
        var txt = String(contextText || '');
        var out = [];

        // 1. Explicit Cambridge 18 (handles space in Test 2 part3/part4)
        var m18 = txt.match(/Cam(?:bridge)?\s*18\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m18) {
          var t18 = m18[1];
          if (t18 === '1') return ['剑18 section1-part1.mp3', '剑18 section1-part2.mp3', '剑18 section1-part3.mp3', '剑18 section1-part4.mp3'];
          if (t18 === '2') return ['剑18 section2-part1.mp3', '剑18 section2-part2.mp3', '剑18 section2- part3.mp3', '剑18 section2- part4.mp3'];
          if (t18 === '3') return ['剑18 section3 part1.mp3', '剑18 section3 part2.mp3', '剑18 section3 part3.mp3', '剑18 section3 part4.mp3'];
          if (t18 === '4') return ['剑18 section4 part1.mp3', '剑18 section4 part2.mp3', '剑18 section4 part3.mp3', '剑18 section4 part4.mp3'];
        }
        // 2. Cambridge 17
        var m17 = txt.match(/Cam(?:bridge)?\s*17\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m17) {
          var t17 = m17[1];
          if (t17 === '4') return ['IELTS17_t4_audio1.mp3', 'ELT_IELTS17_t4_audio2.mp3', 'ELT_IELTS17_t4_audio3.mp3', 'ELT_IELTS17_t4_audio4.mp3'];
          return [1, 2, 3, 4].map(function (p) { return 'ELT_IELTS17_t' + t17 + '_audio' + p + '.mp3'; });
        }
        // 3. Cambridge 11
        var m11 = txt.match(/Cam(?:bridge)?\s*11\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m11) {
          var t11 = m11[1];
          return [1, 2, 3, 4].map(function (p) { return 'IELTS11_Test' + t11 + '_Section' + p + '.mp3'; });
        }
        // 4. Cambridge 13
        var m13 = txt.match(/Cam(?:bridge)?\s*13\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m13) {
          var t13 = m13[1];
          if (t13 === '1') return ['IELTS13-Tests1-4CD1Track_01.mp3', 'IELTS13-Tests1-4CD1Track_02.mp3', 'IELTS13-Tests1-4CD1Track_03.mp3', 'IELTS13-Tests1-4CD1Track_04.mp3'];
          if (t13 === '2') return ['IELTS13-Tests1-4CD1Track_05.mp3', 'IELTS13-Tests1-4CD1Track_06.mp3', 'IELTS13-Tests1-4CD1Track_07.mp3', 'IELTS13-Tests1-4CD1Track_08.mp3'];
        }
        // 5. Cambridge 14
        var m14 = txt.match(/Cam(?:bridge)?\s*14\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m14) {
          var t14 = m14[1];
          return [1, 2, 3, 4].map(function (p) { return 'C14T' + t14 + 'S' + p + '.mp3'; });
        }
        // 6. Cambridge 10
        var m10 = txt.match(/Cam(?:bridge)?\s*10\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m10) {
          var t10 = m10[1];
          if (t10 === '1') return ['Track01.mp3', 'Track02.mp3', 'Track03.mp3', 'Track04.mp3'];
          if (t10 === '2') return ['Track05.mp3', 'Track06.mp3', 'Track07.mp3', 'Track08.mp3'];
        }
        // 7. Cambridge 12 (Tests 5-8)
        var m12 = txt.match(/Cam(?:bridge)?\s*12\s*[·\-]?\s*(?:Listening\s*)?Test\s*([5-8])/i);
        if (m12) {
          var t12 = m12[1];
          return [1, 2, 3, 4].map(function (p) { return 'Test ' + t12 + ' Section ' + p + '.mp3'; });
        }
        // 8. Cambridge 16 (Test 1 Part 1.mp3)
        var m16 = txt.match(/Cam(?:bridge)?\s*16\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m16) {
          var t16 = m16[1];
          return [1, 2, 3, 4].map(function (p) { return 'Test ' + t16 + ' Part ' + p + '.mp3'; });
        }
        // 9. Cambridge 20 (Test1 Part1.mp3)
        var m20 = txt.match(/Cam(?:bridge)?\s*20\s*[·\-]?\s*(?:Listening\s*)?Test\s*([1-4])/i);
        if (m20) {
          var t20 = m20[1];
          return [1, 2, 3, 4].map(function (p) { return 'Test' + t20 + ' Part' + p + '.mp3'; });
        }
        return out;
      }

      function playTrackInEl(audioEl, key, statusEl, partBtns, activeIdx) {
        return getTrackByKey(key).then(function (rec) {
          if (!rec || !rec.blob) return false;
          if (activeBlobUrl) {
            try { URL.revokeObjectURL(activeBlobUrl); } catch (e) {}
          }
          activeBlobUrl = URL.createObjectURL(rec.blob);
          audioEl.src = activeBlobUrl;
          audioEl.classList.remove('hidden');
          if (statusEl) {
            statusEl.textContent = '▶ Đang phát: ' + rec.name;
          }
          if (partBtns) {
            for (var i = 0; i < partBtns.length; i++) {
              partBtns[i].className = i === activeIdx
                ? 'px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold border border-emerald-400 transition'
                : 'px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 transition';
            }
          }
          try { audioEl.play(); } catch (e) {}
          return true;
        });
      }

      function enhanceListeningPlayer() {
        var fileInput = document.getElementById('practiceAudioFile');
        var audioEl = document.getElementById('practiceAudioEl');
        if (!fileInput || !audioEl) return;
        if (fileInput.dataset.bfV114Enhanced === '1') return;
        fileInput.dataset.bfV114Enhanced = '1';
        fileInput.setAttribute('multiple', 'multiple');

        var host = audioEl.parentElement;
        if (!host) return;

        // Read ONLY active test title + transcript (never unselected <option>s)
        var cardText = getActiveListeningContext(host);
        var expected = expectedFilenamesFromContext(cardText);

        var panel = document.createElement('div');
        panel.id = 'bfAudioLibraryPanel';
        panel.className = 'rounded-xl bg-slate-900/80 border border-teal-500/35 p-3 space-y-2.5';
        panel.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="text-xs font-bold text-teal-300">🎧 Thư viện Audio cục bộ (IndexedDB · Lưu vĩnh viễn)</div>' +
            '<div id="bfAudioLibStats" class="text-[11px] text-slate-400">Đang kiểm tra kho...</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<label class="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer transition">' +
              '📂 Nạp nhiều file MP3' +
              '<input id="bfBulkMp3Input" type="file" accept="audio/*,.mp3" multiple class="hidden" />' +
            '</label>' +
            '<label class="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer transition">' +
              '🗂️ Chọn cả thư mục MP3' +
              '<input id="bfFolderMp3Input" type="file" webkitdirectory directory multiple class="hidden" />' +
            '</label>' +
            '<button type="button" id="bfClearAudioLibBtn" class="px-2.5 py-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-xs font-semibold border border-rose-500/30 transition">🗑️ Xóa kho</button>' +
          '</div>' +
          '<div id="bfBulkProgressWrap" class="hidden space-y-1">' +
            '<div id="bfBulkProgressText" class="text-[11px] text-amber-300 font-semibold"></div>' +
            '<div class="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden"><div id="bfBulkProgressBar" class="h-full bg-teal-400 transition-all" style="width:0%"></div></div>' +
          '</div>' +
          '<div id="bfMatchedPartsBar" class="flex flex-wrap items-center gap-1.5"></div>' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div id="bfNowPlayingLabel" class="text-[11px] text-emerald-300 font-semibold"></div>' +
            '<label class="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">' +
              '<input id="bfAutoNextPartChk" type="checkbox" checked class="accent-teal-500" /> Tự chuyển Part tiếp theo' +
            '</label>' +
          '</div>' +
          '<select id="bfAllTracksSelect" class="hidden w-full rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 px-2.5 py-1.5"></select>';

        host.insertBefore(panel, audioEl);

        var statsEl = panel.querySelector('#bfAudioLibStats');
        var bulkInput = panel.querySelector('#bfBulkMp3Input');
        var folderInput = panel.querySelector('#bfFolderMp3Input');
        var clearBtn = panel.querySelector('#bfClearAudioLibBtn');
        var progWrap = panel.querySelector('#bfBulkProgressWrap');
        var progText = panel.querySelector('#bfBulkProgressText');
        var progBar = panel.querySelector('#bfBulkProgressBar');
        var partsBar = panel.querySelector('#bfMatchedPartsBar');
        var nowLabel = panel.querySelector('#bfNowPlayingLabel');
        var autoNextChk = panel.querySelector('#bfAutoNextPartChk');
        var allSelect = panel.querySelector('#bfAllTracksSelect');

        var matchedKeys = [];
        var currentPartIdx = -1;

        function refreshLibraryUI() {
          listTrackMeta().then(function (items) {
            var totalBytes = 0;
            var keySet = new Map();
            for (var i = 0; i < items.length; i++) {
              totalBytes += items[i].size || 0;
              keySet.set(items[i].key, items[i]);
            }
            var totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
            if (statsEl) {
              statsEl.textContent = items.length
                ? (items.length + ' file · ' + totalMb + ' MB' + (idbAvailable ? ' (IndexedDB)' : ' (Phiên tạm)'))
                : 'Kho trống (0 file) — Bấm nạp MP3 1 lần dùng mãi mãi';
            }

            if (allSelect) {
              if (items.length > 0) {
                allSelect.classList.remove('hidden');
                var opts = ['<option value="">-- Hoặc chọn nhanh từ ' + items.length + ' file trong kho --</option>'];
                for (var j = 0; j < items.length; j++) {
                  var escN = items[j].name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
                  opts.push('<option value="' + items[j].key.replace(/"/g, '&quot;') + '">' + escN + '</option>');
                }
                allSelect.innerHTML = opts.join('');
              } else {
                allSelect.classList.add('hidden');
              }
            }

            partsBar.innerHTML = '';
            matchedKeys = [];
            if (expected.length > 0) {
              var foundCount = 0;
              var btns = [];
              for (var p = 0; p < expected.length; p++) {
                var ek = normName(expected[p]);
                var exists = keySet.has(ek);
                if (exists) foundCount += 1;
                matchedKeys.push(exists ? ek : null);
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.partIdx = String(p);
                if (exists) {
                  btn.className = 'px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 transition';
                  btn.textContent = '▶ Part ' + (p + 1);
                  (function (idx, keyVal) {
                    btn.addEventListener('click', function () {
                      currentPartIdx = idx;
                      playTrackInEl(audioEl, keyVal, nowLabel, btns, idx);
                    });
                  })(p, ek);
                } else {
                  btn.className = 'px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-500 text-xs border border-slate-800 cursor-not-allowed';
                  btn.textContent = 'Part ' + (p + 1) + ' (chưa nạp)';
                  btn.disabled = true;
                }
                btns.push(btn);
                partsBar.appendChild(btn);
              }
              if (foundCount > 0 && nowLabel && !nowLabel.textContent) {
                nowLabel.textContent = '✓ Đã khớp sẵn ' + foundCount + '/' + expected.length + ' Part cho bài nghe này!';
              }
            } else if (items.length > 0 && nowLabel && !nowLabel.textContent) {
              nowLabel.textContent = 'ℹ️ Bộ đề này chưa có MP3 tự khớp — chọn Cam 10–20 ở menu trên hoặc chọn file bên dưới.';
            }
          });
        }

        function ingestFileList(fileList) {
          var files = [];
          for (var i = 0; i < fileList.length; i++) {
            var f = fileList[i];
            if (f && (/\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name) || (f.type && f.type.indexOf('audio/') === 0))) {
              files.push(f);
            }
          }
          if (!files.length) return;
          progWrap.classList.remove('hidden');
          var done = 0;
          var total = files.length;

          function nextBatch(idx) {
            if (idx >= total) {
              progBar.style.width = '100%';
              progText.textContent = '✓ Đã lưu xong ' + done + '/' + total + ' file audio vào trình duyệt!';
              setTimeout(function () { progWrap.classList.add('hidden'); }, 2500);
              refreshLibraryUI();
              return;
            }
            var chunk = files.slice(idx, idx + 4);
            Promise.all(chunk.map(saveTrack)).then(function () {
              done += chunk.length;
              var pct = Math.round((done / total) * 100);
              progBar.style.width = pct + '%';
              progText.textContent = 'Đang lưu vào IndexedDB: ' + done + '/' + total + ' file (' + pct + '%)...';
              setTimeout(function () { nextBatch(idx + 4); }, 10);
            }).catch(function (err) {
              progText.textContent = 'Lỗi lưu file: ' + (err && err.message ? err.message : err);
              refreshLibraryUI();
            });
          }
          nextBatch(0);
        }

        bulkInput.addEventListener('change', function (e) {
          if (e.target.files && e.target.files.length) ingestFileList(e.target.files);
          e.target.value = '';
        });
        folderInput.addEventListener('change', function (e) {
          if (e.target.files && e.target.files.length) ingestFileList(e.target.files);
          e.target.value = '';
        });
        fileInput.addEventListener('change', function (e) {
          if (e.target.files && e.target.files.length > 1) {
            ingestFileList(e.target.files);
          } else if (e.target.files && e.target.files.length === 1) {
            saveTrack(e.target.files[0]).then(refreshLibraryUI);
          }
        });
        allSelect.addEventListener('change', function (e) {
          var k = e.target.value;
          if (!k) return;
          currentPartIdx = -1;
          playTrackInEl(audioEl, k, nowLabel, null, -1);
        });
        clearBtn.addEventListener('click', function () {
          if (typeof confirm === 'function' && !confirm('Xóa toàn bộ file MP3 đã lưu trong trình duyệt?')) return;
          clearAllTracks().then(function () {
            if (nowLabel) nowLabel.textContent = '';
            refreshLibraryUI();
          });
        });

        audioEl.addEventListener('ended', function () {
          if (!autoNextChk || !autoNextChk.checked) return;
          if (currentPartIdx < 0 || !matchedKeys.length) return;
          for (var n = currentPartIdx + 1; n < matchedKeys.length; n++) {
            if (matchedKeys[n]) {
              currentPartIdx = n;
              var btns = partsBar.querySelectorAll('button');
              playTrackInEl(audioEl, matchedKeys[n], nowLabel, btns, n);
              break;
            }
          }
        });

        refreshLibraryUI();
      }

      window.BandForgeAudioLibrary = {
        listTracks: listTrackMeta,
        clearAll: clearAllTracks,
        enhance: enhanceListeningPlayer
      };

      if (typeof MutationObserver !== 'undefined' && document.body) {
        var obs = new MutationObserver(function () {
          if (document.getElementById('practiceAudioFile')) {
            enhanceListeningPlayer();
          }
        });
        obs.observe(document.body, { childList: true, subtree: true });
      }
      enhanceListeningPlayer();
    })();
