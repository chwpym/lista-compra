/** Arredondamento determinístico para N casas decimais (evita 0.1 + 0.2 !== 0.3). */
export function roundTo(value: number, casas: number): number {
  const factor = 10 ** casas;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function round4(value: number): number {
  return roundTo(value, 4);
}

export function round2(value: number): number {
  return roundTo(value, 2);
}
