import type { TaxBracket } from '../types/tax'

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100) / 100
}

export function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return value
}

/**
 * Computes progressive income tax from sorted marginal brackets.
 * Returns both total tax and the marginal rate at the given taxable income.
 */
export function computeProgressiveTax(
  taxableIncome: number,
  brackets: TaxBracket[]
): { tax: number; marginalRate: number } {
  const income = clampNonNegative(taxableIncome)
  if (income === 0 || brackets.length === 0) {
    return { tax: 0, marginalRate: brackets[0]?.rate ?? 0 }
  }

  let tax = 0
  let prevCap = 0
  let marginalRate = brackets[0].rate

  for (const bracket of brackets) {
    const cap = bracket.upTo ?? Infinity
    if (income > prevCap) {
      const slice = Math.min(income, cap) - prevCap
      if (slice > 0) {
        tax += slice * bracket.rate
        marginalRate = bracket.rate
      }
      prevCap = cap
    } else {
      break
    }
  }

  return { tax: round2(tax), marginalRate }
}

/**
 * Computes a capped employee social contribution (e.g. FICA, CPP, MPF).
 */
export function computeCappedContribution(
  grossAnnual: number,
  rate: number,
  capIncome?: number | null,
  floorIncome = 0
): number {
  const gross = clampNonNegative(grossAnnual)
  if (gross <= floorIncome) return 0
  const capped = capIncome != null ? Math.min(gross, capIncome) : gross
  const base = Math.max(0, capped - floorIncome)
  return round2(base * rate)
}
