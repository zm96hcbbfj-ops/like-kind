export type LoanTerms = {
  amount: number;
  ratePct: number;
  amortYears: number;
  interestOnly: boolean;
};

export type YearProjection = {
  year: number;
  noi: number;
  debtService: number;
  cashFlow: number;
  principalPaydown: number;
  remainingLoan: number;
  propertyValue: number;
  equity: number;
};

export function annualDebtService(terms: LoanTerms): number {
  const loan = Math.max(0, terms.amount);
  if (loan <= 0) return 0;
  if (terms.interestOnly) return loan * (Math.max(0, terms.ratePct) / 100);
  const years = Math.max(1, terms.amortYears);
  const n = years * 12;
  const r = Math.max(0, terms.ratePct) / 100 / 12;
  if (r === 0) return (loan / n) * 12;
  return ((loan * r) / (1 - (1 + r) ** -n)) * 12;
}

export function remainingBalance(terms: LoanTerms, yearsElapsed: number): number {
  const loan = Math.max(0, terms.amount);
  if (loan <= 0) return 0;
  if (terms.interestOnly) return loan;
  const years = Math.max(1, terms.amortYears);
  const monthsTotal = years * 12;
  const monthsPaid = Math.min(monthsTotal, Math.max(0, Math.round(yearsElapsed * 12)));
  const r = Math.max(0, terms.ratePct) / 100 / 12;
  if (r === 0) return Math.max(0, loan * (1 - monthsPaid / monthsTotal));
  const payment = (loan * r) / (1 - (1 + r) ** -monthsTotal);
  const remaining =
    loan * (1 + r) ** monthsPaid - payment * (((1 + r) ** monthsPaid - 1) / r);
  return Math.max(0, remaining);
}

export function capRate(noi: number | null | undefined, price: number): number | null {
  if (noi == null || !price) return null;
  return (noi / price) * 100;
}

export function cashOnCash(cashFlow: number, equity: number): number | null {
  if (!equity) return null;
  return (cashFlow / equity) * 100;
}

export function projectProperty(args: {
  price: number;
  noi: number;
  equity: number;
  loan: LoanTerms;
  years: number;
  rentGrowthPct: number;
  expenseGrowthPct: number;
  appreciationPct: number;
  expenseRatio?: number;
}): YearProjection[] {
  const years = Math.min(10, Math.max(5, Math.round(args.years)));
  const expenseRatio = args.expenseRatio ?? 0.4;
  const rows: YearProjection[] = [];
  let priorLoan = args.loan.amount;
  for (let year = 1; year <= years; year++) {
    const rentFactor = (1 + args.rentGrowthPct / 100) ** year;
    const expenseFactor = (1 + args.expenseGrowthPct / 100) ** year;
    // Start from current NOI. Income grows with rent; a default 40% expense load
    // grows at the expense rate, so NOI moves with both assumptions.
    const projectedNoi =
      args.noi * rentFactor - args.noi * expenseRatio * (expenseFactor - 1);
    const debtService = annualDebtService(args.loan);
    const remainingLoan = remainingBalance(args.loan, year);
    const principalPaydown = Math.max(0, priorLoan - remainingLoan);
    priorLoan = remainingLoan;
    const propertyValue = args.price * (1 + args.appreciationPct / 100) ** year;
    const cashFlow = projectedNoi - debtService;
    rows.push({
      year,
      noi: projectedNoi,
      debtService,
      cashFlow,
      principalPaydown,
      remainingLoan,
      propertyValue,
      equity: Math.max(0, propertyValue - remainingLoan),
    });
  }
  return rows;
}

export function saleTaxDrag(args: {
  salePrice: number;
  costBasis: number;
  equity: number;
  federalCapGainsPct: number;
  federalRecapturePct: number;
  caRatePct: number;
  estimatedAccumulatedDepreciation?: number | null;
}): {
  gain: number;
  recaptureBase: number;
  capitalGainBase: number;
  federalTax: number;
  caTax: number;
  totalTax: number;
  afterTaxEquity: number;
} {
  const gain = Math.max(0, args.salePrice - args.costBasis);
  const recaptureBase = Math.min(
    gain,
    Math.max(0, args.estimatedAccumulatedDepreciation ?? gain * 0.35),
  );
  const capitalGainBase = Math.max(0, gain - recaptureBase);
  const federalTax =
    capitalGainBase * (args.federalCapGainsPct / 100) +
    recaptureBase * (args.federalRecapturePct / 100);
  const caTax = gain * (args.caRatePct / 100);
  const totalTax = federalTax + caTax;
  return {
    gain,
    recaptureBase,
    capitalGainBase,
    federalTax,
    caTax,
    totalTax,
    afterTaxEquity: Math.max(0, args.equity - totalTax),
  };
}

export type AltPathPoint = { year: number; equity: number };

export function growFlat(principal: number, ratePct: number, years: number): AltPathPoint[] {
  return Array.from({ length: years + 1 }, (_, year) => ({
    year,
    equity: principal * (1 + ratePct / 100) ** year,
  }));
}

export function dstPath(
  principal: number,
  yieldPct: number,
  appreciationPct: number,
  years: number,
): AltPathPoint[] {
  return Array.from({ length: years + 1 }, (_, year) => {
    const value = principal * (1 + appreciationPct / 100) ** year;
    const distributions = principal * (yieldPct / 100) * year;
    return { year, equity: value + distributions };
  });
}

export function notePath(
  principal: number,
  ratePct: number,
  years: number,
): AltPathPoint[] {
  // Interest-only seller carry: principal stays out, interest is treated as cash kept.
  return Array.from({ length: years + 1 }, (_, year) => ({
    year,
    equity: principal + principal * (ratePct / 100) * year,
  }));
}

export function exchangeClock(saleClosedOn: string | null | undefined): {
  identificationDeadline: string;
  exchangeDeadline: string;
  daysToIdentify: number;
  daysToClose: number;
} | null {
  if (!saleClosedOn) return null;
  const closed = new Date(`${saleClosedOn}T00:00:00Z`);
  if (Number.isNaN(closed.getTime())) return null;
  const identify = addDays(closed, 45);
  const exchange = addDays(closed, 180);
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return {
    identificationDeadline: identify.toISOString().slice(0, 10),
    exchangeDeadline: exchange.toISOString().slice(0, 10),
    daysToIdentify: Math.round((identify.getTime() - todayUtc) / 86400000),
    daysToClose: Math.round((exchange.getTime() - todayUtc) / 86400000),
  };
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}
