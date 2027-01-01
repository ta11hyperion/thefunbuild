// Project contracts shared by the server routes and the browser. No server-only imports.
import { z } from 'zod';

export const PROJECT_TITLE_MAX = 100;
export const ProjectTitleSchema = z.string().trim().min(1).max(PROJECT_TITLE_MAX);

/** A new project: its name. */
export const CreateProjectInputSchema = z.strictObject({ title: ProjectTitleSchema });
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

/** A project as the Projects page shows it: its name and when it was last worked on. */
export const ProjectCardSchema = z.strictObject({
  id: z.uuid(),
  title: ProjectTitleSchema,
  updatedAt: z.iso.datetime(),
});
export type ProjectCard = z.infer<typeof ProjectCardSchema>;

export const ProjectListSchema = z.strictObject({ projects: z.array(ProjectCardSchema) });
