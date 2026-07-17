import { Router } from "express";
import { db } from "@workspace/db";
import { positionsTable, capitalItemsTable, reserveItemsTable } from "@workspace/db";
import { HAIRCUT_RATE, HAIRCUT_LABEL, HAIRCUT_SCHEDULE, MINIMUM_NET_CAPITAL, type SecurityType } from "../lib/haircuts";

const router = Router();

// ── Shared computation logic ─────────────────────────────────────────────────

async function computeNetCapitalData() {
  const [positions, capitalItems] = await Promise.all([
    db.select().from(positionsTable).orderBy(positionsTable.createdAt),
    db.select().from(capitalItemsTable).orderBy(capitalItemsTable.createdAt),
  ]);

  // Compute each position's market value and haircut
  const computedPositions = positions.map((row) => {
    const qty = parseFloat(row.quantity);
    const price = parseFloat(row.price);
    const marketValue = qty * price;
    const haircutRate = HAIRCUT_RATE[row.securityType as SecurityType] ?? 0.30;
    const haircutAmount = marketValue * haircutRate;
    return {
      id: row.id,
      symbol: row.symbol,
      description: row.description ?? null,
      securityType: row.securityType,
      quantity: qty,
      price,
      marketValue: parseFloat(marketValue.toFixed(2)),
      haircutRate,
      haircutAmount: parseFloat(haircutAmount.toFixed(2)),
      createdAt: row.createdAt.toISOString(),
    };
  });

  // Group haircuts by security type
  const haircutMap = new Map<SecurityType, { marketValue: number; haircutAmount: number; count: number }>();
  for (const p of computedPositions) {
    const st = p.securityType as SecurityType;
    const existing = haircutMap.get(st) ?? { marketValue: 0, haircutAmount: 0, count: 0 };
    haircutMap.set(st, {
      marketValue: existing.marketValue + p.marketValue,
      haircutAmount: existing.haircutAmount + p.haircutAmount,
      count: existing.count + 1,
    });
  }

  const haircutsByType = Array.from(haircutMap.entries()).map(([securityType, data]) => ({
    securityType,
    label: HAIRCUT_LABEL[securityType],
    haircutRate: HAIRCUT_RATE[securityType],
    marketValue: parseFloat(data.marketValue.toFixed(2)),
    haircutAmount: parseFloat(data.haircutAmount.toFixed(2)),
    positionCount: data.count,
  }));

  const totalHaircuts = computedPositions.reduce((sum, p) => sum + p.haircutAmount, 0);

  // Compute capital components
  const serializedItems = capitalItems.map((row) => ({
    id: row.id,
    category: row.category,
    description: row.description,
    amount: parseFloat(row.amount),
    createdAt: row.createdAt.toISOString(),
  }));

  const totalAllowableAssets = serializedItems
    .filter((i) => i.category === "ALLOWABLE_ASSET")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalDeductions = serializedItems
    .filter((i) => i.category === "DEDUCTION")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalLiabilities = serializedItems
    .filter((i) => i.category === "LIABILITY")
    .reduce((sum, i) => sum + i.amount, 0);
  const totalSubordinatedLoans = serializedItems
    .filter((i) => i.category === "SUBORDINATED_LOAN")
    .reduce((sum, i) => sum + i.amount, 0);

  // Net Capital = Allowable Assets + Subordinated Loans - Liabilities - Deductions - Haircuts
  const netCapital = totalAllowableAssets + totalSubordinatedLoans - totalLiabilities - totalDeductions - totalHaircuts;

  // Aggregate Indebtedness = total liabilities (simplified)
  const aggregateIndebtedness = totalLiabilities;

  // AI Ratio = AI / Net Capital (warning if approaching 15:1)
  const aggregateIndebtednessRatio = netCapital > 0 ? aggregateIndebtedness / netCapital : 0;

  // Minimum Net Capital: $250,000 or 2% of AI, whichever is greater
  const minimumNetCapital = Math.max(MINIMUM_NET_CAPITAL, aggregateIndebtedness * 0.02);

  const excessNetCapital = netCapital - minimumNetCapital;

  return {
    netCapital: parseFloat(netCapital.toFixed(2)),
    minimumNetCapital: parseFloat(minimumNetCapital.toFixed(2)),
    excessNetCapital: parseFloat(excessNetCapital.toFixed(2)),
    totalAllowableAssets: parseFloat(totalAllowableAssets.toFixed(2)),
    totalDeductions: parseFloat(totalDeductions.toFixed(2)),
    totalLiabilities: parseFloat(totalLiabilities.toFixed(2)),
    totalSubordinatedLoans: parseFloat(totalSubordinatedLoans.toFixed(2)),
    totalHaircuts: parseFloat(totalHaircuts.toFixed(2)),
    aggregateIndebtedness: parseFloat(aggregateIndebtedness.toFixed(2)),
    aggregateIndebtednessRatio: parseFloat(aggregateIndebtednessRatio.toFixed(4)),
    haircutsByType,
    items: serializedItems,
    positions: computedPositions,
  };
}

