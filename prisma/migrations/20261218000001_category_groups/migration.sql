-- Category groups: named sets of categories for Ledger filters and reports.
-- A category can be in any number of groups (implicit many-to-many).
-- CreateTable
CREATE TABLE "MoneyCategoryGroup" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MoneyCategoryGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_MoneyCategoryToMoneyCategoryGroup" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "MoneyCategoryGroup_name_key" ON "MoneyCategoryGroup"("name");

-- CreateIndex
CREATE UNIQUE INDEX "_MoneyCategoryToMoneyCategoryGroup_AB_unique" ON "_MoneyCategoryToMoneyCategoryGroup"("A", "B");

-- CreateIndex
CREATE INDEX "_MoneyCategoryToMoneyCategoryGroup_B_index" ON "_MoneyCategoryToMoneyCategoryGroup"("B");

-- AddForeignKey
ALTER TABLE "_MoneyCategoryToMoneyCategoryGroup" ADD CONSTRAINT "_MoneyCategoryToMoneyCategoryGroup_A_fkey" FOREIGN KEY ("A") REFERENCES "MoneyCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MoneyCategoryToMoneyCategoryGroup" ADD CONSTRAINT "_MoneyCategoryToMoneyCategoryGroup_B_fkey" FOREIGN KEY ("B") REFERENCES "MoneyCategoryGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

