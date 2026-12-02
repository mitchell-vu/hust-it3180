import { Policy } from '@nestjs/authorization';
import { hasPermission } from '../authorization/permissions.js';
import type { AuthUser } from '../users/users.types.js';

/** Thống kê, báo cáo: ai có `reports.view` (cả ba vai trò). */
@Policy()
export class ReportPolicy {
  view(user: AuthUser | null) {
    return hasPermission(user, 'reports.view');
  }
}
