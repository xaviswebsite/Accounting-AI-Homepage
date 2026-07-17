import { Router } from "express";
import { db } from "@workspace/db";
import { positionsTable, capitalItemsTable, reserveItemsTable } from "@workspace/db";
import { HAIRCUT_RATE, MINIMUM_NET_CAPITAL, type SecurityType } from "../lib/haircuts";
import { z } from "zod";

const router = Router();

async function getAccountingContext() {
  const [positions, capitalItems, reserveItems] = await Promise.all([
    db.select().from(positionsTable),
    db.select().from(capitalItemsTable),
    db.select().from(reserveItemsTable),
  ]);

  const computedPositions = positions.map((row) => {
    const qty = parseFloat(row.quantity);
    const price = parseFloat(row.price);
    const marketValue = qty * price;
    const haircutRate = HAIRCUT_RATE[row.securityType as SecurityType] ?? 0.30;
    return { symbol: row.symbol, securityType: row.securityType, marketValue, haircutAmount: marketValue * haircutRate };
  });

  const totalHaircuts = computedPositions.reduce((s, p) => s + p.haircutAmount, 0);
  const totalMarketValue = computedPositions.reduce((s, p) => s + p.marketValue, 0);
  const totalAllowableAssets = capitalItems.filter(i => i.category === "ALLOWABLE_ASSET").reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalLiabilities = capitalItems.filter(i => i.category === "LIABILITY").reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalDeductions = capitalItems.filter(i => i.category === "DEDUCTION").reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalSubordinated = capitalItems.filter(i => i.category === "SUBORDINATED_LOAN").reduce((s, i) => s + parseFloat(i.amount), 0);
  const netCapital = totalAllowableAssets + totalSubordinated - totalLiabilities - totalDeductions - totalHaircuts;
  const minimumNetCapital = Math.max(MINIMUM_NET_CAPITAL, totalLiabilities * 0.02);
  const excessNetCapital = netCapital - minimumNetCapital;
  const aiRatio = netCapital > 0 ? totalLiabilities / netCapital : 0;

  const totalCredits = reserveItems.filter(i => i.category === "CREDIT").reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalDebits = reserveItems.filter(i => i.category === "DEBIT").reduce((s, i) => s + parseFloat(i.amount), 0);
  const reserveRequired = Math.max(0, totalCredits - totalDebits);

  return {
    positions: computedPositions,
    netCapital, minimumNetCapital, excessNetCapital, aiRatio,
    totalHaircuts, totalMarketValue, totalLiabilities,
    reserveRequired, totalCredits, totalDebits,
    positionCount: positions.length,
    capitalItemCount: capitalItems.length,
  };
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function buildReply(message: string, ctx: Awaited<ReturnType<typeof getAccountingContext>>): string {
  const q = message.toLowerCase();

  const complianceStatus = ctx.excessNetCapital <= 0 || ctx.aiRatio >= 15
    ? "DEFICIENT" : ctx.excessNetCapital < ctx.minimumNetCapital * 0.25 || ctx.aiRatio >= 12
    ? "WARNING" : "COMPLIANT";

  // Compliance / status questions
  if (q.includes("complian") || q.includes("status") || q.includes("deficien") || q.includes("how are we doing") || q.includes("health")) {
    if (complianceStatus === "COMPLIANT") {
      return `Your firm is currently **COMPLIANT** with SEC Rule 15c3-1 requirements.\n\n- **Net Capital:** ${fmt(ctx.netCapital)} (minimum required: ${fmt(ctx.minimumNetCapital)})\n- **Excess Net Capital:** ${fmt(ctx.excessNetCapital)}\n- **AI Ratio:** ${ctx.aiRatio.toFixed(2)}x (limit: 15.00x)\n- **Reserve:** ${ctx.reserveRequired > 0 ? `${fmt(ctx.reserveRequired)} required` : "No reserve requirement"}\n\nAll thresholds are within regulatory limits.`;
    } else if (complianceStatus === "WARNING") {
      return `Your firm is in **WARNING** status — approaching regulatory thresholds.\n\n- **Net Capital:** ${fmt(ctx.netCapital)} — excess of only ${fmt(ctx.excessNetCapital)} (${((ctx.excessNetCapital / ctx.minimumNetCapital) * 100).toFixed(1)}% above minimum)\n- **AI Ratio:** ${ctx.aiRatio.toFixed(2)}x (limit: 15.00x)\n\nConsider reducing liabilities or adding capital before approaching the 15:1 limit.`;
    } else {
      const issues = [];
      if (ctx.excessNetCapital <= 0) issues.push(`Net capital deficiency of ${fmt(Math.abs(ctx.excessNetCapital))} — immediate remediation required`);
      if (ctx.aiRatio >= 15) issues.push(`AI ratio of ${ctx.aiRatio.toFixed(2)}x exceeds the 15:1 limit`);
      return `Your firm is **DEFICIENT** — in violation of SEC Rule 15c3-1.\n\n**Issues:**\n${issues.map(i => `- ${i}`).join("\n")}\n\nImmediate action is required. Contact your FINRA/SEC regulators and consider halting business activity until remediated.`;
    }
  }

  // Net capital questions
  if (q.includes("net capital") || q.includes("excess") || q.includes("minimum")) {
    return `**Net Capital Summary (Rule 15c3-1):**\n\n- Allowable Assets: ${fmt(ctx.netCapital + ctx.totalLiabilities + ctx.totalHaircuts)}\n- Less Liabilities: (${fmt(ctx.totalLiabilities)})\n- Less Haircuts: (${fmt(ctx.totalHaircuts)})\n- **Net Capital: ${fmt(ctx.netCapital)}**\n- Minimum Required: ${fmt(ctx.minimumNetCapital)}\n- **Excess Net Capital: ${fmt(ctx.excessNetCapital)}**\n\n${ctx.excessNetCapital > 0 ? `You have a cushion of ${fmt(ctx.excessNetCapital)} above the minimum.` : `You have a deficiency of ${fmt(Math.abs(ctx.excessNetCapital))} — immediate action required.`}`;
  }

  // AI Ratio / aggregate indebtedness
  if (q.includes("ai ratio") || q.includes("aggregate indebtedness") || q.includes("indebtedness")) {
    const pct = (ctx.aiRatio / 15 * 100).toFixed(1);
    return `**Aggregate Indebtedness (AI) Ratio:**\n\n- Total Liabilities: ${fmt(ctx.totalLiabilities)}\n- Net Capital: ${fmt(ctx.netCapital)}\n- **AI Ratio: ${ctx.aiRatio.toFixed(4)}x**\n- Maximum Allowed: 15.00x\n- Utilization: ${pct}% of limit\n\n${ctx.aiRatio >= 15 ? "VIOLATION: AI ratio exceeds 15:1 limit." : ctx.aiRatio >= 12 ? "Warning: approaching the 15:1 limit." : "Within acceptable range."}`;
  }

  // Haircut questions
  if (q.includes("haircut") || q.includes("deduction")) {
    const byType = ctx.positions.reduce((acc, p) => {
      acc[p.securityType] = (acc[p.securityType] || 0) + p.haircutAmount;
      return acc;
    }, {} as Record<string, number>);
    const top = Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `**Haircut Summary:**\n\n- Total Haircuts: ${fmt(ctx.totalHaircuts)}\n- Total Market Value: ${fmt(ctx.totalMarketValue)}\n- Blended Rate: ${ctx.totalMarketValue > 0 ? ((ctx.totalHaircuts / ctx.totalMarketValue) * 100).toFixed(2) + "%" : "N/A"}\n\n**Top Contributors:**\n${top.map(([type, amt]) => `- ${type}: ${fmt(amt)}`).join("\n")}\n\nHaircuts are regulatory deductions applied to securities' market values per Rule 15c3-1(c)(2)(vi).`;
  }

  // Reserve questions
  if (q.includes("reserve") || q.includes("15c3-3") || q.includes("customer")) {
    return `**Customer Reserve Computation (Rule 15c3-3):**\n\n- Total Credits (customer obligations): ${fmt(ctx.totalCredits)}\n- Total Debits (customer debit balances): ${fmt(ctx.totalDebits)}\n- **Reserve Required: ${fmt(ctx.reserveRequired)}**\n\n${ctx.reserveRequired > 0 ? `You must maintain ${fmt(ctx.reserveRequired)} in a special reserve bank account for the exclusive benefit of customers.` : "No reserve requirement — debits exceed credits."}`;
  }

  // Positions questions
  if (q.includes("position") || q.includes("securities") || q.includes("portfolio") || q.includes("holding")) {
    const top5 = ctx.positions.sort((a, b) => b.marketValue - a.marketValue).slice(0, 5);
    return `**Securities Portfolio:**\n\n- ${ctx.positionCount} positions totaling ${fmt(ctx.totalMarketValue)}\n- Total Regulatory Haircuts: ${fmt(ctx.totalHaircuts)}\n\n**Largest Positions by Market Value:**\n${top5.map(p => `- ${p.symbol}: ${fmt(p.marketValue)} (haircut: ${fmt(p.haircutAmount)})`).join("\n")}`;
  }

  // What should I do / action questions
  if (q.includes("what should") || q.includes("recommend") || q.includes("advice") || q.includes("improve") || q.includes("action")) {
    const advice = [];
    if (ctx.excessNetCapital < ctx.minimumNetCapital * 0.5) advice.push("Increase allowable assets or reduce liabilities to build excess net capital buffer");
    if (ctx.aiRatio > 10) advice.push(`Reduce aggregate indebtedness — AI ratio of ${ctx.aiRatio.toFixed(1)}x is elevated`);
    if (ctx.reserveRequired > 0) advice.push(`Ensure ${fmt(ctx.reserveRequired)} is deposited in the customer reserve bank account`);
    if (ctx.totalHaircuts > ctx.netCapital * 0.3) advice.push("High haircut burden relative to net capital — consider rebalancing toward lower-haircut securities");
    if (advice.length === 0) advice.push("No immediate actions required — all metrics are within healthy ranges");
    return `**Recommendations:**\n\n${advice.map((a, i) => `${i + 1}. ${a}`).join("\n")}`;
  }

  // Rule / regulation questions
  if (q.includes("rule") || q.includes("15c3") || q.includes("regulation") || q.includes("sec") || q.includes("finra")) {
    return `**Key Regulatory Rules:**\n\n**Rule 15c3-1 (Net Capital Rule):**\nRequires broker-dealers to maintain minimum net capital of the greater of $250,000 or 2% of aggregate debit items. Net capital = liquid assets minus liabilities minus haircuts. AI ratio must not exceed 15:1.\n\n**Rule 15c3-3 (Customer Protection Rule):**\nRequires segregation of customer funds. The reserve requirement equals excess of credits over debits in the customer reserve formula.\n\n**FOCUS Report:**\nBroker-dealers file monthly/quarterly FOCUS reports with FINRA reporting these computations.`;
  }

  // Fallback — always data-informed
  return `I'm your Capital Desk accounting assistant. I can answer questions about your current regulatory data:\n\n- **Compliance status:** ${complianceStatus}\n- **Net Capital:** ${fmt(ctx.netCapital)} (excess: ${fmt(ctx.excessNetCapital)})\n- **AI Ratio:** ${ctx.aiRatio.toFixed(2)}x\n- **Total Haircuts:** ${fmt(ctx.totalHaircuts)}\n- **Customer Reserve Required:** ${fmt(ctx.reserveRequired)}\n\nTry asking: "What is my compliance status?", "Explain my AI ratio", "How are my haircuts calculated?", or "What should I do to improve?"`;
}

router.post("/ai-chat", async (req, res) => {
  const schema = z.object({ message: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Message is required" });
    return;
  }

  const ctx = await getAccountingContext();
  const reply = buildReply(parsed.data.message, ctx);

  res.json({
    reply,
    context: `Based on ${ctx.positionCount} positions, ${ctx.capitalItemCount} capital items, net capital of ${fmt(ctx.netCapital)}`,
  });
});

export default router;
