// The farmer: a hunter with three moods. He chases what he can see, searches the haystack
// that swallowed his dinner, and lunges when the catch meter tops out. He never teleports:
// every catch is a gap the player watched close.

import { FARMER, METER } from './config.js';

export function createFarmer() {
  return {
    /** World x of the farmer's centre. */
    x: -80,
    mode: 'chase', // 'chase' | 'search' | 'lunge'
    searchAt: 0,
    searchLeft: 0,
    /** Seconds left of stumbling after a whiffed lunge: he is slow and cannot lunge. */
    stumbleLeft: 0,
    runPhase: 0,

    reset(turkeyX) {
      this.x = turkeyX - 400;
      this.mode = 'chase';
      this.searchLeft = 0;
      this.stumbleLeft = 0;
    },

    /**
     * Advance one step against the turkey and the shared catch meter (0..1, mutated here).
     * `stackAt` is the world x of the haystack the turkey is hiding in, or null.
     * Returns 'caught' when he lays a hand on the turkey, else null.
     */
    step(dt, turkey, meter, stackAt, pressure = FARMER.stagePressure[0]) {
      const gap = turkey.x - this.x;

      if (turkey.hidden && stackAt !== null) {
        // Hunt the stack, not the bird: walk to it, then search while the meter drains.
        if (this.mode !== 'search') {
          const target = stackAt - 30;
          const move = Math.sign(target - this.x) * Math.min(Math.abs(target - this.x), FARMER.chaseSpeed * dt);
          this.x += move;
          this.runPhase += Math.abs(move) / 8;
          if (Math.abs(target - this.x) < 4) {
            this.mode = 'search';
            this.searchAt = stackAt;
            this.searchLeft = FARMER.searchSeconds * pressure.search;
          }
        } else {
          this.searchLeft -= dt;
          meter.value = Math.max(0, meter.value - METER.drainPerSecond * dt);
          if (this.searchLeft <= 0) {
            // Nothing but straw. He gives up and falls back toward his trailing
            // distance at an amble (the chase movement below handles it): the turkey
            // gets a head start, not a free pass.
            this.mode = 'chase';
          }
        }
        return null;
      }

      if (this.mode === 'search') this.mode = 'chase';

      // What he sees: a visible turkey inside sight range fills the meter, faster up
      // close — and faster again in each later stage, as the pressure table sharpens him.
      if (gap < METER.sightRange * pressure.sight && gap > -20) {
        let rate = METER.fillPerSecond * pressure.fill;
        if (gap < METER.closeRange) rate += METER.closeBonus * pressure.fill;
        meter.value = Math.min(1, meter.value + rate * dt);
      } else {
        meter.value = Math.max(0, meter.value - METER.drainPerSecond * 0.6 * dt);
      }

      // His pace: he holds a trailing gap that shrinks as the meter climbs, and lunges
      // the last stretch when the meter is full.
      this.stumbleLeft = Math.max(0, this.stumbleLeft - dt);
      this.mode = meter.value >= 1 && this.stumbleLeft <= 0 ? 'lunge' : 'chase';
      // A turkey still reeling from a hazard hit (grace window) cannot be grabbed:
      // he closes in, but the lunge and the catch wait until it recovers.
      if (turkey.grace > 0 && this.mode === 'lunge') this.mode = 'chase';
      const wantedGap = this.mode === 'lunge' ? 6 : 330 - meter.value * 264;
      const target = turkey.x - wantedGap;
      let speed = this.mode === 'lunge' ? FARMER.lungeSpeed * pressure.lunge : FARMER.chaseSpeed;
      if (this.stumbleLeft > 0) speed = Math.min(speed, FARMER.ambleSpeed);
      const move = Math.max(-FARMER.ambleSpeed * dt, Math.min(speed * dt, target - this.x));
      this.x += move;
      this.runPhase += Math.abs(move) / 8;

      // The whiff: he commits to the lunge at the spot the turkey just left, so a
      // bird already in the air anywhere inside his reach makes him grab straw.
      // The meter dumps and he stumbles — jumping the lunge is the player's out,
      // and the window is wide enough that a fair jump always earns it.
      if (this.mode === 'lunge' && gap < 110 && turkey.lift >= 30) {
        meter.value = 0.35;
        this.mode = 'chase';
        this.stumbleLeft = 0.9;
        return null;
      }

      // A catch needs hands on the bird: grounded, visible, recovered — and not a
      // pepper-fired blur, which no hand can hold.
      if (
        this.x + FARMER.width / 2 >= turkey.x - 20 &&
        !turkey.hidden &&
        !turkey.dashing &&
        turkey.grace <= 0 &&
        turkey.lift < 30
      ) {
        return 'caught';
      }
      return null;
    },
  };
}
