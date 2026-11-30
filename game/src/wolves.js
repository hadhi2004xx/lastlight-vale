// Shadow wolf behaviour for LASTLIGHT VALE.
// Wolves slip in from the treeline at night, circle the keeper, and
// bite when the keeper stands outside every campfire's light.

import { WORLD_WIDTH, WORLD_HEIGHT, WOLF_SPEED, WOLF_DAMAGE_PER_SECOND, FIRE_LIGHT_RADIUS } from './config.js';
import { isNightAt } from './world.js';

export function createWolfPack(rng, hooks = {}) {
  const wolves = [];
  let spawnTimer = 2;

  function spawnOne(state) {
    const side = rng.nextInt(0, 3);
    let x = 40; let y = 40;
    if (side === 0) { x = rng.nextRange(0, WORLD_WIDTH); y = 36; }
    if (side === 1) { x = rng.nextRange(0, WORLD_WIDTH); y = WORLD_HEIGHT - 36; }
    if (side === 2) { x = 36; y = rng.nextRange(0, WORLD_HEIGHT); }
    if (side === 3) { x = WORLD_WIDTH - 36; y = rng.nextRange(0, WORLD_HEIGHT); }
    // Spawn near the keeper's edge of sight when possible, for fair warning.
    const p = state.player;
    if (Math.hypot(x - p.x, y - p.y) > 620) { x = p.x + (x > p.x ? 430 : -430); y = p.y + rng.nextRange(-260, 260); }
    wolves.push({ x, y, hp: 30, biteTimer: 0, wobble: rng.nextFloat() * 6.28 });
  }

  function step(dt, world) {
    const state = world.state;
    const night = isNightAt(state.cyclePos);
    if (!night) {
      // Wolves retreat at dawn and dusk.
      for (const w of wolves) { w.x += (w.x - state.player.x) * dt * 0.7; w.y += (w.y - state.player.y) * dt * 0.7; }
      if (state.cyclePos < 0.6 && wolves.length) wolves.length = 0;
      return;
    }
    spawnTimer -= dt;
    const wanted = 1 + Math.min(3, state.day);
    if (spawnTimer <= 0 && wolves.length < wanted) { spawnOne(state); spawnTimer = 3.5; }
    const p = state.player;
    for (const w of wolves) {
      w.wobble += dt * 3;
      const dx = p.x - w.x; const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const fireDist = world.distToFire(w.x, w.y);
      const repelled = fireDist < FIRE_LIGHT_RADIUS * 0.92;
      if (repelled) {
        w.x -= (dx / d) * WOLF_SPEED * 0.8 * dt;
        w.y -= (dy / d) * WOLF_SPEED * 0.8 * dt;
      } else if (d > 30) {
        w.x += (dx / d) * WOLF_SPEED * dt + Math.sin(w.wobble) * 8 * dt;
        w.y += (dy / d) * WOLF_SPEED * dt;
      } else {
        w.biteTimer -= dt;
        if (w.biteTimer <= 0) { p.hp -= WOLF_DAMAGE_PER_SECOND * 0.5; w.biteTimer = 0.5; if (hooks.onBite) hooks.onBite(); if (p.hp <= 0) { p.hp = 0; state.over = true; } }
      }
      // Walls block a wolf's direct path a little.
      for (const wall of state.walls) {
        const wd = Math.hypot(wall.x - w.x, wall.y - w.y);
        if (wd < 26) { w.x += (w.x - wall.x) / (wd || 1) * 40 * dt; w.y += (w.y - wall.y) / (wd || 1) * 40 * dt; }
      }
    }
  }

  return { wolves, step, spawnOne };
}
