import { pgTable, serial, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const computationsTable = pgTable("computations", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  computationDate: timestamp("computation_date", { withTimezone: true }).notNull(),
  netCapital: numeric("net_capital", { precision: 18, scale: 2 }).notNull(),
  minimumNetCapital: numeric("minimum_net_capital", { precision: 18, scale: 2 }).notNull(),
  excessNetCapital: numeric("excess_net_capital", { precision: 18, scale: 2 }).notNull(),
  totalHaircuts: numeric("total_haircuts", { precision: 18, scale: 2 }).notNull(),
  aggregateIndebtedness: numeric("aggregate_indebtedness", { precision: 18, scale: 2 }).notNull(),
  aggregateIndebtednessRatio: numeric("aggregate_indebtedness_ratio", { precision: 10, scale: 4 }).notNull(),
  customerReserveRequired: numeric("customer_reserve_required", { precision: 18, scale: 2 }).notNull(),
  customerReserveOnDeposit: numeric("customer_reserve_on_deposit", { precision: 18, scale: 2 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertComputationSchema = createInsertSchema(computationsTable).omit({ id: true, createdAt: true });
export type InsertComputation = z.infer<typeof insertComputationSchema>;
export type Computation = typeof computationsTable.$inferSelect;
