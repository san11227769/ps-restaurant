-- Add nullable table assignments so existing reservations remain intact.
ALTER TABLE "Reservation"
ADD COLUMN "tableId" UUID;

-- CreateIndex
CREATE INDEX "Reservation_restaurantId_tableId_reservationAt_status_idx"
ON "Reservation"("restaurantId", "tableId", "reservationAt", "status");

-- AddForeignKey
ALTER TABLE "Reservation"
ADD CONSTRAINT "Reservation_tableId_restaurantId_fkey"
FOREIGN KEY ("tableId", "restaurantId")
REFERENCES "DiningTable"("id", "restaurantId")
ON DELETE RESTRICT
ON UPDATE CASCADE;
