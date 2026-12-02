export { APARTMENTS_PATH, HOUSEHOLDS_PATH, RESIDENTS_PATH, RESIDENCY_PATH, VEHICLES_PATH } from "./resident-management.routes";
export { ApartmentsView, HouseholdsView, ResidentsView, ResidencyView, VehiclesView } from "./views/residence-view";
export type { ResidenceSnapshot, Vehicle, VehicleType } from "./models/residence.model";
export { VEHICLE_TYPES } from "./models/residence.model";
export { residenceRepository } from "./resident-management.container";
