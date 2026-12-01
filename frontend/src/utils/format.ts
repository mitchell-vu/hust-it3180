const dateFormatter = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

/** "2025-09-01T08:00:00Z" → "01/09/2025" */
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));

/** Chữ viết tắt cho avatar: "Trần Thị Thu" → "TT" (chữ đầu của họ và tên). */
export const getInitials = (name: string) => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "?";
    const first = words[0][0];
    const last = words.length > 1 ? words[words.length - 1][0] : "";
    return (first + last).toUpperCase();
};
