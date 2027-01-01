// A project's page: the signed-in owner (or member) of the project, or a redirect to sign in, or a 404 when the
// project is not theirs (another person's project, a retired id, anything that is not a project).
import { notFound } from 'next/navigation';
import type { ProjectCard } from '@/lib/projects/contracts';
import { requireAppUser } from '@/server/auth/require';
import { getProject } from '@/server/projects/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function requireOwnProject(projectId: string, next: string): Promise<{ userId: string; project: ProjectCard }> {
  const user = await requireAppUser(next);
  if (!UUID.test(projectId)) notFound();
  const project = await getProject(user.id, projectId);
  if (!project) notFound();
  return { userId: user.id, project };
}
