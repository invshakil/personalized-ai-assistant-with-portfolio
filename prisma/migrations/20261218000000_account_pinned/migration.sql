-- Pinned accounts sort first in every account picker and list.
ALTER TABLE "MoneyAccount" ADD COLUMN "isPinned" BOOLEAN NOT NULL DEFAULT false;
