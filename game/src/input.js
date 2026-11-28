// Keyboard and pointer input as a small state object the turkey reads each step.
// Jump and slide are edge-triggered (pressed this step) as well as held, so controls answer at once.

export function createInput(target) {
  const held = new Set();
  const pressed = new Set();

  const codeFor = {
    jump: ['Space', 'ArrowUp', 'KeyW'],
    slide: ['ArrowDown', 'KeyS'],
    dash: ['ShiftLeft', 'ShiftRight', 'KeyJ'],
    pause: ['KeyP', 'Escape'],
    mute: ['KeyM'],
    confirm: ['Enter', 'Space'],
  };

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onPointerDown() {
    held.add('Pointer');
    pressed.add('Pointer');
  }
  function onPointerUp() {
    held.delete('Pointer');
  }

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('pointerdown', onPointerDown);
  target.addEventListener('pointerup', onPointerUp);

  const any = (list, set) => list.some((code) => set.has(code));

  return {
    /** Held-state reads, for sliding and hiding. */
    jumpHeld: () => any(codeFor.jump, held) || held.has('Pointer'),
    slideHeld: () => any(codeFor.slide, held),
    /** Edge reads: true once per physical press; call endStep() after each simulation step. */
    jumpPressed: () => any(codeFor.jump, pressed) || pressed.has('Pointer'),
    slidePressed: () => any(codeFor.slide, pressed),
    dashPressed: () => any(codeFor.dash, pressed),
    pausePressed: () => any(codeFor.pause, pressed),
    mutePressed: () => any(codeFor.mute, pressed),
    confirmPressed: () => any(codeFor.confirm, pressed),
    endStep() {
      pressed.clear();
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('pointerdown', onPointerDown);
      target.removeEventListener('pointerup', onPointerUp);
    },
  };
}
