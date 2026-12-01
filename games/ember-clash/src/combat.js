(() => {
  'use strict';

  const GROUND = 645;
  const ARENA = [115, 1165];
  const ROUND_TIME = 99 * 60;
  const BUFFER = 8;
  const METER_MAX = 100;
  const move = (start, active, recovery, reach, damage, stun, push, lunge, air = false) =>
    ({ start, active, recovery, reach, damage, stun, push, lunge, air });
  const roster = [
    {
      id: 'pyra', name: 'PYRA', epithet: 'THE EMBER FIST', technique: 'CINDER SHOT',
      color: '#ff7651', pale: '#ffcf8a', low: '#a92837', speed: 6.0,
      moves: {
        weak: move(5, 4, 12, 112, 8, 15, 13, 1.3, true),
        strong: move(12, 5, 22, 153, 15, 21, 24, 1.7, true),
        special: move(13, 3, 27, 470, 24, 29, 39, 0),
      },
    },
    {
      id: 'marin', name: 'MARIN', epithet: 'THE TIDEBLADE', technique: 'TIDE CLEAVE',
      color: '#87edf7', pale: '#d1fff8', low: '#247990', speed: 5.65,
      moves: {
        weak: move(7, 4, 15, 120, 8, 15, 15, 0.9, true),
        strong: move(15, 5, 23, 188, 17, 23, 28, 1.45, true),
        special: move(11, 6, 30, 286, 25, 30, 41, 5.3),
      },
    },
  ];

  function seededRandom(seed) {
    let state = seed >>> 0 || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  function createFighter(index, meter = 0) {
    const style = roster[index];
    return {
      id: style.id, index, style, x: index === 0 ? 344 : 936, y: GROUND, face: index === 0 ? 1 : -1,
      health: 100, trail: 100, meter, vx: 0, vy: 0, grounded: true, moving: false,
      guard: false, attack: null, buffered: null, stun: 0, recoil: 0, lastImpact: '', pose: 'idle', phase: 0,
    };
  }

  function createMatch(seed) {
    return {
      random: seededRandom(seed), seed, frame: 0, clock: 0, phase: 'title', phaseFrame: 0, timer: ROUND_TIME,
      round: 1, wins: [0, 0], winner: null, roundWinner: null, reason: '', fighters: roster.map((_, i) => createFighter(i)),
      hitstop: 0, slowTick: 0, shake: 0, events: [], marks: [], projectiles: [], projectileId: 0,
    };
  }

  function beginRound(match) {
    match.fighters = roster.map((_, i) => createFighter(i, match.phase === 'title' ? 0 : match.fighters[i].meter));
    match.phase = 'intro';
    match.phaseFrame = 0;
    match.timer = ROUND_TIME;
    match.roundWinner = null;
    match.reason = '';
    match.hitstop = 0;
    match.shake = 0;
    match.marks = [];
    match.projectiles = [];
  }

  function emit(match, kind, details = {}) {
    const event = { kind, ...details };
    match.events.push(event);
    if (['hit', 'counter', 'block', 'launch', 'throw'].includes(kind)) {
      match.marks.push({ ...event, at: match.clock, seed: Math.floor(match.random() * 0xffffffff) });
    }
  }

  function beginAttack(match, fighter, type) {
    const data = fighter.style.moves[type];
    if (!fighter.grounded && !data.air) return false;
    if (type === 'special' && fighter.meter < METER_MAX) {
      emit(match, 'empty', { player: fighter.index });
      return false;
    }
    fighter.attack = { type, data, age: 0, landed: false, face: fighter.face };
    fighter.guard = false;
    if (type === 'special') {
      fighter.meter = 0;
      emit(match, 'launch', { player: fighter.index, x: fighter.x, y: fighter.y - 116, face: fighter.face });
    } else emit(match, 'swing', { player: fighter.index, type });
    return true;
  }

  function bufferMove(match, fighter, input) {
    if (input.attack || input.jump) {
      fighter.buffered = { type: input.attack || 'jump', until: match.clock + BUFFER };
    }
    if (fighter.buffered && fighter.buffered.until < match.clock) fighter.buffered = null;
  }

  function moveFighter(match, fighter, opponentX, input) {
    fighter.trail = Math.max(fighter.health, fighter.trail - 0.45);
    fighter.moving = false;
    const canAct = fighter.stun === 0 && !fighter.attack;
    if (canAct) {
      fighter.face = opponentX >= fighter.x ? 1 : -1;
      fighter.guard = input.guard && fighter.grounded;
      if (!fighter.guard && fighter.buffered) {
        const { type } = fighter.buffered;
        if (type === 'jump') {
          if (fighter.grounded) {
            fighter.vy = -17.7;
            fighter.grounded = false;
            fighter.buffered = null;
            emit(match, 'jump', { player: fighter.index });
          }
        } else if (fighter.grounded || fighter.style.moves[type].air) {
          beginAttack(match, fighter, type);
          fighter.buffered = null;
        }
      }
      if (!fighter.attack && !fighter.guard) {
        const speed = fighter.style.speed * (fighter.grounded ? 1 : 0.87);
        fighter.vx += (input.axis * speed - fighter.vx) * (fighter.grounded ? 0.53 : 0.23);
        fighter.moving = Boolean(input.axis);
      } else fighter.vx *= 0.62;
    } else {
      fighter.guard = fighter.stun > 0 && fighter.lastImpact === 'block' && input.guard && fighter.grounded;
      fighter.vx *= fighter.stun ? 0.84 : 0.65;
      if (fighter.stun) fighter.stun--;
    }
    const attack = fighter.attack;
    if (attack) {
      attack.age++;
      if (attack.age >= attack.data.start + attack.data.active + attack.data.recovery) fighter.attack = null;
      else if (attack.age <= attack.data.start + attack.data.active) fighter.x += attack.face * attack.data.lunge;
    }
    fighter.x = clamp(fighter.x + fighter.vx + fighter.recoil, ...ARENA);
    fighter.recoil *= 0.73;
    fallToRoof(fighter);
  }

  function fallToRoof(fighter) {
    if (!fighter.grounded) {
      fighter.y += fighter.vy;
      fighter.vy += 0.91;
      if (fighter.y >= GROUND) {
        fighter.y = GROUND;
        fighter.vy = 0;
        fighter.grounded = true;
      }
    }
  }

  function separateFighters(a, b) {
    if (Math.abs(a.y - b.y) > 110) return;
    const left = a.x <= b.x ? a : b;
    const right = left === a ? b : a;
    const gap = 72 - (right.x - left.x);
    if (gap <= 0) return;
    left.x = Math.max(ARENA[0], left.x - gap / 2);
    right.x = Math.min(ARENA[1], Math.max(left.x + 72, right.x + gap / 2));
    left.x = Math.min(left.x, right.x - 72);
  }

  function attackContact(match, attacker, defender) {
    const attack = attacker.attack;
    if (!attack || attack.landed || attack.age < attack.data.start || attack.age >= attack.data.start + attack.data.active) return null;
    const { type, data, face } = attack;
    if (attacker.id === 'pyra' && type === 'special') {
      attack.landed = true;
      const projectile = {
        id: ++match.projectileId, player: attacker.index, x: attacker.x + face * 79,
        y: attacker.y - 126, face, travel: 0, data,
      };
      match.projectiles.push(projectile);
      emit(match, 'throw', { ...projectile });
      return null;
    }
    const distance = (defender.x - attacker.x) * face;
    const strikeY = attacker.y - (type === 'weak' ? 142 : 118) + (attacker.grounded ? 0 : 58);
    const bodyTop = defender.y - (defender.guard ? 145 : 185);
    if (distance < 0 || distance > data.reach || strikeY < bodyTop || strikeY > defender.y - 22) return null;
    attack.landed = true;
    return { attacker, defender, data, face, type, x: defender.x - face * 23, y: strikeY };
  }

  function moveProjectiles(match) {
    const contacts = [];
    match.projectiles = match.projectiles.filter((shot) => {
      const attacker = match.fighters[shot.player];
      const defender = match.fighters[1 - shot.player];
      shot.x += shot.face * 17;
      shot.travel += 17;
      const height = defender.y - shot.y;
      if (Math.abs(defender.x - shot.x) < 45 && height > 15 && height < (defender.guard ? 153 : 190)) {
        contacts.push({ attacker, defender, data: shot.data, type: 'special', face: shot.face, x: shot.x, y: shot.y });
        return false;
      }
      return shot.travel < shot.data.reach && shot.x > 55 && shot.x < 1225;
    });
    return contacts;
  }

  function applyContacts(match, contacts) {
    const resolved = contacts.map((contact) => {
      const { defender } = contact;
      const blocked = defender.guard;
      const counter = !blocked && defender.attack && defender.attack.age < defender.attack.data.start;
      return { ...contact, blocked, counter };
    });
    for (const { attacker, defender, data, type, face, x, y, blocked, counter } of resolved) {
      const damage = blocked ? (type === 'special' ? 4 : 1) : data.damage + (counter ? 4 : 0);
      defender.health = Math.max(0, defender.health - damage);
      if (type !== 'special') attacker.meter = Math.min(METER_MAX, attacker.meter + (blocked ? 6 : type === 'weak' ? 17 : 22));
      defender.meter = Math.min(METER_MAX, defender.meter + (blocked ? 8 : 12));
      defender.lastImpact = blocked ? 'block' : 'hit';
      defender.stun = blocked ? 9 : data.stun + (counter ? 5 : 0);
      defender.recoil = face * (blocked ? data.push * 0.22 : data.push * 0.40);
      defender.attack = null;
      const kind = blocked ? 'block' : counter ? 'counter' : 'hit';
      match.hitstop = Math.max(match.hitstop, blocked ? 3 : counter ? 11 : type === 'weak' ? 5 : 8);
      match.shake = Math.max(match.shake, blocked ? 2 : counter || type === 'special' ? 12 : 6);
      emit(match, kind, { player: attacker.index, target: defender.index, type, x, y, face, damage });
    }
  }

  function finishRound(match, reason) {
    const [a, b] = match.fighters;
    match.roundWinner = a.health === b.health ? null : a.health > b.health ? 0 : 1;
    if (match.roundWinner !== null) match.wins[match.roundWinner]++;
    match.reason = reason;
    match.phase = 'outro';
    match.phaseFrame = 0;
    match.slowTick = 0;
    emit(match, reason === 'ko' ? 'ko' : 'time', { winner: match.roundWinner });
  }

  function resolveRound(match) {
    if (match.phaseFrame < 120) return;
    if (match.wins.includes(2) || match.round >= 3) {
      match.phase = 'result';
      match.phaseFrame = 0;
      match.winner = match.wins[0] === match.wins[1] ? null : match.wins[0] > match.wins[1] ? 0 : 1;
      emit(match, 'result', { winner: match.winner });
      return;
    }
    match.round++;
    beginRound(match);
  }

  function updatePoses(match) {
    for (const fighter of match.fighters) {
      const { attack } = fighter;
      const live = match.phase === 'fight' || match.phase === 'intro' || match.phase === 'title';
      fighter.winner = !live && match.roundWinner === fighter.index;
      if (!live) {
        if (fighter.winner && attack && match.phaseFrame <= 20) continue;
        fighter.pose = fighter.health === 0 ? 'down' : !fighter.grounded ? 'jump' : 'idle';
        fighter.phase = fighter.pose === 'down' ? Math.min(1, match.phaseFrame / 70) : 0;
      } else if (fighter.stun) {
        fighter.pose = fighter.lastImpact === 'block' ? 'guard' : 'hit';
        fighter.phase = fighter.pose === 'guard' ? 0.75 : Math.min(1, fighter.stun / 23);
      } else if (attack) {
        const { start, active, recovery } = attack.data;
        fighter.pose = attack.type;
        fighter.phase = attack.age <= start ? attack.age / start * 0.46 : attack.age <= start + active
          ? 0.46 + (attack.age - start) / active * 0.13
          : 0.59 + (attack.age - start - active) / recovery * 0.41;
      } else {
        fighter.pose = fighter.guard ? 'guard' : !fighter.grounded ? 'jump' : fighter.moving ? 'walk' : 'idle';
        fighter.phase = !fighter.grounded ? clamp((fighter.vy + 18) / 36, 0, 1) : (match.frame % 32) / 32;
      }
    }
  }

  function stepMatch(match, inputs) {
    match.frame++;
    match.events = [];
    match.phaseFrame++;
    if (match.phase === 'title' || match.phase === 'result') return;
    if (match.phase === 'intro') {
      if (match.phaseFrame === 52) emit(match, 'fight');
      if (match.phaseFrame >= 79) {
        match.phase = 'fight';
        match.phaseFrame = 0;
      }
      if (match.phaseFrame >= 73 || match.phase === 'fight') {
        match.fighters.forEach((fighter, i) => bufferMove(match, fighter, inputs[i]));
      }
      updatePoses(match);
      return;
    }
    if (match.phase === 'outro') {
      match.slowTick++;
      if (match.slowTick % (match.phaseFrame < 45 ? 4 : 1) === 0) {
        match.clock++;
        for (const shot of match.projectiles) shot.x += shot.face * 17;
        for (const f of match.fighters) {
          f.x = clamp(f.x + f.recoil, ...ARENA);
          f.recoil *= 0.78;
          fallToRoof(f);
        }
      }
      if (match.phaseFrame === 36) match.projectiles = [];
      match.shake *= 0.93;
      for (const f of match.fighters) f.trail = Math.max(f.health, f.trail - 0.6);
      updatePoses(match);
      resolveRound(match);
      return;
    }
    const [a, b] = match.fighters;
    bufferMove(match, a, inputs[0]);
    bufferMove(match, b, inputs[1]);
    if (match.hitstop > 0) {
      match.hitstop--;
      return;
    }
    match.clock++;
    match.shake *= 0.69;
    match.timer--;
    match.marks = match.marks.filter((mark) => match.clock - mark.at < 48);
    const [aX, bX] = [a.x, b.x];
    moveFighter(match, a, bX, inputs[0]);
    moveFighter(match, b, aX, inputs[1]);
    separateFighters(a, b);
    const contacts = [attackContact(match, a, b), attackContact(match, b, a), ...moveProjectiles(match)].filter(Boolean);
    applyContacts(match, contacts);
    updatePoses(match);
    if (a.health <= 0 || b.health <= 0) finishRound(match, 'ko');
    else if (match.timer <= 0) finishRound(match, 'time');
  }

  Object.assign(globalThis.Ember ??= {}, { roster, GROUND, ROUND_TIME, seededRandom, createMatch, beginRound, stepMatch });
})();
