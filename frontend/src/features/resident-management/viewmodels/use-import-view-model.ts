import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { type ImportKind, type ImportResult, describeImport } from "../models/residence-import.model";
import type { ResidenceRepository } from "../repositories/residence.repository";
import { residenceKeys } from "../residence.queries";

const MAX_FILE_BYTES = 1_000_000;

/**
 * Nhập từ tệp CSV (UC-22, UC-23): chọn tệp → backend kiểm tra từng dòng (không lưu) → xem lỗi theo dòng →
 * xác nhận thì backend kiểm tra lại và lưu các dòng hợp lệ trong một transaction.
 */
export const useImportViewModel = (kind: ImportKind, repository: ResidenceRepository) => {
    const queryClient = useQueryClient();
    const [isOpen, setOpen] = useState(false);
    const [file, setFile] = useState<{ name: string; csv: string }>();
    const [preview, setPreview] = useState<ImportResult>();
    const [error, setError] = useState<string>();
    const mutation = useMutation({
        mutationFn: ({ csv, dryRun }: { csv: string; dryRun: boolean }) => repository.importCsv(kind, csv, dryRun),
    });
    const reset = () => {
        setFile(undefined);
        setPreview(undefined);
        setError(undefined);
    };

    return {
        isOpen,
        open: () => {
            reset();
            setOpen(true);
        },
        close: () => !mutation.isPending && setOpen(false),
        busy: mutation.isPending,
        fileName: file?.name,
        preview,
        /** Chỉ các dòng lỗi, để người dùng sửa tệp. */
        errorRows: preview?.rows.filter((row) => row.errors.length) ?? [],
        error,
        chooseFile: async (picked: File) => {
            reset();
            if (picked.size > MAX_FILE_BYTES) {
                setError("Tệp tối đa 1 MB. Hãy chia thành nhiều tệp nhỏ hơn.");
                return;
            }
            const csv = await picked.text();
            setFile({ name: picked.name, csv });
            try {
                setPreview(await mutation.mutateAsync({ csv, dryRun: true }));
            } catch (reason) {
                setError(getErrorMessage(reason));
            }
        },
        commit: async () => {
            if (!file || !preview?.valid || mutation.isPending) return;
            try {
                const result = await mutation.mutateAsync({ csv: file.csv, dryRun: false });
                await queryClient.invalidateQueries({ queryKey: residenceKeys.all });
                toast.add({
                    type: "success",
                    title: `Đã nhập ${describeImport(kind, result)}`,
                    description: result.invalid ? `Bỏ qua ${result.invalid} dòng lỗi.` : undefined,
                });
                setOpen(false);
            } catch (reason) {
                setError(getErrorMessage(reason));
            }
        },
    };
};
