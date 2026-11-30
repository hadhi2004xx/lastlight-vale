// Tuning constants for LASTLIGHT VALE, kept in one place so balance
// changes never hunt through the simulation files.

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;
export const STEP_SECONDS = 1 / 60;
export const DAY_CYCLE_SECONDS = 96;
export const DAY_END = 0.52;
export const DUSK_END = 0.64;
export const NIGHT_END = 0.94;

export const PLAYER_SPEED = 178;
export const PLAYER_RADIUS = 13;
export const INTERACT_RANGE = 58;
export const FIRE_LIGHT_RADIUS = 172;
export const FIRE_COST = { wood: 5, stone: 3 };
export const WALL_COST = { wood: 3 };
export const BERRY_FOOD = 26;
export const WOLF_SPEED = 118;
export const WOLF_DAMAGE_PER_SECOND = 16;

export const PALETTE = {
  bone: '#ece5d3',
  boneDim: '#c9c0a8',
  ink: '#101812',
  spruceDark: '#1d3325',
  spruce: '#2c4a34',
  spruceLight: '#3f6b49',
  meadow: '#5d7d4e',
  meadowDark: '#48663d',
  amber: '#f2a33c',
  amberHot: '#ffd27a',
  berry: '#c94f42',
  stone: '#8d9291',
  night: '#0d1626',
  wolf: '#232a33',
};
