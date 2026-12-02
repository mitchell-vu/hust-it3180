import { Policy } from '@nestjs/authorization';
import { hasPermission } from '../authorization/permissions.js';
import type { AuthUser } from '../users/users.types.js';

/** Khoản thu, lập đợt, thu tiền, huỷ giao dịch: ai có `fees.manage` (kế toán, admin). */
@Policy()
export class FeePolicy {
  manage(user: AuthUser | null) {
    return hasPermission(user, 'fees.manage');
  }
}
