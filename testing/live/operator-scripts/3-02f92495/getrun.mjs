const rs = (await runs()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
const r = rs.find(x => x.mechanic.name === 'QA basic check' && x.mechanic.mode === 'sum' && x.mechanic.count === 3 && x.mechanic.goal === '>=');
(await import('node:fs')).writeFileSync('C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/run-sample.json', JSON.stringify({ input: r.input, spec: r.run.commands[0].spec, seed: r.run.seed, result: r.run.result }, null, 1));
return { n: rs.length, spec: r.run.commands[0].spec, seed: r.run.seed, inputKeys: Object.keys(r.input), rolls: r.run.result.rolls };
