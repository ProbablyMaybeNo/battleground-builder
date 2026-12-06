import { useEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { OrbitControls } from 'three-stdlib';
import { useBattleVisuals } from '../state/battleVisuals';

/** Recentres the current camera on the unit that just received the turn. The move is instant, so reduced motion has nothing to disable. */
export function TurnFocus({ controls }: { controls: RefObject<OrbitControls | null> }) {
  const focus = useBattleVisuals(state => state.focus);
  const { camera, invalidate } = useThree();
  useEffect(() => {
    const orbit = controls.current;
    if (!focus || !orbit) return;
    const offset = camera.position.clone().sub(orbit.target);
    const next = new Vector3(focus.x, focus.z, focus.y);
    orbit.target.copy(next);
    camera.position.copy(next.add(offset));
    camera.lookAt(orbit.target);
    orbit.update();
    invalidate();
  }, [focus, camera, controls, invalidate]);
  return null;
}
