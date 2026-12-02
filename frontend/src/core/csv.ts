/** Xuất bảng ra file CSV mở được bằng Excel (UTF-8 có BOM để giữ dấu tiếng Việt). */

const escapeCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export const toCsv = (rows: string[][]) => rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");

export const downloadCsv = (fileName: string, rows: string[][]) => {
    const blob = new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName.endsWith(".csv") ? fileName : fileName + ".csv";
    link.click();
    URL.revokeObjectURL(url);
};
