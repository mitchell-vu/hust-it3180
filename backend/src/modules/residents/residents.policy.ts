import { Policy } from '@nestjs/authorization';
import { hasPermission } from '../authorization/permissions.js';
import type { AuthUser } from '../users/users.types.js';

@Policy()
export class ResidentPolicy {
  read(user: AuthUser | null) {
    return hasPermission(user, 'residents.manage');
  }

  manage(user: AuthUser | null) {
    return hasPermission(user, 'residents.manage');
  }
}
