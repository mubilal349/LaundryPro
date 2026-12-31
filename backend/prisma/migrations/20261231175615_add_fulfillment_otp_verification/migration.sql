-- CreateTable
CREATE TABLE "fulfillment_verifications" (
    "id" TEXT NOT NULL,
    "fulfillmentId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fulfillment_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fulfillment_verifications_fulfillmentId_key" ON "fulfillment_verifications"("fulfillmentId");

-- CreateIndex
CREATE INDEX "fulfillment_verifications_expiresAt_idx" ON "fulfillment_verifications"("expiresAt");

-- CreateIndex
CREATE INDEX "fulfillment_verifications_verifiedById_idx" ON "fulfillment_verifications"("verifiedById");

-- CreateIndex
CREATE INDEX "fulfillment_verifications_verifiedAt_idx" ON "fulfillment_verifications"("verifiedAt");

-- AddForeignKey
ALTER TABLE "fulfillment_verifications" ADD CONSTRAINT "fulfillment_verifications_fulfillmentId_fkey" FOREIGN KEY ("fulfillmentId") REFERENCES "order_fulfillments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fulfillment_verifications" ADD CONSTRAINT "fulfillment_verifications_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
