-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('REQUESTED', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');

-- CreateTable
CREATE TABLE "Reservation" (
    "id" UUID NOT NULL,
    "restaurantId" UUID NOT NULL,
    "guestName" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320),
    "phone" VARCHAR(32),
    "partySize" INTEGER NOT NULL,
    "reservationAt" TIMESTAMPTZ(3) NOT NULL,
    "note" VARCHAR(1000),
    "status" "ReservationStatus" NOT NULL DEFAULT 'REQUESTED',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" UUID NOT NULL,
    "restaurantId" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "type" "OfferType" NOT NULL,
    "value" INTEGER NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "usageLimit" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlogPost" (
    "id" UUID NOT NULL,
    "restaurantId" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "excerpt" VARCHAR(500),
    "body" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsitePage" (
    "id" UUID NOT NULL,
    "restaurantId" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "content" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WebsitePage_pkey" PRIMARY KEY ("id")
);

-- Add domain constraints
ALTER TABLE "Reservation"
ADD CONSTRAINT "Reservation_partySize_check" CHECK ("partySize" BETWEEN 1 AND 30);

ALTER TABLE "Offer"
ADD CONSTRAINT "Offer_value_check" CHECK (
    ("type" = 'PERCENTAGE' AND "value" BETWEEN 1 AND 100)
    OR ("type" = 'FIXED_AMOUNT' AND "value" > 0)
),
ADD CONSTRAINT "Offer_date_range_check" CHECK ("startsAt" < "endsAt"),
ADD CONSTRAINT "Offer_usageLimit_check" CHECK ("usageLimit" IS NULL OR "usageLimit" > 0);

ALTER TABLE "BlogPost"
ADD CONSTRAINT "BlogPost_publishedAt_check" CHECK (NOT "isPublished" OR "publishedAt" IS NOT NULL);

-- CreateIndex
CREATE INDEX "Reservation_restaurantId_reservationAt_status_idx" ON "Reservation"("restaurantId", "reservationAt", "status");

-- CreateIndex
CREATE INDEX "Reservation_restaurantId_phone_idx" ON "Reservation"("restaurantId", "phone");

-- CreateIndex
CREATE INDEX "Offer_restaurantId_isActive_startsAt_endsAt_idx" ON "Offer"("restaurantId", "isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Offer_restaurantId_code_key" ON "Offer"("restaurantId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Offer_id_restaurantId_key" ON "Offer"("id", "restaurantId");

-- CreateIndex
CREATE INDEX "BlogPost_restaurantId_isPublished_publishedAt_idx" ON "BlogPost"("restaurantId", "isPublished", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "BlogPost_restaurantId_slug_key" ON "BlogPost"("restaurantId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "BlogPost_id_restaurantId_key" ON "BlogPost"("id", "restaurantId");

-- CreateIndex
CREATE INDEX "WebsitePage_restaurantId_isPublished_updatedAt_idx" ON "WebsitePage"("restaurantId", "isPublished", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WebsitePage_restaurantId_slug_key" ON "WebsitePage"("restaurantId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "WebsitePage_id_restaurantId_key" ON "WebsitePage"("id", "restaurantId");

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebsitePage" ADD CONSTRAINT "WebsitePage_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
