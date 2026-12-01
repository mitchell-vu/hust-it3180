import type { ComponentProps, ReactNode } from "react";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import type { ResidenceDefinition } from "../models/residence-fields";
import type { ResidenceKind } from "../models/residence.model";
import { ResidenceForm } from "./residence-form";

type ResidenceEditorModalProps<K extends ResidenceKind> = ComponentProps<typeof ResidenceForm<K>> & {
    icon: ComponentProps<typeof AppModal>["icon"];
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    children?: ReactNode;
    definition: ResidenceDefinition<K>;
};

export const ResidenceEditorModal = <K extends ResidenceKind>({ icon, isOpen, onClose, onSave, children, ...form }: ResidenceEditorModalProps<K>) => (
    <AppModal
        isOpen={isOpen}
        onClose={onClose}
        icon={icon}
        title={`${form.recordId ? "Sửa" : "Thêm"} ${form.definition.singular}`}
        size="md"
        scrollBody
        isBusy={form.busy}
        onSubmit={onSave}
        footer={
            <>
                <Button color="secondary" onPress={onClose} isDisabled={form.busy}>
                    Hủy
                </Button>
                <Button type="submit" isLoading={form.busy} showTextWhileLoading>
                    Lưu
                </Button>
            </>
        }
    >
        <ResidenceForm {...form} />
        {children}
    </AppModal>
);
