'use strict';
// 簡易CPU（プレイヤー2）: スマホ等のタッチ環境でのみ有効。
// P2のキー入力（矢印/K/L/O）をキーボードイベントとして発火し、既存の入力系に流す。
// 本物のキーボードでP2のキーが押されたら、そのセッションではCPUを止める（PCの2人対戦を優先）。
(() => {
  if (!window.matchMedia || !matchMedia('(pointer: coarse)').matches) return;

  const KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', guard: 'ArrowDown', weak: 'KeyK', strong: 'KeyL', special: 'KeyO' };
  const fire = (type, code) => {
    window.dispatchEvent(new KeyboardEvent(type, {
      code, key: code.replace('Key', '').toLowerCase(), bubbles: true, cancelable: true,
    }));
  };

  let humanTookOver = false;
  window.addEventListener('keydown', (e) => {
    if (e.isTrusted && Object.values(KEYS).includes(e.code)) humanTookOver = true;
  });

  const held = new Set();
  const hold = (code) => { if (!held.has(code)) { held.add(code); fire('keydown', code); } };
  const release = (code) => { if (held.has(code)) { held.delete(code); fire('keyup', code); } };
  const releaseAll = () => { [...held].forEach(release); };
  const tap = (code) => { fire('keydown', code); setTimeout(() => fire('keyup', code), 70); };

  let moveCode = null;
  let guardUntil = 0;
  let attackReadyAt = 0;

  const setMove = (code) => {
    if (moveCode === code) return;
    if (moveCode) release(moveCode);
    moveCode = code;
    if (moveCode) hold(moveCode);
  };

  setInterval(() => {
    if (humanTookOver) { releaseAll(); moveCode = null; return; }
    let s = null;
    try { s = window.__ember ? window.__ember.inspect() : null; } catch {}
    if (!s || s.phase !== 'fight') { releaseAll(); moveCode = null; return; }

    const me = s.fighters[1];
    const foe = s.fighters[0];
    if (!me || !foe || me.stun > 0) { releaseAll(); moveCode = null; return; }

    const dx = foe.x - me.x;
    const adx = Math.abs(dx);
    const toward = dx >= 0 ? KEYS.right : KEYS.left;
    const away = dx >= 0 ? KEYS.left : KEYS.right;
    const now = performance.now();

    // 相手が攻撃中で近ければ、ときどきガード
    if (foe.attack && adx < 210 && Math.random() < 0.45) guardUntil = now + 260;
    if (now < guardUntil) {
      setMove(null);
      hold(KEYS.guard);
      return;
    }
    release(KEYS.guard);

    if (adx > 125) {
      // 間合い外: 近づく。たまに跳び込む
      setMove(toward);
      if (Math.random() < 0.05) tap(KEYS.jump);
    } else if (adx < 52 && Math.random() < 0.3) {
      // 近すぎ: ときどき下がる
      setMove(away);
    } else {
      // 攻撃圏内: 立ち止まって打つ。必殺はメーター満タン時のみ
      setMove(null);
      if (now >= attackReadyAt && Math.random() < 0.62) {
        const r = Math.random();
        if (me.meter >= 100 && r < 0.18) tap(KEYS.special);
        else if (r < 0.62) tap(KEYS.weak);
        else tap(KEYS.strong);
        attackReadyAt = now + 240 + Math.random() * 220;
      } else if (Math.random() < 0.12) {
        setMove(toward);
      }
    }
  }, 110);
})();
