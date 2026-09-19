const L = ctx.live;
if (!L.active || L.active.id !== 'M10-02') return { aborted: 'M10-02 not active' };
L.finishMission('BLOCKED', 'Operator harness error, not an application fault. Interaction 7 (notes cap) threw inside its step: the script located the Notes <details> with filter({ has: page.locator(".inspector summary") }). A has-locator is evaluated relative to each candidate <details>, so a selector that starts from the .inspector ancestor can never match inside it, and locator.evaluate timed out after 10 s before anything was clicked or typed. The pre-flight had probed the Notes summary itself but not the details filter built on it. An errored interaction makes a mission un-PASSable, so it is closed BLOCKED. Before the error, checks 1 and 2 were fully exercised and assessed PASSED. Check 1: the Loot cache was renamed "QA cache"; Position 18,33 applied; typing 99 and -4 clamped the fields and the stored position to 35 and 0; and filling #ff3399 changed the stored colour and the On board dot. Check 2: Objective diameter at 8,30 declared max 6 (min of 36-8 and 36-30); 5 applied as 5 x 5, 10 clamped to 6 x 6, 0.1 clamped to 0.25 x 0.25, and 3 restored it. The zone at 20,30 declared width max 16 and depth max 6; width 8, 40 and 0 stored 8, 16 and 1, depth 4 and 20 stored 4 and 6, and it was restored to 5 x 3. The failed step changed nothing: the Terminal note is still empty. Board state left by the attempt: the Loot cache is now "QA cache" at 35,0 in #ff3399, and the objective and zone are back at their original sizes. Re-run as M10-02A, which uses a relative has-locator and pre-flights the exact details locator.');
L.addMission('B10', {
  id: 'M10-02A', name: 'Marker inspector (re-run of M10-02)', tests: 'Every marker field and its limits.',
  precondition: 'One of each marker type placed; the Loot cache is "QA cache" at 35,0 from the M10-02 attempt.',
  checks: [
    'Name, Position X/Y and Marker color apply, and positions clamp inside the board',
    'Objective diameter and Zone width/depth apply within their limits',
    'Marker notes accept text up to the 4000-character cap and survive a reload',
  ],
});
const b10 = L.data.batches.find(b => b.id === 'B10').missions.map(x => x.id + ':' + x.status);
return { b10 };
