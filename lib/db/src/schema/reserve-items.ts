import { pgTable, serial, text, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const reserveCategoryEnum = pgEnum("reserve_category", [
  "CREDIT",
  "DEBIT",
]);

export const reserveItemsTable = pgTable("reserve_items", {
  id: serial("id").primaryKey(),
  category: reserveCategoryEnum("category").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 18, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertReserveItemSchema = createInsertSchema(reserveItemsTable).omit({ id: true, createdAt: true });
export type InsertReserveItem = z.infer<typeof insertReserveItemSchema>;
export type ReserveItem = typeof reserveItemsTable.$inferSelect;
