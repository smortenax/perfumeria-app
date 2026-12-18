import { text } from "drizzle-orm/sqlite-core";

/** The column helpers of the browser's copy (schema.ts): a list kept as JSON text, and the two timestamps. */
export const list = (name: string) => text(name, { mode: "json" }).$type<string[]>();
export const timestamps = { createdAt: text("created_at"), updatedAt: text("updated_at") };
