/**
 * Creates an admin account (or resets the password of an existing one).
 *
 *   npm run admin:create -- owner@example.com "Owner Name" OWNER
 *
 * The password is read from ADMIN_PASSWORD, or a strong one is generated and printed once.
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient, type AdminRole } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const [email, name = "Owner", role = "OWNER"] = process.argv.slice(2);
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    console.error('Usage: npm run admin:create -- <email> "<name>" [OWNER|MANAGER|STAFF]');
    process.exit(1);
  }
  if (!["OWNER", "MANAGER", "STAFF"].includes(role)) throw new Error("Role must be OWNER, MANAGER or STAFF");
  const password = process.env.ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.adminUser.upsert({
    where: { email: email.toLowerCase() },
    update: { passwordHash, isActive: true, role: role as AdminRole, tokenVersion: { increment: 1 } },
    create: { email: email.toLowerCase(), name, role: role as AdminRole, passwordHash },
  });
  console.log(`\n✔ ${user.role} account ready: ${user.email}`);
  if (!process.env.ADMIN_PASSWORD) console.log(`  Password: ${password}\n  (shown once — change it after signing in via Staff & roles)\n`);
}

main()
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
