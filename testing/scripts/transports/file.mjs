import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join, isAbsolute } from 'node:path';

export async function fileTransport(event, settings, root) {
  const target = isAbsolute(settings.path) ? settings.path : join(root, settings.path);
  mkdirSync(dirname(target), { recursive: true });
  appendFileSync(target, `${JSON.stringify(event)}\n`);
}
