import { ApiAuthRepository } from "./repositories/api-auth.repository";
import type { AuthRepository } from "./repositories/auth.repository";
import { BrowserSessionRepository, type SessionRepository } from "./repositories/session.repository";

/** Nơi duy nhất chọn implementation cho các repository của feature auth. */
export const authRepository: AuthRepository = new ApiAuthRepository();
export const sessionRepository: SessionRepository = new BrowserSessionRepository();
