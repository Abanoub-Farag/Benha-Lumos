/*
  Warnings:

  - Added the required column `updated_at` to the `help_request_offers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "help_request_offers" ADD COLUMN     "updated_at" TIMESTAMPTZ(6) NOT NULL;

-- RenameIndex
ALTER INDEX "idx_offers_user_id" RENAME TO "help_request_offers_user_id_idx";

-- RenameIndex
ALTER INDEX "uq_help_request_offer" RENAME TO "help_request_offers_request_id_user_id_key";
