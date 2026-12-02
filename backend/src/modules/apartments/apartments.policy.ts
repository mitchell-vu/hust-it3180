import { Policy } from '@nestjs/authorization';
import {
  hasAnyPermission,
  hasPermission,
} from '../authorization/permissions.js';
import type { AuthUser } from '../users/users.types.js';

@Policy()
export class ApartmentPolicy {
  /** Quản lý dân cư quản lý căn hộ; kế toán cần xem căn hộ (diện tích, chủ sở hữu) để thu phí. */
  read(user: AuthUser | null) {
    return hasAnyPermission(user, 'residents.manage', 'fees.manage');
  }

  manage(user: AuthUser | null) {
    return hasPermission(user, 'residents.manage');
  }
}
