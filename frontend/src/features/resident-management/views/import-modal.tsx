import { useRef } from "react";
import { Upload01 } from "@untitledui/icons";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import { IMPORT_DEFINITIONS, type ImportKind, describeImport } from "../models/residence-import.model";
import type { useImportViewModel } from "../viewmodels/use-import-view-model";

const MAX_LISTED_ERRORS = 50;

/** Hộp thoại nhập căn hộ / hộ khẩu từ tệp CSV, xem lỗi theo dòng trước khi lưu (UC-22, UC-23). */
export const ImportModal = ({ kind, vm }: { kind: ImportKind; vm: ReturnType<typeof useImportViewModel> }) => {
    const fileRef = useRef<HTMLInputElement>(null);
    const definition = IMPORT_DEFINITIONS[kind];
    const { preview } = vm;

    return (
        <AppModal
            isOpen={vm.isOpen}
            onClose={vm.close}
            isBusy={vm.busy}
            icon={Upload01}
            size="md"
            scrollBody
            title={definition.title}
            description={definition.rule}
            footer={
                <>
                    <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                        Hủy
                    </Button>
                    <Button onPress={vm.commit} isLoading={vm.busy && !!preview} isDisabled={!preview?.valid}>
                        {preview?.valid ? `Nhập ${describeImport(kind, preview)}` : "Nhập"}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-2 rounded-lg bg-secondary p-3 text-sm text-secondary">
                <span>
                    Các cột: <span className="font-medium text-primary">{definition.columns}</span>.{" "}
                    <a href={definition.sample} download className="font-semibold text-brand-secondary hover:underline">
                        Tải tệp mẫu
                    </a>
                </span>
                <div className="flex flex-wrap items-center gap-3">
                    <Button size="sm" color="secondary" iconLeading={Upload01} onPress={() => fileRef.current?.click()} isDisabled={vm.busy}>
                        {vm.fileName ? "Chọn tệp khác" : "Chọn tệp CSV"}
                    </Button>
                    {vm.fileName && <span className="truncate text-tertiary">{vm.fileName}</span>}
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".csv,text/csv,text/plain"
                        className="hidden"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void vm.chooseFile(file);
                            event.target.value = "";
                        }}
                    />
                </div>
            </div>
            {vm.busy && !preview && <p className="text-sm text-tertiary">Đang kiểm tra tệp…</p>}
            {vm.error && <p className="text-sm text-error-primary">{vm.error}</p>}
            {preview && (
                <section className="flex flex-col gap-2 text-sm">
                    <p className="text-secondary">
                        {preview.total} dòng: <span className="font-medium text-success-primary">{preview.valid} hợp lệ</span>
                        {preview.invalid > 0 && (
                            <>
                                , <span className="font-medium text-error-primary">{preview.invalid} lỗi</span> (sẽ bỏ qua)
                            </>
                        )}
                        .
                    </p>
                    {vm.errorRows.length > 0 && (
                        <ul className="flex flex-col divide-y divide-secondary rounded-lg border border-secondary">
                            {vm.errorRows.slice(0, MAX_LISTED_ERRORS).map((row) => (
                                <li key={row.line} className="px-3 py-2">
                                    <span className="font-medium text-primary">
                                        Dòng {row.line}
                                        {row.key && ` · ${row.key}`}
                                        {row.label && ` · ${row.label}`}
                                    </span>
                                    <ul className="mt-0.5 list-disc pl-5 text-error-primary">
                                        {row.errors.map((message) => (
                                            <li key={message}>{message}</li>
                                        ))}
                                    </ul>
                                </li>
                            ))}
                            {vm.errorRows.length > MAX_LISTED_ERRORS && (
                                <li className="px-3 py-2 text-tertiary">… và {vm.errorRows.length - MAX_LISTED_ERRORS} dòng lỗi khác.</li>
                            )}
                        </ul>
                    )}
                </section>
            )}
        </AppModal>
    );
};
