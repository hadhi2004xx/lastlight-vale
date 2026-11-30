// Deterministic screenshot scenes for LASTLIGHT VALE, selected with
// ?shot=cover|night|gather|dawn. Each scene builds a real mid-game
// state through the game's own rules, then freezes it for capture.

import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { NODE_PINE } from './world.js';

function placeNear(world, kind, dx, dy) {
  const s = world.state;
  const node = s.nodes.find((n) => n.alive && n.kind === kind);
  if (node) { node.x = s.player.x + dx; node.y = s.player.y + dy; }
  return node;
}

function stockAndBuild(world) {
  const s = world.state;
  s.inv.wood = 14; s.inv.stone = 8; s.inv.berry = 4;
  s.gathered = 9; s.built = 0;
  world.buildFire();
  s.player.x -= 60;
  world.buildWall();
  world.buildWall();
  s.inv.wood = 8; s.inv.stone = 5; s.inv.berry = 4;
  s.gathered = 9;
}

export function stageShot(name, world, pack) {
  const s = world.state;
  s.player.x = WORLD_WIDTH / 2; s.player.y = WORLD_HEIGHT / 2;
  if (name === 'night') {
    stockAndBuild(world);
    s.cyclePos = 0.78; s.day = 2;
    s.player.hp = 64; s.player.hunger = 48;
    s.inv.wood = 6; s.inv.stone = 3; s.inv.berry = 2;
    world.state.message = 'Wolf at the firelight edge. Stay close to the fire.';
    world.state.messageTimer = 99;
    pack.wolves.length = 0;
    pack.wolves.push({ x: s.player.x + 196, y: s.player.y - 30, hp: 30, biteTimer: 0, wobble: 1.2 });
    pack.wolves.push({ x: s.player.x - 320, y: s.player.y + 150, hp: 30, biteTimer: 0, wobble: 3.1 });
    return 'play';
  }
  if (name === 'gather') {
    s.cyclePos = 0.22; s.day = 1;
    s.inv.wood = 6; s.inv.stone = 2; s.inv.berry = 3; s.gathered = 4;
    s.player.hunger = 74;
    const pine = placeNear(world, NODE_PINE, 42, -6);
    if (pine) { pine.hp = 1; s.chopTarget = pine; s.chopProgress = 0.8; s.player.swing = 0.2; s.player.face = 1; }
    s.message = 'Chopping pine... +2 wood when it falls'; s.messageTimer = 99;
    return 'play';
  }
  if (name === 'dawn') {
    stockAndBuild(world);
    s.cyclePos = 0.965; s.day = 3;
    s.player.hp = 38; s.player.hunger = 22;
    s.inv.wood = 4; s.inv.stone = 2; s.inv.berry = 1;
    s.killsSurvived = 2; s.dawnCount = 2; s.dawnBonus = 50; s.over = true;
    s.message = ''; s.messageTimer = 0;
    return 'over';
  }
  // cover (default): bright day, stocked, fire and palisade built.
  stockAndBuild(world);
  s.cyclePos = 0.2; s.day = 1;
  s.player.hp = 100; s.player.hunger = 82;
  placeNear(world, 'bush', -90, 60);
  placeNear(world, 'rock', 120, 70);
  s.message = 'Daylight. Camp built. Gather more before dark falls.'; s.messageTimer = 99;
  return 'play';
}
