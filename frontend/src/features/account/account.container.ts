import type { AccountRepository } from "./repositories/account.repository";
import { ApiAccountRepository } from "./repositories/api-account.repository";

export const accountRepository: AccountRepository = new ApiAccountRepository();
