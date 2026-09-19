const L = ctx.live;
const a = L.active.assessments;
if (a[0]?.status !== 'PASSED' || a[1]?.status !== 'PASSED' || a[2]?.status !== 'PASSED') {
  return { aborted: 'not every check is PASSED', assessments: a };
}

L.finishMission('PASSED', 'Floors: Increase floors took Building 03 from 1 to 3 floors with the height tracking floors x 3 throughout (3" to 9"), and Decrease returned it to 2 floors at 6". Typing 20 into Total floors was capped by the field maximum of 12, giving 12 floors at 36" with Increase floors disabled at the limit; back at 1 floor and 3" the Decrease button was disabled, as it also was on entry. The floor tab strip grew to twelve tabs, and selecting floor 2 left exactly one tab reporting aria-pressed true. Ground layers: Roads 02 had both floor buttons disabled and its Total floors field capped at a maximum of 1, held at a single floor. Opacity: the range is declared min 10, max 100, step 5; setting 50 stored 0.5 and restoring 100 stored 1. Colour: Structure color stored #ff8800 and raised the "Use type color" button; pressing it cleared the custom colour to null, removed the button and returned the swatch to the type colour #65cbd1. Instrument caveat, stated rather than hidden: Playwright refuses an out-of-range fill on a range input ("Malformed value"), so the below-minimum test drove the slider through a dispatched input/change event instead of a real drag. The app still clamped the value to 10 percent (stored 0.1), but that single sub-step was not a pure user gesture; every other opacity change in this mission was a genuine field interaction. Board restored to its starting state: Building 03 at 1 floor, 3" high, opacity 1, no custom colour. No console or network diagnostics were raised.');

const m = L.data.batches.flatMap(b => b.missions).find(x => x.id === 'M07-05');
return { status: m.status, checks: Object.values(m.assessments).map(x => x.status), interactions: m.interactions.length };
