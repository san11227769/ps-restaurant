WITH ranked_active_sessions AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "userId", "restaurantId"
      ORDER BY "expiresAt" DESC, "createdAt" DESC, "id" DESC
    ) AS session_rank
  FROM "DinerSession"
  WHERE "status" = 'ACTIVE'
    AND "revokedAt" IS NULL
)
UPDATE "DinerSession" AS session
SET "status" = 'REVOKED',
    "revokedAt" = CURRENT_TIMESTAMP
FROM ranked_active_sessions AS ranked
WHERE session."id" = ranked."id"
  AND ranked.session_rank > 1;

CREATE UNIQUE INDEX "DinerSession_one_active_per_diner_restaurant_key"
ON "DinerSession"("userId", "restaurantId")
WHERE "status" = 'ACTIVE'
  AND "revokedAt" IS NULL;
