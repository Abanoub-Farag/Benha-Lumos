-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "campaign_status" AS ENUM ('draft', 'pending_review', 'active', 'completed', 'rejected');

-- CreateEnum
CREATE TYPE "donation_type_enum" AS ENUM ('money', 'clothes', 'items');

-- CreateEnum
CREATE TYPE "payment_status_enum" AS ENUM ('pending', 'verified', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "donation_status_enum" AS ENUM ('pending', 'approved', 'collected', 'completed', 'rejected');

-- CreateEnum
CREATE TYPE "request_urgency" AS ENUM ('low', 'medium', 'high', 'critical');

-- CreateEnum
CREATE TYPE "request_status" AS ENUM ('pending', 'approved', 'in_progress', 'completed', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "offer_status" AS ENUM ('pending', 'accepted', 'declined');

-- CreateEnum
CREATE TYPE "opportunity_type_enum" AS ENUM ('remote', 'on_site', 'hybrid');

-- CreateEnum
CREATE TYPE "opportunity_status" AS ENUM ('open', 'closed', 'paused');

-- CreateEnum
CREATE TYPE "application_status" AS ENUM ('pending', 'accepted', 'rejected');

-- CreateEnum
CREATE TYPE "notification_type" AS ENUM ('system', 'donation', 'request', 'volunteer');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'user',
    "phone" VARCHAR(20),
    "region" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "region" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "goal_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "raised_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "campaign_status" NOT NULL DEFAULT 'draft',
    "created_by" INTEGER,
    "start_date" DATE,
    "end_date" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donations" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "campaign_id" INTEGER,
    "donation_type" "donation_type_enum" NOT NULL,
    "amount" DECIMAL(12,2),
    "payment_method" VARCHAR(50),
    "payment_status" "payment_status_enum" NOT NULL DEFAULT 'pending',
    "item_category" VARCHAR(100),
    "quantity" INTEGER,
    "pickup_address" TEXT,
    "notes" TEXT,
    "status" "donation_status_enum" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "help_requests" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "region" VARCHAR(100) NOT NULL,
    "description" TEXT NOT NULL,
    "urgency" "request_urgency" NOT NULL DEFAULT 'medium',
    "status" "request_status" NOT NULL DEFAULT 'pending',
    "contact_phone" VARCHAR(20),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "help_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "help_request_offers" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "message" TEXT,
    "status" "offer_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "help_request_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "volunteer_opportunities" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "opportunity_type" "opportunity_type_enum" NOT NULL,
    "location" VARCHAR(255),
    "description" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "spots_total" INTEGER NOT NULL DEFAULT 10,
    "spots_taken" INTEGER NOT NULL DEFAULT 0,
    "status" "opportunity_status" NOT NULL DEFAULT 'open',
    "created_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "volunteer_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "volunteer_applications" (
    "id" SERIAL NOT NULL,
    "opportunity_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "phone" VARCHAR(20),
    "notes" TEXT,
    "status" "application_status" NOT NULL DEFAULT 'pending',
    "applied_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "volunteer_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "type" "notification_type" NOT NULL DEFAULT 'system',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_role" ON "users"("role");

-- CreateIndex
CREATE INDEX "idx_campaigns_created_by" ON "campaigns"("created_by");

-- CreateIndex
CREATE INDEX "idx_campaigns_status" ON "campaigns"("status");

-- CreateIndex
CREATE INDEX "idx_donations_user_id" ON "donations"("user_id");

-- CreateIndex
CREATE INDEX "idx_donations_campaign_id" ON "donations"("campaign_id");

-- CreateIndex
CREATE INDEX "idx_donations_status" ON "donations"("status");

-- CreateIndex
CREATE INDEX "idx_help_requests_user_id" ON "help_requests"("user_id");

-- CreateIndex
CREATE INDEX "idx_help_requests_status" ON "help_requests"("status");

-- CreateIndex
CREATE INDEX "idx_help_requests_category" ON "help_requests"("category");

-- CreateIndex
CREATE INDEX "idx_offers_user_id" ON "help_request_offers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_help_request_offer" ON "help_request_offers"("request_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_opportunities_status" ON "volunteer_opportunities"("status");

-- CreateIndex
CREATE INDEX "idx_opportunities_category" ON "volunteer_opportunities"("category");

-- CreateIndex
CREATE INDEX "idx_opportunities_created_by" ON "volunteer_opportunities"("created_by");

-- CreateIndex
CREATE INDEX "idx_applications_user_id" ON "volunteer_applications"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_volunteer_application" ON "volunteer_applications"("opportunity_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_notifications_user_read" ON "notifications"("user_id", "is_read");

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "help_requests" ADD CONSTRAINT "help_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "help_request_offers" ADD CONSTRAINT "help_request_offers_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "help_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "help_request_offers" ADD CONSTRAINT "help_request_offers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteer_opportunities" ADD CONSTRAINT "volunteer_opportunities_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteer_applications" ADD CONSTRAINT "volunteer_applications_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "volunteer_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "volunteer_applications" ADD CONSTRAINT "volunteer_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
