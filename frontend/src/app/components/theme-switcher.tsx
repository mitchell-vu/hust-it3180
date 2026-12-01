import { Monitor01, Moon01, Sun } from "@untitledui/icons";
import type { Key } from "react-aria-components";
import { ButtonGroup, ButtonGroupItem } from "@/components/untitledui/base/button-group/button-group";
import { Tooltip } from "@/components/untitledui/base/tooltip/tooltip";
import { useTheme } from "@/providers/theme-provider";

const THEMES = [
    { id: "light", label: "Sáng", icon: Sun },
    { id: "dark", label: "Tối", icon: Moon01 },
    { id: "system", label: "Theo hệ thống", icon: Monitor01 },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

/** Chuyển giao diện sáng / tối / theo hệ thống, dựng từ ButtonGroup của UntitledUI. */
export const ThemeSwitcher = () => {
    const { theme, setTheme } = useTheme();

    return (
        <ButtonGroup
            aria-label="Giao diện"
            size="sm"
            className="w-full"
            disallowEmptySelection
            selectedKeys={[theme]}
            onSelectionChange={(keys: Set<Key>) => {
                const [next] = keys;
                if (next) setTheme(next as ThemeId);
            }}
        >
            {THEMES.map(({ id, label, icon }) => (
                <Tooltip key={id} title={label} placement="top">
                    <ButtonGroupItem id={id} aria-label={label} iconLeading={icon} className="flex-1 justify-center" />
                </Tooltip>
            ))}
        </ButtonGroup>
    );
};
