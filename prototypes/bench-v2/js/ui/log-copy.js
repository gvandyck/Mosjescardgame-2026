/* Bench v2 battle: the Copy button on the log, in the desktop drawer and the phone sheet (Gandalf, 24 Dec 2026).
   Copies every line as plain text, oldest first, whatever filter is on. The button itself says "Copied" for a moment. */
(function (UI) {
  'use strict';
  const SHOW_MS = 1600;

  UI.logText = (s) => s.log.map((l) => l.text).join('\n');
  UI.logCopyBtn = () => '<button class="btn small log-copy" data-do="copyLog" aria-live="polite">Copy</button>';
  UI.copyLog = function (btn) {
    return UI.copyText(UI.logText(UI.st.g), () => {
      btn.textContent = 'Copied';
      clearTimeout(btn.copyTimer);
      btn.copyTimer = setTimeout(() => { btn.textContent = 'Copy'; }, SHOW_MS);
    });
  };
})(window.UI);
