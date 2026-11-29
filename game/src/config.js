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
  /**
   * How much sharper he hunts in each stage: the farmyard teaches him the turkey's
   * tricks, the barnyard makes him methodical, and in the kitchen he knows every
   * hiding place. Multipliers on sight range, meter fill, search time and lunge speed.
   */
  stagePressure: [
    { sight: 1, fill: 1, search: 1, lunge: 1 },
    { sight: 1.12, fill: 1.2, search: 0.85, lunge: 1.05 },
    { sight: 1.25, fill: 1.45, search: 0.7, lunge: 1.15 },
  ],
};

/** The pepper dash: a stolen hot pepper buys one burst of impossible speed. */
export const DASH = {
  /** Charges the turkey starts every run holding. */
  startCharges: 1,
  /** Most charges it can carry at once. */
  maxCharges: 3,
  /** Seconds one dash lasts. */
  seconds: 0.45,
  /** Speed multiplier while a dash burns. */
  speedFactor: 1.9,
};

/** Barnyard mud: a grounded turkey wades at half pace; the farmer's boots do not care. */
export const MUD = { slowFactor: 0.5, width: 150 };

/**
 * The Great Escape Plan: one mission per stage, drawn from three kinds in a seeded
 * rotation, so a run's errands differ from the last one's. Finishing a mission pays
 * a pepper dash charge and a score bonus — the plan rewards the greedy and the brave.
 */
export const MISSIONS = {
  kinds: [
    { id: 'corn-haul', name: 'Corn Haul', unit: 'corn', target: 10, order: 'Grab the corn' },
    { id: 'feather-rings', name: 'Feather Rings', unit: 'rings', target: 3, order: 'Fly the feather rings' },
    { id: 'close-shaves', name: 'Close Shaves', unit: 'shaves', target: 3, order: 'Graze the dangers' },
  ],
};

/**
 * Stage boons: a finished mission bends the NEXT stage. The plan is a chain, not
 * three separate errands — what the turkey did in the farmyard is still true in the
 * barnyard, and the kitchen remembers the barnyard. Each boon rides on top of the
 * farmer's stage pressure (sight, fill and search multipliers) or stretches the dash.
 */
export const BOONS = {
  'corn-haul': {
    name: 'Corn Daze',
    blurb: 'the farmer keeps stopping for spilled corn',
    short: 'farmer stops for spilled corn',
    sight: 0.8, fill: 1, search: 1.4, dashSeconds: 1,
  },
  'feather-rings': {
    name: 'Warm Wings',
    blurb: 'pepper dashes burn longer',
    short: 'dashes burn longer',
    sight: 1, fill: 1, search: 1, dashSeconds: 1.45,
  },
  'close-shaves': {
    name: 'Rattled Farmer',
    blurb: 'the farmer doubts his own nose',
    short: 'farmer doubts his nose',
    sight: 1, fill: 0.75, search: 1, dashSeconds: 1,
  },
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

export const SCORE = { corn: 25, metre: 1, escapeBonus: 500, ring: 15, shave: 20, smash: 10, mission: 150 };

/** Shared autumn colours for props that do not belong to one stage. */
export const INK = {
  outline: '#2b1a0e',
  paper: '#fff3d6',
  corn: '#ffcf3f',
  cornDark: '#e09f1f',
  danger: '#d43a2f',
  good: '#7bc950',
};
