import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") {
  throw new Error("Development seed data cannot be run in production.");
}

if (process.env.SEED_DEVELOPMENT_DATA !== "true") {
  throw new Error(
    "Set SEED_DEVELOPMENT_DATA=true to explicitly enable development seed data.",
  );
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set before seeding.");
}

const demoAdminEmail = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase();
const demoAdminPassword = process.env.DEMO_ADMIN_PASSWORD;
const restaurantSlug =
  process.env.STAFF_RESTAURANT_SLUG?.trim() || "ps-aura-dev";

if (!demoAdminEmail || !demoAdminPassword) {
  throw new Error(
    "DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD must be set before seeding the demo admin.",
  );
}

const seedAdminEmail = demoAdminEmail;
const seedAdminPassword = demoAdminPassword;

if (seedAdminPassword.length < 12) {
  throw new Error("DEMO_ADMIN_PASSWORD must contain at least 12 characters.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: restaurantSlug },
    update: {},
    create: {
      name: "PS Aura (Development)",
      slug: restaurantSlug,
      timezone: "UTC",
      currency: "INR",
      isOrderingOpen: false,
    },
  });

  const tables = await Promise.all(
    [
      { label: "T-01", capacity: 2, area: "Main room" },
      { label: "T-02", capacity: 4, area: "Main room" },
      { label: "T-03", capacity: 4, area: "Window" },
    ].map(({ label, capacity, area }) =>
      prisma.diningTable.upsert({
        where: {
          restaurantId_label: { restaurantId: restaurant.id, label },
        },
        update: {},
        create: {
          label,
          capacity,
          area,
          restaurant: { connect: { id: restaurant.id } },
        },
      }),
    ),
  );

  const categoryDefinitions = [
    { name: "Small Plates", slug: "small-plates", sortOrder: 1 },
    { name: "Mains", slug: "mains", sortOrder: 2 },
    { name: "Desserts", slug: "desserts", sortOrder: 3 },
  ];

  const categories = await Promise.all(
    categoryDefinitions.map(({ name, slug, sortOrder }) =>
      prisma.category.upsert({
        where: {
          restaurantId_slug: { restaurantId: restaurant.id, slug },
        },
        update: {},
        create: {
          name,
          slug,
          sortOrder,
          restaurant: { connect: { id: restaurant.id } },
        },
      }),
    ),
  );

  const categoryBySlug = new Map(
    categories.map((category) => [category.slug, category]),
  );

  const menuItems = [
    {
      name: "Charred Corn",
      slug: "charred-corn",
      categorySlug: "small-plates",
      priceMinor: 18500,
      dietaryLabels: ["vegetarian"],
    },
    {
      name: "Crisp Okra",
      slug: "crisp-okra",
      categorySlug: "small-plates",
      priceMinor: 21000,
      dietaryLabels: ["vegan"],
    },
    {
      name: "Roasted Paneer",
      slug: "roasted-paneer",
      categorySlug: "mains",
      priceMinor: 32500,
      dietaryLabels: ["vegetarian"],
    },
    {
      name: "Garden Rice Bowl",
      slug: "garden-rice-bowl",
      categorySlug: "mains",
      priceMinor: 28500,
      dietaryLabels: ["vegan"],
    },
    {
      name: "Citrus Pudding",
      slug: "citrus-pudding",
      categorySlug: "desserts",
      priceMinor: 14500,
      dietaryLabels: ["vegetarian"],
    },
  ];

  await Promise.all(
    menuItems.map((item, index) => {
      const category = categoryBySlug.get(item.categorySlug);

      if (!category) {
        throw new Error(`Missing seed category: ${item.categorySlug}`);
      }

      return prisma.menuItem.upsert({
        where: {
          restaurantId_slug: {
            restaurantId: restaurant.id,
            slug: item.slug,
          },
        },
        update: {},
        create: {
          name: item.name,
          slug: item.slug,
          priceMinor: item.priceMinor,
          dietaryLabels: item.dietaryLabels,
          sortOrder: index,
          restaurant: { connect: { id: restaurant.id } },
          category: {
            connect: {
              id_restaurantId: {
                id: category.id,
                restaurantId: restaurant.id,
              },
            },
          },
        },
      });
    }),
  );

  const passwordHash = await hashPassword(seedAdminPassword);
  const owner = await prisma.user.upsert({
    where: { email: seedAdminEmail },
    update: {
      name: "Development Owner",
      emailVerified: true,
      disabledAt: null,
      twoFactorEnabled: false,
    },
    create: {
      email: seedAdminEmail,
      name: "Development Owner",
      emailVerified: true,
      displayName: "Development Owner",
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.account.upsert({
    where: {
      providerId_accountId: {
        providerId: "credential",
        accountId: owner.id,
      },
    },
    update: { password: passwordHash },
    create: {
      accountId: owner.id,
      providerId: "credential",
      password: passwordHash,
      userId: owner.id,
    },
  });

  await prisma.staffMembership.upsert({
    where: {
      restaurantId_userId: {
        restaurantId: restaurant.id,
        userId: owner.id,
      },
    },
    update: {},
    create: {
      role: "OWNER",
      restaurant: { connect: { id: restaurant.id } },
      user: { connect: { id: owner.id } },
    },
  });

  console.info(
    `Seeded development restaurant ${restaurant.slug}: ${tables.length} tables, ${menuItems.length} menu items, and one staff membership.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Development database seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
