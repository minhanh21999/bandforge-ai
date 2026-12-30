(function () {
  'use strict';
  window.__BF_DATA__ = window.__BF_DATA__ || {};
  const ASSET_VER = '140';

  const DATA_FILES = [
  "grammar-bank.json",
  "vocab-ielts-25-topics.json",
  "vocab-cefr-a1-b2.json",
  "vocab-cefr-c1-c2.json",
  "vocab-colloc-phrasal-t1.json",
  "cambridge-1-10.json",
  "cambridge-11-20.json"
];
  const SCRIPT_QUEUE = [
  "app-core.js",
  "01-modal-backdrop-close.js",
  "02-overdrive-and-xp.js",
  "03-ipa-backfill.js",
  "04-five-pillars.js",
  "05-interview-studio.js",
  "06-wt1-visuals.js",
  "07-wt1-chart-engine.js",
  "08-inline-highlights-coherence.js",
  "09-studio-upgrade.js",
  "10-examiner-report.js",
  "11-enter-everywhere.js",
  "12-writing-and-vocab-bridge.js",
  "13-grammar-bridge.js",
  "14-word-portal-and-timers.js",
  "15-audio-library.js",
  "16-pdf-and-ielts-ui.js",
  "17-speaking-studio.js",
  "18-voice-listen-rewrite.js"
];

  const overlay = document.getElementById('bf-boot-overlay');
  const barEl = document.getElementById('bf-boot-bar');
  const statusEl = document.getElementById('bf-boot-status');
  const errEl = document.getElementById('bf-boot-error');

  function setProgress(pct, msg) {
    if (barEl) barEl.style.width = Math.min(100, Math.max(0, pct)) + '%';
    if (statusEl && msg) statusEl.textContent = msg;
  }

  function showBootError(err) {
    if (statusEl) statusEl.textContent = 'Không thể tải gói dữ liệu BandForge.ai';
    if (errEl) {
      const isFileProto = window.location.protocol === 'file:';
      errEl.classList.remove('hidden');
      errEl.innerHTML = isFileProto
        ? '<strong>Lưu ý:</strong> Trình duyệt chặn tải file <code>data/*.json</code> khi mở trực tiếp bằng <code>file://</code>. Hãy triển khai lên <strong>GitHub Pages / Cloudflare Pages</strong> hoặc chạy máy chủ cục bộ (<code>python3 -m http.server 8080</code> rồi mở <code>http://localhost:8080</code>).'
        : 'Chi tiết lỗi: ' + String(err && err.message ? err.message : err);
    }
  }

  function loadScriptSeq(urls, idx) {
    if (idx >= urls.length) {
      setProgress(100, 'Sẵn sàng! Đang mở BandForge.ai...');
      setTimeout(function () {
        if (overlay) overlay.remove();
      }, 180);
      return Promise.resolve();
    }
    const url = urls[idx];
    const pct = 65 + Math.round(((idx + 1) / urls.length) * 35);
    setProgress(pct, 'Đang khởi chạy mô-đun (' + (idx + 1) + '/' + urls.length + ')...');
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = url + '?v=' + ASSET_VER;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Không thể tải script: ' + url)); };
      document.body.appendChild(s);
    }).then(function () {
      return loadScriptSeq(urls, idx + 1);
    });
  }

  let loadedCount = 0;
  setProgress(5, 'Đang tải ' + DATA_FILES.length + ' gói dữ liệu (0/' + DATA_FILES.length + ')...');

  Promise.all(
    DATA_FILES.map(function (url) {
      return fetch(url)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status + ' khi tải ' + url);
          return res.json();
        })
        .then(function (obj) {
          Object.assign(window.__BF_DATA__, obj);
          loadedCount += 1;
          const pct = 5 + Math.round((loadedCount / DATA_FILES.length) * 60);
          setProgress(pct, 'Đã nạp gói dữ liệu (' + loadedCount + '/' + DATA_FILES.length + ')...');
        });
    })
  )
    .then(function () {
      return loadScriptSeq(SCRIPT_QUEUE, 0);
    })
    .catch(function (err) {
      console.error('[BandForge Boot Error]', err);
      showBootError(err);
    });
})();
