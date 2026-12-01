import type { ResidenceSnapshot } from "@/features/resident-management";

export const createMockResidenceData = (): ResidenceSnapshot => ({
    apartments: [
        { id: "ap-0601", code: "0601", floor: "6", area: "72.5", owner: "Nguyễn Minh An" },
        { id: "ap-0802", code: "0802", floor: "8", area: "85", owner: "Trần Mỹ Linh" },
        { id: "ap-1203", code: "1203", floor: "12", area: "64", owner: "" },
    ],
    households: [
        { id: "hh-01", code: "HK-001", apartmentId: "ap-0601", headId: "resident-01" },
        { id: "hh-02", code: "HK-002", apartmentId: "ap-0802", headId: "resident-03" },
    ],
    residents: [
        { id: "resident-01", name: "Nguyễn Minh An", birthDate: "1986-04-12", identity: "", householdId: "hh-01", relationship: "", status: "active" },
        { id: "resident-02", name: "Nguyễn Gia Hân", birthDate: "2015-08-26", identity: "", householdId: "hh-01", relationship: "Con", status: "active" },
        { id: "resident-03", name: "Trần Mỹ Linh", birthDate: "1992-11-09", identity: "", householdId: "hh-02", relationship: "", status: "active" },
    ],
    stays: [],
    history: [],
});
