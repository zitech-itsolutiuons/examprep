import { z } from "zod";

const subjectFieldsSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  departmentIds: z
    .array(z.string().trim().min(1).max(64))
    .min(1, "Choose at least one department")
    .max(100)
    .optional(),
  departmentId: z.string().trim().min(1, "Choose a department").optional(),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  imageUrl: z.string().trim().url("Enter a valid URL").max(500).optional().or(z.literal("")),
  durationMin: z.coerce
    .number()
    .int("Duration must be a whole number")
    .min(1, "Duration must be at least 1 minute")
    .max(600, "Duration cannot exceed 600 minutes"),
  passMark: z.coerce
    .number()
    .int("Pass mark must be a whole number")
    .min(1, "Pass mark must be at least 1%")
    .max(100, "Pass mark cannot exceed 100%"),
  isPublished: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const subjectCreateSchema = subjectFieldsSchema.superRefine((value, context) => {
  if (!value.departmentIds?.length && !value.departmentId) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["departmentIds"],
      message: "Choose at least one department",
    });
  }
});

export const subjectUpdateSchema = z.object({
  title: subjectFieldsSchema.shape.title.optional(),
  departmentIds: subjectFieldsSchema.shape.departmentIds.optional(),
  departmentId: subjectFieldsSchema.shape.departmentId.optional(),
  description: subjectFieldsSchema.shape.description.optional(),
  imageUrl: subjectFieldsSchema.shape.imageUrl.optional(),
  durationMin: subjectFieldsSchema.shape.durationMin.optional(),
  passMark: subjectFieldsSchema.shape.passMark.optional(),
  isPublished: subjectFieldsSchema.shape.isPublished.optional(),
  isActive: subjectFieldsSchema.shape.isActive.optional(),
});

/** Publish/activate toggles are their own endpoint-level payload. */
export const subjectStatusSchema = z
  .object({
    isPublished: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => v.isPublished !== undefined || v.isActive !== undefined, {
    message: "Provide isPublished or isActive",
  });

export const subjectBulkSchema = z
  .object({
    ids: z.array(z.string().trim().min(1).max(64)).min(1).max(100),
    action: z.enum([
      "publish",
      "unpublish",
      "activate",
      "deactivate",
      "delete",
      "assign_department",
    ]),
    departmentId: z.string().trim().min(1).max(64).optional(),
  })
  .superRefine((value, context) => {
    if (value.action === "assign_department" && !value.departmentId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["departmentId"],
        message: "Choose a department",
      });
    }
  });

export type SubjectCreateInput = z.infer<typeof subjectCreateSchema>;
export type SubjectUpdateInput = z.infer<typeof subjectUpdateSchema>;
