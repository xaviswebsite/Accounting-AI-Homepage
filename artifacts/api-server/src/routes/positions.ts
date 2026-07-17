import { Router } from "express";
import { db } from "@workspace/db";
import { positionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { HAIRCUT_RATE } from "../lib/haircuts";

const router = Router();

function computePosition(row: typeof positionsTable.$inferSelect) {
  const qty = parseFloat(row.quantity);
  const price = parseFloat(row.price);
  const marketValue = qty * price;
  const haircutRate = HAIRCUT_RATE[row.securityType as keyof typeof HAIRCUT_RATE] ?? 0.30;
  const haircutAmount = marketValue * haircutRate;

  return {
    id: row.id,
    symbol: row.symbol,
    description: row.description ?? null,
    securityType: row.securityType,
    quantity: qty,
    price: price,
    marketValue: parseFloat(marketValue.toFixed(2)),
    haircutRate,
    haircutAmount: parseFloat(haircutAmount.toFixed(2)),
    createdAt: row.createdAt.toISOString(),
  };
}

// GET /positions
router.get("/", async (req, res) => {
  const rows = await db.select().from(positionsTable).orderBy(positionsTable.createdAt);
  res.json(rows.map(computePosition));
});

// POST /positions
router.post("/", async (req, res) => {
  const schema = z.object({
    symbol: z.string().min(1),
    description: z.string().optional(),
    securityType: z.enum([
      "US_GOV_0_12M","US_GOV_1_3Y","US_GOV_3_7Y","US_GOV_7_11Y","US_GOV_OVER_11Y",
      "MUNICIPAL","CORPORATE_INVESTMENT_GRADE","CORPORATE_NON_INVESTMENT_GRADE",
      "EQUITY_LISTED","EQUITY_OTC","MUTUAL_FUND","OPTIONS","OTHER",
    ]),
    quantity: z.number(),
    price: z.number().nonnegative(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { symbol, description, securityType, quantity, price } = parsed.data;
  const [row] = await db.insert(positionsTable).values({
    symbol, description, securityType, quantity: quantity.toString(), price: price.toString(),
  }).returning();

  res.status(201).json(computePosition(row));
});

// PATCH /positions/:id
router.patch("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const schema = z.object({
    symbol: z.string().min(1).optional(),
    description: z.string().optional(),
    securityType: z.enum([
      "US_GOV_0_12M","US_GOV_1_3Y","US_GOV_3_7Y","US_GOV_7_11Y","US_GOV_OVER_11Y",
      "MUNICIPAL","CORPORATE_INVESTMENT_GRADE","CORPORATE_NON_INVESTMENT_GRADE",
      "EQUITY_LISTED","EQUITY_OTC","MUTUAL_FUND","OPTIONS","OTHER",
    ]).optional(),
    quantity: z.number().optional(),
    price: z.number().nonnegative().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, string | undefined> = {};
  const d = parsed.data;
  if (d.symbol !== undefined) updates.symbol = d.symbol;
  if (d.description !== undefined) updates.description = d.description;
  if (d.securityType !== undefined) updates.securityType = d.securityType;
  if (d.quantity !== undefined) updates.quantity = d.quantity.toString();
  if (d.price !== undefined) updates.price = d.price.toString();

  const [row] = await db.update(positionsTable).set(updates).where(eq(positionsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Position not found" });
    return;
  }

  res.json(computePosition(row));
});

// DELETE /positions/:id
router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.delete(positionsTable).where(eq(positionsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Position not found" });
    return;
  }
  res.status(204).send();
});

export default router;
