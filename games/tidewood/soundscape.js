(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood ??= {};

  function makeSoundscape() {
    let audio;
    let master;
    let shoreline;
    let noise;
    let muted = false;
    let nextBeat = 0;
    let beat = 0;
    let nextStep = 0;

    function unlock() {
      if (!audio) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = muted ? 0 : .35;
        master.connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const samples = noise.getChannelData(0);
        let seed = 137827;
        for (let i = 0; i < samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = seed / 2147483648 - 1;
        }
        const surf = audio.createBufferSource();
        const lowPass = audio.createBiquadFilter();
        shoreline = audio.createGain();
        surf.buffer = noise;
        surf.loop = true;
        lowPass.type = 'lowpass';
        lowPass.frequency.value = 260;
        shoreline.gain.value = .06;
        surf.connect(lowPass).connect(shoreline).connect(master);
        surf.start();
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    }

    function tone(frequency, end, duration, volume, when, wave = 'sine') {
      const voice = audio.createOscillator();
      const envelope = audio.createGain();
      voice.type = wave;
      voice.frequency.setValueAtTime(frequency, when);
      voice.frequency.exponentialRampToValueAtTime(end, when + duration);
      envelope.gain.setValueAtTime(.0001, when);
      envelope.gain.exponentialRampToValueAtTime(volume, when + Math.min(duration * .24, .03));
      envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
      voice.connect(envelope).connect(master);
      voice.start(when);
      voice.stop(when + duration + .02);
    }

    function burst(frequency, duration, volume, when) {
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const envelope = audio.createGain();
      source.buffer = noise;
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = .75;
      envelope.gain.setValueAtTime(volume, when);
      envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
      source.connect(filter).connect(envelope).connect(master);
      source.start(when, (when * .257) % 1.3);
      source.stop(when + duration + .02);
    }

    function event(name) {
      if (!audio || muted || audio.state !== 'running') return;
      const when = audio.currentTime;
      switch (name) {
        case 'harvest':
        case 'gather':
          burst(1450, .12, .2, when);
          tone(370, 490, .19, .12, when, 'triangle');
          break;
        case 'campfire':
        case 'shelter':
        case 'torch':
        case 'build':
          burst(480, .24, .24, when);
          [196, 293.66, 392].forEach((note, i) => tone(note, note * .99, .34, .11, when + i * .083, 'triangle'));
          break;
        case 'eat':
          burst(850, .08, .11, when);
          tone(460, 610, .11, .075, when + .1, 'triangle');
          break;
        case 'swing':
        case 'attack':
          burst(1550, .15, .16, when);
          break;
        case 'repel':
        case 'repelled':
          tone(161, 81, .19, .19, when, 'triangle');
          burst(575, .21, .22, when);
          break;
        case 'bite':
        case 'hit':
          burst(305, .28, .26, when);
          tone(112, 64, .27, .25, when, 'triangle');
          break;
        case 'dusk':
          tone(143, 62, .88, .22, when, 'triangle');
          break;
        case 'dawn':
        case 'sleep':
        case 'won':
        case 'rescue':
          [293.66, 392, 440, 587.33].forEach((note, i) => tone(note, note, .61, .11, when + i * .14, 'triangle'));
          break;
        case 'lost':
          [196, 164.81, 130.81].forEach((note, i) => tone(note, note * .97, .48, .14, when + i * .19, 'triangle'));
          break;
      }
    }

    function tick(model, active) {
      if (!audio || muted || audio.state !== 'running') return;
      const now = audio.currentTime;
      shoreline.gain.setTargetAtTime(active ? .10 + Math.sin(now * .53) * .04 : .042, now, .2);
      if (!active) return;
      if (model.player.moving && now >= nextStep) {
        burst(model.player.sprinting ? 490 : 710, .09, .064, now);
        nextStep = now + (model.player.sprinting ? .19 : .30);
      }
      if (now < nextBeat) return;
      const melody = model.night
        ? [147, 0, 220, 0, 196, 0, 174.61, 0, 130.81, 0, 196, 0, 155.56, 0, 146.83, 0]
        : [293.66, 0, 440, 392, 0, 329.63, 0, 261.63, 293.66, 0, 392, 349.23, 0, 329.63, 261.63, 0];
      const note = melody[beat % melody.length];
      if (note) tone(note, note * .998, model.night ? 1.16 : .77, .055, now, 'triangle');
      if (beat % 8 === 0) tone(model.night ? 73.42 : 146.83, model.night ? 73.42 : 146.83, 2.1, .075, now);
      nextBeat = now + (model.night ? .47 : .36);
      beat++;
    }

    function toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : .35, audio.currentTime, .045);
      return muted;
    }

    return { unlock, tick, event, toggleMute };
  }

  Tidewood.makeSoundscape = makeSoundscape;
})();
