'use strict';
// タッチ操作: 画面ボタンからキーボードイベント（code）を発火し、既存の入力系にそのまま流す。
// 飛行中（パネルなし）だけボタンを出すため、公開状態（Tideline.read）を監視する。
(() => {
  const fire = (type, code) => {
    window.dispatchEvent(new KeyboardEvent(type, {
      code, key: code.replace('Key', '').toLowerCase(), bubbles: true, cancelable: true,
    }));
  };
  document.querySelectorAll('#touch-controls [data-code]').forEach(btn => {
    const code = btn.getAttribute('data-code');
    let activePointer = null;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      activePointer = e.pointerId;
      btn.setPointerCapture(e.pointerId);
      btn.classList.add('tc-on');
      fire('keydown', code);
    });
    const release = e => {
      if (activePointer !== null && e.pointerId !== undefined && e.pointerId !== activePointer) return;
      activePointer = null;
      btn.classList.remove('tc-on');
      fire('keyup', code);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  });
  const syncScreen = () => {
    let s = '';
    try {
      const r = window.Tideline && window.Tideline.read();
      if (r) s = (r.mode === 'play' && !r.panel) ? 'play' : 'other';
    } catch {}
    if (document.body.dataset.screen !== s) document.body.dataset.screen = s;
  };
  syncScreen();
  setInterval(syncScreen, 200);
})();

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
