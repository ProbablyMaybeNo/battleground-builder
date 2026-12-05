export const signed = (value: number): string => value > 0 ? `+${value}` : String(value);
export const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;
