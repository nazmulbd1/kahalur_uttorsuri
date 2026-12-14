"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Search, Eye, Check, X } from "lucide-react";
import {
  getApplications,
  getApplication,
  approveApplication,
  rejectApplication,
} from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/avatar";
import { formatDate, toEnDigits } from "@/lib/utils/format";
import {
  PROFILE_OPTION_GROUPS,
  type ProfileOptionGroup,
} from "@/lib/constants/profile-options";
import { toast } from "sonner";
import type { Application } from "@/types";
import type { Locale } from "@/i18n/config";

export default function ApplicationsPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.applications");
  const tStatuses = useTranslations("common.statuses");
  const tCommon = useTranslations("common");
  const tOptions = useTranslations("common.profileOptions");
  const optLabel = (group: ProfileOptionGroup, code?: string) =>
    code && PROFILE_OPTION_GROUPS[group].includes(code)
      ? tOptions(`${group}.${code}`)
      : code || "-";
  const queryClient = useQueryClient();

  const statusConfig: Record<string, { label: string; variant: string }> = {
    pending: { label: tStatuses("pending"), variant: "secondary" },
    approved: { label: tStatuses("approved"), variant: "success" },
    rejected: { label: tStatuses("rejected"), variant: "accent" },
  };

  const [status, setStatus] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<Application | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [rejectOpen, setRejectOpen] = React.useState(false);
  const [rejectReason, setRejectReason] = React.useState("");
  const [detailLoading, setDetailLoading] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["applications", status, search],
    queryFn: () => getApplications(status, search, 1),
  });

  const approveMut = useMutation({
    mutationFn: (id: string) => approveApplication(id),
    onSuccess: () => {
      toast.success(t("approveToast"));
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["site-stats"] });
      setModalOpen(false);
      setSelected(null);
    },
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rejectApplication(id, reason),
    onSuccess: () => {
      toast.success(t("rejectToast"));
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setRejectOpen(false);
      setSelected(null);
    },
  });

  const applications = data?.data?.items ?? [];

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setModalOpen(true);
    const res = await getApplication(id);
    setSelected(res.data);
    setDetailLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label className="mb-1.5 block text-xs text-muted-foreground">{t("searchLabel")}</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full sm:w-48">
          <Label className="mb-1.5 block text-xs text-muted-foreground">{t("statusLabel")}</Label>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{tCommon("all")}</option>
            <option value="pending">{tStatuses("pending")}</option>
            <option value="approved">{tStatuses("approved")}</option>
            <option value="rejected">{tStatuses("rejected")}</option>
          </Select>
        </div>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge
            count={applications.length}
            alertWhenPositive={status === "" || status === "pending"}
            mode="solid"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("colName")}</TableHead>
              <TableHead>{t("colPhone")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("colProfession")}</TableHead>
              <TableHead>{t("colStatus")}</TableHead>
              <TableHead className="text-right">{t("colAction")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : applications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              applications.map((app) => {
                const cfg = statusConfig[app.status];
                return (
                  <TableRow key={app._id}>
                    <TableCell className="font-medium">{app.name}</TableCell>
                    <TableCell>{toEnDigits(app.phone)}</TableCell>
                    <TableCell className="hidden md:table-cell">{app.profession}</TableCell>
                    <TableCell>
                      <Badge variant={cfg.variant as any}>{cfg.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDetail(app._id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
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
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("detailTitle")}</DialogTitle>
            <DialogDescription>{t("detailDesc")}</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : selected ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar
                  src={selected.avatar}
                  alt={selected.name}
                  fallback={selected.name.charAt(0)}
                  className="h-14 w-14 text-lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold">{selected.name}</h3>
                    {selected.emailVerified !== false && (
                      <Badge variant="success" className="text-[10px]">
                        {t("emailVerified")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("fatherLabel", { name: selected.fatherName })}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailField label={t("colPhone")} value={toEnDigits(selected.phone)} />
                <DetailField label={tCommon("footer.email")} value={selected.email} />
                <DetailField label={t("dob")} value={formatDate(selected.dateOfBirth, locale)} />
                <DetailField label={t("bloodGroup")} value={selected.bloodGroup} />
                <DetailField label={t("gender")} value={optLabel("gender", selected.gender)} />
                <DetailField label={t("religion")} value={optLabel("religion", selected.religion)} />
                <DetailField label={t("maritalStatus")} value={optLabel("maritalStatus", selected.maritalStatus)} />
                <DetailField label={t("orgPosition")} value={selected.orgPosition || "-"} />
                <DetailField label={t("colProfession")} value={selected.profession} />
                <DetailField label={t("education")} value={selected.education} />
                <DetailField label={t("presentAddress")} value={selected.presentAddress} />
                <DetailField label={t("permanentAddress")} value={selected.permanentAddress} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t("motivation")}</p>
                <p className="mt-1 rounded-lg bg-muted p-3 text-sm">{selected.motivation}</p>
              </div>
              {selected.rejectReason && (
                <div>
                  <p className="text-xs font-medium text-accent">{t("rejectReasonLabel")}</p>
                  <p className="mt-1 rounded-lg bg-accent/10 p-3 text-sm text-accent">
                    {selected.rejectReason}
                  </p>
                </div>
              )}

              {selected.status === "pending" && (
                <DialogFooter>
                  <Button variant="success" onClick={() => approveMut.mutate(selected._id)}>
                    <Check className="h-4 w-4" /> {t("approve")}
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setRejectOpen(true);
                      setModalOpen(false);
                    }}
                  >
                    <X className="h-4 w-4" /> {t("reject")}
                  </Button>
                </DialogFooter>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("rejectModalTitle")}</DialogTitle>
            <DialogDescription>{t("rejectModalDesc")}</DialogDescription>
          </DialogHeader>
          <Label htmlFor="reason">{t("reasonLabel")}</Label>
          <Textarea
            id="reason"
            rows={4}
            placeholder={t("reasonPlaceholder")}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{tCommon("cancel")}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={!rejectReason.trim()}
              onClick={() =>
                selected &&
                rejectMut.mutate({ id: selected._id, reason: rejectReason })
              }
            >
              {t("reject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm">{value}</p>
    </div>
  );
}
