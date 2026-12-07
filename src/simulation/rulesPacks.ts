import { validateContentDocument, type ContentDocument } from './content';
import { importGameSystem, type GameSystemPackage } from './gameSystemPackages';
import { parseMilestoneConfiguration, type MilestoneConfiguration } from './milestoneDefinitions';

export interface RulesCard {
  id: string;
  name: string;
  kind: string;
  category: string;
  status: string;
  path: string;
  sha256: string;
  summary: string;
  text: string;
  profile: Record<string, unknown>;
}

export interface RulesPack {
  schema: 'nexus.rules_pack';
  version: 1;
  id: string;
  name: string;
  revision: number;
  runtime: 'generic' | 'settlements';
  sourceHash: string;
  cards: RulesCard[];
  definition?: GameSystemPackage;
  library?: ContentDocument;
  configuration?: MilestoneConfiguration;
}

export const MAX_RULES_PACK_BYTES = 8_000_000;

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const hash = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const id = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/.test(value);

export function parseRulesPack(raw: string): RulesPack {
  if (new TextEncoder().encode(raw).length > MAX_RULES_PACK_BYTES) throw Error('Choose a rules pack under 8 MB.');
  let pack: unknown;
  try { pack=JSON.parse(raw); }
  catch { throw Error('The rules pack file is not valid JSON. Choose a complete rules pack export.'); }
  if (!record(pack) || pack.schema !== 'nexus.rules_pack' || pack.version !== 1) throw Error('Expected a nexus.rules_pack version 1 document.');
  if (!id(pack.id) || typeof pack.name !== 'string' || !pack.name.trim() || pack.name.length > 200 ||
      typeof pack.revision !== 'number' || !Number.isSafeInteger(pack.revision) || pack.revision < 1 || !hash(pack.sourceHash)) {
    throw Error('The rules pack needs a valid identity, name, revision and source hash.');
  }
  if (pack.runtime !== 'generic' && !(pack.runtime === 'settlements' && pack.id === 'settlements')) {
    throw Error('This rules pack requests an unavailable runtime.');
  }
  if (!Array.isArray(pack.cards) || pack.cards.length > 5000) throw Error('A rules pack can contain up to 5,000 cards.');
  const seen = new Set<string>();
  const cards = pack.cards.map((card: unknown): RulesCard => {
    if (!record(card) || !id(card.id) || seen.has(card.id) || !hash(card.sha256) || !record(card.profile) ||
        typeof card.name !== 'string' || !card.name.trim() || typeof card.kind !== 'string' || !card.kind.trim() ||
        typeof card.status !== 'string' || typeof card.category !== 'string' || typeof card.summary !== 'string' ||
        typeof card.text !== 'string' || typeof card.path !== 'string') throw Error('The pack contains an invalid or duplicate source card.');
    if (card.path && (/^[\\/]|:/.test(card.path) || card.path.split(/[\\/]/).includes('..'))) throw Error('Source paths must be relative to the rules collection.');
    seen.add(card.id);
    return { id: card.id, name: card.name, kind: card.kind, category: card.category, path: card.path,
      summary: card.summary, text: card.text, status: card.status, sha256: card.sha256, profile: card.profile };
  });
  const options = { supportedTemplates: ['move', 'attack', 'hack', 'interact', 'capture'] as const,
    supportedEffectOperations: ['status', 'stat-add', 'cleanse', 'resource'] };
  const definition = pack.definition === undefined ? undefined : importGameSystem(JSON.stringify(pack.definition), options);
  const library = pack.library === undefined ? undefined : validateContentDocument(pack.library);
  const configuration = pack.configuration === undefined ? undefined : parseMilestoneConfiguration(JSON.stringify(pack.configuration));
  if (pack.runtime === 'generic' && (!definition || !library)) throw Error('A generic rules pack requires a game system definition and a game library.');
  if (definition && (definition.id !== pack.id || definition.revision !== pack.revision)) throw Error('The game system identity must match its pack.');
  if (configuration && (!definition || JSON.stringify(configuration.system) !== JSON.stringify(definition))) throw Error('The battle configuration must use the exact game system definition included in its pack.');
  return { schema: 'nexus.rules_pack', version: 1, id: pack.id, name: pack.name, revision: pack.revision,
    runtime: pack.runtime, sourceHash: pack.sourceHash, cards, definition, library, configuration };
}

export function describeRulesUpdate(previous: RulesPack | null, next: RulesPack) {
  const old = new Map((previous?.id === next.id ? previous.cards : []).map(card => [card.id, card.sha256]));
  const current = new Set(next.cards.map(card => card.id));
  return {
    added: next.cards.filter(card => !old.has(card.id)).map(card => card.id),
    changed: next.cards.filter(card => old.has(card.id) && old.get(card.id) !== card.sha256).map(card => card.id),
    removed: [...old.keys()].filter(id => !current.has(id)),
  };
}

export function downloadRulesPack(pack: RulesPack): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${pack.id}-r${pack.revision}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
