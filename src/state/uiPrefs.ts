/**
 * UI-only preferences, under `bgb.ui.<name>.v1`.
 *
 * These keys are deliberately outside the `nexus.*` namespace: session persistence routes `nexus.*`
 * to sessionStorage and full backups inventory it, while UI preferences should persist across tabs and
 * are not user work. Reads are defensive: a missing, unreadable or wrong-shaped value falls back to the
 * default and never throws.
 */
export const WORKSPACES = ['board', 'library', 'mechanics', 'battle'] as const;
export type Workspace = typeof WORKSPACES[number];

export const isWorkspace = (value: unknown): value is Workspace => (WORKSPACES as readonly unknown[]).includes(value);
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

interface Pref<T> { fallback: T; valid: (value: unknown) => value is T }
const pref = <T>(fallback: T, valid: (value: unknown) => value is T): Pref<T> => ({ fallback, valid });

const prefs = {
  'last-workspace': pref<Workspace>('board', isWorkspace),
  /** true = the side panel is collapsed. */
  'side-panel': pref<boolean>(false, isBoolean),
  'advanced': pref<boolean>(false, isBoolean),
  'help-open': pref<boolean>(false, isBoolean),
  /** true = the Library getting-started strip is hidden. */
  'library-checklist': pref<boolean>(false, isBoolean),
  'welcome-dismissed': pref<boolean>(false, isBoolean),
  'library-save-notice': pref<boolean>(false, isBoolean),
};
type Prefs = typeof prefs;
export type PrefName = keyof Prefs;
export type PrefValue<N extends PrefName> = Prefs[N]['fallback'];

export const prefKey = (name: PrefName) => `bgb.ui.${name}.v1`;

export function readPref<N extends PrefName>(name: N): PrefValue<N> {
  const { fallback, valid } = prefs[name] as Pref<PrefValue<N>>;
  try {
    const raw = globalThis.localStorage?.getItem(prefKey(name));
    if (raw === null || raw === undefined) return fallback;
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch { return fallback; }
}

export function writePref<N extends PrefName>(name: N, value: PrefValue<N>): void {
  try { globalThis.localStorage?.setItem(prefKey(name), JSON.stringify(value)); }
  catch { /* A preference that cannot be stored is simply not remembered. */ }
}
