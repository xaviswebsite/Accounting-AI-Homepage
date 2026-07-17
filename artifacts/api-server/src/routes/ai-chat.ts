import { Router } from "express";
import { db } from "@workspace/db";
import { positionsTable, capitalItemsTable, reserveItemsTable } from "@workspace/db";
import { HAIRCUT_RATE, MINIMUM_NET_CAPITAL, type SecurityType } from "../lib/haircuts";
import { z } from "zod";
import OpenAI from "openai";

const router = Router();

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

async function buildSystemPrompt() {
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
    return { symbol: row.symbol, securityType: row.securityType, marketValue, haircutAmount: marketValue * haircutRate, haircutRate };
  });

  const totalHaircuts = computedPositions.reduce((s, p) => s + p.haircutAmount, 0);
  const totalMarketValue = computedPositions.reduce((s, p) => s + p.marketValue, 0);
  const allowableAssets = capitalItems.filter(i => i.category === "ALLOWABLE_ASSET").reduce((s, i) => s + parseFloat(i.amount), 0);
  const liabilities = capitalItems.filter(i => i.category === "LIABILITY").reduce((s, i) => s + parseFloat(i.amount), 0);
  const deductions = capitalItems.filter(i => i.category === "DEDUCTION").reduce((s, i) => s + parseFloat(i.amount), 0);
  const subordinated = capitalItems.filter(i => i.category === "SUBORDINATED_LOAN").reduce((s, i) => s + parseFloat(i.amount), 0);
  const netCapital = allowableAssets + subordinated - liabilities - deductions - totalHaircuts;
  const minimumNetCapital = Math.max(MINIMUM_NET_CAPITAL, liabilities * 0.02);
  const excessNetCapital = netCapital - minimumNetCapital;
  const aiRatio = netCapital > 0 ? liabilities / netCapital : Infinity;
  const totalCredits = reserveItems.filter(i => i.category === "CREDIT").reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalDebits = reserveItems.filter(i => i.category === "DEBIT").reduce((s, i) => s + parseFloat(i.amount), 0);
  const reserveRequired = Math.max(0, totalCredits - totalDebits);

  const complianceStatus = excessNetCapital <= 0 || aiRatio >= 15 ? "DEFICIENT"
    : excessNetCapital < minimumNetCapital * 0.25 || aiRatio >= 12 ? "WARNING"
    : "COMPLIANT";

  return `You are the Capital Desk AI Accounting Assistant — an expert in SEC broker-dealer regulatory accounting (Rules 15c3-1 and 15c3-3). You answer questions clearly and professionally using the live data below. Always be precise with numbers.

## Current Firm Data (as of ${new Date().toLocaleString()})

### Compliance Status: ${complianceStatus}

### Net Capital (Rule 15c3-1)
- Allowable Assets: ${fmt(allowableAssets)}
- Subordinated Loans: ${fmt(subordinated)}
- Total Liabilities: ${fmt(liabilities)}
- Regulatory Deductions: ${fmt(deductions)}
- Total Haircuts: ${fmt(totalHaircuts)}
- Net Capital: ${fmt(netCapital)}
- Minimum Required: ${fmt(minimumNetCapital)} (greater of $250,000 or 2% of aggregate debits)
- Excess Net Capital: ${fmt(excessNetCapital)}
- Aggregate Indebtedness Ratio: ${aiRatio.toFixed(4)}x (limit: 15.00x)

### Customer Reserve (Rule 15c3-3)
- Total Credits: ${fmt(totalCredits)}
- Total Debits: ${fmt(totalDebits)}
- Reserve Required: ${fmt(reserveRequired)}

### Securities Portfolio (${positions.length} positions, ${fmt(totalMarketValue)} total market value)
${computedPositions.map(p => `- ${p.symbol} [${p.securityType}]: MV ${fmt(p.marketValue)}, Haircut ${(p.haircutRate * 100).toFixed(0)}% = ${fmt(p.haircutAmount)}`).join("\n")}

### Capital Items
${capitalItems.map(i => `- [${i.category}] ${i.description}: ${fmt(parseFloat(i.amount))}`).join("\n")}

## Instructions
- Use the live data above to answer questions specifically about this firm.
- For regulatory questions, cite the specific rule (e.g., "Under Rule 15c3-1(c)(2)(vi)...").
- Format numbers with dollar signs and commas. Use bold for key figures.
- If asked for recommendations, be specific and actionable.
- Keep responses concise but complete. Use bullet points for multi-part answers.
- Do not make up data not provided above.`;
}

router.post("/ai-chat", async (req, res) => {
  const schema = z.object({ message: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Message is required" });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "OpenAI API key not configured." });
    return;
  }

  const openai = new OpenAI({ apiKey });

  try {
    const systemPrompt = await buildSystemPrompt();

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 1024,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: parsed.data.message },
      ],
    });

    const reply = completion.choices[0]?.message?.content ?? "Sorry, I could not generate a response.";

    res.json({ reply, context: "Powered by GPT-4o with live firm data" });
  } catch (err: any) {
    const status = err?.status ?? err?.response?.status;
    if (status === 429) {
      res.status(429).json({
        error: "quota_exceeded",
        reply: "Your OpenAI API key has exceeded its quota or rate limit. Please check your billing at platform.openai.com and try again.",
      });
    } else if (status === 401) {
      res.status(401).json({
        error: "invalid_key",
        reply: "The OpenAI API key is invalid or expired. Please update the OPENAI_API_KEY secret and restart the server.",
      });
    } else {
      res.status(500).json({
        error: "openai_error",
        reply: `OpenAI returned an error: ${err?.message ?? "unknown error"}. Please try again.`,
      });
    }
  }
});

export default router;
