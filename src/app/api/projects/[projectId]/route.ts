import { z } from 'zod';
import { assertSameOrigin, jsonError, jsonOk, requireUser } from '@/server/http/api';
import { guardDatabase } from '@/server/http/outage';
import { cleanupAfterMutation } from '@/server/engine-studio/cleanup';
import { deleteProject } from '@/server/projects/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Id = z.uuid();

async function DELETEHandler(request: Request, context: { params: Promise<{ projectId: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const parsed = Id.safeParse((await context.params).projectId);
  if (!parsed.success) return jsonError(404, 'Project not found');
  // Only the owner may delete a project; for anyone else it is simply not there.
  if (!(await deleteProject(user.id, parsed.data))) return jsonError(404, 'Project not found');
  return jsonOk({ deleted: true, ...await cleanupAfterMutation(user.id, parsed.data) });
}

export const DELETE = guardDatabase(DELETEHandler);
