import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { user, account, items } from "./schema";

async function seed() {
  const client = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(client);

  // Seed demo users (idempotent: ON CONFLICT DO NOTHING on email unique constraint)
  // Password for all accounts: password123
  await db
    .insert(user)
    .values([
      {
        id: "demo-user-id-12345",
        name: "Test User 1",
        email: "test1@example.com",
        emailVerified: true,
      },
      {
        id: "demo-user-id-67890",
        name: "Test User 2",
        email: "test2@example.com",
        emailVerified: true,
      },
    ])
    .onConflictDoNothing({ target: user.email });

  // Seed demo accounts for better-auth credential login
  const passwordHash =
    "ce9c4020a196915d8605eecdb29dfbb4:e2a410e34bc0a2ee15977d21f5ea92b7ffe56883fb7a540959bcb3e9cf93eb5a0f8e10047f39d615aebe7e331c52b481ebe799bfd3fe0f23d5283a87fcb23b4c";

  await db
    .insert(account)
    .values([
      {
        id: "demo-account-id-12345",
        accountId: "demo-user-id-12345",
        providerId: "credential",
        userId: "demo-user-id-12345",
        password: passwordHash,
      },
      {
        id: "demo-account-id-67890",
        accountId: "demo-user-id-67890",
        providerId: "credential",
        userId: "demo-user-id-67890",
        password: passwordHash,
      },
    ])
    .onConflictDoNothing({ target: account.id });

  console.log("Seeded users");

  // Seed items (idempotent: skip if items already exist)
  const result = await db.select({ count: sql<number>`count(*)` }).from(items);

  if (Number(result[0].count) === 0) {
    await db.insert(items).values([
      { name: "MacBook Pro" },
      { name: "iPhone 15" },
      { name: "iPad Air" },
      { name: "AirPods Pro" },
      { name: "Magic Mouse" },
      { name: "Studio Display" },
    ]);
    console.log("Seeded items");
  } else {
    console.log("Items already exist, skipping");
  }

  console.log("Seed completed");
  await client.end();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
