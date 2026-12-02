import { ApiUserRepository } from "./repositories/api-user.repository";
import type { UserRepository } from "./repositories/user.repository";

export const userRepository: UserRepository = new ApiUserRepository();
