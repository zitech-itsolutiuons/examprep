"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Copy, Eye, EyeOff, KeyRound, Plus, Power, ShieldAlert } from "lucide-react";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type DepartmentAccessRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  subjectCount: number;
  admins: Array<{
    id: string;
    name: string;
    email: string;
    downloadTokenLimit: number;
    activeDownloadTokenCount: number;
  }>;
  codes: Array<{
    id: string;
    codeSuffix: string;
    redeemedAt: string | null;
    revokedAt: string | null;
  }>;
  downloadTokens: Array<{
    id: string;
    token: string | null;
    tokenSuffix: string;
    expiresAt: string;
    lastUsedAt: string | null;
    revokedAt: string | null;
  }>;
};

type Props = { departments: DepartmentAccessRow[] };

async function copyText(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // The fallback below also works when Clipboard API access is denied.
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  let copied = false;
  try {
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    copied = document.execCommand("copy");
  } finally {
    textarea.remove();
  }
  if (!copied) throw new Error("Clipboard unavailable");
}

function DepartmentAdminForm({
  department,
}: {
  department: DepartmentAccessRow;
}) {
  const router = useRouter();
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    downloadTokenLimit: "5",
  });
  const [saving, setSaving] = React.useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/departments/${department.id}/admins`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          downloadTokenLimit: Number(form.downloadTokenLimit),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(data.error ?? "Could not create the department admin.");
        return;
      }

      setForm({ name: "", email: "", password: "", downloadTokenLimit: "5" });
      toast.success(`Department admin created for ${department.name}.`);
      router.refresh();
    } catch {
      toast.error("Connection failed. The department admin was not created.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div>
        <h3 className="text-sm font-medium">Department admins</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          These accounts can manage only this department&apos;s subjects, topics, and questions.
        </p>
        {department.admins.length > 0 ? (
          <ul className="mt-2 space-y-3 text-sm text-muted-foreground">
            {department.admins.map((admin) => (
              <li key={admin.id}>
                <span className="font-medium text-foreground">{admin.name}</span>
                <span> · {admin.email}</span>
                <DepartmentAdminLimitEditor admin={admin} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">No admins assigned yet.</p>
        )}
      </div>

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`admin-name-${department.id}`}>Name</Label>
          <Input
            id={`admin-name-${department.id}`}
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`admin-email-${department.id}`}>Email</Label>
          <Input
            id={`admin-email-${department.id}`}
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`admin-password-${department.id}`}>Temporary password</Label>
          <Input
            id={`admin-password-${department.id}`}
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Share it securely. The admin can change it later using password recovery.
          </p>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor={`admin-token-limit-${department.id}`}>
            App download token limit
          </Label>
          <Input
            id={`admin-token-limit-${department.id}`}
            type="number"
            min={0}
            max={100}
            required
            value={form.downloadTokenLimit}
            onChange={(event) =>
              setForm({ ...form, downloadTokenLimit: event.target.value })
            }
          />
          <p className="text-xs text-muted-foreground">
            Maximum active app download tokens this admin can issue.
          </p>
        </div>
        <div className="sm:col-span-2">
          <Button
            type="submit"
            size="sm"
            loading={saving}
            disabled={!department.isActive}
          >
            <Plus />
            Create department admin
          </Button>
        </div>
      </form>
    </div>
  );
}

function DepartmentAdminLimitEditor({
  admin,
}: {
  admin: DepartmentAccessRow["admins"][number];
}) {
  const router = useRouter();
  const [limit, setLimit] = React.useState(String(admin.downloadTokenLimit));
  const [saving, setSaving] = React.useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${admin.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ downloadTokenLimit: Number(limit) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error ?? "Could not update the token limit.");
        return;
      }
      toast.success("App download token limit updated.");
      router.refresh();
    } catch {
      toast.error("Connection failed. The token limit was not updated.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-2 flex items-end gap-2">
      <div className="space-y-1">
        <Label htmlFor={`limit-${admin.id}`} className="text-xs">
          Active token limit
        </Label>
        <Input
          id={`limit-${admin.id}`}
          type="number"
          min={0}
          max={100}
          className="h-8 w-20"
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
        />
      </div>
      <Button type="submit" size="sm" variant="outline" loading={saving}>
        Save
      </Button>
      <span className="pb-1 text-xs text-muted-foreground">
        {admin.activeDownloadTokenCount} active
      </span>
    </form>
  );
}

export function DepartmentAccessManager({
  departments,
  canManageDepartments = true,
  downloadTokenLimit = null,
  downloadTokenCount = 0,
}: Props & {
  canManageDepartments?: boolean;
  downloadTokenLimit?: number | null;
  downloadTokenCount?: number;
}) {
  const router = useRouter();
  const downloadTokenInputRef = React.useRef<HTMLInputElement>(null);
  const [name, setName] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);
  const [issued, setIssued] = React.useState<{ department: string; code: string } | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [issuedDownloadToken, setIssuedDownloadToken] = React.useState<{
    department: string;
    token: string;
    expiresAt: string;
  } | null>(null);
  const [downloadTokenCopied, setDownloadTokenCopied] = React.useState(false);
  const [revealedDownloadTokenId, setRevealedDownloadTokenId] = React.useState<string | null>(
    null
  );
  const [downloadTokenCopiedId, setDownloadTokenCopiedId] = React.useState<string | null>(null);
  const [revoking, setRevoking] = React.useState<{
    departmentId: string;
    department: string;
    codeId: string;
    redeemed: boolean;
  } | null>(null);
  const [revokingDownloadToken, setRevokingDownloadToken] = React.useState<{
    departmentId: string;
    department: string;
    tokenId: string;
  } | null>(null);
  const tokenLimitReached =
    downloadTokenLimit !== null && downloadTokenCount >= downloadTokenLimit;

  async function createDepartment(event: React.FormEvent) {
    event.preventDefault();
    setBusy("create");

    const response = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(null);

    if (!response.ok) {
      toast.error(data.error ?? "Could not create the department.");
      return;
    }

    setName("");
    toast.success("Department created.");
    router.refresh();
  }

  async function toggleDepartment(department: DepartmentAccessRow) {
    setBusy(department.id);
    const response = await fetch(`/api/admin/departments/${department.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !department.isActive }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(null);

    if (!response.ok) {
      toast.error(data.error ?? "Could not update the department.");
      return;
    }

    toast.success(department.isActive ? "Department disabled." : "Department enabled.");
    router.refresh();
  }

  async function issueCode(department: DepartmentAccessRow) {
    setBusy(`code-${department.id}`);
    const response = await fetch(`/api/admin/departments/${department.id}/codes`, {
      method: "POST",
    });
    const data = await response.json().catch(() => ({}));
    setBusy(null);

    if (!response.ok) {
      toast.error(data.error ?? "Could not generate an access code.");
      return;
    }

    setIssued({ department: department.name, code: data.code });
    setCopied(false);
    toast.success("One-time code generated. Copy it now; it won't be shown again.");
    router.refresh();
  }

  async function revokeCode() {
    if (!revoking) return;
    setBusy(revoking.codeId);
    const response = await fetch(
      `/api/admin/departments/${revoking.departmentId}/codes/${revoking.codeId}`,
      { method: "DELETE" }
    );
    const data = await response.json().catch(() => ({}));
    setBusy(null);

    if (!response.ok) {
      toast.error(data.error ?? "Could not revoke the access code.");
      return;
    }

    toast.success("Access code revoked.");
    setRevoking(null);
    router.refresh();
  }

  async function copyCode() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.code);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy the code — select it and copy it manually.");
    }
  }

  async function issueDownloadToken(department: DepartmentAccessRow) {
    setBusy(`download-token-${department.id}`);
    try {
      const response = await fetch(`/api/admin/departments/${department.id}/download-tokens`, {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error ?? "Could not generate an app download token.");
        return;
      }

      setIssuedDownloadToken({
        department: department.name,
        token: data.token,
        expiresAt: data.expiresAt,
      });
      setDownloadTokenCopied(false);
      toast.success("Download token generated. Copy it now; it won't be shown again.");
      router.refresh();
    } catch {
      toast.error("Connection failed. The download token was not created.");
    } finally {
      setBusy(null);
    }
  }

  async function revokeDownloadToken() {
    if (!revokingDownloadToken) return;
    setBusy(revokingDownloadToken.tokenId);
    try {
      const response = await fetch(
        `/api/admin/departments/${revokingDownloadToken.departmentId}/download-tokens/${revokingDownloadToken.tokenId}`,
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error ?? "Could not revoke the download token.");
        return;
      }

      toast.success("Download token revoked.");
      setRevokingDownloadToken(null);
      router.refresh();
    } catch {
      toast.error("Connection failed. The download token was not revoked.");
    } finally {
      setBusy(null);
    }
  }

  async function copyDownloadToken() {
    if (!issuedDownloadToken) return;
    try {
      await copyText(issuedDownloadToken.token);
      setDownloadTokenCopied(true);
    } catch {
      toast.error("Couldn't copy the token — select it and copy it manually.");
    }
  }

  async function copyListedDownloadToken(token: {
    id: string;
    token: string | null;
  }) {
    if (!token.token) return;
    try {
      await copyText(token.token);
      setDownloadTokenCopiedId(token.id);
    } catch {
      toast.error("Couldn't copy the token — select it and copy it manually.");
    }
  }

  return (
    <div className="space-y-6">
      {canManageDepartments && <Card>
        <CardHeader>
          <CardTitle>Create a department</CardTitle>
          <CardDescription>
            Departments group subjects and their objective-question exams.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createDepartment} className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="department-name">Department name</Label>
              <Input
                id="department-name"
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Information Technology"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <Button className="self-end" type="submit" loading={busy === "create"}>
              <Plus />
              Add department
            </Button>
          </form>
        </CardContent>
      </Card>}

      {issued && (
        <Alert>
          <KeyRound />
          <AlertDescription>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">
                  New one-time code for {issued.department}
                </p>
                <p className="mt-1 font-mono text-xl font-semibold tracking-widest text-foreground">
                  {issued.code}
                </p>
                <p className="mt-1 text-xs">
                  Give this code to one student. It grants access to this department for a
                  12-hour session and cannot be redeemed again.
                </p>
              </div>
              <Button variant="outline" onClick={copyCode}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy code"}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {issuedDownloadToken && (
        <Alert>
          <KeyRound />
          <AlertDescription>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">
                  App download token for {issuedDownloadToken.department}
                </p>
                <Input
                  ref={downloadTokenInputRef}
                  readOnly
                  aria-label="Issued app download token"
                  className="mt-1 font-mono text-lg font-semibold tracking-widest"
                  value={issuedDownloadToken.token}
                  onFocus={(event) => event.currentTarget.select()}
                  onClick={(event) => event.currentTarget.select()}
                />
                <p className="mt-1 text-xs">
                  Reusable for downloads in this department until{" "}
                  {new Date(issuedDownloadToken.expiresAt).toLocaleDateString()}. Copy it now; it
                  cannot be displayed again.
                </p>
              </div>
              <Button variant="outline" onClick={copyDownloadToken}>
                {downloadTokenCopied ? <Check /> : <Copy />}
                {downloadTokenCopied ? "Copied" : "Copy token"}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {departments.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Create a department to start grouping subjects and issuing access codes.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {departments.map((department) => (
            <Card key={department.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <CardTitle>{department.name}</CardTitle>
                    <CardDescription>
                      {department.subjectCount} subject
                      {department.subjectCount === 1 ? "" : "s"} · /{department.slug}
                    </CardDescription>
                  </div>
                  <Badge variant={department.isActive ? "success" : "outline"}>
                    {department.isActive ? "Active" : "Disabled"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {!department.isActive && (
                  <Alert variant="warning">
                    <ShieldAlert />
                    <AlertDescription>
                      Disabled departments cannot redeem codes, and existing sessions are blocked.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-wrap gap-2">
                  {canManageDepartments && (
                    <>
                      <Button
                        variant="outline"
                        loading={busy === department.id}
                        disabled={busy !== null}
                        onClick={() => toggleDepartment(department)}
                      >
                        <Power />
                        {department.isActive ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        loading={busy === `code-${department.id}`}
                        disabled={!department.isActive || busy !== null}
                        onClick={() => issueCode(department)}
                      >
                        <KeyRound />
                        Generate student code
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline"
                    loading={busy === `download-token-${department.id}`}
                    disabled={
                      !department.isActive ||
                      busy !== null ||
                      tokenLimitReached
                    }
                    onClick={() => issueDownloadToken(department)}
                  >
                    <KeyRound />
                    Issue app download token
                  </Button>
                </div>
                {downloadTokenLimit !== null && (
                  <p className="text-xs text-muted-foreground">
                    {downloadTokenCount} of {downloadTokenLimit} active tokens used
                    {tokenLimitReached ? " — limit reached" : ""}
                  </p>
                )}

                {canManageDepartments && (
                  <div className="space-y-2 border-t border-border pt-4">
                  <h3 className="text-sm font-medium">Issued codes</h3>
                  {department.codes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No codes generated yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {department.codes.map((code) => {
                        const status = code.revokedAt
                          ? "Revoked"
                          : code.redeemedAt
                            ? "Used"
                            : department.isActive
                              ? "Ready"
                              : "Paused";

                        return (
                          <li
                            key={code.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm">••••-{code.codeSuffix}</span>
                              <Badge variant={status === "Ready" ? "outline" : "secondary"}>
                                {status}
                              </Badge>
                            </div>
                            {!code.revokedAt && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busy !== null}
                                loading={busy === code.id}
                                onClick={() =>
                                  setRevoking({
                                    departmentId: department.id,
                                    department: department.name,
                                    codeId: code.id,
                                    redeemed: !!code.redeemedAt,
                                  })
                                }
                              >
                                Revoke
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  </div>
                )}

                <div className="space-y-2 border-t border-border pt-4">
                  <div>
                    <h3 className="text-sm font-medium">Offline app download tokens</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Reusable for 30 days on one app installation. Tokens can download only
                      this department&apos;s published question packs; they do not create student accounts.
                    </p>
                  </div>
                  {department.downloadTokens.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No app tokens generated yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {department.downloadTokens.map((token) => {
                        const expired = new Date(token.expiresAt).getTime() <= Date.now();
                        const status = token.revokedAt
                          ? "Revoked"
                          : expired
                            ? "Expired"
                            : department.isActive
                              ? "Ready"
                              : "Paused";

                        return (
                          <li
                            key={token.id}
                            className="space-y-3 rounded-lg border border-border px-3 py-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm">
                                  ••••••-{token.tokenSuffix}
                                </span>
                                <Badge variant={status === "Ready" ? "outline" : "secondary"}>
                                  {status}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  Expires {new Date(token.expiresAt).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex gap-2">
                                {token.token && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      setRevealedDownloadTokenId((current) =>
                                        current === token.id ? null : token.id
                                      )
                                    }
                                  >
                                    {revealedDownloadTokenId === token.id ? (
                                      <EyeOff />
                                    ) : (
                                      <Eye />
                                    )}
                                    {revealedDownloadTokenId === token.id
                                      ? "Hide token"
                                      : "View token"}
                                  </Button>
                                )}
                                {!token.revokedAt && !expired && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={busy !== null}
                                    loading={busy === token.id}
                                    onClick={() =>
                                      setRevokingDownloadToken({
                                        departmentId: department.id,
                                        department: department.name,
                                        tokenId: token.id,
                                      })
                                    }
                                  >
                                    Revoke
                                  </Button>
                                )}
                              </div>
                            </div>

                            {!token.token && (
                              <p className="text-xs text-muted-foreground">
                                This legacy token cannot be revealed. Issue a new token to view and
                                copy it again.
                              </p>
                            )}

                            {token.token && revealedDownloadTokenId === token.id && (
                              <div className="flex flex-col gap-2 sm:flex-row">
                                <Input
                                  readOnly
                                  aria-label="App download token"
                                  className="font-mono font-semibold tracking-widest"
                                  value={token.token}
                                  onFocus={(event) => event.currentTarget.select()}
                                  onClick={(event) => event.currentTarget.select()}
                                />
                                <Button
                                  variant="outline"
                                  onClick={() => void copyListedDownloadToken(token)}
                                >
                                  {downloadTokenCopiedId === token.id ? <Check /> : <Copy />}
                                  {downloadTokenCopiedId === token.id ? "Copied" : "Copy token"}
                                </Button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {canManageDepartments && <DepartmentAdminForm department={department} />}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(open) => !open && setRevoking(null)}
        title="Revoke this code?"
        description={
          revoking?.redeemed
            ? `This also ends the active guest session for this code in ${revoking.department}.`
            : `This permanently invalidates the unused code for ${revoking?.department}.`
        }
        confirmLabel="Revoke code"
        loading={busy === revoking?.codeId}
        onConfirm={revokeCode}
      />
      <ConfirmDialog
        open={!!revokingDownloadToken}
        onOpenChange={(open) => !open && setRevokingDownloadToken(null)}
        title="Revoke this app download token?"
        description={`This immediately blocks future downloads using this token for ${revokingDownloadToken?.department}. Packs already downloaded on devices are not removed.`}
        confirmLabel="Revoke token"
        loading={busy === revokingDownloadToken?.tokenId}
        onConfirm={revokeDownloadToken}
      />
    </div>
  );
}
