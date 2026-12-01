(() => {
  'use strict';

  const Tidewood = globalThis.Tidewood ??= {};
  const TAU = Math.PI * 2;
  const WIDTH = 1280;
  const HEIGHT = 800;

  function createFieldRenderer(canvas, model) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const shade = document.createElement('canvas');
    shade.width = WIDTH;
    shade.height = HEIGHT;
    const shadow = shade.getContext('2d');
    const island = Tidewood.createIslandArt(model.seed, model.terrain);
    let camera;
    let lastFrame;

    function draw(time, rescueTime) {
      const p = model.player;
      const cover = model.status === 'title';
      const remaining = Tidewood.CYCLE - model.time;
      const dusk = model.night ? Math.min(1, .69 + (model.time - Tidewood.DAYLIGHT) * .049) : 0;
      const night = cover ? dusk * .72 : dusk * Math.min(1, .51 + remaining * .105);
      const shake = p.hit * 11;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#163a4c';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.save();
      ctx.translate(Math.sin(time * 57) * shake, Math.sin(time * 73) * shake * .55);
      followCastaway(time, cover);
      island.drawTerrain(ctx, time, night);
      const objects = [
        ...model.resources.map(value => ({ kind: 'resource', value })),
        ...model.structures.map(value => ({ kind: 'structure', value })),
        ...model.wolves.map(value => ({ kind: 'wolf', value })),
        { kind: 'castaway', value: p },
      ].sort((first, second) => first.value.y - second.value.y);
      if (model.status === 'won') island.drawBoat(ctx, Math.min(1, rescueTime / 3.6), time);
      for (const {kind, value} of objects) {
        if (kind === 'resource') island.drawResource(ctx, value, time);
        if (kind === 'structure') island.drawStructure(ctx, value, time);
        if (kind === 'castaway') Tidewood.drawCastaway(ctx, p, time, cover);
        if (kind === 'wolf') Tidewood.drawWolf(ctx, value);
      }
      island.drawAtmosphere(ctx, time, night);
      drawLighting(time, night, cover);
      for (const wolf of model.wolves) {
        const litByFire = model.structures.some(fire => fire.type === 'campfire' && Math.hypot(fire.x - wolf.x, fire.y - wolf.y) < 180);
        Tidewood.drawWolfEyes(ctx, wolf, model.night, litByFire);
      }
      for (const particle of model.fx) drawParticles(ctx, particle);
      drawHarvest(ctx, model);
      ctx.restore();

      if (p.hit > 0) {
        const edge = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 120, WIDTH / 2, HEIGHT / 2, 730);
        edge.addColorStop(0, '#b52d2110');
        edge.addColorStop(1, `rgba(210,46,31,${p.hit * 1.6})`);
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    }

    function followCastaway(time, cover) {
      const overview = cover || model.status === 'won';
      const camp = model.structures.some(structure => structure.type === 'shelter');
      const zoom = overview ? 1 : model.night ? 1.41 : camp ? 1.37 : 1.27;
      const nearEdge = (position, span, pivot) => Math.max(0, Math.min(span - span / zoom, position - pivot * span / zoom));
      const x = nearEdge(model.player.x, WIDTH, model.night ? .49 : .52);
      const y = nearEdge(model.player.y, HEIGHT, camp ? .60 : .53);
      const delta = lastFrame === undefined ? 0 : Math.max(0, time - lastFrame);
      const follow = 1 - Math.exp(-Math.min(delta, .18) * 6.8);
      if (!camera || camera.overview !== overview) camera = { overview, x, y, zoom };
      else {
        camera.x += (x - camera.x) * follow;
        camera.y += (y - camera.y) * follow;
        camera.zoom += (zoom - camera.zoom) * follow;
      }
      lastFrame = time;
      const viewX = Math.min(camera.x, WIDTH - WIDTH / camera.zoom);
      const viewY = Math.min(camera.y, HEIGHT - HEIGHT / camera.zoom);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-viewX, -viewY);
    }

    function drawLighting(time, night, cover) {
      if (night > 0) {
        shadow.clearRect(0, 0, WIDTH, HEIGHT);
        const darkness = (cover ? .74 : .83) * night;
        shadow.fillStyle = `rgba(9,16,43,${darkness})`;
        shadow.fillRect(0, 0, WIDTH, HEIGHT);
      }
      for (const fire of model.structures) {
        if (fire.type !== 'campfire') continue;
        const flicker = 2.5 * Math.sin(time * 21 + fire.id) + 2 * Math.sin(time * 9);
        const radius = Tidewood.FIRE_REACH + (cover ? 46 : 11) + flicker;
        const centerY = fire.y - 21;
        if (night > 0) carveLight(fire.x, centerY, radius);
        paintGlow(fire.x, centerY, radius, night > 0 ? .24 : .065);
      }
      if (model.player.torch > 0) {
        const {x, y, dx} = model.player;
        const radius = Tidewood.TORCH_REACH + 8 + Math.sin(time * 19) * 2;
        if (night > 0) carveLight(x + dx * 12, y - 32, radius);
        paintGlow(x + dx * 12, y - 32, radius, night > 0 ? .17 : .04);
      }
      if (night > 0) ctx.drawImage(shade, 0, 0);
      else if (model.time > 56) {
        const gold = ctx.createLinearGradient(250, 0, 1010, 750);
        gold.addColorStop(0, '#c2834c00');
        gold.addColorStop(1, `rgba(255,172,87,${Math.min(.19, (model.time - 56) * .006)})`);
        ctx.fillStyle = gold;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    }

    function carveLight(x, y, radius) {
      const aperture = shadow.createRadialGradient(x, y, radius * .29, x, y, radius);
      aperture.addColorStop(0, '#000');
      aperture.addColorStop(.42, '#000e');
      aperture.addColorStop(.78, '#0005');
      aperture.addColorStop(1, '#0000');
      shadow.globalCompositeOperation = 'destination-out';
      shadow.fillStyle = aperture;
      shadow.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      shadow.globalCompositeOperation = 'source-over';
    }

    function paintGlow(x, y, radius, intensity) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
      glow.addColorStop(0, `rgba(255,189,105,${intensity})`);
      glow.addColorStop(.56, `rgba(255,161,83,${intensity * .5})`);
      glow.addColorStop(1, 'rgba(250,118,55,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    return draw;
  }

  function drawHarvest(ctx, model) {
    const { target, progress } = model.harvest;
    if (!target) return;
    const p = model.player;
    ctx.save();
    ctx.translate(p.x, p.y + 4);
    ctx.scale(1, .6);
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, TAU);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#152d27b8';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 29, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
    ctx.strokeStyle = '#f9d07b';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(target.x + 10, target.y + 16);
    ctx.fillStyle = '#ffe3a1';
    ctx.strokeStyle = '#26352c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx, fx) {
    const colors = {
      wood: ['#e6b96b', '#aa6d42', '#f6d68e'],
      stone: ['#d9dbc4', '#859690', '#eee4c2'],
      berries: ['#cc8187', '#6f8d56', '#fdbfa8'],
      build: ['#e5b16d', '#bb8357', '#f0dcad'],
      eat: ['#f3a198', '#eec798', '#f7c681'],
      repel: ['#ea9459', '#ffcc79', '#ffe8a9'],
      hit: ['#f98064', '#a44a48', '#ffc2a3']
    };
    const palette = colors[fx.type];
    if (!palette) return;
    const age = fx.t / fx.duration;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 2 - age * 2);
    for (let index = 0; index < 10; index++) {
      const angle = index * 2.39996 + fx.seed * 1.21;
      const range = (11 + index * 2.65) * (age * .95 + .17);
      const x = fx.x + Math.cos(angle) * range;
      const y = fx.y + Math.sin(angle) * range * .65 - Math.sin(age * Math.PI) * (10 + index * 2.1);
      const size = Math.max(1, 3.6 - age * 2 + (index % 3));
      ctx.fillStyle = palette[index % palette.length];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + age * 2.3);
      ctx.fillRect(-size / 2, -size / 2, size, size * .59);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawTimeDial(ctx, time, night) {
    ctx.clearRect(0, 0, 52, 52);
    const center = 26;
    const radius = 19;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(center, center, radius + 3, 0, TAU);
    ctx.strokeStyle = '#89988a';
    ctx.stroke();
    for (let tick = 0; tick < 12; tick++) {
      const angle = tick / 12 * TAU;
      const inner = tick % 3 === 0 ? radius - 5 : radius - 3;
      ctx.beginPath();
      ctx.moveTo(center + Math.cos(angle) * inner, center + Math.sin(angle) * inner);
      ctx.lineTo(center + Math.cos(angle) * radius, center + Math.sin(angle) * radius);
      ctx.strokeStyle = tick % 3 === 0 ? '#e3cb95' : '#62756c';
      ctx.stroke();
    }
    const zenith = -Math.PI / 2;
    const sundown = zenith + Tidewood.DAYLIGHT / Tidewood.CYCLE * TAU;
    const angle = time / Tidewood.CYCLE * TAU + zenith;
    const arcRadius = radius - 7;
    ctx.beginPath();
    ctx.arc(center, center, arcRadius, zenith + .09, sundown - .08);
    ctx.strokeStyle = '#a77e50';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center, center, arcRadius, sundown + .08, zenith + TAU - .09);
    ctx.strokeStyle = '#667eb0';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center + Math.cos(angle) * arcRadius, center + Math.sin(angle) * arcRadius, 2.7, 0, TAU);
    ctx.fillStyle = night ? '#d3e0ff' : '#ffd596';
    ctx.fill();
    if (night) {
      ctx.fillStyle = '#d4ddfa';
      ctx.beginPath();
      ctx.arc(center, center, 7.8, -.67, 4.84);
      ctx.quadraticCurveTo(22, 27, 32.1, 21.1);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(center, center, 5.3, 0, TAU);
      ctx.fillStyle = '#ffc577';
      ctx.fill();
      for (let ray = 0; ray < 8; ray++) {
        const direction = ray * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(center + Math.cos(direction) * 7, center + Math.sin(direction) * 7);
        ctx.lineTo(center + Math.cos(direction) * 9.4, center + Math.sin(direction) * 9.4);
        ctx.strokeStyle = '#ffc577';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  Object.assign(Tidewood, { createFieldRenderer, drawTimeDial });
})();
