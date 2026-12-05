import type { RosterLook } from '../../simulation/battleSetupFlow';
import { markerText } from '../../simulation/battleSetupFlow';

/** A roster's colour and ring style, with a model's number. The ring tells rosters apart without colour. */
export default function UnitMark({ look, label }: { look: RosterLook; label: string | number }) {
  return <span className={`unit-mark unit-ring-${look.ring}`} aria-hidden="true"><i style={{ background: look.color, color: markerText(look.color) }}>{label}</i></span>;
}
