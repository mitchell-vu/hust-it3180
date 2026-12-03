import type { ImportKind, ImportResult } from "../models/residence-import.model";
import type { ResidenceDraft, ResidenceHistoryEntry, ResidenceKind, ResidenceListQuery, ResidencePage, ResidenceRecord } from "../models/residence.model";

/**
 * Hồ sơ dân cư (backend NestJS):
 *   GET    /apartments | /households | /residents | /stays | /vehicles → list (một trang, tìm / lọc ở backend)
 *   POST   /<kind>          → save (không có id)
 *   PATCH  /<kind>/:id      → save (có id)
 *   DELETE /<kind>/:id      → remove
 *   GET    /residence-changes?kind=&recordId=                → history
 *   POST   /imports/apartments | /imports/households          → importCsv (dryRun: chỉ kiểm tra)
 */
export interface ResidenceRepository {
    list<K extends ResidenceKind>(kind: K, query: ResidenceListQuery): Promise<ResidencePage<ResidenceRecord<K>>>;
    /** @throws ValidationError (lỗi theo trường của form) | AppError */
    save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceRecord<K>>;
    /** @throws AppError (vd căn còn hộ khẩu, hộ còn nhân khẩu…) */
    remove(kind: ResidenceKind, id: string): Promise<void>;
    /** Lịch sử thay đổi của một hồ sơ, mới nhất trước. Hộ khẩu gồm cả thay đổi của thành viên. */
    history(kind: ResidenceKind, id: string): Promise<ResidenceHistoryEntry[]>;
    /** Kiểm tra (dryRun) hoặc lưu các dòng hợp lệ của tệp CSV. @throws AppError (tệp sai mẫu) */
    importCsv(kind: ImportKind, csv: string, dryRun: boolean): Promise<ImportResult>;
}
