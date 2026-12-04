-- AlterTable: HelpRequestOffer.updatedAt exists in the Prisma schema but was never
-- created by the init migration, so every offer insert failed at runtime.
ALTER TABLE "help_request_offers" ADD COLUMN "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "help_request_offers" ALTER COLUMN "updated_at" DROP DEFAULT;

-- Align index names with the Prisma schema
ALTER INDEX "idx_offers_user_id" RENAME TO "help_request_offers_user_id_idx";
ALTER INDEX "uq_help_request_offer" RENAME TO "help_request_offers_request_id_user_id_key";
