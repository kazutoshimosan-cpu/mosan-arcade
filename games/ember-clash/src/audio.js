(() => {
  'use strict';

  function createAudio() {
    let context;
    let master;
    let muted = false;
    let beat = 0;
    let nextBeat = 0;
    const melody = [62, 69, 72, 76, 74, 69, 67, 69, 60, 67, 69, 74, 72, 67, 64, 67];
    const bass = [38, 36, 34, 41];

    function unlock() {
      if (!context) {
        if (!window.AudioContext) return;
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = muted ? 0 : 0.56;
        master.connect(context.destination);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    }

    function voice(hz, end, time, duration, level, shape = 'sine') {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(hz, time);
      oscillator.frequency.exponentialRampToValueAtTime(end, time + duration);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(level, time + 0.013);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(time);
      oscillator.stop(time + duration);
    }

    const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

    function playMusic(phase) {
      if (context?.state !== 'running' || muted) return;
      if (nextBeat < context.currentTime) nextBeat = context.currentTime + 0.02;
      if (nextBeat > context.currentTime + 0.12) return;
      const n = melody[beat % melody.length];
      const root = pitch(bass[Math.floor(beat / 8) % bass.length]);
      const live = phase === 'fight' || phase === 'intro';
      if (beat % 4 !== 3 || live) {
        voice(pitch(n), pitch(n) * 0.996, nextBeat, 0.29, 0.045, 'triangle');
        voice(pitch(n + 12), pitch(n + 12) * 0.983, nextBeat, 0.095, 0.010);
      }
      if (beat % 4 === 0) voice(root * 1.9, root, nextBeat, 0.41, 0.064);
      if (live && beat % 4 === 2) voice(111, 43, nextBeat, 0.16, 0.13, 'triangle');
      nextBeat += live ? 0.247 : 0.35;
      beat++;
    }

    function playEvent({ kind, type }) {
      if (context?.state !== 'running' || muted) return;
      const t = context.currentTime;
      if (kind === 'hit' || kind === 'counter') {
        voice(kind === 'counter' ? 150 : 110, 38, t, 0.21, 0.35, 'triangle');
        voice(254, 56, t, 0.105, 0.12, 'sawtooth');
      } else if (kind === 'block') {
        voice(780, 300, t, 0.12, 0.17, 'triangle');
        voice(1770, 580, t, 0.15, 0.11);
      } else if (kind === 'swing' || kind === 'jump') {
        voice(type === 'strong' ? 266 : 505, 96, t, 0.12, 0.073, 'triangle');
      } else if (kind === 'launch' || kind === 'throw') {
        voice(80, 430, t, 0.29, 0.16, 'sawtooth');
        voice(600, 1450, t + 0.035, 0.36, 0.085, 'triangle');
      } else if (kind === 'fight' || kind === 'ko' || kind === 'result' || kind === 'time') {
        [0, 7, 12].forEach((offset, i) => voice(pitch(48 + offset), pitch(48 + offset), t + i * 0.075, 0.44, 0.108, 'triangle'));
      } else if (kind === 'empty') voice(125, 90, t, 0.10, 0.046, 'square');
    }

    function toggle() {
      muted = !muted;
      if (context) master.gain.setTargetAtTime(muted ? 0 : 0.56, context.currentTime, 0.024);
      return muted;
    }

    return { unlock, playMusic, playEvent, toggle, get muted() { return muted; } };
  }

  Object.assign(globalThis.Ember ??= {}, { createAudio });
})();
