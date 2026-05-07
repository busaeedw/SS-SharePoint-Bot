import { sql } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/chat";

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey(),
  title: text("title").notNull(),
});

export const services = pgTable("services", {
  id: varchar("id").primaryKey(),
  categoryId: varchar("category_id").notNull().references(() => categories.id),
  titleAr: text("title_ar").notNull(),
  titleEn: text("title_en").notNull(),
  descriptionAr: text("description_ar").notNull(),
});

export const insertCategorySchema = createInsertSchema(categories);
export const insertServiceSchema = createInsertSchema(services);

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;
