import { MockUserRepository } from "./repositories/mock-user.repository";
import type { UserRepository } from "./repositories/user.repository";

/** Có backend → thay bằng `new ApiUserRepository(httpClient)`. */
export const userRepository: UserRepository = new MockUserRepository();
