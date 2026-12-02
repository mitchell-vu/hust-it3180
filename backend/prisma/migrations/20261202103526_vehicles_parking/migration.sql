-- CreateEnum
CREATE TYPE "vehicle_type" AS ENUM ('motorbike', 'car');

-- AlterEnum
ALTER TYPE "fee_type" ADD VALUE 'parking';

-- AlterEnum
ALTER TYPE "residence_kind" ADD VALUE 'vehicles';

-- AlterTable
ALTER TABLE "fee_charges" ADD COLUMN     "car_count" INTEGER,
ADD COLUMN     "motorbike_count" INTEGER;

-- AlterTable
ALTER TABLE "fees" ADD COLUMN     "parking_car_rate" INTEGER,
ADD COLUMN     "parking_motorbike_rate" INTEGER;

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "plate" VARCHAR(15) NOT NULL,
    "plate_key" VARCHAR(12) NOT NULL,
    "type" "vehicle_type" NOT NULL,
    "apartment_id" UUID NOT NULL,
    "owner_name" VARCHAR(100),
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parking_rates" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "motorbike" INTEGER NOT NULL,
    "car" INTEGER NOT NULL,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "parking_rates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vehicles_plate_key_idx" ON "vehicles"("plate_key");

-- CreateIndex
CREATE INDEX "vehicles_apartment_id_start_date_idx" ON "vehicles"("apartment_id", "start_date");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_apartment_id_fkey" FOREIGN KEY ("apartment_id") REFERENCES "apartments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
