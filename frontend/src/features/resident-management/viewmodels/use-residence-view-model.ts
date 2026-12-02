import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { usePagination } from "@/core/use-pagination";
import { type ResidenceDefinition, displayField, normalizeSearch, residentDefinition } from "../models/residence-fields";
import { EMPTY_RESIDENCE, type ResidenceDraft, type ResidenceKind, type ResidenceRecord, type ResidenceSnapshot } from "../models/residence.model";
import {
    assertApartmentRemovable,
    assertHouseholdRemovable,
    assertResidentRemovable,
    validateApartment,
    validateHousehold,
    validateResident,
    validateStay,
    validateVehicle,
} from "../models/residence.validation";
import type { ResidenceRepository } from "../repositories/residence.repository";
import { residenceKeys } from "../residence.queries";

/** Kiểm tra sớm ở client (trùng mã, chủ hộ…) trên dữ liệu đang có; backend kiểm tra lại khi lưu. */
const validators = {
    apartments: validateApartment,
    households: validateHousehold,
    residents: validateResident,
    stays: validateStay,
    vehicles: validateVehicle,
};
const removalChecks = {
    apartments: assertApartmentRemovable,
    households: assertHouseholdRemovable,
    residents: assertResidentRemovable,
    stays: undefined,
    vehicles: undefined,
};

const validateDraft = <K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id: string | undefined, data: ResidenceSnapshot) =>
    (validators[kind] as (record: ResidenceRecord<K>, snapshot: ResidenceSnapshot) => void)({ ...draft, id: id ?? "" } as ResidenceRecord<K>, data);

interface SaveVariables {
    kind: ResidenceKind;
    draft: ResidenceDraft<ResidenceKind>;
    id?: string;
}

type Dialog<K extends ResidenceKind> = { type: "edit"; id?: string; draft: ResidenceDraft<K> } | { type: "remove"; record: ResidenceRecord<K> };

const normalizeDraft = <K extends ResidenceKind>(definition: ResidenceDefinition<K>, draft: ResidenceDraft<K>) =>
    Object.fromEntries(
        definition.fields.map(({ key, inputMode, fromInput, visible }) => {
            // Trường bị ẩn (không áp dụng) thì không lưu giá trị cũ.
            const value = visible && !visible(draft) ? "" : String(draft[key] ?? "").trim();
            return [key, fromInput?.(value) ?? (inputMode === "decimal" ? value.replace(",", ".") : value)];
        }),
    ) as ResidenceDraft<K>;

