// Browser calls for projects. Every response is validated with the shared contracts. Errors carry only the
// server's fixed message.
import { z } from 'zod';
import { ProjectCardSchema, ProjectListSchema, type CreateProjectInput, type ProjectCard } from './contracts';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    cache: 'no-store',
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof (data as { error?: unknown } | null)?.error === 'string' ? (data as { error: string }).error : 'Something went wrong';
    throw new ApiError(response.status, message);
  }
  return schema.parse(data);
}

/** The projects this person has, most recent first. */
export const listProjects = (): Promise<ProjectCard[]> => request('/api/projects', ProjectListSchema).then((list) => list.projects);
/** Deletes one of the person's projects. */
export const deleteProject = (projectId: string): Promise<{ deleted: true; cleanupPending: number | null }> => request(`/api/projects/${encodeURIComponent(projectId)}`, z.object({ deleted: z.literal(true), cleanupPending: z.number().int().nonnegative().nullable() }), { method: 'DELETE' });
export const createProject = (input: CreateProjectInput): Promise<ProjectCard> =>
  request('/api/projects', ProjectCardSchema, { method: 'POST', body: JSON.stringify(input) });

export const retryArtifactCleanup = () => request('/api/projects/cleanup', z.object({ cleanupPending: z.number().int().nonnegative().nullable() }), { method: 'POST' });
