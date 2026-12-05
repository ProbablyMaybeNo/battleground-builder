/**
 * One editor at a time may hold navigation while it has unsaved changes. The guard takes the
 * pending navigation and returns true when it will decide later (by prompting the user).
 */
type Guard = (proceed: () => void) => boolean;
let guard: Guard | null = null;

export function setLeaveGuard(next: Guard): () => void {
  guard = next;
  return () => { if (guard === next) guard = null; };
}

/** True when the navigation was taken over; the caller must then do nothing. */
export const holdForLeave = (proceed: () => void): boolean => guard?.(proceed) ?? false;
