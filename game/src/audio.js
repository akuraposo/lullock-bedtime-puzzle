// Sound, generated, never loaded: a soft two-tone drone that fades as the night dims, and a
// single low bell each time a ring settles. Nothing plays until the player first touches the
// page (the browser's autoplay rule), and M or the corner button silences it.

import { DRONE } from './config.js';
export function createAudio() {
  let context = null;
  let droneGain = null;
  let started = false;
  let muted = false;
  let master = null;

  /** Build the graph on the first gesture; safe to call again, it does nothing twice. */
  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(context.destination);

      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = DRONE.filterHz;
      filter.connect(master);

      droneGain = context.createGain();
      droneGain.gain.value = 0.0;
      droneGain.connect(filter);

      // Two detuned sines a fifth apart: a warm hum, no edge to it.
      for (const [frequency, level] of [[110, 0.5], [164.81, 0.32], [220, 0.12]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = level;
        voice.connect(voiceGain);
        voiceGain.connect(droneGain);
        voice.start();
      }
      // A slow swell so the drone never starts with a click.
      droneGain.gain.linearRampToValueAtTime(DRONE.level, context.currentTime + 2.5);
      // The context can start suspended even after a gesture; wake it explicitly.
      if (context.state === 'suspended') void context.resume();
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** `progress` is 0 at the start of the night and 1 when every ring has settled: the drone
   *  thins to a whisper as the scene darkens. */
  function setCalm(progress) {
    if (!started || !droneGain) return;
    const target = DRONE.level * (1 - DRONE.fade * progress);
    droneGain.gain.setTargetAtTime(target, context.currentTime, 1.2);
  }

  /** One soft bell, a low sine with a slow fade: the sound of a ring settling. */
  function chime() {
    if (!started || muted) return;
    try {
      const now = context.currentTime;
      for (const [frequency, level, delay] of [[523.25, 0.16, 0], [783.99, 0.07, 0.12]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.setValueAtTime(0, now + delay);
        voiceGain.gain.linearRampToValueAtTime(level, now + delay + 0.05);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4);
        voice.connect(voiceGain);
        voiceGain.connect(master);
        voice.start(now + delay);
        voice.stop(now + delay + 2.6);
      }
    } catch {
      // Sound is garnish: a failure here never stops the puzzle.
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.2);
    return muted;
  }

  return { ensure, setCalm, chime, toggleMute, isMuted: () => muted };
}
