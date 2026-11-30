// Input only: pointer drags on the rings and a quiet keyboard. Dragging a ring turns it at
// the pointer's angle, smoothed so the motion stays slow; the arrow keys turn the selected
// ring a little at a time. Nothing here knows the rules — it only reports what the player did.

import { CENTRE, DRAG_FOLLOW } from './config.js';
import { ringAtPoint, turnRing, wrapAngle } from './puzzle.js';

export const ACTION_START = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;

function toField(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1280 / rect.width;
  const scaleY = 720 / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

function pointerAngle(x, y) {
  return Math.atan2(y - CENTRE.y, x - CENTRE.x);
}

export function createInput(canvas, state) {
  const actions = { value: 0 };
  let dragging = -1;
  let lastAngle = 0;
  let dragTarget = 0;
  const keysHeld = new Set();

  function press(action) {
    actions.value |= action;
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = toField(canvas, event.clientX, event.clientY);
    if (state.phase === 'title') {
      press(ACTION_START);
      return;
    }
    if (state.phase === 'night') return;
    const ring = ringAtPoint(state, point.x, point.y);
    if (ring === -1) return;
    state.selected = ring;
    dragging = ring;
    lastAngle = pointerAngle(point.x, point.y);
    dragTarget = state.rings[ring].angle;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging === -1) return;
    const point = toField(canvas, event.clientX, event.clientY);
    const angle = pointerAngle(point.x, point.y);
    const delta = wrapAngle(angle - lastAngle);
    lastAngle = angle;
    dragTarget = wrapAngle(dragTarget + delta);
  });

  function endDrag() {
    dragging = -1;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
      return;
    }
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      state.selected = Number(event.key) - 1;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      keysHeld.add('left');
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      keysHeld.add('right');
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (state.phase === 'title') press(ACTION_START);
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') {
      press(ACTION_MUTE);
    } else if (event.key === 'r' || event.key === 'R') {
      if (state.phase === 'night') press(ACTION_RESTART);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keysHeld.delete('left');
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keysHeld.delete('right');
  });

  /** The keyboard's turning direction this frame: -1, 0 or 1. */
  function direction() {
    if (keysHeld.has('left') && !keysHeld.has('right')) return -1;
    if (keysHeld.has('right') && !keysHeld.has('left')) return 1;
    return 0;
  }

  /** Ease a dragged ring toward where the pointer took it, a little each step. */
  function applyDrag() {
    if (dragging === -1) return;
    const ring = state.rings[dragging];
    if (ring.settled) {
      dragging = -1;
      return;
    }
    const delta = wrapAngle(dragTarget - ring.angle);
    turnRing(state, dragging, delta * DRAG_FOLLOW);
  }

  function takeActions() {
    const taken = actions.value;
    actions.value = 0;
    return taken;
  }

  return { direction, applyDrag, takeActions };
}
