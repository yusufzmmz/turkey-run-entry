// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one steps the real game
// forward from a fresh, seeded world with a small autopilot at the controls, so every
// screenshot is a genuine frame of play and the same seed always gives the same frame.

import { PROP_BOX, ovenFlameOn } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

const MAX_STEPS = 60 * 240;

/**
 * A simple pilot: jump ground obstacles as they arrive, slide under knives, and — when
 * `hide` is set — dive into the first haystack and stay there while the farmer searches.
 * With hide set but `greedy` false it plays cautiously; the end scene uses the same pilot
 * for the whole course, so its result is whatever a decent run earns.
 */
function makePilot(world, { hide = false, dash = false } = {}) {
  const turkey = world.turkey;
  return function controls() {
    let jump = false;
    let ducking = false;
    let dashNow = false;
    if (world.status !== 'running') return { jump, ducking, dash: dashNow };

    // Jump the lunge: when the farmer commits and closes in, get airborne — he
    // whiffs, dumps the meter and stumbles, and the run breathes again.
    const farmerGap = turkey.x - world.farmer.x;
    if (world.farmer.mode === 'lunge' && farmerGap < 150 && turkey.grounded && !turkey.hidden) jump = true;

    const ahead = world.props
      .filter((p) => !p.spent && p.x + (PROP_BOX[p.kind]?.w ?? 0) > turkey.x - 90 && p.x - turkey.x < 300)
      .sort((a, b) => a.x - b.x);

    for (const prop of ahead) {
      const dist = prop.x - turkey.x;
      if (prop.kind === 'knife' && dist < 190 && dist > -110) ducking = true;
      if ((prop.kind === 'fence' || prop.kind === 'bale') && dist < 105 && dist > 0 && turkey.grounded) jump = true;
      if (prop.kind === 'oven' && dist < 98 && dist > 0 && turkey.grounded) jump = true;
      if (prop.kind === 'ring' && dist < 78 && dist > 10 && turkey.grounded) jump = true;
      if (prop.kind === 'mud' && dist < 120 && dist > 0 && turkey.grounded) jump = true;
      // In the kitchen scene the pilot spends a pepper the bold way: straight
      // through a fence it would rather not jump.
      if (dash && (prop.kind === 'fence' || prop.kind === 'bale') && dist < 52 && dist > 0 && turkey.dashCharges > 0 && world.stageIndex === 2) {
        dashNow = true;
        jump = false;
      }
      if (prop.kind === 'haystack') {
        const inside = turkey.x > prop.x + 14 && turkey.x < prop.x + PROP_BOX.haystack.w - 14;
        if ((hide || world.meter.value > 0.55) && (inside || (dist < 130 && dist > 0))) {
          // Aim for the stack: keep running until inside, then duck and stay ducked
          // while hidden or while the farmer is still close enough to matter.
          if (inside) ducking = true;
          if (turkey.hidden && world.farmer.mode !== 'search' && world.meter.value > 0.2) ducking = true;
        }
      }
    }
    if (turkey.hidden) {
      // Stay tucked while the farmer searches; slip out once he has given up and
      // fallen back far enough that the run can resume.
      const gap = turkey.x - world.farmer.x;
      ducking = !(world.farmer.mode === 'chase' && gap > 220);
    }
    return { jump, ducking, dash: dashNow };
  };
}

/**
 * Stage the named scene on `game` (built by createGame with the same seed) and leave it
 * drawn-ready: returns the screen the shell should show.
 */
export function stageShot(game, name) {
  const world = game.world;

  if (name === 'cover') {
    const pilot = makePilot(world);
    for (let i = 0; i < 60 * 45 && world.status === 'running'; i += 1) {
      game.step(pilot());
      const t = i / 60;
      const gap = world.turkey.x - world.farmer.x;
      const prizeNear = world.props.some(
        (p) => !p.spent && (p.kind === 'ring' || p.kind === 'corn') && p.x - world.turkey.x > -40 && p.x - world.turkey.x < 320,
      );
      // The cover frame: the escape already warm — airborne over the farmyard with
      // the stage mission under way, a ring or corn arc in reach, the farmer close
      // enough behind to read at a glance.
      if (t > 5 && world.turkey.lift > 55 && prizeNear && gap > 120 && gap < 430 && world.mission.progress > 0) break;
      if (t > 30 && world.turkey.lift > 40 && gap < 500 && !world.turkey.hidden) break;
      if (t > 42 && !world.turkey.hidden) break;
    }
    game.screen = SCREEN_PLAY;
    return game.screen;
  }

  if (name === 'play') {
    const pilot = makePilot(world);
    for (let i = 0; i < 60 * 30 && world.status === 'running'; i += 1) {
      game.step(pilot());
      const t = i / 60;
      // The money frame: mid-jump, something worth jumping in view, bird visible.
      const obstacleNear = world.props.some(
        (p) => !p.spent && p.x - world.turkey.x > 0 && p.x - world.turkey.x < 700 && p.kind !== 'corn' && p.kind !== 'mud',
      );
      if (t > 6 && world.turkey.lift > 50 && obstacleNear) break;
      if (t > 20 && !world.turkey.hidden) break;
    }
    game.screen = SCREEN_PLAY;
    return game.screen;
  }

  if (name === 'kitchen') {
    const pilot = makePilot(world, { dash: true });
    for (let i = 0; i < MAX_STEPS && world.status === 'running'; i += 1) {
      game.step(pilot());
      if (world.stageIndex !== 2) continue;
      // The money frame: the kitchen at full pressure — mid-dash, or a lit oven
      // ahead with the farmer close enough to smell the pepper.
      if (world.turkey.dashing) break;
      const litOvenNear = world.props.some(
        (p) => p.kind === 'oven' && p.x - world.turkey.x > 0 && p.x - world.turkey.x < 460 && ovenFlameOn(p, world.time),
      );
      if (litOvenNear && world.turkey.x - world.farmer.x < 620) break;
    }
    game.screen = SCREEN_PLAY;
    return game.screen;
  }

  if (name === 'end') {
    const pilot = makePilot(world);
    for (let i = 0; i < MAX_STEPS && world.status === 'running'; i += 1) game.step(pilot());
    game.screen = world.status === 'escaped' ? SCREEN_ESCAPED : SCREEN_OVER;
    return game.screen;
  }

  // 'start' (and anything else): a breath of the opening scene under the title card.
  const pilot = makePilot(world);
  for (let i = 0; i < 40; i += 1) game.step(pilot());
  game.screen = SCREEN_TITLE;
  return game.screen;
}
