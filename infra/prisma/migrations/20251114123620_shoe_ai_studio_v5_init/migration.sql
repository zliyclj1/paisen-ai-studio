-- CreateEnum
CREATE TYPE "TagType" AS ENUM ('ANGLE', 'SCENE', 'SEASON', 'ACCESSORY', 'AESTHETIC', 'MODEL', 'OTHER');

-- CreateEnum
CREATE TYPE "ModelProvider" AS ENUM ('OPENAI', 'FLUX', 'NANOBANANA', 'DEEPSEEK', 'LLAMA', 'LOCAL');

-- CreateEnum
CREATE TYPE "ModelUsage" AS ENUM ('IMAGE_GENERATION', 'TEXT_GENERATION', 'BOTH');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AiTaskType" ADD VALUE 'BATCH_GENERATION';
ALTER TYPE "AiTaskType" ADD VALUE 'IMAGE_RECOGNITION';
ALTER TYPE "AiTaskType" ADD VALUE 'COPYWRITING';

-- AlterEnum
ALTER TYPE "ImageCategory" ADD VALUE 'GENERATED_SHOE';

-- AlterTable
ALTER TABLE "ai_tasks" ADD COLUMN     "batchSize" INTEGER,
ADD COLUMN     "modelConfigId" TEXT,
ADD COLUMN     "progress" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "selectedTags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "images" ADD COLUMN     "aiMetadata" JSONB,
ADD COLUMN     "sourceImageId" TEXT;

-- AlterTable
ALTER TABLE "post_records" ADD COLUMN     "aiTaskId" TEXT,
ADD COLUMN     "autoTags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" "TagType" NOT NULL,
    "promptEn" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_configs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" "ModelProvider" NOT NULL,
    "usage" "ModelUsage" NOT NULL,
    "apiKey" TEXT,
    "endpoint" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "parameters" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tags_type_idx" ON "tags"("type");

-- CreateIndex
CREATE INDEX "tags_enabled_idx" ON "tags"("enabled");

-- CreateIndex
CREATE INDEX "tags_sortOrder_idx" ON "tags"("sortOrder");

-- CreateIndex
CREATE INDEX "model_configs_provider_idx" ON "model_configs"("provider");

-- CreateIndex
CREATE INDEX "model_configs_usage_idx" ON "model_configs"("usage");

-- CreateIndex
CREATE INDEX "model_configs_enabled_idx" ON "model_configs"("enabled");

-- CreateIndex
CREATE INDEX "model_configs_isDefault_idx" ON "model_configs"("isDefault");

-- CreateIndex
CREATE INDEX "ai_tasks_modelConfigId_idx" ON "ai_tasks"("modelConfigId");

-- CreateIndex
CREATE INDEX "images_sourceImageId_idx" ON "images"("sourceImageId");

-- CreateIndex
CREATE INDEX "post_records_aiTaskId_idx" ON "post_records"("aiTaskId");

-- AddForeignKey
ALTER TABLE "images" ADD CONSTRAINT "images_sourceImageId_fkey" FOREIGN KEY ("sourceImageId") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_tasks" ADD CONSTRAINT "ai_tasks_modelConfigId_fkey" FOREIGN KEY ("modelConfigId") REFERENCES "model_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_records" ADD CONSTRAINT "post_records_aiTaskId_fkey" FOREIGN KEY ("aiTaskId") REFERENCES "ai_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
