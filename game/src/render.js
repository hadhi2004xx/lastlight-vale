// Canvas rendering for LASTLIGHT VALE: the vale, the keeper, built
// structures, wolves, firelight at night, and the tabular HUD.

import { PALETTE, WORLD_WIDTH, WORLD_HEIGHT, FIRE_LIGHT_RADIUS } from './config.js';
import { phaseAt, isNightAt, NODE_PINE, NODE_ROCK, NODE_BUSH } from './world.js';
import { createRng, hashSeedFromText } from './rng.js';

// Fireflies: a fixed table of drift parameters from a dedicated seeded
// RNG, so every night shows the same motes in the same orbits. A mote's
// position is a pure function of the fire it circles and the sim clock.
const FIREFLIES = (() => {
  const r = createRng(hashSeedFromText('lastlight-fireflies'));
  const flies = [];
  for (let i = 0; i < 22; i += 1) {
    flies.push({
      angle: r.nextFloat() * 6.283,
      radius: r.nextRange(26, FIRE_LIGHT_RADIUS - 18),
      speed: r.nextRange(0.12, 0.38) * (r.nextFloat() < 0.5 ? -1 : 1),
      phase: r.nextFloat() * 6.283,
      size: r.nextRange(1.2, 2.5),
    });
  }
  return flies;
})();

