(() => {
  'use strict';

  const bindings = [
    { left: 'KeyA', right: 'KeyD', jump: 'KeyW', guard: 'KeyS', weak: 'KeyF', strong: 'KeyG', special: 'KeyH' },
    { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', guard: 'ArrowDown', weak: 'KeyK', strong: 'KeyL', special: 'KeyO' },
  ];
  const gameKeys = new Set(bindings.flatMap(Object.values));

  function createControls(onCommand) {
    const held = new Set();
    const pressed = new Set();
    window.addEventListener('keydown', (event) => {
      if (gameKeys.has(event.code)) {
        event.preventDefault();
        if (!held.has(event.code)) pressed.add(event.code);
        held.add(event.code);
      } else if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
        if (event.code === 'KeyM') onCommand('mute');
        if (event.code === 'KeyR') onCommand('rematch');
        if (event.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') onCommand('start');
      }
    });
    window.addEventListener('keyup', (event) => {
      if (gameKeys.has(event.code)) event.preventDefault();
      held.delete(event.code);
    });
    window.addEventListener('blur', clear);

    function clear() {
      held.clear();
      pressed.clear();
    }

    function sample() {
      const players = bindings.map((keys) => ({
        axis: Number(held.has(keys.right)) - Number(held.has(keys.left)),
        guard: held.has(keys.guard),
        jump: pressed.has(keys.jump),
        attack: ['special', 'strong', 'weak'].find((move) => pressed.has(keys[move])),
      }));
      pressed.clear();
      return players;
    }

    return { sample, clear };
  }

  Object.assign(globalThis.Ember ??= {}, { createControls });
})();
