(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood ??= {};
  const DAYLIGHT = 90;
  const NIGHTFALL = 45;
  const CYCLE = DAYLIGHT + NIGHTFALL;
  const DAYS_TO_RESCUE = 5;
  const HARVEST_REACH = 67;
  const FIRE_REACH = 117;
  const TORCH_REACH = 86;
  const BRANCH_REACH = 66;
  const ATTACK_COOLDOWN = 0.63;
  const DUSK_WARNING = 78;
  const CLOCK_PRECISION = 1e-7;
  const RECIPES = {
    campfire: { wood: 5, stone: 3, label: 'Campfire' },
    shelter: { wood: 10, stone: 0, label: 'Shelter' },
    torch: { wood: 2, stone: 0, label: 'Torch' }
  };
  const GATHER = {
    tree: { item: 'wood', amount: 3, seconds: 0.82, charges: 3 },
    rock: { item: 'stone', amount: 2, seconds: 0.70, charges: 4 },
    berries: { item: 'berries', amount: 2, seconds: 0.53, charges: 3 }
  };

  const LANDMARKS = [
    ['tree', 803, 399], ['tree', 667, 427], ['tree', 725, 540],
    ['tree', 588, 470], ['tree', 651, 575], ['tree', 919, 551],
    ['tree', 965, 405], ['rock', 689, 501], ['rock', 848, 569],
    ['rock', 862, 317], ['rock', 612, 524], ['berries', 809, 544],
    ['berries', 646, 369], ['berries', 912, 600], ['berries', 959, 475]
  ];

  const EMPTY_KEYS = new Set();
  const SEED_DEFAULT = 'tidewood';

  function hashSeed(seed) {
    let hash = 2166136261;
    for (const char of seed) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let value = hashSeed(seed);
    return () => {
      value = (value + 0x6d2b79f5) | 0;
      let mixed = Math.imul(value ^ (value >>> 15), value | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function closest(origin, things, limit, eligible) {
    let target = null;
    for (const thing of things) {
      if (!eligible(thing)) continue;
      const range = distance(origin, thing);
      if (range > limit) continue;
      target = thing;
      limit = range;
    }
    return target;
  }

  function scatterResources(terrain, seed) {
    const random = seededRandom(`${seed}/resources`);
    const resources = [];
    function plant(type, x, y) {
      const max = GATHER[type].charges;
      resources.push({ id: resources.length + 1, type, x, y, max, remaining: max, variant: random() });
    }
    for (const [type, x, y] of LANDMARKS) {
      if (terrain.isLand(x, y)) plant(type, x, y);
    }
    const quotas = { tree: 48, rock: 22, berries: 16 };
    for (const [type, count] of Object.entries(quotas)) {
      let placed = 0;
      for (let tries = 0; tries < 1800 && placed < count; tries++) {
        const x = Math.round(175 + random() * 970);
        const y = Math.round(124 + random() * 590);
        const point = { x, y };
        const clearing = x > 596 && x < 951 && y > 335 && y < 612;
        if (clearing || !terrain.isLand(x, y) || (type !== 'rock' && !terrain.isGround(x, y))) continue;
        if (closest(point, resources, type === 'tree' ? 49 : 35, () => true)) continue;
        plant(type, x, y);
        placed++;
      }
    }
    return resources;
  }

  function createSurvival({ seed = SEED_DEFAULT, scene = 'title', terrain } = {}) {
    const seedName = String(seed).trim().slice(0, 80) || SEED_DEFAULT;
    const island = terrain ?? Tidewood.makeTerrain(seedName);
    const model = {
      seed: seedName, scene, terrain: island,
      update, act, drainEvents, snapshot
    };
    let events = [];
    let wolfRandom;
    let nextStructureId;
    let nextWolfId;
    let nextFxId;
    let harvestTime;
    let attackCooldown;
    let harvestQueued;
    let lowHunger;

    function reset(nextScene) {
      const staged = ['title', 'day', 'night', 'build'].includes(nextScene);
      const player = {
        x: 759, y: 442, dx: 0.7, dy: -0.7, health: 100, hunger: 100,
        moving: false, sprinting: false, swing: 0, hit: 0, torch: 0
      };
      Object.assign(model, {
        scene: nextScene, status: nextScene === 'title' ? 'title' : 'playing',
        day: 1, time: 0, night: false, elapsed: 0, survived: 0, player,
        resources: scatterResources(island, seedName), structures: [], wolves: [],
        inventory: { wood: 0, stone: 0, berries: 0 }, buildOpen: false,
        harvest: { target: null, progress: 0 }, nearResource: null,
        nearShelter: null, nearFire: null, fx: [], notice: null,
        metrics: { gathered: 0, builts: 0, eaten: 0, swings: 0, repelled: 0, bites: 0, sleeps: 0, dawns: 0 }
      });
      wolfRandom = seededRandom(`${seedName}/wolves`);
      events = [];
      nextStructureId = 1;
      nextWolfId = 1;
      nextFxId = 1;
      harvestTime = 0;
      attackCooldown = 0;
      harvestQueued = false;
      lowHunger = false;
      if (staged) stageScene(nextScene);
      else message('Gather supplies before dark.', 'field', 4.2);
      refreshProximity();
    }

    function stageScene(name) {
      const p = model.player;
      Object.assign(p, { health: 87, hunger: 72 });
      Object.assign(model.inventory, { wood: 8, stone: 5, berries: 4 });
      if (name === 'day') {
        Object.assign(p, { x: 757, y: 432, dx: 0.82, dy: -0.57, health: 91, hunger: 78 });
        Object.assign(model, { day: 1, time: 34 });
        const target = model.resources.find(resource => resource.x === 803 && resource.y === 399);
        if (target) {
          model.harvest = { target, progress: 0.64 };
          harvestTime = GATHER.tree.seconds * 0.64;
          particle('wood', target.x - 11, target.y + 4, 0.75, 0.26);
        }
        return;
      }
      if (name === 'build') {
        Object.assign(p, { x: 837, y: 486, dx: 0.88, dy: 0.47, health: 96, hunger: 83 });
        Object.assign(model, { day: 3, time: 69, survived: 2 });
        Object.assign(model.inventory, { wood: 11, stone: 6, berries: 5 });
        placeStructure('campfire', 779, 476);
        placeStructure('shelter', 880, 440);
        return;
      }
      Object.assign(model, { day: 2, time: 111, night: true, survived: 1 });
      if (name === 'title') {
        Object.assign(p, { x: 812, y: 453, dx: 0.9, dy: 0.3 });
        placeStructure('campfire', 884, 496);
        model.wolves.push(makeWolf(1001, 498, -1, -0.06), makeWolf(866, 606, -0.28, -0.96));
      } else {
        Object.assign(p, { x: 752, y: 467, dx: 0.93, dy: 0.36, health: 76, hunger: 63 });
        placeStructure('campfire', 790, 480);
        model.wolves.push(makeWolf(921, 491, -1, -0.13), makeWolf(852, 590, -0.38, -0.93));
      }
    }

    function message(message, kind = 'field', t = 2.8) {
      model.notice = { message, kind, t };
    }

    function emit(type, detail = {}) {
      events.push({ type, ...detail });
    }

    function drainEvents() {
      const next = events;
      events = [];
      return next;
    }

    function particle(type, x, y, duration = 0.62, t = 0) {
      model.fx.push({ type, x, y, duration, t, seed: nextFxId++ });
    }

    function refreshProximity() {
      const p = model.player;
      model.nearResource = closest(p, model.resources, HARVEST_REACH, resource => resource.remaining > 0);
      model.nearShelter = closest(p, model.structures, 75, structure => structure.type === 'shelter');
      model.nearFire = closest(p, model.structures, FIRE_REACH, structure => structure.type === 'campfire');
    }

    function crossesObstacle(x, y) {
      if (!island.isLand(x, y)) return true;
      for (const resource of model.resources) {
        const radius = resource.type === 'rock' ? 19 : resource.type === 'tree' ? 13 : 10;
        if ((resource.remaining > 0 || resource.type === 'berries') && Math.hypot(resource.x - x, resource.y - y) < radius) return true;
      }
      for (const structure of model.structures) {
        const radius = structure.type === 'shelter' ? 27 : 14;
        const base = structure.y - (structure.type === 'shelter' ? 17 : 0);
        if (Math.hypot(structure.x - x, base - y) < radius) return true;
      }
      return false;
    }

    function movePlayer(dt, held) {
      const p = model.player;
      const dx = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft'));
      const dy = Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp'));
      const vector = Math.hypot(dx, dy);
      p.moving = false;
      p.sprinting = false;
      if (!vector) return;
      p.dx = dx / vector;
      p.dy = dy / vector;
      const sprint = held.has('ShiftLeft') || held.has('ShiftRight');
      const speed = (sprint ? 214 : 132) * (island.isGround(p.x, p.y) ? 1 : 0.88);
      const nextX = p.x + p.dx * speed * dt;
      const nextY = p.y + p.dy * speed * dt;
      if (dx && !crossesObstacle(nextX, p.y)) {
        p.x = nextX;
        p.moving = true;
      }
      if (dy && !crossesObstacle(p.x, nextY)) {
        p.y = nextY;
        p.moving = true;
      }
      p.sprinting = p.moving && sprint;
    }

    function advanceHarvest(dt, held, pressed) {
      const { harvest, nearResource, player: p } = model;
      if (model.buildOpen || p.hit > 0.2 || p.swing > 0.1) {
        cancelHarvest();
        return;
      }
      if (pressed.has('KeyE') && nearResource) harvestQueued = true;
      const continuing = held.has('KeyE');
      if (harvest.target && (distance(p, harvest.target) > HARVEST_REACH || (p.moving && !continuing))) cancelHarvest();
      if (!harvest.target && nearResource && (continuing || harvestQueued)) {
        harvest.target = nearResource;
        harvestQueued = false;
        harvestTime = 0;
      }
      if (!harvest.target) return;
      const target = harvest.target;
      const entry = GATHER[target.type];
      const previous = harvest.progress;
      harvestTime += dt;
      harvest.progress = Math.min(1, harvestTime / entry.seconds);
      if (previous < 0.48 && harvest.progress >= 0.48) {
        particle(entry.item, target.x, target.y, 0.43);
        emit('work', { resource: target.type });
      }
      if (harvest.progress < 1) return;
      target.remaining--;
      model.inventory[entry.item] += entry.amount;
      model.metrics.gathered++;
      particle(entry.item, target.x, target.y);
      message(`+${entry.amount} ${entry.item}`, 'gather');
      emit('harvest', { resource: target.type, item: entry.item, amount: entry.amount });
      cancelHarvest();
      refreshProximity();
    }

    function cancelHarvest() {
      model.harvest.target = null;
      model.harvest.progress = 0;
      harvestTime = 0;
      harvestQueued = false;
    }

    function placeStructure(type, x, y) {
      const structure = { id: nextStructureId++, type, x, y };
      model.structures.push(structure);
      return structure;
    }

    function findBuildSite(type) {
      const p = model.player;
      const face = Math.atan2(p.dy, p.dx);
      for (const range of [type === 'shelter' ? 69 : 51, 86]) {
        for (const angle of [0, -0.75, 0.75, -1.5, 1.5, Math.PI]) {
          const point = { x: p.x + Math.cos(face + angle) * range, y: p.y + Math.sin(face + angle) * range };
          const room = type === 'shelter' ? 39 : 27;
          const { x, y } = point;
          if (!island.isLand(x, y) || !island.isLand(x, y - room / 2)) continue;
          if (closest(point, model.resources, room, resource => resource.remaining > 0)) continue;
          if (closest(point, model.structures, room + 20, () => true)) continue;
          return point;
        }
      }
      return null;
    }

    function craft(type) {
      const recipe = RECIPES[type];
      const p = model.player;
      if (!model.buildOpen) return false;
      if (model.inventory.wood < recipe.wood || model.inventory.stone < recipe.stone) {
        const parts = [`${recipe.wood} wood`];
        if (recipe.stone) parts.push(`${recipe.stone} stone`);
        message(`${recipe.label} needs ${parts.join(' and ')}.`, 'warn');
        emit('denied');
        return false;
      }
      const site = type === 'torch' ? p : findBuildSite(type);
      if (!site) {
        message('Find a little more room to build.', 'warn');
        emit('denied');
        return false;
      }
      model.inventory.wood -= recipe.wood;
      model.inventory.stone -= recipe.stone;
      model.metrics.builts++;
      if (type === 'torch') p.torch = 70;
      else placeStructure(type, site.x, site.y);
      model.buildOpen = false;
      particle('build', site.x, site.y);
      if (type === 'shelter') message('Shelter built. Press N beside it after dark.', 'good', 4);
      if (type === 'campfire') message('Campfire lit. Its warmth keeps wolves back.', 'good', 4);
      if (type === 'torch') message('Torch lit. You have 70 seconds of light.', 'good', 4);
      emit(type, { x: site.x, y: site.y });
      refreshProximity();
      return true;
    }

    function eatBerry() {
      const p = model.player;
      if (!model.inventory.berries) {
        message('Gather berries from a bush first.', 'warn');
        return false;
      }
      if (p.hunger >= 99.5) {
        message('You are already full.', 'field');
        return false;
      }
      model.inventory.berries--;
      model.metrics.eaten++;
      p.hunger = Math.min(100, p.hunger + 25);
      particle('eat', p.x, p.y - 17);
      message('A handful of berries restores hunger.', 'good');
      emit('eat');
      return true;
    }

    function sleepAtShelter() {
      if (!model.nearShelter || !model.night) {
        message(model.night ? 'Move closer to your shelter.' : 'You can sleep after dark.', 'warn');
        return false;
      }
      const p = model.player;
      const slept = CYCLE - model.time;
      p.health = Math.min(100, p.health + 26);
      p.hunger = Math.max(0, p.hunger - 16);
      p.swing = 0;
      p.hit = 0;
      p.torch = Math.max(0, p.torch - slept);
      model.elapsed += slept;
      model.metrics.sleeps++;
      model.buildOpen = false;
      cancelHarvest();
      emit('sleep');
      dawn(0);
      if (model.status === 'playing') message('Restored health while you slept. A new day begins.', 'good', 4);
      return true;
    }

    function makeWolf(x, y, dx, dy) {
      return {
        id: nextWolfId++, x, y, dx, dy, phase: wolfRandom() * Math.PI * 2,
        state: 'stalk', windup: 0, timer: 0, cooldown: 0,
        flank: wolfRandom() < 0.5 ? -1 : 1, committed: false
      };
    }

    function spawnWolves() {
      const p = model.player;
      const wolves = 2 + Math.floor((model.day - 1) / 2);
      const spin = wolfRandom() * Math.PI * 2;
      for (let index = 0; index < wolves; index++) {
        for (let attempt = 0; attempt < 50; attempt++) {
          const angle = spin + index * Math.PI * 2 / wolves + attempt * 0.46;
          const radius = 212 + wolfRandom() * 116;
          const x = p.x + Math.cos(angle) * radius;
          const y = p.y + Math.sin(angle) * radius;
          const point = { x, y };
          if (!island.isGround(x, y) || crossesObstacle(x, y) || closest(point, model.wolves, 81, () => true)) continue;
          if (closest(point, model.structures, FIRE_REACH + 15, structure => structure.type === 'campfire')) continue;
          model.wolves.push(makeWolf(x, y, -Math.cos(angle), -Math.sin(angle)));
          break;
        }
      }
    }

    function swingBranch() {
      const p = model.player;
      if (attackCooldown > 0) return false;
      const wolf = closest(p, model.wolves, BRANCH_REACH, () => true);
      if (wolf) {
        const range = Math.max(1, distance(p, wolf));
        p.dx = (wolf.x - p.x) / range;
        p.dy = (wolf.y - p.y) / range;
      }
      attackCooldown = ATTACK_COOLDOWN;
      p.swing = 0.32;
      cancelHarvest();
      model.metrics.swings++;
      emit('swing');
      for (const target of model.wolves) {
        if (distance(p, target) > BRANCH_REACH) continue;
        target.state = 'retreat';
        target.timer = 1.15;
        target.windup = 0;
        target.cooldown = 2.15;
        model.metrics.repelled++;
        particle('repel', target.x, target.y - 10);
        message('Wolf driven back.', 'good');
        emit('repel');
      }
      return true;
    }

    function moveWolf(wolf, dx, dy, speed, dt) {
      const length = Math.hypot(dx, dy);
      const direction = Math.atan2(dy, dx);
      const step = speed * dt;
      if (!length || !step) return;
      const lunging = wolf.state === 'lunge';
      const angles = lunging ? [0] : [0, 0.60, 1.19, 1.77, 2.30, -0.60, -1.19, -1.77, -2.30];
      for (const offset of angles) {
        const face = direction + offset * wolf.flank;
        const alongX = Math.cos(face);
        const alongY = Math.sin(face);
        const x = wolf.x + alongX * step;
        const y = wolf.y + alongY * step;
        if (crossesObstacle(x, y)) continue;
        if (!lunging && crossesObstacle(wolf.x + alongX * (step + 9), wolf.y + alongY * (step + 9))) continue;
        wolf.x = x;
        wolf.y = y;
        wolf.dx = alongX;
        wolf.dy = alongY;
        wolf.phase += step * 0.11;
        return;
      }
    }

    function bite(wolf) {
      const p = model.player;
      if (p.hit > 0 || wolf.committed) return;
      wolf.committed = true;
      p.hit = 0.38;
      cancelHarvest();
      model.metrics.bites++;
      particle('hit', p.x, p.y - 17, 0.45);
      message('Use SPACE to drive wolves back.', 'warn');
      emit('bite');
      hurt(18 + model.day * 2);
    }

    function updateWolves(dt) {
      const p = model.player;
      for (const wolf of model.wolves) {
        if (model.status !== 'playing') return;
        wolf.cooldown = Math.max(0, wolf.cooldown - dt);
        const range = Math.max(1, distance(p, wolf));
        const dx = (p.x - wolf.x) / range;
        const dy = (p.y - wolf.y) / range;
        const fire = closest(wolf, model.structures, FIRE_REACH + 3, structure => structure.type === 'campfire');
        const light = fire || (p.torch > 0 && range < TORCH_REACH ? p : null);
        if (light) {
          const gap = Math.max(1, distance(light, wolf));
          wolf.state = 'retreat';
          wolf.timer = Math.max(wolf.timer, 0.18);
          wolf.windup = 0;
          moveWolf(wolf, (wolf.x - light.x) / gap, (wolf.y - light.y) / gap, 109, dt);
          continue;
        }
        if (wolf.state === 'retreat') {
          wolf.timer -= dt;
          if (wolf.timer <= 0) wolf.state = 'stalk';
          moveWolf(wolf, -dx, -dy, 116, dt);
          continue;
        }
        if (wolf.state === 'windup') {
          wolf.windup -= dt;
          wolf.dx = dx;
          wolf.dy = dy;
          if (wolf.windup <= 0) {
            wolf.state = 'lunge';
            wolf.timer = 0.33;
            wolf.committed = false;
          }
          continue;
        }
        if (wolf.state === 'lunge') {
          wolf.timer -= dt;
          moveWolf(wolf, wolf.dx, wolf.dy, 218, dt);
          if (distance(p, wolf) < 31) bite(wolf);
          if (wolf.timer <= 0 || wolf.committed) {
            wolf.state = 'retreat';
            wolf.timer = 0.23;
            wolf.cooldown = 0.8;
          }
          continue;
        }
        if (range < 56 && wolf.cooldown <= 0) {
          wolf.state = 'windup';
          wolf.windup = Math.max(0.32, 0.57 - model.day * 0.036);
          wolf.dx = dx;
          wolf.dy = dy;
          emit('growl');
          continue;
        }
        const speed = (range < 61 && wolf.cooldown > 0 ? 36 : 66) + model.day * 7;
        const flank = range < 61 && wolf.cooldown > 0 ? wolf.flank * 0.75 : 0;
        let steerX = dx - dy * flank;
        let steerY = dy + dx * flank;
        for (const other of model.wolves) {
          if (wolf === other) continue;
          const gap = distance(wolf, other);
          if (gap < 1 || gap >= 42) continue;
          steerX += (wolf.x - other.x) * (42 - gap) / (gap * 42);
          steerY += (wolf.y - other.y) * (42 - gap) / (gap * 42);
        }
        moveWolf(wolf, steerX, steerY, Math.min(speed, range / dt), dt);
      }
    }

    function hurt(amount) {
      const p = model.player;
      p.health = Math.max(0, p.health - amount);
      if (p.health > 0 || model.status === 'lost') return;
      model.status = 'lost';
      model.buildOpen = false;
      p.moving = false;
      cancelHarvest();
      emit('lost');
    }

    function updateHunger(dt) {
      const p = model.player;
      const drain = model.night ? (model.nearFire ? 0.27 : 0.86) : 0.35;
      p.hunger = Math.max(0, p.hunger - (drain + (p.sprinting ? 0.49 : 0)) * dt);
      if (p.hunger === 0) hurt(3.15 * dt);
      if (p.hunger > 27) lowHunger = false;
      if (p.hunger <= 20 && !lowHunger) {
        lowHunger = true;
        message('Hunger is low. Press F to eat berries.', 'warn', 4);
      }
    }

    function dawn(remainder) {
      model.day++;
      model.survived++;
      model.metrics.dawns++;
      model.time = remainder;
      model.night = false;
      model.wolves.length = 0;
      for (const resource of model.resources) {
        if (resource.type === 'berries') resource.remaining = Math.min(resource.max, resource.remaining + 1);
      }
      if (model.survived === DAYS_TO_RESCUE) {
        model.status = 'won';
        model.player.moving = false;
        model.buildOpen = false;
        cancelHarvest();
        emit('won');
      } else {
        message('Dawn. Look for fresh berries.', 'good', 3.4);
        emit('dawn');
      }
    }

    function advanceClock(dt) {
      const before = model.time;
      model.time += dt;
      model.elapsed += dt;
      if (before < DUSK_WARNING && model.time >= DUSK_WARNING) {
        message('Dusk is close. Return to fire or shelter.', 'warn', 4.2);
        emit('dusk');
      }
      if (!model.night && model.time + CLOCK_PRECISION >= DAYLIGHT) {
        model.night = true;
        model.time = Math.max(DAYLIGHT, model.time);
        spawnWolves();
        message('Nightfall. Wolves are on the move.', 'warn', 4.2);
        emit('night');
      }
      if (model.time + CLOCK_PRECISION >= CYCLE) dawn(Math.max(0, model.time - CYCLE));
    }

    function act(action) {
      if (action === 'start' || action === 'restart') {
        reset('play');
        emit('start');
        return true;
      }
      if (action === 'pause' && (model.status === 'playing' || model.status === 'paused')) {
        model.status = model.status === 'playing' ? 'paused' : 'playing';
        return true;
      }
      if (model.status !== 'playing') return false;
      if (action in RECIPES && Object.hasOwn(RECIPES, action)) return craft(action);
      if (action === 'build') {
        model.buildOpen = !model.buildOpen;
        return true;
      }
      if (action === 'eat') return eatBerry();
      if (action === 'sleep') return sleepAtShelter();
      if (action === 'attack') return swingBranch();
      return false;
    }

    function update(seconds, { held = EMPTY_KEYS, pressed = EMPTY_KEYS } = {}) {
      if (pressed.has('KeyR')) { act('restart'); return; }
      if (model.status === 'title' && (pressed.has('Enter') || pressed.has('Space'))) { act('start'); return; }
      if (pressed.has('KeyP')) { act('pause'); return; }
      if (model.status !== 'playing' || !Number.isFinite(seconds) || seconds <= 0) return;
      const dt = Math.min(seconds, 0.1);
      const p = model.player;
      p.hit = Math.max(0, p.hit - dt);
      p.swing = Math.max(0, p.swing - dt);
      p.torch = Math.max(0, p.torch - dt);
      attackCooldown = Math.max(0, attackCooldown - dt);
      for (const effect of model.fx) effect.t += dt;
      model.fx = model.fx.filter(effect => effect.t < effect.duration);
      if (model.notice && (model.notice.t -= dt) <= 0) model.notice = null;

      movePlayer(dt, held);
      refreshProximity();
      if (pressed.has('Space')) act('attack');
      if (pressed.has('KeyF')) act('eat');
      if (pressed.has('KeyB')) act('build');
      if (pressed.has('Escape') && model.buildOpen) act('build');
      if (pressed.has('Digit1')) act('campfire');
      if (pressed.has('Digit2')) act('shelter');
      if (pressed.has('Digit3')) act('torch');
      if (pressed.has('KeyN') && act('sleep')) return;
      advanceHarvest(dt, held, pressed);
      advanceClock(dt);
      if (model.status !== 'playing') return;
      updateHunger(dt);
      if (model.status === 'playing' && model.night) updateWolves(dt);
    }

    function snapshot() {
      const { seed, scene, status, day, time, night, elapsed, survived, player, inventory, buildOpen, metrics } = model;
      return {
        seed, scene, status, day, time, night, elapsed, survived, buildOpen,
        player: { ...player }, inventory: { ...inventory }, metrics: { ...metrics },
        resources: model.resources.map(resource => ({ ...resource })),
        structures: model.structures.map(structure => ({ ...structure })),
        wolves: model.wolves.map(wolf => ({ ...wolf })),
        harvest: { target: model.harvest.target ? { ...model.harvest.target } : null, progress: model.harvest.progress },
        nearResource: model.nearResource ? { ...model.nearResource } : null,
        nearShelter: model.nearShelter ? { ...model.nearShelter } : null,
        nearFire: model.nearFire ? { ...model.nearFire } : null,
        notice: model.notice ? { ...model.notice } : null
      };
    }

    reset(scene);
    return model;
  }

  Object.assign(Tidewood, { createSurvival, recipes: RECIPES, DAYLIGHT, NIGHTFALL, CYCLE, DAYS_TO_RESCUE, FIRE_REACH, TORCH_REACH });
})();
