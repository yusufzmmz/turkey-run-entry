// Boot: wires the canvas, input and audio to the game shell and runs the fixed-step loop.
// With ?shot=<scene>&seed=<n> it instead stages one deterministic frame for a screenshot.

import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { EV, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, createGame } from './game.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const baseSeed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647) + 1;

const audio = createAudio();
const input = createInput(window);
let game = createGame(canvas, baseSeed);
let runCount = 0;

function announce(message) {
  if (status) status.textContent = message;
}

function playEvents(events) {
  if (events & EV.JUMP) audio.jump();
  if (events & EV.CORN) audio.corn();
  if (events & EV.RING) audio.ring();
  if (events & EV.SHAVE) audio.shave();
  if (events & EV.DASH) audio.dash();
  if (events & EV.SMASH) audio.thud();
  if (events & EV.MISSION) audio.mission();
  if (events & EV.HIT) audio.hit();
  if (events & EV.SPOTTED) audio.spotted();
  if (events & EV.GOBBLE) audio.gobble();
  if (events & EV.CAUGHT) audio.caught();
  if (events & EV.ESCAPED) audio.escaped();
}

function startRun() {
  runCount += 1;
  game = createGame(canvas, baseSeed + runCount * 7919);
  game.screen = SCREEN_PLAY;
  audio.gobble();
  announce('Gobble Run started. The farmer is coming!');
}

if (params.has('shot')) {
  // Screenshot mode: stage the scene, draw one frame, and say when it is ready.
  stageShot(game, params.get('shot'));
  game.draw();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      handleStep();
      input.endStep();
    }
    game.draw();
  }

  function handleStep() {
    if (input.mutePressed()) {
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    }
    if (game.screen === SCREEN_TITLE) {
      game.elapsed += STEP;
      if (input.confirmPressed()) {
        audio.unlock();
        startRun();
      }
      return;
    }
    if (game.screen === SCREEN_OVER || game.screen === SCREEN_ESCAPED) {
      game.elapsed += STEP;
      if (input.confirmPressed()) startRun();
      return;
    }
    if (input.pausePressed()) {
      game.screen = game.screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
      return;
    }
    if (game.screen === SCREEN_PAUSE) return;

    const events = game.step({
      jump: input.jumpPressed(),
      ducking: input.slideHeld(),
      dash: input.dashPressed(),
    });
    playEvents(events);
    if (game.screen === SCREEN_OVER) announce(`Caught! Final score ${game.world.score}. Press Enter to run again.`);
    if (game.world.status === 'escaped') announce(`Escaped! Final score ${game.world.score}. Press Enter to run again.`);
  }

  requestAnimationFrame(frame);
}

window.__gobble = game;
