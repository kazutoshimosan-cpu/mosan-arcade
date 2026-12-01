(() => {
  'use strict';

  const { CAPACITY, GOAL, RELOAD, SAFE_RADIUS, DOCK_SPEED, distance, bearing } = TideWorld;
  const directions = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const sailNames = ['Sails furled', 'Battle sails', 'Full sail'];
  const formatGold = new Intl.NumberFormat('en-US');
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const compassPoint = angle => directions[(Math.round(angle * 4 / Math.PI) + 8) % 8];
  const byId = id => document.getElementById(id);

  function putText(element, value) {
    const text = String(value);
    if (element.textContent !== text) element.textContent = text;
  }

  function setGauge(element, value) {
    element.style.setProperty('--value', clamp(value, 0, 1).toFixed(3));
  }

  function createSeaChart(canvas) {
    const context = canvas.getContext('2d');

    function draw(world) {
      const { width, height } = canvas;
      const scale = .106;
      const { player, port } = world;
      const left = clamp(player.x - width / scale * .56, 0, world.width - width / scale);
      const top = clamp(player.y - height / scale * .49, 0, world.height - height / scale);
      const x = value => (value - left) * scale;
      const y = value => (value - top) * scale;
      context.fillStyle = '#102a2e';
      context.fillRect(0, 0, width, height);
      context.lineWidth = 1;
      context.strokeStyle = '#284247';
      context.beginPath();
      for (let tick = Math.ceil(left / 240) * 240; x(tick) < width; tick += 240) {
        context.moveTo(x(tick), 0);
        context.lineTo(x(tick), height);
      }
      for (let tick = Math.ceil(top / 240) * 240; y(tick) < height; tick += 240) {
        context.moveTo(0, y(tick));
        context.lineTo(width, y(tick));
      }
      context.stroke();
      for (const island of world.islands) {
        context.beginPath();
        context.ellipse(x(island.x), y(island.y), island.r * scale, island.r * scale * .76, (island.seed % 10) * .31, 0, Math.PI * 2);
        context.fillStyle = '#517969';
        context.strokeStyle = '#729887';
        context.fill();
        context.stroke();
      }
      context.fillStyle = '#87a197';
      for (const reef of world.reefs) {
        context.fillRect(x(reef.x) - 2, y(reef.y) - 1, 4, 2);
      }
      context.strokeStyle = '#a38b5c';
      context.setLineDash([3, 5]);
      context.beginPath();
      context.moveTo(x(player.x), y(player.y));
      context.lineTo(x(port.x), y(port.y));
      context.stroke();
      context.setLineDash([]);
      context.save();
      context.translate(clamp(x(port.x), 5, width - 5), clamp(y(port.y), 5, height - 5));
      context.rotate(Math.PI / 4);
      context.fillStyle = '#f5d68b';
      context.fillRect(-3.3, -3.3, 6.6, 6.6);
      context.restore();
      context.fillStyle = '#ef987a';
      for (const ship of world.enemies) {
        if (ship.sink > 0) continue;
        context.beginPath();
        context.arc(x(ship.x), y(ship.y), 2.7, 0, Math.PI * 2);
        context.fill();
      }
      context.save();
      context.translate(x(player.x), y(player.y));
      context.rotate(player.heading);
      context.fillStyle = '#b9fbde';
      context.strokeStyle = '#122b2b';
      context.beginPath();
      context.moveTo(7, 0);
      context.lineTo(-5, -4);
      context.lineTo(-3, 0);
      context.lineTo(-5, 4);
      context.closePath();
      context.fill();
      context.stroke();
      context.restore();
    }

    return draw;
  }

  function createInstruments() {
    const gold = byId('gold');
    const goldFill = byId('gold-fill');
    const hull = byId('hull');
    const hullFill = byId('hull-fill');
    const cargo = byId('cargo');
    const windReading = byId('wind-reading');
    const windNeedle = byId('wind-needle');
    const sailReading = byId('sail-reading');
    const notice = byId('bearing-notice');
    const dispatch = byId('dispatch');
    const dispatchTitle = byId('dispatch-title');
    const dispatchDetail = byId('dispatch-detail');
    const harborDistance = byId('harbor-distance');
    const announcement = byId('announcement');
    const labelLayer = byId('world-labels');
    const drawChart = createSeaChart(byId('chart'));
    const batteries = ['port', 'starboard'].map(side => ({
      battery: byId(`${side}-battery`), readout: byId(`${side}-reload`), fill: byId(`${side}-fill`)
    }));
    const holds = Array.from({ length: CAPACITY }, () => document.createElement('i'));
    byId('cargo-holds').replaceChildren(...holds);
    putText(byId('gold-goal'), `/ ${formatGold.format(GOAL)} G`);
    const labels = new Map();
    let message;

    function reset() {
      message = undefined;
      announcement.textContent = '';
      labels.clear();
      labelLayer.replaceChildren();
    }

    function setMessage(title, detail, until, kind = 'log') {
      message = { title, detail, until, kind };
      announcement.textContent = `${title}. ${detail}`;
    }

    function describe(events, world) {
      const sink = events.find(event => event.kind === 'sink' && event.enemy);
      const shore = events.find(event => event.kind === 'shore' && !event.enemy);
      const rakingHit = events.find(event => event.kind === 'hit' && event.enemy && event.rake);
      const salvage = events.filter(event => event.kind === 'collect');
      if (world.dock.clock > 0) return;
      if (salvage.length > 0) {
        const value = salvage.reduce((sum, event) => sum + event.value, 0);
        setMessage(`+ ${value} G salvaged`, 'Cargo aboard · bank it at Blackwater', world.time + 3.8);
      } else if (sink) setMessage(`${sink.name} sunk`, 'Sail through floating treasure to collect it', world.time + 4.5);
      else if (shore) setMessage(`${shore.name} struck the hull`, `−${shore.damage} hull · clear the shallows`, world.time + 3.7, 'danger');
      else if (rakingHit) setMessage('Raking hit', 'A bow or stern strike deals extra damage', world.time + 2.0);
    }

    function syncBattery(index, remaining, duration, aligned) {
      const { battery, readout, fill } = batteries[index];
      battery.dataset.ready = String(remaining <= 0);
      battery.dataset.aligned = String(!!aligned);
      putText(readout, remaining > 0 ? `${remaining.toFixed(1)} s` : aligned ? 'In arc' : 'Ready');
      setGauge(fill, 1 - remaining / (duration || RELOAD));
    }

    function syncDispatch(world, frameNotice) {
      let text = frameNotice && { title: frameNotice[0], detail: frameNotice[1], kind: 'log' };
      const { dock } = world;
      if (!text && dock.clock > 0 && (dock.sale || dock.repair)) {
        text = {
          title: dock.sale ? `Cargo sold · +${dock.sale} G` : 'Hull repaired',
          detail: dock.repair ? `Hull repaired · −${dock.repair} G` : 'Gold banked at Blackwater', kind: 'log'
        };
      }
      if (!text && message && world.time < message.until) text = message;
      dispatch.hidden = !text;
      if (!text) return;
      dispatch.dataset.kind = text.kind;
      putText(dispatchTitle, text.title);
      putText(dispatchDetail, text.detail);
    }

    function syncForecast(world) {
      const { player, port, storm, dock } = world;
      const portDistance = distance(player, port);
      const incoming = world.enemies.find(ship => ship.windup > 0 && distance(ship, player) < 430);
      let label = '';
      let kind = 'course';
      if (storm.phase === 'warning') {
        label = `Squall in ${Math.ceil(storm.remaining)} s · trim sail near the reefs`;
        kind = 'storm';
      } else if (storm.phase === 'active') {
        label = 'Squall overhead · gales and low visibility';
        kind = 'storm';
      } else if (dock.inside) label = player.hp === 100 ? 'Moored · Blackwater Port' : 'Moored · repairs cost 2 G per hull';
      else if (dock.near && player.speed > DOCK_SPEED) label = 'Furl sails to dock · press S';
      else if (incoming) {
        label = `${incoming.name} is lining up a broadside`;
        kind = 'storm';
      } else if (world.cargo.length === CAPACITY) label = 'Hold full · return to Blackwater';
      else if (portDistance < SAFE_RADIUS) label = 'Harbor waters · Navy stays outside';
      notice.hidden = !label;
      notice.dataset.kind = kind;
      putText(notice, label);
      const direction = compassPoint(bearing(player, port));
      putText(harborDistance, dock.inside ? 'Moored' : `Harbor ${direction} · ${Math.max(1, Math.round(portDistance / 25))} nm`);
    }

    function positionLabel(key, name, kind, x, y, health) {
      let element = labels.get(key);
      if (!element) {
        element = document.createElement('div');
        element.className = 'world-label';
        element.dataset.kind = kind;
        element.append(document.createTextNode(name));
        if (kind === 'enemy') {
          const rail = document.createElement('i');
          rail.append(document.createElement('b'));
          element.append(rail);
        }
        labelLayer.append(element);
        labels.set(key, element);
      }
      element.hidden = false;
      element.style.left = `${x.toFixed(2)}px`;
      element.style.top = `${y.toFixed(2)}px`;
      if (kind === 'enemy') element.style.setProperty('--hp', health.toFixed(3));
    }

    function showChartLabels(world, view) {
      for (const label of labels.values()) label.hidden = true;
      if (!view) return;
      const visible = (x, y) => x > 58 && x < view.width - 58 && y > 114 && y < view.height - 151;
      for (const ship of world.enemies) {
        if (ship.sink > 0) continue;
        const { x, y } = view.toScreen(ship.x, ship.y - 50 * (ship.visualScale || 1));
        if (visible(x, y)) positionLabel(ship.id, ship.name, 'enemy', x, y, ship.hp / ship.maxHp);
      }
      const { x, y } = view.toScreen(world.port.x - 32, world.port.y - 127);
      if (visible(x, y)) positionLabel('port', world.port.name, 'port', x, y);
    }

    function draw(world, view, frameNotice, aim) {
      const { player } = world;
      putText(gold, formatGold.format(world.gold));
      setGauge(goldFill, world.gold / GOAL);
      putText(hull, `${Math.ceil(player.hp / player.maxHp * 100)}%`);
      setGauge(hullFill, player.hp / player.maxHp);
      hullFill.parentElement.dataset.critical = String(player.hp < 30);
      putText(cargo, `${world.cargo.length} / ${CAPACITY}`);
      holds.forEach((hold, index) => { hold.dataset.filled = String(index < world.cargo.length); });
      putText(windReading, `${compassPoint(world.wind.angle)} · ${Math.round(world.wind.power * 22)} kn`);
      windNeedle.style.setProperty('--wind', `${world.wind.angle + Math.PI / 2}rad`);
      putText(sailReading, `${sailNames[player.sail]} · ${Math.round(player.speed / 8)} kn`);
      syncBattery(0, player.left, player.leftReload, aim?.left);
      syncBattery(1, player.right, player.rightReload, aim?.right);
      syncForecast(world);
      syncDispatch(world, frameNotice);
      showChartLabels(world, view);
      drawChart(world);
    }

    return { describe, draw, reset, setMessage };
  }

  globalThis.TideHelm = { createInstruments, compassPoint };
})();
