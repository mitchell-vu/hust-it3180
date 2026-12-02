import { Policy } from '@nestjs/authorization';
import { hasPermission } from '../authorization/permissions.js';
import type { AuthUser } from '../users/users.types.js';

/** Hộ khẩu, nhân khẩu, tạm trú / tạm vắng và lịch sử thay đổi: chỉ ai có `residents.manage`. */
@Policy()
export class ResidencePolicy {
  read(user: AuthUser | null) {
    return hasPermission(user, 'residents.manage');
  }

  manage(user: AuthUser | null) {
    return hasPermission(user, 'residents.manage');
  }
}