async function computeReserveData() {
  const reserveItems = await db.select().from(reserveItemsTable).orderBy(reserveItemsTable.category, reserveItemsTable.createdAt);

  const serialized = reserveItems.map((row) => ({
    id: row.id,
    category: row.category,
    description: row.description,
    amount: parseFloat(row.amount),
    createdAt: row.createdAt.toISOString(),
  }));

  const credits = serialized.filter((i) => i.category === "CREDIT");
  const debits = serialized.filter((i) => i.category === "DEBIT");

  const totalCredits = credits.reduce((sum, i) => sum + i.amount, 0);
  const totalDebits = debits.reduce((sum, i) => sum + i.amount, 0);

  // Reserve required = max(0, Credits - Debits)
  const reserveRequired = Math.max(0, totalCredits - totalDebits);

  // Reserve on deposit: stored as a special DEBIT item with description "Reserve on Deposit"
  // For now, report 0 as deposit — the user manually tracks this
  const reserveOnDeposit = 0;
  const surplusDeficiency = reserveOnDeposit - reserveRequired;

  return {
    totalCredits: parseFloat(totalCredits.toFixed(2)),
    totalDebits: parseFloat(totalDebits.toFixed(2)),
    reserveRequired: parseFloat(reserveRequired.toFixed(2)),
    reserveOnDeposit: parseFloat(reserveOnDeposit.toFixed(2)),
    surplusDeficiency: parseFloat(surplusDeficiency.toFixed(2)),
    credits,
    debits,
  };
}

// GET /net-capital/compute
router.get("/net-capital/compute", async (req, res) => {
  const result = await computeNetCapitalData();
  res.json(result);
});

// GET /customer-reserve/compute
router.get("/customer-reserve/compute", async (req, res) => {
  const result = await computeReserveData();
  res.json(result);
});

// GET /haircut-schedule
router.get("/haircut-schedule", (req, res) => {
  res.json(HAIRCUT_SCHEDULE);
});

// GET /dashboard
router.get("/dashboard", async (req, res) => {
  const [nc, reserve] = await Promise.all([computeNetCapitalData(), computeReserveData()]);

  const totalMarketValue = nc.positions.reduce((sum, p) => sum + p.marketValue, 0);

  // Compliance determination
  let complianceStatus: "COMPLIANT" | "WARNING" | "DEFICIENT" = "COMPLIANT";
  if (nc.excessNetCapital <= 0 || nc.aggregateIndebtednessRatio >= 15) {
    complianceStatus = "DEFICIENT";
  } else if (nc.excessNetCapital < nc.minimumNetCapital * 0.25 || nc.aggregateIndebtednessRatio >= 12) {
    // Early warning: excess < 25% of minimum, or AI ratio approaching limit
    complianceStatus = "WARNING";
  }

  const excessNetCapitalPercent =
    nc.minimumNetCapital > 0 ? (nc.excessNetCapital / nc.minimumNetCapital) * 100 : 0;

  res.json({
    netCapital: nc.netCapital,
    minimumNetCapital: nc.minimumNetCapital,
    excessNetCapital: nc.excessNetCapital,
    excessNetCapitalPercent: parseFloat(excessNetCapitalPercent.toFixed(2)),
    totalHaircuts: nc.totalHaircuts,
    aggregateIndebtedness: nc.aggregateIndebtedness,
    aggregateIndebtednessRatio: nc.aggregateIndebtednessRatio,
    customerReserveRequired: reserve.reserveRequired,
    customerReserveOnDeposit: reserve.reserveOnDeposit,
    reserveSurplusDeficiency: reserve.surplusDeficiency,
    positionCount: nc.positions.length,
    totalMarketValue: parseFloat(totalMarketValue.toFixed(2)),
    complianceStatus,
    lastUpdated: new Date().toISOString(),
  });
});

export default router;
