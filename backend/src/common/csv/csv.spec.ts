import { parseCsv, toKey } from './csv.js';

describe('parseCsv', () => {
  it('reads quoted cells, escaped quotes, CRLF and skips blank lines', () => {
    const text =
      '﻿ma_can,chu_so_huu\r\nA-1,"Nguyễn ""An"", Hà Nội"\r\n\r\nA-2,"dòng\nhai"\nA-3,';
    expect(parseCsv(text)).toEqual([
      { line: 1, cells: ['ma_can', 'chu_so_huu'] },
      { line: 2, cells: ['A-1', 'Nguyễn "An", Hà Nội'] },
      { line: 4, cells: ['A-2', 'dòng\nhai'] },
      { line: 6, cells: ['A-3', ''] },
    ]);
  });

  it('detects semicolon separated files', () => {
    expect(parseCsv('ma_can;dien_tich\nA-1;65,5')).toEqual([
      { line: 1, cells: ['ma_can', 'dien_tich'] },
      { line: 2, cells: ['A-1', '65,5'] },
    ]);
  });

  it('normalizes header keys', () => {
    expect(toKey(' Mã căn ')).toBe('ma_can');
    expect(toKey('Diện tích (m²)')).toBe('dien_tich_m');
    expect(toKey('Đang ở')).toBe('dang_o');
  });
});
