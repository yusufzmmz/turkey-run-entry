// The world: lays out the 1,800 m course from a seed (fences, hay bales, thrown carving
// knives, kitchen ovens, corn and haystacks), then steps the turkey and the farmer through
// it, judging collisions, the catch meter, the score and the finish gate.

import { BOONS, COURSE, FARMER, METER, MUD, SCORE } from './config.js';
import { chance, intRange, makeRandom, range } from './random.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createMissionBook } from './missions.js';

/** Event bits returned by step(), so the shell can play sounds and flash warnings. */
export const EV = {
  JUMP: 1,
  LAND: 2,
  CORN: 4,
  HIT: 8,
  SPOTTED: 16,
  CAUGHT: 32,
  ESCAPED: 64,
  STAGE: 128,
  GOBBLE: 256,
  RING: 512,
  SHAVE: 1024,
  MISSION: 2048,
  DASH: 4096,
  SMASH: 8192,
};

export const GATE_X = Math.round((COURSE.stageLengthM * COURSE.stages.length) / COURSE.metresPerPixel);
const START_X = 240;

/** Prop collision boxes in "height above ground" coordinates, matching the turkey's box. */
export const PROP_BOX = {
  fence: { w: 64, bottom: 0, top: 54 },
  bale: { w: 70, bottom: 0, top: 48 },
  oven: { w: 96, bottom: 0, top: 108 },
  knife: { w: 56, bottom: 39, top: 57 },
  corn: { w: 30, bottom: 10, top: 46 },
  haystack: { w: 120, bottom: 0, top: 88 },
  ring: { w: 64, bottom: 0, top: 0 },
  mud: { w: MUD.width, bottom: 0, top: 2 },
};

/** Oven flame cycle: burns 0.9 s in every 2.6 s; the phase is fixed by the oven's place. */
export function ovenFlameOn(prop, time) {
  return (time + prop.phase) % 2.6 < 0.9;
}

function layoutCourse(seed) {
  const next = makeRandom(seed);
  const props = [];
  let x = 1150;
  while (x < GATE_X - 900) {
    const stage = Math.min(2, Math.floor((x * COURSE.metresPerPixel) / COURSE.stageLengthM));
    const roll = next();
    if (stage === 2 && roll < 0.3) {
      props.push({ kind: 'oven', x, phase: range(next, 0, 2.6), spent: false });
      x += range(next, 430, 620);
    } else if (roll < 0.56) {
      const kind = stage === 2 && roll < 0.42 ? 'fence' : ['fence', 'bale', 'knife'][intRange(next, 0, 2)];
      props.push({ kind, x, phase: range(next, 0, 6), spent: false });
      x += range(next, 460, 800) - stage * 55;
    } else if (roll < 0.74) {
      props.push({ kind: 'knife', x, phase: range(next, 0, 6), spent: false });
      x += range(next, 480, 820) - stage * 55;
    } else if (roll < 0.85) {
      // A feather ring hangs at jump height: flown through, never merely passed.
      props.push({ kind: 'ring', x: x + 30, lift: intRange(next, 76, 118), spent: false });
      x += range(next, 430, 640);
    } else {
      // A little arc or line of corn: the greedy player's temptation.
      const count = intRange(next, 3, 5);
      const arc = chance(next, 0.5);
      for (let i = 0; i < count; i += 1) {
        const lift = arc ? Math.sin((i / (count - 1)) * Math.PI) * 120 : 0;
        props.push({ kind: 'corn', x: x + i * 48, lift, spent: false });
      }
      x += count * 48 + range(next, 300, 520);
    }
  }
  // Haystacks on their own rhythm — hiding is the turkey's main defence, so a stack
  // always lands: any prop that would crowd it is cleared out of its patch.
  for (let hx = 2100; hx < GATE_X - 1200; hx += range(next, 2000, 3000)) {
    for (let i = props.length - 1; i >= 0; i -= 1) {
      if (props[i].x > hx - 200 && props[i].x < hx + 320) props.splice(i, 1);
    }
    props.push({ kind: 'haystack', x: hx, spent: false });
  }
  // Barnyard mud: the second stage's puddles get clear patches of their own, so a
  // wading turkey is a choice the course offered, never a trap it hid.
  const stagePx = COURSE.stageLengthM / COURSE.metresPerPixel;
  for (let mx = START_X + stagePx + 1600; mx < START_X + stagePx * 2 - 900; mx += range(next, 2100, 3100)) {
    for (let i = props.length - 1; i >= 0; i -= 1) {
      const p = props[i];
      if (p.kind !== 'corn' && p.kind !== 'ring' && p.kind !== 'haystack' && p.x > mx - 170 && p.x < mx + MUD.width + 170) props.splice(i, 1);
    }
    props.push({ kind: 'mud', x: mx, spent: false });
  }
  props.sort((a, b) => a.x - b.x);
  return props;
}

