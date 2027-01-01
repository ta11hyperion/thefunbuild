// Turns a database outage into a friendly 503. Authorization, validation and not-found responses
// are produced before or outside this path and are not changed. Other errors are rethrown, so
// Next.js still reports them as 500s.
//
// Only the error code is logged. Messages, SQL text and connection details are never logged here.

const UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', 'EPIPE', 'EHOSTUNREACH', 'ENETUNREACH']);
// SQLSTATE classes: 08 connection exception, 57P01-57P03 server shutdown or starting up, 53300 too many connections.
const UNAVAILABLE_SQLSTATE = /^(08|57P0[123]|53300)/;
const TIMEOUT_MESSAGES = [/timeout exceeded when trying to connect/i, /query read timeout/i, /canceling statement due to statement timeout/i];

export const UNAVAILABLE_MESSAGE = "We're having trouble connecting right now. Please try again in a moment.";

// Raised when the session lookup fails for a reason other than an invalid session. It is not
// authorization: callers must not treat it as signed out.
export class ServiceUnavailable extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ServiceUnavailable';
  }
}

type Link = { code?: unknown; message?: unknown; cause?: unknown };

// Walks the error and its causes (drizzle wraps driver errors) for a connection or timeout signal.
function outageSignal(error: unknown): string | null {
  if (error instanceof ServiceUnavailable) {
    return 'session-lookup';
  }
  let current = error as Link | undefined;
  for (let depth = 0; depth < 4 && current; depth++) {
    if (typeof current.code === 'string') {
      if (UNAVAILABLE_CODES.has(current.code) || UNAVAILABLE_SQLSTATE.test(current.code)) {
        return current.code;
      }
    }
    if (typeof current.message === 'string' && TIMEOUT_MESSAGES.some((pattern) => pattern.test(current!.message as string))) {
      return 'timeout';
    }
    current = current.cause as Link | undefined;
  }
  return null;
}

export function isDatabaseUnavailable(error: unknown): boolean {
  return outageSignal(error) !== null;
}

export function unavailableResponse(): Response {
  return Response.json({ error: UNAVAILABLE_MESSAGE }, { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '10' } });
}

// Wraps a route handler. Use it on every route that reads or writes the database.
export function guardDatabase<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      const signal = outageSignal(error);
      if (signal === null) {
        throw error;
      }
      console.error('Database unavailable', { signal });
      return unavailableResponse();
    }
  };
}
