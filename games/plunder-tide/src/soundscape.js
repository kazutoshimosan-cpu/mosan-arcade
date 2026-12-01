(() => {
  'use strict';

  const SEA_MOTIF = [0, 7, 12, 7, 10, 7, 3, 7, 0, 5, 10, 5, 7, 5, 3, 2];
  const frequency = note => 440 * 2 ** ((note - 69) / 12);

  function createSoundscape() {
    let context;
    let master;
    let noise;
    let muted = false;
    let nextBeat = 0;
    let beat = 0;

    function activate() {
      if (!context) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        master = context.createGain();
        master.gain.value = muted ? 0 : .47;
        master.connect(context.destination);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const channel = noise.getChannelData(0);
        const random = TideWorld.randomSource('undertow-sound');
        for (let index = 0; index < channel.length; index++) channel[index] = random() * 2 - 1;
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    }

    function setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(value ? 0 : .47, context.currentTime, .04);
    }

    function pluck(note, start, duration, volume, shape = 'triangle') {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = shape;
      oscillator.frequency.value = frequency(note);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + .015);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(envelope).connect(master);
      oscillator.start(start);
      oscillator.stop(start + duration + .02);
    }

    function smokeBurst(volume, cutoff, length) {
      const start = context.currentTime;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.buffer = noise;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, start);
      filter.frequency.exponentialRampToValueAtTime(Math.max(45, cutoff * .26), start + length);
      envelope.gain.setValueAtTime(volume, start);
      envelope.gain.exponentialRampToValueAtTime(.001, start + length);
      source.connect(filter).connect(envelope).connect(master);
      source.start(start);
      source.stop(start + length);
    }

    function score(world) {
      if (context?.state !== 'running' || muted) return;
      const now = context.currentTime;
      if (nextBeat < now - .16) nextBeat = now + .035;
      while (nextBeat < now + .11) {
        const dark = world.storm.phase === 'active';
        const figure = SEA_MOTIF[beat % SEA_MOTIF.length];
        const key = dark ? 48 : 50;
        pluck(key + figure, nextBeat, .35, beat % 4 === 0 ? .069 : .043);
        if (beat % 4 === 0) pluck(key - 12 + (beat % 16 < 8 ? 0 : -2), nextBeat, .94, .064, 'sine');
        nextBeat += dark ? .27 : .34;
        beat++;
      }
    }

    function report(event) {
      if (context?.state !== 'running' || muted) return;
      const now = context.currentTime;
      switch (event.kind) {
        case 'fire':
          smokeBurst(event.enemy ? .19 : .39, event.enemy ? 480 : 780, .43);
          pluck(27, now, .24, event.enemy ? .07 : .24, 'sine');
          break;
        case 'shore':
          if (!event.enemy) smokeBurst(.26, 1150, .31);
          break;
        case 'hit':
          smokeBurst(event.enemy ? .07 : .17, 420, .19);
          break;
        case 'collect':
          pluck(79, now, .22, .10);
          pluck(86, now + .065, .25, .075);
          break;
        case 'sale':
        case 'won':
          [62, 69, 74, 81].forEach((note, index) => pluck(note, now + index * .09, .46, .12));
          break;
        case 'lost':
          [50, 45, 38].forEach((note, index) => pluck(note, now + index * .18, .67, .12, 'sine'));
          break;
        case 'storm':
          smokeBurst(.36, 250, .85);
          break;
      }
    }

    return { activate, setMuted, score, report };
  }

  globalThis.TideSound = { createSoundscape };
})();
