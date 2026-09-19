const L = ctx.live;
if (!L) return { aborted: 'no live session' };
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { dir: L.directory };
try { await L.context.tracing.stop(); out.trace = 'stopped without saving'; } catch (e) { out.trace = 'stop: ' + String(e.message).slice(0, 160); }
L.event('session-note', { note: 'Trace discarded at close: Playwright had buffered about 107 GB of trace resources in the OS temp folder on C:, which left 3.85 GB free, and tracing.stop({path}) failed with ENOSPC. The user chose to close without the trace; the videos and the per-interaction screenshots and state files in this run folder are the recording.' });
try { await L.context.close(); out.context = 'closed'; } catch (e) { out.context = 'close: ' + String(e.message).slice(0, 160); }
L.data.endedAt = new Date().toISOString(); L.persist(); out.endedAt = L.data.endedAt;
out.counts = L.data.batches.flatMap(b => b.missions).reduce((a, m) => { a[m.status] = (a[m.status] || 0) + 1; return a; }, {});
ctx.live = null;
return out;
