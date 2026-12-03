/**
 * Đọc CSV (RFC 4180): ô trong ngoặc kép có thể chứa dấu phân cách, xuống dòng và "" (ngoặc kép).
 * Tự nhận dấu phân cách "," hoặc ";" (Excel bản tiếng Việt hay lưu bằng ";") theo dòng tiêu đề; bỏ BOM ở đầu tệp.
 * Trả về các dòng kèm số dòng trong tệp (bắt đầu từ 1) để báo lỗi đúng chỗ; bỏ dòng trống.
 */
export interface CsvLine {
  line: number;
  cells: string[];
}

export const parseCsv = (input: string): CsvLine[] => {
  const text = input.replace(/^﻿/, '');
  const header = text.slice(0, text.search(/\r?\n|$/));
  const delimiter =
    (header.match(/;/g)?.length ?? 0) > (header.match(/,/g)?.length ?? 0)
      ? ';'
      : ',';
  const rows: CsvLine[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowStart = 1;
  const endRow = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim() !== ''))
      rows.push({ line: rowStart, cells: cells.map((value) => value.trim()) });
    cells = [];
    cell = '';
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else {
        if (char === '\n') line++;
        cell += char;
      }
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      cells.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      endRow();
      line++;
      rowStart = line;
    } else cell += char;
  }
  if (cell !== '' || cells.length) endRow();
  return rows;
};

/** Bỏ dấu tiếng Việt, viết thường, gộp ký tự lạ thành "_": "Mã căn" → "ma_can". */
export const toKey = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
