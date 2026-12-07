import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const addictions = pgTable("addictions", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
});
