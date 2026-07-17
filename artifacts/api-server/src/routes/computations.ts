import { Router } from "express";
import { db } from "@workspace/db";
import { computationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";

const router = Router();

function serializeComputation(row: typeof computationsTable.$inferSelect) {
  return {
    id: row.id,
    label: row.label,
    computationDate: row.computationDate.toISOString(),
    netCapital: parseFloat(row.netCapital),
    minimumNetCapital: parseFloat(row.minimumNetCapital),
    excessNetCapital: parseFloat(row.excessNetCapital),
    totalHaircuts: parseFloat(row.totalHaircuts),
    aggregateIndebtedness: parseFloat(row.aggregateIndebtedness),
    aggregateIndebtednessRatio: parseFloat(row.aggregateIndebtednessRatio),
    customerReserveRequired: parseFloat(row.customerReserveRequired),
    customerReserveOnDeposit: parseFloat(row.customerReserveOnDeposit),
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

// GET /computations
router.get("/", async (req, res) => {
  const rows = await db.select().from(computationsTable).orderBy(desc(computationsTable.computationDate));
  res.json(rows.map(serializeComputation));
});

// POST /computations
router.post("/", async (req, res) => {
  const schema = z.object({
    label: z.string().min(1),
    computationDate: z.string(),
    netCapital: z.number(),
    minimumNetCapital: z.number(),
    excessNetCapital: z.number(),
    totalHaircuts: z.number(),
    aggregateIndebtedness: z.number(),
    aggregateIndebtednessRatio: z.number(),
    customerReserveRequired: z.number(),
    customerReserveOnDeposit: z.number(),
    notes: z.string().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const d = parsed.data;
  const [row] = await db.insert(computationsTable).values({
    label: d.label,
    computationDate: new Date(d.computationDate),
    netCapital: d.netCapital.toString(),
    minimumNetCapital: d.minimumNetCapital.toString(),
    excessNetCapital: d.excessNetCapital.toString(),
    totalHaircuts: d.totalHaircuts.toString(),
    aggregateIndebtedness: d.aggregateIndebtedness.toString(),
    aggregateIndebtednessRatio: d.aggregateIndebtednessRatio.toString(),
    customerReserveRequired: d.customerReserveRequired.toString(),
    customerReserveOnDeposit: d.customerReserveOnDeposit.toString(),
    notes: d.notes,
  }).returning();

  res.status(201).json(serializeComputation(row));
});

// DELETE /computations/:id
router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const [row] = await db.delete(computationsTable).where(eq(computationsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Computation not found" });
    return;
  }
  res.status(204).send();
});

export default router;
