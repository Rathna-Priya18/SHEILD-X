import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import fs from "fs";

async function seedDemoUser() {
  const phone = "+919876543210";
  const { rows } = await pool.query("SELECT id FROM users WHERE phone = $1", [phone]);
  if (rows.length > 0) {
    console.log("ℹ️  Demo user already exists");
    return;
  }

  const hash = await bcrypt.hash("demo@123", 10);
  await pool.query(
    `INSERT INTO users (name, phone, password_hash, blood_group, is_verified)
     VALUES ($1, $2, $3, $4, true)`,
    ["Demo User", phone, hash, "O+"]
  );
  console.log("✅ Demo user seeded (+919876543210 / demo@123)");
}

async function migrate() {
  try {
    console.log("🔄 Running database migrations...");

    const schemaPath = new URL("schema.sql", import.meta.url);
    const schema = fs.readFileSync(schemaPath, "utf-8");

    await pool.query(schema);
    console.log("✅ Schema applied");

    await seedDemoUser();
    console.log("✅ Database migration completed successfully!");
    process.exit(0);
  } catch (error) {
    if (error.message?.includes("already exists")) {
      console.log("ℹ️  Schema already applied, seeding demo user...");
      try {
        await seedDemoUser();
        console.log("✅ Done");
        process.exit(0);
      } catch (seedErr) {
        console.error("❌ Seed failed:", seedErr.message);
        process.exit(1);
      }
    }
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  }
}

migrate();
