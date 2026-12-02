import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { useAuthSession } from "@/features/auth";
import { accountRepository } from "../account.container";
import { accountKeys } from "../account.queries";
import type { ProfileField, UpdateProfileInput } from "../models/account.model";
import { assertValidProfile } from "../models/account.validation";

/** Xem / sửa thông tin cá nhân của người đang đăng nhập. */
export const useProfileViewModel = () => {
    const { user, updateUser } = useAuthSession();

    const queryClient = useQueryClient();
    const profileQuery = useQuery({ queryKey: accountKeys.profile(), queryFn: () => accountRepository.getProfile() });
    const profile = profileQuery.data;
    const saveMutation = useMutation({
        mutationFn: (input: UpdateProfileInput) => accountRepository.updateProfile(input),
        onSuccess: (saved) => queryClient.setQueryData(accountKeys.profile(), saved),
    });

    // Form = hồ sơ từ server, đè lên bởi những gì người dùng đang sửa (chưa lưu). Lưu xong / huỷ thì bỏ phần sửa.
    const [edits, setEdits] = useState<Partial<UpdateProfileInput>>({});
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProfileField, string>>>({});
    const name = edits.name ?? profile?.name ?? "";
    const phone = edits.phone ?? profile?.phone ?? "";

    const updateField = (field: ProfileField) => (value: string) => {
        setEdits((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const isDirty = !!profile && (name !== profile.name || phone !== profile.phone);

    return {
        profile,
        isLoading: profileQuery.isPending,
        loadError: profileQuery.isError ? getErrorMessage(profileQuery.error) : undefined,
        retry: () => void profileQuery.refetch(),
        name,
        phone,
        fieldErrors,
        isSaving: saveMutation.isPending,
        isDirty,

        setName: updateField("name"),
        setPhone: updateField("phone"),

        reset: () => {
            setEdits({});
            setFieldErrors({});
        },

        save: async () => {
            setFieldErrors({});
            try {
                const input = { name, phone };
                assertValidProfile(input);
                const saved = await saveMutation.mutateAsync(input);
                setEdits({});
                // màn này nằm sau RequireAuth nên luôn có user
                updateUser({ ...user!, name: saved.name });
                toast.add({ type: "success", title: "Đã lưu thông tin cá nhân" });
            } catch (error) {
                if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
                else toast.add({ type: "error", title: "Không lưu được thông tin", description: getErrorMessage(error) });
            }
        },
    };
};

export type ProfileViewModel = ReturnType<typeof useProfileViewModel>;
