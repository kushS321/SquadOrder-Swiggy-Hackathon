/**
 * Money helpers operating strictly on integer paise (100 paise = Rs. 1).
 */

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Formats integer paise for UI display using "Rs." currency.
 * Whole rupee amounts display without decimals (e.g. "Rs. 149").
 */
export function formatRs(paise: number): string {
  const safe = Math.round(paise);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;
  if (remPaise === 0) {
    return `${sign}Rs. ${rupees}`;
  }
  const decimals = remPaise.toString().padStart(2, "0");
  return `${sign}Rs. ${rupees}.${decimals}`;
}

/**
 * Allocates an integer total (in paise) across positive weights using
 * the largest-remainder (Hamilton) method so the sum of allocations
 * equals totalPaise exactly and every share is a non-negative integer.
 */
export function allocateByWeights(totalPaise: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const total = Math.max(0, Math.round(totalPaise));
  if (total === 0) return weights.map(() => 0);

  const sanitized = weights.map((w) => (w > 0 ? w : 0));
  const weightSum = sanitized.reduce((acc, w) => acc + w, 0);

  // If all weights are zero, fall back to equal weights.
  const effectiveWeights = weightSum > 0 ? sanitized : weights.map(() => 1);
  const effectiveSum = effectiveWeights.reduce((acc, w) => acc + w, 0);

  const floors = effectiveWeights.map((w) => Math.floor((total * w) / effectiveSum));
  const remainder = total - floors.reduce((acc, f) => acc + f, 0);

  // Rank by exact fractional remainder descending; tie-break by smaller index for determinism.
  const fractions = effectiveWeights.map((w, idx) => ({
    idx,
    frac: (total * w) % effectiveSum,
  }));
  fractions.sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.idx - b.idx));

  const result = [...floors];
  for (let i = 0; i < remainder; i++) {
    result[fractions[i].idx] += 1;
  }
  return result;
}

export function allocateEqually(totalPaise: number, count: number): number[] {
  if (count <= 0) return [];
  return allocateByWeights(
    totalPaise,
    Array.from({ length: count }, () => 1),
  );
}
