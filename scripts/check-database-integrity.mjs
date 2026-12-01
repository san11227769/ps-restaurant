import { randomBytes, randomUUID } from "node:crypto";
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });

const { Client } = pg;

async function expectTenantViolation(client, query, values, description) {
  await client.query("SAVEPOINT tenant_integrity_check");

  try {
    await client.query(query, values);
  } catch (error) {
    await client.query("ROLLBACK TO SAVEPOINT tenant_integrity_check");
    await client.query("RELEASE SAVEPOINT tenant_integrity_check");

    if (error.code !== "23503") {
      throw error;
    }

    console.log(`PASS ${description}`);
    return;
  }

  await client.query("ROLLBACK TO SAVEPOINT tenant_integrity_check");
  await client.query("RELEASE SAVEPOINT tenant_integrity_check");
  throw new Error(`Expected PostgreSQL to reject: ${description}`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Database integrity checks cannot run in production.");
  }

  if (process.env.TEST_DATABASE_INTEGRITY !== "true") {
    throw new Error(
      "Set TEST_DATABASE_INTEGRITY=true to explicitly enable this database test.",
    );
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before running database tests.");
  }

  const client = new Client({ connectionString });
  let inTransaction = false;

  await client.connect();

  try {
    await client.query("BEGIN");
    inTransaction = true;

    const now = new Date();
    const restaurantA = randomUUID();
    const restaurantB = randomUUID();
    const tableA = randomUUID();
    const tableB = randomUUID();
    const userA = randomUUID();
    const sessionA = randomUUID();
    const categoryA = randomUUID();
    const categoryB = randomUUID();
    const menuItemB = randomUUID();
    const orderA = randomUUID();

    for (const [id, suffix] of [
      [restaurantA, "a"],
      [restaurantB, "b"],
    ]) {
      await client.query(
        'INSERT INTO "Restaurant" ("id", "name", "slug", "timezone", "currency", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $6)',
        [id, `Tenant test ${suffix}`, `tenant-test-${suffix}-${id}`, "UTC", "INR", now],
      );
    }

    for (const [id, restaurantId, label] of [
      [tableA, restaurantA, "A"],
      [tableB, restaurantB, "B"],
    ]) {
      await client.query(
        'INSERT INTO "DiningTable" ("id", "restaurantId", "label", "capacity", "createdAt", "updatedAt") VALUES ($1, $2, $3, 2, $4, $4)',
        [id, restaurantId, `${label}-${id}`, now],
      );
    }

    await client.query(
      'INSERT INTO "User" ("id", "email", "createdAt", "updatedAt") VALUES ($1, $2, $3, $3)',
      [userA, `${userA}@tenant-check.test`, now],
    );
    await client.query(
      'INSERT INTO "DinerSession" ("id", "userId", "restaurantId", "tableId", "expiresAt") VALUES ($1, $2, $3, $4, $5)',
      [sessionA, userA, restaurantA, tableA, new Date(now.getTime() + 60_000)],
    );

    for (const [id, restaurantId, suffix] of [
      [categoryA, restaurantA, "a"],
      [categoryB, restaurantB, "b"],
    ]) {
      await client.query(
        'INSERT INTO "Category" ("id", "restaurantId", "name", "slug", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $5)',
        [id, restaurantId, `Category ${suffix}`, `category-${suffix}-${id}`, now],
      );
    }

    await client.query(
      'INSERT INTO "MenuItem" ("id", "restaurantId", "categoryId", "name", "slug", "priceMinor", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, 100, $6, $6)',
      [menuItemB, restaurantB, categoryB, "Tenant test dish", `dish-${menuItemB}`, now],
    );

    await client.query(
      'INSERT INTO "Order" ("id", "restaurantId", "tableId", "dinerUserId", "dinerSessionId", "orderNumber", "idempotencyKey", "currency", "subtotalMinor", "discountMinor", "taxMinor", "serviceChargeMinor", "totalMinor", "placedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 100, 0, 0, 0, 100, $9, $9, $9)',
      [
        orderA,
        restaurantA,
        tableA,
        userA,
        sessionA,
        `T-${orderA.slice(0, 20)}`,
        `K-${orderA}`,
        "INR",
        now,
      ],
    );

    await expectTenantViolation(
      client,
      'INSERT INTO "TableQrToken" ("id", "restaurantId", "tableId", "tokenHash") VALUES ($1, $2, $3, $4)',
      [randomUUID(), restaurantA, tableB, randomBytes(32).toString("hex")],
      "QR token cannot reference another restaurant's table",
    );

    await expectTenantViolation(
      client,
      'INSERT INTO "MenuItem" ("id", "restaurantId", "categoryId", "name", "slug", "priceMinor", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, 100, $6, $6)',
      [
        randomUUID(),
        restaurantA,
        categoryB,
        "Invalid cross-tenant item",
        `invalid-${randomUUID()}`,
        now,
      ],
      "menu item cannot reference another restaurant's category",
    );

    await expectTenantViolation(
      client,
      'INSERT INTO "OrderItem" ("id", "restaurantId", "orderId", "menuItemId", "itemNameSnapshot", "quantity", "unitPriceMinor", "lineTotalMinor") VALUES ($1, $2, $3, $4, $5, 1, 100, 100)',
      [randomUUID(), restaurantA, orderA, menuItemB, "Invalid cross-tenant item"],
      "order item cannot reference another restaurant's menu item",
    );

    await client.query("ROLLBACK");
    inTransaction = false;
    console.log("Tenant integrity checks passed; all test rows were rolled back.");
  } finally {
    if (inTransaction) {
      await client.query("ROLLBACK");
    }

    await client.end();
  }
}

main().catch((error) => {
  console.error(
    "Database integrity check failed; error code=" +
      (error.code || "unknown"),
  );
  process.exitCode = 1;
});
