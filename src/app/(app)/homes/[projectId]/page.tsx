import { redirect } from 'next/navigation';
import { requireOwnProject } from '@/server/projects/require';
export const dynamic='force-dynamic';
export default async function OneHomePage({params}:{params:Promise<{projectId:string}>}){
 const {projectId}=await params;
 const {project}=await requireOwnProject(projectId,`/homes/${projectId}`);
 redirect(`/projects/${project.id}`);
}
