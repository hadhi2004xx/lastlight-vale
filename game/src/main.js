// Entry point for LASTLIGHT VALE: wires input, world, wolves and
// rendering into a fixed-timestep loop with title, play and game-over.

import { createWorld } from './world.js';
import { createWolfPack } from './wolves.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';
import { STEP_SECONDS } from './config.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 20261130) | 0;

function fitCanvas() {
  canvas.width = Math.min(1280, window.innerWidth || 1280);
  canvas.height = Math.min(800, window.innerHeight || 800);
  if (shotName) { canvas.width = 1280; canvas.height = 800; }
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const sound = createSound();
const packHooks = { onBite: () => sound.blip('bite') };
let world = createWorld(seed);
let pack = createWolfPack(world.rng, packHooks);
let screen = SCREEN_TITLE;
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const GATHER_SOUND = { pine: 'chop', rock: 'mine', bush: 'pick' };
function gatherWithSound() {
  if (!world.gatherOnce()) return;
  const kind = world.state.chopTarget && world.state.chopTarget.kind;
  if (GATHER_SOUND[kind]) sound.blip(GATHER_SOUND[kind]);
}

function announce(text) { if (statusEl) statusEl.textContent = text; }

function resetGame() {
  world = createWorld(seed);
  pack = createWolfPack(world.rng, packHooks);
  screen = SCREEN_PLAY;
  announce('Day 1. Gather wood, stone and berries before dark.');
}

if (shotName) {
  screen = stageShot(shotName, world, pack) === 'over' ? SCREEN_OVER : SCREEN_PLAY;
  if (shotName === 'cover') screen = SCREEN_PLAY;
  renderer.draw(world, pack.wolves, screen, world.score());
  window.__lastlightReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;
    if (screen === SCREEN_TITLE && input.anyConfirm()) { screen = SCREEN_PLAY; announce('Survive the nights.'); }
    else if (screen === SCREEN_OVER && input.anyConfirm()) resetGame();
    if (input.take('KeyM')) announce(sound.toggleMute() ? 'Sound muted.' : 'Sound on.');
    if (screen === SCREEN_PLAY) {
      if (input.take('KeyE') || input.take('Space')) gatherWithSound();
      if (input.consumeClick()) gatherWithSound();
      if (input.take('KeyF') && world.buildFire()) sound.blip('build');
      if (input.take('KeyB') && world.buildWall()) sound.blip('build');
      if (input.take('KeyQ')) world.eatBerry();
      const dawnsBefore = world.state.dawnCount;
      while (acc >= STEP_SECONDS) {
        world.step(STEP_SECONDS, input.direction());
        pack.step(STEP_SECONDS, world);
        acc -= STEP_SECONDS;
        if (world.state.over) { screen = SCREEN_OVER; announce('Game over. Press Enter to try again.'); break; }
      }
      if (world.state.dawnCount > dawnsBefore) sound.blip('dawn');
    } else acc = 0;
    world.state.soundMuted = sound.muted;
    renderer.draw(world, pack.wolves, screen, world.score());
  }
  announce('LASTLIGHT VALE. Press Enter to begin.');
  requestAnimationFrame(frame);
}

// Test hooks used by the local verify script only.
window.__lastlight = { get world() { return world; }, get pack() { return pack; }, resetGame, get screen() { return screen; }, sound };
