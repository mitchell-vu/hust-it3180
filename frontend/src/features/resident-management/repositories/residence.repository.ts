import type { ResidenceDraft, ResidenceKind, ResidenceSnapshot } from "../models/residence.model";

export interface ResidenceRepository {
    list(): Promise<ResidenceSnapshot>;
    save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceSnapshot>;
    remove(kind: ResidenceKind, id: string): Promise<ResidenceSnapshot>;
}
