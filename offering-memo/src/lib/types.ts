export type LatLng = { lat: number; lng: number };
export type LineItem = { label: string; current: number; market: number };
export type Unit = {
  unit: string; type: string; beds: number; baths: number; sqft: number;
  currentRent: number | null; marketRent: number; leaseEnd: string; condition: string;
};
export type Contractor = { name: string; placeholder: boolean; license: string; phone: string; email: string; note: string };
export type BuildingSystem = {
  id: string; name: string; description: string; installedYear: number; expectedLifeYears: number;
  condition: "Excellent" | "Good" | "Fair" | "Poor"; notes: string; repair: string; estimatedCost: number;
  contractors: Contractor[];
};
export type Place = LatLng & {
  id: string; name: string; category: "restaurant" | "transit" | "attraction"; description: string;
  route: { distanceMeters: number; durationSeconds: number; path: number[][] } | null;
};
export type SaleComp = LatLng & {
  id: string; name: string; address: string; photo: string; price: number; units: number;
  capRate: number; buyer: string; saleDate: string; yearBuilt: number;
};
export type Development = LatLng & {
  id: string; name: string; developer: string; address: string; status: string;
  certificateOfOccupancy: string; unitMix: { type: string; count: number }[];
};
export type CouncilItem = { title: string; category: string; voteDate: string; status: string; summary: string; impact: string };

export type Listing = {
  id: string; isExample: boolean; exampleNotice: string; asOf: string;
  broker: { name: string; title: string; company: string; phone: string; email: string; license: string; office: string };
  property: LatLng & {
    name: string; tagline: string; address: string; city: string; state: string; zip: string;
    neighborhood: string; county: string; price: number; description: string;
    details: { label: string; value: string }[]; amenities: string[];
  };
  photos: { file: string; caption: string }[];
  highlights: { title: string; text: string }[];
  rentRoll: Unit[];
  financials: {
    vacancyPct: number; otherIncome: LineItem[]; expenses: LineItem[];
    proForma: { years: number; rentGrowthPct: number; expenseGrowthPct: number; stabilizeInYear: number };
    notes: string;
  };
  underwriting: { downPaymentPct: number; interestRatePct: number; amortizationYears: number; rentGrowthPct: number; closingCostsPct: number };
  adu: {
    summary: string; operatingExpensePct: number; considerations: string[];
    options: { name: string; type: string; sqft: number; cost: number; monthlyRent: number }[];
  };
  systems: BuildingSystem[];
  places: Place[];
  saleComps: SaleComp[];
  rentComps: { name: string; address: string; type: string; sqft: number; rent: number; yearBuilt: number; distanceMiles: number }[];
  market: {
    summary: string; stats: { label: string; value: string }[];
    rentTrend: { year: number; rent: number }[]; employers: string[]; source: string;
  };
  developments: Development[];
  council: { body: string; agendaUrl: string; updated: string; items: CouncilItem[] };
  offerProcess: string; privacyNotice: string; disclaimers: string[];
};
