(() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const STEP = 1 / 60;
  const GOAL = 1500;
  const CAPACITY = 5;
  const RELOAD = 2.8;
  const RANGE = 345;
  const PORT_RADIUS = 107;
  const SAFE_RADIUS = 265;
  const DOCK_SPEED = 46;
  const REPAIR_PRICE = 2;
  const NAVY_WINDUP = .48;
  const GUN_CREW_RELOAD = [2.4, RELOAD, 3.36];
  const AVOIDANCE_COURSES = [0, .38, -.38, .72, -.72, 1.12, -1.12, 1.58, -1.58, 2.12, -2.12, Math.PI];
  const IDLE_INPUT = Object.freeze({ turn: 0, sailDelta: 0, left: false, right: false });
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

  function angleDelta(angle, origin) {
    let difference = (angle - origin) % TAU;
    if (difference > Math.PI) difference -= TAU;
    if (difference < -Math.PI) difference += TAU;
    return difference;
  }

  function randomSource(seed) {
    let state = 2166136261;
    for (const character of String(seed)) {
      state ^= character.codePointAt(0);
      state = Math.imul(state, 16777619);
    }
    return () => {
      state += 0x6d2b79f5;
      let word = state;
      word = Math.imul(word ^ (word >>> 15), word | 1);
      word ^= word + Math.imul(word ^ (word >>> 7), word | 61);
      return ((word ^ (word >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createShip(x, y, heading, enemy = false) {
    const maxHp = enemy ? 56 : 100;
    return {
      id: enemy ? 'navy' : 'pirate', name: enemy ? 'Navy Sloop' : 'The Black Tern',
      x, y, heading, enemy, maxHp, hp: maxHp, speed: 0, vx: 0, vy: 0, sail: 1,
      left: 0, right: 0, sink: 0, damageClock: 0, wakeClock: 0, fireClock: 0, windup: 0, aim: null,
      leftReload: RELOAD, rightReload: RELOAD, lastPlayerHit: -Infinity,
      radius: enemy ? 24 : 26, mode: enemy ? 'patrol' : 'helm'
    };
  }

  function chartArchipelago(random) {
    const islands = [
      { x: 670, y: 1840, r: 210, seed: 217, name: 'Blackwater' },
      { x: 2590, y: 1200, r: 270, seed: 323, name: 'Marrow Cay' }
    ];
    const sites = [
      [485, 925, 176, 'The Lanterns'], [1000, 1090, 130, 'Needle Isle'],
      [1630, 770, 204, 'Vulture Cay'], [1900, 2570, 230, 'Cutlass Key'],
      [1070, 2690, 169, 'Rumrunner Rock'], [3220, 1870, 230, 'Skull Shoals'],
      [3060, 2630, 193, 'Wreckwater'], [3670, 900, 290, 'Admiral’s Reach'],
      [4060, 2370, 211, 'The Teeth'], [470, 2900, 102, 'Wishbone'],
      [2830, 420, 165, 'Whalebone'], [4250, 1460, 137, 'Gull’s Rest']
    ];
    for (const [x, y, r, name] of sites) {
      islands.push({
        x: x + (random() - .5) * 116, y: y + (random() - .5) * 116,
        r: r * (.88 + random() * .23), seed: Math.floor(random() * 100000), name
      });
    }
    const reefSites = [
      [1370, 1355, 53], [1150, 2240, 65], [1890, 1250, 55], [2220, 2200, 100],
      [2840, 1670, 82], [2480, 2930, 76], [3390, 2290, 97], [3600, 1310, 71],
      [4010, 540, 72], [722, 1220, 49], [2838, 839, 68], [1490, 2920, 56]
    ];
    const reefs = reefSites.map(([x, y, r]) => ({
      x: x + (random() - .5) * 55, y: y + (random() - .5) * 55,
      r: r * (.88 + random() * .22), seed: Math.floor(random() * 100000)
    }));
    return { islands, reefs };
  }

  const PATROL_STATIONS = [
    [1510, 1580, 'HMS Kestrel', 420, 99, 52], [1730, 1970, 'HMS Crucible', 475, 105, 56],
    [2190, 1560, 'HMS Resolute', 555, 130, 62], [2510, 1970, 'HMS Reliant', 630, 163, 65],
    [1740, 2270, 'HMS Foxhound', 475, 142, 60], [1880, 1040, 'HMS Gale', 505, 130, 58],
    [3360, 1520, 'HMS Barracuda', 730, 160, 76], [3770, 2040, 'HMS Dominion', 810, 160, 86],
    [2720, 2360, 'HMS Hound', 620, 142, 65], [3230, 665, 'HMS Vigil', 680, 152, 70]
  ];

  function commissionPatrol(random, station, index) {
    const [x, y, name, bounty, radius, hp] = station;
    const orbit = index === 0 ? 1 : (random() - .5) * TAU;
    const ship = createShip(x + (random() - .5) * 43, y + (random() - .5) * 43, orbit + Math.PI / 2, true);
    return Object.assign(ship, {
      id: `navy-${index + 1}`, name, homeX: x, homeY: y, orbit, bounty, patrolRadius: radius,
      hp, maxHp: hp, fireClock: 1.4 + random() * 1.8, cannonDamage: hp >= 65 ? 8 : 6,
      direction: index % 2 === 0 ? -1 : 1
    });
  }

  function createWorld(seed = '1709') {
    const random = randomSource(seed);
    const { islands, reefs } = chartArchipelago(random);
    const windAngle = (random() - .5) * .38;
    const port = { x: 920, y: 1840, angle: 0, name: 'Blackwater Port' };
    const player = createShip(1170, 1830, -.18);
    const enemies = PATROL_STATIONS.map((station, index) => commissionPatrol(random, station, index));
    const loot = [
      { x: 1245, y: 1885, kind: 'flotsam', value: 35, phase: random() * TAU },
      { x: 1470, y: 2170, kind: 'barrel', value: 55, phase: random() * TAU },
      { x: 1925, y: 1685, kind: 'barrel', value: 65, phase: random() * TAU },
      { x: 2420, y: 1500, kind: 'flotsam', value: 80, phase: random() * TAU }
    ];
    return {
      seed, random, time: 0, status: 'play', width: 4480, height: 3260, player, enemies, port,
      islands, reefs, loot, shots: [], effects: [], events: [], wind: { angle: windAngle, power: .59 },
      windAngle, storm: { phase: 'clear', remaining: 42, intensity: 0 },
      gold: 0, cargo: [], sunk: 0, shotBatch: 0,
      dock: { near: false, inside: false, sale: 0, repair: 0, clock: 0 }
    };
  }

  function emitEffect(world, kind, x, y, life, heading = 0) {
    world.effects.push({ kind, x, y, age: 0, life, seed: world.random(), heading });
  }

  function updateWeather(world, dt) {
    const { storm, time, wind } = world;
    const cycle = (time + 56) % 98;
    const phase = cycle < 8 ? 'warning' : cycle < 25 ? 'active' : 'clear';
    if (phase !== storm.phase && phase !== 'clear') {
      world.events.push({ kind: phase === 'warning' ? 'storm-warning' : 'storm' });
    }
    storm.phase = phase;
    storm.remaining = phase === 'warning' ? 8 - cycle : phase === 'active' ? 25 - cycle : 98 - cycle;
    storm.intensity += ((phase === 'active' ? 1 : 0) - storm.intensity) * dt * .7;
    wind.angle = world.windAngle + Math.sin(time * .031) * .58 + storm.intensity * 1.1;
    wind.power = .56 + Math.sin(time * .14 + .5) * .09 + storm.intensity * .45;
  }

  function lowerTimers(ship, dt) {
    ship.left = Math.max(0, ship.left - dt);
    ship.right = Math.max(0, ship.right - dt);
    ship.damageClock = Math.max(0, ship.damageClock - dt);
    ship.fireClock = Math.max(0, ship.fireClock - dt);
  }

  function moveUnderCanvas(world, ship, turn, dt) {
    const { wind } = world;
    const cargoDrag = ship.enemy ? 1 : 1 / (1 + world.cargo.length * .075);
    const turnRates = [1.78, 2.08, 1.45];
    const rudder = turnRates[ship.sail] * (1 - world.storm.intensity * .12);
    ship.heading = angleDelta(ship.heading + turn * rudder * dt, 0);
    const offWind = Math.cos(ship.heading - wind.angle);
    const trim = .54 + .35 * Math.max(0, offWind) + .24 * Math.sqrt(Math.max(0, 1 - offWind * offWind));
    const sails = ship.enemy ? [0, 77, 119] : [0, 91, 176];
    const desired = sails[ship.sail] * trim * (.79 + wind.power * .43) * cargoDrag;
    const pull = ship.sail === 0 ? 2.85 : (1.35 + ship.sail * .13) * cargoDrag;
    const drift = ship.sail === 0 ? 0 : wind.power * (ship.sail === 2 ? 13 : 7);
    const targetX = Math.cos(ship.heading) * desired + Math.cos(wind.angle) * drift;
    const targetY = Math.sin(ship.heading) * desired + Math.sin(wind.angle) * drift;
    const easing = 1 - Math.exp(-pull * dt);
    ship.vx += (targetX - ship.vx) * easing;
    ship.vy += (targetY - ship.vy) * easing;
    ship.speed = Math.hypot(ship.vx, ship.vy);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.wakeClock -= dt;
    if (ship.speed >= 16 && ship.wakeClock <= 0) {
      emitEffect(world, 'wake', ship.x - Math.cos(ship.heading) * 32, ship.y - Math.sin(ship.heading) * 32, 1.55, ship.heading);
      ship.wakeClock += .085;
      if (ship.wakeClock <= 0) ship.wakeClock = .085;
    }
  }

  function loseHull(world, ship, amount, rake = false) {
    if (ship.sink > 0) return;
    ship.hp = Math.max(0, ship.hp - amount);
    world.events.push({ kind: 'hit', enemy: ship.enemy, damage: amount, rake, ship: ship.id });
    emitEffect(world, 'hit', ship.x, ship.y, .54, ship.heading);
    if (ship.hp > 0) return;

    ship.sink = STEP;
    ship.vx *= .45;
    ship.vy *= .45;
    emitEffect(world, 'bubble', ship.x, ship.y, 2.2, ship.heading);
    const credited = ship.enemy && world.time - ship.lastPlayerHit < 14;
    world.events.push({ kind: 'sink', enemy: ship.enemy, name: ship.name, ship: ship.id, credited });
    if (!ship.enemy) {
      world.status = 'lost';
      world.events.push({ kind: 'lost', gold: world.gold, sunk: world.sunk });
      return;
    }
    if (credited) world.sunk += 1;
    const bounty = ship.bounty ?? 435;
    const prizes = [
      ['chest', Math.round(bounty * .65)],
      ['barrel', Math.round(bounty * .20)],
      ['barrel', bounty - Math.round(bounty * .65) - Math.round(bounty * .20)]
    ];
    prizes.forEach(([kind, value], index) => {
      const angle = ship.heading + index * TAU / prizes.length + .35;
      const radius = index === 0 ? 17 : 35;
      world.loot.push({
        x: ship.x + Math.cos(angle) * radius,
        y: ship.y + Math.sin(angle) * radius,
        kind, value, phase: world.random() * TAU
      });
    });
  }

  function runAground(world, ship) {
    const limit = ship.radius + 12;
    const x = clamp(ship.x, limit, world.width - limit);
    const y = clamp(ship.y, limit, world.height - limit);
    if (x !== ship.x || y !== ship.y) {
      ship.x = x;
      ship.y = y;
      ship.vx *= .4;
      ship.vy *= .4;
    }

    for (const obstacle of [...world.islands, ...world.reefs]) {
      const clearance = obstacle.r + ship.radius * .64;
      const range = distance(ship, obstacle);
      if (range >= clearance) continue;
      const angle = range > .1 ? bearing(obstacle, ship) : ship.heading + Math.PI;
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      ship.x = obstacle.x + nx * (clearance + .15);
      ship.y = obstacle.y + ny * (clearance + .15);
      const closing = Math.max(0, -(ship.vx * nx + ship.vy * ny));
      ship.vx = ship.vx * .5 + nx * (closing * .5 + 12);
      ship.vy = ship.vy * .5 + ny * (closing * .5 + 12);
      if (ship.damageClock > 0 || closing < 12) continue;
      const damage = clamp(Math.round(5 + closing / 8 + world.storm.intensity * 6), 6, 25);
      ship.damageClock = .85;
      loseHull(world, ship, damage);
      emitEffect(world, 'splash', ship.x - nx * 15, ship.y - ny * 15, .88, angle);
      world.events.push({ kind: 'shore', enemy: ship.enemy, damage, name: obstacle.name ?? 'Reef' });
    }
  }

  function broadsideTarget(world, ship, sideAngle) {
    const targets = ship.enemy ? [world.player] : world.enemies;
    let target = null;
    let nearest = RANGE + 20;
    for (const other of targets) {
      if (other.sink > 0 || (ship.enemy && distance(other, world.port) < SAFE_RADIUS)) continue;
      const range = distance(ship, other);
      if (range < nearest && Math.abs(angleDelta(bearing(ship, other), sideAngle)) < .30) {
        target = other;
        nearest = range;
      }
    }
    return target;
  }

  function fireBroadside(world, ship, side) {
    if (ship.sink > 0 || ship[side] > 0) return false;
    const direction = side === 'left' ? -1 : 1;
    const angle = ship.heading + direction * Math.PI / 2;
    const target = broadsideTarget(world, ship, angle);
    let flight = RANGE;
    let assist = 0;
    if (target) {
      const lead = .24 + distance(ship, target) / 660;
      const aim = { x: target.x + target.vx * lead, y: target.y + target.vy * lead };
      flight = clamp(distance(ship, aim), 39, RANGE + 15);
      assist = clamp(angleDelta(bearing(ship, aim), angle), -.19, .19);
    }
    const axis = angle + assist;
    const ports = ship.enemy ? [-17, 0, 17] : [-24, -12, 0, 12, 24];
    const batch = ++world.shotBatch;
    for (const offset of ports) {
      const x0 = ship.x + Math.cos(ship.heading) * offset + Math.cos(angle) * 17;
      const y0 = ship.y + Math.sin(ship.heading) * offset + Math.sin(angle) * 17;
      const spray = (world.random() - .5) * (ship.enemy ? .043 : .024);
      const heading = axis + spray;
      const travel = flight - 13 + (world.random() - .5) * 12;
      world.shots.push({
        x: x0, y: y0, z: 0, x0, y0, x1: x0 + Math.cos(heading) * travel, y1: y0 + Math.sin(heading) * travel,
        age: 0, life: .31 + travel / 510, enemy: ship.enemy, batch, heading,
        arc: 34 + travel * .11, damage: ship.enemy ? (ship.cannonDamage ?? 8) : 14
      });
      emitEffect(world, 'muzzle', x0, y0, .72, angle);
    }
    const cooldown = ship.enemy ? 4.6 : GUN_CREW_RELOAD[ship.sail];
    ship[side] = cooldown;
    ship[side === 'left' ? 'leftReload' : 'rightReload'] = cooldown;
    ship.vx -= Math.cos(angle) * (ship.enemy ? 10 : 19);
    ship.vy -= Math.sin(angle) * (ship.enemy ? 10 : 19);
    world.events.push({ kind: 'fire', side, enemy: ship.enemy, ship: ship.id, batch });
    return true;
  }

  function advanceCannonballs(world, dt) {
    for (const shot of world.shots) {
      shot.age += dt;
      const progress = Math.min(1, shot.age / shot.life);
      shot.x = shot.x0 + (shot.x1 - shot.x0) * progress;
      shot.y = shot.y0 + (shot.y1 - shot.y0) * progress;
      shot.z = Math.sin(Math.PI * progress) * shot.arc;
      if (world.islands.some(island => distance(shot, island) < island.r * .84)) {
        emitEffect(world, 'hit', shot.x, shot.y, .44, shot.heading);
        shot.spent = true;
        continue;
      }
      if (progress > .56) {
        const targets = shot.enemy ? [world.player] : world.enemies;
        for (const target of targets) {
          if (target.sink > 0 || distance(shot, target) > target.radius + 4) continue;
          if (shot.enemy && distance(target, world.port) < SAFE_RADIUS) continue;
          const rake = Math.abs(Math.cos(shot.heading - target.heading)) > .84;
          if (!shot.enemy) target.lastPlayerHit = world.time;
          loseHull(world, target, rake ? Math.round(shot.damage * 1.46) : shot.damage, rake);
          shot.spent = true;
          break;
        }
      }
      if (!shot.spent && progress >= 1) {
        emitEffect(world, 'splash', shot.x, shot.y, .65, shot.heading);
        shot.spent = true;
      }
    }
    world.shots = world.shots.filter(shot => !shot.spent);
  }

  function steerAwayFromShallows(world, ship, heading) {
    const clearance = 36 + ship.speed * .22;
    const lookAhead = 118 + ship.speed * .37;
    const obstacles = [...world.islands, ...world.reefs];
    const nearby = obstacles.filter(obstacle => distance(ship, obstacle) < obstacle.r + clearance + lookAhead);
    const clear = course => {
      const dx = Math.cos(course);
      const dy = Math.sin(course);
      return nearby.every(obstacle => {
        const ox = obstacle.x - ship.x;
        const oy = obstacle.y - ship.y;
        const along = ox * dx + oy * dy;
        if (along <= 0) return true;
        const before = Math.min(along, lookAhead);
        return Math.hypot(ox - dx * before, oy - dy * before) > obstacle.r + clearance;
      });
    };
    const course = AVOIDANCE_COURSES.find(offset => clear(heading + offset));
    return heading + (course ?? Math.PI);
  }

  function pilotNavy(world, ship, dt) {
    const { player, port } = world;
    const range = distance(ship, player);
    const playerSafe = distance(player, port) < SAFE_RADIUS;
    const portBearing = bearing(ship, port);
    const chasing = range < (ship.mode === 'chase' || ship.mode === 'broadside' ? 555 : 430);
    let desired;
    if (distance(ship, port) < SAFE_RADIUS + 33) {
      ship.mode = 'withdraw';
      ship.sail = 1;
      desired = portBearing + Math.PI;
    } else if (!playerSafe && chasing) {
      const target = bearing(ship, player);
      if (range > 290) {
        ship.mode = 'chase';
        ship.sail = 2;
        desired = target;
      } else {
        ship.mode = 'broadside';
        ship.sail = range < 90 ? 2 : 1;
        const portTurn = angleDelta(target + Math.PI / 2, ship.heading);
        const starboardTurn = angleDelta(target - Math.PI / 2, ship.heading);
        desired = target + (Math.abs(portTurn) < Math.abs(starboardTurn) ? 1 : -1) *
          (range < 100 ? 1.73 : range > 235 ? 1.39 : Math.PI / 2);
        const cross = angleDelta(target, ship.heading);
        const side = cross < 0 ? 'left' : 'right';
        const linedUp = Math.abs(Math.abs(cross) - Math.PI / 2) < .17;
        if (ship.aim === null && ship.fireClock <= 0 && linedUp && ship[side] === 0) {
          ship.aim = side;
          ship.windup = NAVY_WINDUP;
          world.events.push({ kind: 'navy-aim', side, ship: ship.id, name: ship.name });
        } else if (ship.aim) {
          ship.windup = Math.max(0, ship.windup - dt);
          if (ship.windup === 0) {
            if (side === ship.aim && Math.abs(Math.abs(cross) - Math.PI / 2) < .30) {
              fireBroadside(world, ship, ship.aim);
            }
            ship.aim = null;
            ship.fireClock = 2.7 + world.random() * 1.4;
          }
        }
      }
    } else {
      ship.mode = 'patrol';
      ship.sail = 1;
      ship.orbit += ship.direction * dt * .31;
      const point = {
        x: ship.homeX + Math.cos(ship.orbit) * ship.patrolRadius,
        y: ship.homeY + Math.sin(ship.orbit) * ship.patrolRadius
      };
      desired = bearing(ship, point);
    }
    if (ship.mode !== 'broadside') {
      ship.windup = 0;
      ship.aim = null;
    }
    desired = steerAwayFromShallows(world, ship, desired);
    moveUnderCanvas(world, ship, clamp(angleDelta(desired, ship.heading) * 2.25, -1, 1), dt);
    runAground(world, ship);
  }

  function separateShips(world) {
    const { player } = world;
    for (const ship of world.enemies) {
      if (ship.sink > 0 || distance(player, ship) > 45) continue;
      const angle = bearing(ship, player);
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      const overlap = 45 - distance(player, ship);
      player.x += nx * overlap * .58;
      player.y += ny * overlap * .58;
      ship.x -= nx * overlap * .42;
      ship.y -= ny * overlap * .42;
      const closing = (ship.vx - player.vx) * nx + (ship.vy - player.vy) * ny;
      if (player.damageClock <= 0 && closing > 36) {
        player.damageClock = 1.1;
        loseHull(world, player, 8);
        ship.lastPlayerHit = world.time;
        loseHull(world, ship, 5);
      }
    }
  }

  function recoverCargo(world, dt) {
    const { player, wind } = world;
    for (const item of world.loot) {
      const sway = Math.sin(world.time * .38 + item.phase);
      const previousX = item.x;
      const previousY = item.y;
      item.x += (Math.cos(wind.angle) * 1.55 + sway * .6) * dt;
      item.y += (Math.sin(wind.angle) * 1.55 - sway * .5) * dt;
      if (world.islands.some(island => distance(island, item) < island.r + 10)) {
        item.x = previousX;
        item.y = previousY;
      }
      if (world.cargo.length >= CAPACITY || distance(player, item) >= 44) continue;
      world.cargo.push({ kind: item.kind, value: item.value });
      item.collected = true;
      emitEffect(world, 'collect', item.x, item.y, 1.35, player.heading);
      world.events.push({ kind: 'collect', item: item.kind, value: item.value });
    }
    world.loot = world.loot.filter(item => !item.collected);
  }

  function dockAtBlackwater(world, dt) {
    const { player, port, dock } = world;
    dock.clock = Math.max(0, dock.clock - dt);
    const near = distance(player, port) < PORT_RADIUS;
    const inside = near && player.speed <= DOCK_SPEED;
    if (!dock.inside && inside) world.events.push({ kind: 'dock' });
    dock.near = near;
    dock.inside = inside;
    if (!inside) return;

    if (world.cargo.length > 0) {
      const count = world.cargo.length;
      dock.sale = world.cargo.reduce((sum, cargo) => sum + cargo.value, 0);
      dock.repair = 0;
      dock.clock = 5;
      world.gold += dock.sale;
      world.cargo.length = 0;
      world.events.push({ kind: 'sale', value: dock.sale, count });
      emitEffect(world, 'collect', player.x, player.y - 26, 1.9);
    }
    const restored = Math.min(player.maxHp - player.hp, Math.floor(world.gold / REPAIR_PRICE));
    if (restored > 0) {
      dock.repair = restored * REPAIR_PRICE;
      dock.clock = 5;
      world.gold -= dock.repair;
      player.hp += restored;
      world.events.push({ kind: 'repair', value: dock.repair, restored });
    }
    if (world.gold >= GOAL) {
      world.status = 'won';
      world.events.push({ kind: 'won', gold: world.gold, sunk: world.sunk });
    }
  }

  function advanceSinking(world, ship, dt) {
    if (ship.sink <= 0) return;
    ship.sink += dt;
    if (ship.sink > 2.65) return;
    ship.x += ship.vx * dt * (1 - ship.sink / 2.65);
    ship.y += ship.vy * dt * (1 - ship.sink / 2.65);
  }

  function stepWorld(world, input = IDLE_INPUT, dt = STEP) {
    world.events = [];
    world.time += dt;
    for (const effect of world.effects) effect.age += dt;
    world.effects = world.effects.filter(effect => effect.age < effect.life);
    for (const ship of world.enemies) advanceSinking(world, ship, dt);
    advanceSinking(world, world.player, dt);
    if (world.status !== 'play') return world.events;

    const { player } = world;
    updateWeather(world, dt);
    lowerTimers(player, dt);
    player.sail = clamp(player.sail + (input.sailDelta ?? 0), 0, 2);
    moveUnderCanvas(world, player, input.turn ?? 0, dt);
    runAground(world, player);
    if (world.status !== 'play') return world.events;
    if (input.left) fireBroadside(world, player, 'left');
    if (input.right) fireBroadside(world, player, 'right');
    for (const ship of world.enemies) {
      if (ship.sink > 0) continue;
      lowerTimers(ship, dt);
      pilotNavy(world, ship, dt);
    }
    separateShips(world);
    advanceCannonballs(world, dt);
    if (world.status === 'play') {
      recoverCargo(world, dt);
      dockAtBlackwater(world, dt);
    }
    return world.events;
  }

  globalThis.TideWorld = {
    createWorld, stepWorld, createShip, randomSource, distance, bearing, angleDelta, broadsideTarget, fireBroadside,
    TAU, STEP, GOAL, CAPACITY, RELOAD, RANGE, PORT_RADIUS, SAFE_RADIUS, DOCK_SPEED, REPAIR_PRICE
  };
})();
