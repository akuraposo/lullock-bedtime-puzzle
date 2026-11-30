// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The night moves between four phases: title, play, breath and night.
//
// ?seed=N fixes the stars and the rings' starting angles. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACTION_MUTE, ACTION_RESTART, ACTION_START, createInput } from './input.js';
import { createPuzzle, PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE, resetPuzzle, stepPuzzle } from './puzzle.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createPuzzle(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, state);
  let accumulator = 0;
  let last = performance.now();
  let wasBreath = false;

  // Screen readers (and anyone watching the page's text) hear the phase changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginNight() {
    resetPuzzle(state, seed);
    accumulator = 0;
    // Re-warm the audio: the browser may have suspended the context during the long,
    // quiet breathing cue, and a fresh night should sound as soft as the first.
    audio.ensure();
    announce('A fresh night. Turn the rings until each gold crescent meets the marker.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_START && state.phase === PHASE_TITLE) {
      audio.ensure();
      state.phase = PHASE_PLAY;
      announce('Playing. Turn the rings until each gold crescent meets the marker at the top.');
    } else if (actions & ACTION_MUTE) {
      audio.ensure();
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    } else if (actions & ACTION_RESTART && state.phase === PHASE_NIGHT) {
      beginNight();
    }

    if (state.phase !== PHASE_TITLE) {
      input.applyDrag();
      while (accumulator >= STEP) {
        const settled = stepPuzzle(state, input.direction());
        if (settled) audio.chime();
        audio.setCalm(state.progress);
        accumulator -= STEP;
        if (state.phase === PHASE_BREATH && !wasBreath) {
          wasBreath = true;
          announce('The night is aligned. Breathe in… and out. Three slow breaths.');
        }
        if (state.phase === PHASE_NIGHT && wasBreath) {
          wasBreath = false;
          announce('Goodnight. Press R to drift again.');
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state);
  }

  // Leaving the tab quiets nothing: there is no timer here, and the night simply waits.
  announce('Lullock. Click or press Space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
