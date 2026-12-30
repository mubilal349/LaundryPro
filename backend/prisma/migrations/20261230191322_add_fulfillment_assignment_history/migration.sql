-- CreateTable
CREATE TABLE "fulfillment_assignments" (
    "id" TEXT NOT NULL,
    "fulfillmentId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "assignedById" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "reason" TEXT,

    CONSTRAINT "fulfillment_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "fulfillment_assignments_fulfillmentId_idx" ON "fulfillment_assignments"("fulfillmentId");

-- CreateIndex
CREATE INDEX "fulfillment_assignments_staffId_idx" ON "fulfillment_assignments"("staffId");

-- CreateIndex
CREATE INDEX "fulfillment_assignments_assignedById_idx" ON "fulfillment_assignments"("assignedById");

-- CreateIndex
CREATE INDEX "fulfillment_assignments_assignedAt_idx" ON "fulfillment_assignments"("assignedAt");

-- AddForeignKey
ALTER TABLE "fulfillment_assignments" ADD CONSTRAINT "fulfillment_assignments_fulfillmentId_fkey" FOREIGN KEY ("fulfillmentId") REFERENCES "order_fulfillments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fulfillment_assignments" ADD CONSTRAINT "fulfillment_assignments_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fulfillment_assignments" ADD CONSTRAINT "fulfillment_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
