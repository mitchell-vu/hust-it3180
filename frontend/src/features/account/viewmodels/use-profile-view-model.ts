import { useCallback, useEffect, useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { useAuthSession } from "@/features/auth";
import { accountRepository } from "../account.container";
import type { Profile, ProfileField } from "../models/account.model";
import { assertValidProfile } from "../models/account.validation";

/** Xem / sửa thông tin cá nhân của người đang đăng nhập. */
export const useProfileViewModel = () => {
    const { user, updateUser } = useAuthSession();
    const userId = user!.id; // màn này nằm sau RequireAuth nên luôn có user

    const [profile, setProfile] = useState<Profile>();
    const [loadError, setLoadError] = useState<string>();
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");

    const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProfileField, string>>>({});
    const [isSaving, setIsSaving] = useState(false);

    const fillForm = useCallback((p: Profile) => {
        setProfile(p);
        setName(p.name);
        setPhone(p.phone);
    }, []);

    useEffect(() => {
        let cancelled = false;
        accountRepository
            .getProfile(userId)
            .then((p) => !cancelled && fillForm(p))
            .catch((error) => !cancelled && setLoadError(getErrorMessage(error)));
        return () => {
            cancelled = true;
        };
    }, [userId, fillForm]);

    const retry = async () => {
        setLoadError(undefined);
        try {
            fillForm(await accountRepository.getProfile(userId));
        } catch (error) {
            setLoadError(getErrorMessage(error));
        }
    };

    const updateField = (field: ProfileField, setter: (v: string) => void) => (value: string) => {
        setter(value);
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const isDirty = !!profile && (name !== profile.name || phone !== profile.phone);

    return {
        profile,
        isLoading: !profile && !loadError,
        loadError,
        retry,
        name,
        phone,
        fieldErrors,
        isSaving,
        isDirty,

        setName: updateField("name", setName),
        setPhone: updateField("phone", setPhone),

        reset: () => {
            if (profile) fillForm(profile);
            setFieldErrors({});
        },

        save: async () => {
            setFieldErrors({});
            setIsSaving(true);
            try {
                const input = { name, phone };
                assertValidProfile(input);
                const saved = await accountRepository.updateProfile(userId, input);
                fillForm(saved);
                updateUser({ ...user!, name: saved.name });
                toast.add({ type: "success", title: "Đã lưu thông tin cá nhân" });
            } catch (error) {
                if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
                else toast.add({ type: "error", title: "Không lưu được thông tin", description: getErrorMessage(error) });
            } finally {
                setIsSaving(false);
            }
        },
    };
};

export type ProfileViewModel = ReturnType<typeof useProfileViewModel>;
