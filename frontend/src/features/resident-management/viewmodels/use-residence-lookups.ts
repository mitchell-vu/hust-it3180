import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { useDebouncedValue } from "@/core/use-debounced-value";
import type { FieldOption, ResidenceLookup } from "../models/residence-fields";
import { describeHistory } from "../models/residence-history";
import type { ResidenceKind, ResidenceListQuery, ResidenceRecord } from "../models/residence.model";
import type { ResidenceRepository } from "../repositories/residence.repository";
import { residenceKeys } from "../residence.queries";

/** Số lựa chọn tải mỗi lần cho ô tra cứu; gõ để tìm thêm. */
const LOOKUP_PAGE_SIZE = 20;
/** Danh sách con trong hộp thoại (thành viên của hộ, hộ của căn) luôn nhỏ, tải một lần là đủ. */
const RELATED_PAGE_SIZE = 100;

const useResidenceList = <K extends ResidenceKind>(repository: ResidenceRepository, kind: K, query: ResidenceListQuery, enabled = true) =>
    useQuery({ queryKey: residenceKeys.list(kind, query), queryFn: () => repository.list(kind, query), enabled });

interface LookupOptions {
    recordId?: string;
    value: string;
    /** Nhãn của lựa chọn đang chọn (từ hồ sơ đang sửa), hiện ngay mà không cần tải. */
    selectedLabel: string;
}

/**
 * Ô chọn hồ sơ liên kết (căn hộ, hộ khẩu, nhân khẩu): chỉ gọi API khi form đang mở,
 * tìm phía server theo chữ gõ vào thay vì tải toàn bộ danh sách.
 */
export const useResidenceLookup = (lookup: ResidenceLookup, repository: ResidenceRepository, { recordId, value, selectedLabel }: LookupOptions) => {
    const [label, setLabel] = useState(selectedLabel);
    const [input, setInput] = useState(selectedLabel);
    // Ô đang hiện đúng nhãn đã chọn thì coi như chưa gõ gì: mở ra thấy toàn bộ lựa chọn, không chỉ đúng mục đó.
    const search = useDebouncedValue(input === label ? "" : input.trim());
    const filter = lookup.filter ? lookup.filter(recordId) : {};
    const query: ResidenceListQuery = { ...filter, search, page: 1, pageSize: LOOKUP_PAGE_SIZE };
    const result = useResidenceList(repository, lookup.source, query, filter !== null);

    const options: FieldOption[] = (result.data?.items ?? []).map((record) => ({
        id: record.id,
        label: (lookup.label as (record: ResidenceRecord<typeof lookup.source>) => string)(record),
    }));
    // Lựa chọn hiện tại có thể không nằm trong trang kết quả: vẫn giữ để ô hiện đúng nhãn.
    if (value && !options.some((option) => option.id === value)) options.unshift({ id: value, label });

    return {
        input,
        options,
        loading: result.isFetching,
        error: result.isError ? getErrorMessage(result.error) : undefined,
        hint: filter === null || (result.data && !result.data.total && !search) ? lookup.emptyHint : undefined,
        setInput,
        select: (option: FieldOption | undefined) => {
            setLabel(option?.label ?? "");
            setInput(option?.label ?? "");
        },
    };
};

/** Thành viên của một hộ (hộp thoại sửa hộ khẩu). */
export const useHouseholdMembers = (repository: ResidenceRepository, householdId: string) => {
    const result = useResidenceList(repository, "residents", { householdId, page: 1, pageSize: RELATED_PAGE_SIZE });
    return { members: result.data?.items ?? [], loading: result.isPending, error: result.isError ? getErrorMessage(result.error) : undefined };
};

/** Hộ khẩu đang ở một căn hộ (hộp thoại sửa căn hộ). */
export const useApartmentHouseholds = (repository: ResidenceRepository, apartmentId: string) => {
    const result = useResidenceList(repository, "households", { apartmentId, page: 1, pageSize: RELATED_PAGE_SIZE });
    return { households: result.data?.items ?? [], loading: result.isPending, error: result.isError ? getErrorMessage(result.error) : undefined };
};

/** Lịch sử thay đổi của một hồ sơ, kèm mô tả từng thay đổi. */
export const useResidenceHistory = (repository: ResidenceRepository, kind: ResidenceKind, recordId: string) => {
    const result = useQuery({ queryKey: residenceKeys.history(kind, recordId), queryFn: () => repository.history(kind, recordId) });
    return {
        history: describeHistory(result.data ?? []),
        loading: result.isPending,
        error: result.isError ? getErrorMessage(result.error) : undefined,
    };
};
