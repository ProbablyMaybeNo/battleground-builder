"""Read the live Settlements owners and export a portable Builder rules pack."""

import argparse
import re
import sys
from pathlib import Path


def owner_reference(wikilink):
    match = re.search(r'\bV2-\d{3}\b', wikilink)
    if not match:
        raise ValueError(f'Expected a linked owner ID: {wikilink}')
    return match[0]


def public_text(entry):
    text = entry['rule_text']
    text = re.sub(r'(?m)^\^[\w-]+\s*$', '', text)
    # Generated tables are redundant with the individual owners in the pack.
    text = re.sub(r'<!-- catalogue:start -->.*?<!-- catalogue:end -->', '', text, flags=re.S)
    text = re.sub(r'!?\[\[([^\[\]]*?)(?:\\?\|([^\[\]]+))?\]\]',
                  lambda m: m[2] or m[1].split('/')[-1], text)
    return re.sub(r'\n{3,}', '\n\n', text).strip()


def project_entry(entry, kind):
    meta = entry['metadata']
    fields = ('credits', 'price_status', 'access', 'dice', 'damage', 'range', 'hands', 'weapon_slots',
              'slots', 'equipment_slots', 'armour', 'move_modifier', 'stat', 'use', 'archetype', 'xp',
              'stat_points', 'starting_stat_maximum', 'starting_skills', 'device_type', 'base_mm',
              'move', 'control_range', 'wounds', 'required_skill', 'task', 'test', 'failure')
    profile = {key: meta[key] for key in fields if key in meta}
    if kind == 'Weapon':
        characteristics = meta['characteristics'].split(', ') if meta['characteristics'] != 'None' else []
        references = meta.get('keywords', [])
        if len(characteristics) != len(references):
            raise ValueError(f"{entry['id']}: keyword labels and references disagree")
        profile['keywords'] = []
        for label, ref in zip(characteristics, references):
            param = re.search(r'\d+(?:\.\d+)?', label)
            profile['keywords'].append(dict(id=owner_reference(ref), label=label,
                                            **({'value': float(param[0])} if param else {})))
        expected = {'Dice': meta['dice'], 'Damage': meta['damage'], 'Range': meta['range'],
                    'Hands / slots': meta['hands_slots'], 'Characteristics': meta['characteristics'],
                    'Credits': meta['credits']}
        for name, value in expected.items():
            match = re.search(rf'^\| {re.escape(name)} \| (.+?) \|$', entry['rule_text'], re.M)
            if not match or match[1] != str(value):
                raise ValueError(f"{entry['id']}: metadata and owning table disagree on {name}")
    text = public_text(entry)
    return dict(id=entry['id'], name=entry['name'], kind=kind,
                category=str(meta.get('category') or meta.get('book_subsection') or meta.get('rule_parent') or ''),
                status=entry['status'], path=entry['path'], sha256=entry['sha256'],
                summary=str(meta.get('summary') or ''), text=text, profile=profile)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workshop', required=True, type=Path, help='Settlements development repository')
    parser.add_argument('--vault', required=True, type=Path, help='Live Master Rules System directory')
    parser.add_argument('--revision', required=True, type=int)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    if args.revision < 1:
        parser.error('--revision must be positive')
    sys.path.insert(0, str(args.workshop / 'test-bench'))
    from settlements_rules.snapshot import build_snapshot, dump_bytes, publish, sha

    snapshot = build_snapshot(args.vault)
    selected = lambda entries: [e for e in entries if e['metadata'].get('publication') == 'Included'
                                and e['status'] in ('Drafted', 'Confirmed')]
    rules, items = selected(snapshot['rules']), selected(snapshot['items'])
    if not rules or not items:
        raise ValueError('Expected approved rules and catalogue owners')
    cards = [project_entry(e, 'Rule') for e in rules] + [project_entry(e, e['metadata']['entry_type']) for e in items]
    publish(args.output, dump_bytes(dict(schema='nexus.rules_pack', version=1, revision=args.revision,
                                       id='settlements', name='Settlements', runtime='settlements',
                                       sourceHash=sha(dump_bytes(snapshot)), cards=cards)))
    print(f'Exported {len(rules)} rules and {len(items)} catalogue cards to {args.output}')


if __name__ == '__main__':
    main()
