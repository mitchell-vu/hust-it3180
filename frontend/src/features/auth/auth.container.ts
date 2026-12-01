import type { AuthRepository } from "./repositories/auth.repository";
import { MockAuthRepository } from "./repositories/mock-auth.repository";
import { BrowserSessionRepository, type SessionRepository } from "./repositories/session.repository";

/**
 * Nơi duy nhất chọn implementation cho các repository của feature auth.
 * Có backend → thay `new MockAuthRepository()` bằng `new ApiAuthRepository(httpClient)`.
 */
export const authRepository: AuthRepository = new MockAuthRepository();
export const sessionRepository: SessionRepository = new BrowserSessionRepository();
