-- CreateTable
CREATE TABLE "ObligationDiscount" (
    "id" TEXT NOT NULL,
    "obligationId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "paymentEntryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ObligationDiscount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ObligationDiscount_obligationId_idx" ON "ObligationDiscount"("obligationId");

-- CreateIndex
CREATE INDEX "ObligationDiscount_paymentEntryId_idx" ON "ObligationDiscount"("paymentEntryId");

-- AddForeignKey
ALTER TABLE "ObligationDiscount" ADD CONSTRAINT "ObligationDiscount_obligationId_fkey" FOREIGN KEY ("obligationId") REFERENCES "BeneficiaryObligation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObligationDiscount" ADD CONSTRAINT "ObligationDiscount_paymentEntryId_fkey" FOREIGN KEY ("paymentEntryId") REFERENCES "MoneyEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

