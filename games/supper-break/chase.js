(() => {
  'use strict';

  const dashDuration = 0.47;
  const dashRecharge = 2.0;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function create(seed = 1) {
    const course = window.Course;
    const x = course.startingX;
    const world = {
      seed, x, time: 0, scroll: 0, meters: 0, goal: course.finish, stage: 0, stageEntered: 0,
      lift: 0, rise: 0, pose: 'run', speed: course.speeds[0], velocityX: 0,
      farmerX: x - 228, gap: 228, trail: 228, farmerPose: 'run', farmerState: 'ON YOUR TRAIL',
      searchTime: 0, lungeTime: 0, lungeCooldown: 3.2, binding: false,
      feathers: 3, corn: 0, score: 0, points: 0, combo: 0, streakBest: 0, closeCalls: 0,
      dashTime: 0, dashCooldown: 0, dashReady: 1, duckTime: 0, hitTime: 0, jumpQueue: 0,
      feedback: '', feedbackTime: 0, event: '', events: [], status: 'play',
      plan: course.buildRoute(seed), cursor: 0, objects: [],
    };
    course.streamObjects(world);
    return world;
  }

  function announce(world, event, message, duration = 1.05) {
    world.events.push(event);
    world.event = event;
    if (message) {
      world.feedback = message;
      world.feedbackTime = duration;
    }
  }

  function steerTurkey(world, dt, input) {
    const previousPose = world.pose;
    world.dashCooldown = Math.max(0, world.dashCooldown - dt);
    world.dashTime = Math.max(0, world.dashTime - dt);
    world.jumpQueue = input.jump ? 0.13 : Math.max(0, world.jumpQueue - dt);
    if (input.dash && !world.dashCooldown && !world.binding) {
      world.dashTime = dashDuration;
      world.dashCooldown = dashRecharge;
      announce(world, 'dash');
    }
    world.dashReady = 1 - world.dashCooldown / dashRecharge;
    const duck = !!input.duck && !world.lift && !world.dashTime;
    if (world.jumpQueue && !world.lift && !duck && !world.binding) {
      world.rise = 577;
      world.lift = 0.1;
      world.jumpQueue = 0;
      announce(world, 'jump');
    }
    if (world.lift > 0) {
      world.rise -= 1260 * dt;
      world.lift = Math.max(0, world.lift + world.rise * dt);
      if (!world.lift) {
        world.rise = 0;
        announce(world, 'land');
      }
    }
    const axis = clamp(Number(input.axis) || 0, -1, 1);
    const desiredVelocity = world.binding ? 0 : axis * (duck ? 160 : 285);
    world.velocityX += (desiredVelocity - world.velocityX) * Math.min(1, dt * 22);
    const dashKick = world.dashTime && !world.binding ? 108 : 0;
    world.x = clamp(world.x + (world.velocityX + dashKick) * dt, 280, 580);
    world.pose = world.dashTime ? 'dash' : world.lift ? 'jump' : duck ? 'duck' : 'run';
    world.duckTime = world.pose === 'duck' ? world.duckTime + dt : 0;
    if (world.pose === 'duck' && previousPose !== 'duck') announce(world, 'duck');
  }

  function rewardManeuver(world, kind) {
    world.combo += 1;
    world.streakBest = Math.max(world.streakBest, world.combo);
    world.points += 35 + 5 * Math.min(world.combo, 10);
    if (kind === 'cover') {
      world.searchTime = 2.1;
      world.lungeTime = 0;
      announce(world, 'hide', 'LOST HIS TRAIL');
    } else {
      world.trail = Math.min(279, world.trail + 14);
      const close = kind === 'bale' ? world.lift < 74
        : kind === 'knife' ? world.duckTime < 0.14 : dashDuration - world.dashTime < 0.14;
      if (close) {
        world.closeCalls++;
        world.points += 50;
        announce(world, 'clear', 'BY A FEATHER! +50');
        return;
      }
      const messages = { bale: 'CLEAN LEAP', knife: 'CLOSE SHAVE', oven: 'THROUGH THE HEAT' };
      announce(world, 'clear', messages[kind]);
    }
  }

  function loseFeather(world, message) {
    if (world.hitTime || world.binding) return;
    world.feathers -= 1;
    world.combo = 0;
    world.hitTime = 1.25;
    world.searchTime = 0;
    world.trail = Math.max(62, world.trail - 64);
    world.binding = world.feathers === 0;
    announce(world, 'hit', message);
  }

  function resolveCourse(world) {
    for (const object of world.objects) {
      if (object.passed || object.collected) continue;
      const ahead = object.x - world.x;
      if (object.type === 'corn') {
        const chest = window.Course.ground - world.lift - (world.pose === 'duck' ? 30 : 65);
        if (Math.abs(ahead) < 39 && Math.abs(chest - object.y) < 44) {
          object.collected = true;
          world.corn += 1;
          world.points += 12 + Math.min(world.combo, 8);
          announce(world, 'corn');
          if (world.corn % 12 === 0 && world.feathers < 3 && !world.binding) {
            world.feathers++;
            announce(world, 'mend', 'FEATHER MENDED');
          }
        }
        if (ahead < -45) object.passed = true;
        continue;
      }
      if (ahead > 29) continue;
      object.passed = true;
      if (object.type === 'cover') {
        if (world.pose === 'duck' && !world.binding) rewardManeuver(world, 'cover');
        continue;
      }
      const clear = object.type === 'bale' ? world.lift >= 51
        : object.type === 'knife' ? world.pose === 'duck' : world.dashTime > 0;
      if (clear && !world.binding) rewardManeuver(world, object.type);
      else {
        const warnings = { bale: 'STRAW IN YOUR TAIL', knife: 'A FEATHER TOO TALL', oven: 'SINGED TAILFEATHERS' };
        loseFeather(world, warnings[object.type]);
      }
    }
  }

  function pursueTurkey(world, dt) {
    world.searchTime = Math.max(0, world.searchTime - dt);
    world.lungeCooldown = Math.max(0, world.lungeCooldown - dt);
    if (world.binding) {
      world.farmerPose = 'lunge';
      world.farmerState = 'IN HIS GRASP';
      world.farmerX = Math.min(world.x - 38, world.farmerX + 365 * dt);
      world.gap = world.x - world.farmerX;
      if (world.gap <= 38) {
        world.status = 'caught';
        world.pose = 'caught';
        announce(world, 'caught');
      }
      return;
    } else if (world.searchTime > 0) {
      world.farmerPose = 'search';
      world.farmerState = 'SEARCHING';
      world.trail = Math.min(280, world.trail + 50 * dt);
    } else if (world.lungeTime > 0) {
      world.farmerPose = 'lunge';
      world.farmerState = 'REACHING!';
      world.lungeTime = Math.max(0, world.lungeTime - dt);
      if (world.dashTime || world.lift > 50 || world.gap > 155) {
        world.trail = Math.min(265, world.trail + 49);
        world.lungeTime = 0;
        world.points += 45;
        announce(world, 'clear', 'SLIPPED HIS GRIP');
      } else if (!world.lungeTime) {
        loseFeather(world, 'THE FARMER CAUGHT UP');
      }
    } else {
      world.farmerPose = 'run';
      world.farmerState = world.gap < 120 ? 'CLOSING IN' : 'ON YOUR TRAIL';
      const approach = 2.4 + world.stage * 0.45 + (world.pose === 'duck' ? 10 : 0);
      world.trail = clamp(world.trail - approach * dt, 72, 282);
      const clearRunway = !world.objects.some(object =>
        !object.passed && object.type !== 'corn' && object.type !== 'cover'
        && object.x > world.x && object.x - world.x < world.speed * 1.65);
      if (world.gap < 93 && !world.lungeCooldown && !world.hitTime && clearRunway) {
        world.lungeTime = 0.95;
        world.lungeCooldown = 5;
        announce(world, 'lunge', 'HE IS REACHING! JUMP!');
      }
    }
    // The farmer tracks the turkey's last line at his own speed. Steering back
    // buys reaction time against scenery but puts his reaching hand closer.
    const neutral = window.Course.startingX;
    const targetX = neutral - world.trail + (world.x - neutral) * 0.50;
    const pace = world.lungeTime ? 395 : world.searchTime ? 115 : 235;
    world.farmerX += clamp((targetX - world.farmerX) * 5.5, -pace, pace) * dt;
    world.gap = world.x - world.farmerX;
  }

  function step(world, elapsed, input = {}) {
    world.events.length = 0;
    world.event = '';
    if (world.status !== 'play') return world.events;
    const dt = clamp(elapsed, 0, 0.08);
    world.time += dt;
    world.hitTime = Math.max(0, world.hitTime - dt);
    world.feedbackTime = Math.max(0, world.feedbackTime - dt);
    const course = window.Course;
    steerTurkey(world, dt, input);
    world.speed = course.speeds[world.stage] * (world.binding ? 0.38 : 1);
    world.scroll += world.speed * dt;
    world.meters = Math.min(world.goal, world.scroll / course.pixelsPerMeter);
    const stage = world.meters >= course.stageStarts[2] ? 2 : world.meters >= course.stageStarts[1] ? 1 : 0;
    if (stage !== world.stage) {
      world.stage = stage;
      world.stageEntered = world.time;
      announce(world, 'stage');
    }
    course.streamObjects(world);
    if (!world.binding) resolveCourse(world);
    pursueTurkey(world, dt);
    if (world.meters >= world.goal && !world.binding) {
      world.status = 'escaped';
      world.pose = 'win';
      world.points += 150 * world.feathers;
      announce(world, 'escaped');
    }
    world.score = Math.floor(world.meters) + world.points;
    return world.events;
  }

  window.Chase = Object.freeze({ create, step });
})();
