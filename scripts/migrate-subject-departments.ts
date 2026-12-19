import "./env";

import { connectToDatabase, mongoose } from "@/lib/mongoose";
import { SubjectModel } from "@/models";

async function main() {
  await connectToDatabase();

  const subjects = await SubjectModel.find({
    $or: [
      { departmentIds: { $exists: false } },
      { departmentIds: { $size: 0 } },
    ],
  })
    .select("_id departmentId")
    .lean();

  let updated = 0;
  for (const subject of subjects) {
    const departmentIds = subject.departmentId ? [subject.departmentId] : [];
    await SubjectModel.updateOne(
      { _id: subject._id },
      { $set: { departmentIds } }
    );
    updated += 1;
  }

  console.log(`Backfilled departmentIds for ${updated} subject(s).`);
}

main()
  .catch((error) => {
    console.error("Subject department migration failed:", error);
    process.exit(1);
  })
  .finally(() => mongoose.disconnect());
