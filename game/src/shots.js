// Screenshot staging for LASTLIGHT VALE. Each scene puts a freshly
// created world into a believable mid-game moment using only the
// world's own building actions and plain state writes, so the four
// captured frames show real play states rather than mock-ups.

import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { NODE_PINE } from './world.js';

function centrePlayer(state) {
  state.player.x = WORLD_WIDTH / 2;
  state.player.y = WORLD_HEIGHT / 2;
}

function firstLiving(state, kind) {
  for (const node of state.nodes) {
    if (node.alive && node.kind === kind) return node;
  }
  return null;
}

// The camp every staged scene starts from: a stocked keeper builds a
// campfire, steps back from it, and raises two palisade walls. The
// tallies are then set to the values a keeper would hold just after
// that work, with three structures built in total.
function buildCamp(world) {
  const state = world.state;
  state.inv.wood = 14;
  state.inv.stone = 8;
  state.inv.berry = 4;
  state.gathered = 9;
  world.buildFire();
  state.player.x -= 60;
  world.buildWall();
  world.buildWall();
  state.inv.wood = 8;
  state.inv.stone = 5;
  state.inv.berry = 4;
  state.gathered = 9;
}

export function stageShot(name, world, pack) {
  const state = world.state;
  centrePlayer(state);

  if (name === 'night') {
    buildCamp(world);
    state.cyclePos = 0.78;
    state.day = 2;
    state.player.hp = 64;
    state.player.hunger = 48;
    state.inv.wood = 6;
    state.inv.stone = 3;
    state.inv.berry = 2;
    state.message = 'Wolf at the firelight edge. Stay close to the fire.';
    state.messageTimer = 99;
    pack.wolves.length = 0;
    pack.wolves.push(
      { x: state.player.x + 196, y: state.player.y - 30, hp: 30, biteTimer: 0, wobble: 1.2 },
      { x: state.player.x - 320, y: state.player.y + 150, hp: 30, biteTimer: 0, wobble: 3.1 },
    );
    return 'play';
  }

  if (name === 'gather') {
    state.cyclePos = 0.22;
    state.day = 1;
    state.inv.wood = 6;
    state.inv.stone = 2;
    state.inv.berry = 3;
    state.gathered = 4;
    state.player.hunger = 74;
    const pine = firstLiving(state, NODE_PINE);
    if (pine) {
      pine.x = state.player.x + 42;
      pine.y = state.player.y - 6;
      pine.hp = 1;
      state.chopTarget = pine;
    }
    state.chopProgress = 0.8;
    state.player.swing = 0.2;
    state.player.face = 1;
    state.message = 'Chopping pine... +2 wood when it falls';
    state.messageTimer = 99;
    return 'play';
  }

  if (name === 'dawn') {
    buildCamp(world);
    state.cyclePos = 0.965;
    state.day = 3;
    state.player.hp = 38;
    state.player.hunger = 22;
    state.inv.wood = 4;
    state.inv.stone = 2;
    state.inv.berry = 1;
    state.killsSurvived = 2;
    state.dawnCount = 2;
    state.dawnBonus = 50;
    state.over = true;
    state.message = '';
    state.messageTimer = 0;
    return 'over';
  }

  // Cover, and the fallback for any unrecognised name: broad daylight
  // over a finished camp, with raw materials still in easy reach.
  buildCamp(world);
  state.cyclePos = 0.2;
  state.day = 1;
  state.player.hp = 100;
  state.player.hunger = 82;
  const bush = firstLiving(state, 'bush');
  if (bush) {
    bush.x = state.player.x - 90;
    bush.y = state.player.y + 60;
  }
  const rock = firstLiving(state, 'rock');
  if (rock) {
    rock.x = state.player.x + 120;
    rock.y = state.player.y + 70;
  }
  state.message = 'Daylight. Camp built. Gather more before dark falls.';
  state.messageTimer = 99;
  return 'play';
}
