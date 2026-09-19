const ms = ctx.live.data.batches.flatMap(b => b.missions);
return ['M01-07', 'M02-07', 'M06-07', 'M06-08', 'M07-10', 'M01-05', 'M02-04'].map(id => id + ' ' + (ms.find(m => m.id === id)?.status ?? 'missing'));
