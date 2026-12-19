import { NextResponse } from "next/server";

import { badRequest, conflict, readJson, validationError } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongoose";
import { requireApiContentAdmin, subjectAdminFilter } from "@/lib/rbac";
import {
  DepartmentModel,
  ExamAttemptModel,
  QuestionModel,
  SubjectModel,
} from "@/models";
import { deleteSubjects } from "@/server/services/cascade";
import { writeAudit } from "@/server/services/audit";
import { subjectBulkSchema } from "@/server/validators/subject";

export async function POST(req: Request) {
  const auth = await requireApiContentAdmin();
  if (auth.error) return auth.error;

  const parsed = subjectBulkSchema.safeParse(await readJson(req));
  if (!parsed.success) return validationError(parsed.error);

  await connectToDatabase();

  const { ids, action, departmentId } = parsed.data;
  const accessible = await SubjectModel.find({
    _id: { $in: ids },
    ...subjectAdminFilter(auth.user),
  })
    .select("_id")
    .lean();
  const accessibleIds = accessible.map((subject) => String(subject._id));

  if (accessibleIds.length !== new Set(ids).size) {
    return badRequest("One or more selected subjects are not available to your account.");
  }

  if (action === "publish") {
    const publishable = await QuestionModel.distinct("subjectId", {
      subjectId: { $in: accessibleIds },
      isActive: true,
    });
    const publishableIds = new Set(publishable.map(String));
    if (accessibleIds.some((id) => !publishableIds.has(id))) {
      return badRequest(
        "Every selected subject needs at least one active question before it can be published."
      );
    }

  }

  if (action === "assign_department") {
    if (!departmentId) return badRequest("Choose a department.");
    if (
      auth.user.role === "DEPARTMENT_ADMIN" &&
      departmentId !== auth.user.departmentId
    ) {
      return badRequest("You can only assign subjects to your department.");
    }
    if (!(await DepartmentModel.exists({ _id: departmentId }))) {
      return badRequest("Choose an existing department.");
    }
  }

  if (action === "delete") {
    const attemptCount = await ExamAttemptModel.countDocuments({
      subjectId: { $in: accessibleIds },
    });
    if (attemptCount > 0) {
      return conflict(
        "A selected subject has recorded attempts. Deactivate it instead so student results are preserved."
      );
    }
    await deleteSubjects(accessibleIds);
  } else if (action === "assign_department") {
    await SubjectModel.updateMany(
      { _id: { $in: accessibleIds } },
      { $addToSet: { departmentIds: departmentId } }
    );
  } else {
    const patch =
      action === "publish" || action === "unpublish"
        ? { isPublished: action === "publish" }
        : { isActive: action === "activate" };
    await SubjectModel.updateMany(
      { _id: { $in: accessibleIds } },
      { $set: patch }
    );
  }

  await writeAudit({
    userId: auth.user.id,
    action: `subject.bulk.${action}`,
    entity: "Subject",
    entityId: null,
    metadata: {
      subjectIds: accessibleIds,
      count: accessibleIds.length,
      ...(departmentId ? { departmentId } : {}),
    },
  });

  return NextResponse.json({ updatedCount: accessibleIds.length });
}
