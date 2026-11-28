// All of Gobble Run's art, drawn in canvas code: the turkey, the farmer, the props and the
// three stage backdrops. Autumn palette throughout; every shape is a path, no image files.

import { GROUND_Y, INK, VIEW } from './config.js';

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** The turkey, feet at (x, feetY). runPhase advances with distance; sliding flattens the body. */
export function drawTurkey(ctx, x, feetY, { runPhase = 0, sliding = false, flap = 0 } = {}) {
  const bob = sliding ? 0 : Math.abs(Math.sin(runPhase)) * 4;
  const bodyY = feetY - (sliding ? 20 : 34) - bob;
  ctx.save();
  ctx.translate(x, bodyY);
  // Tail fan: five feathers fanned behind, in autumn browns and rust.
  const feathers = ['#8a4b1f', '#a85f24', '#c47b33', '#a85f24', '#8a4b1f'];
  feathers.forEach((colour, i) => {
    const angle = -0.5 + i * 0.26;
    ctx.save();
    ctx.translate(-26, -6);
    ctx.rotate(angle - (sliding ? 0.35 : 0));
    ellipse(ctx, -20, 0, 26, 9, colour);
    ellipse(ctx, -38, 0, 8, 5, '#e8a04c');
    ctx.restore();
  });
  // Legs: two orange sticks alternating with the run cycle (hidden while sliding).
  if (!sliding) {
    ctx.strokeStyle = '#e07b24';
    ctx.lineWidth = 5;
    const stride = Math.sin(runPhase) * 14;
    ctx.beginPath();
    ctx.moveTo(-4, 22);
    ctx.lineTo(-4 + stride, 34 + bob);
    ctx.moveTo(10, 22);
    ctx.lineTo(10 - stride, 34 + bob);
    ctx.stroke();
  }
  // Body.
  ellipse(ctx, 0, 0, 36, sliding ? 17 : 26, '#7a4a21');
  ellipse(ctx, 4, 3, 28, sliding ? 12 : 19, '#96602c');
  // Wing, flapping a little while airborne (flap > 0).
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(-flap * 0.7 + Math.sin(runPhase * 2) * 0.06);
  ellipse(ctx, 0, 0, 19, 11, '#5f3a18');
  ctx.restore();
  // Neck and head, stretched forward while sliding.
  const headX = sliding ? 40 : 30;
  const headY = sliding ? -8 : -26 - bob * 0.4;
  ctx.strokeStyle = '#96602c';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(20, -8);
  ctx.lineTo(headX, headY + 6);
  ctx.stroke();
  ellipse(ctx, headX, headY, 13, 11, '#a5692f');
  // Beak and wattle: the unmistakable turkey silhouette.
  ctx.fillStyle = '#f2a81d';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 24, headY + 2);
  ctx.lineTo(headX + 10, headY + 6);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, headX + 7, headY + 9, 4.5, 8, INK.danger);
  // Eye: wide and worried.
  ellipse(ctx, headX + 3, headY - 3, 4.6, 4.6, '#fff');
  ellipse(ctx, headX + 4.5, headY - 3, 2.4, 2.4, INK.outline);
  ctx.restore();
}

