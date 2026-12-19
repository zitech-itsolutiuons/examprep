"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  ChevronDown,
  ListChecks,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SubjectFormDialog, type SubjectFormValues } from "@/components/admin/subject-form-dialog";

export type SubjectRow = {
  id: string;
  title: string;
  slug: string;
  departmentIds: string[];
  departmentNames: string[];
  description: string | null;
  imageUrl: string | null;
  durationMin: number;
  passMark: number;
  isPublished: boolean;
  isActive: boolean;
  questionCount: number;
  topicCount: number;
  attemptCount: number;
};

export type DepartmentOption = {
  id: string;
  name: string;
  isActive: boolean;
};

function toFormValues(subject: SubjectRow): SubjectFormValues {
  return {
    id: subject.id,
    title: subject.title,
    departmentIds: subject.departmentIds,
    description: subject.description ?? "",
    imageUrl: subject.imageUrl ?? "",
    durationMin: subject.durationMin,
    passMark: subject.passMark,
    isActive: subject.isActive,
  };
}

export function SubjectsManager({
  subjects,
  departments,
  departmentAssignmentLocked = false,
}: {
  subjects: SubjectRow[];
  departments: DepartmentOption[];
  departmentAssignmentLocked?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubjectFormValues | undefined>();
  const [deleting, setDeleting] = React.useState<SubjectRow | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) => s.title.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q)
    );
  }, [subjects, query]);

  const selectedSubjects = React.useMemo(
    () => subjects.filter((subject) => selected.has(subject.id)),
    [subjects, selected]
  );
  const visibleSelectedCount = filtered.filter((subject) => selected.has(subject.id)).length;
  const allVisibleSelected =
    filtered.length > 0 && visibleSelectedCount === filtered.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < filtered.length;
  const selectedHasAttempts = selectedSubjects.some((subject) => subject.attemptCount > 0);

  function toggleSelected(id: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleVisible(checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const subject of filtered) {
        if (checked) next.add(subject.id);
        else next.delete(subject.id);
      }
      return next;
    });
  }

  async function runBulkAction(
    action: "publish" | "unpublish" | "activate" | "deactivate"
  ) {
    if (selectedSubjects.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/subjects/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedSubjects.map((subject) => subject.id),
          action,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Could not update the selected subjects.");
        return;
      }

      const labels = {
        publish: "Selected subjects published.",
        unpublish: "Selected subjects unpublished.",
        activate: "Selected subjects activated.",
        deactivate: "Selected subjects deactivated.",
      };
      toast.success(labels[action]);
      setSelected(new Set());
      router.refresh();
    } catch {
      toast.error("Connection failed. The selected subjects were not updated.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function assignDepartment(department: DepartmentOption) {
    if (selectedSubjects.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/subjects/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedSubjects.map((subject) => subject.id),
          action: "assign_department",
          departmentId: department.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Could not assign the selected subjects.");
        return;
      }
      toast.success(`Selected subjects assigned to ${department.name}.`);
      setSelected(new Set());
      router.refresh();
    } catch {
      toast.error("Connection failed. The selected subjects were not assigned.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function confirmBulkDelete() {
    if (selectedSubjects.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/subjects/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedSubjects.map((subject) => subject.id),
          action: "delete",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Could not delete the selected subjects.");
        return;
      }
      toast.success("Selected subjects deleted.");
      setBulkDeleteOpen(false);
      setSelected(new Set());
      router.refresh();
    } catch {
      toast.error("Connection failed. The selected subjects were not deleted.");
    } finally {
      setBulkBusy(false);
    }
  }

  async function patchSubject(subject: SubjectRow, patch: Record<string, boolean>, label: string) {
    setBusyId(subject.id);
    const res = await fetch(`/api/admin/subjects/${subject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);

    if (!res.ok) {
      toast.error(data.error ?? "Could not update the subject.");
      return;
    }

    toast.success(label);
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusyId(deleting.id);
    const res = await fetch(`/api/admin/subjects/${deleting.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);

    if (!res.ok) {
      toast.error(data.error ?? "Could not delete the subject.");
      return;
    }

    toast.success("Subject deleted.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search subjects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {selectedSubjects.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                onCheckedChange={(checked) => toggleVisible(checked === true)}
                aria-label="Select all visible subjects"
              />
              <span className="text-sm font-medium">
                {selectedSubjects.length} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={bulkBusy}
                onClick={() => setSelected(new Set())}
              >
                Clear
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" loading={bulkBusy} disabled={bulkBusy}>
                    Bulk actions
                    <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onSelect={() => void runBulkAction("publish")}>
                    <Eye />
                    Publish selected
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void runBulkAction("unpublish")}>
                    <EyeOff />
                    Unpublish selected
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void runBulkAction("activate")}>
                    <Power />
                    Activate selected
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void runBulkAction("deactivate")}>
                    <Power />
                    Deactivate selected
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Building2 />
                      Add department
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="w-56">
                      {departments.map((department) => (
                        <DropdownMenuItem
                          key={department.id}
                          onSelect={() => void assignDepartment(department)}
                        >
                          {department.name}
                          {!department.isActive ? " (inactive)" : ""}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    destructive
                    disabled={selectedHasAttempts}
                    onSelect={() => setBulkDeleteOpen(true)}
                  >
                    <Trash2 />
                    Delete selected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            {selectedHasAttempts && (
              <p className="w-full text-xs text-muted-foreground sm:text-right">
                Subjects with recorded attempts cannot be deleted. Deactivate them instead.
              </p>
            )}
          </div>
        )}
        <Button
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <Plus />
          New subject
        </Button>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Create a subject, add questions to it, then publish it so students can take the exam."
          action={
            <Button
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              <Plus />
              Create your first subject
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No matches" description={`Nothing matches “${query}”.`} />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10">
                  <Checkbox
                    checked={
                      allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false
                    }
                    onCheckedChange={(checked) => toggleVisible(checked === true)}
                    aria-label="Select all visible subjects"
                  />
                </TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Questions</TableHead>
                <TableHead className="text-right">Topics</TableHead>
                <TableHead className="text-right">Attempts</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((subject) => (
                <TableRow key={subject.id} data-busy={busyId === subject.id || undefined}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(subject.id)}
                      onCheckedChange={(checked) =>
                        toggleSelected(subject.id, checked === true)
                      }
                      aria-label={`Select ${subject.title}`}
                    />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <Link
                      href={`/admin/subjects/${subject.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {subject.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">/{subject.slug}</p>
                  </TableCell>

                  <TableCell>
                    {subject.departmentNames.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {subject.departmentNames.map((name) => (
                          <Badge key={name} variant="secondary">
                            {name}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      "Unassigned"
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={subject.isPublished ? "success" : "outline"}>
                        {subject.isPublished ? "Published" : "Draft"}
                      </Badge>
                      {!subject.isActive && <Badge variant="destructive">Inactive</Badge>}
                    </div>
                  </TableCell>

                  <TableCell className="text-right tabular-nums">
                    {subject.questionCount}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{subject.topicCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{subject.attemptCount}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {subject.durationMin}m
                  </TableCell>

                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${subject.title}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem asChild>
                          <Link href={`/admin/subjects/${subject.id}/questions`}>
                            <ListChecks />
                            Manage questions
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            setEditing(toFormValues(subject));
                            setFormOpen(true);
                          }}
                        >
                          <Pencil />
                          Edit details
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                          onSelect={() =>
                            patchSubject(
                              subject,
                              { isPublished: !subject.isPublished },
                              subject.isPublished ? "Subject unpublished." : "Subject published."
                            )
                          }
                        >
                          {subject.isPublished ? <EyeOff /> : <Eye />}
                          {subject.isPublished ? "Unpublish" : "Publish"}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            patchSubject(
                              subject,
                              { isActive: !subject.isActive },
                              subject.isActive ? "Subject deactivated." : "Subject activated."
                            )
                          }
                        >
                          <Power />
                          {subject.isActive ? "Deactivate" : "Activate"}
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem destructive onSelect={() => setDeleting(subject)}>
                          <Trash2 />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <SubjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        subject={editing}
        departments={departments}
        departmentAssignmentLocked={departmentAssignmentLocked}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title}”?`}
        description={
          deleting?.attemptCount
            ? "This subject has recorded attempts, so it can't be deleted. Deactivate it instead to hide it from students while keeping results."
            : "This permanently removes the subject along with its topics and questions. This cannot be undone."
        }
        confirmLabel="Delete subject"
        loading={busyId === deleting?.id}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selectedSubjects.length} selected subject${selectedSubjects.length === 1 ? "" : "s"}?`}
        description="This permanently removes the selected subjects along with their topics and questions. This cannot be undone."
        confirmLabel="Delete selected"
        loading={bulkBusy}
        onConfirm={confirmBulkDelete}
      />
    </div>
  );
}
