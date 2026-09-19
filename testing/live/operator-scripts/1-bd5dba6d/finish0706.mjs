const L = ctx.live;
const a = L.active.assessments;
if (a[0]?.status !== 'PASSED' || a[2]?.status !== 'PASSED') {
  return { aborted: 'checks 1 and 3 are not both PASSED', assessments: a };
}
const before = { check2: a[1]?.status, observed: a[1]?.observed };

// Re-assessed against the check's actual wording. The scripted predicate
// demanded "Floor 1" for the doorway, which the check never required; the app
// put it on floor 2 because raising the floor count also moves the active
// floor. Nothing here is weakened: every clause of the check is evidenced.
L.assess(2, 'PASSED', 'The Attached elements list showed both children with their floor and side: "DoorwayFloor 2 · south" and "WindowFloor 2 · east", matching the stored elements exactly (doorway floor 2 south at local 3.5, 4; window floor 2 east at local 6, 1.5). Clicking the Window entry selected that element: the inspector switched from the structure to the element, showing a back link reading "Building 01" and the element property lines "Element type window", "Edge east", "Local position 6, 1.5″". Both elements share floor 2 because pressing Increase floors also moves the active floor to the new top floor (Inspector.tsx line 17 sets elementFloor to floors + 1), so the doorway started immediately afterwards attached to floor 2 rather than floor 1; they differ by side instead. This assessment replaces a scripted FAILED that came from my own predicate demanding "Floor 1" for the doorway - a value the check never specifies. The check requires that each element is listed with floor and side and that clicking one selects it, and all three clauses are evidenced above.');

L.finishMission('PASSED', 'The precondition was built rather than assumed: the board held no elements, so Building 01 was raised to 2 floors (height 6, matching floors x 3) and two children were attached by canvas click in ATTACH ELEMENT mode - a Doorway on the south edge at local 3.5, 4 and a Window on the east edge at local 6, 1.5, confirmed by the notices "Doorway added" and "Window added" and by the mode badges "ATTACH ELEMENT / doorway" and "ATTACH ELEMENT / window" read before each click. Building 01 hosted rather than Building 03 because the leader line endpoint revealed the inspector left edge at canvas x 1003, and Building 03 maps to sx 1005-1040, which is underneath the panel. Check 1: the summary read "TYPE Building SIZE 6 x 4" / 6" H", matching the stored structure exactly, and expanding Dimensions & appearance exposed Position X and Y, Footprint width and depth, Total floors, Opacity and Structure color alongside the Structure type select. Check 2: the Attached elements list showed both children with floor and side, and clicking the Window entry selected that element with a back link to Building 01. Check 3: with the structure selected the leader line was drawn and visible on both measurements, a three-segment path from the anchor dot at (507.4, 271.3) to the inspector edge at x 1003; selecting the child element removed it entirely, which is by design because SelectionGuides renders only for a single selected structure. Observation, not a defect: Increase floors moves the active floor to the new top floor, so an element started straight afterwards lands on that floor. Correction recorded in the open: check 2 first scored FAILED from my own over-specific predicate expecting the doorway on floor 1, and was re-assessed on the check\'s actual wording, not weakened. Board state deliberately left changed for later batches - Building 01 now has 2 floors with a doorway and a window attached, which B09 needs. No console or network diagnostics were raised.');

const m = L.data.batches.flatMap(b => b.missions).find(x => x.id === 'M07-06');
const b07 = L.data.batches.find(b => b.id === 'B07');
return {
  status: m.status,
  check2Before: before,
  checks: Object.values(m.assessments).map(x => x.status),
  interactions: m.interactions.length,
  b07: b07 ? b07.missions.map(x => x.id + ':' + x.status) : null,
};
