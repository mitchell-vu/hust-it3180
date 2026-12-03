-- CreateEnum
CREATE TYPE "payment_source" AS ENUM ('manual', 'online');

-- CreateEnum
CREATE TYPE "fee_notice_kind" AS ENUM ('notice', 'reminder');

-- CreateEnum
CREATE TYPE "fee_notice_status" AS ENUM ('sent', 'failed', 'skipped');

-- CreateEnum
CREATE TYPE "online_payment_status" AS ENUM ('matched', 'unmatched', 'ignored');

-- AlterTable
ALTER TABLE "fee_payments" ADD COLUMN     "source" "payment_source" NOT NULL DEFAULT 'manual',
ALTER COLUMN "collected_by_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "fee_notices" (
    "id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "kind" "fee_notice_kind" NOT NULL,
    "status" "fee_notice_status" NOT NULL,
    "email" VARCHAR(254),
    "remaining" INTEGER NOT NULL,
    "error" VARCHAR(200),
    "sent_by_id" UUID NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fee_notices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_settings" (
    "id" INTEGER NOT NULL,
    "bank_bin" VARCHAR(6) NOT NULL,
    "bank_name" VARCHAR(100) NOT NULL,
    "account_no" VARCHAR(19) NOT NULL,
    "account_name" VARCHAR(100) NOT NULL,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payment_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "online_payments" (
    "id" UUID NOT NULL,
    "external_id" VARCHAR(100) NOT NULL,
    "amount" INTEGER NOT NULL,
    "content" VARCHAR(500) NOT NULL,
    "paid_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "online_payment_status" NOT NULL,
    "note" VARCHAR(200),
    "payment_id" UUID,
    "handled_by_id" UUID,
    "handled_at" TIMESTAMPTZ(3),

    CONSTRAINT "online_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fee_notices_charge_id_sent_at_idx" ON "fee_notices"("charge_id", "sent_at");

-- CreateIndex
CREATE UNIQUE INDEX "online_payments_external_id_key" ON "online_payments"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "online_payments_payment_id_key" ON "online_payments"("payment_id");

-- CreateIndex
CREATE INDEX "online_payments_status_received_at_idx" ON "online_payments"("status", "received_at");

-- CreateIndex
CREATE INDEX "fee_payments_paid_at_idx" ON "fee_payments"("paid_at");

-- AddForeignKey
ALTER TABLE "fee_notices" ADD CONSTRAINT "fee_notices_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "fee_charges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "online_payments" ADD CONSTRAINT "online_payments_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "fee_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

