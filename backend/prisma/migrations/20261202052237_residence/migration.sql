-- CreateEnum
CREATE TYPE "gender" AS ENUM ('male', 'female');

-- CreateEnum
CREATE TYPE "resident_status" AS ENUM ('active', 'moved', 'deceased');

-- CreateEnum
CREATE TYPE "stay_type" AS ENUM ('temporary', 'absence');

-- CreateEnum
CREATE TYPE "residence_kind" AS ENUM ('apartments', 'households', 'residents', 'stays');

-- CreateTable
CREATE TABLE "households" (
    "id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "apartment_id" UUID NOT NULL,
    "head_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "households_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "residents" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "birth_date" DATE NOT NULL,
    "gender" "gender" NOT NULL,
    "identity" VARCHAR(12),
    "phone" VARCHAR(20),
    "email" VARCHAR(254),
    "household_id" UUID NOT NULL,
    "relationship" VARCHAR(50),
    "status" "resident_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "residents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stays" (
    "id" UUID NOT NULL,
    "type" "stay_type" NOT NULL,
    "resident_id" UUID,
    "guest_name" VARCHAR(100),
    "guest_identity" VARCHAR(12),
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "address" VARCHAR(255) NOT NULL,
    "reason" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "residence_changes" (
    "id" UUID NOT NULL,
    "kind" "residence_kind" NOT NULL,
    "record_id" UUID NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "actor_id" UUID,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "residence_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "households_code_key" ON "households"("code");

-- CreateIndex
CREATE UNIQUE INDEX "households_head_id_key" ON "households"("head_id");

-- CreateIndex
CREATE INDEX "households_apartment_id_idx" ON "households"("apartment_id");

-- CreateIndex
CREATE UNIQUE INDEX "residents_identity_key" ON "residents"("identity");

-- CreateIndex
CREATE INDEX "residents_household_id_status_idx" ON "residents"("household_id", "status");

-- CreateIndex
CREATE INDEX "stays_resident_id_start_date_end_date_idx" ON "stays"("resident_id", "start_date", "end_date");

-- CreateIndex
CREATE INDEX "residence_changes_kind_record_id_at_idx" ON "residence_changes"("kind", "record_id", "at");

-- AddForeignKey
ALTER TABLE "households" ADD CONSTRAINT "households_apartment_id_fkey" FOREIGN KEY ("apartment_id") REFERENCES "apartments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "households" ADD CONSTRAINT "households_head_id_fkey" FOREIGN KEY ("head_id") REFERENCES "residents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "residents" ADD CONSTRAINT "residents_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stays" ADD CONSTRAINT "stays_resident_id_fkey" FOREIGN KEY ("resident_id") REFERENCES "residents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "residence_changes" ADD CONSTRAINT "residence_changes_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
