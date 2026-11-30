// World generation and survival simulation for LASTLIGHT VALE.
// Owns the vale layout, the keeper, resources, building and the clock.

import { createRng } from './rng.js';
import {
  WORLD_WIDTH, WORLD_HEIGHT, DAY_CYCLE_SECONDS, DAY_END, NIGHT_END,
  PLAYER_SPEED, PLAYER_RADIUS, INTERACT_RANGE, FIRE_COST, WALL_COST,
  BERRY_FOOD, FIRE_LIGHT_RADIUS,
} from './config.js';

export const NODE_PINE = 'pine';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';

export function phaseAt(cyclePos) {
  if (cyclePos < DAY_END) return 'day';
  if (cyclePos < 0.64) return 'dusk';
  if (cyclePos < NIGHT_END) return 'night';
  return 'dawn';
}

export function isNightAt(cyclePos) {
  return cyclePos >= 0.64 && cyclePos < NIGHT_END;
}

export function createWorld(seed) {
  const rng = createRng(seed);
  const nodes = [];
  function scatter(kind, count, radius) {
    for (let i = 0; i < count; i += 1) {
      const x = rng.nextRange(70, WORLD_WIDTH - 70);
      const y = rng.nextRange(70, WORLD_HEIGHT - 70);
      const dx = x - WORLD_WIDTH / 2;
      const dy = y - WORLD_HEIGHT / 2;
      if (dx * dx + dy * dy < 150 * 150) continue;
      nodes.push({ kind, x, y, radius, hp: kind === NODE_PINE ? 3 : kind === NODE_ROCK ? 3 : 2, alive: true, sway: rng.nextFloat() * 6.28 });
    }
  }
  scatter(NODE_PINE, 95, 16);
  scatter(NODE_ROCK, 42, 15);
  scatter(NODE_BUSH, 38, 14);

  const state = {
    seed,
    time: 0,
    cyclePos: 0.18,
    day: 1,
    player: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, hp: 100, hunger: 82, face: 1, moving: false, swing: 0 },
    inv: { wood: 0, stone: 0, berry: 2 },
    nodes,
    fires: [],
    walls: [],
    gathered: 0,
    built: 0,
    killsSurvived: 0,
    dawnCount: 0,
    dawnBonus: 0,
    banner: '',
    bannerTimer: 0,
    soundMuted: false,
    message: '',
    messageTimer: 0,
    over: false,
    chopTarget: null,
    chopProgress: 0,
  };

  function nearestNode() {
    let best = null;
    let bestDist = INTERACT_RANGE;
    for (const n of state.nodes) {
      if (!n.alive) continue;
      const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
      if (d < bestDist) { bestDist = d; best = n; }
    }
    return best;
  }

  function gatherOnce() {
    const node = nearestNode();
    if (!node) { setMessage('Nothing in reach. Walk to a pine, rock or berry bush.'); return false; }
    node.hp -= 1;
    state.chopTarget = node;
    state.chopProgress = 1;
    state.player.swing = 0.28;
    if (node.hp > 0) { setMessage(node.kind === NODE_PINE ? 'Chopping pine...' : node.kind === NODE_ROCK ? 'Mining stone...' : 'Picking emberberries...'); return true; }
    node.alive = false;
    if (node.kind === NODE_PINE) { state.inv.wood += 2; setMessage('+2 wood from pine'); }
    if (node.kind === NODE_ROCK) { state.inv.stone += 2; setMessage('+2 stone from rock'); }
    if (node.kind === NODE_BUSH) { state.inv.berry += 3; setMessage('+3 emberberries'); }
    state.gathered += 1;
    return true;
  }

  function setMessage(text) { state.message = text; state.messageTimer = 2.6; }

  function buildFire() {
    if (state.inv.wood < FIRE_COST.wood || state.inv.stone < FIRE_COST.stone) { setMessage('Campfire needs 5 wood + 3 stone'); return false; }
    state.inv.wood -= FIRE_COST.wood; state.inv.stone -= FIRE_COST.stone;
    state.fires.push({ x: state.player.x + state.player.face * 34, y: state.player.y + 10, flicker: rng.nextFloat() * 6.28 });
    state.built += 1; setMessage('Campfire lit. Its light holds the wolves back.'); return true;
  }

  function buildWall() {
    if (state.inv.wood < WALL_COST.wood) { setMessage('Palisade wall needs 3 wood'); return false; }
    state.inv.wood -= WALL_COST.wood;
    state.walls.push({ x: state.player.x + state.player.face * 30, y: state.player.y, hp: 40 });
    state.built += 1; setMessage('Palisade wall raised.'); return true;
  }

  function eatBerry() {
    if (state.inv.berry <= 0) { setMessage('No emberberries left. Pick a red bush.'); return false; }
    if (state.player.hunger >= 99) { setMessage('Already full.'); return false; }
    state.inv.berry -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + BERRY_FOOD);
    setMessage('Ate an emberberry. Hunger restored.'); return true;
  }

  function distToFire(x, y) {
    let best = Infinity;
    for (const f of state.fires) best = Math.min(best, Math.hypot(f.x - x, f.y - y));
    return best;
  }

  function score() {
    return (state.day - 1) * 100 + state.gathered * 6 + state.built * 14 + Math.floor(state.time) + state.dawnBonus;
  }

  function step(dt, move) {
    if (state.over) return;
    state.time += dt;
    const prev = state.cyclePos;
    state.cyclePos += dt / DAY_CYCLE_SECONDS;
    if (state.cyclePos >= 1) { state.cyclePos -= 1; state.day += 1; setMessage('Dawn breaks. Day ' + state.day + ' begins.'); }
    if (prev < NIGHT_END && state.cyclePos >= NIGHT_END) {
      // The night is survived: bank the dawn bonus and flash the banner.
      state.killsSurvived += 1;
      state.dawnCount += 1;
      state.dawnBonus += 25;
      state.banner = 'DAWN +25';
      state.bannerTimer = 3.2;
    }
    const p = state.player;
    const len = Math.hypot(move.x, move.y) || 1;
    p.moving = move.x !== 0 || move.y !== 0;
    if (p.moving) {
      p.x += (move.x / len) * PLAYER_SPEED * dt;
      p.y += (move.y / len) * PLAYER_SPEED * dt;
      if (move.x !== 0) p.face = move.x > 0 ? 1 : -1;
    }
    p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, p.x));
    p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, p.y));
    if (p.swing > 0) p.swing -= dt;
    if (state.chopProgress > 0) state.chopProgress = Math.max(0, state.chopProgress - dt * 2);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    const night = isNightAt(state.cyclePos);
    p.hunger = Math.max(0, p.hunger - dt * (night ? 0.85 : 0.5));
    if (p.hunger <= 0) p.hp -= dt * 4.5;
    const nearFire = distToFire(p.x, p.y) < FIRE_LIGHT_RADIUS;
    if (nearFire && p.hp < 100) p.hp = Math.min(100, p.hp + dt * 1.6);
    if (p.hp <= 0) { p.hp = 0; state.over = true; }
  }

  return { state, gatherOnce, buildFire, buildWall, eatBerry, nearestNode, distToFire, score, step, rng };
}
