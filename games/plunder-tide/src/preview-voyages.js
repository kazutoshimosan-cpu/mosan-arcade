(() => {
  'use strict';

  const { createWorld, createShip, fireBroadside, stepWorld, STEP } = TideWorld;
  const sceneNames = new Set(['title', 'battle', 'treasure', 'port']);

  function poseShip(ship, x, y, heading, options = {}) {
    return Object.assign(ship, { x, y, heading, sail: 2, speed: 85 }, options);
  }

  function poseNavy(x, y, heading, options = {}) {
    return poseShip(createShip(x, y, heading, true), x, y, heading, {
      id: 'navy-kestrel', name: 'HMS Kestrel', homeX: x, homeY: y,
      direction: 1, orbit: 0, patrolRadius: 80, fireClock: 10, ...options
    });
  }

  function ageSalvo(world, fraction) {
    for (const shot of world.shots) {
      const progress = fraction + world.random() * .13;
      shot.age = shot.life * progress;
      shot.x = shot.x0 + (shot.x1 - shot.x0) * progress;
      shot.y = shot.y0 + (shot.y1 - shot.y0) * progress;
      shot.z = Math.sin(Math.PI * progress) * shot.arc;
    }
    for (const effect of world.effects) {
      if (effect.kind === 'muzzle') effect.age = .12 + world.random() * .21;
    }
  }

  function titleVoyage(world) {
    poseShip(world.player, 1230, 1875, .56, { visualScale: 1.82 });
    world.enemies = [poseNavy(1380, 1663, 2.82, { visualScale: 1.46, hp: 34 })];
    world.islands.push({ x: 1550, y: 1915, r: 172, seed: 530, name: 'Lantern Cay' });
    world.reefs.push({ x: 1130, y: 1505, r: 65, seed: 818 });
    world.loot = [];
    fireBroadside(world, world.player, 'left');
    ageSalvo(world, .48);
    return { camera: { x: 1090, y: 1834, zoom: 1.4 }, notice: null };
  }

  function battleVoyage(world) {
    poseShip(world.player, 1450, 1870, .86, { hp: 69, visualScale: 1.34 });
    world.enemies = [poseNavy(1653, 1698, -2.32, { visualScale: 1.35, hp: 38 }),
      poseNavy(1775, 1620, 2.45, { id: 'navy-crucible', name: 'HMS Crucible', visualScale: .73 })];
    world.islands.push({ x: 1120, y: 1607, r: 154, seed: 12427, name: 'Needle Isle' });
    world.reefs.push({ x: 1832, y: 1868, r: 69, seed: 590 });
    world.gold = 485;
    world.cargo = [{ kind: 'barrel', value: 55 }];
    world.player.right = 1.22;
    fireBroadside(world, world.player, 'left');
    fireBroadside(world, world.enemies[0], 'left');
    ageSalvo(world, .52);
    world.player.left = 2.24;
    return { camera: { x: 1515, y: 1810, zoom: 1.32 }, notice: ['Broadside away', 'Port battery is reloading'] };
  }

  function treasureVoyage(world) {
    poseShip(world.player, 1454, 1810, .38, { hp: 74, visualScale: 1.39, sail: 1 });
    const wreck = poseNavy(1538, 1939, -1.94, { hp: 0, sink: 1.4, visualScale: 1.40 });
    world.enemies = [wreck];
    world.sunk = 2;
    world.gold = 835;
    world.cargo = [{ kind: 'chest', value: 302 }, { kind: 'barrel', value: 87 }, { kind: 'barrel', value: 61 }];
    world.loot = [
      { x: 1489, y: 1883, kind: 'chest', value: 273, phase: .15, visualScale: 1.43 },
      { x: 1558, y: 1854, kind: 'barrel', value: 84, phase: 2.3, visualScale: 1.16 },
      { x: 1461, y: 1901, kind: 'barrel', value: 63, phase: 1.6, visualScale: 1.11 }
    ];
    world.islands.push({ x: 1770, y: 1710, r: 155, seed: 5608, name: 'Cutlass Key' });
    world.reefs.push({ x: 1242, y: 1595, r: 67, seed: 22 });
    world.effects = [
      { kind: 'bubble', x: wreck.x, y: wreck.y, age: .9, life: 2.2, seed: .23, heading: wreck.heading },
      { kind: 'collect', x: 1486, y: 1836, age: .34, life: 1.35, seed: .64, heading: world.player.heading }
    ];
    return { camera: { x: 1495, y: 1828, zoom: 1.49 }, notice: ['+ 302 G salvaged', 'Cargo aboard · bank it at Blackwater'] };
  }

  function portVoyage(world) {
    poseShip(world.player, world.port.x + 48, world.port.y + 59, -.23, { hp: 61, sail: 0, visualScale: 1.32 });
    world.gold = 507;
    world.cargo = [{ kind: 'chest', value: 332 }, { kind: 'barrel', value: 106 }, { kind: 'barrel', value: 78 }];
    world.enemies = [];
    world.loot = [];
    world.islands.find(island => island.name === 'Blackwater').seed = 773;
    for (let tick = 0; tick < 19; tick++) stepWorld(world, { turn: 0 }, STEP);
    return {
      camera: { x: 846, y: 1818, zoom: 1.52 },
      notice: [`Cargo sold · +${world.dock.sale} G`, `Hull restored · −${world.dock.repair} G`]
    };
  }

  function stageVoyage(scene, seed) {
    const world = createWorld(seed);
    world.time = 14.2;
    world.wind.angle = .29;
    world.wind.power = .65;
    const scenes = { title: titleVoyage, battle: battleVoyage, treasure: treasureVoyage, port: portVoyage };
    const frame = (scenes[scene] || titleVoyage)(world);
    return { ...frame, world, scene };
  }

  globalThis.TidePreview = { stageVoyage, sceneNames };
})();
