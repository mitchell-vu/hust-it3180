-- AlterTable
ALTER TABLE "fee_payments" ADD COLUMN     "receipt_no" SERIAL NOT NULL;

-- Đánh lại số biên lai của các giao dịch đã có theo thứ tự ghi nhận.
UPDATE "fee_payments" AS p
SET "receipt_no" = o.n
FROM (SELECT "id", row_number() OVER (ORDER BY "paid_at", "id") AS n FROM "fee_payments") AS o
WHERE p."id" = o."id";

SELECT setval(
  pg_get_serial_sequence('"fee_payments"', 'receipt_no'),
  COALESCE((SELECT max("receipt_no") FROM "fee_payments"), 0) + 1,
  false
);

-- CreateIndex
CREATE UNIQUE INDEX "fee_payments_receipt_no_key" ON "fee_payments"("receipt_no");
