import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { annualDebtService, proForma, statement, underwrite } from "../src/lib/finance.ts";
import { csvCell, engagementScore } from "../src/lib/sections.ts";

const listing = JSON.parse(readFileSync("data/listing.json", "utf8"));
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
const fx = {
  rentRoll: [{ currentRent: 1000, marketRent: 1200 }, { currentRent: null, marketRent: 1000 }],
  financials: { vacancyPct: 5, otherIncome: [{ current: 1200, market: 1200 }], expenses: [{ current: 6000, market: 6000 }],
    proForma: { years: 3, rentGrowthPct: 10, expenseGrowthPct: 0, stabilizeInYear: 2 } },
  underwriting: { amortizationYears: 30, closingCostsPct: 0 },
};

test("operating statement", () => {
  const s = statement(fx, "current");
  near(s.gpr, 24000); near(s.noi, 24000 * 0.95 + 1200 - 6000);
  near(proForma(fx)[1].noi, (26400 * 0.95 + 1200) * 1.1 - 6000);
});
test("debt service and returns", () => {
  near(annualDebtService(100000, 6, 30), 599.55 * 12);
  near(annualDebtService(120000, 0, 10), 12000);
  const r = underwrite(fx, { price: 300000, downPct: 100, ratePct: 6, growthPct: 10, basis: "current" });
  near(r.capRate, 0.06, 1e-9); near(r.rows[0].coc, 0.06, 1e-9); near(r.rows[1].cashFlow, 24000 * 1.1 - 6000);
  assert.equal(r.dscr, null);
});
test("csv and scoring", () => {
  assert.equal(csvCell("=1+1"), "'=1+1"); assert.equal(csvCell('a,"b"'), '"a,""b"""'); assert.equal(csvCell(-5), "-5");
  assert.ok(engagementScore(2, 300, 5, 1) > engagementScore(1, 60, 2, 0));
});
test("listing data is usable", () => {
  assert.ok(listing.id && listing.property.price > 0 && listing.rentRoll.length > 0);
  assert.ok(Number.isFinite(statement(listing, "current").noi));
  for (const f of [...listing.photos.map((p) => p.file), ...listing.saleComps.map((c) => c.photo)])
    if (f && !f.startsWith("https://")) assert.ok(existsSync(`photos/${f}`), `missing photos/${f}`);
  for (const list of [listing.places, listing.saleComps, listing.developments, listing.systems])
    assert.equal(new Set(list.map((x) => x.id)).size, list.length, "duplicate id");
  assert.equal(new Set(listing.rentRoll.map((u) => u.unit)).size, listing.rentRoll.length, "duplicate unit");
});
