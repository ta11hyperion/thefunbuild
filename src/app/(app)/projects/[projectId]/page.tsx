import { requireOwnProject } from '@/server/projects/require';

export const dynamic = 'force-dynamic';

// A project's page. Empty for now: the shell is around it, and the project is checked to be the person's own.
export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project } = await requireOwnProject(projectId, `/projects/${projectId}`);
  return <div data-testid="project-page" data-project={project.id} />;
}
