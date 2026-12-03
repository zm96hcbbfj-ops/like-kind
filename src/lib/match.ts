import type {
  ExchangeMatch,
  Property,
  RelinquishedInput,
} from "@/lib/types";

function num(value: number | string | null | undefined, fallback = 0): number {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function propertyEquity(property: Property): number {
  if (property.equity_estimate != null) return num(property.equity_estimate);
  return Math.max(0, num(property.valuation_amount) - num(property.debt_balance));
}

export function propertyCapRate(property: Property): number | null {
  if (property.cap_rate != null) return num(property.cap_rate);
  const value = num(property.valuation_amount);
  const noi = property.noi_annual == null ? null : num(property.noi_annual);
  if (!value || noi == null) return null;
  return (noi / value) * 100;
}

/**
 * Rank replacement candidates for a 1031 exchange.
 * Full tax deferral generally requires trading into equal-or-greater value
 * and reinvesting all equity (debt replacement helps avoid boot).
 */
export function rankExchangeMatches(
  candidates: Property[],
  input: RelinquishedInput,
): ExchangeMatch[] {
  const salePrice = num(input.sale_price);
  const debtPayoff = num(input.debt_payoff);
  const equity = num(input.equity, Math.max(0, salePrice - debtPayoff));
  const maxPremium = num(input.max_value_premium_pct, 40);
  const maxValue = salePrice * (1 + maxPremium / 100);
  const preferredStates = (input.preferred_states ?? [])
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const preferredTypes = (input.preferred_types ?? [])
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const minCap = input.min_cap_rate == null ? null : num(input.min_cap_rate);

  const matches: ExchangeMatch[] = [];

  for (const property of candidates) {
    if (input.exclude_id && property.id === input.exclude_id) continue;
    if (property.status === "sold" || property.status === "archived") continue;

    const value = num(property.valuation_amount);
    if (value <= 0) continue;
    if (value < salePrice) continue;
    if (value > maxValue) continue;

    const replacementDebt = num(property.debt_balance);
    const replacementEquity = propertyEquity(property);
    const valueDelta = value - salePrice;
    const equityDelta = replacementEquity - equity;
    const debtDelta = replacementDebt - debtPayoff;
    const boot = Math.max(0, equity - replacementEquity);
    const additionalCashNeeded = Math.max(0, replacementEquity - equity);
    const cap = propertyCapRate(property);

    const flags = {
      valueOk: value >= salePrice,
      equityOk: replacementEquity >= equity,
      debtOk: replacementDebt >= debtPayoff,
      typeMatch:
        preferredTypes.length === 0 ||
        preferredTypes.includes(String(property.property_type).toLowerCase()) ||
        (!!input.property_type &&
          String(property.property_type).toLowerCase() ===
            input.property_type.toLowerCase()),
      stateMatch:
        preferredStates.length === 0 ||
        preferredStates.includes(String(property.state).toUpperCase()),
      capOk: minCap == null || (cap != null && cap >= minCap),
    };

    const reasons: string[] = [];
    const warnings: string[] = [];

    if (flags.valueOk) {
      reasons.push(
        valueDelta === 0
          ? "Matches sale price exactly"
          : `Trades up by ${formatDelta(valueDelta)} in value`,
      );
    }
    if (flags.equityOk) {
      reasons.push(
        additionalCashNeeded === 0
          ? "Equity fully covered by sale proceeds"
          : `Replacement equity is higher — plan on about ${formatDelta(additionalCashNeeded)} additional cash`,
      );
    } else {
      warnings.push(
        `Cash boot risk of about ${formatDelta(boot)} if equity is not fully reinvested`,
      );
    }
    if (flags.debtOk) {
      reasons.push("Debt is replaced at or above the payoff amount");
    } else {
      warnings.push(
        `Debt steps down by ${formatDelta(Math.abs(debtDelta))} — may create taxable boot unless structured carefully`,
      );
    }
    if (flags.typeMatch && (preferredTypes.length > 0 || input.property_type)) {
      reasons.push(`Asset class fit: ${property.property_type}`);
    }
    if (flags.stateMatch && preferredStates.length > 0) {
      reasons.push(`In preferred market: ${property.state}`);
    }
    if (flags.capOk && cap != null) {
      reasons.push(`Cap rate ${cap.toFixed(2)}%`);
    } else if (minCap != null && !flags.capOk) {
      warnings.push(
        cap == null
          ? "Cap rate unavailable vs. your floor"
          : `Cap rate ${cap.toFixed(2)}% is below your ${minCap.toFixed(2)}% floor`,
      );
    }

    let score = 40;
    score += Math.min(25, (valueDelta / Math.max(salePrice, 1)) * 100);
    if (flags.equityOk) score += 18;
    else score -= Math.min(20, (boot / Math.max(equity, 1)) * 40);
    if (flags.debtOk) score += 12;
    else score -= 8;
    if (flags.typeMatch) score += 8;
    if (flags.stateMatch) score += 6;
    if (flags.capOk) score += 6;
    // Prefer closer value trades over extreme upsizing within the premium band
    const premiumRatio = valueDelta / Math.max(salePrice, 1);
    score -= Math.min(10, premiumRatio * 20);
    score = Math.max(0, Math.min(100, Math.round(score)));

    matches.push({
      property,
      score,
      valueDelta,
      equityDelta,
      debtDelta,
      boot,
      additionalCashNeeded,
      flags,
      reasons,
      warnings,
    });
  }

  return matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.valueDelta - b.valueDelta;
  });
}

function formatDelta(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
