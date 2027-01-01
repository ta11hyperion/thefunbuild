// Client identification for authentication rate limits.
//
// On Vercel, x-vercel-forwarded-for carries the requester's public IP (Vercel's request headers
// reference: it is identical to x-forwarded-for, and is set by the platform). Only that header is
// read. A value with more than one address, or anything that is not an IP, is treated as unknown.
// The leftmost entry of x-forwarded-for is never trusted, because a client can write it.
//
// When the IP is unknown, the IP-level limit is skipped. It is never replaced by one shared bucket,
// so one unidentified client cannot lock out everyone. Account-level limits still apply.
import { isIP } from 'node:net';

export const CLIENT_IP_HEADER = 'x-vercel-forwarded-for';

export function clientIpFromHeaders(headers: Headers): string | null {
  const value = headers.get(CLIENT_IP_HEADER)?.trim();
  if (!value || value.includes(',')) {
    return null;
  }
  return isIP(value) ? value.toLowerCase() : null;
}
