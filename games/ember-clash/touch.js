'use strict';
// タッチ操作（プレイヤー1専用）: 画面ボタンからキーボードイベント（code）を発火し、
// 既存の入力系にそのまま流す。対戦中だけボタンを出すため、公開状態（__ember.inspect）を監視する。
// プレイヤー2はタッチ環境では cpu.js の簡易CPUが担当する（PCでは従来どおり2人対戦）。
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
  const syncPhase = () => {
    let p = '';
    try {
      if (window.__ember) p = window.__ember.inspect().phase || '';
    } catch {}
    if (document.body.dataset.phase !== p) document.body.dataset.phase = p;
  };
  syncPhase();
  setInterval(syncPhase, 200);
})();

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
