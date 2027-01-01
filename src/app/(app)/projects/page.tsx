import { ProjectsPage } from '@/components/projects/ProjectsPage';
import { requireAppUser } from '@/server/auth/require';
import { listProjects } from '@/server/projects/service';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await requireAppUser('/projects');
  return <ProjectsPage projects={await listProjects(user.id)} />;
}
