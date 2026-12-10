"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Search, Ban, Trash2, Eye, Check } from "lucide-react";
import {
  getMembers,
  suspendMember,
  permanentDeleteMember,
  makeModerator,
  removeModerator,
} from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PermanentDeleteDialog } from "@/components/admin/permanent-delete-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/lib/store/auth";
import {
  PROFILE_OPTION_GROUPS,
  type ProfileOptionGroup,
} from "@/lib/constants/profile-options";
import { toast } from "sonner";
import type { User } from "@/types";

export default function MembersPage() {
  const t = useTranslations("admin.members");
  const tRoles = useTranslations("common.roles");
  const tStatuses = useTranslations("common.statuses");
  const tApp = useTranslations("admin.applications");
  const tCommon = useTranslations("common");
  const tOptions = useTranslations("common.profileOptions");
  const optLabel = (group: ProfileOptionGroup, code?: string) =>
    code && PROFILE_OPTION_GROUPS[group].includes(code)
      ? tOptions(`${group}.${code}`)
      : code || "-";
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [selected, setSelected] = React.useState<User | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);

  const roleLabels: Record<string, string> = {
    admin: tRoles("admin"),
    moderator: tRoles("moderator"),
    member: tRoles("member"),
  };

  const statusConfig: Record<string, { label: string; variant: string }> = {
    approved: { label: tStatuses("active"), variant: "success" },
    suspended: { label: tStatuses("suspended"), variant: "accent" },
    deletion_requested: { label: tStatuses("deletion_requested"), variant: "accent" },
    pending: { label: tStatuses("pending"), variant: "secondary" },
    rejected: { label: tStatuses("rejected"), variant: "muted" },
  };

  const { data, isLoading } = useQuery({
    queryKey: ["admin-members"],
    queryFn: getMembers,
  });

  const suspendMut = useMutation({
    mutationFn: (id: string) => suspendMember(id),
    onSuccess: (res) => {
      toast.success(res?.message || t("statusUpdatedToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: ({ id, deleteMessages }: { id: string; deleteMessages: boolean }) =>
      permanentDeleteMember(id, deleteMessages),
    onSuccess: (res) => {
      toast.success(res?.message || t("deletedToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
      queryClient.invalidateQueries({ queryKey: ["admin-deletion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      setDeleteTarget(null);
      setModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || tCommon("delete"));
    },
  });

  const makeModMut = useMutation({
    mutationFn: (id: string) => makeModerator(id),
    onSuccess: () => {
      toast.success(t("makeModToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });

  const removeModMut = useMutation({
    mutationFn: (id: string) => removeModerator(id),
    onSuccess: () => {
      toast.success(t("removeModToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });

  const allMembers = data?.data ?? [];
  const adminCount = allMembers.filter((u) => u.role === "admin").length;
  const canDeleteMember = (m: User) =>
    currentUser?.role === "admin" &&
    m._id !== currentUser._id &&
    !(m.role === "admin" && adminCount <= 1);

  const members = allMembers.filter((m) => {
    const matchesSearch =
      !search ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.phone.includes(search) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            aria-label={t("statusFilterLabel")}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">{t("statusAll")}</option>
            <option value="approved">{t("statusApproved")}</option>
            <option value="suspended">{t("statusSuspended")}</option>
            <option value="deletion_requested">{t("statusDeletionRequested")}</option>
          </select>
        </div>
        <div className="flex h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-3.5 text-sm font-medium sm:self-auto">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={members.length} mode="solid" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("colMember")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("colRole")}</TableHead>
              <TableHead>{t("colStatus")}</TableHead>
              <TableHead className="text-right">{t("colAction")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              members.map((m) => {
                const stCfg = statusConfig[m.status];
                return (
                  <TableRow key={m._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={m.avatar}
                          alt={m.name}
                          fallback={m.name.charAt(0)}
                          className="h-9 w-9"
                        />
                        <div>
                          <p className="font-medium">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{m.phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {roleLabels[m.role]}
                    </TableCell>
                    <TableCell>
                      <Badge variant={stCfg.variant as any}>{stCfg.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelected(m);
                            setModalOpen(true);
                          }}
                          title={t("detailsTitle")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {currentUser?.role === "admin" && m._id !== currentUser._id && (
                          <>
                            {m.role === "moderator" ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeModMut.mutate(m._id)}
                                title={t("removeModTitle")}
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            ) : m.role === "member" ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => makeModMut.mutate(m._id)}
                                title={t("makeModTitle")}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => suspendMut.mutate(m._id)}
                              title={m.status === "suspended" ? t("activateTitle") : t("suspendTitle")}
                              aria-label={m.status === "suspended" ? t("activateTitle") : t("suspendTitle")}
                            >
                              {m.status === "suspended" ? (
                                <Check className="h-4 w-4 text-success" />
                              ) : (
                                <Ban className="h-4 w-4" />
                              )}
                            </Button>
                            {canDeleteMember(m) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-accent hover:text-accent"
                                onClick={() => setDeleteTarget(m)}
                                title={t("deleteTitle")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Detail Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("modalTitle")}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar
                  src={selected.avatar}
                  alt={selected.name}
                  fallback={selected.name.charAt(0)}
                  className="h-16 w-16"
                />
                <div>
                  <h3 className="text-xl font-bold">{selected.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {roleLabels[selected.role]} • {statusConfig[selected.status]?.label}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoField label={tApp("colPhone")} value={selected.phone} />
                <InfoField label={tCommon("footer.email")} value={selected.email} />
                <InfoField label={tApp("colProfession")} value={selected.profession || "-"} />
                <InfoField label={tApp("bloodGroup")} value={selected.bloodGroup || "-"} />
                <InfoField label={tApp("gender")} value={optLabel("gender", selected.gender)} />
                <InfoField label={tApp("religion")} value={optLabel("religion", selected.religion)} />
                <InfoField label={tApp("maritalStatus")} value={optLabel("maritalStatus", selected.maritalStatus)} />
                <InfoField label={tApp("orgPosition")} value={selected.orgPosition || "-"} />
                <InfoField label={tApp("presentAddress")} value={selected.presentAddress || "-"} />
                <InfoField label={tApp("permanentAddress")} value={selected.permanentAddress || "-"} />
              </div>
              {canDeleteMember(selected) && (
                <DialogFooter>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setModalOpen(false);
                      setDeleteTarget(selected);
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> {t("deleteBtn")}
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PermanentDeleteDialog
        member={deleteTarget}
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        loading={deleteMut.isPending}
        onConfirm={(id, deleteMessages) =>
          deleteMut.mutate({ id, deleteMessages })
        }
      />
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm">{value}</p>
    </div>
  );
}
