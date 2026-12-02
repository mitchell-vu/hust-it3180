import type { ResidenceDraft, ResidenceHistoryEntry, ResidenceKind, ResidenceRecord, ResidenceSnapshot } from "../models/residence.model";

/**
 * Hồ sơ dân cư (backend NestJS):
 *   GET    /apartments | /households | /residents | /stays | /vehicles → list (tải hết các trang)
 *   POST   /<kind>          → save (không có id)
 *   PATCH  /<kind>/:id      → save (có id)
 *   DELETE /<kind>/:id      → remove
 *   GET    /residence-changes?kind=&recordId=                → history
 */
export interface ResidenceRepository {
    list(): Promise<ResidenceSnapshot>;
    /** @throws ValidationError (lỗi theo trường của form) | AppError */
    save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceRecord<K>>;
    /** @throws AppError (vd căn còn hộ khẩu, hộ còn nhân khẩu…) */
    remove(kind: ResidenceKind, id: string): Promise<void>;
    /** Lịch sử thay đổi của một hồ sơ, mới nhất trước. Hộ khẩu gồm cả thay đổi của thành viên. */
    history(kind: ResidenceKind, id: string): Promise<ResidenceHistoryEntry[]>;
}