export const useResidenceViewModel = <K extends ResidenceKind>(kind: K, definition: ResidenceDefinition<K>, repository: ResidenceRepository) => {
    const queryClient = useQueryClient();
    const recordsQuery = useQuery({ queryKey: residenceKeys.records(), queryFn: () => repository.list() });
    const data = recordsQuery.data ?? EMPTY_RESIDENCE;

    // Ghi xong thì tải lại cả cụm dân cư (danh sách, mã căn / chủ hộ hiển thị, lịch sử) trước khi đóng hộp thoại.
    const invalidate = () => queryClient.invalidateQueries({ queryKey: residenceKeys.all });
    const saveMutation = useMutation({
        mutationFn: ({ kind, draft, id }: SaveVariables) => repository.save(kind, draft, id),
        onSuccess: invalidate,
    });
    const removeMutation = useMutation({
        mutationFn: ({ kind, id }: { kind: ResidenceKind; id: string }) => repository.remove(kind, id),
        onSuccess: invalidate,
    });

    const [search, setSearch] = useState("");
    const [dialog, setDialog] = useState<Dialog<K> | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [memberDraft, setMemberDraft] = useState<ResidenceDraft<"residents">>();
    const [isMemberOpen, setIsMemberOpen] = useState(false);
    const [memberErrors, setMemberErrors] = useState<Partial<Record<string, string>>>({});
    const busy = saveMutation.isPending || removeMutation.isPending;
    // Đã có dữ liệu mà lần tải lại sau thất bại thì vẫn giữ danh sách cũ, không thay bằng màn lỗi.
    const load = {
        loading: recordsQuery.isPending,
        error: recordsQuery.isError && !recordsQuery.data ? getErrorMessage(recordsQuery.error) : undefined,
    };

    const query = normalizeSearch(search);
    const records = (data[kind] as ResidenceRecord<K>[]).filter((record) =>
        definition.fields.some((field) => normalizeSearch(displayField(field, record, data)).includes(query)),
    );

    const page = usePagination(records);

    const openDialog = (next: Dialog<K>) => {
        setDialog(next);
        setIsDialogOpen(true);
    };

    // Giữ nội dung modal trong lúc animation đóng đang chạy.
    const closeDialog = () => setIsDialogOpen(false);

    const openEdit = (record?: ResidenceRecord<K>) => {
        setErrors({});
        setMemberDraft(undefined);
        setIsMemberOpen(false);
        openDialog({
            type: "edit",
            id: record?.id,
            draft: record
                ? (Object.fromEntries(
                      definition.fields.map(({ key, toInput }) => {
                          const value = String((record as ResidenceDraft<K>)[key] ?? "");
                          return [key, toInput?.(value) ?? value];
                      }),
                  ) as ResidenceDraft<K>)
                : definition.empty,
        });
    };

    const changeField = (field: keyof ResidenceDraft<K> & string, value: string) => {
        setDialog((current) => (current?.type === "edit" ? { ...current, draft: { ...current.draft, [field]: value } } : current));
        setErrors((current) => ({ ...current, [field]: undefined }));
    };

    const commit = async (action: () => Promise<unknown>, success: string) => {
        if (!isDialogOpen || busy) return;
        try {
            await action();
            closeDialog();
            toast.add({ type: "success", title: success });
        } catch (error) {
            if (error instanceof ValidationError) setErrors(error.fieldErrors);
            else toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(error) });
        }
    };

    const startMember = () => {
        if (kind !== "households" || dialog?.type !== "edit" || !dialog.id) return;
        setMemberErrors({});
        setMemberDraft({ ...residentDefinition.empty, householdId: dialog.id });
        setIsMemberOpen(true);
    };

    const saveMember = async () => {
        if (!isDialogOpen || !isMemberOpen || busy || !memberDraft) return;
        try {
            const draft = normalizeDraft(residentDefinition, memberDraft);
            validateDraft("residents", draft, undefined, data);
            await saveMutation.mutateAsync({ kind: "residents", draft });
            setIsMemberOpen(false);
            toast.add({ type: "success", title: "Đã thêm thành viên vào hộ" });
        } catch (error) {
            if (error instanceof ValidationError) {
                setMemberErrors(error.fieldErrors);
                if (error.fieldErrors.householdId) toast.add({ type: "error", title: error.fieldErrors.householdId });
            } else {
                toast.add({ type: "error", title: "Không thêm được thành viên", description: getErrorMessage(error) });
            }
        }
    };

    return {
        data,
        memberDraft,
        isMemberOpen,
        saveMember,
        memberErrors,
        startMember,
        cancelMember: () => setIsMemberOpen(false),
        changeMember: (field: keyof ResidenceDraft<"residents">, value: string) => {
            setMemberDraft((current) => current && { ...current, [field]: value });
            setMemberErrors((current) => ({ ...current, [field]: undefined }));
        },
        search,
        setSearch,
        dialog,
        isDialogOpen,
        errors,
        busy,
        load,
        records,
        pageRecords: page.items,
        pagination: page.pagination,
        retry: () => void recordsQuery.refetch(),
        openEdit,
        openRemove: (record: ResidenceRecord<K>) => openDialog({ type: "remove", record }),
        close: closeDialog,
        changeField,
        save: () => {
            if (dialog?.type !== "edit") return;
            if (isMemberOpen) return;
            const { id } = dialog;
            const draft = normalizeDraft(definition, dialog.draft);
            return commit(async () => {
                validateDraft(kind, draft, id, data);
                await saveMutation.mutateAsync({ kind, draft, id });
            }, `Đã lưu ${definition.singular}`);
        },
        remove: () => {
            if (dialog?.type !== "remove") return;
            const { id } = dialog.record;
            return commit(async () => {
                removalChecks[kind]?.(id, data);
                await removeMutation.mutateAsync({ kind, id });
            }, `Đã xóa ${definition.singular}`);
        },
    };
};
