import type { Listing, Unit, LatLng } from "./types";

export type Basis = "current" | "market";
type Fin = Pick<Listing, "rentRoll" | "financials">;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Vacant units count at market rent in gross potential rent. */
export const unitRent = (u: Unit, basis: Basis) => (basis === "market" ? u.marketRent : (u.currentRent ?? u.marketRent));

export function statement(l: Fin, basis: Basis) {
  const f = l.financials;
  const gpr = sum(l.rentRoll.map((u) => unitRent(u, basis))) * 12;
  const vacancy = gpr * (f.vacancyPct / 100);
  const other = sum(f.otherIncome.map((i) => i[basis]));
  const egi = gpr - vacancy + other;
  const expenses = sum(f.expenses.map((i) => i[basis]));
  return { gpr, vacancy, other, egi, expenses, noi: egi - expenses };
}

export function proForma(l: Fin) {
  const p = l.financials.proForma;
  const cur = statement(l, "current");
  const mkt = statement(l, "market");
  return Array.from({ length: p.years }, (_, i) => {
    const year = i + 1;
    const base = year >= p.stabilizeInYear ? mkt : cur;
    const g = (1 + p.rentGrowthPct / 100) ** i;
    const e = (1 + p.expenseGrowthPct / 100) ** i;
    const egi = base.egi * g;
    const expenses = base.expenses * e;
    return { year, gpr: base.gpr * g, egi, expenses, noi: egi - expenses };
  });
}

export function annualDebtService(loan: number, ratePct: number, years: number) {
  if (loan <= 0 || years <= 0) return 0;
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (r === 0) return (loan / n) * 12;
  return ((loan * r) / (1 - (1 + r) ** -n)) * 12;
}

export type Inputs = { price: number; downPct: number; ratePct: number; growthPct: number; basis: Basis };

export function underwrite(l: Fin & Pick<Listing, "underwriting">, i: Inputs, years = 5) {
  const s = statement(l, i.basis);
  const down = i.price * (i.downPct / 100);
  const loan = i.price - down;
  const equity = down + i.price * (l.underwriting.closingCostsPct / 100);
  const debt = annualDebtService(loan, i.ratePct, l.underwriting.amortizationYears);
  const rows = Array.from({ length: years }, (_, k) => {
    const g = (1 + i.growthPct / 100) ** k;
    const e = (1 + l.financials.proForma.expenseGrowthPct / 100) ** k;
    const noi = s.egi * g - s.expenses * e;
    const cashFlow = noi - debt;
    return { year: k + 1, noi, cashFlow, coc: equity > 0 ? cashFlow / equity : 0 };
  });
  return {
    loan, equity, debt, rows,
    capRate: i.price > 0 ? s.noi / i.price : 0,
    dscr: debt > 0 ? s.noi / debt : null,
  };
}

export function distanceMeters(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