function drawFireflies(ctx, fx, fy, t, strength) {
  for (const f of FIREFLIES) {
    const a = f.angle + t * f.speed;
    const x = fx + Math.cos(a) * f.radius + Math.sin(t * 0.7 + f.phase) * 7;
    const y = fy + Math.sin(a) * f.radius * 0.82 + Math.cos(t * 0.9 + f.phase) * 5;
    const glow = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + f.phase));
    ctx.fillStyle = `rgba(255,210,122,${(glow * strength).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, f.size, 0, 6.29); ctx.fill();
    ctx.fillStyle = `rgba(255,240,190,${(glow * strength * 0.9).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, f.size * 0.45, 0, 6.29); ctx.fill();
  }
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,20,15,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(236,229,211,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(236,229,211,0.9)';
  ctx.font = '700 11px monospace';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = '#2a2f2a'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, w * frac), h);
  ctx.strokeStyle = 'rgba(236,229,211,0.6)'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#101812'; ctx.font = '700 10px monospace';
  ctx.fillText(valueText, x + 5, y + h - 3);
}
function drawPine(ctx, n, t) {
  const sway = Math.sin(t * 0.8 + n.sway) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 16, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4632'; ctx.fillRect(n.x - 3, n.y - 2, 6, 12);
  ctx.fillStyle = PALETTE.spruceDark;
  for (let i = 0; i < 3; i += 1) {
    const wdt = 30 - i * 6; const yy = n.y - 6 - i * 11;
    ctx.beginPath(); ctx.moveTo(n.x - wdt / 2 + sway * i * 0.4, yy + 10); ctx.lineTo(n.x + sway, yy - 10); ctx.lineTo(n.x + wdt / 2 + sway * i * 0.4, yy + 10); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.spruceLight; ctx.fillRect(n.x - 1, n.y - 38, 2, 6);
  if (n.hp < 3) { ctx.fillStyle = PALETTE.amber; ctx.fillRect(n.x - 8, n.y + 12, 16, 3); }
}
function drawRock(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 8, 16, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.stone; ctx.beginPath(); ctx.moveTo(n.x - 15, n.y + 8); ctx.lineTo(n.x - 8, n.y - 8); ctx.lineTo(n.x + 4, n.y - 13); ctx.lineTo(n.x + 15, n.y + 2); ctx.lineTo(n.x + 12, n.y + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b7bcbb'; ctx.fillRect(n.x - 6, n.y - 9, 8, 4);
}
function drawBush(ctx, n) {
  ctx.fillStyle = PALETTE.spruce; ctx.beginPath(); ctx.arc(n.x, n.y, 14, 0, 6.29); ctx.arc(n.x - 10, n.y + 4, 10, 0, 6.29); ctx.arc(n.x + 10, n.y + 4, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.berry;
  const pts = [[-6, -4], [5, -7], [0, 4], [9, 3], [-10, 5]];
  for (const [dx, dy] of pts) { ctx.beginPath(); ctx.arc(n.x + dx, n.y + dy, 3.2, 0, 6.29); ctx.fill(); }
}
function drawFire(ctx, f, t) {
  ctx.fillStyle = '#4a3826'; ctx.fillRect(f.x - 14, f.y + 4, 28, 5);
  ctx.fillStyle = PALETTE.stone; ctx.beginPath(); ctx.arc(f.x - 13, f.y + 3, 4, 0, 6.29); ctx.arc(f.x + 13, f.y + 3, 4, 0, 6.29); ctx.arc(f.x, f.y + 8, 4, 0, 6.29); ctx.fill();
  const fl = 1 + Math.sin(t * 9 + f.flicker) * 0.18;
  ctx.fillStyle = '#d96f26'; ctx.beginPath(); ctx.moveTo(f.x - 8, f.y + 4); ctx.lineTo(f.x, f.y - 16 * fl); ctx.lineTo(f.x + 8, f.y + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.amberHot; ctx.beginPath(); ctx.moveTo(f.x - 4, f.y + 4); ctx.lineTo(f.x, f.y - 9 * fl); ctx.lineTo(f.x + 4, f.y + 4); ctx.closePath(); ctx.fill();
}
function drawWall(ctx, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(w.x - 16, w.y + 8, 34, 5);
  ctx.fillStyle = '#7a5c38';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(w.x - 16 + i * 9, w.y - 14, 6, 24);
  ctx.fillStyle = '#966f42'; ctx.fillRect(w.x - 17, w.y - 4, 36, 4);
}
function drawKeeper(ctx, p, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 13, 5, 0, 0, 6.29); ctx.fill();
  const bob = p.moving ? Math.sin(t * 10) * 2 : 0;
  ctx.fillStyle = '#31473a'; ctx.fillRect(p.x - 9, p.y - 4 + bob, 18, 16);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(p.x - 9, p.y + 1 + bob, 18, 3);
  ctx.fillStyle = '#d9b48c'; ctx.beginPath(); ctx.arc(p.x, p.y - 11 + bob, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#243528'; ctx.beginPath(); ctx.arc(p.x, p.y - 14 + bob, 8, 3.4, 6.0); ctx.fill();
  ctx.fillStyle = '#101812'; ctx.fillRect(p.x + p.face * 3 - 1, p.y - 11 + bob, 2, 2);
  if (p.swing > 0) { ctx.strokeStyle = '#c9c0a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + p.face * 10, p.y); ctx.lineTo(p.x + p.face * 24, p.y - 12); ctx.stroke(); }
}
function drawWolf(ctx, w, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(w.x, w.y + 10, 18, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.wolf; ctx.beginPath(); ctx.ellipse(w.x, w.y, 19, 10, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 16, w.y - 4, 8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w.x + 10, w.y - 10); ctx.lineTo(w.x + 13, w.y - 18); ctx.lineTo(w.x + 16, w.y - 10); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w.x - 18, w.y - 2); ctx.lineTo(w.x - 28, w.y - 8 + Math.sin(t * 6 + w.wobble) * 2); ctx.lineTo(w.x - 18, w.y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffcf5e'; ctx.fillRect(w.x + 17, w.y - 6, 3, 3);
  ctx.fillStyle = '#e8e2cf'; ctx.fillRect(w.x + 21, w.y + 1, 4, 2);
  ctx.fillStyle = '#c94f42'; ctx.font = '700 9px monospace'; ctx.fillText('SHADOW WOLF', w.x - 28, w.y - 22);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(world, wolves, screen, score) {
    const W = canvas.width; const H = canvas.height;
    const s = world.state; const p = s.player;
    const camX = Math.max(0, Math.min(WORLD_WIDTH - W, p.x - W / 2));
    const camY = Math.max(0, Math.min(WORLD_HEIGHT - H, p.y - H / 2));
    const phase = phaseAt(s.cyclePos);
    const night = isNightAt(s.cyclePos);
    // Ground
    ctx.fillStyle = night ? '#22344a' : phase === 'dusk' || phase === 'dawn' ? '#6d7a52' : PALETTE.meadow;
    ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);
    // Meadow patches + path through centre
    ctx.fillStyle = night ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    for (let gx = 0; gx < WORLD_WIDTH; gx += 160) for (let gy = 0; gy < WORLD_HEIGHT; gy += 160) if ((gx + gy) % 320 === 0) ctx.fillRect(gx, gy, 120, 80);
    ctx.fillStyle = night ? '#2b3d55' : '#8a7a58';
    ctx.fillRect(0, WORLD_HEIGHT / 2 - 18, WORLD_WIDTH, 36);
    ctx.fillRect(WORLD_WIDTH / 2 - 18, 0, 36, WORLD_HEIGHT);
    // Nodes sorted by y for depth
    const visible = s.nodes.filter((n) => n.alive && n.x > camX - 60 && n.x < camX + W + 60 && n.y > camY - 60 && n.y < camY + H + 60).sort((a, b) => a.y - b.y);
    for (const n of visible) { if (n.kind === NODE_PINE) drawPine(ctx, n, s.time); else if (n.kind === NODE_ROCK) drawRock(ctx, n); else drawBush(ctx, n); }
    for (const w of s.walls) drawWall(ctx, w);
    for (const f of s.fires) drawFire(ctx, f, s.time);
    // Interact hint ring
    const near = world.nearestNode();
    if (near && screen === 'play') { ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(near.x, near.y, 22 + Math.sin(s.time * 5) * 2, 0, 6.29); ctx.stroke(); }
    for (const w of wolves) if (w.x > camX - 60 && w.x < camX + W + 60) drawWolf(ctx, w, s.time);
    drawKeeper(ctx, p, s.time);
    ctx.restore();
    // Night darkness + firelight holes
    if (night || phase === 'dusk') {
      const alpha = night ? 0.62 : 0.28;
      ctx.fillStyle = `rgba(9,17,34,${alpha})`; ctx.fillRect(0, 0, W, H);
      // Warm glow inside firelight, then redraw the fires and keeper
      // over the darkness so the safe circle reads clearly at a glance.
      for (const f of s.fires) {
        const fx = f.x - camX; const fy = f.y - camY;
        const g = ctx.createRadialGradient(fx, fy, 8, fx, fy, FIRE_LIGHT_RADIUS);
        g.addColorStop(0, 'rgba(242,163,60,0.42)'); g.addColorStop(1, 'rgba(242,163,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, FIRE_LIGHT_RADIUS, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(fx, fy, FIRE_LIGHT_RADIUS * 0.92, 0, 6.29); ctx.stroke();
        drawFireflies(ctx, fx, fy, s.time, night ? 1 : 0.45);
      }
      ctx.save(); ctx.translate(-camX, -camY);
      for (const f of s.fires) drawFire(ctx, f, s.time);
      for (const w of wolves) drawWolf(ctx, w, s.time);
      drawKeeper(ctx, p, s.time);
      ctx.restore();
      // Re-draw wolves eyes hint at edge is handled in world pass; add vignette label handled by HUD.
    }
    drawHud(ctx, W, H, world, screen, score, phase, night);
    if (screen === SCREEN_TITLE) drawTitle(ctx, W, H);
    if (screen === SCREEN_OVER || s.over) drawOver(ctx, W, H, world, score);
  }
  return { draw };
}

function drawHud(ctx, W, H, world, screen, score, phase, night) {
  const s = world.state; const p = s.player;
  panel(ctx, 12, 12, 252, 104);
  ctx.fillStyle = PALETTE.bone; ctx.font = '700 13px monospace'; ctx.fillText('LASTLIGHT VALE', 22, 32);
  ctx.font = '11px monospace'; ctx.fillStyle = PALETTE.boneDim;
  const phaseLabel = phase.toUpperCase();
  ctx.fillText(`DAY ${s.day}  -  ${phaseLabel}`, 22, 48);
  bar(ctx, 22, 68, 150, 13, p.hp / 100, '#c94f42', 'HEALTH', `${Math.ceil(p.hp)} / 100`);
  bar(ctx, 22, 102, 150, 13, p.hunger / 100, PALETTE.amber, 'HUNGER', `${Math.ceil(p.hunger)} / 100`);
  // Day cycle strip
  ctx.fillStyle = '#2a2f2a'; ctx.fillRect(182, 56, 68, 8);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(182, 56, 68 * s.cyclePos, 8);
  ctx.fillStyle = PALETTE.boneDim; ctx.font = '9px monospace'; ctx.fillText('SUN CYCLE', 182, 52);
  // Inventory panel bottom-left
  panel(ctx, 12, H - 76, 360, 64);
  ctx.fillStyle = PALETTE.bone; ctx.font = '700 11px monospace'; ctx.fillText('INVENTORY', 22, H - 56);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#c99a5e'; ctx.fillText(`WOOD  x ${s.inv.wood}`, 22, H - 34);
  ctx.fillStyle = '#b7bcbb'; ctx.fillText(`STONE x ${s.inv.stone}`, 132, H - 34);
  ctx.fillStyle = '#e0705f'; ctx.fillText(`BERRY x ${s.inv.berry}`, 242, H - 34);
  ctx.fillStyle = PALETTE.boneDim; ctx.font = '10px monospace';
  ctx.fillText(`Gathered ${s.gathered}   Built ${s.built}   Score ${score}`, 22, H - 18);
  // Controls panel bottom-right
  panel(ctx, W - 372, H - 76, 360, 64);
  ctx.fillStyle = PALETTE.bone; ctx.font = '10px monospace';
  ctx.fillText('WASD move   E gather   F campfire (5W 3S)', W - 362, H - 54);
  ctx.fillText(`B palisade (3W)   Q eat berry   M sound ${s.soundMuted ? 'off' : 'on'}`, W - 362, H - 36);
  ctx.fillStyle = PALETTE.amber; ctx.fillText(s.messageTimer > 0 ? s.message : 'Gather by day. Build before dark.', W - 362, H - 18);
  if (screen === 'play') { ctx.fillStyle = PALETTE.bone; ctx.font = '700 11px monospace'; ctx.fillText(night ? 'NIGHT - WOLVES ARE OUT' : 'DAYLIGHT - GATHER AND BUILD', W - 250, 28); }
  // Event banner: a survived night flashes its dawn bonus top-centre,
  // clear of the status panel (left) and the phase label (right).
  if (s.bannerTimer > 0 && s.banner) {
    ctx.font = '700 20px monospace';
    const bw = ctx.measureText(s.banner).width + 36;
    panel(ctx, W / 2 - bw / 2, 14, bw, 34);
    ctx.fillStyle = PALETTE.amberHot; ctx.textAlign = 'center';
    ctx.fillText(s.banner, W / 2, 38);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, W, H) {
  ctx.fillStyle = 'rgba(10,16,12,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, H / 2 - 150, 600, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber; ctx.font = '700 38px monospace'; ctx.fillText('LASTLIGHT VALE', W / 2, H / 2 - 92);
  ctx.fillStyle = PALETTE.bone; ctx.font = '14px monospace';
  ctx.fillText('A lone keeper. A pine vale. Wolves after dark.', W / 2, H / 2 - 58);
  ctx.font = '12px monospace'; ctx.fillStyle = PALETTE.boneDim;
  ctx.fillText('By day: chop pines, mine stone, pick emberberries.', W / 2, H / 2 - 22);
  ctx.fillText('Build a campfire and palisade walls before night.', W / 2, H / 2 + 2);
  ctx.fillText('At night hunger bites and shadow wolves stalk', W / 2, H / 2 + 26);
  ctx.fillText('anyone outside the firelight. Survive to dawn.', W / 2, H / 2 + 50);
  ctx.fillStyle = PALETTE.amber; ctx.font = '700 14px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', W / 2, H / 2 + 96);
  ctx.font = '11px monospace'; ctx.fillStyle = PALETTE.bone;
  ctx.fillText('WASD move  -  E gather  -  F campfire  -  B wall  -  Q eat berry', W / 2, H / 2 + 122);
  ctx.textAlign = 'left';
}

function drawOver(ctx, W, H, world, score) {
  const s = world.state;
  ctx.fillStyle = 'rgba(8,10,14,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 260, H / 2 - 130, 520, 260);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0705f'; ctx.font = '700 30px monospace'; ctx.fillText('THE VALE GOES DARK', W / 2, H / 2 - 74);
  ctx.fillStyle = PALETTE.bone; ctx.font = '13px monospace';
  ctx.fillText(`You survived ${s.day} day${s.day === 1 ? '' : 's'} in Lastlight Vale`, W / 2, H / 2 - 34);
  ctx.fillText(`Gathered ${s.gathered} resources   -   Built ${s.built} structures`, W / 2, H / 2 - 6);
  ctx.fillText(`Nights survived: ${s.killsSurvived}   -   Final score: ${score}`, W / 2, H / 2 + 22);
  ctx.fillText(`Dawn bonus: +${s.dawnBonus} from ${s.dawnCount} dawn${s.dawnCount === 1 ? '' : 's'} survived`, W / 2, H / 2 + 48);
  ctx.fillStyle = PALETTE.amber; ctx.font = '700 13px monospace';
  ctx.fillText('PRESS ENTER TO TRY AGAIN', W / 2, H / 2 + 88);
  ctx.textAlign = 'left';
}
