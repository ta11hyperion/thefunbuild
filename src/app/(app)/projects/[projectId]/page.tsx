import { EngineStudio } from '@/components/engine-studio/EngineStudio';
import { requireOwnProject } from '@/server/projects/require';

export const dynamic = 'force-dynamic';

// Independent engine workspaces inside the existing project shell.
export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { project } = await requireOwnProject(projectId, `/projects/${projectId}`);
  return <div data-testid="project-page" data-project={project.id}><EngineStudio key={project.id} projectId={project.id} title={project.title} /></div>;
}
