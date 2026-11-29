// The turkey: an auto-running bird the player steers with jump, slide and hide.
// Owns its vertical physics, its stumble and grace timers, and asks the world about haystacks.

import { DASH, TURKEY } from './config.js';

export function createTurkey() {
  return {
    /** World x of the turkey's centre, in pixels. */
    x: 240,
    /** Height of the turkey's feet above the ground, in pixels (0 = grounded). */
    lift: 0,
    vy: 0,
    sliding: false,
    hidden: false,
    stumble: 0,
    grace: 0,
    hideTime: 0,
    runPhase: 0,
    /** Pepper dash: charges carried and the seconds left of the burst burning now. */
    dashCharges: DASH.startCharges,
    dashLeft: 0,
    /** Ground factor the world sets each step: mud underfoot slows a grounded bird. */
    surfaceFactor: 1,
    /** Dash-length factor the world sets each step from the stage boon (Warm Wings). */
    dashFactor: 1,

    get grounded() {
      return this.lift <= 0;
    },
    /** Collision box: narrower than the drawing, so near misses feel fair. */
    get box() {
      const h = this.sliding ? TURKEY.slideHeight : TURKEY.height;
      return { left: this.x - 26, right: this.x + 28, bottom: this.lift, top: this.lift + h };
    },
    get dashing() {
      return this.dashLeft > 0;
    },
    get speed() {
      let pace = TURKEY.runSpeed * (this.stumble > 0 ? TURKEY.stumbleFactor : 1);
      if (this.dashing) pace *= DASH.speedFactor;
      else if (this.grounded) pace *= this.surfaceFactor;
      return pace;
    },

    /** Burn one pepper charge, if any are carried. Returns true when a dash starts. */
    tryDash() {
      if (this.dashCharges <= 0 || this.dashing || this.hidden) return false;
      this.dashCharges -= 1;
      this.dashLeft = DASH.seconds * this.dashFactor;
      return true;
    },

    /** Earn a pepper charge (a finished mission pays one), up to the carry limit. */
    earnDash() {
      this.dashCharges = Math.min(DASH.maxCharges, this.dashCharges + 1);
    },

    reset(x) {
      this.x = x;
      this.lift = 0;
      this.vy = 0;
      this.sliding = false;
      this.hidden = false;
      this.stumble = 0;
      this.grace = 0;
      this.hideTime = 0;
      this.dashCharges = DASH.startCharges;
      this.dashLeft = 0;
      this.surfaceFactor = 1;
      this.dashFactor = 1;
    },

    /**
     * Advance one step. `ducking` is the player's slide/hide hold; `inStack` says a haystack
     * covers the turkey's centre this step. Returns events that fired: 'jump' | 'land' | 'sneeze'.
     */
    step(dt, { jump = false, ducking = false, dash = false, inStack = false }) {
      const events = [];
      this.stumble = Math.max(0, this.stumble - dt);
      this.grace = Math.max(0, this.grace - dt);
      this.dashLeft = Math.max(0, this.dashLeft - dt);
      if (dash && this.tryDash()) events.push('dash');

      // Hiding: ducking inside a haystack, on the ground. A turkey can only hold its
      // breath so long: after four seconds it sneezes itself out of cover.
      const wantHide = ducking && inStack && this.grounded;
      if (wantHide) {
        this.hideTime += dt;
        if (this.hideTime >= 4) {
          this.hidden = false;
          this.hideTime = 0;
          events.push('sneeze');
        } else {
          this.hidden = true;
        }
      } else {
        this.hidden = false;
        this.hideTime = 0;
      }

      if (!this.hidden) this.x += this.speed * dt;
      this.runPhase += (this.speed * dt) / 9;

      // Sliding only on the ground and never while hidden.
      this.sliding = ducking && this.grounded && !this.hidden && !inStack;

      if (jump && this.grounded && !this.hidden) {
        this.vy = TURKEY.jumpVelocity;
        this.lift = 0.01;
        events.push('jump');
      }
      if (!this.grounded || this.vy > 0) {
        this.vy -= TURKEY.gravity * dt;
        this.lift += this.vy * dt;
        if (this.lift <= 0) {
          this.lift = 0;
          this.vy = 0;
          events.push('land');
        }
      }
      return events;
    },

    /** A hazard connects: stumble back and take a grace window (the world charges the life). */
    takeHit() {
      this.stumble = TURKEY.stumbleSeconds;
      this.grace = TURKEY.graceSeconds;
      this.hidden = false;
    },
  };
}
