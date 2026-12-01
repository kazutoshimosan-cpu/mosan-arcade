'use strict';
// タッチ補助: このゲームは元々ポインタ操作（ドラッグ配置）に対応している。
// ここではキーボード専用だった「回転（R）」のボタン追加と、PWA登録だけを行う。
(() => {
  const btn = document.getElementById('rotate-button');
  if (btn) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const opts = { code: 'KeyR', key: 'r', bubbles: true, cancelable: true };
      document.dispatchEvent(new KeyboardEvent('keydown', opts));
      document.dispatchEvent(new KeyboardEvent('keyup', opts));
      btn.classList.add('tc-on');
      setTimeout(() => btn.classList.remove('tc-on'), 150);
    });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
