import { assertNoErrors, emailError, maxLengthError, optionalPhoneError, requiredError } from "@/core/validation";
import { newPasswordError } from "@/features/auth";
import type { CreateUserField, CreateUserInput, UpdateUserField, UpdateUserInput } from "./user.model";

export const assertValidNewUser = ({ name, email, phone, password }: CreateUserInput) =>
    assertNoErrors<CreateUserField>({
        name: requiredError(name, "họ tên") ?? maxLengthError(name, 100, "Họ tên"),
        email: emailError(email),
        phone: optionalPhoneError(phone),
        password: newPasswordError(password),
    });

export const assertValidUserUpdate = ({ name, email, phone }: UpdateUserInput) =>
    assertNoErrors<UpdateUserField>({
        name: requiredError(name, "họ tên") ?? maxLengthError(name, 100, "Họ tên"),
        email: emailError(email),
        phone: optionalPhoneError(phone),
    });

export const assertValidTemporaryPassword = (password: string) => assertNoErrors<"password">({ password: newPasswordError(password) });

/** Mật khẩu tạm ngẫu nhiên 10 ký tự, luôn có chữ hoa, chữ thường, số và ký tự đặc biệt. */
export const generateTemporaryPassword = () => {
    const groups = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "@#$%&*!"];
    const all = groups.join("");
    const random = (max: number) => crypto.getRandomValues(new Uint32Array(1))[0] % max;
    const pick = (chars: string) => chars[random(chars.length)];

    const chars = [...groups.map(pick), ...Array.from({ length: 6 }, () => pick(all))];
    for (let i = chars.length - 1; i > 0; i--) {
        const j = random(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join("");
};
