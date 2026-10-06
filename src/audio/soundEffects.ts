export type SoundEffect = 'select' | 'place' | 'rotate' | 'return' | 'reset' | 'retry' | 'success';
type Note = readonly [frequency: number, offset: number, duration: number];
const tones: Record<SoundEffect, readonly Note[]> = {
  select: [[740, 0, .09]],
  place: [[523, 0, .09], [784, .06, .13]],
  rotate: [[659, 0, .08], [880, .07, .12]],
  return: [[659, 0, .08], [523, .07, .12]],
  reset: [[523, 0, .08], [659, .08, .12]],
  retry: [[440, 0, .12], [523, .12, .16]],
  success: [[523, 0, .14], [659, .13, .14], [784, .26, .14], [1047, .39, .28]],
};
type Options = { createContext?: () => AudioContext; storage?: Pick<Storage, 'getItem' | 'setItem'> | null };

export function createSoundEffects(options: Options = {}) {
  let enabled = true;
  let active = true;
  let generation = 0;
  let context: AudioContext | null = null;
  let storage = options.storage;
  try {
    if (storage === undefined && typeof window !== 'undefined') storage = window.localStorage;
    enabled = storage?.getItem('thinkplay-sound') !== 'off';
  } catch { /* Private mode/storage restrictions must not block play. */ }
  const voices = new Set<{ oscillator: OscillatorNode; gain: GainNode }>();
  const createContext = options.createContext ?? (() => {
    const browser = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const Constructor = browser.AudioContext ?? browser.webkitAudioContext;
    if (!Constructor) throw new Error('Web Audio unavailable');
    return new Constructor();
  });
  const getContext = (): AudioContext => {
    if (!context || context.state === 'closed') context = createContext();
    return context;
  };
  const stopVoices = () => {
    for (const { oscillator, gain } of voices) {
      try { oscillator.stop(); } catch { /* Already ended. */ }
      oscillator.disconnect(); gain.disconnect();
    }
    voices.clear();
  };
  const suspend = () => {
    try { void context?.suspend().catch(() => {}); } catch { /* Unsupported/closed context. */ }
  };
  const play = async (effect: SoundEffect) => {
    if (!enabled || !active) return;
    const request = ++generation;
    try {
      const audio = getContext();
      // Call resume synchronously within the gesture, including Safari's interrupted state.
      if (audio.state !== 'running') await audio.resume();
      if (request !== generation || !enabled || !active || audio.state !== 'running') return;
      stopVoices(); // Keep rapid tapping quiet and bounded; never queue old sounds.
      const now = audio.currentTime + .005;
      for (const [frequency, offset, duration] of tones[effect]) {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const voice = { oscillator, gain };
        voices.add(voice);
        const start = now + offset;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.linearRampToValueAtTime(.065, start + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
        oscillator.connect(gain); gain.connect(audio.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); voices.delete(voice); };
        oscillator.start(start); oscillator.stop(start + duration + .02);
      }
    } catch {
      // A delayed resume failure must not stop a more recent interaction's sound.
      if (request === generation) stopVoices();
    }
  };
  return {
    play,
    unlock: () => {
      if (!enabled || !active) return;
      try {
        const audio = getContext();
        if (audio.state !== 'running') void audio.resume().catch(() => {});
      } catch { /* Retry on the next gesture if audio is unavailable. */ }
    },
    isEnabled: () => enabled,
    setEnabled: (value: boolean) => {
      enabled = value;
      generation++;
      if (!value) { stopVoices(); suspend(); }
      try { storage?.setItem('thinkplay-sound', value ? 'on' : 'off'); } catch { /* Keep in-memory setting. */ }
    },
    pause: () => { active = false; generation++; stopVoices(); suspend(); },
    activate: () => { active = true; }, // Resume only from the next user gesture.
    dispose: () => {
      generation++; stopVoices();
      try { void context?.close().catch(() => {}); } catch { /* Already closed. */ }
      context = null;
    },
  };
}
