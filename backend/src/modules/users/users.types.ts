import type { UserRole, UserStatus } from '../../generated/prisma/enums.js';

/** Người dùng đã xác thực: không bao giờ chứa password hash. Được load lại từ DB ở mỗi request. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}
