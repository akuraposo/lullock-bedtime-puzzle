// Drawing only: the night's state and the current phase in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Everything is drawn with code —
// a gradient sky, a soft moon, twinkling stars, three rings of glyphs — no images.
// The dimming is a slow fade of the whole scene's light, and the stars rise as it darkens.

import { BREATH, CENTRE, FIELD, FONT_BODY, FONT_TITLE, PALETTE } from './config.js';
import { breathMoment, hintLine, PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

const TAU = Math.PI * 2;
const SEGMENT = TAU / 8;

/** Mix two hex colours by `k` (0 = first, 1 = second). */
function mix(hexA, hexB, k) {
  const a = Number.parseInt(hexA.slice(1), 16);
  const b = Number.parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * k);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * k);
  const b2 = Math.round((a & 255) + ((b & 255) - (a & 255)) * k);
  return `rgb(${r},${g},${b2})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const dim = 1 - state.brightness;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, PALETTE.skyTopDim, dim));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.skyBottomDim, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // The stars rise as the night dims: faint at the start, bright by the end.
    const starAlpha = 0.15 + 0.75 * dim;
    for (const star of state.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(state.time * star.speed + star.twinkle);
      context.globalAlpha = starAlpha * twinkle;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(state) {
    // A large soft moon behind the dial, its glow breathing almost imperceptibly.
    const breathe = 1 + 0.02 * Math.sin(state.time * 0.5);
    const glow = context.createRadialGradient(CENTRE.x, CENTRE.y, 60, CENTRE.x, CENTRE.y, 330 * breathe);
    glow.addColorStop(0, `rgba(232, 217, 168, ${0.14 * state.brightness})`);
    glow.addColorStop(1, 'rgba(232, 217, 168, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    context.globalAlpha = 0.28 + 0.62 * state.brightness;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, 52, 0, TAU);
    context.fill();
    // The moon's quiet face: three soft craters, barely there.
    context.fillStyle = 'rgba(180, 165, 120, 0.5)';
    context.beginPath();
    context.arc(CENTRE.x - 16, CENTRE.y - 10, 9, 0, TAU);
    context.arc(CENTRE.x + 14, CENTRE.y + 6, 12, 0, TAU);
    context.arc(CENTRE.x + 4, CENTRE.y - 24, 6, 0, TAU);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawGlyph(kind, x, y, size, color, alpha) {
    context.save();
    context.translate(x, y);
    context.globalAlpha = alpha;
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 2;
    context.lineCap = 'round';
    if (kind === 'star') {
      // A four-point sparkle: eight vertices, long and short alternating.
      context.beginPath();
      for (let point = 0; point < 8; point += 1) {
        const angle = (point * Math.PI) / 4 - Math.PI / 2;
        const radius = point % 2 === 0 ? size : size * 0.32;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (point === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fill();
    } else if (kind === 'moon') {
      context.beginPath();
      context.arc(0, 0, size, Math.PI * 0.35, Math.PI * 1.65);
      context.arc(size * 0.45, -size * 0.15, size * 0.85, Math.PI * 1.55, Math.PI * 0.45, true);
      context.closePath();
      context.fill();
    } else if (kind === 'firefly') {
      context.beginPath();
      context.arc(0, 0, size * 0.55, 0, TAU);
      context.fill();
      context.globalAlpha = alpha * 0.35;
      context.beginPath();
      context.arc(0, 0, size, 0, TAU);
      context.fill();
    } else {
      context.beginPath();
      context.arc(0, 0, size * 0.6, 0, TAU);
      context.stroke();
    }
    context.restore();
  }

  function drawRings(state) {
    for (let index = 0; index < state.rings.length; index += 1) {
      const ring = state.rings[index];
      const selected = index === state.selected && state.phase === PHASE_PLAY;
      const track = selected ? PALETTE.ringTrackSelected : PALETTE.ringTrack;
      context.globalAlpha = 0.55 + 0.45 * state.brightness;
      context.strokeStyle = track;
      context.lineWidth = selected ? 3 : 1.5;
      context.beginPath();
      context.arc(CENTRE.x, CENTRE.y, ring.radius, 0, TAU);
      context.stroke();

      // The alignment marker at the top: a small gold diamond the crescent must meet.
      const markerY = CENTRE.y - ring.radius;
      context.globalAlpha = 0.9;
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(CENTRE.x, markerY - 14);
      context.lineTo(CENTRE.x + 7, markerY - 5);
      context.lineTo(CENTRE.x, markerY + 4);
      context.lineTo(CENTRE.x - 7, markerY - 5);
      context.closePath();
      context.fill();

      // A faint gold arc shows the settling zone around the marker.
      context.globalAlpha = 0.35;
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(CENTRE.x, CENTRE.y, ring.radius, -Math.PI / 2 - 0.1, -Math.PI / 2 + 0.1);
      context.stroke();

      // The glyphs, carried around by the ring's angle.
      for (let segment = 0; segment < ring.segments; segment += 1) {
        const angle = -Math.PI / 2 + segment * SEGMENT + ring.angle;
        const x = CENTRE.x + Math.cos(angle) * ring.radius;
        const y = CENTRE.y + Math.sin(angle) * ring.radius;
        const isKey = segment === ring.key;
        const color = isKey ? PALETTE.glyphKey : PALETTE.glyph;
        const alpha = isKey ? 0.95 : 0.5 + 0.3 * state.brightness;
        const size = isKey ? 13 : 9;
        drawGlyph(ring.glyph, x, y, size, color, alpha);
        if (ring.settled && isKey) {
          // A settled crescent glows softly.
          context.globalAlpha = 0.25 + 0.35 * ring.glow;
          context.fillStyle = PALETTE.gold;
          context.beginPath();
          context.arc(x, y, 20, 0, TAU);
          context.fill();
          context.globalAlpha = 1;
        }
      }
      context.globalAlpha = 1;
    }
  }

  function drawHeader(state) {
    text('Lullock', FIELD.width / 2, 64, 46, PALETTE.text, 'center', FONT_TITLE);
    text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 94, 17, PALETTE.muted, 'center', FONT_BODY);
  }

  function drawHint(state) {
    const settled = state.rings.filter((ring) => ring.settled).length;
    // Three small dots under the dial: one lit per settled ring. No numbers anywhere.
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = index < settled ? PALETTE.gold : PALETTE.faint;
      context.beginPath();
      context.arc(FIELD.width / 2 - 24 + index * 24, 668, 5, 0, TAU);
      context.fill();
    }
    text(hintLine(state), FIELD.width / 2, 700, 16, PALETTE.muted, 'center', FONT_BODY);
  }

  function drawTitlePanel(state) {
    context.fillStyle = 'rgba(10, 13, 26, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('Lullock', FIELD.width / 2, 250, 64, PALETTE.text, 'center', FONT_TITLE);
    text('one slow puzzle before sleep', FIELD.width / 2, 292, 20, PALETTE.muted, 'center', FONT_BODY);
    text('turn the rings until each gold crescent meets the marker at the top', FIELD.width / 2, 340, 18, PALETTE.text, 'center', FONT_BODY);
    text('the night dims a little with every ring that settles', FIELD.width / 2, 372, 18, PALETTE.text, 'center', FONT_BODY);
    text('then breathe, three slow breaths, and drift off', FIELD.width / 2, 404, 18, PALETTE.text, 'center', FONT_BODY);
    text('drag a ring · or press 1 2 3 and turn with ← → · M for sound', FIELD.width / 2, 470, 16, PALETTE.faint, 'center', FONT_BODY);
    text('click anywhere to begin', FIELD.width / 2, 540, 20, PALETTE.gold, 'center', FONT_BODY);
    void state;
  }

  function drawBreath(state) {
    const moment = breathMoment(state);
    const base = 150 * moment.radius;
    // Concentric halos that breathe with the circle, nothing sharp or sudden.
    for (const [factor, alpha] of [[1.35, 0.08], [1.15, 0.14]]) {
      context.fillStyle = `rgba(201, 212, 242, ${alpha})`;
      context.beginPath();
      context.arc(CENTRE.x, CENTRE.y, base * factor, 0, TAU);
      context.fill();
    }
    context.fillStyle = 'rgba(201, 212, 242, 0.22)';
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, base, 0, TAU);
    context.fill();
    context.strokeStyle = 'rgba(230, 226, 212, 0.75)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, base, 0, TAU);
    context.stroke();

    text(moment.label, FIELD.width / 2, CENTRE.y - base - 34, 30, PALETTE.text, 'center', FONT_TITLE);
    text(`breath ${Math.min(state.breathIndex + 1, BREATH.count)} of ${BREATH.count}`, FIELD.width / 2, CENTRE.y + base + 52, 16, PALETTE.muted, 'center', FONT_BODY);
    text(hintLine(state), FIELD.width / 2, 700, 16, PALETTE.muted, 'center', FONT_BODY);
  }

  function drawNight(state) {
    drawBreathBackground(state);
    text('goodnight', FIELD.width / 2, 330, 56, PALETTE.text, 'center', FONT_TITLE);
    text('the night is aligned, and so are you', FIELD.width / 2, 378, 19, PALETTE.muted, 'center', FONT_BODY);
    text('press R to drift again — or just close the tab and sleep', FIELD.width / 2, 470, 16, PALETTE.faint, 'center', FONT_BODY);
  }

  function drawBreathBackground(state) {
    // The faintest echo of the dial: a small resting circle where the moon was.
    context.strokeStyle = 'rgba(201, 212, 242, 0.18)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, 90, 0, TAU);
    context.stroke();
    void state;
  }

  /** Paint one frame for the phase the puzzle is in. */
  function draw(state) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(state);
    if (state.phase === PHASE_BREATH || state.phase === PHASE_NIGHT) {
      drawMoon(state);
      if (state.phase === PHASE_BREATH) drawBreath(state);
      else drawNight(state);
      return;
    }
    drawMoon(state);
    drawRings(state);
    drawHeader(state);
    drawHint(state);
    if (state.phase === PHASE_TITLE) drawTitlePanel(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
