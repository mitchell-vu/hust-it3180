import { Injectable } from '@nestjs/common';
import { toSkipTake } from '../../common/pagination/pagination.js';
import type { Prisma, ResidenceKind } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ListResidenceChanges } from './residence-changes.schemas.js';

interface ChangeData {
  kind: ResidenceKind;
  recordId: string;
  actorId: string;
  before?: Prisma.InputJsonObject;
  after?: Prisma.InputJsonObject;
}

export function recordResidenceChange(
  tx: Prisma.TransactionClient,
  data: ChangeData,
) {
  return tx.residenceChange.create({ data });
}

@Injectable()
export class ResidenceChangesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListResidenceChanges) {
    const where = { kind: query.kind, recordId: query.recordId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.residenceChange.findMany({
        where,
        orderBy: [{ at: 'desc' }, { id: 'desc' }],
        ...toSkipTake(query),
      }),
      this.prisma.residenceChange.count({ where }),
    ]);
    return { items, total };
  }
}
