import type { AccountRepository } from "./repositories/account.repository";
import { MockAccountRepository } from "./repositories/mock-account.repository";

/** Có backend → thay bằng `new ApiAccountRepository(httpClient)`. */
export const accountRepository: AccountRepository = new MockAccountRepository();
