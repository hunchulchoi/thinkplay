import { useEffect, useState } from 'react';
import { createSoundEffects } from './soundEffects';

export function useSoundEffects() {
  const [sound] = useState(createSoundEffects);
  const [enabled, setEnabled] = useState(sound.isEnabled);
  useEffect(() => {
    const visibility = () => document.hidden ? sound.pause() : sound.activate();
    const hide = () => sound.pause();
    const show = () => visibility();
    visibility();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      sound.dispose();
    };
  }, [sound]);
  const toggle = () => {
    const next = !sound.isEnabled();
    sound.setEnabled(next); setEnabled(next);
    if (next) void sound.play('select');
  };
  return { sound, enabled, toggle };
}
