/** Id người thao tác giả cho unit test. */
export const actorId = '00000000-0000-4000-8000-0000000000aa';

/**
 * `tx` giả: `$queryRaw` (khoá dòng) không làm gì, `residenceChange.create` ghi lại các lần ghi lịch sử
 * (`recordResidenceChange`); các bảng khác do từng test gán thêm.
 */
export const fakeTx = (extra: Record<string, unknown> = {}) => ({
  $queryRaw: vi.fn(),
  residenceChange: { create: vi.fn() },
  ...extra,
});
