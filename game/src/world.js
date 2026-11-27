// The world: lays out the 1,800 m course from a seed (fences, hay bales, thrown carving
// knives, kitchen ovens, corn and haystacks), then steps the turkey and the farmer through
// it, judging collisions, the catch meter, the score and the finish gate.

import { COURSE, METER, SCORE } from './config.js';
import { chance, intRange, makeRandom, range } from './random.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';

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
    time: 0,
    lives: 3,
    corn: 0,
    cornScore: 0,
    stageIndex: 0,
    status: 'running', // 'running' | 'over' | 'escaped'
    spotted: false,

    get distanceM() {
      return Math.max(0, (turkey.x - START_X) * COURSE.metresPerPixel);
    },
    get score() {
      return Math.floor(this.distanceM) * SCORE.metre + this.cornScore + (this.status === 'escaped' ? SCORE.escapeBonus : 0);
    },
    /** The haystack covering the turkey's centre right now, or null. */
    get stackAt() {
      const hit = this.props.find((p) => p.kind === 'haystack' && turkey.x > p.x + 14 && turkey.x < p.x + PROP_BOX.haystack.w - 14);
      return hit ? hit.x + PROP_BOX.haystack.w / 2 : null;
    },

    reset(newSeed) {
      this.props = layoutCourse(newSeed);
      turkey.reset(START_X);
      farmer.reset(START_X);
      meter.value = 0;
      this.time = 0;
      this.lives = 3;
      this.corn = 0;
      this.cornScore = 0;
      this.stageIndex = 0;
      this.status = 'running';
      this.spotted = false;
    },

    /** Advance the whole world one fixed step; returns the EV bits that fired. */
    step(dt, controls) {
      if (this.status !== 'running') return 0;
      let events = 0;
      this.time += dt;

      const stackAt = this.stackAt;
      const turkeyEvents = turkey.step(dt, {
        jump: controls.jump,
        ducking: controls.ducking,
        inStack: stackAt !== null,
      });
      if (turkeyEvents.includes('jump')) events |= EV.JUMP;
      if (turkeyEvents.includes('land')) events |= EV.LAND;
      if (turkeyEvents.includes('sneeze')) events |= EV.GOBBLE;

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

      if (farmer.step(dt, turkey, meter, stackAt) === 'caught') {
        events |= this.loseLife(true);
        if (this.status !== 'running') return events;
      }

      this.judgeCollisions((bit) => {
        events |= bit;
      });

      const stage = Math.min(2, Math.floor(this.distanceM / COURSE.stageLengthM));
      if (stage !== this.stageIndex) {
        this.stageIndex = stage;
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
        if (!spec || prop.kind === 'haystack') continue;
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
          }
          continue;
        }
        let top = spec.top;
        if (prop.kind === 'oven' && ovenFlameOn(prop, this.time)) top = 172;
        if (box.bottom < top && box.top > spec.bottom) {
          if (turkey.grace <= 0 && !turkey.hidden) {
            prop.spent = true;
            add(EV.HIT);
            add(this.loseLife(false));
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
