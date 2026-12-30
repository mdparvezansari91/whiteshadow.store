import "server-only";

import { timingSafeEqual } from "node:crypto";

export function isAuthorizedAdmin(request: Request): boolean {
  const expected = process.env.ADMIN_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");

  if (!expected || !supplied) return false;

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);

  return expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer);
}
