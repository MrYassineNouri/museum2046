import { useEffect, useState } from 'react';
import { sound } from './audio';

export function useMuted() {
  const [muted, setMuted] = useState(sound.muted);
  useEffect(() => sound.subscribe(setMuted), []);
  return muted;
}
