WITH ranked_active_tokens AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "restaurantId", "tableId"
      ORDER BY "createdAt" DESC, "id" DESC
    ) AS token_rank
  FROM "TableQrToken"
  WHERE "revokedAt" IS NULL
)
UPDATE "TableQrToken" AS token
SET "revokedAt" = CURRENT_TIMESTAMP
FROM ranked_active_tokens AS ranked
WHERE token."id" = ranked."id"
  AND ranked.token_rank > 1;

CREATE UNIQUE INDEX "TableQrToken_one_active_per_table_key"
ON "TableQrToken"("restaurantId", "tableId")
WHERE "revokedAt" IS NULL;
