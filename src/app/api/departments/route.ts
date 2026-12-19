import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongoose";
import { normalizeIds } from "@/lib/serialize";
import { DepartmentModel } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  await connectToDatabase();

  const rows = await DepartmentModel.find({ isActive: true })
    .sort({ name: 1 })
    .select("name")
    .lean();

  const departments = normalizeIds(rows) as unknown as Array<{ id: string; name: string }>;
  return NextResponse.json({ departments });
}
