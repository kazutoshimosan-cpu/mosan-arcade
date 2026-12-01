(() => {
  'use strict';

  const ground = 610;
  const startingX = 420;
  const pixelsPerMeter = 30;
  const finish = 600;
  const stageStarts = [0, 200, 400];
  const speeds = [287, 331, 378];

  function seedStream(seed) {
    let state = (Math.floor(Number(seed)) || 1) >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function buildRoute(seed) {
    const roll = seedStream(seed);
    const plan = [];
    const add = (type, meter, y = ground) => {
      plan.push({ type, station: startingX + meter * pixelsPerMeter, y });
    };

    // Each row is an encounter, measured at the turkey's neutral running position.
    // A change of recipe keeps the same reaction room as the original encounter.
    const recipes = [
      [27, 'bale'], [57, 'cover'], [84, 'bale'], [110, 'bale', 'cover'],
      [138, 'cover', 'bale'], [166, 'bale'], [188, 'cover'],
      [216, 'knife'], [238, 'bale'], [262, 'knife', 'cover'],
      [284, 'cover', 'bale'], [308, 'knife'], [331, 'bale', 'knife'],
      [352, 'cover'], [375, 'knife', 'bale'], [392, 'knife'],
      [415, 'oven'], [438, 'knife'], [458, 'cover', 'bale'],
      [478, 'oven'], [499, 'knife'], [518, 'bale', 'knife'],
      [539, 'oven'], [557, 'cover'], [575, 'knife'], [590, 'oven'],
    ];

    add('corn', 9, 551);
    add('corn', 12, 550);
    for (const [mark, first, alternate] of recipes) {
      const type = alternate && roll() > 0.5 ? alternate : first;
      const meter = mark + (mark === 27 ? 0 : (roll() - 0.5) * 2.8);
      add(type, meter);
      if (type === 'bale') {
        add('corn', meter - 1.5, 471);
        add('corn', meter + 1.2, 451);
      } else if (type === 'cover' || type === 'knife') {
        add('corn', meter - 1, 578);
        add('corn', meter + 2, 579);
      } else {
        add('corn', meter + 2.2, 553);
      }
      if (mark < 390 && roll() > 0.38) add('corn', meter + 9, 551);
    }
    return plan.sort((a, b) => a.station - b.station);
  }

  function streamObjects(world) {
    const previewEdge = world.scroll + 1450;
    while (world.cursor < world.plan.length && world.plan[world.cursor].station < previewEdge) {
      const entry = world.plan[world.cursor++];
      world.objects.push({ ...entry, x: entry.station - world.scroll, passed: false, collected: false });
    }
    for (const object of world.objects) object.x = object.station - world.scroll;
    while (world.objects.length && world.objects[0].x < -190) world.objects.shift();
  }

  window.Course = Object.freeze({ ground, startingX, pixelsPerMeter, finish, stageStarts, speeds, buildRoute, streamObjects });
})();