export function createWorld(seed) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const meter = { value: 0 };

  const world = {
    turkey,
    farmer,
    meter,
    props: [],
    missions: createMissionBook(seed),
    time: 0,
    lives: 3,
    corn: 0,
    cornScore: 0,
    bonusScore: 0,
    stageIndex: 0,
    status: 'running', // 'running' | 'over' | 'escaped'
    spotted: false,

    get distanceM() {
      return Math.max(0, (turkey.x - START_X) * COURSE.metresPerPixel);
    },
    get score() {
      return Math.floor(this.distanceM) * SCORE.metre + this.cornScore + this.bonusScore + (this.status === 'escaped' ? SCORE.escapeBonus : 0);
    },
    /** The current stage's mission, as the HUD reads it. */
    get mission() {
      return this.missions.forStage(this.stageIndex);
    },
    /**
     * The boon this stage runs under: the one the PREVIOUS stage's finished mission
     * bought (see BOONS in config), or null on the first stage or when that mission
     * was left unfinished. A mission's reward is no longer spent where it was earned.
     */
    get boon() {
      if (this.stageIndex === 0) return null;
      const kind = this.missions.completedKind(this.stageIndex - 1);
      return kind ? BOONS[kind.id] : null;
    },
    /** How many stage boons this run has banked (missions finished before the last stage). */
    get boonsBanked() {
      return [0, 1].filter((s) => this.missions.completedKind(s)).length;
    },
    /** The haystack covering the turkey's centre right now, or null. */
    get stackAt() {
      const hit = this.props.find((p) => p.kind === 'haystack' && turkey.x > p.x + 14 && turkey.x < p.x + PROP_BOX.haystack.w - 14);
      return hit ? hit.x + PROP_BOX.haystack.w / 2 : null;
    },

    reset(newSeed) {
      this.props = layoutCourse(newSeed);
      this.missions = createMissionBook(newSeed);
      turkey.reset(START_X);
      farmer.reset(START_X);
      meter.value = 0;
      this.time = 0;
      this.lives = 3;
      this.corn = 0;
      this.cornScore = 0;
      this.bonusScore = 0;
      this.stageIndex = 0;
      this.status = 'running';
      this.spotted = false;
    },

    /** Count one deed toward the stage mission; a finished mission pays out at once. */
    noteDeed(unit, add) {
      if (this.missions.record(this.stageIndex, unit) === 'done') {
        this.bonusScore += SCORE.mission;
        turkey.earnDash();
        add(EV.MISSION);
      }
    },

    /** Advance the whole world one fixed step; returns the EV bits that fired. */
    step(dt, controls) {
      if (this.status !== 'running') return 0;
      let events = 0;
      this.time += dt;

      const stackAt = this.stackAt;
      // Mud underfoot, read before the turkey moves: a grounded bird in a puddle
      // wades at half pace until it jumps clear or wades out.
      const inMud = this.props.some(
        (p) => p.kind === 'mud' && turkey.x > p.x - 10 && turkey.x < p.x + MUD.width + 10,
      );
      turkey.surfaceFactor = inMud ? MUD.slowFactor : 1;
      // The stage boon, set before anything moves: Warm Wings stretches the dash.
      const boon = this.boon;
      turkey.dashFactor = boon ? boon.dashSeconds : 1;
      const turkeyEvents = turkey.step(dt, {
        jump: controls.jump,
        ducking: controls.ducking,
        dash: controls.dash,
        inStack: stackAt !== null,
      });
      if (turkeyEvents.includes('jump')) events |= EV.JUMP;
      if (turkeyEvents.includes('land')) events |= EV.LAND;
      if (turkeyEvents.includes('sneeze')) events |= EV.GOBBLE;
      if (turkeyEvents.includes('dash')) events |= EV.DASH;

      // Thrown knives keep coming: once one is on its way in (within sight ahead of
      // the turkey) it drifts toward the turkey through the world. Before that it
      // rests where the course laid it, so hazard spacing stays as designed.
      for (const prop of this.props) {
        if (prop.kind === 'knife' && !prop.spent && prop.x - turkey.x < 900 && prop.x > turkey.x - 200) {
          prop.x -= 70 * dt;
        }
      }

      const wasSpotted = this.spotted;
      this.spotted = meter.value > 0.25;
      if (this.spotted && !wasSpotted) events |= EV.SPOTTED;

      // The farmer hunts under his stage pressure, bent by the boon the last
      // stage's mission bought: a dazed or rattled farmer is a slower hunter.
      const pressure = FARMER.stagePressure[this.stageIndex];
      const hunt = boon
        ? {
            sight: pressure.sight * boon.sight,
            fill: pressure.fill * boon.fill,
            search: pressure.search * boon.search,
            lunge: pressure.lunge,
          }
        : pressure;
      if (farmer.step(dt, turkey, meter, stackAt, hunt) === 'caught') {
        events |= this.loseLife(true);
        if (this.status !== 'running') return events;
      }

      this.judgeCollisions((bit) => {
        events |= bit;
      });
      this.judgeNearMisses((bit) => {
        events |= bit;
      });

      const stage = Math.min(2, Math.floor(this.distanceM / COURSE.stageLengthM));
      if (stage !== this.stageIndex) {
        this.stageIndex = stage;
        // The new stage's boon applies from its first frame, dash included.
        turkey.dashFactor = this.boon ? this.boon.dashSeconds : 1;
        events |= EV.STAGE;
      }

      if (turkey.x >= GATE_X) {
        this.status = 'escaped';
        events |= EV.ESCAPED;
      }
      return events;
    },

    judgeCollisions(add) {
      const box = turkey.box;
      for (const prop of this.props) {
        if (prop.spent) continue;
        const spec = PROP_BOX[prop.kind];
        if (!spec || prop.kind === 'haystack' || prop.kind === 'mud') continue;
        if (prop.x > turkey.x + 320 || prop.x + spec.w < turkey.x - 320) continue;
        const overlapsX = box.right > prop.x + 5 && box.left < prop.x + spec.w - 5;
        if (!overlapsX) continue;
        if (prop.kind === 'corn') {
          const cornBottom = 10 + (prop.lift || 0);
          if (box.top > cornBottom && box.bottom < cornBottom + 36) {
            prop.spent = true;
            this.corn += 1;
            this.cornScore += SCORE.corn;
            add(EV.CORN);
            this.noteDeed('corn', add);
          }
          continue;
        }
        if (prop.kind === 'ring') {
          // Flown through, not brushed past: airborne, with the ring's hoop around the body.
          if (turkey.lift > 20 && box.top > prop.lift - 54 && box.bottom < prop.lift + 54) {
            prop.spent = true;
            this.bonusScore += SCORE.ring;
            add(EV.RING);
            this.noteDeed('rings', add);
          }
          continue;
        }
        let top = spec.top;
        if (prop.kind === 'oven' && ovenFlameOn(prop, this.time)) top = 172;
        if (box.bottom < top && box.top > spec.bottom) {
          // A pepper dash does not stop for fences or hay bales: it goes through them.
          if (turkey.dashing && (prop.kind === 'fence' || prop.kind === 'bale')) {
            prop.spent = true;
            this.bonusScore += SCORE.smash;
            add(EV.SMASH);
            continue;
          }
          if (turkey.grace <= 0 && !turkey.hidden && !turkey.dashing) {
            prop.spent = true;
            add(EV.HIT);
            add(this.loseLife(false));
          }
        }
      }
    },

    /**
     * Close shaves: a hazard slipped past by a feather's width pays bravery points
     * and counts toward the Close Shaves mission. The clearance is tracked while
     * the hazard is alongside — feet past a fence's top, back under a knife's edge.
     */
    judgeNearMisses(add) {
      const box = turkey.box;
      for (const prop of this.props) {
        if (prop.spent || prop.counted) continue;
        if (prop.kind !== 'fence' && prop.kind !== 'bale' && prop.kind !== 'oven' && prop.kind !== 'knife') continue;
        const spec = PROP_BOX[prop.kind];
        if (prop.x > turkey.x + 160 || prop.x + spec.w < turkey.x - 160) continue;
        let clear;
        if (prop.kind === 'knife') {
          clear = spec.bottom - box.top;
        } else {
          let top = spec.top;
          if (prop.kind === 'oven' && ovenFlameOn(prop, this.time)) top = 172;
          clear = box.bottom - top;
        }
        prop.minClear = prop.minClear === undefined ? clear : Math.min(prop.minClear, clear);
        if (prop.x + spec.w < box.left - 6) {
          prop.counted = true;
          if (prop.minClear >= 0 && prop.minClear <= 30 && !turkey.hidden) {
            this.bonusScore += SCORE.shave;
            add(EV.SHAVE);
            this.noteDeed('shaves', add);
          }
        }
      }
    },

    /** Shared consequence for a catch and a hazard hit. Returns EV.CAUGHT when it ends a life by capture. */
    loseLife(byFarmer) {
      this.lives -= 1;
      if (this.lives <= 0) {
        this.status = 'over';
        return byFarmer ? EV.CAUGHT : 0;
      }
      turkey.takeHit();
      if (byFarmer) {
        farmer.reset(turkey.x);
        meter.value = 0;
      }
      return byFarmer ? EV.CAUGHT : 0;
    },
  };

  world.reset(seed);
  return world;
}

export { METER };
