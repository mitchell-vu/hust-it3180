import { Injectable } from '@nestjs/common';
import { paginate } from '../../common/pagination/pagination.js';
import { toResidenceChangeResponse } from './residence-changes.mapper.js';
import { ResidenceChangesRepository } from './residence-changes.repository.js';
import type { ListResidenceChanges } from './residence-changes.schemas.js';

@Injectable()
export class ResidenceChangesService {
  constructor(private readonly changes: ResidenceChangesRepository) {}

  async list(query: ListResidenceChanges) {
    const { items, total } = await this.changes.list(query);
    return paginate(items.map(toResidenceChangeResponse), total, query);
  }
}
