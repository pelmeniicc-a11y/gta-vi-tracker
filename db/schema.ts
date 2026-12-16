import { sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// One independently updatable value per profile field or objective. Completion
// keys deliberately have no foreign key into the versioned content catalogue.
export const gtaProgress = sqliteTable('gta_progress', {
  owner: text('owner').notNull(), profile: text('profile').notNull(), key: text('key').notNull(),
  value: text('value').notNull(), revision: text('revision').notNull(),
}, table => [uniqueIndex('gta_progress_owner_profile_key').on(table.owner, table.profile, table.key)]);