/** The farmer, feet at (x, feetY), pitchfork in hand. mode colours his face and bubble. */
export function drawFarmer(ctx, x, feetY, { runPhase = 0, mode = 'chase' } = {}) {
  const stride = Math.sin(runPhase) * 12;
  ctx.save();
  ctx.translate(x, feetY);
  // Legs in denim.
  ctx.strokeStyle = '#33526e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-6, -44);
  ctx.lineTo(-6 + stride, 0);
  ctx.moveTo(8, -44);
  ctx.lineTo(8 - stride, 0);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(-14 + stride, -6, 16, 6);
  ctx.fillRect(0 - stride, -6, 16, 6);
  // Overalls and shirt.
  roundRect(ctx, -17, -88, 36, 48, 6, '#3f6ea5');
  roundRect(ctx, -19, -102, 40, 20, 6, '#c94f36');
  // Arm reaching forward, pitchfork raised.
  ctx.strokeStyle = '#c94f36';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(14, -92);
  ctx.lineTo(34, -74);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(30, -96);
  ctx.lineTo(44, -52);
  ctx.stroke();
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(44 + i * 6, -52);
    ctx.lineTo(44 + i * 6, -66);
    ctx.stroke();
  }
  // Head with a straw hat.
  ellipse(ctx, 2, -114, 14, 13, '#e8b08a');
  ellipse(ctx, 2, -122, 22, 6, '#e8c85a');
  roundRect(ctx, -8, -136, 20, 10, 4, '#e8c85a');
  // Eyes fixed ahead; a frown while searching.
  ellipse(ctx, 8, -114, 2.4, 2.4, INK.outline);
  ctx.restore();
  // Speech bubble: "!" when he has the scent, "?" while he searches a haystack.
  const glyph = mode === 'search' ? '?' : mode === 'lunge' ? '!' : null;
  if (glyph) {
    const bx = x + 34;
    const by = feetY - 168;
    ellipse(ctx, bx, by, 15, 13, '#fff');
    ctx.fillStyle = glyph === '?' ? '#8a6d1f' : INK.danger;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, bx, by + 1);
  }
}

export function drawFence(ctx, sx, groundY) {
  ctx.fillStyle = '#9c6b32';
  ctx.fillRect(sx, groundY - 54, 8, 54);
  ctx.fillRect(sx + 26, groundY - 54, 8, 54);
  ctx.fillRect(sx + 52, groundY - 54, 8, 54);
  ctx.fillStyle = '#b07f3d';
  ctx.fillRect(sx - 4, groundY - 46, 72, 9);
  ctx.fillRect(sx - 4, groundY - 22, 72, 9);
}

