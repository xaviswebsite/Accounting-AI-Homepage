import { pgTable, serial, text, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const securityTypeEnum = pgEnum("security_type", [
  "US_GOV_0_12M",
  "US_GOV_1_3Y",
  "US_GOV_3_7Y",
  "US_GOV_7_11Y",
  "US_GOV_OVER_11Y",
  "MUNICIPAL",
  "CORPORATE_INVESTMENT_GRADE",
  "CORPORATE_NON_INVESTMENT_GRADE",
  "EQUITY_LISTED",
  "EQUITY_OTC",
  "MUTUAL_FUND",
  "OPTIONS",
  "OTHER",
]);

export const positionsTable = pgTable("positions", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  description: text("description"),
  securityType: securityTypeEnum("security_type").notNull(),
  quantity: numeric("quantity", { precision: 18, scale: 6 }).notNull(),
  price: numeric("price", { precision: 18, scale: 6 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertPositionSchema = createInsertSchema(positionsTable).omit({ id: true, createdAt: true });
export type InsertPosition = z.infer<typeof insertPositionSchema>;
export type Position = typeof positionsTable.$inferSelect;
