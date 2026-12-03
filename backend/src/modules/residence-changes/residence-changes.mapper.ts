import type { ResidenceChange } from '../../generated/prisma/client.js';

export function toResidenceChangeResponse({
  id,
  kind,
  recordId,
  actorId,
  at,
  before,
  after,
  actorName,
}: ResidenceChange & { actorName: string | null }) {
  return {
    id,
    kind,
    recordId,
    actorId,
    actorName,
    at: at.toISOString(),
    before,
    after,
  };
}
