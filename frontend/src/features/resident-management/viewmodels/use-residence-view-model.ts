import { useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { useDebouncedValue } from "@/core/use-debounced-value";
import { useServerPagination } from "@/core/use-pagination";
import { type ResidenceDefinition, displayField, residentDefinition } from "../models/residence-fields";
import type { ResidenceDraft, ResidenceKind, ResidenceListQuery, ResidenceRecord } from "../models/residence.model";
import { validateApartment, validateHousehold, validateResident, validateStay, validateVehicle } from "../models/residence.validation";
import type { ResidenceRepository } from "../repositories/residence.repository";
import { residenceKeys } from "../residence.queries";

/** Kiểm tra sớm ở client (bắt buộc, định dạng); ràng buộc cần dữ liệu khác do backend kiểm tra khi lưu / xoá. */
const validators: { [K in ResidenceKind]: (draft: ResidenceDraft<K>) => void } = {
    apartments: validateApartment,
    households: validateHousehold,
    residents: validateResident,
    stays: validateStay,
    vehicles: validateVehicle,
};

const validateDraft = <K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>) => (validators[kind] as (draft: ResidenceDraft<K>) => void)(draft);

interface SaveVariables {
    kind: ResidenceKind;
    draft: ResidenceDraft<ResidenceKind>;
    id?: string;
}

/** Nhãn đang chọn của các ô tra cứu (mã căn, tên chủ hộ…), để hiện ngay khi mở form mà không phải tải lại. */
export type LookupLabels = Partial<Record<string, string>>;

/** `session` tăng mỗi lần mở hộp thoại để form dựng lại từ đầu (ô tra cứu không giữ chữ gõ của lần trước). */
type Dialog<K extends ResidenceKind> =
    | { type: "edit"; session: number; record?: ResidenceRecord<K>; draft: ResidenceDraft<K>; labels: LookupLabels }
    | { type: "remove"; session: number; record: ResidenceRecord<K> };

type WithoutSession<D> = D extends unknown ? Omit<D, "session"> : never;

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
    const [search, setSearchText] = useState("");
    const paging = useServerPagination();
    const searchTerm = useDebouncedValue(search.trim());
    // Trang chỉ gọi đúng API của loại hồ sơ đang xem, một trang mỗi lần; tìm kiếm và phân trang do backend làm.
    const listQuery: ResidenceListQuery = { search: searchTerm, page: paging.page, pageSize: paging.pageSize };
    const recordsQuery = useQuery({
        queryKey: residenceKeys.list(kind, listQuery),
        queryFn: () => repository.list(kind, listQuery),
        // Giữ trang đang xem trong lúc tải trang / kết quả tìm kiếm mới, tránh bảng nháy về skeleton.
        placeholderData: keepPreviousData,
    });
    const pagination = paging.toPagination(recordsQuery.data);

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

    const sessionRef = useRef(0);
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

    const openDialog = (next: WithoutSession<Dialog<K>>) => {
        setDialog({ ...next, session: ++sessionRef.current } as Dialog<K>);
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
            record,
            labels: record
                ? Object.fromEntries(definition.fields.filter((field) => field.lookup).map((field) => [field.key, displayField(field, record)]))
                : {},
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
        if (kind !== "households" || dialog?.type !== "edit" || !dialog.record) return;
        setMemberErrors({});
        setMemberDraft({ ...residentDefinition.empty, householdId: dialog.record.id });
        setIsMemberOpen(true);
    };

    const saveMember = async () => {
        if (!isDialogOpen || !isMemberOpen || busy || !memberDraft) return;
        try {
            const draft = normalizeDraft(residentDefinition, memberDraft);
            validateDraft("residents", draft);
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
        memberDraft,
        memberLabels: dialog?.type === "edit" && dialog.record ? { householdId: definition.name(dialog.record) } : {},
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
        setSearch: (value: string) => {
            setSearchText(value);
            paging.reset();
        },
        dialog,
        isDialogOpen,
        errors,
        busy,
        load,
        total: recordsQuery.data?.total ?? 0,
        records: recordsQuery.data?.items ?? [],
        isFetching: recordsQuery.isFetching,
        pagination,
        retry: () => void recordsQuery.refetch(),
        openEdit,
        openRemove: (record: ResidenceRecord<K>) => openDialog({ type: "remove", record }),
        close: closeDialog,
        changeField,
        save: () => {
            if (dialog?.type !== "edit") return;
            if (isMemberOpen) return;
            const id = dialog.record?.id;
            const draft = normalizeDraft(definition, dialog.draft);
            return commit(async () => {
                validateDraft(kind, draft);
                await saveMutation.mutateAsync({ kind, draft, id });
            }, `Đã lưu ${definition.singular}`);
        },
        remove: () => {
            if (dialog?.type !== "remove") return;
            const { id } = dialog.record;
            // Còn liên kết (căn có hộ khẩu, hộ có nhân khẩu…) thì backend từ chối kèm lý do, hiện bằng toast.
            return commit(async () => {
                await removeMutation.mutateAsync({ kind, id });
            }, `Đã xóa ${definition.singular}`);
        },
    };
};