export function drawBale(ctx, sx, groundY) {
  ellipse(ctx, sx + 35, groundY - 24, 36, 25, '#dcb84e');
  ellipse(ctx, sx + 35, groundY - 24, 26, 17, '#eacd6d');
  ellipse(ctx, sx + 35, groundY - 24, 15, 10, '#dcb84e');
  ctx.strokeStyle = '#b8933a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx + 35, groundY - 24, 26, 17, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** A carving knife hovering at head height, slowly spinning: slide under it. */
export function drawKnife(ctx, sx, centreY, spin) {
  ctx.save();
  ctx.translate(sx, centreY);
  ctx.rotate(Math.sin(spin) * 0.22);
  // Blade.
  ctx.fillStyle = '#d7dce4';
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.lineTo(16, -8);
  ctx.quadraticCurveTo(30, 0, 16, 7);
  ctx.lineTo(-34, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aeb6c2';
  ctx.fillRect(-34, -1.5, 52, 3);
  // Handle.
  roundRect(ctx, 18, -5, 20, 10, 4, '#5f3a18');
  ctx.restore();
  // A glint, so the eye catches the danger.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(sx - 12, centreY - 5, 5, 2, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A kitchen range with a heavy door; when flameOn, fire licks above the hob. */
export function drawOven(ctx, sx, groundY, flameOn, flicker) {
  roundRect(ctx, sx, groundY - 108, 96, 108, 8, '#4b4f57');
  roundRect(ctx, sx + 8, groundY - 96, 80, 62, 6, '#2e3138');
  roundRect(ctx, sx + 14, groundY - 90, 68, 40, 4, '#17181c');
  ctx.fillStyle = '#c8ccd4';
  ctx.fillRect(sx + 12, groundY - 102, 72, 5);
  // Hob rings.
  ellipse(ctx, sx + 26, groundY - 104, 10, 3.5, '#22242a');
  ellipse(ctx, sx + 68, groundY - 104, 10, 3.5, '#22242a');
  if (flameOn) {
    for (let i = 0; i < 5; i += 1) {
      const fx = sx + 14 + i * 18;
      const fh = 44 + Math.sin(flicker * 9 + i * 1.7) * 14;
      ctx.fillStyle = i % 2 ? '#f07f1a' : '#f7b733';
      ctx.beginPath();
      ctx.moveTo(fx - 8, groundY - 108);
      ctx.quadraticCurveTo(fx, groundY - 108 - fh, fx + 8, groundY - 108);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawCorn(ctx, sx, centreY, sway) {
  ctx.save();
  ctx.translate(sx, centreY);
  ctx.rotate(Math.sin(sway) * 0.12);
  ellipse(ctx, 0, 0, 10, 17, INK.corn);
  ctx.strokeStyle = INK.cornDark;
  ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -15);
    ctx.lineTo(i * 6, 15);
    ctx.stroke();
  }
  // Husk leaves.
  ctx.fillStyle = INK.good;
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.quadraticCurveTo(-16, 20, -6, 22);
  ctx.quadraticCurveTo(-4, 14, -2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.quadraticCurveTo(16, 20, 6, 22);
  ctx.quadraticCurveTo(4, 14, 2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A haystack the turkey can dive into. Draw the back before the turkey, the front after. */
export function drawHaystackBack(ctx, sx, groundY) {
  ctx.fillStyle = '#cfa83e';
  ctx.beginPath();
  ctx.moveTo(sx, groundY);
  ctx.quadraticCurveTo(sx + 14, groundY - 84, sx + 60, groundY - 88);
  ctx.quadraticCurveTo(sx + 106, groundY - 84, sx + 120, groundY);
  ctx.closePath();
  ctx.fill();
}

export function drawHaystackFront(ctx, sx, groundY, hiding) {
  ctx.fillStyle = '#e3bc52';
  ctx.beginPath();
  ctx.moveTo(sx + 8, groundY);
  ctx.quadraticCurveTo(sx + 22, groundY - 62, sx + 60, groundY - 66);
  ctx.quadraticCurveTo(sx + 98, groundY - 62, sx + 112, groundY);
  ctx.closePath();
  ctx.fill();
  // Straw strokes.
  ctx.strokeStyle = '#c49a35';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(sx + 22 + i * 18, groundY - 12 - (i % 3) * 9);
    ctx.lineTo(sx + 30 + i * 18, groundY - 26 - (i % 3) * 9);
    ctx.stroke();
  }
  if (hiding) {
    // Just a tail fan and one worried eye poking out of the straw.
    const fx = sx + 88;
    const fy = groundY - 34;
    ellipse(ctx, fx, fy, 15, 7, '#a85f24');
    ellipse(ctx, fx + 12, fy - 2, 6, 4, '#e8a04c');
    ellipse(ctx, sx + 34, groundY - 44, 5, 5, '#fff');
    ellipse(ctx, sx + 35.5, groundY - 44, 2.6, 2.6, INK.outline);
  }
}

/** The finish: a farm gate standing open, with a meadow and rising sun beyond it. */
export function drawGate(ctx, sx, groundY) {
  // Beyond the gate: bright meadow.
  const grad = ctx.createLinearGradient(sx, groundY - 300, sx, groundY);
  grad.addColorStop(0, '#ffe9a3');
  grad.addColorStop(1, '#a8d97c');
  ctx.fillStyle = grad;
  ctx.fillRect(sx + 8, groundY - 300, 240, 300);
  ellipse(ctx, sx + 128, groundY - 236, 34, 34, '#fff3b0');
  // Posts and the swung-open gate leaf.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(sx, groundY - 190, 14, 190);
  ctx.fillRect(sx + 196, groundY - 190, 14, 190);
  ctx.save();
  ctx.translate(sx + 6, groundY);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#96602c';
  ctx.fillRect(0, -170, 10, 170);
  ctx.fillRect(0, -160, 120, 9);
  ctx.fillRect(0, -84, 120, 9);
  ctx.restore();
  // A hand-painted sign.
  roundRect(ctx, sx + 52, groundY - 236, 116, 34, 6, INK.paper);
  ctx.fillStyle = INK.outline;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FREEDOM →', sx + 110, groundY - 218);
}

/** A feather ring: a hoop of the turkey's own lost feathers, glowing at jump height. */
export function drawRing(ctx, sx, centreY, sway) {
  ctx.save();
  ctx.translate(sx, centreY);
  // The glow first, so the hoop reads as worth flying through.
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 52);
  glow.addColorStop(0, 'rgba(255,233,163,0.5)');
  glow.addColorStop(1, 'rgba(255,233,163,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-52, -52, 104, 104);
  ctx.rotate(Math.sin(sway) * 0.08);
  ctx.strokeStyle = '#ffe9a3';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  // Feathers tied around the hoop, tips outward.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    ctx.save();
    ctx.translate(Math.cos(a) * 36, Math.sin(a) * 36);
    ctx.rotate(a + Math.PI / 2);
    ellipse(ctx, 0, -7, 5, 11, i % 2 ? '#e8a04c' : '#c97b2f');
    ctx.restore();
  }
  ctx.restore();
}

/** Barnyard mud: a wide, shining puddle that swallows a running bird's pace. */
export function drawMud(ctx, sx, groundY, width) {
  ellipse(ctx, sx + width / 2, groundY - 3, width / 2, 9, '#5d4037');
  ellipse(ctx, sx + width / 2, groundY - 5, width / 2 - 12, 6, '#6d4c41');
  // A sky shine and two innocent-looking ripples.
  ellipse(ctx, sx + width * 0.34, groundY - 6, 20, 2.4, 'rgba(255,243,214,0.35)');
  ctx.strokeStyle = 'rgba(43,26,14,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(sx + width * 0.66, groundY - 5, 12, 2.6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** A hot pepper, drawn small: the dash charge icon for the HUD. */
export function drawPepper(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  // The curved red body.
  ctx.fillStyle = '#d43a2f';
  ctx.beginPath();
  ctx.moveTo(-3, -8);
  ctx.quadraticCurveTo(12, -6, 11, 6);
  ctx.quadraticCurveTo(10, 14, 2, 15);
  ctx.quadraticCurveTo(9, 6, 5, 0);
  ctx.quadraticCurveTo(1, -4, -3, -8);
  ctx.closePath();
  ctx.fill();
  // The green stem.
  ctx.strokeStyle = INK.good;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.quadraticCurveTo(-4, -13, 1, -15);
  ctx.stroke();
  ctx.restore();
}

/** The scrolling backdrop for a stage: sky, far silhouettes, ground. Parallax from cameraX. */
export function drawBackground(ctx, stage, stageIndex, cameraX) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // Sun (or kitchen lamp glow) drifting slowly against the scroll.
  const sunX = VIEW.width - 220 - (cameraX * 0.02) % 60;
  ellipse(ctx, sunX, 108, 46, 46, 'rgba(255,240,190,0.9)');
  ellipse(ctx, sunX, 108, 60, 60, 'rgba(255,240,190,0.25)');
  ctx.save();
  ctx.translate(-(cameraX * 0.25) % 640, 0);
  ctx.fillStyle = 'rgba(43,26,14,0.35)';
  if (stageIndex < 2) {
    // Rolling hills, a barn and a windmill on the horizon.
    for (let base = 0; base < VIEW.width + 640; base += 640) {
      ctx.beginPath();
      ctx.ellipse(base + 200, GROUND_Y + 40, 340, 120, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(base + 430, GROUND_Y - 118, 92, 62);
      ctx.beginPath();
      ctx.moveTo(base + 424, GROUND_Y - 118);
      ctx.lineTo(base + 476, GROUND_Y - 148);
      ctx.lineTo(base + 528, GROUND_Y - 118);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Kitchen wall: cabinets and a window silhouette.
    for (let base = 0; base < VIEW.width + 640; base += 640) {
      ctx.fillRect(base + 60, 150, 150, 110);
      ctx.fillRect(base + 260, 130, 110, 190);
      ctx.fillRect(base + 430, 170, 170, 90);
    }
  }
  ctx.restore();
  // Ground band with a scrolling tread so the run speed reads.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.dark;
  const tread = 46;
  const off = -(cameraX % tread);
  for (let x = off; x < VIEW.width; x += tread) {
    ctx.fillRect(x, GROUND_Y + 26, 22, 7);
    ctx.fillRect(x + 14, GROUND_Y + 74, 22, 7);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 5);
}
