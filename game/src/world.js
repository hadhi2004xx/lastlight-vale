// World simulation for LASTLIGHT VALE: the vale floor plan, the
// keeper, gathering, building, eating, and the day and night clock.
// Everything here is deterministic for a given seed; the seeded
// generator handed in at creation is the only source of randomness.

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  DAY_CYCLE_SECONDS,
  DAY_END,
  DUSK_END,
  NIGHT_END,
  PLAYER_SPEED,
  PLAYER_RADIUS,
  INTERACT_RANGE,
  FIRE_LIGHT_RADIUS,
  FIRE_COST,
  WALL_COST,
  BERRY_FOOD,
} from './config.js';
import { createRng } from './rng.js';

export const NODE_PINE = 'pine';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';

// Where a position inside the cycle falls. Night runs from DUSK_END
// until NIGHT_END, dawn is the tail of the cycle, dusk is the stretch
// after DAY_END, and everything before that is full daylight.
export function phaseAt(cyclePos) {
  if (cyclePos >= NIGHT_END) return 'dawn';
  if (cyclePos >= DUSK_END) return 'night';
  if (cyclePos >= DAY_END) return 'dusk';
  return 'day';
}

export function isNightAt(cyclePos) {
  return cyclePos >= DUSK_END && cyclePos < NIGHT_END;
}

// Per kind bookkeeping: drawing is the renderer's concern, here we
// only need a node's footprint, how many hits it takes, what a
// finished node drops, and the wording shown while it is worked.
const NODE_KINDS = [
  { kind: NODE_PINE, count: 95, radius: 16, hits: 3, drop: 'wood', amount: 2, verb: 'Chopping pine...' },
  { kind: NODE_ROCK, count: 42, radius: 15, hits: 3, drop: 'stone', amount: 2, verb: 'Mining stone...' },
  { kind: NODE_BUSH, count: 38, radius: 14, hits: 2, drop: 'berry', amount: 3, verb: 'Picking emberberries...' },
];

function kindSpec(kind) {
  for (const spec of NODE_KINDS) {
    if (spec.kind === kind) return spec;
  }
  return NODE_KINDS[0];
}

