import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
// Relative imports on purpose: drizzle-kit does not resolve the `@/` alias.
import type { HouseDocument } from '../../lib/design/schema';
import { authAccount, authRateLimit, authSession, authUser, authVerification } from '../auth/schema';

// The tables this application reads and writes, as they exist in the database. A table is added here when the
// function that uses it is built.
export { authAccount, authRateLimit, authSession, authUser, authVerification };

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  authSubject: text('auth_subject').notNull().unique(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerUserId: uuid('owner_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  currentRevision: integer('current_revision').notNull().default(0),
  // Canonical HouseDocument. JSONB typing is not validation: load with HouseDocumentSchema.
  document: jsonb('document').$type<HouseDocument>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const designRevisions = pgTable(
  'design_revisions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull(),
    // Complete snapshot per revision. Intended to be immutable; no write path exists yet.
    document: jsonb('document').$type<HouseDocument>().notNull(),
    command: jsonb('command'),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('design_revisions_project_revision_key').on(table.projectId, table.revision),
    index('design_revisions_project_id_idx').on(table.projectId),
  ],
);

export const projectMembers = pgTable(
  'project_members',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
  },
  (table) => [
    primaryKey({ name: 'project_members_pkey', columns: [table.projectId, table.userId] }),
    check('project_members_role_check', sql`${table.role} in ('owner', 'editor', 'viewer')`),
    index('project_members_user_id_idx').on(table.userId),
  ],
);

// Independent Phase I engine data, intentionally outside the legacy HouseDocument.
export const engineStudioStreams = pgTable('engine_studio_streams', {
  projectId: uuid('project_id').notNull().references(() => projects.id, {onDelete:'cascade'}),
  domain: text('domain').notNull(),
  revision: integer('revision').notNull().default(0),
  state: jsonb('state').notNull(),
  updatedAt: timestamp('updated_at', {withTimezone:true}).notNull().defaultNow(),
}, t=>[primaryKey({columns:[t.projectId,t.domain]}),check('engine_studio_domain',sql`${t.domain} in ('house','landscape','interior')`)] );

// Durable deletion outbox. No project FK: cleanup survives deletion of the owning project.
export const engineArtifactCleanup = pgTable('engine_artifact_cleanup', {
  projectId: uuid('project_id').notNull(),
  domain: text('domain').notNull(),
  modelId: uuid('model_id').notNull(),
  requestedBy: uuid('requested_by').notNull(),
  storage: text('storage').notNull().default('unknown'),
  createdAt: timestamp('created_at', {withTimezone:true}).notNull().defaultNow(),
}, t=>[primaryKey({columns:[t.projectId,t.domain,t.modelId]}),index('engine_cleanup_requester_idx').on(t.requestedBy),
 check('engine_cleanup_domain',sql`${t.domain} in ('house','landscape','interior')`),
 check('engine_cleanup_storage',sql`${t.storage} in ('local','object','unknown')`)]);

export const schema = {
  users,
  projects,
  designRevisions,
  projectMembers,
  engineStudioStreams,
  engineArtifactCleanup,
  user: authUser,
  session: authSession,
  account: authAccount,
  verification: authVerification,
  rateLimit: authRateLimit,
};
