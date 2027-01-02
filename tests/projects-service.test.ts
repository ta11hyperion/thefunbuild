// Creating a project writes the project, its first revision and its owner's membership in one transaction, and the card
// it returns is the one the Projects page shows. Deleting is for the owner only. The database is replaced by a recorder.
import { describe, expect, it, vi } from 'vitest';
import { createProject, deleteProject, getProject, starterDocument } from '@/server/projects/service';
import { designRevisions, projectMembers, projects, engineStudioStreams, engineArtifactCleanup } from '@/server/db/schema';
import { HouseDocumentSchema } from '@/lib/design/schema';
import { emptyState } from '@/lib/engine-studio/contracts';
import { referenceSpec } from '@/lib/engine-studio/catalog';
import { ProjectCardSchema } from '@/lib/projects/contracts';

const NOW = new Date('2026-12-18T09:00:00.000Z');
const ID = '11111111-1111-4111-8111-111111111111';

function fakeDb(failOn?: unknown) {
  const writes: { table: unknown; values: unknown }[] = [];
  const tx = {
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        if (table === failOn) throw new Error('write failed');
        writes.push({ table, values });
        return { returning: async () => [{ id: ID, title: values.title, updatedAt: NOW }] };
      },
    }),
  };
  const transaction = vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx));
  return { db: { transaction } as never, writes, transaction };
}

describe('creating a project', () => {
  it('starts from an empty house that the stored-document schema accepts', () => {
    expect(HouseDocumentSchema.parse(starterDocument())).toEqual({ schemaVersion: 1, units: 'mm', revision: 0, rooms: [] });
  });
  it('writes the project, its first revision and its owner together', async () => {
    const { db, writes, transaction } = fakeDb();
    const card = await createProject('user-1', { title: 'Orchard House' }, db);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(writes.map((w) => w.table)).toEqual([projects, designRevisions, projectMembers]);
    expect(writes[0]!.values).toMatchObject({ ownerUserId: 'user-1', title: 'Orchard House', currentRevision: 0 });
    expect(writes[1]!.values).toMatchObject({ projectId: ID, revision: 0, createdByUserId: 'user-1' });
    expect(writes[2]!.values).toEqual({ projectId: ID, userId: 'user-1', role: 'owner' });
    expect(card).toEqual({ id: ID, title: 'Orchard House', updatedAt: NOW.toISOString() });
    expect(ProjectCardSchema.safeParse(card).success).toBe(true);
  });
  it('fails whole when a write fails, leaving the rollback to the transaction', async () => {
    const { db } = fakeDb(projectMembers);
    await expect(createProject('user-1', { title: 'X' }, db)).rejects.toThrow('write failed');
  });
});

describe('opening one project', () => {
  function select(rows: unknown[]) {
    const limit = vi.fn(async () => rows);
    const where = vi.fn(() => ({ limit }));
    const chain = { from: () => ({ innerJoin: () => ({ where }) }) };
    return { db: { select: () => chain } as never, where };
  }
  it('returns the project as a card', async () => {
    const { db } = select([{ id: ID, title: 'Linden', updatedAt: NOW }]);
    expect(await getProject('user-1', ID, db)).toEqual({ id: ID, title: 'Linden', updatedAt: NOW.toISOString() });
  });
  it('returns null for a project that is not theirs or does not exist', async () => {
    expect(await getProject('user-1', ID, select([]).db)).toBeNull();
  });
});

describe('deleting a project', () => {
  function deleting(owned: boolean) {
    const deletes: unknown[] = [];
    const queued: unknown[] = [];
    const spec = referenceSpec('house');
    const model = { id: ID, spec, origin: 'reference', houseModelId: null, storage: 'local', createdAt: NOW.toISOString() };
    const tx = {
      execute: vi.fn(async () => undefined),
      select: () => ({ from: (table: unknown) => table === engineStudioStreams
        ? { where: async () => [{ domain: 'house', state: { ...emptyState(), spec, model } }] }
        : { innerJoin: () => ({ where: () => ({ limit: async () => (owned ? [{ id: ID }] : []) }) }) } }),
      insert: (table: unknown) => ({ values: (values: unknown) => ({ onConflictDoNothing: async () => { expect(table).toBe(engineArtifactCleanup); queued.push(values); } }) }),
      update: (table: unknown) => ({ set: () => ({ where: async () => { expect(table).toBe(engineArtifactCleanup); } }) }),
      delete: (table: unknown) => ({ where: async () => { deletes.push(table); } }),
    };
    const transaction = vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx));
    return { db: { transaction } as never, deletes, queued };
  }
  it('removes a project its owner holds, its revisions and memberships going with it through the database', async () => {
    const { db, deletes, queued } = deleting(true);
    expect(await deleteProject('u1', ID, db)).toBe(true);
    expect(deletes).toEqual([projects]);
    expect(queued).toEqual([{ projectId: ID, domain: 'house', modelId: ID, requestedBy: 'u1', storage: 'local' }]);
  });
  it('removes nothing for a project that is not the caller’s, or that does not exist', async () => {
    const { db, deletes, queued } = deleting(false);
    expect(await deleteProject('u2', ID, db)).toBe(false);
    expect(deletes.length).toBe(0);
    expect(queued).toEqual([]);
  });
});
