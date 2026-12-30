import { useSyncExternalStore } from 'react';

const query = '(pointer: coarse)';
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};

/** True when the primary input is a finger. Hints use it to describe the gestures touch really has. */
export const useCoarsePointer = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
