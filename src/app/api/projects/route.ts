import { CreateProjectInputSchema } from '@/lib/projects/contracts';
import { assertSameOrigin, jsonError, jsonOk, readJsonBody, requireUser } from '@/server/http/api';
import { guardDatabase } from '@/server/http/outage';
import { createProject, listProjects } from '@/server/projects/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  return jsonOk({ projects: await listProjects(user.id) });
}

async function POSTHandler(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = CreateProjectInputSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, 'Invalid project');
  return jsonOk(await createProject(user.id, parsed.data), 201);
}

export const GET = guardDatabase(GETHandler);
export const POST = guardDatabase(POSTHandler);
