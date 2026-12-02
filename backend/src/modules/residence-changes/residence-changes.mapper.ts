import type { ResidenceChange } from '../../generated/prisma/client.js';

export function toResidenceChangeResponse({
  id,
  kind,
  recordId,
  actorId,
  at,
  before,
  after,
}: ResidenceChange) {
  return { id, kind, recordId, actorId, at: at.toISOString(), before, after };
}
