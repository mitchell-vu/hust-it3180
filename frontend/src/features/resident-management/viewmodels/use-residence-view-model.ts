import { useEffect, useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { type ResidenceDefinition, displayField, normalizeSearch } from "../models/residence-fields";
import { EMPTY_RESIDENCE, type ResidenceDraft, type ResidenceKind, type ResidenceRecord } from "../models/residence.model";
import type { ResidenceRepository } from "../repositories/residence.repository";

type Dialog<K extends ResidenceKind> = { type: "edit"; id?: string; draft: ResidenceDraft<K> } | { type: "remove"; record: ResidenceRecord<K> };

export const useResidenceViewModel = <K extends ResidenceKind>(kind: K, definition: ResidenceDefinition<K>, repository: ResidenceRepository) => {
    const [data, setData] = useState(EMPTY_RESIDENCE);
    const [search, setSearch] = useState("");
    const [dialog, setDialog] = useState<Dialog<K> | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [busy, setBusy] = useState(false);
    const [load, setLoad] = useState<{ loading: boolean; error?: string }>({ loading: true });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        repository.list().then(
            (snapshot) => {
                if (!active) return;
                setData(snapshot);
                setLoad({ loading: false });
            },
            (error: unknown) => {
                if (active) setLoad({ loading: false, error: getErrorMessage(error) });
            },
        );
        return () => {
            active = false;
        };
    }, [attempt, repository]);

    const query = normalizeSearch(search);
    const records = (data[kind] as ResidenceRecord<K>[]).filter((record) =>
        definition.fields.some((field) => normalizeSearch(displayField(field, record, data)).includes(query)),
    );

    const openDialog = (next: Dialog<K>) => {
        setDialog(next);
        setIsDialogOpen(true);
    };

    // Giữ nội dung modal trong lúc animation đóng đang chạy.
    const closeDialog = () => setIsDialogOpen(false);

    const openEdit = (record?: ResidenceRecord<K>) => {
        setErrors({});
        openDialog({
            type: "edit",
            id: record?.id,
            draft: record
                ? (Object.fromEntries(
                      definition.fields.map(({ key, toInput }) => {
                          const value = String((record as ResidenceDraft<K>)[key]);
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

    const commit = async (action: () => ReturnType<ResidenceRepository["list"]>, success: string) => {
        if (!isDialogOpen || busy) return;
        setBusy(true);
        try {
            setData(await action());
            closeDialog();
            toast.add({ type: "success", title: success });
        } catch (error) {
            if (error instanceof ValidationError) setErrors(error.fieldErrors);
            else toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(error) });
        } finally {
            setBusy(false);
        }
    };

    return {
        data,
        search,
        setSearch,
        dialog,
        isDialogOpen,
        errors,
        busy,
        load,
        records,
        retry: () => {
            setLoad({ loading: true });
            setAttempt((current) => current + 1);
        },
        openEdit,
        openRemove: (record: ResidenceRecord<K>) => openDialog({ type: "remove", record }),
        close: closeDialog,
        changeField,
        save: () => {
            if (dialog?.type !== "edit") return;
            const draft = Object.fromEntries(
                definition.fields.map(({ key, inputMode, fromInput }) => {
                    const value = String(dialog.draft[key]).trim();
                    return [key, fromInput?.(value) ?? (inputMode === "decimal" ? value.replace(",", ".") : value)];
                }),
            ) as ResidenceDraft<K>;
            return commit(() => repository.save(kind, draft, dialog.id), `Đã lưu ${definition.singular}`);
        },
        remove: () => {
            if (dialog?.type !== "remove") return;
            const { id } = dialog.record;
            return commit(() => repository.remove(kind, id), `Đã xóa ${definition.singular}`);
        },
    };
};
