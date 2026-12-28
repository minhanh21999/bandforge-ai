(function () {
    // 1. Safe localStorage shim for iOS file://, Private Browsing, and restricted WebViews
    var storageOk = false;
    try {
      var k = '__bf_ios_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      storageOk = true;
    } catch (e) {
      storageOk = false;
    }
    if (!storageOk) {
      var mem = Object.create(null);
      var memStorage = {
        getItem: function (key) { return Object.prototype.hasOwnProperty.call(mem, String(key)) ? mem[String(key)] : null; },
        setItem: function (key, val) { mem[String(key)] = String(val); },
        removeItem: function (key) { delete mem[String(key)]; },
        clear: function () { mem = Object.create(null); },
        key: function (i) { return Object.keys(mem)[i] || null; },
        get length() { return Object.keys(mem).length; }
      };
      try {
        Object.defineProperty(window, 'localStorage', { value: memStorage, configurable: true, writable: true });
      } catch (err) {}
    }

    // 2. structuredClone polyfill for iOS Safari < 15.4
    if (typeof window.structuredClone !== 'function') {
      window.structuredClone = function (val) {
        if (val === null || typeof val !== 'object') return val;
        return JSON.parse(JSON.stringify(val));
      };
    }

    // 3. Safe speechSynthesis guard for restricted iOS WebViews
    if (typeof window.speechSynthesis === 'undefined') {
      window.speechSynthesis = { cancel: function () {}, speak: function () {}, getVoices: function () { return []; } };
    }
    if (typeof window.SpeechSynthesisUtterance === 'undefined') {
      window.SpeechSynthesisUtterance = function (text) { this.text = text || ''; };
    }

    // 4. Remove the iOS Quick Look JS-disabled banner immediately once JS boots
    document.addEventListener('DOMContentLoaded', function () {
      var b = document.getElementById('bfIosQuickLookBanner');
      if (b && b.parentNode) b.parentNode.removeChild(b);
    });
  })();
