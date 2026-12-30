import { cashOnCash, capRate as computeCap, annualDebtService } from "@/lib/finance";
import type { Candidate, WatchlistClient } from "@/lib/types";

export type WatchMatch = {
  candidate: Candidate;
  score: number;
  reasons: string[];
  warnings: string[];
};

function num(value: number | null | undefined, fallback = 0): number {
  if (value == null || Number.isNaN(Number(value))) return fallback;
  return Number(value);
}

function includesMarket(candidate: Candidate, markets: string[]): boolean {
  if (markets.length === 0) return true;
  const hay = [candidate.city, candidate.state, candidate.zip, candidate.address, candidate.name]
    .join(" ")
    .toLowerCase();
  return markets.some((market) => hay.includes(market.trim().toLowerCase()));
}

export function scoreWatchlistCandidate(
  client: WatchlistClient,
  candidate: Candidate,
): WatchMatch | null {
  if (candidate.price <= 0) return null;

  const reasons: string[] = [];
  const warnings: string[] = [];
  const types = client.property_types.map((t) => t.toLowerCase()).filter(Boolean);
  if (types.length > 0 && !types.includes(String(candidate.property_type).toLowerCase())) {
    return null;
  }
  if (types.length > 0) {
    reasons.push(`Asset class fit: ${candidate.property_type}`);
  }

  if (!includesMarket(candidate, client.markets)) return null;
  if (client.markets.length > 0) {
    reasons.push(
      `In a watched market: ${[candidate.city, candidate.state].filter(Boolean).join(", ") || "listed area"}`,
    );
  }

  if (client.price_min != null && candidate.price < client.price_min) return null;
  if (client.price_max != null && candidate.price > client.price_max) return null;
  if (client.price_min != null || client.price_max != null) {
    reasons.push("Asking price sits inside the watch range");
  }

  if (client.units_min != null || client.units_max != null) {
    if (candidate.units == null) return null;
    if (client.units_min != null && candidate.units < client.units_min) return null;
    if (client.units_max != null && candidate.units > client.units_max) return null;
    reasons.push(`${candidate.units} units fits the size band`);
  }

  const cap =
    candidate.cap_rate ??
    computeCap(candidate.noi_annual, candidate.price);
  if (client.min_cap_rate != null) {
    if (cap == null || cap < client.min_cap_rate) return null;
    reasons.push(`Cap rate ${cap.toFixed(2)}% meets the ${client.min_cap_rate.toFixed(2)}% floor`);
  } else if (cap != null) {
    reasons.push(`Cap rate ${cap.toFixed(2)}%`);
  }

  if (client.max_price_per_unit != null) {
    if (!candidate.units) return null;
    const ppu = candidate.price / candidate.units;
    if (ppu > client.max_price_per_unit) return null;
    reasons.push(`Price per unit ${Math.round(ppu).toLocaleString("en-US")} is within the ceiling`);
  }

  const equity = Math.max(0, client.sale_price - client.loan_balance);
  const assumedDebt =
    candidate.debt_balance != null
      ? candidate.debt_balance
      : Math.max(0, candidate.price - equity);
  const debtNeeded = client.debt_needed ?? client.loan_balance;
  if (assumedDebt + 1 < debtNeeded) {
    warnings.push("Replacement debt looks short of the amount needed to stay whole");
  } else {
    reasons.push("Debt replacement can stay whole on the exchange");
  }

  if (candidate.price + 1 < client.sale_price) {
    warnings.push("Asking price is below the relinquished value — equal-or-up screen fails");
  } else {
    reasons.push("Trades equal or up in value versus the relinquished property");
  }

  const noi = candidate.noi_annual ?? (cap != null ? (cap / 100) * candidate.price : null);
  if (noi != null) {
    const loanAmount = Math.max(0, candidate.price - equity);
    const ads = annualDebtService({
      amount: loanAmount,
      ratePct: 6.5,
      amortYears: 30,
      interestOnly: false,
    });
    const coc = cashOnCash(noi - ads, equity);
    const roe = equity ? ((noi - ads) / equity) * 100 : null;
    if (client.target_cash_on_cash != null && coc != null) {
      if (coc >= client.target_cash_on_cash) {
        reasons.push(`Estimated cash-on-cash ${coc.toFixed(1)}% meets the ${client.target_cash_on_cash}% target`);
      } else {
        warnings.push(`Estimated cash-on-cash ${coc.toFixed(1)}% is below the ${client.target_cash_on_cash}% target`);
      }
    }
    if (client.target_roe != null && roe != null) {
      if (roe >= client.target_roe) {
        reasons.push(`Estimated ROE ${roe.toFixed(1)}% meets the ${client.target_roe}% target`);
      } else {
        warnings.push(`Estimated ROE ${roe.toFixed(1)}% is below the ${client.target_roe}% target`);
      }
    }
  }

  if (candidate.market_status === "off_market") {
    reasons.push("Off-market lead");
  }

  let score = 42;
  if (candidate.price >= client.sale_price) score += 16;
  if (assumedDebt >= debtNeeded) score += 12;
  if (types.length > 0) score += 8;
  if (client.markets.length > 0) score += 8;
  if (cap != null && client.min_cap_rate != null) score += 8;
  if (warnings.length === 0) score += 6;
  score -= Math.min(12, warnings.length * 4);
  const premium = (candidate.price - client.sale_price) / Math.max(client.sale_price, 1);
  if (premium > 0.4) score -= 6;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return { candidate, score, reasons, warnings };
}

export function rankWatchlistMatches(
  client: WatchlistClient,
  candidates: Candidate[],
): WatchMatch[] {
  return candidates
    .map((candidate) => scoreWatchlistCandidate(client, candidate))
    .filter((match): match is WatchMatch => match != null)
    .sort((a, b) => b.score - a.score || a.candidate.price - b.candidate.price);
}

export function clientEquity(client: WatchlistClient): number {
  return Math.max(0, num(client.sale_price) - num(client.loan_balance));
}
