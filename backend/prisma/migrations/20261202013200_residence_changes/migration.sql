CREATE TYPE "residence_kind" AS ENUM ('apartments', 'households', 'residents', 'stays');

CREATE TABLE "residence_changes" (
    "id" UUID NOT NULL,
    "kind" "residence_kind" NOT NULL,
    "record_id" UUID NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "actor_id" UUID NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "residence_changes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "residence_changes_has_snapshot" CHECK ("before" IS NOT NULL OR "after" IS NOT NULL)
);

CREATE INDEX "residence_changes_at_id_idx" ON "residence_changes"("at", "id");
CREATE INDEX "residence_changes_kind_record_id_at_idx" ON "residence_changes"("kind", "record_id", "at");