export function createWorld(seed) {
  const rng = createRng(seed);
  const homeX = WORLD_WIDTH / 2;
  const homeY = WORLD_HEIGHT / 2;

  const state = {
    player: { x: homeX, y: homeY, hp: 100, hunger: 82, face: 1, moving: false, swing: 0 },
    inv: { wood: 0, stone: 0, berry: 0 },
    nodes: [],
    fires: [],
    walls: [],
    cyclePos: 0.2,
    day: 1,
    time: 0,
    gathered: 0,
    built: 0,
    killsSurvived: 0,
    dawnCount: 0,
    dawnBonus: 0,
    banner: '',
    bannerTimer: 0,
    message: '',
    messageTimer: 0,
    chopTarget: null,
    chopProgress: 0,
    over: false,
    soundMuted: false,
  };

  // Scatter one node, retrying until the spot sits a fair walk from
  // the spawn clearing so the keeper does not start inside a thicket.
  function scatter(spec) {
    let x = homeX;
    let y = homeY;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      x = rng.nextRange(48, WORLD_WIDTH - 48);
      y = rng.nextRange(48, WORLD_HEIGHT - 48);
      if (Math.hypot(x - homeX, y - homeY) >= 120) break;
    }
    state.nodes.push({
      kind: spec.kind,
      x,
      y,
      radius: spec.radius,
      hp: spec.hits,
      alive: true,
      sway: rng.nextFloat() * 6.283,
    });
  }

  for (const spec of NODE_KINDS) {
    for (let i = 0; i < spec.count; i += 1) scatter(spec);
  }

  function say(text, seconds) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function nearestNode() {
    const p = state.player;
    let best = null;
    let bestDist = INTERACT_RANGE;
    for (const node of state.nodes) {
      if (!node.alive) continue;
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d <= bestDist) {
        best = node;
        bestDist = d;
      }
    }
    return best;
  }

  // One call is one swing of the tool. A node already being worked is
  // kept as the target while it stands; a fresh swing looks for the
  // closest node in reach instead.
  function gatherOnce() {
    let target = state.chopTarget;
    if (!target || !target.alive) target = nearestNode();
    if (!target) {
      state.chopTarget = null;
      state.chopProgress = 0;
      return false;
    }
    const spec = kindSpec(target.kind);
    state.chopTarget = target;
    target.hp -= 1;
    state.player.swing = 0.28;
    say(spec.verb, 2.4);
    if (target.hp > 0) {
      state.chopProgress = 1 - target.hp / spec.hits;
      return true;
    }
    target.alive = false;
    state.inv[spec.drop] += spec.amount;
    state.gathered += spec.amount;
    state.chopTarget = null;
    state.chopProgress = 0;
    return true;
  }

  function buildFire() {
    if (state.inv.wood < FIRE_COST.wood || state.inv.stone < FIRE_COST.stone) {
      say('Campfire needs 5 wood + 3 stone', 2.6);
      return false;
    }
    state.inv.wood -= FIRE_COST.wood;
    state.inv.stone -= FIRE_COST.stone;
    const p = state.player;
    state.fires.push({ x: p.x + p.face * 34, y: p.y + 10, flicker: rng.nextRange(0, 6.283) });
    state.built += 1;
    return true;
  }

  function buildWall() {
    if (state.inv.wood < WALL_COST.wood) {
      say('Palisade wall needs 3 wood', 2.6);
      return false;
    }
    state.inv.wood -= WALL_COST.wood;
    const p = state.player;
    state.walls.push({ x: p.x + p.face * 30, y: p.y, hp: 40 });
    state.built += 1;
    return true;
  }

  function eatBerry() {
    if (state.player.hunger >= 99) {
      say('Already full.', 2.2);
      return false;
    }
    if (state.inv.berry <= 0) {
      say('No berries left.', 2.2);
      return false;
    }
    state.inv.berry -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + BERRY_FOOD);
    return true;
  }

  function distToFire(x, y) {
    let nearest = Infinity;
    for (const fire of state.fires) {
      const d = Math.hypot(fire.x - x, fire.y - y);
      if (d < nearest) nearest = d;
    }
    return nearest;
  }

  function score() {
    return (state.day - 1) * 100
      + state.gathered * 6
      + state.built * 14
      + Math.floor(state.time)
      + state.dawnBonus;
  }

  function step(dt, dir) {
    const p = state.player;
    state.time += dt;

    // Clock first: crossing the end of the night pays the dawn bonus
    // exactly once, then the position wraps into the next day.
    const before = state.cyclePos;
    state.cyclePos += dt / DAY_CYCLE_SECONDS;
    if (before < NIGHT_END && state.cyclePos >= NIGHT_END) {
      state.dawnCount += 1;
      state.dawnBonus += 25;
      state.banner = 'DAWN +25';
      state.bannerTimer = 3.2;
    }
    if (state.cyclePos >= 1) {
      state.cyclePos -= 1;
      state.day += 1;
    }

    // Movement, with diagonals trimmed back to walking pace and the
    // keeper kept a body width inside the vale boundary.
    const len = Math.hypot(dir.x, dir.y);
    p.moving = len > 0;
    if (len > 0) {
      const scale = len > 1 ? len : 1;
      p.x += (dir.x / scale) * PLAYER_SPEED * dt;
      p.y += (dir.y / scale) * PLAYER_SPEED * dt;
      if (dir.x !== 0) p.face = dir.x > 0 ? 1 : -1;
    }
    p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, p.x));
    p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, p.y));
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt);

    // Hunger runs faster after dark. An empty belly eats into health,
    // while standing in firelight mends it again.
    const drain = isNightAt(state.cyclePos) ? 0.85 : 0.5;
    p.hunger = Math.max(0, p.hunger - dt * drain);
    if (p.hunger <= 0) p.hp -= dt * 4.5;
    if (distToFire(p.x, p.y) <= FIRE_LIGHT_RADIUS) {
      p.hp = Math.min(100, p.hp + dt * 1.6);
    }
    if (p.hp <= 0) {
      p.hp = 0;
      state.over = true;
    }

    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
  }

  return { state, rng, gatherOnce, buildFire, buildWall, eatBerry, nearestNode, distToFire, score, step };
}
