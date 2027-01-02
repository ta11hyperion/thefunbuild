// Project data access. Every query is scoped to the caller's membership, so a project the caller does not belong
// to is indistinguishable from one that does not exist.
import { and, desc, eq, sql } from 'drizzle-orm';
import { DomainSchema, StateSchema } from '@/lib/engine-studio/contracts';
import { enqueueCleanup } from '@/server/engine-studio/cleanup';
import { HouseDocumentSchema } from '@/lib/design/schema';
import type { CreateProjectInput, ProjectCard } from '@/lib/projects/contracts';
import { getDatabase, type Database } from '@/server/db/client';
import { designRevisions, projectMembers, projects, engineStudioStreams, engineArtifactCleanup } from '@/server/db/schema';

/** A new project's document: an empty house. (The table keeps one per project; nothing reads it yet.) */
export function starterDocument() {
  return HouseDocumentSchema.parse({ schemaVersion: 1, units: 'mm', revision: 0, rooms: [] });
}

const card = (row: { id: string; title: string; updatedAt: Date }): ProjectCard => ({ id: row.id, title: row.title, updatedAt: row.updatedAt.toISOString() });

/** Creates the project, its first revision and its owner's membership together, or none of them. */
export async function createProject(userId: string, input: CreateProjectInput, db: Database = getDatabase()): Promise<ProjectCard> {
  const document = starterDocument();
  return db.transaction(async (tx) => {
    const [project] = await tx
      .insert(projects)
      .values({ ownerUserId: userId, title: input.title, currentRevision: 0, document })
      .returning();
    await tx.insert(designRevisions).values({ projectId: project.id, revision: 0, document, createdByUserId: userId });
    await tx.insert(projectMembers).values({ projectId: project.id, userId, role: 'owner' });
    return card(project);
  });
}

/** The person's own projects, most recently worked on first. */
export async function listProjects(userId: string, db: Database = getDatabase()): Promise<ProjectCard[]> {
  const rows = await db
    .select({ id: projects.id, title: projects.title, updatedAt: projects.updatedAt })
    .from(projects)
    .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
    .where(eq(projectMembers.userId, userId))
    .orderBy(desc(projects.updatedAt));
  return rows.map(card);
}

/** Deletes a project the person owns, with its revisions and memberships (they go with it). False when it is not theirs to delete, or does not exist: the two look the same. */
export async function deleteProject(userId: string, projectId: string, db: Database = getDatabase()): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select id from ${projects} where ${projects.id}=${projectId} for update`);
    const [mine] = await tx.select({ id: projects.id }).from(projects).innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
      .where(and(eq(projects.id, projectId), eq(projectMembers.userId, userId), eq(projectMembers.role, 'owner'))).limit(1);
    if (!mine) return false;
    const streams = await tx.select({ domain: engineStudioStreams.domain, state: engineStudioStreams.state }).from(engineStudioStreams).where(eq(engineStudioStreams.projectId, projectId));
    for (const stream of streams) {
      const model = StateSchema.parse(stream.state).model;
      if (model) await enqueueCleanup(tx, userId, projectId, DomainSchema.parse(stream.domain), model);
    }
    await tx.update(engineArtifactCleanup).set({ requestedBy: userId }).where(eq(engineArtifactCleanup.projectId, projectId));
    await tx.delete(projects).where(eq(projects.id, projectId));
    return true;
  });
}

/** One of the person's own projects, or null when it is not theirs or does not exist (the two look the same). */
export async function getProject(userId: string, projectId: string, db: Database = getDatabase()): Promise<ProjectCard | null> {
  const [row] = await db
    .select({ id: projects.id, title: projects.title, updatedAt: projects.updatedAt })
    .from(projects)
    .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
    .where(and(eq(projects.id, projectId), eq(projectMembers.userId, userId)))
    .limit(1);
  return row ? card(row) : null;
}
