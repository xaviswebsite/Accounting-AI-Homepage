import { pgTable, serial, text, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const capitalCategoryEnum = pgEnum("capital_category", [
  "ALLOWABLE_ASSET",
  "DEDUCTION",
  "LIABILITY",
  "SUBORDINATED_LOAN",
]);

export const capitalItemsTable = pgTable("capital_items", {
  id: serial("id").primaryKey(),
  category: capitalCategoryEnum("category").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertCapitalItemSchema = createInsertSchema(capitalItemsTable).omit({ id: true, createdAt: true });
export type InsertCapitalItem = z.infer<typeof insertCapitalItemSchema>;
export type CapitalItem = typeof capitalItemsTable.$inferSelect;
