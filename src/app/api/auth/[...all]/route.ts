import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/server/auth';
import { protectAuthRequest } from '@/server/auth/limits';
import { guardDatabase } from '@/server/http/outage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Built per request so that configuration errors surface as responses, not import failures.
export const GET = guardDatabase(async (request: Request) => toNextJsHandler(getAuth()).GET(request));

export const POST = guardDatabase(async (request: Request) =>
  protectAuthRequest(request, (forwarded) => toNextJsHandler(getAuth()).POST(forwarded)),
);
