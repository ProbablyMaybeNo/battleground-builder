import { seededRandom } from './rng';

type Key = string | number;

// Length and type delimit each key, so nested forks cannot alias a joined string.
export function keyedRng(seed: number, ...keys: Key[]) {
  let hash = 0x811c9dc5;
  for (const key of [seed, ...keys]) {
    const text = (typeof key === 'string' ? 's' : 'n') + String(key).length + ':' + key;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return seededRandom(hash ^ (hash >>> 16));
}

export class KeyedRngStream {
  private readonly keys: Key[];
  readonly next: () => number;
  constructor(private readonly seed: number, ...keys: Key[]) {
    this.keys = keys;
    this.next = keyedRng(seed, ...keys);
  }
  fork(key: Key) { return new KeyedRngStream(this.seed, ...this.keys, key); }
}
