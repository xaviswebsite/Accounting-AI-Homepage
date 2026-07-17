import { Router } from "express";
import { db } from "@workspace/db";
import { capitalItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router = Router();

function serializeItem(row: typeof capitalItemsTable.$inferSelect) {
  return {
    id: row.id,
    category: row.category,
    description: row.description,
    amount: parseFloat(row.amount),
    createdAt: row.createdAt.toISOString(),
  };
}

// GET /capital-items
router.get("/", async (req, res) => {
  const rows = await db.select().from(capitalItemsTable).orderBy(capitalItemsTable.createdAt);
  res.json(rows.map(serializeItem));
});

// POST /capital-items
router.post("/", async (req, res) => {
  const schema = z.object({
    category: z.enum(["ALLOWABLE_ASSET", "DEDUCTION", "LIABILITY", "SUBORDINATED_LOAN"]),
    description: z.string().min(1),
    amount: z.number(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [row] = await db.insert(capitalItemsTable).values({
    category: parsed.data.category,
    description: parsed.data.description,
    amount: parsed.data.amount.toString(),
  }).returning();

  res.status(201).json(serializeItem(row));
});

// PATCH /capital-items/:id
router.patch("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const schema = z.object({
    category: z.enum(["ALLOWABLE_ASSET", "DEDUCTION", "LIABILITY", "SUBORDINATED_LOAN"]).optional(),
    description: z.string().min(1).optional(),
    amount: z.number().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, string | undefined> = {};
  const d = parsed.data;
  if (d.category !== undefined) updates.category = d.category;
  if (d.description !== undefined) updates.description = d.description;
  if (d.amount !== undefined) updates.amount = d.amount.toString();

  const [row] = await db.update(capitalItemsTable).set(updates).where(eq(capitalItemsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Capital item not found" });
    return;
  }

  res.json(serializeItem(row));
});

// DELETE /capital-items/:id
router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.delete(capitalItemsTable).where(eq(capitalItemsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Capital item not found" });
    return;
  }
  res.status(204).send();
});

export default router;
