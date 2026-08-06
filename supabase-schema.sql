-- Mortgage CRM — complete database schema
--
-- Generated from prisma/migrations by scripts/build-schema-sql.ts.
-- Do not edit by hand; run `npm run build:schema-sql` instead.
--
-- The app can install this for you from its setup page. To do it manually,
-- paste this whole file into the Supabase SQL Editor and press Run.
--
-- Safe to run once on an empty database. Running it twice errors on the
-- already-existing types, which is harmless — nothing is deleted.

-- ===== 20260805201751_init =====
-- CreateEnum
CREATE TYPE "ClientStatus" AS ENUM ('LEAD', 'PROSPECT', 'ACTIVE', 'PAST_CLIENT', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "LoanStage" AS ENUM ('LEAD', 'PRE_APPROVAL', 'APPLICATION', 'PROCESSING', 'UNDERWRITING', 'CONDITIONAL_APPROVAL', 'CLEAR_TO_CLOSE', 'CLOSING', 'FUNDED');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('ACTIVE', 'ON_HOLD', 'FUNDED', 'DENIED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "LoanType" AS ENUM ('PURCHASE', 'REFINANCE_RATE_TERM', 'REFINANCE_CASH_OUT', 'HELOC', 'CONSTRUCTION', 'REVERSE');

-- CreateEnum
CREATE TYPE "LoanProgram" AS ENUM ('CONVENTIONAL', 'FHA', 'VA', 'USDA', 'JUMBO', 'NON_QM', 'PORTFOLIO');

-- CreateEnum
CREATE TYPE "Occupancy" AS ENUM ('PRIMARY_RESIDENCE', 'SECOND_HOME', 'INVESTMENT');

-- CreateEnum
CREATE TYPE "PropertyType" AS ENUM ('SINGLE_FAMILY', 'CONDO', 'TOWNHOUSE', 'MULTI_FAMILY_2_4', 'MANUFACTURED', 'LAND');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETE', 'BLOCKED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('NEEDED', 'REQUESTED', 'RECEIVED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'WAIVED');

-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('IDENTITY', 'INCOME', 'ASSETS', 'CREDIT', 'PROPERTY', 'INSURANCE', 'DISCLOSURE', 'TITLE', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentSource" AS ENUM ('BORROWER', 'CO_BORROWER', 'LENDER', 'TITLE_COMPANY', 'REALTOR', 'APPRAISER', 'EMPLOYER', 'OTHER');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "PartnerType" AS ENUM ('REALTOR', 'BUILDER', 'CPA', 'ATTORNEY', 'FINANCIAL_ADVISOR', 'INSURANCE_AGENT', 'PAST_CLIENT', 'ONLINE', 'OTHER');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('LOAN_CREATED', 'STAGE_CHANGED', 'STATUS_CHANGED', 'MILESTONE_COMPLETED', 'MILESTONE_REOPENED', 'DOCUMENT_STATUS_CHANGED', 'DOCUMENT_ADDED', 'NOTE_ADDED', 'TASK_CREATED', 'TASK_COMPLETED', 'CLIENT_CREATED', 'RATE_LOCKED', 'TERMS_UPDATED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "title" TEXT,
    "nmlsId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "altPhone" TEXT,
    "status" "ClientStatus" NOT NULL DEFAULT 'LEAD',
    "dateOfBirth" TIMESTAMP(3),
    "ssnLast4" TEXT,
    "maritalStatus" TEXT,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip" TEXT,
    "employer" TEXT,
    "jobTitle" TEXT,
    "yearsEmployed" DECIMAL(4,1),
    "annualIncome" DECIMAL(12,2),
    "monthlyDebts" DECIMAL(12,2),
    "creditScore" INTEGER,
    "firstTimeBuyer" BOOLEAN NOT NULL DEFAULT false,
    "preferredContact" TEXT,
    "background" TEXT,
    "referralPartnerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Loan" (
    "id" TEXT NOT NULL,
    "loanNumber" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "coBorrowerId" TEXT,
    "loanOfficerId" TEXT,
    "referralPartnerId" TEXT,
    "stage" "LoanStage" NOT NULL DEFAULT 'LEAD',
    "status" "LoanStatus" NOT NULL DEFAULT 'ACTIVE',
    "priority" "Priority" NOT NULL DEFAULT 'NORMAL',
    "loanType" "LoanType" NOT NULL,
    "loanProgram" "LoanProgram" NOT NULL DEFAULT 'CONVENTIONAL',
    "occupancy" "Occupancy" NOT NULL DEFAULT 'PRIMARY_RESIDENCE',
    "propertyStreet" TEXT,
    "propertyCity" TEXT,
    "propertyState" TEXT,
    "propertyZip" TEXT,
    "propertyType" "PropertyType" NOT NULL DEFAULT 'SINGLE_FAMILY',
    "purchasePrice" DECIMAL(12,2),
    "appraisedValue" DECIMAL(12,2),
    "loanAmount" DECIMAL(12,2),
    "downPayment" DECIMAL(12,2),
    "interestRate" DECIMAL(6,3),
    "apr" DECIMAL(6,3),
    "termMonths" INTEGER DEFAULT 360,
    "monthlyPayment" DECIMAL(10,2),
    "estimatedClosingCosts" DECIMAL(10,2),
    "lenderCredit" DECIMAL(10,2),
    "points" DECIMAL(5,3),
    "rateLocked" BOOLEAN NOT NULL DEFAULT false,
    "rateLockedAt" TIMESTAMP(3),
    "rateLockExpiresAt" TIMESTAMP(3),
    "lenderName" TEXT,
    "lenderContact" TEXT,
    "lenderLoanId" TEXT,
    "titleCompany" TEXT,
    "escrowNumber" TEXT,
    "appraiserName" TEXT,
    "applicationDate" TIMESTAMP(3),
    "targetCloseDate" TIMESTAMP(3),
    "actualCloseDate" TIMESTAMP(3),
    "fundedDate" TIMESTAMP(3),
    "lostReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Loan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoanMilestone" (
    "id" TEXT NOT NULL,
    "loanId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "stage" "LoanStage" NOT NULL,
    "position" INTEGER NOT NULL,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'PENDING',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "dueDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "completedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoanMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoanDocument" (
    "id" TEXT NOT NULL,
    "loanId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "DocumentCategory" NOT NULL DEFAULT 'OTHER',
    "source" "DocumentSource" NOT NULL DEFAULT 'BORROWER',
    "status" "DocumentStatus" NOT NULL DEFAULT 'NEEDED',
    "required" BOOLEAN NOT NULL DEFAULT true,
    "requestedAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "fileUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoanDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "loanId" TEXT,
    "clientId" TEXT,
    "author" TEXT,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "Priority" NOT NULL DEFAULT 'NORMAL',
    "dueDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "loanId" TEXT,
    "clientId" TEXT,
    "assigneeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralPartner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "company" TEXT,
    "type" "PartnerType" NOT NULL DEFAULT 'REALTOR',
    "email" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferralPartner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "message" TEXT NOT NULL,
    "actor" TEXT,
    "loanId" TEXT,
    "clientId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_active_idx" ON "User"("active");

-- CreateIndex
CREATE INDEX "Client_lastName_firstName_idx" ON "Client"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "Client_status_idx" ON "Client"("status");

-- CreateIndex
CREATE INDEX "Client_referralPartnerId_idx" ON "Client"("referralPartnerId");

-- CreateIndex
CREATE UNIQUE INDEX "Loan_loanNumber_key" ON "Loan"("loanNumber");

-- CreateIndex
CREATE INDEX "Loan_stage_idx" ON "Loan"("stage");

-- CreateIndex
CREATE INDEX "Loan_status_idx" ON "Loan"("status");

-- CreateIndex
CREATE INDEX "Loan_clientId_idx" ON "Loan"("clientId");

-- CreateIndex
CREATE INDEX "Loan_targetCloseDate_idx" ON "Loan"("targetCloseDate");

-- CreateIndex
CREATE INDEX "Loan_loanOfficerId_idx" ON "Loan"("loanOfficerId");

-- CreateIndex
CREATE INDEX "LoanMilestone_loanId_position_idx" ON "LoanMilestone"("loanId", "position");

-- CreateIndex
CREATE INDEX "LoanMilestone_status_idx" ON "LoanMilestone"("status");

-- CreateIndex
CREATE INDEX "LoanDocument_loanId_category_idx" ON "LoanDocument"("loanId", "category");

-- CreateIndex
CREATE INDEX "LoanDocument_status_idx" ON "LoanDocument"("status");

-- CreateIndex
CREATE INDEX "Note_loanId_createdAt_idx" ON "Note"("loanId", "createdAt");

-- CreateIndex
CREATE INDEX "Note_clientId_createdAt_idx" ON "Note"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "Task_status_dueDate_idx" ON "Task"("status", "dueDate");

-- CreateIndex
CREATE INDEX "Task_loanId_idx" ON "Task"("loanId");

-- CreateIndex
CREATE INDEX "Task_clientId_idx" ON "Task"("clientId");

-- CreateIndex
CREATE INDEX "ReferralPartner_type_idx" ON "ReferralPartner"("type");

-- CreateIndex
CREATE INDEX "ReferralPartner_active_idx" ON "ReferralPartner"("active");

-- CreateIndex
CREATE INDEX "Activity_loanId_createdAt_idx" ON "Activity"("loanId", "createdAt");

-- CreateIndex
CREATE INDEX "Activity_clientId_createdAt_idx" ON "Activity"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "Activity_createdAt_idx" ON "Activity"("createdAt");

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_referralPartnerId_fkey" FOREIGN KEY ("referralPartnerId") REFERENCES "ReferralPartner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_coBorrowerId_fkey" FOREIGN KEY ("coBorrowerId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_loanOfficerId_fkey" FOREIGN KEY ("loanOfficerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_referralPartnerId_fkey" FOREIGN KEY ("referralPartnerId") REFERENCES "ReferralPartner"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoanMilestone" ADD CONSTRAINT "LoanMilestone_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoanDocument" ADD CONSTRAINT "LoanDocument_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ===== 20260805205029_add_user_auth =====
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'LOAN_OFFICER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "passwordHash" TEXT,
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'LOAN_OFFICER';

-- ===== migration bookkeeping =====
CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY NOT NULL,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
);

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count)
VALUES (gen_random_uuid()::text, '8cc754bacd07ffb662dcb2c340b1998a78ddb1b4d737e4cf16e839867560ca23', now(), '20260805201751_init', 1)
ON CONFLICT DO NOTHING;

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count)
VALUES (gen_random_uuid()::text, 'e1ca993cd85df27c162840dbed79168f74df200c11d34257158f95e8a0a74cda', now(), '20260805205029_add_user_auth', 1)
ON CONFLICT DO NOTHING;
