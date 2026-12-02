import { Policy } from '@nestjs/authorization';
import { hasPermission } from '../authorization/permissions.js';
import type { AuthUser } from './users.types.js';

/** Quản trị tài khoản thành viên BQT: chỉ ai có `accounts.manage` (admin). */
@Policy()
export class UserPolicy {
  manage(user: AuthUser | null) {
    return hasPermission(user, 'accounts.manage');
  }
}
