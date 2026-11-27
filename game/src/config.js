// Gobble Run tuning: field size, speeds, stage layout and the autumn palette.
// Every other module reads its numbers from here so the game can be re-tuned in one place.

export const VIEW = { width: 1280, height: 720 };
/** The ground line, in canvas pixels from the top. */
export const GROUND_Y = 596;
/** Fixed simulation step, in seconds: physics never sees a variable dt. */
export const STEP = 1 / 60;

/** The turkey's box and gait. Speeds are pixels per second. */
export const TURKEY = {
  width: 74,
  height: 62,
  slideHeight: 34,
  runSpeed: 342,
  gravity: 2350,
  jumpVelocity: 1010,
  /** How long a stumble (after a hit) slows the turkey, in seconds. */
  stumbleSeconds: 0.9,
  stumbleFactor: 0.45,
  /** Invulnerability window after a hit, in seconds. */
  graceSeconds: 1.4,
};

/** The farmer: he trails the turkey on screen and hunts by the catch meter. */
export const FARMER = {
  width: 56,
  height: 104,
  /** Screen x he idles at while trailing, measured from the left edge. */
  trailX: 168,
  /** Top speed while chasing a spotted turkey. */
  chaseSpeed: 356,
  /** Speed while ambling back to his trail spot. */
  ambleSpeed: 150,
  /** How fast he closes in once the catch meter is full, pixels per second. */
  lungeSpeed: 460,
  /** Seconds he spends searching a haystack before he gives up. */
  searchSeconds: 2.2,
};

/** The catch meter: fills while the farmer can see the turkey up close, drains while hidden. */
export const METER = {
  /** Distance (px) inside which the farmer spots the turkey. */
  sightRange: 400,
  fillPerSecond: 0.13,
  drainPerSecond: 0.55,
  /** Extra fill rate when the turkey is very close. */
  closeBonus: 0.5,
  closeRange: 190,
};

/** The run: three stages of 600 m each; the gate at the end is freedom. */
export const COURSE = {
  metresPerPixel: 0.045,
  stageLengthM: 600,
  stages: [
    { name: 'Sunset Farmyard', sky: ['#f7b733', '#fc4a1a'], ground: '#8a5a2b', dark: '#6e4520' },
    { name: 'Dusk Barnyard', sky: ['#5b2a86', '#e2603f'], ground: '#74461f', dark: '#59351a' },
    { name: 'The Kitchen', sky: ['#3a2b4f', '#8c4a2f'], ground: '#5d4037', dark: '#463026' },
  ],
};

export const SCORE = { corn: 25, metre: 1, escapeBonus: 500 };

/** Shared autumn colours for props that do not belong to one stage. */
export const INK = {
  outline: '#2b1a0e',
  paper: '#fff3d6',
  corn: '#ffcf3f',
  cornDark: '#e09f1f',
  danger: '#d43a2f',
  good: '#7bc950',
};
