export function settlementsTest(face: number, modifier: number) {
  return face === 20 || (face !== 1 && face + modifier >= 13);
}

export function settlementsOpposed(first: number, firstModifier: number, second: number, secondModifier: number) {
  if (first === second && (first === 1 || first === 20)) return false;
  if (first === 20 || second === 1) return true;
  if (first === 1 || second === 20) return false;
  return first + firstModifier > second + secondModifier;
}
