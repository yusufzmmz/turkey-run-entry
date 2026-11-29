// The shell: owns the canvas, the camera, the screens (title, play, pause, caught, escaped),
// the HUD and the stage banners. The world module keeps the rules; this one keeps the show.

import { BOONS, COURSE, GROUND_Y, INK, STEP, VIEW } from './config.js';
import { EV, GATE_X, PROP_BOX, createWorld, ovenFlameOn } from './world.js';
import { escapeGrade } from './missions.js';
import {
  drawBackground,
  drawBale,
  drawCorn,
  drawFarmer,
  drawFence,
  drawGate,
  drawHaystackBack,
  drawHaystackFront,
  drawKnife,
  drawMud,
  drawOven,
  drawPepper,
  drawRing,
  drawTurkey,
} from './sprites.js';

/** The best score of this sitting, kept so the end screen can dare the player to beat it. */
let bestScore = 0;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function text(ctx, value, x, y, { font = 'bold 22px system-ui, sans-serif', colour = INK.paper, align = 'left', shadow = true } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.fillStyle = 'rgba(43,26,14,0.55)';
    ctx.fillText(value, x + 2, y + 2);
  }
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function panel(ctx, x, y, w, h, colour = 'rgba(43,26,14,0.72)') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
}

export function createGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const world = createWorld(seed);

  const game = {
    world,
    screen: SCREEN_TITLE,
    banner: '',
    bannerLeft: 0,
    hurtFlash: 0,
    elapsed: 0,

    get cameraX() {
      const max = Math.max(0, GATE_X + 320 - VIEW.width);
      return Math.min(max, Math.max(0, world.turkey.x - 430));
    },

    /** Advance one fixed step with the shell's screen bookkeeping; returns the world events. */
    step(controls) {
      const events = world.step(STEP, controls);
      this.elapsed += STEP;
      if (events & EV.STAGE) {
        const boon = world.boon;
        this.banner = boon
          ? `Stage ${world.stageIndex + 1} — ${COURSE.stages[world.stageIndex].name} · BOON: ${boon.name} — ${boon.blurb}`
          : `Stage ${world.stageIndex + 1} — ${COURSE.stages[world.stageIndex].name}`;
        this.bannerLeft = boon ? 3.6 : 2.4;
      }
      if (events & EV.MISSION) {
        this.banner = 'MISSION COMPLETE — +1 PEPPER DASH!';
        this.bannerLeft = 2.6;
      }
      if (events & (EV.HIT | EV.CAUGHT)) this.hurtFlash = 0.35;
      this.bannerLeft = Math.max(0, this.bannerLeft - STEP);
      this.hurtFlash = Math.max(0, this.hurtFlash - STEP);
      if (world.status === 'over') this.screen = SCREEN_OVER;
      if (world.status === 'escaped') this.screen = SCREEN_ESCAPED;
      return events;
    },

    draw() {
      const cam = this.cameraX;
      const stage = COURSE.stages[world.stageIndex];
      drawBackground(ctx, stage, world.stageIndex, cam);

      if (GATE_X - cam > -260 && GATE_X - cam < VIEW.width) drawGate(ctx, GATE_X - cam, GROUND_Y);

      const sx = (prop) => prop.x - cam;
      // Mud lies flat on the ground, under everything that runs over it.
      for (const prop of world.props) {
        if (prop.kind === 'mud' && sx(prop) > -220 && sx(prop) < VIEW.width + 60) drawMud(ctx, sx(prop), GROUND_Y, PROP_BOX.mud.w);
      }
      // Haystack backs go down first so the turkey can slip behind the fronts.
      for (const prop of world.props) {
        if (prop.kind === 'haystack' && sx(prop) > -180 && sx(prop) < VIEW.width + 60) drawHaystackBack(ctx, sx(prop), GROUND_Y);
      }
      for (const prop of world.props) {
        if (prop.spent || sx(prop) < -180 || sx(prop) > VIEW.width + 60) continue;
        if (prop.kind === 'fence') drawFence(ctx, sx(prop), GROUND_Y);
        else if (prop.kind === 'bale') drawBale(ctx, sx(prop), GROUND_Y);
        else if (prop.kind === 'oven') drawOven(ctx, sx(prop), GROUND_Y, ovenFlameOn(prop, world.time), world.time);
        else if (prop.kind === 'knife') drawKnife(ctx, sx(prop) + PROP_BOX.knife.w / 2, GROUND_Y - 48, world.time * 2 + prop.phase);
        else if (prop.kind === 'corn') drawCorn(ctx, sx(prop) + 15, GROUND_Y - 28 - (prop.lift || 0), world.time * 3 + prop.x);
        else if (prop.kind === 'ring') drawRing(ctx, sx(prop) + PROP_BOX.ring.w / 2, GROUND_Y - prop.lift, world.time * 2 + prop.x);
      }

      const turkey = world.turkey;
      const farmer = world.farmer;
      drawFarmer(ctx, farmer.x - cam, GROUND_Y, { runPhase: farmer.runPhase, mode: farmer.mode });
      if (!turkey.hidden) {
        const feetY = GROUND_Y - turkey.lift;
        if (turkey.dashing) {
          // Pepper-fire streaks: the burst made visible.
          ctx.strokeStyle = 'rgba(240,127,26,0.75)';
          ctx.lineWidth = 4;
          for (let i = 0; i < 3; i += 1) {
            const y = feetY - 14 - i * 16;
            ctx.beginPath();
            ctx.moveTo(turkey.x - cam - 34, y);
            ctx.lineTo(turkey.x - cam - 34 - 44 - i * 14, y);
            ctx.stroke();
          }
        }
        drawTurkey(ctx, turkey.x - cam, feetY, {
          runPhase: turkey.runPhase,
          sliding: turkey.sliding,
          flap: turkey.grounded ? 0 : 1,
        });
        if (turkey.grace > 0 && Math.floor(world.time * 10) % 2 === 0) {
          // A blink of mercy: ring the turkey while it cannot be hurt again yet.
          ctx.strokeStyle = 'rgba(255,243,214,0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(turkey.x - cam, feetY - 32, 52, 44, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const prop of world.props) {
        if (prop.kind !== 'haystack' || sx(prop) < -180 || sx(prop) > VIEW.width + 60) continue;
        const hidingHere = turkey.hidden && Math.abs(world.stackAt - (prop.x + 60)) < 2;
        drawHaystackFront(ctx, sx(prop), GROUND_Y, hidingHere);
      }

      if (this.screen !== SCREEN_TITLE) this.drawHud();
      if (this.bannerLeft > 0 && this.screen === SCREEN_PLAY) {
        text(ctx, this.banner, VIEW.width / 2, 120, { font: 'bold 34px Georgia, serif', align: 'center', colour: '#ffe9a3' });
      }
      if (this.hurtFlash > 0) {
        ctx.fillStyle = `rgba(212,58,47,${(this.hurtFlash * 0.55).toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }

      if (this.screen === SCREEN_TITLE) this.drawTitle();
      else if (this.screen === SCREEN_PAUSE) this.drawPause();
      else if (this.screen === SCREEN_OVER) this.drawEnd(false);
      else if (this.screen === SCREEN_ESCAPED) this.drawEnd(true);
    },

    drawHud() {
      panel(ctx, 18, 16, 300, 58);
      text(ctx, `SCORE ${world.score}`, 36, 46, { font: 'bold 26px system-ui, sans-serif' });
      panel(ctx, 452, 16, 376, 58);
      text(ctx, `${COURSE.stages[world.stageIndex].name} · ${Math.floor(world.distanceM)} m`, VIEW.width / 2, 46, {
        font: 'bold 23px system-ui, sans-serif',
        align: 'center',
      });
      panel(ctx, 962, 16, 300, 58);
      // Lives as little turkeys, corn as a count.
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.globalAlpha = i < world.lives ? 1 : 0.25;
        ctx.translate(988 + i * 52, 64);
        ctx.scale(0.5, 0.5);
        drawTurkey(ctx, 0, 0, { runPhase: 0 });
        ctx.restore();
      }
      drawCorn(ctx, 1148, 45, 0);
      text(ctx, `× ${world.corn}`, 1172, 46, { font: 'bold 24px system-ui, sans-serif' });

      // The mission panel: this stage's errand, its count and its little progress bar.
      const mission = world.mission;
      panel(ctx, 18, 84, 520, 46);
      if (mission.done) {
        // A finished mission is a down payment on the next stage: name its boon.
        const nextBoon = world.stageIndex < COURSE.stages.length - 1 ? BOONS[mission.kind.id] : null;
        text(ctx, nextBoon ? `✓ MISSION DONE — next stage: ${nextBoon.name}!` : `✓ MISSION DONE — ${mission.kind.name}`, 34, 108, {
          font: 'bold 21px system-ui, sans-serif',
          colour: '#a8e07c',
        });
      } else {
        text(ctx, `MISSION · ${mission.kind.name}`, 34, 108, {
          font: 'bold 20px system-ui, sans-serif',
        });
        ctx.fillStyle = 'rgba(255,243,214,0.25)';
        ctx.fillRect(330, 101, 110, 12);
        ctx.fillStyle = INK.corn;
        ctx.fillRect(330, 101, 110 * (mission.progress / mission.kind.target), 12);
        text(ctx, `${mission.progress}/${mission.kind.target}`, 452, 108, { font: 'bold 17px system-ui, sans-serif' });
      }

      // The stage boon chip: the last stage's errand, still bending this one.
      const boon = world.boon;
      if (boon) {
        panel(ctx, 18, 138, 520, 40);
        text(ctx, `STAGE BOON · ${boon.name} — ${boon.short}`, 34, 159, { font: 'bold 17px system-ui, sans-serif', colour: '#ffe9a3' });
      }

      // Pepper dash charges, right under the lives: spent peppers go pale.
      panel(ctx, 962, 84, 300, 46);
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.globalAlpha = i < world.turkey.dashCharges ? 1 : 0.25;
        drawPepper(ctx, 992 + i * 34, 108);
        ctx.restore();
      }
      text(ctx, 'DASH — SHIFT', 1096, 108, { font: 'bold 19px system-ui, sans-serif' });

      // The catch meter: the farmer's nose, filling as he closes in.
      const mw = 380;
      const mx = (VIEW.width - mw) / 2;
      const my = VIEW.height - 40;
      panel(ctx, mx - 10, my - 16, mw + 20, 34, 'rgba(43,26,14,0.6)');
      ctx.fillStyle = 'rgba(255,243,214,0.25)';
      ctx.fillRect(mx, my - 6, mw, 14);
      const m = world.meter.value;
      ctx.fillStyle = m > 0.75 ? INK.danger : m > 0.4 ? '#f07f1a' : INK.good;
      ctx.fillRect(mx, my - 6, mw * m, 14);
      text(ctx, world.turkey.hidden ? 'HIDDEN IN THE HAY…' : m > 0.25 ? 'THE FARMER HAS YOUR SCENT!' : 'CATCH METER', VIEW.width / 2, my - 30, {
        font: 'bold 16px system-ui, sans-serif',
        align: 'center',
        colour: m > 0.25 && !world.turkey.hidden ? '#ffb3a3' : INK.paper,
      });
    },

    drawTitle() {
      ctx.fillStyle = 'rgba(29,16,5,0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      panel(ctx, 240, 92, 800, 470, 'rgba(43,26,14,0.88)');
      text(ctx, 'GOBBLE RUN', VIEW.width / 2, 168, { font: 'bold 84px Georgia, serif', align: 'center', colour: '#ffb347' });
      text(ctx, 'Thanksgiving is coming — and you are the main course.', VIEW.width / 2, 228, {
        font: 'italic 24px Georgia, serif',
        align: 'center',
      });
      const lines = [
        'Outrun the farmer through the farmyard, the barnyard and the kitchen.',
        'SPACE / W — jump fences, hay bales, ovens and the barnyard mud',
        'S / ↓ — slide under carving knives · duck in a haystack to hide',
        'SHIFT — pepper dash: burst through a fence, if you carry a pepper',
        'Finish each stage\u2019s mission — corn, feather rings, close shaves —',
        'to earn peppers and bend the next stage your way. Gate: 1,800 m.',
      ];
      lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 292 + i * 36, { font: '21px system-ui, sans-serif', align: 'center' }));
      const pulse = 0.65 + Math.sin(this.elapsed * 4) * 0.35;
      ctx.globalAlpha = pulse;
      text(ctx, 'Press ENTER or tap to run', VIEW.width / 2, 512, { font: 'bold 28px system-ui, sans-serif', align: 'center', colour: '#ffe9a3' });
      ctx.globalAlpha = 1;
    },

    drawPause() {
      ctx.fillStyle = 'rgba(29,16,5,0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      text(ctx, 'PAUSED', VIEW.width / 2, 320, { font: 'bold 64px Georgia, serif', align: 'center', colour: '#ffb347' });
      text(ctx, 'P or Esc to keep running · M to mute', VIEW.width / 2, 384, { font: '22px system-ui, sans-serif', align: 'center' });
    },

    drawEnd(escaped) {
      ctx.fillStyle = 'rgba(29,16,5,0.5)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      panel(ctx, 290, 118, 700, 478, 'rgba(43,26,14,0.9)');
      text(ctx, escaped ? 'YOU ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 192, {
        font: 'bold 68px Georgia, serif',
        align: 'center',
        colour: escaped ? '#a8e07c' : '#ff9a8a',
      });
      text(ctx, escaped ? 'Through the gate and free as a bird — no dinner tonight.' : 'The farmer got his Thanksgiving dinner after all…', VIEW.width / 2, 248, {
        font: 'italic 22px Georgia, serif',
        align: 'center',
      });
      if (world.score > bestScore) bestScore = world.score;
      text(ctx, escapeGrade(world.score, escaped), VIEW.width / 2, 302, {
        font: 'bold 27px Georgia, serif',
        align: 'center',
        colour: '#ffb347',
      });
      const rows = [
        `Distance  ${Math.floor(world.distanceM)} m of 1,800 m`,
        `Corn grabbed  ${world.corn}`,
        `Missions completed  ${world.missions.completedCount} of 3 · Boons banked  ${world.boonsBanked}`,
        `Final score  ${world.score}   ·   Best  ${bestScore}`,
      ];
      rows.forEach((row, i) => text(ctx, row, VIEW.width / 2, 356 + i * 42, { font: 'bold 25px system-ui, sans-serif', align: 'center' }));
      const pulse = 0.65 + Math.sin(this.elapsed * 4) * 0.35;
      ctx.globalAlpha = pulse;
      text(ctx, 'Press ENTER or tap to run again', VIEW.width / 2, 556, { font: 'bold 26px system-ui, sans-serif', align: 'center', colour: '#ffe9a3' });
      ctx.globalAlpha = 1;
    },
  };

  return game;
}

export { EV, STEP };
