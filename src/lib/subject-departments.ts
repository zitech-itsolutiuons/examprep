export type SubjectDepartmentFields = {
  departmentIds?: string[] | null;
  departmentId?: string | null;
};

export function normalizeDepartmentIds(ids: string[]) {
  return [...new Set(ids.filter(Boolean))];
}

export function subjectDepartmentIds(subject: SubjectDepartmentFields) {
  if (subject.departmentIds?.length) {
    return normalizeDepartmentIds(subject.departmentIds);
  }
  return subject.departmentId ? [subject.departmentId] : [];
}

export function subjectDepartmentFilter(departmentId?: string) {
  if (!departmentId) {
    return { departmentIds: { $in: [] } };
  }

  return {
    $or: [{ departmentIds: departmentId }, { departmentId }],
  };
}
