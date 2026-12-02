-- CreateEnum
CREATE TYPE "fee_type" AS ENUM ('service', 'management', 'contribution');

-- CreateTable
CREATE TABLE "fees" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "type" "fee_type" NOT NULL,
    "period" VARCHAR(7) NOT NULL,
    "rate" INTEGER NOT NULL,
    "due_date" DATE NOT NULL,
    "description" VARCHAR(500),
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "fees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_charges" (
    "id" UUID NOT NULL,
    "fee_id" UUID NOT NULL,
    "apartment_id" UUID NOT NULL,
    "apartment_code" VARCHAR(20) NOT NULL,
    "household_code" VARCHAR(20),
    "owner_name" VARCHAR(100),
    "area" DECIMAL(8,2) NOT NULL,
    "due" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fee_charges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_payments" (
    "id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "payer_name" VARCHAR(80) NOT NULL,
    "note" VARCHAR(200),
    "paid_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "collected_by_id" UUID NOT NULL,
    "voided_at" TIMESTAMPTZ(3),
    "void_reason" VARCHAR(200),
    "voided_by_id" UUID,

    CONSTRAINT "fee_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fees_type_period_idx" ON "fees"("type", "period");

-- CreateIndex
CREATE INDEX "fees_period_idx" ON "fees"("period");

-- CreateIndex
CREATE INDEX "fee_charges_apartment_id_idx" ON "fee_charges"("apartment_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_charges_fee_id_apartment_id_key" ON "fee_charges"("fee_id", "apartment_id");

-- CreateIndex
CREATE INDEX "fee_payments_charge_id_paid_at_idx" ON "fee_payments"("charge_id", "paid_at");

-- AddForeignKey
ALTER TABLE "fee_charges" ADD CONSTRAINT "fee_charges_fee_id_fkey" FOREIGN KEY ("fee_id") REFERENCES "fees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_charges" ADD CONSTRAINT "fee_charges_apartment_id_fkey" FOREIGN KEY ("apartment_id") REFERENCES "apartments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_payments" ADD CONSTRAINT "fee_payments_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "fee_charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
