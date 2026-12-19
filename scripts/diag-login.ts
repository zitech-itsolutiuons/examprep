import "./env";

import { connectToDatabase, mongoose } from "@/lib/mongoose";
import { UserModel } from "@/models";
import { verifyPassword } from "@/lib/password";

const CHECKS = [
  { email: "admin@examprep.app", password: "Admin@12345" },
  { email: "grace@example.com", password: "Student@12345" },
];

async function main() {
  console.log("MONGODB_URI set:", !!process.env.MONGODB_URI);
  console.log("NEXTAUTH_SECRET set:", !!process.env.NEXTAUTH_SECRET);
  console.log("NEXTAUTH_URL:", process.env.NEXTAUTH_URL);

  await connectToDatabase();
  console.log("db name:", mongoose.connection.name);
  console.log("total users:", await UserModel.countDocuments());

  for (const check of CHECKS) {
    const user = await UserModel.findOne({ email: check.email.toLowerCase() }).lean();
    if (!user) {
      console.log(`\n${check.email}: NOT FOUND`);
      continue;
    }
    const valid = await verifyPassword(check.password, user.passwordHash);
    console.log(`\n${check.email}`);
    console.log(`  role:        ${user.role}`);
    console.log(`  isActive:    ${user.isActive}`);
    console.log(`  hash prefix: ${String(user.passwordHash).slice(0, 7)}`);
    console.log(`  hash length: ${String(user.passwordHash).length}`);
    console.log(`  PASSWORD MATCH: ${valid}`);
  }
}

main()
  .catch((error) => {
    console.error("diag failed:", error);
    process.exit(1);
  })
  .finally(() => mongoose.disconnect());
