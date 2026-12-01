/* Kestrel Island postal routes. Metres, seconds, radians. */
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (v, target, rate, dt) => target + (v - target) * Math.exp(-rate * dt);
  const contracts = [
    { name: "Harbor Post", description: "Stamp four relays, then land at the island strip.", goal: "4 relay stamps", seconds: 150, fuel: 100 },
    { name: "Express Post", description: "Carry a heavier pouch on 68% fuel. Center three relays.", goal: "3 center stamps", seconds: 116, fuel: 68 }
  ];
  const runway = { x: 0, z: 4320, y: 8, length: 680, width: 76 };
  const relays = [
    [12, 114, 275, 48, "Beacon Reach"],
    [-122, 143, 810, 52, "Kelp Roads"],
    [115, 126, 1400, 53, "Lantern Sound"],
    [154, 158, 1980, 51, "North Bluff"],
    [-126, 111, 2590, 55, "Tern Narrows"],
    [-96, 88, 3220, 52, "Postman's Bend"],
    [18, 62, 3700, 48, "Home Channel"]
  ];
  const gates = relays.map(([x, y, z, r, name]) => Object.freeze({ x, y, z, r, name }));
  const waypoints = [
    { x: 0, y: 110, z: -270 }, { x: 0, y: 110, z: 0 }, ...gates,
    { x: 6, y: 40, z: 4030 }, { x: 0, y: 17, z: 4300 },
    { x: 0, y: 10.1, z: 4430 }, { x: 0, y: 10.1, z: 5000 }
  ];

  function startFlight(mode, contract) {
    return {
      x: 0, y: 110, z: 0, heading: 0, bank: 0, pitch: 0, vs: 0,
      t: 0, speed: 48, throttle: 0.58, fuel: contracts[contract].fuel, stall: false, brake: false,
      remaining: contracts[contract].seconds, contract, mode, phase: "route",
      gates, runway, gateIndex: 0, stampBook: Array(gates.length).fill("pending"), passed: 0, perfect: 0, streak: 0,
      bestStreak: 0, score: 0, eventId: 0, lastEvent: null, result: null,
      rolloutTime: 0, gearHeight: 2.1, lookX: 0, lookY: 0,
      approachCue: "", glideError: 0, stripDistance: runway.z, touchSpeed: 0,
      landingBonus: 0
    };
  }

  function announce(s, type, title, detail, points = 0) {
    s.score += points;
    s.lastEvent = { id: ++s.eventId, at: s.t, type, title, detail, points };
  }

  function crossRelays(s, previous) {
    while (s.gateIndex < gates.length && s.z >= gates[s.gateIndex].z) {
      const relay = gates[s.gateIndex++];
      const fraction = clamp((relay.z - previous.z) / (s.z - previous.z || 1), 0, 1);
      const offsetX = previous.x + fraction * (s.x - previous.x) - relay.x;
      const offsetY = previous.y + fraction * (s.y - previous.y) - relay.y;
      const distance = Math.hypot(offsetX, offsetY) / relay.r;
      if (distance <= 1) {
        const centered = distance <= 0.36;
        s.stampBook[s.gateIndex-1] = centered ? "center" : "stamp";
        s.passed++;
        s.streak++;
        s.bestStreak = Math.max(s.bestStreak, s.streak);
        if (centered) s.perfect++;
        const points = 100 + Math.round((1 - distance) * 80) + (centered ? 60 : 0) + (s.streak - 1) * 20;
        announce(s, centered ? "center" : "stamp", centered ? "Center stamp" : "Mail stamped", relay.name, points);
      } else {
        s.stampBook[s.gateIndex-1] = "miss";
        s.streak = 0;
        announce(s, "miss", "Relay missed", relay.name + " · fly on");
      }
      if (s.gateIndex === gates.length) s.phase = "approach";
    }
  }

  function insideStrip(s) {
    return s.z >= runway.z && s.z <= runway.z + runway.length &&
      Math.abs(s.x - runway.x) <= runway.width * 0.5;
  }

  function groundLevel(s) {
    if (insideStrip(s)) return runway.y;
    return window.Archipelago?.heightAt(s.x, s.z) ?? 0;
  }

  function stopFlight(s, title, detail) {
    s.mode = "lost";
    s.result = { title, detail, landingBonus: 0, grade: "LOG CLOSED" };
    announce(s, "lost", title, detail);
  }

  function beginRollout(s) {
    const severity = Math.abs(s.vs);
    const landingBonus = severity < 2.5 ? 500 : 320;
    s.phase = "rollout";
    s.y = runway.y + s.gearHeight;
    s.pitch = 0;
    s.bank = 0;
    s.vs = 0;
    s.stall = false;
    s.rolloutTime = 0;
    s.landingBonus = landingBonus;
    s.touchSpeed = s.speed;
    announce(s, "touchdown", severity < 2.5 ? "Soft touchdown" : "Touchdown", "Postal strip · braking", landingBonus);
  }

  function checkContact(s) {
    if (s.y > groundLevel(s) + s.gearHeight) return;
    if (!insideStrip(s)) {
      const water = groundLevel(s) < 0.6;
      return stopFlight(s, water ? "Water contact" : "Terrain contact",
        water ? "The wheels met the water. Raise the nose to clear the channel." :
          "The aircraft struck the island. Follow the open water between relays.");
    }
    if (s.speed > 43) return stopFlight(s, "Fast touchdown", "Approach below 84 kt. Reduce power early and hold the airbrake.");
    if (s.vs < -5.3) return stopFlight(s, "Hard landing", "Ease the nose up before the wheels touch. Aim below 5 m/s descent.");
    if (Math.abs(s.bank) > 0.30 || Math.cos(s.heading) < 0.88) {
      return stopFlight(s, "Sideways touchdown", "Level the wings and align with the runway centerline.");
    }
    beginRollout(s);
  }

  function taxiToPostOffice(s, dt, keys) {
    s.rolloutTime += dt;
    s.throttle = 0;
    s.brake = s.mode === "demo" || keys.has("Space");
    const lastSpeed = s.speed;
    s.speed = Math.max(0, s.speed - (s.brake ? 8.8 : 4.2) * dt);
    const travel = (s.speed + lastSpeed) * 0.5 * dt;
    s.z += travel * Math.cos(s.heading);
    s.x += travel * Math.sin(s.heading);
    s.heading = smooth(s.heading, 0, 2.8, dt);
    if (!insideStrip(s)) {
      return stopFlight(s, "Runway overrun", "Touch down near the threshold and hold Space for wheel brakes.");
    }
    if (s.speed > 0 || s.result) return;
    const completed = s.contract ? s.perfect >= 3 : s.passed >= 4;
    const contractBonus = completed ? 400 : 0;
    const reserve = Math.round(s.fuel * 2 + s.remaining);
    const grade = completed ? (s.perfect >= 5 ? "GOLD WINGS" : "POSTMASTER") : "COAST PILOT";
    const title = "Mail delivered";
    const detail = s.passed + "/" + gates.length + " relay stamps · " + s.perfect + " centered · " +
      (completed ? "Contract complete" : "Route complete");
    s.result = { title, detail, landingBonus: s.landingBonus, contractBonus, reserve, grade };
    announce(s, "delivered", title, detail, reserve + contractBonus);
    if (s.mode !== "demo") s.mode = "won";
  }

  function readApproach(s) {
    s.stripDistance = runway.z - s.z;
    if (s.phase !== "approach") return;
    const heightOnSlope = runway.y + s.gearHeight + Math.max(0, s.stripDistance + 115) * 0.072;
    s.glideError = s.y - heightOnSlope;
    if (s.z > runway.z + runway.length - 130) s.approachCue = "Go around";
    else if (Math.abs(s.x - runway.x) > runway.width * 0.45 && s.stripDistance < 200)
      s.approachCue = s.x > runway.x ? "Ease left" : "Ease right";
    else if (s.speed > 43) s.approachCue = "Reduce power";
    else if (s.y < runway.y + 14 && s.stripDistance < 60) s.approachCue = "Flare gently";
    else if (s.glideError < -9) s.approachCue = "Low · raise nose";
    else if (s.glideError > 11) s.approachCue = "High · lower nose";
    else s.approachCue = "On glide";
  }

  function manualControls(s, dt, keys) {
    const held = (...codes) => codes.some(code => keys.has(code));
    const roll = Number(held("KeyD", "ArrowRight")) - Number(held("KeyA", "ArrowLeft"));
    const pitch = Number(held("ArrowDown")) - Number(held("ArrowUp"));
    const rudder = Number(held("KeyE")) - Number(held("KeyQ"));
    const power = Number(held("KeyW")) - Number(held("KeyS"));
    s.throttle = s.fuel > 0 ? clamp(s.throttle + power * 0.27 * dt, 0, 1) : 0;
    s.brake = held("Space");
    const authority = clamp(s.speed / 35, 0.53, 1);
    s.bank = smooth(s.bank, roll * 0.80, 1.9 * authority, dt);
    s.pitch = smooth(s.pitch, pitch * 0.32, 1.4 * authority, dt);
    s.heading += (10.3 * Math.tan(s.bank) / Math.max(19, s.speed) + rudder * 0.19 * authority) * dt;
    s.heading = Math.atan2(Math.sin(s.heading), Math.cos(s.heading));
    const targetSpeed = 21 + s.throttle * 48 - (s.brake ? 11 : 0) - s.pitch * 20;
    s.speed = smooth(s.speed, Math.max(16, targetSpeed), s.brake ? 0.45 : 0.24, dt);
    const stallSpeed = 24 + 5 * Math.abs(s.bank);
    const wasStalled = s.stall;
    s.stall = s.speed < stallSpeed + (wasStalled ? 1.4 : 0);
    if (s.stall && !wasStalled) announce(s, "stall", "Stall buffet", "Release brake · lower nose · add power");
    const sink = 0.55 * Math.abs(s.bank) + Math.max(0, stallSpeed - s.speed) * 1.15;
    s.vs = smooth(s.vs, Math.sin(s.pitch) * s.speed * authority - sink, 2.3, dt);
    s.y += s.vs * dt;
    const horizontal = Math.cos(s.pitch) * s.speed;
    const breeze = s.contract ? 2.2 * Math.sin(s.z / 380) : 0;
    s.x += (Math.sin(s.heading) * horizontal + breeze) * dt;
    s.z += Math.cos(s.heading) * horizontal * dt;
  }

  /* A continuously curved postal flight path. The demonstration stamps the
     same rings and brakes on the same strip as a pilot-controlled flight. */
  function routePoint(z) {
    let i = 1;
    while (i < waypoints.length - 2 && z > waypoints[i + 1].z) i++;
    const a = waypoints[i - 1], b = waypoints[i], c = waypoints[i + 1];
    const d = waypoints[Math.min(i + 2, waypoints.length - 1)];
    const span = c.z - b.z, f = clamp((z - b.z) / span, 0, 1);
    function interpolate(key) {
      const m = span * (c[key] - a[key]) / (c.z - a.z);
      const n = span * (d[key] - b[key]) / (d.z - b.z);
      return (1 - f) * (1 - f) * ((1 + 2 * f) * b[key] + f * m) +
        f * f * ((3 - 2 * f) * c[key] + (f - 1) * n);
    }
    return { x: interpolate("x"), y: interpolate("y") };
  }

  function flyDemonstration(s, dt) {
    const approach = clamp((s.z - 3650) / 660, 0, 1);
    s.throttle = 0.60 - 0.39 * approach;
    s.speed = 49 - 18 * approach;
    s.z += dt * s.speed * Math.cos(s.heading) * Math.cos(s.pitch);
    const here = routePoint(s.z);
    const ahead = routePoint(s.z + 2);
    const behind = routePoint(s.z - 2);
    const heading = Math.atan2(ahead.x - behind.x, 4);
    const change = (heading - s.heading) / Math.max(0.001, dt);
    s.bank = smooth(s.bank, clamp(Math.atan(s.speed * change / 9.81), -0.70, 0.70), 2.2, dt);
    s.heading = heading;
    s.pitch = Math.atan2(ahead.y - behind.y, Math.hypot(4, ahead.x - behind.x));
    s.vs = Math.sin(s.pitch) * s.speed;
    s.x = here.x;
    s.y = here.y;
  }

  const noKeys = new Set();
  function step(s, dt, keys = noKeys) {
    if (s.mode === "lost" || s.mode === "won" || !(dt > 0)) return;
    if (dt > 0.08) {
      let left = Math.min(dt, 1);
      while (left > 0.00001) {
        const slice = Math.min(1 / 30, left);
        step(s, slice, keys);
        left -= slice;
      }
      return;
    }
    s.t += dt;
    if (s.phase === "rollout") {
      taxiToPostOffice(s, dt, keys);
      if (s.mode === "demo" && s.result && s.rolloutTime > 8) Object.assign(s, startFlight("demo", s.contract));
      return;
    }
    s.remaining = Math.max(0, s.remaining - dt);
    const previous = { x: s.x, y: s.y, z: s.z };
    if (s.mode === "demo") flyDemonstration(s, dt);
    else manualControls(s, dt, keys);
    const previousFuel = s.fuel;
    s.fuel = Math.max(0, s.fuel - (0.22 + 0.87 * s.throttle * s.throttle) * dt);
    if (previousFuel > 12 && s.fuel <= 12)
      announce(s, "reserve", "Fuel reserve", "Reduce cruise power · 12% remaining");
    if (previousFuel > 0 && s.fuel === 0)
      announce(s, "empty", "Engine out", "Lower the nose and glide to the strip");
    crossRelays(s, previous);
    readApproach(s);
    checkContact(s);
    if (s.mode === "play" && s.phase !== "rollout" && s.remaining === 0)
      stopFlight(s, "Dispatch window closed", "The mail boat has left. Carry more power between relays.");
  }

  function create(mode = "demo", contract = 0, chapter = 0) {
    const s = startFlight(mode, contract === 1 ? 1 : 0);
    if (mode === "demo" && chapter) {
      const offset = [0, 915, 4010, 2120][chapter] || 0;
      while (s.z < offset && s.mode === "demo" && s.phase !== "rollout") step(s, 0.05);
    }
    return s;
  }

  window.Flight = { contracts, create, step };
})();
